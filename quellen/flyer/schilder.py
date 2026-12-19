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

karte('S_01Freilich','Nu freilich!',T,'#001516',z('Nu',34,40,150,300)+z('freilich!',30,186,134))
karte('S_02Fahrer','Nur der Fahrer',S,'#ffffff',z('Ich bin hier',36,62,66,300)+z('nur der',36,134,66,300)+z('Fahrer.',30,208,146,900,M))
karte('S_03Spiegel','Sah im Spiegel besser aus',Wg,'#0c0f10',z('Sah im',36,28,56,300)+z('Spiegel',32,78,124,900,'#136f75')+z('Spiegel',32,206,124,900,'#136f75','transform: scaleY(-1)')+'<div style="position: absolute; left: 0; top: 203px; width: 582px; height: 150px; background: linear-gradient(to bottom, rgba(243,245,246,.5) 0%, rgba(243,245,246,.84) 34%, #f3f5f6 57%)"></div>'+z('besser aus.',36,290,74))
karte('S_04Unscharf','Unscharf, aber glücklich',P,'#ffffff',z('Unscharf,',34,66,108,900,M,'filter: blur(6px)')+z('aber',36,190,60,300)+z('glücklich.',34,250,104))
karte('S_05Karte','Diese Karte',M,'#001516',z('Ich halte mal',36,50,64,300)+z('diese',32,118,112)+z('Karte',32,220,112)+z('hoch.',372,250,64,300))
karte('S_06Ledig','Noch ledig',T,'#001516',z('Noch',34,40,106,300)+z('ledig.',30,140,146)+z('Bewerbungen willkommen.',36,308,33,500))
karte('S_07Guck','Nu guck ni so',Wg,'#0c0f10',z('Nu guck',34,74,116,900,'#136f75')+z('ni so.',34,194,116))
karte('S_08Ruhe','Ruhe bitte',S,'#ffffff',z('Ruhe bitte,',34,44,92,300)+z('wir',34,142,114,900,T)+z('saufen.',34,238,114,900,T))
karte('S_09Begleitung','Nur Begleitung',P,'#ffffff',z('Ich bin nur',36,96,76,300)+z('Begleitung.',34,188,83,900,M))
karte('S_10Onkel','Der coole Onkel',M,'#001516',z('Ich bin der',36,44,56,300)+z('coole',32,102,112)+z('Onkel,',32,204,112)+z('von dem alle reden.',36,326,36,500))
karte('S_11Tante','Die coole Tante',S,'#ffffff',z('Ich bin die',36,44,56,300)+z('coole',32,102,112,900,T)+z('Tante,',32,204,112,900,T)+z('von der alle reden.',36,326,36,500))

def rueck(n,title,bg,fg,gr,ak,kasten,bx,h,liste,hl,preis,kontakt,klein):
    L=''.join(f'<li style="margin: 0; padding: 0">{x}</li>' for x in liste)
    H=''.join(f'<div style="padding: 8px 11px 9px; background: {kasten}; border-radius: 8px"><p style="margin: 0; font-size: 15px; line-height: 1.2; font-weight: 900; letter-spacing: -.3px; color: {ak}">{a}</p><p style="margin: 3px 0 0; font-size: 11.5px; line-height: 1.35; font-weight: 500; color: {fg}">{b}</p></div>' for a,b in hl)
    seite(n,title,f"""<div style="width: 582px; height: 420px; position: relative; overflow: hidden; background: {bg}; color: {fg}; {K}">
{bx}
<h2 style="position: absolute; left: 36px; top: 34px; width: 380px; margin: 0; font-size: 37px; line-height: 1.03; letter-spacing: -1.5px; font-weight: 900">{h}</h2>
<ul style="position: absolute; left: 36px; top: 120px; width: 370px; margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 1px; font-size: 13.5px; line-height: 1.4; font-weight: 500; color: {gr}">{L}</ul>
<div style="position: absolute; left: 36px; top: 184px; width: 372px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">{H}</div>
{preis}
<div style="position: absolute; left: 36px; bottom: 30px; display: flex; gap: 13px; align-items: center"><div style="padding: 6px; background: #ffffff; border-radius: 6px"><svg role="img" aria-label="QR-Code zu photo-beat.de" viewBox="0 0 {QS} {QS}" style="display: block; width: 62px; height: 62px"><path d="{QP}" fill="none" stroke="#000000"></path></svg></div><div style="width: 290px"><p style="margin: 0; font-size: 20px; line-height: 1.15; font-weight: 900; letter-spacing: -.6px">photo-beat.de</p><p style="margin: 3px 0 0; font-size: 13.5px; line-height: 1.35; font-weight: 700">{kontakt}</p><p style="margin: 4px 0 0; font-size: 10px; line-height: 1.35; font-weight: 500; color: {gr}">{klein}</p></div></div>
</div>""")
pos=lambda b:b.replace('left: 312px; top: 70px; width: 234px; height: 641px','left: 426px; top: 40px; width: 124px; height: 340px')
AD='Code bei der Anfrage angeben. Einmal pro Buchung, nur für private Feiern, gültig bis 31.12.2028.'
gross=lambda t,c:f'<b style="font-size: 21px; font-weight: 900; letter-spacing: -1px; color: {c}">{t}</b>'

from codes import *
for karte_,code in PRIVAT:
    QP,QS=qr(code)
    rueck(karte_+'_R','Rückseite '+code,'#07090a','#ffffff','#c3cbce','#7fe3e7','#16262a',pos(box('a/box_hoch.svg','#7fe3e7','#eafcfd','','',schirm('#2AAFB5','Drück ab!','3 · 2 · 1'))),'Fotobox mieten <span style="display: block; font-weight: 300">in Chemnitz</span>',['Licht wie im Studio, Druck in 15 Sekunden','Über 20 Motto-Welten mit euren Namen','Online-Galerie, Aufbau und Abbau inklusive'],[('KI-Bilder','Gäste werden zu Gemälde, Comic oder Filmplakat.'),('Fotoaufgaben','Vor dem Foto zeigt die Box eine lustige Aufgabe.')],band('Mit diesem Code bei eurer Buchung',code,'#2AAFB5','#001516','#07090a','#ffffff'),'WhatsApp und Telefon 0157 7813 4202',AD)
