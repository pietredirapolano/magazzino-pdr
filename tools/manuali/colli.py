"""Manuale operativo: imballi e colli (bozza per valutare le procedure)."""
import sys,asyncio,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from build import CSS,phone,steps,page,OUT
from playwright.async_api import async_playwright

C,LC="#6B4E2E","#f3ede5"
WOOD="#C89B62";WOOD2="#A87B45";STONE="#E9E1D3";STONE2="#CFC3AE";INK="#1b1a19"

def lab(x,y,n,s=1.0):
  """etichetta COLLO con QR stilizzato"""
  w,h=46*s,20*s
  q=''.join(f'<rect x="{x+3*s+(i%5)*2.6*s:.1f}" y="{y+3*s+(i//5)*2.6*s:.1f}" width="{2.2*s:.1f}" height="{2.2*s:.1f}" fill="{INK}"/>' for i in range(25) if (i*7+3)%5<3)
  return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{2*s}" fill="#fff" stroke="{INK}" stroke-width="{0.8*s}"/>{q}<text x="{x+18*s}" y="{y+8.5*s}" font-size="{5*s}" font-weight="700" fill="{INK}">COLLO</text><text x="{x+18*s}" y="{y+16*s}" font-size="{6.5*s}" font-weight="700" fill="{INK}" font-family="monospace">{n}</text>'

def cassa(x,y,w,h,n,txt=None):
  planks=''.join(f'<line x1="{x}" y1="{y+h*k/4}" x2="{x+w}" y2="{y+h*k/4}" stroke="{WOOD2}" stroke-width="1.2"/>' for k in (1,2,3))
  return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{WOOD}" stroke="{WOOD2}" stroke-width="2"/>{planks}<line x1="{x}" y1="{y}" x2="{x+w}" y2="{y+h}" stroke="{WOOD2}" stroke-width="2"/>{lab(x+w/2-23,y+h/2-10,n)}'+(f'<text x="{x+w/2}" y="{y+h+12}" font-size="8" text-anchor="middle" fill="#444">{txt}</text>' if txt else '')

def scatola(x,y,w,h,n):
  return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#D9B98A" stroke="#9c7a4c" stroke-width="1.5"/><line x1="{x}" y1="{y+6}" x2="{x+w}" y2="{y+6}" stroke="#9c7a4c"/>{lab(x+w/2-16,y+h/2-6,n,0.7)}'

def pallet(x,y,w):
  return f'<rect x="{x}" y="{y}" width="{w}" height="6" fill="{WOOD}" stroke="{WOOD2}"/>'+''.join(f'<rect x="{x+k*(w-10)/2}" y="{y+6}" width="10" height="7" fill="{WOOD2}"/>' for k in range(3))+f'<rect x="{x}" y="{y+13}" width="{w}" height="4" fill="{WOOD}" stroke="{WOOD2}"/>'

def fig(svg,cap,w=None):
  return f'<figure style="margin:6px 0 10px;break-inside:avoid;text-align:center">{svg}<figcaption style="font-size:8.3pt;color:#5f5e5a;margin-top:3px">{cap}</figcaption></figure>'

# ---- disegni ----
D_MODELLO=f'''<svg viewBox="0 0 520 210" width="100%" style="max-width:170mm" font-family="Roboto,Arial">
<rect x="6" y="8" width="508" height="196" rx="8" fill="#f6f5f2" stroke="#bdb8ae" stroke-dasharray="5 4"/>
<text x="18" y="28" font-size="13" font-weight="700" fill="{INK}">ZONA H03</text><text x="18" y="42" font-size="8.5" fill="#666">(zona: etichetta ZONA sullo scaffale)</text>
{cassa(28,70,120,80,"0012","CASSA 0012 · 160 pz standard")}
{pallet(190,150,150)}{scatola(195,108,70,40,"0021")}{scatola(268,108,70,40,"0022")}{scatola(195,66,70,40,"0023")}{scatola(268,66,70,40,"0024")}
{lab(240,170,"0020",0.8)}<text x="265" y="198" font-size="8" text-anchor="middle" fill="#444">PALLET 0020 con 4 scatole (colli dentro un collo)</text>
<rect x="380" y="112" width="110" height="38" fill="{STONE}" stroke="{STONE2}"/><rect x="384" y="104" width="100" height="8" fill="{STONE}" stroke="{STONE2}"/>
<text x="435" y="166" font-size="8" text-anchor="middle" fill="#444">pezzi sfusi (nella zona)</text>
</svg>'''

