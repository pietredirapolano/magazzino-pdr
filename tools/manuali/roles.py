import sys,asyncio,pathlib
sys.path.insert(0,'/home/claude/manuali')
from build import CSS,phone,steps,page,lab,OUT
from playwright.async_api import async_playwright

ROLES={
 "rivenditore":("Rivenditore","#0E7C7B","#e2f2f1"),
 "agente":("Agente","#33508F","#e8edf7"),
 "utente-pdr":("Utente PDR","#7A4E1D","#f4ece3"),
 "amministratore":("Amministratore","#1b1a19","#ececea"),
}
ORD=["amministratore","utente-pdr","agente","rivenditore"]
def li(cls,a,b):return f'<div class="li {cls}"><span>{a}</span><span class="q">{b}</span></div>'
CATS='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:5px">'+''.join(f'<div style="border:1px solid #dedede;border-radius:5px;text-align:center;padding:3px 1px;font-size:6pt;{"background:var(--c);color:#fff;border-color:var(--c)" if i==1 else ""}">{t}<br><b>{n}</b></div>' for i,(t,n) in enumerate([("Tutti",370),("Pavimenti",121),("Mosaici",34),("Lavabi cucina",17),("Lavabi bagno",174),("Piatti doccia",12),("Accessori",10)]))+'</div>'

def s_accesso(n):return f'''<h2><span class="n">{n}</span>Entrare nell'app</h2>
<div class="row"><div>{steps(["Apri l'indirizzo dell'app che ti abbiamo mandato e tocca <b>Registrati</b>: nome e cognome, email, password.","Aspetta che Pietre di Rapolano attivi il tuo account. Fino ad allora vedi «In attesa di ruolo».","Poi entri con <b>Accedi</b>, email e password. Se la dimentichi: <b>Password dimenticata</b>, ti arriva un'email.","Per cambiarla: <b>Cambia password</b>, in alto accanto al tuo nome."])}
<div class="box"><b>Sul telefono</b>Dal menu del browser scegli «Aggiungi a schermata Home»: l'app si apre con un tocco, come le altre.</div></div>
{phone("Accedi",'<div class="fld"><i>email</i>mario.rossi@email.it</div><div class="fld"><i>password</i>••••••••</div><span class="btn f">Accedi</span><span class="btn">Registrati</span><div class="mut" style="text-align:center;margin-top:5px">Password dimenticata</div>')}</div>'''

def s_cercare(n,staff=False):
  extra='<p>Sotto le categorie ci sono i filtri di servizio: <b>Disponibile</b>, e per lo staff <b>Da riordinare</b>, <b>Sotto scorta</b>, <b>In arrivo</b>, <b>Senza foto</b> (l\'amministratore vede anche <b>Da sistemare</b>). Si combinano con la categoria.</p>' if staff else '<p>Il filtro <b>Disponibile</b> mostra solo gli articoli che puoi vendere subito. Si usa insieme alla categoria.</p>'
  return f'''<h2><span class="n">{n}</span>Trovare un articolo</h2>
<div class="row"><div>{steps(["Nella linguetta <b>Articoli</b> scrivi nel campo di ricerca il nome, il codice o il vecchio codice del sito.","Oppure tocca una <b>categoria</b>, con la sua icona: le stesse del sito (Pavimenti e rivestimenti, Mosaici, Lavabi da cucina, Lavabi da bagno, Vasche, Piatti doccia, Accessori da bagno).","Nelle categorie con più tipologie compaiono anche quelle (es. Travertino, Marmo, Torelli) e i filtri per materiale, finitura e misure.","<b>Ordina</b> mette in cima gli articoli con più (o meno) disponibilità."])}{extra}</div>
{phone("",'<div class="fld" style="color:#7c7c7c">Cerca nome, codice…</div>'+CATS+'<span class="chip on">Disponibile</span>'+li("","<b>LIGHT BLEND PREMIUM</b><br><span class='mut'>PDR067-PR-1624-MO</span>","42,3 m²<br><span class='mut'>disponibile</span>")+li("","<b>Fiano CH</b><br><span class='mut'>PDR067-VA052-MO</span>","4 pz<br><span class='mut'>disponibile</span>"),"articoli")}</div>'''

