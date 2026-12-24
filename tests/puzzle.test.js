import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  IMMAGINE_PUZZLE,
  SOGLIA_TRASCINAMENTO,
  mescolaTessere,
  scambia,
  risolto,
  superaSogliaTrascinamento,
  indiceTesseraNelPunto
} from "../js/games/puzzle.js";

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("l'illustrazione del puzzle esiste e tazza.svg non è più usata", () => {
  assert.equal(IMMAGINE_PUZZLE, "assets/puzzle-tazza.png");
  const img = path.join(radice, IMMAGINE_PUZZLE);
  assert.ok(fs.existsSync(img), "manca assets/puzzle-tazza.png");
  assert.ok(fs.statSync(img).size > 0, "assets/puzzle-tazza.png è vuota");
  assert.equal(fs.existsSync(path.join(radice, "assets/tazza.svg")), false, "assets/tazza.svg va rimossa");
  const puzzleJs = fs.readFileSync(path.join(radice, "js/games/puzzle.js"), "utf8");
  const css = fs.readFileSync(path.join(radice, "css/styles.css"), "utf8");
  assert.equal(puzzleJs.includes("tazza.svg"), false);
  assert.equal(css.includes("tazza.svg"), false);
});

function rndSeed(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("su 1000 mescolamenti ogni tessera è presente e nessuna parte al suo posto", () => {
  for (let seed = 1; seed <= 1000; seed++) {
    const p = mescolaTessere(9, rndSeed(seed));
    assert.equal(p.length, 9, `seed ${seed}: numero di tessere errato`);
    assert.deepEqual([...p].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8], `seed ${seed}: tessere mancanti o duplicate`);
    p.forEach((v, i) => {
      assert.notEqual(v, i, `seed ${seed}: la tessera ${v} è già nella posizione ${i}`);
    });
  }
});

test("scambia inverte due posizioni senza toccare le altre", () => {
  const p = [2, 0, 1, 5, 3, 4, 8, 6, 7];
  const q = scambia(p, 0, 2);
  assert.deepEqual(q, [1, 0, 2, 5, 3, 4, 8, 6, 7]);
  assert.deepEqual(p, [2, 0, 1, 5, 3, 4, 8, 6, 7], "l'array originale non deve cambiare");
});

test("risolto riconosce solo l'ordine esatto", () => {
  assert.equal(risolto([0, 1, 2, 3, 4, 5, 6, 7, 8]), true);
  assert.equal(risolto([1, 0, 2, 3, 4, 5, 6, 7, 8]), false);
  assert.equal(risolto([8, 7, 6, 5, 4, 3, 2, 1, 0]), false);
});

test("superaSogliaTrascinamento applica correttamente la soglia", () => {
  assert.equal(SOGLIA_TRASCINAMENTO, 8);
  assert.equal(superaSogliaTrascinamento(0, 0), false);
  assert.equal(superaSogliaTrascinamento(3, 4), false);
  assert.equal(superaSogliaTrascinamento(8, 0), true);
  assert.equal(superaSogliaTrascinamento(0, -8), true);
  assert.equal(superaSogliaTrascinamento(6, 6), true);
  assert.equal(superaSogliaTrascinamento(3, 4, 5), true);
  assert.equal(superaSogliaTrascinamento(3, 4, 6), false);
});

test("indiceTesseraNelPunto individua la tessera corretta, i bordi e i punti esterni", () => {
  const griglia = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      griglia.push({
        left: c * 105,
        top: r * 105,
        right: c * 105 + 100,
        bottom: r * 105 + 100
      });
    }
  }
  assert.equal(indiceTesseraNelPunto(griglia, 50, 50), 0);
  assert.equal(indiceTesseraNelPunto(griglia, 155, 50), 1);
  assert.equal(indiceTesseraNelPunto(griglia, 260, 260), 8);
  assert.equal(indiceTesseraNelPunto(griglia, 0, 0), 0);
  assert.equal(indiceTesseraNelPunto(griglia, 100, 100), 0);
  assert.equal(indiceTesseraNelPunto(griglia, 105, 105), 4);
  assert.equal(indiceTesseraNelPunto(griglia, 102, 50), -1);
  assert.equal(indiceTesseraNelPunto(griglia, 50, 102), -1);
  assert.equal(indiceTesseraNelPunto(griglia, -1, 50), -1);
  assert.equal(indiceTesseraNelPunto(griglia, 320, 50), -1);
  assert.equal(indiceTesseraNelPunto(griglia, 50, 320), -1);
  assert.equal(indiceTesseraNelPunto([], 50, 50), -1);
});
