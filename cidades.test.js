// Testes do módulo cidades.js: reposição idempotente das cidades semente
// (ex: Frontier, em Katalão) em quem já tinha point-kingdoms salvo.
// Roda com `node --test` (Node >=20, nativo, sem dependências) ou `npm test`.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { reporCidadesSemente, idsCidadesSemente, corrigirNomesCidades } from "./cidades.js";

const FRONTIER = {
  id: "frontier",
  name: "Frontier",
  description: "Cidade grande na fronteira nordeste, colada em Hoshon (Maxis).",
  link: "sidepoint/frontier.html",
};

const SEMENTES = [
  { id: "hetalion", name: "Hetalion", description: "", cities: [{ name: "Novolar", description: "Comunidade ningen." }] },
  { id: "katalao", name: "Katalão", description: "", cities: [FRONTIER] },
  { id: "maxis", name: "Maxis Power", description: "", cities: [] },
];

// point-kingdoms "salvo antes" de Frontier existir.
function reinosSalvos() {
  return [
    { id: "hetalion", name: "Hetalion", description: "Editada pelo usuário", cities: [{ name: "Novolar", description: "x" }] },
    { id: "katalao", name: "Katalão", description: "Katalão editado", cities: [{ name: "Capital", description: "y" }] },
    { id: "maxis", name: "Maxis Power", description: "", cities: [{ name: "Hoshon", description: "z" }] },
  ];
}

function katalao(reinos) {
  return reinos.find((k) => k.id === "katalao");
}

describe("idsCidadesSemente", () => {
  it("lista só as cidades semente com id", () => {
    assert.deepEqual(idsCidadesSemente(SEMENTES), ["frontier"]);
  });
});

describe("reporCidadesSemente", () => {
  it("adiciona Frontier em Katalão quando falta", () => {
    const out = reporCidadesSemente(reinosSalvos(), SEMENTES, []);
    const cidades = katalao(out).cities;
    assert.equal(cidades.length, 2);
    assert.equal(cidades[0].name, "Capital");
    assert.deepEqual(cidades[1], FRONTIER);
    assert.equal(katalao(out).description, "Katalão editado");
  });

  it("não duplica quando já existe pelo id", () => {
    const reinos = reinosSalvos();
    katalao(reinos).cities.push({ id: "frontier", name: "Frontier (renomeada)", description: "minha", link: "sidepoint/frontier.html" });
    const out = reporCidadesSemente(reinos, SEMENTES, []);
    assert.equal(out, reinos, "nada mudou → mesmo array");
    assert.equal(katalao(out).cities.length, 2);
  });

  it("não duplica quando existe pelo nome e completa id e link sem mexer na descrição", () => {
    const reinos = reinosSalvos();
    katalao(reinos).cities.push({ name: "frontier", description: "Descrição que o usuário escreveu" });
    const out = reporCidadesSemente(reinos, SEMENTES, []);
    const cidades = katalao(out).cities;
    assert.equal(cidades.length, 2);
    assert.deepEqual(cidades[1], {
      name: "frontier",
      description: "Descrição que o usuário escreveu",
      id: "frontier",
      link: "sidepoint/frontier.html",
    });
    // não muta a entrada
    assert.equal(katalao(reinos).cities[1].link, undefined);
  });

  it("respeita a lista de removidas", () => {
    const reinos = reinosSalvos();
    const out = reporCidadesSemente(reinos, SEMENTES, ["frontier"]);
    assert.equal(out, reinos);
    assert.equal(katalao(out).cities.length, 1);
  });

  it("lista de removidas inválida é tratada como vazia", () => {
    const out = reporCidadesSemente(reinosSalvos(), SEMENTES, null);
    assert.equal(katalao(out).cities.length, 2);
  });

  it("é idempotente: rodar duas vezes dá o mesmo resultado", () => {
    const uma = reporCidadesSemente(reinosSalvos(), SEMENTES, []);
    const duas = reporCidadesSemente(uma, SEMENTES, []);
    assert.equal(duas, uma);
    assert.deepEqual(duas, uma);

    const reinosNome = reinosSalvos();
    katalao(reinosNome).cities.push({ name: "Frontier", description: "d" });
    const a = reporCidadesSemente(reinosNome, SEMENTES, []);
    const b = reporCidadesSemente(a, SEMENTES, []);
    assert.equal(b, a);
  });

  it("não mexe em outros reinos", () => {
    const reinos = reinosSalvos();
    const out = reporCidadesSemente(reinos, SEMENTES, []);
    for (const id of ["hetalion", "maxis"]) {
      assert.equal(out.find((k) => k.id === id), reinos.find((k) => k.id === id));
    }
    // Novolar (semente sem id) não é reposta mesmo se faltar.
    const semNovolar = reinosSalvos();
    semNovolar[0].cities = [];
    const out2 = reporCidadesSemente(semNovolar, SEMENTES, []);
    assert.deepEqual(out2[0].cities, []);
  });

  it("não cria o reino se ele não existe nos dados salvos", () => {
    const reinos = reinosSalvos().filter((k) => k.id !== "katalao");
    const out = reporCidadesSemente(reinos, SEMENTES, []);
    assert.equal(out, reinos);
  });
});