def s_scheda(n,staff=False):
  if staff:
    body='<p>Lo staff vede quattro numeri: <b>Fisico</b> (in magazzino), <b>Impegnato</b> (riservato con impegnative), <b>Disponibile</b> (fisico meno impegnato, quello che vedono agenti e rivenditori), <b>Ordinato</b> (in arrivo dai fornitori, con la data). Sotto, <b>Dove si trova</b>: le zone e le casse con la quantità; tocca una zona per fare un\'operazione lì.</p>'
    scr='<div style="height:16mm;background:#d9cfbf;border-radius:4px;margin-bottom:5px"></div><b>LIGHT BLEND PREMIUM</b><div style="margin:3px 0"><span style="background:#111;color:#fff;border-radius:3px;padding:1px 5px;font-weight:700">PDR067-PR-1624-MO</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:5px 0">'+''.join(f'<div class="fld"><i>{a}</i><b>{b}</b></div>' for a,b in [("Fisico","52,3 m²"),("Impegnato","10 m²"),("Disponibile","42,3 m²"),("Ordinato","60 m²")])+'</div><span class="chip">H03 · 10</span><span class="chip">CASSA 0012 · 42,3</span>'
  else:
    body='<p>Vedi la quantità <b>Disponibile</b>: la merce in magazzino che non è già riservata ad altri clienti. Se ti serve una quantità che non c\'è, chiedi all\'ufficio: magari è già in arrivo.</p>'
    scr='<div style="height:20mm;background:#d9cfbf;border-radius:4px;margin-bottom:5px"></div><b>LIGHT BLEND PREMIUM</b><div style="margin:3px 0"><span style="background:#111;color:#fff;border-radius:3px;padding:1px 5px;font-weight:700">PDR067-PR-1624-MO</span><br><span class="mut">codice sito / precedente: PDR067-1624-MO-PR</span></div><div class="fld"><i>dimensioni</i>40,6 × 61 × 1,2 cm</div><div class="fld"><i>materiale · finitura</i>Light Blend · Moderno</div><div class="res">Disponibile 42,3 m²</div><div class="btns"><span class="btn">Sito</span><span class="btn">Condividi</span></div>'
  return f'''<h2><span class="n">{n}</span>La scheda dell'articolo</h2>
<div class="row"><div>{steps(["Tocca un articolo: si apre la scheda con foto, codice, dimensioni, materiale e finitura.","Tocca la foto per ingrandirla. Se c'è il pulsante <b>Sito</b>, apre la pagina del prodotto su pietredirapolano.com.","Sotto il codice, in piccolo, c'è il <b>codice sito / precedente</b>: quello usato finora e ancora sul sito.","<b>Condividi</b> manda il link della scheda (WhatsApp, email…). Chi lo riceve deve avere un account."])}{body}</div>
{phone("",scr,"scheda")}</div>'''

def s_materiali(n):return f'''<h2><span class="n">{n}</span>Materiali</h2>
<p>La linguetta <b>Materiali</b> elenca tutti i materiali con il loro codice (es. PDR067 Light Blend). In alto ci sono le stesse categorie degli articoli. Tocca un materiale per vederne la foto e tutti gli articoli fatti con quel materiale, con la loro disponibilità.</p>'''

def s_scansiona(n):return f'''<h2><span class="n">{n}</span>Scansionare un'etichetta</h2>
<div class="row r2"><div>{steps(["Tocca <b>Scansiona</b>, il pulsante rotondo in basso a destra.","Inquadra il QR dell'etichetta: si apre la scheda dell'articolo (o la zona).","Se la fotocamera non va, scrivi il codice nel campo sotto e tocca <b>Vai</b>."])}<p>Anche la fotocamera normale del telefono legge le etichette e apre l'app.</p></div>
<div class="labs" style="margin:0"><figure>{lab.art('a252','PDR067-VA052-MO','Fiano CH','Travertino Light Blend','sito: VA052CH')}<figcaption>Etichetta articolo, sui pezzi e sulle scatole in magazzino</figcaption></figure></div></div>'''

