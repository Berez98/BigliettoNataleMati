import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHIAVE_PROGRESSO,
  leggiProgresso,
  salvaProgresso,
  cancellaProgresso,
  passoDaRiprendere
} from "../js/journey.js";

const LUNGHEZZA = 8;

function storageFinto() {
  const dati = new Map();
  return {
    getItem: (chiave) => (dati.has(chiave) ? dati.get(chiave) : null),
    setItem: (chiave, valore) => dati.set(chiave, String(valore)),
    removeItem: (chiave) => dati.delete(chiave)
  };
}

function storageInErrore() {
  const lancia = () => {
    throw new Error("storage bloccato");
  };
  return { getItem: lancia, setItem: lancia, removeItem: lancia };
}

test("la chiave del progresso ha il nome previsto", () => {
  assert.equal(CHIAVE_PROGRESSO, "biglietto-natale.percorso");
});

test("salvaProgresso scrive versione e passo sotto la chiave unica", () => {
  const scritte = [];
  const storage = {
    getItem: () => null,
    setItem: (chiave, valore) => scritte.push([chiave, valore]),
    removeItem: () => {}
  };
  assert.equal(salvaProgresso(storage, 3), true);
  assert.deepEqual(scritte, [[CHIAVE_PROGRESSO, '{"versione":1,"passo":3}']]);
});

test("salvataggio e rilettura con uno storage finto", () => {
  const storage = storageFinto();
  salvaProgresso(storage, 3);
  assert.deepEqual(leggiProgresso(storage), { versione: 1, passo: 3 });
  salvaProgresso(storage, 6);
  assert.deepEqual(leggiProgresso(storage), { versione: 1, passo: 6 });
});

test("cancellaProgresso rimuove la chiave", () => {
  const storage = storageFinto();
  salvaProgresso(storage, 4);
  assert.equal(cancellaProgresso(storage), true);
  assert.equal(leggiProgresso(storage), null);
});

test("stato assente, rovinato o non valido porta all'intro", () => {
  const storage = storageFinto();
  assert.equal(passoDaRiprendere(leggiProgresso(storage), LUNGHEZZA), 0);
  storage.setItem(CHIAVE_PROGRESSO, "{non è json");
  assert.equal(passoDaRiprendere(leggiProgresso(storage), LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere(null, LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere("testo", LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere({ versione: 2, passo: 3 }, LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere({ versione: 1, passo: 0 }, LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere({ versione: 1, passo: -1 }, LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere({ versione: 1, passo: 1.5 }, LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere({ versione: 1, passo: LUNGHEZZA }, LUNGHEZZA), 0);
  assert.equal(passoDaRiprendere({ versione: 1 }, LUNGHEZZA), 0);
});

test("i passi validi vanno da 1 all'ultimo", () => {
  assert.equal(passoDaRiprendere({ versione: 1, passo: 1 }, LUNGHEZZA), 1);
  assert.equal(passoDaRiprendere({ versione: 1, passo: LUNGHEZZA - 1 }, LUNGHEZZA), LUNGHEZZA - 1);
});

test("uno storage in errore non lancia eccezioni", () => {
  const storage = storageInErrore();
  assert.equal(leggiProgresso(storage), null);
  assert.equal(salvaProgresso(storage, 2), false);
  assert.equal(cancellaProgresso(storage), false);
  assert.equal(passoDaRiprendere(leggiProgresso(storage), LUNGHEZZA), 0);
});
