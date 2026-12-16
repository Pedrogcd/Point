import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { volumeDosItens, armaduraEquipada, reducaoDaArmadura, ataquesEquipados, mudarEstadoDoItem, estadoDoItem, porPacoteNaFicha, pacoteInicial, CATALOGO_DE_ITENS, porItemDoCompendio } from "./equipamento.js";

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

describe("Limite de volume pela FOR (11/12)", async () => {
  const { limitePorFor, limiteDeVolume, moverNaLista } = await import("./equipamento.js");
  it("segue a tabela 3-1", () => {
    assert.deepEqual([-3, -2, -1, 0, 1, 2, 3, 4, 5].map(limitePorFor), [10, 12, 14, 16, 19, 22, 25, 28, 31]);
  });
  it("campo editado troca a base; habilidades somam por cima", () => {
    const f = { atributos: { for: 2 }, habilidades: [{ id: "a", nome: "Caminho do Andarilho" }] };
    assert.deepEqual([limiteDeVolume(f).tabela, limiteDeVolume(f).total], [22, 31]);
    assert.equal(limiteDeVolume({ ...f, volumeLimite: "20" }).total, 29);
    assert.equal(limiteDeVolume({ atributos: { for: 0 }, habilidades: [{ id: "b", nome: "Espaço Extra" }] }).total, 18);
    assert.equal(limiteDeVolume({ atributos: { for: 0, int: 3 }, habilidades: [{ id: "c", nome: "Transporte de Mercadorias" }] }).total, 27);
    assert.equal(limiteDeVolume({ atributos: { for: 0 }, habilidades: [{ id: "d", nome: "Grande como um Bloco" }] }).total, 21);
  });
  it("arrastar muda a ordem", () => {
    const l = [{ id: 1 }, { id: 2 }, { id: 3 }];
    assert.deepEqual(moverNaLista(l, 1, 3).map((x) => x.id), [2, 3, 1]);
    assert.deepEqual(moverNaLista(l, 3, 1).map((x) => x.id), [3, 1, 2]);
  });
});

describe("Bolsão e idiomas (11/12)", async () => {
  const { limiteDeVolume } = await import("./equipamento.js");
  const { separarIdiomas, sugestoesDeIdiomas } = await import("./classesProf.js");
  it("Bolsão soma +20 no limite, menos se guardado", () => {
    const f = { atributos: { for: 0 }, itens: [{ id: "a", nome: "Bolsão", qtd: "1", vol: "2" }] };
    assert.equal(limiteDeVolume(f).total, 36);
    assert.equal(limiteDeVolume({ ...f, itens: [{ ...f.itens[0], estado: "guardado" }] }).total, 16);
  });
  it("idiomas: separa 'e', tira ponto, sem repetir acentos; lista do livro", () => {
    assert.deepEqual(separarIdiomas("Élfico e Torâneo."), ["Élfico", "Torâneo"]);
    const s = sugestoesDeIdiomas([{ idiomas: "Élfico" }]);
    assert.ok(["abissal", "anuri", "celestial", "kia", "kishi"].every((x) => s.includes(x)));
    assert.equal(s.filter((x) => x.toLowerCase() === "élfico").length, 1);
  });
});

describe("Mãos ocupadas (13/12)", async () => {
  const { maosOcupadas } = await import("./equipamento.js");
  it("conta armas e escudos equipados pelas mãos do compêndio", () => {
    const f = (itens) => ({ itens });
    assert.deepEqual(maosOcupadas(f([{ nome: "Espada longa", estado: "equipado" }])), { total: 1, itens: ["Espada longa"] });
    assert.equal(maosOcupadas(f([{ nome: "Espada longa", estado: "equipado" }, { nome: "Escudo leve", estado: "equipado" }])).total, 2);
    assert.equal(maosOcupadas(f([{ nome: "Montante", estado: "equipado" }])).total, 2);
    assert.equal(maosOcupadas(f([{ nome: "Machadinha", qtd: 2, estado: "equipado" }])).total, 2);
    assert.equal(maosOcupadas(f([{ nome: "Montante", estado: "carregado" }, { nome: "Cota de malha", estado: "equipado" }, { nome: "Corda", estado: "equipado" }])).total, 0);
  });
});

describe("Item do compêndio no Equipamento (16/12)", () => {
  let n = 0; const id = () => `i${++n}`;
  it("catálogo agrupado, sem escudo repetido nas armas", () => {
    const grupos = CATALOGO_DE_ITENS.map((g) => g.grupo);
    assert.deepEqual(grupos, ["Armas simples", "Armas marciais", "Armas de fogo", "Armas regionais", "Armaduras leves", "Armaduras pesadas", "Escudos", "Equipamentos diversos", "Munição", "Poções e consumíveis", "Venenos", "Engenhocas magitec"]);
    const nomes = CATALOGO_DE_ITENS.flatMap((g) => g.itens.map((x) => x.nome));
    assert.equal(nomes.filter((x) => x === "Escudo leve").length, 1);
    assert.equal(CATALOGO_DE_ITENS[0].itens.find((x) => x.nome === "Besta leve").resumo, "1d6 · vol 2 · T$ 35");
    assert.equal(CATALOGO_DE_ITENS[5].itens.find((x) => x.nome === "Cota de malha").resumo, "RD 3 · vol 3 · T$ 40");
  });
  it("põe a linha com volume e descritores; repetido soma na quantidade", () => {
    let f = { itens: [] };
    f = { ...f, ...porItemDoCompendio(f, "Besta leve", id) };
    assert.deepEqual({ ...f.itens[0], id: undefined }, { id: undefined, nome: "Besta leve", qtd: "1", vol: "2", frag: "", descritores: "Perfurante, Disparável, Recarregável (1 B)", estado: "carregado" });
    f = { ...f, ...porItemDoCompendio(f, "Besta leve", id) };
    assert.equal(f.itens.length, 1);
    assert.equal(f.itens[0].qtd, "2");
    f = { ...f, ...porItemDoCompendio(f, "Cota de malha", id) };
    assert.equal(f.itens[1].descritores, "Barulhenta");
  });
  it("itens diversos, poções e engenhocas entram com volume e efeito resumido", () => {
    let f = { itens: [] };
    f = { ...f, ...porItemDoCompendio(f, "Poção de cura", id) };
    f = { ...f, ...porItemDoCompendio(f, "Bolsão", id) };
    f = { ...f, ...porItemDoCompendio(f, "Virotes de besta (20)", id) };
    assert.deepEqual(f.itens.map((x) => [x.nome, x.vol, x.descritores]), [
      ["Poção de cura", "1", "cura 2d4+2 PV (p. 233)"], ["Bolsão", "2", "+20 de limite de volume; itens de até 5 (p. 236)"], ["Virotes de besta (20)", "1", "perdida ao disparar (p. 231)"]]);
    const nomes = CATALOGO_DE_ITENS.flatMap((g) => g.itens.map((x) => x.nome));
    assert.equal(new Set(nomes).size, nomes.length);
  });
});