def pz(x,y,w,h,col=STONE):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{col}" stroke="#9e9383" stroke-width="1"/>'
D_COMP=f'''<svg viewBox="0 0 520 180" width="100%" style="max-width:170mm" font-family="Roboto,Arial">
<text x="10" y="16" font-size="11" font-weight="700" fill="{INK}">1 pacco COMP40 (scala 1 cm = 1,6 px)</text>
{pz(10,28,32,32)}{pz(46,28,32,32)}{pz(82,28,32,65)}{pz(118,28,65,65)}{pz(187,28,65,65)}{pz(256,28,65,98)}
<text x="26" y="74" font-size="7" text-anchor="middle">20,3×20,3</text><text x="62" y="74" font-size="7" text-anchor="middle">20,3×20,3</text>
<text x="98" y="106" font-size="7" text-anchor="middle">20,3×40,6</text><text x="150" y="106" font-size="7" text-anchor="middle">40,6×40,6</text><text x="219" y="106" font-size="7" text-anchor="middle">40,6×40,6</text><text x="288" y="140" font-size="7" text-anchor="middle">40,6×61</text>
<text x="10" y="158" font-size="9.5" fill="{INK}">= 6 pezzi · 0,0412×2 + 0,0824 + 0,1648×2 + 0,2477 ≈ <tspan font-weight="700">0,74 m²</tspan> a pacco</text>
<text x="350" y="60" font-size="22" fill="{C}">×52</text><text x="350" y="80" font-size="9" fill="#444">pacchi</text><text x="410" y="70" font-size="20" fill="{C}">=</text>
{cassa(440,30,70,60,"0031")}<text x="475" y="108" font-size="8" text-anchor="middle" fill="#444">CASSA standard</text><text x="475" y="120" font-size="8" text-anchor="middle" fill="#444">52 pacchi ≈ 38,6 m²</text>
</svg>'''

D_PARZIALE=f'''<svg viewBox="0 0 520 120" width="100%" style="max-width:170mm" font-family="Roboto,Arial">
{cassa(10,14,110,70,"0012","160 pz · standard")}
<text x="175" y="46" font-size="10" text-anchor="middle" fill="{C}" font-weight="700">scarico 40 pz</text><path d="M135 54 H215" stroke="{C}" stroke-width="3" marker-end="url(#ar)"/>
{cassa(230,14,110,70,"0012","120 pz · personalizzata")}
<text x="400" y="40" font-size="9" fill="#444">Stessa etichetta,</text><text x="400" y="54" font-size="9" fill="#444">contenuto aggiornato.</text><text x="400" y="68" font-size="9" fill="#444">Vuota = esce dalla zona</text><text x="400" y="82" font-size="9" fill="#444">e l'etichetta si riusa.</text>
<defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="{C}"/></marker></defs></svg>'''

D_SPED=f'''<svg viewBox="0 0 520 150" width="100%" style="max-width:170mm" font-family="Roboto,Arial">
<defs><marker id="a2" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="{C}"/></marker></defs>
<rect x="6" y="20" width="150" height="110" rx="6" fill="#f6f5f2" stroke="#bdb8ae"/><text x="14" y="36" font-size="9" font-weight="700">ZONA H03</text>
{cassa(20,46,90,60,"0012","160 pz")}
<path d="M165 76 H240" stroke="{C}" stroke-width="3" marker-end="url(#a2)"/><text x="202" y="66" font-size="8.5" text-anchor="middle" fill="{C}">Prepara</text><text x="202" y="92" font-size="7.5" text-anchor="middle" fill="#666">imp. 40 pz</text>
{pallet(250,104,110)}{scatola(255,62,100,40,"0040")}<text x="305" y="138" font-size="8" text-anchor="middle" fill="#444">collo di spedizione «CO 245/26»</text>
<path d="M370 76 H430" stroke="{C}" stroke-width="3" marker-end="url(#a2)"/><text x="400" y="66" font-size="8.5" text-anchor="middle" fill="{C}">Spedita</text>
<rect x="440" y="50" width="70" height="40" rx="4" fill="#fff" stroke="{INK}"/><text x="475" y="66" font-size="8" text-anchor="middle">lista colli</text><text x="475" y="78" font-size="8" text-anchor="middle">+ scarico</text>
</svg>'''

