(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIVE=/photo-beat/.test(location.hostname);
const WA='https://wa.me/4915778134202?text=';

// Cookie-Banner und Google Analytics 4 mit Consent Mode v2
// Vor der Zustimmung wird kein Google-Skript geladen. Erst wenn „Statistik“ erlaubt ist, kommt gtag.js dazu.
// Anzeigen bleiben aus (ad_storage, ad_user_data, ad_personalization: denied).
// Mess-ID hier eintragen (G-…). Leer = es wird nie etwas von Google geladen.
const GA_ID='G-F1MF08NQNJ';
const CK='pb-cookies';
// Kategorien im Banner. Neue Dienste (z. B. YouTube) hier als eigene Kategorie ergänzen:
//   {k:'medien',n:'Externe Medien',t:'YouTube-Videos werden erst nach Zustimmung geladen. Dabei gehen Daten an Google.',an:()=>{},aus:()=>{}}
// Andere Skripte fragen mit PBCookies.erlaubt('medien') und hören auf das Ereignis 'pb-cookies' (document).
// Die Datenschutzerklärung dann um den Dienst ergänzen.
const KATEGORIEN=[
 {k:'noetig',n:'Nötig',t:'Speichert nur eure Auswahl in diesem Banner. Ohne geht die Website nicht richtig.',fest:true},
 {k:'statistik',n:'Statistik',t:'Google Analytics 4 zeigt mir, welche Seiten gelesen werden und wie viele Anfragen über die Website kommen. Google setzt dafür Cookies, Daten können in die USA gehen.',an:()=>gaAn(),aus:()=>gaAus()}
];
const WAEHLBAR=KATEGORIEN.filter(x=>!x.fest);
// Gespeichert wird {statistik:true,…}. Frühere Werte 'alle' und 'noetig' werden weiter verstanden.
const wahl=()=>{let v=null;try{v=localStorage.getItem(CK)}catch(e){}if(v==='alle')return Object.fromEntries(WAEHLBAR.map(x=>[x.k,true]));if(v==='noetig')return Object.fromEntries(WAEHLBAR.map(x=>[x.k,false]));try{const o=JSON.parse(v);return o&&typeof o==='object'?o:null}catch(e){return null}};
const wahlMerken=o=>{try{localStorage.setItem(CK,JSON.stringify(o))}catch(e){}};
let aktuell=wahl();
const erlaubt=k=>!!(aktuell&&aktuell[k]===true);
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments)}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
gtag('set','ads_data_redaction',true);
let gaDa=false;
const gaAn=()=>{if(!/^G-[A-Z0-9]+$/.test(GA_ID))return;gtag('consent','update',{analytics_storage:'granted'});if(gaDa)return;gaDa=true;
 gtag('js',new Date());gtag('config',GA_ID);
 const sc=document.createElement('script');sc.async=true;sc.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(GA_ID);document.head.appendChild(sc)};
const gaAus=()=>{if(gaDa)gtag('consent','update',{analytics_storage:'denied'});
 // Vorhandene GA-Cookies (_ga, _ga_…) löschen, auf der eigenen und der übergeordneten Domain
 const h=location.hostname.split('.');
 document.cookie.split(';').map(c=>c.split('=')[0].trim()).filter(n=>/^_ga/.test(n)).forEach(n=>{document.cookie=n+'=;max-age=0;path=/';for(let i=0;i<h.length-1;i++)document.cookie=n+'=;max-age=0;path=/;domain=.'+h.slice(i).join('.')})};
const anwenden=(o,speichern)=>{const vorher=aktuell;aktuell=o;if(speichern)wahlMerken(o);
 WAEHLBAR.forEach(x=>{if(o[x.k])x.an&&x.an();else if(vorher&&vorher[x.k])x.aus&&x.aus();else if(speichern)x.aus&&x.aus()});
 document.dispatchEvent(new CustomEvent('pb-cookies',{detail:{...o}}))};
let cb,cbVon=null;
const cbZu=()=>{cb.hidden=true;if(cbVon&&cbVon.isConnected)cbVon.focus();cbVon=null};
const cbAuf=(fokus,einstellungen)=>{
 if(!cb){cb=document.createElement('div');cb.className='cookie-banner';cb.setAttribute('role','dialog');cb.setAttribute('aria-labelledby','cb-titel');cb.setAttribute('aria-describedby','cb-text');
  cb.innerHTML='<p class="cb-titel" id="cb-titel">Cookies und Statistik</p><p class="cb-text" id="cb-text">Ich würde gern mit Google Analytics sehen, welche Seiten gelesen werden und wie viele Anfragen über die Website kommen. Das passiert nur, wenn ihr zustimmt. Ändern könnt ihr das jederzeit unten unter „Cookie-Einstellungen“. <a href="datenschutz#google-analytics">Datenschutzerklärung</a></p>'
   +'<div class="cb-einst" id="cb-einst" hidden>'+KATEGORIEN.map(x=>'<label class="cb-kat"><span><b>'+x.n+'</b>'+x.t+'</span><input type="checkbox" role="switch" data-kat="'+x.k+'"'+(x.fest?' checked disabled':'')+'></label>').join('')+'<button type="button" class="btn cb-speichern" data-cb="auswahl">Auswahl speichern</button></div>'
   +'<div class="cb-knoepfe"><button type="button" class="btn" data-cb="alle">Alle annehmen</button><button type="button" class="btn" data-cb="noetig">Nur nötige</button></div>'
   +'<button type="button" class="cb-mehr" data-cb="einst" aria-expanded="false" aria-controls="cb-einst">Einstellungen</button>';
  cb.addEventListener('click',e=>{const b=e.target.closest('[data-cb]');if(!b)return;const v=b.dataset.cb;
   if(v==='einst'){const e2=$('.cb-einst',cb),o=e2.hidden;e2.hidden=!o;b.setAttribute('aria-expanded',o);b.textContent=o?'Einstellungen schließen':'Einstellungen';if(o)$('.cb-kat input:not([disabled])',cb).focus();return}
   const o=Object.fromEntries(WAEHLBAR.map(x=>[x.k,v==='alle'?true:v==='noetig'?false:$('[data-kat="'+x.k+'"]',cb).checked]));
   anwenden(o,true);cbZu()});
  document.body.appendChild(cb)}
 // Schalter zeigen den gespeicherten Stand
 WAEHLBAR.forEach(x=>{$('[data-kat="'+x.k+'"]',cb).checked=erlaubt(x.k)});
 const e2=$('.cb-einst',cb),m=$('.cb-mehr',cb);e2.hidden=!einstellungen;m.setAttribute('aria-expanded',!!einstellungen);m.textContent=einstellungen?'Einstellungen schließen':'Einstellungen';
 cb.hidden=false;if(fokus)(einstellungen?$('.cb-kat input:not([disabled])',cb):$('[data-cb]',cb)).focus()};
document.addEventListener('click',e=>{const a=e.target.closest('[data-cookie-einstellungen]');if(!a)return;e.preventDefault();cbVon=a;cbAuf(true,true)});
window.PBCookies={erlaubt,oeffnen:()=>cbAuf(true,true)};
if(aktuell)anwenden(aktuell,false);else cbAuf(false,false);
// Anfrage erfolgreich gesendet: nur Anlass und Paket, keine Namen, Mails oder Nachrichten
const lead=d=>{if(gaDa&&erlaubt('statistik'))gtag('event','generate_lead',{anlass:String(d.anlass||(d.art==='firma'?'Firmenfeier':'')).slice(0,100),paket:String(d.paket||'offen').slice(0,100)})};

// iPhone und iPad zoomen sonst beim Antippen kleiner Felder. Selbst zoomen mit zwei Fingern geht dort trotzdem
if(/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)){const v=$('meta[name=viewport]');if(v)v.content+=',maximum-scale=1'}