def s_codici(n):return f'''<h2><span class="n">{n}</span>Leggere un codice in 10 secondi</h2>
<p>Ogni codice è fatto di parti separate da un trattino. Il primo pezzo è sempre il <b>materiale</b>, l'ultimo la <b>finitura</b>.</p>
<div class="flow"><span>PDR067<small>materiale</small></span><em>-</em><span>PR<small>scelta (se c'è)</small></span><em>-</em><span>1624<small>formato in pollici<br>16×24 = 40,6×61 cm</small></span><em>-</em><span>MO<small>finitura: Moderno</small></span></div>
<table><tr><th>Famiglia</th><th>Esempio</th><th>Si legge</th></tr>
<tr><td>Mattonelle</td><td><b>PDR067-PR-1624-MO</b></td><td>Light Blend, Premium, 40,6×61, Moderno</td></tr>
<tr><td>Lavabi e piatti doccia</td><td><b>PDR067-VA250-080120-MO</b></td><td>Light Blend, modello TK, 80×120 cm, Moderno</td></tr>
<tr><td>Mosaici</td><td><b>PDR500-RE025050B-CI</b></td><td>Tuscany Mix, rettangoli 2,5×5 sfalsati, Ciottolato</td></tr>
<tr><td>Bordure</td><td><b>PDR067-BO020020-RU</b></td><td>Light Blend, toro 2×2 cm, Rurale</td></tr></table>
<p class="mut">Tutte le sigle sono nella linguetta <b>Guida → Come leggere i codici</b>, sempre aggiornate.</p>'''

def s_imp_agente(n):return f'''<h2><span class="n">{n}</span>Impegnative</h2>
<p>Un'impegnativa riserva la merce per il tuo cliente: resta in magazzino, ma non è più disponibile per gli altri.</p>
<div class="row"><div>{steps(["Apri la scheda dell'articolo e, in <b>Nuova operazione</b>, tocca <b>Impegnativa</b>.","Il tuo nome è già scritto. Aggiungi il numero di <b>conferma d'ordine</b> e la <b>quantità</b>.","L'anteprima mostra come scende il disponibile: se diventa negativo, l'app ti avvisa.","Tocca <b>Registra impegnativa</b>."])}
<h3>Le tue impegnative</h3><p>Nella scheda dell'articolo trovi <b>Le tue impegnative</b> aperte, con la data. Se il cliente rinuncia tocca <b>Annulla</b>: la merce torna disponibile. La consegna la registra il magazzino.</p></div>
{phone("Impegnativa",'<div class="mut" style="margin-bottom:4px">Fiano CH · disponibile 4 pz</div><div class="fld"><i>venditore / agente</i>Mario Rossi</div><div class="fld"><i>conferma d\'ordine</i>CO 245/26</div><div class="fld"><i>quantità (pz)</i>2</div><div class="res">Disponibile: 4 → 2 pz</div><span class="btn f">Registra impegnativa</span>',"Fiano CH")}</div>
<div class="box"><b>Non vedi l'impegnativa di un collega?</b>È normale: ogni agente vede solo le proprie impegnative. Il disponibile invece tiene conto di tutte.</div>'''

def s_imp_staff(n):return f'''<h2><span class="n">{n}</span>Impegnative</h2>
<div class="row"><div>{steps(["Scheda dell'articolo → <b>Nuova operazione</b> → <b>Impegnativa</b>: venditore o agente, conferma d'ordine, quantità.","Il disponibile scende; la giacenza fisica no.","Alla consegna, in <b>Impegnative aperte</b>: <b>Evadi</b> chiude l'impegnativa; <b>Scarica ed evadi</b> toglie anche la merce da una posizione.","<b>Annulla</b> se il cliente rinuncia."])}</div>
{phone("Impegnative aperte",li("wip","<b>Mario Rossi</b><br><span class='mut'>CO 245/26 · 2 pz</span>","09/12")+'<div class="btns"><span class="btn f">Scarica ed evadi</span><span class="btn">Evadi</span></div><span class="btn">Annulla</span>',"Fiano CH")}</div>'''

