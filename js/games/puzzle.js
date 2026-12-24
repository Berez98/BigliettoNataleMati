export const LATO = 3;
export const IMMAGINE_PUZZLE = "assets/puzzle-tazza.png";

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
  let posizioni = mescolaTessere();
  let selezionata = null;
  let finito = false;
  const timer = [];

  const cornice = document.createElement("div");
  cornice.className = "puzzle";
  const anteprimaBox = document.createElement("figure");
  anteprimaBox.className = "anteprima-box";
  const anteprima = document.createElement("img");
  anteprima.className = "anteprima";
  anteprima.src = IMMAGINE_PUZZLE;
  anteprima.alt = "Anteprima del disegno completo";
  anteprima.decoding = "async";
  const didascalia = document.createElement("figcaption");
  didascalia.className = "anteprima-didascalia";
  didascalia.textContent = "Modello";
  anteprimaBox.append(anteprima, didascalia);
  const tavoliere = document.createElement("div");
  tavoliere.className = "tavoliere";
  const esito = document.createElement("p");
  esito.className = "esito visually-hidden";
  esito.setAttribute("aria-live", "polite");

  const tessere = [];
  for (let posizione = 0; posizione < LATO * LATO; posizione++) {
    const bottone = document.createElement("button");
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

  function gestisceClick(evento) {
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
    posizioni = scambia(posizioni, selezionata, posizione);
    selezionata = null;
    ridisegna();
    if (risolto(posizioni)) {
      finito = true;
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

  tavoliere.addEventListener("click", gestisceClick);
  ridisegna();

  return {
    destroy() {
      tavoliere.removeEventListener("click", gestisceClick);
      timer.forEach(clearTimeout);
      contenitore.innerHTML = "";
    }
  };
}
