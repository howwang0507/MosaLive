# 開源元件與參考來源

本次直接重用已發行的推論元件與模型，沒有將第三方專案冒充為原創。

* faster-whisper 1.2.1（MIT）：https://github.com/SYSTRAN/faster-whisper
  原有辨識引擎，並重用套件附帶的 Silero v6 ONNX 工作階段。
* Silero VAD（MIT）：https://github.com/snakers4/silero-vad
  新流程持續保存每個收音工作階段的神經網路狀態，以人聲機率決定斷句。
* sherpa-onnx 1.13.7（Apache-2.0）：https://github.com/k2-fsa/sherpa-onnx
  僅保留既有實驗程式碼相容性；正式直播主流程使用 Faster-Whisper，
  不載入已移除的說話者模型與多語 Zipformer 模型。
* WhisperStreaming（MIT）：https://github.com/ufal/whisper_streaming
  參考兩次假設共同前綴（LocalAgreement）的公開方法；本次為配合
  現有 Chrome 與 faster-whisper 流程自行實作，未複製上游程式碼。

套件發行物內保留原有授權。licenses/ 另存主要依賴上游授權原文，
不得移除其版權與授權聲明。此清單不代表本專案與任何上游有官方合作。

## 0.3.0 新增來源

* sherpa-onnx 的 OnlineRecognizer / OnlineStream：直接使用已安裝套件的
  串流 Transducer API，依套件 Apache-2.0 授權保留聲明。
* 韓文模型：sherpa-onnx-streaming-zipformer-korean-2024-06-16。
  模型由 [sherpa-onnx 官方 asr-models release](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models)
  下載；實際 URL 與 SHA256 記錄於 `.models/streaming/sources.json`。
  下載包未提供可據以確認的獨立權重授權聲明，不能將推論程式的 Apache-2.0
  直接套用到模型權重。本次在本機評估，程式內提供下載器，不重新打包散布權重。
* 真人評估語料：Google FLEURS，CC-BY-4.0，
  [資料集與引用資訊](https://huggingface.co/datasets/google/fleurs)。
  使用英文、日文、韓文 test split 各前 4 筆；音訊轉成單聲道 16kHz PCM16，
  原始逐字稿保留。這是朗讀語音，不是 Twitch 直播資料，也沒有人工中文譯文。
  所有 row ID、下載 URL、轉檔說明與來源 SHA256 見 `quality/real-manifest.json`。
* pyarrow 21.0.0（Apache-2.0）：只用於讀取評估語料 Parquet，
  不屬於直播執行依賴。[Apache Arrow](https://arrow.apache.org/)。
