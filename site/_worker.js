// Photo Beat Galerie – Cloudflare Pages (Advanced Mode, _worker.js)
// Bindung im Pages-Projekt: R2-Bucket "photobeat-galerie" als Variable BUCKET.
//
// Ablage im Bucket (legt galerie.py auf der Box an):
//   events/<event>/_config.json        {"title":"…","date":"…","password":"…",
//                                       "design":{"farbe":"#c79a5b","logo":"logo.png","hell":true,
//                                                 "text":"Begrüßung","links":[{"text":"…","url":"https://…"}]}}
//   events/<event>/branding/logo.<ext> eigenes Logo des Kunden (optional)
//   events/<event>/fotos/<datei>.jpg   Originale aus Breeze
//   events/<event>/ki/<datei>.jpg      KI-Bilder (gleicher Dateiname wie das Original)
//   events/<event>/thumbs/<fotos|ki>/<datei>.jpg   kleine Vorschaubilder
//   events/<event>/alle-fotos.zip      ZIP mit allen Bildern (nach dem Event)
//
// Adressen:
//   /                    Startseite
//   /e/<event>           Gesamtgalerie (Passwort, falls gesetzt)
//   /live/<event>        Diashow für den zweiten Monitor (gleiches Passwort)
//   /f/<event>/<datei>   Einzelfoto für den QR-Code direkt nach der Aufnahme (ohne Passwort)
//   /gb/<event>          Gästebuch fürs Paar: lebendig abspielen + PDF (gleiches Passwort wie die Galerie)
//   events/<event>/gaestebuch/<foto>.json + <foto>.seite.jpg   Grüße vom hinteren Touchscreen (lädt gaestebuch.py hoch)
//   /api/e/<event>       Bildliste als JSON (für Galerie und Diashow)
//   /img/<key>           Bild aus dem Bucket
//   /b/<datei>           fester QR-Code für Breeze: sucht das Foto im aktiven Event
//   /admin               Verwaltung (geschützt mit Cloudflare Access)
//   _aktiv.json          {"event":"…"} welches Event gerade an der Box läuft

const TURK = "#2AAFB5";
const MAXAGE = 7776000; // 90 Tage

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = decodeURIComponent(url.pathname);
    try {
      if (BOX_HOSTS.includes(url.hostname)) return Response.redirect("https://www.photo-beat.de/photobeatbox/", 302);
      if (url.hostname === "photo-beat.de") return Response.redirect("https://www.photo-beat.de" + url.pathname + url.search, 301);
      if (url.hostname === "www.photo-beat.de") return boxSeite(req, env, p, false);
      if (p === "/foto-vorschau" || p.startsWith("/foto-vorschau/")) return Response.redirect(url.origin + "/box-vorschau/", 302);
      if (p === "/box-vorschau") return Response.redirect(url.origin + "/box-vorschau/", 301);
      if (p.startsWith("/box-vorschau/")) {
        if (!vorschauOk(req, env)) return new Response("Passwort nötig", { status: 401, headers: { "www-authenticate": 'Basic realm="Photo Beat Box Vorschau", charset="UTF-8"' } });
        return boxSeite(req, env, p.slice(13), true);
      }
      if (p === "/" || p === "") return html(home());
      if (p === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "content-type": "text/plain" } });
      if (p.startsWith("/assets/")) return env.ASSETS.fetch(req);
      if (p.startsWith("/img/")) return img(env, p.slice(5), url);
      let m;
      if (p === "/admin" || p === "/admin/" || p.startsWith("/admin/") || p.startsWith("/api/admin/")) return admin(req, env, p);
      if ((m = p.match(/^\/b\/([^/]+)$/))) return breeze(env, m[1]);
      if ((m = p.match(/^\/api\/druck\/([a-z0-9-]+)\/(fotos|ki)\/([^/]+)$/)) && req.method === "POST") return druckGast(req, env, m[1], m[2], m[3]);
      if ((m = p.match(/^\/api\/druckstatus\/([a-z0-9-]+)$/))) return druckStatus(env, m[1]);
      if ((m = p.match(/^\/api\/hatki\/([a-z0-9-]+)\/([^/]+)$/))) {
        const f = decodeURIComponent(m[2]);
        const [k, w] = await Promise.all([env.BUCKET.head(`events/${m[1]}/ki/${f}`), env.BUCKET.head(`events/${m[1]}/kiwarten/${f}`)]);
        return J({ ki: !!k, warten: !!w });
      }
      if ((m = p.match(/^\/e\/([a-z0-9-]+)\/?$/))) return gallery(req, env, m[1]);
      if ((m = p.match(/^\/gb\/([a-z0-9-]+)\/?$/))) return gaestebuchSeite(req, env, m[1], false);
      if ((m = p.match(/^\/live\/([a-z0-9-]+)\/?$/))) return live(req, env, m[1]);
      if ((m = p.match(/^\/api\/e\/([a-z0-9-]+)$/))) return api(req, env, m[1]);
      if ((m = p.match(/^\/f\/([a-z0-9-]+)\/([^/]+)$/))) return single(req, env, m[1], m[2], url.searchParams.get("m"));
      if ((m = p.match(/^\/api\/fotomail\/([a-z0-9-]+)\/([^/]+)$/)) && req.method === "POST") return fotoMailApi(req, env, m[1], m[2]);
      if ((m = p.match(/^\/ja\/([a-z0-9-]+)\/([a-f0-9-]{20,80})$/))) return fotoMailJa(req, env, m[1], m[2]);
      return html(page("Nicht gefunden", `<p class="muted">Diese Seite gibt es nicht.</p>`), 404);
    } catch (e) {
      return html(page("Fehler", `<p class="muted">Da ist etwas schiefgelaufen. Bitte später noch einmal versuchen.</p>`), 500);
    }
  },
};

// ---------- Daten ----------

async function config(env, ev) {
  const o = await env.BUCKET.get(`events/${ev}/_config.json`);
  if (!o) return null;
  try { return JSON.parse(await o.text()); } catch { return {}; }
}

