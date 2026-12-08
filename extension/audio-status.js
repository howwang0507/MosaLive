export function audioInputStatus(active, audio, now = Date.now()) {
 if (!active) return {label:'尚未開始收音', help:'播放影音後，按「翻譯此分頁」。', level:0};
 if (!audio || !Number.isFinite(audio.rms_dbfs) || !Number.isFinite(audio.observed_at)) {
  return {label:'等待分頁音訊', help:'請確認所選分頁正在播放。', level:0};
 }
 if (now - audio.observed_at > 2500) {
  return {label:'暫時沒收到音訊', help:'請確認影片播放與音訊分享狀態，需要時重新接續字幕。', level:0};
 }
 const level = Math.max(0, Math.min(1, (audio.rms_dbfs + 70) / 55));
 if (audio.rms_dbfs <= -70) return {label:'目前接近靜音', help:'若影片正在說話，請檢查播放器是否靜音或音量過低。', level};
 if (audio.rms_dbfs < -45) return {label:'收到聲音，音量偏低', help:'若持續沒有字幕，可提高影片播放器音量。', level};
 return {label:'正在收到分頁聲音', help:'字幕處理進度顯示在上方。', level};
}
