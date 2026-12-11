import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { volumeDosItens, armaduraEquipada, reducaoDaArmadura, ataquesEquipados, mudarEstadoDoItem, estadoDoItem, porPacoteNaFicha, pacoteInicial } from "./equipamento.js";

let n = 0;
const novoId = (p) => `${p}${++n}`;

describe("Itens equipados, carregados e guardados (11/12)", () => {
  const f = { classe: "especialista", itens: [
    { id: "a", nome: "Armadura de couro batido", qtd: "1", vol: "3", estado: "equipado" },
    { id: "b", nome: "Arco longo", qtd: "1", vol: "3" },
    { id: "c", nome: "Escudo leve", qtd: "1", vol: "2", estado: "equipado" },
    { id: "d", nome: "Flechas", qtd: "2", vol: "0,5" },
    { id: "e", nome: "Veículo", qtd: "1", vol: "20", estado: "guardado" },
  ], ataques: [{ id: "x", nome: "Arco longo" }, { id: "y", nome: "Ataque desarmado" }] };
  it("sem estado é carregado; guardado não conta no Volume", () => {
    assert.equal(estadoDoItem({}), "carregado");
    assert.deepEqual(volumeDosItens(f), { equipado: 5, carregado: 4, guardado: 20, total: 9 });
  });
  it("armadura e escudo equipados dão redução só com proficiência", () => {
    const a = armaduraEquipada(f);
    assert.equal(a.armadura.rd, 2);
    assert.equal(a.armadura.proficiente, true); // Especialista: leves
    assert.equal(a.escudo.proficiente, false); // Especialista não tem escudos
    assert.equal(reducaoDaArmadura(f), 2);
    assert.equal(reducaoDaArmadura({ ...f, classe: "combatente" }), 3);
    assert.equal(reducaoDaArmadura({ ...f, profEscudos: "escudos" }), 3);
  });
  it("ataque de item só aparece equipado; os sem item ficam", () => {
    const r = ataquesEquipados(f);
    assert.deepEqual(r.ativos.map((a) => a.nome), ["Ataque desarmado"]);
    assert.deepEqual(r.guardados.map((a) => a.nome), ["Arco longo"]);
  });
  it("equipar uma arma do livro sem ataque cria o ataque", () => {
    const g = { ...f, itens: [...f.itens, { id: "z", nome: "Florete", qtd: "1", vol: "2" }] };
    const p = mudarEstadoDoItem(g, "z", "equipado", novoId);
    assert.equal(p.itens.find((x) => x.id === "z").estado, "equipado");
    assert.ok(p.ataques.some((a) => a.nome === "Florete"));
    assert.equal(mudarEstadoDoItem(f, "b", "equipado", novoId).ataques, undefined); // já tem ataque
  });
  it("equipamento inicial já vem com armas e armadura equipadas", () => {
    const r = porPacoteNaFicha({ classe: "combatente" }, pacoteInicial({ classe: "combatente" }, "classe"), {}, null, novoId);
    const eq = r.itens.filter((x) => x.estado === "equipado").map((x) => x.nome);
    assert.ok(eq.length > 0);
    assert.ok(r.itens.some((x) => !x.estado));
  });
});