// Menü
const mb=$('.menue-btn'),mn=$('.menue');
if(mb)mb.onclick=()=>{const o=mn.classList.toggle('offen');mb.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':''};

// Code von der Citycard: kommt über den QR-Code (?code=…) oder wird im Formular eingetippt
const codeOk=c=>fetch('api/code?c='+encodeURIComponent(c)).then(r=>r.json()).catch(()=>({ok:null,code:c}));
const karte=new URLSearchParams(location.search).get('code');
const firma=i=>{const a=i.form&&i.form.elements.anlass;return !!a&&a.value==='Firmenfeier'};
$$('input[name=code]').forEach(i=>{const info=$('.code-info',i.parentNode);let nr=0;
 const pruefe=async()=>{const n=++nr,c=i.value.trim(),a=c?await codeOk(c):{ok:false};if(n!==nr)return;
  info.textContent=!c?'':a.ok&&firma(i)?'Der Code gilt nur für private Feiern.':a.ok?'Passt! Die Fotoaufgaben sind geschenkt.':a.ok===null?'Ich prüfe den Code, wenn eure Anfrage da ist.':'Diesen Code kenne ich nicht. Schaut noch mal auf die Karte.';info.classList.toggle('gut',!!a.ok);
  document.dispatchEvent(new CustomEvent('karten-code',{detail:!!a.ok&&!firma(i)}))};
 i.addEventListener('change',pruefe);const an=i.form&&i.form.elements.anlass;if(an)an.addEventListener('change',()=>{if(i.value.trim())pruefe()});if(karte){i.value=karte.slice(0,20);pruefe()}});
if(karte){codeOk(karte).then(a=>{if(!a.ok)return;const p=document.createElement('p');p.className='code-band';p.textContent='Euer Code '+a.code+' gilt: Die Fotoaufgaben sind geschenkt.';$('.kopf').after(p)});
 document.addEventListener('click',e=>{const l=e.target.closest('a[href]');if(!l)return;const u=new URL(l.href,location.href);if(u.origin!==location.origin||u.pathname===location.pathname||/\.\w+$/.test(u.pathname)||u.searchParams.has('code'))return;u.searchParams.set('code',karte);l.href=u.href},true)}

// Feste Leiste: weg, sobald ein Feld aktiv ist oder ein Formular/Kalender im Bild ist
const leiste=$('.leiste');
if(leiste){
 document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea'))leiste.classList.add('weg')});
 document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement.matches('input,select,textarea'))leiste.classList.remove('weg')},100));
 const ziel=$$('[data-ohne-leiste]');
 if(ziel.length&&'IntersectionObserver'in window){const io=new IntersectionObserver(es=>{leiste.classList.toggle('weg',es.some(e=>e.isIntersecting))});ziel.forEach(z=>io.observe(z))}
}

// Szene: Am Computer reicht die Box vom Hero bis in den nächsten Abschnitt und steht dort auf einer Kachel
const sz=$('.mit-szene .szene');
if(sz){
 const hero=sz.closest('.hero'),auf=$(sz.dataset.auf),mitte=$(sz.dataset.mitte),breit=matchMedia('(min-width:1080px)');
 const stellen=()=>{
  if(!breit.matches||!auf||!mitte){['--H','--k','--unten','left','top'].forEach(p=>sz.style.removeProperty(p));sz.classList.add('da');return}
  const h=hero.getBoundingClientRect(),a=auf.getBoundingClientRect(),m=mitte.getBoundingClientRect();
  const hinter='hinter' in sz.dataset,fuss=(hinter?a.bottom+12:a.top)-h.top+6,oben=14,H=fuss-oben; // hinter: Fuß von der Kachel verdeckt
  if(hinter)sz.style.setProperty('--unten',((fuss-(a.top-h.top)-24)/H*100).toFixed(2)+'%');
  sz.style.setProperty('--H',H+'px');sz.style.setProperty('--k',((h.height-oben)/H).toFixed(4));
  sz.style.top=oben+'px';sz.style.left=(m.left+m.width/2-h.left)+'px';sz.classList.add('da')};
 stellen();addEventListener('resize',stellen);document.fonts&&document.fonts.ready.then(stellen);
 if('ResizeObserver' in window)new ResizeObserver(stellen).observe(auf.parentElement);
}

// Bildschirm perspektivisch genau in den gezeichneten Rahmen setzen (Maße in Einheiten der Zeichnung)
const ECKEN=[[122,390],[304,389],[304,491],[122,488]];
$$('.szene .scr').forEach(el=>{const sz=el.closest('.szene'),bau=el.parentElement;
 const setzen=()=>{const k=bau.clientHeight/1161;if(!k)return;const [a,b,c,d]=ECKEN.map(p=>[p[0]*k,p[1]*k]),W=480,H=270;
  const dx1=b[0]-c[0],dy1=b[1]-c[1],dx2=d[0]-c[0],dy2=d[1]-c[1],sx=a[0]-b[0]+c[0]-d[0],sy=a[1]-b[1]+c[1]-d[1],n=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/n,h=(dx1*sy-sx*dy1)/n;
  el.style.transform=`matrix3d(${[(b[0]-a[0]+g*b[0])/W,(b[1]-a[1]+g*b[1])/W,0,g/W,(d[0]-a[0]+h*d[0])/H,(d[1]-a[1]+h*d[1])/H,0,h/H,0,0,1,0,a[0],a[1],0,1].map(v=>+v.toFixed(8))})`;el.classList.add('sitzt')};
 setzen();if('ResizeObserver' in window)new ResizeObserver(setzen).observe(bau)});

// Hero: auslösen, Druck kommt raus, danach ist die nächste Welt dran. Der Anfang ist zufällig
const hb=$('.hero-bild');
if(hb){const scr=$('.scr',hb),bild=$('img',scr),slot=$('.slot',hb),druck=$('img',slot),cd=$('.cd',hb),blitz=$('.blitz');
 const reihe=(scr.dataset.reihe||'').split(',').filter(Boolean);let n=Math.floor(Math.random()*reihe.length);
 const w=ms=>new Promise(r=>setTimeout(r,ms)),lade=src=>{const i=new Image();i.src=src;return i.decode().catch(()=>{})};
 const welt=k=>Promise.all([lade('w/'+k+'.webp'),lade('w/'+k+'-druck.webp')]);
 const start=async()=>{if(reihe.length){await welt(reihe[n]);bild.src='w/'+reihe[n]+'.webp';druck.src='w/'+reihe[n]+'-druck.webp'}};
 if(ruhig)start().then(()=>{hb.classList.add('an');slot.classList.add('raus')});
 else{let da=true;if('IntersectionObserver' in window)new IntersectionObserver(e=>da=e[0].isIntersecting).observe(hb);
  (async()=>{await start();await w(700);
   for(let runde=0;;runde++){
    cd.classList.add('an');for(const z of['3','2','1']){cd.textContent=z;await w(600)}
    if(!runde)blitz.classList.add('los');hb.classList.remove('blitzt');void hb.offsetWidth;hb.classList.add('blitzt','an');await w(250);cd.textContent='';cd.classList.remove('an');slot.classList.add('raus');
    await w(5200);if(reihe.length<2)break;while(!da||document.hidden)await w(800);
    slot.classList.add('weg');const k=reihe[n=(n+1)%reihe.length];await Promise.all([welt(k),w(500)]);
    slot.classList.remove('raus','weg');druck.src='w/'+k+'-druck.webp';bild.classList.add('wechsel');await w(250);bild.src='w/'+k+'.webp';bild.classList.remove('wechsel');await w(1600)}})()}}

