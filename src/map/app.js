/* Home Hunt Map app. Data: window.MAPDATA (homes, roads, red, zips). Settings: window.HHCFG. */
(function(){
'use strict';
const CFG=window.HHCFG||{view:'share'}, D=window.MAPDATA, OWNER=CFG.view==='owner', OC=CFG.owner||null;
const $=(s,r)=> (r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}}, lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE_MQ=matchMedia('(max-width: 759px)');
const isPhone=()=>PHONE_MQ.matches;

/* ---------- icons ---------- */
const P={
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  next:'<path d="M9 5l7 7-7 7"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sys:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  filter:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  table:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/>',
  layers:'<path d="m12 3.5 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  key:'<circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><path d="M11 7h9M11 17h9"/>',
  loc:'<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  nav:'<path d="M3.5 11.2 20 4l-7.2 16.5-2-7.3z"/>',
  car:'<path d="M4 16.5V13l2-5.2A2 2 0 0 1 7.9 6.5h8.2a2 2 0 0 1 1.9 1.3L20 13v3.5z"/><path d="M4 13h16M6 16.5V19M18 16.5V19"/>',
  ext:'<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  play:'<path d="M7 4.5v15l12-7.5z"/>',
  sheet:'<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M4 9h16M4 14.5h16M10 9v11.5"/>',
  sat:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5z"/>',
  compare:'<rect x="3.5" y="5" width="7" height="14" rx="1.5"/><rect x="13.5" y="5" width="7" height="14" rx="1.5"/>',
  up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  dn:'<path d="M12 5v14M6 13l6 6 6-6"/>',
  ud:'<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>',
  good:'<path d="M5 12.5 10 17l9-10"/>',
  bad:'<path d="M12 7v6M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>'
};
const ic=(n,c)=>'<svg class="i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+P[n]+'</svg>';
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';

/* ---------- formatting ---------- */
const num=s=>{if(s==null)return null;const m=String(s).replace(/,/g,'').match(/-?\d+(\.\d+)?/);return m?+m[0]:null};
const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const usdShort=n=>n>=1e6?'$'+(n/1e6).toFixed(n>=1e7?1:2).replace(/\.?0+$/,'')+'M':'$'+Math.round(n/1e3)+'K';
const pad2=n=>String(n).padStart(2,'0');
const short=a=>String(a).replace(/\s+\d{5}$/,'');
const street=a=>String(a).split(',')[0];
const cityOf=a=>{const p=String(a).split(',');return p.length>1?p.slice(1).join(',').trim().replace(/\s+\d{5}$/,''):''};
const zipOf=a=>{const m=String(a).match(/(\d{5})\s*$/);return m?m[1]:''};
const slug=a=>String(a).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

/* ---------- vocab ---------- */
const TABS={H:'Homes',A:'Any Schools',E:'Elementary Only'};
const TABLONG={H:'Homes: all three schools pass',A:'Any Schools: schools don’t count',E:'Elementary Only: only the elementary school counts'};
const KINDS=[['det','Detached house','Detached'],['dethoa','Detached house in an HOA community','Detached, HOA'],['detcondo','Detached condo','Detached condo'],['duet','Attached house (duet)','Duet'],['town','Townhouse (row)','Townhouse'],['towncondo','Townhouse-style condo','Townhouse condo'],['stacked','Stacked condo','Stacked condo'],['unk','Not confirmed (detached or attached)','Not confirmed']];
const KL={},KS={};KINDS.forEach(([k,l,s])=>{KL[k]=l;KS[k]=s});
const NBT={'0':'No shared walls','1':'1 neighbor','1?':'1 neighbor (likely)','1g':'1 neighbor (garage wall only)','2':'2 neighbors','?':'Neighbors not confirmed'};
const nbGroup=n=>n==='0'?'0':(String(n)[0]==='1'?'1':(n==='2'?'2':'?'));
const NBG=[['0','None (detached)'],['1','1 neighbor'],['2','2 neighbors'],['?','Not confirmed']];
const LV={E:'Elementary',K8:'K-8',M:'Middle',H:'High'};
const REDTXT={in:'Inside the preferred area',line:'On the edge of the preferred area',out:'Outside the preferred area','?':'No map pin'};
const TIERORDER=['S','A+','A','A-','B+','B','B-','C+','C','C-','D'];
const tierScore=t=>{const i=TIERORDER.indexOf(String(t).trim());return i<0?50:i};
const tierVar=t=>'var(--t'+String(t)[0]+')';
const tierBadge=t=>'<span class="tier" style="--t:'+tierVar(t)+'">'+esc(t)+'</span>';

/* ---------- data prep ---------- */
const H=D.homes;
const PAGES=CFG.pages||{};
H.forEach((h,i)=>{
  h.i=i;h.L=String(h.tier)[0];h.sl=slug(h.a);
  h.priceN=num(h.price);h.sqN=num(h.sq);h.lotN=num(h.lot);h.bedsN=num(h.beds);h.bathsN=num(h.baths);
  h.domN=num(h.dom);h.ybN=num(h.yb);h.hoaN=num(h.hoa)||0;h.ppsfN=num(h.ppsf);
  h.compD=h.comp&&typeof h.comp.d==='number'?h.comp.d:null;
  const sc=(h.sch||[]).flatMap(s=>s.lv==='K8'?[s.s,s.s]:[s.s]).filter(x=>typeof x==='number');
  h.schAvg=sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length):null;
  h.schPass=(h.sch||[]).length?(h.sch||[]).every(s=>s.s>=s.bar):null;
  h.pending=h.L==='D'&&/pending|contingent|under contract/i.test(h.why||'');
  h.cut=(h.hist||[]).some(x=>/\b(cut|reduced|dropped)\b/i.test(x)&&!/relist/i.test(x));
  h.isNew=h.domN!=null&&h.domN<=14&&!h.pending;
  h.stretch=!!(OC&&h.priceN&&h.priceN>OC.budget);
  h.page=null;for(const k in PAGES)if(String(h.a).startsWith(k))h.page=PAGES[k];
  h._q=norm(h.a+' '+(h.area||''));
});
function norm(s){const AB={drive:'dr',street:'st',avenue:'ave',av:'ave',court:'ct',lane:'ln',circle:'cir',place:'pl',road:'rd',terrace:'ter',commons:'cmns',common:'cmns',cmn:'cmns',boulevard:'blvd',parkway:'pkwy',expressway:'expy',mount:'mt',north:'n',south:'s',east:'e',west:'w',unit:'#',apt:'#'};
  return String(s).toLowerCase().replace(/#\s*/g,'# ').replace(/[^a-z0-9# ]+/g,' ').split(/\s+/).filter(Boolean).map(w=>AB[w]||w)}
const KINDS_ON=KINDS.filter(([k])=>H.some(h=>h.kind===k));
const NB_ON=NBG.filter(([k])=>H.some(h=>nbGroup(h.nb)===k));
const TIERS_ON=['A','B','C','D'].filter(L=>H.some(h=>h.L===L||(L==='A'&&h.L==='S')));
const PMIN=Math.floor(Math.min(...H.map(h=>h.priceN||Infinity))/5e4)*5e4, PMAXD=Math.ceil(Math.max(...H.map(h=>h.priceN||0))/5e4)*5e4;

/* ---------- state ---------- */
const DEF={tab:'all',tier:['A','B'],kind:['det'],nb:NB_ON.map(x=>x[0]),pmin:null,pmax:OWNER&&OC?OC.budget:null,beds:0,baths:0,fav:false,red:false,hidePend:false};
const S={...DEF,tier:new Set(DEF.tier),kind:new Set(DEF.kind),nb:new Set(DEF.nb),q:[],sort:lsGet('hh-sort')||'tier',view:lsGet('hh-view')||'cards',page:1,per:+(lsGet('hh-per')||25),sel:null,cmp:[],zip:lsGet('hh-zip')!=='0',redLine:true,label:lsGet('hh-label')||'tier',base:lsGet('hh-base')||'sat',mode:'list'};
function tierOk(h){return S.tier.has(h.L)||(h.L==='S'&&S.tier.has('A'))}
function passes(h,skipQ){
  if(!skipQ&&S.q.length&&!S.q.every(t=>h._q.some(w=>w.startsWith(t))))return false;
  if(S.tab!=='all'&&h.tab!==S.tab)return false;
  if(!tierOk(h))return false;
  if(!S.kind.has(h.kind))return false;
  if(!S.nb.has(nbGroup(h.nb)))return false;
  if(S.pmin!=null&&h.priceN!=null&&h.priceN<S.pmin)return false;
  if(S.pmax!=null&&h.priceN!=null&&h.priceN>S.pmax)return false;
  if(S.beds&&!(h.bedsN>=S.beds))return false;
  if(S.baths&&!(h.bathsN>=S.baths))return false;
  if(S.fav&&!h.fav)return false;
  if(S.red&&!(h.red==='in'||h.red==='line'))return false;
  if(S.hidePend&&h.pending)return false;
  return true}
const visible=()=>H.filter(h=>passes(h));

/* ---------- theme ---------- */
const root=document.documentElement;
function themeMode(){return root.getAttribute('data-theme')||'system'}
function setTheme(m){if(m==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',m);lsSet('hh-theme',m==='system'?null:m);paintTheme();themeChanged()}
function paintTheme(){const b=$('#themebtn');if(!b)return;const m=themeMode();
  b.innerHTML=ic(m==='dark'?'moon':m==='light'?'sun':'sys');
  b.setAttribute('aria-label','Theme: '+(m==='system'?'match device':m)+'. Change theme');b.title='Theme: '+(m==='system'?'match device':m)}
const isDark=()=>themeMode()==='dark'||(themeMode()==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);

/* ---------- top bar ---------- */
$('#asof').textContent=CFG.asof?'Updated '+CFG.asof.replace(/,\s*\d{4}/,''):'';
(function(){
  const a=$('#acts');let h='';
  h+='<button type="button" class="btn mfilt" id="mfilt">'+ic('filter','sm')+'<span class="lbl">Filters</span><span class="n" id="mfn"></span></button>';
  for(const k in PAGES){const p=PAGES[k];h+='<a class="btn ghost hide-m" href="'+esc(p.href)+'" title="'+esc(p.title||k)+'">'+ic('play','sm')+'<span class="lbl">'+esc(k)+'</span></a>'}
  h+='<button type="button" class="btn ghost hide-m" id="guidebtn">'+ic('info','sm')+'<span class="lbl">How tiers work</span></button>';
  h+=OWNER?'<span class="viewtag own hide-m" title="You see your private details">'+ic('eye','sm')+'Owner view</span><a class="btn ghost hide-m" href="rates.html" title="Refinance watch: rates against your loan">Rates</a><a class="btn ghost hide-m" href="bed.html" title="Mattress and bed frame: your top picks, prices and sales">Bed</a><a class="btn ghost hide-m" href="'+esc(CFG.links&&CFG.links.share||'index.html')+'" title="Open the share view (what friends see)">Share view</a>'
         :'<a class="btn ghost icon hide-m" href="'+esc(CFG.links&&CFG.links.owner||'owner.html')+'" title="Owner sign-in" aria-label="Owner sign-in">'+ic('lock')+'</a>';
  if(OWNER)h+='<button type="button" class="btn ghost icon only-m" id="pagesbtn" aria-label="Other pages" title="Other pages">'+ic('menu')+'</button>';
  h+='<button type="button" class="btn ghost icon themebtn" id="themebtn"></button>';
  a.innerHTML=h;paintTheme();
  $('#themebtn').addEventListener('click',()=>{const m=themeMode();setTheme(m==='system'?(isDark()?'light':'dark'):m==='dark'?'light':'system')});
  $('#guidebtn').addEventListener('click',()=>openView('guide'));
  $('#mfilt').addEventListener('click',()=>openView('filters'));
  if(OWNER)$('#pagesbtn').addEventListener('click',()=>openView('pages'));
})();

/* ---------- map ---------- */
const map=L.map('map',{zoomSnap:0.5,minZoom:9,maxZoom:19,zoomControl:false,attributionControl:true,tap:false})
  .fitBounds(innerWidth<760?[[37.24,-122.06],[37.58,-121.76]]:[[37.2,-122.1],[37.58,-121.75]]);
L.control.zoom({position:'topright'}).addTo(map);
const css=v=>getComputedStyle(root).getPropertyValue(v).trim();
const simpleG=L.layerGroup(), roadLs=[];
Object.entries(D.roads||{}).forEach(([k,ls])=>ls.forEach(l=>roadLs.push([k,L.polyline(l,{color:css(k==='Exp'?'--exp':'--road'),weight:k==='Exp'?2:3.2,interactive:false}).addTo(simpleG)])));
[['Mountain View',37.392,-122.075],['Sunnyvale',37.372,-122.03],['Santa Clara',37.352,-121.962],['Cupertino',37.318,-122.04],['Campbell',37.283,-121.952],['Milpitas',37.44,-121.89],['Fremont',37.53,-121.97],['Newark',37.53,-122.035],['Downtown SJ',37.331,-121.89],['Berryessa',37.39,-121.86],['Evergreen',37.315,-121.775],['Willow Glen',37.302,-121.895],['Cambrian',37.258,-121.928],['Almaden',37.218,-121.87],['Saratoga',37.262,-122.025],['Los Gatos',37.233,-121.965]]
  .forEach(([n,a,b])=>L.marker([a,b],{interactive:false,keyboard:false,icon:L.divIcon({className:'',html:'<div class="city">'+n+'</div>',iconSize:[0,0]})}).addTo(simpleG));
[['101',37.405,-121.94],['101',37.27,-121.80],['280',37.322,-121.995],['280',37.318,-121.86],['880',37.395,-121.905],['680',37.36,-121.84],['85',37.255,-121.885],['85',37.37,-122.06],['87',37.27,-121.865],['17',37.27,-121.952],['237',37.413,-122.0]]
  .forEach(([n,a,b])=>L.marker([a,b],{interactive:false,keyboard:false,icon:L.divIcon({className:'',html:'<div class="shield">'+n+'</div>',iconSize:[0,0]})}).addTo(simpleG));
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/';
let tileFails=0;
const satImg=L.tileLayer(ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:19,attribution:'Imagery © Esri, Maxar, Earthstar Geographics'});
satImg.on('tileerror',()=>{if(++tileFails===6&&S.base==='sat'){setBase('map',true)}});
const satG=L.layerGroup([satImg,L.tileLayer(ESRI+'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,opacity:.8}),L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19})]);
const PREFZIP=new Set(CFG.prefZips||[]);
const zipG=L.layerGroup(), zipLab=L.layerGroup();
(D.zips||[]).forEach(z=>{z.r.forEach(r=>L.polygon(r,{className:'zipline',weight:1,fill:false,interactive:false}).addTo(zipG));
  L.marker(z.l,{interactive:false,keyboard:false,zIndexOffset:-2000,icon:L.divIcon({className:'',html:'<div class="ziplab'+(PREFZIP.has(z.z)?' pref':'')+'">'+z.z+'</div>',iconSize:[0,0]})}).addTo(zipLab)});
const redPoly=D.red?L.polygon(D.red,{color:css('--red'),weight:2,dashArray:'6 5',fillColor:css('--red'),fillOpacity:.035,interactive:false}):null;
function overlays(){
  if(S.zip){zipG.addTo(map);map.getZoom()>=12.5?zipLab.addTo(map):zipLab.remove()}else{zipG.remove();zipLab.remove()}
  if(redPoly){S.redLine?redPoly.addTo(map):redPoly.remove()}
}
map.on('zoomend',()=>{overlays();markerMode()});
function setBase(b,auto){S.base=b;if(!auto)lsSet('hh-base',b);
  if(b==='sat'){simpleG.remove();satG.addTo(map);satG.eachLayer(l=>l.bringToBack&&l.bringToBack())}else{satG.remove();simpleG.addTo(map)}
  $('#map').classList.toggle('is-sat',b==='sat');
  $$('.mbase button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.b===b)));
  if(redPoly)redPoly.setStyle(b==='sat'?{color:'#ff5a4a',weight:2.5,fillOpacity:.03}:{color:css('--red'),weight:2,fillOpacity:.035})}
function themeChanged(){roadLs.forEach(([k,l])=>l.setStyle({color:css(k==='Exp'?'--exp':'--road')}));setBase(S.base,true);if(you.circle)you.circle.setStyle({color:css('--you'),fillColor:css('--you')})}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{paintTheme();themeChanged()})}catch(e){}

const Ctl=(pos,build)=>{const C=L.Control.extend({options:{position:pos},onAdd(){const d=build();L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);return d}});return new C()};
Ctl('topleft',()=>{const d=L.DomUtil.create('div','mbase');d.setAttribute('role','group');d.setAttribute('aria-label','Base map');
  d.innerHTML='<button type="button" data-b="sat">Satellite</button><button type="button" data-b="map">Map</button>';
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setBase(b.dataset.b)});return d}).addTo(map);
let locBtn;
Ctl('topright',()=>{const d=L.DomUtil.create('div','mctl mbtns-1');
  d.innerHTML='<button type="button" id="locbtn" aria-pressed="false" aria-label="Show where I am" title="Show where I am">'+ic('loc')+'</button>'+
    '<button type="button" id="layerbtn" aria-label="Map layers and key" title="Map layers and key">'+ic('layers')+'</button>';
  locBtn=d.querySelector('#locbtn');locBtn.addEventListener('click',()=>{if(!you.watch)startLoc(true);else if(you.pos)map.setView([you.pos.lat,you.pos.lng],Math.max(map.getZoom(),14))});
  d.querySelector('#layerbtn').addEventListener('click',e=>openPop(e.currentTarget,layersPop));return d}).addTo(map);
function layersPop(){
  return '<h4>Show on the map</h4>'+
    '<label class="sw">ZIP code lines<input type="checkbox" data-l="zip"'+(S.zip?' checked':'')+'></label>'+
    (redPoly?'<label class="sw"><span>Preferred area<small>The region drawn as the first choice</small></span><input type="checkbox" data-l="redLine"'+(S.redLine?' checked':'')+'></label>':'')+
    '<h4 style="margin-top:14px">Marker labels</h4><div class="seg" role="group" aria-label="Marker labels"><button type="button" data-lab="tier" aria-pressed="'+(S.label==='tier')+'">Tier and rank</button><button type="button" data-lab="price" aria-pressed="'+(S.label==='price')+'">Price</button></div>'+
    '<h4 style="margin-top:16px">Key</h4><div class="mkey">'+
    ['A','B','C','D'].map(L=>'<div class="r"><span class="mk" style="--c:var(--t'+L+')">'+L+'</span>'+({A:'A tier: great or upper good',B:'B tier: good',C:'C tier: below good',D:'D: can’t buy now (pending, or a deal-breaker)'}[L])+'</div>').join('')+
    '<div class="r"><span class="mk" style="--c:var(--tA)">A 3</span>Rounded: detached house</div>'+
    '<div class="r"><span class="mk att" style="--c:var(--tA)">A 3</span>Square: townhouse, duet or condo</div>'+
    '<div class="r"><span class="mk out" style="--c:var(--tB)">B 7</span>Outlined: Any Schools or Elementary Only tab</div>'+
    '<div class="r"><span class="mk" style="--c:var(--tA)">'+STAR+'A 1</span>Shortlist</div>'+
    (OWNER?'<div class="r"><span class="mk st" style="--c:var(--tB)">B 4</span>Dashed ring: stretch (over budget)</div>':'')+
    (redPoly?'<div class="r"><span class="ln"></span>Preferred area</div>':'')+
    '<div class="r"><span class="zl"></span>ZIP code boundary</div></div>'+
    '<p class="hint">Zoom out and markers shrink to dots. The number is the home’s rank on its own tab.</p>'}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.l){S[t.dataset.l]=t.checked;if(t.dataset.l==='zip')lsSet('hh-zip',t.checked?null:'0');overlays()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lab]');if(!b)return;S.label=b.dataset.lab;lsSet('hh-label',S.label);$$('[data-lab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lab===S.label)));markers.forEach((m,i)=>m.setIcon(icon(H[i])))});

