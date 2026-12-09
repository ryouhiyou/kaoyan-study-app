# 考研自查计划 App（Android APK + 原生 SQLite 数据库）

这是一个支持 **多学科热扩展（数学二 + 408/英语/政治）** 的离线移动端工程：
- **手机端（APK）**：使用 `@capacitor-community/sqlite` 把数据存入原生 **SQLite 数据库**（清理手机浏览器缓存、重启手机均不会丢失数据）。
- **电脑端预览**：自动回退为浏览器 `IndexedDB`，界面与数据逻辑完全一致。

---

## 一、3 分钟免费云端打包出 `.apk`（GitHub Actions）

本机无需安装十几 GB 的 Android Studio：

1. 在 GitHub 新建一个**私有仓库（Private Repository）**，例如 `kaoyan-study-app`。
2. 在本工程根目录打开终端，把代码推送上去：
   ```bash
   git init
   git add .
   git commit -m "init kaoyan study app"
   git branch -M main
   git remote add origin https://github.com/你的用户名/kaoyan-study-app.git
   git push -u origin main
   ```
3. 打开 GitHub 仓库顶部的 **Actions** 标签页，等待 `Build Android APK` 工作流跑完（约 2–3 分钟）。
4. 点进这次运行记录底部的 **Artifacts**，下载 `kaoyan-study-planner-apk` 压缩包，解压得到 `app-debug.apk`。
5. 把 `app-debug.apk` 发到安卓手机点击安装即可（首次安装需允许“安装未知来源应用”）。

---

## 二、后续怎么零重装加入 408 计划？

**不需要重新编译 APK！**
1. 以后在手机 App 底部点 **「管理」**。
2. 点击 **「体验载入 408 示例包」** 可以先看效果；等我们把完整的《王道408逐日计划包》生成好发给你一个 `.json` 文件，直接点击 **「导入学科包 (.json)」** 或粘贴文本，立刻与数学二同屏管理（各自保留独立章节体检、错题复盘队列和清单）。

---

## 三、本地电脑预览（可选）

```bash
npm run dev
```
然后在浏览器打开终端提示的 `http://localhost:5173` 即可在电脑/手机模拟器视图下试用全部功能。
