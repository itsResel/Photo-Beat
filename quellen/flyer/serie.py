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

T,S,M,P,Wg='#2AAFB5','#07090a','#7fe3e7','#0f3d42','#f3f5f6'
def karte(n,title,bg,fg,inh,satz,ak=None):
    ak=ak or fg;lg=logo(1,92,446,726) if bg==Wg else (logo(1,92,446,726).replace('logo-dunkel','logo-mono') if bg in(T,M) else logo(0,92,446,726))
    seite(n,title,f"""<div style="width: 582px; height: 816px; position: relative; overflow: hidden; background: {bg}; color: {fg}; {K}">
{inh}
{lg}
<div style="position: absolute; left: 44px; bottom: 40px; width: 380px"><p style="margin: 0 0 9px; font-size: 17px; line-height: 1.35; font-weight: 500">{satz}</p><span style="font-size: 24px; line-height: 1; font-weight: 900; letter-spacing: -.6px; color: {ak}">photo-beat.de</span><p style="margin: 5px 0 0; font-size: 14px; line-height: 1.2; font-weight: 700">Fotobox mieten in Chemnitz</p></div>
</div>""")
def z(t,x,y,gr,g=900,c='inherit',extra=''):return f'<p style="position: absolute; left: {x}px; top: {y}px; margin: 0; white-space: nowrap; font-size: {gr}px; line-height: 1; font-weight: {g}; letter-spacing: {-.045*gr:.1f}px; color: {c}; {extra}">{t}</p>'
karte('C_1Ja','1 Ja!',T,'#001516',z('Ja!',32,96,290)+z('Und jetzt',44,420,64,300)+z('alle aufs Bild.',44,486,64,300),'Für eure Hochzeit.')
karte('C_2Drauf','2 Alle drauf?',S,'#ffffff',z('Alle',-34,-62,300)+z('drauf?',40,226,186,900,M),'Fast. Geht mal einen Schritt zurück.',M)
karte('C_3Laecheln','3 Bitte nicht lächeln',Wg,'#0c0f10',z('Bitte',44,120,104,300)+z('nicht',44,222,104,300)+'<svg role="img" aria-label="lächeln" viewBox="0 0 582 330" style="position: absolute; left: 0; top: 340px; width: 582px; height: 330px; overflow: visible"><path id="mund" d="M10 60Q291 400 572 60" fill="none"></path><text font-family="Montserrat, Arial, sans-serif" font-size="158" font-weight="900" letter-spacing="-5" fill="#136f75"><textPath href="#mund" startOffset="50%" text-anchor="middle">lächeln</textPath></text></svg>','Klappt sowieso nicht.','#136f75')
karte('C_4Eins','4 Nur noch eins',P,'#ffffff',''.join(z('Nur noch eins.',44,84+i*80,68,900 if i==6 else 300,M if i==6 else '#ffffff',f'opacity: {1 if i==6 else .28+.1*i:.2f}') for i in range(7)),'Sagt jeder. Um 00:15 Uhr.',M)
karte('C_5Spaet','5 Zu spät',M,'#001516',z('3',44,66,210,300)+z('2',206,66,210,300)+z('1',366,66,210,300)+z('Zu',36,290,190)+z('spät.',36,452,190),'Das Bild ist schon im Druck.')
karte('C_6Oma','6 Oma zuerst',S,'#ffffff',z('Oma',34,120,204,900,T)+z('zuerst.',44,330,128,300),'Und dann will sie nicht mehr weg.',M)
karte('C_7Niehier','7 Ich war nie hier',T,'#001516',z('Ich war',44,112,118,300)+z('nie',36,222,208)+z('hier.',36,406,208),'Das Foto sagt etwas anderes.')
karte('C_8Kueche','8 Montag',Wg,'#0c0f10',z('Freitag gefeiert.',44,120,56,300)+z('Montag',40,214,126,900,'#136f75')+z('hängt’s in',44,346,88)+z('der Küche.',44,438,88),'Für Firmenfeier, Jubiläum und Messe.','#136f75')
