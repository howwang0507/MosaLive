import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {server,extensionIdFromKey,allowedExtensionIds} from '../server.mjs';

const manifest=JSON.parse(readFileSync(new URL('../extension/manifest.json',import.meta.url),'utf8'));
// The ID Chrome shows for the unpacked MosaLive extension (derived from manifest.key).
const MOSALIVE_ID='pdgcbaogcbianedejmbbkmijhiiimjki';

test('manifest key gives the fixed MosaLive extension ID',()=>{
 assert.equal(extensionIdFromKey(manifest.key),MOSALIVE_ID);
 assert.deepEqual([...allowedExtensionIds(manifest,{})],[MOSALIVE_ID]);
 const extra='a'.repeat(32);
 assert.deepEqual([...allowedExtensionIds(manifest,{MOSA_EXTENSION_IDS:extra+', not-an-id'})].sort(),[extra,MOSALIVE_ID].sort());
});

test('only MosaLive, the local test page and origin-less callers reach the service',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port,url=`http://127.0.0.1:${port}/health`;
 const status=async origin=>(await fetch(url,origin?{headers:{Origin:origin}}:{})).status;
 try{
  assert.equal(await status(null),200);
  assert.equal(await status('chrome-extension://'+MOSALIVE_ID),200);
  assert.equal(await status('chrome-extension://'+'b'.repeat(32)),403);
  assert.equal(await status('https://example.com'),403);
  const ok=await fetch(url,{headers:{Origin:'chrome-extension://'+MOSALIVE_ID}});
  assert.equal(ok.headers.get('access-control-allow-origin'),'chrome-extension://'+MOSALIVE_ID);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
