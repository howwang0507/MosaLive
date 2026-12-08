export function decodeContext(header=''){
 if(header.length>8000)throw Error('前文過長');
 const x=header?JSON.parse(decodeURIComponent(header)):[];
 if(!Array.isArray(x)||x.length>2||x.some(s=>typeof s!=='string'||s.length>300))throw Error('前文必須為最多兩段日文');
 return x;
}
// Glossary terms are {source, target}. The pre-0.4.2 {ja, zh} form is still accepted and
// converted, so old glossary.json files and old extension builds keep working.
export function normalizeTerm(t){
 if(!t||typeof t!=='object'||Array.isArray(t))return null;
 return {source:'source' in t?t.source:t.ja,target:'target' in t?t.target:t.zh};
}
export function validateGlossary(x){
 const terms=Array.isArray(x)?x.map(normalizeTerm):null;
 if(!terms||terms.length>100||terms.some(t=>!t||typeof t.source!=='string'||typeof t.target!=='string'||!t.source.trim()||!t.target.trim()||t.source.length>60||t.target.length>60))throw Error('glossary.json 格式錯誤，請使用 source/target 短詞陣列');
 return terms;
}
