import re,os,glob,html,shutil
from PIL import Image
ALT='/tmp/spiegel/photo-beat.de/'; IMG='/home/claude/photobeat-galerie/site/foto/img/'; D='/home/claude/fotoneu/dist/'; K='/home/claude/fotoneu/assets/'
shutil.rmtree(D,ignore_errors=True);os.makedirs(D);os.symlink(IMG[:-1],D+'img')
for f in ['system.css','system.js','ui/cards.css','ui/ui.js','motion/motion.css','motion/motion.js','layout/layout.css','layout/layout.js','moments/moments.js','moments/lib.js','moments/index.json']:
    if os.path.exists(K+f):os.makedirs(os.path.dirname(D+'kit/'+f),exist_ok=True);shutil.copy(K+f,D+'kit/'+f)
for m in('pinned-chapters','picture-develops'):
    os.makedirs(D+'kit/moments/'+m)
    for x in('moment.js','moment.css','meta.json'):shutil.copy(K+f'moments/{m}/{x}',D+f'kit/moments/{m}/')
os.makedirs(D+'fonts')
for g in(500,700,900):shutil.copy(f'/home/claude/photobeat-galerie/site/box/fonts/montserrat-latin-{g}-normal.woff2',D+'fonts/')
for f in('favicon.ico','favicon.png','apple-touch-icon.png','robots.txt'):shutil.copy(ALT+f,D+f)
G={}
for f in glob.glob(IMG+'*.webp'):
    m=re.match(r'(.+)-(\d+)\.webp$',os.path.basename(f))
    if m:G.setdefault(m[1],[]).append(int(m[2]))
def bild(n,alt,sizes,cls='',extra='loading="lazy"',subj=''):
    w=sorted(G[n]);i=Image.open(f'{IMG}{n}-{w[-1]}.webp');std=next((x for x in w if x>=900),w[-1])
    return f'<img{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} src="/img/{n}-{std}.webp" srcset="{", ".join(f"/img/{n}-{x}.webp {x}w" for x in w)}" sizes="{sizes}" width="{i.width}" height="{i.height}" alt="{html.escape(alt)}" {extra} decoding="async" data-source="client" data-subject="{subj or alt}">'
PF='<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg>'
LOGO='<img src="/img/element-5-300.webp" width="300" height="160" alt="Photo Beat">'
HLOGO='<img src="/img/{0}" width="{1}" height="{2}" alt="Photo Beat">'
CSS=open('/home/claude/fotoneu/src/seite.css').read()
open(D+'seite.css','w').write(CSS);shutil.copy('/home/claude/fotoneu/src/seite.js',D+'seite.js')
AL=[('hochzeit','Ja gesagt','Trauungen, Paare und Feiern','photobeat_hochzeit4','Brautpaar eng umarmt unter einem alten Baum','Hochzeitsfotos'),
 ('people','Gesichter','Porträts, Familien und Freunde','photobeat_people9','Paar vor einer schwarzen Wand mit türkisem und rosa Rauch','Porträts'),
 ('natur','Draußen','Sachsen, Berge und Nachtlicht','photobeat_natur12','Rosa blühende Kirschbäume vor einer Hausreihe','Naturfotos'),
 ('illusion','Schwerelos','Bilder, die euer Auge austricksen','photobeat_illusiont6','Mann schwebt liegend über einem Waldweg','Illusionen'),
 ('grafik','Halb gezeichnet','Fotos, die in Zeichnungen übergehen','photobeat_grafik13','Junge im Schneidersitz, halb Foto und halb Tuschezeichnung','Grafik'),
 ('alles-ausser-normal','Alles außer normal','Mehl, Staub und alte Hallen','photobeat_people20','Paar in einer Wolke aus weißem Mehl','Mehlshooting')]