// Welten
const WELTEN=window.WELTEN||[];
// Beispieltexte, solange niemand einen Namen eintippt
const PROBE={pur:['Anna & Max'],nacht:['Anna & Max'],messe:['Muster GmbH','Messe Chemnitz 2027'],karriere:['Muster GmbH'],jubilaeum:['Muster GmbH','12.06.2027',25],display:['Muster GmbH'],film:['Anna & Max'],luftpost:['Anna & Max'],polaroid:['Anna & Max'],block:['Anna & Max'],maerchen:['Leon'],dino:['Leon','12.06.2027',6],wasser:['Mia'],comic:['Leon'],levelup:['Sarah','12.06.2027',40],space:['Leon','',6],fussball:['Leon','',8],streamer:['Leon','12.06.2027',13],
 baby:['Lena & Tom','Mai 2027'],boarding:['Lina Schmidt','24.05.2027'],heist:['Sarah'],casino:['Sarah'],vhs:['Sarah'],saloon:['Sarah'],news:['Muster GmbH','Sommerfest 2027'],magazin:['MUSTER','JUNI 2027']};
// Lange Namen auf den Bildschirmen kleiner setzen; Drucke passen sich selbst an (data-fit)
const passen=(w,text,k)=>{const n=(text||'').length,p=(PROBE[k]||[''])[0].length;
 w.document.querySelectorAll('.screen:not(.print) [data-k=name]').forEach(e=>{if(e.closest('[data-fit]'))return;if(e._gr==null){e._gr=e.style.fontSize;e._um=e.style.whiteSpace}e.style.fontSize=e._gr;e.style.whiteSpace=e._um;
  if(n>p+1&&e.offsetParent!==null){const g=parseFloat(w.getComputedStyle(e).fontSize);if(g>34){e.style.fontSize=Math.max(28,g*Math.max(.3,(p+1)/n))+'px';e.style.whiteSpace='nowrap'}}})};
// Beispielfotos: Diese Welten zeigen auf dem Druck nur eine Zeichnung, alle anderen KI-Bilder
const ECHT=['karriere'],MITFOTO=['luftpost','polaroid','jubilaeum'];
window.BOX={PROBE,passen,live:el=>{let f=null,k=null,ok=false,c={};
 const bau=()=>{if(!ok)return;const r=f.contentWindow.build({...c,sample:true,fx:'lite',...(el.dataset.teil==='print'?{print:'einzel'}:{screen:c.screen||'welcome'})});if(!r)return;if(el.dataset.teil==='print'){el.style.aspectRatio=r.w+'/'+r.h;el.classList.toggle('hoch',r.h>r.w)}
  if(c.logo)f.contentDocument.querySelectorAll('[data-logo]').forEach(x=>{x.style.background='#fff';x.style.padding='10px';x.style.borderRadius='8px'});
  window.BOX.passen(f.contentWindow,c.name,k);f.style.width=r.w+'px';f.style.height=r.h+'px';f.style.transform=`scale(${el.clientWidth/r.w})`;if(matchMedia('(prefers-reduced-motion: reduce)').matches)f.contentWindow.seek(1600)};
 if('ResizeObserver' in window)new ResizeObserver(bau).observe(el);
 return (w,cfg)=>{c=cfg;if(w===k)return bau();k=w;ok=false;el.classList.toggle('ki',!ECHT.includes(w)&&(el.dataset.teil==='print'||[...MITFOTO,'messe','display'].includes(w)));const n=document.createElement('iframe');n.title='';n.tabIndex=-1;n.setAttribute('aria-hidden','true');n.setAttribute('scrolling','no');const alt=f;f=n;el.style.backgroundImage=`url(w/${w}${el.dataset.teil==='print'?'-druck':''}.webp)`;
  n.onload=()=>{if(n!==f)return;ok=true;try{bau()}catch(e){return}n.classList.add('da')};if(alt)alt.remove();n.src='live/'+w+'.html';el.append(n)}}};
const STUFEN=[['start','Start',{screen:'welcome'}],['wahl','Auswahl',{screen:'auswahl'}],['live','Live-Bild',{screen:'ready'}],['countdown','Countdown',{screen:'countdown'}],['teilen','QR-Code',{screen:'share'}],['druck','Druck',{print:'einzel'}]];
const PFEIL='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
// Entwürfe nicht so leicht mitnehmen lassen: kein Kontextmenü und kein Herausziehen auf Welten und Drucken
for(const n of['contextmenu','dragstart'])document.addEventListener(n,e=>{if(e.target.closest&&e.target.closest('.gal,.wb-schirm,.bk-live,.wand,.slot,.welt-wahl,.ki-wahl'))e.preventDefault()});

