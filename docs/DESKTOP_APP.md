# MosaLive 桌面版（Windows App）

更新日期：2026-12-06。版本 0.4.1。

## 這是什麼

MosaLive 的 Windows 安裝程式與服務管理員。主要用法仍是 **Chrome 擴充功能擷取網頁分頁的聲音**；桌面 App 負責「後台」：

- **安裝精靈**：下載 `MosaLive-Setup-<版本>.exe` → 閱讀並按「我同意」→ 選安裝位置 → 安裝。
- **第一次打開只問一次**：列出要下載的元件（Python、Ollama、Python 套件與 GPU 元件、翻譯模型、語音辨識模型，合計約 8 GB 以上），按「開始安裝」後依序自動完成，畫面顯示進度；中途關掉，下次打開會從還沒完成的項目繼續。
- **環境檢查**：NVIDIA 顯示卡與記憶體（4 GB 只能用「只顯示原文」）、Windows 11 智慧型應用程式控制、Python 環境、GPU 元件、Ollama 與兩個模型。
- **字幕服務**：啟動／停止服務，開 App 時可自動啟動；關閉 App 時預設停止服務、釋放顯示卡。系統匣圖示顯示服務狀態。
- **Chrome 擴充功能安裝教學**：App 會把擴充功能複製到 `%LOCALAPPDATA%\MosaLive\chrome-extension`（更新 App 時路徑不變），並提供「複製 chrome://extensions」與「打開資料夾」按鈕。
- **進階（選用）**：不用 Chrome，擷取整台電腦的聲音（Windows loopback），字幕顯示在所有視窗上方的字幕框。適合 YouTube App、會議軟體、本機影片。

辨識與翻譯仍是原本的本機服務（`windows/launch.py` → `windows/models.py` 與 `server.mjs`），模型、VAD、斷句與預設值都沒有改：Faster-Whisper large-v3-turbo＋Ollama gemma3:4b＋3.5 秒軟切點。

## 給使用者：安裝與第一次使用

1. 執行 `MosaLive-Setup-<版本>.exe`。沒有數位簽章，若出現 SmartScreen 警告，按「其他資訊」→「仍要執行」。
2. 閱讀安裝說明，按「我同意」，完成安裝（裝在使用者自己的資料夾，不需要系統管理員）。
3. 打開 MosaLive，第一次會詢問是否下載需要的元件，按「開始安裝」。
4. 上方顯示「字幕服務已就緒」後，照「安裝 Chrome 擴充功能」四個步驟載入擴充功能（只要做一次）。
5. 在 Chrome 播放直播，點 MosaLive 圖示，按「翻譯此分頁」。

若「環境檢查」顯示**智慧型應用程式控制已開啟**，MosaLive 無法執行。按「打開設定」可前往 Windows 安全性；是否關閉由電腦擁有者決定，關閉後無法再開啟。

## 給開發者：從原始碼執行與打包

- 從原始碼執行：雙擊 `START_DESKTOP_APP.bat`（第一次會 `npm install`）。開發模式直接使用專案裡現有的 `.venv-gpu-test` 或 `.venv-win`。
- 打包發佈檔：雙擊 `BUILD_DESKTOP_APP.bat`，會先跑單元測試，再在 `dist\desktop` 產生安裝檔 `MosaLive-Setup-<版本>.exe`、`MosaLive-Chrome-Extension-<版本>.zip`、`SHA256SUMS.txt` 與 `RELEASE_NOTES.md`，四個檔案直接上傳到 GitHub Release。必須在 Windows 上打包。
- 發佈前：`desktop/package.json`、`extension/manifest.json` 的版本號要一致，`CHANGELOG.md` 要有該版本的段落；單元測試會檢查。
- 單元測試：`cd desktop` 後 `npm test`；啟動器的 `MOSA_NODE` 測試在 `tests/test_launcher_node.py`。

### 檔案位置