def kopf(t,d,pfad,akt='',home=False,og='photobeat_hochzeit4-1600.webp',mom=False):
    nav=lambda h,w,k:f'<div class="nav__item"><a class="nav__link" href="{h}"{" aria-current=page" if k==akt else ""}>{w}</a></div>'
    ak=f'<a class="menu-card span-4" href="/album/{{0}}/"><div class="panel">{{1}}</div><span class="t-card">{{2}}</span></a>'
    karten=''.join(ak.format(a[0],bild(a[3],a[4],'400px','frame__img'),a[1]) for a in AL[:3])
    return f'''<!doctype html>
<html lang="de" data-type="service" data-radius="soft" data-buttons="pill" data-motion>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="https://photo-beat.de{pfad}">
<meta property="og:type" content="website"><meta property="og:locale" content="de_DE"><meta property="og:site_name" content="Photo Beat">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="https://photo-beat.de{pfad}">
<meta property="og:image" content="https://photo-beat.de/img/{og}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#f3f5f6"><meta name="site-kind" content="other"><meta name="page-type" content="service">
<link rel="preload" href="/fonts/montserrat-latin-900-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/kit/system.css"><link rel="stylesheet" href="/kit/ui/cards.css"><link rel="stylesheet" href="/kit/motion/motion.css"><link rel="stylesheet" href="/kit/layout/layout.css"><link rel="stylesheet" href="/seite.css">
<script>document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)</script>
{"""<script>document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)</script>
<link rel="modulepreload" href="/kit/moments/moments.js"><link rel="modulepreload" href="/kit/moments/lib.js">""" if mom else ""}
</head>
<body{"" if home else ' class="unter"'}>
<header class="nav"><div class="wrap nav__bar">
  <a class="skip-link" href="#top">Zum Inhalt</a>
  <a class="nav__logo" href="{"#top" if home else "/"}" aria-label="Photo Beat, Startseite"><img src="/img/logo-dunkel-300.webp" width="300" height="160" alt="Photo Beat"></a>
  <nav class="nav__links" aria-label="Hauptmenü">
    {nav("https://photo-beat-box.de/","Fotobox","box")}{nav("/eure-hochzeit/","Hochzeit","hochzeit")}
    <div class="nav__item"><a class="nav__link" href="/albums/"{" aria-current=page" if akt=="fotos" else ""}>Alben <svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      <div class="nav__menu"><div class="wrap grid">{karten}</div></div></div>
    {nav("/about/","Über mich","ich")}{nav("/blog/","Geschichten","blog")}
  </nav>
  <div class="nav__actions"><a class="btn btn--primary" href="{"#anfrage" if home or akt=="hochzeit" else "/#anfrage"}">Termin anfragen</a></div>
  <button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menü"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
</div></header>
'''
def fuss(links=False,js=True):
    L=f'''<div class="closing__links"><div class="grid">
 <div class="span-4 stack-4"><a class="nav__logo" href="/" aria-label="Photo Beat, Startseite"><img src="/img/logo-dunkel-300.webp" width="300" height="160" alt="Photo Beat" loading="lazy"></a><p class="footer__lede">Fotobox und Fotografie aus Chemnitz</p></div>
 <div class="span-2 footer__col"><h3>Fotobox</h3><ul><li><a href="https://photo-beat-box.de/">Fotobox ansehen</a></li></ul></div>
 <div class="span-2 footer__col"><h3>Hochzeit</h3><ul><li><a href="/eure-hochzeit/">Fotografin zur Box</a></li></ul></div>
 <div class="span-2 footer__col"><h3>Alben</h3><ul><li><a href="/albums/">Sechs Alben ansehen</a></li><li><a href="/album/hochzeit/">Ja gesagt</a></li><li><a href="/album/people/">Gesichter</a></li></ul></div>
 <div class="span-2 footer__col"><h3>Photo Beat</h3><ul><li><a href="/about/">Über mich</a></li><li><a href="/blog/">Geschichten</a></li><li><a href="mailto:info@photo-beat.de">E-Mail schreiben</a></li></ul></div>
</div><div class="footer__legal"><span>© 2026 Photo Beat &nbsp; <a href="/impressum/">Impressum</a> &nbsp; <a href="/datenschutzerklarung/">Datenschutz</a></span></div></div>'''
    if not links:
        c=f'''<div class="closing__cta close--photo"><div class="section-head--split"><div><h2 id="close-h">Ein Termin für eure Feier</h2><p class="t-lead">Schreib mir den Tag und den Ort.</p></div><a class="btn btn--primary" href="#anfrage">Termin anfragen{PF}</a></div>
<div class="close__media">{bild("photobeat_hochzeit13","Brautpaar fährt auf einem Tandem über eine Landstraße im Abendlicht","(min-width:640px) 100vw, 180vw")}</div></div>'''
        o=f'<footer class="footer closing" id="contact" aria-labelledby="close-h"><div class="wrap">{c}{L}</div></footer>'
    else:o=f'<footer class="footer unterfuss"><div class="wrap">{L}</div></footer>'
    return o+'\n<script type="module" src="/kit/system.js"></script><script src="/seite.js" defer></script>\n</body></html>'