D_ARRIVO=f'''<svg viewBox="0 0 520 130" width="100%" style="max-width:170mm" font-family="Roboto,Arial">
<defs><marker id="a3" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="{C}"/></marker></defs>
<rect x="8" y="40" width="90" height="45" fill="#4b5a6a"/><rect x="98" y="55" width="30" height="30" fill="#33404d"/><circle cx="30" cy="90" r="9" fill="#222"/><circle cx="110" cy="90" r="9" fill="#222"/><text x="53" y="66" font-size="9" fill="#fff" text-anchor="middle">ordine PO01932</text>
<path d="M135 62 H170" stroke="{C}" stroke-width="3" marker-end="url(#a3)"/>
{cassa(180,20,62,44,"0050")}{cassa(250,20,62,44,"0051")}{cassa(320,20,62,44,"0052")}<text x="281" y="78" font-size="8" text-anchor="middle" fill="#444">3 casse standard (160 pz)</text>
{cassa(180,84,62,36,"0053")}<text x="290" y="106" font-size="8" fill="#444">1 cassa personalizzata (87 pz) + 12 pz sfusi</text>
<text x="400" y="40" font-size="9" fill="#444">etichette in serie</text><text x="400" y="53" font-size="9" fill="#444">0050–0053, già</text><text x="400" y="66" font-size="9" fill="#444">proposte in Etichette</text>
</svg>'''

D_MOS=f'''<svg viewBox="0 0 520 110" width="100%" style="max-width:170mm" font-family="Roboto,Arial">
{''.join(f'<rect x="{10+i*6}" y="{20+i*4}" width="60" height="60" fill="#fff" stroke="#999"/>' for i in range(4))}
{''.join(f'<rect x="{30+(k%6)*9}" y="{40+(k//6)*9}" width="8" height="8" fill="{STONE}" stroke="#bbb" stroke-width=".5"/>' for k in range(36))}
<text x="60" y="104" font-size="8" text-anchor="middle" fill="#444">fogli (es. 30×30 = 0,09 m²)</text>
<text x="140" y="60" font-size="18" fill="{C}">×11</text><text x="185" y="60" font-size="18" fill="{C}">=</text>
{scatola(215,25,110,60,"0060")}<text x="270" y="100" font-size="8" text-anchor="middle" fill="#444">SCATOLA standard: 11 fogli ≈ 0,99 m²</text>
<text x="350" y="45" font-size="9" fill="#444">Scatola aperta:</text><text x="350" y="58" font-size="9" fill="#444">conti i fogli rimasti,</text><text x="350" y="71" font-size="9" fill="#444">diventa personalizzata.</text>
</svg>'''

