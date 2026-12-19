import sys,asyncio,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from build import CSS,phone,steps,page,local_font,lab,OUT
from playwright.async_api import async_playwright

ROLES={
 "rivenditore":("Rivenditore","#0E7C7B","#e2f2f1"),
 "agente":("Agente","#33508F","#e8edf7"),
 "utente-pdr":("Utente PDR","#7A4E1D","#f4ece3"),
 "amministratore":("Amministratore","#1b1a19","#ececea"),
 "impresa":("Impresa","#B35C12","#f8ece0"),
 "progettista":("Progettista","#7A3FA6","#f1e8f7"),
 "cliente":("Cliente","#1F5FA8","#e6eef8"),
}
ORD=["amministratore","utente-pdr","agente","rivenditore","impresa","progettista","cliente"]
def li(cls,a,b):return f'<div class="li {cls}"><span>{a}</span><span class="q">{b}</span></div>'
CATS='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:5px">'+''.join(f'<div style="border:1px solid #dedede;border-radius:5px;text-align:center;padding:3px 1px;font-size:6pt;{"background:var(--c);color:#fff;border-color:var(--c)" if i==1 else ""}">{t}<br><b>{n}</b></div>' for i,(t,n) in enumerate([("Tutti",370),("Pavimenti",121),("Mosaici",34),("Lavabi cucina",17),("Lavabi bagno",174),("Piatti doccia",12),("Accessori",10)]))+'</div>'

def s_accesso(n,r=""):
  if r=="cliente":s1,s2="Apri l'indirizzo dell'app e tocca <b>Registrati</b>: nome e cognome, email, password; in «Chi sei» scegli <b>Cliente privato</b>.","Conferma l'email che ti arriva: entri subito, senza attesa."
  elif r in("rivenditore","impresa","progettista"):s1,s2=f"Apri l'indirizzo dell'app che ti abbiamo mandato e tocca <b>Registrati</b>: nome e cognome, email, password. In «Chi sei» scegli <b>{ROLES[r][0]}</b> e scrivi <b>nome dell'azienda</b> e <b>partita IVA</b>.","Aspetta che Pietre di Rapolano attivi il tuo account. Fino ad allora vedi «In attesa di ruolo»."
  else:s1,s2="Apri l'indirizzo dell'app che ti abbiamo mandato e tocca <b>Registrati</b>: nome e cognome, email, password.","Aspetta che Pietre di Rapolano attivi il tuo account. Fino ad allora vedi «In attesa di ruolo»."
  return f'''<h2><span class="n">{n}</span>Entrare nell'app</h2>
<div class="row"><div>{steps([s1,s2,"Poi entri con <b>Accedi</b>, email e password. Se la dimentichi: <b>Password dimenticata</b>, ti arriva un'email.","Per cambiarla tocca il <b>tuo nome in alto</b>: si apre <b>Il mio account</b>, con i tuoi dati, <b>Cambia password</b>, la privacy e <b>Esci</b>."])}
<div class="box"><b>Sul telefono</b>Dal menu del browser scegli «Aggiungi a schermata Home»: l'app si apre con un tocco, come le altre.</div></div>
{phone("Accedi",'<div class="fld"><i>email</i>mario.rossi@email.it</div><div class="fld"><i>password</i>••••••••</div><span class="btn f">Accedi</span><span class="btn">Registrati</span><div class="mut" style="text-align:center;margin-top:5px">Password dimenticata</div>')}</div>'''

def s_cercare(n,staff=False):
  extra='<p>Sotto le categorie ci sono i filtri di servizio: <b>Disponibile</b>, e per lo staff <b>Da riordinare</b>, <b>Sotto scorta</b>, <b>In arrivo</b>, <b>Senza foto</b> (l\'amministratore vede anche <b>Da sistemare</b>). Si combinano con la categoria.</p>' if staff else '<p>Il filtro <b>Disponibile</b> mostra solo gli articoli che puoi vendere subito. Si usa insieme alla categoria.</p>'
  return f'''<h2><span class="n">{n}</span>Trovare un articolo</h2>
<div class="row"><div>{steps(["In <b>Catalogo → Articoli</b> scrivi nel campo di ricerca il nome, il codice o il vecchio codice del sito.","Oppure tocca una <b>categoria</b>, con la sua icona: le stesse del sito (Pavimenti e rivestimenti, Mosaici, Lavabi da cucina, Lavabi da bagno, Vasche, Piatti doccia, Accessori da bagno).","Nelle categorie con più tipologie compaiono anche quelle (es. Travertino, Marmo, Torelli) e i filtri per materiale, finitura e misure.","<b>Ordina</b> mette in cima gli articoli con più (o meno) disponibilità."])}{extra}</div>
{phone("",'<div class="fld" style="color:#7c7c7c">Cerca nome, codice…</div>'+CATS+'<span class="chip on">Disponibile</span>'+li("","<b>LIGHT BLEND PREMIUM</b><br><span class='mut'>PDR067-PR-1624-MO</span>","42,3 m²<br><span class='mut'>disponibile</span>")+li("","<b>Fiano CH</b><br><span class='mut'>PDR067-VA052-MO</span>","4 pz<br><span class='mut'>disponibile</span>"),"articoli")}</div>'''

