/* Photo Beat: Spamschutz-Aufgabe fürs Formular und Großansicht der Alben */
(()=>{
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
document.querySelectorAll('form[data-aufgabe]').forEach(f=>{let lauf,fertig=false;f.elements.seite.value=location.pathname;
 const loesen=()=>lauf||(lauf=(async()=>{const t=await(await fetch(f.dataset.endpoint,{cache:'no-store'})).json();for(let n=0;n<=t.maxnumber;n++)if(await hash(t.salt+n)===t.challenge){for(const[k,v]of Object.entries({salt:t.salt,challenge:t.challenge,signature:t.signature,number:n}))f.elements['pow_'+k].value=v;fertig=true;return}})().catch(()=>{lauf=null}));
 f.addEventListener('focusin',loesen,{once:true});
 // Läuft vor der Prüfung in system.js: erst die Aufgabe lösen, dann abschicken
 document.addEventListener('submit',async e=>{if(e.target!==f||fertig)return;e.preventDefault();e.stopImmediatePropagation();await loesen();fertig=true;f.requestSubmit()},true);
 new MutationObserver(()=>{if(/angekommen|nicht geklappt/.test(f.querySelector('[data-form-status]').textContent)){fertig=false;lauf=null}}).observe(f.querySelector('[data-form-status]'),{childList:true,characterData:true,subtree:true})});
const links=[...document.querySelectorAll('[data-lb]')];if(links.length){
 const k=document.createElement('div');k.className='lichtkasten';k.hidden=true;k.setAttribute('role','dialog');k.setAttribute('aria-modal','true');k.setAttribute('aria-label','Großansicht');
 k.innerHTML='<button class="lk-zu" aria-label="Schließen">×</button><button class="lk-vor" aria-label="Vorheriges Bild">‹</button><img alt=""><button class="lk-nach" aria-label="Nächstes Bild">›</button>';document.body.append(k);
 const b=k.querySelector('img'),[zu,vor,nach]=k.querySelectorAll('button');let i=0,von,x0;
 const geh=n=>{i=(n+links.length)%links.length;b.src=links[i].href;b.alt=links[i].querySelector('img').alt;new Image().src=links[(i+1)%links.length].href};
 const schliessen=()=>{k.hidden=true;b.removeAttribute('src');document.documentElement.style.overflow='';von&&von.focus()};
 links.forEach((a,n)=>a.addEventListener('click',e=>{e.preventDefault();von=a;k.hidden=false;document.documentElement.style.overflow='hidden';geh(n);zu.focus()}));
 zu.onclick=schliessen;vor.onclick=()=>geh(i-1);nach.onclick=()=>geh(i+1);k.onclick=e=>{if(e.target===k)schliessen()};
 k.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});k.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)geh(i+(d<0?1:-1))});
 addEventListener('keydown',e=>{if(k.hidden)return;if(e.key==='Escape')schliessen();if(e.key==='ArrowLeft')geh(i-1);if(e.key==='ArrowRight')geh(i+1);if(e.key==='Tab'){const r=[zu,vor,nach],n=r.indexOf(document.activeElement);e.preventDefault();r[(n+(e.shiftKey?2:1))%3].focus()}})}
})();