def feld(i,l,e,typ='text',ac='',voll=False,area=False,pf=True):
    a=f'id="f-{i}" name="{i}"{" required" if pf else ""} aria-describedby="f-{i}-e"'
    inp=f'<textarea {a} rows="4"></textarea>' if area else f'<input {a} type="{typ}" autocomplete="{ac or "off"}"{" inputmode=email" if typ=="email" else ""}>'
    return f'<div class="field{" field--full" if voll else ""}"><label for="f-{i}">{l}</label>{inp}<p class="field__error" id="f-{i}-e" hidden>{e}</p></div>'
FORM=f'''<form class="form" action="/api/kontakt" method="post" data-endpoint="/api/kontakt" data-sent="Deine Terminanfrage ist angekommen. Ich melde mich bei dir." data-failed="Die Anfrage kam nicht an. Deine Angaben stehen noch da, schick sie bitte noch einmal ab." data-fix="Noch offen: {{n}}. Schau bitte auf die markierten Felder." data-sending="Wird gesendet" data-aufgabe novalidate>
<div hidden><label>Website <input name="website" tabindex="-1" autocomplete="off"></label><input type="hidden" name="seite"><input type="hidden" name="pow_salt"><input type="hidden" name="pow_challenge"><input type="hidden" name="pow_signature"><input type="hidden" name="pow_number"></div>
{feld("name","Name","Bitte schreib deinen Namen.",ac="name")}{feld("email","E-Mail","Bitte schreib eine E-Mail-Adresse mit @.",typ="email",ac="email")}
<div class="field"><label for="f-was">Ich möchte</label><select id="f-was" name="was"><option>Fotobox und Fotografin</option><option>Nur die Fotobox</option><option>Etwas anderes</option></select></div>{feld("wann","Datum und Ort","",pf=False)}
{feld("anfrage","Was feierst du","Schreib bitte kurz, was du feierst.",voll=True,area=True)}
<div class="field field--full feld-ja"><label for="f-dsgvo"><input id="f-dsgvo" name="dsgvo" type="checkbox" required aria-describedby="f-dsgvo-e"><span>Photo Beat darf meine Angaben speichern, um mir zu antworten.</span></label><p class="field__error" id="f-dsgvo-e" hidden>Setz bitte den Haken, damit ich dir antworten darf.</p></div>
<div class="btn-row"><button class="btn btn--primary" type="submit">Termin anfragen</button></div>
<p class="form__status" role="status" data-form-status></p>
<p class="t-small muted">Mehr dazu im <a class="link" href="/datenschutzerklarung/">Datenschutz</a>.</p></form>'''
def schreibe(p,s):
    os.makedirs(os.path.dirname(D+p) or D,exist_ok=True);open(D+p,'w').write(s)