/* markers */
const markers=new Map();
const isAtt=h=>!/^det/.test(h.kind)&&h.kind!=='detcondo';
function mLabel(h){return S.label==='price'&&h.priceN?usdShort(h.priceN):h.tier+' '+h.rank}
function icon(h){const z=map.getZoom(),dot=z<12;
  const cls='mk'+(isAtt(h)?' att':'')+(h.tab==='H'?'':' out')+(h.L==='D'?' dim':'')+(h.stretch?' st':'')+(dot?' dot':'')+(S.sel===h.i?' sel':'');
  return L.divIcon({className:'',html:'<div class="'+cls+'" style="--c:'+tierVar(h.tier)+';--d:'+((h.i*37)%600)+'ms">'+(h.fav?STAR:'')+esc(mLabel(h))+'</div>',iconSize:[0,0]})}
H.forEach(h=>{if(h.lat==null)return;
  const m=L.marker([h.lat,h.lng],{icon:icon(h),keyboard:true,title:short(h.a)+', '+h.tier+' #'+h.rank,riseOnHover:true,zIndexOffset:(h.L==='D'?-500:0)+(h.tab==='H'?200:0)+(h.fav?300:0)-h.rank});
  m.bindTooltip(()=>'<b>'+esc(h.price)+'</b>'+esc(street(h.a))+'<br><span style="color:var(--muted)">'+esc(h.tier)+' #'+h.rank+', '+esc(TABS[h.tab])+' tab</span>',{className:'tt',direction:'top',offset:[0,-12],opacity:1});
  m.on('click',()=>{openHome(h.i,{from:'map'})});
  markers.set(h.i,m)});
