import sys,asyncio,pathlib
HERE=pathlib.Path(__file__).resolve().parent;REPO=HERE.parent.parent
sys.path.insert(0,str(HERE))
import lab
from playwright.async_api import async_playwright
OUT=REPO/'guida'  # i manuali si scrivono direttamente in guida/
# Gloock per i PDF: npm pack @fontsource/gloock e scompatta in /tmp/fnt (vedi README)
FONT="/tmp/fnt/package/files/gloock-latin-400-normal.woff2"
WEBFONT='<link href="https://fonts.googleapis.com/css2?family=Gloock&family=Roboto:wght@400;500;600;700&display=swap" rel="stylesheet"><meta name="viewport" content="width=device-width,initial-scale=1">'

CSS="""
@page{size:A4;margin:13mm 14mm 15mm}
*{box-sizing:border-box}
body{margin:0;font:10.5pt/1.45 Roboto,Arial,sans-serif;color:#212529;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2{font-family:Gloock,Georgia,serif;font-weight:400;margin:0;line-height:1.1}
h2{font-size:18pt;margin:18px 0 8px;break-after:avoid;display:flex;align-items:center;gap:10px}
h2 .n{display:inline-grid;place-items:center;width:9mm;height:9mm;border-radius:50%;background:var(--c);color:#fff;font:700 12pt Roboto,Arial}
h3{font:600 9pt Roboto,Arial;text-transform:uppercase;letter-spacing:1.4px;color:var(--c);margin:14px 0 6px;break-after:avoid}
p{margin:0 0 7px}
.cover{display:flex;align-items:center;gap:16px;background:#1b1a19;color:#fff;padding:16px 20px;border-radius:4px 4px 0 0}
.cover img{height:40px}.cover .t{border-left:1px solid rgba(255,255,255,.35);padding-left:16px}
.cover h1{font-size:23pt}.cover p{margin:3px 0 0;color:#c1c1c1;font-size:8.5pt;letter-spacing:1.4px;text-transform:uppercase}
.strip{background:var(--c);color:#fff;padding:7px 20px;border-radius:0 0 4px 4px;font-size:9pt;display:flex;justify-content:space-between;margin-bottom:14px}
.breve{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:0 0 6px}
.breve div{background:var(--l);border-radius:8px;padding:9px 11px;break-inside:avoid}.breve b{display:block;color:var(--c);font-size:10.5pt;margin-bottom:2px}
.step{display:grid;grid-template-columns:9mm 1fr;gap:10px;margin:0 0 9px;break-inside:avoid}
.step .k{width:8mm;height:8mm;border-radius:50%;border:2px solid var(--c);color:var(--c);display:grid;place-items:center;font-weight:700}
.step p{margin:0}
.row{display:grid;grid-template-columns:1fr 64mm;gap:16px;align-items:start;break-inside:avoid;margin-bottom:6px}
.row.r2{grid-template-columns:1fr 1fr}
.phone{width:62mm;border:2.6mm solid #1b1a19;border-radius:7mm;background:#fff;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.18);font-size:7.6pt;line-height:1.3;margin:0 auto}
.phone .bar{background:#1b1a19;color:#fff;padding:5px 9px 6px;font:400 9pt Gloock,Georgia;display:flex;justify-content:space-between;align-items:center}
.phone .bar small{font:400 6.5pt Roboto;color:#c1c1c1;letter-spacing:1px;text-transform:uppercase}
.scr{padding:8px;min-height:30mm}
.scr h4{margin:0 0 6px;font:400 11pt Gloock,Georgia}
.li{border:1px solid #dedede;border-left:3px solid #c1c1c1;border-radius:5px;padding:5px 7px;margin-bottom:4px;display:flex;justify-content:space-between;gap:6px}
.li.ok{border-left-color:#24692F;background:#eef6ee}.li.wip{border-left-color:#C68A00;background:#fdf6e6}.li.ko{border-left-color:#D11916;background:#fbebeb}
.li b{font-weight:600}.li .q{white-space:nowrap;text-align:right}.mut{color:#7c7c7c}
.btn{display:block;text-align:center;border-radius:99px;padding:5px 8px;margin-top:5px;font-weight:600;font-size:7.4pt;letter-spacing:.6px;text-transform:uppercase;border:1px solid #212529}
.btn.f{background:var(--c);border-color:var(--c);color:#fff}.btn.k{background:#212529;color:#fff}
.btns{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.fld{border:1px solid #c1c1c1;border-radius:5px;padding:3px 6px;margin:2px 0 5px;background:#fff}.fld i{font-style:normal;color:#7c7c7c;font-size:6.5pt;display:block}
.calc{display:grid;grid-template-columns:repeat(5,auto);gap:3px;align-items:center;text-align:center;margin:4px 0}
.calc .fld{margin:0;padding:3px}.calc b{font-size:10pt}
.res{background:var(--l);color:var(--c);border-radius:5px;padding:5px;text-align:center;font-weight:700;font-size:9pt}
.vf{height:24mm;border-radius:5px;background:#2b2a28;position:relative;margin-bottom:6px;display:grid;place-items:center;color:#fff;font-size:7pt}
.vf:before{content:"";position:absolute;inset:4mm 12mm;border:2px solid #fff;border-radius:3px}
.dlg{border:1px solid #dedede;border-radius:8px;padding:8px;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.chip{display:inline-block;border:1px solid #c1c1c1;border-radius:99px;padding:1px 7px;margin:0 3px 3px 0;font-size:7pt}.chip.on{background:var(--c);border-color:var(--c);color:#fff}
.prog{height:5px;background:#e6e6e6;border-radius:9px;overflow:hidden;margin:3px 0 7px}.prog i{display:block;height:100%;background:var(--c)}
.box{border-left:4px solid var(--c);background:var(--l);padding:8px 11px;border-radius:0 6px 6px 0;margin:8px 0 10px;break-inside:avoid}
.box.warn{border-color:#D11916;background:#fbebeb}
.box b:first-child{display:block;margin-bottom:2px}
table{border-collapse:collapse;width:100%;font-size:9.3pt;margin:4px 0 10px}tr{break-inside:avoid}
th{text-align:left;font-weight:600;color:#fff;background:var(--c);padding:5px 7px}
td{border-bottom:1px solid #e3e3e3;padding:5px 7px;vertical-align:top}
tr:nth-child(even) td{background:#fafafa}
.labs{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end;margin:6px 0 4px;break-inside:avoid}
.labs figure{margin:0;max-width:80mm}.labs figcaption{font-size:8pt;color:#5f5e5a;margin-top:3px}
.flow{display:flex;align-items:center;gap:6px;margin:8px 0 12px;flex-wrap:wrap;break-inside:avoid}
.flow span{background:var(--l);color:var(--c);border:1.5px solid var(--c);border-radius:8px;padding:6px 10px;font-weight:600;text-align:center;line-height:1.2}
.flow span small{display:block;font-weight:400;color:#5f5e5a;font-size:7.8pt}
.flow em{font-style:normal;color:var(--c);font-size:15pt}
.sheet{border:1px solid #c1c1c1;padding:8px;font-size:6.8pt;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.sheet table{font-size:6.6pt;margin:3px 0}.sheet th{padding:2px 4px}.sheet td{padding:2px 4px;height:11px}
.pb{break-before:page}
@media screen{body{max-width:820px;margin:0 auto;padding:14px}}
@media screen and (max-width:760px){.row,.row.r2,.breve{grid-template-columns:1fr!important}.phone{margin:8px auto 4px}.cover{flex-wrap:wrap}.cover h1{font-size:19pt}.strip{flex-direction:column;gap:2px}.labs svg{max-width:100%;height:auto}table{font-size:9pt}}
.end{margin-top:14px;font-size:8.5pt;color:#7c7c7c;border-top:1px solid #dedede;padding-top:6px}
"""

