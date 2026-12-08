import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

async function overlay(saved={}){
 const nodes=new Map(),timers=new Map(),copied=[];let message,savedSettings,now=0,nextId=0;
 function advance(ms){now+=ms;for(const [id,t] of timers)if(t.at<=now){timers.delete(id);t.fn();}}
 const node=()=>{const attrs=new Map();return {style:{},hidden:false,textContent:'',children:[],
  prepend(){},append(...c){this.children.push(...c);},replaceChildren(...c){this.children=c;},
  setAttribute(k,v){attrs.set(k,v);},getAttribute(k){return attrs.get(k);},removeAttribute(k){attrs.delete(k);},
  getBoundingClientRect:()=>({width:600,height:100,left:0,top:0})};};
 const shadow={querySelector(selector){if(!nodes.has(selector))nodes.set(selector,node());return nodes.get(selector);},append(){}};
 const host={...node(),attachShadow:()=>shadow};let first=true;
 vm.runInNewContext(readFileSync(new URL('../extension/overlay.js',import.meta.url),'utf8'),{
  window:{innerWidth:1200,innerHeight:800,addEventListener(){}},
  document:{createElement:()=>{if(first){first=false;return host;}return node();},querySelector:()=>null,body:{append(){}},addEventListener(){}},
  navigator:{clipboard:{writeText:async t=>{copied.push(t);}}},
  innerWidth:1200,innerHeight:800,performance:{now:()=>now},setInterval:()=>0,clearInterval(){},
  ResizeObserver:class{observe(){}},clearTimeout(id){timers.delete(id);},setTimeout(fn,ms){const id=++nextId;timers.set(id,{fn,at:now+ms});return id;},
  chrome:{runtime:{sendMessage:async m=>{if(m.type==='set')savedSettings={...m.settings};return {ok:true,settings:saved};},onMessage:{addListener(fn){message=fn;}}}}
 });
 await new Promise(resolve=>setImmediate(resolve));
 return {nodes,message,advance,copied,getSaved:()=>{advance(120);return savedSettings;}};
}
const final=(message,seq,original,translation)=>message({target:'overlay',type:'final',seq,original,translation});
const texts=li=>li.children[0].children.map(c=>c.textContent);

test('history starts collapsed, keeps the last 10 finals newest first, and copies one line',async()=>{
 const {nodes,message,copied}=await overlay();
 assert.equal(nodes.get('.history').hidden,true);
 assert.equal(nodes.get('.history-toggle').getAttribute('aria-expanded'),'false');
 nodes.get('.history-toggle').onclick();
 assert.equal(nodes.get('.history').hidden,false);
 assert.equal(nodes.get('.history-list').children[0].textContent,'還沒有定稿字幕');
 for(let i=1;i<=12;i++)final(message,i,'line '+i,'第'+i+'句');
 const items=nodes.get('.history-list').children;
 assert.equal(items.length,10);
 assert.deepEqual(texts(items[0]),['line 12','第12句']);
 assert.deepEqual(texts(items[9]),['line 3','第3句']);
 items[0].children[1].onclick();await new Promise(r=>setImmediate(r));
 assert.deepEqual(copied,['line 12\n第12句']);
 nodes.get('.history-toggle').onclick();
 assert.equal(nodes.get('.history').hidden,true);
 assert.equal(getSavedKeys(await overlay()).includes('history'),false);
});
function getSavedKeys(o){o.nodes.get('.size').oninput({target:{value:24}});return Object.keys(o.getSaved());}

test('partials and empty finals are not remembered',async()=>{
 const {nodes,message}=await overlay();
 message({target:'overlay',type:'partial',seq:1,original:'draft',translation:'草稿'});
 final(message,2,'','');
 nodes.get('.history-toggle').onclick();
 assert.equal(nodes.get('.history-list').children[0].className,'empty');
});

test('hovering keeps the caption until the pointer leaves, then the hold restarts',async()=>{
 const {nodes,message,advance}=await overlay({holdMs:3000});
 final(message,1,'Hi','你好');
 advance(1000);nodes.get('.box').onmouseenter();
 advance(10000);assert.equal(nodes.get('.translated').textContent,'你好');
 final(message,2,'Next','下一句');advance(10000);
 assert.equal(nodes.get('.translated').textContent,'下一句');
 nodes.get('.box').onmouseleave();
 advance(2999);assert.equal(nodes.get('.translated').textContent,'下一句');
 advance(1);assert.equal(nodes.get('.translated').textContent,'');
});

test('click-through mode never pauses on hover and turning it on releases a paused caption',async()=>{
 const {nodes,message,advance}=await overlay({holdMs:3000,clickThrough:true});
 final(message,1,'Hi','你好');
 nodes.get('.box').onmouseenter();advance(3000);
 assert.equal(nodes.get('.translated').textContent,'');
 const o=await overlay({holdMs:3000});
 final(o.message,1,'Hi','你好');o.nodes.get('.box').onmouseenter();
 o.message({target:'overlay',type:'toggle-through'});
 o.advance(3000);assert.equal(o.nodes.get('.translated').textContent,'');
 const source=readFileSync(new URL('../extension/overlay.js',import.meta.url),'utf8');
 assert.match(source,/\.through \.history\{display:none!important\}/);
 assert.match(source,/\.through \.bar button\{display:none\}/);
});