// Übersicht aller Welten; Antippen öffnet die Großansicht
const gals=$$('[data-galerie]');
if(gals.length){
 const dlg=document.createElement('dialog');dlg.className='welt-dialog';dlg.setAttribute('aria-label','Motto-Welt ansehen');
 dlg.innerHTML=`<div class="wd"><div class="rad-kopf"><span class="zahl" aria-live="polite"></span><button type="button" data-vor="-1" aria-label="Vorherige Welt">${PFEIL}</button><button type="button" data-vor="1" aria-label="Nächste Welt">${PFEIL}</button><button type="button" class="wd-zu" aria-label="Schließen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="welt-box"><div class="wb-links"><div class="wb-schirm"><img alt="" width="480" height="270"></div><p class="wb-hin" aria-live="polite"></p><button type="button" class="wb-spruch" hidden>Anderer Spruch</button>
  <div class="wb-stufen" role="group" aria-label="Direkt zu einem Bildschirm springen">${STUFEN.map((s,i)=>`<button type="button" data-i="${i}">${s[1]}</button>`).join('')}</div></div>
  <div class="wb-text"><h3></h3><p class="grau wb-was"></p><label>Euer Name<input name="druckname" maxlength="28" autocomplete="off"></label><label class="wb-alter">Alter<input name="alter" type="number" inputmode="numeric" min="1" max="99"></label>
  <a class="btn">Mit dieser Welt anfragen</a><p class="klein">* Beispielfotos mit KI erstellt, Personen erfunden.</p></div></div></div>`;
 document.body.append(dlg);
 const schirm=$('.wb-schirm',dlg),poster=$('img',schirm),name=$('[name=druckname]',dlg),alter=$('[name=alter]',dlg),tab=$$('.wb-stufen button',dlg),hin=$('.wb-hin',dlg),spruch=$('.wb-spruch',dlg),kopf=$('.rad-kopf',dlg);
 let liste=WELTEN,akt=null,stufe=0,nr=0,fr=null,bereit=false,tipp;
 // Welcher Knopf gehört zu welchem Bildschirm, und was ist dort zu tun
 const ORT={welcome:[0,'Tippt auf den Bildschirm, los geht’s.'],auswahl:[1,'Sucht aus: Foto, KI-Bild oder Fotoaufgabe.'],stil:[1,'Tippt an, in was ihr euch verwandeln wollt.'],aufgabe:[1,'Eure Aufgabe. Tippt weiter, wenn ihr so weit seid.'],ready:[2,'Farbe oder Schwarz-Weiß wählen, dann Foto starten.'],countdown:[3,'Lächeln!'],release:[3,'Lächeln!'],processing:[3,'Einen Moment, euer Bild entsteht.'],share:[4,'Foto aufs Handy holen. Tippt weiter, dann kommt der Druck.'],printing:[5,'Der Druck kommt unten aus dem Fach.'],danke:[5,'Fertig! Mit „Nochmal“ geht es von vorn los.'],druck:[5,'So sieht euer fertiger Druck aus.']};
 const zeigOrt=(s,c)=>{const o=ORT[s];if(!o)return;stufe=o[0];if(s!=='druck')spruch.hidden=true;hin.textContent=!spruch.hidden?'So sieht euer fertiger Druck aus. Der Spruch wechselt.':s==='ready'&&c&&c.stil?'Euer Stil ist gewählt. Jetzt Foto starten.':o[1];tab.forEach((b,j)=>b.setAttribute('aria-pressed',j===stufe));const b=tab[stufe],l=b.parentElement;l.scrollTo({left:b.offsetLeft-l.offsetLeft-l.clientWidth/2+b.offsetWidth/2,behavior:ruhig?'auto':'smooth'})};
 const link=()=>{$('.wb-text a',dlg).href='termin?welt='+akt.k+(name.value.trim()?'&text='+encodeURIComponent(name.value.trim()):'')};
 const laden=()=>{const alt=fr;bereit=false;const f=fr=document.createElement('iframe');f.title='Box-Bildschirm '+akt.n;f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.setAttribute('scrolling','no');
  f.onload=async()=>{if(f!==fr)return;try{bereit=true;malen();await Promise.race([f.contentDocument.fonts.ready,new Promise(r=>setTimeout(r,1500))])}catch(e){bereit=false;return}if(f!==fr)return;f.classList.add('da');if(alt)alt.remove()};
  if(alt)alt.classList.remove('da');f.src='live/'+akt.k+'.html';poster.after(f);$$('iframe',schirm).forEach(x=>{if(x!==f&&x!==alt)x.remove()})};
 const daten=()=>{const p=PROBE[akt.k]||[''],n=name.value.trim(),a=p[2]?(+alter.value||p[2]):null;return{name:(akt.k==='magazin'?n.toUpperCase():n)||p[0],date:p[1]!=null?p[1]:'12.06.2027',age:a,agem1:a&&a-1}};
 const legen=(r,d)=>{const sw=schirm.clientWidth,sh=schirm.clientHeight,k=Math.min(sw/r.w,sh/r.h)*(d?.9:1);fr.style.width=r.w+'px';fr.style.height=r.h+'px';fr.style.transform=`translate(-50%,-50%) scale(${k})${d?' rotate(-2deg)':''}`;fr.classList.toggle('papier',d);schirm.classList.toggle('druck-an',d);schirm.classList.toggle('ki',d?!ECHT.includes(akt.k):true)};
 // Bildschirm von vorn aufbauen; ab da läuft die Welt von selbst weiter, genau wie an der Box
 const malen=()=>{if(!bereit||!dlg.open)return;const w=fr.contentWindow,s=STUFEN[stufe],d=s[0]==='druck';w.halt&&w.halt();
  const r=w.build({...daten(),sample:true,fx:'lite',spiel:!d,stil:null,spruch:nr,...s[2]});if(!r)return;legen(r,d);spruch.hidden=!d||!w.document.querySelector('#print-einzel [data-sp]');
  if(d)zeigOrt('druck');else{w.onGeh=(x,c)=>{zeigOrt(x,c);passen(w,name.value.trim(),akt.k);if(ruhig)w.seek(1600)};w.geh(s[2].screen)}passen(w,name.value.trim(),akt.k)};
 // Neuer Name oder neue Größe: auf demselben Bildschirm bleiben
 const auffrischen=()=>{if(!bereit||!dlg.open)return;const w=fr.contentWindow,r=w.build({...w.CFG,...daten()});if(!r)return;legen(r,!!w.CFG.print);passen(w,name.value.trim(),akt.k);if(ruhig)w.seek(1600)};
 const setze=i=>{stufe=i;tab.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));malen()};
 const waehlen=k=>{nr=0;spruch.hidden=true;akt=liste.find(w=>w.k===k);$('.zahl',kopf).textContent=(liste.indexOf(akt)+1)+' von '+liste.length;
  const p=PROBE[k]||[''];$('h3',dlg).textContent=akt.n;$('.wb-was',dlg).textContent=akt.t;name.placeholder='z. B. '+p[0];
  $('.wb-alter',dlg).hidden=!p[2];alter.placeholder=p[2]||'';poster.src='w/'+k+'.webp';link();setze(0);laden()};
 const auf=(l,k)=>{liste=l;if(!dlg.open)dlg.showModal();document.documentElement.classList.add('fest');dlg.scrollTop=0;waehlen(k)};
 dlg.addEventListener('close',()=>{document.documentElement.classList.remove('fest');if(fr){fr.remove();fr=null}bereit=false});
 dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.wd-zu'))dlg.close()});
 dlg.addEventListener('keydown',e=>{if(e.target.matches('input'))return;const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();weiter(d)}});
 const weiter=d=>waehlen(liste[(liste.indexOf(akt)+d+liste.length)%liste.length].k);
 spruch.onclick=()=>{nr++;malen()};
 $('.wb-stufen',dlg).onclick=e=>{const b=e.target.closest('button');if(b)setze(+b.dataset.i)};
 kopf.onclick=e=>{const b=e.target.closest('[data-vor]');if(b)weiter(+b.dataset.vor)};
 [name,alter].forEach(x=>x.addEventListener('input',()=>{link();clearTimeout(tipp);tipp=setTimeout(auffrischen,150)}));
 if('ResizeObserver' in window)new ResizeObserver(auffrischen).observe(schirm);
 gals.forEach(box=>{const gal=$('.gal',box),filter=$('.filter',box),klein=box.dataset.galerie==='klein';let anlass=box.dataset.anlass||'alle',l=[];
  const zeigen=()=>{l=WELTEN.filter(w=>anlass==='alle'||w.a.includes(anlass));
   gal.innerHTML=l.map(w=>`<button type="button" data-k="${w.k}" aria-haspopup="dialog"><div class="gal-bild${MITFOTO.includes(w.k)?' ki':''}"><img src="w/${w.k}.webp" alt="" loading="lazy" width="480" height="270"></div><b>${w.n}</b>${klein?'':`<span>${w.t}</span>`}</button>`).join('')};
  gal.addEventListener('click',e=>{const b=e.target.closest('button');if(b)auf(l,b.dataset.k)});
  if(filter)filter.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;anlass=b.dataset.a;$$('button',filter).forEach(x=>x.setAttribute('aria-pressed',x===b));zeigen()});
  zeigen();
  // Links wie #welten-kinder springen her und filtern gleich
  if(filter){const ziel=()=>{const m=location.hash.match(/^#welten-(\w+)$/),b=m&&$(`[data-a="${m[1]}"]`,filter);if(!b)return;b.click();filter.scrollTo({left:b.offsetLeft-20});box.closest('section').scrollIntoView({behavior:'auto'})};ziel();addEventListener('hashchange',ziel);addEventListener('load',ziel,{once:true})}
  // Am Computer bewegt sich die Welt unter der Maus, am Handy die in der Mitte des Bildschirms
  let an=null,t;const aus=()=>{clearTimeout(t);if(an){$('iframe',an)?.remove();an=null}};
  const spiel=b=>{if(b===an)return;aus();if(!b||ruhig||dlg.open)return;t=setTimeout(()=>{an=b;const k=b.dataset.k,p=PROBE[k]||[''],f=document.createElement('iframe'),h=$('.gal-bild',b);f.title='';f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.setAttribute('scrolling','no');
   f.onload=()=>{try{const r=f.contentWindow.build({name:p[0],date:p[1]!=null?p[1]:'12.06.2027',age:p[2]||null,agem1:p[2]?p[2]-1:null,sample:true,fx:'lite',screen:'welcome'});f.style.width=r.w+'px';f.style.height=r.h+'px';f.style.transform=`scale(${h.clientWidth/r.w})`;f.contentDocument.fonts.ready.then(()=>f.classList.add('da'))}catch(e){f.remove()}};
   f.src='live/'+k+'.html';h.append(f)},klein?180:260)};
  if(matchMedia('(hover:hover)').matches){gal.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b)spiel(b)});gal.addEventListener('pointerleave',aus)}
  else if(!klein){let s;addEventListener('scroll',()=>{clearTimeout(s);s=setTimeout(()=>{const m=innerHeight*.45;let best=null,d=innerHeight*.3;$$('button',gal).forEach(b=>{const r=b.getBoundingClientRect(),x=Math.abs(r.top+r.height/2-m);if(x<d){d=x;best=b}});spiel(best)},220)},{passive:true})}});
 const ww=new URLSearchParams(location.search).get('welt');if(ww&&WELTEN.some(w=>w.k===ww))auf(WELTEN,ww);
}

