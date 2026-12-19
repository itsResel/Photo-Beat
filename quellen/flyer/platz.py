import glob,base64,io
from PIL import Image
def b(f):
    i=Image.open(f).convert('RGB').crop((17,17,856,613)).resize((300,213),Image.LANCZOS);o=io.BytesIO();i.save(o,'JPEG',quality=90);return 'data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode()
L=sorted(glob.glob('/tmp/S_[01]*.png'));N=[b(L[i]) for i in (0,1,2,3,4,7,6,8,5,9,10)]
k=5.4;G=1330
t=lambda x,y,g,w,tx,c='#0c0f10',a='start':f'<text x="{x:.1f}" y="{y:.1f}" font-family="Montserrat" font-size="{g}" font-weight="{w}" fill="{c}" text-anchor="{a}" paint-order="stroke" stroke="#fff" stroke-width="{6 if c=='#136f75' else 0}">{tx}</text>'
def R(cx,x,y,w,h,f='#fff',s='#39444a',sw=3,e=''):return f'<rect x="{cx+x*k:.1f}" y="{G-(y+h)*k:.1f}" width="{w*k:.1f}" height="{h*k:.1f}" fill="{f}" stroke="{s}" stroke-width="{sw}" {e}/>'
def mensch(cx,x):
    X=cx+x*k;return f'<g fill="#dfe4e6"><circle cx="{X}" cy="{G-158*k}" r="{11*k}"/><path d="M{X-21*k} {G-84*k}V{G-128*k}Q{X-21*k} {G-143*k} {X-8*k} {G-143*k}H{X+8*k}Q{X+21*k} {G-143*k} {X+21*k} {G-128*k}V{G-84*k}Q{X+17*k} {G-80*k} {X+14*k} {G-84*k}V{G}H{X+2*k}V{G-70*k}H{X-2*k}V{G}H{X-14*k}V{G-84*k}Q{X-17*k} {G-80*k} {X-21*k} {G-84*k}Z"/></g>'
def faecher(cx,x):
    s=''
    for r in range(3):
        u=109-17-r*18.5;K=N[r*4:r*4+4]
        for d in range(len(K)-1,-1,-1):
            s+=f'<image href="{K[d]}" x="{cx+x*k:.1f}" y="{G-(u+.5+10.5+d*2)*k:.1f}" width="{14.8*k:.1f}" height="{10.5*k:.1f}"/><rect x="{cx+x*k:.1f}" y="{G-(u+.5+10.5+d*2)*k:.1f}" width="{14.8*k:.1f}" height="{10.5*k:.1f}" fill="none" stroke="#0c0f10" stroke-opacity=".3"/>'
        s+=R(cx,x-.6,u,16,3,'#1b2023','#1b2023',0)
    return s
def box(cx,f):
    s=R(cx,-30,0,60,2,'#f3f5f6')
    for a in(-14.5,9.5):s+=R(cx,a,2,5,113,'#e3e8ea','#8b959a',2)
    for i in range(5):
        y=8+i*22;s+=f'<path d="M{cx-9.5*k} {G-y*k}L{cx+9.5*k} {G-(y+11)*k}L{cx-9.5*k} {G-(y+22)*k}" fill="none" stroke="#b5bec2" stroke-width="5"/>'
    s+=f
    s+=R(cx,-21,115,42,47)+R(cx,-18,142,36,17,'#2AAFB5')+R(cx,-18,119,36,20,'#2AAFB5')+f'<circle cx="{cx}" cy="{G-150.5*k}" r="{6*k}" fill="none" stroke="#fff" stroke-width="5"/>'+t(cx,G-127*k,25,900,'Drück ab!','#fff','middle')
    s+=R(cx,-1,162,2,6,'#39444a')+f'<circle cx="{cx}" cy="{G-188*k}" r="{20*k}" fill="#e9eef0" stroke="#39444a" stroke-width="3"/>'
    s+=R(cx,-57,76,43,1,'#39444a')+R(cx,-50,77,30.5,18.5)+f'<path d="M{cx-38*k} {G-83*k}H{cx-30*k}" stroke="#39444a" stroke-width="4"/>'+t(cx-35*k,G-88*k,17,700,'Drucker','#39444a','middle')
    return s
def mass(x1,x2,y,tx):return f'<path d="M{x1:.1f} {y-9}V{y+9}M{x1:.1f} {y}H{x2:.1f}M{x2:.1f} {y-9}V{y+9}" stroke="#136f75" stroke-width="3" fill="none"/>'+t((x1+x2)/2,y+32,20,900,tx,'#136f75','middle')
def hoch(x,o,u,tx):return f'<path d="M{x-9} {G-o*k:.1f}H{x+9}M{x} {G-o*k:.1f}V{G-u*k:.1f}M{x-9} {G-u*k:.1f}H{x+9}" stroke="#136f75" stroke-width="3" fill="none"/>'+t(x+16,G-(o+u)/2*k+7,20,900,tx,'#136f75')
A,B=430,1330
s=t(60,72,40,900,'So viel Platz brauchen die 3 Fächer')
s+=t(60,140,28,900,'A: rechts daneben')+t(60,174,20,500,'Steht gut 10 cm weiter raus als der Kasten')
s+=t(960,140,28,900,'B: vorn auf der Traverse')+t(960,174,20,500,'Braucht seitlich gar keinen Platz')
s+=mensch(A,75)+box(A,faecher(A,16.2))+mensch(B,62)+box(B,faecher(B,-7.4))
s+=hoch(A+36*k,109,55,'54 cm')+mass(A+15.5*k,A+32*k,G-48*k,'17 cm')
s+=hoch(B+19*k,109,55,'54 cm')+mass(B-8*k,B+8.4*k,G-48*k,'16 cm')
s+=f'<path d="M40 {G}H1760" stroke="#c3cbce" stroke-width="3"/>'+t(60,G+42,18,500,'Maßstäblich gezeichnet. Person: 1,69 m. Traversenbreite, Ablage, Bodenplatte und Softbox sind geschätzt.','#4a5256')
open('/tmp/halter.html','w').write(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1400" viewBox="0 0 1800 1400"><rect width="1800" height="1400" fill="#fff"/>{s}</svg></body>')
