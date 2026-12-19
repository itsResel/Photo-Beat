import glob,base64,io
from PIL import Image
def b(f):
    i=Image.open(f).convert('RGB').crop((17,17,856,613)).resize((300,213),Image.LANCZOS);o=io.BytesIO();i.save(o,'JPEG',quality=90);return 'data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode()
L=sorted(glob.glob('/tmp/S_[01]*.png'));N=[b(L[i]) for i in (0,1,2,3,4,7,6,8,5,9,10)]
t=lambda x,y,g,w,tx,c='#0c0f10',a='start':f'<text x="{x}" y="{y}" font-family="Montserrat" font-size="{g}" font-weight="{w}" fill="{c}" text-anchor="{a}">{tx}</text>'
def L(x1,y1,x2,y2,w):return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="#8b959a" stroke-width="{w+6}"/><path d="M{x1} {y1}L{x2} {y2}" stroke="#e3e8ea" stroke-width="{w}"/>'
# Vorderansicht, 1 cm = 13.5 px; Maße aus dem Modell: Rohrmitten 24 cm, Streben alle 24 cm, Strebe 1.6 cm
k=13.5;xl,xr=210,210+24*k;Y=[250+i*24*k for i in range(4)];xm=(xl+xr)/2
s=t(60,72,40,900,'Jedes Fach hängt an einer eigenen Strebe')+t(60,134,28,900,'Von vorn')
for i in range(3):s+=L(xl,Y[i],xr,Y[i+1],1.6*k-6)
for y in Y:s+=L(xl,y,xr,y,1.6*k-6)
for x in(xl,xr):s+=f'<rect x="{x-2.5*k}" y="190" width="{5*k}" height="{Y[3]-190+40}" fill="#e3e8ea" stroke="#8b959a" stroke-width="3"/>'
for r in range(3):
    K=N[r*4:r*4+4];y=Y[r];w=14.8*k;h=10.5*k;u=y+18.6*k
    s+=f'<rect x="{xm-8*k}" y="{y-12}" width="{16*k}" height="{19.8*k}" rx="8" fill="#2b3338"/>'
    for d in range(len(K)-1,-1,-1):s+=f'<image href="{K[d]}" x="{xm-w/2}" y="{u-h-d*2*k}" width="{w}" height="{h}"/><rect x="{xm-w/2}" y="{u-h-d*2*k}" width="{w}" height="{h}" fill="none" stroke="#000" stroke-opacity=".4"/>'
    s+=f'<rect x="{xm-8*k}" y="{u-34}" width="{16*k}" height="46" rx="6" fill="#1b2023"/>'
    for q in(-5.3,5.3):s+=f'<rect x="{xm+q*k-20}" y="{y-18}" width="40" height="36" rx="8" fill="#2AAFB5"/>'
s+=f'<path d="M620 {Y[0]}H650M635 {Y[0]}V{Y[1]}M620 {Y[1]}H650" stroke="#136f75" stroke-width="3" fill="none"/>'+t(660,(Y[0]+Y[1])/2+7,20,900,'24 cm','#136f75')
# Seitenansicht Haken
s+=t(900,134,28,900,'Von der Seite')+t(900,166,20,500,'Haken drüber, unten lehnt es sich an. Kein Werkzeug.')
X,Yh=1000,250
s+=f'<circle cx="{X}" cy="{Yh}" r="22" fill="#e3e8ea" stroke="#8b959a" stroke-width="4"/>'
s+=f'<path d="M{X-30} {Yh+26}V{Yh}A30 30 0 0 1 {X+30} {Yh}V{Yh+265}" stroke="#2AAFB5" stroke-width="15" fill="none" stroke-linecap="round"/>'
s+=f'<path d="M{X+30} {Yh+265}H{X+160}V{Yh+215}" stroke="#1b2023" stroke-width="13" fill="none"/>'
for d in range(4):s+=f'<path d="M{X+58+d*28} {Yh+256-(3-d)*22}V{Yh+256-(3-d)*22-140}" stroke="#0c0f10" stroke-width="7"/>'
s+=t(X+190,Yh+8,20,700,'Haken','#136f75')+t(X+190,Yh+90,20,500,'4 Sprüche hintereinander,')+t(X+190,Yh+118,20,500,'hinten höher als vorn')
s+=t(X-40,Yh+6,20,500,'Strebe','#4a5256','end')
# von oben
m=6.6;ox,oy=1130,990;P=[(ox,oy),(ox+24*m,oy),(ox+12*m,oy-20.8*m)]
s+=t(900,625,28,900,'Von oben')+t(900,657,20,500,'Vorn bleibt frei, auch mit Drucker')
for a,b in((0,1),(1,2),(2,0)):s+=L(*P[a],*P[b],8)
a,b=P[1],P[2];cx,cy=(a[0]+b[0])/2,(a[1]+b[1])/2
s+=f'<g transform="translate({cx} {cy}) rotate(-30)"><rect x="28" y="{-25*m}" width="{43*m}" height="{50*m}" fill="none"/><rect x="26" y="{-21.5*m}" width="{43*m}" height="{43*m}" rx="6" fill="#f3f5f6" stroke="#39444a" stroke-width="3"/><path d="M14 -79H40M14 79H40" stroke="#39444a" stroke-width="9"/></g>'+t(cx+145,cy-75,22,900,'Drucker','#39444a','middle')
for i,p in enumerate(P):s+=f'<circle cx="{p[0]}" cy="{p[1]}" r="{2.5*m+3}" fill="{"#39444a" if i else "#e3e8ea"}" stroke="#8b959a" stroke-width="3"/>'
s+=f'<rect x="{ox+4*m}" y="{oy+10}" width="{16*m}" height="{7*m}" rx="6" fill="#2AAFB5"/>'+t(ox+12*m,oy+40,18,900,'Karten','#fff','middle')+t(ox+12*m,oy+88,20,700,'vorn, zu den Gästen','#0c0f10','middle')
s+='<circle cx="915" cy="1131" r="12" fill="#39444a"/>'+t(940,1138,20,500,'Die 2 dicken Rohre gehören dem Drucker')
s+=t(60,1315,17,500,'Rohre und Streben nach deinem 3D-Modell. Ob die echte Traverse gleich aussieht, ist noch nicht geprüft.','#4a5256')
open('/tmp/ein.html','w').write(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1700" height="1345"><rect width="1700" height="1345" fill="#fff"/>{s}</svg></body>')