// Design pro Event aus _config.json (alles optional, ohne Angaben: Photo-Beat-Design)
function brand(cfg, ev) {
  const d = (cfg && cfg.design) || {};
  const farbe = /^#[0-9a-fA-F]{6}$/.test(d.farbe || "") ? d.farbe : TURK;
  const r = parseInt(farbe.slice(1, 3), 16), g = parseInt(farbe.slice(3, 5), 16), b = parseInt(farbe.slice(5, 7), 16);
  const auf = (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#111" : "#fff";
  const logo = d.logo && ev && /^[\w.-]+$/.test(d.logo) ? `/img/${encodeURIComponent(`events/${ev}/branding/${d.logo}`)}` : "";
  const links = Array.isArray(d.links) ? d.links.filter((l) => l && /^https:\/\//.test(l.url || "")).slice(0, 6) : [];
  return { farbe, auf, logo, hell: d.hell === true, text: d.text || "", links };
}
const PB_DESIGN = brand(null);

async function listAll(env, prefix) {
  const out = [];
  let cursor;
  do {
    const r = await env.BUCKET.list({ prefix, cursor, limit: 1000 });
    out.push(...r.objects);
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  return out;
}

async function items(env, ev) {
  const [fotos, ki, thumbs, zip] = await Promise.all([
    listAll(env, `events/${ev}/fotos/`),
    listAll(env, `events/${ev}/ki/`),
    listAll(env, `events/${ev}/thumbs/`),
    env.BUCKET.head(`events/${ev}/alle-fotos.zip`),
  ]);
  const th = new Set(thumbs.map((o) => o.key));
  const map = (list, sub) =>
    list
      .map((o) => {
        const name = o.key.split("/").pop();
        const t = `events/${ev}/thumbs/${sub}/${name}`;
        return { name, sub, full: "/img/" + encodeURIComponent(o.key), thumb: "/img/" + encodeURIComponent(th.has(t) ? t : o.key), t: +new Date(o.uploaded) };
      })
      .sort((a, b) => b.t - a.t);
  return { fotos: map(fotos, "fotos"), ki: map(ki, "ki"), zip: zip ? { size: zip.size } : null };
}

// ---------- Passwort ----------

async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// Gibt null zurück, wenn der Zugang passt, sonst eine Antwort (Login-Seite oder Weiterleitung).
async function guard(req, ev, cfg, back) {
  if (!cfg.password) return null;
  const want = await sha(ev + ":" + cfg.password);
  const c = (req.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(`pb_${ev}=`));
  if (c && c.split("=")[1] === want) return null;
  if (req.method === "POST") {
    const f = await req.formData();
    if ((f.get("pw") || "") === cfg.password)
      return new Response(null, { status: 303, headers: { location: back, "set-cookie": `pb_${ev}=${want}; Path=/; Max-Age=${MAXAGE}; HttpOnly; Secure; SameSite=Lax` } });
    return html(login(esc(cfg.title || "Galerie"), true, brand(cfg, ev)), 401);
  }
  return html(login(esc(cfg.title || "Galerie"), false, brand(cfg, ev)), 401);
}

// ---------- Seiten ----------

async function gallery(req, env, ev) {
  const cfg = await config(env, ev);
  if (!cfg) return gone();
  const g = await guard(req, ev, cfg, `/e/${ev}`);
  if (g) return g;
  if (!cfg.password && fotoMailCfg(cfg).art === "vorher") return html(page(esc(cfg.title || "Galerie"), `<p class="muted">Dein Foto findest du über den QR-Code an der Fotobox.</p>`, brand(cfg, ev)));
  const d = await items(env, ev);
  const link = new URL(req.url).origin + `/e/${ev}`;
  const grid = (list, start) =>
    list.length
      ? `<div class="grid">${list.map((i, n) => `<a href="/f/${ev}/${encodeURIComponent(i.name)}${i.sub === "ki" ? "?ki=1" : ""}" data-i="${start + n}"><img loading="lazy" src="${i.thumb}" alt=""></a>`).join("")}</div>`
      : `<p class="muted">Noch keine Bilder.</p>`;
  const all = [...d.fotos, ...d.ki];
  const mb = d.zip ? Math.round(d.zip.size / 1048576) : 0;

  const B = brand(cfg, ev);
  return html(page(esc(cfg.title || "Fotobox-Galerie"), `
    <p class="muted">${esc(cfg.date || "")}${cfg.date ? " · " : ""}${d.fotos.length} Fotos${d.ki.length ? ` · ${d.ki.length} KI-Bilder` : ""}</p>
    ${d.zip ? `<p><a class="btn" href="/img/${encodeURIComponent(`events/${ev}/alle-fotos.zip`)}?dl=1">Alle Bilder herunterladen (ZIP, ${mb} MB)</a></p>` : ""}
    ${(cfg.gaestebuch || {}).an ? `<p><a class="btn ghost" href="/gb/${ev}">✍️ Unser Gästebuch ansehen</a></p>` : ""}
    <h2>Fotos</h2>${grid(d.fotos, 0)}
    ${d.ki.length ? `<h2>KI-Bilder</h2>${grid(d.ki, d.fotos.length)}` : ""}
    <details class="qr"><summary>QR-Code zu dieser Galerie</summary><div id="qr"></div><p class="muted small">${esc(link)}</p></details>
    <p class="muted small">Die Galerie ist 90 Tage online. Lade dir deine Lieblingsbilder rechtzeitig herunter.</p>
    <div id="lb" hidden><button class="x" aria-label="Schließen">×</button><button class="nav prev" aria-label="Vorheriges Bild">‹</button><img alt=""><button class="nav next" aria-label="Nächstes Bild">›</button><a class="btn dl" download>Bild speichern</a></div>
    <script>window.PB=${JSON.stringify(all.map((i) => i.full))};</script>
    <script>${LIGHTBOX}</script>
    <script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
    <script>try{const q=qrcode(0,'M');q.addData(${JSON.stringify(link)});q.make();document.getElementById('qr').innerHTML=q.createSvgTag({cellSize:6,margin:2});}catch(e){}</script>`, B));
}

async function live(req, env, ev) {
  const cfg = await config(env, ev);
  if (!cfg) return gone();
  const g = await guard(req, ev, cfg, `/live/${ev}`);
  if (g) return g;
  const link = new URL(req.url).origin + `/e/${ev}`;
  const B = brand(cfg, ev);
  return html(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(cfg.title || "Live")} · Photo Beat</title><style>
html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:system-ui,sans-serif;color:#fff;cursor:none}
.s{position:absolute;inset:0;background:#000 center/contain no-repeat;opacity:0;transition:opacity 1.2s}.s.on{opacity:1}
.bar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;justify-content:space-between;padding:2vh 2.5vw;background:linear-gradient(transparent,rgba(0,0,0,.75))}
.t img{display:block;height:7vh;max-width:30vw;object-fit:contain;object-position:left;margin-bottom:.8vh}.t span{font-size:3.2vh}.by{font-size:1.4vh;color:#bbb;margin-top:.6vh}
#qr{background:#fff;padding:1vh;border-radius:1vh;line-height:0}#qr svg{width:15vh;height:15vh}
.qrt{font-size:1.6vh;text-align:center;margin-top:.6vh;color:#ddd}.new{position:absolute;top:2.5vh;left:2.5vw;background:${B.farbe};color:${B.auf};font-weight:800;padding:.8vh 1.6vh;border-radius:3vh;font-size:2vh;opacity:0;transition:opacity .5s}.new.on{opacity:1}
.empty{position:absolute;inset:0;display:grid;place-items:center;font-size:3vh;color:#888}
</style></head><body>
<div class="s" id="a"></div><div class="s" id="b"></div><div class="empty" id="empty">Die ersten Bilder erscheinen gleich hier …</div>
<div class="new" id="new">Neu!</div>
<div class="bar"><div class="t"><img src="${B.logo || "/assets/photobeat-logo.webp"}" alt=""><span>${esc(cfg.title || "")}</span>${B.logo ? `<div class="by">Fotobox von Photo Beat · photo-beat.de</div>` : ""}</div><div><div id="qr"></div><div class="qrt">Alle Bilder aufs Handy</div></div></div>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
<script>
try{const q=qrcode(0,'M');q.addData(${JSON.stringify(link)});q.make();document.getElementById('qr').innerHTML=q.createSvgTag({cellSize:4,margin:1});}catch(e){}
const KI=${JSON.stringify(cfg.live_nur_ki === true)};
let list=[],seen=new Set(),queue=[],i=0,cur='a',first=true;
async function load(){try{const r=await fetch('/api/e/${ev}',{cache:'no-store'});if(!r.ok)return;const d=await r.json();
 const all=(KI?d.ki:[...d.ki,...d.fotos]).sort((x,y)=>y.t-x.t);
 all.forEach(x=>{if(!seen.has(x.full)){seen.add(x.full);if(!first)queue.push(x.full)}});list=all.map(x=>x.full);first=false;
 document.getElementById('empty').style.display=list.length?'none':'grid';}catch(e){}}
function show(src,isNew){const nx=cur==='a'?'b':'a',el=document.getElementById(nx),im=new Image();im.onload=()=>{el.style.backgroundImage='url("'+src+'")';el.classList.add('on');document.getElementById(cur).classList.remove('on');cur=nx;document.getElementById('new').classList.toggle('on',!!isNew)};im.src=src}
function tick(){if(queue.length){show(queue.shift(),true);return}if(!list.length)return;i=(i+1)%Math.min(list.length,60);show(list[i],false)}
load().then(()=>{if(list.length)show(list[0])});setInterval(load,5000);setInterval(tick,7000);
</script></body></html>`);
}

async function api(req, env, ev) {
  const cfg = await config(env, ev);
  if (!cfg) return new Response("{}", { status: 404, headers: { "content-type": "application/json" } });
  if (cfg.password) {
    const want = await sha(ev + ":" + cfg.password);
    const c = (req.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(`pb_${ev}=`));
    if (!(c && c.split("=")[1] === want)) return new Response("{}", { status: 401, headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify(await items(env, ev)), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

async function single(req, env, ev, file, mailId) {
  const cfg = await config(env, ev);
  if (!cfg) return gone();
  const FM = fotoMailCfg(cfg);
  const fotoKey = `events/${ev}/fotos/${file}`, kiKey = `events/${ev}/ki/${file}`;
  const hasFoto = !!(await env.BUCKET.head(fotoKey)), hasKi = !!(await env.BUCKET.head(kiKey));
  const B = brand(cfg, ev);
  if (!hasFoto && !hasKi) {
    return html(page("Gleich da …", `<p class="muted">Dein Bild wird gerade noch fertig gemacht. Diese Seite lädt sich automatisch neu.</p><script>setTimeout(()=>location.reload(),5000)</script>`, B));
  }
  // E-Mail vor dem Download: offen mit Cookie oder über den Link aus der E-Mail
  let offen = FM.art !== "vorher" || hatCookie(req, `pbm_${ev}`), cookie = "";
  if (!offen && mailId && /^[a-f0-9-]{20,80}$/.test(mailId) && (await env.BUCKET.head(`kontakte/${ev}/${mailId}.json`))) { offen = true; cookie = fotoMailCookie(ev); }
  if (!offen) {
    const sub = hasKi ? "ki" : "fotos", tk = `events/${ev}/thumbs/${sub}/${file}`;
    const klein = (await env.BUCKET.head(tk)) ? tk : hasKi ? kiKey : fotoKey;
    return html(page(esc(cfg.title || "Dein Foto"), `<figure class="bild fm-zu"><img class="big" src="/img/${encodeURIComponent(klein)}" alt="Dein Foto, noch unscharf"></figure>${fotoMailForm(env, FM, ev, file)}`, B));
  }
  // KI-Hinweis: wenn das Event KI-Bilder hat oder die Box dieses eine Foto als "KI kommt noch" angekündigt hat
  const angekuendigt = !hasKi && !!(await env.BUCKET.head(`events/${ev}/kiwarten/${file}`));
  const kiAn = cfg.ki === true || hasKi || angekuendigt;
  const block = async (key, sub, label) => {
    const src = `/img/${encodeURIComponent(key)}`;
    return `<figure class="bild"><img class="big" src="${src}" alt="${label}">
      <p class="row"><a class="btn" href="${src}?dl=1" download>${label} speichern</a></p>
      ${await druckKnopf(env, cfg, ev, sub, file)}</figure>`;
  };
  let oben = "", unten = "";
  if (hasKi) {
    oben = await block(kiKey, "ki", "KI-Bild");
    if (hasFoto) unten = `<p><button class="btn ghost" type="button" id="orig">Original-Foto laden</button></p><div id="origbox" hidden>${await block(fotoKey, "fotos", "Original")}</div>
      <script>document.getElementById('orig').onclick=function(){document.getElementById('origbox').hidden=false;this.remove();document.getElementById('origbox').scrollIntoView({behavior:'smooth'})}</script>`;
  } else {
    if (kiAn) oben = `<div class="kiwait" id="kiwait"><b>Dein KI-Bild wird gerade erstellt ✨</b><span class="muted small">Das dauert etwa 1 Minute. Es erscheint hier automatisch, du musst nichts tun und kannst die Seite einfach offen lassen.${hasFoto ? " Darunter siehst du schon dein normales Foto." : ""}</span></div>
      <script>(()=>{let k=0;const A=${angekuendigt ? "true" : "false"};const box=()=>document.getElementById('kiwait');const t=setInterval(async()=>{k++;try{const r=await fetch('/api/hatki/${ev}/${encodeURIComponent(file)}',{cache:'no-store'});const j=await r.json();if(j.ki){clearInterval(t);location.reload();return}
      if(A&&!j.warten){clearInterval(t);box().innerHTML='<b>Das KI-Bild hat diesmal leider nicht geklappt.</b><span class="muted small">Dein normales Foto ist aber da.</span>';return}}catch(e){}
      if(k>60){clearInterval(t);box().innerHTML='<b>Das KI-Bild dauert länger als gedacht.</b><span class="muted small">Schau später noch mal über diesen Link vorbei.</span>'}},4000)})();</script>`;
    unten = await block(fotoKey, "fotos", "Foto");
  }
  const seite = html(page(esc(cfg.title || "Dein Foto"), `${oben}${unten}${FM.art === "wunsch" && mailAnGaeste(env) ? fotoMailForm(env, FM, ev, file) : ""}
    ${(cfg.gaestebuch || {}).an && fotoNr(file) != null ? `<p class="muted small">Foto-Nr. ${fotoNr(file)} – damit findest du dein Bild auch im Gästebuch an der Box.</p>` : ""}
    <p class="muted small">Auf dem Handy kannst du ein Bild auch lange gedrückt halten und „Bild sichern“ wählen.</p>
    ${FM.art === "vorher" ? "" : `<p><a class="btn ghost" href="/e/${ev}">Zur ganzen Galerie</a></p>`}`, B));
  if (cookie) seite.headers.set("set-cookie", cookie);
  return seite;
}

async function img(env, key, url) {
  if (!key.startsWith("events/") || key.endsWith("_config.json")) return new Response("Nicht erlaubt", { status: 403 });
  const o = await env.BUCKET.get(key);
  if (!o) return new Response("Nicht gefunden", { status: 404 });
  const h = new Headers();
  o.writeHttpMetadata(h);
  h.set("cache-control", "public, max-age=86400");
  if (url.searchParams.get("dl")) h.set("content-disposition", `attachment; filename="${key.split("/").pop()}"`);
  return new Response(o.body, { headers: h });
}

// ---------- Bausteine ----------

const LIGHTBOX = `(()=>{const lb=document.getElementById('lb');if(!lb)return;const im=lb.querySelector('img'),dl=lb.querySelector('.dl');let i=0,x0=null;
function open(n){i=(n+PB.length)%PB.length;im.src=PB[i];dl.href=PB[i]+'?dl=1';lb.hidden=false;document.body.style.overflow='hidden'}
function close(){lb.hidden=true;document.body.style.overflow=''}
document.querySelectorAll('.grid a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open(+a.dataset.i)}));
lb.querySelector('.x').onclick=close;lb.querySelector('.prev').onclick=()=>open(i-1);lb.querySelector('.next').onclick=()=>open(i+1);
lb.addEventListener('click',e=>{if(e.target===lb)close()});
addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')close();if(e.key==='ArrowRight')open(i+1);if(e.key==='ArrowLeft')open(i-1)});
lb.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
lb.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50)open(i+(dx<0?1:-1));x0=null});})();`;

// Alte Adresse der Datenschutzerklärung. Nach dem Umzug leitet boxSeite sie auf /datenschutz weiter
const dsLink = () => "https://www.photo-beat.de/datenschutzerklarung/";

function gone() {
  return html(page("Galerie nicht gefunden", `<p class="muted">Diese Galerie gibt es nicht oder sie ist schon abgelaufen. Bilder bleiben 90 Tage online.</p>`), 404);
}

function login(title, wrong, B) {
  return page(title, `
    <form method="post" class="login">
      <p class="muted">Diese Galerie ist mit einem Passwort geschützt.</p>
      <input type="password" name="pw" placeholder="Passwort" autofocus required>
      <button class="btn" type="submit">Öffnen</button>
      ${wrong ? `<p class="err">Das Passwort stimmt nicht.</p>` : ""}
    </form>`, B);
}

function home() {
  return page("Photo Beat Fotobox", `<p class="muted">Hier findest du die Bilder deiner Feier. Scanne einfach den QR-Code an der Fotobox.</p>`);
}

function page(title, body, B = PB_DESIGN) {
  const C = B.farbe, bg = B.hell ? "#f6f5f2" : "#141518", fg = B.hell ? "#1d1e22" : "#f2f2f2", mu = B.hell ? "#6b6d74" : "#a9abb2", card = B.hell ? "#e9e7e2" : "#1e2024";
  const kopf = B.logo
    ? `<img class="kl" src="${B.logo}" alt="Logo">`
    : `<a href="https://www.photo-beat.de" class="pbl"><img src="/assets/photobeat-logo.webp" alt="Photo Beat"></a>`;
  const links = B.links.length ? `<nav class="links">${B.links.map((l) => `<a class="btn ghost" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.text || l.url)}</a>`).join("")}</nav>` : "";
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="${B.hell ? bg : "#141518"}"><title>${title} · Photo Beat</title>
<style>
:root{color-scheme:${B.hell ? "light" : "dark"}}*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:${bg};color:${fg}}
header{padding:14px 20px;border-bottom:3px solid ${C};display:flex;align-items:center;justify-content:center;background:${B.logo ? bg : "#141518"}}
header img{height:56px;max-width:70vw;object-fit:contain;display:block}
main{max-width:1100px;margin:0 auto;padding:20px}h1{font-size:26px;margin:.2em 0}h2{font-size:18px;margin:28px 0 10px;color:${C}}
main a:not(.btn){color:${C}}.hello{font-size:17px;margin:.4em 0 .8em}.links{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px}.links .btn{padding:9px 16px;font-size:14px}
.muted{color:${mu}}.small{font-size:13px}.err{color:#d94a4a}.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.grid img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:6px;display:block;background:${card}}
.fm{max-width:520px;background:${card};border-radius:16px;padding:20px;margin:10px 0 26px}.fm h2{margin:0 0 6px;color:${fg};font-size:21px}.fm form{display:grid;gap:14px;margin-top:14px}.fm input[type=email]{width:100%;padding:14px;border-radius:10px;border:1px solid ${mu};background:${bg};color:${fg};font-size:17px}.fm .ja{display:flex;gap:12px;align-items:flex-start;font-size:15px;line-height:1.4;cursor:pointer}.fm .ja input{width:22px;height:22px;flex:none;margin:0;accent-color:${C}}.fm .hp{position:absolute;left:-9999px}.fm-zu{overflow:hidden;border-radius:10px;max-width:520px}.fm-zu img{filter:blur(16px);transform:scale(1.08);margin:0;width:100%}
img.big{max-width:100%;max-height:75vh;border-radius:10px;display:block;margin:10px 0}figure.bild{margin:0 0 26px}.druck{margin:8px 0}.kiwait{display:grid;gap:6px;padding:22px;border-radius:12px;border:2px dashed ${C};margin:10px 0 22px;text-align:center}
.btn{display:inline-block;background:${C};color:${B.auf};border:0;border-radius:24px;padding:12px 20px;font-weight:700;text-decoration:none;font-size:16px;cursor:pointer}
.btn.ghost{background:transparent;color:${C};border:2px solid ${C}}
.login{max-width:340px}.login input{width:100%;padding:12px;border-radius:10px;border:1px solid ${mu};background:${card};color:${fg};font-size:16px;margin:8px 0 12px}
.qr{margin-top:30px}.qr summary{cursor:pointer;color:${C}}#qr svg{background:#fff;border-radius:8px;margin-top:10px}
#lb{position:fixed;inset:0;background:rgba(0,0,0,.94);display:flex;align-items:center;justify-content:center;z-index:9}#lb[hidden]{display:none}
#lb img{max-width:92vw;max-height:80vh;border-radius:6px}#lb button{position:absolute;background:none;border:0;color:#fff;font-size:44px;cursor:pointer;padding:10px 16px}
#lb .x{top:6px;right:8px}#lb .prev{left:4px}#lb .next{right:4px}#lb .dl{position:absolute;bottom:22px}
footer{padding:30px 20px 26px;text-align:center;background:#141518;color:#a9abb2;margin-top:30px}footer a{color:#a9abb2}
footer .pb{display:inline-flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:#e6e6e6;margin-bottom:14px}footer .pb img{height:40px}
</style></head><body><header>${kopf}</header><main><h1>${title}</h1>${B.text ? `<p class="hello">${esc(B.text)}</p>` : ""}${links}${body}</main>
<footer class="small"><a class="pb" href="https://www.photo-beat.de" target="_blank" rel="noopener"><span>Fotobox &amp; Galerie von</span><img src="/assets/photobeat-logo.webp" alt="Photo Beat"><span>Fotobox für deine Feier buchen ›</span></a><br>
<a href="https://www.photo-beat.de/impressum/">Impressum</a> · <a href="${dsLink()}">Datenschutz</a></footer></body></html>`;
}

function html(s, status = 200) {
  return new Response(s, { status, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------- Breeze-QR: /b/<datei> ----------

async function aktiv(env) {
  const o = await env.BUCKET.get("_aktiv.json");
  if (!o) return "";
  try { return (JSON.parse(await o.text()).event || ""); } catch { return ""; }
}

async function findeFoto(env, ev, base) {
  for (const sub of ["fotos", "ki"]) {
    const r = await env.BUCKET.list({ prefix: `events/${ev}/${sub}/${base}`, limit: 20 });
    const hit = r.objects.find((o) => { const n = o.key.split("/").pop(); return n === base || n.replace(/\.[^.]+$/, "") === base; });
    if (hit) return { name: hit.key.split("/").pop(), ki: sub === "ki" };
  }
  return null;
}

async function breeze(env, file) {
  const base = file.replace(/\.(jpe?g|png|gif|mp4|webp)$/i, "");
  if (!/^[\w.-]+$/.test(base)) return gone();
  const ak = await aktiv(env);
  const order = [ak];
  const evs = await env.BUCKET.list({ prefix: "events/", delimiter: "/" });
  for (const pre of evs.delimitedPrefixes || []) { const e = pre.split("/")[1]; if (e && e !== ak) order.push(e); }
  for (const ev of order.filter(Boolean)) {
    const f = await findeFoto(env, ev, base);
    if (f) return new Response(null, { status: 302, headers: { location: `/f/${ev}/${encodeURIComponent(f.name)}${f.ki ? "?ki=1" : ""}`, "cache-control": "no-store" } });
  }
  const cfg = ak ? await config(env, ak) : null;
  return html(page("Gleich da …", `<p class="muted">Dein Bild wird gerade noch hochgeladen. Diese Seite lädt sich automatisch neu.</p><script>setTimeout(()=>location.reload(),4000)</script>`, brand(cfg, ak)));
}

// ---------- Verwaltung (/admin) ----------
// Schutz: Cloudflare Access vor /admin* und /api/admin*. Zusätzlich prüft der Worker das
// Access-Token (Umgebungsvariablen ACCESS_TEAM und ACCESS_AUD im Pages-Projekt).
// Fehlen die Variablen, bleibt die Verwaltung gesperrt.

let CERTS = null, CERTS_T = 0;
function b64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); }

async function adminUser(req, env) {
  const t = req.headers.get("cf-access-jwt-assertion");
  if (!t || !env.ACCESS_TEAM || !env.ACCESS_AUD) return null;
  const [h, pl, sg] = t.split(".");
  if (!sg) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64u(h)));
    if (!CERTS || Date.now() - CERTS_T > 3600e3) {
      CERTS = await (await fetch(`https://${env.ACCESS_TEAM}.cloudflareaccess.com/cdn-cgi/access/certs`)).json();
      CERTS_T = Date.now();
    }
    const jwk = (CERTS.keys || []).find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sg), new TextEncoder().encode(h + "." + pl));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(b64u(pl)));
    const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
    if (!aud.includes(env.ACCESS_AUD) || (p.exp && p.exp * 1000 < Date.now())) return null;
    if (env.ADMIN_EMAIL && (p.email || "").toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) return null;
    return p.email || "admin";
  } catch { return null; }
}

const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const EVID = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;

async function admin(req, env, p) {
  const user = await adminUser(req, env);
  if (!user) return html(page("Kein Zugang", `<p class="muted">Die Verwaltung ist nur für Photo Beat. Bitte über die Anmeldung von Cloudflare Access öffnen.</p>`), 403);
  if (p.startsWith("/api/admin/")) {
    if (req.method !== "GET" && req.headers.get("x-pb") !== "1") return J({ fehler: "Nicht erlaubt" }, 403);
    return adminApi(req, env, p.slice(11));
  }
  let m;
  if (p === "/admin" || p === "/admin/") return html(await adminListe(env, user));
  if (p === "/admin/neu") return html(adminForm(env, null, "", null, []));
  if (p === "/admin/termine") return html(await adminTermine(env));
  if (p === "/admin/anfragen") return html(await adminAnfragen(env));
  if ((m = p.match(/^\/admin\/kontakte\/([a-z0-9-]+)$/))) return adminKontakte(env, m[1], new URL(req.url).searchParams.get("csv"));
  if ((m = p.match(/^\/admin\/gb\/([a-z0-9-]+)$/))) return gaestebuchSeite(req, env, m[1], true);
  if ((m = p.match(/^\/admin\/e\/([a-z0-9-]+)$/))) {
    const cfg = await config(env, m[1]);
    if (!cfg) return html(page("Nicht gefunden", `<p><a href="/admin">Zur Übersicht</a></p>`), 404);
    const d = await items(env, m[1]);
    return html(adminForm(env, m[1], await aktiv(env), cfg, [...d.fotos, ...d.ki]));
  }
  return html(page("Nicht gefunden", `<p><a href="/admin">Zur Übersicht</a></p>`), 404);
}

async function events(env) {
  const r = await env.BUCKET.list({ prefix: "events/", delimiter: "/" });
  return (r.delimitedPrefixes || []).map((x) => x.split("/")[1]).filter(Boolean);
}

