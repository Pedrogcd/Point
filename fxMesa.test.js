import { test } from "node:test";
import assert from "node:assert/strict";
import { ELEMENTOS_FX, FORMAS_FX, normalizarEfeitoFx, objetoDeEfeito, efeitosFixosDoPlano, auraDoToken, desenhosDoEfeito, duracaoDoEfeito, tempoDeVoo } from "./fxMesa.js";
import { TIPOS_DO_TABULEIRO, SISTEMA_DOD, SISTEMA_POINT, objetosDaCena } from "./mesa.js";

test("fx: 10 elementos e 4 formas; só o DoD liga os efeitos", () => {
  assert.equal(ELEMENTOS_FX.length, 10);
  assert.deepEqual(FORMAS_FX.filter((f) => !f.oculta).map((f) => f.id), ["pontual", "projetil", "area", "aura"]);
  assert.equal(SISTEMA_DOD.efeitos, true);
  assert.ok(!SISTEMA_POINT.efeitos);
  assert.ok(TIPOS_DO_TABULEIRO.includes("efeito"));
});

test("fx: broadcast aceita só explosão e projétil com elemento conhecido", () => {
  assert.equal(normalizarEfeitoFx({ id: "a", forma: "area", elemento: "fogo" }), null);
  assert.equal(normalizarEfeitoFx({ id: "a", forma: "pontual", elemento: "lava" }), null);
  assert.equal(normalizarEfeitoFx({ forma: "pontual", elemento: "fogo" }), null);
  const p = normalizarEfeitoFx({ id: "a", forma: "projetil", elemento: "gelo", x: 0, y: 0, x2: "140", y2: 0, cena: "c1" });
  assert.deepEqual([p.x2, p.y2, p.cena], [140, 0, "c1"]);
});

test("fx: área e aura viram objetos do plano; a aura segue o token", () => {
  assert.equal(objetoDeEfeito({ id: "e", forma: "area", elemento: "fogo", x: 1, y: 2, r: 0 }), null);
  assert.equal(objetoDeEfeito({ id: "e", forma: "aura", elemento: "fogo" }), null);
  const area = objetoDeEfeito({ id: "e1", forma: "area", elemento: "fogo", x: 10, y: 20, r: 105 });
  const aura = objetoDeEfeito({ id: "e2", forma: "aura", elemento: "sagrado", tokenId: "t1" });
  const orfa = objetoDeEfeito({ id: "e3", forma: "aura", elemento: "sombra", tokenId: "sumiu" });
  const token = { id: "t1", tipo: "imagem", x: 100, y: 200, w: 70, h: 70 };
  const fixos = efeitosFixosDoPlano([area, aura, orfa, token]);
  assert.deepEqual(fixos.map((f) => f.id), ["e1", "e2"]);
  assert.deepEqual([fixos[1].x, fixos[1].y], [135, 235]);
  assert.equal(auraDoToken([aura], "t1", "sagrado").id, "e2");
  assert.equal(auraDoToken([aura], "t1", "fogo"), null);
  // pertence ao plano em que foi criado
  assert.deepEqual(objetosDaCena([{ ...area, cena: "c2" }], "principal"), []);
});

test("fx: todo elemento desenha em toda forma, igual em toda tela", () => {
  for (const el of ELEMENTOS_FX) {
    const voo = { id: `p-${el.id}`, forma: "projetil", elemento: el.id, x: 0, y: 0, x2: 420, y2: 0, t0: 0 };
    const casos = [
      [{ id: `x-${el.id}`, forma: "pontual", elemento: el.id, x: 0, y: 0, t0: 0 }, 300],
      [voo, tempoDeVoo(voo) / 2],
      [voo, tempoDeVoo(voo) + 300],
      [{ id: `a-${el.id}`, forma: "area", elemento: el.id, x: 0, y: 0, r: 140 }, 5000],
      [{ id: `u-${el.id}`, forma: "aura", elemento: el.id, x: 0, y: 0, r: 40 }, 5000],
    ];
    for (const [ef, t] of casos) {
      const a = desenhosDoEfeito(ef, t, 70);
      assert.ok(a.length >= 2, `${el.id} ${ef.forma}`);
      assert.deepEqual(desenhosDoEfeito(ef, t, 70), a);
      for (const d of a) assert.ok(Number.isFinite(d.o) && d.o >= 0 && d.o <= 1.0001, `${el.id} ${ef.forma} opacidade`);
    }
  }
});

test("fx: explosão some depois da duração; projétil dura o voo + a explosão", () => {
  const ef = { id: "x", forma: "pontual", elemento: "fogo", x: 0, y: 0, t0: 0 };
  assert.equal(desenhosDoEfeito(ef, duracaoDoEfeito(ef) + 50).length, 0);
  const longe = { id: "p", forma: "projetil", elemento: "fogo", x: 0, y: 0, x2: 70 * 9, y2: 0 };
  assert.equal(tempoDeVoo(longe, 70), 1000);
  assert.equal(duracaoDoEfeito(longe, 70), 2500);
});

test("fx: rajada enche cone, linha, círculo e quadrado e some no fim", () => {
  assert.equal(normalizarEfeitoFx({ id: "r", forma: "rajada", elemento: "fogo", x: 0, y: 0, x2: 140, y2: 0 }), null);
  for (const area of ["cone", "linha", "circulo", "quadrado"]) {
    const ef = normalizarEfeitoFx({ id: `r-${area}`, forma: "rajada", area, elemento: "raio", x: 0, y: 0, x2: 140, y2: 0, g: 70 });
    assert.equal(ef.area, area);
    const a = desenhosDoEfeito({ ...ef, t0: 0 }, 500, 70);
    assert.ok(a.length > 10, area);
    for (const d of a.filter((d) => d.k === "c" && d.cor !== "none")) {
      assert.ok(d.x > -150 && d.x < 300 && d.y > -200 && d.y < 200, `${area} dentro`);
    }
    assert.equal(desenhosDoEfeito({ ...ef, t0: 0 }, duracaoDoEfeito(ef) + 50, 70).length, 0);
  }
});
