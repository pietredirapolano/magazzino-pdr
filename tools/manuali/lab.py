import segno,base64,io
from PIL import Image
import pathlib
im=Image.open(pathlib.Path(__file__).resolve().parent.parent.parent/'logo.png').convert('RGBA')
px=im.load();inv=Image.new('RGBA',im.size);p2=inv.load()
for y in range(im.size[1]):
  for x in range(im.size[0]):
    R,G,B,A=px[x,y];p2[x,y]=(17,17,17,A) if (R>200 and G>200 and B>200) else (R,G,B,A)
def b64(img):
  b=io.BytesIO();img.save(b,'PNG');return base64.b64encode(b.getvalue()).decode()
SQ=b64(inv.crop((0,0,132,160)));WM=b64(inv);WMW=b64(im)
U='https://pietredirapolano.github.io/magazzino-pdr/#/'
def qr(data,S):
  m=segno.make(data,error='h',boost_error=False).matrix;n=len(m);s=S/n
  return ''.join(f'M{k*s:.3f} {r*s:.3f}h{s:.3f}v{s:.3f}h-{s:.3f}z' for r,row in enumerate(m) for k,v in enumerate(row) if v)
F='font-family="Roboto, Arial, sans-serif"'
def qrblock(url,x,y,S):
  cx,cy=x+S/2,y+S/2;l=S*0.2
  return f'<g transform="translate({x} {y})"><path fill="#111" d="{qr(url,S)}"/></g><rect x="{cx-l*.55}" y="{cy-l*.62}" width="{l*1.1}" height="{l*1.24}" rx=".4" fill="#fff"/><image x="{cx-l*.45}" y="{cy-l*.52}" width="{l*.9}" height="{l*1.04}" href="data:image/png;base64,{SQ}"/>'
def art(id_,cod,nome,mat,sito,w=63.5,h=33.9):
  S=30.9
  return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 63.5 33.9" style="width:{w}mm;height:{h}mm" {F}><rect x=".1" y=".1" width="63.3" height="33.7" rx="1.5" fill="#fff" stroke="#B4B2A9" stroke-width=".2"/>{qrblock(U+'articoli/'+id_,1.5,1.5,S)}
<rect x="33.8" y="1.5" width="28.2" height="6" rx=".7" fill="#111"/><text x="47.9" y="5.6" text-anchor="middle" font-size="2.9" font-weight="bold" fill="#fff" textLength="26" lengthAdjust="spacingAndGlyphs">{cod}</text>
<text x="34" y="12.6" font-size="3.4" fill="#111">{nome}</text><text x="34" y="16.2" font-size="2.1" fill="#5F5E5A">{mat}</text><text x="34" y="19.2" font-size="2.1" fill="#5F5E5A">{sito}</text>
<image x="33.8" y="23.4" width="28.2" height="6.5" preserveAspectRatio="xMinYMid meet" href="data:image/png;base64,{WM}"/></svg>'''
def big(kind,code,url,sub,band=None,w=99.1,h=42.3):
  S=38.3;bd=f'<rect x="42" y="2" width="55" height="8.5" rx="1" fill="{band}"/><text x="69.5" y="8.2" text-anchor="middle" font-size="5" font-weight="bold" fill="#fff" letter-spacing=".6">{kind}</text>' if band else f'<text x="43" y="8" font-size="3.6" fill="#5F5E5A" letter-spacing="1">{kind}</text>'
  return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 99.1 42.3" style="width:{w}mm;height:{h}mm" {F}><rect x=".1" y=".1" width="98.9" height="42.1" rx="1.5" fill="#fff" stroke="#B4B2A9" stroke-width=".2"/>{qrblock(url,2,2,S)}{bd}
<text x="43" y="25.5" font-size="14" font-weight="bold" fill="#111" textLength="{min(53,len(code)*8.6)}" lengthAdjust="spacingAndGlyphs">{code}</text><text x="43" y="31" font-size="2.6" fill="#5F5E5A">{sub}</text>
<image x="43" y="33.5" width="40" height="6.5" preserveAspectRatio="xMinYMid meet" href="data:image/png;base64,{WM}"/></svg>'''
def zona(c,sub="Magazzino Firenze"):return big("ZONA",c,U+'zone/'+c,sub)
def cassa(n):return big("CASSA",n,U+'zone/C'+n,"Scansiona per vedere il contenuto")
def imp(n,w=63.5,h=33.9):
  S=26
  return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 63.5 33.9" style="width:{w}mm;height:{h}mm" {F}><rect x=".1" y=".1" width="63.3" height="33.7" rx="1.5" fill="#fff" stroke="#B3261E" stroke-width=".5"/><rect x=".1" y=".1" width="63.3" height="6.5" rx="1.5" fill="#B3261E"/><text x="31.75" y="4.9" text-anchor="middle" font-size="4" font-weight="bold" fill="#fff" letter-spacing="1.2">IMPEGNATO</text>
{qrblock(U+'imp/'+n,2,7.2,S)}<text x="30" y="16" font-size="6" font-weight="bold" fill="#111">IMP {n}</text><text x="30" y="21.5" font-size="2.3" fill="#5F5E5A">Non vendere: riservato</text><text x="30" y="25" font-size="2.3" fill="#5F5E5A">CO _______________</text><text x="30" y="29" font-size="2.3" fill="#5F5E5A">Data ______________</text></svg>'''