describe("corrigirNomesCidades", () => {
  const RESUMO_RISEL = "Cidade de Suth marcada no mapa (grafia a confirmar); ainda sem descrição.";
  const SUTH = [
    {
      id: "suth",
      name: "Suth",
      cities: [
        { id: "suth_becelgeuse", name: "Belteguse", resumo: "novo B" },
        { id: "suth_risel", name: "Ringel", resumo: "novo R" },
      ],
    },
  ];
  const salvos = (cities) => [{ id: "suth", name: "Suth", cities }, { id: "maxis", name: "Maxis", cities: [{ id: "x", name: "Risel" }] }];

  it("troca nome e resumo antigos e mantém id, posição e o resto", () => {
    const entrada = salvos([{ id: "suth_risel", name: "Risel", resumo: RESUMO_RISEL, x: 10, y: 20 }]);
    const out = corrigirNomesCidades(entrada, SUTH);
    assert.deepEqual(out[0].cities, [{ id: "suth_risel", name: "Ringel", resumo: "novo R", x: 10, y: 20 }]);
    assert.equal(entrada[0].cities[0].name, "Risel", "não muta a entrada");
    assert.equal(out[1], entrada[1], "não mexe em outro reino");
  });

  it("preserva nome e resumo editados pelo usuário", () => {
    const entrada = salvos([{ id: "suth_risel", name: "Porto Risel", resumo: "meu texto" }]);
    assert.equal(corrigirNomesCidades(entrada, SUTH), entrada);
    const soNome = corrigirNomesCidades(salvos([{ id: "suth_becelgeuse", name: "Becelgeuse", resumo: "meu texto" }]), SUTH);
    assert.deepEqual(soNome[0].cities[0], { id: "suth_becelgeuse", name: "Belteguse", resumo: "meu texto" });
  });

  it("cidade antiga sem id não é duplicada pela reposição", () => {
    const out = reporCidadesSemente(corrigirNomesCidades(salvos([{ name: "Risel" }, { name: "Becelgeuse" }]), SUTH), SUTH, []);
    assert.deepEqual(out[0].cities.map((c) => [c.id, c.name]), [["suth_risel", "Ringel"], ["suth_becelgeuse", "Belteguse"]]);
  });

  it("cidade antiga com outro id troca o nome e não é duplicada", () => {
    const out = reporCidadesSemente(corrigirNomesCidades(salvos([{ id: "suth_becelgeuse", name: "Belteguse" }, { id: "risel", name: "Risel" }]), SUTH), SUTH, []);
    assert.deepEqual(out[0].cities.map((c) => c.name), ["Belteguse", "Ringel"]);
  });

  it("é idempotente e aceita entrada inválida", () => {
    const uma = corrigirNomesCidades(salvos([{ id: "suth_risel", name: "Risel" }]), SUTH);
    assert.equal(corrigirNomesCidades(uma, SUTH), uma);
    assert.equal(corrigirNomesCidades(null, SUTH), null);
  });
});
