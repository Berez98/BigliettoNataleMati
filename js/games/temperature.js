export const MIN = 50;
export const MAX = 100;
export const VELOCITA = (MAX - MIN) / 2500;

export const TE = [
  { nome: "Tè Verde", min: 75, max: 80 },
  { nome: "Tè Oolong", min: 85, max: 90 },
  { nome: "Tè Nero Natalizio", min: 95, max: 100 }
];

export function giudica(temperatura, t) {
  if (temperatura < t.min) return "troppo-basso";
  if (temperatura > t.max) return "troppo-alto";
  return "corretto";
}

export function turnoFinale(turno) {
  return turno === TE.length - 1;
}

export function temperaturaA(ms, velocita = VELOCITA) {
  const percorso = (ms * velocita) % (2 * (MAX - MIN));
  return percorso <= MAX - MIN ? MIN + percorso : MAX - (percorso - (MAX - MIN));
}

export function crea(contenitore, { onWin }) {
  const ALT_TUBO = 15;
  const BASE_TUBO = 285;
  const yDi = (t) => BASE_TUBO - ((t - MIN) / (MAX - MIN)) * (BASE_TUBO - ALT_TUBO);

  let turno = 0;
  let temperatura = MIN;
  let inMovimento = true;
  let finito = false;
  let raf = null;
  let istante = null;
  let origine = null;
  let sospesoDa = null;
  let ripartenzaDa = null;
  const timer = [];

  const NS = "http://www.w3.org/2000/svg";
  const el = (nome, attributi = {}) => {
    const e = document.createElementNS(NS, nome);
    for (const [k, v] of Object.entries(attributi)) e.setAttribute(k, String(v));
    return e;
  };

  const turnoEl = document.createElement("p");
  turnoEl.className = "turno";
  turnoEl.setAttribute("aria-live", "polite");

  const areaFermo = document.createElement("button");
  areaFermo.type = "button";
  areaFermo.className = "area-fermo";
  const fermaEtichetta = document.createElement("span");
  fermaEtichetta.className = "ferma";
  fermaEtichetta.textContent = "Ferma!";

  const svg = el("svg", { class: "termometro", viewBox: "0 0 120 330", "aria-hidden": "true" });
  const tubo = el("rect", {
    x: 48,
    y: ALT_TUBO - 10,
    width: 24,
    height: BASE_TUBO - ALT_TUBO + 40,
    rx: 12,
    fill: "#F3E7CB",
    stroke: "#7B1E26",
    "stroke-width": 3
  });
  const mercurio = el("rect", { x: 54, width: 12, rx: 6, fill: "#7B1E26" });
  const pallina = el("circle", { cx: 60, cy: 300, r: 26, fill: "#7B1E26" });
  const banda = el("rect", { x: 44, width: 32, fill: "#D4AF37", opacity: 0.55, rx: 2 });
  const scala = el("g", { "font-size": "11", fill: "#33201D" });
  for (let t = MIN; t <= MAX; t += 10) {
    const y = yDi(t);
    scala.append(el("line", { x1: 76, y1: y, x2: 88, y2: y, stroke: "#7B1E26", "stroke-width": 2 }));
    const etichetta = el("text", { x: 92, y: y + 4 });
    etichetta.textContent = String(t);
    scala.append(etichetta);
  }
  const cursore = el("g");
  cursore.append(
    el("line", { x1: 40, y1: 0, x2: 80, y2: 0, stroke: "#D4AF37", "stroke-width": 4, "stroke-linecap": "round" }),
    el("path", { d: "M40 0 L28 -7 L28 7 Z", fill: "#D4AF37" })
  );
  const lettura = el("text", { x: 38, y: 4, "text-anchor": "end", "font-size": 14, "font-weight": "bold", fill: "#7B1E26" });
  cursore.append(lettura);
  svg.append(tubo, banda, mercurio, pallina, scala, cursore);
  areaFermo.append(svg, fermaEtichetta);

  const esito = document.createElement("p");
  esito.className = "esito";
  esito.setAttribute("aria-live", "polite");

  contenitore.append(turnoEl, areaFermo, esito);

  function aggiornaBanda() {
    const t = TE[turno];
    const alto = yDi(t.max);
    const basso = yDi(t.min);
    banda.setAttribute("y", String(alto));
    banda.setAttribute("height", String(basso - alto));
  }

  function aggiornaTurno() {
    turnoEl.textContent = `Tè ${turno + 1} di ${TE.length}: ${TE[turno].nome}`;
  }

  function disegna() {
    const y = yDi(temperatura);
    cursore.setAttribute("transform", `translate(0 ${y})`);
    lettura.textContent = `${Math.round(temperatura)}°`;
    mercurio.setAttribute("y", String(y));
    mercurio.setAttribute("height", String(300 - y));
    areaFermo.dataset.temp = String(Math.round(temperatura * 10) / 10);
  }

  const ciclo = (adesso) => {
    istante = adesso;
    if (origine === null) origine = adesso;
    if (sospesoDa !== null) {
      origine += adesso - sospesoDa;
      sospesoDa = null;
    }
    if (inMovimento) temperatura = temperaturaA(adesso - origine);
    disegna();
    raf = requestAnimationFrame(ciclo);
  };

  function gestisceVisibilita() {
    if (document.hidden && sospesoDa === null && istante !== null) sospesoDa = istante;
  }

  function riparti() {
    origine = null;
    sospesoDa = null;
    inMovimento = true;
  }

  function ferma(al) {
    if (!inMovimento || finito) return;
    const momento = typeof al === "number" && Number.isFinite(al) && al > 0 ? al : istante;
    if (origine === null || momento === null || momento < origine) return;
    if (ripartenzaDa !== null && momento - ripartenzaDa < 400) return;
    inMovimento = false;
    temperatura = temperaturaA(momento - origine);
    disegna();
    const t = TE[turno];
    const verdetto = giudica(temperatura, t);
    if (verdetto === "corretto") {
      ripartenzaDa = null;
      esito.textContent = `Perfetto! ${Math.round(temperatura)} gradi per il ${t.nome.toLowerCase()}`;
      timer.push(
        setTimeout(() => {
          if (turnoFinale(turno)) {
            finito = true;
            esito.textContent = "Tre tè alla temperatura perfetta!";
            timer.push(setTimeout(() => onWin(), 700));
          } else {
            turno += 1;
            esito.textContent = "";
            aggiornaTurno();
            aggiornaBanda();
            riparti();
          }
        }, 900)
      );
    } else {
      esito.textContent = verdetto === "troppo-basso" ? "Troppo freddo!" : "Troppo caldo, bruci le foglie!";
      riparti();
      ripartenzaDa = momento;
    }
  }

  const gestiscePointerdown = (evento) => ferma(evento.timeStamp);
  const gestisceClick = (evento) => {
    if (evento.detail > 0) return;
    ferma(evento.timeStamp);
  };
  areaFermo.addEventListener("pointerdown", gestiscePointerdown);
  areaFermo.addEventListener("click", gestisceClick);
  document.addEventListener("visibilitychange", gestisceVisibilita);

  aggiornaTurno();
  aggiornaBanda();
  disegna();
  raf = requestAnimationFrame(ciclo);

  return {
    destroy() {
      if (raf !== null) cancelAnimationFrame(raf);
      timer.forEach(clearTimeout);
      areaFermo.removeEventListener("pointerdown", gestiscePointerdown);
      areaFermo.removeEventListener("click", gestisceClick);
      document.removeEventListener("visibilitychange", gestisceVisibilita);
      contenitore.innerHTML = "";
    }
  };
}
