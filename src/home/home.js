/* Home page shell: theme toggle, overview counts, and live satellite tiles for the liquefaction map. */
(function(){
'use strict';
const root=document.documentElement,$=s=>document.querySelector(s);
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const IC={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sys:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>'};
const mode=()=>root.getAttribute('data-theme')||'system';
const dark=()=>mode()==='dark'||(mode()==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
function paint(){const b=$('#hpTheme');if(!b)return;const m=mode();b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[m==='dark'?'moon':m==='light'?'sun':'sys']+'</svg>';
  const t='Theme: '+(m==='system'?'match device':m)+'. Change theme';b.setAttribute('aria-label',t);b.title=t}
function setTheme(m){if(m==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',m);lsSet('hh-theme',m==='system'?null:m);paint();
  try{window.dispatchEvent(new Event('hh-theme'))}catch(e){}
  // the page's own canvases (liquefaction, sound charts) redraw on the color-scheme change event
  try{const ev=new Event('change');matchMedia('(prefers-color-scheme: dark)').dispatchEvent(ev)}catch(e){}}
const tb=$('#hpTheme');if(tb){paint();tb.addEventListener('click',()=>{const m=mode();setTheme(m==='system'?(dark()?'light':'dark'):m==='dark'?'light':'system')})}

/* overview: counts that the report tab works out when it loads */
function counts(){const f=document.querySelectorAll('#flags .flag').length,p=($('#nPhotos')||{}).textContent;
  const a=$('#ovFlags');if(a&&f)a.textContent=f+' items';const b=$('#ovPhotos');if(b&&p)b.textContent=p}
if(document.readyState==='complete')counts();else addEventListener('load',()=>setTimeout(counts,50));

/* tab strip: fade the edge that has more tabs past it, and keep the open tab in view */
const strip=$('.hp-nav .cb-tabs');
if(strip){const aL=$('.hp-tarr.l'),aR=$('.hp-tarr.r');
  const edge=()=>{const m=strip.scrollWidth-strip.clientWidth,l=strip.scrollLeft>4,r=m-strip.scrollLeft>4;strip.classList.toggle('more-l',l);strip.classList.toggle('more-r',r);if(aL)aL.hidden=!l;if(aR)aR.hidden=!r};
  const page=d=>strip.scrollBy({left:d*Math.max(160,strip.clientWidth*.6),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  if(aL)aL.addEventListener('click',()=>page(-1));if(aR)aR.addEventListener('click',()=>page(1));
  // a plain mouse wheel scrolls the strip sideways
  strip.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&strip.scrollWidth>strip.clientWidth){strip.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
  strip.addEventListener('scroll',edge,{passive:true});addEventListener('resize',edge);edge();
  const show=()=>{const b=strip.querySelector('[aria-selected="true"]');if(b){const r=b.getBoundingClientRect().left-strip.getBoundingClientRect().left+strip.scrollLeft;if(r<strip.scrollLeft||r+b.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollTo({left:r-40,behavior:'smooth'})}edge()};
  strip.addEventListener('click',()=>setTimeout(show,30));addEventListener('hashchange',()=>setTimeout(show,30));setTimeout(show,300)}

/* Visit videos: an on-screen chapter title that opens big and settles into a small label, and a
   caption under it: the words said in that chapter (from the page's quotes) or, when nothing was
   quoted, what we noted there. Drawn over the video, so it stays sharp and follows the theme. */
function videoOverlays(){
  const KIND=t=>/DIDN/.test(t)?'bad':/^LIKED/.test(t)?'good':/MIXED|METER/.test(t)?'warn':/CHECK|SETUP/.test(t)?'acc':'neu';
  const LABEL={'LIKED':'Liked',"DIDN'T LIKE":"Didn't like",'CHECKED':'Checked','WALK-THROUGH':'Walk-through','MIXED':'Mixed','BART':'BART test','LISTEN':'Listening','HOME':'At home','SETUP':'Setup','TRAIN':'BART train','VIB':'Vibration','METER':'The meter'};
  const on=()=>lsGet('hh-vo')!=='off';
  (window.HHV||[]).forEach(P=>{const v=P.v,box=v&&v.parentElement;if(!box||box.querySelector('.vo'))return;
    const CH=P.ch||[],Q=P.q()||[],F=P.f()||[];
    const said={},noted={};
    Q.forEach(([s,n])=>{(said[n]=said[n]||[]).push(s)});
    F.forEach(g=>(g[2]||[]).forEach(([s,ns])=>(ns||[]).forEach(n=>{(noted[n]=noted[n]||[]).push(s)})));
    const o=document.createElement('div');o.className='vo';o.setAttribute('aria-hidden','true');
    o.innerHTML='<div class="vo-slate"><span class="vo-n"></span><b class="vo-t"></b></div><p class="vo-cap"></p>';
    const btn=document.createElement('button');btn.type='button';btn.className='vo-btn';
    const paintBtn=()=>{btn.setAttribute('aria-pressed',on()?'true':'false');btn.textContent='Titles';btn.title=on()?'Hide chapter titles and captions':'Show chapter titles and captions'};
    btn.addEventListener('click',()=>{lsSet('hh-vo',on()?'off':null);document.querySelectorAll('.vo-btn').forEach(b=>b.dispatchEvent(new Event('paint')));tick(true)});
    btn.addEventListener('paint',paintBtn);paintBtn();
    box.appendChild(o);box.appendChild(btn);
    const sl=o.querySelector('.vo-slate'),nEl=o.querySelector('.vo-n'),tEl=o.querySelector('.vo-t'),cap=o.querySelector('.vo-cap');
    let cur=-1,timer=0;
    function chapterAt(t){let i=0;for(let k=0;k<CH.length;k++)if(t>=CH[k].start-0.05)i=k;return i}
    function tick(force){const started=!v.paused||v.currentTime>0.2;
      o.classList.toggle('show',on()&&started);if(!on()||!started){cur=-1;return}
      const t=P.now(),i=chapterAt(t);if(i===cur&&!force)return;cur=i;const c=CH[i];if(!c)return;
      const k=KIND(c.tag||'');sl.dataset.k=k;nEl.textContent=(LABEL[c.tag]||'Chapter')+', '+(i+1)+' of '+CH.length;tEl.textContent=c.title;
      const s=said[c.n],nt=noted[c.n];
      if(s&&s.length){cap.className='vo-cap q';cap.textContent=s[0]}else if(nt&&nt.length){cap.className='vo-cap nt';cap.textContent=nt[0]}else{cap.className='vo-cap';cap.textContent=''}
      cap.hidden=!cap.textContent;
      sl.classList.remove('small');void sl.offsetWidth;sl.classList.add('enter');clearTimeout(timer);
      timer=setTimeout(()=>sl.classList.add('small'),c.dur&&c.dur<5?1600:3200)}
    ['timeupdate','seeked','play','pause','loadedmetadata'].forEach(e=>v.addEventListener(e,()=>tick(e==='seeked')));
  });
}
if(document.readyState==='complete')setTimeout(videoOverlays,0);else addEventListener('load',()=>setTimeout(videoOverlays,0));

/* links from the overview to a tab */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-go]');if(!a)return;e.preventDefault();
  const t=a.dataset.go;if(location.hash==='#'+t)window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=t;window.scrollTo({top:0})});

/* Liquefaction map: the base picture is fixed, so when it's zoomed in, fetch real satellite tiles
   for just the part in view, at the detail the screen needs. The map covers lat 37.20-37.48,
   lng -122.07 to -121.70 (Web Mercator), fitted to its freeway lines. */
const F=window.LQFIT;  // [ax, ay, bx, by]: svg = a * mercator + b
const frame=document.getElementById('lqMap'),layer=document.getElementById('lqLayer');
if(F&&frame&&layer){
  const VW=656,VH=622,TAU=2*Math.PI;
  const box=document.createElement('div');box.className='lq-tiles';box.setAttribute('aria-hidden','true');
  const cv=document.getElementById('lqC');layer.insertBefore(box,cv||null);
  let have={},cur=0,timer=0,last=[1,0,0];
  function render(){const [s,tx,ty]=last;if(s<1.15||frame.dataset.bg==='plain'){box.replaceChildren();have={};cur=0;return}
    const W=frame.clientWidth,H=frame.clientHeight,kx=W/VW,ky=H/VH,dpr=Math.min(3,window.devicePixelRatio||1);
    const pxPerRad=F[0]*kx*s*dpr, z=Math.max(10,Math.min(19,Math.ceil(Math.log2(pxPerRad*TAU/256))));
    const n=1<<z,unit=TAU/n;
    // visible part of the layer, in its own (unzoomed) pixels, then in svg units, then mercator
    const x0=(-tx/s)/kx,x1=((W-tx)/s)/kx,y0=(-ty/s)/ky,y1=((H-ty)/s)/ky;
    const m=(v,a,b)=>(v-b)/a, lon0=m(x0,F[0],F[2]),lon1=m(x1,F[0],F[2]),my0=m(y0,F[1],F[3]),my1=m(y1,F[1],F[3]);
    const X0=Math.floor((lon0+Math.PI)/unit),X1=Math.floor((lon1+Math.PI)/unit),Y0=Math.floor((Math.PI-my0)/unit),Y1=Math.floor((Math.PI-my1)/unit);
    if((X1-X0+1)*(Y1-Y0+1)>90)return;
    if(z!==cur){have={};cur=z;[...box.children].forEach(i=>i.dataset.old='1')}
    const want={};
    for(let x=X0;x<=X1;x++)for(let y=Y0;y<=Y1;y++){const k=z+'/'+y+'/'+x;want[k]=1;if(have[k])continue;have[k]=1;
      const lon=x*unit-Math.PI,mt=Math.PI-y*unit,sx=(F[0]*lon+F[2])*kx,sy=(F[1]*mt+F[3])*ky,w=F[0]*unit*kx,h=-F[1]*unit*ky;
      const im=new Image();im.decoding='async';im.alt='';im.style.cssText='left:'+sx+'px;top:'+sy+'px;width:'+(w+.6)+'px;height:'+(h+.6)+'px';im.dataset.k=k;
      im.onload=()=>{im.classList.add('ok');clearOld()};im.onerror=()=>{im.remove()};
      im.src='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+k;box.appendChild(im)}
    function clearOld(){const fresh=[...box.children].filter(i=>!i.dataset.old);if(fresh.length&&fresh.every(i=>i.classList.contains('ok')))box.querySelectorAll('[data-old]').forEach(i=>i.remove())}
  }
  window.lqTiles=(s,tx,ty)=>{last=[s,tx,ty];clearTimeout(timer);timer=setTimeout(render,140)};
  new MutationObserver(()=>render()).observe(frame,{attributes:true,attributeFilter:['data-bg']});
  addEventListener('resize',()=>{have={};cur=0;box.replaceChildren();render()});
}
})();
