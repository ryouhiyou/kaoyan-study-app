import { Capacitor, registerPlugin } from '@capacitor/core';

const OtaUpdater = registerPlugin('OtaUpdater');

export const DEFAULT_OTA_URL =
  'https://github.com/ryouhiyou/kaoyan-study-app/releases/download/ota-latest/update.zip';

export async function getOtaStatus() {
  if (!Capacitor.isNativePlatform()) {
    return { mode: 'web', path: '', appVersion: '3.0' };
  }
  try {
    return await OtaUpdater.getStatus();
  } catch (e) {
    return { mode: 'builtin', path: '', appVersion: '3.0' };
  }
}

export async function applyOtaUrl(url) {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('热更新仅在手机 APK 内可用，网页预览刷新页面即可');
  }
  return OtaUpdater.applyZipUrl({ url });
}

export async function applyOtaZipFile(file) {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('热更新仅在手机 APK 内可用');
  }
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取压缩包失败'));
    reader.readAsDataURL(file);
  });
  return OtaUpdater.applyZipBase64({ base64 });
}

export async function resetOtaBuiltin() {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('仅在手机 APK 内可用');
  }
  return OtaUpdater.resetToBuiltin();
}
