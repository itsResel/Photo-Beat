// Laufzeit für Motto-Welten: build(cfg) zeigt einen Screen, seek(ms) setzt alle Animationen.
(function(){
// Welten gibt es nur eingebettet auf der eigenen Seite, nicht einzeln und nicht auf fremden Seiten
if(/photo-beat/.test(location.hostname)){let ok=false;try{ok=window.top!==window.self&&window.top.location.hostname===location.hostname}catch(e){}if(!ok){document.documentElement.innerHTML='';document.documentElement.style.display='none';if(window.top===window.self)location.replace('../so-funktionierts#welten');else window.stop();return}}
for(const n of['contextmenu','dragstart','selectstart'])document.addEventListener(n,e=>e.preventDefault());
let css = `
.screen{display:none}
body.overonly,body.overonly .screen{background:transparent!important}
body.overonly .screen *:not(.over):not(.over *){visibility:hidden}
body.overonly .screen::before,body.overonly .screen::after{display:none!important}
body.overonly .over,body.overonly .over *{visibility:visible!important}
.ph{background-color:#3a3a3a;background-position:center;background-size:cover}
.cd{position:relative;display:inline-block}
.cd>i{position:absolute;left:0;right:0;top:0;font-style:normal;opacity:0}
.cd>i:nth-child(1){animation:cd1 3s linear both}
.cd>i:nth-child(2){animation:cd2 3s linear both}
.cd>i:nth-child(3){animation:cd3 3s linear both}
@keyframes cd1{0%{opacity:1;transform:scale(1.35)}10%{transform:scale(1)}33.2%{opacity:1;transform:scale(1)}33.3%,100%{opacity:0}}
@keyframes cd2{0%,33.2%{opacity:0;transform:scale(1.35)}33.3%{opacity:1;transform:scale(1.35)}43%{transform:scale(1)}66.5%{opacity:1;transform:scale(1)}66.6%,100%{opacity:0}}
@keyframes cd3{0%,66.5%{opacity:0;transform:scale(1.35)}66.6%{opacity:1;transform:scale(1.35)}76%{transform:scale(1)}100%{opacity:1;transform:scale(1)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--b,-16px))}}
@keyframes sway{0%,100%{transform:rotate(calc(-1*var(--a,4deg)))}50%{transform:rotate(var(--a,4deg))}}
@keyframes twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.1)}}
@keyframes blink{0%,49.9%{opacity:1}50%,100%{opacity:0}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(var(--p,1.05))}}
@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes fill{from{width:0}to{width:100%}}
@keyframes fillh{from{height:0}to{height:100%}}
@keyframes tick{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes glow{0%,100%{opacity:var(--g0,.55)}50%{opacity:1}}
@keyframes kb{from{transform:scale(1.0)}to{transform:scale(1.06)}}
@keyframes dots{0%,24.9%{content:""}25%,49.9%{content:"."}50%,74.9%{content:".."}75%,100%{content:"..."}}
.dots::after{content:"";animation:dots 2s steps(1) infinite}
.anim-bob{animation:bob 4s ease-in-out infinite}
.anim-sway{animation:sway 4s ease-in-out infinite;transform-origin:50% 0}
.anim-tw{animation:twinkle 2s ease-in-out infinite}
.anim-blink{animation:blink 1s steps(1) infinite}
.anim-pulse{animation:pulse 2s ease-in-out infinite}
.anim-spin{animation:spin 4s linear infinite}
.anim-glow{animation:glow 2s ease-in-out infinite}

/* ===== FX-Schicht: Bewegung für MP4-Screens (Loop 8 s) ===== */
.bgfx{position:absolute;inset:-3%;background-size:cover;background-position:center;animation:fxkb 8s ease-in-out infinite;pointer-events:none}
@keyframes fxkb{0%,100%{transform:scale(1) translate(0,0)}50%{transform:scale(1.07) translate(-1.2%,-.8%)}}
.fxl{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.sweep{position:absolute;top:-20%;bottom:-20%;width:38%;left:-50%;background:linear-gradient(100deg,transparent,rgba(255,255,255,var(--sw,.10)),transparent);animation:fxsw 8s ease-in-out infinite;mix-blend-mode:screen}
@keyframes fxsw{0%,30%{transform:translateX(0) skewX(-12deg)}75%,100%{transform:translateX(420%) skewX(-12deg)}}
.pt{position:absolute;border-radius:50%;will-change:transform,opacity}
@keyframes fxup{0%{transform:translate(0,0);opacity:0}15%{opacity:var(--o,1)}85%{opacity:var(--o,1)}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
@keyframes fxfall{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
@keyframes fxtw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:var(--o,1);transform:scale(1)}}
@keyframes fxflash{0%,88%,100%{opacity:0}90%{opacity:1}94%{opacity:.2}}
@keyframes fxflick{0%,100%{opacity:var(--a0,.0)}7%{opacity:.25}9%{opacity:.05}13%{opacity:.3}50%{opacity:.12}63%{opacity:.28}66%{opacity:.08}}
@keyframes fxbar{0%{transform:translateY(-120px)}100%{transform:translateY(1200px)}}
@keyframes fxbeam{0%,100%{transform:rotate(var(--r0))}50%{transform:rotate(var(--r1))}}
`;
// Eigene Bewegung je Welt auf dem Startbildschirm (alle Zeiten teilen 8 s, damit Videos sauber wiederholen)
const WELT=location.pathname.split('/').pop().replace('.html','');
const N='#welcome [data-fit]:has([data-k=name])',BEW={
 wasser:{p:['blasen'],css:`${N}{animation:bwwelle 4s ease-in-out infinite}#welcome .knopf{animation:bwwelle 4s -1s ease-in-out infinite}`},
 maerchen:{p:['funken'],css:`${N}{animation:bwschein 4s ease-in-out infinite}#welcome .knopf{animation:bwpuls 2s ease-in-out infinite}`},
 dino:{p:['blaetter'],css:`${N}{animation:bwstampf 4s ease-in-out infinite;transform-origin:50% 100%}#welcome .knopf{animation:bwpuls 2s ease-in-out infinite}`},
 heist:{p:['scheine'],css:`#welcome::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 80% 30%,#ff1a1a77,#ff1a1a00 55%);mix-blend-mode:screen;opacity:1;animation:bwalarm 2s ease-in-out infinite}#welcome .knopf{animation:bwwackel 4s ease-in-out infinite}`},
 comic:{strahlen:1,css:`${N}{animation:bwpop 4s cubic-bezier(.3,1.6,.5,1) infinite}#welcome .knopf{animation:bwwackel 4s ease-in-out infinite}`},
 block:{alle:'<b class="bwk" style="--g:300px;left:760px;top:960px;background:#ff5a36"></b><b class="bwk z" style="--g:190px;left:560px;top:-70px;background:#1b1fa8"></b><b class="bwbalken" style="left:0;bottom:0;background:#ff5a36"></b>',nichtStart:1,css:`#aufgabe>.abs[style*="width:420px"],#danke>.abs[style*="width:420px"],#printing>.abs[style*="width:420px"]{width:70px!important;right:auto!important;left:0!important}#welcome [style*="border-radius:50%"]{animation:bwsonne 8s ease-in-out infinite}#welcome [style*="height:18px"]{animation:bwstrich 8s ease-in-out infinite}`},
 pur:{alle:'<b class="bwk" style="--g:900px;left:-260px;top:420px;border:3px solid #1111111f"></b><b class="bwk z" style="--g:620px;left:1500px;top:-220px;border:3px solid #11111124"></b><b class="bwk z" style="--g:220px;left:930px;top:840px;background:#1111110f"></b>',css:`#welcome .anim-pulse{animation:bwatem 4s ease-in-out infinite!important}${N}{animation:bwwelle 8s ease-in-out infinite}#welcome [style*="border:3px solid"]{animation:bwring 2s ease-out infinite}`},
 nacht:{ring:1,p:['gold'],alle:'<b class="bwk schein" style="--g:1300px;left:-500px;top:-400px"></b><b class="bwk z schein" style="--g:1300px;left:1100px;top:200px"></b>',css:''},
 messe:{alle:'<b class="bwk" style="--g:700px;left:-260px;top:560px;background:#ffffff14"></b><b class="bwk z" style="--g:420px;left:860px;top:-240px;background:#ffffff1c"></b><b class="bwk" style="--g:260px;left:1640px;top:820px;background:#ffffff1f"></b>',css:`#welcome .ph{animation:bwwelle 8s ease-in-out infinite}#welcome .knopf{animation:bwpuls 2s ease-in-out infinite}`},
 karriere:{alle:'<b class="bwbalken" style="left:0;bottom:0;background:var(--red)"></b><b class="bwk" style="--g:560px;left:1560px;top:-240px;border:4px dashed var(--red);opacity:.28"></b><b class="bwk z" style="--g:420px;left:-190px;top:760px;border:4px dashed var(--red);opacity:.28"></b>',css:`.screen:not(#printing) svg g{animation:bwlinie 8s linear infinite}`},
 jubilaeum:{p:['papier'],css:`#welcome .zahl{animation:bwblick 8s ease-in-out infinite}`},
 levelup:{p:['muenzen'],css:`#welcome [class*=anim-]{animation-duration:2s}`},
 display:{css:`.screen .ph{animation:bwblende 8s ease-in-out infinite}.screen .ph:nth-of-type(2n){animation-delay:-2.6s}.screen .ph:nth-of-type(3n){animation-delay:-5.2s}`},
 saloon:{css:`#welcome .ph,#welcome .poster{animation:bwschwing 4s ease-in-out infinite;transform-origin:50% 0}`},
}[location.pathname.split('/').pop().replace('.html','')]||{};
css+=`
@keyframes bwwelle{0%,100%{translate:0 0}50%{translate:0 -20px}}
@keyframes bwpuls{0%,100%{scale:1}50%{scale:1.05}}
@keyframes bwschein{0%,100%{filter:drop-shadow(0 0 6px #ffd98a44)}50%{filter:drop-shadow(0 0 34px #ffd98acc)}}
@keyframes bwstampf{0%,60%,76%,92%,100%{translate:0 0;rotate:0deg}68%{translate:0 -26px;rotate:-1.6deg}84%{translate:0 -26px;rotate:1.6deg}}
@keyframes bwalarm{0%,100%{opacity:.15}50%{opacity:1}}
@keyframes bwwackel{0%,70%,100%{rotate:0deg}76%,88%{rotate:-2.5deg}82%,94%{rotate:2.5deg}}
@keyframes bwpop{0%,62%,100%{scale:1}72%{scale:1.1;rotate:-2deg}}
@keyframes bwsonne{0%,100%{translate:0 170px}50%{translate:0 -30px}}
@keyframes bwstrich{0%,100%{scale:.25 1}50%{scale:2.1 1}}
#welcome [style*="height:18px"]{transform-origin:0 50%}
@keyframes bwatem{0%,100%{scale:1}50%{scale:1.09}}
@keyframes bwzug{0%,100%{translate:0 0}25%{translate:150px -70px}50%{translate:60px -170px}75%{translate:-90px -60px}}
@keyframes bwbalk{0%,100%{scale:.12 1}50%{scale:1 1}}
.bwk{position:absolute;width:var(--g);height:var(--g);border-radius:50%;animation:bwzug 8s ease-in-out infinite}.bwk.z{animation-direction:reverse;animation-delay:-2.7s}
.bwk.schein{background:radial-gradient(closest-side,#ffb45e3d,#ffb45e00)}
.bwbalken{position:absolute;width:1920px;height:18px;transform-origin:0 50%;animation:bwbalk 8s ease-in-out infinite}
.ab-reihe .ab-k{animation:bwkarte 4s ease-in-out infinite}.ab-reihe .ab-k:nth-child(2){animation-delay:-1.3s}.ab-reihe .ab-k:nth-child(3){animation-delay:-2.6s}
@keyframes bwkarte{0%,100%{translate:0 0}50%{translate:0 -16px}}
.ab .ab-btn,#aufgabe .knopf,#aufgabe button{animation:bwpuls 2s ease-in-out infinite}
@keyframes bwring{0%{scale:.7;opacity:0}35%{opacity:1}100%{scale:1.32;opacity:0}}
@keyframes bwlinie{to{stroke-dashoffset:-216}}
@keyframes bwblick{0%,100%{background-position-x:20%}50%{background-position-x:80%}}
@keyframes bwblende{0%,100%{opacity:1;scale:1}42%{opacity:1;scale:1.03}50%{opacity:.25;scale:1}58%{opacity:1}}
@keyframes bwschwing{0%,100%{rotate:-1deg}50%{rotate:1deg}}
@keyframes bwdreh{to{transform:rotate(360deg)}}
@keyframes bwfall{0%{transform:translate(0,0) rotate3d(1,.6,.2,0deg)}100%{transform:translate(var(--dx),var(--dy)) rotate3d(1,.6,.2,var(--r))}}
@keyframes bwfunk{0%,100%{transform:translate(0,0);opacity:0}25%{opacity:1}50%{transform:translate(var(--dx),var(--dy));opacity:.35}75%{opacity:1}}
.bwstr{position:absolute;left:50%;top:50%;width:2600px;height:2600px;margin:-1300px;background:repeating-conic-gradient(#ffffff3d 0 7.5deg,#ffffff00 0 22.5deg);animation:bwdreh 64s linear infinite;-webkit-mask:radial-gradient(circle,#0000 18%,#000 45%);mask:radial-gradient(circle,#0000 18%,#000 45%)}
.bwlicht{position:absolute;left:492px;top:72px;width:936px;height:936px;border-radius:50%;background:conic-gradient(#fff0 0 68%,#ffe2b0 92%,#fff 99%,#fff0);-webkit-mask:radial-gradient(closest-side,#0000 calc(100% - 13px),#000 calc(100% - 12px));mask:radial-gradient(closest-side,#0000 calc(100% - 13px),#000 calc(100% - 12px));filter:drop-shadow(0 0 14px #ffc77a);animation:bwdreh 4s linear infinite}
`+(BEW.css||'');
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* FX-Generator */
function rnd(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)%100000)/100000;};}
const FXS={
 bokeh:{n:26,make:(r,i)=>{const s=20+r()*70;return {css:`left:${r()*100}%;top:${60+r()*45}%;width:${s}px;height:${s}px;background:radial-gradient(circle,rgba(255,230,180,.75),rgba(255,200,120,0) 70%);--o:${.4+r()*.6};--dx:${(r()-.5)*160}px;--dy:${-(300+r()*500)}px;filter:blur(${r()*3}px)`,anim:'fxup',dur:8}}},
 dust:{n:40,make:(r)=>{const s=2+r()*5;return {css:`left:${r()*100}%;top:${30+r()*80}%;width:${s}px;height:${s}px;background:rgba(255,225,170,.9);--o:${.3+r()*.6};--dx:${(r()-.3)*200}px;--dy:${-(100+r()*300)}px;filter:blur(.6px)`,anim:'fxup',dur:8}}},
 confetti:{n:46,make:(r)=>{const c=(FX.colors||['#ff3b5c','#ffd23f','#3bc4ff','#8cff5a','#ffffff'])[Math.floor(r()*5)%(FX.colors||[1,2,3,4,5]).length];return {css:`left:${r()*100}%;top:-60px;width:${10+r()*12}px;height:${6+r()*8}px;border-radius:2px;background:${c};--dx:${(r()-.5)*300}px;--dy:1250px;--r:${(r()<.5?-1:1)*(360+r()*720)}deg`,anim:'fxfall',dur:r()<.5?4:8,lin:1}}},
 stars:{n:60,make:(r)=>{const s=2+r()*6;return {css:`left:${r()*100}%;top:${r()*100}%;width:${s}px;height:${s}px;background:#fff;box-shadow:0 0 ${s*3}px #fff;--o:${.5+r()*.5}`,anim:'fxtw',dur:r()<.5?2:4}}},
 flashes:{n:22,make:(r)=>{const s=6+r()*10;return {css:`left:${r()*100}%;top:${8+r()*30}%;width:${s}px;height:${s}px;background:#fff;box-shadow:0 0 ${s*4}px ${s}px rgba(255,255,255,.9)`,anim:'fxflash',dur:r()<.5?2:4}}},
 hearts:{n:16,make:(r)=>{const s=26+r()*30;return {css:`left:${r()*100}%;top:${80+r()*30}%;width:${s}px;height:${s}px;border-radius:0;background:none;font-size:${s}px;line-height:1;color:${FX.color||'#ff7aa8'};--o:${.5+r()*.5};--dx:${(r()-.5)*140}px;--dy:${-(500+r()*400)}px`,anim:'fxup',dur:8,txt:FX.char||'♥'}}},
 emotes:{n:14,make:(r)=>{const e=(FX.emo||['💜','🔥','😂','🎉','👏','💯','🎂']);const s=46+r()*30;return {css:`left:${78+r()*20}%;top:${95+r()*10}%;font-size:${s}px;line-height:1;--o:1;--dx:${(r()-.5)*80}px;--dy:${-(500+r()*400)}px`,anim:'fxup',dur:4,txt:e[Math.floor(r()*e.length)]}}},
 notes:{n:14,make:(r)=>{const s=40+r()*40;return {css:`left:${r()*100}%;top:${85+r()*20}%;font-size:${s}px;line-height:1;color:#d8b26e;--o:${.35+r()*.4};--dx:${(r()-.5)*200}px;--dy:${-(500+r()*400)}px`,anim:'fxup',dur:8,txt:['♪','♫','♩'][Math.floor(r()*3)]}}},
};
 Object.assign(FXS,{
  blasen:{n:46,eigen:1,make:r=>{const g=12+r()*52;return{css:`left:${r()*100}%;top:${92+r()*16}%;width:${g}px;height:${g}px;background:radial-gradient(circle at 32% 28%,#ffffffee 0 7%,#ffffff22 22%,#ffffff10 60%,#ffffff66 94%);--o:.85;--dx:${(r()-.5)*200}px;--dy:${-(700+r()*480)}px`,anim:'fxup',dur:8}}},
  funken:{n:60,eigen:1,make:r=>{const g=5+r()*9;return{css:`left:${r()*100}%;top:${25+r()*70}%;width:${g}px;height:${g}px;background:#fff3b8;box-shadow:0 0 ${g*2.4}px ${g*.8}px #ffd24d;--dx:${(r()-.5)*260}px;--dy:${(r()-.5)*200}px`,anim:'bwfunk',dur:r()<.5?4:8}}},
  blaetter:{n:26,eigen:1,make:r=>{const g=22+r()*34,f=['#5d8f2f','#86b23c','#c9a227','#3f6b2a'][Math.floor(r()*4)];return{css:`left:${r()*100}%;top:-80px;width:${g}px;height:${g*.55}px;border-radius:0 100% 0 100%;background:linear-gradient(115deg,${f} 48%,#0002 50%,${f} 52%);--dx:${(r()-.3)*520}px;--dy:1250px;--r:${500+r()*700}deg`,anim:'bwfall',dur:8,lin:1}}},
  gold:{n:44,eigen:1,make:r=>{const g=4+r()*9;return{css:`left:${r()*100}%;top:${20+r()*85}%;width:${g}px;height:${g}px;background:#ffd9a0;box-shadow:0 0 ${g*2}px ${g*.6}px #ffb45e88;--o:1;--dx:${(r()-.5)*240}px;--dy:${-(160+r()*420)}px`,anim:'fxup',dur:r()<.4?4:8}}},
  papier:{n:54,eigen:1,make:r=>{const g=16+r()*20,f=['var(--red,#2563eb)','#ffcf3f','#111111','#8fc7ff'][Math.floor(r()*4)];return{css:`left:${r()*100}%;top:-60px;width:${g}px;height:${g*.55}px;border-radius:3px;background:${f};--dx:${(r()-.5)*380}px;--dy:1250px;--r:${(r()<.5?-1:1)*(500+r()*800)}deg`,anim:'bwfall',dur:r()<.4?4:8,lin:1}}},
  muenzen:{n:20,eigen:1,make:r=>{const g=34+r()*26;return{css:`left:${r()*98}%;top:${100+r()*12}%;width:${g}px;height:${g}px;border-radius:0;clip-path:polygon(25% 0,75% 0,75% 12%,100% 12%,100% 88%,75% 88%,75% 100%,25% 100%,25% 88%,0 88%,0 12%,25% 12%);background:linear-gradient(90deg,#fff3a0 0 22%,#ffd23f 22% 74%,#c98a12 74%);--o:.95;--dx:0px;--dy:${-(700+r()*600)}px`,anim:'fxup',dur:r()<.5?4:8}}},
  scheine:{n:34,eigen:1,make:r=>{const g=70+r()*60;return{css:`left:${r()*100}%;top:-130px;width:${g}px;height:${g*.48}px;border-radius:4px;background:radial-gradient(circle,#b8f2b0 0 17%,#0000 18%),linear-gradient(#3fa34a,#2a7d39);box-shadow:inset 0 0 0 4px #bfeeb6aa;--dx:${(r()-.5)*420}px;--dy:1350px;--r:${(r()<.5?-1:1)*(600+r()*800)}deg`,anim:'bwfall',dur:r()<.4?4:8,lin:1}}},
 });