def s_magazzino(n):return f'''<h2><span class="n">{n}</span>Operazioni di magazzino</h2>
<table><tr><th>Operazione</th><th>Dove</th><th>Cosa scrivi</th></tr>
<tr><td><b>Carico</b></td><td>Scheda → Nuova operazione</td><td>posizione (zona o cassa), quantità, nota (es. DDT)</td></tr>
<tr><td><b>Scarico</b></td><td>Scheda → Nuova operazione</td><td>posizione, quantità: non più di quanto c'è lì</td></tr>
<tr><td><b>Conta fisica</b></td><td>Scheda → Nuova operazione</td><td>la quantità contata: sostituisce il dato della posizione</td></tr>
<tr><td><b>Ordine fornitore</b></td><td>Scheda → Nuova operazione</td><td>fornitore, rif. ordine, magazzino Firenze o Tivoli, data di merce disponibile</td></tr>
<tr><td><b>Merce arrivata</b></td><td>linguetta In arrivo</td><td>Arrivato → posizione; se arriva meno, il resto resta in arrivo</td></tr>
<tr><td><b>Etichette</b></td><td>linguetta Etichette</td><td>articoli (copie), zone, casse → PDF da stampare al 100%</td></tr>
<tr><td><b>Inventario</b></td><td>linguetta Inventario</td><td>vedi il manuale inventario</td></tr>
<tr><td><b>Esporta</b></td><td>linguetta Esporta</td><td>Excel di giacenze, riordino, movimenti, materiali e fornitori</td></tr></table>
<p>Prima di registrare, l'anteprima mostra il prima e il dopo. Ogni operazione resta nei <b>Movimenti</b> con nome, data e ora. Una zona in conta (inventario) è bloccata a carichi e scarichi.</p>
<h3>Modificare una scheda</h3><p><b>Modifica scheda</b>: nome, dimensioni, materiale, finitura, unità di misura, scorta minima, pezzi per confezione, lotto, riferimento fornitore e le parti del codice. Il codice si compone da solo; nome e codice dei materiali li cambia solo l'amministratore. Foto: <b>Scatta</b> o <b>Da file</b>.</p>'''

def s_admin(n):return f'''<h2><span class="n">{n}</span>Amministrazione</h2>
<table><tr><th>Linguetta</th><th>A cosa serve</th></tr>
<tr><td><b>Utenti</b></td><td>Approva le registrazioni e assegna il ruolo. Un avviso in alto segnala chi è in attesa.</td></tr>
<tr><td><b>Fornitori</b></td><td>Aggiunge, modifica, elimina i fornitori e li collega ad articoli e materiali.</td></tr>
<tr><td><b>Tipologie</b></td><td>Rinomina o unisce le tipologie degli articoli.</td></tr>
<tr><td><b>Codifiche</b></td><td>Tutte le sigle del codice. Una sigla in uso non si elimina: si disattiva.</td></tr>
<tr><td><b>Zone e Gruppi</b></td><td>Crea, rinomina, ordina le zone di stoccaggio e i loro gruppi.</td></tr></table>
<div class="box warn"><b>Da sistemare</b>Solo tu vedi in rosso gli articoli con qualcosa da sistemare (parti del codice mancanti, codice diverso dalle parti, materiale da verificare, codici doppi). Il filtro <b>Da sistemare</b> li raccoglie.</div>'''

def s_vedicome(n,ruolo):
  sotto={"amministratore":"Utente PDR, Agente o Rivenditore","utente-pdr":"Agente o Rivenditore","agente":"Rivenditore"}[ruolo]
  return f'''<h2><span class="n">{n}</span>Aiutare un collega: «Vedi come»</h2>
<div class="row r2"><div>{steps([f"Sotto il tuo nome, nel selettore, scegli <b>Vedi come</b>: {sotto}.","L'app diventa quella che vede lui: stesse linguette, stessi numeri. Una barra in alto ricorda che stai simulando.","<b>Torna alla tua vista</b> chiude la simulazione."])}</div>
<div class="box"><b>Dati veri</b>Anche in simulazione i dati sono quelli veri: quello che registri resta a tuo nome. Nella linguetta <b>Guida</b> trovi anche i manuali dei ruoli sotto il tuo, da leggere o condividere.</div></div>'''

