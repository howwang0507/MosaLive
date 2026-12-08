import { capturePipeline } from '../web/engine.js';
import { CaptionView, holdMs } from './captions.js';

const $ = id => document.getElementById(id);
const mosa = window.mosa;
const API = 'mosalive://app/api';
let settings = {}, status = { phase: 'stopped' }, checks = null, steps = {};
let halt = null, mode = null, starting = false, view = new CaptionView(), clearTimer = null, epoch = 0;

// ---------- captions ----------
function show(caption) {
  clearTimeout(clearTimer);
  mosa.sendCaption(caption);
  if (caption) clearTimer = setTimeout(() => mosa.sendCaption(null), holdMs(caption));
}

function onEvent(e) {
  if (e.type === 'partial' || e.type === 'final') {
    const caption = view.accept(e, settings);
    if (caption) show(caption);
    if (e.type === 'final' && Number.isFinite(e.after_speech_ms)) setLive('字幕顯示中 · 說完到字幕約 ' + (e.after_speech_ms / 1000).toFixed(1) + ' 秒');
    return;
  }
  if (e.type === 'audio-level') { $('meter').style.width = Math.max(0, Math.min(100, (e.rms_dbfs + 60) * 100 / 60)) + '%'; return; }
  if (e.type === 'status' || e.type === 'activity') { setLive(e.text); if (e.clear || e.clearPartial) show(null); }
}

function setLive(text) { $('liveStatus').textContent = text || ''; }

async function systemAudio() {
  // The app answers this request with the computer's own sound (Windows loopback); no picker appears.
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  stream.getVideoTracks().forEach(t => t.stop());
  const audio = stream.getAudioTracks();
  if (!audio.length) throw new Error('沒有取得電腦的聲音。請確認 Windows 有播放裝置，再試一次。');
  return new MediaStream(audio);
}

async function testAudio() {
  const player = $('testAudio');
  player.src = 'mosalive://app/web/test-en.wav'; player.loop = true;
  await player.play();
  return player.captureStream();
}

async function start(kind) {
  if (halt || starting) return;
  starting = true; const token = ++epoch;
  try {
    const stream = kind === 'test' ? await testAudio() : await systemAudio();
    if (token !== epoch) { stream.getTracks().forEach(t => t.stop()); return; }
    view.reset();
    halt = await capturePipeline(stream, { base: API, worklet: 'mosalive://app/web/worklet.js', sourceOnly: settings.displayMode === 'original',
      asrMode: settings.asrMode, quality: false, onEvent: e => { if (token === epoch) onEvent(e); } });
    mode = kind;
    setLive(kind === 'test' ? '正在播放英文測試音訊（循環），字幕會出現在畫面下方的字幕框' : '正在聽電腦播放的聲音…');
    mosa.setCapturing(true);
  } catch (error) {
    setLive('無法開始：' + (error.message || error));
    stopTest();
  } finally { starting = false; render(); }
}

function stopTest() { const p = $('testAudio'); p.pause(); p.removeAttribute('src'); p.load(); }

function stop() {
  epoch++;
  halt?.(); halt = null; mode = null; stopTest();
  show(null); $('meter').style.width = '0';
  setLive('字幕已停止'); mosa.setCapturing(false); render();
}

// ---------- rendering ----------
const PILL = { ready: 'ready', loading: 'loading', starting: 'starting', error: 'error', stopped: 'stopped' };
function render() {
  const ready = status.phase === 'ready';
  $('pill').className = 'pill ' + (PILL[status.phase] || 'stopped');
  $('pillText').textContent = status.text || '';
  $('heroTitle').textContent = ready ? '字幕服務已就緒' : status.phase === 'error' ? '字幕服務出了問題' : ['loading', 'starting'].includes(status.phase) ? '字幕服務啟動中…' : '字幕服務未啟動';
  $('heroHint').textContent = ready ? '在 Chrome 打開直播，點 MosaLive 擴充功能，按「翻譯此分頁」。用完記得停止服務，釋放顯示卡。'
    : status.phase === 'error' ? status.text + '（詳見下方「服務紀錄」）'
    : ['loading', 'starting'].includes(status.phase) ? '第一次載入模型約需 1–2 分鐘，完成後就能在 Chrome 使用。'
    : checks && !checks.ready ? '請先完成下方「環境檢查」裡缺少的項目。' : '按「啟動字幕服務」，就緒後在 Chrome 使用擴充功能。';
  $('toggle').disabled = !halt && (!ready || starting);
  $('toggle').textContent = halt ? '停止整台電腦字幕' : starting ? '開始中…' : '開始整台電腦字幕';
  $('toggle').classList.toggle('stop', Boolean(halt));
  $('test').disabled = Boolean(halt) || !ready || starting;
  if (!halt && !ready) setLive('字幕服務就緒後才能使用');
  else if (!halt && !starting && $('liveStatus').textContent === '字幕服務就緒後才能使用') setLive('');
  $('svcText').textContent = (status.text || '—') + (status.phase !== 'stopped' && !status.owned ? '（由其他視窗啟動）' : '');
  $('svcAsr').textContent = status.asr || '—';
  $('svcNmt').textContent = status.translation || '—';
  $('svcStart').disabled = ['ready', 'loading', 'starting'].includes(status.phase) || (checks && !checks.ready);
  $('svcStart').hidden = ['ready', 'loading', 'starting'].includes(status.phase);
  $('svcStop').disabled = !status.owned;
  $('svcStop').hidden = !status.owned;
}