function addFX(sc){
  if(sc.querySelector(':scope>.fxl')) return;
  const lite=CFG.fx==='lite';
  const cs=getComputedStyle(sc);
  if(cs.backgroundImage&&cs.backgroundImage.includes('url(')&&FX.kb!==false&&sc.id==='welcome'||!lite&&cs.backgroundImage&&cs.backgroundImage!=='none'&&FX.kb!==false){
    const b=document.createElement('div');b.className='bgfx';b.style.backgroundImage=cs.backgroundImage;
    b.style.backgroundColor=cs.backgroundColor;sc.style.backgroundImage='none';sc.insertBefore(b,sc.firstChild);
  }
  const L=document.createElement('div');L.className='fxl';
  const r=rnd(1234+sc.id.length*77);
  [...(FX.p||[]).filter(t=>!BEW.p||t==='dust'&&sc.id!=='welcome'),...(sc.id==='welcome'||['nacht','jubilaeum','levelup'].includes(WELT)?BEW.p||[]:[])].forEach(type=>{const T=FXS[type];if(!T)return;const n=Math.round(T.n*(FX.n||1)*(lite?(T.eigen?.6:.4):1));
    for(let i=0;i<n;i++){const d=T.make(r,i);if(lite&&!T.eigen&&type!=='bokeh')d.dur=Math.min(d.dur,4);const e=document.createElement('i');e.className='pt';e.style.cssText=d.css;
      if(d.txt){e.textContent=d.txt;e.style.fontStyle='normal';}
      e.style.animation=`${d.anim} ${d.dur}s ${d.lin?'linear':'ease-in-out'} ${-(r()*d.dur).toFixed(2)}s infinite`;L.appendChild(e);}});
  if(BEW.alle&&!(BEW.nichtStart&&sc.id==='welcome'))L.insertAdjacentHTML('afterbegin',BEW.alle);
  if(sc.id==='welcome'&&BEW.strahlen)L.insertAdjacentHTML('afterbegin','<div class="bwstr"></div>');
  if(sc.id==='welcome'&&BEW.ring)L.insertAdjacentHTML('beforeend','<div class="bwlicht"></div>');
  if((!lite||sc.id==='welcome')&&FX.sweep!==false){const w=document.createElement('div');w.className='sweep';if(FX.sw)w.style.setProperty('--sw',FX.sw);L.appendChild(w);}
  (lite?[]:(FX.extra||[])).forEach(h=>L.insertAdjacentHTML('beforeend',h));
  // Partikel über Hintergrund, aber unter Inhalt: direkt nach bgfx
  const bg=sc.querySelector(':scope>.bgfx');
  if(FX.top) sc.appendChild(L); else sc.insertBefore(L,bg?bg.nextSibling:sc.firstChild);
}
window.FX=window.FX||{};
window.CFG={};
window.build=function(cfg){
  CFG=cfg||{};
  // Sprüche auf dem Druck wechseln von Foto zu Foto: data-sp="erster|zweiter", / = neue Zeile, {name} = Name
  document.querySelectorAll('[data-sp]').forEach(e=>{const l=e.dataset.sp.split('|'),alt=(e.querySelector('[data-k=name]')||{}).textContent||e._n||'';e._n=alt;
    const s=l[(CFG.spruch||0)%l.length];if(e._s===s)return;e._s=s;e.innerHTML=s.replace(/\//g,'<br>').replace('{name}','<span data-k="name"></span>');const n=e.querySelector('[data-k=name]');if(n)n.textContent=alt});
  document.querySelectorAll('[data-k]').forEach(e=>{const v=CFG[e.dataset.k]; if(v!=null && v!=='') e.textContent=v;});
  const sid=CFG.print?('print-'+CFG.print):(CFG.screen||'welcome');
  let shown=null;
  document.querySelectorAll('.screen').forEach(e=>{const on=e.id===sid; e.style.display=on?'block':'none'; if(on) shown=e;});
  const sample=CFG.sample!==false;
  const S=CFG.samples||['geb.webp','hz2.webp','buero.webp','fam.webp'];
  let n=0;
  document.querySelectorAll('.ph').forEach(e=>{e.style.backgroundSize='cover';e.style.backgroundPosition='center';const F=e.dataset.f;if(e.dataset.pos)e.style.backgroundPosition=e.dataset.pos;if(F==='leer')return;if(F){e.style.backgroundImage=sample?`url(${F})`:'none';return}e.style.backgroundImage=sample?`url(${S[(e.dataset.i!=null?+e.dataset.i:n++)%S.length]})`:'none';});
  document.querySelectorAll('.qrimg').forEach(e=>e.style.visibility=sample?'visible':'hidden');
  document.querySelectorAll('[data-logo]').forEach(e=>{if(CFG.logo){e.innerHTML='<img src="'+CFG.logo+'" style="max-width:100%;max-height:100%;object-fit:contain">';e.style.border='none';}});
  if(CFG.farbe) document.documentElement.style.setProperty('--red',CFG.farbe);
  if(CFG.task!=null) document.querySelectorAll('[data-k=task]').forEach(e=>e.textContent=CFG.task);
  if(shown&&CFG.fx&&!CFG.print&&sid!=='printing') addFX(shown);
  if(!shown) return null;
  passend(shown);document.fonts&&document.fonts.ready.then(()=>passend(shown));
  const holes=[...shown.querySelectorAll('.hole')].map(h=>{const r=h.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)});
  return {w:shown.offsetWidth,h:shown.offsetHeight,holes};
};
// Texte mit data-fit so weit verkleinern, dass sie in ihre Breite passen
function passend(sc){sc.querySelectorAll('[data-fit]').forEach(e=>{if(e._gr==null){e._gr=parseFloat(e.style.fontSize);e.style.lineHeight=parseFloat(getComputedStyle(e).lineHeight)+'px'}e.style.fontSize=e._gr+'px';const b=e.offsetWidth,m=+e.dataset.fit;if(b>m)e.style.fontSize=Math.max(24,e._gr*m/b)+'px';});}
window.seek=function(ms){document.getAnimations().forEach(a=>{try{a.pause();a.currentTime=ms;}catch(e){}});};
})();
