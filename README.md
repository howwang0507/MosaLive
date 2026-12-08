<p align="center"><img src="desktop/build/icon.png" width="96" alt="MosaLive 圖示"></p>

<h1 align="center">MosaLive</h1>

<p align="center"><b>聽不到、聽不懂的直播，都能看字幕。</b><br>
Windows 本機即時字幕：免費、開源，聲音和文字都不會上傳雲端。</p>

---

MosaLive 會擷取你正在看的 Chrome 分頁聲音，在你自己的電腦上即時轉成字幕，疊在影片下方：

- **華語直播** → 華語字幕，適合聽不到或聽不清楚的人，也能和手語翻譯一起看。
- **外語直播**（英文、日文、韓文等）→ 繁體中文字幕，或原文＋繁中雙字幕。

語音辨識使用 Faster-Whisper large-v3-turbo，翻譯使用 Ollama 的 gemma3:4b，全部在本機的 NVIDIA 顯示卡上執行。

## 功能

- 任何在 Chrome 播放的直播或影片都能用，不需要等平台或實況主開字幕。
- 三種顯示：只顯示繁中、只顯示原文、原文＋繁中雙字幕。
- 講者說完約 1 秒出現定稿字幕（見下方「實測數據」）；也可以先顯示暫定字幕。
- 字級、背景深淺、位置都能調整；字幕框可以移動、點擊穿透、從字幕框直接關閉。
- 三種使用情境一鍵切換：追實況（低延遲）、專心追劇（字幕不跳動）、學外語（雙字幕、停留較久）。
- 錯過一句可以回看：字幕框的「歷史」顯示最近 10 句並可複製；滑鼠停在字幕上，字幕就不會消失。
- 懂直播用語（例如 Twitch 的 chat 會翻成「聊天室」），並檢查數字與否定詞有沒有翻錯。
- 播放器跳播、換片、廣告插播時會清掉舊音訊，不會出現過期字幕。
- 本機服務只接受 MosaLive 自己的擴充功能，其他擴充功能或網頁無法使用。
- Windows 桌面 App：一鍵安裝需要的元件、啟動／停止服務、教你載入 Chrome 擴充功能。

## 下載