let lastDot=null;
function markerMode(){const dot=map.getZoom()<12;if(dot===lastDot)return;lastDot=dot;markers.forEach((m,i)=>m.setIcon(icon(H[i])))}
function hl(i,on){const m=markers.get(i);const el=m&&m.getElement()&&m.getElement().querySelector('.mk');if(el)el.classList.toggle('hov',on)}

/* ---------- popovers ---------- */
let popEl=null,popBtn=null,popFn=null;
function closePop(){if(popEl){popEl.remove();popEl=null}if(popBtn){popBtn.setAttribute('aria-expanded','false');popBtn=null}popFn=null}
function openPop(btn,fn){if(popBtn===btn){closePop();return}closePop();
  popEl=document.createElement('div');popEl.className='pop';popEl.setAttribute('role','dialog');popEl.setAttribute('aria-label',btn.getAttribute('aria-label')||btn.textContent.trim());
  popEl.innerHTML=fn();document.body.appendChild(popEl);popBtn=btn;popFn=fn;btn.setAttribute('aria-expanded','true');placePop();
  const f=popEl.querySelector('input,button,select');if(f&&!isPhone())f.focus({preventScroll:true})}
function placePop(){if(!popEl||!popBtn)return;const r=popBtn.getBoundingClientRect(),w=popEl.offsetWidth;
  let x=r.left>innerWidth*0.55?r.right-w:r.left;x=Math.max(12,Math.min(x,innerWidth-w-12));const hh=popEl.offsetHeight;if(r.bottom+8+hh>innerHeight-12&&r.top>innerHeight/2){popEl.style.top=Math.max(12,r.top-8-hh)+'px';popEl.style.left=x+'px';return}popEl.style.left=x+'px';popEl.style.top=(r.bottom+8)+'px'}
function refreshPop(){if(popEl&&popFn){const sc=popEl.scrollTop;popEl.innerHTML=popFn();popEl.scrollTop=sc}}
document.addEventListener('mousedown',e=>{if(popEl&&!popEl.contains(e.target)&&popBtn&&!popBtn.contains(e.target))closePop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(popEl){const b=popBtn;closePop();b&&b.focus();return}if(S.mode!=='list'){openView('list')}}});
addEventListener('resize',()=>{placePop()});

/* ---------- filters ---------- */
const cnt=(f)=>H.filter(f).length;
const FG={
  tier:{label:()=>{const on=['A','B','C','D'].filter(x=>S.tier.has(x)&&TIERS_ON.includes(x));return on.length===TIERS_ON.length?'Tier':'Tier: '+on.join(', ')},
    active:()=>!(eqSet(S.tier,new Set(DEF.tier))),
    body:()=>'<h4>Tier</h4>'+TIERS_ON.map(L=>'<label class="ck"><input type="checkbox" data-f="tier" value="'+L+'"'+(S.tier.has(L)?' checked':'')+'>'+'<span class="tier" style="--t:var(--t'+L+')">'+L+'</span><span>'+({A:'Great or upper good',B:'Good',C:'Below good',D:'Can’t buy now'}[L])+'</span><span class="n">'+cnt(h=>h.L===L||(L==='A'&&h.L==='S'))+'</span></label>').join('')+
      '<label class="sw" style="margin-top:6px"><span>Hide pending sales</span><input type="checkbox" data-f="hidePend"'+(S.hidePend?' checked':'')+'></label>'+
      '<p class="hint"><button type="button" class="linkb" data-open="guide">What makes an A, B, C or D?</button></p>'},
  price:{label:()=>S.pmin==null&&S.pmax==null?'Price':'Price: '+(S.pmin!=null?usdShort(S.pmin):'')+(S.pmin!=null&&S.pmax!=null?'–':S.pmin!=null?'+':'Up to ')+(S.pmax!=null?usdShort(S.pmax):''),
    active:()=>S.pmin!==DEF.pmin||S.pmax!==DEF.pmax,
    body:()=>'<h4>List price</h4><div class="prices"><label class="money"><span class="sr">Minimum price</span><input data-f="pmin" inputmode="numeric" placeholder="No min" value="'+(S.pmin!=null?S.pmin.toLocaleString('en-US'):'')+'"></label><span>to</span><label class="money"><span class="sr">Maximum price</span><input data-f="pmax" inputmode="numeric" placeholder="No max" value="'+(S.pmax!=null?S.pmax.toLocaleString('en-US'):'')+'"></label></div>'+
      '<div class="presets">'+(OWNER&&OC?'<button type="button" class="bud" data-pp="0,'+OC.budget+'">My budget ('+usdShort(OC.budget)+')</button>':'')+
      [[null,1e6],[null,1.25e6],[null,1.5e6],[1e6,1.5e6],[null,null]].map(([a,b])=>'<button type="button" data-pp="'+(a||0)+','+(b||0)+'">'+(a==null&&b==null?'Any price':a==null?'Under '+usdShort(b):usdShort(a)+'–'+usdShort(b))+'</button>').join('')+'</div>'+
      (OWNER&&OC?'<p class="hint">Over '+usdShort(OC.budget)+' is the stretch range (detached houses only).</p>':'<p class="hint">Prices run from '+usdShort(PMIN)+' to '+usdShort(PMAXD)+'.</p>')},
  type:{label:()=>{const on=KINDS_ON.filter(([k])=>S.kind.has(k));return on.length===KINDS_ON.length?'Home type':on.length===1?on[0][2]:'Home type ('+on.length+')'},
    active:()=>!eqSet(S.kind,new Set(DEF.kind)),
    body:()=>'<h4>Home type</h4>'+KINDS_ON.map(([k,l])=>'<label class="ck"><input type="checkbox" data-f="kind" value="'+k+'"'+(S.kind.has(k)?' checked':'')+'><span>'+esc(l)+'</span><span class="n">'+cnt(h=>h.kind===k)+'</span></label>').join('')+
      '<h4 style="margin-top:14px">Shared walls</h4>'+NB_ON.map(([k,l])=>'<label class="ck"><input type="checkbox" data-f="nb" value="'+k+'"'+(S.nb.has(k)?' checked':'')+'><span>'+esc(l)+'</span><span class="n">'+cnt(h=>nbGroup(h.nb)===k)+'</span></label>').join('')+
      '<div class="foot"><button type="button" class="linkb" data-all="kind">Select all</button><button type="button" class="linkb" data-only="det">Detached only</button></div>'},
  rooms:{label:()=>!S.beds&&!S.baths?'Beds & baths':(S.beds?S.beds+'+ bd':'')+(S.beds&&S.baths?', ':'')+(S.baths?S.baths+'+ ba':''),
    active:()=>!!(S.beds||S.baths),
    body:()=>'<h4>Bedrooms</h4><div class="row">'+[0,2,3,4].map(n=>'<button type="button" class="opt" data-beds="'+n+'" aria-pressed="'+(S.beds===n)+'">'+(n?n+'+':'Any')+'</button>').join('')+'</div>'+
      '<h4 style="margin-top:14px">Bathrooms</h4><div class="row">'+[0,1.5,2,3].map(n=>'<button type="button" class="opt" data-baths="'+n+'" aria-pressed="'+(S.baths===n)+'">'+(n?n+'+':'Any')+'</button>').join('')+'</div>'},
  more:{label:()=>{const n=[S.fav,S.red].filter(Boolean).length;return n?'More ('+n+')':'More'},
    active:()=>S.fav||S.red,
    body:()=>'<h4>More filters</h4>'+
      '<label class="sw"><span>Shortlist only<small>'+cnt(h=>h.fav)+' homes starred as favorites</small></span><input type="checkbox" data-f="fav"'+(S.fav?' checked':'')+'></label>'+
      (redPoly?'<label class="sw"><span>Preferred area only<small>Inside or on the edge of the drawn region</small></span><input type="checkbox" data-f="red"'+(S.red?' checked':'')+'></label>':'')}
};
function eqSet(a,b){if(a.size!==b.size)return false;for(const x of a)if(!b.has(x))return false;return true}
function filtersChanged(){return Object.values(FG).some(g=>g.active())}
function renderFbar(){
  const f=$('#fbar');
  f.innerHTML=Object.entries(FG).map(([k,g])=>'<div class="fb"><button type="button" class="btn'+(g.active()?' on':'')+'" data-fg="'+k+'" aria-haspopup="dialog" aria-expanded="false">'+esc(g.label())+ic('down','sm')+'</button></div>').join('')+
    '<span class="div" aria-hidden="true"></span><button type="button" class="reset" data-reset'+(filtersChanged()?'':' hidden')+'>Reset filters</button>'+
    '<button type="button" class="reset" data-showall>Show all '+H.length+'</button>'+
    '<span class="shown" id="shown"></span>';
  const n=Object.values(FG).filter(g=>g.active()).length;const mfn=$('#mfn');if(mfn)mfn.textContent=n?n:'';
}
$('#fbar').addEventListener('click',e=>{const b=e.target.closest('[data-fg]');if(b){openPop(b,FG[b.dataset.fg].body);return}});
function applyFilters(){S.page=1;renderFbar();render();refreshPop();if(S.mode==='filters')renderFiltersView()}
function setPrice(which,v){S[which]=v;if(S.pmin!=null&&S.pmax!=null&&S.pmin>S.pmax){const t=S.pmin;S.pmin=S.pmax;S.pmax=t}applyFilters()}
function parseMoney(s){s=String(s).trim().toLowerCase().replace(/[$,\s]/g,'');if(!s)return null;const m=s.match(/^(\d*\.?\d+)(m|k)?$/);if(!m)return undefined;let v=parseFloat(m[1]);if(m[2]==='m')v*=1e6;else if(m[2]==='k')v*=1e3;else if(v<10)v*=1e6;else if(v<10000)v*=1e3;return Math.round(v)}
document.addEventListener('change',e=>{const t=e.target,f=t.dataset&&t.dataset.f;if(!f)return;
  if(f==='tier'||f==='kind'||f==='nb'){const set=S[f];t.checked?set.add(t.value):set.delete(t.value);applyFilters()}
  else if(f==='fav'||f==='red'||f==='hidePend'){S[f]=t.checked;applyFilters()}
  else if(f==='pmin'||f==='pmax'){const v=parseMoney(t.value);if(v===undefined){t.value=S[f]!=null?S[f].toLocaleString('en-US'):'';return}setPrice(f,v)}});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t.dataset&&(t.dataset.f==='pmin'||t.dataset.f==='pmax')){t.blur()}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-pp],[data-beds],[data-baths],[data-all],[data-only],[data-reset],[data-showall],[data-open]');if(!t)return;
  if(t.dataset.pp){const[a,b]=t.dataset.pp.split(',').map(Number);S.pmin=a||null;S.pmax=b||null;applyFilters()}
  else if(t.dataset.beds!=null){S.beds=+t.dataset.beds;applyFilters()}
  else if(t.dataset.baths!=null){S.baths=+t.dataset.baths;applyFilters()}
  else if(t.dataset.all){KINDS_ON.forEach(([k])=>S.kind.add(k));NB_ON.forEach(([k])=>S.nb.add(k));applyFilters()}
  else if(t.dataset.only){S.kind=new Set([t.dataset.only]);applyFilters()}
  else if(t.hasAttribute('data-reset')){resetFilters()}
  else if(t.hasAttribute('data-showall')){showAll()}
  else if(t.dataset.open){closePop();openView(t.dataset.open)}});
