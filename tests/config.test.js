import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import config from "../js/config.js";

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function campoNonVuoto(v) {
  return typeof v === "string" && v.trim().length > 0;
}

test("la configurazione ha un'intro completa", () => {
  assert.ok(campoNonVuoto(config.intro.title), "intro.title vuoto");
  assert.ok(campoNonVuoto(config.intro.text), "intro.text vuoto");
});

test("la configurazione ha esattamente 3 indizi non vuoti", () => {
  assert.equal(config.clues.length, 3);
  config.clues.forEach((c, i) => {
    assert.ok(campoNonVuoto(c.label), `indizio ${i + 1}: label vuota`);
    assert.ok(campoNonVuoto(c.text), `indizio ${i + 1}: testo vuoto`);
  });
});

test("la configurazione ha un finale completo", () => {
  const f = config.finale;
  assert.ok(campoNonVuoto(f.title), "finale.title vuoto");
  assert.ok(campoNonVuoto(f.dedication), "finale.dedication vuoto");
  assert.ok(campoNonVuoto(f.signature), "finale.signature vuoto");
  assert.ok(campoNonVuoto(f.photo.src), "photo.src vuoto");
  assert.ok(campoNonVuoto(f.photo.alt), "photo.alt vuoto");
  assert.ok(Array.isArray(f.letter) && f.letter.length > 0, "lettera vuota");
  f.letter.forEach((p, i) => assert.ok(campoNonVuoto(p), `paragrafo ${i + 1} della lettera vuoto`));
});

test("nessun riferimento esplicito al regalo nei testi del sito", () => {
  const file = [path.join(radice, "index.html")];
  for (const dir of ["css", "js", "assets"]) {
    const cartella = path.join(radice, dir);
    if (!fs.existsSync(cartella)) continue;
    for (const voce of fs.readdirSync(cartella, { recursive: true })) {
      file.push(path.join(cartella, voce));
    }
  }
  const estensioniTesto = new Set([".html", ".css", ".js", ".svg"]);
  const trovati = [];
  for (const f of file) {
    if (!estensioniTesto.has(path.extname(f).toLowerCase())) continue;
    const contenuto = fs.readFileSync(f, "utf8");
    if (/bollitor/i.test(contenuto)) trovati.push(path.relative(radice, f));
  }
  assert.deepEqual(trovati, []);
});