def s_scheda(n,staff=False):
  if staff:
    body='<p>Per lo staff la scheda si apre con il magazzino: quattro numeri, <b>Fisico</b> (in magazzino), <b>Impegnato</b> (riservato con impegnative), <b>Disponibile</b> (fisico meno impegnato, quello che vedono agenti e rivenditori), <b>Ordinato</b> (in arrivo dai fornitori, con la data). Sotto, <b>Dove si trova</b>: le zone e i colli con la quantità; tocca una zona e poi l\'operazione. Seguono i pulsanti delle <b>operazioni</b>, le impegnative e gli ordini. Foto, prezzi e dati sono più in basso, sotto <b>Scheda articolo</b>.</p><p><b>Kit</b> (es. Kit piletta SH301): non ha giacenza propria, è disponibile quanto il componente più scarso, evidenziato in «Kit composto da». Sul kit si fa solo l\'impegnativa: evasione e spedizione scaricano i componenti. Nella scheda di un componente, «Usato nei kit» elenca i kit che lo usano.</p><p><b>Codici a barre</b>: con <b>+ Codice a barre</b> associ all\'articolo l\'EAN del fornitore stampato sulla scatola; da quel momento scansionarlo apre la scheda, anche in inventario.</p>'
    scr='<div style="height:16mm;background:#d9cfbf;border-radius:4px;margin-bottom:5px"></div><b>LIGHT BLEND PREMIUM</b><div style="margin:3px 0"><span style="background:#111;color:#fff;border-radius:3px;padding:1px 5px;font-weight:700">PDR067-PR-1624-MO</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:5px 0">'+''.join(f'<div class="fld"><i>{a}</i><b>{b}</b></div>' for a,b in [("Fisico","52,3 m²"),("Impegnato","10 m²"),("Disponibile","42,3 m²"),("Ordinato","60 m²")])+'</div><span class="chip">H03 · 10</span><span class="chip">CASSA 0012 · 42,3</span>'
  else:
    body='<p>Vedi la quantità <b>Disponibile</b>: la merce in magazzino che non è già riservata ad altri clienti. Se ti serve una quantità che non c\'è, chiedi all\'ufficio: magari è già in arrivo.</p>'
    scr='<div style="height:20mm;background:#d9cfbf;border-radius:4px;margin-bottom:5px"></div><b>LIGHT BLEND PREMIUM</b><div style="margin:3px 0"><span style="background:#111;color:#fff;border-radius:3px;padding:1px 5px;font-weight:700">PDR067-PR-1624-MO</span><br><span class="mut">codice sito / precedente: PDR067-1624-MO-PR</span></div><div class="fld"><i>dimensioni</i>40,6 × 61 × 1,2 cm</div><div class="fld"><i>materiale · finitura</i>Light Blend · Moderno</div><div class="res">Disponibile 42,3 m²</div><div class="btns"><span class="btn">Sito</span><span class="btn">Condividi</span></div>'
  return f'''<h2><span class="n">{n}</span>La scheda dell'articolo</h2>
<div class="row"><div>{steps(["Tocca un articolo: si apre la scheda con foto, codice, dimensioni, materiale e finitura.","Tocca la foto per ingrandirla. Se c'è il pulsante <b>Sito</b>, apre la pagina del prodotto su pietredirapolano.com.","Sotto il codice, in piccolo, c'è il <b>codice sito / precedente</b>: quello usato finora e ancora sul sito.","<b>Condividi</b> manda il link della scheda (WhatsApp, email…). Chi lo riceve deve avere un account. <b>Stampa</b> prepara una pagina A4 per il cliente, con foto, misure e i prezzi che scegli."])}{body}</div>
{phone("",scr,"scheda")}</div>'''

PC={"lis":("Listino","#55524d","+iva"),"shop":("Shop","#1f5fa8","IVA inclusa"),"riv":("Rivenditore","#11775f","+iva"),"imp":("Impresa","#b35c12","+iva"),"prog":("Progettista","#7a3fa6","IVA inclusa")}
def tile(k,v,sub=None,extra=""):
  l,c,s=PC[k];return f'<div style="border:1px solid #dedede;border-left:3px solid {c};border-radius:4px;padding:3px 5px;background:color-mix(in srgb,{c} 8%,#fff)"><div style="font-size:5.6pt;letter-spacing:.8px;text-transform:uppercase;color:{c};font-weight:700">{l}</div>{extra}<div style="font:400 10pt Gloock,Georgia">{v}</div><div class="mut" style="font-size:5.8pt">{sub or s}</div></div>'
