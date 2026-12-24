export const MIN = 50;
export const MAX = 100;
export const VELOCITA = (MAX - MIN) / 2500;

export const TE = [
  { nome: "Tè Verde", min: 75, max: 80, immagine: "assets/te/te-verde.png" },
  { nome: "Tè Oolong", min: 85, max: 90, immagine: "assets/te/te-oolong.png" },
  { nome: "Tè Nero Natalizio", min: 95, max: 100, immagine: "assets/te/te-nero-natalizio.png" }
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
  if (typeof Image !== "undefined") {
    for (const te of TE) {
      const img = new Image();
      img.src = te.immagine;
    }
  }
  const ALT_TUBO = 24;
  const BASE_TUBO = 212;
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

  const schedaTe = document.createElement("div");
  schedaTe.className = "scheda-te";
  const teImmagine = document.createElement("img");
  teImmagine.className = "te-immagine";
  teImmagine.decoding = "async";
  const teInfo = document.createElement("div");
  teInfo.className = "te-info";
  const turnoEl = document.createElement("p");
  turnoEl.className = "turno";
  turnoEl.setAttribute("aria-live", "polite");
  const teIntervallo = document.createElement("span");
  teIntervallo.className = "te-intervallo";
  teInfo.append(turnoEl, teIntervallo);
  schedaTe.append(teImmagine, teInfo);

  const areaFermo = document.createElement("button");
  areaFermo.type = "button";
  areaFermo.className = "area-fermo";
  const fermaEtichetta = document.createElement("span");
  fermaEtichetta.className = "ferma";
  fermaEtichetta.textContent = "Ferma!";

  const svg = el("svg", { class: "termometro", viewBox: "0 0 164 264", "aria-hidden": "true" });
  const defs = el("defs");
  const gradVetro = el("linearGradient", { id: "termo-vetro", x1: "0%", y1: "0%", x2: "100%", y2: "0%" });
  gradVetro.append(
    el("stop", { offset: "0%", "stop-color": "#EFE0BF" }),
    el("stop", { offset: "38%", "stop-color": "#FFFBF0" }),
    el("stop", { offset: "72%", "stop-color": "#F3E7CB" }),
    el("stop", { offset: "100%", "stop-color": "#DEC9A1" })
  );
  const gradMercurio = el("linearGradient", { id: "termo-mercurio", x1: "0%", y1: "0%", x2: "100%", y2: "0%" });
  gradMercurio.append(
    el("stop", { offset: "0%", "stop-color": "#5C141A" }),
    el("stop", { offset: "38%", "stop-color": "#A32A35" }),
    el("stop", { offset: "100%", "stop-color": "#6E1920" })
  );
  const gradBulbo = el("radialGradient", { id: "termo-bulbo", cx: "36%", cy: "32%", r: "65%" });
  gradBulbo.append(
    el("stop", { offset: "0%", "stop-color": "#B33742" }),
    el("stop", { offset: "55%", "stop-color": "#7B1E26" }),
    el("stop", { offset: "100%", "stop-color": "#4E1016" })
  );
  const gradOro = el("linearGradient", { id: "termo-oro", x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  gradOro.append(
    el("stop", { offset: "0%", "stop-color": "#EBD07A" }),
    el("stop", { offset: "50%", "stop-color": "#D4AF37" }),
    el("stop", { offset: "100%", "stop-color": "#9E7B1C" })
  );
  defs.append(gradVetro, gradMercurio, gradBulbo, gradOro);

  const cx = 82;
  const corniceEsterna = el("rect", {
    x: cx - 18,
    y: ALT_TUBO - 14,
    width: 36,
    height: BASE_TUBO - ALT_TUBO + 42,
    rx: 18,
    fill: "none",
    stroke: "url(#termo-oro)",
    "stroke-width": 2.5
  });
  const tubo = el("rect", {
    x: cx - 14,
    y: ALT_TUBO - 10,
    width: 28,
    height: BASE_TUBO - ALT_TUBO + 34,
    rx: 14,
    fill: "url(#termo-vetro)",
    stroke: "#7B1E26",
    "stroke-width": 2.5
  });
  const bandaContorno = el("rect", {
    x: cx - 22,
    width: 44,
    rx: 4,
    fill: "rgba(212, 175, 55, 0.22)",
    stroke: "#D4AF37",
    "stroke-width": 1.6,
    "stroke-dasharray": "3 2"
  });
  const banda = el("rect", { x: cx - 19, width: 38, fill: "#D4AF37", opacity: 0.62, rx: 3 });
  const mercurio = el("rect", { x: cx - 6.5, width: 13, rx: 6.5, fill: "url(#termo-mercurio)" });
  const riflesso = el("rect", {
    x: cx - 9,
    y: ALT_TUBO - 3,
    width: 3,
    height: BASE_TUBO - ALT_TUBO + 14,
    rx: 1.5,
    fill: "#FFFFFF",
    opacity: 0.42
  });
  const pallinaOro = el("circle", { cx, cy: 234, r: 24.5, fill: "none", stroke: "url(#termo-oro)", "stroke-width": 2.5 });
  const pallina = el("circle", { cx, cy: 234, r: 21, fill: "url(#termo-bulbo)", stroke: "#7B1E26", "stroke-width": 2 });
  const riflessoBulbo = el("ellipse", {
    cx: cx - 7,
    cy: 226,
    rx: 5.5,
    ry: 8,
    fill: "#FFFFFF",
    opacity: 0.28,
    transform: `rotate(-25 ${cx - 7} 226)`
  });

  const scala = el("g", { "font-size": "11", "font-weight": "600", fill: "#33201D" });
  for (let t = MIN; t <= MAX; t += 5) {
    const y = yDi(t);
    const principale = t % 10 === 0;
    scala.append(
      el("line", {
        x1: cx + 18,
        y1: y,
        x2: cx + (principale ? 30 : 24),
        y2: y,
        stroke: principale ? "#7B1E26" : "#9E7B1C",
        "stroke-width": principale ? 2 : 1.2,
        "stroke-linecap": "round"
      })
    );
    if (principale) {
      const etichetta = el("text", { x: cx + 35, y: y + 4 });
      etichetta.textContent = `${t}°`;
      scala.append(etichetta);
    }
  }

  const cursore = el("g");
  cursore.append(
    el("line", { x1: cx - 22, y1: 0, x2: cx + 22, y2: 0, stroke: "url(#termo-oro)", "stroke-width": 4, "stroke-linecap": "round" }),
    el("path", { d: `M${cx - 21} 0 L${cx - 32} -7 L${cx - 32} 7 Z`, fill: "url(#termo-oro)", stroke: "#7B1E26", "stroke-width": 0.9 }),
    el("rect", { x: cx - 76, y: -12, width: 42, height: 24, rx: 12, fill: "#7B1E26", stroke: "#D4AF37", "stroke-width": 1.6 })
  );
  const lettura = el("text", {
    x: cx - 55,
    y: 4.5,
    "text-anchor": "middle",
    "font-size": 12.5,
    "font-weight": "bold",
    fill: "#FAF3E0"
  });
  cursore.append(lettura);

  const tappo = el("circle", { cx, cy: ALT_TUBO - 14, r: 4, fill: "url(#termo-oro)", stroke: "#7B1E26", "stroke-width": 1.2 });

  svg.append(defs, corniceEsterna, tubo, bandaContorno, banda, mercurio, riflesso, pallinaOro, pallina, riflessoBulbo, tappo, scala, cursore);
  areaFermo.append(svg, fermaEtichetta);

  const esito = document.createElement("p");
  esito.className = "esito";
  esito.setAttribute("aria-live", "polite");

  contenitore.append(schedaTe, areaFermo, esito);

  function aggiornaBanda() {
    const t = TE[turno];
    const alto = yDi(t.max);
    const basso = yDi(t.min);
    banda.setAttribute("y", String(alto));
    banda.setAttribute("height", String(basso - alto));
    bandaContorno.setAttribute("y", String(alto - 2));
    bandaContorno.setAttribute("height", String(basso - alto + 4));
  }

  function aggiornaTurno() {
    const t = TE[turno];
    turnoEl.textContent = `Tè ${turno + 1} di ${TE.length}: ${t.nome}`;
    teIntervallo.textContent = `Obiettivo: ${t.min}–${t.max} °C`;
    teImmagine.src = t.immagine;
    teImmagine.alt = `Illustrazione di ${t.nome}`;
  }

  function disegna() {
    const y = yDi(temperatura);
    cursore.setAttribute("transform", `translate(0 ${y})`);
    lettura.textContent = `${Math.round(temperatura)}°`;
    mercurio.setAttribute("y", String(y));
    mercurio.setAttribute("height", String(234 - y));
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