// Berater: vier Fragen, dann ein Vorschlag. Preise kommen aus PAKETE/HIGH, der Knopf füllt den Baukasten vor
const PAKETE={digital:['Digital',249,'Alle Fotos per QR-Code aufs Handy'],druck200:['Druck 200',319,'Bis 200 Sofortdrucke für eure Gäste'],druck400:['Druck 400',369,'Bis 400 Sofortdrucke für eure Gäste']};
const HIGH={ki:['KI-Bilder',59,'Fotos als Gemälde, Comic oder Filmplakat'],aufgaben:['Fotoaufgaben',29,'Kleine Aufgaben vor jedem Foto'],erinnerung:['Erinnerungs-Paket',59,'Gästebuch, Video und Fotomosaik']};
const WELT={hochzeit:'luftpost',geburtstag:'levelup',kinder:'space',familie:'boarding',motto:'saloon',firma:'news'};
const FRAGEN=[
 {k:'a',f:'Was feiert ihr?',o:[['hochzeit','Hochzeit'],['geburtstag','Geburtstag'],['kinder','Kindergeburtstag'],['familie','Jugendweihe & Familie'],['motto','Mottoparty'],['firma','Firmenfeier']]},
 {k:'g',f:'Wie viele Gäste kommen?',o:[['bis 30','Bis 30'],['30 bis 60','30 bis 60'],['60 bis 100','60 bis 100'],['über 100','Über 100']]},
 {k:'d',f:'Sollen eure Gäste Bilder ausgedruckt mitnehmen?',o:[['ja','Ja, gern','Druck in 15 Sekunden'],['nein','Nein, aufs Handy reicht','Per QR-Code'],['egal','Weiß ich nicht','Ich schlage etwas vor']]},
 {k:'w',f:'Was ist euch wichtig?',hin:'Ihr könnt mehreres antippen.',mehr:true,o:[['aufgaben','Lustige Fotos','Aufgaben lockern alle auf'],['erinnerung','Eine Erinnerung','Grüße der Gäste als Gästebuch'],['ki','Etwas Besonderes','KI macht Gemälde und Comics'],['','Einfach gute Fotos','Ohne Extras']]}];
$$('[data-empfehlung]').forEach(box=>{
 box.insertAdjacentHTML('beforeend','<div class="empf"></div>');
 const aus=$('.empf',box);let i=0,A={},w=new Set();
 const fokus=()=>{const h=$('[tabindex="-1"]',aus);h&&h.focus({preventScroll:true});const r=aus.getBoundingClientRect();if(r.top<70||r.top>innerHeight*.6)scrollTo({top:scrollY+r.top-150,behavior:ruhig?'auto':'smooth'})};
 const frage=f=>{const q=FRAGEN[i];aus.className='empf frage';
  aus.innerHTML=`<div class="empf-oben"><span class="grau">Frage ${i+1} von ${FRAGEN.length}</span><div class="empf-punkte" aria-hidden="true">${FRAGEN.map((_,n)=>`<i${n<=i?' class="an"':''}></i>`).join('')}</div></div>
   <h3 tabindex="-1">${q.f}</h3>${q.hin?`<p class="grau">${q.hin}</p>`:''}
   <div class="empf-antw" role="group" aria-label="${q.f}">${q.o.map(([v,t,s])=>`<button type="button" data-v="${v}" aria-pressed="${q.mehr?(v?w.has(v):A.w===''):A[q.k]===v}"><b>${t}</b>${s?`<small>${s}</small>`:''}</button>`).join('')}</div>
   <div class="empf-unten">${i?'<button type="button" class="empf-link" data-zur>Zurück</button>':''}${q.mehr?`<button type="button" class="btn" data-fertig${w.size||A.w===''?'':' disabled'}>Vorschlag zeigen</button>`:''}</div>`;
  if(f)fokus()};
 const ergebnis=()=>{aus.className='empf fertig';const bild=`<img src="w/${WELT[A.a]}.webp" alt="" width="480" height="270">`,neu='<button type="button" class="empf-link" data-neu>Nochmal von vorn</button>';
  if(A.a==='firma'){aus.innerHTML=`${bild}<div><h3 tabindex="-1">Für Firmen mache ich ein eigenes Angebot.</h3><p class="grau" style="margin-top:10px">Startbildschirm, Druck und Abholseite bekommen Ihr Logo und Ihre Farben.</p><div class="reihe"><a class="btn" href="fotobox-firmenfeier">Zur Firmenseite</a>${neu}</div></div>`;return fokus()}
  const viele=A.g==='60 bis 100'||A.g==='über 100',druck=A.d==='ja'||(A.d==='egal'&&A.a!=='kinder'),p=druck?(viele?'druck400':'druck200'):'digital',x=['ki','aufgaben','erinnerung'].filter(k=>w.has(k));
  const P=PAKETE[p],einzeln=x.reduce((s,k)=>s+HIGH[k][1],0),ex=x.length===3?129:einzeln;
  const warum=p==='digital'?(A.d==='nein'?'Ihr wollt die Fotos nur aufs Handy, also spart ihr euch den Drucker.':'Bei Kindern reicht es meist, wenn die Eltern die Fotos aufs Handy bekommen.'):p==='druck400'?`Bei ${A.g} Gästen würde ich genug Drucke einplanen, damit keiner leer ausgeht.`:`Für ${A.g==='bis 30'?'bis zu 30':A.g} Gäste reichen 200 Drucke gut aus.`;
  const tipp=A.g==='über 100'&&druck?'Wenn die Drucke knapp werden: 100 mehr kosten 29 €.':ex===118?'Für 11 € mehr bekommt ihr auch die Fotoaufgaben dazu.':'';
  const zeile=(n,t,e)=>`<li><span><b>${n}</b>${t}</span><em>${e} €</em></li>`;
  aus.innerHTML=`${bild}<div><span class="grau">Mein Vorschlag für euch</span><h3 tabindex="-1">${P[0]}${x.length===3?' mit allen Highlights':x.length?' mit '+x.map(k=>HIGH[k][0]+(k==='ki'?'n':'')).join(' und '):''}</h3><p style="margin-top:10px">${warum}</p>
   <ul>${zeile(P[0],P[2],P[1])}${x.length===3?zeile('Alle drei Highlights','KI-Bilder, Fotoaufgaben, Gästebuch',129):x.map(k=>zeile(HIGH[k][0],HIGH[k][2],HIGH[k][1])).join('')}</ul>
   <p class="empf-summe"><b>${P[1]+ex} €</b><span class="grau">Mit Aufbau und Abbau. Anfahrt bis 15 km kostenfrei, darüber 20 oder 40 €</span></p>${tipp?`<p class="klein grau">${tipp}</p>`:''}
   <div class="reihe"><a class="btn" href="termin?${new URLSearchParams({anlass:A.a,paket:p,extras:x.join(','),gaeste:A.g})}">Damit anfragen</a>${neu}</div></div>`;fokus()};
 aus.onclick=e=>{const b=e.target.closest('button');if(!b)return;const q=FRAGEN[i];
  if('neu' in b.dataset){i=0;A={};w.clear();return frage(true)}
  if('zur' in b.dataset){i--;return frage(true)}
  if('fertig' in b.dataset)return ergebnis();
  const v=b.dataset.v;
  if(q.mehr){if(v){w.has(v)?w.delete(v):w.add(v);delete A.w}else{w.clear();A.w=''}
   $$('.empf-antw button',aus).forEach(y=>y.setAttribute('aria-pressed',y.dataset.v?w.has(y.dataset.v):A.w===''));$('[data-fertig]',aus).disabled=!(w.size||A.w==='');return}
  A[q.k]=v;if(v==='firma')return ergebnis();i++;frage(true)};
 frage(false)});

