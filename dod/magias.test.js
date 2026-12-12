import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAGIAS, magiasPrincipais, magiaPorNome, paraFicha, CAMADAS_DE_MAGIA, TIPOS_DE_MAGIA } from "./magias.js";
import { dadosValidos, TIPOS_DE_DANO, custoTotal, motivoParaNaoUsar, ataqueComMods, rolagemComMods, ampliacoesAtivas, expressaoDoDano, textoDoUso } from "./skyfall.js";

describe("catálogo de magias", () => {
  it("traz as 90 magias do livro e as habilidades que elas concedem", () => {
    assert.equal(magiasPrincipais().length, 90);
    const porCamada = Object.fromEntries(CAMADAS_DE_MAGIA.map((c) => [c, magiasPrincipais().filter((m) => m.camada === c).length]));
    assert.deepEqual(porCamada, { Truque: 18, Superficial: 36, Rasa: 24, Profunda: 12 });
    assert.equal(new Set(MAGIAS.map((m) => m.id)).size, MAGIAS.length);
  });
  it("cada magia tem dados válidos, tipo e página", () => {
    for (const m of MAGIAS) {
      assert.ok(TIPOS_DE_MAGIA.includes(m.tipoMagia), m.nome);
      assert.ok(m.pagina >= 271 && m.pagina <= 302, m.nome);
      assert.ok(["A", "B", "R", "L", "N"].includes(m.execucao), m.nome);
      if (m.ataque?.dano) assert.ok(dadosValidos(m.ataque.dano), m.nome);
      if (m.ataque?.tipoDano) assert.ok(TIPOS_DE_DANO.includes(m.ataque.tipoDano), m.nome);
      if (m.rolagem) assert.ok(dadosValidos(m.rolagem.dados), m.nome);
      for (const x of m.modificacoes) {
        if (x.dano) assert.ok(dadosValidos(x.dano), `${m.nome} ${x.id}`);
        if (x.danoBase) assert.ok(dadosValidos(x.danoBase), `${m.nome} ${x.id}`);
      }
      for (const s of m.subs || []) assert.ok(magiaPorNome(s)?.de === m.nome, `${m.nome} → ${s}`);
    }
  });
  it("pôr na ficha copia a magia e as habilidades que vêm junto", () => {
    let n = 0;
    const l = paraFicha(magiaPorNome("Armamento Espectral"), (p) => `${p}-${++n}`);
    assert.deepEqual(l.map((h) => h.nome), ["Armamento Espectral", "Golpe Espectral"]);
    assert.deepEqual(l.map((h) => h.id), ["hab-1", "hab-2"]);
    assert.equal(l[0].catalogo, "armamento-espectral");
    assert.equal(l[1].de, "Armamento Espectral");
    l[0].modificacoes[0].custo = 99;
    assert.equal(magiaPorNome("Armamento Espectral").modificacoes[0].custo, 1);
  });
});

describe("usar magia com modificações", () => {
  const f = { nivel: 5, atributos: { int: 3 }, atributoConjuracao: "int", pe: 15, catarse: 1 };
  it("modificação repetida soma custo e dados", () => {
    const bola = magiaPorNome("Bola de Fogo");
    const m1 = bola.modificacoes[0].id;
    assert.deepEqual(custoTotal(bola, [m1, m1]), { base: 4, extra: 2, total: 6, catarse: 0 });
    assert.equal(ataqueComMods(bola, [m1, m1]).dano, "8d6+1d6+1d6");
    assert.equal(expressaoDoDano(f, ataqueComMods(bola, [m1, m1])), "8d6+1d6+1d6");
    assert.deepEqual(ataqueComMods(bola, [m1, m1]).partesDano.map((p) => p.rotulo), ["dados", "mod. +1 PE", "mod. +1 PE"]);
    assert.equal(ataqueComMods(bola, []).partesDano, undefined);
    assert.equal(expressaoDoDano(f, ataqueComMods(bola, [bola.modificacoes[1].id])), "12d6");
    assert.match(textoDoUso(bola, [m1, m1]), /\+1 PE \[ADICIONA\] ×2/);
  });
  it("camada vale de graça e catarse gasta catarse", () => {
    const raio = magiaPorNome("Corrente Psiônica");
    const [ampl, r, p, c] = raio.modificacoes.map((m) => m.id);
    assert.equal(custoTotal(raio, [r]).total, 0);
    assert.equal(ataqueComMods(raio, [p]).dano, "1d6+2d6");
    assert.deepEqual(custoTotal(raio, [c]), { base: 0, extra: 0, total: 0, catarse: 1 });
    assert.equal(motivoParaNaoUsar(f, raio, [c]), null);
    assert.match(motivoParaNaoUsar({ ...f, catarse: 0 }, raio, [c]), /Catarse insuficiente/);
    assert.deepEqual(ampliacoesAtivas(raio, 16).map((m) => m.id), [ampl]);
    assert.deepEqual(ampliacoesAtivas(raio, 12), []);
    assert.deepEqual(ampliacoesAtivas(raio, undefined), []); // 12/12: sem d20 natural, nada amplia
  });
  it("cura e dardos rolam sem ataque", () => {
    const cura = magiaPorNome("Curar Ferimentos");
    const rc = rolagemComMods(f, cura, [cura.modificacoes[0].id]);
    assert.deepEqual({ ...rc, partes: undefined }, { expressao: "1d8+1d8+1+3", vezes: 1, rotulo: "cura", partes: undefined });
    assert.deepEqual(rc.partes, [{ rotulo: "dados", expr: "1d8" }, { rotulo: "mod. +2 PE", expr: "1d8+1" }, { rotulo: "INT", expr: "3" }]);
    assert.equal(rolagemComMods(f, cura, []).partes, undefined);
    const mm = magiaPorNome("Mísseis Mágicos de Clebinho");
    assert.equal(rolagemComMods(f, mm, [mm.modificacoes[0].id]).vezes, 5);
  });
});
