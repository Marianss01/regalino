"use strict";
/* ==========================================================================
   REGALINO — logica della pagina
   --------------------------------------------------------------------------
   Il file viene compilato in dist/main.js con "npm run build".
   È uno script "classico" (niente import/export): tutto è racchiuso in una
   funzione che si auto-esegue, così nessuna variabile finisce globale.
   ========================================================================== */
(() => {
    /* ------------------------------------------------------------------------
       IMPOSTAZIONI
       ✏️ Puoi cambiare questi valori.
       ------------------------------------------------------------------------ */
    const CONFIG = {
        /** Quante volte il bottone "No" scappa prima di sparire (alla volta successiva sparisce) */
        noMaxMoves: 5,
        /** Distanza minima (px) dai bordi dello schermo quando il "No" scappa */
        noEdgeMargin: 16,
        /** Quanti cuori fluttuano nella prima schermata */
        floatingHearts: 14,
        /** Quanti cuori esplodono quando si preme "Sì" */
        burstHearts: 28,
    };
    /** Colori pastello usati per i cuori (variabili CSS definite in style.css) */
    const PASTELS = [
        "var(--pink)",
        "var(--mint)",
        "var(--lilac)",
        "var(--butter)",
        "var(--sky)",
        "var(--peach)",
    ];
    /** true se l'utente ha chiesto al sistema operativo di ridurre le animazioni */
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** Piccola utility: prende un elemento obbligatorio o segnala l'errore in console */
    function $(selector) {
        const el = document.querySelector(selector);
        if (!el)
            throw new Error(`Elemento non trovato: ${selector}`);
        return el;
    }
    function random(min, max) {
        return Math.random() * (max - min) + min;
    }
    /* ========================================================================
       1. SCROLL REVEAL — i messaggi che appaiono scorrendo
       ------------------------------------------------------------------------
       IDEA
       Invece di ascoltare l'evento "scroll" e calcolare a mano la posizione di
       ogni elemento (costoso: avviene decine di volte al secondo), usiamo
       l'IntersectionObserver: un'API del browser che ci AVVISA lei quando un
       elemento entra o esce dallo schermo (il "viewport").
  
       FLUSSO
         a) Il CSS nasconde ogni ".reveal" (opacity 0, spostato, sfocato).
         b) Creiamo un observer e gli diciamo di "osservare" ogni ".reveal".
         c) Quando un elemento entra abbastanza nello schermo, il browser
            chiama la nostra funzione (callback) con una lista di "entries".
         d) Noi aggiungiamo la classe "is-visible" → il CSS, grazie alla
            "transition", anima l'elemento fino alla posizione finale.
         e) Smettiamo di osservarlo (unobserve): l'animazione avviene una
            sola volta e non si ripete se si torna su.
       ======================================================================== */
    function initScrollReveal() {
        // (a) Questa classe "attiva" lo stato nascosto definito nel CSS (".js .reveal").
        //     La aggiungiamo da qui, così senza JavaScript il testo resta visibile.
        document.documentElement.classList.add("js");
        const elements = document.querySelectorAll(".reveal");
        // Browser molto vecchi senza IntersectionObserver: mostriamo tutto subito.
        if (!("IntersectionObserver" in window)) {
            elements.forEach((el) => el.classList.add("is-visible"));
            return;
        }
        // (c) La callback riceve un array di "entries": una per ogni elemento
        //     osservato il cui stato di visibilità è appena cambiato.
        const onIntersect = (entries, observer) => {
            entries.forEach((entry) => {
                // isIntersecting = true quando l'elemento ha superato la soglia (threshold)
                if (!entry.isIntersecting)
                    return;
                const el = entry.target;
                // (d) Da qui in poi lavora il CSS: ".js .reveal.is-visible"
                el.classList.add("is-visible");
                // (e) Non serve più osservarlo: risparmiamo lavoro al browser.
                //     💡 Se volessi che i messaggi si nascondano e riappaiano ogni volta,
                //     togli questa riga e, nel ramo "else", rimuovi "is-visible".
                observer.unobserve(el);
            });
        };
        // (b) Creazione dell'observer con le sue opzioni:
        const observer = new IntersectionObserver(onIntersect, {
            // root: null (predefinito) → osserva rispetto al viewport del browser.
            // threshold: quale porzione dell'elemento deve essere visibile perché
            // scatti la callback. 0.35 = il 35%. Con 0 scatterebbe al primo pixel.
            threshold: 0.35,
            // rootMargin: "restringe" o "allarga" l'area considerata visibile,
            // come un margine CSS (top right bottom left). Con -10% in basso
            // l'elemento deve salire un po' sopra il fondo dello schermo prima di
            // apparire: l'utente lo vede comparire, non lo trova già comparso.
            rootMargin: "0px 0px -10% 0px",
        });
        elements.forEach((el) => {
            // Se un elemento ha l'attributo data-reveal-delay="300" ne ritardiamo
            // l'ingresso di 300ms tramite la variabile CSS --reveal-delay.
            const delay = el.dataset.revealDelay;
            if (delay)
                el.style.setProperty("--reveal-delay", `${delay}ms`);
            observer.observe(el);
        });
    }
    /* ========================================================================
       2. BARRA DI AVANZAMENTO + nascondi l'indicatore "Scorri"
       ------------------------------------------------------------------------
       Qui usiamo davvero l'evento "scroll", ma lo "addomestichiamo" con
       requestAnimationFrame: anche se l'evento scatta molte volte, aggiorniamo
       la barra al massimo una volta per fotogramma (≈60 volte al secondo).
       ======================================================================== */
    function initScrollProgress() {
        const bar = $(".scroll-progress__bar");
        let ticking = false;
        const update = () => {
            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
            bar.style.transform = `scaleX(${Math.min(Math.max(progress, 0), 1)})`;
            document.body.classList.toggle("has-scrolled", window.scrollY > 40);
            ticking = false;
        };
        window.addEventListener("scroll", () => {
            if (ticking)
                return;
            ticking = true;
            requestAnimationFrame(update);
        }, 
        // passive: promettiamo al browser di non chiamare preventDefault(),
        // così può far scorrere la pagina senza aspettare il nostro codice.
        { passive: true });
        update();
    }
    /* ========================================================================
       3. CUORI FLUTTUANTI nella prima schermata
       ======================================================================== */
    function initFloatingHearts() {
        if (reducedMotion)
            return;
        const container = $(".hero__hearts");
        for (let i = 0; i < CONFIG.floatingHearts; i++) {
            const heart = document.createElement("span");
            heart.className = "floating-heart";
            heart.textContent = "♥";
            heart.style.left = `${random(2, 98)}%`;
            heart.style.fontSize = `${random(0.6, 1.8)}rem`;
            heart.style.animationDuration = `${random(14, 28)}s`;
            // ritardo negativo: l'animazione parte "a metà", così i cuori sono già
            // sparsi sullo schermo invece di partire tutti dal basso insieme
            heart.style.animationDelay = `${-random(0, 28)}s`;
            heart.style.setProperty("--heart-opacity", random(0.55, 0.95).toFixed(2));
            // colore pastello casuale (le variabili sono definite in style.css)
            heart.style.setProperty("--heart-color", PASTELS[i % PASTELS.length]);
            container.appendChild(heart);
        }
    }
    /* ========================================================================
       4. LA DOMANDA: bottone "No" che scappa e bottone "Sì"
       ======================================================================== */
    function initQuestion() {
        const question = $("#question");
        const btnYes = $("#btn-yes");
        const btnNo = $("#btn-no");
        const tickets = $("#tickets");
        let noClicks = 0;
        /** Due rettangoli si sovrappongono? (con un margine di sicurezza) */
        const overlaps = (a, x, y, w, h, pad = 24) => x < a.right + pad && x + w > a.left - pad && y < a.bottom + pad && y + h > a.top - pad;
        /** Calcola una posizione casuale nello schermo lontana dal "Sì" e dalla posizione attuale */
        const randomPosition = () => {
            const { width, height } = btnNo.getBoundingClientRect();
            const current = btnNo.getBoundingClientRect();
            const yesRect = btnYes.getBoundingClientRect();
            const m = CONFIG.noEdgeMargin;
            const maxX = Math.max(m, window.innerWidth - width - m);
            const maxY = Math.max(m, window.innerHeight - height - m);
            let best = { x: random(m, maxX), y: random(m, maxY) };
            // Proviamo qualche posizione finché non ne troviamo una "buona":
            // non sopra il "Sì" e abbastanza lontana da dove si trova ora.
            for (let i = 0; i < 30; i++) {
                const x = random(m, maxX);
                const y = random(m, maxY);
                const farEnough = Math.hypot(x - current.left, y - current.top) > Math.min(window.innerWidth, window.innerHeight) * 0.3;
                if (!overlaps(yesRect, x, y, width, height) && farEnough) {
                    best = { x, y };
                    break;
                }
            }
            return best;
        };
        const moveNo = () => {
            if (!btnNo.classList.contains("is-runaway")) {
                // Primo spostamento: il bottone passa a position: fixed.
                // Prima lo "fissiamo" esattamente dov'è ora, così la transition
                // parte dalla posizione originale invece di saltare.
                const start = btnNo.getBoundingClientRect();
                // Lo spostiamo direttamente dentro <body>: se un antenato ha transform,
                // filter o will-change (come il box ".reveal"), "fixed" verrebbe
                // calcolato rispetto a quell'antenato invece che allo schermo.
                document.body.appendChild(btnNo);
                btnNo.style.left = `${start.left}px`;
                btnNo.style.top = `${start.top}px`;
                btnNo.classList.add("is-runaway");
                // Lettura forzata del layout: obbliga il browser ad applicare la
                // posizione di partenza prima di impostare quella d'arrivo.
                void btnNo.offsetWidth;
            }
            const { x, y } = randomPosition();
            btnNo.style.left = `${x}px`;
            btnNo.style.top = `${y}px`;
        };
        const removeNo = () => {
            btnNo.classList.add("is-gone");
            btnNo.disabled = true;
            btnNo.addEventListener("transitionend", () => btnNo.remove(), { once: true });
            // sicurezza nel caso transitionend non arrivi (es. animazioni disattivate)
            window.setTimeout(() => btnNo.remove(), 600);
            btnYes.focus({ preventScroll: true });
        };
        btnNo.addEventListener("click", (event) => {
            event.preventDefault(); // il "No" non invia mai una risposta
            noClicks++;
            if (noClicks > CONFIG.noMaxMoves)
                removeNo();
            else
                moveNo();
        });
        // Se si ruota il telefono o si ridimensiona la finestra,
        // riportiamo il "No" dentro lo schermo.
        window.addEventListener("resize", () => {
            if (!btnNo.isConnected || !btnNo.classList.contains("is-runaway"))
                return;
            const { width, height } = btnNo.getBoundingClientRect();
            const m = CONFIG.noEdgeMargin;
            const x = Math.min(parseFloat(btnNo.style.left), window.innerWidth - width - m);
            const y = Math.min(parseFloat(btnNo.style.top), window.innerHeight - height - m);
            btnNo.style.left = `${Math.max(m, x)}px`;
            btnNo.style.top = `${Math.max(m, y)}px`;
        });
        btnYes.addEventListener("click", () => {
            btnYes.disabled = true;
            const yesRect = btnYes.getBoundingClientRect();
            heartBurst(yesRect.left + yesRect.width / 2, yesRect.top + yesRect.height / 2);
            // Se il "No" stava girando per lo schermo lo facciamo sparire
            if (btnNo.isConnected)
                removeNo();
            question.classList.add("is-leaving");
            const showTickets = () => {
                question.hidden = true;
                tickets.hidden = false;
                tickets.classList.add("is-arriving");
                tickets.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
            };
            if (reducedMotion)
                showTickets();
            else
                window.setTimeout(showTickets, 600);
        });
    }
    /* ========================================================================
       5. ESPLOSIONE DI CUORI
       ======================================================================== */
    function heartBurst(x, y) {
        if (reducedMotion)
            return;
        const colors = PASTELS;
        for (let i = 0; i < CONFIG.burstHearts; i++) {
            const heart = document.createElement("span");
            heart.className = "burst-heart";
            heart.textContent = "♥";
            heart.setAttribute("aria-hidden", "true");
            // direzione casuale (angolo) e distanza casuale → coordinate di arrivo
            const angle = random(0, Math.PI * 2);
            const distance = random(80, Math.min(window.innerWidth, 520) * 0.6);
            heart.style.left = `${x}px`;
            heart.style.top = `${y}px`;
            heart.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
            heart.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
            heart.style.setProperty("--rot", `${random(-60, 60)}deg`);
            heart.style.setProperty("--size", `${random(0.8, 2)}rem`);
            heart.style.setProperty("--color", colors[i % colors.length]);
            heart.addEventListener("animationend", () => heart.remove(), { once: true });
            document.body.appendChild(heart);
        }
    }
    /* ========================================================================
       6. IMMAGINE DEL BIGLIETTO: segnaposto se il file manca
       ======================================================================== */
    function initTicketImage() {
        const figure = $("#ticket-photo");
        const img = $("#ticket-img");
        const markEmpty = () => figure.classList.add("is-empty");
        // L'immagine potrebbe aver già finito di caricare (o fallito) prima che
        // questo script venga eseguito: controlliamo subito il suo stato...
        if (img.complete && img.naturalWidth === 0)
            markEmpty();
        // ...e ascoltiamo comunque l'errore nel caso arrivi dopo.
        img.addEventListener("error", markEmpty);
        img.addEventListener("load", () => figure.classList.remove("is-empty"));
    }
    /* ------------------------------------------------------------------------
       AVVIO
       Lo script è caricato con "defer", quindi l'HTML è già pronto.
       ------------------------------------------------------------------------ */
    initScrollReveal();
    initScrollProgress();
    initFloatingHearts();
    initQuestion();
    initTicketImage();
})();
