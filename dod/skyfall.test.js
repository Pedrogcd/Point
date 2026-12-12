import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bonusDeProficiencia, protecao, pvMaximo, peMaximo, pvAtual, peAtual, bonusDaPericia, expressaoDoTeste, rotuloDoTeste,
  fichaNova, normalizarFicha, PERICIAS, LEGADOS, CLASSES, SOMBRA_INICIAL,
  atributoDoAtaqueComMotivo, ehLeve, ehDistancia, descritoresDeTroca, textoDoAtributoNoChat, modoDoAtaque, textoDoDanoNoChat, partesDoDano, parcelasDoDano, textoDasParcelas, previaDasParcelas, mediaEMaximo, textoDaMedia,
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
    assert.equal(LEGADOS.length, 16); // 11 do cap. 2 + 5 do cap. 7
    assert.equal(CLASSES.length, 3);
  });
});

import { dadosValidos, dobrarDados, bonusDeAtaque, expressaoDoAtaque, expressaoDoDano, resultadoNatural, custoTotal, motivoParaNaoUsar, textoDoUso } from "./skyfall.js";

describe("Ataques, habilidades e magias (DoD)", () => {
  const f = normalizarFicha({ ...fichaNova("ficha:a"), nivel: 5, atributos: { for: 3, des: 2, int: 4 }, atributoConjuracao: "int", pe: 10 });
  it("acerto: atributo + proficiência; conjuração usa o atributo-chave", () => {
    assert.equal(bonusDeAtaque(f, { atributo: "for", proficiente: true }), 6);
    assert.equal(bonusDeAtaque(f, { atributo: "des", proficiente: false }), 2);
    assert.equal(expressaoDoAtaque(f, { atributo: "chave", proficiente: true }, "desvantagem"), "2d20kl1+7");
  });
  it("dano: dados + atributo; crítico dobra os dados, não o modificador", () => {
    assert.equal(expressaoDoDano(f, { atributo: "for", dano: "1d8" }), "1d8+3");
    assert.equal(expressaoDoDano(f, { atributo: "for", dano: "1d4+1d6" }, { critico: true }), "2d4+2d6+3");
    assert.equal(expressaoDoDano(f, { atributo: "for", dano: "2d6", somaAtributo: false }), "2d6");
    assert.equal(expressaoDoDano(f, { atributo: "for", dano: "abc" }), null);
    assert.equal(dobrarDados("d8+2"), "2d8+2");
    assert.ok(dadosValidos("2d6+1d4+2") && !dadosValidos("2d6+x"));
    assert.deepEqual([resultadoNatural(20), resultadoNatural(1), resultadoNatural(7)], ["critico", "erro", null]);
  });
  it("custo em PE com modificações até o bônus de proficiência", () => {
    const h = { nome: "Raio", tipo: "magia", camada: "Superficial", custo: 2, efeito: "fogo", modificacoes: [{ id: "a", nome: "Ampliar", custo: 2, tipo: "ADICIONA" }, { id: "b", nome: "Duplo", custo: 2 }] };
    assert.deepEqual(custoTotal(h, ["a"]), { base: 2, extra: 2, total: 4, catarse: 0 });
    assert.equal(motivoParaNaoUsar(f, h, ["a"]), null);
    assert.match(motivoParaNaoUsar(f, h, ["a", "b"]), /limite/);
    assert.match(motivoParaNaoUsar({ ...f, pe: 1 }, h, []), /PE insuficiente/);
    assert.equal(textoDoUso(h, ["a"]), "usa Raio (Superficial) — 4 PE · Ampliar [ADICIONA]: fogo");
  });
});