# ---------- Startseite
PAKETE=[('Ja-Wort','Ich fotografiere eure Trauung','199 €'),('Wir zwei','Trauung und Paarshooting','349 €'),('Anstoßen','Dazu 2 Stunden auf der Feier','599 €'),('Erster Tanz','Dazu 4 Stunden auf der Feier','999 €')]
UST='Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.'
rows=''.join(f'<li><span class="rows__name">{a}</span><p>{b}</p><span class="rows__value">{c}</span></li>' for a,b,c in PAKETE)
def tile(a,s='(min-width:640px) 630px, 70vw'):return f'<a class="tile span-4" href="/album/{a[0]}/"><div class="tile__media">{bild(a[3],a[4],s)}</div><div class="tile__head"><p class="tn">{a[1]}</p></div></a>'
STIMMEN=[('photobeat_hochzeit40','Anna &amp; Tobias','Hochzeit','Unsere Hochzeitsfotos sind einfach traumhaft! Jeder Moment wurde perfekt eingefangen, ganz natürlich und voller Emotionen. Wir sind so glücklich mit den Bildern und würden dich jederzeit wieder buchen!'),
('photobeat_people20','Sophie &amp; Max','Mehlshooting','Das Mehlshooting war ein unvergessliches Erlebnis! Wir hatten total viel Spaß und die Bilder sind einfach der Wahnsinn. Die Kombination aus Bewegung, Licht und Farben macht sie einzigartig!'),
('photobox_2','Mandy &amp; Rico','Photo Beat Box','Die PhotoBeatBox war das Highlight unserer Feier! Unsere Gäste hatten mega Spaß und die Bilder sind eine super Erinnerung. Es hat einfach alles gepasst – witzig, spontan und unvergesslich!')]
def stimme(b,n,w,t):return f'<figure class="stimme span-4"><blockquote>„{t}“</blockquote><figcaption><img src="/img/{b}-240.webp" width="56" height="56" alt="{n}" loading="lazy" data-source="client" data-subject="{n}"><span><b>{n}</b><br>{w}</span></figcaption></figure>'
start=kopf('Photo Beat: Fotobox und Fotografie aus Chemnitz','Theres bringt ihre selbst gebaute Fotobox auf eure Feier in Chemnitz und Umgebung, ab 249 € am Tag. Nach Absprache fotografiert sie eure Hochzeit dazu.','/',home=True,mom=True)+f'''<!-- type: service
 deal: hero split, nav-mega, close-photo, footer-columns, rhythm dark-band, buttons pill (von der Fotobox-Website statt block), mark: Logo der Kundin
 moments: pinned-chapters (#ablauf), picture-develops (#theres) -->
<main id="top">
<section class="hero hero--split" data-enter aria-labelledby="hero-h"><div class="wrap"><div class="hero-text grid hero__grid">
 <div class="hero__text span-5"><h1 id="hero-h">Fotobox und Fotografie aus Chemnitz</h1>
 <p class="hero__lead">Ich bin Theres. Ich baue meine Fotobox auf eurer Feier auf, ab 249 € am Tag. Nach Absprache bringe ich auch meine Kamera mit.</p>
 <div class="btn-row"><a class="btn btn--primary" href="#anfrage">Termin anfragen{PF}</a><a class="btn btn--secondary" href="https://photo-beat-box.de/">Fotobox ansehen</a></div></div>
 <div class="hero__media span-6 start-7">{bild("photobeat_hochzeit2","Braut und Bräutigam küssen sich in einem herbstlichen Wald","(min-width:1024px) 630px, 100vw",extra='fetchpriority="high" style="--ly-pos:50% 32%"')}</div>
</div></div></section>
<section class="section ground-inverse" id="fotobox" aria-labelledby="box-h"><div class="wrap"><div class="section-head"><h2 id="box-h">Photo Beat Box für eure Feier</h2><p>Eure Gäste drücken ab und halten 15 Sekunden später ihren Druck in der Hand, als Steckbrief, Magazin-Cover oder Videokassette. Ich liefere die Box, baue sie auf und hole sie am nächsten Tag ab.</p><p><a class="link" href="https://photo-beat-box.de/preise">Preise der Fotobox ansehen</a></p></div><div class="grid drucke">{"".join(f'<a class="frame frame--photo m-zoom span-4" href="https://photo-beat-box.de/">{bild(x,a,"(min-width:1024px) 410px, (min-width:640px) 30vw, 100vw","frame__img")}</a>' for x,a in [("fotobox-saloon","Druck im Stil eines Steckbriefs mit Theres"),("fotobox-magazin","Druck im Stil eines Magazins mit Theres auf dem Titel"),("fotobox-druck","Druck im Stil einer Videokassette mit Theres")])}</div></div></section>
<section class="section" id="preise" aria-labelledby="preise-h"><div class="wrap grid grid--top"><div class="span-6"><div class="section-head"><h2 id="preise-h">Fotografin zur Fotobox dazu</h2><p>Über 100 Hochzeiten habe ich fotografiert. Heute komme ich nach Absprache mit der Kamera, am liebsten zu Feiern mit meiner Box.</p></div><ul class="rows">{rows}</ul><p class="nachsatz"><a class="link" href="/eure-hochzeit/">Pakete vergleichen</a></p><p class="t-small muted ustz">Preise zusätzlich zur Fotobox. {UST}</p></div><div class="frame frame--photo span-6 start-7 preisbild">{bild("photobeat_hochzeit27","Braut lacht, ein Mädchen bestaunt den Ring","(min-width:1024px) 630px, 100vw","frame__img")}</div></div></section>
<section class="section g2" id="alben" aria-labelledby="alben-h"><div class="wrap"><div class="group"><div class="section-head"><h2 id="alben-h">Fotos aus sechs Alben</h2></div><div class="grid">{tile(AL[0])}{tile(AL[1])}{tile(AL[2],"(min-width:640px) 630px, 150vw")}</div></div><div class="grid">{tile(AL[3])}{tile(AL[4])}{tile(AL[5],"(min-width:640px) 630px, 150vw")}</div></div></section>
<section class="section" id="ablauf" style="--h: 2" data-moment="pinned-chapters" aria-labelledby="ablauf-h"><div class="wrap mo-pc__grid"><div class="mo-pc__text"><h2 id="ablauf-h">So läuft eure Feier ab</h2><ol class="mo-pc__steps">
 <li class="mo-pc__step"><h3>Termin und Ort klären</h3><p>Ihr schickt mir euer Datum. Ich prüfe den Tag, dann besprechen wir am Telefon oder per Video, was ihr braucht.</p><figure class="mo-pc__visual">{bild("photobeat_hochzeit17","Braut lässt sich vor der Trauung schminken","(min-width:1024px) 630px, 100vw")}</figure></li>
 <li class="mo-pc__step"><h3>Fotobox aufbauen und feiern</h3><p>Ich baue die Box auf und erkläre sie euch. Habt ihr mich auch als Fotografin gebucht, begleite ich eure Trauung.</p><figure class="mo-pc__visual">{bild("photobeat_hochzeit28","Gäste werfen Seifenblasen und Blüten auf das Brautpaar","(min-width:1024px) 630px, 100vw")}</figure></li>
 <li class="mo-pc__step"><h3>Bilder behalten</h3><p>Die Fotos aus der Box liegen 90 Tage in eurer Online-Galerie. Meine Kamerabilder bekommt ihr bearbeitet auf einem USB-Stick.</p><figure class="mo-pc__visual">{bild("photobeat_hochzeit15","Brautpaar hält sich Sofortbilder vor die Augen","(min-width:1024px) 630px, 100vw")}</figure></li>
</ol></div><div class="mo-pc__visuals frame"></div></div></section>
<section class="section ground-surface" id="stimmen" aria-labelledby="stimmen-h"><div class="wrap"><div class="section-head"><h2 id="stimmen-h">Stimmen von drei Paaren</h2></div><div class="grid stimmen">{"".join(stimme(*x) for x in STIMMEN)}</div></div></section>
<section class="section" id="theres" aria-labelledby="theres-h"><div class="wrap grid grid--top"><div class="span-5 stack-5"><h2 id="theres-h">Theres hinter der Kamera</h2><p class="t-lead">Ich kam über den Radsport zum Fotografieren: Jemand musste die Trainingslager und Rennen festhalten.</p><p>2014 habe ich meine erste Hochzeit fotografiert. Die Fotobox habe ich vor über zehn Jahren gebaut, weil eure Gäste genauso viel Freude am Fotografieren haben sollen wie ich. Seit zwei Jahren baue ich sie um und gestalte neue Motto-Welten.</p><p><a class="link" href="/about/">Mehr über mich lesen</a></p></div><figure class="develop span-6 start-7" data-moment="picture-develops">{bild("theres-portrait","Theres lacht mit Brille und grüner Jacke vor dichtem Laub","(min-width:1024px) 630px, 100vw")}</figure></div></section>
<section class="section" id="anfrage" aria-labelledby="anfrage-h"><div class="wrap grid grid--top"><div class="span-6"><div class="section-head"><h2 id="anfrage-h">Termin für eure Feier anfragen</h2></div><div class="formfeld">{FORM}</div></div><figure class="anfragebild span-6 start-7">{bild("photobeat_people24","Zehn Freunde stecken lachend die Köpfe zusammen","(min-width:1024px) 1100px, 170vw")}</figure></div></section>
</main>
'''+fuss()
schreibe('index.html',start)
# ---------- Unterseiten
def innen(t,d,p,akt,inhalt,og='photobeat_hochzeit4-1600.webp'):schreibe(p.strip('/')+'/index.html' if p!='/404' else '404.html',kopf(t,d,p,akt,og=og)+f'<main id="top">{inhalt}</main>'+fuss(True))
innen('Alben: Hochzeit, Porträt, Natur und mehr | Photo Beat','Sechs Alben von Photo Beat aus Chemnitz: Hochzeiten, Porträts, Natur, Illusionen und Grafik.','/albums/','fotos',f'<div class="wrap kopf"><h1>Fotos aus sechs Alben</h1></div><div class="wrap grid alben">'+''.join(f'<a class="tile span-6" href="/album/{a[0]}/"><div class="tile__media">{bild(a[3],a[4],"(min-width:640px) 630px, 90vw",extra="loading=eager" if i<2 else "loading=lazy")}</div><div class="tile__head"><h2 class="t-h3">{a[1]}</h2></div><p>{a[2]}</p></a>' for i,a in enumerate(AL))+'</div>')
for k,(slug,n,txt,_,_,art) in enumerate(AL):
    s=open(ALT+f'album/{slug}/index.html').read();b=[re.sub(r'-\d+$','',x) for x in re.findall(r'<a href="/img/([^"]+)\.webp" data-lb',s)]
    nx=AL[(k+1)%6]
    innen(f'{art} aus Chemnitz: Album {n} | Photo Beat',f'{art} von Theres aus Chemnitz. Im Album {n} findest du {len(b)} Bilder: {txt}.',f'/album/{slug}/','fotos',f'<div class="wrap kopf"><p class="zurueck"><a class="link" href="/albums/">Alle Alben</a></p><h1>{n}</h1><p class="t-lead">{art}: {txt}</p></div><div class="wrap mauer" data-gallery>'+''.join(f'<a class="m-zoom" href="/img/{x}-{max(G[x])}.webp" data-lb>{bild(x,f"{n}, Foto {j+1}","(min-width:1024px) 410px, 50vw",extra="loading=eager" if j<4 else "loading=lazy")}</a>' for j,x in enumerate(b))+f'</div><div class="wrap weiter"><a class="btn btn--secondary" href="/album/{nx[0]}/">Album {nx[1]} ansehen</a></div>',og=f'{b[0]}-{max(G[b[0]])}.webp')
