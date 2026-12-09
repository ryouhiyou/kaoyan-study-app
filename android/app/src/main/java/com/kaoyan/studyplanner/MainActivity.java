package com.kaoyan.studyplanner;

import android.app.Activity;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.plugin.WebView;
import java.io.File;

public class MainActivity extends BridgeActivity {
    private static final int NATIVE_APK_VERSION_CODE = 5;
    private static final String NATIVE_PREFS_NAME = "kaoyan_native_prefs";
    private static final String KEY_APK_VERSION = "apk_version_code";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        clearStaleOtaIfApkUpgraded();
        registerPlugin(OtaUpdaterPlugin.class);
        super.onCreate(savedInstanceState);

        boolean isDark = (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        int bgColor = Color.parseColor(isDark ? "#0B1120" : "#F2F4F8");

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(bgColor);
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                v.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isDark);
            controller.setAppearanceLightNavigationBars(!isDark);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER);
            getBridge().getWebView().setBackgroundColor(bgColor);
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){ return typeof window.__kaoyanHandleBack === 'function' ? window.__kaoyanHandleBack() : false; })()",
                        value -> {
                            if (!"true".equals(value)) {
                                setEnabled(false);
                                getOnBackPressedDispatcher().onBackPressed();
                                setEnabled(true);
                            }
                        }
                    );
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });
    }

    /**
     * When installing a newer native APK over an older one, discard any stale
     * extracted OTA bundle from the previous version while preserving SQLite data.
     */
    private void clearStaleOtaIfApkUpgraded() {
        try {
            SharedPreferences nativePrefs = getSharedPreferences(NATIVE_PREFS_NAME, Activity.MODE_PRIVATE);
            int recorded = nativePrefs.getInt(KEY_APK_VERSION, -1);
            if (recorded != NATIVE_APK_VERSION_CODE) {
                SharedPreferences webPrefs = getSharedPreferences(
                        WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
                webPrefs.edit().remove(WebView.CAP_SERVER_PATH).commit();
                deleteDirRecursive(new File(getFilesDir(), "ota"));
                nativePrefs.edit().putInt(KEY_APK_VERSION, NATIVE_APK_VERSION_CODE).commit();
            }
        } catch (Exception ignored) {
        }
    }

    private void deleteDirRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] children = f.listFiles();
            if (children != null) {
                for (File c : children) deleteDirRecursive(c);
            }
        }
        f.delete();
    }
}
