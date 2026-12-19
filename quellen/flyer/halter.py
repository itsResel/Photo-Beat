import re
B=open('box.py').read();exec("import re\n"+B[B.index('def box('):B.index('def dunkel')])
def taschen(x,y0,u=1):
    T=[('#2AAFB5','#001516','Nu','freilich!'),('#07090a','#7fe3e7','nur der','Fahrer.'),('#f3f5f6','#136f75','Nu guck','ni so.')];s=''
    for i,(bg,fg,a,b) in enumerate(T):
        y=y0+i*64
        s+=f'<rect x="{x}" y="{y}" width="72" height="52" rx="1.5" fill="{bg}" stroke="#39444a" stroke-width="1.5"/><text x="{x+7}" y="{y+17}" font-family="Montserrat" font-size="11" font-weight="300" fill="{fg}">{a}</text><text x="{x+7}" y="{y+31}" font-family="Montserrat" font-size="13" font-weight="900" fill="{fg}">{b}</text><path d="M{x-5} {y+33}H{x+77}V{y+58}H{x-5}Z" fill="#1b2023"/>'
    return s+f'<path d="M{x-5} {y0+40}V{y0+186}" stroke="#1b2023" stroke-width="5"/>'+''.join(f'<rect x="{x-17}" y="{y0+k}" width="16" height="13" rx="4" fill="#1b2023"/>' for k in(44,172))
box1=box('a/box_firm.svg','#39444a','#e9eef0','','#2AAFB5',schirm('#2AAFB5','Drück ab!','3 · 2 · 1')+taschen(318,560))
box1=re.sub(r'style="position: absolute[^"]*"','x="60" y="130" width="330" height="904" overflow="visible"',box1,1)
gross=f'<g transform="translate(760,270) scale(3.1) translate(-318,-560)">{taschen(318,560)}<path d="M301 540V770" stroke="#8b959a" stroke-width="20"/><path d="M301 540V770" stroke="#cfd5d8" stroke-width="12"/>'+''.join(f'<rect x="288" y="{560+k}" width="28" height="13" rx="5" fill="#1b2023"/>' for k in(44,172))+'</g>'
t=lambda x,y,g,w,s,c='#0c0f10',a='start':f'<text x="{x}" y="{y}" font-family="Montserrat" font-size="{g}" font-weight="{w}" fill="{c}" text-anchor="{a}">{s}</text>'
open('/tmp/halter.html','w').write(f'''<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1240" height="1130" viewBox="0 0 1240 1130"><rect width="1240" height="1130" fill="#fff"/>
{t(60,78,40,900,'Kartenhalter an der Traverse')}
{box1}{gross}
{t(60,1095,21,700,'Drucker links, Karten rechts')}
{t(764,180,24,900,'Drei Fächer übereinander')}
{t(700,985,21,700,'Zwei Klammern fassen um das 50-mm-Rohr,')}{t(700,1015,21,700,'mit Schraube festgezogen. Nichts geklebt.')}
{t(700,1055,21,500,'Je Fach etwa 50 Karten','#4a5256')}
</svg></body>''')
