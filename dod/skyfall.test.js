import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bonusDeProficiencia, protecao, pvMaximo, peMaximo, pvAtual, peAtual, bonusDaPericia, expressaoDoTeste, rotuloDoTeste,
  fichaNova, normalizarFicha, PERICIAS, LEGADOS, CLASSES, SOMBRA_INICIAL,
} from "./skyfall.js";

const ficha = (extra = {}) => normalizarFicha({ ...fichaNova("ficha:t"), ...extra });

describe("Ficha Skyfall (DoD)", () => {
  it("bônus de proficiência por nível", () => {
    assert.deepEqual([1, 4, 5, 8, 9, 12].map(bonusDeProficiencia), [2, 2, 3, 3, 4, 4]);
  });
  it("Proteção = 10 + atributo + proficiência (se proficiente)", () => {
    const f = ficha({ atributos: { des: 3 }, protecoes: ["des"] });
    assert.equal(protecao(f, "des"), 15);
    assert.equal(protecao(f, "for"), 10);
  });
  it("PV pela média da classe e PE 3 por nível", () => {
    assert.equal(pvMaximo(ficha({ classe: "combatente", atributos: { con: 2 } })), 12);
    assert.equal(pvMaximo(ficha({ classe: "combatente", nivel: 5, atributos: { con: 2 } })), 44);
    assert.equal(pvMaximo(ficha({ classe: "especialista", nivel: 3, atributos: { con: 1 } })), 9 + 2 * 6);
    assert.equal(pvMaximo(ficha({ classe: "ocultista", nivel: 2, atributos: { con: -1 } })), 5 + 3);
    assert.equal(pvMaximo(ficha()), null, "sem classe");
    assert.equal(peMaximo(ficha({ nivel: 4 })), 12);
  });
  it("recursos atuais: vazio = cheio, limitados ao máximo", () => {
    const f = ficha({ classe: "combatente" });
    assert.equal(pvAtual(f), 10);
    assert.equal(pvAtual({ ...f, pv: 99 }), 10);
    assert.equal(peAtual({ ...f, pe: -3 }), 0);
  });
  it("teste: atributo + proficiência (2× expert), com vantagem", () => {
    const f = ficha({ nivel: 5, atributos: { des: 3 }, pericias: { Furtividade: "expert", Percepção: "prof" } });
    assert.equal(bonusDaPericia(f, "Furtividade"), 6);
    assert.equal(expressaoDoTeste(f, { atributo: "des", pericia: "Furtividade", vantagem: "vantagem" }), "2d20kh1+9");
    assert.equal(expressaoDoTeste(f, { atributo: "for", pericia: "Percepção", vantagem: "desvantagem" }), "2d20kl1+3");
    assert.equal(expressaoDoTeste(ficha({ atributos: { for: -1 } }), { atributo: "for" }), "1d20-1");
    assert.equal(rotuloDoTeste({ atributo: "sab", pericia: "Intuição" }), "Sabedoria (Intuição)");
  });
  it("normalização: limites, perícias válidas, sombra inicial", () => {
    const f = normalizarFicha({ id: "ficha:x", nivel: 40, atributos: { for: 9, des: -9 }, pericias: { Voar: "prof", Medicina: "mestre", Natureza: "prof" }, catarse: 8 });
    assert.equal(f.nivel, 12);
    assert.deepEqual([f.atributos.for, f.atributos.des], [4, -4]);
    assert.deepEqual(f.pericias, { Natureza: "prof" });
    assert.equal(f.catarse, 5);
    assert.equal(fichaNova("ficha:n").sombra, SOMBRA_INICIAL);
    assert.equal(PERICIAS.length, 16);
    assert.equal(LEGADOS.length, 11);
    assert.equal(CLASSES.length, 3);
  });
});
