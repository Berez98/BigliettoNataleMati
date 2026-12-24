export const SIMBOLI = ["foglia-verde", "bustina", "cannella", "agrume", "vapore", "camomilla"];

export const NOMI = {
  "foglia-verde": "Foglia verde",
  bustina: "Bustina",
  cannella: "Cannella",
  agrume: "Agrume",
  vapore: "Vapore",
  camomilla: "Fiore di camomilla"
};

export const IMMAGINI = Object.fromEntries(
  SIMBOLI.map((simbolo) => [simbolo, `assets/memory/${simbolo}.png`])
);

export function mescola(elementi, rnd = Math.random) {
  const risultato = [...elementi];
  for (let i = risultato.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [risultato[i], risultato[j]] = [risultato[j], risultato[i]];
  }
  return risultato;
}

export function creaMazzo(rnd = Math.random) {
  const carte = [...SIMBOLI, ...SIMBOLI].map((simbolo, id) => ({ id, simbolo, stato: "coperta" }));
  return mescola(carte, rnd);
}

export function creaPartita(mazzo = creaMazzo()) {
  const carte = mazzo.map((c) => ({ ...c }));
  let prima = null;
  let bloccato = false;
  let coppie = 0;

  return {
    carte,
    isBloccato: () => bloccato,
    mossa(indice) {
      const carta = carte[indice];
      if (bloccato || !carta || carta.stato !== "coperta") return { esito: "ignorata" };
      carta.stato = "scoperta";
      if (prima === null) {
        prima = indice;
        return { esito: "scoperta" };
      }
      const altra = prima;
      prima = null;
      if (carte[altra].simbolo === carta.simbolo) {
        carte[altra].stato = "trovata";
        carta.stato = "trovata";
        coppie += 1;
        return { esito: coppie === SIMBOLI.length ? "vittoria" : "coppia", prima: altra, seconda: indice };
      }
      bloccato = true;
      return { esito: "errore", prima: altra, seconda: indice };
    },
    ricopri() {
      for (const carta of carte) {
        if (carta.stato === "scoperta") carta.stato = "coperta";
      }
      prima = null;
      bloccato = false;
    }
  };
}

export function crea(contenitore, { onWin }) {
  if (typeof Image !== "undefined") {
    for (const src of Object.values(IMMAGINI)) {
      const img = new Image();
      img.src = src;
    }
  }
  const partita = creaPartita();
  const totale = partita.carte.length;
  const lista = document.createElement("ul");
  lista.className = "carte";
  const bottoni = partita.carte.map((carta, i) => {
    const voce = document.createElement("li");
    const bottone = document.createElement("button");
    bottone.type = "button";
    bottone.className = "carta";
    bottone.dataset.indice = String(i);
    bottone.dataset.simbolo = carta.simbolo;
    const interno = document.createElement("span");
    interno.className = "carta-interno";
    interno.setAttribute("aria-hidden", "true");
    const retro = document.createElement("span");
    retro.className = "carta-faccia carta-retro";
    retro.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#foglia"/></svg>';
    const fronte = document.createElement("span");
    fronte.className = "carta-faccia carta-fronte";
    fronte.innerHTML =
      `<span class="carta-cornice"><img class="carta-img" src="${IMMAGINI[carta.simbolo]}" alt="" decoding="async"></span>` +
      `<span class="carta-etichetta">${NOMI[carta.simbolo]}</span>`;
    interno.append(retro, fronte);
    bottone.append(interno);
    voce.append(bottone);
    lista.append(voce);
    aggiornaCarta(bottone);
    return bottone;
  });
  const esito = document.createElement("p");
  esito.className = "esito visually-hidden";
  esito.setAttribute("aria-live", "polite");
  contenitore.append(lista, esito);

  const timer = [];

  function aggiornaCarta(bottone) {
    const indice = Number(bottone.dataset.indice);
    const carta = partita.carte[indice];
    bottone.classList.toggle("scoperta", carta.stato === "scoperta");
    bottone.classList.toggle("trovata", carta.stato === "trovata");
    bottone.disabled = carta.stato === "trovata";
    const nome = NOMI[carta.simbolo];
    const stato =
      carta.stato === "coperta"
        ? ", coperta"
        : carta.stato === "trovata"
          ? ", coppia trovata"
          : "";
    bottone.setAttribute("aria-label", `Carta ${indice + 1} di ${totale}: ${nome}${stato}`);
  }

  function gestisceClick(evento) {
    const bottone = evento.target.closest("button.carta");
    if (!bottone || !lista.contains(bottone)) return;
    const indice = Number(bottone.dataset.indice);
    const risultato = partita.mossa(indice);
    if (risultato.esito === "ignorata") return;
    aggiornaCarta(bottone);
    if (risultato.esito === "scoperta") return;
    const prima = bottoni[risultato.prima];
    const seconda = bottoni[risultato.seconda];
    if (risultato.esito === "coppia") {
      aggiornaCarta(prima);
      esito.textContent = `Coppia trovata: ${NOMI[partita.carte[risultato.seconda].simbolo]}`;
    } else if (risultato.esito === "errore") {
      esito.textContent = "Non è una coppia";
      timer.push(
        setTimeout(() => {
          partita.ricopri();
          aggiornaCarta(prima);
          aggiornaCarta(seconda);
          esito.textContent = "";
        }, 800)
      );
    } else if (risultato.esito === "vittoria") {
      aggiornaCarta(prima);
      esito.textContent = "Tutte le coppie trovate!";
      timer.push(setTimeout(() => onWin(), 600));
    }
  }

  lista.addEventListener("click", gestisceClick);

  return {
    destroy() {
      lista.removeEventListener("click", gestisceClick);
      timer.forEach(clearTimeout);
      contenitore.innerHTML = "";
    }
  };
}
