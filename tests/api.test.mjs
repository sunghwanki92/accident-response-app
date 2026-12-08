import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const source=fs.readFileSync(new URL('../api/ai.js',import.meta.url),'utf8');
const {default:pausedHandler,handleEnabledAI:handler,toGeminiContents}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function response(){return {headers:{},code:0,data:null,setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(d){this.data=d;return this;},end(){return this;}};}
const key='AIza_TEST_KEY_FOR_UNIT_TESTS_ONLY';
test('public request never consumes owner environment key',async()=>{process.env.GEMINI_API_KEY='DO_NOT_USE';const res=response();await handler({method:'POST',headers:{},body:{messages:[{role:'user',content:'test'}]}},res);assert.equal(res.code,401);});
test('foreign origins denied, metadata has no free-quota promise',async()=>{let res=response();await handler({method:'POST',headers:{origin:'https://unrelated.example','x-user-api-key':key}},res);assert.equal(res.code,403);res=response();await handler({method:'GET',headers:{}},res);assert.equal(res.data.mode,'byok');assert.equal(res.data.requiresUserKey,true);});
test('photos and PDF really enter Gemini inlineData',()=>{const rows=toGeminiContents([{role:'user',content:[{type:'text',text:'test'},{type:'image',source:{type:'base64',media_type:'image/png',data:'AAAA'}},{type:'document',source:{type:'base64',media_type:'application/pdf',data:'JVBERg=='}}]}]);assert.equal(rows[0].parts[1].inlineData.mimeType,'image/png');assert.equal(rows[0].parts[2].inlineData.mimeType,'application/pdf');assert.equal(rows[0].parts[2].inlineData.data,'JVBERg==');});
test('unsupported or malformed attachments rejected',()=>{assert.throws(()=>toGeminiContents([{role:'user',content:[{type:'image',source:{type:'base64',media_type:'text/html',data:'AAAA'}}]}]));assert.throws(()=>toGeminiContents([]));});
test('provider receives header key not URL key; text response forwarded',async()=>{const prior=global.fetch;let called;global.fetch=async(url,options)=>{called={url,options};return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"summary":"test"}'}]}}]})};};try{const res=response();await handler({method:'POST',headers:{'x-user-api-key':key},body:{messages:[{role:'user',content:'test'}],max_tokens:99999}},res);assert.equal(res.code,200);assert.ok(!called.url.includes(key));assert.equal(called.options.headers['x-goog-api-key'],key);assert.equal(JSON.parse(called.options.body).generationConfig.maxOutputTokens,6000);assert.equal(res.data._webSearch,false);}finally{global.fetch=prior;}});
test('blank/blocked provider response cannot be called success',async()=>{const prior=global.fetch;global.fetch=async()=>({ok:true,json:async()=>({candidates:[]})});try{const res=response();await handler({method:'POST',headers:{'x-user-api-key':key},body:{messages:[{role:'user',content:'test'}]}},res);assert.equal(res.code,422);}finally{global.fetch=prior;}});

test('public AI entry point does not read or forward submitted data while paused',async()=>{
  const prior=global.fetch;
  global.fetch=async()=>{assert.fail('paused AI must not contact a provider');};
  try{
    const res=response();
    await pausedHandler({method:'POST',get body(){assert.fail('paused AI must not read the body');},get headers(){assert.fail('paused AI must not read stored credentials');}},res);
    assert.equal(res.code,503);assert.equal(res.headers['Cache-Control'],'no-store');
    const info=response();await pausedHandler({method:'GET'},info);assert.equal(info.data.mode,'paused');
  }finally{global.fetch=prior;}
});
