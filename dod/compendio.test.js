import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SECOES, LEGADOS, MALDICOES, ANTECEDENTES, CLASSES, TRILHAS, PERICIAS, CONDICOES, ARMAS, ARMADURAS, MAGIA, indiceDoCompendio, buscarNoCompendio } from "./compendio.js";
import * as sky from "./skyfall.js";

describe("Compêndio Skyfall (DoD)", () => {
  it("tem as contagens do Livro Básico", () => {
    assert.equal(LEGADOS.length, 16); // 11 do cap. 2 + 5 de universos alternativos (cap. 7)
    assert.equal(MALDICOES.length, 4);
    assert.equal(ANTECEDENTES.length, 20);
    assert.equal(CLASSES.length, 3);
    assert.equal(TRILHAS.length, 18);
    assert.equal(PERICIAS.length, 16);
    assert.equal(ARMAS.reduce((n, g) => n + g.itens.length, 0), 46);
    assert.equal(ARMADURAS.itens.length, 9);
    assert.deepEqual(MAGIA.listas.map((l) => l.camada), ["Truques", "Camada Superficial", "Camada Rasa", "Camada Profunda"]);
  });
  it("bate com os catálogos da ficha", () => {
    assert.deepEqual(TRILHAS.map((t) => t.nome).sort(), sky.TRILHAS.map((t) => (typeof t === "string" ? t : t.nome)).sort());
    assert.equal(PERICIAS.length, sky.PERICIAS.length);
  });
  it("todo item do índice tem seção válida e página", () => {
    const ids = new Set(SECOES.map((s) => s.id));
    for (const i of indiceDoCompendio()) {
      assert.ok(ids.has(i.secao), i.titulo);
      assert.ok(Number.isInteger(i.pagina) && i.pagina > 0 && i.pagina < 515, i.titulo);
    }
    assert.ok(CONDICOES.some((c) => c.nome === "Em Chamas"));
  });
  it("busca ignora acentos e caixa", () => {
    assert.deepEqual(buscarNoCompendio("bola de FOGO").map((r) => r.titulo), ["Bola de Fogo"]);
    assert.ok(buscarNoCompendio("maldicao").some((r) => r.secao === "legados"));
    assert.deepEqual(buscarNoCompendio("a"), []);
  });
});