async def local_font(pg):
  # nei PDF il font Gloock si carica dal file locale (il link a Google Fonts serve per la versione web)
  if pathlib.Path(FONT).exists():await pg.add_style_tag(content="@font-face{font-family:Gloock;src:url('file://%s')}"%FONT)
def phone(title,body,sub=""):
  return f'<div class="phone"><div class="bar"><span>Magazzino</span><small>{sub}</small></div><div class="scr">{("<h4>"+title+"</h4>") if title else ""}{body}</div></div>'
def steps(lst):return "".join(f'<div class="step"><div class="k">{i}</div><p>{t}</p></div>' for i,t in enumerate(lst,1))
def page(color,light,title,sub,body,stato="Le funzioni descritte non sono ancora nell'app"):
  return f'''<!DOCTYPE html><html lang="it"><head><meta charset="utf-8">{WEBFONT}<style>{CSS}</style></head><body style="--c:{color};--l:{light}">
<div class="cover"><img src="../logo.png"><div class="t"><h1>{title}</h1><p>Magazzino PDR · {sub}</p></div></div>
<div class="strip"><span>Prima versione · 17 dicembre 2026</span><span>{stato}</span></div>{body}</body></html>'''

ART=lab.art('a252','PDR067-VA052-MO','Fiano CH','Travertino Light Blend','sito: VA052CH')

