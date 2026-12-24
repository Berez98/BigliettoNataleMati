import { crea as creaMemory } from "./games/memory.js";
import { crea as creaPuzzle } from "./games/puzzle.js";
import { crea as creaTemperatura } from "./games/temperature.js";

export const CHIAVE_PROGRESSO = "biglietto-natale.percorso";

export function leggiProgresso(storage) {
  try {
    const grezzo = storage.getItem(CHIAVE_PROGRESSO);
    if (typeof grezzo !== "string") return null;
    return JSON.parse(grezzo);
  } catch {
    return null;
  }
}

export function salvaProgresso(storage, passo) {
  try {
    storage.setItem(CHIAVE_PROGRESSO, JSON.stringify({ versione: 1, passo }));
    return true;
  } catch {
    return false;
  }
}

export function cancellaProgresso(storage) {
  try {
    storage.removeItem(CHIAVE_PROGRESSO);
    return true;
  } catch {
    return false;
  }
}

export function passoDaRiprendere(stato, lunghezza) {
  if (!stato || stato.versione !== 1) return 0;
  const passo = stato.passo;
  if (!Number.isInteger(passo) || passo < 1 || passo > lunghezza - 1) return 0;
  return passo;
}

export function creaSequenza() {
  return [
    { tipo: "intro" },
    { tipo: "gioco", gioco: 0 },
    { tipo: "indizio", indizio: 0 },
    { tipo: "gioco", gioco: 1 },
    { tipo: "indizio", indizio: 1 },
    { tipo: "gioco", gioco: 2 },
    { tipo: "indizio", indizio: 2 },
    { tipo: "finale" }
  ];
}

export function passoSuccessivo(sequenza, indice) {
  return indice + 1 < sequenza.length ? indice + 1 : null;
}

const GIOCHI = [
  {
    titolo: "Memory degli Aromi",
    istruzioni: "Trova le 6 coppie di aromi toccando due carte alla volta.",
    crea: creaMemory
  },
  {
    titolo: "Puzzle della Tazza",
    istruzioni: "Rimetti in ordine le 9 tessere: trascina una tessera su un'altra o toccane due per scambiarle.",
    crea: creaPuzzle
  },
  {
    titolo: "Sfida della Temperatura",
    istruzioni: "Ogni tè ha la sua temperatura: tocca per fermare il cursore nella zona evidenziata.",
    crea: creaTemperatura
  }
];

function storagePredefinito() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function avviaPercorso(config, effetti, { storage } = {}) {
  const sequenza = creaSequenza();
  const memoria = storage || storagePredefinito();
  const ripreso = passoDaRiprendere(leggiProgresso(memoria), sequenza.length);
  const schermate = {
    intro: document.getElementById("schermata-intro"),
    gioco: document.getElementById("schermata-gioco"),
    indizio: document.getElementById("schermata-indizio"),
    finale: document.getElementById("schermata-finale")
  };
  const contenitoreGioco = document.getElementById("contenitore-gioco");
  const titoloGioco = document.getElementById("gioco-titolo");
  const istruzioniGioco = document.getElementById("gioco-istruzioni");
  const listaIndizi = document.getElementById("lista-indizi");
  const btnInizia = document.getElementById("btn-inizia");
  const btnProsegui = document.getElementById("btn-prosegui");
  const progresso = document.getElementById("progresso");
  const foglie = progresso ? [...progresso.querySelectorAll(".foglia")] : [];
  const btnRigioca = document.getElementById("btn-rigioca");

  let indice = ripreso;
  let giochiCompletati = sequenza.slice(0, ripreso).filter((passo) => passo.tipo === "gioco").length;
  let giocoAttivo = null;
  let vittoriaRilevata = false;
  const timer = [];

  function mostra(id) {
    for (const [nome, sezione] of Object.entries(schermate)) {
      sezione.hidden = nome !== id;
    }
    window.scrollTo(0, 0);
  }

  function aggiornaProgresso() {
    foglie.forEach((foglia, i) => foglia.classList.toggle("accesa", i < giochiCompletati));
    progresso.setAttribute("aria-label", `Progresso: ${giochiCompletati} giochi completati su 3`);
  }

  function smontaGioco() {
    if (giocoAttivo) {
      giocoAttivo.destroy();
      giocoAttivo = null;
    }
    contenitoreGioco.innerHTML = "";
  }

  function renderIndizi(k) {
    listaIndizi.innerHTML = "";
    for (let i = 0; i <= k; i++) {
      const voce = document.createElement("li");
      voce.className = "indizio" + (i === k ? " nuovo" : "");
      const etichetta = document.createElement("span");
      etichetta.className = "etichetta";
      etichetta.textContent = config.clues[i].label || `Indizio ${i + 1}`;
      const testo = document.createElement("p");
      testo.textContent = config.clues[i].text;
      voce.append(etichetta, testo);
      listaIndizi.append(voce);
    }
  }

  function onVittoriaGioco() {
    if (vittoriaRilevata) return;
    vittoriaRilevata = true;
    giochiCompletati += 1;
    aggiornaProgresso();
    const prossimo = passoSuccessivo(sequenza, indice);
    if (prossimo === null) {
      vittoriaRilevata = false;
      return;
    }
    indice = prossimo;
    salvaProgresso(memoria, indice);
    timer.push(
      setTimeout(() => {
        vittoriaRilevata = false;
        avanza();
      }, 800)
    );
  }

  function avanza(ripristino = false) {
    const passo = sequenza[indice];
    smontaGioco();
    if (passo.tipo === "intro") {
      mostra("intro");
    } else if (passo.tipo === "gioco") {
      const def = GIOCHI[passo.gioco];
      titoloGioco.textContent = def.titolo;
      istruzioniGioco.textContent = def.istruzioni;
      giocoAttivo = def.crea(contenitoreGioco, { onWin: onVittoriaGioco });
      mostra("gioco");
    } else if (passo.tipo === "indizio") {
      renderIndizi(passo.indizio);
      btnProsegui.textContent = passo.indizio === config.clues.length - 1 ? "Apri il biglietto" : "Continua";
      mostra("indizio");
    } else {
      mostra("finale");
      if (effetti && !ripristino) effetti.burst();
    }
  }

  const gestisceInizia = () => {
    const prossimo = passoSuccessivo(sequenza, indice);
    if (prossimo === null) return;
    indice = prossimo;
    salvaProgresso(memoria, indice);
    avanza();
  };
  const gestisceProsegui = gestisceInizia;

  const gestisceRigioca = () => {
    cancellaProgresso(memoria);
    indice = 0;
    giochiCompletati = 0;
    aggiornaProgresso();
    avanza();
  };

  btnInizia.addEventListener("click", gestisceInizia);
  btnProsegui.addEventListener("click", gestisceProsegui);
  btnRigioca.addEventListener("click", gestisceRigioca);

  aggiornaProgresso();
  avanza(true);

  return {
    destroy() {
      timer.forEach(clearTimeout);
      smontaGioco();
      btnInizia.removeEventListener("click", gestisceInizia);
      btnProsegui.removeEventListener("click", gestisceProsegui);
      btnRigioca.removeEventListener("click", gestisceRigioca);
    }
  };
}
