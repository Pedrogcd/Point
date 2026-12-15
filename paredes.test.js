import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { paredesDaCena, segmentosQueBloqueiam, segmentosSeCruzam, caminhoBloqueado, movimentoBloqueado, encaixarNoCanto, paredeNoPonto, novaParede, poligonoDeVisao, pontoNoPoligono, celulasNaVisao, codificarCelulas, decodificarCelulas, caminhoDasCelulas } from "./paredes.js";

const parede = novaParede({ id: "w1", pontos: [[140, 0], [140, 140], [140, 140]] });
const porta = novaParede({ id: "w2", pontos: [[140, 140], [140, 210]], porta: true });
const tok = { x: 70, y: 70, w: 70, h: 70 }; // centro (105, 105)

describe("paredes (15/12)", () => {
  it("nova parede tira pontos repetidos; porta fica com 2 pontos e fechada", () => {
    assert.deepEqual(parede.pontos, [[140, 0], [140, 140]]);
    assert.equal(porta.porta, true); assert.equal(porta.aberta, false);
    assert.equal(novaParede({ id: "x", pontos: [[1, 1]] }), null);
  });
  it("cruzamento de segmentos, inclusive encostando", () => {
    assert.ok(segmentosSeCruzam([0, 0], [10, 10], [0, 10], [10, 0]));
    assert.ok(!segmentosSeCruzam([0, 0], [10, 0], [0, 5], [10, 5]));
    assert.ok(segmentosSeCruzam([0, 0], [5, 0], [5, -5], [5, 5]));
  });
  it("token não atravessa parede nem porta fechada; porta aberta deixa passar", () => {
    const segs = segmentosQueBloqueiam(paredesDaCena([parede, porta, { tipo: "traco" }]));
    assert.ok(movimentoBloqueado(tok, { x: 140, y: 70 }, segs));
    assert.ok(movimentoBloqueado(tok, { x: 140, y: 140 }, segs));
    assert.ok(!movimentoBloqueado(tok, { x: 70, y: 140 }, segs));
    const aberta = segmentosQueBloqueiam([parede, { ...porta, aberta: true }]);
    assert.ok(!caminhoBloqueado([105, 175], [175, 175], aberta));
    assert.ok(caminhoBloqueado([105, 175], [175, 175], segs));
  });
  it("encaixa nos cantos da grade e acha a parede clicada", () => {
    assert.deepEqual(encaixarNoCanto([150, 30], 70), [140, 0]);
    assert.deepEqual(encaixarNoCanto([150, 30], 70, false), [150, 30]);
    assert.equal(paredeNoPonto([parede, porta], [145, 60], 10)?.id, "w1");
    assert.equal(paredeNoPonto([parede, porta], [145, 180], 10)?.id, "w2");
    assert.equal(paredeNoPonto([parede, porta], [100, 60], 10), null);
  });
});

describe("visão dinâmica", () => {
  const mesa = { largura: 100, altura: 100 };
  it("sem paredes vê a mesa toda", () => {
    const pol = poligonoDeVisao([50, 50], [], mesa);
    for (const p of [[1, 1], [99, 1], [99, 99], [1, 99]]) assert.equal(pontoNoPoligono(p, pol), true);
  });
  it("parede esconde o que está atrás; porta aberta deixa ver", () => {
    const sala = [[60, 0, 60, 40], [60, 60, 60, 100]];
    const porta = { id: "d", tipo: "parede", porta: true, aberta: false, pontos: [[60, 40], [60, 60]] };
    const fechada = poligonoDeVisao([20, 50], [...sala, ...segmentosQueBloqueiam([porta])], mesa);
    assert.equal(pontoNoPoligono([80, 50], fechada), false);
    assert.equal(pontoNoPoligono([40, 10], fechada), true);
    const aberta = poligonoDeVisao([20, 50], [...sala, ...segmentosQueBloqueiam([{ ...porta, aberta: true }])], mesa);
    assert.equal(pontoNoPoligono([80, 50], aberta), true);
    assert.equal(pontoNoPoligono([80, 5], aberta), false);
  });
});

describe("memória do explorado", () => {
  const cfg = { largura: 700, altura: 700, tamanhoGrade: 70 };
  it("só marca os quadrados do lado de cá da parede", () => {
    const segs = [[350, 0, 350, 700]];
    const vistas = celulasNaVisao([poligonoDeVisao([100, 100], segs, cfg)], cfg);
    assert.equal(vistas.size, 50);
    assert.ok(vistas.has(0) && vistas.has(4) && !vistas.has(5));
  });
  it("codifica e decodifica", () => {
    const s = new Set([0, 7, 8, 99]);
    assert.deepEqual([...decodificarCelulas(codificarCelulas(s, 100), 100)].sort((a, b) => a - b), [0, 7, 8, 99]);
    assert.equal(decodificarCelulas("", 100).size, 0);
    assert.equal(caminhoDasCelulas(new Set([0, 1]), cfg), "M0 0h140v70h-140z");
  });
});
