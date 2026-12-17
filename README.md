# Magazzino PDR

Gestione del magazzino di **Pietre di Rapolano**. Copre:

- articoli con foto, giacenze per posizione e zone;
- impegnative, ordini ai fornitori con data presunta di arrivo;
- materiali, movimenti e registro delle modifiche;
- utenti con ruoli.

- **App**: pagina statica su GitHub Pages (`index.html`, `app.js`, `config.js`, `logo.png`)
- **Archivio, accessi e foto**: [Supabase](https://supabase.com) (`supabase/schema.sql`)

## Ruoli

| Ruolo | Cosa può fare |
|---|---|
| **Amministratore** | Tutto: cambia i codici materiale, assegna i ruoli, importa i dati |
| **Utente PDR** | Carichi, scarichi, conte, impegnative, ordini fornitori, schede, foto, nuovi articoli e materiali. Non cambia i codici materiale |
| **Agente** | Consulta giacenze, disponibilità e date di arrivo; crea impegnative e annulla solo le proprie; vede solo i rivenditori che segue |
| **Rivenditore** | Consultazione; vede listino, shop e il proprio prezzo (sconti concordati). Ha un agente di riferimento |
| **Impresa** | Consultazione; vede listino, shop e il proprio prezzo |
| **Progettista** | Consultazione; vede prezzo shop e prezzo progettista |
| **Cliente** | Consultazione; vede solo il listino. Entra subito dopo la registrazione |
| **In attesa** | Appena registrato: non vede nulla finché l'amministratore non assegna un ruolo |

I permessi li applica il database, con Row Level Security e funzioni dedicate, non solo l'interfaccia.

- **Giacenze, impegnative e ordini:** si modificano solo con le operazioni previste.
- **Tracciabilità:** ogni operazione registra chi l'ha fatta e quando.
- **Codici materiale:** quando l'amministratore cambia un codice, il database lo aggiorna su tutti gli articoli collegati.

## Attivazione (una volta sola)

### 1. Supabase
1. Crea un account su supabase.com e un **nuovo progetto**. Regione consigliata: *Central EU (Frankfurt)*.
2. Apri **SQL Editor → New query**, incolla tutto il contenuto di `supabase/schema.sql` e premi **Run**.
3. In **Authentication → URL Configuration**:
   - **Site URL**: `https://pietredirapolano.github.io/magazzino-pdr/`
   - **Redirect URLs**: aggiungi lo stesso indirizzo
4. In **Authentication → Sign In / Providers → Email** lascia attivi *Email* e *Confirm email*.
5. In **Project Settings → API** copia il **Project URL** e la chiave **anon public**. Non copiare mai la chiave `service_role`.

### 2. Collegare l'app
Inserisci URL e chiave anon in `config.js`. Sono pubblici per natura: i dati restano protetti dai permessi del database.

### 3. GitHub Pages
**Settings → Pages → Build and deployment**: *Deploy from a branch*, ramo `main`, cartella `/ (root)`.
Dopo un minuto l'app risponde su `https://pietredirapolano.github.io/magazzino-pdr/`.

### 4. Primo accesso
1. **Il primo utente che si registra diventa amministratore.** Registrati per primo tu.
2. Gli altri si registrano dallo stesso indirizzo e compaiono in **Utenti** come *In attesa*. L'amministratore assegna loro il ruolo.

### 5. Trasferire i dati dalla vecchia app su claude.ai
1. Nella vecchia app: **Esporta → Scarica pacchetto di trasferimento**. Scarica `magazzino-pdr-export.zip` con dati e foto.
2. Nella nuova app, come amministratore: **Utenti → Importa dal vecchio Magazzino** e scegli il file ZIP.
3. L'importazione si può ripetere: aggiorna gli articoli senza duplicarli.

## Passaggio futuro a stock.pietredirapolano.com
1. Nel DNS del dominio aggiungi un record **CNAME** `stock` → `pietredirapolano.github.io`.
2. In **Settings → Pages → Custom domain** scrivi `stock.pietredirapolano.com` e attiva *Enforce HTTPS*.
3. In Supabase aggiorna **Site URL** e **Redirect URLs** con `https://stock.pietredirapolano.com/`.

## Note
- **Email di Supabase:** il servizio email incluso nel piano gratuito invia poche email all'ora (conferme e recupero password). Con molti utenti conviene impostare un SMTP aziendale in **Authentication → Emails → SMTP Settings**.
- **Backup:** il piano gratuito mette in pausa i progetti inattivi per 7 giorni, mentre con l'uso quotidiano resta attivo. In ogni momento puoi scaricare i file Excel da **Gestione → Esporta**.

## Guida (linguetta Guida e PDF)
Il testo della guida è in `tools/guida_src.html`, le sigle per i PDF in `tools/codifiche.json`.
Dopo una modifica: `python3 tools/guida.py` (crea `guida/guida.html`) e `python3 tools/guida_pdf.py` (crea i PDF in `guida/`, serve Playwright).
Nell'app le tabelle delle sigle si leggono sempre dal database.

## Manuali per ruolo (`guida/manuale-*.html` e `.pdf`)
I testi sono in `tools/manuali/`: `roles.py` (un manuale di uso ordinario per ruolo, più il manuale di magazzino `manuale-magazzino`), `build.py` (inventario e stile comune), `colli.py` (imballi e colli), `lab.py` (disegni delle etichette).
Per rigenerarli dopo una modifica:

```
pip install playwright segno pillow && playwright install chromium
cd /tmp && mkdir -p fnt && cd fnt && npm pack @fontsource/gloock && tar xzf fontsource-gloock-*.tgz   # font dei titoli per i PDF
cd <repo>/tools/manuali && python3 roles.py && python3 colli.py && python3 build.py
```

I file vengono scritti direttamente in `guida/`. La sezione Guida dell'app ha tre schede: **Uso ordinario** (manuali per ruolo), **Magazzino** (solo staff: manuale di magazzino, inventario, imballi e colli), **Come leggere i codici**. Il pulsante **?** dell'app apre il manuale del ruolo (o quello di magazzino per le operazioni) alla sezione giusta cercando il **titolo** della sezione (es. «Operazioni di magazzino»): se rinomini un titolo, aggiorna anche `aiutoDove()` in `app.js`.

## Database
Le modifiche al database sono in `supabase/migrazioni/` (dal 16/12/2026). Il file `supabase/schema.sql` non contiene ancora tutte le modifiche precedenti: va riallineato con un'esportazione dello schema dal progetto Supabase.