def tiles(*t):return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:4px 0">'+"".join(t)+'</div>'
PREZZI={
 "rivenditore":(["Listino","Shop","Il tuo prezzo"],"<p>Nella scheda di ogni articolo i prezzi sono in tessere colorate. Il <b>prezzo a te riservato</b> è il listino con gli <b>sconti concordati</b> con Pietre di Rapolano (es. 40+10%), IVA esclusa: lo vedi solo tu. Compare dopo che l'amministratore ha inserito i tuoi sconti.</p>",
   tiles(tile("lis","650,00 € al pz"),tile("shop","675,00 € al pz"),tile("riv","351,00 € al pz","+iva · prezzo a te riservato"))),
 "impresa":(["Listino","Shop","Il tuo prezzo"],"<p>Nella scheda di ogni articolo i prezzi sono in tessere colorate. Il <b>prezzo a te riservato</b> è il prezzo impresa, IVA esclusa, calcolato sul listino.</p>",
   tiles(tile("lis","650,00 € al pz"),tile("shop","675,00 € al pz"),tile("imp","487,50 € al pz","+iva · prezzo a te riservato"))),
 "progettista":(["Shop","Progettista"],"<p>Nella scheda di ogni articolo vedi il <b>prezzo shop</b> e il <b>prezzo progettista</b>, IVA inclusa: il prezzo shop −10%, oppure il prezzo in promozione dello shop se è più basso.</p>",
   tiles(tile("shop","675,00 € al pz"),tile("prog","607,50 € al pz"))),
 "cliente":(["Listino"],"<p>Nella scheda di ogni articolo vedi il <b>prezzo di listino</b>, IVA esclusa. Per un preventivo, per le quantità o per la posa rivolgiti alla sala mostra di Pietre di Rapolano.</p>",
   tiles(tile("lis","650,00 € al pz"))),
 "agente":(["Listino","Shop","Rivenditore"],"<p>Vedi il <b>listino</b> (IVA esclusa), il <b>prezzo shop</b> (IVA inclusa) e il <b>prezzo rivenditore</b>. Nella tessera Rivenditore c'è un menu: scegli il rivenditore e vedi esattamente il prezzo che vede lui, con i suoi sconti. La scelta vale anche per <b>Catalogo → Listino</b> e il PDF. Vedi solo i rivenditori che segui tu: li assegna l'amministratore.</p>",
   tiles(tile("lis","650,00 € al pz"),tile("shop","675,00 € al pz"),tile("riv","351,00 € al pz","+iva · 40+10%",'<div class="fld" style="padding:1px 4px;margin:2px 0;font-size:6pt">Baccellaio · 40+10% ▾</div>'))),
 "staff":(["tutti"],"<p>Lo staff vede tutti i prezzi, ognuno con il suo colore: <b>listino</b> (grigio), <b>shop</b> (blu), <b>rivenditore</b> con il menu per scegliere il rivenditore (verde), <b>impresa</b> (arancio), <b>progettista</b> (viola). Se il prezzo shop del portale è diverso da quello del sito, compare «Sul sito: … · da aggiornare». I prezzi li cambia solo l'amministratore, da <b>Modifica scheda</b>.</p>",
   tiles(tile("lis","650,00 € al pz"),tile("shop","675,00 € al pz"),tile("riv","351,00 € al pz"),tile("imp","487,50 € al pz"),tile("prog","607,50 € al pz"))),
}
def s_prezzi(n,r):
  vis,txt,scr=PREZZI[r]
  lst="" if r in("staff","cliente") else f'<p class="mut">Prezzi che vedi: <b>{", ".join(vis)}</b>. Gli altri prezzi non ti vengono mostrati.</p>'
  return f'''<h2><span class="n">{n}</span>I prezzi</h2>
<div class="row"><div>{txt}{lst}<h3>Il listino</h3><p>In <b>Catalogo → Listino</b> trovi gli articoli per categoria con i tuoi prezzi e puoi scaricare il <b>PDF</b> a schede, come il catalogo, da stampare o inviare.</p></div>
{phone("",'<b>Lavabo «Back Carrara TR»</b><div class="mut">PDR135-TR027-MO</div>'+scr,"scheda")}</div>'''

def s_etichette_ag(n):return f'''<h2><span class="n">{n}</span>Etichette per campioni e consegne</h2>
<div class="row r2"><div>{steps(["Nella scheda dell'articolo tocca <b>Etichette</b>, oppure apri la voce <b>Magazzino → Stampe</b> e cerca l'articolo.","Scegli quante <b>copie</b> ti servono.","Tocca <b>Crea PDF</b> e stampa al 100% sui fogli di etichette adesive; poi applicale su campioni e articoli consegnati al cliente."])}</div>
<div class="labs" style="margin:0"><figure>{lab.art('a252','PDR067-VA052-MO','Fiano CH','Travertino Light Blend','sito: VA052CH')}<figcaption>Etichetta articolo con QR, codice e nome</figcaption></figure></div></div>'''

def s_materiali(n):return f'''<h2><span class="n">{n}</span>Materiali</h2>
<p>La voce <b>Catalogo → Materiali</b> elenca tutti i materiali con il loro codice (es. PDR067 Light Blend). In alto ci sono le stesse categorie degli articoli. Tocca un materiale per vederne la foto e tutti gli articoli fatti con quel materiale, con la loro disponibilità.</p>'''

def s_scansiona(n):return f'''<h2><span class="n">{n}</span>Scansionare un'etichetta</h2>
<div class="row r2"><div>{steps(["Tocca <b>Scansiona</b>, il pulsante rotondo in basso a destra.","Inquadra il QR dell'etichetta: si apre la scheda dell'articolo (o la zona). Funziona anche il <b>codice a barre</b> del fornitore sulla scatola, se è stato associato all'articolo.","Se la fotocamera non va, scrivi il codice nel campo sotto e tocca <b>Vai</b>."])}<p>Anche la fotocamera normale del telefono legge le etichette e apre l'app.</p></div>
<div class="labs" style="margin:0"><figure>{lab.art('a252','PDR067-VA052-MO','Fiano CH','Travertino Light Blend','sito: VA052CH')}<figcaption>Etichetta articolo, sui pezzi e sulle scatole in magazzino</figcaption></figure></div></div>'''