function renderSettings() {
  for (const id of ['displayMode', 'asrMode']) $(id).value = settings[id];
  for (const id of ['fontSize', 'opacity']) { $(id).value = settings[id]; $(id + 'Out').textContent = settings[id] + (id === 'opacity' ? '%' : ''); }
  for (const id of ['finalOnly', 'locked', 'autoStartService', 'stopServiceOnQuit']) $(id).checked = settings[id];
}

function renderChecks(result) {
  checks = result;
  const list = $('checks'); list.textContent = '';
  for (const c of result.results) {
    const li = document.createElement('li'); li.className = c.level;
    const mark = document.createElement('span'); mark.className = 'mark'; mark.textContent = c.level === 'ok' ? '✓' : c.level === 'warn' ? '!' : '✕';
    const body = document.createElement('div'); body.textContent = c.label;
    const small = document.createElement('small'); small.textContent = c.detail; body.append(small);
    li.append(mark, body);
    if (c.fix && steps[c.fix]) {
      const b = document.createElement('button'); b.className = 'link small'; b.textContent = c.fix === 'gpu-driver' ? '下載' : c.fix === 'smart-app-control' ? '打開設定' : '安裝';
      b.onclick = () => runSetup([c.fix]); li.append(b);
    } else li.append(document.createElement('span'));
    list.append(li);
  }
  const plan = result.plan || [];
  $('setupBox').hidden = !plan.length;
  if (plan.length) $('setupText').textContent = '會依序進行：' + plan.map(id => `${steps[id].label}（${steps[id].size}）`).join('、') + '。需要網路，時間視網路速度而定。';
  render();
  maybeAskConsent();
}

// Opening a page (driver download, Windows Security) needs no confirmation; downloads do.
const OPEN_ONLY = new Set(['gpu-driver', 'smart-app-control']);
async function runSetup(ids, { confirmed = false } = {}) {
  if (!confirmed && !(ids && ids.every(id => OPEN_ONLY.has(id)))) {
    const what = (ids || checks?.plan || []).map(id => `${steps[id].label}（${steps[id].size || '開啟網頁'}）`).join('\n');
    if (!confirm('即將開始：\n' + what + '\n\n需要網路，下載量可能很大。要繼續嗎？')) return;
  }
  $('setupAll').disabled = true;
  try { renderChecks(await mosa.runSetup(ids || null)); }
  catch (error) { $('setupProgressBox').hidden = false; $('setupProgress').textContent = error.message; }
  finally { $('setupAll').disabled = false; }
}

// First launch: one question for everything, then the whole plan runs without more prompts.
let consentShown = false;
function maybeAskConsent() {
  if (consentShown || !('setupPrompted' in settings) || settings.setupPrompted || !checks?.plan?.length) return;
  consentShown = true;
  const list = $('consentList'); list.textContent = '';
  for (const id of checks.plan) { const li = document.createElement('li'); li.textContent = `${steps[id].label}（${steps[id].size}）`; list.append(li); }
  const blockers = checks.results.filter(c => c.level === 'error' && ['sac', 'gpu', 'os'].includes(c.id));
  $('consentWarn').hidden = !blockers.length;
  $('consentWarn').textContent = blockers.map(c => c.label + '：' + c.detail).join('\n') + (blockers.length ? '\n這個問題不解決，裝完也無法使用。' : '');
  $('consent').showModal();
}
$('consentLater').onclick = () => { $('consent').close(); save({ setupPrompted: true }); };
$('consentGo').onclick = () => { $('consent').close(); save({ setupPrompted: true }); runSetup(null, { confirmed: true }); };

function appendLog(line) {
  const pre = $('log'); pre.textContent += line + '\n';
  if (pre.textContent.length > 60000) pre.textContent = pre.textContent.slice(-40000);
  pre.scrollTop = pre.scrollHeight;
}

