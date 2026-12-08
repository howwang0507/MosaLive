# MosaLive 預覽間隔與軟切點 A/B 實測（2026-12-08）

日期為 2026-12-08（實測橫跨 2026-12-08 晚間至 2026-12-09 凌晨）。這輪在 Windows、RTX 4060 Ti 8 GB 上，以 `main`（`HEAD 4c1ba01`）完成 A／B／C 三組完整重播與 1 分鐘短測；全程未修改任何正式程式、啟動檔或預設值。

## 範圍與環境

- **模型與裝置**：Faster-Whisper `large-v3-turbo`（CUDA `int8_float16`）＋ Ollama `gemma3:4b`。三輪翻譯模型皆為 100% GPU（`gpu_share=1`、`size_mib=2665`、`vram_mib=2665`、`context_length=2048`）。
- **固定參數**：`endpoint_mode=conservative`、停頓 `896 ms`、最長片段 `6016 ms`、`soft_pause_ms=192`、`speculative_final=true`、`breath_cut=false`、`asr_echo_retry=false`、`HF_HUB_OFFLINE=1`、`TRANSFORMERS_OFFLINE=1`、`MOSA_NO_BROWSER=1`。
- **三組實驗變數**（只透過環境變數傳入測試程序）：
  - **A（現行預設）**：`MOSA_PREVIEW_INTERVAL_MS=2000`、`MOSA_SOFT_CUT_MS=3500`
  - **B（縮短預覽間隔）**：`MOSA_PREVIEW_INTERVAL_MS=1000`、`MOSA_SOFT_CUT_MS=3500`
  - **C（縮短預覽＋縮短軟切）**：`MOSA_PREVIEW_INTERVAL_MS=1000`、`MOSA_SOFT_CUT_MS=2500`
- **執行環境**：使用 `.venv-win` 啟動 `windows/launch.py`，每組開始前皆完整停止前一輪服務、確認 `8787`/`8790` 無殘留監聽，並驗證 `/health` 回報 `ready=true`、`restart_required=false`、`asr_loaded=true`、`translation.available=true`、`audio_samples=0`、`finals=0`。三輪服務 `code_revision` 皆為 `3aff4bd02d6268cf`。
- **素材**：既有 FLEURS 英文 126 句串接素材 `quality/eval/baseline-20261024-active-20dBFS/fleurs-en-zh-20min-seed2026-active-20dBFS.manifest.json`（約 21 分 29 秒，時間軸指紋 `1c23e4896191bf2c807e7456106da0cafdc7f5081caf8579ff8d52033cc8032b`），未重建素材。1 分鐘短測使用 `quality/eval/volume-smoke-normalized-20261024/fleurs-en-zh-1min-seed2026-active-20dBFS.manifest.json`。

## 異常與重跑紀錄

- **三組 1 分鐘短測（A-smoke / B-smoke / C-smoke）**：皆正常完成，`dropped=0`。
- **第一次完整 A 中止**：首次啟動完整 A 時，背景同時執行著 `League of Legends.exe`、`VALORANT-Win64-Shipping.exe` 與 `Blitz.exe`，導致開測前顯存已被佔用 `6637 MiB / 8188 MiB`（GPU 使用率 `35%`），重播期間顯存達 `7799 MiB`、GPU 長時間 `97–98%` 滿載，21.5 分鐘送完音訊後於 60 秒排空期限逾時中止（`windows/evaluate_live.mjs:67` `Error: Replay timeout`，退出碼非零）。日誌與 GPU 採樣保留於 `quality/preview-ab-2026-12-A-eval.log.err` 與 `quality/preview-ab-2026-12-A-gpu.csv`，未產生 JSON 結果檔。
- **排除後重跑**：關閉遊戲與 Blitz 後，顯存降至 `992 MiB / 8188 MiB`（GPU 使用率 `2%`），隨即重新完整執行 A（標籤 `A-r2`，輸出 `quality/preview-ab-2026-12-A.json`）、B、C，三組皆順利完成且 `dropped_audio_ms=0`。

## 三組數據比較

### 1. 延遲、改寫率與準確率

| 指標 | A (`2000 / 3500`) | B (`1000 / 3500`) | C (`1000 / 2500`) |
|---|---:|---:|---:|
| 第一個暫定原文出現時間 p50 / p95 (ms) | 1482.8 / 1789.5 | 1490.9 / 1902.5 | 1481.9 / 1865.8 |
| 停句後定稿延遲 `after_speech_ms` p50 / p95 (ms) | 1041.2 / 1534.9 | 1066.9 / 1667.5 | 1027.4 / 1602.3 |
| 語音起點至定稿可用 p50 / p95 (ms) | 5418.4 / 7197.8 | 5461.4 / 7641.1 | 5069.1 / 7491.9 |
| 6 秒硬切（`continuous_limit`）句數 | 59 | 59 | 50 |
| 定稿總句數（`soft_pause` / `continuous_limit` / `silence`） | 231 (133 / 59 / 39) | 231 (133 / 59 / 39) | 249 (177 / 50 / 22) |
| 首版 `stable` 譯文與定稿前綴不一致（11/07 算法） | 60.3% (224 配對) | 61.0% (223 配對) | 59.6% (228 配對) |
| 首版 `any` 譯文與定稿前綴不一致 | 49.3% (229 配對) | 51.5% (229 配對) | 50.4% (244 配對) |
| 首版 `partial` 原文與定稿原文前綴不一致 | 61.47% (142 / 231) | 61.04% (141 / 231) | 55.02% (137 / 249) |
| ASR WER 原始 | 8.25% | 8.25% | 8.32% |
| ASR WER 數字正規化 | 8.10% | 8.10% | 8.17% |
| chrF（文件級） | 29.72 | 29.72 | 29.58 |
| 覆蓋句數 / 漏句 / 需人工複核句數 | 126 / 0 / 4 | 126 / 0 / 4 | 126 / 0 / 4 |

