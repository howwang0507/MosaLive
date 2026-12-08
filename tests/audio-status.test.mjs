import test from 'node:test';
import assert from 'node:assert/strict';
import {audioInputStatus} from '../extension/audio-status.js';
import {SessionStats} from '../extension/session-stats.js';
import {liveInput} from '../web/live-client.js';

test('input status distinguishes stopped, missing, stale, silent, quiet and audible PCM', () => {
 const now = 10000;
 const status = (active, rms, at = now) => audioInputStatus(active, rms === null ? null : {rms_dbfs:rms, observed_at:at}, now);
 assert.equal(status(false, -20).label, '尚未開始收音');
 assert.equal(status(true, null).label, '等待分頁音訊');
 assert.equal(status(true, -20, now - 3000).label, '暫時沒收到音訊');
 assert.equal(status(true, -96).label, '目前接近靜音');
 assert.equal(status(true, -55).label, '收到聲音，音量偏低');
 assert.equal(status(true, -20).label, '正在收到分頁聲音');
 assert.equal(status(true, NaN).level, 0);
 assert.ok(status(true, -20).level > status(true, -55).level);
});

test('audio feedback stores only the latest measurement and does not replace processing errors', () => {
 let now = 10000;
 const stats = new SessionStats(() => now);
 stats.accept({type:'status',text:'連線中斷，稍後重試'});
 for (let i = 0; i < 1000; i++) {now++; stats.accept({type:'audio-level',rms_dbfs:-30});}
 assert.equal(stats.snapshot().audio.observed_at, now);
 assert.equal(stats.snapshot().audio.rms_dbfs, -30);
 assert.equal(stats.snapshot().status, '連線中斷，稍後重試');
 assert.equal(stats.snapshot().minutes.length, 1);
});

test('normal live input publishes PCM level without changing samples or batch headers', async () => {
 const events = [], requests = [];
 const input = liveInput({base:'http://local',onEvent:e=>events.push(e),request:async (url, options) => {
  requests.push(options);
  return new Response(JSON.stringify({type:'batch_end',safe_samples:options.body.length})+'\n');
 }});
 try {
  input.push(new Float32Array(5120).fill(0.1));
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(Math.abs(events.find(e=>e.type==='audio-level').rms_dbfs + 20) < 0.01);
  assert.equal(requests[0].body[0], 3277);
  assert.equal(requests[0].headers['X-Mosa-ASR'], 'auto');
 } finally {input.stop();}
});
