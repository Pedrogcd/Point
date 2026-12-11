import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { limitar, escalaBase, recorte } from "./enquadro.js";

describe("Ajustar retrato (11/12)", () => {
  it("a imagem sempre cobre o círculo", () => {
    const e = escalaBase(1000, 500, 260); // cobre pela altura
    assert.equal(e, 0.52);
    assert.deepEqual(limitar(50, 50, 1000, 500, e, 260), [0, 0]);
    assert.deepEqual(limitar(-9999, -9999, 1000, 500, e, 260), [260 - 520, 0]);
  });
  it("recorte devolve o pedaço da imagem original que aparece", () => {
    const e = escalaBase(1000, 500, 260) * 2; // zoom 2
    assert.deepEqual(recorte(-260, -130, e, 260), { sx: 250, sy: 125, lado: 250 });
  });
});