function resetFilters(){Object.assign(S,{tab:DEF.tab,pmin:DEF.pmin,pmax:DEF.pmax,beds:0,baths:0,fav:false,red:false,hidePend:false,tier:new Set(DEF.tier),kind:new Set(DEF.kind),nb:new Set(DEF.nb)});applyFilters()}
function showAll(){Object.assign(S,{tab:'all',pmin:null,pmax:null,beds:0,baths:0,fav:false,red:false,hidePend:false,tier:new Set(TIERS_ON),kind:new Set(KINDS_ON.map(x=>x[0])),nb:new Set(NB_ON.map(x=>x[0]))});closePop();applyFilters()}

/* ---------- panel views ---------- */
const panel=$('#panel');
const SORTS=[['tier','Best tier first'],['price','Price: low to high'],['price-d','Price: high to low'],['ppsf','Price per sq ft'],['comp','Best value vs similar sales'],['new','Newest listings'],['sq','Largest'],['school','Best schools'],['near','Nearest to me']];
function sorter(k){const by=(f,d)=>(a,b)=>{const x=f(a),y=f(b);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return d?y-x:x-y};
  const base=(a,b)=>tierScore(a.tier)-tierScore(b.tier)||'HAE'.indexOf(a.tab)-'HAE'.indexOf(b.tab)||a.rank-b.rank;
  const f={tier:base,price:by(h=>h.priceN),'price-d':by(h=>h.priceN,1),ppsf:by(h=>h.ppsfN),comp:by(h=>h.compD),new:by(h=>h.domN),sq:by(h=>h.sqN,1),school:by(h=>h.schAvg,1),near:by(h=>homeMi(h)),
    addr:(a,b)=>String(a.a).localeCompare(b.a),beds:by(h=>h.bedsN,1),baths:by(h=>h.bathsN,1),lot:by(h=>h.lotN,1),yb:by(h=>h.ybN,1),hoa:by(h=>h.hoaN),tab:(a,b)=>'HAE'.indexOf(a.tab)-'HAE'.indexOf(b.tab)||a.rank-b.rank}[k.replace(/-r$/,'')]||base;
  return k.endsWith('-r')?(a,b)=>f(b,a)||base(a,b):(a,b)=>f(a,b)||base(a,b)}
const shownEl=()=>$('#shown');

function renderList(){
  const vis=visible(), byTab={all:0,H:0,A:0,E:0};
  H.forEach(h=>{if(passes(h,false)||(S.tab!=='all'&&(()=>{const t=S.tab;S.tab='all';const r=passes(h);S.tab=t;return r})())){}});
  {const t=S.tab;S.tab='all';H.forEach(h=>{if(passes(h)){byTab.all++;byTab[h.tab]++}});S.tab=t}
  const rows=vis.slice().sort(sorter(S.sort));
  const pages=Math.max(1,Math.ceil(rows.length/S.per));if(S.page>pages)S.page=pages;
  const pg=rows.slice((S.page-1)*S.per,S.page*S.per);
  const sh=shownEl();if(sh)sh.innerHTML='<b>'+vis.length+'</b> of '+H.length+' homes';
  let h='<div class="pv" id="pv-list"><div class="sheet-handle" aria-hidden="true"></div><div class="rhead"><div class="l1"><h2>'+vis.length+' homes<span>'+(S.q.length?'matching your search':vis.length===H.length?'all on the sheet':'of '+H.length+' on the sheet')+'</span></h2><div class="ctl">'+
    '<label class="sr" for="sortsel">Sort</label><select id="sortsel">'+SORTS.filter(([k])=>k!=='near'||you.pos).map(([k,l])=>'<option value="'+k+'"'+(S.sort===k?' selected':'')+'>'+l+'</option>').join('')+(SORTS.some(([k])=>k===S.sort)?'':'<option selected>Custom (table)</option>')+'</select>'+
    '<div class="seg" role="group" aria-label="Layout"><button type="button" data-view="cards" aria-pressed="'+(S.view==='cards')+'" aria-label="Cards" title="Cards">'+ic('list','sm')+'</button><button type="button" data-view="table" aria-pressed="'+(S.view==='table')+'" aria-label="Table" title="Table">'+ic('table','sm')+'</button></div></div></div>'+
    '<div class="tabsrow"><div class="seg" role="tablist" aria-label="Sheet tab">'+[['all','All'],['H','Homes'],['A','Any Schools'],['E','Elementary Only']].map(([k,l])=>'<button type="button" role="tab" data-tab="'+k+'" aria-selected="'+(S.tab===k)+'" title="'+esc(k==='all'?'Every tab':TABLONG[k])+'">'+l+' <span class="n">'+byTab[k]+'</span></button>').join('')+'</div></div>'+
    (filtersChanged()&&!isPhone()?'':'')+
    '</div><div class="pscroll" id="pscroll">';
  if(!rows.length){h+='<div class="empty"><h3>No homes match</h3><p>'+(S.q.length?'Nothing matches “'+esc($('#q').value)+'” with these filters.':'These filters hide every home.')+'</p><button type="button" class="btn pri" data-showall>Show all '+H.length+' homes</button></div>'}
  else if(S.view==='table')h+=tableHtml(pg);
  else h+='<ul class="cards">'+pg.map(cardHtml).join('')+'</ul>';
  h+='</div>';
  if(rows.length>S.per||rows.length>25)h+=pagerHtml(rows.length,pages);
  if(S.cmp.length)h+=trayHtml();
  h+='</div>';
  panel.innerHTML=h;wideTable();
  $('#sortsel').addEventListener('change',e=>{S.sort=e.target.value;lsSet('hh-sort',S.sort);if(S.sort==='near'&&!you.watch)startLoc(false);S.page=1;renderList()});
  bindSheet();
}
function cardHtml(h){
  const c=h.compD;const comp=c==null?'':c<=-5?'<span class="badge good">'+Math.round(-c)+'% below similar sales</span>':c<=5?'<span class="badge">In line with similar sales</span>':'<span class="badge bad">'+Math.round(c)+'% above similar sales</span>';
  const mi=homeMi(h);
  return '<li class="hc'+(S.sel===h.i?' sel':'')+'" data-i="'+h.i+'" tabindex="0" aria-label="'+esc(short(h.a))+', '+esc(h.price)+', tier '+esc(h.tier)+'">'+
    '<div class="tc">'+tierBadge(h.tier)+'<span class="rk">#'+pad2(h.rank)+'</span></div>'+
    '<div><div class="pr"><b>'+esc(h.price)+'</b>'+(OWNER&&h.mo?'<span class="mo">'+esc(String(h.mo).replace(/\/mo$/,''))+'/mo</span>':'')+(h.hoaN?'<span class="mo">HOA '+usd(h.hoaN)+'</span>':'')+'</div>'+
    '<div class="ad">'+esc(short(h.a))+'</div>'+
    '<div class="ft"><span>'+esc(h.beds)+' bd</span><span>'+esc(h.baths)+' ba</span>'+(h.sqN?'<span>'+h.sqN.toLocaleString('en-US')+' sq ft</span>':'')+'<span>'+esc(KS[h.kind]||'')+'</span>'+(S.tab==='all'?'<span>'+esc(TABS[h.tab])+' tab</span>':'')+'</div>'+
    '<div class="bd">'+(h.pending?'<span class="badge warn">Pending</span>':'')+(h.isNew?'<span class="badge acc">New</span>':'')+(h.cut?'<span class="badge">Price cut</span>':'')+(h.stretch?'<span class="badge warn">Stretch</span>':'')+comp+(h.schAvg!=null?'<span class="badge'+(h.schPass?' good':'')+'">Schools '+h.schAvg+'</span>':'')+(mi!=null?'<span class="badge acc">'+fmtMi(mi)+'</span>':'')+'</div>'+
    (h.L==='D'&&h.why?'<div class="why">'+esc(h.why)+'</div>':'')+
    '</div>'+(h.fav?'<span class="fav" title="On the shortlist">'+STAR+'</span>':'')+
    '<label class="cmpck" title="Add to compare"><input type="checkbox" data-cmp="'+h.i+'"'+(S.cmp.includes(h.i)?' checked':'')+'>Compare</label></li>'}