import { pvCalculado, aptidoesDaFicha, bonusDaAptidao, dadoDeVida, progressao, bonusDaPericia as bonusPericia2 } from "./skyfall.js";
describe("Ficha no formato da folha em PDF (08/12)", () => {
  const emrys = normalizarFicha({ ...fichaNova("ficha:e"), classe: "especialista", nivel: 3, atributos: { des: 3, con: 2 }, protecoes: ["des", "sab"],
    pericias: { "Furtividade": "expert", "Cultura": "prof" }, periciaOutros: { "Cultura": 1 }, aptidoesLista: [{ nome: "Navegação", grau: "prof" }], pvMaximoManual: 27 });
  it("PV máximo anotado vale sobre o calculado", () => {
    assert.equal(pvCalculado(emrys), 24);
    assert.equal(pvMaximo(emrys), 27);
    assert.equal(pvMaximo({ ...emrys, pvMaximoManual: "" }), 24);
    assert.equal(pvMaximo({ ...emrys, pvMaximoManual: null }), 24);
  });
  it("perícias com expert e coluna OUTRO; aptidões com grau próprio", () => {
    assert.equal(bonusPericia2(emrys, "Furtividade"), 4);
    assert.equal(bonusPericia2(emrys, "Cultura"), 3);
    assert.equal(aptidoesDaFicha(emrys).length, 4);
    assert.equal(bonusDaAptidao(emrys, 0), 2);
    assert.equal(bonusDaAptidao(emrys, 3), 0);
    assert.equal(expressaoDoTeste(emrys, { atributo: "des", bonus: bonusDaAptidao(emrys, 0) }), "1d20+5");
  });
  it("dado de vida pela classe e progressão de 12 níveis", () => {
    assert.equal(dadoDeVida(emrys), "d8");
    assert.equal(dadoDeVida({ ...emrys, classe: "combatente" }), "d10");
    const p = progressao();
    assert.equal(p.length, 12);
    assert.deepEqual([p[0], p[4], p[11]], [{ nivel: 1, prof: 2, pe: 3 }, { nivel: 5, prof: 3, pe: 15 }, { nivel: 12, prof: 4, pe: 36 }]);
  });
  it("LEVE usa o maior entre FOR e DES no ataque e no dano (p. 229)", () => {
    const f = ficha({ nivel: 1, atributos: { for: 1, des: 3 } });
    const adaga = { atributo: "for", proficiente: true, dano: "1d4", descritores: "Perfurante, Arremessável, Leve", arma: true };
    assert.ok(ehLeve(adaga) && !ehLeve({ descritores: "Cortante, Pesada" }) && !ehLeve({ descritores: "Levemente" }));
    assert.deepEqual(atributoDoAtaqueComMotivo(f, adaga), { atributo: "des", motivo: "LEVE: maior entre FOR (1) e DES (3)" });
    assert.equal(bonusDeAtaque(f, adaga), 5);
    assert.equal(expressaoDoDano(f, adaga), "1d4+3");
    const forte = ficha({ nivel: 1, atributos: { for: 3, des: 1 } });
    assert.equal(atributoDoAtaqueComMotivo(forte, { ...adaga, atributo: "des" }).atributo, "for");
    assert.equal(atributoDoAtaqueComMotivo(f, { atributo: "for", descritores: "Cortante" }).atributo, "for");
    assert.equal(atributoDoAtaqueComMotivo(f, { atributo: "sab", descritores: "Leve" }).atributo, "sab");
  });
  it("ARREMESSÁVEL e COMPOSTO à distância; escolha manual vence o automático", () => {
    const f = ficha({ nivel: 1, atributos: { for: 3, des: 1 } });
    const lanca = { atributo: "des", proficiente: true, dano: "1d6", descritores: "Perfurante, Arremessável", alcance: "1,5 m / 6 m", arma: true };
    assert.equal(ehDistancia(lanca), false);
    assert.deepEqual(descritoresDeTroca(lanca), []);
    assert.equal(atributoDoAtaqueComMotivo(f, lanca).atributo, "des");
    const jogada = { ...lanca, modo: "distancia" };
    assert.deepEqual(atributoDoAtaqueComMotivo(f, jogada), { atributo: "for", motivo: "ARREMESSÁVEL: maior entre FOR (3) e DES (1)" });
    assert.equal(expressaoDoDano(f, jogada), "1d6+3");
    const arco = { atributo: "des", proficiente: true, dano: "1d8", descritores: "Perfurante, Composto, Disparável", alcance: "18 m", arma: true };
    assert.equal(ehDistancia(arco), true);
    assert.equal(atributoDoAtaqueComMotivo(f, arco).atributo, "des");
    assert.equal(atributoDoAtaqueComMotivo(f, arco, { dano: true }).atributo, "for");
    assert.equal(bonusDeAtaque(f, arco), 3);
    assert.equal(expressaoDoDano(f, arco), "1d8+3");
    const manual = { ...jogada, atributoManual: true };
    assert.deepEqual(atributoDoAtaqueComMotivo(f, manual), { atributo: "des", motivo: "escolha manual" });
    const adaga = { atributo: "for", descritores: "Perfurante, Arremessável, Leve", alcance: "1,5 m / 9 m" };
    assert.deepEqual(descritoresDeTroca(adaga), ["LEVE"]);
    assert.deepEqual(descritoresDeTroca({ ...adaga, modo: "distancia" }), ["ARREMESSÁVEL"]);
  });
  it("chat da Mesa: modo e atributo usado com o motivo", () => {
    const f = ficha({ nivel: 1, atributos: { for: 3, des: 0 } });
    const adaga = { atributo: "for", descritores: "Perfurante, Arremessável, Leve", alcance: "1,5 m / 9 m", dano: "1d4", arma: true };
    assert.equal(textoDoAtributoNoChat(f, adaga), "corpo a corpo · FOR +3 (LEVE)");
    assert.equal(textoDoAtributoNoChat(f, { ...adaga, modo: "distancia" }), "arremesso · FOR +3 (ARREMESSÁVEL)");
    assert.equal(textoDoAtributoNoChat(f, { ...adaga, modo: "distancia", atributoManual: true, atributo: "des" }), "arremesso · DES +0 (manual)");
    assert.equal(textoDoAtributoNoChat(f, { atributo: "des", descritores: "Composto, Disparável", alcance: "18 m", dano: "1d8", arma: true }), "à distância · DES +0 · dano com FOR +3 (COMPOSTO)");
    assert.equal(textoDoAtributoNoChat(f, { atributo: "for", descritores: "Cortante", alcance: "1,5 m", dano: "1d8" }), "corpo a corpo · FOR +3");
    assert.equal(modoDoAtaque({ alcance: "pessoal" }), "");
    assert.equal(textoDoDanoNoChat(f, adaga), "soma FOR +3 (LEVE)");
    assert.equal(textoDoDanoNoChat(f, { ...adaga, modo: "distancia" }), "soma FOR +3 (ARREMESSÁVEL)");
    assert.equal(textoDoDanoNoChat(f, { ...adaga, atributoManual: true, atributo: "des" }), "soma DES +0 (manual)");
    assert.equal(textoDoDanoNoChat(f, { atributo: "des", descritores: "Composto, Disparável", alcance: "18 m", dano: "1d8", arma: true }), "soma FOR +3 (COMPOSTO)");
    assert.equal(textoDoDanoNoChat(f, { ...adaga, somaAtributo: false }), "");
  });
  it("chat da Mesa: parcelas do dano com extras", async () => {
    const { rolarExpressao } = await import("../mesa.js");
    const f = ficha({ nivel: 1, atributos: { for: 3, des: 0 } });
    const espada = { atributo: "for", descritores: "Cortante", alcance: "1,5 m", dano: "1d8", arma: true };
    const extras = [{ dados: "1d6", rotulo: "Ataque Poderoso (Ampliar 15+)" }, { dados: "1d4", rotulo: "Fúria" }];
    const partes = partesDoDano(f, espada, extras);
    assert.deepEqual(partes.map((p) => p.rotulo), ["arma", "FOR", "Ataque Poderoso", "Fúria"]);
    const seq = [0.5, 0.0, 0.99]; let i = 0;
    const r = rolarExpressao("1d8+3+1d6+1d4", () => seq[i++]);
    const lista = parcelasDoDano(partes, r);
    assert.deepEqual(lista.map((x) => x.valor), [5, 3, 1, 4]);
    assert.equal(textoDasParcelas(lista), "5 arma + 3 FOR + 1 Ataque Poderoso + 4 Fúria");
    // crítico dobra os dados de cada parte
    const crit = partesDoDano(f, espada, extras, { critico: true });
    assert.deepEqual(crit.map((p) => p.expr), ["2d8", "3", "2d6", "2d4"]);
    const rc = rolarExpressao("2d8+3+2d6+2d4", () => 0);
    assert.equal(textoDasParcelas(parcelasDoDano(crit, rc)), "2 arma + 3 FOR + 2 Ataque Poderoso + 2 Fúria");
    // modificação repetida soma numa parcela só (×2); fixo 0 some
    const rep = parcelasDoDano([{ rotulo: "dados", expr: "1d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }, { rotulo: "INT", expr: "0" }], rolarExpressao("1d6+1d6+1d6", () => 0));
    assert.equal(textoDasParcelas(rep), "1 dados + 2 mod. +1 PE ×2");
    // magia de ataque: partesDano no lugar dos dados da arma, dobradas no crítico
    const raio = { atributo: "int", dano: "8d6+1d6", partesDano: [{ rotulo: "dados", expr: "8d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }], somaAtributo: false };
    assert.deepEqual(partesDoDano(f, raio, [], { critico: true }), [{ rotulo: "dados", expr: "16d6" }, { rotulo: "mod. +1 PE", expr: "2d6" }]);
    // prévia antes de rolar
    assert.equal(previaDasParcelas([{ rotulo: "dados", expr: "8d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }]), "8d6 + 2d6 mod. +1 PE ×2");
    assert.equal(previaDasParcelas([{ rotulo: "dados", expr: "1d8" }, { rotulo: "mod. +2 PE", expr: "1d8+1" }, { rotulo: "INT", expr: "3" }, { rotulo: "CON", expr: "0" }]), "1d8 + 1d8+1 mod. +2 PE + 3 INT");
    assert.equal(previaDasParcelas([{ rotulo: "dados", expr: "1d4" }, { rotulo: "FOR", expr: "-1" }]), "1d4 − 1 FOR");
    // média e máximo (crítico com dados dobrados; número fixo não dobra)
    const bola = [{ rotulo: "dados", expr: "8d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }, { rotulo: "mod. +1 PE", expr: "1d6" }];
    assert.deepEqual(mediaEMaximo(bola), { media: 35, maximo: 60 });
    assert.equal(textoDaMedia(bola, [{ expr: "16d6" }, { expr: "2d6" }, { expr: "2d6" }]), "média 35, máx. 60 · crítico: média 70, máx. 120");
    assert.equal(textoDaMedia([{ expr: "1d8" }, { expr: "1d8+1" }, { expr: "3" }]), "média 13, máx. 20");
    assert.equal(textoDaMedia([{ expr: "1d8" }]), "média 4,5, máx. 8");
    assert.equal(textoDaMedia([{ expr: "2d20kh1" }]), "");
    assert.deepEqual(mediaEMaximo([{ expr: "1d4-1" }]), { media: 1.5, maximo: 3 });
    // expressão que não bate com as partes: sem resumo
    assert.equal(parcelasDoDano(partes, rolarExpressao("1d8+3", () => 0)), null);
  });
});
