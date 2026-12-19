import glob,base64,io
from PIL import Image
def b(f):
    i=Image.open(f).convert('RGB').crop((17,17,856,613)).resize((600,426));o=io.BytesIO();i.save(o,'JPEG',quality=88);return 'data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode()
L=sorted(glob.glob('/tmp/S_[01]*.png'));assert len(L)==11
N=[L[i] for i in (0,1,2,3, 4,7,6,8, 5,9,10)]
w,h,st=330,234,44;s='';yy=[150,560,970]
for r in range(3):
    K=N[r*4:r*4+4];n=len(K);base=yy[r]+st*3
    for d in range(n-1,-1,-1):
        y=base-d*st;s+=f'<image href="{b(K[d])}" x="500" y="{y}" width="{w}" height="{h}"/><rect x="500" y="{y}" width="{w}" height="{h}" fill="none" stroke="#0c0f10" stroke-opacity=".25"/>'
    s+=f'<path d="M486 {base+h-62}H844V{base+h+10}H486Z" fill="#1b2023"/><path d="M486 {base+20}V{base+h+10}" stroke="#1b2023" stroke-width="8"/><rect x="424" y="{base+h-50}" width="70" height="38" rx="12" fill="#1b2023"/>'
def seit(x,y):
    q=''
    C=['#2AAFB5','#07090a','#9aa5a9','#0f3d42']
    for d in range(4):q+=f'<rect x="{x+d*44}" y="{y-d*44}" width="20" height="234" fill="{C[d]}"/><path d="M{x+d*44-8} {y+234-60-d*44}V{y+234-d*44+6}H{x+d*44+34}" fill="none" stroke="#1b2023" stroke-width="8"/>'
    return q+f'<path d="M{x+3*44+34} {y-132+20}V{y+240}" stroke="#1b2023" stroke-width="8"/><path d="M{x+26} {y+240}H{x+170}" stroke="#1b2023" stroke-width="8"/>'
t=lambda x,y,g,we,tx,c='#0c0f10':f'<text x="{x}" y="{y}" font-family="Montserrat" font-size="{g}" font-weight="{we}" fill="{c}">{tx}</text>'
open('/tmp/halter.html','w').write(f'''<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1400" viewBox="0 0 1400 1400"><rect width="1400" height="1400" fill="#fff"/>
{t(60,80,42,900,'Kartentreppe für alle elf Sprüche')}
<rect x="440" y="130" width="38" height="1240" fill="#cfd5d8" stroke="#8b959a" stroke-width="3"/>{s}
{t(60,330,26,900,'3 Fächer')}{t(60,366,20,500,'je 4 Stufen,')}{t(60,394,20,500,'also 12 Plätze')}
{t(60,740,26,900,'Platz 12')}{t(60,776,20,500,'bleibt frei für eine')}{t(60,804,20,500,'Karte zum Anlass')}
{t(960,220,26,900,'Von der Seite')}{seit(990,440)}
{t(960,745,20,500,'Jede Sorte hat ihre eigene Stufe.')}{t(960,773,20,500,'Hinten steht sie höher, deshalb')}{t(960,801,20,500,'sieht man von jeder den Rand.')}
</svg></body>''')