# ---------------- INVENTARIO ----------------
inv=f'''
<div class="box"><b>Colli</b>Casse, pallet, legacci, pacchi e scatole hanno tutti l'etichetta «COLLO» con il numero. Scansioni l'etichetta nella zona (o dentro un altro collo, per esempio le scatole sopra un pallet) e il collo si registra lì; il tipo si cambia dalla sua pagina. Dentro un collo, per gli articoli con l'imballo standard c'è il pulsante <b>«Cassa standard · 160 pz»</b>: un tocco e conta la cassa piena. Se il collo è dentro un altro, <b>Fatto: torna a…</b> riporta al collo che lo contiene.</div>
<div class="breve">
<div><b>Una zona alla volta</b>Scansioni la zona, conti tutto quello che c'è, chiudi la zona.</div>
<div><b>Zona in conta = bloccata</b>Finché la conti, lì niente carichi e scarichi. Le altre zone lavorano.</div>
<div><b>Scrivi pezzi, non m²</b>Pacchi, scatole e pezzi: l'app converte in m², metri lineari o fogli.</div>
<div><b>Non trovati = zero</b>Alla chiusura, quello che non hai contato va a zero, dopo la tua conferma.</div>
</div>
<div class="flow"><span>Scansiona<small>la zona</small></span><em>→</em><span>Scansiona<small>casse, scatole, pezzi</small></span><em>→</em><span>Scrivi<small>le quantità</small></span><em>→</em><span>Chiudi<small>la zona</small></span><em>→</em><span>Stampa<small>il foglio della zona</small></span></div>

<h2><span class="n">1</span>Le etichette</h2>
<p>Le etichette qui sotto sono all'80% della misura reale. Ogni etichetta ha un QR: letto con l'app (o con la fotocamera di qualsiasi telefono) apre la pagina di quella zona, cassa o articolo.</p>
<div class="labs">
<figure>{lab.big('ZONA','H03',lab.U+'zone/H03','Magazzino Firenze',w=79.3,h=33.8)}<figcaption><b>Zona</b> · su scaffale, loggia, piazzale, showroom · Avery L4776</figcaption></figure>
<figure>{lab.big('CASSA','0012',lab.U+'zone/C0012','Scansiona per vedere il contenuto',w=79.3,h=33.8)}<figcaption><b>Cassa</b> · su ogni cassa di mattonelle, anche con un solo articolo · Avery L4776</figcaption></figure>
<figure>{ART}<figcaption><b>Pezzo o scatola</b> · lavabi, piatti doccia, accessori, scatole di mosaici e bordure · Avery L4773</figcaption></figure>
</div>
<table><tr><th>Dove</th><th>Come si etichetta</th></tr>
<tr><td>Scaffali, logge, piazzale</td><td>Un'etichetta ZONA ben visibile. Piazzale e logge restano zone uniche: le casse numerate bastano a ritrovare la merce.</td></tr>
<tr><td>Casse di mattonelle</td><td>Un'etichetta CASSA sul fianco. Si stampano numeri in serie (0001, 0002…): la cassa prende vita la prima volta che la scansioni.</td></tr>
<tr><td>Lavabi, piatti doccia, accessori</td><td>Un'etichetta su ogni pezzo.</td></tr>
<tr><td>Mosaici e bordure in scatola</td><td>Un'etichetta su ogni scatola.</td></tr>
<tr><td>Showroom</td><td>Etichetta ZONA per la showroom (o sotto zona); per i pezzi esposti un cartellino plastificato vicino al pezzo, non sul pezzo.</td></tr>
</table>
<h3>Stamparle</h3>
<div class="row r2"><div>{steps(["Apri la voce <b>Magazzino → Etichette</b> (o, dalla scheda di un articolo, il pulsante <b>Etichette</b>).","Scegli <b>Articoli</b> (con il numero di copie), <b>Zone</b> o <b>Casse</b> (dal numero… al numero…).","Se il foglio è già in parte usato, tocca la prima etichetta libera nello schema del foglio.","Tocca <b>Crea PDF</b> e stampa con la laser <b>al 100%</b>, senza adattare alla pagina."])}</div>
<div class="box"><b>La prima volta</b>Stampa il <b>Foglio di prova</b> su carta normale e appoggialo controluce su un foglio di etichette. Se i riquadri non coincidono, imposta lo spostamento in millimetri: resta salvato su quel telefono o computer.</div></div>

<h2><span class="n">2</span>Contare una zona</h2>
<div class="row"><div>{steps([
"Apri l'app e tocca <b>Inventario</b>. Vedi tutte le zone: <span style='color:#7c7c7c'>grigie</span> da contare, <span style='color:#C68A00'>gialle</span> in conta (con il nome di chi conta), <span style='color:#24692F'>verdi</span> contate.",
"Tocca <b>Scansiona</b> e inquadra l'etichetta della zona.",
"Conferma <b>Inizia la conta</b>. Da adesso la zona è bloccata ai movimenti."])}</div>
{phone("Inventario",'<div class="mut">18 zone contate su 52</div><div class="prog"><i style="width:35%"></i></div><div class="li ok"><b>H01</b><span class="q">contata ✓</span></div><div class="li wip"><b>H02</b><span class="q">in conta · Roberto</span></div><div class="li"><b>H03</b><span class="q mut">da contare</span></div><div class="li"><b>H04</b><span class="q mut">da contare</span></div><span class="btn f">Scansiona</span>')}</div>
<div class="row"><div>{steps([])}<div class="step"><div class="k">4</div><p>L'app mostra cosa dovrebbe esserci. Le righe sono grigie finché non le conti.</p></div><div class="step"><div class="k">5</div><p>Scansiona casse, scatole e pezzi uno alla volta: ogni riga contata diventa verde e mostra il totale fin lì.</p></div><div class="step"><div class="k">6</div><p>Pezzi sfusi senza etichetta: tocca l'articolo nell'elenco, o <b>+ Articolo</b> per cercarlo, e scrivi i pezzi. Sulle scatole con il <b>codice a barre</b> del fornitore puoi scansionare quello: se non è ancora associato, scegli l'articolo una volta e la prossima basta scansionarlo.</p></div><div class="step"><div class="k">7</div><p>Hai sbagliato? Tocca la riga e correggi: finché la zona è aperta niente è definitivo. Se devi fermarti, la zona resta in conta e riprendi anche da un altro telefono.</p></div></div>
{phone("Zona H03",'<div class="li ok"><span><b>Fiano CH</b><br><span class="mut">attesi 4 pz</span></span><span class="q">contati<br><b>4 pz</b></span></div><div class="li ok"><span><b>CASSA 0012</b><br><span class="mut">2 articoli</span></span><span class="q">contata ✓</span></div><div class="li"><span><b>Gaiole chiaro</b><br><span class="mut">attesi 2 pz</span></span><span class="q mut">—</span></div><div class="li"><span><b>Toro 2×2 Noce</b><br><span class="mut">attesi 30 pz</span></span><span class="q mut">—</span></div><div class="btns"><span class="btn f">Scansiona</span><span class="btn">+ Articolo</span></div><span class="btn k">Chiudi zona</span>',"in conta")}</div>

<h2><span class="n">3</span>Come si conta ogni articolo</h2>
<table><tr><th>Articoli</th><th>Scansioni</th><th>Scrivi</th><th>Esempio</th></tr>
<tr><td><b>Lavabi, piatti doccia, accessori</b></td><td>il pezzo</td><td>niente: 1 scansione = 1 pezzo</td><td>6 lavabi = 6 scansioni</td></tr>
<tr><td><b>Mosaici, bordure in scatola</b></td><td>la scatola</td><td>niente se è piena; il numero se è aperta</td><td>scatola da 11 fogli aperta: scrivi 7</td></tr>
<tr><td><b>Bordure sfuse</b></td><td>niente: tocchi l'articolo</td><td>i pezzi</td><td>9 torelli</td></tr>
<tr><td><b>Mattonelle</b></td><td>la cassa, poi scegli l'articolo</td><td>pacchi × pezzi per pacco + sfusi</td><td>3 × 8 + 5 = 29 pz = 7,18 m²</td></tr>
<tr><td><b>Composizioni COMP40, COMP60</b></td><td>la cassa, poi l'articolo</td><td>i m² scritti sui pacchi</td><td>2 pacchi da 1,49 = 2,98 m²</td></tr>
<tr><td><b>Pezzi in showroom</b></td><td>il cartellino plastificato</td><td>niente; per pannelli di mattonelle o mosaico i m²</td><td>1 lavabo esposto = 1 scansione</td></tr>
</table>
<h3>La cassa di mattonelle</h3>
<div class="row"><div>{steps([
"Scansiona l'etichetta CASSA. Vedi cosa conteneva l'ultima volta (alla prima conta è vuota).",
"Tocca l'articolo, o <b>+ Articolo</b> se non c'era. <b>Pezzi per pacco</b> è già scritto: se in questa cassa è diverso, correggilo e l'app lo ricorda per questa cassa.",
"Scrivi pacchi e pezzi sfusi: l'app calcola pezzi e m² dalle misure della mattonella.",
"Ripeti per ogni articolo della cassa; se un articolo non c'è più scrivi 0.",
"Tocca <b>Cassa contata</b> e torni all'elenco della zona. Puoi riaprire la cassa in qualsiasi momento finché la zona non è chiusa."])}</div>
{phone("CASSA 0012",'<div class="mut" style="margin-bottom:4px">Light Blend Premium 40,6×61 · 0,248 m²/pz</div><div class="calc"><div class="fld"><i>pacchi</i><b>3</b></div><b>×</b><div class="fld"><i>pz/pacco</i><b>8</b></div><b>+</b><div class="fld"><i>sfusi</i><b>5</b></div></div><div class="res">29 pezzi = 7,18 m²</div><span class="btn">Aggiungi</span><div class="li ok" style="margin-top:6px"><b>Light Blend Premium</b><span class="q">7,18 m²</span></div><div class="li ok"><b>Light Blend Moderno</b><span class="q">12,40 m²</span></div><span class="btn f">Cassa contata</span>',"zona H03")}</div>
<h3>La scatola aperta</h3>
<div class="row r2"><div><p>Mosaici e bordure: alla scansione l'app propone <b>Scatola piena</b>, con il numero di pezzi scritto nella scheda dell'articolo. Se la scatola è aperta scrivi quanti ne restano e tocca <b>Aggiungi</b>.</p><div class="box"><b>Pezzi per confezione</b>Se la scheda non lo dice, alla prima scansione l'app lo chiede e lo salva. Può cambiare da un arrivo all'altro: correggilo quando serve.</div></div>
{phone("Tuscany Mix 5×5",'<div class="mut">scatola da 11 fogli</div><span class="btn f">Scatola piena · 11</span><div class="fld" style="margin-top:6px"><i>scatola aperta: quanti ne restano</i><b>7</b></div><div class="res">7 Fogli</div><span class="btn">Aggiungi</span>',"zona H07")}</div>

<h2><span class="n">4</span>Chiudere la zona</h2>
<div class="row"><div>{steps([
"Tocca <b>Chiudi zona</b>. Il riepilogo ha tre gruppi: <b style='color:#24692F'>uguali</b>, <b style='color:#C68A00'>differenze</b> (più o meno merce del registrato), <b style='color:#D11916'>non trovati</b>.",
"Controlla bene i <b>non trovati</b>: se un articolo c'è ma l'hai saltato, torna indietro e contalo. Quelli confermati vanno a zero.",
"Tocca <b>Conferma chiusura</b>: le quantità contate diventano le giacenze ufficiali, a tuo nome, con data e ora. La zona si sblocca.",
"Una zona chiusa si può riaprire e ricontare: resta traccia di tutte e due le conte."])}</div>
{phone("Chiudi H03",'<div class="li ok"><b>Uguali</b><span class="q">12 articoli</span></div><div class="li wip"><span><b>Differenze</b><br><span class="mut">Fiano CH +1 pz<br>Light Blend Premium −2,48 m²</span></span><span class="q">2</span></div><div class="li ko"><span><b>Non trovati → 0</b><br><span class="mut">Gaiole chiaro (2 pz)</span></span><span class="q">1</span></div><span class="btn">Torna alla conta</span><span class="btn f">Conferma chiusura</span>',"riepilogo")}</div>

<h3>Il foglio della zona</h3>
<div class="row r2"><div><p>Appena chiusa la zona stampa il suo foglio e appendilo nella zona: dice cosa c'è e ha una griglia per segnare a mano i movimenti fatti al volo.</p>{steps(["Chi prende o mette merce senza telefono scrive una riga: data, nome, movimento, articolo, quantità.","Appena possibile il movimento si registra nell'app e si spunta l'ultima colonna.","Quando il foglio è pieno, o dopo una nuova conta, si ristampa."])}</div>
<div class="sheet"><b style="font-size:9pt">Zona H03</b> · contata il 9/12/2026 da Roberto<table><tr><th>Codice</th><th>Articolo</th><th>Cassa</th><th>Q.tà</th></tr><tr><td>PDR067-PR-1624-MO</td><td>Light Blend Prem.</td><td>0012</td><td>42,3 m²</td></tr><tr><td>PDR067-VA052-MO</td><td>Fiano CH</td><td>—</td><td>5 pz</td></tr><tr><td>PDR075-BO020020-RU</td><td>Toro 2×2 Noce</td><td>—</td><td>30 pz</td></tr></table><b>Movimenti segnati a mano</b><table><tr><th>Data</th><th>Nome</th><th>Movimento</th><th>Articolo</th><th>Q.tà</th><th>App ✓</th></tr><tr><td>10/12</td><td>Lorenzo</td><td>scarico</td><td>Fiano CH</td><td>1</td><td>✓</td></tr><tr><td></td><td></td><td></td><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td><td></td><td></td><td></td></tr></table></div></div>

<h2><span class="n">5</span>Avanzamento e casi particolari</h2>
<p>La pagina <b>Inventario</b> mostra quante zone sono contate su 52 e chi sta contando cosa. Ogni differenza registrata alla chiusura resta nei <b>Movimenti</b> (tipo Conta fisica, nota «Inventario zona …»). Prima si conta Firenze; Tivoli dopo, con lo stesso metodo.</p>
<table><tr><th>Caso</th><th>Cosa fare</th></tr>
<tr><td>Due persone nella stessa zona</td><td>Il secondo si unisce alla conta aperta: le scansioni si sommano.</td></tr>
<tr><td>Cassa irraggiungibile</td><td>Non chiudere la zona finché non è contata. Se serve sbloccarla, <b>Annulla la conta</b> (le giacenze restano come prima) e riprendi più tardi.</td></tr>
<tr><td>Etichetta che non si legge</td><td>Scrivi il codice a mano o cerca l'articolo per nome.</td></tr>
<tr><td>Merce che nell'app non esiste</td><td>Fai una foto e avvisa l'amministratore: crea la scheda, poi la aggiungi alla conta con <b>+ Articolo</b>.</td></tr><tr><td>Hai sbagliato una scansione</td><td>Tocca la riga dell'articolo: compaiono le singole scansioni, ognuna con × per toglierla.</td></tr>
</table>
<div class="end">Pietre di Rapolano · Magazzino PDR · Manuale inventario · bozza</div>'''

