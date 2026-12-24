import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TE, MIN, MAX, VELOCITA, giudica, turnoFinale, temperaturaA } from "../js/games/temperature.js";

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("ogni tè ha un'illustrazione PNG locale distinta in assets/te/", () => {
  const immagini = TE.map((t) => t.immagine);
  assert.equal(new Set(immagini).size, TE.length);
  for (const rel of immagini) {
    assert.ok(typeof rel === "string" && rel.startsWith("assets/te/") && rel.endsWith(".png"), `percorso inatteso: ${rel}`);
    const full = path.join(radice, rel);
    assert.ok(fs.existsSync(full), `file mancante: ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `file vuoto: ${rel}`);
  }
});

test("la tabella ha 3 tè con intervalli di 5 gradi, distinti e dentro la scala", () => {
  assert.equal(TE.length, 3);
  assert.deepEqual(TE.map((t) => t.nome), ["Tè Verde", "Tè Oolong", "Tè Nero Natalizio"]);
  assert.deepEqual(TE.map((t) => [t.min, t.max]), [[75, 80], [85, 90], [95, 100]]);
  TE.forEach((t) => {
    assert.ok(t.max > t.min, "intervallo invertito");
    assert.ok(t.min >= MIN && t.max <= MAX, "intervallo fuori dalla scala 50–100");
  });
  assert.ok(TE[0].max < TE[1].min && TE[1].max < TE[2].min, "intervalli sovrapposti");
});

test("giudica usa i limiti inclusivi dell'intervallo", () => {
  const t = TE[0];
  assert.equal(giudica(t.min, t), "corretto");
  assert.equal(giudica(t.max, t), "corretto");
  assert.equal(giudica(t.min - 0.1, t), "troppo-basso");
  assert.equal(giudica(MIN, t), "troppo-basso");
  assert.equal(giudica(t.max + 0.1, t), "troppo-alto");
  assert.equal(giudica(MAX, TE[0]), "troppo-alto");
});

test("giudica copre tutti e tre i tè", () => {
  TE.forEach((t) => {
    assert.equal(giudica((t.min + t.max) / 2, t), "corretto");
    assert.equal(giudica(t.min - 1, t), "troppo-basso");
    assert.equal(giudica(t.max + 1, t), "troppo-alto");
  });
});

test("il terzo turno è l'ultimo", () => {
  assert.equal(turnoFinale(0), false);
  assert.equal(turnoFinale(1), false);
  assert.equal(turnoFinale(2), true);
});

test("la posizione del cursore è un ping-pong deterministico del tempo", () => {
  assert.equal(temperaturaA(0), MIN);
  assert.equal(temperaturaA(1250), 75);
  assert.equal(temperaturaA(2500), MAX);
  assert.equal(temperaturaA(3750), 75);
  assert.equal(temperaturaA(5000), MIN);
});

test("la posizione resta sempre dentro la scala per qualunque istante", () => {
  for (let ms = 0; ms <= 8000; ms += 13) {
    const v = temperaturaA(ms);
    assert.ok(v >= MIN && v <= MAX, `a ${ms}ms la posizione ${v} esce dalla scala`);
  }
});

test("la velocità completa una salita in circa 2,5 secondi", () => {
  assert.equal(VELOCITA * 2500, MAX - MIN);
});
