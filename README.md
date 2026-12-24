# Biglietto di Natale

Sito statico mobile-first per un biglietto di auguri digitale: un percorso di 3 minigiochi che sblocca un indizio ciascuno, fino alla schermata finale con foto di coppia e lettera di auguri. Pensato per GitHub Pages: il QR code applicato sul pacchetto regalo apre direttamente il biglietto.

## Anteprima locale

I moduli ES non partono aprendo `index.html` da `file://` (blocco CORS del browser): serve un piccolo static server. Nel repository c'è quello senza dipendenze:

```
node servi.mjs 8000
```

poi aprire `http://localhost:8000`. Va bene qualunque altro static server (per esempio Live Server di VS Code o `npx serve .`).

## Test

```
node --test
```

Verifica la logica pura (configurazione, mazzo e abbinamenti del memory, mescolamento e soluzione del puzzle, giudizio della temperatura e turni, sequenza del percorso). Nessun pacchetto da installare.

La pagina `tests/smoke.html` percorre l'intero sito con eventi sintetici in un browser headless e scrive gli esiti nella pagina: è lo strumento usato per le verifiche automatiche, utile anche per un controllo rapido dopo una modifica.

### Progresso salvato

Il sito ricorda in `localStorage` (chiave `biglietto-natale.percorso`) a quale passo del percorso si trova il giocatore: ricaricando la pagina si riprende da lì, con le foglie già accese. Dalla pagina finale il pulsante **Rigioca** cancella il progresso e riparte dall'intro. Durante lo sviluppo, per riprovare il percorso da capo, cancella la chiave dal pannello **Application → Local Storage** di DevTools e ricarica la pagina. Se il browser blocca lo storage, il sito funziona comunque e riparte dall'intro.

## Modificare i contenuti

Tutti i testi sono in `js/config.js`:

- `intro.title` e `intro.text`: schermata iniziale;
- `clues`: i 3 indizi, uno per minigioco, ciascuno con `label` e `text`;
- `finale.title`, `finale.dedication`, `finale.signature`: svelamento;
- `finale.letter`: la lettera di auguri, un paragrafo per elemento dell'array;
- `finale.photo.src` e `finale.photo.alt`: la foto di coppia.

Per la foto: il percorso predefinito è `assets/foto-noi.jpg`; aggiungi il file con quel nome (o cambia il percorso in `finale.photo.src`). La foto compare in una cornice Polaroid a tema natalizio, ritagliata in quadrato. Se l'immagine indicata non può essere caricata, il sito mostra da solo il segnaposto `assets/foto-senaposto.svg` nella stessa cornice.

I colori del tema sono definiti una sola volta nel blocco `:root` di `css/styles.css`.

## Pubblicare su GitHub Pages

1. Fai il push del repository su GitHub.
2. In **Settings → Pages** scegli *Deploy from a branch*, branch `main`, cartella `/ (root)`.
3. Il file `.nojekyll` è già presente nella radice.
4. Il sito sarà servito da `https://<utente>.github.io/<nome-repo>/`: tutti i percorsi del sito sono relativi e funzionano sotto il sottopercorso.
5. Genera un QR code con quell'URL e applicalo sul pacchetto regalo.

**Attenzione alla foto**: la foto di coppia pubblicata su GitHub Pages è raggiungibile da chiunque abbia (o scopra) l'URL del sito. Se il repository è pubblico valuta se la foto deve restare tale, oppure tieni il repository privato.

## Struttura

```
index.html               unica pagina: schermate e fregi SVG decorativi
servi.mjs                static server di anteprima, senza dipendenze
css/styles.css           tema "Natale Caldo" in stile cartolina natalizia
js/config.js             contenuti modificabili (intro, indizi, finale)
js/main.js               avvio: applica la configurazione, nevicata, percorso
js/journey.js            sequenza del percorso, progresso salvato e cambio schermata
js/effects.js            nevicata morbida e coriandoli su canvas
js/games/memory.js       Memory degli Aromi
js/games/puzzle.js       Puzzle della Tazza
js/games/temperature.js  Sfida della Temperatura
assets/memory/*.png      6 illustrazioni acquerello per il Memory degli Aromi
assets/puzzle-tazza.png  illustrazione acquerello usata da tessere e anteprima del puzzle
assets/te/*.png          3 illustrazioni acquerello dedicate ai tè della temperatura
assets/foto-senaposto.svg immagine di ripiego per la foto
tests/*.test.js          test della logica con node --test
tests/smoke.html         percorso completo automatizzato
```
