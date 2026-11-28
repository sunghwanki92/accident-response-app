// Metadata only. This view never invokes AI or reads personal storage.
(()=>{
const panel=document.getElementById('law-watch-panel'),body=document.getElementById('law-watch-body');if(!panel||!body)return;let loaded=false;
const text=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
// Render reviewed explanations only. The weekly metadata refresh does not edit them.
const explanations=Object.freeze({
 '291133:2027-04-14':'고속도로와 자동차전용도로의 정차·주차 금지 위반을 무인장비로 단속해 과태료를 부과할 수 있습니다.',
 '291133:2026-10-13':'음주운전으로 다시 적발될 때 무면허 상태였던 일부 재범자도 음주운전 방지장치 부착 조건부 면허 대상에 포함됩니다.',
 '289773:2026-09-10':'자동차보험 진료비의 지급 여부·종료 통지 서식이 마련됐습니다. 요청받은 진단서를 기한 내 내지 않으면 환자와 의료기관에 지급 종료를 알립니다.',
 '289009:2027-01-01':'운전면허 갱신 안내 서식에 생일 전후 6개월이라는 갱신 기간이 반영됩니다.',
 '289009:2026-08-24':'긴급자동차 지정 신청 등 일부 교통 민원 수수료를 신용카드나 직불카드로도 낼 수 있습니다.',
 '288559:2026-09-10':'이날 이후 발생한 사고의 12~14급 경상환자가 사고 후 8주를 넘겨 치료받으려는 경우, 자동차손해배상진흥원의 검토와 이의제기 절차가 마련됐습니다.',
 '286789:2026-06-09':'자율주행자동차 안전교육 업무에 필요한 정보를 처리하는 근거가 추가됐습니다.',
 '286419:2027-06-03':'술에 취한 사람에게 운전을 권하는 등 음주운전을 조장하는 행위가 금지되고, 일부 교통법규를 반복 위반하면 과태료가 가중될 수 있습니다.',
});
function dateKST(value){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(value);const get=k=>parts.find(p=>p.type===k).value;return get('year')+'-'+get('month')+'-'+get('day');}
panel.addEventListener('toggle',async()=>{
 if(!panel.open||loaded)return;loaded=true;
 try{
  const res=await fetch('/law-updates.json',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!res.ok)throw new Error();const d=await res.json();
  if(d.schemaVersion!==1||!Array.isArray(d.entries))throw new Error();
  body.replaceChildren();const stale=!d.lastSuccessAt||Date.now()-Date.parse(d.lastSuccessAt)>10*86400000;
  body.appendChild(text('p',d.status==='error'?'이번 공식 목록 확인에 실패했습니다. 이전 정보를 유지하고 있습니다.':stale?'마지막 확인이 오래됐습니다. 최신 원문을 직접 확인해주세요.':'공식 공포목록 확인 · '+new Date(d.lastSuccessAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})));
  body.appendChild(text('p','매주 금요일 오후 1:00 확인 예약 · AI 사용 없음. 실행은 지연될 수 있습니다.'));
  if(d.reviewQueue?.length)body.appendChild(text('p','안내문 영향 검토 대기 '+d.reviewQueue.length+'건 · 개정 감지와 앱 문구 반영은 별개입니다.'));
  const today=dateKST(new Date()),rows=[...d.entries].sort((a,b)=>b.published.localeCompare(a.published)||b.effective.localeCompare(a.effective)).slice(0,8);
  for(const row of rows){const div=document.createElement('div');div.style.cssText='padding:12px 0;border-bottom:1px solid #ddd';const link=text('a',row.name+' · '+row.number);const url=new URL(row.url);if(url.origin!=='https://www.law.go.kr'||url.pathname!=='/LSW/lsInfoP.do')continue;link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';div.append(link,text('p','공포 '+row.published+' · '+(row.effective>today?'시행 예정 ':'시행일 도래 ')+row.effective));const key=row.id;if(typeof key==='string'&&key.endsWith(':'+row.effective)&&Object.hasOwn(explanations,key)){const summary=text('p','주요 변경: '+explanations[key]);summary.className='law-change-summary';div.appendChild(summary);}body.appendChild(div);}
  body.appendChild(text('p',d.limitations));body.appendChild(text('p',d.scope));
 }catch(e){body.textContent='지금 법규 확인 정보를 불러올 수 없습니다. 변경이 없다는 뜻은 아닙니다. 국가법령정보센터에서 원문을 확인해주세요.';loaded=false;}
});
})();