async function adminApi(req, env, rest) {
  let m;
  if (rest === "termine" && req.method === "PUT") {
    // Nur Änderungen übernehmen, damit eine gleichzeitig eingegangene Anfrage nicht verloren geht
    const b = await req.json();
    const weg = new Set(Array.isArray(b.gebuchtWeg) ? b.gebuchtWeg : []);
    await terminAendern(env, (t) => {
      for (const [k, v] of Object.entries(b.wochentage || {})) if (/^[0-6]$/.test(k)) { if (v === "anfrage" || v === "zu") t.wochentage[k] = v; else delete t.wochentage[k]; }
      for (const [k, v] of Object.entries(b.tage || {})) if (TAG.test(k)) { if (STUFEN.includes(v)) t.tage[k] = v; else delete t.tage[k]; }
      t.gebucht = t.gebucht.filter((x) => !weg.has(x));
    });
    return J({ ok: true });
  }
  if ((m = rest.match(/^anfrage\/([A-Za-z0-9._-]+)\/zusagen$/)) && req.method === "POST") {
    const d = await jget(env, `anfragen/${m[1]}`, null), tag = d && anfrageTag(d);
    if (!tag) return J({ fehler: "Kein Datum in der Anfrage" }, 400);
    let belegt = false;
    await terminAendern(env, (t) => {
      if (t.gebucht.includes(tag) || (t.angefragt[tag] && t.angefragt[tag] !== m[1])) { belegt = true; return false; }
      delete t.angefragt[tag]; t.gebucht = [...t.gebucht, tag].sort();
    });
    if (belegt) return J({ fehler: "Der Tag ist schon gebucht oder von jemand anderem angefragt" }, 409);
    await jput(env, `anfragen/${m[1]}`, { ...d, status: "zugesagt" });
    return J({ ok: true });
  }
  if ((m = rest.match(/^anfrage\/([A-Za-z0-9._-]+)$/)) && req.method === "DELETE") {
    await env.BUCKET.delete(`anfragen/${m[1]}`);
    // War der Tag nur vorgemerkt, ist er wieder frei. Gebuchte Tage bleiben gebucht
    await terminAendern(env, (t) => { const k = Object.keys(t.angefragt).find((x) => t.angefragt[x] === m[1]); if (!k) return false; delete t.angefragt[k]; });
    return J({ ok: true });
  }
  if ((m = rest.match(/^kontakt\/([a-z0-9-]+)\/([a-f0-9-]{20,80})(\/senden)?$/))) {
    const key = `kontakte/${m[1]}/${m[2]}.json`;
    if (req.method === "DELETE" && !m[3]) { await env.BUCKET.delete(key); return J({ ok: true }); }
    if (req.method === "POST" && m[3]) {
      const [k, cfg] = await Promise.all([jget(env, key, null), config(env, m[1])]);
      if (!k || !k.mail || !cfg) return J({ fehler: "Kontakt nicht gefunden" }, 404);
      const fehler = await fotoMailSenden(env, fotoMailCfg(cfg), m[1], m[2], k);
      return J(fehler ? { fehler } : { ok: true }, fehler ? 502 : 200);
    }
  }
  if (rest === "testmail" && req.method === "POST") {
    const fehler = await mailSenden(env, "Test: Benachrichtigung funktioniert", "Ab jetzt bekommst du bei jeder neuen Fotobox-Anfrage eine E-Mail.\nhttps://photo-beat.pages.dev/admin/anfragen");
    return J(fehler ? { fehler } : { ok: true }, fehler ? 502 : 200);
  }
  if (rest === "aktiv" && req.method === "POST") {
    const { event } = await req.json();
    if (event && !EVID.test(event)) return J({ fehler: "Ungültig" }, 400);
    await env.BUCKET.put("_aktiv.json", JSON.stringify({ event: event || "" }), { httpMetadata: { contentType: "application/json" } });
    return J({ ok: true });
  }
  if ((m = rest.match(/^e\/([a-z0-9-]+)$/))) {
    const ev = m[1];
    if (!EVID.test(ev)) return J({ fehler: "Die Event-ID darf nur Kleinbuchstaben, Zahlen und Bindestriche haben (3 bis 60 Zeichen)." }, 400);
    if (req.method === "PUT") {
      const b = await req.json();
      const alt = (await config(env, ev)) || {};
      if (b.neu && alt.title) return J({ fehler: "Diese Event-ID gibt es schon." }, 409);
      const d = b.design || {};
      const design = {
        farbe: /^#[0-9a-fA-F]{6}$/.test(d.farbe || "") ? d.farbe : undefined,
        hell: d.hell === true,
        text: String(d.text || "").slice(0, 400),
        links: (Array.isArray(d.links) ? d.links : []).filter((l) => l && /^https:\/\//.test(l.url || "")).slice(0, 6).map((l) => ({ text: String(l.text || "").slice(0, 60), url: String(l.url).slice(0, 500) })),
        logo: d.logo_entfernen ? undefined : (alt.design || {}).logo,
      };
      const dr = b.druck || {};
      const druck = { an: dr.an === true, gaeste: dr.gaeste === true, pro_foto: Math.max(0, Math.min(50, parseInt(dr.pro_foto) || 0)), pro_event: Math.max(0, Math.min(5000, parseInt(dr.pro_event) || 0)) };
      const gaestebuch = { ...(alt.gaestebuch || {}), an: (b.gaestebuch || {}).an === true };
      const fm = b.fotomail || {};
      const fotomail = { art: ["wunsch", "vorher"].includes(fm.art) ? fm.art : "aus", firma: String(fm.firma || "").replace(/[\r\n<>"]/g, " ").trim().slice(0, 80), datenschutz: /^https:\/\//.test(fm.datenschutz || "") ? String(fm.datenschutz).slice(0, 400) : "", nutzung: fm.nutzung === true, werbung: fm.werbung === true };
      if (fotomail.art !== "aus" && !fotomail.firma) return J({ fehler: "Foto per E-Mail: Bitte den Firmennamen eintragen." }, 400);
      if (fotomail.werbung && !fotomail.datenschutz) return J({ fehler: "Für Neuigkeiten der Firma brauchst du den Link zu ihrer Datenschutzerklärung." }, 400);
      const cfg = { ...alt, gaestebuch, fotomail, ki: b.ki === true, title: String(b.title || "").slice(0, 120), date: String(b.date || "").slice(0, 40), password: String(b.password || "").slice(0, 80), design, druck };
      await env.BUCKET.put(`events/${ev}/_config.json`, JSON.stringify(cfg), { httpMetadata: { contentType: "application/json" } });
      if (b.aktiv) await env.BUCKET.put("_aktiv.json", JSON.stringify({ event: ev }), { httpMetadata: { contentType: "application/json" } });
      return J({ ok: true });
    }
    if (req.method === "DELETE") {
      const all = [...(await listAll(env, `events/${ev}/`)), ...(await listAll(env, `kontakte/${ev}/`))];
      for (let i = 0; i < all.length; i += 1000) await env.BUCKET.delete(all.slice(i, i + 1000).map((o) => o.key));
      if ((await aktiv(env)) === ev) await env.BUCKET.put("_aktiv.json", JSON.stringify({ event: "" }));
      return J({ ok: true, geloescht: all.length });
    }
  }
  if ((m = rest.match(/^gb\/([a-z0-9-]+)\/([^/]+)$/)) && req.method === "DELETE") {
    const foto = decodeURIComponent(m[2]);
    if (!/^[\w.() -]+\.(jpe?g|png)$/i.test(foto)) return J({ fehler: "Ungültig" }, 400);
    await env.BUCKET.delete([`events/${m[1]}/gaestebuch/${foto}.json`, `events/${m[1]}/gaestebuch/${foto}.seite.jpg`]);
    return J({ ok: true });
  }
  if ((m = rest.match(/^druck\/([a-z0-9-]+)\/(fotos|ki)\/([^/]+)$/)) && req.method === "POST") {
    const [, ev, sub, raw] = m, name = decodeURIComponent(raw);
    if (!(await env.BUCKET.head(`events/${ev}/${sub}/${name}`))) return J({ fehler: "Bild nicht gefunden" }, 404);
    return J({ ok: true, id: await druckAuftrag(env, ev, sub, name, "admin") });
  }
  if (rest === "box/befehl" && req.method === "POST") {
    const { befehl } = await req.json();
    if (!["aus", "neustart"].includes(befehl)) return J({ fehler: "Unbekannter Befehl" }, 400);
    await jput(env, "box/befehl.json", { befehl, t: Date.now(), id: crypto.randomUUID() });
    return J({ ok: true });
  }
  if (rest === "box/einstellungen" && req.method === "POST") {
    const b = await req.json();
    const v = { auto_aus: b.auto_aus === true, ruhe_min: Math.max(15, Math.min(600, parseInt(b.ruhe_min) || 90)), nicht_vor: /^\d{2}:\d{2}$/.test(b.nicht_vor || "") ? b.nicht_vor : "22:00" };
    await jput(env, "box/einstellungen.json", v);
    return J({ ok: true });
  }
  if (rest === "papier" && req.method === "POST") {
    const b = await jget(env, "druck/box.json", {});
    await jput(env, "druck/box.json", { ...b, papier: 0, papier_reset: Date.now() });
    return J({ ok: true });
  }
  if ((m = rest.match(/^e\/([a-z0-9-]+)\/mosaik$/)) && req.method === "POST") {
    const ev = m[1], cfg = await config(env, ev);
    if (!cfg) return J({ fehler: "Event fehlt" }, 404);
    const typ = (req.headers.get("content-type") || "").split(";")[0];
    if (!["image/jpeg", "image/png", "image/webp"].includes(typ)) return J({ fehler: "Motiv bitte als JPG, PNG oder WEBP" }, 400);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 8 * 1048576) return J({ fehler: "Motiv höchstens 8 MB" }, 400);
    const name = `mosaik-${Date.now().toString(36)}.jpg`;
    await env.BUCKET.put(`events/${ev}/branding/${name}`, buf, { httpMetadata: { contentType: typ } });
    cfg.gaestebuch = { ...(cfg.gaestebuch || {}), mosaik: name };
    await env.BUCKET.put(`events/${ev}/_config.json`, JSON.stringify(cfg), { httpMetadata: { contentType: "application/json" } });
    return J({ ok: true, mosaik: name });
  }
  if ((m = rest.match(/^e\/([a-z0-9-]+)\/logo$/)) && req.method === "POST") {
    const ev = m[1], cfg = await config(env, ev);
    if (!cfg) return J({ fehler: "Event fehlt" }, 404);
    const typ = (req.headers.get("content-type") || "").split(";")[0];
    const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" }[typ];
    if (!ext) return J({ fehler: "Logo bitte als PNG, JPG, WEBP oder SVG" }, 400);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 3 * 1048576) return J({ fehler: "Logo höchstens 3 MB" }, 400);
    const name = `logo-${Date.now().toString(36)}.${ext}`;
    await env.BUCKET.put(`events/${ev}/branding/${name}`, buf, { httpMetadata: { contentType: typ } });
    cfg.design = { ...(cfg.design || {}), logo: name };
    await env.BUCKET.put(`events/${ev}/_config.json`, JSON.stringify(cfg), { httpMetadata: { contentType: "application/json" } });
    return J({ ok: true, logo: name });
  }
  if ((m = rest.match(/^e\/([a-z0-9-]+)\/(fotos|ki|thumbs\/fotos|thumbs\/ki)\/([^/]+)$/))) {
    const [, ev, sub, rawName] = m;
    const name = decodeURIComponent(rawName);
    if (!/^[\w.() -]+\.(jpe?g|png|webp|gif|mp4)$/i.test(name)) return J({ fehler: "Dateiname nicht erlaubt" }, 400);
    const key = `events/${ev}/${sub}/${name}`;
    if (req.method === "PUT") {
      if (!(await config(env, ev))) return J({ fehler: "Event fehlt" }, 404);
      await env.BUCKET.put(key, req.body, { httpMetadata: { contentType: req.headers.get("content-type") || "image/jpeg" } });
      return J({ ok: true });
    }
    if (req.method === "DELETE") {
      const base = sub.replace("thumbs/", "");
      await env.BUCKET.delete([`events/${ev}/${base}/${name}`, `events/${ev}/thumbs/${base}/${name}`]);
      return J({ ok: true });
    }
  }
  return J({ fehler: "Unbekannt" }, 404);
}

async function adminListe(env, user) {
  const ak = await aktiv(env);
  const evs = await events(env);
  const rows = await Promise.all(evs.map(async (ev) => {
    const [cfg, objs] = await Promise.all([config(env, ev), listAll(env, `events/${ev}/`)]);
    const fotos = objs.filter((o) => o.key.includes("/fotos/")).length, ki = objs.filter((o) => o.key.includes("/ki/")).length;
    const t0 = Math.min(...objs.map((o) => +new Date(o.uploaded)));
    const gedruckt = (await jget(env, `druck/gesamt/${ev}.json`, { n: 0 })).n;
    const rest = isFinite(t0) ? Math.max(0, Math.ceil((t0 + 90 * 864e5 - Date.now()) / 864e5)) : 90;
    return { ev, cfg: cfg || {}, fotos, ki, rest, t0, gedruckt };
  }));
  rows.sort((a, b) => (b.ev === ak) - (a.ev === ak) || b.t0 - a.t0);
  const card = (r) => {
    const B = brand(r.cfg, r.ev);
    return `<div class="card${r.ev === ak ? " on" : ""}">
      <div class="sw" style="background:${B.farbe}"></div>
      <div class="ci"><b>${esc(r.cfg.title || r.ev)}</b>${r.ev === ak ? ` <span class="tag">läuft an der Box</span>` : ""}
      <div class="muted small">${esc(r.cfg.date || "")} · ${r.fotos} Fotos${r.ki ? ` · ${r.ki} KI` : ""} · noch ${r.rest} Tage online${r.cfg.password ? " · mit Passwort" : ""}${druckCfg(r.cfg).an ? ` · Druck an (${r.gedruckt} gedruckt)` : ""}</div>
      <div class="muted small">/e/${esc(r.ev)}</div></div>
      <div class="ca"><a class="btn" href="/admin/e/${r.ev}">Bearbeiten</a><a class="btn ghost" href="/e/${r.ev}" target="_blank">Galerie</a><a class="btn ghost" href="/live/${r.ev}" target="_blank">Diashow</a>
      ${r.ev === ak ? "" : `<button class="btn ghost" onclick="aktiv('${r.ev}')">An der Box aktivieren</button>`}</div></div>`;
  };
  const { online, box } = await boxOnline(env);
  const papier = box && Number.isInteger(box.papier) ? box.papier : null;
  const st = await jget(env, "box/status.json", null);
  const bef = await jget(env, "box/befehl.json", null);
  const ein = await jget(env, "box/einstellungen.json", { auto_aus: true, ruhe_min: 90, nicht_vor: "22:00" });
  const bOn = !!(st && Date.now() - st.t < 90e3);
  const zeit = (t) => new Date(t).toLocaleString("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const vor = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : `um ${zeit(t)}`; };
  return page("Verwaltung", `
    <p class="row"><a class="btn" href="/admin/neu">+ Neues Event</a> <a class="btn ghost" href="/admin/termine">Termine</a> <a class="btn ghost" href="/admin/anfragen">Anfragen</a> <span class="muted small">Angemeldet als ${esc(user)}</span></p>
    <div class="box"><b>Fotobox</b> <span class="tag" style="background:${bOn ? "#2AAFB5" : "#6b6d74"}">${bOn ? "online" : "offline"}</span>
    <div class="muted small">${st ? `${esc(st.pc || "Box-PC")} · zuletzt gemeldet ${zeit(st.t)}` : "Noch kein Lebenszeichen. An der Box  python galerie.py beobachten  starten."}</div>
    ${st ? `<ul class="stat">
      <li>${st.breeze === true ? "✅ Breeze läuft" : st.breeze === false ? "⚠️ Breeze läuft nicht" : "Breeze: unbekannt"}</li>
      <li>📁 Upload läuft für <b>${esc(st.event || "–")}</b>${st.event && st.event !== ak ? " ⚠️ (nicht das aktive Event)" : ""}</li>
      <li>📸 ${st.uploads_heute || 0} Fotos heute hochgeladen${st.letztes_foto ? `, letztes ${vor(st.letztes_foto)}` : ""}</li>
      ${st.fehler ? `<li>⚠️ Letzter Fehler: ${esc(st.fehler)}</li>` : ""}
      ${st.frei_gb !== null && st.frei_gb !== undefined ? `<li>${st.frei_gb < 5 ? "⚠️" : "💾"} ${st.frei_gb} GB frei</li>` : ""}
    </ul>` : ""}
    <p class="row"><button class="btn ghost" onclick="befehl('aus')">Box herunterfahren</button><button class="btn ghost" onclick="befehl('neustart')">Box neu starten</button>
    ${bef && Date.now() - bef.t < 10 * 60e3 ? `<span class="muted small">Befehl „${bef.befehl === "aus" ? "herunterfahren" : "neu starten"}“ wartet auf die Box …</span>` : ""}</p>
    <details><summary class="small">Automatisch ausschalten</summary>
      <div class="small" style="display:grid;gap:8px;margin-top:8px">
      <label class="chk"><input type="checkbox" id="aa" ${ein.auto_aus ? "checked" : ""}> Box fährt von selbst herunter, wenn lange kein Foto mehr kam</label>
      <label>nach <input type="text" inputmode="numeric" id="ar" value="${ein.ruhe_min}" style="width:60px"> Minuten ohne Foto, aber frühestens ab <input type="text" id="an" value="${esc(ein.nicht_vor)}" style="width:70px"> Uhr (bis 6 Uhr morgens)</label>
      <p><button class="btn ghost" onclick="einst()">Speichern</button></p></div></details>
    <b>Drucker</b> <span class="tag" style="background:${online ? "#2AAFB5" : "#6b6d74"}">${online ? "verbunden" : "nicht verbunden"}</span>
    <div class="muted small">${box && box.drucker ? esc(box.drucker) + " · " : ""}${papier !== null ? `seit Papierwechsel ${papier} gedruckt, noch ca. ${Math.max(0, 400 - papier)} Blatt` : "Noch keine Daten vom Box-PC"}</div>
    <p><button class="btn ghost" onclick="papier()">Neue Papierrolle eingelegt</button></p></div>
    <div class="box"><b>QR-Code in Breeze</b><div class="muted small">In Breeze unter File → Edit QR code… diesen Text eintragen. Er bleibt immer gleich, die Galerie findet das Foto im aktiven Event:</div>
    <code>${esc(new URL("https://galerie.photo-beat.de/b/{filename}").href.replace("%7Bfilename%7D", "{filename}"))}</code></div>
    ${rows.length ? rows.map(card).join("") : `<p class="muted">Noch keine Events.</p>`}
    <style>${ADMIN_CSS}</style>
    <script>setTimeout(()=>location.reload(),30000);
    async function befehl(b){if(!confirm(b==='aus'?'Box jetzt herunterfahren? Breeze und Upload werden beendet.':'Box jetzt neu starten?'))return;await fetch('/api/admin/box/befehl',{method:'POST',headers:{'x-pb':'1','content-type':'application/json'},body:JSON.stringify({befehl:b})});location.reload()}
    async function einst(){await fetch('/api/admin/box/einstellungen',{method:'POST',headers:{'x-pb':'1','content-type':'application/json'},body:JSON.stringify({auto_aus:document.getElementById('aa').checked,ruhe_min:document.getElementById('ar').value,nicht_vor:document.getElementById('an').value})});location.reload()}
    async function papier(){if(!confirm('Papierzähler auf 0 setzen?'))return;await fetch('/api/admin/papier',{method:'POST',headers:{'x-pb':'1'}});location.reload()}
    async function aktiv(ev){await fetch('/api/admin/aktiv',{method:'POST',headers:{'x-pb':'1','content-type':'application/json'},body:JSON.stringify({event:ev})});location.reload()}</script>`);
}

const ADMIN_CSS = `.card{display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:#1e2024;border-radius:12px;padding:14px;margin:10px 0;border:2px solid transparent}
.card.on{border-color:#2AAFB5}.sw{width:10px;align-self:stretch;border-radius:6px}.ci{flex:1;min-width:220px}.ca{display:flex;gap:6px;flex-wrap:wrap}
.ca .btn,.ca button{padding:8px 14px;font-size:14px}.tag{background:#2AAFB5;color:#06262a;border-radius:10px;padding:2px 8px;font-size:12px;font-weight:700}
.box{background:#1e2024;border-radius:12px;padding:14px;margin:14px 0}code{display:block;margin-top:8px;padding:10px;background:#0d0e10;border-radius:8px;color:#9fe;word-break:break-all;user-select:all}
form.f{display:grid;gap:14px;max-width:720px}form.f label{display:grid;gap:6px;font-weight:600}form.f input[type=text],form.f input[type=password],form.f textarea{padding:11px;border-radius:10px;border:1px solid #3a3c42;background:#1e2024;color:#f2f2f2;font:inherit;font-weight:400}
form.f select{padding:11px;border-radius:10px;border:1px solid #3a3c42;background:#1e2024;color:#f2f2f2;font:inherit;font-weight:400;width:100%}form.f textarea{min-height:80px}form.f input[type=color]{width:90px;height:46px;border:0;background:none;padding:0;cursor:pointer}.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:600px){.two{grid-template-columns:1fr}}
fieldset{border:1px solid #3a3c42;border-radius:12px;padding:14px;display:grid;gap:14px}legend{padding:0 6px;color:#2AAFB5;font-weight:700}
.chk{display:flex!important;grid-template-columns:none!important;align-items:center;gap:8px;font-weight:400!important}
#vor{border-radius:12px;padding:16px;border-top:4px solid}#vor .vb{display:inline-block;border-radius:20px;padding:8px 14px;font-weight:700;margin-top:8px}
#drop{border:2px dashed #3a3c42;border-radius:12px;padding:24px;text-align:center;cursor:pointer}#drop.over{border-color:#2AAFB5}
.thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;margin-top:10px}.thumbs div{position:relative}.thumbs img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:6px;display:block}
.thumbs button{position:absolute;top:4px;right:4px;background:rgba(0,0,0,.7);color:#fff;border:0;border-radius:50%;width:28px;height:28px;cursor:pointer}
.thumbs button.pr{right:auto;left:4px}.druck{margin:14px 0}.stat{list-style:none;padding:0;margin:8px 0 14px;display:grid;gap:4px;font-size:14px}.danger{background:#b3261e;color:#fff}.msg{min-height:1.4em}`;

function adminForm(env, ev, ak, cfg, bilder) {
  const neu = !ev, c = cfg || {}, d = c.design || {}, B = brand(c, ev);
  const links = (d.links || []).map((l) => `${l.text} | ${l.url}`).join("\n");
  return page(neu ? "Neues Event" : esc(c.title || ev), `
    <p><a href="/admin">‹ Zur Übersicht</a></p>
    <form class="f" id="f" onsubmit="return false">
      <div class="two"><label>Titel<input type="text" id="title" value="${esc(c.title || "")}" placeholder="Hochzeit Anna &amp; Max" required></label>
      <label>Datum<input type="text" id="date" value="${esc(c.date || "")}" placeholder="14.06.2027"></label></div>
      <div class="two"><label>Event-ID (steht im Link)<input type="text" id="ev" value="${esc(ev || "")}" ${neu ? "" : "readonly"} placeholder="hochzeit-anna-max"></label>
      <label>Passwort für die Galerie (leer = ohne)<input type="text" id="password" value="${esc(c.password || "")}" autocomplete="off"></label></div>
      <fieldset><legend>Design</legend>
        <div class="two"><label>Farbe<input type="color" id="farbe" value="${B.farbe}"></label>
        <label class="chk"><input type="checkbox" id="hell" ${d.hell ? "checked" : ""}> Heller Hintergrund</label></div>
        <label>Logo des Kunden (PNG mit transparentem Hintergrund am besten)<input type="file" id="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" ${neu ? "" : ""}></label>
        ${d.logo ? `<label class="chk"><input type="checkbox" id="logoweg"> Aktuelles Logo entfernen <img src="${B.logo}" style="height:32px;background:#555;border-radius:4px;padding:2px"></label>` : ""}
        <label>Begrüßung<textarea id="text" placeholder="Danke, dass ihr mit uns gefeiert habt!">${esc(d.text || "")}</textarea></label>
        <label>Links (eine Zeile pro Link: Text | https://…)<textarea id="links" placeholder="Unsere Hochzeitswebsite | https://…">${esc(links)}</textarea></label>
        <div id="vor"><b id="vt">${esc(c.title || "Vorschau")}</b><div id="vx" class="small"></div><span class="vb">Alle Bilder herunterladen</span></div>
      </fieldset>
      <label class="chk"><input type="checkbox" id="ki" ${c.ki ? "checked" : ""}> Bei diesem Event gibt es KI-Bilder (Gäste sehen „KI-Version entsteht gerade“, bis sie da ist)</label>
      <label class="chk"><input type="checkbox" id="gb_an" ${(c.gaestebuch || {}).an ? "checked" : ""}> Gästebuch auf dem hinteren Bildschirm (Erinnerungs-Paket gebucht)${neu ? "" : ` · <a href="/admin/gb/${ev}" target="_blank">Grüße und Mosaik ansehen</a>`}</label>
      ${neu ? "" : `<label>Motiv fürs Fotomosaik (z. B. ein Paarfoto, das ihr vom Paar bekommt)${(c.gaestebuch || {}).mosaik ? ` <img src="/img/${encodeURIComponent(`events/${ev}/branding/${c.gaestebuch.mosaik}`)}" style="height:40px;border-radius:4px;vertical-align:middle">` : ""}<input type="file" id="mosaik" accept="image/jpeg,image/png,image/webp"></label><span class="small muted" id="mosmsg"></span>
      <script>document.getElementById('mosaik').onchange=async e=>{const f=e.target.files[0];if(!f)return;const m=document.getElementById('mosmsg');m.textContent='Lade hoch …';
        const r=await fetch('/api/admin/e/${ev}/mosaik',{method:'POST',headers:{'x-pb':'1','content-type':f.type},body:f});const j=await r.json();m.textContent=r.ok?'Motiv gespeichert ✓ (die Box holt es sich beim nächsten Online-Kontakt)':(j.fehler||'Fehler')}</script>`}
      ${(() => { const F = fotoMailCfg(c); return `<fieldset><legend>Foto per E-Mail und Kontakte (Firmen)</legend>
        <label>Wann fragen wir nach der E-Mail?<select id="fm_art"><option value="aus">Gar nicht</option><option value="wunsch"${F.art === "wunsch" ? " selected" : ""}>Foto per E-Mail: Gast kann es sich schicken lassen</option><option value="vorher"${F.art === "vorher" ? " selected" : ""}>Kontakte sammeln: E-Mail vor dem Download</option></select></label>
        <div id="fm_mehr" style="display:grid;gap:14px">
        <div class="two"><label>Name der Firma<input type="text" id="fm_firma" value="${esc(F.firma)}" placeholder="Muster GmbH"></label>
        <label>Link zu ihrer Datenschutzerklärung<input type="text" id="fm_ds" value="${esc(F.datenschutz)}" placeholder="https://…"></label></div>
        <label class="chk"><input type="checkbox" id="fm_nutzung" ${F.nutzung ? "checked" : ""}> Freiwillig fragen, ob die Firma das Foto weiterverwenden darf</label>
        <label class="chk"><input type="checkbox" id="fm_werbung" ${F.werbung ? "checked" : ""}> Freiwillig fragen, ob die Firma Neuigkeiten schicken darf</label>
        ${mailAnGaeste(env) ? "" : `<p class="small" style="color:#f2c14e;margin:0">E-Mails an Gäste gehen noch nicht raus, der Absender ist in Cloudflare noch nicht eingerichtet. „Foto per E-Mail“ bleibt bis dahin für Gäste unsichtbar.</p>`}
        ${neu ? "" : `<p class="small" style="margin:0"><a href="/admin/kontakte/${ev}">Kontakte und Freigaben ansehen</a></p>`}</div>
        <script>(()=>{const a=document.getElementById('fm_art'),z=()=>document.getElementById('fm_mehr').hidden=a.value==='aus';const st=document.createElement('style');st.textContent='#fm_mehr[hidden]{display:none!important}';document.head.append(st);a.onchange=z;z()})()</script>
      </fieldset>`; })()}
      <fieldset><legend>Drucken</legend>
        <label class="chk"><input type="checkbox" id="dr_an" ${druckCfg(c).an ? "checked" : ""}> Drucker bei diesem Event benutzen</label>
        <label class="chk"><input type="checkbox" id="dr_gaeste" ${druckCfg(c).gaeste ? "checked" : ""}> Gäste dürfen selbst vom Handy drucken (sonst nur du hier in der Verwaltung)</label>
        <div class="two"><label>Höchstens so oft pro Foto (0 = unbegrenzt)<input type="text" inputmode="numeric" id="dr_foto" value="${druckCfg(c).pro_foto}"></label>
        <label>Höchstens so viele Drucke fürs ganze Event (0 = unbegrenzt)<input type="text" inputmode="numeric" id="dr_event" value="${druckCfg(c).pro_event}"></label></div>
      </fieldset>
      <label class="chk"><input type="checkbox" id="aktiv" ${neu || ev === ak ? "checked" : ""}> Dieses Event läuft gerade an der Box (neue Fotos landen hier)</label>
      <p class="row"><button class="btn" id="save">${neu ? "Event anlegen" : "Speichern"}</button> ${neu ? "" : `<a class="btn ghost" href="/e/${ev}" target="_blank">Galerie ansehen</a> <a class="btn ghost" href="/live/${ev}" target="_blank">Diashow</a> <button class="btn ghost" id="qrdl" type="button">QR-Code als Bild</button>`}</p>
      <p class="msg" id="msg"></p>
    </form>
    ${neu ? "" : `<h2>Bilder (${bilder.length})</h2>
      <div id="drop">Fotos hierher ziehen oder <u>auswählen</u><input type="file" id="files" accept="image/*" multiple hidden></div>
      <p class="muted small" id="up"></p>
      <div class="thumbs">${bilder.map((i) => `<div><img loading="lazy" src="${i.thumb}" alt=""><button title="Bild löschen" data-n="${esc(i.name)}" data-s="${i.sub}">×</button><button class="pr" title="Drucken" data-n="${esc(i.name)}" data-s="${i.sub}">🖨</button></div>`).join("")}</div>
      <h2>Event löschen</h2><p class="muted small">Löscht die Galerie mit allen Bildern sofort. Sonst passiert das automatisch nach 90 Tagen.</p>
      <p><button class="btn danger" id="del" type="button">Event endgültig löschen</button></p>`}
    <style>${ADMIN_CSS}</style>
    <script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
    <script>${ADMIN_JS.replace("__EV__", JSON.stringify(ev || "")).replace("__NEU__", String(neu))}</script>`);
}

const ADMIN_JS = `const EV=__EV__,NEU=__NEU__;const $=i=>document.getElementById(i);const H={'x-pb':'1'};
const msg=(t,err)=>{$('msg').textContent=t;$('msg').style.color=err?'#ff8a8a':''};
function slug(s){return s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/&/g,'-').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)}
if(NEU){$('title').addEventListener('input',()=>{if(!$('ev').dataset.t)$('ev').value=slug($('title').value)});$('ev').addEventListener('input',()=>$('ev').dataset.t=1)}
function vor(){const f=$('farbe').value,h=$('hell').checked,r=parseInt(f.slice(1,3),16),g=parseInt(f.slice(3,5),16),b=parseInt(f.slice(5,7),16),auf=(0.299*r+0.587*g+0.114*b)>150?'#111':'#fff';
 const v=$('vor');v.style.background=h?'#f6f5f2':'#141518';v.style.color=h?'#1d1e22':'#f2f2f2';v.style.borderTopColor=f;$('vt').textContent=$('title').value||'Vorschau';$('vx').textContent=$('text').value;
 const vb=v.querySelector('.vb');vb.style.background=f;vb.style.color=auf}
['farbe','hell','title','text'].forEach(i=>$(i).addEventListener('input',vor));vor();
$('save').onclick=async()=>{const ev=$('ev').value.trim();if(!$('title').value.trim())return msg('Bitte einen Titel eingeben.',1);
 if(!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(ev))return msg('Event-ID: nur Kleinbuchstaben, Zahlen und Bindestriche.',1);
 const links=$('links').value.split('\\n').map(z=>z.split('|')).filter(a=>a.length>1).map(a=>({text:a[0].trim(),url:a.slice(1).join('|').trim()}));
 if(links.some(l=>!/^https:\\/\\//.test(l.url)))return msg('Links müssen mit https:// beginnen.',1);
 msg('Speichere …');const body={neu:NEU,title:$('title').value.trim(),date:$('date').value.trim(),password:$('password').value.trim(),aktiv:$('aktiv').checked,
 ki:$('ki').checked,gaestebuch:{an:$('gb_an').checked},fotomail:{art:$('fm_art').value,firma:$('fm_firma').value,datenschutz:$('fm_ds').value.trim(),nutzung:$('fm_nutzung').checked,werbung:$('fm_werbung').checked},druck:{an:$('dr_an').checked,gaeste:$('dr_gaeste').checked,pro_foto:$('dr_foto').value,pro_event:$('dr_event').value},
 design:{farbe:$('farbe').value,hell:$('hell').checked,text:$('text').value.trim(),links,logo_entfernen:$('logoweg')?$('logoweg').checked:false}};
 let r=await fetch('/api/admin/e/'+ev,{method:'PUT',headers:{...H,'content-type':'application/json'},body:JSON.stringify(body)});let j=await r.json();if(!r.ok)return msg(j.fehler||'Fehler',1);
 const lf=$('logo').files[0];if(lf){r=await fetch('/api/admin/e/'+ev+'/logo',{method:'POST',headers:{...H,'content-type':lf.type},body:lf});j=await r.json();if(!r.ok)return msg(j.fehler||'Logo-Fehler',1)}
 location.href='/admin/e/'+ev+'?ok=1'};
if(new URLSearchParams(location.search).get('ok'))msg('Gespeichert ✓');
if(!NEU){
 $('qrdl').onclick=()=>{const q=qrcode(0,'M');q.addData(location.origin+'/e/'+EV);q.make();const n=q.getModuleCount(),s=20,m=4,c=document.createElement('canvas');c.width=c.height=(n+2*m)*s;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*s,(r+m)*s,s,s);const a=document.createElement('a');a.download='qr-'+EV+'.png';a.href=c.toDataURL('image/png');a.click()};
 $('del').onclick=async()=>{if(prompt('Zum Löschen bitte die Event-ID eintippen: '+EV)!==EV)return;const r=await fetch('/api/admin/e/'+EV,{method:'DELETE',headers:H});if(r.ok)location.href='/admin';else alert('Löschen hat nicht geklappt')};
 document.querySelectorAll('.thumbs button.pr').forEach(b=>b.onclick=async()=>{const r=await fetch('/api/admin/druck/'+EV+'/'+b.dataset.s+'/'+encodeURIComponent(b.dataset.n),{method:'POST',headers:H});b.textContent=r.ok?'✓':'!';setTimeout(()=>b.textContent='🖨',2500)});
 document.querySelectorAll('.thumbs button:not(.pr)').forEach(b=>b.onclick=async()=>{if(!confirm('Dieses Bild löschen?'))return;const r=await fetch('/api/admin/e/'+EV+'/'+b.dataset.s+'/'+encodeURIComponent(b.dataset.n),{method:'DELETE',headers:H});if(r.ok)b.parentNode.remove()});
 const drop=$('drop'),files=$('files');drop.onclick=()=>files.click();drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');hoch([...e.dataTransfer.files])};files.onchange=()=>hoch([...files.files]);
 async function thumb(f){try{const bm=await createImageBitmap(f);const sc=600/Math.max(bm.width,bm.height),c=document.createElement('canvas');c.width=Math.round(bm.width*Math.min(1,sc));c.height=Math.round(bm.height*Math.min(1,sc));c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',.8))}catch(e){return null}}
 async function hoch(list){list=list.filter(f=>/^image\\//.test(f.type));let n=0;for(const f of list){n++;$('up').textContent='Lade hoch: '+n+' von '+list.length;const name=f.name.replace(/[^\\w.() -]/g,'_');
  await fetch('/api/admin/e/'+EV+'/fotos/'+encodeURIComponent(name),{method:'PUT',headers:{...H,'content-type':f.type},body:f});const t=await thumb(f);if(t)await fetch('/api/admin/e/'+EV+'/thumbs/fotos/'+encodeURIComponent(name),{method:'PUT',headers:{...H,'content-type':'image/jpeg'},body:t})}
  $('up').textContent=list.length+' Bilder hochgeladen ✓';setTimeout(()=>location.reload(),800)}
}`;

// ---------- Drucken ----------
// Warteschlange im Bucket (nicht öffentlich, /img liefert nur events/):
//   druck/offen/<zeit>-<id>.json   {id, ev, key, name, von, t}
//   druck/status/<id>.json         {status:"offen"|"fertig"|"fehler", text}
//   druck/zaehler/<ev>/<sub>-<datei>.json  {n}   Drucke pro Foto
//   druck/gesamt/<ev>.json         {n}           Drucke pro Event
//   druck/box.json                 {t, papier, drucker}  Lebenszeichen vom Box-PC
// Einstellungen pro Event in _config.json: "druck":{"an":true,"gaeste":true,"pro_foto":2,"pro_event":0}

function druckCfg(cfg) {
  const d = (cfg && cfg.druck) || {};
  return { an: d.an === true, gaeste: d.gaeste === true, pro_foto: Number.isInteger(d.pro_foto) ? d.pro_foto : 2, pro_event: Number.isInteger(d.pro_event) ? d.pro_event : 0 };
}
async function jget(env, key, dflt) { const o = await env.BUCKET.get(key); if (!o) return dflt; try { return JSON.parse(await o.text()); } catch { return dflt; } }
async function jput(env, key, v) { await env.BUCKET.put(key, JSON.stringify(v), { httpMetadata: { contentType: "application/json" } }); }
async function boxOnline(env) { const b = await jget(env, "druck/box.json", null); return { online: !!(b && Date.now() - b.t < 90e3), box: b }; }

async function druckKnopf(env, cfg, ev, sub, file) {
  const D = druckCfg(cfg);
  if (!D.an || !D.gaeste) return "";
  const n = (await jget(env, `druck/zaehler/${ev}/${sub}-${file}.json`, { n: 0 })).n;
  const rest = D.pro_foto > 0 ? Math.max(0, D.pro_foto - n) : 99;
  if (rest === 0) return `<p class="muted small">Dieses Bild wurde schon ${n}× gedruckt. Mehr Drucke gibt es an der Box.</p>`;
  const u = sub === "ki" ? "k" : "f";
  return `<div class="druck"><button class="btn ghost" id="dr${u}" type="button">Ausdrucken</button> <span class="muted small" id="drt${u}">${D.pro_foto > 0 ? `noch ${rest}× möglich` : ""}</span></div>
  <script>(()=>{const b=document.getElementById('dr${u}'),t=document.getElementById('drt${u}');let id=null;
  b.onclick=async()=>{b.disabled=true;t.textContent='Wird gesendet …';try{const r=await fetch('/api/druck/${ev}/${sub}/${encodeURIComponent(file)}',{method:'POST',headers:{'x-pb':'1'}});const j=await r.json();
   if(!r.ok){t.textContent=j.fehler||'Das hat nicht geklappt.';return}id=j.id;t.textContent='In der Warteschlange …';poll()}catch(e){t.textContent='Keine Verbindung. Bitte noch mal versuchen.';b.disabled=false}};
  let k=0;async function poll(){k++;const r=await fetch('/api/druckstatus/'+id,{cache:'no-store'});const j=await r.json();
   if(j.status==='fertig'){t.textContent='Gedruckt ✓ Dein Bild liegt an der Box.';return}
   if(j.status==='fehler'){t.textContent='Der Druck hat nicht geklappt. Bitte kurz an der Box melden.';return}
   if(k>40){t.textContent='Der Drucker braucht gerade länger. Bitte kurz an der Box melden.';return}
   t.textContent=j.platz>1?'In der Warteschlange, Platz '+j.platz+' …':'Wird gedruckt …';setTimeout(poll,3000)}})();</script>`;
}

async function druckAuftrag(env, ev, sub, name, von) {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const t = Date.now();
  await jput(env, `druck/offen/${t}-${id}.json`, { id, ev, key: `events/${ev}/${sub}/${name}`, name, von, t });
  await jput(env, `druck/status/${id}.json`, { status: "offen", t });
  const zk = `druck/zaehler/${ev}/${sub}-${name}.json`, gk = `druck/gesamt/${ev}.json`;
  await jput(env, zk, { n: (await jget(env, zk, { n: 0 })).n + 1 });
  await jput(env, gk, { n: (await jget(env, gk, { n: 0 })).n + 1 });
  return id;
}

async function druckGast(req, env, ev, sub, raw) {
  if (req.headers.get("x-pb") !== "1") return J({ fehler: "Nicht erlaubt" }, 403);
  const name = decodeURIComponent(raw);
  const cfg = await config(env, ev);
  if (!cfg) return J({ fehler: "Galerie nicht gefunden" }, 404);
  const D = druckCfg(cfg);
  if (!D.an || !D.gaeste) return J({ fehler: "Drucken ist bei diesem Event aus." }, 403);
  if (!(await env.BUCKET.head(`events/${ev}/${sub}/${name}`))) return J({ fehler: "Bild nicht gefunden" }, 404);
  const { online } = await boxOnline(env);
  if (!online) return J({ fehler: "Der Drucker ist gerade nicht erreichbar. Bitte kurz an der Box melden." }, 503);
  const n = (await jget(env, `druck/zaehler/${ev}/${sub}-${name}.json`, { n: 0 })).n;
  if (D.pro_foto > 0 && n >= D.pro_foto) return J({ fehler: `Dieses Bild wurde schon ${n}× gedruckt.` }, 429);
  const g = (await jget(env, `druck/gesamt/${ev}.json`, { n: 0 })).n;
  if (D.pro_event > 0 && g >= D.pro_event) return J({ fehler: "Das Druckkontingent für diese Feier ist aufgebraucht." }, 429);
  return J({ ok: true, id: await druckAuftrag(env, ev, sub, name, "gast") });
}

async function druckStatus(env, id) {
  if (!/^[a-f0-9]{16}$/.test(id)) return J({ status: "unbekannt" }, 404);
  const st = await jget(env, `druck/status/${id}.json`, null);
  if (!st) return J({ status: "unbekannt" }, 404);
  let platz = 0;
  if (st.status === "offen") {
    const r = await env.BUCKET.list({ prefix: "druck/offen/", limit: 200 });
    const keys = r.objects.map((o) => o.key).sort();
    platz = keys.findIndex((k) => k.endsWith(`-${id}.json`)) + 1;
  }
  return J({ status: st.status, text: st.text || "", platz });
}

// ---------- Gästebuch ----------

function fotoNr(name) { const z = String(name).replace(/\.[^.]+$/, "").match(/\d+/g); return z ? parseInt(z[z.length - 1], 10) : null; }

// Zeichen-Code für die Gästebuch-Seiten (gleich wie auf dem Box-PC in gaestebuch.html)
const MOS_CORE = "/* Fotomosaik: aus vielen kleinen Fotos entsteht das Motiv. fill = Anteil der gef\u00fcllten Felder (0\u20261), damit es \u201ew\u00e4chst\u201c. */\nconst MOS_IMGS={};function mosImg(src){if(!MOS_IMGS[src]){const im=new Image();im.crossOrigin='anonymous';im.src=src;MOS_IMGS[src]=im.decode().then(()=>im).catch(()=>null)}return MOS_IMGS[src]}\nfunction mosCover(g,im,x,y,w,h){const ar=w/h,iar=im.width/im.height;let sw=im.width,sh=im.height,sx=0,sy=0;if(iar>ar){sw=im.height*ar;sx=(im.width-sw)/2}else{sh=im.width/ar;sy=(im.height-sh)/2}g.drawImage(im,sx,sy,sw,sh,x,y,w,h)}\nfunction mosAvg(im){const c=document.createElement('canvas');c.width=c.height=6;const g=c.getContext('2d');mosCover(g,im,0,0,6,6);const d=g.getImageData(0,0,6,6).data;let r=0,gg=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2]}const n=d.length/4;return[r/n,gg/n,b/n]}\nasync function mosaik(canvas,motivSrc,tileSrcs,opt={}){\n const W=canvas.width,H=canvas.height,g=canvas.getContext('2d');const cols=opt.cols||48,cw=W/cols,ch=cw*2/3,rows=Math.ceil(H/ch);\n const motiv=await mosImg(motivSrc);if(!motiv)return false;\n const tiles=(await Promise.all(tileSrcs.map(mosImg))).filter(Boolean).map(im=>({im,c:mosAvg(im),n:0}));\n const sm=document.createElement('canvas');sm.width=cols;sm.height=rows;const sg=sm.getContext('2d');{const z=document.createElement('canvas');z.width=W;z.height=Math.round(rows*ch);mosCover(z.getContext('2d'),motiv,0,0,W,H);sg.drawImage(z,0,0,cols,rows)}const md=sg.getImageData(0,0,cols,rows).data;\n g.fillStyle='#0b1020';g.fillRect(0,0,W,H);\n const total=cols*rows,fill=Math.max(0,Math.min(1,opt.fill==null?1:opt.fill));\n const order=[...Array(total).keys()];let seed=7;for(let i=order.length-1;i>0;i--){seed=(seed*9301+49297)%233280;const k=Math.floor(seed/233280*(i+1));[order[i],order[k]]=[order[k],order[i]]}\n const filled=new Set(order.slice(0,Math.round(total*fill)));\n for(let cell=0;cell<total;cell++){const x=(cell%cols)*cw,y=Math.floor(cell/cols)*ch,i=cell*4,col=[md[i],md[i+1],md[i+2]];\n  if(filled.has(cell)&&tiles.length){let best=null,bd=1e9;for(const t of tiles){const d=(t.c[0]-col[0])**2+(t.c[1]-col[1])**2+(t.c[2]-col[2])**2+t.n*900;if(d<bd){bd=d;best=t}}best.n++;\n   mosCover(g,best.im,x,y,cw+.5,ch+.5);g.globalAlpha=opt.tint==null?.42:opt.tint;g.fillStyle=`rgb(${col})`;g.fillRect(x,y,cw+.5,ch+.5);g.globalAlpha=1}\n  else{g.globalAlpha=.22;g.fillStyle=`rgb(${col})`;g.fillRect(x+1,y+1,cw-2,ch-2);g.globalAlpha=1}}\n g.globalAlpha=opt.overlay==null?.16:opt.overlay;mosCover(g,motiv,0,0,W,H);g.globalAlpha=1;return true}\n";
const GB_CORE = "let GB_FARBE='#1f4e9c';\n/* Eine G\u00e4stebuch-Seite zeichnen. p = Fortschritt 0\u20261 (1 = fertig). So entsteht auch das \u201elebendige\u201c Abspielen. */\nconst IMGS={};function loadImg(src){if(!IMGS[src]){const im=new Image();im.crossOrigin='anonymous';im.src=src;IMGS[src]=im.decode().then(()=>im).catch(e=>{delete IMGS[src];throw e})}return IMGS[src]}\nfunction layoutText(g,text){g.font='500 46px Caveat';const lines=[];for(const para of text.split('\\n')){let l='';for(const w of para.split(' ')){const t=l?l+' '+w:w;if(g.measureText(t).width>660&&l){lines.push(l);l=w}else l=t}lines.push(l)}return lines.slice(0,6)}\nfunction timeline(e){const chars=e.text.length,pts=e.strokes.reduce((a,s)=>a+s.pts.length,0);\n const T={photo:[0,.9],text:[.9,.9+Math.min(4,chars*.045)]};T.draw=[T.text[1],T.text[1]+Math.min(3.5,pts*.03)];T.st=[T.draw[1],T.draw[1]+e.stickers.length*.35];T.name=[T.st[1],T.st[1]+.8];T.end=T.name[1]+1.8;return T}\nconst ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3);\nfunction drawEntry(g,e,im,sec){const T=timeline(e);const f=sec==null?1e9:sec;const k=([a,b])=>b<=a?(f>=a?1:0):Math.max(0,Math.min(1,(f-a)/(b-a)));\n g.save();g.fillStyle='#fff';g.fillRect(0,0,760,900);\n const pp=ease(k(T.photo));g.globalAlpha=pp;const ar=680/453,iar=im.width/im.height;let sw=im.width,sh=im.height,sx=0,sy=0;if(iar>ar){sw=im.height*ar;sx=(im.width-sw)/2}else{sh=im.width/ar;sy=(im.height-sh)/2}\n const z=1.04-.04*pp;g.drawImage(im,sx,sy,sw,sh,40+340*(1-z),40+226*(1-z),680*z,453*z);g.globalAlpha=1;\n g.fillStyle=GB_FARBE;const lines=layoutText(g,e.text);let n=Math.floor(k(T.text)*e.text.length);let y=560;\n for(const l of lines){if(n<=0)break;g.fillText(l.slice(0,n),50,y);n-=l.length+1;y+=48}\n const dp=k(T.draw),tot=e.strokes.reduce((a,s)=>a+s.pts.length,0);let left=Math.ceil(dp*tot);\n for(const s of e.strokes){if(left<=0)break;const pts=s.pts.slice(0,Math.max(1,Math.min(s.pts.length,left)));left-=s.pts.length;g.strokeStyle=s.c;g.lineWidth=s.w;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...pts[0]);pts.forEach(q=>g.lineTo(...q));if(pts.length===1)g.lineTo(pts[0][0]+.1,pts[0][1]);g.stroke()}\n g.textAlign='center';g.textBaseline='middle';e.stickers.forEach((s,i)=>{const a=T.st[0]+i*.35,q=sec==null?1:Math.max(0,Math.min(1,(f-a)/.35));if(!q)return;const sc=q<1?.3+1.15*q-(q>.7?(q-.7)*1.5:0):1;\n  g.save();g.translate(s.x,s.y);g.scale(sc,sc);g.font=`${s.s}px system-ui,\"Apple Color Emoji\",\"Segoe UI Emoji\"`;g.fillText(s.e,0,0);g.restore()});\n g.textAlign='right';g.textBaseline='alphabetic';if(e.name){const q=k(T.name);g.globalAlpha=q;g.fillStyle='#14213d';g.font='700 44px Caveat';g.fillText('\u2013 '+e.name,710+20*(1-q),850);g.globalAlpha=1}\n g.fillStyle=GB_FARBE;for(let x=0;x<760;x+=44)g.fillRect(x,878,22,22);g.restore();return T.end}\nasync function render(entry,src){await document.fonts.load('700 44px Caveat');await document.fonts.load('500 46px Caveat');\n const c=document.createElement('canvas');c.width=760;c.height=900;drawEntry(c.getContext('2d'),entry,await loadImg(src));\n return c.toDataURL('image/jpeg',.86)}\n/* Lebendig abspielen auf einer Leinwand; ruft done() am Ende */\nfunction play(canvas,e,done){const g=canvas.getContext('2d');let t0=null,stop=false;loadImg(e.src).then(im=>{const fr=ts=>{if(stop)return;if(t0==null)t0=ts;const sec=(ts-t0)/1000;const end=drawEntry(g,e,im,sec);if(sec<end)requestAnimationFrame(fr);else done&&done()};requestAnimationFrame(fr)});return()=>stop=true}";

async function gaestebuchSeite(req, env, ev, istAdmin) {
  const cfg = await config(env, ev);
  if (!cfg) return gone();
  if (!istAdmin) { const g = await guard(req, ev, cfg, `/gb/${ev}`); if (g) return g; }
  const keys = (await listAll(env, `events/${ev}/gaestebuch/`)).filter((o) => o.key.endsWith(".json"));
  const list = (await Promise.all(keys.map(async (o) => { try { return JSON.parse(await (await env.BUCKET.get(o.key)).text()); } catch { return null; } })))
    .filter(Boolean).sort((a, b) => (a.erstellt || 0) - (b.erstellt || 0));
  const fotoDa = new Set((await listAll(env, `events/${ev}/fotos/`)).map((o) => o.key.split("/").pop()));
  const data = list.map((e) => ({ ...e,
    src: fotoDa.has(e.foto) ? "/img/" + encodeURIComponent(`events/${ev}/fotos/${e.foto}`) : "",
    seite: "/img/" + encodeURIComponent(`events/${ev}/gaestebuch/${e.foto}.seite.jpg`) }));
  const B = brand(cfg, ev);
  const titel = esc(cfg.title || "Gästebuch");
  const mos = (cfg.gaestebuch || {}).mosaik;
  const tiles = mos ? (await items(env, ev)).fotos.slice(0, 400).map((i) => i.thumb) : [];
  const mosHtml = mos && tiles.length >= 4 ? `<h2>Euer Fotomosaik</h2><p class="muted small">Aus ${tiles.length} Fotos eurer Feier. Zum Vergrößern antippen.</p>
    <canvas id="mos" width="4800" height="3200" style="width:100%;height:auto;border-radius:10px;background:#0b1020;cursor:zoom-in"></canvas>
    <p class="row"><button class="btn ghost" id="mosdl" type="button" disabled>⬇ Mosaik speichern (groß)</button></p>
    <script>${MOS_CORE}
    mosaik(document.getElementById('mos'),${JSON.stringify("/img/" + encodeURIComponent(`events/${ev}/branding/${mos}`))},${JSON.stringify(tiles)},{cols:80,tint:.5,overlay:.3}).then(()=>{const b=document.getElementById('mosdl');b.disabled=false;
      b.onclick=()=>document.getElementById('mos').toBlob(x=>{const a=document.createElement('a');a.href=URL.createObjectURL(x);a.download='Fotomosaik.jpg';a.click()},'image/jpeg',.92);
      document.getElementById('mos').onclick=function(){window.open(this.toDataURL('image/jpeg',.85))}});</script>` : "";
  if (!list.length) return html(page(istAdmin ? `Grüße: ${titel}` : `Gästebuch · ${titel}`, `<p class="muted">Noch keine Grüße da. Sie erscheinen hier, sobald die Box sie hochgeladen hat.</p>${mosHtml}`, B));
  return html(page(istAdmin ? `Grüße: ${titel}` : `Gästebuch · ${titel}`, `
    <p class="muted">${list.length} ${list.length === 1 ? "Gruß" : "Grüße"} von euren Gästen${istAdmin ? " · Unpassende Grüße hier löschen (×)." : ""}</p>
    <p class="row"><button class="btn" id="spiel" type="button">▶ Gästebuch abspielen</button><button class="btn ghost" id="pdf" type="button">⬇ Als PDF speichern</button><button class="btn ghost" id="vid" type="button">⬇ Als Video speichern</button></p>
    <div id="kino" hidden><canvas id="kcv" width="760" height="900"></canvas><p class="muted small" id="kn"></p><button class="btn ghost" id="kstop" type="button">Schließen</button></div>
    ${mosHtml}
    <h2>Alle Grüße</h2>
    <div class="gbg">${data.map((e, i) => `<figure data-i="${i}"><img loading="lazy" src="${e.seite}" alt="Gruß von ${esc(e.name || "Gästen")}"><figcaption>${esc(e.name || "")}${istAdmin ? ` <button class="x" data-f="${esc(e.foto)}" aria-label="Löschen">×</button>` : ""}</figcaption></figure>`).join("")}</div>
    <style>.gbg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-top:20px}.gbg figure{margin:0;cursor:pointer}.gbg img{width:100%;border-radius:8px;display:block;background:#fff}
    .gbg figcaption{font-size:13px;margin-top:4px;display:flex;justify-content:space-between}.gbg .x{background:#b3261e;color:#fff;border:0;border-radius:50%;width:26px;height:26px;cursor:pointer}
    #kino{position:fixed;inset:0;background:#0b1020;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px}#kino[hidden]{display:none}
    #kino .btn.ghost{color:#fff;border-color:#fff}#kino .muted{color:#c9d3ee}
    #kcv{max-width:100%;max-height:78vh;height:auto;width:auto;aspect-ratio:760/900;border-radius:8px;background:#fff}</style>
    <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap" rel="stylesheet">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
    <script>${GB_CORE}
    const schrift=Promise.all([document.fonts.load('500 46px Caveat'),document.fonts.load('700 44px Caveat')]).catch(()=>{});
    GB_FARBE=${JSON.stringify(B.farbe)};const E=${JSON.stringify(data)};let stop=null,an=false;
    function zeig(i){if(!an)return;const e=E[i%E.length];document.getElementById('kn').textContent='Seite '+(i%E.length+1)+' von '+E.length;
      if(e.src){stop=play(document.getElementById('kcv'),e,()=>setTimeout(()=>zeig(i+1),1200))}
      else{const im=new Image();im.onload=()=>{document.getElementById('kcv').getContext('2d').drawImage(im,0,0,760,900);setTimeout(()=>zeig(i+1),5000)};im.src=e.seite}}
    async function start(i){an=true;document.getElementById('kino').hidden=false;await schrift;zeig(i||0)}
    document.getElementById('vid').onclick=async function(){const cv=document.getElementById('kcv');if(!window.MediaRecorder||!cv.captureStream){alert('Dein Browser kann das Video leider nicht aufnehmen. Bitte Chrome oder Edge am Computer nutzen.');return}
      const typ=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));const rec=new MediaRecorder(cv.captureStream(30),{mimeType:typ,videoBitsPerSecond:6e6});const teile=[];
      rec.ondataavailable=e=>e.data.size&&teile.push(e.data);rec.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(teile,{type:typ}));a.download='Gaestebuch.'+(typ.includes('mp4')?'mp4':'webm');a.click();document.getElementById('kino').hidden=true;an=false;this.disabled=false;this.textContent='⬇ Als Video speichern'};
      this.disabled=true;this.textContent='Video wird aufgenommen …';document.getElementById('kino').hidden=false;an=true;await schrift;rec.start();let i=0;
      const nx=()=>{if(i>=E.length||!an){setTimeout(()=>rec.stop(),800);return}const e=E[i];document.getElementById('kn').textContent='Aufnahme: Seite '+(i+1)+' von '+E.length;i++;
        if(e.src)stop=play(cv,e,()=>setTimeout(nx,1000));else{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{cv.getContext('2d').drawImage(im,0,0,760,900);setTimeout(nx,4000)};im.src=e.seite}};nx()};
    document.getElementById('spiel').onclick=()=>start(0);
    document.querySelectorAll('.gbg figure').forEach(f=>f.addEventListener('click',ev=>{if(ev.target.closest('.x'))return;start(+f.dataset.i)}));
    document.getElementById('kstop').onclick=()=>{an=false;stop&&stop();document.getElementById('kino').hidden=true};
    document.getElementById('pdf').onclick=async function(){this.disabled=true;this.textContent='PDF wird erstellt …';
      try{const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});const t=${JSON.stringify(cfg.title || "Unser Gästebuch")},d=${JSON.stringify(cfg.date || "")};
      doc.setFont('times','italic');doc.setFontSize(36);doc.text(doc.splitTextToSize(t,170),105,115,{align:'center'});doc.setFont('helvetica','normal');doc.setFontSize(13);
      doc.text('Unser Gästebuch'+(d?' · '+d:''),105,140,{align:'center'});doc.setFontSize(11);doc.text(E.length+' Grüße von euren Gästen',105,150,{align:'center'});
      for(const e of E){const im=await new Promise((ok,no)=>{const x=new Image();x.crossOrigin='anonymous';x.onload=()=>ok(x);x.onerror=no;x.src=e.seite});
        const c=document.createElement('canvas');c.width=760;c.height=900;c.getContext('2d').drawImage(im,0,0);doc.addPage();doc.addImage(c.toDataURL('image/jpeg',.9),'JPEG',27,22,156,184.7)}
      doc.save('Gaestebuch.pdf')}catch(err){alert('Das PDF konnte nicht erstellt werden.')}this.disabled=false;this.textContent='⬇ Als PDF speichern'};
    ${istAdmin ? `document.querySelectorAll('.gbg .x').forEach(b=>b.onclick=async()=>{if(!confirm('Diesen Gruß löschen?'))return;const r=await fetch('/api/admin/gb/${ev}/'+encodeURIComponent(b.dataset.f),{method:'DELETE',headers:{'x-pb':'1'}});if(r.ok)b.closest('figure').remove()})` : ""}
    </script>`, B));
}


// ---------- Website photo-beat.de ----------
// Dateien liegen in site/box/. Vorschau: galerie.photo-beat.de/box-vorschau/ (Passwort, noindex).
// Hauptadresse ist www.photo-beat.de (CNAME auf photo-beat.pages.dev). photo-beat.de ohne www leitet der Keyweb-Server dorthin weiter, photo-beat-box.de ebenso.
const BOX_HOSTS = ["photo-beat-box.de", "www.photo-beat-box.de"];
// Adressen der früheren Fotoseite, damit alte Links und Google-Treffer ankommen
const ALT = [[/^\/photobeatbox$/, "/"], [/^\/albums?(\/.*)?$/, "/fotografie"], [/^\/eure-hochzeit$/, "/fotografie"], [/^\/(about|blog|aus-zwei-mach-eins|das-projekt-you-can-help|das-verflixte-7-jahr|huhu-da-bin-ich-wieder|speed-retusche|zeit-vergeht-momente-bleiben|zurueck-hinter-der-kamera)(\/.*)?$/, "/ueber-mich"], [/^\/(datenschutzerklarung|cookie-richtlinie-eu)$/, "/datenschutz"], [/^\/(danke|contact\.php|kontakt)$/, "/termin#kontakt"], [/^\/gestalten$/, "/termin"], [/^\/einsatzgebiet$/, "/preise#anfahrt"], [/^\/highlights$/, "/so-funktionierts#highlights"]];

function vorschauOk(req, env) {
  const pw = env.BOX_VORSCHAU_PW || "drueckab";
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  try { return atob(h.slice(6)).split(":").slice(1).join(":") === pw; } catch { return false; }
}

// Codes auf den Citycards: Jede Karte hat ihren eigenen, der QR-Code führt auf /k/<code>. Geschenk: Fotoaufgaben, nur private Feiern.
// Dieselbe Liste steht in quellen/flyer/codes.py. Gedruckt heißt: Codes hier nie löschen, solange sie gültig sind.
const CODES = new Set(["NUFREILICH", "FAHRER", "SPIEGEL", "UNSCHARF", "DIESEKARTE", "LEDIG", "NUGUCK", "RUHEBITTE", "BEGLEITUNG", "COOLERONKEL", "COOLETANTE", "PRAKTIKANT", "INTRANET", "MONTAG", "FEIERABEND", "NICHTICH", "MAIL", "ARBEITSZEIT", "BUFFET"]);
const CODES_BIS = "2028-12-31";
const codeNorm = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
const codeGilt = (c) => CODES.has(c) && heuteIso() <= CODES_BIS;

async function boxSeite(req, env, rest, vorschau) {
  const url = new URL(req.url);
  if (rest === "/api/code") { const c = codeNorm(url.searchParams.get("c")); return J({ ok: codeGilt(c), code: c }); }
  const karte = rest.match(/^\/k\/([^/]+)\/?$/i);
  if (karte) { const c = codeNorm(karte[1]); return Response.redirect(url.origin + (vorschau ? "/box-vorschau/" : "/") + (codeGilt(c) ? "?code=" + c : ""), 302); }
  if (rest === "/api/termine") return termineApi(env);
  if (rest === "/api/anfrage" && req.method === "POST") return anfrageApi(req, env);
  if (rest === "/robots.txt") return new Response(vorschau ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\nSitemap: https://www.photo-beat.de/sitemap.xml\n", { headers: { "content-type": "text/plain" } });
  const alt = ALT.find(([m]) => m.test(rest.replace(/\/+$/, "")));
  if (alt) { const [ziel, marke] = alt[1].split("#"); return Response.redirect(url.origin + (vorschau ? "/box-vorschau" : "") + ziel + url.search + (marke ? "#" + marke : ""), 301); }
  if (rest.length > 1 && rest.endsWith("/")) return Response.redirect(url.origin + (vorschau ? "/box-vorschau" : "") + rest.replace(/\/+$/, "") + url.search, 301);
  let pfad = rest === "" || rest === "/" ? "/box/" : "/box" + rest;
  pfad = pfad.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
  let r = await env.ASSETS.fetch(new Request(url.origin + pfad, req));
  if (r.status >= 300 && r.status < 400 && r.headers.get("location")) r = await env.ASSETS.fetch(new Request(new URL(r.headers.get("location"), url.origin), req));
  r = new Response(r.body, r);
  if (vorschau) r.headers.set("x-robots-tag", "noindex, nofollow");
  return r;
}

// Termine (_termine.json): Jeder Tag ist buchbar ("frei"), auf "anfrage" oder "zu" (nicht buchbar).
//   wochentage { "1": "anfrage" }  Regel für alle Montage (0 = Sonntag)
//   tage { "2027-07-05": "zu" }    einzelner Tag, geht vor der Wochentag-Regel
//   gebucht [...] trägt Zusagen ein, angefragt { Tag: "<Anfrage-Datei>" } setzt die Website selbst. Beides geht vor allem anderen.
const TAG = /^\d{4}-\d{2}-\d{2}$/, STUFEN = ["frei", "anfrage", "zu"];
function terminDaten(t) {
  const tage = { ...(t.tage || {}) };
  for (const d of t.gesperrt || []) if (!tage[d]) tage[d] = "zu"; // früheres Format
  return { wochentage: t.wochentage || {}, tage, gebucht: t.gebucht || [], angefragt: t.angefragt || {} };
}
// Gewerbe startet am 1.1.2027: Tage davor sind auf der Website nie buchbar
const ERSTER_TAG = "2027-01-01";
function tagStand(t, d) {
  if (d < ERSTER_TAG) return "zu";
  if (t.gebucht.includes(d) || t.angefragt[d]) return "zu";
  return t.tage[d] || t.wochentage[new Date(d + "T12:00:00Z").getUTCDay()] || "frei";
}
async function terminAendern(env, fn) {
  for (let i = 0; i < 5; i++) {
    const o = await env.BUCKET.get("_termine.json");
    let t = {}; if (o) t = JSON.parse(await o.text());
    t = terminDaten(t);
    if (fn(t) === false) return false;
    const r = await env.BUCKET.put("_termine.json", JSON.stringify(t), { httpMetadata: { contentType: "application/json" }, ...(o ? { onlyIf: { etagMatches: o.etag } } : {}) });
    if (r) return true;
  }
  throw new Error("Termine konnten nicht gespeichert werden");
}
// Tag der Feier aus der Anfrage; Firmen schreiben ihn in ein freies Feld (z. B. 11.12.2027)
function anfrageTag(d) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(d.datum || "")) return d.datum;
  const m = String(d.ort || "").match(/(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d{2})/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}

const heuteIso = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

async function termineApi(env) {
  const t = terminDaten(await jget(env, "_termine.json", {})), belegt = [], anfrage = [];
  for (let d = new Date(heuteIso() + "T12:00:00Z"), n = 0; n < 800; n++, d.setUTCDate(d.getUTCDate() + 1)) {
    const k = d.toISOString().slice(0, 10), st = tagStand(t, k);
    if (st === "zu") belegt.push(k); else if (st === "anfrage") anfrage.push(k);
  }
  return J({ belegt, anfrage });
}

// ---------- Foto per E-Mail und Kontakte für Firmen ----------
// Einstellung pro Event in _config.json: "fotomail":{"art":"aus|wunsch|vorher","firma":"…","datenschutz":"https://…","nutzung":true,"werbung":true}
//   wunsch  Foto ist sofort da, Gast kann es sich zusätzlich schicken lassen
//   vorher  Foto ist unscharf, bis eine E-Mail eingetragen ist
// Kontakte liegen unter kontakte/<ev>/<id>.json, absichtlich NICHT unter events/, denn /img liefert alles unter events/ aus.
// Ohne Freigabe oder Werbe-Ja wird die Adresse nach dem Versand gelöscht. Neuigkeiten zählen erst nach Klick in der E-Mail (Double-Opt-in).
// Nach 90 Tagen werden Kontakte beim nächsten Zugriff gelöscht, beim Löschen des Events sofort.
const GALERIE = "https://galerie.photo-beat.de", FM_MAX_EVENT = 3000, FM_MAX_ADRESSE = 6;
function fotoMailCfg(cfg) {
  const f = (cfg && cfg.fotomail) || {};
  return { art: ["wunsch", "vorher"].includes(f.art) ? f.art : "aus", firma: f.firma || "", datenschutz: f.datenschutz || "", nutzung: f.nutzung === true, werbung: f.werbung === true && !!f.datenschutz };
}
const mailAnGaeste = (env) => !!(env.MAIL_SCHLUESSEL && env.MAIL_ABSENDER);
const hatCookie = (req, n) => (req.headers.get("cookie") || "").split(/;\s*/).some((x) => x === `${n}=1`);
const fotoMailCookie = (ev) => `pbm_${ev}=1; Path=/; Max-Age=${MAXAGE}; HttpOnly; Secure; SameSite=Lax`;
const fmTexte = (F) => ({
  nutzung: `${F.firma} darf dieses Foto auf der eigenen Website, in sozialen Medien und in Drucksachen zeigen. Alle auf dem Foto sind damit einverstanden. Das kann ich jederzeit widerrufen.`,
  werbung: `${F.firma} darf mir Neuigkeiten per E-Mail schicken. Das kann ich jederzeit widerrufen.`,
});

function fotoMailForm(env, F, ev, file) {
  const T = fmTexte(F), vorher = F.art === "vorher", sendet = mailAnGaeste(env);
  const ja = (n, t) => `<label class="ja"><input type="checkbox" name="${n}"><span>${esc(t)} <span class="muted">Freiwillig.</span></span></label>`;
  return `<section class="fm" id="fm"><h2>${vorher ? "Wohin darf dein Foto?" : "Foto per E-Mail"}</h2>
    <p class="muted small" style="margin:0">${vorher ? `Trag deine E-Mail ein, dann ist dein Foto sofort da.${sendet ? " Den Link bekommst du auch per E-Mail." : ""}` : "Wir schicken dir den Link zu deinem Foto."}</p>
    <form><input type="email" name="mail" required autocomplete="email" inputmode="email" placeholder="deine@email.de" aria-label="Deine E-Mail"><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${F.nutzung ? ja("nutzung", T.nutzung) : ""}${F.werbung ? ja("werbung", T.werbung) : ""}
    <button class="btn">${vorher ? "Foto holen" : "Foto schicken"}</button><p class="small" role="status" style="margin:0"></p></form>
    <p class="muted small" style="margin:12px 0 0">Ohne Haken nutzen wir deine Adresse nur für dieses Foto und löschen sie danach. Datenschutz: <a href="${dsLink()}" target="_blank" rel="noopener">Photo Beat</a>${F.datenschutz ? `, <a href="${esc(F.datenschutz)}" target="_blank" rel="noopener">${esc(F.firma)}</a>` : ""}</p></section>
    <script>(()=>{const s=document.getElementById('fm'),f=s.querySelector('form'),t=f.querySelector('[role=status]'),b=f.querySelector('button');f.onsubmit=async e=>{e.preventDefault();b.disabled=true;t.textContent='Einen Moment …';
    try{const d={mail:f.mail.value,website:f.website.value,nutzung:!!(f.nutzung&&f.nutzung.checked),werbung:!!(f.werbung&&f.werbung.checked)};const r=await fetch('/api/fotomail/${ev}/${encodeURIComponent(file)}',{method:'POST',headers:{'content-type':'application/json','x-pb':'1'},body:JSON.stringify(d)});const j=await r.json();
    if(!r.ok){t.textContent=j.fehler||'Das hat nicht geklappt.';b.disabled=false;return}
    if(${vorher}){location.reload();return}f.innerHTML='';const p=document.createElement('p');p.style.margin=0;p.textContent=j.gesendet?'Ist unterwegs. Schau auch in den Spam-Ordner.'+(d.werbung?' Bitte bestätige dort kurz die Neuigkeiten.':''):'Gespeichert. Die E-Mail kommt etwas später.';f.append(p)}catch(x){t.textContent='Keine Verbindung. Bitte noch mal versuchen.';b.disabled=false}}})()</script>`;
}

async function kontakteAufraeumen(env, ev, objs) {
  const alt = objs.filter((o) => Date.now() - +new Date(o.uploaded) > 90 * 864e5).map((o) => o.key);
  for (let i = 0; i < alt.length; i += 1000) await env.BUCKET.delete(alt.slice(i, i + 1000));
  return objs.filter((o) => !alt.includes(o.key));
}

async function fotoMailApi(req, env, ev, raw) {
  if (req.headers.get("x-pb") !== "1") return J({ fehler: "Nicht erlaubt" }, 403);
  const txt = await req.text(); if (txt.length > 2000) return J({ fehler: "Zu groß" }, 413);
  let d, file; try { d = JSON.parse(txt); file = decodeURIComponent(raw); } catch { return J({ fehler: "Ungültig" }, 400); }
  const cfg = await config(env, ev), F = fotoMailCfg(cfg);
  if (!cfg || F.art === "aus" || (F.art === "wunsch" && !mailAnGaeste(env))) return J({ fehler: "Das ist bei diesem Event aus." }, 403);
  if (d.website) return J({ ok: true });
  const mail = String(d.mail || "").trim().toLowerCase();
  if (mail.length > 200 || !/^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]{2,}$/.test(mail)) return J({ fehler: "Bitte prüf deine E-Mail-Adresse." }, 400);
  const [f, k] = await Promise.all([env.BUCKET.head(`events/${ev}/fotos/${file}`), env.BUCKET.head(`events/${ev}/ki/${file}`)]);
  if (!f && !k) return J({ fehler: "Foto nicht gefunden" }, 404);
  const da = await kontakteAufraeumen(env, ev, await listAll(env, `kontakte/${ev}/`));
  const mh = (await sha(`${ev}:${mail}`)).slice(0, 8);
  if (da.length >= FM_MAX_EVENT || da.filter((o) => o.key.startsWith(`kontakte/${ev}/${mh}-`)).length >= FM_MAX_ADRESSE) return J({ fehler: "Für diese Adresse gab es schon genug E-Mails." }, 429);
  const id = `${mh}-${crypto.randomUUID().replace(/-/g, "")}`, zeit = new Date().toISOString(), T = fmTexte(F);
  const kontakt = { mail, foto: file, zeit, ...(F.nutzung && d.nutzung === true ? { nutzung: { text: T.nutzung, zeit } } : {}), ...(F.werbung && d.werbung === true ? { werbung: { text: T.werbung, zeit, bestaetigt: "" } } : {}) };
  await jput(env, `kontakte/${ev}/${id}.json`, kontakt);
  const fehler = await fotoMailSenden(env, F, ev, id, kontakt);
  const a = J({ ok: true, gesendet: !fehler });
  a.headers.set("set-cookie", fotoMailCookie(ev));
  return a;
}

async function fotoMailSenden(env, F, ev, id, k) {
  let fehler = "";
  if (!mailAnGaeste(env)) fehler = "Absender noch nicht eingerichtet";
  else {
    const foto = `${GALERIE}/f/${ev}/${encodeURIComponent(k.foto)}?m=${id}`, ja = `${GALERIE}/ja/${ev}/${id}`;
    const frage = k.werbung && !k.werbung.bestaetigt;
    const text = [`Hallo,`, ``, `hier ist dein Foto aus der Fotobox von ${F.firma}:`, foto, ``, `Der Link funktioniert 90 Tage.`, ...(frage ? [``, `Du möchtest Neuigkeiten von ${F.firma} bekommen? Dann bestätige das bitte hier:`, ja, `Ohne Bestätigung bekommst du keine.`] : []), ...(k.nutzung ? [``, `Du hast erlaubt, dass ${F.firma} das Foto zeigen darf. Widerrufen kannst du das hier:`, ja] : []), ``, `Du hast das nicht angefordert? Dann kannst du diese E-Mail einfach löschen.`, ``, `Photo Beat, Theres Wostratzky, Hilbersdorfer Straße 60, 09131 Chemnitz`].join("\n");
    const kn = (h, t, voll) => `<p style="margin:20px 0"><a href="${h}" style="display:inline-block;padding:14px 24px;border-radius:24px;font-weight:bold;text-decoration:none;${voll ? "background:#1d1e22;color:#ffffff" : "border:2px solid #1d1e22;color:#1d1e22"}">${t}</a></p>`;
    const htm = `<div style="font:16px/1.5 Arial,sans-serif;color:#1d1e22;max-width:520px;margin:0 auto;padding:24px"><p>Hallo,</p><p>hier ist dein Foto aus der Fotobox von ${esc(F.firma)}.</p>${kn(foto, "Foto ansehen", true)}<p style="color:#55585f">Der Link funktioniert 90 Tage.</p>${frage ? `<hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><p>Du möchtest Neuigkeiten von ${esc(F.firma)} bekommen? Dann bestätige das bitte. Ohne Bestätigung bekommst du keine.</p>${kn(ja, "Ja, bestätigen", false)}` : ""}${k.nutzung ? `<p style="color:#55585f">Du hast erlaubt, dass ${esc(F.firma)} das Foto zeigen darf. <a href="${ja}" style="color:#1d1e22">Widerrufen</a></p>` : ""}<p style="color:#6b6d74;font-size:13px;margin-top:28px">Du hast das nicht angefordert? Dann kannst du diese E-Mail einfach löschen.<br>Photo Beat, Theres Wostratzky, Hilbersdorfer Straße 60, 09131 Chemnitz</p></div>`;
    fehler = await mailSenden(env, "Dein Foto aus der Fotobox", text, { an: k.mail, von: `"${F.firma.replace(/["\\\r\n<>]/g, "")} Fotobox" <${env.MAIL_ABSENDER.trim()}>`, antwort: "info@photo-beat.de", html: htm });
  }
  const neu = { ...k, gesendet: fehler ? k.gesendet || "" : new Date().toISOString(), fehler };
  if (!fehler && !k.nutzung && !k.werbung) delete neu.mail; // Adresse wird nicht mehr gebraucht
  await jput(env, `kontakte/${ev}/${id}.json`, neu);
  return fehler;
}

// Link aus der E-Mail: Neuigkeiten bestätigen oder alles widerrufen. Erst der Knopf ändert etwas, weil Virenscanner Links vorab öffnen.
async function fotoMailJa(req, env, ev, id) {
  const key = `kontakte/${ev}/${id}.json`, cfg = await config(env, ev), k = await jget(env, key, null), B = brand(cfg, ev), F = fotoMailCfg(cfg);
  const seite = (t, b) => html(page(t, b, B));
  if (!cfg || !k || !k.mail) return seite("Schon erledigt", `<p class="muted">Deine Adresse ist hier nicht mehr gespeichert.</p>`);
  if (req.method === "POST") {
    const was = (await req.formData()).get("was");
    if (was === "ja" && k.werbung) { k.werbung.bestaetigt = k.werbung.bestaetigt || new Date().toISOString(); await jput(env, key, k); return seite("Bestätigt", `<p>Du bekommst Neuigkeiten von ${esc(F.firma)}.</p>`); }
    if (was === "nein") { await env.BUCKET.delete(key); return seite("Widerrufen", `<p>Deine Adresse und alle Freigaben sind hier gelöscht. Hat ${esc(F.firma)} die Liste schon bekommen, schreib bitte auch kurz an info@photo-beat.de, dann geben wir es weiter.</p>`); }
  }
  return seite("Deine Freigaben", `${k.werbung ? `<p>${esc(k.werbung.text)}</p>${k.werbung.bestaetigt ? `<p class="muted">Bestätigt.</p>` : `<form method="post"><input type="hidden" name="was" value="ja"><button class="btn">Ja, Neuigkeiten bestätigen</button></form>`}` : ""}
    ${k.nutzung ? `<p>${esc(k.nutzung.text)}</p>` : ""}<form method="post" style="margin-top:24px"><input type="hidden" name="was" value="nein"><button class="btn ghost">Alles widerrufen und Adresse löschen</button></form>`);
}

async function adminKontakte(env, ev, csv) {
  const cfg = await config(env, ev);
  if (!cfg) return html(page("Nicht gefunden", `<p><a href="/admin">Zur Übersicht</a></p>`), 404);
  const objs = await kontakteAufraeumen(env, ev, await listAll(env, `kontakte/${ev}/`));
  const L = []; for (let i = 0; i < objs.length; i += 40) L.push(...(await Promise.all(objs.slice(i, i + 40).map(async (o) => ({ id: o.key.split("/").pop().slice(0, -5), k: await jget(env, o.key, {}) })))));
  L.sort((a, b) => (a.k.zeit < b.k.zeit ? 1 : -1));
  const news = L.filter((x) => x.k.mail && x.k.werbung && x.k.werbung.bestaetigt), frei = L.filter((x) => x.k.mail && x.k.nutzung), offen = L.filter((x) => x.k.mail && !x.k.gesendet);
  const zeit = (t) => (t ? new Date(t).toLocaleString("de-DE", { timeZone: "Europe/Berlin" }) : "");
  if (csv === "neuigkeiten" || csv === "fotos") {
    const z = (v) => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const rows = csv === "neuigkeiten" ? [["E-Mail", "Angemeldet", "Bestätigt", "Text der Einwilligung"], ...news.map(({ k }) => [k.mail, zeit(k.werbung.zeit), zeit(k.werbung.bestaetigt), k.werbung.text])]
      : [["Foto", "Link", "Freigegeben von", "Freigegeben am", "Text der Einwilligung"], ...frei.map(({ k }) => [k.foto, `${GALERIE}/img/${encodeURIComponent(`events/${ev}/fotos/${k.foto}`)}`, k.mail, zeit(k.nutzung.zeit), k.nutzung.text])];
    return new Response("\ufeff" + rows.map((r) => r.map(z).join(";")).join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "cache-control": "no-store", "content-disposition": `attachment; filename="${ev}-${csv}.csv"` } });
  }
  return html(page(`Kontakte: ${esc(cfg.title || ev)}`, `<p class="row"><a class="btn ghost" href="/admin/e/${ev}">← Zum Event</a></p>
    <p>${L.length} Fotos angefordert · ${news.length} Adressen für Neuigkeiten bestätigt · ${frei.length} Fotos freigegeben</p>
    <p class="row">${news.length ? `<a class="btn" href="?csv=neuigkeiten">Liste Neuigkeiten (Excel)</a>` : ""} ${frei.length ? `<a class="btn" href="?csv=fotos">Liste freigegebene Fotos (Excel)</a>` : ""}</p>
    <p class="muted small">In der Liste für die Firma stehen nur bestätigte Adressen. Wer nichts angekreuzt hat, wird nach dem Versand gelöscht, alles andere nach 90 Tagen.</p>
    ${offen.length ? `<p class="box small" style="color:#f2c14e">${offen.length} E-Mails sind noch nicht raus. <button class="btn" type="button" id="alle">Jetzt senden</button> <span id="am"></span></p>` : ""}
    ${L.filter((x) => x.k.mail).map(({ id, k }) => `<div class="box"><b>${esc(k.mail)}</b> <span class="muted small">${esc(zeit(k.zeit))}</span>
      <div class="small">${k.gesendet ? "E-Mail gesendet" : `E-Mail offen${k.fehler ? `: ${esc(k.fehler)}` : ""}`}${k.werbung ? ` · Neuigkeiten ${k.werbung.bestaetigt ? "bestätigt" : "noch nicht bestätigt"}` : ""}${k.nutzung ? " · Foto freigegeben" : ""}</div>
      <p class="row" style="margin:10px 0 0"><a class="btn ghost" href="/f/${ev}/${encodeURIComponent(k.foto)}?m=${id}" target="_blank">Foto</a><button class="btn ghost" type="button" data-weg="${id}">Löschen</button></p></div>`).join("") || `<p class="muted">Noch keine Adressen gespeichert.</p>`}
    <style>${ADMIN_CSS}</style>
    <script>const H={'x-pb':'1'},OFFEN=${JSON.stringify(offen.map((x) => x.id))};document.querySelectorAll('[data-weg]').forEach(b=>b.onclick=async()=>{if(!confirm('Adresse und Freigaben löschen?'))return;const r=await fetch('/api/admin/kontakt/${ev}/'+b.dataset.weg,{method:'DELETE',headers:H});if(r.ok)b.closest('.box').remove()});
    const a=document.getElementById('alle');if(a)a.onclick=async()=>{a.disabled=true;let n=0;for(const id of OFFEN){const r=await fetch('/api/admin/kontakt/${ev}/'+id+'/senden',{method:'POST',headers:H});if(!r.ok){document.getElementById('am').textContent=n+' gesendet. '+((await r.json().catch(()=>({}))).fehler||'Fehler');a.disabled=false;return}n++;document.getElementById('am').textContent=n+' von '+OFFEN.length;await new Promise(z=>setTimeout(z,600))}location.reload()}</script>`));
}

