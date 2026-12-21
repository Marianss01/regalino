# Regalino

Sito di una sola pagina: messaggi che appaiono scorrendo, domanda Sì/No, biglietti aerei.

## Aprire il sito
Doppio clic su `index.html`. Non serve nessun server.

## Personalizzare
- **Testi**: in `index.html` ogni punto modificabile è segnato con `✏️ MODIFICA`.
- **Immagine del biglietto**: metti la foto in `assets/destinazione.jpg`, oppure cambia `src` nel tag `<img id="ticket-img">`. Finché manca, al suo posto compare un riquadro segnaposto.
- **Colori e font**: le variabili sono all'inizio di `css/style.css`.
- **Comportamento** (numero di fughe del "No", quanti cuori): oggetto `CONFIG` in `src/main.ts`.

## Modificare il TypeScript
Il browser carica `dist/main.js`, che è generato da `src/main.ts`:

```sh
npm install      # solo la prima volta
npm run build    # compila una volta
npm run watch    # ricompila a ogni salvataggio
```

## Cosa consegnare
Le cartelle `index.html`, `css/`, `dist/` e `assets/`. Non servono `src/`, `node_modules/` e i file di configurazione.