### 2. 顯示卡排隊、Ollama 耗時與 `nvidia-smi` 抽樣

| 指標 | A (`2000 / 3500`) | B (`1000 / 3500`) | C (`1000 / 2500`) |
|---|---:|---:|---:|
| `/health` `timing.asr_ms` p50 / p95 (ms, 近 200 句) | 344 / 671 | 359 / 703 | 344 / 703 |
| `/health` `timing.nmt_queue_ms` p50 / p95 (ms) | 0 / 0 | 0 / 0 | 0 / 0 |
| `/health` `timing.nmt_ms` p50 / p95 (ms) | 282 / 547 | 282 / 687 | 266 / 687 |
| `/health` `ollama.first_token_ms` p50 / p95 (ms) | 94 / 203 | 94 / 219 | 94 / 203 |
| `/health` `ollama.wall_ms` p50 / p95 (ms) | 219 / 516 | 219 / 672 | 204 / 672 |
| `/health` `ollama.tokens_per_second_p50` | 82.8 | 83.5 | 84.0 |
| `nvidia-smi` 顯存峰值 / 平均 (MiB, 各 86 筆) | 6009 / 5863.2 | 5902 / 5823.1 | 5902 / 5811.6 |
| `nvidia-smi` GPU 使用率峰值 / 平均 (%) | 99 / 40.6 | 99 / 35.9 | 99 / 38.8 |

*(註：`/health` 的 `timing` 與 `ollama` 為最近 200 次呼叫的滾動視窗。三組之間 `ollama.tokens_per_second_p50` 差異在 1.5% 內，屬正常波動範圍。)*

## 結論

**B、C 沒有明顯改善，不值得多花算力，建議維持現行正式預設（`MOSA_PREVIEW_INTERVAL_MS=2000`、`MOSA_SOFT_CUT_MS=3500`）。**

1. **首字出現時間沒有變快**：將預覽間隔從 2000 ms 降到 1000 ms（B、C），第一個暫定原文出現的 p50 幾乎沒有變化（A `1482.8 ms`、B `1490.9 ms`、C `1481.9 ms`），`after_speech_ms` p50 也都在 `1027–1067 ms` 之間。
2. **單輪 p95 波動不作為劣化依據**：每組僅完整執行 1 次（126 句素材），p95 只反映少數最慢句子的表現，因此表格中所見的 p95 差異（如首字 p95、`after_speech_ms` p95、`nmt_ms` / `ollama.wall_ms` p95）可能屬於單次執行的隨機波動，不足以推論 B 或 C 較差；若要嚴格比較尾部差異，每組需至少重跑 3 次。
3. **C 組的取捨**：C 將 6 秒硬切從 59 句降到 50 句、首版 `partial` 原文前綴不一致從 `61.47%` 降到 `55.02%`（約少 6.5 個百分點），但代價是定稿總句數從 231 句增加到 249 句（句子切得較碎，翻譯可用上下文變短）。在未做多次重跑與人工語意覆核前，這是一個取捨而非明確淨收益。

## 後續方向

1. **拆解首個暫定原文卡在約 1.48 秒的瓶頸**：既然把 `preview_interval_ms` 縮短到 1000 ms 後首字 p50 仍停在約 `1.48 秒`，代表瓶頸不在預覽間隔；後續應量測並拆解 **VAD 判定開始說話的門檻**、**首段音訊累積長度**、與 **ASR 推論處理時間（p50 `344 ms`／p95 `671 ms`）** 各佔多少，暫不再微調預覽間隔。
2. **優先降低字幕改寫率**：三組首版 `stable` 譯文與定稿前綴不一致都在 **約 60%**（`59.6%–61.0%`），首版 `partial` 原文不一致也達 **55%–61.5%**；如何減少「先顯示又被大幅改寫」的跳動感，對閱讀體驗的影響大於幾十毫秒的參數調整。

## 未驗證事項

- 本輪為 FLEURS 英文朗讀串接音檔重播（`evaluate_live.mjs`），未包含真實 Chrome 分頁擷取、DOM 繪製、Twitch／YouTube／Bilibili 真人實況說話節奏、背景音樂干擾與日韓語料實測。
- 翻譯語意正確性未逐句人工覆核，僅記錄自動 `chrF` 與數字／否定詞標記。

## 產出檔案

- 評測結果：`quality/preview-ab-2026-12-A.json`、`quality/preview-ab-2026-12-B.json`、`quality/preview-ab-2026-12-C.json`、`quality/preview-ab-2026-12-score.json`
- 短測與 GPU／日誌：`quality/preview-ab-2026-12-*-smoke.json`、`quality/preview-ab-2026-12-*-gpu.csv`、`quality/preview-ab-2026-12-*-eval.log*`、`quality/preview-ab-2026-12-*-service.*.log`
- 評分指令：`.venv-win\Scripts\python.exe windows\score_eval.py quality\preview-ab-2026-12-A.json quality\preview-ab-2026-12-B.json quality\preview-ab-2026-12-C.json --save quality\preview-ab-2026-12-score.json`