# ---- mock schermi ----
P_SCHEDA=phone("Modifica scheda",'<div class="mut">PDR067-1624-CI · m² · 40,6×61</div><b style="font-size:7pt">IMBALLI STANDARD</b><div class="fld"><i>imballo 1</i>Cassa · 160 · pezzi</div><div class="fld"><i>imballo 2</i>—</div><div class="fld"><i>composizione pacco misto</i>&nbsp;</div><span class="btn f">Salva</span><div class="res" style="margin-top:6px">Cassa da 160 pz = 39,63 m² · 1.189 kg</div>')
P_ARRIVO=phone("Arriva in colli",'<div class="mut">Truva · ordinati 145 m²</div><div class="fld"><i>zona di arrivo</i>H03</div><div class="fld"><i>prima etichetta</i>50</div><div class="fld"><i>tipo · colli standard · contenuto</i>Cassa · 3 · 160 pz</div><div class="fld"><i>personalizzati</i>87</div><div class="fld"><i>sfusi (m²)</i>2,97</div><div class="res">4 colli (0050–0053) + sfusi = 143,4 m²<br><small>restano 1,6 m² in arrivo</small></div><span class="btn f">Carica nei colli</span>')
P_COLLO=phone("PALLET 0020 · H03",'<div class="mut">Si trova in H03</div><div class="li"><span><b>Contenuto</b><br>Mosaico Esagono · 44 fogli <span class="mut">STANDARD</span></span></div><div class="mut">Colli dentro: SCATOLA 0021, 0022, 0023, 0024</div><div class="res">Peso merce circa 79 kg</div><div class="fld"><i>tipo</i>Pallet</div><div class="fld"><i>sposta in</i>— zona o altro collo —</div><div class="fld"><i>spedizione</i>&nbsp;</div>')
P_INV=phone("Inventario H03",'<div class="li ok"><span><b>PALLET 0020</b><br><span class="mut">4 colli dentro</span></span><span class="q">contato ✓</span></div><div class="li wip"><span><b>CASSA 0012</b><br><span class="mut">Light Blend 40,6×61</span></span><span class="q">da contare</span></div><span class="btn f">Cassa standard · 160 pz</span><div class="mut" style="margin-top:4px">Se non è piena: scrivi pacchi × pezzi + sfusi</div>')
P_PREP=phone("Prepara",'<div class="mut">40 pz per Rossi · CO 245/26</div><div class="fld"><i>prendi da</i>CASSA 0012 · H03 (160)</div><div class="fld"><i>nel collo</i>Nuovo collo…</div><div class="fld"><i>numero · tipo</i>40 · Pallet</div><div class="fld"><i>riferimento spedizione</i>CO 245/26 Rossi</div><span class="btn f">Prepara</span>')
P_SPED=phone("Spedizioni",'<div class="li"><span><b>CO 245/26 Rossi</b><br><span class="mut">2 colli · circa 480 kg</span></span></div><b style="font-size:7pt">LISTA COLLI</b><div class="li"><span>PALLET 0040<br><span class="mut">Light Blend 40,6×61 · 9,9 m²</span></span><span class="q">297 kg</span></div><span class="btn">Scarica lista colli (PDF)</span><span class="btn k">Spedita: scarica ed evadi</span>')

def sez(n,t,body):return f'<h2 class="{"pb" if n in (1,3,7,8) else ""}"><span class="n">{n}</span>{t}</h2>{body}'