def s_codici(n):return f'''<h2><span class="n">{n}</span>Leggere un codice in 10 secondi</h2>
<p>Ogni codice è fatto di parti separate da un trattino. Il primo pezzo è sempre il <b>materiale</b>, l'ultimo la <b>finitura</b>.</p>
<div class="flow"><span>PDR067<small>materiale</small></span><em>-</em><span>PR<small>scelta (se c'è)</small></span><em>-</em><span>1624<small>formato in pollici<br>16×24 = 40,6×61 cm</small></span><em>-</em><span>MO<small>finitura: Moderno</small></span></div>
<table><tr><th>Famiglia</th><th>Esempio</th><th>Si legge</th></tr>
<tr><td>Mattonelle</td><td><b>PDR067-PR-1624-MO</b></td><td>Light Blend, Premium, 40,6×61, Moderno</td></tr>
<tr><td>Lavabi e piatti doccia</td><td><b>PDR067-VA250-080120-MO</b></td><td>Light Blend, modello TK, 80×120 cm, Moderno</td></tr>
<tr><td>Mosaici</td><td><b>PDR500-RE025050B-CI</b></td><td>Tuscany Mix, rettangoli 2,5×5 sfalsati, Ciottolato</td></tr>
<tr><td>Bordure</td><td><b>PDR067-BO020020-RU</b></td><td>Light Blend, toro 2×2 cm, Rurale</td></tr></table>
<p class="mut">Tutte le sigle sono in <b>Guida → Come leggere i codici</b>, sempre aggiornate.</p>'''

def s_imp_agente(n):return f'''<h2><span class="n">{n}</span>Impegnative</h2>
<p>Un'impegnativa riserva la merce per il tuo cliente: resta in magazzino, ma non è più disponibile per gli altri.</p>
<div class="row"><div>{steps(["Apri la scheda dell'articolo e, in fondo, tocca il pulsante <b>Impegnativa</b>: si apre una finestra.","Il tuo nome è già scritto. Aggiungi il numero di <b>conferma d'ordine</b> e la <b>quantità</b>.","L'anteprima mostra come scende il disponibile: se diventa negativo, l'app ti avvisa.","Tocca <b>Registra impegnativa</b>."])}
<h3>Le tue impegnative</h3><p>Nella scheda dell'articolo trovi <b>Le tue impegnative</b> aperte, con la data. Se il cliente rinuncia tocca <b>Annulla impegnativa</b>: la merce torna disponibile. La consegna la registra il magazzino.</p></div>
{phone("Impegnativa",'<div class="mut" style="margin-bottom:4px">Fiano CH · disponibile 4 pz</div><div class="fld"><i>venditore / agente</i>Mario Rossi</div><div class="fld"><i>conferma d\'ordine</i>CO 245/26</div><div class="fld"><i>quantità (pz)</i>2</div><div class="res">Disponibile: 4 → 2 pz</div><span class="btn f">Registra impegnativa</span>',"Fiano CH")}</div>
<div class="box"><b>Non vedi l'impegnativa di un collega?</b>È normale: ogni agente vede solo le proprie impegnative. Il disponibile invece tiene conto di tutte.</div>'''

def s_imp_staff(n):return f'''<h2><span class="n">{n}</span>Impegnative</h2>
<div class="row"><div>{steps(["Scheda dell'articolo → <b>Nuova operazione</b> → <b>Impegnativa</b>: venditore o agente, conferma d'ordine, quantità.","Il disponibile scende; la giacenza fisica no.","Nella scheda, in <b>Impegnative aperte</b>, vedi chi ha impegnato, la conferma, la quantità e la data.","<b>Annulla impegnativa</b> se il cliente rinuncia: la merce torna disponibile."])}
<div class="box"><b>Consegna e spedizione</b>Preparare i colli ed evadere (scaricare) l'impegnativa sono operazioni di magazzino: le trovi nel <b>Manuale di magazzino</b>, in <b>Guida → Magazzino</b>.</div></div>
{phone("Impegnative aperte",li("wip","<b>Mario Rossi</b><br><span class='mut'>CO 245/26 · 2 pz</span>","09/12")+'<span class="btn">Annulla impegnativa</span>',"Fiano CH")}</div>'''

def s_imp_mag(n):return f'''<h2><span class="n">{n}</span>Preparare ed evadere le impegnative</h2>
<div class="row"><div>{steps(["Apri la scheda dell'articolo: in <b>Impegnative aperte</b> ogni riga ha i suoi pulsanti.","<b>Prepara</b> (spedizione in colli): scegli da quale posizione prendere la merce e in quale collo metterla (nuovo o già in preparazione); il riferimento è la conferma d'ordine. La merce si sposta nel collo e resta impegnata.","<b>Evadi</b> (consegna o ritiro): scegli da quale posizione scaricare → <b>Scarica ed evadi</b>. La merce esce e l'impegnativa si chiude.","Per i colli preparati, la spedizione si chiude in <b>Magazzino → Spedizioni</b> con <b>Spedita</b>: scarica la merce ed evade le impegnative collegate."])}</div>
{phone("Impegnative aperte",li("wip","<b>Mario Rossi</b><br><span class='mut'>CO 245/26 · 2 pz</span>","09/12")+'<div class="btns"><span class="btn">Prepara</span><span class="btn f">Evadi</span></div>',"Fiano CH")}</div>'''

