import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

async function overlay(saved={}){
 const nodes=new Map(),timers=new Map(),sent=[];let message,savedSettings,now=0,nextId=0;
 function advance(ms){now+=ms;for(const [id,t] of timers)if(t.at<=now){timers.delete(id);t.fn();}}
 const node=()=>{const attrs=new Map();return {style:{},hidden:false,textContent:'',prepend(){},setAttribute(k,v){attrs.set(k,v);},getAttribute(k){return attrs.get(k);},removeAttribute(k){attrs.delete(k);},getBoundingClientRect:()=>({width:600,height:100,left:0,top:0})};};
 const shadow={querySelector(selector){if(!nodes.has(selector))nodes.set(selector,node());return nodes.get(selector);}};
 const host={...node(),attachShadow:()=>shadow};
 vm.runInNewContext(readFileSync(new URL('../extension/overlay.js',import.meta.url),'utf8'),{
  window:{innerWidth:1200,innerHeight:800,addEventListener(){}},
  document:{createElement:()=>host,querySelector:()=>null,body:{append(){}},addEventListener(){}},
  innerWidth:1200,innerHeight:800,performance:{now:()=>now},setInterval:()=>0,clearInterval(){},
  ResizeObserver:class{observe(){}},clearTimeout(id){timers.delete(id);},setTimeout(fn,ms){const id=++nextId;timers.set(id,{fn,at:now+ms});return id;},
  chrome:{runtime:{sendMessage:async m=>{sent.push(m);if(m.type==='set')savedSettings={...m.settings};return {ok:true,settings:saved};},onMessage:{addListener(fn){message=fn;}}}}
 });
 await new Promise(resolve=>setImmediate(resolve));
 return {nodes,message,sent,getSaved:()=>{advance(120);return savedSettings;}};
}
const pressed=nodes=>['live','watch','learn'].filter(n=>nodes.get('.preset-'+n).getAttribute('aria-pressed')==='true');

test('each scenario button writes its display settings and keeps size and position',async()=>{
 const expected={
  live:{finalOnly:false,stablePreview:true,stableOriginal:false,displayMode:'both',holdMs:3000,review:false},
  watch:{finalOnly:true,stablePreview:false,stableOriginal:false,displayMode:'zh',holdMs:-1,review:false},
  learn:{finalOnly:true,stablePreview:false,stableOriginal:true,displayMode:'both',holdMs:8000,review:false}
 };
 for(const [name,values] of Object.entries(expected)){
  const {nodes,sent,getSaved}=await overlay({size:30,x:.3,y:.4,asrMode:'stream-ja'});
  nodes.get('.preset-'+name).onclick();
  const saved=getSaved();
  for(const [k,v] of Object.entries(values))assert.equal(saved[k],v,name+'.'+k);
  assert.deepEqual([saved.size,saved.x,saved.y,saved.asrMode],[30,.3,.4,'stream-ja']);
  assert.deepEqual(pressed(nodes),[name]);
  assert.match(nodes.get('.scenario-current').textContent,/目前：/);
  assert.ok(sent.some(m=>m.type==='display'&&m.sourceOnly===false));
 }
});

test('a manual change shows custom, and a saved matching setup is recognised on reload',async()=>{
 const {nodes}=await overlay();
 assert.deepEqual(pressed(nodes),[]);assert.equal(nodes.get('.scenario-current').textContent,'目前：自訂');
 nodes.get('.preset-watch').onclick();assert.equal(nodes.get('.scenario-current').textContent,'目前：專心追劇');
 nodes.get('.final-option').onchange({target:{checked:false}});
 assert.deepEqual(pressed(nodes),[]);assert.equal(nodes.get('.scenario-current').textContent,'目前：自訂');
 const again=await overlay({finalOnly:false,stablePreview:true,stableOriginal:false,displayMode:'both',holdMs:3000,review:false});
 assert.deepEqual(pressed(again.nodes),['live']);
});

test('popup presets reach the overlay, including the legacy read name',async()=>{
 const {nodes,message,getSaved}=await overlay();
 message({target:'overlay',type:'apply-preset',preset:'read'});
 assert.equal(getSaved().displayMode,'zh');assert.deepEqual(pressed(nodes),['watch']);
 message({target:'overlay',type:'apply-preset',preset:'original'});assert.equal(getSaved().displayMode,'original');
 message({target:'overlay',type:'apply-preset',preset:'toString'});assert.equal(getSaved().displayMode,'original');
 const html=readFileSync(new URL('../extension/popup.html',import.meta.url),'utf8');
 for(const v of ['live','watch','learn','light','original'])assert.match(html,new RegExp('<option value="'+v+'"'));
});
