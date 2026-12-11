import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HABILIDADES_DE_CLASSE, gruposDaClasse, habilidadePorId, habilidadeParaFicha } from "./habilidades.js";
import { magiaPorNome } from "./magias.js";
import { dadosValidos, ataquePoderoso, dadoEspecializado, resolverDados, valorFixo, extrasDoAtaque, camadaDaFicha, modsAutomaticas, rolagemComMods } from "./skyfall.js";

describe("catálogo de habilidades de classe", () => {
  it("tem as três classes, ids únicos e páginas do capítulo 2", () => {
    const porClasse = (c) => HABILIDADES_DE_CLASSE.filter((h) => h.classe === c).length;
    assert.ok(porClasse("combatente") >= 35 && porClasse("especialista") >= 35 && porClasse("ocultista") >= 15);
    assert.equal(new Set(HABILIDADES_DE_CLASSE.map((h) => h.id)).size, HABILIDADES_DE_CLASSE.length);
    for (const h of HABILIDADES_DE_CLASSE) {
      assert.ok(h.pagina >= 131 && h.pagina <= 152, h.nome);
      assert.ok(h.efeito || h.acerto, h.nome);
      if (h.passiva) assert.equal(h.custo, 0, h.nome);
      if (h.ataque?.dano) assert.ok(dadosValidos(h.ataque.dano), h.nome);
    }
  });
  it("grupos começam pelos níveis e terminam nos talentos", () => {
    const g = gruposDaClasse("combatente");
    assert.equal(g[0], "Nível 1");
    assert.equal(g.at(-1), "Talento de Combatente");
  });
  it("pôr na ficha gera id novo e guarda a origem", () => {
    const h = habilidadeParaFicha(habilidadePorId("cls-so-um-arranhao"), () => "hab-x");
    assert.equal(h.id, "hab-x");
    assert.equal(h.catalogo, "cls-so-um-arranhao");
    assert.equal(h.classe, undefined);
  });
});

describe("regras automáticas de classe", () => {
  it("Ataque Poderoso e Ataque Especializado sobem com o nível", () => {
    assert.deepEqual([1, 3, 6, 9, 12].map(ataquePoderoso), [
      { ampliar: 15, dado: "d6" }, { ampliar: 15, dado: "d8" }, { ampliar: 12, dado: "d8" }, { ampliar: 12, dado: "d10" }, { ampliar: 10, dado: "d10" }]);
    assert.deepEqual([1, 4, 8, 12].map(dadoEspecializado), ["1d6", "1d8", "1d10", "1d12"]);
  });
  it("extras entram só quando a ficha tem a habilidade e a condição bate", () => {
    const poderoso = { auto: "ataquePoderoso" };
    const f = { nivel: 6, habilidades: [poderoso] };
    assert.deepEqual(extrasDoAtaque(f, { arma: true, natural: 12 }).map((x) => x.dados), ["1d8"]);
    assert.deepEqual(extrasDoAtaque(f, { arma: true, natural: 11 }), []);
    assert.deepEqual(extrasDoAtaque(f, { arma: false, natural: 20 }), []);
    assert.deepEqual(extrasDoAtaque({ ...f, habilidades: [poderoso, { auto: "golpeMaisPoderoso" }] }, { arma: true, natural: 15 }).map((x) => x.dados), ["2d8"]);
    const esp = { nivel: 4, habilidades: [{ auto: "ataqueEspecializado" }] };
    assert.deepEqual(extrasDoAtaque(esp, { vantagem: "vantagem" }).map((x) => x.dados), ["1d8"]);
    assert.deepEqual(extrasDoAtaque(esp, { vantagem: "" }), []);
  });
  it("dados com valores da ficha", () => {
    const f = { nivel: 5, classe: "combatente", atributos: { con: 2 } };
    assert.equal(resolverDados(f, "{prof}{dv}+{con}+{prof}"), "3d10+2+3");
    assert.equal(resolverDados({ ...f, atributos: { con: -1 } }, "1d8+{con}"), "1d8-1");
    assert.equal(resolverDados({ ...f, atributos: {} }, "1d8+{con}"), "1d8");
    assert.equal(valorFixo(resolverDados(f, "{nivel}")), 5);
    assert.equal(valorFixo("1d6"), null);
    const conv = habilidadePorId("cls-convergencia-estelar");
    assert.equal(rolagemComMods(f, conv, [conv.modificacoes[0].id]).expressao, "3+3");
  });
  it("Ocultista nível 5 já usa a [RASA] dos truques sozinha; nível 9, a [PROFUNDA]", () => {
    const disparo = magiaPorNome("Disparo Arcano");
    assert.equal(camadaDaFicha({ classe: "ocultista", nivel: 5 }), "Rasa");
    assert.deepEqual(modsAutomaticas({ classe: "ocultista", nivel: 5 }, disparo), [disparo.modificacoes[0].id]);
    assert.deepEqual(modsAutomaticas({ classe: "ocultista", nivel: 9 }, disparo), [disparo.modificacoes[1].id]);
    assert.deepEqual(modsAutomaticas({ classe: "ocultista", nivel: 2 }, disparo), []);
    assert.deepEqual(modsAutomaticas({ classe: "combatente", nivel: 9, camadaMaxima: "Rasa" }, disparo), [disparo.modificacoes[0].id]);
  });
});
