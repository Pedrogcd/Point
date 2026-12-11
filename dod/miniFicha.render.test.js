// 11/12: a mini ficha da Mesa (DoD) rola testes e ataques e mostra a conta.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToString } from "react-dom/server";
import { loadAppModule } from "../renderTestUtils.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));

test("mini ficha: botões de teste e de ataque equipado, só com o rolador da Mesa", async () => {
  const { RolagemDod, RolagensNaMiniFicha } = await loadAppModule(path.join(AQUI, "MiniFichaRolagens.jsx"));
  const f = { id: "f1", nome: "Teste", nivel: 1, atributos: { des: 2 }, ataques: [{ id: "a1", nome: "Arco longo", atributo: "des", proficiente: true, dano: "1d8" }],
    itens: [{ id: "i1", nome: "Arco longo", estado: "equipado" }] };
  const sem = renderToString(React.createElement(RolagensNaMiniFicha, { f }));
  assert.equal(sem, "");
  const html = renderToString(React.createElement(RolagemDod.Provider, { value: { rolarNoChat: async () => null, gm: true } }, React.createElement(RolagensNaMiniFicha, { f })));
  assert.match(html, /data-rolagens-mini/);
  assert.match(html, /aria-label="Teste de Destreza"/);
  assert.match(html, /aria-label="Atacar com Arco longo"/);
  assert.match(html, /Arco longo<!-- --> <!-- -->\+4/);
});