// Kalender
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const lang=s=>{const d=new Date(s+'T12:00');return d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
const BELEGT=$('input[type=date][name=datum],[data-kalender]')?(LIVE?fetch('api/termine').then(r=>r.ok?r.json():null).then(x=>x&&Array.isArray(x.belegt)?Object.assign(new Set(x.belegt),{anfrage:new Set(x.anfrage||[])}):null).catch(()=>null):Promise.resolve(Object.assign(new Set([2,9,16,23].map(n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)})),{anfrage:new Set(Array.from({length:700},(_,n)=>{const d=new Date();d.setDate(d.getDate()+n);return d}).filter(d=>d.getDay()===1||d.getDay()===2).map(iso))}))):Promise.resolve(null);
// Datum von Hand eingetippt: vergebene Tage gleich melden
BELEGT.then(b=>$$('input[type=date][name=datum]').forEach(i=>{const d=new Date();d.setDate(d.getDate()+1);i.min=iso(d);const p=()=>{i.setCustomValidity(b&&b.has(i.value)?'Dieser Tag ist leider schon vergeben. Sucht euch bitte einen anderen aus.':'');if(b&&b.has(i.value))i.reportValidity()};i.addEventListener('change',p);if(i.value&&b&&b.has(i.value))p()}));
$$('[data-kalender]').forEach(async k=>{
 const heute=new Date();heute.setHours(0,0,0,0);
 // Jeder Tag ab morgen ist frei, außer er steht in der Liste. Ohne Antwort vom Server: alles nur anfragbar
 const belegt=await BELEGT,leer=!belegt,ende=new Date(heute.getFullYear(),heute.getMonth()+25,0),istFrei=d=>d>heute&&d<=ende&&!(belegt&&belegt.has(iso(d))),frag=s=>!!belegt&&belegt.anfrage.has(s);
 if(belegt&&belegt.anfrage.size)$('.kal-legende span',k).insertAdjacentHTML('afterend','<span><i class="frag"></i>auf Anfrage</span>');
 const erst=new Date(heute);if(belegt){while(erst<=ende&&!istFrei(erst))erst.setDate(erst.getDate()+1);if(erst>ende)erst.setTime(+heute)}const ab=new Date(erst.getFullYear(),erst.getMonth(),1);let m=new Date(ab),gew=null;const form=k.dataset.kalender==='formular',qd=new URLSearchParams(location.search).get('datum');
 const kopf=$('.kal-kopf b',k),grid=$('.kal-grid',k),erg=$('.kal-ergebnis',k),zur=$('[data-zurueck]',k),vor=$('[data-vor]',k);
 const naechste=()=>{const l=[];if(belegt)for(const d=new Date(heute);l.length<3&&d<=ende;d.setDate(d.getDate()+1))if(d.getDay()===6&&istFrei(d)&&!frag(iso(d)))l.push(iso(d));return l};
 const bauen=()=>{kopf.textContent=MON[m.getMonth()]+' '+m.getFullYear();
  const erst=(new Date(m.getFullYear(),m.getMonth(),1).getDay()+6)%7,n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  let h=['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<span class="wt">${x}</span>`).join('')+'<span></span>'.repeat(erst);
  for(let i=1;i<=n;i++){const d=new Date(m.getFullYear(),m.getMonth(),i),s=iso(d),f=istFrei(d);
   h+=`<button type="button" ${f?`class="frei${frag(s)?' frag':''}" data-d="${s}" aria-label="${lang(s)}${leer?'':frag(s)?', auf Anfrage':', frei'}"`:`disabled aria-label="${lang(s)}, nicht verfügbar"`} aria-pressed="${s===gew}">${i}</button>`}
  grid.innerHTML=h;zur.disabled=m<=ab;vor.disabled=new Date(m.getFullYear(),m.getMonth()+1,1)>ende};
 zur.onclick=()=>{m.setMonth(m.getMonth()-1);bauen()};vor.onclick=()=>{m.setMonth(m.getMonth()+1);bauen()};
 grid.onclick=e=>{const b=e.target.closest('button.frei');if(!b)return;gew=b.dataset.d;bauen();
  const tg=$('[data-naechste]',k.closest('section'));tg&&$$('button',tg).forEach(x=>x.setAttribute('aria-pressed',x.dataset.d===gew));
  if(form)erg.innerHTML=`<p>${lang(gew)}${leer?'. Ich prüfe das für euch.':frag(gew)?' geht auf Anfrage. Ich schaue, ob ich es einrichten kann.':' ist noch frei.'}</p>`;else erg.innerHTML=`<p>${lang(gew)}${leer?'. Ich prüfe das für euch.':frag(gew)?' geht auf Anfrage. Ich schaue, ob ich es einrichten kann.':' ist noch frei.'}</p><div class="reihe"><a class="btn" href="termin?datum=${gew}">Jetzt anfragen</a><a class="btn zweit" href="${WA+encodeURIComponent('Hallo Photo Beat, ist die Fotobox am '+lang(gew)+' noch frei?')}">Per WhatsApp</a></div>`;
  const f=$('form.anfrage input[name=datum]');if(f){f.value=gew;f.setCustomValidity('');f.classList.add('gesetzt');if(form&&e.isTrusted&&matchMedia('(max-width:859px)').matches)(f.closest('.tf')||f.form).scrollIntoView({behavior:ruhig?'auto':'smooth',block:'start'})}};
 const nx=naechste(),tage=$('[data-naechste]',k.closest('section'));
 if(leer){k.classList.add('leer');const v=$('.kal-links .vorspann',k.closest('section'));if(v)v.textContent='Sagt mir euer Datum. Ich schaue nach und melde mich gleich.';erg.innerHTML='<p class="grau">Tippt euer Datum an. Ich prüfe es und sage euch gleich Bescheid.</p>'}
 else if(tage){tage.innerHTML='<b>Die nächsten freien Samstage</b>'+nx.map(d=>{const x=new Date(d+'T12:00');return`<button type="button" data-d="${d}" aria-label="${lang(d)}"><i>${x.toLocaleDateString('de-DE',{weekday:'short'}).replace('.','')}</i><strong>${x.getDate()}</strong><i>${MON[x.getMonth()]}</i></button>`}).join('');
  tage.onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=new Date(b.dataset.d+'T12:00');m=new Date(x.getFullYear(),x.getMonth(),1);bauen();$(`[data-d="${b.dataset.d}"]`,grid).click();erg.scrollIntoView({block:'nearest',behavior:ruhig?'auto':'smooth'})}}
 bauen();if(form&&qd&&istFrei(new Date(qd+'T00:00'))){const x=new Date(qd+'T12:00');m=new Date(x.getFullYear(),x.getMonth(),1);bauen();$(`[data-d="${qd}"]`,grid).click()}
});

// Datum aus der Adresse ins Formular
const qd=new URLSearchParams(location.search).get('datum');
if(qd)$$('form.anfrage input[name=datum]').forEach(i=>i.value=qd);