# ---------------- VENDITA ----------------
ven=f'''
<div class="breve">
<div><b>Impegnare</b>Riserva la merce per un cliente: resta in magazzino ma non è più disponibile per altri.</div>
<div><b>Da dove</b>Se il cliente ha scelto una cassa, una zona o un pezzo, l'impegnativa lo ricorda.</div>
<div><b>Consegnare</b>Alla consegna scarichi dalla posizione giusta e l'impegnativa si chiude.</div>
<div><b>Vendita = Vendita</b>Tutto ciò che esce per un cliente si scarica con causale Vendita.</div>
</div>
<div class="flow"><span>Impegnativa<small>quantità, da dove</small></span><em>→</em><span>Etichetta IMPEGNATO<small>se è un pezzo unico</small></span><em>→</em><span>Consegna<small>scarico dalla posizione</small></span><em>→</em><span>Chiusa<small>impegnativa evasa</small></span></div>

<h2><span class="n">1</span>Fare l'impegnativa</h2>
<div class="row"><div>{steps([
"Scansiona l'articolo (o cercalo) e tocca <b>Impegnativa</b>.",
"Scrivi venditore, conferma d'ordine e quantità.",
"<b>Da dove</b> (facoltativo): scansiona la zona o la cassa da cui uscirà la merce, se il cliente ha scelto un lotto o una cassa precisa.",
"<b>Pezzo preciso</b> (facoltativo): per un pezzo unico attacca un'etichetta IMPEGNATO e scansionala. Se non si può attaccare, segna il collo e fai una foto.",
"Tocca <b>Registra impegnativa</b>: il disponibile scende, la giacenza no."])}</div>
{phone("Impegnativa",'<div class="mut" style="margin-bottom:4px">Fiano CH · PDR067-VA052-MO</div><div class="fld"><i>venditore</i>Roberto</div><div class="fld"><i>conferma d\'ordine</i>CO 245/26</div><div class="fld"><i>quantità</i>1 pz</div><div class="fld"><i>da dove</i>MOSTRA FIRENZE ✓</div><div class="fld"><i>pezzo preciso</i>IMP 0042 ✓ · 📷 1 foto</div><span class="btn f">Registra impegnativa</span>',"Fiano CH")}</div>
<h3>L'etichetta IMPEGNATO</h3>
<div class="row r2"><div class="labs" style="margin:0"><figure>{lab.imp('0042')}<figcaption>Avery L4773 · serie numerata, si riusa dopo la consegna</figcaption></figure></div>
<div><p>Serve per i pezzi unici: un lavabo scelto dal cliente, un pezzo in showroom, una lastra. Il codice (es. IMP 0042) è unico e resta abbinato all'impegnativa finché il pezzo non è consegnato.</p><p>Chiunque la scansioni vede subito per chi è riservato il pezzo.</p></div></div>
<div class="box warn"><b>Merce impegnata su una posizione</b>Se qualcuno prova a scaricarla per un altro motivo, l'app avvisa «impegnata per CO 245/26 (Roberto)» e chiede conferma.</div>

<h2><span class="n">2</span>Consegna</h2>
<div class="row"><div>{steps([
"Scansiona l'etichetta IMPEGNATO, se c'è, o l'articolo; oppure apri l'impegnativa da <b>Impegnative aperte</b>.",
"Tocca <b>Consegna</b>. Se l'impegnativa ha una posizione l'app la propone; altrimenti scansiona la zona o la cassa da cui prendi la merce.",
"Scrivi la quantità consegnata e il numero del documento di trasporto (DDT).",
"Conferma: la merce esce con causale <b>Vendita</b> e l'impegnativa si chiude. Se consegni meno, il resto resta impegnato.",
"Togli l'etichetta IMPEGNATO dal pezzo e rimettila tra quelle da riusare."])}</div>
{phone("Consegna",'<div class="li wip"><span><b>CO 245/26</b> · Roberto<br><span class="mut">Fiano CH · 1 pz · IMP 0042</span></span></div><div class="fld"><i>da</i>MOSTRA FIRENZE</div><div class="fld"><i>quantità consegnata</i>1 pz</div><div class="fld"><i>DDT</i>1187/26</div><span class="btn f">Conferma consegna</span>',"Fiano CH")}</div>

<h2><span class="n">3</span>Vendita senza impegnativa</h2>
<div class="row r2"><div>{steps([
"Scansiona l'articolo e tocca <b>Scarico</b>.",
"Causale <b>Vendita</b>.",
"Scansiona o scegli la posizione (zona o cassa).",
"Scrivi quantità e DDT o cliente, poi conferma."])}</div>
<div class="box"><b>Una regola sola</b>Tutto quello che esce per un cliente si scarica come Vendita, con il riferimento del documento quando c'è. Le rotture restano solo rotture: così i numeri delle perdite sono veri.</div></div>
<div class="end">Pietre di Rapolano · Magazzino PDR · Impegnativa e vendita · bozza</div>'''

