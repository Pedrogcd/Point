import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizarCampanhas, novaCampanha, renomearCampanha, excluirCampanha, gruposDeFichas, fichasDaCampanha, moverCampanha, objetoDasCampanhas, ID_CAMPANHAS } from "./campanhas.js";

describe("campanhas das fichas (DoD)", () => {
  const fichas = [{ id: "a", campanha: "c1" }, { id: "b" }, { id: "c", campanha: "sumiu" }, { id: "d", campanha: "c2" }];
  it("cria, renomeia, exclui e reordena", () => {
    let l = novaCampanha([], "  Mansão ", "c1");
    l = novaCampanha(l, "", "x");
    l = novaCampanha(l, "Frontier", "c2");
    assert.deepEqual(l.map((c) => c.nome), ["Mansão", "Frontier"]);
    assert.equal(renomearCampanha(l, "c2", "Fronteira")[1].nome, "Fronteira");
    assert.equal(renomearCampanha(l, "c2", " ")[1].nome, "Frontier");
    assert.deepEqual(moverCampanha(l, "c2", -1).map((c) => c.id), ["c2", "c1"]);
    assert.deepEqual(excluirCampanha(l, "c1").map((c) => c.id), ["c2"]);
    assert.deepEqual(fichasDaCampanha(fichas, "c1").map((f) => f.id), ["a"]);
  });
  it("agrupa; ficha sem campanha ou de campanha apagada vai para Sem campanha", () => {
    const l = [{ id: "c1", nome: "Mansão" }, { id: "c2", nome: "Frontier" }];
    const g = gruposDeFichas(fichas, l);
    assert.deepEqual(g.map((x) => [x.campanha?.id ?? null, x.fichas.map((f) => f.id)]), [["c1", ["a"]], ["c2", ["d"]], [null, ["b", "c"]]]);
    assert.deepEqual(gruposDeFichas([], []).map((x) => x.campanha), [null]);
    assert.equal(gruposDeFichas([{ id: "a", campanha: "c1" }], l).length, 2);
  });
  it("normaliza o objeto salvo", () => {
    assert.deepEqual(normalizarCampanhas({ lista: [{ id: "c1", nome: "A" }, { id: "c1", nome: "B" }, null, { id: "c2" }] }), [{ id: "c1", nome: "A" }, { id: "c2", nome: "Sem nome" }]);
    assert.deepEqual(normalizarCampanhas(null), []);
    assert.equal(objetoDasCampanhas([]).id, ID_CAMPANHAS);
  });
});
