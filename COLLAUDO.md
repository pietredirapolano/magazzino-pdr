# Collaudo dell'app Magazzino PDR

Lista di controllo di tutte le funzioni, da spuntare. Scritta il 17/12/2026 dopo l'errore di Prepara/Evadi (i pulsanti cercavano una tabella che non c'era più: corretto in f99f1e2).

## Regole per chi collauda (persona o Claude Code)

1. **Il database è quello vero.** Non toccare articoli, giacenze e impegnative reali. Prima di iniziare crea un articolo di prova `PROVA-COLLAUDO` (visibile solo per uso interno), una zona `PROVA` e lavora solo su quelli. Alla fine annulla impegnative e ordini di prova, porta la giacenza a zero e segnala che cosa resta da cancellare a mano.
2. **I ruoli si provano con «Vedi l'app come»** (tocca il nome in alto → Il mio account), senza creare utenti finti.
3. **Ogni errore**: scrivi cosa hai toccato, cosa ti aspettavi, cosa è successo (anche «non succede nulla»), e un errore della console se c'è. Correggi, pubblica, riprova.
4. **Controllo del codice in più**: cerca nel codice altri pulsanti che dipendono dall'aspetto della pagina (es. `closest("table")`, id che non esistono più) dopo il passaggio da tabelle a righe del 17/12.
5. Prova sia a **schermo stretto (telefono, 390 px)** sia da computer.

Legenda: ☐ da provare · ✅ ok · ❌ errore (scrivi accanto cosa)

## 1. Accesso e account (tutti)
- ☐ Registrazione: modulo a sezioni, nome azienda e P.IVA per progettista, impresa, rivenditore
- ☐ Accesso, uscita, recupero password
- ☐ Il mio account: i miei dati, Cambia password, Privacy e consensi, Esci
- ☐ Vedi l'app come (solo amministratore): ogni ruolo
- ☐ Pannello Informazioni (icona i)
- ☐ Pulsante ? apre la guida giusta

## 2. Catalogo (tutti i ruoli, ognuno vede solo il suo)
- ☐ Elenco articoli: ricerca, filtri (categoria, Falda/Controfalda), ordinamento A→Z per nome e codice, foto grandi
- ☐ Scheda articolo: codice e codice sito sotto il nome, foto, misure, peso, prezzi del ruolo con unità di misura
- ☐ Prezzi per ruolo: agente, rivenditore (sconti a cascata), impresa, progettista, cliente (solo listino); prezzo suggerito solo ad admin, PDR, agente, rivenditore
- ☐ Articoli «Da completare» e «Visibile per»: nascosti ai ruoli giusti
- ☐ Kit SH301: disponibilità = minimo dei componenti, componente che limita evidenziato
- ☐ Materiali: elenco, varianti, note e fornitore visibili solo a admin e PDR
- ☐ Listino a schede e PDF del listino (secondo prezzo in verde)
- ☐ Scheda articolo stampabile
- ☐ Contatti: agente di riferimento, poi contatti aziendali

## 3. Operazioni sulla scheda (utente PDR, amministratore) — su PROVA-COLLAUDO
- ☐ Carico (pulsante verde) in una zona e in un collo, a pezzi e in m²
- ☐ Scarico (rosso): non più di quanto c'è nella posizione
- ☐ Sposta: da zona a zona, da zona a collo
- ☐ Conta fisica (blu)
- ☐ Anteprima prima/dopo prima di registrare
- ☐ 📷 Scansiona accanto alla posizione
- ☐ Impegnativa: in pezzi e in m² (corretta per eccesso a pezzi interi)
- ☐ **Prepara** (riquadro sotto la riga): collo nuovo e collo già in preparazione
- ☐ **Evadi**: scarica dalla posizione scelta
- ☐ **Annulla impegnativa**
- ☐ Ordine fornitore (viola), **Arrivato**, **Arriva in colli…**, **Annulla ordine**
- ☐ Etichette dalla scheda (numero di copie)
- ☐ Modifica scheda: imballi standard (fino a 4 righe, nota, fornitore), composizione pacco, codici a barre EAN
- ☐ Movimenti dell'articolo: ogni operazione con nome, data e ora
- ☐ Kit (solo amministratore): Componenti del kit / Rendi kit…

## 4. Magazzino (utente PDR, amministratore)
- ☐ Zone: elenco, + Collo, pagina della zona
- ☐ Pagina del collo: contenuto standard/personalizzato, colli dentro, peso, Cambia tipo, Sposta in, riferimento spedizione
- ☐ In arrivo
- ☐ Spedizioni: lista colli PDF, Segnacolli A6, **Spedita** (scarica ed evade)
- ☐ Stampe: etichette articoli, zone, colli (foglio di prova, prima etichetta libera, spostamento in mm), cartellini sala mostra, giacenze (tutto/area/zona, per zona/per articolo, colonna Contato), lista di prelievo, riepilogo inventario

## 5. Inventario (su zona PROVA)
- ☐ Elenco zone grigie/gialle/verdi con nome di chi conta
- ☐ Scansiona zona → Inizia la conta → zona bloccata ai movimenti (provare un carico: deve essere rifiutato)
- ☐ Etichetta COLLO nuova scansionata in conta: si registra nella zona
- ☐ Dentro il collo: + Articolo, pacchi × pezzi + sfusi, Cassa standard, Cassa contata
- ☐ Pallet con colli dentro: Fatto: torna a…
- ☐ Scatola piena / aperta, pezzi per confezione chiesti alla prima scansione
- ☐ Codice a barre EAN del fornitore
- ☐ Togli una scansione (×)
- ☐ Due persone sulla stessa zona
- ☐ Chiudi zona: uguali / differenze / non trovati → Conferma chiusura
- ☐ Annulla la conta
- ☐ Foglio della zona stampato

## 6. Gestione (amministratore)
- ☐ Utenti: assegna ruolo, Approva e attiva, agente di riferimento, sconti rivenditore (3 a cascata)
- ☐ Fornitori
- ☐ Esporta: Excel giacenze, riordino, movimenti, materiali, fornitori
- ☐ Registro delle modifiche
- ☐ Cambio codice materiale e rinomina variante

## 7. Agente, rivenditore, impresa, progettista, cliente
- ☐ Agente: vede solo i suoi rivenditori; crea impegnative, annulla solo le proprie; non vede Prepara/Evadi
- ☐ Rivenditore / impresa: listino, shop, prezzo riservato; nessuna operazione
- ☐ Progettista: shop e prezzo progettista
- ☐ Cliente: solo listino, solo stampe da «Cliente»

## 8. Solo dal telefono (prova di persona in magazzino)
- ☐ Installare l'app sulla schermata Home
- ☐ Scansione QR con la fotocamera dell'app e con la fotocamera normale
- ☐ Stampa reale delle etichette Avery e allineamento sul foglio
- ☐ Lettura delle etichette all'aperto, con luce scarsa
