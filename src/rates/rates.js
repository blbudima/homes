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
  if(/fixed/.test(p)){const m=p.match(/(\d+)\s*-?\s*(yr|year)/);const t=m?+m[1]:30;return t===30?'fixed':'fixed'+t}
  if(/\b10\//.test(p))return 'arm10';
  if(/\b7\//.test(p))return 'arm7';
  if(/\b5\//.test(p))return 'arm5';
  return 'other'}
const GROUPS={arm10:'10-year ARM',arm7:'7-year ARM',arm5:'5-year ARM',fixed:'30-year fixed',fixed25:'25-year fixed',fixed20:'20-year fixed',fixed15:'15-year fixed',other:'Unclear'};
const termMonths=g=>/^fixed\d+$/.test(g)?+g.slice(5)*12:360;
const fixedMonths=g=>g==='arm7'?84:g==='arm10'?120:g==='arm5'?60:termMonths(g);
/* ---- loan math ---- */
const pmt=(bal,ratePct,n)=>{const r=ratePct/1200;return r?bal*r/(1-Math.pow(1+r,-n)):bal/n};
/* month-by-month schedule: fixed rate for fixedM payments, then resetPct, re-amortized; returns arrays */
function schedule(bal,ratePct,n,fixedM,resetPct,months,startPaid){
  const pay=[],balA=[];let p=pmt(bal,ratePct,n),rate=ratePct,b=bal;
  for(let i=1;i<=months;i++){
    const life=startPaid+i; // payment number in this loan's life
    if(life===fixedM+1&&fixedM<n){rate=Math.min(Math.max(resetPct,L.floor),ratePct+5,L.max);p=pmt(b,rate,n-fixedM)}
    if(b<=0||life>n){pay.push(0);balA.push(0);continue}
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
  // a no-cost refinance: the lender pays the closing costs and prices them into the rate
  const pts=(q.points_pct||0)*bal/100,fee=q.no_cost?0:lenderFee(q.lender,S.refi),cost=pts+fee+(q.no_cost?0:S.third);
  const n=termMonths(g),nw=schedule(bal,q.rate,n,fixedMonths(g),S.reset,360,0);
  // a shorter loan's higher payment pays the balance down faster; give the current loan the same extra
  // payment (it has no prepayment penalty) so the comparison is the rate alone, not forced saving
  const extra=Math.max(0,pmt(bal,q.rate,n)-pmt(L.amount,L.rate,360));
  const old=scheduleOld(paid,360,extra);
  let cum=-cost,be=null,atH=0;
  for(let m=0;m<360;m++){cum+=old.pay[m]-nw.pay[m];const net=cum+(old.bal[m]-nw.bal[m]);if(be===null&&net>=0)be=m+1;if(m===H-1)atH=net}
  return {q,g,bal,cost,pts,fee,newPI:pmt(bal,q.rate,n),oldPI:pmt(L.amount,L.rate,360),be,net:atH,saveMo:bal*(L.rate-q.rate)/1200}}
function scheduleOld(paid,months,extra){extra=extra||0;
  // continue the current loan from payment number paid+1
  const pay=[],balA=[];let b=oldBalance(paid),rate=L.rate,p=pmt(L.amount,L.rate,360);
  for(let i=1;i<=months;i++){const life=paid+i;
    if(life===L.fixed_months+1){rate=Math.min(Math.max(S.reset,L.floor),L.rate+5,L.max);p=pmt(b,rate,360-L.fixed_months)}
    if(b<=0||life>360){pay.push(0);balA.push(0);continue}
    const int=b*rate/1200;let pr=p+extra-int;if(pr>b)pr=b;b-=pr;pay.push(int+pr);balA.push(b)}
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
  const best=good.filter(r=>r.be!==null&&r.net>0).sort((a,b)=>a.be-b.be)[0];
  const arm=good.filter(r=>r.g==='arm7'&&(r.q.points_pct||0)<=0.2).sort((a,b)=>a.q.rate-b.q.rate)[0];
  const gap=arm?arm.q.rate-L.rate:null;
  const armTxt=!arm?'No lender posted a 7-year ARM in the last two weeks.'
    :'The lowest 7-year ARM without points is '+esc(arm.q.lender)+' at '+pct(arm.q.rate)+(Math.abs(gap)<0.005?', the same as yours.':gap>0?', '+gap.toFixed(2)+'% above yours.':', '+(-gap).toFixed(2)+'% below yours.');
  if(best&&best.be<=24)return {cls:'good',h:'Worth a call. '+esc(best.q.lender)+' would pay back in '+best.be+' months.',
    why:esc(best.q.lender)+'\u2019s '+esc(best.q.product)+' at '+pct(best.q.rate)+' covers its costs in '+best.be+' months. Ask Jake at SoFi to match it with the free refinance. '+armTxt};
  if(best&&best.be<=48)return {cls:'warn',h:'Getting close. The best rate would take '+best.be+' months to pay back.',
    why:esc(best.q.lender)+'\u2019s '+esc(best.q.product)+' at '+pct(best.q.rate)+' would pay for itself, but slowly. '+armTxt};
  return {cls:'',h:'Not yet. Nothing posted beats '+pct(L.rate)+' after costs.',
    why:armTxt+' It starts to pay at about '+pct(L.rate-0.25)+', which covers SoFi\u2019s free refinance in about two years.'}}

/* ---- render ---- */
function facts(){
  const items=[['Lender and loan',L.lender+' '+L.product+', '+pct(L.rate)],['Amount',money(L.amount)],['Principal and interest',money(L.pi,2)+' a month'],
    ['First rate change',ymStr(ym(L.first_change))+' (payment 85)'],['Reset rate today',pct(S.reset)+' (SOFR '+(lastSofr?lastSofr.value.toFixed(2)+'%':'')+' + '+L.margin+'%)'],
    ['Free SoFi refinance until',day(L.perk_until)],['Loan size in 2027','Conforming (limit $855,400)']];
  $('#facts').innerHTML=items.map(i=>'<div><dt>'+esc(i[0])+'</dt><dd>'+esc(i[1])+'</dd></div>').join('')}

/* ---- the rate ruler: where every posted rate sits against yours ---- */
const LANES=[['arm10','10-year ARM'],['arm7','7-year ARM'],['arm5','5-year ARM'],['fixed','30-year fixed'],['fixed25','25-year fixed'],['fixed20','20-year fixed'],['fixed15','15-year fixed']];
function ruler(rows){
  const box=$('#rbox'),W=Math.max(300,box.clientWidth),narrow=W<620;
  const pts=rows.filter(r=>(r.q.points_pct||0)<=0.2&&r.g!=='other');
  const lanes=LANES.filter(l=>pts.some(r=>r.g===l[0]));
  const mk=D.market.length?D.market[D.market.length-1]:null;
  const vals=pts.map(r=>r.q.rate).concat([L.rate,L.rate-0.5]);if(mk&&mk.arm76)vals.push(mk.arm76);
  const lo=Math.floor((Math.min(...vals)-0.1)*4)/4,hi=Math.ceil((Math.max(...vals)+0.1)*4)/4;
  const pl=narrow?12:118,pr=14,top=narrow?34:30,lh=narrow?50:40,H=top+lanes.length*lh+30;
  const x=v=>pl+(v-lo)/(hi-lo)*(W-pl-pr);
  let g='';
  // zones: pays back within about a year / two years
  const z1=x(L.rate-0.5),z2=x(L.rate-0.25),zy=top-10,zh=lanes.length*lh+10;
  g+='<rect x="'+x(lo)+'" y="'+zy+'" width="'+Math.max(0,z1-x(lo))+'" height="'+zh+'" fill="var(--goodSoft)"/>';
  g+='<rect x="'+z1+'" y="'+zy+'" width="'+(z2-z1)+'" height="'+zh+'" fill="var(--goodSoft)" opacity=".55"/>';
  g+='<text x="'+(z2-6)+'" y="'+(zy-6)+'" text-anchor="end" class="zl">'+(narrow?'Pays in 2 yrs':'Pays back within 2 years')+'</text>';
  // scale
  for(let v=lo;v<=hi+1e-9;v+=0.25){const major=Math.abs(v*2-Math.round(v*2))<1e-9;
    g+='<line x1="'+x(v)+'" x2="'+x(v)+'" y1="'+(top+lanes.length*lh-4)+'" y2="'+(top+lanes.length*lh+(major?4:1))+'" stroke="var(--line2)"/>';
    if(major||!narrow)g+='<text x="'+x(v)+'" y="'+(top+lanes.length*lh+18)+'" text-anchor="middle" class="tk">'+v.toFixed(2)+'%</text>'}
  // lanes
  lanes.forEach((l,i)=>{const y=top+i*lh+lh/2-(narrow?4:0);
    g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="var(--line)"/>';
    g+=narrow?'<text x="'+pl+'" y="'+(y-12)+'" class="ln">'+l[1]+'</text>':'<text x="'+(pl-14)+'" y="'+(y+4)+'" text-anchor="end" class="ln">'+l[1]+'</text>';
    const lane=pts.filter(r=>r.g===l[0]).sort((a,b)=>a.q.rate-b.q.rate);
    if(l[0]==='arm7'&&mk&&mk.arm76){const mx=x(mk.arm76);g+='<path d="M'+mx+' '+(y-6)+'l6 6-6 6-6-6z" fill="none" stroke="var(--muted)" stroke-width="1.5" class="dot" tabindex="0" data-t="Market average 7/6 ARM: '+pct(mk.arm76)+' (Mortgage News Daily, '+day(mk.date)+')"/>'}
    lane.forEach((r,j)=>{const best=j===0;
      g+='<circle cx="'+x(r.q.rate)+'" cy="'+y+'" r="'+(best?6:5)+'" class="dot'+(best?' best':'')+'" tabindex="0" data-t="'+esc(r.q.lender)+', '+esc(r.q.product)+': '+pct(r.q.rate)+(r.be!==null&&r.net>0?', pays back in '+r.be+' months':'')+' (posted '+day(r.q.date)+')"/>'});
    if(lane[0]&&!narrow){const r=lane[0],bx=x(r.q.rate);const right=bx<(W-pr)-140;g+='<text x="'+(right?bx+11:bx-11)+'" y="'+(y+19)+'" text-anchor="'+(right?'start':'end')+'" class="bl">'+esc(r.q.lender.replace(/ (Credit Union|FCU)$/,''))+' '+pct(r.q.rate)+'</text>'}});
  // your rate
  const yx=x(L.rate);
  g+='<line x1="'+yx+'" x2="'+yx+'" y1="'+(top-16)+'" y2="'+(top+lanes.length*lh)+'" stroke="var(--ink)" stroke-width="2"/>';
  g+='<text x="'+(yx+6)+'" y="'+(top-6)+'" class="you">Yours, '+pct(L.rate)+'</text>';
  box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="img" aria-label="Posted rates by kind of loan. Your rate is '+pct(L.rate)+'. The full list is in the table below.">'+g+'</svg><div class="tip" id="rtip" role="status"></div>';
  const tip=$('#rtip');
  box.querySelectorAll('.dot').forEach(d=>{const on=()=>{const r=box.getBoundingClientRect(),b=d.getBoundingClientRect();tip.textContent=d.dataset.t;tip.style.left=Math.min(Math.max(b.left-r.left-90,0),r.width-220)+'px';tip.style.top=(b.top-r.top+18)+'px';tip.classList.add('on')},off=()=>tip.classList.remove('on');
    d.addEventListener('pointerenter',on);d.addEventListener('pointerleave',off);d.addEventListener('focus',on);d.addEventListener('blur',off)})}

function take(){
  const drops=[0.25,0.5,0.75,1];const rows=drops.map(d=>{
    const a=compare({lender:'SoFi',product:'7/6 ARM',rate:L.rate-d,points_pct:0}),b=compare({lender:'Another lender',product:'7/6 ARM',rate:L.rate-d,points_pct:0});
    return '<tr><td><b>'+pct(L.rate-d)+'</b> <span class="dl">('+d.toFixed(2)+'% lower)</span></td><td>'+money(a.saveMo)+'</td><td>'+payTxt(a.be)+'</td><td class="x">'+payTxt(b.be)+'</td><td class="x">'+money(a.net)+'</td></tr>'});
  $('#take tbody').innerHTML=rows.join('');
  $('#takeNote').textContent='Costs: '+money(S.third)+' of title, escrow, appraisal and recording fees in both columns; another lender adds about $1,500 of its own fees. Net is over '+horizonTxt()+', if you refinance in '+ymStr(S.refi)+'.'}
function payTxt(be){if(be===null)return '<span class="pay">Never</span>';const c=be<=24?'g':be<=48?'w':'';return '<span class="pay '+c+'">'+be+' months</span>'}
const horizonTxt=()=>S.horizon%12===0?(S.horizon/12)+' years':S.horizon+' months';

let lastRows=[];
function table(){
  let rows=current().map(compare);lastRows=rows;
  const v=verdict(rows);const hd=$('#headline');hd.innerHTML=v.h;hd.className=v.cls;$('#why').innerHTML=v.why;ruler(rows);best(rows);
  if(S.group!=='all')rows=rows.filter(r=>r.g===S.group);
  const key={lender:r=>r.q.lender,product:r=>r.q.product,rate:r=>r.q.rate,cost:r=>r.cost,pi:r=>r.newPI,be:r=>r.be===null?1e9:r.be,net:r=>-r.net,date:r=>r.q.date}[S.sort];
  rows.sort((a,b)=>{const x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*S.dir});
  document.querySelectorAll('.qt thead th[data-k]').forEach(th=>{if(th.dataset.k===S.sort)th.setAttribute('aria-sort',S.dir>0?(S.sort==='net'?'descending':'ascending'):(S.sort==='net'?'ascending':'descending'));else th.removeAttribute('aria-sort')});
  const tb=$('#qt tbody');
  if(!rows.length){tb.innerHTML='<tr><td colspan="9" class="empty">No posted rates for this kind of loan in the last two weeks. Try All.</td></tr>';return}
  tb.innerHTML=rows.map(r=>{const d=r.q.rate-L.rate,pi=r.newPI-r.oldPI;
    const sub=[r.q.points_pct?(r.q.points_pct>0?r.q.points_pct.toFixed(3)+' points':'Credit of '+(-r.q.points_pct).toFixed(3)+' points'):'',r.q.note||''].filter(Boolean).join('. ');
    return '<tr><td><span class="ln">'+esc(r.q.lender)+'</span><span class="mp">'+esc(r.q.product)+'</span>'+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</td><td class="pr">'+esc(r.q.product)+'</td><td class="r">'+pct(r.q.rate)+'</td>'
      +'<td class="c2 '+(d<0?'neg':'pos')+'">'+(d>0?'+':d<0?'−':'')+Math.abs(d).toFixed(3).replace(/0$/,'')+'%</td><td class="c2">'+money(r.cost)+'</td>'
      +'<td class="c2 '+(pi<0?'neg':'')+'">'+(pi>0?'+':pi<0?'−':'')+money(Math.abs(pi))+'</td><td>'+(r.be===null?'Never':r.be+' mo')+'</td>'
      +'<td class="'+(r.net>0?'neg':'pos')+'">'+money(r.net)+'</td><td class="c2">'+day(r.q.date)+'</td></tr>'}).join('')}


/* ---- best posted refinance for each kind of loan ---- */
const yr=n=>{const y=n/12;return y===Math.round(y)?y+' years':n+' months'};
function why(r){
  const d=r.q.rate-L.rate,pi=r.newPI-r.oldPI,g=r.g,ahead=r.net>0;
  const chg=Math.abs(pi)<1?'about the same payment':(pi>0?money(pi)+' more a month':money(-pi)+' less a month');
  if(g==='arm5'){const end=ymStr(S.refi+60);
    return (d<0?'Lower rate, '+chg+', but it resets in '+end+', two years before yours.':'Higher than yours, and it resets in '+end+', two years before yours.')
      +(ahead?' It still comes out ahead over '+horizonTxt()+'.':' By '+horizonTxt()+' you\u2019d be behind.')}
  if(/^fixed/.test(g)){
    const lock=g==='fixed'?'Locks the rate for 30 years, so the Feb 2034 reset can\u2019t touch you.':'Paid off in '+termMonths(g)/12+' years at '+chg+'.';
    if(ahead)return lock+' It comes out ahead even before the reset.';
    return lock+' Today it costs more than it saves'+(d>0?': the rate is '+d.toFixed(3).replace(/0$/,'')+'% above yours.':'.')+(g==='fixed'?' Worth it only if you expect rates far higher in 2034.':'')}
  if(ahead)return 'Comes out ahead: '+chg+(r.be?' and pays back in '+r.be+' months.':'.');
  if(d>=0)return 'The rate is '+d.toFixed(3).replace(/0$/,'')+'% above yours, so it never pays back.';
  return 'Lower rate, but the '+money(r.cost)+' in costs takes longer than '+horizonTxt()+' to win back.'}
function best(rows){
  const out=LANES.map(([g,name])=>{const rs=rows.filter(r=>r.g===g).sort((a,b)=>b.net-a.net),r=rs[0];
    if(!r)return '<tr class="none"><th scope="row">'+name+'</th><td colspan="5">No lender posted one in the last two weeks.'+(g==='fixed25'?' Fremont Bank offers it; ask for a quote.':'')+'</td></tr>';
    const pi=r.newPI-r.oldPI,pts=r.q.points_pct?(r.q.points_pct>0?' + '+r.q.points_pct.toFixed(3).replace(/0+$/,'').replace(/\.$/,'')+' pts':' with a credit'):'';
    return '<tr><th scope="row">'+name+'</th><td><span class="ln">'+esc(r.q.lender)+'</span><span class="sub">'+pct(r.q.rate)+esc(pts)+', posted '+day(r.q.date)+'</span></td>'
      +'<td class="r">'+money(r.cost)+'</td><td class="r">'+money(r.newPI)+'<span class="sub '+(pi<-0.5?'neg':'')+'">'+(Math.abs(pi)<1?'Same as now':(pi>0?'+':'−')+money(Math.abs(pi)))+'</span></td>'
      +'<td>'+(r.be===null?'Never':r.be+' months')+'</td><td class="r '+(r.net>0?'neg':'pos')+'">'+money(r.net)+'</td></tr>'
      +'<tr class="why"><td></td><td colspan="5">'+why(r)+'</td></tr>'});
  $('#best tbody').innerHTML=out.join('');
  $('#bestNote').textContent='New P&I is the monthly principal and interest on what you\u2019d still owe; the small number is the change from your '+money(L.pi,2)+'. Net is over '+horizonTxt()+' if you refinance in '+ymStr(S.refi)+'.'}
function directory(){
  const dir=D.directory||[],ask=dir.filter(x=>x.status==='ask'),posted=dir.filter(x=>x.status==='posted');
  const li=x=>'<li><span class="ln">'+esc(x.lender)+'</span> <span class="kd">'+esc(x.kind)+'</span><span class="sub">'+esc(x.note)+'</span></li>';
  $('#dirAsk').innerHTML=ask.map(li).join('');$('#dirPosted').innerHTML=posted.map(li).join('');
  const skip=dir.filter(x=>x.status==='skip').map(x=>x.lender+' ('+x.note.replace(/\.$/,'').toLowerCase()+')');
  $('#whoLede').textContent=dir.length+' lenders on the last check: '+posted.length+' post rates anyone can read, '+ask.length+' give a price only on a quote. Your own banks come first.'+(skip.length?' Skipped: '+skip.join(', ')+'.':'')}

/* ---- what moves mortgage rates ---- */
function drivers(){
  const V=D.drivers;if(!V||!V.t10||!V.t10.length){$('#drv').closest('section').hidden=true;return}
  const t=V.t10[V.t10.length-1],m=V.pmms30[V.pmms30.length-1],f=V.fed&&V.fed.length?V.fed[V.fed.length-1]:null,s=lastSofr;
  const spread=m.value-t.value;
  const items=[
    ['Fed funds target',f?f.lo.toFixed(2)+'–'+f.hi.toFixed(2)+'%':'—',(f&&f.note?f.note+'. ':'')+'Sets SOFR, so it moves ARM prices and what your loan resets to in 2034.'+(V.next_fomc?' Next meeting '+day(V.next_fomc)+'.':'')],
    ['30-day average SOFR',s?pct(s.value):'—','Your reset index. Today it would reset you to '+pct(S.reset)+', limited by your caps.'],
    ['10-year Treasury',pct(t.value),'What 30-year fixed rates follow. A quarter-point drop here usually pulls fixed rates down about as much. As of '+day(t.date)+'.'],
    ['Mortgage gap over the 10-year',spread.toFixed(2)+'%','Freddie Mac\u2019s 30-year average ('+pct(m.value)+', '+day(m.date)+') minus the 10-year. It has often been about 1.7%; when it narrows, fixed rates fall even if the 10-year doesn\u2019t.']];
  $('#drv').innerHTML=items.map(i=>'<div><dt>'+esc(i[0])+'</dt><dd>'+esc(i[1])+'</dd><p>'+esc(i[2])+'</p></div>').join('');
  dchart()}
function dchart(){
  const V=D.drivers,box=$('#dchart');if(!V||!V.t10||!V.t10.length)return;
  const S3=[{id:'pmms',name:'30-year fixed average (Freddie Mac)',c:'var(--s2)',pts:V.pmms30.map(p=>({d:p.date,v:p.value}))},
            {id:'t10',name:'10-year Treasury',c:'var(--s1)',pts:V.t10.map(p=>({d:p.date,v:p.value}))},
            {id:'sofr',name:'30-day average SOFR',c:'var(--sM)',dash:true,pts:D.sofr.map(p=>({d:p.date,v:p.value}))}];
  const fed=(V.fed||[]);
  const W=Math.max(320,box.clientWidth-24),H=W<560?220:260,pl=46,pr=W<560?14:110,pt=12,pb=28;
  const ds=[...new Set(S3.flatMap(s=>s.pts.map(p=>p.d)))].sort();
  const t0=Date.parse(ds[0]),t1=Math.max(Date.parse(ds[ds.length-1]),t0+864e5*7);
  const vals=S3.flatMap(s=>s.pts.map(p=>p.v)).concat(fed.flatMap(f=>[f.lo,f.hi]),[L.rate]);
  const lo=Math.floor((Math.min(...vals)-0.2)*2)/2,hi=Math.ceil((Math.max(...vals)+0.2)*2)/2;
  const x=d=>pl+(Math.min(Math.max(Date.parse(d),t0),t1)-t0)/(t1-t0)*(W-pl-pr),y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);
  let g='<g class="ax">';for(let v=lo;v<=hi+1e-9;v+=0.5){g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="'+(pl-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v.toFixed(1)+'%</text>'}
  // date labels: keep the last one, then walk back and drop any that would crowd the one to its right
  {let keep=[],nx=Infinity;for(let i=ds.length-1;i>=0;i--){const px=x(ds[i]);if(nx-px>=56){keep.push(ds[i]);nx=px}}
   keep.forEach(d=>{g+='<text x="'+x(d)+'" y="'+(H-8)+'" text-anchor="middle">'+day(d)+'</text>'})}g+='</g>';
  // fed funds target range as a band from the day it took effect
  fed.forEach((f,i)=>{const a=x(f.date),b=i+1<fed.length?x(fed[i+1].date):W-pr;
    g+='<rect x="'+a+'" y="'+y(f.hi)+'" width="'+Math.max(0,b-a)+'" height="'+(y(f.lo)-y(f.hi))+'" fill="var(--line)"/>'
      +(pr>60&&i===fed.length-1?'<text x="'+(W-pr+6)+'" y="'+(y((f.lo+f.hi)/2)+4)+'" font-size="12" fill="var(--ink2)">Fed funds</text>':'')});
  g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(L.rate)+'" y2="'+y(L.rate)+'" stroke="var(--ink)" stroke-width="1.5"/>'
    +'<text x="'+(W-pr+6)+'" y="'+(y(L.rate)+4)+'" font-size="12" font-weight="700" fill="var(--ink)">'+(pr>60?'Your '+pct(L.rate):'')+'</text>';
  S3.forEach(s=>{if(!s.pts.length)return;const dp=s.pts.map((p,i)=>(i?'L':'M')+x(p.d).toFixed(1)+' '+y(p.v).toFixed(1)).join('');
    g+='<path d="'+dp+'" fill="none" stroke="'+s.c+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"'+(s.dash?' stroke-dasharray="5 4"':'')+'/>';
    s.pts.forEach(p=>{g+='<circle cx="'+x(p.d)+'" cy="'+y(p.v)+'" r="4" fill="'+s.c+'" stroke="var(--surface)" stroke-width="2"><title>'+esc(s.name)+', '+day(p.d)+': '+pct(p.v)+'</title></circle>'})});
  box.innerHTML='<div class="legend">'+S3.map(s=>'<span><i class="'+(s.dash?'d':'')+'" style="--c:'+s.c+'"></i>'+esc(s.name)+'</span>').join('')+'<span><i class="band"></i>Fed funds target range</span></div>'
    +'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="10-year Treasury, 30-year fixed average, 30-day SOFR and the fed funds range over time. The numbers above give the latest values.">'+g+'</svg>'}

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
    tip.innerHTML='<b>'+day(best)+'</b>'+S2.map(s=>{const p=s.pts.find(p=>p.d===best);return p?'<span><em style="font-style:normal"><i style="--c:'+s.c+'"></i>'+esc(s.id==='mnd'?'Market 7/6 ARM':(s.id==='arm7'?'7-yr ARM':'30-yr fixed')+(p.who?', '+p.who:''))+'</em><strong>'+pct(p.v)+'</strong></span>':''}).join('')+'<span><em style="font-style:normal">Yours</em><strong>'+pct(L.rate)+'</strong></span>';
    const px=x(best)*r.width/W;tip.style.left=Math.min(Math.max(px-90,0),r.width-200)+'px';tip.style.top='8px';tip.classList.add('on')};
  const hide=()=>{tip.classList.remove('on');xh.setAttribute('visibility','hidden')};
  const hit=$('#hit');hit.addEventListener('pointermove',show);hit.addEventListener('pointerdown',show);hit.addEventListener('pointerleave',hide)}

function log(){
  $('#log').innerHTML=D.checks.slice().reverse().map(c=>'<li><time>'+day(c.date)+'</time><div>'+esc(c.note)+'<small>Checked: '+esc(c.sites.join(', '))+'</small></div></li>').join('')}

function all(){facts();take();table();chart();drivers()}

/* ---- controls ---- */
function bind(){
  const th=$('#third'),hz=$('#horizon'),rm=$('#refi'),rs=$('#reset');
  th.value=S.third;hz.value=S.horizon/12;rs.value=S.reset.toFixed(3);
  for(let n=firstPay+1;n<=firstPay+36;n++){const o=document.createElement('option');o.value=n;o.textContent=ymStr(n);if(n===S.refi)o.selected=true;rm.appendChild(o)}
  const num=(el,f)=>el.addEventListener('input',()=>{const v=parseFloat(el.value);if(isFinite(v)&&v>=0){el.removeAttribute('aria-invalid');f(v);all()}else el.setAttribute('aria-invalid','true')});
  num(th,v=>S.third=v);num(hz,v=>S.horizon=Math.min(360,Math.max(1,Math.round(v*12))));num(rs,v=>S.reset=v);
  rm.addEventListener('change',()=>{S.refi=+rm.value;all()});
  const have=new Set(current().map(q=>group(q.product)));document.querySelectorAll('#grp button').forEach(b=>{if(b.dataset.g!=='all'&&!have.has(b.dataset.g))b.hidden=true});
  document.querySelectorAll('#grp button').forEach(b=>b.addEventListener('click',()=>{S.group=b.dataset.g;document.querySelectorAll('#grp button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));table()}));
  document.querySelectorAll('.qt thead th[data-k] button').forEach(b=>b.addEventListener('click',()=>{const k=b.parentNode.dataset.k;S.dir=S.sort===k?-S.dir:1;S.sort=k;table()}));
  let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{chart();ruler(lastRows);dchart()},120)})}

/* ---- theme toggle (same as the other pages; shared "hh-theme" setting) ---- */
const IC={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sys:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>'};
const mode=()=>root.getAttribute('data-theme')||'system',dark=()=>mode()==='dark'||(mode()==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
function paint(){const b=$('#theme'),m=mode();b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[m==='dark'?'moon':m==='light'?'sun':'sys']+'</svg>';const t='Theme: '+(m==='system'?'match device':m)+'. Change theme';b.setAttribute('aria-label',t);b.title=t}
$('#theme').addEventListener('click',()=>{const m=mode(),n=m==='system'?(dark()?'light':'dark'):m==='dark'?'light':'system';if(n==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',n);try{n==='system'?localStorage.removeItem('hh-theme'):localStorage.setItem('hh-theme',n)}catch(e){}paint()});
paint();

$('#stamp').textContent='Rates last checked '+new Date(D.updated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'})+' PT. Posted rates are each lender\u2019s public sample, not a quote for your loan.';
bind();log();directory();all();
})();