// Wünsche im Terminformular: Welten passend zum Anlass, Summe, Vorauswahl aus der Adresse
const wf=$('#wuensche');
if(wf){const f=wf.closest('form'),an=f.elements.anlass,sum=$('.tw-summe',f),P={digital:249,druck200:319,druck400:369},X={ki:59,aufgaben:29,erinnerung:59},q=new URLSearchParams(location.search);let geschenkt=false;
 const art=()=>an.selectedOptions[0].dataset.k,an_=n=>$$(`[name=${n}]:checked`,f).map(i=>i.dataset.k).filter(Boolean);
 const rechnen=()=>{const p=an_('paket')[0],x=an_('highlights'),e=an_('eigen').length,fi=art()==='firma';f.classList.toggle('firma',fi);
  const ex=x.length===3&&!geschenkt?129:x.reduce((s,k)=>s+(geschenkt&&k==='aufgaben'?0:X[k]),0),g=(p?P[p]:249)+ex+(e?50:0),z=(p?'':'ab ')+g+' €';
  $('[data-k=aufgaben]',f).closest('label').querySelector('em').textContent=geschenkt?'geschenkt':'+ 29 €';
  if(fi){delete f.dataset.summe;sum.innerHTML='Für Firmen mache ich ein eigenes Angebot. <a href="fotobox-firmenfeier">Zur Firmenseite</a>';return}
  if(!p&&!x.length&&!e){delete f.dataset.summe;sum.textContent='';return}
  f.dataset.summe=z;sum.innerHTML=`<b>${z}</b> mit Aufbau und Abbau. Anfahrt bis 15 km kostenfrei, darüber 20 oder 40 €. Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.`};
 const filtern=()=>{const a=art();$$('.kachel',f).forEach(k=>k.hidden=a!=='andere'&&!k.dataset.a.split(' ').includes(a)&&!$('input',k).checked);rechnen()};
 an.addEventListener('change',filtern);wf.addEventListener('change',rechnen);
 document.addEventListener('karten-code',e=>{if(e.detail&&!geschenkt)$('[data-k=aufgaben]',f).checked=true;geschenkt=e.detail;rechnen()});
 f.addEventListener('reset',()=>setTimeout(()=>{geschenkt=false;filtern()}));
 const o=[...an.options].find(o=>o.dataset.k===q.get('anlass'));if(o)o.selected=true;
 const w=$$('[name=welt]',f).find(i=>i.dataset.k===q.get('welt'));if(w){w.checked=true;const a=w.closest('.kachel').dataset.a.split(' ');if(!o&&!a.includes(art()))[...an.options].find(x=>x.dataset.k===a[0]).selected=true}
 if(P[q.get('paket')])$(`[name=paket][data-k=${q.get('paket')}]`,f).checked=true;
 (q.get('extras')||'').split(',').forEach(k=>{if(X[k])$(`[name=highlights][data-k=${k}]`,f).checked=true});
 const m=[q.get('text')&&'Name auf Bildschirm und Druck: '+q.get('text').slice(0,40),q.get('gaeste')&&'Gäste: '+q.get('gaeste').slice(0,20)].filter(Boolean);if(m.length)f.elements.msg.value=m.join('\n');
 filtern();
 // Am Handy läuft das Formular in vier kurzen Schritten, am großen Bildschirm steht alles auf einmal da (regelt das CSS)
 const klein=matchMedia('(max-width:859px)'),dat=f.elements.datum,tag=$('.tf-tag',f),weiter=$('.kal [data-zu="2"]',f);
 const stand=()=>{const v=dat.value;weiter.hidden=tag.hidden=!v;f.classList.toggle('mit-tag',!!v);if(v)$('b',tag).textContent=new Date(v+'T12:00').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
 const zu=(n,merken=true)=>{stand();f.dataset.schritt=n;$$('.fort li',f).forEach((l,i)=>{l.classList.toggle('an',i<n);i===n-1?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current')});if(!klein.matches||!merken)return;history.pushState({schritt:n},'');scrollTo({top:f.getBoundingClientRect().top+scrollY-76,behavior:ruhig?'auto':'smooth'})};
 f.addEventListener('click',e=>{const b=e.target.closest('[data-zu]');if(b){const n=+b.dataset.zu;if(n===3&&f.dataset.schritt==='2'&&!$$('.tf input,.tf select',f).every(i=>i.reportValidity()))return;return zu(n)}});
 // Früh abfangen (true): Der Kalender baut sich beim Antippen neu auf
 f.addEventListener('click',e=>{if(e.isTrusted&&klein.matches&&e.target.closest('.kal-grid button.frei'))setTimeout(()=>zu(2),450)},true);
 dat.addEventListener('change',stand);
 // Fehlt ein Pflichtfeld, erst den passenden Schritt zeigen
 f.addEventListener('invalid',e=>{const n=e.target===dat&&!dat.value?1:e.target.closest('.tf')?2:4;if(klein.matches&&+f.dataset.schritt!==n)zu(n)},true);
 addEventListener('popstate',e=>{if(klein.matches)zu(e.state&&e.state.schritt||1,false)});
 zu(1,false);const dq=q.get('datum');if(dq)addEventListener('load',()=>{if(dat.value)zu(2,false)})}

// Anfrage senden
$$('form.anfrage').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const ok=$('.ok',f),b=e.submitter||$('[type=submit]',f);
 const fd=new FormData(f),d=Object.fromEntries(fd);for(const k of['paket','welt','highlights'])if(fd.getAll(k).length)d[k]=fd.getAll(k).filter(Boolean).join(', ');if(f.dataset.summe)d.gesamt=f.dataset.summe;
 if(!LIVE){ok.textContent='Vorschau: Hier wurde nichts gesendet.';return}
 b.disabled=true;try{const r=await fetch('api/anfrage',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)});
  ok.textContent=r.ok?(d.art==='firma'?'Vielen Dank für Ihre Anfrage!\nIch melde mich innerhalb von 24 Stunden bei Ihnen.':'Danke für eure Anfrage!\n'+(x=>x.aufAnfrage?'Ich prüfe euren Tag und melde mich':(x.vorgemerkt?'Euren Tag halte ich euch frei. ':'')+'Ich melde mich')(await r.json().catch(()=>({})))+' innerhalb von 24 Stunden.'):'Das hat nicht geklappt. Schreib mir bitte an info@photo-beat.de oder per WhatsApp.';if(r.ok){lead(d);const[t0,...t1]=ok.textContent.split('\n');ok.replaceChildren(Object.assign(document.createElement('strong'),{className:'ok-titel',textContent:t0}),t1.join(' '));f.reset();if(f.dataset.schritt){f.classList.add('gesendet');f.scrollIntoView({block:'center'})}}}
 catch(_){ok.textContent='Das hat nicht geklappt. Schreib mir bitte an info@photo-beat.de oder per WhatsApp.'}b.disabled=false}));
})();

// Highlight-Demos
(()=>{const A=window.AUFGABEN||{};const ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-aufgabe]').forEach(box=>{const liste=(A[box.dataset.aufgabe]||[]).concat(box.dataset.aufgabe==='mix'?[...(A.Hochzeit||[]),...(A.Geburtstag||[]),...(A.Kinder||[])]:[]);
 let i=0;const k=box.querySelector('.karte-a'),t=box.querySelector('b'),btn=box.querySelector('button');
 const neu=()=>{if(!liste.length)return;i=(i+1+Math.floor(Math.random()*(liste.length-1)))%liste.length;if(ruhig){t.textContent=liste[i];return}k.classList.add('dreh');setTimeout(()=>{t.textContent=liste[i];k.classList.remove('dreh')},250)};
 if(liste.length)t.textContent=liste[0];btn&&btn.addEventListener('click',neu)});
document.querySelectorAll('[data-gaestebuch]').forEach(box=>{const p=box.querySelector('p'),txt=p.dataset.text;p.textContent=ruhig?txt:'';if(ruhig)return;
 const los=()=>{let n=0;const t=setInterval(()=>{p.textContent=txt.slice(0,++n);if(n>=txt.length)clearInterval(t)},45)};
 if('IntersectionObserver'in window){const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){los();io.disconnect()}},{threshold:.5});io.observe(box)}else los()});
})();

