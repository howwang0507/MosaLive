// Shared main-player picker for overlay.js (caption position) and playback.js (reset events).
// Injected as a classic content script before them, so it hangs on globalThis and tolerates re-injection.
(()=>{
 if(typeof globalThis.__mosaPickPlayer==='function')return;
 // Site players first: Twitch also renders muted preview/chat videos that must never win.
 const SITE=['[data-a-target="video-player"] video','video.html5-main-video','.bpx-player-video-wrap video','#bilibili-player video'];
 const area=v=>{try{const r=v.getBoundingClientRect?.();return r?Math.max(0,r.width)*Math.max(0,r.height):0;}catch{return 0;}};
 const playing=v=>v.paused===false&&v.ended!==true;
 function collect(root,out,depth){
  if(!root?.querySelectorAll)return out;
  for(const v of root.querySelectorAll('video'))out.push(v);
  // Open shadow roots only, and only when the light DOM had nothing: walking every element is costly.
  if(!out.length&&depth<3)for(const el of root.querySelectorAll('*'))if(el.shadowRoot){collect(el.shadowRoot,out,depth+1);if(out.length)break;}
  return out;
 }
 // playback.js rescans on every DOM mutation: walk shadow roots at most every 2 s per document.
 let shadowAt=-Infinity,shadowDoc=null,shadowHit=[];
 function inShadow(doc){
  const now=Date.now();
  if(doc!==shadowDoc||now-shadowAt>=2000){shadowDoc=doc;shadowAt=now;shadowHit=[];
   for(const el of doc.querySelectorAll('*'))if(el.shadowRoot){collect(el.shadowRoot,shadowHit,1);if(shadowHit.length)break;}}
  return shadowHit.filter(v=>v.isConnected!==false);
 }
 function pick(doc=globalThis.document){
  if(!doc?.querySelector)return null;
  for(const selector of SITE){const v=doc.querySelector(selector);if(v)return v;}
  let all=[...(doc.querySelectorAll?.('video')||[])];
  if(!all.length&&doc.querySelectorAll)all=inShadow(doc);
  if(all.length<2)return all[0]||doc.querySelector('video')||null;
  // Prefer a video that is playing, then the largest one on screen; ties keep document order.
  let best=all[0],score=[playing(best)?1:0,area(best)];
  for(const v of all.slice(1)){const s=[playing(v)?1:0,area(v)];if(s[0]>score[0]||(s[0]===score[0]&&s[1]>score[1])){best=v;score=s;}}
  return best;
 }
 globalThis.__mosaPickPlayer=pick;
})();
