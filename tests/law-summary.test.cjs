const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const source=readFileSync('law-updates.js','utf8');
const actual=JSON.parse(readFileSync('law-updates.json','utf8'));
function element(){
 return {children:[],appendChild(node){this.children.push(node)},append(...nodes){this.children.push(...nodes)},style:{},replaceChildren(){this.children=[]},addEventListener(_event,callback){this.toggle=callback}};
}
async function render(entries){
 const panel=element(),body=element();panel.open=true;
 vm.runInNewContext(source,{document:{getElementById:id=>id==='law-watch-panel'?panel:body,createElement:element},fetch:async()=>({ok:true,json:async()=>({...actual,entries})}),AbortSignal,URL});
 await panel.toggle();
 return body.children.filter(item=>item.children[0]?.href).map(item=>item.children);
}
test('both repeated amendment numbers receive different effective-date explanations',async()=>{
 const ids=['291133:2027-04-14','291133:2026-10-13','289773:2026-09-10','289009:2027-01-01','289009:2026-08-24','288559:2026-09-10','286789:2026-06-09','286419:2027-06-03'];
 const rows=await render(actual.entries.filter(row=>ids.includes(row.id)));
 assert.equal(rows.length,8);
 for(const row of rows){
   assert.equal(row[2].className,'law-change-summary');
   assert.equal(new URL(row[0].href).origin,'https://www.law.go.kr');
 }
 assert.match(rows[0][2].textContent,/정차·주차/);
 assert.match(rows[1][2].textContent,/음주운전 방지장치/);
 assert.match(rows[3][2].textContent,/갱신/);
 assert.match(rows[4][2].textContent,/신용카드/);
});
test('new rows or rows with mismatched dates receive no explanation and retain source',async()=>{
 const same=actual.entries.find(row=>row.id==='291133:2027-04-14');
 const other=actual.entries.find(row=>row.id==='285317:2026-04-02');
 const rows=await render([{...same,effective:'2030-01-01'},other]);
 assert.equal(rows.length,2);
 assert.ok(rows.every(row=>row.length===2));
});
