export const LATO = 3;
export const IMMAGINE_PUZZLE = "assets/puzzle-tazza.png";
export const SOGLIA_TRASCINAMENTO = 8;

export function superaSogliaTrascinamento(dx, dy, soglia = SOGLIA_TRASCINAMENTO) {
  return Math.hypot(dx, dy) >= soglia;
}

export function indiceTesseraNelPunto(rettangoli, x, y) {
  for (let i = 0; i < rettangoli.length; i++) {
    const r = rettangoli[i];
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      return i;
    }
  }
  return -1;
}

export function sattolo(n, rnd = Math.random) {
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * i);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

export function mescolaTessere(n = LATO * LATO, rnd = Math.random) {
  return sattolo(n, rnd);
}

export function scambia(posizioni, a, b) {
  const nuovo = [...posizioni];
  [nuovo[a], nuovo[b]] = [nuovo[b], nuovo[a]];
  return nuovo;
}

export function risolto(posizioni) {
  return posizioni.every((pezzo, posizione) => pezzo === posizione);
}

export function crea(contenitore, { onWin }) {
  if (typeof Image !== "undefined") {
    const img = new Image();
    img.src = IMMAGINE_PUZZLE;
  }
  const doc = contenitore.ownerDocument || document;
  const win = doc.defaultView || window;
  let posizioni = mescolaTessere();
  let selezionata = null;
  let finito = false;
  let trascinamento = null;
  let ignoraProssimoClick = false;
  let timerIgnoraClick = null;
  const timer = [];

  const cornice = doc.createElement("div");
  cornice.className = "puzzle";
  const anteprimaBox = doc.createElement("figure");
  anteprimaBox.className = "anteprima-box";
  const anteprima = doc.createElement("img");
  anteprima.className = "anteprima";
  anteprima.src = IMMAGINE_PUZZLE;
  anteprima.alt = "Anteprima del disegno completo";
  anteprima.decoding = "async";
  const didascalia = doc.createElement("figcaption");
  didascalia.className = "anteprima-didascalia";
  didascalia.textContent = "Modello";
  anteprimaBox.append(anteprima, didascalia);
  const tavoliere = doc.createElement("div");
  tavoliere.className = "tavoliere";
  const esito = doc.createElement("p");
  esito.className = "esito visually-hidden";
  esito.setAttribute("aria-live", "polite");

  const tessere = [];
  for (let posizione = 0; posizione < LATO * LATO; posizione++) {
    const bottone = doc.createElement("button");
    bottone.type = "button";
    bottone.className = "tessera";
    bottone.dataset.pos = String(posizione);
    const riga = Math.floor(posizione / LATO) + 1;
    const colonna = (posizione % LATO) + 1;
    bottone.setAttribute("aria-label", `Tessera, riga ${riga}, colonna ${colonna}`);
    tessere.push(bottone);
    tavoliere.append(bottone);
  }
  cornice.append(anteprimaBox, tavoliere);
  contenitore.append(cornice, esito);

  function applica(bottone) {
    const posizione = Number(bottone.dataset.pos);
    const pezzo = posizioni[posizione];
    bottone.dataset.pezzo = String(pezzo);
    bottone.style.backgroundPosition = `${(pezzo % LATO) * 50}% ${Math.floor(pezzo / LATO) * 50}%`;
    bottone.classList.toggle("selezionata", selezionata === posizione);
    bottone.setAttribute("aria-pressed", selezionata === posizione ? "true" : "false");
  }

  function ridisegna() {
    tessere.forEach(applica);
  }

  function annullaTrascinamento() {
    if (!trascinamento) return;
    win.removeEventListener("pointermove", gestiscePointerMove);
    win.removeEventListener("pointerup", gestiscePointerUp);
    win.removeEventListener("pointercancel", gestiscePointerCancel);
    win.removeEventListener("blur", gestiscePointerCancel);
    tavoliere.classList.remove("trascinamento");
    doc.body.classList.remove("puzzle-trascinamento");
    tessere[trascinamento.origine].classList.remove("trascinata");
    if (trascinamento.bersaglio !== null) {
      tessere[trascinamento.bersaglio].classList.remove("bersaglio-drop");
    }
    if (trascinamento.ghost) {
      trascinamento.ghost.remove();
    }
    trascinamento = null;
  }

  function eseguiScambio(a, b) {
    posizioni = scambia(posizioni, a, b);
    selezionata = null;
    ridisegna();
    if (risolto(posizioni)) {
      finito = true;
      annullaTrascinamento();
      tavoliere.classList.add("risolto");
      anteprima.hidden = true;
      anteprimaBox.hidden = true;
      tessere.forEach((bottone) => {
        bottone.disabled = true;
      });
      esito.textContent = "Puzzle completato!";
      timer.push(setTimeout(() => onWin(), 1200));
    }
  }

  function aggiornaBersaglio(indice) {
    if (!trascinamento) return;
    const nuovo = indice >= 0 && indice !== trascinamento.origine ? indice : null;
    if (nuovo === trascinamento.bersaglio) return;
    if (trascinamento.bersaglio !== null) {
      tessere[trascinamento.bersaglio].classList.remove("bersaglio-drop");
    }
    trascinamento.bersaglio = nuovo;
    if (nuovo !== null) {
      tessere[nuovo].classList.add("bersaglio-drop");
    }
  }

  function posizionaGhost(clientX, clientY) {
    if (!trascinamento || !trascinamento.ghost) return;
    trascinamento.ghost.style.setProperty("--ghost-x", `${clientX - trascinamento.offsetX}px`);
    trascinamento.ghost.style.setProperty("--ghost-y", `${clientY - trascinamento.offsetY}px`);
  }

  function gestiscePointerMove(evento) {
    if (!trascinamento || evento.pointerId !== trascinamento.pointerId) return;
    const dx = evento.clientX - trascinamento.startX;
    const dy = evento.clientY - trascinamento.startY;
    if (!trascinamento.attivo) {
      if (!superaSogliaTrascinamento(dx, dy)) return;
      trascinamento.attivo = true;
      if (selezionata !== null) {
        selezionata = null;
        ridisegna();
      }
      const origineEl = tessere[trascinamento.origine];
      const ghost = doc.createElement("div");
      ghost.className = "tessera-ghost";
      ghost.setAttribute("aria-hidden", "true");
      ghost.style.width = `${trascinamento.rect.width}px`;
      ghost.style.height = `${trascinamento.rect.height}px`;
      ghost.style.backgroundPosition = origineEl.style.backgroundPosition;
      doc.body.append(ghost);
      trascinamento.ghost = ghost;
      origineEl.classList.add("trascinata");
      tavoliere.classList.add("trascinamento");
      doc.body.classList.add("puzzle-trascinamento");
    }
    if (evento.cancelable) evento.preventDefault();
    posizionaGhost(evento.clientX, evento.clientY);
    const indice = indiceTesseraNelPunto(
      tessere.map((t) => t.getBoundingClientRect()),
      evento.clientX,
      evento.clientY
    );
    aggiornaBersaglio(indice);
  }

  function gestiscePointerUp(evento) {
    if (!trascinamento || evento.pointerId !== trascinamento.pointerId) return;
    const eraAttivo = trascinamento.attivo;
    const origine = trascinamento.origine;
    const destinazione = eraAttivo
      ? indiceTesseraNelPunto(
          tessere.map((t) => t.getBoundingClientRect()),
          evento.clientX,
          evento.clientY
        )
      : -1;
    annullaTrascinamento();
    if (!eraAttivo) return;
    ignoraProssimoClick = true;
    if (timerIgnoraClick !== null) clearTimeout(timerIgnoraClick);
    timerIgnoraClick = setTimeout(() => {
      ignoraProssimoClick = false;
      timerIgnoraClick = null;
    }, 0);
    if (destinazione >= 0 && destinazione !== origine) {
      eseguiScambio(origine, destinazione);
    }
  }

  function gestiscePointerCancel(evento) {
    if (evento && evento.type === "pointercancel" && trascinamento && evento.pointerId !== trascinamento.pointerId) {
      return;
    }
    annullaTrascinamento();
  }

  function gestiscePointerDown(evento) {
    if (finito || trascinamento) return;
    if (evento.pointerType === "mouse" && evento.button !== 0) return;
    const bottone = evento.target.closest("button.tessera");
    if (!bottone || !tavoliere.contains(bottone)) return;
    const origine = Number(bottone.dataset.pos);
    const rect = bottone.getBoundingClientRect();
    trascinamento = {
      pointerId: evento.pointerId,
      origine,
      startX: evento.clientX,
      startY: evento.clientY,
      offsetX: evento.clientX - rect.left,
      offsetY: evento.clientY - rect.top,
      rect,
      attivo: false,
      bersaglio: null,
      ghost: null
    };
    win.addEventListener("pointermove", gestiscePointerMove);
    win.addEventListener("pointerup", gestiscePointerUp);
    win.addEventListener("pointercancel", gestiscePointerCancel);
    win.addEventListener("blur", gestiscePointerCancel);
  }

  function gestisceClick(evento) {
    if (ignoraProssimoClick) {
      ignoraProssimoClick = false;
      if (timerIgnoraClick !== null) {
        clearTimeout(timerIgnoraClick);
        timerIgnoraClick = null;
      }
      return;
    }
    if (finito) return;
    const bottone = evento.target.closest("button.tessera");
    if (!bottone || !tavoliere.contains(bottone)) return;
    const posizione = Number(bottone.dataset.pos);
    if (selezionata === null) {
      selezionata = posizione;
      ridisegna();
      return;
    }
    if (selezionata === posizione) {
      selezionata = null;
      ridisegna();
      esito.textContent = "Selezione annullata";
      return;
    }
    eseguiScambio(selezionata, posizione);
  }

  tavoliere.addEventListener("pointerdown", gestiscePointerDown);
  tavoliere.addEventListener("click", gestisceClick);
  ridisegna();

  return {
    destroy() {
      annullaTrascinamento();
      if (timerIgnoraClick !== null) {
        clearTimeout(timerIgnoraClick);
        timerIgnoraClick = null;
      }
      ignoraProssimoClick = false;
      tavoliere.removeEventListener("pointerdown", gestiscePointerDown);
      tavoliere.removeEventListener("click", gestisceClick);
      timer.forEach(clearTimeout);
      contenitore.innerHTML = "";
    }
  };
}