def s_aiuto(n):return f'''<h2><span class="n">{n}</span>Serve aiuto?</h2>
<p>Per l'accesso, un ruolo sbagliato o un dato che non torna, scrivi a Pietre di Rapolano. La linguetta <b>Guida</b> contiene sempre questo manuale e la spiegazione dei codici.</p>'''

def breve(items):return '<div class="breve">'+''.join(f'<div><b>{a}</b>{b}</div>' for a,b in items)+'</div>'

def contenuto(r):
  if r=="rivenditore":
    b=breve([("Cerca","Per nome, codice o categoria, come sul sito."),("Disponibile","Vedi subito quanta merce puoi vendere."),("Scansiona","Il QR sulle etichette apre la scheda."),("Condividi","Manda il link di una scheda a un collega.")])
    secs=[s_accesso,lambda n:s_cercare(n),lambda n:s_scheda(n),s_materiali,s_scansiona,s_codici,s_aiuto]
  elif r=="agente":
    b=breve([("Cerca","Per nome, codice o categoria, come sul sito."),("Disponibile","La merce che puoi vendere adesso."),("Impegna","Riserva la merce per il tuo cliente."),("Aiuta","Con «Vedi come» vedi l'app di un rivenditore.")])
    secs=[s_accesso,lambda n:s_cercare(n),lambda n:s_scheda(n),s_imp_agente,s_materiali,s_scansiona,s_codici,lambda n:s_vedicome(n,"agente"),s_aiuto]
  elif r=="utente-pdr":
    b=breve([("Giacenze","Fisico, impegnato, disponibile, ordinato e dove si trova."),("Operazioni","Carico, scarico, conta, ordini, arrivi."),("Etichette e inventario","Stampa i QR e conta zona per zona."),("Aiuta","«Vedi come» agente o rivenditore.")])
    secs=[s_accesso,lambda n:s_cercare(n,True),lambda n:s_scheda(n,True),s_magazzino,s_imp_staff,s_materiali,s_scansiona,s_codici,lambda n:s_vedicome(n,"utente-pdr"),s_aiuto]
  else:
    b=breve([("Tutto","Le funzioni dell'Utente PDR, più l'amministrazione."),("Da sistemare","In rosso quello che va corretto."),("Utenti","Approvi i nuovi e assegni i ruoli."),("Vedi come","Controlli l'app di ogni ruolo.")])
    secs=[lambda n:s_cercare(n,True),lambda n:s_scheda(n,True),s_magazzino,s_imp_staff,s_admin,lambda n:s_vedicome(n,"amministratore"),s_codici,s_scansiona]
  return b+''.join(f(i) for i,f in enumerate(secs,1))+f'<div class="end">Pietre di Rapolano · Magazzino PDR · Manuale {ROLES[r][0]}</div>'

async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page()
    for r,(nome,c,l) in ROLES.items():
      html=page(c,l,f"Manuale {nome}","come si usa l'app",contenuto(r),"Funzioni attive nell'app").replace("Prima versione","Versione")
      h=OUT/f"manuale-{r}.html";h.write_text(html)
      await pg.goto(h.as_uri());await pg.evaluate("document.fonts.ready");await pg.wait_for_timeout(300)
      await pg.pdf(path=str(OUT/f"manuale-{r}.pdf"),format="A4",print_background=True,display_header_footer=True,header_template="<span></span>",
        footer_template=f'<div style="width:100%;font:7.5px Roboto,Arial;color:#7c7c7c;padding:0 14mm;display:flex;justify-content:space-between"><span>Manuale {nome}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
        margin={"top":"13mm","bottom":"15mm","left":"14mm","right":"14mm"})
      print(r)
    await b.close()
if __name__=='__main__':asyncio.run(main())
