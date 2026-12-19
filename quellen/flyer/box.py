import json,sys,io,re,segno
U=json.load(open('urls2.json')) if len(sys.argv)>1 else {}
def u(n):return U.get(n) or '../a/'+n
src=open('bau.py').read();RU=open('ruhig.py').read();exec(src[src.index("q=segno"):src.index("def puls")])
def rahmen(name,title,bg,fg,inh,ak,preis):
    seite(name,title,f'''<div style="width: 582px; height: 816px; position: relative; overflow: hidden; background: {bg}; color: {fg}; {K}">
{inh}
<div style="position: absolute; left: 44px; right: 44px; bottom: 44px; display: flex; align-items: flex-end; justify-content: space-between"><span style="font-size: 24px; line-height: 1; font-weight: 900; letter-spacing: -.6px; color: {ak}">photo-beat.de</span><span style="font-size: 17px; line-height: 1; font-weight: 700">{preis}</span></div>
</div>''')
def logo(d,w=104,x=44,y=42):return f'<img src="{u("logo-dunkel.webp" if d else "logo-hell.webp")}" alt="Photo Beat" style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: auto">'
def h1(z,gr,y,w=500):
    return f'<h1 style="position: absolute; left: 44px; top: {y}px; width: {w}px; margin: 0; font-size: {gr}px; line-height: 1.02; letter-spacing: {-.04*gr:.1f}px">'+''.join(f'<span style="display: block; font-weight: {g}">{t}</span>' for t,g in z)+'</h1>'
def p(t,y,c,w=400,gr=18):return f'<p style="position: absolute; left: 44px; top: {y}px; width: {w}px; margin: 0; font-size: {gr}px; line-height: 1.45; font-weight: 500; color: {c}">{t}</p>'
HZ=[('Ja! Und jetzt',300),('alle aufs Bild.',900)];FI=[('Ihre Marke',900),('feiert mit.',900)]
SH='Die Fotobox für eure Hochzeit in Chemnitz und Umgebung.';SF='Die Fotobox für Firmenfeier, Jubiläum und Messe.'
def druck(n,alt):return f'<div style="position: absolute; left: 141px; top: 392px; width: 300px; box-sizing: border-box; padding: 10px; background: #ffffff; box-shadow: 0 18px 40px rgba(12,15,16,.18); transform: rotate(-2deg)"><img src="{u(n)}" alt="{alt}" style="display: block; width: 280px; height: 187px; object-fit: cover"></div>'
def box(f,li,ring,fein,front,schirm):
    s=open(f).read();s=s.replace('class="box-linie auf-dunkel" viewBox="0 0 424 1161" aria-hidden="true" focusable="false"','aria-hidden="true" viewBox="0 0 424 1161" style="position: absolute; left: 312px; top: 70px; width: 234px; height: 641px; overflow: visible"').replace('class="box-linie auf-hell" viewBox="0 0 424 1161" aria-hidden="true" focusable="false"','aria-hidden="true" viewBox="0 0 424 1161" style="position: absolute; left: 312px; top: 70px; width: 234px; height: 641px; overflow: visible"')
    b='stroke-linecap="round" stroke-linejoin="round"'
    for k,v in {'strich fein':f'fill="none" stroke="{li}" stroke-width="2" opacity=".5" {b}','strich':f'fill="none" stroke="{li}" stroke-width="4" {b}','licht':f'fill="{ring}"','puls':f'fill="none" stroke="#2AAFB5" stroke-width="6" {b}','front-linie ring':f'fill="none" stroke="#ffffff" stroke-width="4" {b}','front-linie':f'fill="none" stroke="#ffffff" stroke-width="6" {b}','front':f'fill="{front}"'}.items():s=s.replace(f'class="{k}"',v)
    return re.sub(r'<path ([^>]*)/>',r'<path \1></path>',s).replace('</svg>',schirm+'</svg>')
t=lambda y,g,w,x:f'<text x="213" y="{y}" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="{g}" font-weight="{w}" fill="#ffffff">{x}</text>'
S1='<path d="M119 387L307 386L307 494L119 491Z" fill="#2AAFB5"></path>'+t(439,27,900,'Anna &amp; Max')+t(466,17,500,'12.06.2027')
S2='<path d="M119 387L307 386L307 494L119 491Z" fill="#2563eb"></path>'+t(439,27,900,'25 Jahre')+t(466,17,500,'Muster GmbH')

