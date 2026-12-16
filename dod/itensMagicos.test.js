import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { efeitosDosItens, bonusDeAtributoDosItens, resumoDoItem, novoItemMagico } from "./itensMagicos.js";
import { protecao, valorDoAtributo, reducaoTotal, deslocamentoTotal, iniciativaDaFicha, fichaNova, pvMaximo, pvCalculado } from "./skyfall.js";
import { acertosDoAtaque, efeitosDaFicha } from "./efeitos.js";

const base = () => ({ ...fichaNova("ficha:t"), atributos: { for: 2, des: 1, con: 0, int: 0, sab: 0, car: 0 }, deslocamento: "9 m" });
const anel = (equipado = true) => ({ id: "a1", nome: "Anel de Proteção", equipado, efeitos: { protFisicas: 1 } });

describe("itens mágicos (DoD)", () => {
  it("anel equipado soma +1 nas Proteções físicas, não nas mentais", () => {
    const sem = base();
    const com = { ...base(), itensMagicos: [anel()] };
    for (const p of ["for", "des", "con"]) assert.equal(protecao(com, p), protecao(sem, p) + 1);
    for (const p of ["int", "sab", "car"]) assert.equal(protecao(com, p), protecao(sem, p));
  });
  it("desequipado não soma", () => {
    const sem = base();
    const com = { ...base(), itensMagicos: [anel(false)] };
    assert.equal(protecao(com, "for"), protecao(sem, "for"));
    assert.equal(efeitosDosItens(com).length, 0);
  });
  it("atributos, Proteção de um atributo, redução, deslocamento, acerto, dano e iniciativa", () => {
    const item = { id: "m", nome: "Manoplas", equipado: true, efeitos: { atributos: { for: 1 }, prot: { des: 2 }, reducao: 1, desloc: 3, acerto: 1, danoAtaque: "1d6", iniciativa: 2 } };
    const f = { ...base(), itensMagicos: [item] };
    assert.equal(valorDoAtributo(f, "for"), 3);
    assert.equal(bonusDeAtributoDosItens(f, "for"), 1);
    assert.equal(protecao(f, "des") - protecao(base(), "des"), 2);
    assert.equal(reducaoTotal(f) - reducaoTotal(base()), 1);
    assert.equal(deslocamentoTotal(f).total, 12);
    assert.deepEqual(acertosDoAtaque(f, { nome: "Espada" }, {}).map((x) => x.valor), [1]);
    assert.equal(iniciativaDaFicha(f).valor - iniciativaDaFicha(base()).valor, 2);
    assert.ok(efeitosDaFicha(f).some((e) => e.item && e.danoAtaque === "1d6"));
    assert.equal(resumoDoItem(item), "+1 FOR · +1 Redução de dano · +3 m Deslocamento · +1 Acerto dos ataques · +2 Iniciativa · +2 Proteção de DES · +1d6 de dano nos ataques");
  });
  it("PV máximo do item soma no calculado e no digitado à mão", () => {
    const item = { id: "v", nome: "Amuleto", equipado: true, efeitos: { pv: 5 } };
    const calc = { ...base(), classe: "combatente" };
    assert.ok(pvCalculado(calc) > 0);
    assert.equal(pvMaximo({ ...calc, itensMagicos: [item] }) - pvMaximo(calc), 5);
    const manual = { ...base(), pvMaximoManual: "30" };
    assert.equal(pvMaximo(manual), 30);
    assert.equal(pvMaximo({ ...manual, itensMagicos: [item] }), 35);
    assert.equal(pvMaximo({ ...manual, itensMagicos: [{ ...item, equipado: false }] }), 30);
  });
  it("item novo vem equipado e vazio", () => {
    assert.deepEqual(novoItemMagico("x"), { id: "x", nome: "", descricao: "", equipado: true, efeitos: {} });
    assert.equal(resumoDoItem(novoItemMagico("x")), "");
  });
});
