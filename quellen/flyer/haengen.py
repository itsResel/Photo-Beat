import json,sys,io,re,segno
U=json.load(open('urls2.json')) if len(sys.argv)>1 else {}
def u(n):return U.get(n) or '../a/'+n
src=open('bau.py').read();exec(src[src.index("q=segno"):src.index("def puls")])
def rahmen(name,title,bg,fg,inh,ak,preis):
    seite(name,title,f'''<div style="width: 582px; height: 816px; position: relative; overflow: hidden; background: {bg}; color: {fg}; {K}">
{inh}
<div style="position: absolute; left: 44px; right: 44px; bottom: 44px; display: flex; align-items: flex-end; justify-content: space-between"><span style="font-size: 24px; line-height: 1; font-weight: 900; letter-spacing: -.6px; color: {ak}">photo-beat.de</span><span style="font-size: 17px; line-height: 1; font-weight: 700">{preis}</span></div>
</div>''')
def logo(d,w=104,x=44,y=42):return f'<img src="{u("logo-dunkel.webp" if d else "logo-hell.webp")}" alt="Photo Beat" style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: auto">'
def h1(z,gr,y,w=500):
    return f'<h1 style="position: absolute; left: 44px; top: {y}px; width: {w}px; margin: 0; font-size: {gr}px; line-height: 1.02; letter-spacing: {-.04*gr:.1f}px">'+''.join(f'<span style="display: block; font-weight: {g}">{t}</span>' for t,g in z)+'</h1>'
def p(t,y,c,w=400,gr=18):return f'<p style="position: absolute; left: 44px; top: {y}px; width: {w}px; margin: 0; font-size: {gr}px; line-height: 1.45; font-weight: 500; color: {c}">{t}</p>'


_s=seite
def seite(n,t,b):
    _s(n,t,b);f=f'project/{n}.dc.html';x=open(f).read().replace('"width":582,"height":816','"width":582,"height":420');open(f,'w').write(x)
T,S,M,P,Wg='#2AAFB5','#07090a','#7fe3e7','#0f3d42','#f3f5f6'
def z(t,x,y,gr,g=900,c='inherit',extra=''):return f'<p style="position: absolute; left: {x}px; top: {y}px; margin: 0; white-space: nowrap; font-size: {gr}px; line-height: 1; font-weight: {g}; letter-spacing: {-.045*gr:.1f}px; color: {c}; {extra}">{t}</p>'
def box(f,li,ring,fein,front,schirm):
    s=open(f).read();s=s.replace('class="box-linie auf-dunkel" viewBox="0 0 424 1161" aria-hidden="true" focusable="false"','aria-hidden="true" viewBox="0 0 424 1161" style="position: absolute; left: 312px; top: 70px; width: 234px; height: 641px; overflow: visible"').replace('class="box-linie auf-hell" viewBox="0 0 424 1161" aria-hidden="true" focusable="false"','aria-hidden="true" viewBox="0 0 424 1161" style="position: absolute; left: 312px; top: 70px; width: 234px; height: 641px; overflow: visible"')
    b='stroke-linecap="round" stroke-linejoin="round"'
    for k,v in {'strich fein':f'fill="none" stroke="{li}" stroke-width="2" opacity=".5" {b}','strich':f'fill="none" stroke="{li}" stroke-width="4" {b}','licht':f'fill="{ring}"','puls':f'fill="none" stroke="#2AAFB5" stroke-width="6" {b}','front-linie ring':f'fill="none" stroke="#ffffff" stroke-width="4" {b}','front-linie':f'fill="none" stroke="#ffffff" stroke-width="6" {b}','front':f'fill="{front}"'}.items():s=s.replace(f'class="{k}"',v)
    return re.sub(r'<path ([^>]*)/>',r'<path \1></path>',s).replace('</svg>',schirm+'</svg>')
t=lambda y,g,w,x:f'<text x="213" y="{y}" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="{g}" font-weight="{w}" fill="#ffffff">{x}</text>'
S1='<path d="M119 387L307 386L307 494L119 491Z" fill="#2AAFB5"></path>'+t(439,27,900,'Anna &amp; Max')+t(466,17,500,'12.06.2027')
S2='<path d="M119 387L307 386L307 494L119 491Z" fill="#2563eb"></path>'+t(439,27,900,'25 Jahre')+t(466,17,500,'Muster GmbH')

def schirm(f,a,b,g=27):return f'<path d="M119 387L307 386L307 494L119 491Z" fill="{f}"></path>'+t(439,g,900,a)+t(466,17,500,b)

