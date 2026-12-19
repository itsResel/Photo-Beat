# Eigener Code und QR-Code pro Citycard. Dieselbe Liste steht in site/_worker.js (CODES).
import segno,io,re
PRIVAT=[('S_01Freilich','NUFREILICH'),('S_02Fahrer','FAHRER'),('S_03Spiegel','SPIEGEL'),('S_04Unscharf','UNSCHARF'),('S_05Karte','DIESEKARTE'),('S_06Ledig','LEDIG'),('S_07Guck','NUGUCK'),('S_08Ruhe','RUHEBITTE'),('S_09Begleitung','BEGLEITUNG'),('S_10Onkel','COOLERONKEL'),('S_11Tante','COOLETANTE')]
FIRMA=[('B_1Praktikant','PRAKTIKANT'),('B_2Intranet','INTRANET'),('B_3Montag','MONTAG'),('B_4Feierabend','FEIERABEND'),('B_5Zustaendig','NICHTICH'),('B_6Mail','MAIL'),('B_7Arbeitszeit','ARBEITSZEIT'),('B_8Buffet','BUFFET')]
def qr(code):
    q=segno.make('https://www.photo-beat.de/k/'+code.lower(),error='m');b=io.BytesIO();q.save(b,kind='svg',xmldecl=False,svgns=False,border=0,scale=1)
    return re.search(r' d="([^"]+)"',b.getvalue().decode())[1],q.symbol_size(border=0)[0]
def band(vor,code,bg,fg,cbg,cfg):
    return f'<div style="position: absolute; left: 36px; top: 263px; width: 372px; box-sizing: border-box; padding: 7px 8px 7px 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; background: {bg}; color: {fg}; border-radius: 8px"><span style="white-space: nowrap; font-size: 14.5px; line-height: 1.15; font-weight: 900; letter-spacing: -.4px"><span style="display: block; font-size: 10.5px; font-weight: 700; letter-spacing: 0">{vor}</span>Fotoaufgaben geschenkt</span><span style="white-space: nowrap; padding: 7px 9px; background: {cbg}; color: {cfg}; border-radius: 5px; font-size: 14.5px; line-height: 1; font-weight: 900; letter-spacing: .4px">{code}</span></div>'
