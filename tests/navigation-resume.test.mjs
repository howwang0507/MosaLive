import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function setup(){
 let updated,active=true;const events=[];
 const chrome={
  tabs:{onUpdated:{addListener:fn=>updated=fn}},
  runtime:{onMessage:{addListener(){}},getContexts:async()=>[{}],sendMessage:async m=>{
   events.push(m.type);return m.type==='state'?{active,tabId:2}:{ok:true};
  }},
  action:{onClicked:{addListener(){}},setTitle:async()=>{}},
  scripting:{executeScript:async args=>events.push(['inject',args.target.tabId,...args.files])}
 };
 vm.runInNewContext(readFileSync(new URL('../extension/background.js',import.meta.url),'utf8'),{chrome});
 return {updated,events,stop:()=>active=false};
}
test('same-tab channel navigation flushes without stopping capture and restores scripts',async()=>{
 const s=setup();
 await s.updated(2,{status:'loading',url:'https://www.twitch.tv/mira'},{url:'https://www.twitch.tv/mira',status:'loading'});
 assert.deepEqual(s.events,['state','navigation-reset']);s.events.length=0;
 await s.updated(2,{status:'complete'},{url:'https://www.twitch.tv/mira',status:'complete'});
 assert.deepEqual(s.events,['state',['inject',2,'player-pick.js','overlay.js','playback.js']]);
});
test('SPA channel changes restore scripts and unrelated tabs do not reset capture',async()=>{
 const s=setup();
 await s.updated(3,{url:'https://www.twitch.tv/mira'},{status:'complete'});
 assert.deepEqual(s.events,['state']);s.events.length=0;
 await s.updated(2,{url:'https://www.twitch.tv/mira'},{status:'complete'});
 assert.deepEqual(s.events,['state','navigation-reset',['inject',2,'player-pick.js','overlay.js','playback.js']]);
});
test('navigation after manual stop never restarts capture',async()=>{
 const s=setup();s.stop();
 await s.updated(2,{status:'complete'},{url:'https://www.twitch.tv/mira'});
 assert.deepEqual(s.events,['state']);
});
test('offscreen navigation reset requires trusted sender and matching active tab',async()=>{
 let listener,resets=0;const messages=[];
 const source=readFileSync(new URL('../extension/offscreen.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'');
 const context=vm.createContext({SessionStats:class {accept(){}},chrome:{runtime:{
  getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:fn=>listener=fn},
  sendMessage:async m=>messages.push(m)
 }},reset:()=>resets++});
 vm.runInContext(source,context);
 vm.runInContext('tabId=2;halt={resetAudio:reset};',context);
 const send=(tabId,url='chrome-extension://test/background.js')=>new Promise(resolve=>listener({target:'offscreen',type:'navigation-reset',tabId},{url},resolve));
 assert.equal((await send(2,'https://www.twitch.tv/mira')).ok,false);assert.equal(resets,0);
 await send(3);assert.equal(resets,0);
 assert.equal((await send(2)).ok,true);assert.equal(resets,1);
 assert.ok(messages.some(m=>m.clear===true));
});
