import { test } from "node:test";
import assert from "node:assert/strict";
import { creaSequenza, passoSuccessivo } from "../js/journey.js";

test("la sequenza è intro → gioco → indizio, tre volte, poi il finale", () => {
  const seq = creaSequenza();
  assert.deepEqual(
    seq.map((p) => p.tipo),
    ["intro", "gioco", "indizio", "gioco", "indizio", "gioco", "indizio", "finale"]
  );
});

test("giochi e indizi si alternano in ordine 0, 1, 2 e ogni indizio segue il suo gioco", () => {
  const seq = creaSequenza();
  assert.deepEqual(
    seq.filter((p) => p.tipo === "gioco").map((p) => p.gioco),
    [0, 1, 2]
  );
  assert.deepEqual(
    seq.filter((p) => p.tipo === "indizio").map((p) => p.indizio),
    [0, 1, 2]
  );
  seq.forEach((p, i) => {
    if (p.tipo === "indizio") {
      const precedente = seq[i - 1];
      assert.equal(precedente.tipo, "gioco", `l'indizio ${p.indizio} non segue un gioco`);
      assert.equal(precedente.gioco, p.indizio, `l'indizio ${p.indizio} non segue il gioco ${p.indizio}`);
    }
  });
});

test("nessun salto: il passo successivo è sempre il consecutivo", () => {
  const seq = creaSequenza();
  for (let i = 0; i < seq.length - 1; i++) {
    assert.equal(passoSuccessivo(seq, i), i + 1);
  }
});

test("dopo il finale il percorso è concluso", () => {
  const seq = creaSequenza();
  const ultimo = seq.length - 1;
  assert.equal(seq[ultimo].tipo, "finale");
  assert.equal(passoSuccessivo(seq, ultimo), null);
});