const COLS=[['tier','Tier',h=>tierBadge(h.tier)+' <span class="dim">#'+pad2(h.rank)+'</span>'],['addr','Address',h=>esc(street(h.a))+'<span class="sub">'+esc(cityOf(h.a))+'</span>','addr'],['price','Price',h=>esc(h.price),'num'],['ppsf','$/sq ft',h=>h.ppsfN?usd(h.ppsfN):'–','num'],['comp','vs similar',h=>h.compD==null?'<span class="dim">–</span>':'<span class="'+(h.compD<=5?'good':'bad')+'">'+(h.compD<=-5?Math.round(h.compD)+'%':h.compD<=5?'In line':'+'+Math.round(h.compD)+'%')+'</span>','num'],['beds','Beds',h=>esc(h.beds),'num'],['baths','Baths',h=>esc(h.baths),'num'],['sq','Sq ft',h=>h.sqN?h.sqN.toLocaleString('en-US'):'–','num'],['lot','Lot',h=>h.lotN&&h.lotN>300?h.lotN.toLocaleString('en-US'):'–','num'],['yb','Built',h=>esc(h.yb||'–'),'num'],['hoa','HOA',h=>h.hoaN?usd(h.hoaN):'$0','num'],['school','Schools',h=>h.schAvg==null?'–':'<span class="'+(h.schPass?'good':'')+'">'+h.schAvg+'</span>','num'],['new','Days',h=>h.domN!=null?h.domN:'–','num'],['tab','Tab',h=>esc(TABS[h.tab])]];
const DESC0=new Set(['sq','school','beds','baths','lot','yb']);
function tableHtml(rows){
  const cur=S.sort.replace(/-r$/,''),rev=S.sort.endsWith('-r');
  return '<div class="tw"><table class="rt"><thead><tr>'+COLS.map(([k,l,,c])=>{const on=cur===k||(k==='price'&&cur==='price-d');const dir=on?((k==='price'&&cur==='price-d')!==rev?'descending':(DESC0.has(k)!==rev?'descending':'ascending')):null;
      return '<th'+(c==='num'?' class="num"':'')+(on?' aria-sort="'+dir+'"':'')+'><button type="button" data-sort="'+k+'">'+l+ic(on?(dir==='descending'?'dn':'up'):'ud','ar')+'</button></th>'}).join('')+'</tr></thead><tbody>'+
    rows.map(h=>'<tr data-i="'+h.i+'" tabindex="0"'+(S.sel===h.i?' class="sel"':'')+'>'+COLS.map(([k,,f,c])=>'<td'+(c?' class="'+c+'"':'')+'>'+f(h)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function pagerHtml(n,pages){const a=(S.page-1)*S.per+1,b=Math.min(n,S.page*S.per);
  let nums=[];for(let p=1;p<=pages;p++){if(p===1||p===pages||Math.abs(p-S.page)<=1)nums.push(p);else if(nums[nums.length-1]!=='…')nums.push('…')}
  return '<nav class="pager" aria-label="Pages"><span>'+a+'–'+b+' of '+n+'</span><div class="pg"><button type="button" data-pg="'+(S.page-1)+'" aria-label="Previous page"'+(S.page<=1?' disabled':'')+'>'+ic('back','sm')+'</button>'+
    nums.map(p=>p==='…'?'<span class="dim">…</span>':'<button type="button" data-pg="'+p+'"'+(p===S.page?' aria-current="page"':'')+'>'+p+'</button>').join('')+
    '<button type="button" data-pg="'+(S.page+1)+'" aria-label="Next page"'+(S.page>=pages?' disabled':'')+'>'+ic('next','sm')+'</button></div>'+
    '<label><span class="sr">Homes per page</span><select data-per>'+[25,50,100].map(x=>'<option'+(S.per===x?' selected':'')+'>'+x+'</option>').join('')+'</select></label></nav>'}
function trayHtml(){return '<div class="ctray"><div class="chips">'+S.cmp.map(i=>'<span class="chip"><span>'+esc(street(H[i].a))+'</span><button type="button" data-uncmp="'+i+'" aria-label="Remove '+esc(street(H[i].a))+'">'+ic('x','sm')+'</button></span>').join('')+'</div><button type="button" class="btn pri" data-open="compare"'+(S.cmp.length<2?' disabled':'')+'>'+ic('compare','sm')+'Compare '+S.cmp.length+'</button></div>'}
panel.addEventListener('click',e=>{const t=e.target;
  if(t.closest('[data-cmp],.cmpck'))return;
  const v=t.closest('[data-view]');if(v){S.view=v.dataset.view;lsSet('hh-view',S.view);renderList();return}
  const tb=t.closest('[data-tab]');if(tb){S.tab=tb.dataset.tab;S.page=1;render();return}
  const so=t.closest('[data-sort]');if(so){const k=so.dataset.sort;const cur=S.sort.replace(/-r$/,'');let next=k;
    if(k==='price'){next=S.sort==='price'?'price-d':'price'}else if(cur===k)next=S.sort.endsWith('-r')?k:k+'-r';S.sort=next;S.page=1;renderList();return}
  const pg=t.closest('[data-pg]');if(pg&&!pg.disabled){S.page=+pg.dataset.pg;renderList();$('#pscroll').scrollTop=0;return}
  const uc=t.closest('[data-uncmp]');if(uc){S.cmp=S.cmp.filter(x=>x!==+uc.dataset.uncmp);S.mode==='compare'&&S.cmp.length<2?openView('list'):S.mode==='compare'?openView('compare'):renderList();return}
  const row=t.closest('[data-i]');if(row&&!t.closest('a')){openHome(+row.dataset.i,{from:'list'})}});
panel.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.cmp!=null){const i=+t.dataset.cmp;if(t.checked){if(S.cmp.length>=3){t.checked=false;toast('Compare up to 3 homes at a time');return}S.cmp.push(i)}else S.cmp=S.cmp.filter(x=>x!==i);
    const sc=$('#pscroll')&&$('#pscroll').scrollTop;renderList();if($('#pscroll'))$('#pscroll').scrollTop=sc;return}
  if(t.hasAttribute('data-per')){S.per=+t.value;lsSet('hh-per',S.per);S.page=1;renderList()}});
panel.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const row=e.target.closest('[data-i]');if(row&&e.target===row)openHome(+row.dataset.i,{from:'list'})});
panel.addEventListener('mouseover',e=>{const r=e.target.closest('[data-i]');if(r)hl(+r.dataset.i,true)});
panel.addEventListener('mouseout',e=>{const r=e.target.closest('[data-i]');if(r)hl(+r.dataset.i,false)});
function toast(m){const n=document.createElement('div');n.className='locnote';n.style.cssText='position:fixed;bottom:20px;z-index:2000';n.textContent=m;document.body.appendChild(n);setTimeout(()=>n.remove(),2400)}

function wideTable(){const w=S.mode==='list'&&S.view==='table'&&!isPhone(),sp=$('.split');if(sp.classList.contains('wide')!==w){sp.classList.toggle('wide',w);setTimeout(()=>map.invalidateSize(),260)}}
/* ---------- home detail ---------- */
function openHome(i,o){o=o||{};S.sel=i;S.mode='home';const h=H[i];
  markers.forEach((m,j)=>{const el=m.getElement()&&m.getElement().querySelector('.mk');if(el)el.classList.toggle('sel',j===i)});
  renderHome(h);
  if(location.hash!=='#home='+h.sl)history.replaceState(null,'','#home='+h.sl);
  const m=markers.get(i);
  if(m){if(!map.hasLayer(m))m.addTo(map);
    if(isPhone()){sheetTo('half');setTimeout(()=>{const z=Math.max(map.getZoom(),14),hgt=$('#map').clientHeight,pt=map.project(m.getLatLng(),z);pt.y+=hgt*0.22;map.setView(map.unproject(pt,z),z,{animate:!RM})},60)}
    else if(o.from!=='map'){map.setView(m.getLatLng(),Math.max(map.getZoom(),14),{animate:!RM})}}
  else if(isPhone())sheetTo('full');
}
function backBar(title){return '<div class="sheet-handle" aria-hidden="true"></div><div class="dbar"><button type="button" class="btn ghost" data-back>'+ic('back','sm')+'Back to list</button><span class="t">'+esc(title||'')+'</span></div>'}
const satUrl=h=>'https://www.google.com/maps/@?api=1&map_action=map&center='+h.lat+','+h.lng+'&zoom=20&basemap=satellite';
const gUrl=h=>'https://www.google.com/maps/dir/?api=1&destination='+h.lat+','+h.lng+'&travelmode=driving';
function renderHome(h){$('.split').classList.remove('wide');setTimeout(()=>map.invalidateSize(),60);
  const c=h.comp;
  let x=backBar(street(h.a))+'<div class="pscroll"><article class="dt" aria-labelledby="dt-h">';
  x+='<div class="meta">'+tierBadge(h.tier)+'<span><b style="color:var(--ink)">#'+pad2(h.rank)+'</b> on the '+esc(TABS[h.tab])+' tab</span>'+(h.fav?'<span class="badge" style="color:var(--star)">'+STAR.replace('<svg','<svg style="width:12px;height:12px;fill:currentColor"')+'Shortlist</span>':'')+(h.pending?'<span class="badge warn">Pending</span>':'')+(h.isNew?'<span class="badge acc">New</span>':'')+(h.stretch?'<span class="badge warn">Stretch: '+usd(h.priceN-OC.budget)+' over budget</span>':'')+'</div>';
  x+='<h2 id="dt-h">'+(h.link?'<a href="'+esc(h.link)+'" target="_blank" rel="noopener">'+esc(street(h.a))+'</a>':esc(street(h.a)))+'</h2><div class="loc">'+esc(cityOf(h.a))+' '+esc(zipOf(h.a))+(h.area?', '+esc(String(h.area).replace(/\s*\(#.*$/,'').replace(/,\s*\d{5}$/,'')):'')+'</div>';
  x+='<div class="price"><b>'+esc(h.price)+'</b>'+(h.ppsfN?'<span class="dim">'+usd(h.ppsfN)+'/sq ft</span>':'')+'<span class="dim">'+(h.hoaN?'HOA '+usd(h.hoaN)+'/mo':'No HOA')+'</span></div>';
  x+='<div class="facts">'+[[h.beds,'Beds'],[h.baths,'Baths'],[h.sqN?h.sqN.toLocaleString('en-US'):'–','Sq ft'],[h.lotN&&h.lotN>300?h.lotN.toLocaleString('en-US'):'–','Lot sq ft'],[h.yb||'–','Built'],[(h.st||'').replace(/\s*stor(y|ies).*/i,'')||'–','Stories']].map(([v,l])=>'<div><b>'+esc(v)+'</b><span>'+l+'</span></div>').join('')+'</div>';
  x+='<div class="acts2">'+(h.lat!=null?'<a class="btn pri" href="'+esc(gUrl(h))+'" target="_blank" rel="noopener">'+ic('nav')+'Directions</a><button type="button" class="btn" data-drive="'+h.i+'">'+ic('car')+'Drive time</button>':'')+
    (h.page?'<a class="btn" href="'+esc(h.page.href)+'">'+ic('play')+esc(h.page.label||'Visit page')+'</a>':'')+
    (h.link?'<a class="btn" href="'+esc(h.link)+'" target="_blank" rel="noopener">'+ic('ext')+'Listing</a>':'')+
    (h.lat!=null?'<a class="btn" href="'+esc(satUrl(h))+'" target="_blank" rel="noopener">'+ic('sat')+'Satellite</a>':'')+
    (h.row?'<a class="btn" href="'+esc(h.row)+'" target="_blank" rel="noopener">'+ic('sheet')+(CFG.sheetLabel||'Sheet')+' row '+esc(h.rowN||'')+'</a>':'')+
    '<button type="button" class="btn ghost" data-copy="'+h.i+'">'+ic('link')+'Copy link</button></div>';
  x+='<div class="drive" id="drive" aria-live="polite">'+(distLine(h)||'')+'</div>';
  // why
  let why=h.whyT;const gen=!why;if(h.L==='D'&&!why&&h.why)why='Can’t buy right now: '+h.why+'.';
  if(!why)why=(TIERMEAN[h.L]||'');
  const list=(cls,t,a)=>a&&a.length?'<div class="'+cls+'"><h4>'+ic(cls==='g'?'good':'bad','sm')+t+'</h4><ul>'+a.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></div>':'';
  x+='<section><h3>Why it’s '+esc(h.tier)+'<button type="button" class="btn ghost" data-open="guide" style="min-height:28px;font-size:12.5px">How tiers work</button></h3><p class="whyp'+(gen?' dim':'')+'">'+esc(why)+'</p>'+((h.pros&&h.pros.length)||(h.cons&&h.cons.length)?'<div class="pc">'+list('g','Going for it',h.pros)+list('b','Holding it back',h.cons)+'</div>':'')+'</section>';
  // comps
  if(c||h.cmp)x+='<section><h3>Price vs similar sales</h3><div id="cmpw">'+cmpHtml(h)+'</div></section>';
  // monthly
  x+='<section><h3>Monthly cost</h3>'+calcHtml(h)+'</section>';
  // visits
  if(h.visits&&h.visits.length)x+='<section><h3>Visits</h3>'+h.visits.map(v=>'<div class="visit"><h4>'+esc(v.d)+(v.who?' <small>with '+esc(v.who)+'</small>':'')+'</h4>'+(v.liked&&v.liked.length?'<div class="good" style="font-size:12.5px;font-weight:700;margin-top:6px">Liked</div><ul>'+v.liked.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'')+(v.bad&&v.bad.length?'<div class="bad" style="font-size:12.5px;font-weight:700;margin-top:8px">Didn’t like</div><ul>'+v.bad.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'')+(v.plan?'<p class="pl">'+esc(v.plan)+'</p>':'')+(v.href?'<p style="margin:10px 0 0"><a class="btn" href="'+esc(v.href)+'">'+ic('play','sm')+(v.btn?esc(v.btn):'Watch the visit')+'</a></p>':'')+'</div>').join('')+'</section>';
  // details
  x+='<section><h3>Home details</h3><dl class="kv">'+[['Home type',KL[h.kind]],['Shared walls',h.nb==='0'?'None (detached)':(NBT[h.nb]||'')+(h.walls?'':''),h.nb!=='0'?h.walls:''],['Stories',h.st],['Last updated',h.reno],['On the market',h.dom],['Price per sq ft',h.ppsf,h.ppsfz?String(h.ppsfz).replace(/ZIP (\d{5}) median (\$[\d,]+)/,'the $2 median for all home types in ZIP $1'):'']].filter(r=>r[1]).map(([k,v,s])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+(s?'<small>'+esc(s)+'</small>':'')+'</dd>').join('')+'</dl></section>';
  // schools
  if(h.sch&&h.sch.length)x+='<section><h3>Schools</h3><ul class="sch">'+h.sch.map(s=>{const ok=s.s>=s.bar;return '<li><div><div class="nm">'+esc(s.n)+'</div><div class="lv">'+esc(LV[s.lv]||s.lv)+', needs '+s.bar+'</div></div><div class="sc"><span class="meter" aria-hidden="true"><i style="width:'+Math.max(2,Math.min(100,s.s))+'%;background:var(--'+(ok?'good':'bad')+')"></i><s style="left:'+s.bar+'%"></s></span><b class="'+(ok?'good':'bad')+'">'+s.s+'</b><span class="dim">/100</span></div></li>'}).join('')+'</ul><p class="dim" style="font-size:12.5px;margin-top:8px">School Score out of 100, blended from GreatSchools, Niche, U.S. News, SchoolDigger and the California School Dashboard. The tick is the score each school needs.</p></section>';
  if(h.hist&&h.hist.length)x+='<section><h3>Price history</h3><ol class="hist">'+histSorted(h.hist).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></section>';
  x+='<section><h3>Location</h3><dl class="kv">'+[['Area',h.area],['Preferred area',REDTXT[h.red]],['ZIP code',zipOf(h.a)]].filter(r=>r[1]).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></section>';
  x+='</article></div>';
  panel.innerHTML='<div class="pv">'+x+'</div>';bindSheet();
  const pv=$('.pscroll',panel);if(pv)pv.scrollTop=0;
  calcBind(h);
}
const MONS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function histSorted(a){let y=0,last=0;const r=a.map((s,i)=>{const ym=String(s).match(/\b(19|20)\d{2}\b/),mm=String(s).toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})?/);
  if(ym)y=+ym[0];let k=last;if(y||ym){k=(ym?+ym[0]:y)*10000+(mm?(MONS.indexOf(mm[1])+1)*100+(+mm[2]||0):0)}last=k;return {s,k,i}});
  return r.sort((a,b)=>b.k-a.k||a.i-b.i).map(x=>x.s)}
const TIERMEAN={S:'The overall number one pick.',A:'Great or upper good: clears every must-have and misses at most one soft item.',B:'Good: clears every must-have but misses two soft items, or is held at B until something is confirmed.',C:'Below good: fails a must-have, or misses three or more soft items.',D:'Can’t buy right now.'};
panel.addEventListener('click',e=>{const t=e.target;
  if(t.closest('[data-back]')){openView('list');return}
  const cp=t.closest('[data-copy]');if(cp){const h=H[+cp.dataset.copy];const u=location.href.split('#')[0]+'#home='+h.sl;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('Link copied. It still needs the password.'),()=>toast(u));return}
  const dv=t.closest('[data-drive]');if(dv&&!dv.disabled){runDrive(dv);return}
  const cb=t.closest('[data-cmpb]');if(cb){CMPB=cb.dataset.cmpb;$('#cmpw').innerHTML=cmpHtml(H[S.sel]);return}});

