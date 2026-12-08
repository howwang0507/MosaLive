import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../extension/player-pick.js',import.meta.url),'utf8');
function load(){const ctx={};vm.createContext(ctx);vm.runInContext(source,ctx);return ctx;}
const video=(name,{paused=true,w=0,h=0}={})=>({name,paused,ended:false,getBoundingClientRect:()=>({width:w,height:h})});
// Minimal DOM: site selectors map to elements; querySelectorAll('video') and ('*') list nodes.
function doc({site={},videos=[],hosts=[]}={}){
 return {querySelector:s=>site[s]||(s==='video'?videos[0]||null:null),
  querySelectorAll:s=>s==='video'?videos:s==='*'?hosts:[]};
}

test('site players win, including Bilibili, so Twitch previews are ignored',()=>{
 const pick=load().__mosaPickPlayer;
 const twitch=video('twitch'),preview=video('preview',{paused:false,w:900,h:500});
 assert.equal(pick(doc({site:{'[data-a-target="video-player"] video':twitch},videos:[preview,twitch]})),twitch);
 const yt=video('yt');assert.equal(pick(doc({site:{'video.html5-main-video':yt},videos:[yt]})),yt);
 const bili=video('bili');assert.equal(pick(doc({site:{'.bpx-player-video-wrap video':bili},videos:[bili]})),bili);
 const old=video('old-bili');assert.equal(pick(doc({site:{'#bilibili-player video':old},videos:[old]})),old);
});

test('generic sites prefer the playing video, then the largest one',()=>{
 const pick=load().__mosaPickPlayer;
 const ad=video('ad',{w:300,h:200}),main=video('main',{paused:false,w:200,h:100});
 assert.equal(pick(doc({videos:[ad,main]})),main);
 const small=video('small',{w:100,h:50}),big=video('big',{w:800,h:450});
 assert.equal(pick(doc({videos:[small,big]})),big);
 const a=video('a',{paused:false,w:400,h:300}),b=video('b',{paused:false,w:800,h:450});
 assert.equal(pick(doc({videos:[a,b]})),b);
 assert.equal(pick(doc({videos:[video('only')]})).name,'only');
 assert.equal(pick(doc()),null);
});

test('videos inside open shadow roots are found when the page has none outside',()=>{
 const pick=load().__mosaPickPlayer;
 const inner=video('inner',{paused:false,w:640,h:360});
 const host={shadowRoot:doc({videos:[inner]})};
 assert.equal(pick(doc({hosts:[{},host]})),inner);
});

test('re-injection keeps the first picker and a missing document is safe',()=>{
 const ctx=load(),first=ctx.__mosaPickPlayer;
 vm.runInContext(source,ctx);
 assert.equal(ctx.__mosaPickPlayer,first);
 assert.equal(first(null),null);
});