INKL=['Vorgespräch am Telefon oder per Video','Bearbeitete Bilder in voller Auflösung auf einem USB-Stick','Online-Galerie mit Passwort für 4 Wochen']
PK=[('Ja-Wort','199 €','Ich fotografiere eure Trauung, von den ersten Tränen bis zum Kuss.',['Trauung']),('Wir zwei','349 €','Nach der Trauung gehen wir zu dritt los und machen eure Paarbilder.',['Trauung','Paarshooting']),('Anstoßen','599 €','Ich bleibe zu den Glückwünschen und fotografiere eure Gäste.',['Trauung','Paarshooting','2 Stunden auf der Feier']),('Erster Tanz','999 €','Ich begleite euch bis in den Abend.',['Trauung','Paarshooting','4 Stunden auf der Feier'])]
karten=''.join(f'<article class="card paket"><h3>{a}</h3><p class="paket__preis">{p}</p><p>{t}</p><ul>{"".join(f"<li>{x}</li>" for x in l)}</ul></article>' for a,p,t,l in PK)
innen('Fotobox und Fotografin für eure Hochzeit in Chemnitz | Photo Beat','Theres bringt die Photo Beat Box auf eure Hochzeit und fotografiert nach Absprache dazu. Vier Pakete von 199 € bis 999 €, Fotobox ab 249 €.','/eure-hochzeit/','hochzeit',f'''<div class="wrap grid grid--top kopf hzkopf"><div class="span-5"><h1>Fotobox und Fotografin für eure Hochzeit</h1><p class="t-lead">Eure Gäste feiern an der Photo Beat Box. Ich fotografiere euch. Nach über 100 Hochzeiten weiß ich, wann ich nah rangehe und wann ich mich zurückhalte.</p><div class="btn-row"><a class="btn btn--primary" href="#anfrage">Termin anfragen{PF}</a><a class="btn btn--secondary" href="/album/hochzeit/">Album ansehen</a></div></div><div class="frame frame--photo span-6 start-7">{bild("photobeat_hochzeit5","Zwei Bräute küssen sich neben einem rot-weißen VW Bus mit Blumengirlande","(min-width:1024px) 630px, 100vw","frame__img",'fetchpriority="high"')}</div></div>
<div class="wrap block grid grid--top"><div class="span-5"><h2>Fotografin nach Absprache</h2></div><div class="span-6 start-7 text"><p>Photo Beat dreht sich heute um die Fotobox. Deshalb nehme ich nur wenige Termine als Fotografin an, am liebsten zusammen mit der Box. Dann kenne ich euren Ablauf und ihr habt eine Ansprechpartnerin für beides.</p><p>Ihr braucht nur Fotos? Fragt mich trotzdem. Passt es in meinen Kalender, finden wir einen Weg.</p></div></div>
<div class="wrap block"><h2>Vier Pakete zur Fotobox dazu</h2><div class="pakete">{karten}</div><div class="inkl"><h3>In allen vier Paketen</h3><ul>{"".join(f"<li>{x}</li>" for x in INKL)}</ul></div><p class="beispiel">Ein Beispiel: Die Fotobox mit 200 Sofortdrucken kostet 319 € am Tag. Mit dem Paket Ja-Wort zahlt ihr zusammen 518 €. <a class="link" href="https://photo-beat-box.de/preise">Preise der Fotobox ansehen</a></p><p class="t-small muted">{UST}</p></div>
<div class="wrap block bilder4">{"".join(f'<div class="frame frame--photo">{bild(x,a,"(min-width:640px) 25vw, 50vw","frame__img")}</div>' for x,a in [("photobeat_hochzeit3","Brautpaar tanzt im Nebel"),("photobeat_hochzeit22","Braut küsst den Bräutigam, der auf einem Stuhl steht"),("photobeat_hochzeit44","Paar vor einer Burgmauer"),("photobeat_hochzeit45","Braut und Bräutigam schauen lachend nach oben")])}</div>
<div class="wrap block grid grid--top"><div class="span-5"><h2>Vom Datum bis zum USB-Stick</h2></div><ol class="ablauf span-6 start-7"><li><h3>Ihr schickt mir euer Datum</h3><p>Schreibt dazu, wo ihr feiert und was euch wichtig ist.</p></li><li><h3>Wir lernen uns kennen</h3><p>Habe ich Zeit, schicke ich euch einen unverbindlichen Vertrag zum Prüfen. Vor der Hochzeit gehen wir den Tag am Telefon, per Video oder bei einem Treffen durch.</p></li><li><h3>Ihr heiratet</h3><p>Ich baue die Box auf und fotografiere euch, so lange wir es ausgemacht haben. Posieren müsst ihr nur beim Paarshooting.</p></li><li><h3>Ihr bekommt eure Bilder</h3><p>Ich bearbeite die Fotos und schicke euch den USB-Stick. Den Link zur Galerie könnt ihr mit Familie und Freunden teilen.</p></li></ol></div>
<div class="wrap block grid grid--top" id="anfrage"><div class="span-5"><h2>Termin für eure Hochzeit</h2><p class="t-lead">Schickt mir Datum und Ort. Ich sage euch, ob ich Zeit habe.</p></div><div class="span-6 start-7 formfeld">{FORM}</div></div>''',og='photobeat_hochzeit5-1600.webp')
FR=[('Wie möchtest du nie genannt werden?','Theresa.'),('Was willst du im nächsten Leben werden?','Eine Katze.'),('Warum Photo Beat?','Weil Fotos Herzensangelegenheiten sind.'),('Was ist dein Albtraum auf einer Hochzeit?','Tante Erna, die mit ihrem iPad genau vor meiner Linse steht.'),('Welches Objektiv wärst du?','Ein 35 mm. Ich behalte den Überblick und bin nah dran.'),('Womit kann man dich bestechen?','Mit Torte.')]
innen('Über mich: Theres von Photo Beat aus Chemnitz','Theres hat über 100 Hochzeiten fotografiert und ihre Fotobox selbst gebaut. So kam sie vom Radsport zur Photo Beat Box.','/about/','ich',f'''<div class="wrap grid grid--top kopf"><div class="span-5"><h1>Ich bin Theres</h1><p class="t-lead">Ich fotografiere in Chemnitz und habe die Photo Beat Box gebaut.</p></div><div class="frame frame--photo span-6 start-7 hochkant">{bild("theres-portrait","Theres lacht mit Brille und grüner Jacke vor dichtem Laub","(min-width:1024px) 630px, 100vw","frame__img",'fetchpriority="high"')}</div></div>
<div class="wrap block grid grid--top"><div class="span-5"><h2>Vom Radsport zur Hochzeit</h2></div><div class="span-6 start-7 text"><p>Im Trainingslager und bei Rennen musste jemand die besonderen Momente festhalten. Das war meistens ich.</p><p>2014 habe ich mit einer Kollegin Photo Beat gegründet und meine erste Hochzeit fotografiert. Ich war davor selbst noch auf keiner gewesen. Seitdem standen über 100 Paare vor meiner Kamera.</p><p>Später haben sich unsere Wege getrennt und ich habe allein weitergemacht. Als mein Sohn kam, habe ich die Kamera weggelegt und eine lange Pause gemacht.</p></div></div>
<div class="wrap block grid grid--top"><div class="span-5"><h2>Meine selbst gebaute Fotobox</h2></div><div class="span-6 start-7 text"><p>Die Photo Beat Box habe ich vor über zehn Jahren gebaut. Ich wollte, dass eure Gäste dieselbe Freude am Fotografieren haben wie ich.</p><p>Sie stand lange still. Vor zwei Jahren habe ich sie wieder hervorgeholt und gemerkt, wie viele von euch so etwas suchen. Seitdem baue ich sie um, gestalte Motto-Welten und teste die Drucke an mir selbst.</p><p><a class="link" href="https://photo-beat-box.de/">Fotobox ansehen</a></p></div></div>
<div class="wrap block grid grid--top"><div class="span-5"><h2>Fotografie heute</h2></div><div class="span-6 start-7 text"><p>Mit der Kamera komme ich nach Absprache, am liebsten zu Feiern mit meiner Box. Schreib mir euer Datum, dann schaue ich in den Kalender.</p><p><a class="link" href="/eure-hochzeit/">Pakete vergleichen</a></p></div></div>
<div class="wrap block bilder3">{"".join(f'<div class="frame frame--photo">{bild(x,a,"(min-width:640px) 33vw, 100vw","frame__img")}</div>' for x,a in [("img_8086-scaled","Theres mit Sonnenbrille vor einer Ziegelwand"),("photobeat_people4","Theres hält eine brennende Wunderkerze"),("0459-abrux-dsc02960","Theres in weißem Hemd mit Blumenstrauß")])}</div>
<div class="wrap block grid grid--top"><div class="span-5"><h2>Sechs schnelle Fragen</h2></div><div class="faq span-6 start-7">{"".join(f'<div class="faq__item"><h3>{q}</h3><p>{a}</p></div>' for q,a in FR)}</div></div>''',og='theres-portrait-1000.webp')
# ---------- Blog
exec(open('/home/claude/fotoneu/src/blog.py').read())
# ---------- Recht und Kleines
for slug,t,d in [('impressum','Impressum | Photo Beat','Anbieter und Kontakt von Photo Beat aus Chemnitz.'),('datenschutzerklarung','Datenschutz | Photo Beat','Wie Photo Beat mit deinen Daten umgeht.'),('cookie-richtlinie-eu','Cookies | Photo Beat','Diese Website setzt keine Cookies.')]:
    s=open(f'/home/claude/fotoneu/alt/{slug}/index.html').read() if slug!='datenschutzerklarung' else open('/home/claude/fotoneu/src/datenschutz.html').read()
    m=s[s.index('<main'):s.index('</main>')];m=m[m.index('>')+1:];m=re.sub(r'<(style|svg).*?</\1>','',m,flags=re.S);m=re.sub(r'</?(?:div|section|header|article|span)[^>]*>','',m);m=re.sub(r'<(h\d|p|ul|ol|li|strong|em|br)\s[^>]*>',r'<\1>',m)
    m=re.sub(r'<(/?)h1>',r'<\1h2>',m) if m.count('<h1')>1 else m
    if '<h1' not in m:m=re.sub(r'<h2>(.*?)</h2>',r'<h1>\1</h1>',m,count=1,flags=re.S)
    m=re.sub(r'<h1>.*?</h1>','<h1>'+{'impressum':'Impressum','datenschutzerklarung':'Datenschutzerklärung'}.get(slug,'Cookies')+'</h1>',m,count=1,flags=re.S)
    innen(t,d,f'/{slug}/','',f'<div class="wrap recht">{m}</div>')
