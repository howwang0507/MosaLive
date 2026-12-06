# MosaLive 隱私說明

更新日期：2026-12-06

MosaLive 在你自己的 Windows 電腦上執行。本專案**沒有伺服器**，也**沒有任何追蹤、統計或回傳功能**。

## 處理了什麼

| 資料 | 怎麼處理 | 存在哪裡 |
| --- | --- | --- |
| 分頁聲音 | Chrome 擴充功能在你按下「翻譯此分頁」後擷取，送到本機服務（`127.0.0.1`）辨識 | 只在記憶體中短暫保留（最多約 16 秒緩衝），不寫入檔案 |
| 辨識文字與翻譯 | 在本機產生，顯示在字幕框 | 不寫入檔案；只有你主動「回報錯誤」時，最近的字幕與修正會存在 Chrome 本機儲存（最多 30 筆） |
| 字幕設定 | 字級、顯示方式等偏好 | Chrome 本機儲存；桌面 App 存在 `%APPDATA%\MosaLive\settings.json` |
| 服務紀錄 | 啟動狀態、錯誤類型、耗時 | `%LOCALAPPDATA%\MosaLive\logs\service.log`；刻意不記錄辨識出的文字 |

本機服務只接受來自這台電腦（`127.0.0.1`）的連線，不會開放給區域網路或網際網路。

## 什麼時候會連網

- **安裝元件時**（你在 App 按下「開始安裝」或單項「安裝」後）：從 winget／Python 官方、PyPI、Hugging Face、Ollama 下載 Python、套件與模型。這些服務各有自己的隱私政策。
- **你看的直播或影片本身**：由影音平台提供，跟 MosaLive 無關。

除此之外，MosaLive 不會主動連線到任何地方。

## 第三方軟體

Ollama、Python 套件與模型由各自的開發者提供，適用各自的條款，見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 有疑問

請到 [GitHub Issues](https://github.com/howwang0507/MosaLive/issues) 提出。