def s_blocchi(n):return f'''<h2><span class="n">{n}</span>Blocchi e lastre presso i laboratori</h2>
<p>Solo per uso interno: li vedono l'amministratore e gli utenti PDR, non vanno nel listino né nel portale. Il codice lo assegna l'app: <b>BL0001</b>, BL0002… per i blocchi, <b>LA0001</b>, LA0002… per le lastre. Si apre da <b>Magazzino → Blocchi e lastre</b>.</p>
{steps(["<b>+ Laboratorio</b>: scrivi il nome del laboratorio o dell'azienda. Diventa una zona del gruppo «Laboratori esterni», che non entra nell'inventario per zona.",
"<b>+ Blocco</b>: dove si trova, numero del blocco (cava o laboratorio), famiglia (travertino, marmo, pietra, ceppo), cava o provenienza, descrizione (colore, venatura), misure in cm e peso in tonnellate. Il blocco non ha un materiale PDR, perché da un blocco escono selezioni diverse. Senza peso l'app lo stima dalle misure (travertino 2,5 t/m³; marmo, pietra e ceppo 2,7 t/m³); i m³ sono indicativi.",
"<b>Taglia</b>, nella scheda del blocco: scrivi le lastre uscite a gruppi di misure uguali (quante, lunghezza, altezza, spessore, numero della prima, materiale PDR). Il blocco passa a «tagliato» e le lastre nascono collegate: nella lastra si legge «Dal blocco», nel blocco «Lastre ottenute».",
"<b>+ Lastre</b>: per le lastre che non vengono da un nostro blocco. Con «Quante lastre uguali» ne registri più insieme; il numero del laboratorio sale di uno per lastra.",
"Nella scheda: <b>+ Foto</b>, <b>Modifica</b> (anche il materiale PDR e «Riservato per» un cliente o una commessa), <b>Sposta</b>, <b>Esce</b> (lavorata, venduta, rotta: resta nello storico), <b>Rimetti presente</b>.",
"<b>Stampa elenco</b>: un A4 per laboratorio con misure, peso o m² e la casella «Visto». Si confronta con l'elenco firmato con le foto che manda il laboratorio, si firma e si archivia."])}'''
def s_mag_altri(n):return f'''<h2><span class="n">{n}</span>Inventario, colli e stampe</h2>
<table><tr><th>Lavoro</th><th>Dove</th><th>Guida</th></tr>
<tr><td><b>Inventario per zona</b></td><td>Magazzino → Inventario</td><td>Manuale inventario</td></tr>
<tr><td><b>Imballi, colli, arrivi in colli, spedizioni</b></td><td>Magazzino → Zone e Spedizioni</td><td>Manuale imballi e colli</td></tr>
<tr><td><b>Etichette, giacenze, lista di prelievo, segnacolli</b></td><td>Magazzino → Stampe</td><td>l'indice in alto nella pagina Stampe</td></tr></table>
'''

def s_magazzino(n):return f'''<h2><span class="n">{n}</span>Operazioni di magazzino</h2>
<table><tr><th>Operazione</th><th>Dove</th><th>Cosa scrivi</th></tr>
<tr><td><b>Carico</b></td><td>Scheda → pulsante verde (si apre una finestra)</td><td>posizione (zona o cassa), quantità, nota (es. DDT)</td></tr>
<tr><td><b>Scarico</b></td><td>Scheda → pulsante rosso</td><td>posizione, quantità: non più di quanto c'è lì</td></tr>
<tr><td><b>Sposta</b></td><td>Scheda → pulsante Sposta</td><td>da quale posizione, a quale posizione, quantità: un solo passaggio; nei Movimenti restano scarico e carico con la nota «spostato in / da»</td></tr>
<tr><td><b>Conta fisica</b></td><td>Scheda → pulsante blu</td><td>la quantità contata: sostituisce il dato della posizione</td></tr>
<tr><td><b>Ordine fornitore</b></td><td>Scheda → pulsante viola</td><td>fornitore, rif. ordine, magazzino Firenze o Tivoli, data di merce disponibile</td></tr>
<tr><td><b>Merce arrivata</b></td><td>Magazzino → In arrivo</td><td>Arrivato → posizione; se arriva meno, il resto resta in arrivo</td></tr>
<tr><td><b>Arrivo in colli</b></td><td>Scheda → ordine → Arrivato → <b>Arriva in colli…</b></td><td>zona, prima etichetta, quanti colli standard, contenuto dei colli personalizzati (es. 87; 45), sfusi: l'app crea i colli; alla fine <b>Stampa etichette colli</b> apre la stampa con i numeri giusti</td></tr>
<tr><td><b>Colli</b></td><td>Magazzino → Zone → <b>+ Collo</b>, o scansionando un'etichetta nuova</td><td>cassa, pallet, legaccio, pacco, scatola; anche uno dentro l'altro. Nella pagina del collo: contenuto (standard o personalizzato), peso, Cambia tipo, Sposta in</td></tr>
<tr><td><b>Prepara spedizione</b></td><td>Scheda → impegnativa → <b>Prepara</b></td><td>da quale posizione, in quale collo (nuovo o già in preparazione), riferimento: la merce si sposta nel collo e resta impegnata</td></tr>
<tr><td><b>Spedizioni</b></td><td>Magazzino → Spedizioni</td><td>colli per cliente con peso; <b>Lista colli</b> in PDF; <b>Segnacolli</b>: scrivi il destinatario e stampa un A6 per collo (4 per foglio); <b>Spedita</b> scarica la merce ed evade le impegnative</td></tr>
<tr><td><b>Blocchi e lastre</b></td><td>Magazzino → Blocchi e lastre</td><td>blocchi e lastre presso laboratori e aziende terze: vedi il capitolo «Blocchi e lastre»</td></tr>
<tr><td><b>Stampe</b></td><td>Magazzino → Stampe</td><td>etichette (articoli, zone, colli, sala mostra), <b>giacenze di magazzino</b> (tutto, per area o per zona; ordinate per zona o per articolo, con colonna «Contato»), lista di prelievo degli impegnati, <b>riepilogo inventario</b>; in alto l'elenco di tutto ciò che si stampa e dove</td></tr>
<tr><td><b>Inventario</b></td><td>Magazzino → Inventario</td><td>vedi il manuale inventario</td></tr>
<tr><td><b>Esporta</b></td><td>Gestione → Esporta</td><td>Excel di giacenze, riordino, movimenti, materiali e fornitori</td></tr></table>
<p>Nella finestra dell'operazione, accanto alla posizione, <b>📷 Scansiona</b> legge l'etichetta della zona o del collo. Se l'articolo è in una sola posizione, è già scelta (non nel carico). Prima di registrare, l'anteprima mostra il prima e il dopo. Ogni operazione resta nei <b>Movimenti</b> con nome, data e ora. Una zona in conta (inventario) è bloccata a carichi e scarichi.</p>
<h3>A pezzi o in m²</h3><p>Per gli articoli venduti a m² con le misure nella scheda (mattonelle) o con la composizione del pacco, accanto a «Quantità» c'è il selettore <b>Pezzi | m²</b> (o <b>Pacchi | m²</b>): scrivi nel modo più comodo e l'app calcola l'altro (es. 60 pz di 61×40,6 = 14,86 m²). La <b>conta fisica</b> parte già a pezzi. Un'impegnativa scritta in m² si corregge per eccesso a pezzi interi (50 m² → 202 pz = 50,03 m²).</p>'''

