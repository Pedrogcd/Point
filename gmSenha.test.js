import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { senhaGmConfere, hashDaSenha, HASH_SENHA_GM, gmLiberadoNoNavegador, liberarGmNoNavegador, bloquearGmNoNavegador } from "./gmSenha.js";

// A senha de GM não fica no repositório (nem aqui). Para conferir a senha
// certa localmente: SENHA_GM_TESTE=<senha> node --test gmSenha.test.js
function memoria() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

describe("Senha de GM (07/12)", () => {
  it("senha errada não libera; hash tem 64 hex", async () => {
    assert.equal(await senhaGmConfere("senha-errada"), false);
    assert.equal(await senhaGmConfere(""), false);
    assert.match(HASH_SENHA_GM, /^[0-9a-f]{64}$/);
    assert.notEqual(await hashDaSenha("a"), await hashDaSenha("b"));
  });
  it("senha certa libera (só com SENHA_GM_TESTE)", { skip: !process.env.SENHA_GM_TESTE }, async () => {
    assert.equal(await senhaGmConfere(process.env.SENHA_GM_TESTE), true);
  });
  it("liberar e trancar no navegador", () => {
    const st = memoria();
    assert.equal(gmLiberadoNoNavegador(st), false);
    liberarGmNoNavegador(st);
    assert.equal(gmLiberadoNoNavegador(st), false, "sem a chave dos lores (navegador antigo) pede a senha");
    st.setItem("dod-lores-chave", "k");
    assert.equal(gmLiberadoNoNavegador(st), true);
    bloquearGmNoNavegador(st);
    assert.equal(gmLiberadoNoNavegador(st), false);
    st.setItem("point-gm-liberado", "true");
    assert.equal(gmLiberadoNoNavegador(st), false, "valor qualquer não libera");
  });
});

import { liberarGmComSenha, CHAVE_DOS_LORES } from "./gmSenha.js";
import { chaveDosLores } from "./dod/lores.js";
describe("Entrar no GM também destranca os lores (10/12)", () => {
  it("guarda a chave dos lores derivada da senha; trancar apaga as duas", async () => {
    const st = memoria();
    await liberarGmComSenha("qualquer", st);
    assert.ok(gmLiberadoNoNavegador(st));
    assert.equal(st.getItem(CHAVE_DOS_LORES), await chaveDosLores("qualquer"));
    assert.notEqual(st.getItem(CHAVE_DOS_LORES), HASH_SENHA_GM);
    bloquearGmNoNavegador(st);
    assert.equal(gmLiberadoNoNavegador(st), false);
    assert.equal(st.getItem(CHAVE_DOS_LORES), null);
  });
});