# ---------------- ROTTURE ----------------
rot=f'''
<div class="breve">
<div><b>Causale Rottura</b>La merce rotta esce separata dalle vendite: si sa quanto si perde e dove.</div>
<div><b>Una causa sempre</b>Trasporto, movimentazione, difetto del fornitore, in esposizione.</div>
<div><b>Foto se serve</b>Per un difetto del fornitore la foto serve per il reclamo.</div>
<div><b>In pezzi</b>Mattonelle e bordure si scrivono in pezzi: l'app converte.</div>
</div>
<h2><span class="n">1</span>Registrare una rottura</h2>
<div class="row"><div>{steps([
"Scansiona l'articolo rotto, o la cassa per le mattonelle, e tocca <b>Scarico</b>.",
"Scegli la causale <b>Rottura</b>.",
"Posizione: se hai scansionato una cassa è già scelta; altrimenti scansiona la zona.",
"Quantità in pezzi: l'app la converte in m² o metri lineari.",
"Scegli la causa. Per un difetto del fornitore aggiungi una foto.",
"Conferma."])}</div>
{phone("Scarico",'<div class="mut" style="margin-bottom:4px">Light Blend Premium 40,6×61</div><span class="chip">Vendita</span><span class="chip on">Rottura</span><div class="fld"><i>da</i>CASSA 0012 · zona H03</div><div class="fld"><i>pezzi rotti</i>4 pz = 0,99 m²</div><div class="mut" style="font-size:6.5pt">causa</div><span class="chip">trasporto</span><span class="chip on">movimentazione</span><span class="chip">difetto fornitore</span><span class="chip">in esposizione</span><div class="fld" style="margin-top:4px">📷 Aggiungi foto</div><span class="btn f">Conferma rottura</span>',"rottura")}</div>
<table><tr><th>Causa</th><th>Quando</th></tr>
<tr><td><b>Trasporto</b></td><td>Merce arrivata rotta dal fornitore o rotta durante una consegna.</td></tr>
<tr><td><b>Movimentazione</b></td><td>Rotta in magazzino: carrello, spostamento, caduta.</td></tr>
<tr><td><b>Difetto del fornitore</b></td><td>Pezzo difettoso all'origine (crepe, misure sbagliate). Foto consigliata.</td></tr>
<tr><td><b>In esposizione</b></td><td>Pezzo rovinato in showroom.</td></tr>
</table>
<h2><span class="n">2</span>Vedere le rotture</h2>
<p>In <b>Magazzino → Movimenti</b> un filtro mostra solo le rotture. L'Excel delle rotture si scarica per periodo, articolo, causa e fornitore.</p>
<div class="end">Pietre di Rapolano · Magazzino PDR · Scarico per rotture · bozza</div>'''