/* comparisons */
let CMPB='6';
const CMPK={ppsf:{t:'Price per sq ft',f:v=>usd(v),hi:'Costs more per sq ft than',lo:'Costs less per sq ft than',g:-1},ppl:{t:'Price per sq ft of lot',f:v=>usd(v),hi:'Costs more per sq ft of land than',lo:'Costs less per sq ft of land than',g:-1},sq:{t:'Living space',f:v=>v.toLocaleString('en-US')+' sq ft',hi:'Bigger inside than',lo:'Smaller inside than',g:1},lot:{t:'Lot size',f:v=>v.toLocaleString('en-US')+' sq ft',hi:'Bigger lot than',lo:'Smaller lot than',g:1},yb:{t:'Year built',f:v=>String(v),hi:'Newer than',lo:'Older than',g:1}};
const GRP={d:'detached houses with no HOA',h:'detached houses in HOA communities',a:'detached houses',t:'townhomes and attached homes',c:'townhomes and townhouse-style condos',s:'condos'};
function compCallout(p,k){if(!p)return '';const r=Math.round(p.d),good=r<=5,v=r<=-5?(-r)+'% below similar sales':r<=5?'In line with similar sales ('+(r>0?'+':'')+r+'%)':r+'% above similar sales';
  const g=GRP[p.g]||p.g||'similar homes';
  return '<div class="callout '+(good?'good':'bad')+'"><b class="v">'+esc(v)+'</b><p>Worth about <b>'+esc(p.cv)+'</b> going by '+p.n+' '+esc(g)+' sold '+esc(p.w)+' in the last '+k+' months'+(p.s?', all within '+p.s+'% of its size':'')+(p.m?' (median '+usd(p.m)+'/sq ft)':'')+'.'+(p.n<8?' A small group, so treat it as rough.':'')+(k!=='6'?' Older sales carry older prices; the 6-month figure is the one to judge the asking price by.':'')+'</p></div>'}
function cmpHtml(h){const C=h.cmp,B=C&&C.b||{},keys=Object.keys(B).sort((a,b)=>a-b);
  if(!keys.length)return compCallout(h.comp,'6');
  const k=B[CMPB]?CMPB:(B['6']?'6':keys[0]),c=B[k];
  const top=k==='6'&&h.comp?compCallout(h.comp,'6'):compCallout(c.pc,k);
  const seg=keys.length>1?'<div class="seg" role="group" aria-label="Sales from the last" style="margin:14px 0 10px">'+keys.map(x=>'<button type="button" data-cmpb="'+x+'" aria-pressed="'+(x===k)+'">'+x+' months</button>').join('')+'</div>':'<div style="height:12px"></div>';
  const rows=c.r.map(([kk,v,m,p,n])=>{const K=CMPK[kk];if(!K||p==null)return '';const mid=p>=40&&p<=60,up=p>60,share=up?p:100-p,fav=mid?0:(up?1:-1)*K.g,col=fav>0?'var(--good)':fav<0?'var(--bad)':'var(--ink)';
    const s=mid?'About in the middle.':(up?K.hi:K.lo)+(share>=100?' <b>all</b> of them.':' <b>'+share+'%</b> of them.');
    return '<li style="--c:'+col+'"><span class="k">'+esc(K.t)+'</span><span class="v">'+esc(K.f(v))+' <small>median '+esc(K.f(m))+'</small></span><span class="bar" role="img" aria-label="'+esc(K.t)+': '+p+'th percentile"><span class="dot" style="left:'+Math.max(2,Math.min(98,p))+'%"></span></span><span class="s">'+s+(n<c.n?' ('+n+' sales had this figure.)':'')+'</span></li>'}).join('');
  const tr=c.tr?'<p class="cmptr">Prices moved: the median was <b>'+usd(c.tr[0])+'/sq ft</b> in the last 6 months and <b>'+usd(c.tr[1])+'/sq ft</b> for older sales in this group.</p>':'';
  return top+seg+'<p class="cmpsub">How it stacks up against all '+c.n+' '+esc(c.g)+' sold '+esc(c.w)+' in '+(k==='6'?'the last 6 months':'the last '+k+' months')+(C.asof?' (to '+esc(C.asof)+')':'')+(c.n<12?'. A small group, so treat it as rough':'')+'. Left is lowest; the tick is the median.</p>'+tr+'<ul class="cmp">'+rows+'</ul>'}

/* monthly cost calculator */
function calcVals(h,down,rate){const p=h.priceN||0,loan=Math.max(0,p-down),r=rate/12,pi=loan&&r?loan*r/(1-Math.pow(1+r,-360)):0;
  const tax=(p*0.012+1600)/12,ins=Math.max(p*0.0024,2400)/12,hoa=h.hoaN||0,up=300;return {pi,tax,ins,hoa,up,tot:pi+tax+ins+hoa+up}}
function calcHtml(h){const own=OWNER&&OC;const down=own?OC.down:Math.round((h.priceN||0)*(CFG.calc&&CFG.calc.downPct||0.2));const rate=own?OC.rate:(CFG.calc&&CFG.calc.rate||0.0675);
  return (own&&h.mo?'<p style="font-size:13.5px;color:var(--ink2)">Your sheet’s estimate: <b style="color:var(--ink)">'+esc(String(h.mo).replace(/\/mo$/,''))+'/mo</b> at '+usdShort(OC.down)+' down and a fixed rate.</p>':'<p style="font-size:13.5px;color:var(--ink2)">A rough estimate. Change the down payment or rate to see your own number.</p>')+
    '<div class="calc"><label>Down payment<input id="cdown" inputmode="numeric" value="'+down.toLocaleString('en-US')+'"></label><label>Interest rate (30-year fixed, %)<input id="crate" inputmode="decimal" value="'+(rate*100).toFixed(3).replace(/0+$/,'').replace(/\.$/,'')+'"></label></div><div class="bk" id="cbk"></div>'}
