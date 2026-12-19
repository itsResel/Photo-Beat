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
def karte(n,title,bg,fg,inh,satz,ak=None):
    ak=ak or fg;lg=logo(1,78,468,346)
    if bg in(T,M):lg=lg.replace('logo-dunkel','logo-mono')
    elif bg!=Wg:lg=lg.replace('logo-dunkel','logo-hell')
    seite(n,title,f"""<div style="width: 582px; height: 420px; position: relative; overflow: hidden; background: {bg}; color: {fg}; {K}">
{inh}
{lg}
<div style="position: absolute; left: 36px; bottom: 32px; width: 420px"><p style="margin: 0 0 6px; font-size: 15px; line-height: 1.3; font-weight: 500">{satz}</p><p style="margin: 0; font-size: 14px; line-height: 1.2; font-weight: 700"><span style="font-size: 19px; font-weight: 900; letter-spacing: -.5px; color: {ak}">photo-beat.de</span>&nbsp; Fotobox mieten in Chemnitz</p></div>
</div>""")
def z(t,x,y,gr,g=900,c='inherit',extra=''):return f'<p style="position: absolute; left: {x}px; top: {y}px; margin: 0; white-space: nowrap; font-size: {gr}px; line-height: 1; font-weight: {g}; letter-spacing: {-.045*gr:.1f}px; color: {c}; {extra}">{t}</p>'
karte('Q_1Ja','1 Ja!',T,'#001516',z('Ja!',30,62,200)+z('Und',342,86,47,300)+z('jetzt alle',342,134,47,300)+z('aufs Bild.',342,182,47,300),'Für eure Hochzeit.')
karte('Q_2Drauf','2 Alle drauf?',S,'#ffffff',z('Alle',-22,-40,196)+z('drauf?',36,136,188,900,M),'Fast. Geht mal einen Schritt zurück.',M)
karte('Q_3Laecheln','3 Bitte nicht lächeln',Wg,'#0c0f10',z('Bitte nicht',36,36,66,300)+'<svg role="img" aria-label="lächeln" viewBox="0 0 582 300" style="position: absolute; left: 0; top: 112px; width: 582px; height: 300px; overflow: visible"><path id="mund" d="M-10 60Q291 270 592 60" fill="none"></path><text font-family="Montserrat, Arial, sans-serif" font-size="142" font-weight="900" letter-spacing="-5" fill="#136f75"><textPath href="#mund" startOffset="50%" text-anchor="middle">lächeln</textPath></text></svg>','Klappt sowieso nicht.','#136f75')
karte('Q_4Eins','4 Nur noch eins',P,'#ffffff',''.join(z('Nur noch eins.',36,30+i*53,48 if i<4 else 72,900 if i==4 else 300,M if i==4 else '#ffffff',f'opacity: {1 if i==4 else .3+.17*i:.2f}') for i in range(5)),'Sagt jeder. Um 00:15 Uhr.',M)
karte('Q_5Spaet','5 Zu spät',M,'#001516',z('3 2 1',36,34,104,300,'inherit','word-spacing: 12px')+z('Zu spät.',30,150,128),'Das Bild ist schon im Druck.')
karte('Q_6Oma','6 Oma zuerst',S,'#ffffff',z('Oma',28,26,178,900,T)+z('zuerst.',36,194,106,300),'Und dann will sie nicht mehr weg.',M)
karte('Q_7Niehier','7 Ich war nie hier',T,'#001516',z('Ich war',36,38,92,300)+z('nie hier.',30,138,126),'Das Foto sagt etwas anderes.')
karte('Q_8Kueche','8 Montag',Wg,'#0c0f10',z('Freitag gefeiert.',36,38,44,300)+z('Montag hängt’s',36,108,64,900,'#136f75')+z('in der Küche.',36,180,64),'Für Firmenfeier, Jubiläum und Messe.','#136f75')