# ---------------- MOVIMENTAZIONI ----------------
mov=f'''
<div class="breve">
<div><b>Il totale non cambia</b>Spostare cambia solo dove si trova la merce.</div>
<div><b>Da → A</b>Scansioni da dove parte e dove arriva: l'app fa il resto.</div>
<div><b>La cassa si sposta intera</b>Sposti la cassa e tutto il contenuto la segue.</div>
<div><b>Firenze ↔ Tivoli</b>Passa sempre dalla zona In viaggio.</div>
</div>
<h2><span class="n">1</span>Spostare parte di un articolo</h2>
<div class="row"><div>{steps([
"Scansiona l'articolo e tocca <b>Sposta</b>.",
"Scansiona la zona o la cassa di partenza: vedi quanto c'è.",
"Scrivi la quantità da spostare, in pezzi o scatole.",
"Scansiona la zona o la cassa di arrivo e conferma."])}</div>
{phone("Sposta",'<div class="mut" style="margin-bottom:4px">Fiano CH</div><div class="fld"><i>da</i>H03 · 5 pz</div><div class="fld"><i>quantità</i>2 pz</div><div class="fld"><i>a</i>MOSTRA FIRENZE</div><div class="res">H03: 5 → 3 · Mostra: 0 → 2</div><span class="btn f">Conferma spostamento</span>',"Fiano CH")}</div>

<h2><span class="n">2</span>Spostare una cassa intera</h2>
<div class="row"><div>{steps(["Scansiona la cassa e tocca <b>Sposta cassa</b>.","Scansiona la zona di arrivo e conferma: tutto il contenuto la segue."])}<div class="flow"><span>CASSA 0012<small>in H03</small></span><em>→</em><span>PIAZZALE<small>con tutto il contenuto</small></span></div></div>
{phone("CASSA 0012",'<div class="li ok"><b>Light Blend Premium</b><span class="q">42,3 m²</span></div><div class="li ok"><b>Light Blend Moderno</b><span class="q">12,4 m²</span></div><div class="fld"><i>sposta in</i>PIAZZALE</div><span class="btn f">Sposta cassa</span>',"zona H03")}</div>

<h2><span class="n">3</span>Rifare una cassa</h2>
<p>Per travasare pezzi da una cassa a un'altra (per esempio da una cassa rotta): <b>Sposta</b> dall'articolo, con la cassa vecchia come partenza e la nuova come arrivo. La cassa vuota esce dalla zona e la sua etichetta si può riusare.</p>

<h2><span class="n">4</span>Tra Firenze e Tivoli</h2>
<div class="flow"><span>Zona di Firenze<small>partenza</small></span><em>→</em><span>IN VIAGGIO<small>sul camion</small></span><em>→</em><span>Zona di Tivoli<small>all'arrivo</small></span></div>
{steps(["Alla partenza sposta la merce (o la cassa) dalla zona di Firenze alla zona <b>In viaggio</b>.","All'arrivo, a Tivoli, sposta da <b>In viaggio</b> alla zona dove la metti.","Finché è in viaggio la merce non risulta né a Firenze né a Tivoli, e si vede tutta insieme nella zona In viaggio."])}
<div class="box"><b>Senza telefono?</b>Segna lo spostamento sul foglio della zona (data, nome, movimento, articolo, quantità) e registralo nell'app appena puoi.</div>
<div class="end">Pietre di Rapolano · Magazzino PDR · Movimentazioni interne · bozza</div>'''

