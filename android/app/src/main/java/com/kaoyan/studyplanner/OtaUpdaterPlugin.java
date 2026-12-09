package com.kaoyan.studyplanner;

import android.app.Activity;
import android.content.SharedPreferences;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.plugin.WebView;
import java.io.BufferedInputStream;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@CapacitorPlugin(name = "OtaUpdater")
public class OtaUpdaterPlugin extends Plugin {

    @PluginMethod
    public void getStatus(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
                WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
        String path = prefs.getString(WebView.CAP_SERVER_PATH, null);
        boolean active = path != null && !path.isEmpty() && new File(path).exists();
        JSObject ret = new JSObject();
        ret.put("mode", active ? "ota" : "builtin");
        ret.put("path", active ? path : "");
        ret.put("appVersion", "3.3");
        call.resolve(ret);
    }

    @PluginMethod
    public void applyZipUrl(PluginCall call) {
        String urlStr = call.getString("url", "");
        if (urlStr == null || urlStr.trim().isEmpty()) {
            call.reject("Missing zip URL");
            return;
        }
        new Thread(() -> {
            File tmpZip = null;
            try {
                tmpZip = File.createTempFile("ota_dl_", ".zip", getContext().getCacheDir());
                downloadWithRedirects(urlStr.trim(), tmpZip);
                try (InputStream fis = new BufferedInputStream(new FileInputStream(tmpZip))) {
                    installZipStream(fis, call);
                }
            } catch (Exception e) {
                call.reject("下载或应用更新失败: " + e.getMessage());
            } finally {
                if (tmpZip != null && tmpZip.exists()) {
                    tmpZip.delete();
                }
            }
        }).start();
    }

    @PluginMethod
    public void applyZipBase64(PluginCall call) {
        String b64 = call.getString("base64", "");
        if (b64 == null || b64.trim().isEmpty()) {
            call.reject("Missing base64 data");
            return;
        }
        new Thread(() -> {
            try {
                String clean = b64.contains(",") ? b64.substring(b64.indexOf(',') + 1) : b64;
                byte[] bytes = Base64.decode(clean, Base64.DEFAULT);
                try (InputStream bis = new ByteArrayInputStream(bytes)) {
                    installZipStream(bis, call);
                }
            } catch (Exception e) {
                call.reject("本地包安装失败: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void resetToBuiltin(PluginCall call) {
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(
                    WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
            prefs.edit().remove(WebView.CAP_SERVER_PATH).apply();
            deleteRecursive(new File(getContext().getFilesDir(), "ota"));
            getActivity().runOnUiThread(() -> {
                getBridge().setServerAssetPath("public");
                JSObject ret = new JSObject();
                ret.put("ok", true);
                call.resolve(ret);
            });
        } catch (Exception e) {
            call.reject("恢复内置版本失败: " + e.getMessage());
        }
    }

    private void downloadWithRedirects(String urlStr, File dest) throws IOException {
        String current = urlStr;
        for (int i = 0; i < 6; i++) {
            HttpURLConnection conn = (HttpURLConnection) new URL(current).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(20000);
            conn.setReadTimeout(25000);
            conn.setRequestProperty("User-Agent", "KaoyanStudyApp/3.3");
            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_TEMP
                    || code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_SEE_OTHER
                    || code == 307
                    || code == 308) {
                String loc = conn.getHeaderField("Location");
                conn.disconnect();
                if (loc == null || loc.isEmpty()) {
                    throw new IOException("Redirect without Location header");
                }
                current = new URL(new URL(current), loc).toString();
                continue;
            }
            if (code < 200 || code >= 300) {
                conn.disconnect();
                throw new IOException("HTTP " + code);
            }
            try (InputStream in = new BufferedInputStream(conn.getInputStream());
                 FileOutputStream out = new FileOutputStream(dest)) {
                byte[] buf = new byte[16384];
                int len;
                while ((len = in.read(buf)) != -1) {
                    out.write(buf, 0, len);
                }
            } finally {
                conn.disconnect();
            }
            return;
        }
        throw new IOException("Too many redirects");
    }

    private void installZipStream(InputStream rawIn, PluginCall call) throws IOException {
        File otaBase = new File(getContext().getFilesDir(), "ota");
        if (!otaBase.exists()) otaBase.mkdirs();

        File targetDir = new File(otaBase, "v_" + System.currentTimeMillis());
        if (!targetDir.mkdirs() && !targetDir.exists()) {
            throw new IOException("Cannot create OTA directory");
        }

        String canonicalBase = targetDir.getCanonicalPath() + File.separator;
        byte[] buffer = new byte[16384];

        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(rawIn))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                String name = entry.getName();
                if (name == null || name.isEmpty()) continue;
                File outFile = new File(targetDir, name);
                String canonicalOut = outFile.getCanonicalPath();
                if (!canonicalOut.startsWith(canonicalBase)) {
                    throw new IOException("Unsafe zip path: " + name);
                }
                if (entry.isDirectory()) {
                    outFile.mkdirs();
                } else {
                    File parent = outFile.getParentFile();
                    if (parent != null && !parent.exists()) parent.mkdirs();
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        int count;
                        while ((count = zis.read(buffer)) != -1) {
                            fos.write(buffer, 0, count);
                        }
                    }
                }
                zis.closeEntry();
            }
        } catch (IOException e) {
            deleteRecursive(targetDir);
            throw e;
        }

        File bundleRoot = findIndexRoot(targetDir);
        if (bundleRoot == null) {
            deleteRecursive(targetDir);
            throw new IOException("更新包内未找到 index.html");
        }

        String finalPath = bundleRoot.getAbsolutePath();
        SharedPreferences prefs = getContext().getSharedPreferences(
                WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
        prefs.edit().putString(WebView.CAP_SERVER_PATH, finalPath).apply();

        // Clean up older OTA folders
        File[] children = otaBase.listFiles();
        if (children != null) {
            for (File child : children) {
                if (!child.getAbsolutePath().equals(targetDir.getAbsolutePath())) {
                    deleteRecursive(child);
                }
            }
        }

        getActivity().runOnUiThread(() -> {
            getBridge().setServerBasePath(finalPath);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("path", finalPath);
            call.resolve(ret);
        });
    }

    private File findIndexRoot(File dir) {
        if (new File(dir, "index.html").isFile()) return dir;
        File[] files = dir.listFiles();
        if (files != null) {
            for (File f : files) {
                if (f.isDirectory() && new File(f, "index.html").isFile()) {
                    return f;
                }
            }
        }
        return null;
    }

    private void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] children = f.listFiles();
            if (children != null) {
                for (File c : children) deleteRecursive(c);
            }
        }
        f.delete();
    }
}