body=f'''
<div class="breve">
<div><b>Due cose diverse</b>L'<span style="font-weight:700">imballo standard</span> è una regola dell'articolo (cassa da 160 pz). Il <span style="font-weight:700">collo</span> è l'oggetto vero, con la sua etichetta.</div>
<div><b>Ogni collo ha un numero</b>Casse, pallet, legacci, pacchi, scatole: etichetta «COLLO» con QR, stampata in serie.</div>
<div><b>Colli dentro colli</b>Scansioni il pallet e sai cosa c'è in ogni scatola sopra.</div>
<div><b>Lo scopo</b>Contare in fretta, sapere cosa c'è in ogni collo, preparare e documentare le spedizioni.</div>
</div>
{fig(D_MODELLO,"Fig. 1 · Una zona con una cassa standard, un pallet con 4 scatole e dei pezzi sfusi. Ogni collo ha la sua etichetta.")}
<table><tr><th>Parola</th><th>Cosa vuol dire nell'app</th></tr>
<tr><td><b>Zona</b></td><td>Posto fisso del magazzino (H03, LOGGIA, MOSTRA). Etichetta ZONA sullo scaffale.</td></tr>
<tr><td><b>Collo</b></td><td>Cassa, pallet, legaccio, pacco o scatola con etichetta COLLO e numero (C0012). Sta in una zona o dentro un altro collo.</td></tr>
<tr><td><b>Imballo standard</b></td><td>Quanto contiene un collo pieno di quell'articolo: «Cassa da 160 pz», «Scatola da 11 fogli», «Cassa da 52 pacchi».</td></tr>
<tr><td><b>Standard / personalizzato</b></td><td>Un collo è <i>standard</i> se contiene esattamente l'imballo standard; altrimenti è <i>personalizzato</i> (cassa aperta, preparata per un cliente…).</td></tr>
<tr><td><b>Sfusi</b></td><td>Merce nella zona fuori dai colli.</td></tr>
<tr><td><b>Spedizione</b></td><td>Gruppo di colli preparati per un cliente, con un riferimento (di solito la conferma d'ordine).</td></tr></table>

{sez(1,"Preparare i dati: imballi standard",f"""<div class="row"><div>{steps([
"Compila il foglio Excel <b>«Imballi standard articoli»</b>: per ogni articolo fino a 2 imballi (tipo, quanto contiene, unità). Il foglio calcola m² e kg di ogni imballo.",
"Per i pacchi misti (COMP40) scrivi la composizione del pacco e i m² di un pacco; per i mosaici i m² di un foglio.",
"Mandami il foglio: lo importo e gli imballi compaiono nelle schede. In seguito si modificano dalla scheda: <b>Modifica scheda → Imballi standard</b>.",
"Nella scheda compare «Imballo standard: Cassa da 160 pz = 39,63 m² · 1.189 kg»."])}
<div class="box"><b>Perché serve</b>Senza imballo standard l'app non sa che una cassa piena sono 160 pz: in inventario e all'arrivo si dovrebbe contare ogni volta.</div></div>{P_SCHEDA}</div>
<h3>Pacchi misti</h3>{fig(D_COMP,"Fig. 2 · PDR069-COMP40-CI: un pacco con 6 pezzi di 4 misure; la cassa standard contiene 52 pacchi. La giacenza si legge in pacchi e m².")}
<h3>Mosaici</h3>{fig(D_MOS,"Fig. 3 · Mosaici: la scatola contiene un numero di fogli; quando è aperta diventa personalizzata.")}""")}

{sez(2,"Etichette dei colli",f"""<div class="row r2"><div>{steps([
"<b>Magazzino → Etichette → Colli</b>: scegli dal numero… al numero… e stampa (fogli Avery L4776, 2×6). I numeri non si ripetono mai.",
"Tieni un blocco di etichette stampate in magazzino: il numero «prende vita» la prima volta che lo scansioni e scegli tipo e posizione.",
"Attacca l'etichetta su un lato visibile del collo (cassa: sulla testata; pallet: sul montante; scatola: sul lato lungo).",
"Un collo svuotato esce dalla zona: l'etichetta si può staccare o riusare."])}</div>
<div><svg viewBox="0 0 220 130" width="100%" font-family="Roboto,Arial">{cassa(20,20,180,90,"0012")}</svg><p class="mut" style="text-align:center;font-size:8pt">Etichetta COLLO sulla testata della cassa</p></div></div>
<div class="box warn"><b>Da decidere</b>Oggi l'etichetta riporta solo «COLLO» e il numero. Si potrebbe aggiungere articolo, quantità, peso o cliente: ma andrebbe ristampata ogni volta che il contenuto cambia.</div>""")}

{sez(3,"Arrivo merce in colli",f"""{fig(D_ARRIVO,"Fig. 4 · Arriva l'ordine: 3 casse standard, 1 personalizzata e qualche pezzo sfuso.")}
<div class="row"><div>{steps([
"Apri l'articolo (o Magazzino → In arrivo) e, sull'ordine al fornitore, tocca <b>Arrivato → Arriva in colli…</b>",
"Scegli la <b>zona di arrivo</b> e il numero della <b>prima etichetta</b> (l'app propone il primo libero).",
"Scrivi quanti <b>colli standard</b> sono arrivati: il contenuto è già proposto dall'imballo standard.",
"Per i colli diversi scrivi il contenuto di ognuno separato da punto e virgola (es. <b>87; 45</b>), e gli eventuali <b>sfusi</b>.",
"Controlla il riepilogo (totale e differenza con l'ordinato) e tocca <b>Carica nei colli</b>. Se è arrivato meno, il resto resta in arrivo.",
"Stampa le etichette proposte (Magazzino → Etichette → Colli) e attaccale sui colli."])}</div>{P_ARRIVO}</div>
<div class="box"><b>Alternativa veloce</b>Se le etichette sono già stampate in serie, puoi attaccarle subito allo scarico del camion e poi registrare l'arrivo con quei numeri.</div>""")}

{sez(4,"Colli già in magazzino e inventario",f"""<div class="row"><div>{steps([
"<b>Inventario</b> (Magazzino → Inventario): scansiona la zona e tocca <b>Inizia la conta</b>.",
"Scansiona l'etichetta di un collo: se è nuova si registra in quella zona (tipo cassa, poi lo cambi dalla pagina del collo).",
"Dentro il collo scansiona o cerca l'articolo. Se ha l'imballo standard, tocca <b>«Cassa standard · 160 pz»</b>; se no scrivi pacchi × pezzi + sfusi.",
"Pallet con scatole: entra nel pallet e scansiona le scatole: si registrano <b>dentro il pallet</b>. Conta ogni scatola, poi <b>Fatto: torna a PALLET…</b>",
"Quando tutto è contato: <b>Chiudi zona</b>. Ciò che non è stato trovato va a zero (come oggi)."])}
<div class="box"><b>Senza inventario</b>Magazzino → Zone → <b>+ Collo</b> (numero, tipo, dove), poi carica la merce dalla scheda articolo scegliendo il collo come posizione.</div></div>{P_INV}</div>""")}

{sez(5,"Il collo: vedere, spostare, cambiare",f"""<div class="row"><div>{steps([
"Scansiona l'etichetta (pulsante <b>Scansiona</b>) oppure toccalo in Magazzino → Zone: si apre la <b>pagina del collo</b>.",
"Vedi dove si trova (anche «CASSA 0012 · PALLET 0020 · H03»), il contenuto con il segno <b>standard</b> o <b>personalizzato</b>, i colli dentro e il peso della merce.",
"<b>Sposta in</b>: un'altra zona o dentro un altro collo. Tutto quello che contiene si sposta con lui.",
"<b>Cambia tipo</b> se l'hai registrato come cassa ma è un legaccio, un pallet…"])}
<div class="box warn"><b>Zona in conta</b>Un collo con merce non può entrare o uscire da una zona mentre la si conta.</div></div>{P_COLLO}</div>""")}

{sez(6,"Prelevare parte di un collo",f"""{fig(D_PARZIALE,"Fig. 5 · Si scaricano 40 pz da una cassa standard: la cassa resta con la sua etichetta e diventa personalizzata da 120 pz.")}
{steps(["Dalla scheda articolo: <b>Scarico</b> (o <b>Evadi</b> un'impegnativa) e come posizione scegli il collo (CASSA 0012 · H03).",
"Il collo si aggiorna da solo: 160 → 120 pz, segno «personalizzato».",
"Per spostare la merce in un altro collo senza scaricarla, usa la preparazione della spedizione (sezione 7)."])}""")}

{sez(7,"Preparare e spedire",f"""{fig(D_SPED,"Fig. 6 · Dall'impegnativa al collo di spedizione, poi lista colli e scarico.")}
<div class="row"><div>{steps([
"Nella scheda articolo, sull'impegnativa del cliente, tocca <b>Prepara</b>.",
"Scegli <b>da dove</b> prendere la merce e <b>in quale collo</b>: nuovo (numero e tipo) o uno già in preparazione per lo stesso cliente. Il riferimento è la conferma d'ordine.",
"La merce si <b>sposta</b> nel collo e resta impegnata. Ripeti per gli altri articoli dello stesso ordine (anche nello stesso collo).",
"<b>Magazzino → Spedizioni</b>: apri il riferimento e controlla la <b>lista colli</b> con quantità e peso. <b>Scarica lista colli (PDF)</b> per il trasportatore.",
"Quando la merce parte: <b>Spedita</b>. L'app scarica i colli ed evade le impegnative collegate."])}</div>{P_PREP}</div>
<div class="row r2"><div>{P_SPED}</div><div><div class="box"><b>Merce senza impegnativa</b>Se nel collo c'è merce non impegnata (campioni, omaggi), dopo «Spedita» resta nel collo: scaricala a mano.</div>
<div class="box warn"><b>Peso</b>Il peso è quello della merce, calcolato dalle misure (travertino 2500 kg/m³, marmo e pietra 2700, mosaici all'80%). L'imballo vuoto non è ancora contato.</div></div></div>""")}

{sez(8,"Chi fa cosa",f"""<table><tr><th>Operazione</th><th>Chi</th><th>Dove</th></tr>
<tr><td>Imballi standard</td><td>Amministratore (e staff)</td><td>Excel, poi Modifica scheda</td></tr>
<tr><td>Stampa etichette colli</td><td>Staff</td><td>Magazzino → Etichette → Colli</td></tr>
<tr><td>Arrivo in colli</td><td>Staff</td><td>Scheda → ordine → Arriva in colli</td></tr>
<tr><td>Registrare / spostare colli</td><td>Staff</td><td>Scansione, Magazzino → Zone, pagina del collo</td></tr>
<tr><td>Inventario per colli</td><td>Staff</td><td>Magazzino → Inventario</td></tr>
<tr><td>Impegnativa</td><td>Staff e agenti</td><td>Scheda → Impegnativa</td></tr>
<tr><td>Prepara, lista colli, Spedita</td><td>Staff</td><td>Scheda → Prepara; Magazzino → Spedizioni</td></tr></table>""")}

{sez(9,"Punti da verificare insieme",f"""<p>Per valutare la fattibilità prima di partire:</p><table><tr><th>Domanda</th><th>Perché conta</th></tr>
<tr><td>Le casse in arrivo dal fornitore sono davvero tutte uguali (160 pz)?</td><td>Se variano spesso, conviene contarle all'arrivo invece di fidarsi dello standard.</td></tr>
<tr><td>Chi attacca le etichette e quando (allo scarico del camion o dopo)?</td><td>Decide se registrare l'arrivo prima o dopo l'etichettatura.</td></tr>
<tr><td>Le casse si aprono in magazzino per vendere pochi pezzi?</td><td>Ogni prelievo va scaricato dal collo, altrimenti i numeri non tornano.</td></tr>
<tr><td>I pallet di spedizione si fanno con merce di più ordini?</td><td>Oggi un collo di spedizione ha un solo riferimento.</td></tr>
<tr><td>Serve il peso lordo (con imballo) sulla lista colli?</td><td>Bisogna indicare il peso medio di cassa, pallet, scatola vuoti.</td></tr>
<tr><td>Cosa stampare sull'etichetta oltre al numero?</td><td>Più informazioni = ristampa a ogni cambio di contenuto.</td></tr>
<tr><td>Le rotture dentro una cassa come si registrano?</td><td>Scarico dal collo con causale rottura (manuale rotture).</td></tr></table>""")}
<div class="end">Pietre di Rapolano · Magazzino PDR · Manuale operativo imballi e colli · bozza per la valutazione</div>'''

async def main():
  html=page(C,LC,"Imballi e colli","manuale operativo",body,"Funzioni attive nell'app · bozza da valutare")
  h=OUT/"manuale-colli.html";h.write_text(html)
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page()
    await pg.goto(h.as_uri());await pg.evaluate("document.fonts.ready");await pg.wait_for_timeout(400)
    await pg.pdf(path=str(OUT/"manuale-colli.pdf"),format="A4",print_background=True,display_header_footer=True,header_template="<span></span>",
      footer_template='<div style="width:100%;font:7.5px Roboto,Arial;color:#7c7c7c;padding:0 14mm;display:flex;justify-content:space-between"><span>Manuale operativo imballi e colli · bozza</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
      margin={"top":"13mm","bottom":"15mm","left":"14mm","right":"14mm"})
    await b.close()
  print("ok")
if __name__=='__main__':asyncio.run(main())
