import config from "./config.js";
import { creaEffetti } from "./effects.js";
import { avviaPercorso } from "./journey.js";

const RISERVA_FOTO = "assets/foto-senaposto.svg";

function testo(id, valore) {
  const elemento = document.getElementById(id);
  if (elemento) elemento.textContent = valore;
}

function applicaConfig(c) {
  testo("intro-titolo", c.intro.title);
  testo("intro-testo", c.intro.text);
  testo("finale-titolo", c.finale.title);
  testo("finale-dedica", c.finale.dedication);
  testo("finale-firma", c.finale.signature);
  const foto = document.getElementById("finale-foto");
  foto.alt = c.finale.photo.alt;
  foto.src = c.finale.photo.src;
  foto.addEventListener("error", () => {
    if (foto.getAttribute("src") !== RISERVA_FOTO) {
      foto.src = RISERVA_FOTO;
    } else {
      foto.style.display = "none";
    }
  });
  const lettera = document.getElementById("finale-lettera");
  lettera.innerHTML = "";
  for (const paragrafo of c.finale.letter) {
    const p = document.createElement("p");
    p.textContent = paragrafo;
    lettera.append(p);
  }
}

applicaConfig(config);
const effetti = creaEffetti(document.getElementById("effetti"));
avviaPercorso(config, effetti);