def schirm(f,a,b,g=27):return f'<path d="M119 387L307 386L307 494L119 491Z" fill="{f}"></path>'+t(439,g,900,a)+t(466,17,500,b)
def dunkel(n,title,z,gr,y,satz,ys,s):rahmen(n,title,'#07090a','#ffffff',logo(0)+box('a/box_hoch.svg','#7fe3e7','#eafcfd','','',s)+h1(z,gr,y,312)+p(satz,ys,'#c3cbce',236),'#7fe3e7','Fotobox mieten in Chemnitz')
dunkel('Box_AlleVorne','Für alle, Vorderseite',[('Fotobox mit',300),('Herzschlag.',900)],46,262,'Für Hochzeit, Geburtstag und Firmenfeier in Chemnitz und Umgebung.',384,schirm('#2AAFB5','Drück ab!','3 · 2 · 1'))
dunkel('Box_HochzeitVorne','Hochzeit, Vorderseite',[('Ja!',900),('Und jetzt',300),('alle aufs',300),('Bild.',300)],58,232,'Die Fotobox für eure Hochzeit in Chemnitz und Umgebung.',500,schirm('#2AAFB5','Anna &amp; Max','12.06.2027'))
dunkel('Box_FeiernVorne','Feiern, Vorderseite',[('Drück',300),('ab!',900)],88,232,'Die Fotobox für Geburtstag, Jugendweihe und Mottoparty in Chemnitz und Umgebung.',440,schirm('#2AAFB5','Sarah wird 40','12.06.2027',23))
rahmen('Box_FirmenVorne','Firmen, Vorderseite','#ffffff','#0c0f10',logo(1)+box('a/box_firm.svg','#39444a','#e9eef0','','#2563eb',schirm('#2563eb','25 Jahre','Muster GmbH'))+h1([('Ihre',900),('Marke',900),('feiert',900),('mit.',900)],58,232,300)+p(SF,500,'#4a5256',236),'#136f75','Ihr Angebot in 24 Stunden')
# Ohne Preise, Anschrift und Namen (Theres, 17.12.2026): Anschrift wäre nur mit Preisen Pflicht
def tausch(x,paare):
    for a,b in paare:
        assert a in x,a; x=x.replace(a,b)
    return x
HI=RU[RU.index('def hinten('):RU.index('PR=[')]
a=HI.index('<span style="white-space: nowrap; font-size: 29px');b=HI.index('</span>',a)+7
HI=HI[:a]+HI[b:]
HI=tausch(HI,[('<span style="font-size: 14px; font-weight: 700">{a}</span>','<span style="font-size: 21px; line-height: 1.1; font-weight: 900; letter-spacing: -.6px">{a}</span>'),
 ('<b style="font-weight: 900; white-space: nowrap">{c}</b>',''),
 ('font-size: 10.5px; line-height: 1.4; font-weight: 500; color: #c3cbce">Theres Wostratzky, Photo Beat, Hilbersdorfer Straße 60, 09131 Chemnitz. Gemäß § 19 UStG wird keine Umsatzsteuer berechnet. Die Personen auf der Vorderseite sind KI-generiert.','font-size: 14px; line-height: 1.4; font-weight: 500; color: #c3cbce">Photo Beat, die Fotobox aus Chemnitz'),
 ('top: 440px','top: 424px')])
exec(HI)
exec(tausch(RU[RU.index('PR=['):RU.index("vorn('Ruhig_Alle")],[('Alle drei zusammen 129 €. Anfahrt bis 15 km frei.','Preise und freie Termine stehen auf photo-beat.de.')]))
for l in RU.split('\n'):
    if l.startswith('hinten('):exec(l.replace('Ruhig_','Box_').replace('Tagespreise mit Aufbau und Abbau, Anfahrt bis 15 km frei.','Preise und freie Termine stehen auf photo-beat.de.').replace('Richtpreise pro Tag, Entwurf und Aufbau inklusive. Anfahrt bis 15 km frei.','Entwurf, Aufbau und Abbau sind inklusive.'))
