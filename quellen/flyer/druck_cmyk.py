# RGB-PDFs aus druck.mjs nach CMYK (FOGRA51), Schriften in Pfade, je Motiv 2 Seiten + eine Gesamtdatei
import subprocess,os
I='/usr/share/color/icc/';O='/tmp/druck/fertig/';os.makedirs(O,exist_ok=True)
L=[('S_04Unscharf','01_Unscharf'),('S_07Guck','02_Nu_guck_ni_so'),('S_02Fahrer','03_Fahrer'),('S_03Spiegel','04_Spiegel'),('B_1Praktikant','05_Praktikant'),('B_5Zustaendig','06_Nicht_zustaendig'),('B_8Buffet','07_Buffet'),('B_4Feierabend','08_Feierabend')]
def gs(out,ein):
    subprocess.run(['gs','-q','-dNOPAUSE','-dBATCH','-dSAFER','-sDEVICE=pdfwrite','-dCompatibilityLevel=1.4','-sColorConversionStrategy=CMYK','-sProcessColorModel=DeviceCMYK',f'--permit-file-read={I}',f'-sDefaultRGBProfile={I}sRGB.icc',f'-sOutputICCProfile={I}PSOcoated_v3.icc','-dRenderIntent=1','-dNoOutputFonts','-dAutoFilterColorImages=false','-dColorImageFilter=/FlateEncode','-dDownsampleColorImages=false','-dDownsampleGrayImages=false',f'-sOutputFile={out}']+ein,check=True)
alle=[]
for a,b in L:
    e=[f'/tmp/druck/{a}_1.pdf',f'/tmp/druck/{a}_2.pdf'];alle+=e;gs(O+b+'.pdf',e)
gs(O+'Citycards_alle_8_Motive.pdf',alle)
