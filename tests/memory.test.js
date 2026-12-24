import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SIMBOLI, IMMAGINI, creaMazzo, mescola, creaPartita } from "../js/games/memory.js";

const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("i simboli del mazzo sono quelli a tema tè richiesti", () => {
  assert.deepEqual([...SIMBOLI].sort(), ["agrume", "bustina", "camomilla", "cannella", "foglia-verde", "vapore"]);
});

test("ogni simbolo ha un'illustrazione PNG locale e index.html non contiene vecchi simboli #sim-*", () => {
  assert.deepEqual(Object.keys(IMMAGINI).sort(), [...SIMBOLI].sort());
  for (const simbolo of SIMBOLI) {
    const rel = IMMAGINI[simbolo];
    assert.ok(rel.startsWith("assets/memory/") && rel.endsWith(".png"), `percorso inatteso: ${rel}`);
    const full = path.join(radice, rel);
    assert.ok(fs.existsSync(full), `file mancante: ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `file vuoto: ${rel}`);
  }
  const html = fs.readFileSync(path.join(radice, "index.html"), "utf8");
  const ids = [...html.matchAll(/<symbol id="(sim-[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, []);
});

function rndSeed(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("il mazzo ha 12 carte: 6 simboli distinti, ognuno esattamente 2 volte", () => {
  for (const seed of [1, 7, 99]) {
    const mazzo = creaMazzo(rndSeed(seed));
    assert.equal(mazzo.length, 12);
    const conteggi = {};
    for (const c of mazzo) conteggi[c.simbolo] = (conteggi[c.simbolo] || 0) + 1;
    assert.deepEqual(Object.keys(conteggi).sort(), [...SIMBOLI].sort());
    for (const s of SIMBOLI) assert.equal(conteggi[s], 2);
  }
});

test("all'avvio tutte le carte sono a dorso coperto", () => {
  const mazzo = creaMazzo(rndSeed(3));
  assert.ok(mazzo.every((c) => c.stato === "coperta"));
});

test("mescola è una permutazione esatta", () => {
  const origine = [...SIMBOLI, ...SIMBOLI];
  for (const seed of [2, 5, 11]) {
    const mescolato = mescola(origine, rndSeed(seed));
    assert.equal(mescolato.length, origine.length);
    assert.deepEqual([...mescolato].sort(), [...origine].sort());
  }
});

test("avvii diversi producono ordini diversi", () => {
  const origine = [...SIMBOLI, ...SIMBOLI];
  const ordini = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    ordini.add(mescola(origine, rndSeed(seed)).join("|"));
  }
  assert.ok(ordini.size > 1, "tutti gli ordini risultano identici");
});

test("la prima mossa scopre la carta e la lascia scoperta", () => {
  const p = creaPartita(mazzoFisso());
  const r = p.mossa(0);
  assert.equal(r.esito, "scoperta");
  assert.equal(p.carte[0].stato, "scoperta");
  assert.equal(p.carte[1].stato, "coperta");
});

test("coppia corretta: entrambe diventano trovate", () => {
  const p = creaPartita(mazzoFisso());
  p.mossa(0);
  const r = p.mossa(2);
  assert.equal(r.esito, "coppia");
  assert.equal(p.carte[0].stato, "trovata");
  assert.equal(p.carte[2].stato, "trovata");
  assert.equal(p.isBloccato(), false);
});

test("coppia sbagliata: blocco dei tocchi finché non si ricopre", () => {
  const p = creaPartita(mazzoFisso());
  p.mossa(0);
  const r = p.mossa(1);
  assert.equal(r.esito, "errore");
  assert.equal(p.isBloccato(), true);
  const terzo = p.mossa(2);
  assert.equal(terzo.esito, "ignorata");
  p.ricopri();
  assert.equal(p.isBloccato(), false);
  assert.equal(p.carte[0].stato, "coperta");
  assert.equal(p.carte[1].stato, "coperta");
});

test("tocchi su carte scoperte o trovate sono ignorati", () => {
  const p = creaPartita(mazzoFisso());
  p.mossa(0);
  assert.equal(p.mossa(0).esito, "ignorata");
  p.ricopri();
  p.mossa(0);
  assert.equal(p.mossa(2).esito, "coppia");
  assert.equal(p.mossa(0).esito, "ignorata");
  assert.equal(p.mossa(2).esito, "ignorata");
});

test("le coppie trovate restano scoperte anche dopo un errore", () => {
  const mazzo = [
    { simbolo: "agrume", stato: "coperta" },
    { simbolo: "cannella", stato: "coperta" },
    { simbolo: "agrume", stato: "coperta" },
    { simbolo: "cannella", stato: "coperta" },
    { simbolo: "vapore", stato: "coperta" },
    { simbolo: "vapore", stato: "coperta" }
  ];
  const p = creaPartita(mazzo);
  p.mossa(4);
  assert.equal(p.mossa(5).esito, "coppia");
  p.mossa(0);
  assert.equal(p.mossa(1).esito, "errore");
  p.ricopri();
  assert.equal(p.carte[4].stato, "trovata");
  assert.equal(p.carte[5].stato, "trovata");
  assert.equal(p.carte[0].stato, "coperta");
});

test("la partita termina con vittoria alla sesta coppia", () => {
  const coppie = [];
  for (const s of SIMBOLI) coppie.push({ simbolo: s, stato: "coperta" }, { simbolo: s, stato: "coperta" });
  const p = creaPartita(coppie);
  for (let i = 0; i < 5; i++) {
    assert.equal(p.mossa(i * 2).esito, "scoperta");
    assert.equal(p.mossa(i * 2 + 1).esito, "coppia");
  }
  assert.equal(p.mossa(10).esito, "scoperta");
  assert.equal(p.mossa(11).esito, "vittoria");
});

function mazzoFisso() {
  return [
    { simbolo: "agrume", stato: "coperta" },
    { simbolo: "cannella", stato: "coperta" },
    { simbolo: "agrume", stato: "coperta" },
    { simbolo: "cannella", stato: "coperta" }
  ];
}
