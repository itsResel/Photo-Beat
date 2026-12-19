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
HZ=[('Ja! Und jetzt',300),('alle aufs Bild.',900)];FI=[('Ihre Marke',900),('feiert mit.',900)]
SH='Die Fotobox für eure Hochzeit in Chemnitz und Umgebung.';SF='Die Fotobox für Firmenfeier, Jubiläum und Messe.'
def druck(n,alt):return f'<div style="position: absolute; left: 141px; top: 392px; width: 300px; box-sizing: border-box; padding: 10px; background: #ffffff; box-shadow: 0 18px 40px rgba(12,15,16,.18); transform: rotate(-2deg)"><img src="{u(n)}" alt="{alt}" style="display: block; width: 280px; height: 187px; object-fit: cover"></div>'
rahmen('Wahl_A_Hochzeit','A Hochzeit','#eef1f2','#0c0f10',logo(1)+h1(HZ,62,142)+p(SH,288,'#4a5256')+druck('druck-luftpost.webp','Sofortdruck im Stil einer Briefmarke: Anna und Max'),'#136f75','ab 249 € am Tag')
rahmen('Wahl_A_Firmen','A Firmen','#ffffff','#0c0f10',logo(1)+h1(FI,62,142)+p(SF,288,'#4a5256')+druck('druck-jubilaeum.webp','Sofortdruck zum Jubiläum: 25 Jahre Muster GmbH'),'#136f75','ab 449 € am Tag')
def box(f,li,ring,fein,front,schirm):
    s=open(f).read();s=s.replace('class="box-linie auf-dunkel" viewBox="0 0 424 1161" aria-hidden="true" focusable="false"','aria-hidden="true" viewBox="0 0 424 1161" style="position: absolute; left: 312px; top: 70px; width: 234px; height: 641px; overflow: visible"').replace('class="box-linie auf-hell" viewBox="0 0 424 1161" aria-hidden="true" focusable="false"','aria-hidden="true" viewBox="0 0 424 1161" style="position: absolute; left: 312px; top: 70px; width: 234px; height: 641px; overflow: visible"')
    b='stroke-linecap="round" stroke-linejoin="round"'
    for k,v in {'strich fein':f'fill="none" stroke="{li}" stroke-width="2" opacity=".5" {b}','strich':f'fill="none" stroke="{li}" stroke-width="4" {b}','licht':f'fill="{ring}"','puls':f'fill="none" stroke="#2AAFB5" stroke-width="6" {b}','front-linie ring':f'fill="none" stroke="#ffffff" stroke-width="4" {b}','front-linie':f'fill="none" stroke="#ffffff" stroke-width="6" {b}','front':f'fill="{front}"'}.items():s=s.replace(f'class="{k}"',v)
    return re.sub(r'<path ([^>]*)/>',r'<path \1></path>',s).replace('</svg>',schirm+'</svg>')
t=lambda y,g,w,x:f'<text x="213" y="{y}" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="{g}" font-weight="{w}" fill="#ffffff">{x}</text>'
S1='<path d="M119 387L307 386L307 494L119 491Z" fill="#2AAFB5"></path>'+t(439,27,900,'Anna &amp; Max')+t(466,17,500,'12.06.2027')
S2='<path d="M119 387L307 386L307 494L119 491Z" fill="#2563eb"></path>'+t(439,27,900,'25 Jahre')+t(466,17,500,'Muster GmbH')
import os
os.system("cd /home/claude/photobeat-galerie/site/box && true")
rahmen('Wahl_B_Hochzeit','B Hochzeit','#07090a','#ffffff',logo(0)+box('/tmp/box_hoch.svg','#7fe3e7','#eafcfd','','',S1)+h1([('Ja!',900),('Und jetzt',300),('alle aufs',300),('Bild.',300)],58,232,300)+p('Die Fotobox für eure Hochzeit in Chemnitz und Umgebung.',500,'#c3cbce',236),'#7fe3e7','ab 249 € am Tag')
rahmen('Wahl_B_Firmen','B Firmen','#ffffff','#0c0f10',logo(1)+box('/tmp/box_firm.svg','#39444a','#e9eef0','','#2563eb',S2)+h1([('Ihre',900),('Marke',900),('feiert',900),('mit.',900)],58,232,300)+p(SF,500,'#4a5256',236),'#136f75','ab 449 € am Tag')
rahmen('Wahl_C_Hochzeit','C Hochzeit','#2AAFB5','#001516',logo(1).replace('logo-dunkel','logo-mono')+h1([('Ja!',900)],190,176)+h1([('Und jetzt',300),('alle aufs Bild.',300)],58,392)+p(SH,560,'#001516',330,19),'#001516','ab 249 € am Tag')
rahmen('Wahl_C_Firmen','C Firmen','#0f3d42','#ffffff',logo(0)+h1([('Ihre Marke',900),('feiert mit.',900)],84,232)+p('Die Fotobox für Firmenfeier, Jubiläum und Messe. Bildschirm, Druck und Galerie in Ihrem Design.',440,'#d5e3e4',380,19),'#7fe3e7','ab 449 € am Tag')