def s_modifica(n):return f'''<h2><span class="n">{n}</span>Modificare una scheda</h2>
<p><b>Modifica scheda</b> è diviso in sezioni che puoi chiudere: <b>Identità e codice</b> (nome, tipologia, codice sito, codici a barre EAN, dimensioni, materiale e variante, finitura, unità di misura, codice), <b>Listino e visibilità</b>, <b>Magazzino, imballi e sito</b> (scorta minima, lotto, riferimento fornitore, imballi standard, link al sito); l'amministratore ha in più la sezione <b>Prezzi</b>.</p>
<p><b>Visibile per</b> sceglie quali utenti vedono l'articolo: alcuni articoli e rimanenze sono solo per uso interno. <b>Da completare</b> tiene l'articolo fuori listino e nascosto a clienti, progettisti, imprese, agenti e rivenditori; il segno si toglie da solo quando i dati sono completi. <b>In listino</b> e <b>Prezzo su richiesta</b> decidono come compare nel listino pavimenti e rivestimenti.</p><p>Nel riquadro <b>Imballi standard</b> scrivi quanto contiene un collo pieno (es. Cassa 160 pezzi, Scatola 10 fogli) e, per i pacchi misti, la composizione del pacco (es. 2×20,3×20,3; 1×20,3×40,6): la scheda mostra m² e peso. Il codice si compone da solo; nome e codice dei materiali li cambia solo l'amministratore. Foto: <b>Scatta</b> o <b>Da file</b>.</p>'''

def s_admin(n):return f'''<h2><span class="n">{n}</span>Amministrazione</h2>
<p>Tutto si trova nella sezione <b>Gestione</b>.</p>
<table><tr><th>Gestione →</th><th>A cosa serve</th></tr>
<tr><td><b>Utenti</b></td><td>Chi si registra compare in alto, «In attesa di ruolo». Il pulsante verde <b>Approva come …</b> (il ruolo che ha chiesto) apre un solo riquadro: per un rivenditore scrivi gli <b>sconti concordati</b> (es. 40+15+10) e scegli l'<b>agente di riferimento</b>, poi <b>Sì, approva e attiva</b>; chi aspettava vede l'app aprirsi da sola. Ogni cambio di ruolo chiede conferma. Utenti divisi per tipo, in ordine alfabetico, con ricerca. Sconti e agente si cambiano anche dopo, nella riga dell'utente: l'agente vede solo i rivenditori che segue. Nella <b>scheda agente</b> compila nome, ditta, telefono ed email che vedono i suoi clienti.</td></tr>
<tr><td><b>Varianti di materiale</b></td><td>In <b>Catalogo → Materiali</b>, nella scheda del materiale: <b>+ Nuova variante</b> (cava, scelta, lotto…). La sigla della variante entra nel codice articolo e la inserisci solo tu; note e fornitore della variante li vede solo lo staff.</td></tr>
<tr><td><b>Kit</b></td><td>Nella scheda dell'articolo: <b>Rendi kit…</b> / <b>Componenti del kit</b>, con codice e quantità di ogni componente. Il prezzo del kit è la somma dei prezzi dei componenti.</td></tr>
<tr><td><b>Prezzi</b></td><td><b>Modifica scheda → Prezzi</b>: listino, prezzo shop del portale, prezzo shop manuale (per gli articoli senza prezzo sul sito: «disponibile solo in negozio»), prezzo suggerito per pavimenti e rivestimenti (lo vedono staff, agenti e rivenditori).</td></tr>
<tr><td><b>Fornitori</b></td><td>Aggiunge, modifica, elimina i fornitori e li collega ad articoli e materiali.</td></tr>
<tr><td><b>Tipologie</b></td><td>Rinomina o unisce le tipologie degli articoli.</td></tr>
<tr><td><b>Codifiche</b></td><td>Tutte le sigle del codice. Una sigla in uso non si elimina: si disattiva.</td></tr>
<tr><td><b>Gruppi</b></td><td>Crea, rinomina, ordina i gruppi di zone (le zone sono in <b>Magazzino → Zone</b>).</td></tr>
<tr><td><b>Esporta</b></td><td>Excel di giacenze, riordino, movimenti, materiali e fornitori.</td></tr></table>
<div class="box warn"><b>Da sistemare</b>Solo tu vedi in rosso gli articoli con qualcosa da sistemare (parti del codice mancanti, codice diverso dalle parti, materiale da verificare, codici doppi). Il filtro <b>Da sistemare</b> li raccoglie.</div>'''