// Firmenseite: eigene Marke ausprobieren (alles bleibt im Browser)
(()=>{const box=document.querySelector('[data-marke]');if(!box)return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const bilder=$$('.bk-live',box).map(window.BOX.live),rueck=window.BOX.live($('[data-rueck] .bk-live')),held=window.BOX.live($('.szene-firma .bk-live')),s={w:'messe',r:'mix',farbe:'#2563eb',logo:null};let da=false,warte,hw;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hell=h=>{const[r,g,b]=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const lesbar=h=>{let n=0;while(1.05/(hell(h)+.05)<3.6&&n++<30)h='#'+rgb(h).map(v=>Math.round(v*.93).toString(16).padStart(2,'0')).join('');return h};
const zeig=()=>{const t=$('[name=markenname]',box).value.trim(),f=lesbar(s.farbe);
 document.documentElement.style.setProperty('--fb',f);$$('[data-markentext]').forEach(x=>x.textContent=t||'Ihr Logo');
 $$('.farben button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===s.farbe));$$('.farben input').forEach(i=>i.value=s.farbe);
 clearTimeout(hw);hw=setTimeout(()=>held('messe',{name:t||'Muster GmbH',date:'Messe Chemnitz 2027',farbe:f,logo:s.logo}),100);
 if(!da)return;clearTimeout(warte);warte=setTimeout(()=>{const P=window.BOX.PROBE[s.w];const J=+$('[name=jahre]',box).value||P[2]||null;$('[data-jahre]',box).hidden=s.w!=='jubilaeum';
  const g={name:(s.w==='magazin'?t.toUpperCase():t)||P[0],date:P[1]||'12.06.2027',farbe:f,logo:s.logo};bilder.forEach(z=>z(s.w,{...g,age:J}));if(rueck)rueck('display',{...g,name:t||'Muster GmbH',screen:s.r})},100)};
$$('.farben').forEach(g=>{g.addEventListener('click',e=>{const b=e.target.closest('button');if(b){s.farbe=b.dataset.f;zeig()}});$('input',g).addEventListener('input',e=>{s.farbe=e.target.value;zeig()})});
$('[name=markenname]',box).addEventListener('input',zeig);$('[name=jahre]',box).addEventListener('input',zeig);
$('.wb-stufen',box).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;s.w=b.dataset.w;$$('.wb-stufen button',box).forEach(x=>x.setAttribute('aria-pressed',x===b));zeig()});
$('[data-rueck] .wb-stufen').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;s.r=b.dataset.s;$$('[data-rueck] .wb-stufen button').forEach(x=>x.setAttribute('aria-pressed',x===b));zeig()});
// Handy-Beispiel: es wird nichts gespeichert oder gesendet
const tel=$('[data-telefon]');tel.addEventListener('click',e=>{const h=e.target.closest('.t-haken');if(h)return h.setAttribute('aria-checked',h.getAttribute('aria-checked')!=='true');
 if(e.target.closest('.t-knopf')){const t=$$('.t-seite',tel);t.forEach(x=>x.hidden=!x.hidden)}});
const datei=$('[type=file]',box),ohne=$('[data-ohne]',box);
datei.addEventListener('change',()=>{const d=datei.files[0];if(!d||!/^image\//.test(d.type))return;if(s.logo)URL.revokeObjectURL(s.logo);s.logo=URL.createObjectURL(d);ohne.hidden=false;zeig()});
ohne.addEventListener('click',()=>{URL.revokeObjectURL(s.logo);s.logo=null;datei.value='';ohne.hidden=true;$$('[data-marke] iframe,[data-rueck] iframe').forEach(f=>f.contentDocument.querySelectorAll('[data-logo]').forEach(x=>{x.textContent='IHR LOGO';x.style.background='';x.style.border='';x.style.padding=''}));zeig()});
zeig();
new IntersectionObserver((e,io)=>{if(e.some(x=>x.isIntersecting)){da=true;io.disconnect();zeig()}},{rootMargin:'300px'}).observe(box);
})();

// Fotowand: Reihen wandern beim Scrollen gegenläufig
(()=>{const w=document.querySelector('.wand');if(!w||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const r=[...w.querySelectorAll('.wand-reihe')];let an=false;const z=()=>{an=false;r.forEach(x=>x.style.setProperty('--zug',(scrollY*.35*x.dataset.zug).toFixed(1)+'px'))};
addEventListener('scroll',()=>{if(!an){an=true;requestAnimationFrame(z)}},{passive:true});z()})();

// KI-Stile umschalten: vorher und nachher mit erfundenen Personen
(()=>{const N={trickfilm:'Trickfilm','trickfilm-erw':'Trickfilm',schloss:'Märchenschloss',eis:'Eiswelt',unterwasser:'Unterwasser',savanne:'Savanne',sternenflug:'Sternenflug',comicheld:'Comic-Helden',western:'Wild West',astronaut:'Astronauten',oel:'Ölgemälde',figur:'Actionfigur',aquarell:'Aquarell',stummfilm:'Stummfilm',titelbild:'Titelbild'},F=['trickfilm','schloss','eis','unterwasser','savanne','sternenflug','astronaut'];
document.querySelectorAll('.ki-wahl').forEach(b=>{const L=b.dataset.ki.split(','),v=b.querySelector('.kw-vor'),n=b.querySelector('.kw-nach'),k=b.querySelector('.kw-knoepfe');
 k.innerHTML=L.map(x=>`<button type="button" data-s="${x}">${N[x]}</button>`).join('');
 const z=x=>{v.src='live/'+(F.includes(x)?'fam':'erw')+'.webp';n.src='live/ki/'+x+'.webp';n.alt='Dasselbe Foto im Stil '+N[x];k.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e.dataset.s===x))};
 k.addEventListener('click',e=>{const t=e.target.closest('button');if(t)z(t.dataset.s)});z(L[0])})})();

// Über mich: Porträt als Druck in verschiedenen Motto-Welten. Wechselt dreimal von selbst, danach nur noch auf Tippen
{const k=document.querySelector('[data-ich]');if(k){const b=[...document.querySelectorAll('.ich-druck img')],m=document.querySelector('.ich-motto'),still=matchMedia('(prefers-reduced-motion: reduce)').matches,bl=document.querySelector('.blitz');let i=0,uhr,n=0;
 const weiter=async blitz=>{const v=b[i],d=b[i=(i+1)%b.length];d.loading='eager';try{await d.decode()}catch(e){}b.forEach(x=>x.classList.remove('da','alt'));v.classList.add('alt');d.style.setProperty('--w',[2,-1.5,1.2,-2.4][i%4]+'deg');d.classList.add('da');m.textContent='Motto: '+d.dataset.n;b[(i+1)%b.length].loading='eager';
  if(blitz&&!still&&bl){bl.classList.remove('los');void bl.offsetWidth;bl.classList.add('los')}};
 let laeuft=false;const los=async()=>{clearInterval(uhr);if(laeuft)return;laeuft=true;await weiter(true);laeuft=false};k.onclick=los;document.querySelector('.ich-druck').onclick=los;
 if(!still)uhr=setInterval(()=>{if(document.hidden)return;weiter(false);if(++n>2)clearInterval(uhr)},3200)}}

// Geschichte: Herzschlag-Linie zeichnen. An jeder Station schlägt sie einmal aus und läuft mit dem Scrollen mit
{const w=document.querySelector('.puls-weg');if(w){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),a=document.createElementNS(ns,'path'),b=document.createElementNS(ns,'path');b.setAttribute('class','an');svg.setAttribute('aria-hidden','true');svg.append(a,b);w.prepend(svg);const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let L=0,o=0,H=0;
 const punkt=()=>{const r=w.getBoundingClientRect(),breit=innerWidth>=860,x=breit?r.width/2:20,k=breit?1:.42;H=r.height;let d=`M${x} 0`;w.querySelectorAll('.jahr').forEach(j=>{const q=j.getBoundingClientRect(),y=q.top-r.top+q.height/2;d+=`V${y-46*k}l${14*k} ${12*k}l${-14*k} ${10*k}l${-22*k} ${8*k}l${74*k} ${14*k}l${-92*k} ${16*k}l${40*k} ${10*k}V${y+46*k}`});d+=`V${H}`;a.setAttribute('d',d);b.setAttribute('d',d);L=b.getTotalLength();b.style.strokeDasharray=L;lauf()};
 const lauf=()=>{const r=w.getBoundingClientRect(),t=still?1:Math.min(1,Math.max(0,(innerHeight*.62-r.top)/r.height));b.style.strokeDashoffset=L*(1-t)};
 addEventListener('scroll',()=>{if(!o){o=1;requestAnimationFrame(()=>{o=0;lauf()})}},{passive:true});new ResizeObserver(punkt).observe(w);document.fonts.ready.then(punkt)}}