// E-Mail an Theres bei neuer Anfrage, über resend.com. Braucht im Pages-Projekt das Secret MAIL_SCHLUESSEL.
// Absender onboarding@resend.dev darf ohne eigene Domain nur an die Adresse des Resend-Kontos senden, also muss das Konto auf MAIL_AN laufen.
// Absichtlich ohne Name und Kontaktdaten: die stehen nur in der Verwaltung.
async function mailSenden(env, betreff, text, o = {}) {
  if (!env.MAIL_SCHLUESSEL) return "MAIL_SCHLUESSEL fehlt in den Cloudflare-Einstellungen";
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", signal: AbortSignal.timeout(5000),
      headers: { authorization: `Bearer ${env.MAIL_SCHLUESSEL.trim()}`, "content-type": "application/json" },
      body: JSON.stringify({ from: o.von || (env.MAIL_ABSENDER ? `Photo Beat Fotobox <${env.MAIL_ABSENDER.trim()}>` : "Photo Beat Box <onboarding@resend.dev>"), to: [o.an || env.MAIL_AN || "info@photo-beat.de"], subject: betreff, text, ...(o.html ? { html: o.html } : {}), ...(o.antwort ? { reply_to: o.antwort } : {}) }) });
    if (r.ok) return "";
    const j = await r.json().catch(() => ({}));
    return `Resend meldet ${r.status}: ${j.message || "unbekannter Fehler"}`;
  } catch { return "Resend ist nicht erreichbar"; }
}
function anfrageMail(d, tag, vorgemerkt) {
  const art = { baukasten: "Box gestaltet", firma: "Firmenanfrage" }[d.art] || "Private Anfrage";
  const datum = tag ? new Date(tag + "T12:00:00Z").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "noch kein Datum";
  const anlass = ["Hochzeit", "Geburtstag", "Kinder & Teens", "Kindergeburtstag", "Familienfest", "Familienfeste", "Mottoparty", "Firmenfeier", "Firmen", "Messe"].includes(d.anlass) ? d.anlass : "";
  const kurz = (v) => (typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim().slice(0, 300) : "");
  const zeilen = [["Datum", datum], ["Anlass", anlass], ["Art", art], ["Welten", kurz(d.welt)], ["Paket", kurz(d.paket)], ["Extras", kurz(d.highlights)], ["Summe", /^\d+$/.test(kurz(d.gesamt)) ? kurz(d.gesamt) + " €" : kurz(d.gesamt)], ["Code", d.geschenk ? `${kurz(d.code)} (Fotoaufgaben geschenkt)` : ""]].filter((z) => z[1]);
  const status = !tag ? "" : vorgemerkt ? "Der Tag ist jetzt vorgemerkt." : "Achtung: Der Tag war schon vergeben oder liegt zurück.";
  const link = "https://photo-beat.pages.dev/admin/anfragen";
  const text = [...zeilen.map((z) => `${z[0]}: ${z[1]}`), status, "", "Name, Kontakt und alle Details:", link].filter((x) => x !== null).join("\n");
  const e = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const html = `<!doctype html><html><body style="margin:0;background:#eef1f2;font-family:Montserrat,Segoe UI,Arial,sans-serif;color:#0c0f10">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f2;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#0c0f10;padding:22px 28px"><span style="color:#7ad9dd;font-weight:800;font-size:13px;letter-spacing:.14em">PHOTO BEAT FOTOBOX</span></td></tr>
<tr><td style="padding:28px 28px 8px"><div style="font-size:13px;color:#5b6468;font-weight:700">Neue Anfrage</div><div style="font-size:24px;font-weight:800;line-height:1.25;margin-top:4px">${e(datum)}</div>${status ? `<div style="margin-top:12px;display:inline-block;background:${vorgemerkt ? "#e3f6f6;color:#136f75" : "#fdecea;color:#9b2c1f"};font-size:13px;font-weight:700;padding:7px 12px;border-radius:99px">${e(status)}</div>` : ""}</td></tr>
<tr><td style="padding:14px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px">${zeilen.filter((z) => z[0] !== "Datum").map((z) => `<tr><td style="padding:9px 0;border-top:1px solid #e6eaeb;color:#5b6468;width:90px;vertical-align:top">${e(z[0])}</td><td style="padding:9px 0;border-top:1px solid #e6eaeb;font-weight:700">${e(z[1])}</td></tr>`).join("")}</table></td></tr>
<tr><td style="padding:10px 28px 30px"><a href="${link}" style="display:inline-block;background:#2aafb5;color:#00191a;text-decoration:none;font-weight:800;font-size:15px;padding:14px 22px;border-radius:99px">Anfrage ansehen</a><div style="font-size:12px;color:#7a8387;margin-top:14px">Name und Kontakt stehen aus Datenschutzgründen nur in der Verwaltung.</div></td></tr>
</table></td></tr></table></body></html>`;
  return [`Neue Anfrage: ${datum}${anlass ? ` · ${anlass}` : ""}`, text, { html }];
}

async function anfrageApi(req, env) {
  const txt = await req.text();
  if (txt.length > 20000) return J({ fehler: "Zu groß" }, 413);
  let d; try { d = JSON.parse(txt); } catch { return J({ fehler: "Ungültig" }, 400); }
  if (d.website) return J({ ok: true }); // Honeypot: Bots bekommen ein falsches OK
  const mail = d.mail || (d.kontakt && d.kontakt.mail) || "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return J({ fehler: "E-Mail fehlt" }, 400);
  delete d.website;
  delete d.geschenk;
  if (d.code) { d.code = codeNorm(d.code); if (d.art !== "firma" && !/^firm/i.test(d.anlass || "") && codeGilt(d.code)) d.geschenk = "Fotoaufgaben"; }
  d.eingang = new Date().toISOString();
  const id = d.eingang.replace(/[:.]/g, "-") + "-" + Math.random().toString(36).slice(2, 7) + ".json";
  await env.BUCKET.put(`anfragen/${id}`, JSON.stringify(d), { httpMetadata: { contentType: "application/json" } });
  // Freien Tag gleich blocken. Klappt das nicht, ist die Anfrage trotzdem gespeichert
  const tag = anfrageTag(d);
  let vorgemerkt = false, aufAnfrage = false;
  if (tag) try { vorgemerkt = await terminAendern(env, (t) => { const st = tagStand(t, tag); if (tag <= heuteIso() || st === "zu") return false; aufAnfrage = st === "anfrage"; t.angefragt[tag] = id; }); } catch {}
  // Klappt die E-Mail nicht, ist die Anfrage trotzdem in der Verwaltung
  try { const f = await mailSenden(env, ...anfrageMail(d, tag, vorgemerkt)); if (f) console.log("Anfrage-Mail:", f); } catch {}
  return J({ ok: true, vorgemerkt, aufAnfrage });
}

async function adminTermine(env) {
  const t = terminDaten(await jget(env, "_termine.json", {}));
  const S = { ...t, angefragt: Object.keys(t.angefragt) };
  const WT = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
  return page("Termine", `
    <p class="row"><a class="btn ghost" href="/admin">← Übersicht</a> <a class="btn ghost" href="/admin/anfragen">Anfragen</a></p>
    <h2>1. Was gilt normalerweise?</h2>
    <p class="muted small">Das gilt für jede Woche, auch in Zukunft.</p>
    <div class="wt">${WT.map((n, k) => { const d = (k + 1) % 7, v = t.wochentage[d] || "frei"; return `<label class="${v}">${n}<select data-wt="${d}"><option value="frei"${v === "frei" ? " selected" : ""}>buchbar</option><option value="anfrage"${v === "anfrage" ? " selected" : ""}>auf Anfrage</option><option value="zu"${v === "zu" ? " selected" : ""}>nicht buchbar</option></select></label>`; }).join("")}</div>
    <h2>2. Einzelne Tage und Urlaub</h2>
    <p class="muted small">Stufe wählen, dann Tage antippen. Nochmal tippen stellt den Tag auf normal zurück.</p>
    <p class="row stufe"><button type="button" data-s="zu" class="zu an">Nicht buchbar</button><button type="button" data-s="anfrage" class="anfrage">Auf Anfrage</button><button type="button" data-s="frei" class="frei">Buchbar</button></p>
    <p class="row zeit"><label>Von <input type="date" id="von"></label><label>bis <input type="date" id="bis"></label><button type="button" class="btn ghost" id="zr">Zeitraum eintragen</button></p>
    <p class="small leg"><i></i>buchbar <i class="anfrage"></i>auf Anfrage <i class="zu"></i>nicht buchbar <i class="offen"></i>Anfrage offen <i class="gebucht"></i>gebucht</p>
    <div id="mon" class="mon"></div>
    <div class="sp"><button class="btn" id="save">Speichern</button> <span class="small" id="msg" aria-live="polite"></span></div>
    <style>${ADMIN_CSS}h2{font-size:20px;margin:30px 0 4px}.wt{display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:8px;margin:12px 0}.wt label{display:grid;gap:6px;background:#1e2024;border-radius:12px;padding:10px;font-weight:700;font-size:14px;border-top:5px solid #2AAFB5}.wt label.anfrage{border-top-color:#8fb7ff}.wt label.zu{border-top-color:#6b7480}.wt select,.zeit input{font:inherit;font-size:16px;min-height:44px;width:100%;box-sizing:border-box;background:#0f1113;color:#fff;border:1px solid #ffffff33;border-radius:8px;padding:0 8px;color-scheme:dark}.zeit{align-items:end}.zeit label{display:grid;gap:4px;font-size:14px;width:165px}
    .stufe button{font:inherit;font-weight:700;min-height:46px;padding:0 18px;border-radius:99px;border:2px solid #ffffff33;background:none;color:inherit;cursor:pointer}.stufe .an.zu{background:#5b6470;border-color:#5b6470}.stufe .an.anfrage{background:#8fb7ff;border-color:#8fb7ff;color:#06152e}.stufe .an.frei{background:#2AAFB5;border-color:#2AAFB5;color:#001516}
    .mon{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}.m h3{margin:0 0 6px;font-size:16px}.g{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}.g span{font-size:11px;text-align:center;opacity:.6}.g button{aspect-ratio:1;border:1px solid #ffffff22;background:none;color:inherit;border-radius:6px;font:inherit;font-size:14px;cursor:pointer}.g button:disabled{opacity:.25;cursor:default}
    .g .anfrage,.leg .anfrage{background:#8fb7ff;color:#06152e}.g .zu,.leg .zu{background:#5b6470;color:#fff}.g .zu{text-decoration:line-through}.g .offen,.leg .offen{background:#f2c14e;color:#1a1200;font-weight:800}.g .gebucht,.leg .gebucht{background:#e0694a;color:#1a0500;font-weight:800}.leg i{display:inline-block;width:15px;height:15px;border-radius:4px;border:1px solid #ffffff44;vertical-align:-2px;margin:0 5px 0 12px}.leg i:first-child{margin-left:0}
    .sp{position:sticky;bottom:0;background:#141518;padding:14px 0;margin-top:20px;border-top:1px solid #ffffff22}</style>
    <script>
    const S=${JSON.stringify(S)};const W=S.wochentage,T=S.tage,B=new Set(S.gebucht),A=new Set(S.angefragt);let neu={wochentage:{},tage:{},gebuchtWeg:[]},stufe='zu',offen=false;
    const $=i=>document.getElementById(i),msg=t=>$('msg').textContent=t,geaendert=t=>{offen=true;msg((t?t+' – ':'')+'noch nicht gespeichert')};
    const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const regel=s=>W[new Date(s+'T12:00').getDay()]||'frei',stand=s=>B.has(s)?'gebucht':A.has(s)?'offen':T[s]||regel(s);
    const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
    const heute=new Date();heute.setHours(0,0,0,0);let h='';
    for(let k=0;k<25;k++){const v=new Date(heute.getFullYear(),heute.getMonth()+k,1);const first=(v.getDay()+6)%7,n=new Date(v.getFullYear(),v.getMonth()+1,0).getDate();
     h+='<div class="m"><h3>'+MON[v.getMonth()]+' '+v.getFullYear()+'</h3><div class="g">'+['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>'<span>'+x+'</span>').join('')+'<span></span>'.repeat(first);
     for(let i=1;i<=n;i++){const d=new Date(v.getFullYear(),v.getMonth(),i);h+='<button data-d="'+iso(d)+'"'+(d<=heute?' disabled':'')+'>'+i+'</button>'}
     h+='</div></div>'}
    $('mon').innerHTML=h;const K=[...document.querySelectorAll('#mon button:not(:disabled)')];
    const NAME={frei:'buchbar',anfrage:'auf Anfrage',zu:'nicht buchbar',offen:'Anfrage offen',gebucht:'gebucht'};
    const malen=()=>K.forEach(b=>{const x=stand(b.dataset.d);b.className=x;b.title=NAME[x]});malen();
    // Entspricht der Tag wieder der Wochentag-Regel, braucht er keinen eigenen Eintrag
    const setz=(s,x)=>{if(x===null||x===regel(s)){delete T[s];neu.tage[s]=null}else{T[s]=x;neu.tage[s]=x}};
    document.querySelectorAll('[data-wt]').forEach(w=>w.onchange=()=>{const v=w.value;if(v==='frei')delete W[w.dataset.wt];else W[w.dataset.wt]=v;neu.wochentage[w.dataset.wt]=v;w.parentElement.className=v;malen();geaendert()});
    document.querySelectorAll('.stufe button').forEach(b=>b.onclick=()=>{stufe=b.dataset.s;document.querySelectorAll('.stufe button').forEach(x=>x.classList.toggle('an',x===b))});
    $('mon').onclick=e=>{const b=e.target.closest('button[data-d]');if(!b||b.disabled)return;const s=b.dataset.d,x=stand(s);
     if(x==='offen')return msg('Für diesen Tag gibt es eine offene Anfrage. Sag unter Anfragen zu oder ab.');
     if(x==='gebucht'){if(!confirm('Dieser Tag ist gebucht. Buchung wirklich entfernen?'))return;B.delete(s);neu.gebuchtWeg.push(s)}
     else setz(s,x===stufe?null:stufe);
     malen();geaendert()};
    $('von').onchange=()=>{if(!$('bis').value||$('bis').value<$('von').value)$('bis').value=$('von').value};
    $('zr').onclick=()=>{const a=$('von').value,z=$('bis').value;if(!a||!z||z<a)return msg('Bitte zuerst „Von“ und „bis“ ausfüllen.');const L=K.filter(b=>b.dataset.d>=a&&b.dataset.d<=z&&!['offen','gebucht'].includes(stand(b.dataset.d))),belegt=K.filter(b=>b.dataset.d>=a&&b.dataset.d<=z).length-L.length;L.forEach(b=>setz(b.dataset.d,stufe));malen();geaendert(L.length+(L.length===1?' Tag ':' Tage ')+NAME[stufe]+(belegt?'. Achtung, '+belegt+' weitere im Zeitraum angefragt oder gebucht':''))};
    $('save').onclick=async()=>{const r=await fetch('/api/admin/termine',{method:'PUT',headers:{'x-pb':'1','content-type':'application/json'},body:JSON.stringify(neu)}).catch(()=>({}));if(r.ok){neu={wochentage:{},tage:{},gebuchtWeg:[]};offen=false}msg(r.ok?'Gespeichert ✓':'Fehler beim Speichern')};
    addEventListener('beforeunload',e=>{if(offen)e.preventDefault()});
    </script>`);
}

async function adminAnfragen(env) {
  const objs = (await listAll(env, "anfragen/")).sort((a, b) => (a.key < b.key ? 1 : -1)).slice(0, 100);
  const liste = await Promise.all(objs.map(async (o) => ({ id: o.key.slice(9), d: await jget(env, o.key, {}) })));
  const ang = (await jget(env, "_termine.json", {})).angefragt || {};
  const b64 = (s) => { const u = new TextEncoder().encode(s); let t = ""; for (const c of u) t += String.fromCharCode(c); return btoa(t); };
  const f = (d, id) => {
    const k = d.kontakt || {};
    const name = d.name || k.name || "", mail = d.mail || k.mail || "", tel = d.tel || k.tel || "";
    const zeilen = [["Art", d.art === "kontakt" ? "Nachricht über photo-beat.de" : d.art === "baukasten" ? "Box gestaltet" : d.art === "firma" ? "Firmenanfrage" : "Kurze Anfrage"], ["Firma", d.firma], ["Datum der Feier", d.datum], ["Anlass", d.anlass], ["Ort", d.ort], ["Paket", d.paket], ["Highlights", Array.isArray(d.highlights) ? d.highlights.join(", ") : d.highlights], ["Code", d.code ? d.code + (d.geschenk ? " → Fotoaufgaben geschenkt" : " → unbekannt oder abgelaufen") : ""], ["Motto-Welt", d.welt], ["Eigenes Design", d.eigen ? "ja" : ""], ["Preis im Formular", d.gesamt], ["Text", d.text], ["Möchte", d.was], ["Wann und wo", d.wann], ["Nachricht", d.msg || d.nachricht], ["Geschrieben auf", d.seite]].filter(([, v]) => v);
    const code = "PBANFRAGE:" + b64(JSON.stringify({ id, name, mail, tel, firma: d.firma || "", datum: d.datum || "", anlass: d.anlass || "", ort: d.ort || "", paket: d.paket || "", highlights: d.highlights || "", eigen: !!d.eigen, welt: d.welt || "", msg: d.msg || d.nachricht || "", gesamt: d.gesamt || "", code: d.code || "", geschenk: !!d.geschenk, art: d.art || "", eingang: d.eingang || "" }));
    return `<b>${esc(name || "Ohne Namen")}</b> <span class="muted small">eingegangen ${esc(new Date(d.eingang).toLocaleString("de-DE", { timeZone: "Europe/Berlin" }))}</span>
      <div class="small"><a href="mailto:${esc(mail)}">${esc(mail)}</a>${tel ? ` · <a href="tel:${esc(tel)}">${esc(tel)}</a>` : ""}</div>
      <table class="small">${zeilen.map(([a, v]) => `<tr><td class="muted">${esc(a)}</td><td>${esc(String(v))}</td></tr>`).join("")}</table>
      <p><button class="btn ghost" data-c="${esc(code)}" onclick="buero(this)">Ins Büro übernehmen</button></p>`;
  };
  return page("Anfragen", `
    <p class="row"><a class="btn ghost" href="/admin">← Übersicht</a> ${env.MAIL_SCHLUESSEL ? `<button class="btn ghost" onclick="testmail(this)">Test-E-Mail senden</button>` : ""}</p>
    ${env.MAIL_SCHLUESSEL ? "" : `<p class="small" style="color:#f2c14e">E-Mail bei neuen Anfragen ist noch aus: Der Schlüssel fehlt in Cloudflare.</p>`}
    ${liste.length ? liste.map((a) => `<div class="box">${f(a.d, a.id)}${Object.values(ang).includes(a.id) ? `<p class="small" style="color:#f2c14e"><b>Der Tag ist geblockt. Auf der Website steht er als vergeben.</b></p><p class="row"><button class="btn" onclick="ja('${esc(a.id)}')">Zusagen, Tag ist gebucht</button> <button class="btn ghost" onclick="del('${esc(a.id)}',this,1)">Absagen, Tag wieder frei</button></p>` : `${a.d.status === "zugesagt" ? `<p class="small" style="color:#2AAFB5"><b>Zugesagt, der Tag ist gebucht.</b></p>` : ""}<p><button class="btn ghost" onclick="del('${esc(a.id)}',this)">Erledigt, löschen</button></p>`}</div>`).join("") : `<p class="muted">Noch keine Anfragen.</p>`}
    <style>${ADMIN_CSS}td{padding:2px 12px 2px 0;vertical-align:top}</style>
    <script>async function buero(b){const c=b.dataset.c;try{await navigator.clipboard.writeText(c);b.textContent='Kopiert – jetzt im Büro einfügen'}catch(_){prompt('Kopieren und im Büro einfügen:',c)}}
    async function testmail(b){b.disabled=true;const r=await fetch('/api/admin/testmail',{method:'POST',headers:{'x-pb':'1'}});b.disabled=false;alert(r.ok?'Gesendet. Schau in dein Postfach, auch in den Spam-Ordner.':(await r.json().catch(()=>({}))).fehler||'Hat nicht geklappt')}
    async function ja(id){const r=await fetch('/api/admin/anfrage/'+id+'/zusagen',{method:'POST',headers:{'x-pb':'1'}});if(r.ok)location.reload();else alert((await r.json().catch(()=>({}))).fehler||'Hat nicht geklappt')}
    async function del(id,b,ab){if(!confirm(ab?'Anfrage löschen und den Tag wieder freigeben? Eine Nachricht geht dabei nicht raus.':'Anfrage löschen? Ein gebuchter Tag bleibt gebucht.'))return;const r=await fetch('/api/admin/anfrage/'+id,{method:'DELETE',headers:{'x-pb':'1'}});if(r.ok)b.closest('.box').remove()}</script>`);
}
