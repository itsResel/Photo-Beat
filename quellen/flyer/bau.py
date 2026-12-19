import segno,json,sys,io,re
U=json.load(open('urls.json')) if len(sys.argv)>1 else {}
def u(n):return U.get(n) or '../a/'+n
q=segno.make('https://photo-beat.de/',error='m');b=io.BytesIO();q.save(b,kind='svg',xmldecl=False,svgns=False,border=0,scale=1);QP=re.search(r' d="([^"]+)"',b.getvalue().decode())[1];QS=q.symbol_size(border=0)[0]
K='font-family: Montserrat, Arial, sans-serif'
def seite(name,title,body):
    s=f'''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;500;700;900&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":582,"height":816}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
    open(f'project/{name}.dc.html','w').write(s)
def puls(x,ys,y0,y1,k,farbe,w):
    d=f'M{x} {y0}'
    for y in ys:d+=f'V{y-46*k:.1f}l{14*k:.1f} {12*k:.1f}l{-14*k:.1f} {10*k:.1f}l{-22*k:.1f} {8*k:.1f}l{74*k:.1f} {14*k:.1f}l{-92*k:.1f} {16*k:.1f}l{40*k:.1f} {10*k:.1f}V{y+46*k:.1f}'
    return f'<svg aria-hidden="true" viewBox="0 0 582 816" style="position: absolute; left: 0; top: 0; width: 582px; height: 816px"><path d="{d}V{y1}" fill="none" stroke="{farbe}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"></path></svg>'
def vorn(name,title,h1,gr,stat,unten,dach=''):
    top=40;hh=len(h1)*gr*.98
    t0=268;dy=158;H=''
    for i,(zeit,satz,druck,alt) in enumerate(stat):
        y=t0+i*dy;li=i%2==0
        px=26 if li else 316
        H+=f'<div style="position: absolute; left: {px}px; top: {y-62}px; width: 240px; box-sizing: border-box; padding: 8px 8px 24px; background: #ffffff; box-shadow: 0 12px 26px rgba(0,0,0,.6); transform: rotate({-2.4 if li else 2.2}deg)"><img src="{u("druck-"+druck+".webp")}" alt="{alt}" style="display: block; width: 224px; height: 149px; object-fit: cover"></div>'
        H+=f'<div style="position: absolute; left: {344 if li else 40}px; top: {y-26}px; width: {198 if li else 204}px; text-align: {"left" if li else "right"}"><p style="margin: 0; font-size: 42px; line-height: 1; font-weight: 900; letter-spacing: -1.6px; color: #7fe3e7">{zeit}</p><p style="margin: 7px 0 0; font-size: 18px; line-height: 1.25; font-weight: 700; color: #ffffff">{satz}</p></div>'
    h=''.join(f'<span style="display: block; font-weight: {w}">{t}</span>' for t,w in h1)
    seite(name,title,f'''<div style="width: 582px; height: 816px; position: relative; overflow: hidden; background: #07090a; color: #ffffff; {K}">
{puls(291,[t0+i*dy for i in range(3)],196,742,.82,'#2AAFB5',4)}
<h1 style="position: absolute; left: 40px; top: {top}px; width: 510px; margin: 0; font-size: {gr}px; line-height: .98; letter-spacing: {-.04*gr:.1f}px">{h}</h1>
{H}
<div style="position: absolute; left: 0; bottom: 0; width: 582px; height: 74px; box-sizing: border-box; padding: 0 40px 11px; background: #2AAFB5; color: #001516; display: flex; align-items: center; justify-content: space-between"><span style="font-size: 24px; font-weight: 900; letter-spacing: -.5px">photo-beat.de</span><span style="font-size: 16px; font-weight: 700">{unten}</span></div>
</div>''')
def hinten(name,title,h1,stat,pak,extra,frage,sie=False):
    ys=[];H='';t0=128;dy=70
    for i,(z,s) in enumerate(stat):
        y=t0+i*dy;ys.append(y)
        H+=f'<div style="position: absolute; left: 92px; top: {y-17}px; width: 450px"><p style="margin: 0; font-size: 24px; line-height: 1; font-weight: 900; letter-spacing: -.7px; color: #136f75">{z}</p><p style="margin: 5px 0 0; font-size: 15px; line-height: 1.35; font-weight: 500; color: #0c0f10">{s}</p></div>'
    P=''.join(f'<div style="display: flex; flex-direction: column; gap: 3px; padding-top: 10px; border-top: 3px solid {"#2AAFB5" if i==1 else "#0c0f10"}"><span style="font-size: 15px; font-weight: 700">{a}</span><span style="white-space: nowrap; font-size: 33px; line-height: 1; font-weight: 900; letter-spacing: -1.4px">{c.replace("ab ","<small style=\"font-size: 16px; letter-spacing: 0; font-weight: 700\">ab </small>").replace(" €","&nbsp;€")}</span><span style="font-size: 13px; line-height: 1.3; font-weight: 500">{t}</span></div>' for i,(a,c,t) in enumerate(pak))
    seite(name,title,f'''<div style="width: 582px; height: 816px; position: relative; overflow: hidden; background: #f3f5f6; color: #0c0f10; {K}">
{puls(56,ys,0,608,.5,'#2AAFB5',4)}
<h2 style="position: absolute; left: 92px; top: 40px; width: 360px; margin: 0; font-size: 34px; line-height: 1; font-weight: 900; letter-spacing: -1.5px">{h1}</h2>
<img src="{u('logo-dunkel.webp')}" alt="Photo Beat" style="position: absolute; left: 456px; top: 32px; width: 88px; height: auto">
{H}
<div style="position: absolute; left: 92px; top: 416px; width: 450px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px">{P}</div>
<p style="position: absolute; left: 92px; top: 538px; width: 450px; margin: 0; font-size: 13.5px; line-height: 1.45; font-weight: 500">{extra}</p>
<div style="position: absolute; left: 0; bottom: 0; width: 582px; height: 208px; box-sizing: border-box; padding: 26px 40px 0; background: #07090a; color: #ffffff; display: flex; gap: 24px">
<div style="flex: none; width: 112px; height: 112px; padding: 9px; box-sizing: border-box; background: #ffffff; border-radius: 8px"><svg role="img" aria-label="QR-Code zu photo-beat.de" viewBox="0 0 {QS} {QS}" style="display: block; width: 94px; height: 94px"><path d="{QP}" fill="none" stroke="#000000"></path></svg></div>
<div style="flex: 1"><p style="margin: 0; font-size: 25px; line-height: 1.05; font-weight: 900; letter-spacing: -.8px">{frage}</p><p style="margin: 9px 0 0; font-size: 19px; line-height: 1.35; font-weight: 700; color: #7fe3e7">photo-beat.de</p><p style="margin: 2px 0 0; font-size: 15px; line-height: 1.4; font-weight: 700">WhatsApp und Telefon 0157 7813 4202</p><p style="margin: 0; font-size: 15px; line-height: 1.4; font-weight: 500">info@photo-beat.de</p></div>
<p style="position: absolute; left: 40px; bottom: 25px; width: 502px; margin: 0; font-size: 10.5px; line-height: 1.4; font-weight: 500; color: #c3cbce">Theres Wostratzky, Photo Beat, Hilbersdorfer Straße 60, 09131 Chemnitz. Gemäß § 19 UStG wird keine Umsatzsteuer berechnet. Personen auf den Beispieldrucken: KI-generiert.</p>
</div>
</div>''')
PR=[('Digital','249 €','Fotos per QR-Code und Online-Galerie'),('Druck 200','319 €','dazu bis zu 200 Sofortdrucke'),('Druck 400','369 €','dazu bis zu 400 Sofortdrucke')]
HL='Dazu buchbar: KI-Bilder 59 €, Fotoaufgaben 29 €, Erinnerungs-Paket 59&nbsp;€, alle drei 129&nbsp;€.'
AN='Tagespreis mit Aufbau und Abbau. Anfahrt bis 15 km frei.'
vorn('Neu_AlleVorne','Für alle, Vorderseite',[('Fotobox mit',300),('Herzschlag.',900)],72,[('19:00','Alle schauen erst mal zu.','comic','Druck im Comic-Stil mit vier lachenden Gästen'),('21:30','Vor der Box steht eine Schlange.','levelup','Druck im Stil eines Computerspiels: Level 40'),('00:15','„Nur noch ein Bild!“','saloon','Druck als Steckbrief aus dem Wilden Westen')],'Chemnitz und Umgebung')
hinten('Neu_AlleHinten','Für alle, Rückseite','So läuft euer Fest',[('Davor','Ihr wählt aus über 20 Motto-Welten, mit euren Namen.'),('Am Tag','Ich baue die Box auf und zeige euch, wie sie funktioniert.'),('Am Abend','Alle drücken ab. Nach 15 Sekunden ist der Druck fertig.'),('Danach','Abbau am nächsten Tag. Eure Galerie ist 90 Tage online.')],PR,HL+'<br>'+AN,'Ist euer Tag noch frei?')
vorn('Neu_HochzeitVorne','Hochzeit, Vorderseite',[('Ja! Und jetzt',300),('alle aufs Bild.',900)],66,[('16:00','Das erste Bild gehört euch.','film','Druck im Stil eines Filmplakats: Anna und Max'),('20:30','Eure Gäste finden die Brillen.','polaroid','Druck im Polaroid-Stil mit vier lachenden Gästen'),('00:15','Die Letzten wollen noch eins.','block','Druck in Blau und Koralle mit den Namen Anna und Max')],'Chemnitz und Umgebung')
hinten('Neu_HochzeitHinten','Hochzeit, Rückseite','So läuft eure Feier',[('Davor','Schickt mir eure Einladung, ich gestalte passend dazu.'),('Am Tag','Ich baue die Box auf und zeige euren Trauzeugen alles.'),('Am Abend','Alle drücken ab. Nach 15 Sekunden ist der Druck fertig.'),('Danach','Abbau am nächsten Tag. Eure Galerie ist 90 Tage online.')],PR,'Im Erinnerungs-Paket (59 €) schreiben Gäste am Touchscreen Grüße zu ihren Fotos. '+AN+' <b>Fotografin dazu? Nach Absprache, ab 199 €.</b>','Ist euer Tag noch frei?')
vorn('Neu_FeiernVorne','Feiern, Vorderseite',[('Drück <b style="font-weight: 900">ab!</b>',300)],100,[('15:00','Erst sind die Kinder dran.','space','Druck im Weltraum-Stil mit verkleideten Kindern'),('20:00','Dann die Großen.','vhs','Druck im Stil einer Videokassette aus den 80ern'),('23:45','Wer zu lange tanzt, wird gesucht.','saloon','Druck als Steckbrief aus dem Wilden Westen')],'Chemnitz und Umgebung')
hinten('Neu_FeiernHinten','Feiern, Rückseite','So läuft deine Party',[('Davor','Du wählst aus über 20 Motto-Welten, mit deinem Namen.'),('Am Tag','Ich baue die Box auf und zeige dir, wie sie funktioniert.'),('Auf der Party','Alle drücken ab. Nach 15 Sekunden ist der Druck fertig.'),('Danach','Abbau am nächsten Tag. Deine Galerie ist 90 Tage online.')],PR,HL+'<br>'+AN,'Ist dein Tag noch frei?')
vorn('Neu_FirmenVorne','Firmen, Vorderseite',[('Ihre Marke.',300),('In jedem Bild.',900)],66,[('17:00','Die Chefin traut sich zuerst.','magazin','Druck als Magazin-Cover mit einem lachenden Team'),('19:30','Der Vertrieb will eine Zugabe.','jubilaeum','Druck zum 25-jährigen Firmenjubiläum'),('Montag','Der Druck hängt in der Kaffeeküche.','news','Druck als Breaking News von einer Weihnachtsfeier')],'Fotobox für Firmen')
hinten('Neu_FirmenHinten','Firmen, Rückseite','So läuft Ihr Event',[('Davor','Sie schicken Ihr Logo. Ich gestalte, Sie geben frei.'),('Am Tag','Ich baue die Box auf und weise eine Person von Ihnen ein.'),('Beim Event','Ihr Logo ist auf jedem Druck. Bei Fragen hilft die Hotline.'),('Danach','Galerie mit Passwort. Nach 90 Tagen lösche ich alle Bilder.')],[('Digital','ab 449 €','Logo und Farben, Fotos per QR-Code'),('Druck','ab 599 €','dazu 200 Drucke mit Logo'),('Druck Plus','ab 749 €','dazu KI-Bilder und Fotoaufgaben')],'Richtpreise pro Tag, Entwurf und Aufbau inklusive. Anfahrt bis 15 km frei. Das Angebot bekommen Sie innerhalb von 24 Stunden.','Was planen Sie?',True)