function calcBind(h){const d=$('#cdown'),r=$('#crate'),o=$('#cbk');if(!d)return;
  const up=()=>{let dv=parseMoney(d.value);if(dv==null||dv===undefined)dv=0;if(/%/.test(d.value))dv=(h.priceN||0)*parseFloat(d.value)/100;let rv=parseFloat(r.value);if(!(rv>0))rv=6.75;
    const v=calcVals(h,dv,rv/100);o.innerHTML='<span>Loan payment ('+usdShort(Math.max(0,(h.priceN||0)-dv))+' loan)</span><span>'+usd(v.pi)+'</span><span>Property tax (about 1.2% + fees)</span><span>'+usd(v.tax)+'</span><span>Home insurance</span><span>'+usd(v.ins)+'</span>'+(v.hoa?'<span>HOA</span><span>'+usd(v.hoa)+'</span>':'')+'<span>Upkeep set-aside</span><span>'+usd(v.up)+'</span><span class="tot">Total per month</span><span class="tot">'+usd(v.tot)+'</span>'};
  d.addEventListener('input',up);r.addEventListener('input',up);up()}

/* ---------- other views ---------- */
function openView(v){S.mode=v;closePop();
  if(v==='list'){S.sel=null;markers.forEach(m=>{const el=m.getElement()&&m.getElement().querySelector('.mk');if(el)el.classList.remove('sel')});if(location.hash)history.replaceState(null,'',location.pathname+location.search);render();if(isPhone()&&panel.classList.contains('full'))sheetTo('half');return}
  if($('.split').classList.contains('wide')){$('.split').classList.remove('wide');setTimeout(()=>map.invalidateSize(),260)}
  if(v==='guide')renderGuide();else if(v==='about')renderAbout();else if(v==='compare')renderCompare();else if(v==='filters')renderFiltersView();else if(v==='pages')renderPages();
  if(isPhone())sheetTo('full')}
function renderGuide(){const own=OWNER&&OC;
  const must=['Washer and dryer hook-ups','Air conditioning, or a practical way to add it','Listed in the price range'+(own?' ($500K to '+usdShort(OC.budget)+'; detached houses up to '+usdShort(OC.stretchMax||1.5e6)+' count as stretch)':''),'An HOA fee that earns its keep, with healthy reserves','Detached, or a townhome or condo with at most one neighbor','Two or more bedrooms plus a space for a home office','At least two toilets (1.5 baths or more)','A two-car garage'];
  const soft=['All three nearby schools pass their bar (elementary 60, middle 50, high 50 out of 100)','Rooms that don’t feel small','Neighborhood fit'+(own&&CFG.ownerSoft?' ('+CFG.ownerSoft+')':''),'No more than two full baths','For a townhome or condo, no shared wall on a bedroom or the living room','Private outdoor space with sun','Decent guest or street parking','Two stories or fewer','Ceilings you can’t touch','On the market under 60 days'];
  panel.innerHTML='<div class="pv">'+backBar('How tiers work')+'<div class="pscroll"><div class="dt guide"><h3>How the tiers work</h3><p>Every home is graded against one written list of rules, like a report card. Must-haves decide whether it can be good at all; soft items decide how good.</p>'+
    '<ul class="tl">'+[['S','Number one','The overall top pick.'],['A','Great or upper good','Clears every must-have and misses at most one soft item. A great home also has most of the wish list: newer, roomy, open layout, sunny yard, strong schools, low or no HOA.'],['B','Good','Clears every must-have but misses two soft items, or is held at B until something is confirmed (laundry, what the HOA covers, or AC that must be added).'],['C','Below good','Fails a must-have, or misses three or more soft items.'],['D','Can’t buy right now','Pending sale, out of the price range, or a deal-breaker such as no laundry hook-ups.']].filter(r=>r[0]!=='S'||H.some(h=>h.L==='S')).map(([t,n,d])=>'<li><span class="tier" style="--t:var(--t'+t+')">'+t+'</span><div><b>'+n+'</b><p>'+d+'</p></div></li>').join('')+'</ul>'+
    '<h4>Plus and minus</h4><p style="font-size:13.5px">A plus puts a home at the top of its letter; a minus means it just made the letter, usually because of one strong drawback (a pool, a busy road in front, a tight garage, three or more stories) or several small ones. The number after the letter is the home’s rank on its own tab.</p>'+
    '<h4>Must-haves</h4><ul class="plain">'+must.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'+
    '<h4>Soft items (a good home can miss two)</h4><ul class="plain">'+soft.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'+
    '<h4>The three tabs</h4><ul class="plain"><li><b>Homes:</b> all three assigned schools pass.</li><li><b>Elementary Only:</b> only the elementary school has to pass.</li><li><b>Any Schools:</b> schools don’t count. Each tab ranks its own homes from #01.</li></ul>'+
    '<h4>Price vs similar sales</h4><p style="font-size:13.5px">Each home is compared with the same kind of home sold nearby in the last 6 months, close to its size. In line means within 5% of what those sales suggest.</p>'+
    '<p style="margin-top:16px"><button type="button" class="btn" data-open="about">About this map</button></p></div></div></div>';bindSheet()}
/* the other owner pages, for phones (on a computer they are links in the top bar) */
function renderPages(){const L=[['bed.html','Mattress and bed','Your top picks, prices and sales'],['rates.html','Rates','Posted refinance rates against your loan']];
  for(const k in PAGES)L.push([PAGES[k].href,k,PAGES[k].title||'']);
  L.push([CFG.links&&CFG.links.share||'index.html','Share view','What friends see on the map']);
  panel.innerHTML='<div class="pv">'+backBar('Other pages')+'<div class="pscroll"><ul class="pages">'+L.map(r=>'<li><a href="'+esc(r[0])+'"><b>'+esc(r[1])+'</b><span>'+esc(r[2])+'</span></a></li>').join('')+'</ul></div></div>';bindSheet()}
function renderAbout(){panel.innerHTML='<div class="pv">'+backBar('About')+'<div class="pscroll"><div class="about"><h3>About this map</h3><p>'+H.length+' homes from a South Bay home search, each graded and ranked against one written set of rules. Data last updated '+esc(CFG.asof||'')+'.</p>'+
  '<h4>Where the numbers come from</h4><p>Listings, prices and history from Redfin, Zillow and MLSListings. Comparable sales are public Redfin sold-home records. School Scores blend five public sources. Satellite imagery from Esri; road and ZIP outlines from OpenStreetMap and the U.S. Census.</p>'+
  '<h4>Your location</h4><p>The target button shows where you are as a blue dot and measures distances. It stays on your device; it is only sent to the free OpenStreetMap routing service when you tap Drive time. Drive times don’t include traffic; Directions opens Google Maps, which does.</p>'+
  '<h4>Privacy</h4><p>The whole map is locked behind a password.'+(OWNER?' This is the owner view: it adds the private details (monthly cost at your down payment, budget, offers and names) that the share view leaves out.':' This share view leaves out personal details.')+'</p></div></div></div>';bindSheet()}
function renderCompare(){const hs=S.cmp.map(i=>H[i]);if(hs.length<2){openView('list');return}
  const best=(f,lo)=>{const v=hs.map(f).filter(x=>x!=null);if(!v.length)return null;return lo?Math.min(...v):Math.max(...v)};
  const R=[['Tier',h=>tierBadge(h.tier)+' #'+pad2(h.rank)],['Price',h=>esc(h.price),h=>h.priceN,1],['Price per sq ft',h=>h.ppsfN?usd(h.ppsfN):'–',h=>h.ppsfN,1],['vs similar sales',h=>h.compD==null?'–':(h.compD<=-5?Math.round(-h.compD)+'% below':h.compD<=5?'In line':Math.round(h.compD)+'% above'),h=>h.compD,1],
    ...(OWNER?[['Monthly (sheet)',h=>esc(h.mo||'–'),h=>num(h.mo),1]]:[]),['Beds / baths',h=>esc(h.beds)+' / '+esc(h.baths)],['Living space',h=>h.sqN?h.sqN.toLocaleString('en-US')+' sq ft':'–',h=>h.sqN],['Lot',h=>h.lotN>300?h.lotN.toLocaleString('en-US')+' sq ft':'–',h=>h.lotN>300?h.lotN:null],['Year built',h=>esc(h.yb),h=>h.ybN],['HOA',h=>h.hoaN?usd(h.hoaN):'$0',h=>h.hoaN,1],['Schools (avg)',h=>h.schAvg==null?'–':h.schAvg,h=>h.schAvg],['Days on market',h=>h.domN==null?'–':h.domN,h=>h.domN,1],['Home type',h=>esc(KS[h.kind])],['Stories',h=>esc(h.st)],['Area',h=>esc(String(h.area||'').replace(/\s*\(#.*$/,''))]];
  panel.innerHTML='<div class="pv">'+backBar('Compare '+hs.length+' homes')+'<div class="pscroll"><div class="cmpv"><table><thead><tr><th></th>'+hs.map(h=>'<th><a href="#home='+h.sl+'" data-go="'+h.i+'">'+esc(street(h.a))+'</a><div class="dim" style="font-weight:400;font-size:12px">'+esc(cityOf(h.a))+'</div></th>').join('')+'</tr></thead><tbody>'+
    R.map(([l,f,g,lo])=>{const b=g?best(g,lo):null;return '<tr><th scope="row">'+l+'</th>'+hs.map(h=>'<td'+(g&&b!=null&&g(h)===b&&hs.filter(x=>g(x)===b).length<hs.length?' class="best"':'')+'>'+f(h)+'</td>').join('')+'</tr>'}).join('')+
    '</tbody></table><p class="dim" style="font-size:12.5px;margin-top:10px">Green marks the best value in each row.</p></div></div>'+trayHtml()+'</div>';bindSheet()}
panel.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();openHome(+g.dataset.go,{from:'list'})}});
function renderFiltersView(){
  panel.innerHTML='<div class="pv">'+backBar('Filters')+'<div class="pscroll"><div class="dt">'+Object.values(FG).map(g=>'<div class="grp" style="margin-bottom:20px">'+g.body()+'</div>').join('')+
    '<h4 style="margin:0 0 8px;font-size:13px">Show on the map</h4><label class="sw">ZIP code lines<input type="checkbox" data-l="zip"'+(S.zip?' checked':'')+'></label>'+(redPoly?'<label class="sw">Preferred area outline<input type="checkbox" data-l="redLine"'+(S.redLine?' checked':'')+'></label>':'')+
    '<label class="sw"><span>Show where I am</span><input type="checkbox" id="locsw"'+(you.watch?' checked':'')+'></label>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px"><button type="button" class="btn" data-reset>Reset filters</button><button type="button" class="btn" data-showall>Show all '+H.length+'</button><button type="button" class="btn" data-open="guide">How tiers work</button>'+Object.keys(PAGES).map(k=>'<a class="btn" href="'+esc(PAGES[k].href)+'">'+esc(k)+'</a>').join('')+(OWNER?'<a class="btn" href="rates.html">Refinance watch</a><a class="btn" href="'+esc(CFG.links&&CFG.links.share||'index.html')+'">Share view</a>':'<a class="btn" href="'+esc(CFG.links&&CFG.links.owner||'owner.html')+'">'+ic('lock','sm')+'Owner sign-in</a>')+'</div>'+
    '</div></div><div class="pager"><span id="fcount"></span><button type="button" class="btn pri" data-back>Show '+visible().length+' homes</button></div></div>';
  const ls=$('#locsw');if(ls)ls.addEventListener('change',()=>{ls.checked?startLoc(true):stopLoc()});bindSheet()}

/* ---------- render ---------- */
function render(){const vis=new Set(visible().map(h=>h.i));
  markers.forEach((m,i)=>{if(vis.has(i)||S.sel===i)m.addTo(map);else m.remove()});
  if(S.mode==='list')renderList();else{const sh=shownEl();if(sh)sh.innerHTML='<b>'+vis.size+'</b> of '+H.length+' homes'}
  if(S.mode==='filters'){const b=$('[data-back]',panel);if(b&&b.classList.contains('pri'))b.textContent='Show '+vis.size+' homes'}}

/* ---------- search ---------- */
const qIn=$('#q'),qClr=$('#qclr'),qNote=$('#qnote');
function qUpdate(){S.q=norm(qIn.value);qClr.hidden=!qIn.value;S.page=1;if(S.mode!=='list'&&S.q.length)openView('list');render();
  if(!S.q.length){qNote.hidden=true;return}
  const all=H.filter(h=>S.q.every(t=>h._q.some(w=>w.startsWith(t)))),sh=all.filter(h=>passes(h)),hid=all.length-sh.length;
  qNote.hidden=false;qNote.innerHTML=sh.length?('<b>'+sh.length+'</b> '+(sh.length===1?'match':'matches')+(sh.length===1?'. Press Enter to open it.':'. Press Enter to zoom to them.')+(hid?' '+hid+' more hidden by filters. <button type="button" class="linkb" data-showall>Show all</button>':''))
    :(hid?'No match with these filters; '+hid+' if you <button type="button" class="linkb" data-showall>show all homes</button>.':'No home matches “'+esc(qIn.value)+'”.')}
qIn.addEventListener('input',qUpdate);
qIn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const m=visible().filter(h=>h.lat!=null);if(!m.length)return;qIn.blur();qNote.hidden=true;if(m.length===1)openHome(m[0].i);else map.fitBounds(L.latLngBounds(m.map(h=>[h.lat,h.lng])),{padding:[40,40],maxZoom:15})}else if(e.key==='Escape'){qIn.value='';qUpdate()}});
qIn.addEventListener('blur',()=>setTimeout(()=>{if(!qNote.contains(document.activeElement))qNote.hidden=true},150));
qIn.addEventListener('focus',()=>{if(S.q.length)qNote.hidden=false});
qClr.addEventListener('click',()=>{qIn.value='';qUpdate();qIn.focus()});

