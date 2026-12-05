"""Crea i PDF della guida da guida/guida.html (serve Playwright; Gloock da @fontsource/gloock in /tmp/fnt)."""
import asyncio,pathlib
from playwright.async_api import async_playwright
R=pathlib.Path(__file__).resolve().parent.parent;G=R/"guida"
FONT="/tmp/fnt/package/files/gloock-latin-400-normal.woff2"
OUT=[("codici","codici.pdf","Come leggere i codici",None),
 ("manuale","manuale-amministratore.pdf","Manuale d'uso","admin"),
 ("manuale","manuale-utente-pdr.pdf","Manuale d'uso","pdr"),
 ("manuale","manuale-agente.pdf","Manuale d'uso","agente"),
 ("manuale","manuale-rivenditore.pdf","Manuale d'uso","rivenditore")]
NOMI={"admin":"Amministratore","pdr":"Utente PDR","agente":"Agente","rivenditore":"Rivenditore"}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page()
    for parte,f,tit,ruolo in OUT:
      await pg.goto((G/"guida.html").as_uri());
      await pg.add_style_tag(content=f"@font-face{{font-family:Gloock;src:url('file://{FONT}')}}")
      await pg.evaluate("""([parte,tit,sotto,ruolo])=>{document.querySelectorAll('[data-parte]').forEach(s=>{if(s.dataset.parte!==parte)s.remove()});
        if(ruolo)document.querySelectorAll('[data-ruoli]').forEach(e=>{if(!e.dataset.ruoli.split(' ').includes(ruolo))e.remove()});
        document.getElementById('titolo').textContent=tit;document.getElementById('sotto').textContent=sotto}""",
        [parte,tit,"Magazzino PDR"+(" · "+NOMI[ruolo] if ruolo else ""),ruolo])
      await pg.evaluate("document.fonts.ready");await pg.wait_for_timeout(200)
      await pg.pdf(path=str(G/f),format="A4",print_background=True,display_header_footer=True,
        header_template="<span></span>",
        footer_template='<div style="width:100%;font:8px Roboto,Arial;color:#7c7c7c;padding:0 15mm;display:flex;justify-content:space-between"><span>Pietre di Rapolano · Magazzino PDR · '+tit+'</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
        margin={"top":"14mm","bottom":"16mm","left":"15mm","right":"15mm"})
      print(f)
    await b.close()
asyncio.run(main())