到本頁右側的 **[Releases](https://github.com/howwang0507/MosaLive/releases)** 下載最新版：

| 檔案 | 用途 |
| --- | --- |
| `MosaLive-Setup-<版本>.exe` | Windows 安裝檔（桌面 App＋字幕服務） |
| `MosaLive-Chrome-Extension-<版本>.zip` | Chrome 擴充功能（安裝檔裡也有一份） |
| `SHA256SUMS.txt` | 檔案校驗碼，可確認下載的檔案沒有被竄改 |

## 下載與安裝前請先看

### 電腦需求

| 項目 | 需求 |
| --- | --- |
| 系統 | Windows 10／11 64 位元（不支援 Mac、手機） |
| 顯示卡 | NVIDIA，**建議 8 GB 以上**顯示卡記憶體 |
| 只有 4 GB 顯示卡 | 只能用「只顯示原文」（華語字幕）；翻譯模式會太慢而逾時 |
| 硬碟 | 約 15 GB 可用空間 |
| 網路 | 第一次要下載 Python 套件與模型，合計約 8 GB 以上 |
| 瀏覽器 | Google Chrome（擷取分頁聲音用） |

### 一定要知道的注意事項

- **Windows 11「智慧型應用程式控制」（Smart App Control）開啟時無法執行。** 語音辨識需要的元件沒有數位簽章，會被系統擋下。檢查位置：「Windows 安全性 → 應用程式與瀏覽器控制 → 智慧型應用程式控制設定」。關閉後**無法再開啟**（除非重灌 Windows），請自行評估。
- **Windows 可能跳出 SmartScreen 藍色警告。** 本專案沒有購買程式碼簽章，按「其他資訊」→「仍要執行」即可。
- **啟動後會占用顯示卡。** 玩遊戲或做其他吃顯示卡的事之前，請在 MosaLive App（或右下角系統匣圖示）按「立即釋放顯示卡記憶體」。原始碼版請關閉服務視窗，再執行 `ollama stop gemma3:4b`。
- **所有聲音與文字都在你的電腦上處理，不會上傳雲端。** 只有第一次安裝時需要網路下載套件和模型。詳見 [PRIVACY.md](PRIVACY.md)。
- **字幕是機器產生的，可能有錯。** 目前公開的準確度數據來自英文素材；華語字幕的準確度尚未量測。重要資訊（例如停班停課、防災訊息）請以官方公告為準。
- **台語、客語目前不支援。**

## 快速開始（安裝版）

1. 執行 `MosaLive-Setup-<版本>.exe`，閱讀說明後按「我同意」並完成安裝。
2. 打開 MosaLive。第一次會列出需要下載的元件，按「開始安裝」，等它依序完成。
3. 上方顯示「字幕服務已就緒」後，照 App 裡「安裝 Chrome 擴充功能」的四個步驟載入擴充功能（只要做一次）。
4. 在 Chrome 播放直播或影片，點 MosaLive 圖示，按「翻譯此分頁」。

### Chrome 擴充功能怎麼裝

擴充功能尚未上架 Chrome 線上應用程式商店，需要手動載入一次：

1. Chrome 開啟 `chrome://extensions`，打開右上角「開發人員模式」。
2. 點「載入未封裝項目」，選擇擴充功能資料夾（從 0.4.1 或更早版本更新時，請先移除舊的 MosaLive 擴充功能再載入）（安裝版在 `%LOCALAPPDATA%\MosaLive\chrome-extension`；原始碼版是本專案的 `extension` 資料夾）。
3. 播放直播或影片，點 MosaLive 圖示，按「翻譯此分頁」。

Chrome 規定必須由使用者在要翻譯的分頁上親自按下，系統只會擷取這個分頁的聲音，不會擷取麥克風或其他程式。

## 常見問題

**一定要 NVIDIA 顯示卡嗎？**
是。語音辨識和翻譯都在你的電腦上跑，需要 NVIDIA 顯示卡才夠快。8 GB 可以同時跑辨識和翻譯；4 GB 只夠「只顯示原文」。

**字幕會慢多少？**
在 RTX 4060 Ti 8 GB 上用 Twitch 直播錄影實測，講者說完到字幕定稿約 1 秒。大部分延遲是在等講者把話說完，不是模型太慢。其他顯示卡尚未實測。

**華語字幕準嗎？**
還沒有正式量測。目前公開的錯字率是英文素材的數據。

**和 Chrome、Windows 內建的即時字幕有什麼不同？**
如果只需要華語字幕，Windows 11 內建的「即時輔助字幕」已經能做，而且不用安裝。MosaLive 的重點是外語翻成繁體中文、原文＋繁中雙字幕疊在影片上，而且辨識和翻譯都在本機。

**為什麼要打開「開發人員模式」？**
擴充功能還沒上架 Chrome 線上應用程式商店，Chrome 只允許用這個方式載入。

**怎麼完全移除？**
在 Windows「設定 → 應用程式」解除安裝 MosaLive。解除安裝時會逐項詢問，選「是」才會刪除，選「否」就保留：

1. MosaLive 的 Python 環境、紀錄與設定（`%LOCALAPPDATA%\MosaLive`、`%APPDATA%\MosaLive`，約 3–4 GB）
2. 模型：語音辨識 large-v3-turbo 與翻譯 gemma3:4b（約 5 GB）
3. Ollama 程式，以及 Ollama 裡所有已下載的模型
4. Python 3.11

其他程式或專案也在用 Ollama 或 Python 的話，請選「否」。最後到 `chrome://extensions` 移除 MosaLive 擴充功能（Chrome 不允許其他程式代為移除）。

## 實測數據

以下都是少數幾次在 RTX 4060 Ti 8 GB 上的實測，不是保證值：

| 項目 | 結果 | 條件 |
| --- | --- | --- |
| 講者說完 → 字幕定稿 | 每分鐘中位數 1.0–1.3 秒 | Twitch 英文直播錄影 10 分鐘，真實 Chrome 擷取（2026-11-09） |
| 英文辨識錯字率（WER） | 8.25%（舊設定 16.31%） | FLEURS 英文 126 句，各設定單次重播 |
| 翻譯異常字幕 | 0 句（舊翻譯模型 14 句） | 同上 |
| 顯示卡記憶體 | 峰值約 6.1 GB | 含 Chrome 播放影片 |
| RTX 3050 Laptop 4 GB | 只顯示原文可運作；翻譯逾時 | 2026-12-01 |

## 從原始碼執行（開發者）

1. 安裝 Python 3.11、Node.js 22 以上、Ollama、Chrome。
2. 執行 `INSTALL_WINDOWS.bat` 安裝 Python 套件，並下載 gemma3:4b、qwen2.5:7b 與 large-v3-turbo。
3. 執行 `CHECK_ENV.bat` 檢查環境；需要真模型抽測時執行 `CHECK_REAL_MODEL.bat`。
4. 執行 `START_WINDOWS.bat`，等畫面顯示 `READY`，再照上面的步驟載入 `extension` 資料夾。

桌面 App：`START_DESKTOP_APP.bat` 從原始碼執行，`BUILD_DESKTOP_APP.bat` 打包安裝檔與發佈檔案。詳見 [docs/DESKTOP_APP.md](docs/DESKTOP_APP.md)。

| 啟動檔 | 辨識 | 翻譯 | 用途 |
| --- | --- | --- | --- |
| `START_WINDOWS.bat` | large-v3-turbo | gemma3:4b | 預設；找不到 turbo 時改用 small，不會自動下載 |
| `START_WINDOWS_4GB.bat` | large-v3-turbo | 不預先載入 | 4 GB 顯示卡，只用「只顯示原文」 |
| `START_WINDOWS_SMALL_QWEN.bat` | small | qwen2.5:7b | 先前的預設 |
| `START_WINDOWS_CPU_ASR.bat` | small（CPU） | gemma3:4b | 沒有可用的 NVIDIA 顯示卡（很慢） |

修改擴充功能程式後，要在 `chrome://extensions` 按「重新載入」，並重新整理影音分頁。

### 架構

```text
Chrome 分頁聲音（tabCapture）
  → AudioWorklet（16 kHz 單聲道）
  → Node 橋接服務 127.0.0.1:8787
  → Python 推論服務 127.0.0.1:8790（Silero VAD＋Faster-Whisper）
  → Ollama gemma3:4b 翻譯＋品質檢查
  → 字幕疊回原分頁
```

詳見 [ARCHITECTURE.md](ARCHITECTURE.md)。

## 已知限制

- 收音單位是整個分頁；同一分頁有多個播放器時聲音會混在一起。
- Twitch 以外的網站尚未全部完成真人實播驗收。
- 口音、背景音、同音詞與人名地名等專有名詞仍可能聽錯；翻譯無法修正辨識錯誤。
- 遊戲、Chrome 與模型共用顯示卡，資源不足時延遲會變長。
- 台語、客語尚未支援；華語準確度尚未量測。
- 只有 Windows 版。

## 文件

- [WINDOWS_README.md](WINDOWS_README.md)：原始碼版的安裝、啟動與排錯。
- [docs/DESKTOP_APP.md](docs/DESKTOP_APP.md)：桌面 App 與打包方式。
- [ARCHITECTURE.md](ARCHITECTURE.md)：資料流與設計。
- [PRIVACY.md](PRIVACY.md)：隱私說明。
- [CHANGELOG.md](CHANGELOG.md)：版本更新紀錄。
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)：第三方元件與授權。

## 回報問題

請到 [Issues](https://github.com/howwang0507/MosaLive/issues) 開一則問題，寫下發生了什麼、怎麼重現，並附上 MosaLive 版本、顯示卡型號與 `%LOCALAPPDATA%\MosaLive\logs\service.log`。紀錄檔不含辨識出的文字，但請先自己看過再上傳。

## 授權

MosaLive 的程式碼以 [MIT 授權](LICENSE) 釋出，可以免費使用、修改與再發佈。

模型權重、Python、Ollama、CUDA 元件等第三方軟體不包含在本專案中，安裝時另外下載，並適用各自的授權條款（見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）。本專案使用的是公開的開源模型，不是自行訓練的模型。

作者：MingHao Wang（[@howwang0507](https://github.com/howwang0507)）
