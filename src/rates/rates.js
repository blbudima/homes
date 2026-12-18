/* Rates page: compares posted lender rates with the Briarberry loan and works out when a refinance pays off.
   Reads window.RATES (built in by tools/build_rates.py). Everything is worked out in the browser, so the
   inputs (costs, horizon, refinance month, reset rate) can be changed on the page. */
(function(){
'use strict';
const D=window.RATES,L=D.loan,$=s=>document.querySelector(s),root=document.documentElement;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(v,d)=>(v<0?'−':'')+'$'+Math.abs(v).toLocaleString('en-US',{maximumFractionDigits:d||0,minimumFractionDigits:d||0});
const pct=v=>v.toFixed(3).replace(/0$/,'')+'%';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const day=s=>{const [y,m,d]=s.split('-').map(Number);return MON[m-1]+' '+d+(y!==new Date().getFullYear()?', '+y:'')};
const ym=s=>{const [y,m]=s.split('-').map(Number);return y*12+m-1};
const ymStr=n=>MON[n%12]+' '+Math.floor(n/12);

/* ---- product groups ---- */
function group(p){p=p.toLowerCase();
  if(/fixed/.test(p))return 'fixed';
  if(/\b10\//.test(p))return 'arm10';
  if(/\b7\//.test(p))return 'arm7';
  if(/\b5\//.test(p))return 'arm5';
  return 'other'}
const GROUPS={arm7:'7-year ARM',arm10:'10-year ARM',fixed:'30-year fixed',arm5:'5-year ARM',other:'Unclear'};
const fixedMonths=g=>g==='arm7'?84:g==='arm10'?120:g==='arm5'?60:360;

/* ---- loan math ---- */
const pmt=(bal,ratePct,n)=>{const r=ratePct/1200;return r?bal*r/(1-Math.pow(1+r,-n)):bal/n};
/* month-by-month schedule: fixed rate for fixedM payments, then resetPct, re-amortized; returns arrays */
function schedule(bal,ratePct,n,fixedM,resetPct,months,startPaid){
  const pay=[],balA=[];let p=pmt(bal,ratePct,n),rate=ratePct,b=bal;
  for(let i=1;i<=months;i++){
    const life=startPaid+i; // payment number in this loan's life
    if(life===fixedM+1&&fixedM<n){rate=Math.min(Math.max(resetPct,L.floor),ratePct+5,L.max);p=pmt(b,rate,n-fixedM)}
    if(b<=0){pay.push(0);balA.push(0);continue}
    const int=b*rate/1200;let pr=p-int;if(pr>b)pr=b;b-=pr;pay.push(int+pr);balA.push(b)}
  return {pay,bal:balA}}
function oldBalance(k){let b=L.amount;const r=L.rate/1200,p=pmt(L.amount,L.rate,360);for(let i=0;i<k;i++)b-=p-b*r;return b}

const S={third:D.defaults.third_party,horizon:D.defaults.horizon_months,refi:null,reset:null,group:'all',sort:'net',dir:1};
const lastSofr=D.sofr.length?D.sofr[D.sofr.length-1]:null;
S.reset=lastSofr?Math.round((lastSofr.value+L.margin)*1000)/1000:6.75;
const firstPay=ym(L.first_payment);
{const now=new Date(),n=now.getFullYear()*12+now.getMonth()+1;S.refi=Math.max(n,firstPay+1)}

function lenderFee(name,whenN){
  if(name==='SoFi')return whenN<=ym(L.perk_until)?0:1495;
  const f=D.lender_fees[name];return f==null?1500:f}

/* compare one new loan (rate, points %, lender, group) against keeping the current loan */
function compare(q){
  const paid=Math.max(0,S.refi-firstPay),bal=oldBalance(paid),H=S.horizon,g=group(q.product);
  const pts=(q.points_pct||0)*bal/100,fee=lenderFee(q.lender,S.refi),cost=pts+fee+S.third;
  const old=scheduleOld(paid,360);
  const nw=schedule(bal,q.rate,360,fixedMonths(g),S.reset,360,0);
  let cum=-cost,be=null,atH=0;
  for(let m=0;m<360;m++){cum+=old.pay[m]-nw.pay[m];const net=cum+(old.bal[m]-nw.bal[m]);if(be===null&&net>=0)be=m+1;if(m===H-1)atH=net}
  return {q,g,bal,cost,pts,fee,newPI:pmt(bal,q.rate,360),oldPI:pmt(L.amount,L.rate,360),be,net:atH,saveMo:bal*(L.rate-q.rate)/1200}}
function scheduleOld(paid,months){
  // continue the current loan from payment number paid+1
  const pay=[],balA=[];let b=oldBalance(paid),rate=L.rate,p=pmt(L.amount,L.rate,360);
  for(let i=1;i<=months;i++){const life=paid+i;
    if(life===L.fixed_months+1){rate=Math.min(Math.max(S.reset,L.floor),L.rate+5,L.max);p=pmt(b,rate,360-L.fixed_months)}
    if(b<=0||life>360){pay.push(0);balA.push(0);continue}
    const int=b*rate/1200;let pr=p-int;if(pr>b)pr=b;b-=pr;pay.push(int+pr);balA.push(b)}
  return {pay,bal:balA}}

/* ---- which quotes count as "now" ---- */
const allDates=D.quotes.map(q=>q.date).sort();const newest=allDates[allDates.length-1];
const age=d=>(Date.parse(newest)-Date.parse(d))/864e5;
function current(){const m=new Map(),latest={};
  // a lender counts only with its newest check, so a loan it stopped posting drops off
  D.quotes.forEach(q=>{if(q.history_only)return;if(!latest[q.lender]||latest[q.lender]<q.date)latest[q.lender]=q.date});
  D.quotes.forEach(q=>{if(q.history_only||age(q.date)>14||q.date!==latest[q.lender])return;// keep the newest price for each lender, product and rate
    const kk=q.lender+'|'+q.product+'|'+(q.points_pct>0.2?'pts':'nopts');const o=m.get(kk);if(!o||o.date<q.date||(o.date===q.date&&o.rate>q.rate))m.set(kk,q)});
  return [...m.values()]}

/* ---- verdict ---- */
function verdict(rows){
  const good=rows.filter(r=>r.g!=='arm5'&&r.g!=='other');
  const best=good.filter(r=>r.be!==null).sort((a,b)=>a.be-b.be)[0];
  const arm=good.filter(r=>r.g==='arm7'&&(r.q.points_pct||0)<=0.2).sort((a,b)=>a.q.rate-b.q.rate)[0];
  let cls='',lab='Not yet',txt;
  const armTxt=arm?'The lowest posted 7-year ARM without points is '+esc(arm.q.lender)+' at '+pct(arm.q.rate)+', '+(arm.q.rate>=L.rate?(arm.q.rate-L.rate).toFixed(2)+'% above':'only '+(L.rate-arm.q.rate).toFixed(2)+'% below')+' your '+pct(L.rate)+'.':'No 7-year ARM was posted in the last two weeks.';
  if(best&&best.be<=24&&best.net>0){cls='good';lab='Worth a call';txt='A posted rate would pay back its costs in '+best.be+' months: '+esc(best.q.lender)+' '+esc(best.q.product)+' at '+pct(best.q.rate)+'. Ask Jake at SoFi to match it with the no-fee refinance. '+armTxt}
  else if(best&&best.be<=48&&best.net>0){cls='warn';lab='Getting close';txt='The best posted rate would take '+best.be+' months to pay back ('+esc(best.q.lender)+' '+esc(best.q.product)+' at '+pct(best.q.rate)+'). Worth watching. '+armTxt}
  else txt='Nothing posted right now beats your loan after costs. '+armTxt+' A refinance starts to pay off at about '+pct(L.rate-0.25)+' (about 2 years to pay back with SoFi\u2019s no-fee refinance).';
  return {cls,lab,txt}}

/* ---- render ---- */
function facts(){
  const k=Math.max(0,S.refi-firstPay);
  const items=[[pct(L.rate),L.lender+' '+L.product],[money(L.amount),'Loan amount'],[money(L.pi,2),'Monthly principal and interest'],
    [ymStr(ym(L.first_change)),'First rate change (payment 85)'],[pct(S.reset),'Reset rate if '+L.index.replace('30-day average ','')+' stayed at '+(lastSofr?lastSofr.value.toFixed(2)+'%':'today')+' (+'+L.margin+'%)'],
    [day(L.perk_until),'Last day for SoFi\u2019s no-fee refinance']];
  $('#facts').innerHTML=items.map(i=>'<li><b>'+esc(i[0])+'</b><span>'+esc(i[1])+'</span></li>').join('')}

function take(){
  const drops=[0.25,0.5,0.75,1];const rows=drops.map(d=>{
    const a=compare({lender:'SoFi',product:'7/6 ARM',rate:L.rate-d,points_pct:0}),b=compare({lender:'Another lender',product:'7/6 ARM',rate:L.rate-d,points_pct:0});
    return '<tr><td><b>'+pct(L.rate-d)+'</b> <span style="color:var(--muted)">('+d.toFixed(2)+'% lower)</span></td><td>'+money(a.saveMo)+'</td><td>'+payTxt(a.be)+'</td><td class="x">'+payTxt(b.be)+'</td><td class="x">'+money(a.net)+'</td></tr>'});
  $('#take tbody').innerHTML=rows.join('');
  $('#takeNote').textContent='Costs: '+money(S.third)+' of title, escrow, appraisal and recording fees in both columns; another lender adds about $1,500 of its own fees. Net is over '+horizonTxt()+', if you refinance in '+ymStr(S.refi)+'.'}
function payTxt(be){if(be===null)return '<span class="pay">Never</span>';const c=be<=24?'g':be<=48?'w':'';return '<span class="pay '+c+'">'+be+' months</span>'}
const horizonTxt=()=>S.horizon%12===0?(S.horizon/12)+' years':S.horizon+' months';

let lastRows=[];
function table(){
  let rows=current().map(compare);lastRows=rows;
  const v=verdict(rows);$('#verdict').innerHTML='<span class="badge '+v.cls+'">'+v.lab+'</span><p>'+v.txt+'</p>';
  if(S.group!=='all')rows=rows.filter(r=>r.g===S.group);
  const key={lender:r=>r.q.lender,product:r=>r.q.product,rate:r=>r.q.rate,cost:r=>r.cost,pi:r=>r.newPI,be:r=>r.be===null?1e9:r.be,net:r=>-r.net,date:r=>r.q.date}[S.sort];
  rows.sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*S.dir});
  document.querySelectorAll('.qt thead th[data-k]').forEach(th=>{if(th.dataset.k===S.sort)th.setAttribute('aria-sort',S.dir>0?(S.sort==='net'?'descending':'ascending'):(S.sort==='net'?'ascending':'descending'));else th.removeAttribute('aria-sort')});
  const tb=$('#qt tbody');
  if(!rows.length){tb.innerHTML='<tr><td colspan="9" class="empty">No posted rates for this kind of loan in the last two weeks. Try All.</td></tr>';return}
  tb.innerHTML=rows.map(r=>{const d=r.q.rate-L.rate,pi=r.newPI-r.oldPI;
    const sub=[r.q.points_pct?(r.q.points_pct>0?r.q.points_pct.toFixed(3)+' points':'Credit of '+(-r.q.points_pct).toFixed(3)+' points'):'',r.q.note||''].filter(Boolean).join(' · ');
    return '<tr><td><span class="ln">'+esc(r.q.lender)+'</span>'+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</td><td style="text-align:left">'+esc(r.q.product)+'</td><td class="r">'+pct(r.q.rate)+'</td>'
      +'<td class="'+(d<0?'neg':'pos')+'">'+(d>0?'+':d<0?'−':'')+Math.abs(d).toFixed(3).replace(/0$/,'')+'%</td><td>'+money(r.cost)+'</td>'
      +'<td class="'+(pi<0?'neg':'')+'">'+(pi>0?'+':pi<0?'−':'')+money(Math.abs(pi))+'</td><td>'+(r.be===null?'Never':r.be+' mo')+'</td>'
      +'<td class="'+(r.net>0?'neg':'pos')+'">'+money(r.net)+'</td><td>'+day(r.q.date)+'</td></tr>'}).join('')}

/* ---- chart: best posted rate by day ---- */
function series(){
  const by=(g)=>{const m=new Map();D.quotes.forEach(q=>{if(group(q.product)!==g||(q.points_pct||0)>0.2)return;const o=m.get(q.date);if(!o||q.rate<o.rate)m.set(q.date,q)});
    return [...m.entries()].sort().map(([d,q])=>({d,v:q.rate,who:q.lender}))};
  return [{id:'arm7',name:'Best posted 7-year ARM, no points',c:'var(--s1)',pts:by('arm7')},
          {id:'fixed',name:'Best posted 30-year fixed, no points',c:'var(--s2)',pts:by('fixed')},
          {id:'mnd',name:'Market average 7/6 ARM (Mortgage News Daily)',c:'var(--sM)',dash:true,pts:D.market.filter(m=>m.arm76).map(m=>({d:m.date,v:m.arm76}))}]}
function chart(){
  const S2=series(),box=$('#chart'),W=Math.max(320,box.clientWidth-24),H=W<560?220:280,pl=46,pr=W<560?14:120,pt=12,pb=28;
  const ds=[...new Set(S2.flatMap(s=>s.pts.map(p=>p.d)))].sort();if(!ds.length){box.innerHTML='<p class="empty">No rates yet.</p>';return}
  const t0=Date.parse(ds[0]),t1=Math.max(Date.parse(ds[ds.length-1]),t0+864e5*7);
  const vals=S2.flatMap(s=>s.pts.map(p=>p.v)).concat([L.rate,L.rate-0.25]);let lo=Math.floor((Math.min(...vals)-0.15)*4)/4,hi=Math.ceil((Math.max(...vals)+0.15)*4)/4;
  const x=d=>pl+(Date.parse(d)-t0)/(t1-t0)*(W-pl-pr),y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);
  let g='<g class="ax">';for(let v=lo;v<=hi+1e-9;v+=0.25){g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="'+(pl-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v.toFixed(2)+'%</text>'}
  const step=Math.max(1,Math.ceil(ds.length/(W<560?4:8)));ds.forEach((d,i)=>{if(i%step===0||i===ds.length-1)g+='<text x="'+x(d)+'" y="'+(H-8)+'" text-anchor="middle">'+day(d)+'</text>'});g+='</g>';
  // your rate and the pay-back line
  g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(L.rate)+'" y2="'+y(L.rate)+'" stroke="var(--ink)" stroke-width="1.5"/>'
    +'<text x="'+(W-pr+6)+'" y="'+(y(L.rate)+4)+'" font-size="12" font-weight="700" fill="var(--ink)">'+(pr>60?'Your '+pct(L.rate):'')+'</text>'
    +'<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(L.rate-0.25)+'" y2="'+y(L.rate-0.25)+'" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="2 4"/>'
    +'<text x="'+(W-pr+6)+'" y="'+(y(L.rate-0.25)+4)+'" font-size="12" font-weight="600" fill="var(--good)">'+(pr>60?'Pays back ~2 yrs':'')+'</text>';
  S2.forEach(s=>{if(!s.pts.length)return;const dpath=s.pts.map((p,i)=>(i?'L':'M')+x(p.d).toFixed(1)+' '+y(p.v).toFixed(1)).join('');
    g+='<path d="'+dpath+'" fill="none" stroke="'+s.c+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'+(s.dash?' stroke-dasharray="5 4"':'')+'/>';
    s.pts.forEach(p=>{g+='<circle cx="'+x(p.d)+'" cy="'+y(p.v)+'" r="4" fill="'+s.c+'" stroke="var(--surface)" stroke-width="2"/>'})});
  g+='<line id="xh" y1="'+pt+'" y2="'+(H-pb)+'" stroke="var(--line2)" visibility="hidden"/><rect id="hit" x="'+pl+'" y="0" width="'+(W-pl-pr)+'" height="'+H+'" fill="transparent"/>';
  box.innerHTML='<div class="legend">'+S2.map(s=>'<span><i class="'+(s.dash?'d':'')+'" style="--c:'+s.c+'"></i>'+esc(s.name)+'</span>').join('')+'</div>'
    +'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Best posted rates by day compared with your '+pct(L.rate)+'. The table above lists every rate.">'+g+'</svg><div class="tip" id="tip"></div>';
  const svg=box.querySelector('svg'),tip=$('#tip'),xh=$('#xh');
  const show=e=>{const r=svg.getBoundingClientRect(),sx=(e.clientX-r.left)*W/r.width;let best=ds[0];ds.forEach(d=>{if(Math.abs(x(d)-sx)<Math.abs(x(best)-sx))best=d});
    xh.setAttribute('x1',x(best));xh.setAttribute('x2',x(best));xh.setAttribute('visibility','visible');
    tip.innerHTML='<b>'+day(best)+'</b>'+S2.map(s=>{const p=s.pts.find(p=>p.d===best);return p?'<span><em style="font-style:normal"><i style="--c:'+s.c+'"></i>'+esc(s.id==='mnd'?'Market 7/6 ARM':(s.id==='arm7'?'7-yr ARM':'30-yr fixed')+(p.who?' · '+p.who:''))+'</em><strong>'+pct(p.v)+'</strong></span>':''}).join('')+'<span><em style="font-style:normal">Yours</em><strong>'+pct(L.rate)+'</strong></span>';
    const px=x(best)*r.width/W;tip.style.left=Math.min(Math.max(px-90,0),r.width-200)+'px';tip.style.top='8px';tip.classList.add('on')};
  const hide=()=>{tip.classList.remove('on');xh.setAttribute('visibility','hidden')};
  const hit=$('#hit');hit.addEventListener('pointermove',show);hit.addEventListener('pointerdown',show);hit.addEventListener('pointerleave',hide)}

function log(){
  $('#log').innerHTML=D.checks.slice().reverse().map(c=>'<li><time>'+day(c.date)+'</time><div>'+esc(c.note)+'<small>Checked: '+esc(c.sites.join(', '))+'</small></div></li>').join('')}

function all(){facts();take();table();chart()}

/* ---- controls ---- */
function bind(){
  const th=$('#third'),hz=$('#horizon'),rm=$('#refi'),rs=$('#reset');
  th.value=S.third;hz.value=S.horizon/12;rs.value=S.reset.toFixed(3);
  for(let n=firstPay+1;n<=firstPay+36;n++){const o=document.createElement('option');o.value=n;o.textContent=ymStr(n);if(n===S.refi)o.selected=true;rm.appendChild(o)}
  const num=(el,f)=>el.addEventListener('input',()=>{const v=parseFloat(el.value);if(isFinite(v)&&v>=0){el.removeAttribute('aria-invalid');f(v);all()}else el.setAttribute('aria-invalid','true')});
  num(th,v=>S.third=v);num(hz,v=>S.horizon=Math.min(360,Math.max(1,Math.round(v*12))));num(rs,v=>S.reset=v);
  rm.addEventListener('change',()=>{S.refi=+rm.value;all()});
  document.querySelectorAll('#grp button').forEach(b=>b.addEventListener('click',()=>{S.group=b.dataset.g;document.querySelectorAll('#grp button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));table()}));
  document.querySelectorAll('.qt thead th[data-k] button').forEach(b=>b.addEventListener('click',()=>{const k=b.parentNode.dataset.k;S.dir=S.sort===k?-S.dir:1;S.sort=k;table()}));
  let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(chart,120)})}

/* ---- theme toggle (same as the other pages; shared "hh-theme" setting) ---- */
const IC={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sys:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>'};
const mode=()=>root.getAttribute('data-theme')||'system',dark=()=>mode()==='dark'||(mode()==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
function paint(){const b=$('#theme'),m=mode();b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[m==='dark'?'moon':m==='light'?'sun':'sys']+'</svg>';const t='Theme: '+(m==='system'?'match device':m)+'. Change theme';b.setAttribute('aria-label',t);b.title=t}
$('#theme').addEventListener('click',()=>{const m=mode(),n=m==='system'?(dark()?'light':'dark'):m==='dark'?'light':'system';if(n==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',n);try{n==='system'?localStorage.removeItem('hh-theme'):localStorage.setItem('hh-theme',n)}catch(e){}paint()});
paint();

$('#stamp').textContent='Rates last checked '+new Date(D.updated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'})+' PT. Posted rates are each lender\u2019s public sample, not a quote for your loan.';
bind();log();all();
})();
