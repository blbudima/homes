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