def s_vedicome(n,ruolo):
  sotto={"amministratore":"Utente PDR, Agente, Rivenditore, Impresa, Progettista o Cliente","utente-pdr":"Agente, Rivenditore, Impresa, Progettista o Cliente","agente":"Rivenditore, Impresa, Progettista o Cliente"}[ruolo]
  return f'''<h2><span class="n">{n}</span>Aiutare un collega: «Vedi come»</h2>
<div class="row r2"><div>{steps([f"Tocca il <b>tuo nome in alto</b> (Il mio account) e in <b>Vedi l'app come</b> scegli: {sotto}.","L'app diventa quella che vede lui: stesse sezioni, stessi numeri. Una barra in alto ricorda che stai simulando.","<b>Torna alla tua vista</b> chiude la simulazione."])}</div>
<div class="box"><b>Dati veri</b>Anche in simulazione i dati sono quelli veri: quello che registri resta a tuo nome. Nella sezione <b>Guida</b> trovi anche i manuali dei ruoli sotto il tuo, da leggere o condividere.</div></div>'''

def s_aiuto(n):return f'''<h2><span class="n">{n}</span>Serve aiuto?</h2>
<p>Per l'accesso, un ruolo sbagliato o un dato che non torna, scrivi a Pietre di Rapolano: telefono ed email sono in <b>Contatti</b>, insieme al tuo agente di riferimento se ne hai uno. La sezione <b>Guida</b> contiene sempre questo manuale e la spiegazione dei codici.</p>'''

MENU={"cliente":["cat-c","ct","gd"],"rivenditore":["cat-c","ct","gd"],"impresa":["cat-c","ct","gd"],"progettista":["cat-c","ct","gd"],
 "agente":["cat","mag-ag","ct","gd"],"utente-pdr":["cat","mag","ct","gd","gest-pdr"],"amministratore":["cat","mag","ct","gd","gest"]}
VOCI={"cat":("Catalogo","Articoli · Materiali · Listino"),"cat-c":("Catalogo","Articoli · Materiali · Listino"),
 "mag":("Magazzino","Zone · In arrivo · Spedizioni · Movimenti · Inventario · Stampe"),"mag-ag":("Magazzino","Stampe: etichette, listino, manuali"),
 "ct":("Contatti","il tuo agente di riferimento, i recapiti di Pietre di Rapolano e i tuoi dati"),"gd":("Guida","i manuali e la spiegazione dei codici"),
 "gest":("Gestione","Utenti · Fornitori · Tipologie · Codifiche · Gruppi · Esporta"),"gest-pdr":("Gestione","Utenti (approvi progettisti, imprese e clienti) · Fornitori · Esporta")}
def s_menu(n,r):
  V=[VOCI[k] if k!="ct" or r in("cliente","rivenditore","impresa","progettista") else ("Contatti","i tuoi clienti, i recapiti di Pietre di Rapolano e i tuoi dati" if r=="agente" else "i recapiti di sede e depositi e i tuoi dati") for k in MENU[r]]
  ct="<p>In <b>Contatti</b> trovi per primo il tuo <b>agente di riferimento</b> (nome, ditta, telefono, email: tocca per chiamare o scrivere), poi sede, depositi e recapiti di Pietre di Rapolano. I <b>tuoi dati</b> (nome, azienda, telefono, email di contatto) li correggi in <b>Il mio account</b>, toccando il tuo nome in alto.</p>" if r in("cliente","rivenditore","impresa","progettista") else ("<p>In <b>Contatti</b> trovi <b>i tuoi clienti</b> con i loro recapiti, i recapiti di Pietre di Rapolano. Nome, ditta, telefono ed email che vedono i clienti che segui li correggi in <b>Il mio account</b>, toccando il tuo nome in alto.</p>" if r=="agente" else "<p>In <b>Contatti</b> ci sono i recapiti di sede e depositi; i tuoi dati sono in <b>Il mio account</b>, toccando il tuo nome in alto.</p>")
  bar=''.join(f'<span style="flex:1;text-align:center;font-size:6pt;color:#fff;{"background:#3a3835;border-radius:4px" if i==0 else "opacity:.75"}">■<br>{a}</span>' for i,(a,b) in enumerate(V))
  return f'''<h2><span class="n">{n}</span>Il menu</h2>
<div class="row"><div><p>L'app è divisa in <b>{len(V)} sezioni</b>. Sul telefono sono le icone nella <b>barra in basso</b>; sul computer sono in alto. Tocchi una sezione e, se ha più pagine, le sue voci compaiono nella riga sotto.</p>
<table><tr><th>Sezione</th><th>Cosa trovi</th></tr>{''.join(f"<tr><td><b>{a}</b></td><td>{b}</td></tr>" for a,b in V)}</table>
{ct}<div class="box"><b>Torni dove eri</b>Ogni sezione ricorda l'ultima pagina aperta. Il pulsante <b>Scansiona</b> resta sempre sopra la barra. Il pulsante <b>?</b> in basso a sinistra apre questo manuale nel punto che spiega la schermata in cui sei. In alto a destra, l'icona <b>i</b> mostra i numeri del magazzino e il tuo nome apre <b>Il mio account</b>.</div></div>
{phone("Articoli",'<div class="fld"><i>cerca</i>Fiano</div><div class="li ok"><span><b>Fiano CH</b><br><span class="mut">PDR067-VA052-MO</span></span><span class="q">4 pz</span></div><div style="display:flex;gap:2px;background:#1b1a19;padding:4px 2px;border-radius:6px;margin-top:10px">'+bar+'</div>')}</div>'''
def breve(items):return '<div class="breve">'+''.join(f'<div><b>{a}</b>{b}</div>' for a,b in items)+'</div>'