def karte(n,title,bg,fg,inh,op='.75'):
    seite(n,title,f"""<div style="width: 582px; height: 420px; position: relative; overflow: hidden; background: {bg}; color: {fg}; {K}">
{inh}
<p style="position: absolute; right: 34px; bottom: 30px; margin: 0; font-size: 12px; line-height: 1; font-weight: 700; opacity: {op}">photo-beat.de</p>
</div>""")
d=lambda t,r,y=0:f'<span style="display: inline-block; transform: rotate({r}deg) translateY({y}px)">{t}</span>'
karte('H_1Albern','Bleib albern',T,'#001516',z('Bleib',38,62,100,300)+z(d('a',-9,4)+d('l',7,-6)+d('b',-5,5)+d('e',12,-5)+d('r',-8,5)+d('n',9,-3)+d('.',0),34,176,140))
karte('H_2Weisst','Weißt du noch?',S,'#ffffff',z('Weißt du',36,92,112,300)+z('noch?',30,202,164,900,M))
karte('H_3Weg','Einer guckt immer weg',Wg,'#0c0f10',z('Einer guckt',36,50,80,300)+z('immer',34,136,112)+z('<span style="display: inline-block; transform: scaleX(-1)">weg.</span>',284,238,104,900,'#136f75'))
karte('H_4Selten','Wir sehen uns viel zu selten',P,'#ffffff',z('Wir sehen uns',36,78,64,300)+z('viel zu',32,154,104,900,M)+z('selten.',32,252,104,900,M))
karte('H_5Schlecht','Guter Tag für ein schlechtes Foto',M,'#001516',z('Heute ist',36,48,54,300)+z('ein guter Tag',36,106,54,300)+z('für ein',36,164,54,300)+z('schlechtes',32,226,84)+z('Foto.',32,308,84))
karte('H_6Kinn','Doppelkinn',T,'#001516',z('Echte Freunde',36,62,58,300)+z('kennen mein',36,124,58,300)+z('Doppelkinn.',36,236,84,900,'#001516','opacity: .32')+z('Doppelkinn.',36,206,84))
karte('H_7Wir','Ja, das sind wir',Wg,'#0c0f10',z('Ja, das',36,60,100,300)+z('sind wir.',32,162,118,900,'#136f75')+'<svg role="img" aria-label="Pfeil nach unten" viewBox="0 0 70 90" style="position: absolute; left: 42px; top: 300px; width: 70px; height: 90px"><path d="M35 4V82M8 56L35 84L62 56" fill="none" stroke="#0c0f10" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"></path></svg>')
karte('H_8Nochmal','Schön war’s. Nochmal.',S,'#ffffff',z('Schön war’s.',36,96,82,300)+z('Nochmal.',32,194,104,900,T))

bs=box('a/box_hoch.svg','#7fe3e7','#eafcfd','','',schirm('#2AAFB5','Drück ab!','3 · 2 · 1')).replace('left: 312px; top: 70px; width: 234px; height: 641px','left: 418px; top: 34px; width: 129px; height: 352px')
L=''.join(f'<li style="margin: 0; padding: 0">{x}</li>' for x in('Licht wie im Studio','Sofortdruck in 15 Sekunden','Über 20 Motto-Welten mit euren Namen','Online-Galerie für alle Fotos','Aufbau und Abbau inklusive'))
seite('H_Rueckseite','Rückseite',f"""<div style="width: 582px; height: 420px; position: relative; overflow: hidden; background: #07090a; color: #ffffff; {K}">
{bs}
<h2 style="position: absolute; left: 36px; top: 38px; width: 370px; margin: 0; font-size: 40px; line-height: 1.04; letter-spacing: -1.6px; font-weight: 900">Fotobox mieten <span style="display: block; font-weight: 300">in Chemnitz</span></h2>
<ul style="position: absolute; left: 36px; top: 134px; width: 360px; margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 2px; font-size: 14.5px; line-height: 1.35; font-weight: 500; color: #dfe5e7">{L}</ul>
<p style="position: absolute; left: 36px; top: 247px; margin: 0; font-size: 15px; line-height: 1.2; font-weight: 500"><b style="font-size: 27px; font-weight: 900; letter-spacing: -1px; color: #7fe3e7">ab 249 €</b> am Tag, mit Sofortdruck ab 319 €</p>
<div style="position: absolute; left: 36px; bottom: 34px; display: flex; gap: 14px; align-items: center"><div style="padding: 7px; background: #ffffff; border-radius: 6px"><svg role="img" aria-label="QR-Code zu photo-beat.de" viewBox="0 0 {QS} {QS}" style="display: block; width: 68px; height: 68px"><path d="{QP}" fill="none" stroke="#000000"></path></svg></div><div><p style="margin: 0; font-size: 21px; line-height: 1.15; font-weight: 900; letter-spacing: -.6px">photo-beat.de</p><p style="margin: 4px 0 0; font-size: 14px; line-height: 1.35; font-weight: 700">WhatsApp 0157 7813 4202</p><p style="margin: 5px 0 0; font-size: 8.5px; line-height: 1.35; font-weight: 500; color: #c3cbce">Theres Wostratzky, Hilbersdorfer Straße 60, 09131 Chemnitz<br>Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</p></div></div>
</div>""")