innen('Danke für deine Anfrage | Photo Beat','Deine Nachricht an Photo Beat ist angekommen.','/danke/','','<div class="wrap kopf leer"><h1>Deine Anfrage ist da</h1><p class="t-lead">Ich schaue in den Kalender und melde mich bei dir.</p><div class="btn-row"><a class="btn btn--primary" href="/albums/">Fotos ansehen</a></div></div>')
innen('Seite nicht gefunden | Photo Beat','Diese Seite gibt es bei Photo Beat nicht.','/404','','<div class="wrap kopf leer"><h1>Dieses Bild ist nichts geworden</h1><p class="t-lead">Die Seite gibt es nicht. Die Alben schon.</p><div class="btn-row"><a class="btn btn--primary" href="/albums/">Fotos ansehen</a></div></div>')
S=['/','/eure-hochzeit/','/albums/']+[f'/album/{a[0]}/' for a in AL]+['/about/','/blog/']+[f'/{p[0]}/' for p in POSTS]
schreibe('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>https://photo-beat.de{x}</loc></url>\n' for x in S)+'</urlset>\n')
os.makedirs(D+'photobeatbox');shutil.copy('/home/claude/fotoneu/alt/photobeatbox/index.html',D+'photobeatbox/index.html');[(os.makedirs(D+x,exist_ok=True),shutil.copy('/home/claude/fotoneu/alt/'+x+'/site.'+x,D+x+'/')) for x in('css','js')]
for g in(300,):shutil.copy(f'/home/claude/photobeat-galerie/site/box/fonts/montserrat-latin-{g}-normal.woff2',D+'fonts/')
print(len(glob.glob(D+'**/*.html',recursive=True)),'Seiten')