RIMANDO='<div class="box"><b>Lavoro di magazzino</b>Carico, scarico, sposta, conta, ordini e arrivi, preparare ed evadere le impegnative sono nel <b>Manuale di magazzino</b>; inventario e colli nei loro manuali. Li trovi in <b>Guida → Magazzino</b>.</div>'
MAG=("Magazzino","#2F6B3A","#e7f1e8")
def contenuto_mag():
  b=breve([("Muovi","Carico, scarico, sposta e conta fisica dalla scheda."),("Pezzi o m²","Scrivi a pezzi: l'app calcola i m²."),("Ordini e arrivi","Ordine fornitore, merce arrivata, arrivo in colli."),("Consegna","Prepara ed evadi le impegnative.")])
  secs=[s_magazzino,s_imp_mag,s_scansiona,s_blocchi,s_mag_altri]
  return b+''.join(f(i) for i,f in enumerate(secs,1))+'<div class="end">Pietre di Rapolano · Magazzino PDR · Manuale di magazzino</div>'

def contenuto(r):
  if r in("rivenditore","impresa","progettista","cliente"):
    pr={"rivenditore":"Listino, shop e il prezzo a te riservato.","impresa":"Listino, shop e il prezzo a te riservato.","progettista":"Prezzo shop e prezzo progettista.","cliente":"Il prezzo di listino di ogni articolo."}[r]
    b=breve([("Cerca","Per nome, codice o categoria, come sul sito."),("Disponibile","Vedi subito quanta merce c'è."),("Prezzi",pr),("Scansiona","Il QR sulle etichette apre la scheda.")])
    secs=[lambda n:s_accesso(n,r),lambda n:s_menu(n,r),lambda n:s_cercare(n),lambda n:s_scheda(n),lambda n:s_prezzi(n,r),s_materiali,s_scansiona,s_codici,s_aiuto]
  elif r=="agente":
    b=breve([("Cerca","Per nome, codice o categoria, come sul sito."),("Disponibile","La merce che puoi vendere adesso."),("Impegna","Riserva la merce per il tuo cliente."),("Etichette","Stampi le etichette per campioni e consegne.")])
    secs=[s_accesso,lambda n:s_menu(n,"agente"),lambda n:s_cercare(n),lambda n:s_scheda(n),lambda n:s_prezzi(n,"agente"),s_imp_agente,s_etichette_ag,s_materiali,s_scansiona,s_codici,lambda n:s_vedicome(n,"agente"),s_aiuto]
  elif r=="utente-pdr":
    b=breve([("Cerca","Articoli per nome, codice o categoria, con i filtri."),("Giacenze","Fisico, impegnato, disponibile, ordinato e dove si trova."),("Prezzi","Tutti i prezzi, ognuno con il suo colore."),("Impegna","Riserva la merce per un cliente.")])+RIMANDO
    secs=[s_accesso,lambda n:s_menu(n,"utente-pdr"),lambda n:s_cercare(n,True),lambda n:s_scheda(n,True),lambda n:s_prezzi(n,"staff"),s_imp_staff,s_modifica,s_materiali,s_scansiona,s_codici,lambda n:s_vedicome(n,"utente-pdr"),s_aiuto]
  else:
    b=breve([("Tutto","Le funzioni dell'Utente PDR, più l'amministrazione."),("Da sistemare","In rosso quello che va corretto."),("Utenti","Approvi i nuovi e assegni i ruoli."),("Vedi come","Controlli l'app di ogni ruolo.")])+RIMANDO
    secs=[lambda n:s_menu(n,"amministratore"),lambda n:s_cercare(n,True),lambda n:s_scheda(n,True),lambda n:s_prezzi(n,"staff"),s_imp_staff,s_modifica,s_admin,lambda n:s_vedicome(n,"amministratore"),s_codici,s_scansiona]
  return b+''.join(f(i) for i,f in enumerate(secs,1))+f'<div class="end">Pietre di Rapolano · Magazzino PDR · Manuale {ROLES[r][0]}</div>'

async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page()
    for r,(nome,c,l) in [*ROLES.items(),("magazzino",MAG)]:
      body=contenuto_mag() if r=="magazzino" else contenuto(r)
      html=page(c,l,"Manuale di magazzino" if r=="magazzino" else f"Manuale {nome}","operazioni di magazzino" if r=="magazzino" else "uso ordinario dell'app",body,"Funzioni attive nell'app").replace("Prima versione","Versione")
      h=OUT/f"manuale-{r}.html";h.write_text(html)
      await pg.goto(h.as_uri());await local_font(pg);await pg.evaluate("document.fonts.ready");await pg.wait_for_timeout(300)
      await pg.pdf(path=str(OUT/f"manuale-{r}.pdf"),format="A4",print_background=True,display_header_footer=True,header_template="<span></span>",
        footer_template=f'<div style="width:100%;font:7.5px Roboto,Arial;color:#7c7c7c;padding:0 14mm;display:flex;justify-content:space-between"><span>Manuale {"di magazzino" if r=="magazzino" else nome}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
        margin={"top":"13mm","bottom":"15mm","left":"14mm","right":"14mm"})
      print(r)
    await b.close()
if __name__=='__main__':asyncio.run(main())
