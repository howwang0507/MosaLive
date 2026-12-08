import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeContext,validateGlossary} from '../quality.mjs';
test('context accepts only two bounded Japanese-source strings',()=>{
 assert.deepEqual(decodeContext(encodeURIComponent(JSON.stringify(['前文一','前文二']))),['前文一','前文二']);
 assert.throws(()=>decodeContext(encodeURIComponent('[1]')));
 assert.throws(()=>decodeContext(encodeURIComponent('["a","b","c"]')));
 assert.throws(()=>decodeContext('x'.repeat(8001)));
});
test('glossary rejects malformed entries and excessive sizes',()=>{
 assert.deepEqual(validateGlossary([{source:'配信',target:'直播'}]),[{source:'配信',target:'直播'}]);
 assert.throws(()=>validateGlossary([{source:'',target:'直播'}]));
 assert.throws(()=>validateGlossary([{source:'配信',target:{}}]));
 assert.throws(()=>validateGlossary(['配信']));
 assert.throws(()=>validateGlossary(Array.from({length:101},()=>({source:'a',target:'b'}))));
});
test('glossary still reads the pre-0.4.2 ja/zh format and converts it',()=>{
 assert.deepEqual(validateGlossary([{ja:'配信',zh:'直播'},{source:'ultimate',target:'大絕'}]),[{source:'配信',target:'直播'},{source:'ultimate',target:'大絕'}]);
 assert.throws(()=>validateGlossary([{ja:'',zh:'直播'}]));
});
