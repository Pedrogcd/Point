import test from "node:test";
import assert from "node:assert/strict";
import { mesmoEstado, comNavegacao, navDoHistorico } from "./historicoNavegacao.js";

test("comNavegacao preserva as outras chaves do history.state", () => {
  assert.deepEqual(comNavegacao({ navDod: { aba: "mesa" } }, "navPoint", { tab: "home" }), { navDod: { aba: "mesa" }, navPoint: { tab: "home" } });
  assert.deepEqual(comNavegacao(null, "navPoint", { tab: "x" }), { navPoint: { tab: "x" } });
});

test("navDoHistorico lê só objetos da chave pedida", () => {
  assert.deepEqual(navDoHistorico({ navPoint: { tab: "a" } }, "navPoint"), { tab: "a" });
  assert.equal(navDoHistorico({ navPoint: "x" }, "navPoint"), null);
  assert.equal(navDoHistorico(null, "navPoint"), null);
  assert.equal(navDoHistorico({}, "navDod"), null);
});

test("mesmoEstado compara por valor", () => {
  assert.ok(mesmoEstado({ a: 1, b: null }, { a: 1, b: null }));
  assert.ok(!mesmoEstado({ a: 1 }, { a: 2 }));
  assert.ok(mesmoEstado(undefined, null));
});