/* ---------- location ---------- */
const you={pos:null,watch:null,center:false,marker:null,circle:null,waiters:[]};
function miles(a,b){const R=3958.8,r=Math.PI/180,dLat=(b.lat-a.lat)*r,dLng=(b.lng-a.lng)*r,s=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
const fmtMi=m=>m<0.1?'under 0.1 mi':(m<10?m.toFixed(1):String(Math.round(m)))+' mi';
const fmtMin=n=>n<60?n+' min':Math.floor(n/60)+' hr'+(n%60?' '+(n%60)+' min':'');
function homeMi(h){return you.pos&&h.lat!=null?miles(you.pos,h):null}
function distLine(h){const m=homeMi(h);return m!=null?'<b>'+fmtMi(m)+'</b> from you in a straight line.':''}
let noteEl=null;
function note(html){if(!noteEl){noteEl=document.createElement('div');noteEl.className='locnote';noteEl.setAttribute('aria-live','polite');$('#map').appendChild(noteEl)}noteEl.innerHTML=html;noteEl.hidden=!html;const s=noteEl.querySelector('[data-stop]');if(s)s.onclick=stopLoc}
function btnState(){if(!locBtn)return;const on=!!you.watch;locBtn.setAttribute('aria-pressed',String(on&&!!you.pos));locBtn.classList.toggle('busy',on&&!you.pos);locBtn.title=locBtn.ariaLabel=!on?'Show where I am':(you.pos?'Center on me':'Finding where you are')}
function startLoc(center){if(!('geolocation' in navigator)||!window.isSecureContext){note('<span>This browser can’t share your location with this page.</span>');return}
  if(you.watch)return;you.center=!!center;note('<span>Finding where you are… If asked, tap Allow.</span>');
  you.watch=navigator.geolocation.watchPosition(onPos,onErr,{enableHighAccuracy:true,maximumAge:15000,timeout:20000});btnState()}
let lastR=null;
function onPos(p){const first=!you.pos;you.pos={lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};const ll=[you.pos.lat,you.pos.lng];
  if(!you.marker){you.circle=L.circle(ll,{radius:you.pos.acc,interactive:false,color:css('--you'),weight:1,opacity:.6,fillColor:css('--you'),fillOpacity:.1}).addTo(map);you.marker=L.marker(ll,{interactive:false,keyboard:false,zIndexOffset:5000,icon:L.divIcon({className:'',html:'<div class="you"></div>',iconSize:[0,0]})}).addTo(map)}
  else{you.marker.setLatLng(ll);you.circle.setLatLng(ll).setRadius(you.pos.acc)}
  if(you.center){you.center=false;map.setView(ll,Math.max(map.getZoom(),14))}
  lsSet('hh-loc','1');btnState();note('<span>You’re the blue dot.</span><button type="button" data-stop>Stop sharing location</button>');setTimeout(()=>{if(noteEl&&/blue dot/.test(noteEl.textContent))note('')},5000);
  you.waiters.splice(0).forEach(w=>w.ok(you.pos));
  if(first||!lastR||miles(lastR,you.pos)>0.1){lastR={...you.pos};if(S.mode==='list')renderList();else if(S.mode==='home'){const d=$('#drive');if(d&&!d.dataset.done)d.innerHTML=distLine(H[S.sel])}}}
function onErr(e){if(e.code===1){stopLoc();note('<span>Location is off for this page. Allow it in your browser’s site settings, then tap the target again.</span><button type="button" data-stop>Dismiss</button>');you.waiters.splice(0).forEach(w=>w.no(Object.assign(new Error('Location is off for this page.'),{loc:1})));return}
  if(!you.pos)note('<span>Still looking for your location…</span>')}
function stopLoc(){if(you.watch!=null)navigator.geolocation.clearWatch(you.watch);you.watch=null;you.pos=null;if(you.marker){you.marker.remove();you.circle.remove();you.marker=you.circle=null}lsSet('hh-loc',null);note('');if(S.sort==='near')S.sort='tier';btnState();if(S.mode==='list')renderList()}
function getPos(){if(you.pos&&Date.now()-you.pos.t<120000)return Promise.resolve(you.pos);return new Promise((ok,no)=>{you.waiters.push({ok,no});startLoc(false);setTimeout(()=>no(Object.assign(new Error('Couldn’t find where you are yet. Try again in a moment.'),{loc:1})),25000)})}
const driveCache={};
async function runDrive(b){const h=H[+b.dataset.drive],out=$('#drive');b.disabled=true;out.dataset.done='1';out.textContent=you.pos?'Working out the drive…':'Finding where you are first…';
  try{const p=await getPos();const k=h.lat+','+h.lng+'|'+p.lat.toFixed(3)+','+p.lng.toFixed(3);let d=driveCache[k];
    if(!d){const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),10000);try{const r=await fetch('https://router.project-osrm.org/route/v1/driving/'+p.lng+','+p.lat+';'+h.lng+','+h.lat+'?overview=false',{signal:ctl.signal});const j=await r.json();if(j.code!=='Ok'||!j.routes||!j.routes.length)throw 0;d=driveCache[k]={min:Math.max(1,Math.round(j.routes[0].duration/60)),mi:j.routes[0].distance/1609.344}}finally{clearTimeout(tm)}}
    out.innerHTML='<b>About '+fmtMin(d.min)+'</b> by car, '+fmtMi(d.mi)+' on the roads, without traffic. Directions shows live traffic.'}
  catch(err){out.textContent=err&&err.loc?err.message:'Couldn’t get a drive time right now. Directions still works.'}b.disabled=false}
try{if(lsGet('hh-loc')==='1'&&navigator.permissions)navigator.permissions.query({name:'geolocation'}).then(s=>{if(s.state==='granted')startLoc(false)}).catch(()=>{})}catch(e){}

/* ---------- phone sheet ---------- */
function sheetTo(st){if(!isPhone())return;panel.classList.remove('half','full');if(st!=='peek')panel.classList.add(st);panel.dataset.st=st}
function bindSheet(){if(!isPhone())return;const hd=$('.sheet-handle',panel),rh=$('.rhead',panel)||$('.dbar',panel);
  [hd,rh].forEach(el=>{if(!el||el._b)return;el._b=1;let y0=null,t0=0,base=0,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.target.closest('button,select,input,a'))return;y0=e.clientY;t0=Date.now();moved=false;base=panel.getBoundingClientRect().top;panel.classList.add('drag');el.setPointerCapture(e.pointerId)});
    el.addEventListener('pointermove',e=>{if(y0==null)return;const dy=e.clientY-y0;if(Math.abs(dy)>4)moved=true;const top=Math.max(60,base+dy);panel.style.transform='translateY('+(top-panel.offsetTop)+'px)'});
    const end=e=>{if(y0==null)return;const dy=e.clientY-y0,v=dy/Math.max(1,Date.now()-t0);panel.classList.remove('drag');panel.style.transform='';y0=null;const st=panel.dataset.st||'peek';
      if(!moved){sheetTo(st==='peek'?'half':st==='half'?'full':'half');return}
      const order=['peek','half','full'],i=order.indexOf(st);let ni=i;if(dy<-40||v<-.5)ni=Math.min(2,i+1);if(dy>40||v>.5)ni=Math.max(0,i-1);if(Math.abs(dy)>260)ni=dy<0?2:0;sheetTo(order[ni])};
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)})}
PHONE_MQ.addEventListener&&PHONE_MQ.addEventListener('change',()=>{panel.classList.remove('half','full');panel.dataset.st='peek';setTimeout(()=>map.invalidateSize(),50);openView(S.mode==='home'&&S.sel!=null?'list':S.mode)});
map.on('click',()=>{if(isPhone()&&panel.dataset.st!=='peek')sheetTo('peek')});

/* ---------- start ---------- */
setBase(S.base==='map'?'map':'sat',true);overlays();renderFbar();render();
if(isPhone())sheetTo('peek');
function fromHash(){const m=location.hash.match(/home=([\w-]+)/);if(!m)return;const h=H.find(x=>x.sl===m[1]);if(h){if(!passes(h))markers.get(h.i)&&markers.get(h.i).addTo(map);openHome(h.i,{from:'hash'})}}
fromHash();addEventListener('hashchange',fromHash);
})();
setTimeout(()=>document.body.classList.remove('intro'),1800);