| 內容 | 位置 |
|---|---|
| App 程式 | `desktop/`（`main.js` 主程式、`lib/` 服務管理與檢查、`renderer/` 畫面、`build/license.txt` 安裝同意書） |
| 安裝後的服務程式 | 安裝資料夾 `resources\runtime\`（`server.mjs`、`web/`、`windows/*.py`、`extension/` 等） |
| Chrome 擴充功能（載入用） | `%LOCALAPPDATA%\MosaLive\chrome-extension` |
| 安裝版的 Python 環境 | `%LOCALAPPDATA%\MosaLive\python`（更新 App 不會刪除） |
| 服務紀錄 | `%LOCALAPPDATA%\MosaLive\logs\service.log`（超過 2 MB 自動換檔） |
| 設定 | `%APPDATA%\MosaLive\settings.json` |
| 語音辨識模型 | 使用者的 Hugging Face 快取（`launch.py` 原本就會找這裡） |

### 設計重點

- **不重寫服務**：App 直接執行 `windows/launch.py`，沿用它的 Ollama 檢查、模型選擇、當機重啟與預設值。`launch.py` 讀取 `MOSA_NODE`，讓 `server.mjs` 改用 App 內建的 Node（Electron），不必另外安裝 Node.js。
- **Chrome 擴充功能照舊**：橋接服務本來就接受擴充功能的連線，App 只負責讓服務在背景執行。Chrome 不允許其他程式自動安裝未上架的擴充功能，所以需要使用者手動載入一次。
- **字幕管線共用**：進階模式直接載入 `web/engine.js`、`web/live-client.js`、`web/worklet.js`，與瀏覽器測試頁是同一份程式。
- **不改橋接服務的安全檢查**：App 的請求由主程式轉送（`mosalive://app/api/...` → `127.0.0.1:8787`），只開放 `/live/frame` 與 `/health`。
- **釋放顯示卡**：「立即釋放顯示卡記憶體」、停止服務與關閉 App，都會用 Ollama 的 `keep_alive: 0` 立刻卸載翻譯模型（Ollama 本身保持執行）。服務若是由 `START_WINDOWS.bat` 啟動的，App 只卸載翻譯模型，並提示關閉那個視窗。
- **停止服務不會關掉 Ollama**：先列出 `launch.py` 的子程序，結束它們（Ollama 除外），再結束 `launch.py`。
- **解除安裝逐項詢問**（`desktop/build/uninstaller.nsh`）：MosaLive 資料、模型、Ollama、Python 3.11 各問一次，選「是」才刪；Ollama 與 Python 用 winget 解除安裝（Ollama 找不到 winget 時改用它自己的解除安裝程式）。更新版本與靜默解除安裝時不問、不刪。
- **下載一定先問**：第一次開啟問一次，或按單項「安裝」時再確認；開啟網頁（驅動程式、Windows 安全性）不需要確認。

## 已驗證與尚未驗證

已驗證（Linux 雲端環境，模擬的橋接服務）：

- `desktop` 單元測試 24 項通過（含智慧型應用程式控制判讀、4 GB 顯示卡限制、安裝順序、停止服務不關 Ollama）。
- 用 Electron 實際開啟 App：第一次開啟的安裝詢問、擴充功能複製與「複製網址」、服務就緒畫面、進階模式的測試音訊 → 字幕框顯示與收起，畫面沒有錯誤訊息；打包後的檔案包含 `extension/`。

已在 Windows 實測（RTX 3050 Laptop 4 GB，2026-12-01，用原本的啟動器）：智慧型應用程式控制開啟時語音辨識元件被擋；關閉後「只顯示原文」可運作，翻譯模式因 gemma3:4b 一半跑在 CPU 而逾時。

尚未驗證：

- 安裝精靈（含同意頁）實際在 Windows 上的畫面與流程。
- App 在 Windows 上啟動服務、第一次自動安裝、Chrome 擴充功能搭配 App 使用的完整流程。
- 進階模式的 Windows 系統音訊擷取與透明字幕框。

## 已知限制

- 擴充功能尚未上架 Chrome 線上應用程式商店，需要「開發人員模式」手動載入一次；App 更新後要在 `chrome://extensions` 按重新載入。
- 顯示卡記憶體不足 6 GB 時，App 啟動服務會跳過翻譯模型暖機（`MOSA_NMT_WARMUP=0`，等同 `START_WINDOWS_4GB.bat`）；這時請用「只顯示原文」，切到翻譯仍會很慢。
- 仍需要 NVIDIA 顯示卡（建議 8 GB）。App 沒有提供 CPU 模式。
- 只有 Windows 版，沒有手機版。
