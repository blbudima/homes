/* Mattress and bed page. Reads window.BED (tools/bed.enc) and window.BEDPH (photos), both built in by tools/build_bed.py. */
(function(){
'use strict';
const D=window.BED,PH=window.BEDPH||{},$=(s,e)=>(e||document).querySelector(s),$$=(s,e)=>[...(e||document).querySelectorAll(s)],root=document.documentElement;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=u=>/^https:\/\//.test(u||'')?esc(u):'#';
const usd=v=>'$'+Number(v).toLocaleString('en-US',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const ymd=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};
const day=s=>{const [,m,d]=s.split('-').map(Number);return MON[m-1]+' '+d};
const today=()=>ymd(new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'}));
const byId=Object.fromEntries(D.mattresses.map(m=>[m.id,m])),fr=Object.fromEntries(D.frames.map(f=>[f.id,f]));
const S={size:'k',sort:'take',on:null};
try{const z=localStorage.getItem('hh-bed-size');if(z==='q'||z==='k')S.size=z}catch(e){}
const word=()=>S.size==='k'?'king':'queen',price=o=>o&&o.price?o.price[S.size]:null,was=o=>o.price[S.size+'Was'];
const top=D.mattresses.filter(m=>m.pick).sort((a,b)=>a.pick-b.pick);
const best=top[0],glacier=byId.glacier,apex=byId.apex,frame=D.frames.find(f=>f.pick===1),step=D.frames.find(f=>f.pick===2);
S.on=best.id;
const live=D.deals.filter(d=>!d.ends||ymd(d.ends)>=today());
const left=d=>Math.round((ymd(d.ends)-today())/864e5);
const leftText=n=>n===0?'Ends today':n===1?'Ends tomorrow':n+' days left';

const BEDI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6.5A2.5 2.5 0 0 1 5.500 9h13a2.500 2.500 0 0 1 2.500 2.500V18M3 15h18M6 9V7a1.500 1.500 0 0 1 1.500-1.500h9A1.500 1.500 0 0 1 18 7v2"/></svg>';

/* ---- verdict ---- */
function head(){
  const p=price(best),over=p-D.budget,g=price(glacier);
  $('#why').textContent='You liked its plush feel, it calms movement better than most mattresses, and it has none of the grid {{partner}} dislikes in the Purple. A '+word()+' is '+usd(p)+(S.size==='q'?'':over>0?', which is '+usd(over)+' over your '+usd(D.budget)+' limit':', inside your '+usd(D.budget)+' limit')+'. The catch is that it\u2019s softer than the feel {{partner}} asked for, and some owners report sagging. Before you buy, lie on the Glacier Apex at Mancini\u2019s: it\u2019s '+(price(apex)===p?'the same price':usd(price(apex)))+' and scores higher in tests. If {{partner}} sinks too far into both, the Glacier Original is '+usd(g)+' and firm enough for her.';
  $('#act').innerHTML='<a class="btn pri" href="'+link(best.url)+'" target="_blank" rel="noopener noreferrer">See the DreamCloud Plush</a><a class="btn" href="'+link(apex.url)+'" target="_blank" rel="noopener noreferrer">See the Glacier Apex</a>';
  const nx=live.filter(d=>d.ends).sort((a,b)=>ymd(a.ends)-ymd(b.ends)).find(d=>d.id!=='purplematch');
  $('#stamp').textContent='Prices checked '+new Date(D.updated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'})+' PT.'+(nx?' Next sale to end: '+nx.who+', '+DOW[new Date(ymd(nx.ends)).getUTCDay()]+' '+day(nx.ends)+'.':'');
}

/* ---- firmness ruler ---- */
function ruler(){
  const box=$('#rbox'),W=Math.max(300,box.clientWidth),nar=W<620,pad=nar?8:14,lo=3.5,hi=7,x=v=>pad+(v-lo)/(hi-lo)*(W-2*pad);
  const y=nar?96:92,F=D.firm,H=nar?190:178;let h='';
  const band=(r,c,t,cls)=>'<rect class="'+c+'" x="'+x(r[0])+'" y="'+(y-30)+'" width="'+(x(r[1])-x(r[0]))+'" height="60" rx="4" opacity=".2"/><text class="'+cls+'" x="'+(x(r[0])+x(r[1]))/2+'" y="'+(y-40)+'" text-anchor="middle">'+t+'</text>';
  h+=band(F.you,'yb',nar?'You':'You asked for this','yt')+band(F.kim,'kb',nar?'{{partner}}':'{{partner}} asked for this','kt');
  h+='<line x1="'+pad+'" x2="'+(W-pad)+'" y1="'+y+'" y2="'+y+'" stroke="var(--line2)" stroke-width="1.5"/>';
  for(let v=4;v<=7;v++)h+='<line x1="'+x(v)+'" x2="'+x(v)+'" y1="'+(y-5)+'" y2="'+(y+5)+'" stroke="var(--line2)" stroke-width="1.5"/>';
  h+='<text class="tk" x="'+pad+'" y="14">Softer</text><text class="tk" x="'+(W-pad)+'" y="14" text-anchor="end">Firmer</text>';
  const at={};D.mattresses.filter(m=>m.firm&&(m.pick||m.id==='copperflex')).forEach(m=>(at[m.firm]=at[m.firm]||[]).push(m));
  Object.keys(at).forEach(k=>{const v=+k,a=at[k];h+='<circle cx="'+x(v)+'" cy="'+y+'" r="8" fill="var(--ink)"/><line x1="'+x(v)+'" x2="'+x(v)+'" y1="'+(y+8)+'" y2="'+(y+38)+'" stroke="var(--ink)" stroke-width="1.2"/>';
    a.forEach((m,i)=>{h+='<text class="bl'+(m.pick?'':' sub')+'" x="'+x(v)+'" y="'+(y+54+i*18)+'" text-anchor="middle">'+esc(m.short)+'</text>'})});
  box.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Firmness out of 10. You asked for 5 to 5.5, {{partner}} for 6 to 6.5. DreamCloud Plush 4, Purple 5, Glacier Original 6, CopperFlex Pro 6.">'+h+'</svg><p class="foot" style="margin-top:0">Firmness is NapLab\u2019s, from 1 to 10; the DreamCloud Plush figure is its estimate. A lighter person feels any mattress as firmer. The Diamond isn\u2019t shown because no lab has measured it. NapLab suggested the CopperFlex Pro for you, but you haven\u2019t tried it.</p>';
}

/* ---- motion bars ---- */
function shake(){
  const max=10,avg=8.75;
  $('#shake').innerHTML=top.map(m=>{const g=m.lab&&m.lab.g;if(!g)return '<div class="r none"><span class="n">'+esc(m.short)+'</span><div class="t"><i class="avg" style="left:'+avg*10+'%"></i><span class="v">No lab has measured it</span></div></div>';
    const w=g/max*100,t=g<3.5?'hardly felt':g<6?'very calm':g<avg?'calmer than most':'more than most';
    return '<div class="r"><span class="n">'+esc(m.short)+'</span><div class="t"><i class="avg" style="left:'+avg*10+'%"></i><i class="b" style="width:'+w+'%"></i><span class="v" style="'+(w>60?'right:'+(100-w)+'%;padding:0 8px;color:var(--accentInk)':'left:'+w+'%')+'">'+g.toFixed(1)+' <small'+(w>60?' style="color:inherit"':'')+'>'+t+'</small></span></div></div>'}).join('')+
    '<div class="r axr"><span class="n"></span><div class="ax"><span style="left:'+avg*10+'%">average, about 8.8</span></div></div>';
}

/* ---- side by side ---- */
function sc(m,k){const v=m.lab&&m.lab[k];if(v==null)return '<span class="na">Not tested</span>';return '<span class="'+(v>=9?'hi':v<7?'lo':'')+'">'+(v===10?'10':v.toFixed(1))+'</span>'+(v>=9?' <span class="o" style="display:inline">great</span>':v<7?' <span class="o" style="display:inline">weak</span>':'')}
function compare(){
  const R=[['Price, '+word(),m=>'<span class="p">'+usd(price(m))+'</span>'+(was(m)?' <s>'+usd(was(m))+'</s>':'')+'<span class="o"><a href="'+link(m.url)+'" target="_blank" rel="noopener noreferrer">'+esc(m.seller)+'</a></span>'],
    ['You said',m=>'<q>'+esc(m.quote)+'</q>'],['For you, on your side',m=>esc(m.you)],['For {{partner}}, on her back',m=>esc(m.kim)],
    ['Shoulder relief',m=>sc(m,'relief')],['Cooling',m=>sc(m,'cool')],['Edge support',m=>sc(m,'edge')],
    ['NapLab overall',m=>m.lab?'<a href="'+link(m.lab.url)+'" target="_blank" rel="noopener noreferrer">'+m.lab.overall.toFixed(2)+'</a>':'<span class="na">Not tested</span>'],
    ['Owners',m=>esc(m.owners)],['Will it last?',m=>esc(m.last)],['Trying it at home',m=>esc(m.back)],['Warranty',m=>esc(m.warranty)],['Biggest worry',m=>esc(m.worry)]];
  const c=m=>' class="'+(m.id===S.on?'on':'')+'"',rk=['Best match','You liked it','You liked it','Came close'];
  $('#cmp').innerHTML='<colgroup><col class="c0">'+top.map(()=>'<col>').join('')+'</colgroup><thead><tr><th scope="col"><span class="sr">What we compared</span></th>'+top.map((m,i)=>'<th scope="col"'+c(m)+'>'+(PH[m.id]?'<img src="'+PH[m.id]+'" alt="'+esc(m.short)+' in the store" width="320" height="240">':'<span class="noph">'+BEDI+'</span>')+esc(m.short)+'<span class="rk">'+rk[i]+' at '+esc(m.store)+'</span></th>').join('')+'</tr></thead><tbody>'+
    R.map(r=>'<tr><th scope="row">'+r[0]+'</th>'+top.map(m=>'<td'+c(m)+'>'+r[1](m)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  $('#pickm').innerHTML=top.map(m=>'<button type="button" data-m="'+m.id+'" aria-pressed="'+(m.id===S.on)+'">'+esc(m.short.replace(/ (Plush|Euro Top|Original)$/,''))+'</button>').join('');
}

/* ---- whole bed ---- */
function total(){
  const C=[['Best match',best,frame,'the feel you liked and solid wood under it'],['Best value',glacier,frame,'if you still like the Glacier without its topper'],['Nicest looking',best,step,'taller headboard, free setup'+(S.size==='k'&&step.kOut?', but the king is sold out':'')]];
  $('#totLede').textContent='A '+word()+' mattress, a walnut frame, and delivery with setup for the frame, before sales tax.';
  $('#tot').innerHTML='<thead><tr><th scope="col">Pair</th><th scope="col">Mattress</th><th scope="col">Frame</th><th scope="col">Frame delivery</th><th scope="col">Total</th></tr></thead><tbody>'+C.map(([n,m,f,w])=>{const a=price(m),b=price(f),lo=f.ship.lo,hi=f.ship.hi;
    return '<tr><th scope="row">'+n+'<small>'+esc(m.short)+' and '+esc(f.name)+': '+w+'</small></th><td data-l="Mattress">'+usd(a)+'</td><td data-l="Frame">'+usd(b)+'</td><td data-l="Frame delivery">'+(hi?usd(lo)+' to '+usd(hi):'Free')+'</td><td class="t" data-l="Total">'+(hi?'about ':'')+usd(a+b+hi)+'</td></tr>'}).join('')+'</tbody>';
}

/* ---- frames, drawn to scale (1 unit = 1 inch) ---- */
function draw(f){
  const d=f.dim,W=d.w,H=d.h,mt=12.5,pad=9,vw=96+pad*2,base=64,cx=vw/2,x0=cx-W/2,y=v=>base-v;let s='';
  const R=(x,yy,w,h,fill,r,ex)=>'<rect x="'+x.toFixed(2)+'" y="'+yy.toFixed(2)+'" width="'+w.toFixed(2)+'" height="'+h.toFixed(2)+'" rx="'+(r||0)+'" fill="var(--'+fill+')" '+(ex||'')+'/>';
  s+='<line x1="0" x2="'+vw+'" y1="'+base+'" y2="'+base+'" stroke="var(--line2)" stroke-width=".5"/>';
  const hbB=d.rail-1;
  if(d.style==='roan'){const a=x0+1,b=x0+W-1;s+='<path d="M'+a+' '+y(hbB)+' V'+(y(H)+2.2)+' Q'+cx+' '+(y(H)-2.2)+' '+b+' '+(y(H)+2.2)+' V'+y(hbB)+'Z" fill="var(--wood)"/>'+'<path d="M'+(cx-15)+' '+(y(H)+5)+' Q'+cx+' '+(y(H)+3)+' '+(cx+15)+' '+(y(H)+5)+' V'+(y(H)+7.2)+' H'+(cx-15)+'Z" fill="var(--bg)"/>'}
  else if(d.style==='quince'){s+=R(x0,y(H),W,H-hbB,'wood',.4);for(let i=1;i<4;i++)s+='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+(y(H)+i*7)+'" y2="'+(y(H)+i*7)+'" stroke="var(--woodD)" stroke-width=".4"/>'}
  else if(d.style==='nera'){s+='<clipPath id="cn"><rect x="'+(x0+1)+'" y="'+y(H)+'" width="'+(W-2)+'" height="'+(H-hbB)+'"/></clipPath>';s+=R(x0+1,y(H),W-2,H-hbB,'wood',.3);for(let i=0;i<9;i++){const q=i*4.4;s+='<path d="M'+(cx-q-2)+' '+y(H)+' l-6 10 M'+(cx+q+2)+' '+y(H)+' l6 10" stroke="var(--woodD)" stroke-width=".25" fill="none" clip-path="url(#cn)"/>'}}
  else if(d.style==='thuma'){s+=R(x0+2,y(H),W-4,H-hbB,'wood',2)+'<path d="M'+(x0+5)+' '+y(H)+' V'+y(hbB)+' M'+(x0+W-5)+' '+y(H)+' V'+y(hbB)+' M'+(x0+5)+' '+(y(H)+8)+' H'+(x0+W-5)+'" stroke="var(--woodD)" stroke-width=".4"/>'}
  else{s+=R(x0+1,y(H),W-2,H-hbB,'wood',.6);if(d.style==='hako')s+=R(x0+1,y(H),W-2,1.4,'woodL',.4);s+='<path d="M'+cx+' '+y(H)+' V'+y(hbB)+'" stroke="var(--woodD)" stroke-width=".4"/>'}
  const mx=x0+2,mw=W-4;
  [[mx+5],[mx+mw-33]].forEach(([p])=>{s+='<rect x="'+p+'" y="'+(y(d.rail+mt)-6)+'" width="28" height="8" rx="3.4" fill="var(--sheet)" stroke="var(--sheetL)" stroke-width=".4"/>'});
  s+='<rect x="'+mx+'" y="'+y(d.rail+mt)+'" width="'+mw+'" height="'+(mt+1)+'" rx="2.6" fill="var(--sheet)" stroke="var(--sheetL)" stroke-width=".4"/>';
  if(d.style==='quince'){s+=R(x0+4,y(7),W-8,7,'woodD')+R(x0,y(d.rail),W,d.rail-7,'wood',.3)}
  else{const rh=d.style==='roan'?6:d.rail-d.clear,leg=d.style==='nera'?1.4:d.style==='roan'?2.4:4.4;
    s+=R(x0,y(d.rail),W,rh,'wood',d.style==='thuma'?1.2:.4);const lc=d.style==='nera'?'ink2':'wood',in_=d.style==='nera'?5:d.style==='roan'?3:0;
    if(leg>3){s+=R(x0,y(d.rail),leg,d.rail,lc,.5)+R(x0+W-leg,y(d.rail),leg,d.rail,lc,.5)+'<path d="M'+(x0+leg)+' '+y(d.rail)+' v'+rh+' M'+(x0+W-leg)+' '+y(d.rail)+' v'+rh+'" stroke="var(--woodD)" stroke-width=".4"/>'}
    else s+=R(x0+in_,y(d.rail-rh),leg,d.rail-rh,lc)+R(x0+W-in_-leg,y(d.rail-rh),leg,d.rail-rh,lc)}
  s+='<path d="M'+(x0+W+4)+' '+y(H)+' V'+base+' M'+(x0+W+2.8)+' '+y(H)+' h2.4 M'+(x0+W+2.8)+' '+base+' h2.4" stroke="var(--muted)" stroke-width=".4" fill="none"/><text class="dm" x="'+(x0+W+6)+'" y="'+(y(H/2)+1.5)+'">'+Math.round(H)+' in.</text>';
  const show=Math.round(H-d.rail-mt);
  return '<figure><svg viewBox="'+(cx-46)+' 16 110 50" role="img" aria-label="'+esc(f.name)+' from the front, headboard '+H+' inches tall"><g>'+s+'</g></svg><figcaption>About '+show+' inches of headboard shows above the mattress.</figcaption></figure>';
}
function frames(){
  $('#framelist').innerHTML=D.frames.map(f=>{const p=price(f),h=f.ship;
    const pr=p==null?'<b>'+usd(f.price.q)+'</b> as a queen. King price not confirmed':'<b>'+usd(p)+'</b> '+word()+(h.hi?', about '+usd(p+h.lo)+' to '+usd(p+h.hi)+' delivered':h.hi===0?', delivery included':'');
    return '<article class="fr">'+draw(f)+'<div><h3>'+esc(f.name)+(f.label?'<span class="badge '+(f.pick===1?'good':f.pick===2?'acc':'')+'">'+esc(f.label)+'</span>':'')+'</h3><p class="pr">'+pr+'.</p><dl>'+
      [['Wood',f.wood],['Look',f.look],['Lasting',f.lasts],['Owners',f.reviews],['Delivery',h.t+(h.hi?', '+usd(h.lo)+' to '+usd(h.hi):'')],['Returns',f.back],['Watch for',f.worry]].map(r=>'<dt>'+r[0]+'</dt><dd>'+esc(r[1])+'</dd>').join('')+
      '</dl><a class="btn" href="'+link(f.url)+'" target="_blank" rel="noopener noreferrer">See the '+esc(f.name.replace(/^(West Elm|Quince|Article|FlexiSpot) /,'').replace(' with headboard',''))+'</a></div></article>'}).join('');
}

/* ---- deals ---- */
const COPY='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg>';
function deals(){
  const a=live.filter(d=>d.ends).sort((p,q)=>ymd(p.ends)-ymd(q.ends)).concat(live.filter(d=>!d.ends));
  $('#deals').innerHTML=a.map(d=>{const n=d.ends?left(d):null;return '<li><div class="d'+(n!=null&&n<=3?' soon':'')+'">'+(d.ends?'<b>'+leftText(n)+'</b><span>'+DOW[new Date(ymd(d.ends)).getUTCDay()]+', '+day(d.ends)+'</span>':'<b>No end date</b><span>can stop anytime</span>')+'</div><div class="w"><b>'+esc(d.who)+':</b> '+esc(d.what)+'<p>'+esc(d.note)+'</p></div>'+(d.code?'<button type="button" class="code" data-code="'+esc(d.code)+'" aria-label="Copy code '+esc(d.code)+'">'+COPY+'<span>'+esc(d.code)+'</span></button>':'<span></span>')+'</li>'}).join('');
}

/* ---- other review sites ---- */
function reviews(){
  const C=[['purple','Purple'],['dreamcloud','DreamCloud Plush'],['diamond','Diamond Euro Top']],a=(u,t)=>u?'<a href="'+link(u)+'" target="_blank" rel="noopener noreferrer">'+t+'</a>':t;
  $('#rev').innerHTML='<thead><tr><th scope="col">Site</th>'+C.map(c=>'<th scope="col">'+c[1]+'</th>').join('')+'</tr></thead><tbody>'+D.sites.map(s=>'<tr><th scope="row">'+a(s.url,esc(s.name))+'</th>'+C.map(([k,n])=>{const v=s[k];
    return '<td data-l="'+n+'"'+(v?'':' class="na"')+'>'+(v?esc(v.t||v)+(v.u?' '+a(v.u,'Read it'):''):'Not tested')+'</td>'}).join('')+'</tr>').join('')+'</tbody>';
}

/* ---- not tried yet ---- */
function also(){
  const a=D.mattresses.filter(m=>m.also).sort((p,q)=>p.also-q.also),k=S.size==='k';
  $('#alsoLede').textContent='You haven\u2019t tried these. Review sites like them for side sleepers who want a plush or medium feel'+(k?', and all but the Helix are under your '+usd(D.budget)+' limit':'')+'. They\u2019re in the order I\u2019d look at them.';
  $('#alsolist').innerHTML=a.map(m=>{const L=m.lab,p=price(m),o=m.price.k,over=k&&p>D.budget,F=[['Movement',L.g,1],['Cooling',L.cool,1],['Relief',L.relief,1],['Overall',L.overall,2]].filter(f=>f[1]!=null);
    return '<li><div><div class="noph">'+BEDI+'</div></div><div><div class="n"><a href="'+link(m.url)+'" target="_blank" rel="noopener noreferrer">'+esc(m.name)+'</a></div><div class="s">'+esc(m.store)+', '+esc(m.feel)+'</div><p class="nt">'+esc(m.note)+'</p></div><div class="pc" style="order:0">'+usd(p!=null?p:o)+'<small>'+(p!=null?word():'king only checked')+'</small>'+(over?'<small>over limit</small>':'')+'</div><div class="m"><dl class="sc">'+F.map(f=>'<div><dt>'+f[0]+'</dt><dd>'+f[1].toFixed(f[2])+'</dd></div>').join('')+'</dl><div class="no">NapLab, <a href="'+link(L.url)+'" target="_blank" rel="noopener noreferrer">tested on '+esc(L.on)+'</a></div></div></li>'}).join('');
}

/* ---- everything tried ---- */
const G={liked:'Liked it',okay:'It was okay',none:'No clear verdict',no:'Not for you'},GO=['liked','okay','none','no'];
function tried(){
  const v=m=>S.sort==='g'?(m.lab?m.lab.g:99):S.sort==='overall'?(m.lab?-m.lab.overall:99):(price(m)==null?1e9:price(m));
  let a=D.mattresses.filter(m=>!m.also),h='',last=null;
  if(S.sort==='take')a.sort((p,q)=>GO.indexOf(p.take)-GO.indexOf(q.take));else a.sort((p,q)=>v(p)-v(q));
  a.forEach(m=>{if(S.sort==='take'&&m.take!==last){h+='<li class="gh">'+G[m.take]+'</li>';last=m.take}
    const L=m.lab,p=price(m),o=m.price[S.size==='k'?'q':'k'];
    h+='<li><div>'+(PH[m.id]?'<img src="'+PH[m.id]+'" alt="" width="104" height="78">':'<div class="noph">'+BEDI+'</div>')+'</div><div><div class="n">'+(m.url?'<a href="'+link(m.url)+'" target="_blank" rel="noopener noreferrer">'+esc(m.name)+'</a>':esc(m.name))+'</div><div class="s">'+esc(m.store)+(m.feel?', '+esc(m.feel):'')+'</div>'+(m.quote?'<p class="qt">\u201c'+esc(m.quote)+'\u201d</p>':'')+(m.note?'<p class="nt">'+esc(m.note)+'</p>':'')+'</div><div class="pc" style="order:0">'+(p!=null?usd(p)+'<small>'+word()+'</small>':o!=null?usd(o)+'<small>'+(S.size==='k'?'queen':'king')+' only checked</small>':'<small>price not noted</small>')+'</div><div class="m">'+
      (L?'<dl class="sc"><div><dt>Motion</dt><dd>'+L.motion.toFixed(1)+'</dd></div><div><dt>Cooling</dt><dd>'+L.cool.toFixed(1)+'</dd></div><div><dt>Relief</dt><dd>'+L.relief.toFixed(1)+'</dd></div><div><dt>Overall</dt><dd>'+L.overall.toFixed(2)+'</dd></div></dl>'+(L.on!=='this mattress'?'<div class="no">Tested on '+esc(L.on)+'</div>':''):'<div class="no">'+(m.note&&/scores:/.test(m.note)?'':'No lab test found')+'</div>')+'</div></li>'});
  $('#triedlist').innerHTML=h;
}

function lists(){
  let done={};try{done=JSON.parse(localStorage.getItem('hh-bed-todo')||'{}')}catch(e){}
  $('#todo').innerHTML=D.todo.map((t,i)=>'<li><label><input type="checkbox" data-t="'+i+'"'+(done[t]?' checked':'')+'><span>'+esc(t)+'</span></label></li>').join('');
  $('#todo').addEventListener('change',e=>{done[D.todo[+e.target.dataset.t]]=e.target.checked;try{localStorage.setItem('hh-bed-todo',JSON.stringify(done))}catch(x){}});
  $('#log').innerHTML=D.log.slice().sort((a,b)=>a.date<b.date?1:-1).slice(0,30).map(l=>'<li><time datetime="'+l.date+'">'+day(l.date)+'</time><div>'+(l.new&&l.new.length?'<ul>'+l.new.map(n=>'<li style="display:list-item;border:0;padding:1px 0">'+esc(n)+'</li>').join('')+'</ul>':'')+(l.note?'<p>'+esc(l.note)+'</p>':'')+'</div></li>').join('');
}
function sized(){head();compare();total();frames();also();tried();$$('#size button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===S.size))}
sized();ruler();shake();deals();reviews();lists();

$('#size').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.size=b.dataset.s;try{localStorage.setItem('hh-bed-size',S.size)}catch(x){}sized()});
$('#pickm').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.on=b.dataset.m;compare();const n=$('#pickm [data-m="'+S.on+'"]');n&&n.focus()});
$('#sort').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.sort=b.dataset.k;$$('#sort button').forEach(x=>x.setAttribute('aria-pressed',x===b));tried()});
$('#deals').addEventListener('click',e=>{const b=e.target.closest('.code');if(!b)return;const t=$('span',b),c=b.dataset.code,ok=()=>{b.classList.add('ok');t.textContent='Copied';setTimeout(()=>{b.classList.remove('ok');t.textContent=c},1600)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(c).then(ok,()=>{});else{const r=document.createRange();r.selectNodeContents(t);const s=getSelection();s.removeAllRanges();s.addRange(r)}});
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(ruler,120)});
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)$$('.jump a').forEach(a=>{if(a.hash==='#'+e.target.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})}),{rootMargin:'-25% 0px -65% 0px'});$$('.sec[id]').forEach(s=>io.observe(s))}

/* ---- theme toggle (same as the other pages; shared "hh-theme" setting) ---- */
const IC={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sys:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>'};
const mode=()=>root.getAttribute('data-theme')||'system',dark=()=>mode()==='dark'||(mode()==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
function paint(){const b=$('#theme'),m=mode();b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[m==='dark'?'moon':m==='light'?'sun':'sys']+'</svg>';const t='Theme: '+(m==='system'?'match device':m)+'. Change theme';b.setAttribute('aria-label',t);b.title=t}
$('#theme').addEventListener('click',()=>{const m=mode(),n=m==='system'?(dark()?'light':'dark'):m==='dark'?'light':'system';if(n==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',n);try{n==='system'?localStorage.removeItem('hh-theme'):localStorage.setItem('hh-theme',n)}catch(e){}paint()});
paint();
})();