async function refreshGpu() {
  if (status.phase !== 'ready') { $('svcGpu').textContent = '—'; return; }
  const r = await mosa.resources();
  const g = r?.gpus?.[0];
  $('svcGpu').textContent = g ? `${(g.used_mib / 1024).toFixed(1)} / ${(g.total_mib / 1024).toFixed(1)} GB（整張顯示卡）` : '無法取得';
}

// ---------- wiring ----------
async function save(patch) { settings = await mosa.setSettings(patch); renderSettings(); }

$('toggle').onclick = () => (halt ? stop() : start('system'));
$('test').onclick = () => start('test');
$('displayMode').onchange = e => { save({ displayMode: e.target.value }); halt?.setSourceOnly?.(e.target.value === 'original'); view.reset(); show(null); };
$('asrMode').onchange = e => { save({ asrMode: e.target.value }); halt?.setAsrMode?.(e.target.value); show(null); };
for (const id of ['fontSize', 'opacity']) $(id).oninput = e => save({ [id]: Number(e.target.value) });
for (const id of ['finalOnly', 'locked', 'autoStartService', 'stopServiceOnQuit']) $(id).onchange = e => save({ [id]: e.target.checked });
$('resetOverlay').onclick = () => mosa.resetOverlay();
$('recheck').onclick = async () => { $('checks').innerHTML = '<li class="muted">檢查中…</li>'; renderChecks(await mosa.runChecks()); };
$('setupAll').onclick = () => runSetup(null);
$('svcStart').onclick = async () => { status = await mosa.startService(); render(); };
$('svcStop').onclick = async () => { if (halt) stop(); status = await mosa.stopService(); render(); };
$('openLogs').onclick = () => mosa.openLogs();
$('releaseGpu').onclick = async () => {
  if (halt) stop();
  $('releaseGpu').disabled = true; $('gpuNote').textContent = '釋放中…';
  try {
    const r = await mosa.releaseGpu(); status = r.status; render();
    $('gpuNote').textContent = r.external ? '已卸載翻譯模型。語音辨識服務是由其他視窗啟動的，請關閉那個黑色視窗才會完全釋放。'
      : r.stoppedService ? '已停止字幕服務並卸載翻譯模型，可以放心玩遊戲了。' : '已卸載翻譯模型。';
  } catch (error) { $('gpuNote').textContent = '釋放失敗：' + error.message; }
  finally { $('releaseGpu').disabled = false; }
};
$('copyUrl').onclick = async () => { await mosa.copyExtensionsUrl(); $('copyUrl').textContent = '已複製'; setTimeout(() => { $('copyUrl').textContent = '複製網址'; }, 2000); };
$('openExt').onclick = () => mosa.openExtensionFolder();
async function renderExtension() {
  const info = await mosa.extensionInfo();
  $('extPath').textContent = info.path;
  $('extNote').textContent = info.version ? `擴充功能版本 ${info.version}。App 更新後，請到 chrome://extensions 按 MosaLive 的重新載入。` : '找不到擴充功能檔案，請重新安裝 MosaLive。';
}

mosa.onStatus(s => { status = s; render(); if (s.phase !== 'ready' && halt && mode !== 'test') setLive('字幕服務狀態改變：' + s.text); });
mosa.onLog(appendLog);
mosa.onChecks(renderChecks);
mosa.onSettings(s => { settings = s; renderSettings(); });
mosa.onSetup(p => {
  $('setupProgressBox').hidden = false;
  const step = p.total > 1 ? `第 ${p.index}／${p.total} 項　` : '';
  $('setupProgress').textContent = step + (p.state === 'running' ? '進行中：' + p.label + '…' : p.state === 'done' ? '完成：' + p.label : '失敗：' + p.label + '。' + (p.error || ''));
  $('setupBar').style.width = Math.round(((p.index - (p.state === 'done' ? 0 : 1)) / (p.total || 1)) * 100) + '%';
  if (p.state === 'done' && p.index === p.total) $('setupProgress').textContent = '全部安裝完成，正在啟動字幕服務…';
});
mosa.onCommand(cmd => { if (cmd === 'toggle-capture') { if (halt) stop(); else if (status.phase === 'ready') { $('advanced').open = true; start('system'); } } });
window.addEventListener('beforeunload', () => halt?.());

const state = await mosa.getState();
settings = state.settings; status = state.status; steps = state.steps;
renderSettings(); render();
if (state.checks) renderChecks(state.checks);
renderExtension();
state.log.forEach(appendLog);
setInterval(refreshGpu, 5000);