DOCS=[("manuale-inventario","#1F5F7A","#e6f0f4","Inventario con scansione","manuale per chi conta",inv),
 ("manuale-impegnativa-vendita","#B3261E","#fbeceb","Impegnativa e vendita","scarico per vendita",ven),
 ("manuale-rotture","#B8640A","#fbefe1","Scarico per rotture","merce rotta",rot),
 ("manuale-movimentazioni","#5B4B8A","#efedf6","Movimentazioni interne","spostamenti in magazzino",mov)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page()
    for f,c,l,t,s,body in [d for d in DOCS if d[0]=="manuale-inventario"]:  # le altre bozze non sono pubblicate
      h=OUT/(f+'.html');h.write_text(page(c,l,t,s,body,"Funzioni attive nell'app" if f=="manuale-inventario" else "Le funzioni descritte non sono ancora nell'app"))
      await pg.goto(h.as_uri());await local_font(pg);await pg.evaluate("document.fonts.ready");await pg.wait_for_timeout(300)
      await pg.pdf(path=str(OUT/(f+'.pdf')),format="A4",print_background=True,display_header_footer=True,header_template="<span></span>",
        footer_template=f'<div style="width:100%;font:7.5px Roboto,Arial;color:#7c7c7c;padding:0 14mm;display:flex;justify-content:space-between"><span>{t}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
        margin={"top":"13mm","bottom":"15mm","left":"14mm","right":"14mm"})
      print(f)
    await b.close()
if __name__=='__main__':asyncio.run(main())
