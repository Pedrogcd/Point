import assert from "node:assert/strict";
import { sugestaoPorNd, xpDaAmeaca, novaAmeaca, aplicarSugestao, sincronizarPadroes, protecao, pvMaximo, expressaoDoAtaque, expressaoDoDano, danoFixo,
  marcarRecarga, recargasUsadas, pedidoParaMesa, duplicarAmeaca, filtrarAmeacas, HABILIDADES_PADRAO, habilidadeDoPadrao, tabelaDeSugestao } from "./ameacas.js";
import { criarApiAmeacas } from "./ameacasApi.js";

let n = 0;
const t = async (nome, fn) => { await fn(); n++; };

await t("sugestão por ND segue as fichas do cap. 8", () => {
  assert.deepEqual([1, 2, 3, 4].map((nd) => sugestaoPorNd(nd).pv), [30, 45, 60, 75]);
  assert.equal(sugestaoPorNd(3).ataque, 5);
  assert.equal(sugestaoPorNd(3, "Simples").pv, 1);
  assert.equal(sugestaoPorNd(3, "Simples").dano, "7");
  assert.equal(sugestaoPorNd(12, "Chefão").pv, 330);
  assert.equal(sugestaoPorNd(12, "Chefão").dano, "3d12+6");
  assert.equal(tabelaDeSugestao().length, 16);
});

await t("XP da tabela 8-4", () => {
  assert.equal(xpDaAmeaca({ nd: 3, hierarquia: "Complexo" }), 70);
  assert.equal(xpDaAmeaca({ nd: 12, hierarquia: "Chefão" }), 5900);
  assert.equal(xpDaAmeaca({ nd: 1, hierarquia: "Simples" }), 5);
});

await t("nova ameaça já vem com padrões da hierarquia e um ataque sugerido", () => {
  const a = novaAmeaca({ nd: 3, hierarquia: "Chefão" });
  const nomes = a.habilidades.map((h) => h.nome);
  assert.ok(nomes.includes("Chefão") && nomes.includes("Resistência de Chefe") && nomes.includes("Deslocar-se"));
  const atq = a.habilidades.find((h) => h.ataque);
  assert.equal(atq.ataque.bonus, 5);
  assert.equal(a.pv, 120);
});

await t("arquétipos põem e tiram as habilidades padrão; variação escolhida fica", () => {
  let a = novaAmeaca({ nd: 2 });
  a = { ...a, arquetipos: ["Bruto", "Flanqueador"] };
  a.habilidades = sincronizarPadroes(a);
  assert.ok(a.habilidades.some((h) => h.padrao === "bruto") && a.habilidades.some((h) => h.padrao === "flanqueador-1d6"));
  // troca para +2d6: não ganha outro Flanqueador
  a.habilidades = a.habilidades.filter((h) => h.padrao !== "flanqueador-1d6").concat(habilidadeDoPadrao("flanqueador-2d6"));
  a.habilidades = sincronizarPadroes(a);
  assert.equal(a.habilidades.filter((h) => h.nome === "Flanqueador").length, 1);
  a = { ...a, arquetipos: ["Flanqueador"] };
  a.habilidades = sincronizarPadroes(a);
  assert.ok(!a.habilidades.some((h) => h.padrao === "bruto"));
  assert.ok(a.habilidades.some((h) => h.ataque), "ataque do mestre fica");
  const s = { ...novaAmeaca({ hierarquia: "Simples" }), arquetipos: ["Flanqueador"] };
  assert.ok(sincronizarPadroes(s).some((h) => h.padrao === "flanqueador-fixo"));
});

await t("mudar ND acompanha PV, redução e ataques não editados", () => {
  const a = novaAmeaca({ nd: 1 });
  const editado = { ...a, habilidades: [...a.habilidades, { id: "x", cat: "A", nome: "Garra", ataque: { bonus: 9, dano: "1d4" } }] };
  const b = aplicarSugestao(editado, { nd: 5 });
  assert.equal(b.pv, 95);
  assert.equal(b.habilidades.find((h) => h.nome === "Ataque").ataque.bonus, 7);
  assert.equal(b.habilidades.find((h) => h.nome === "Garra").ataque.bonus, 9);
});

await t("proteções, PV e rolagens", () => {
  const a = { nd: 5, atributos: { des: 3, for: 1 }, protProf: ["DES"], protecoes: { FOR: 20 } };
  assert.equal(protecao(a, "DES"), 16);
  assert.equal(protecao(a, "FOR"), 20);
  assert.equal(protecao(a, "CON"), 10);
  assert.equal(pvMaximo({ hierarquia: "Simples", pv: 40 }), 1);
  const h = { ataque: { bonus: 5, dano: "2d8+3" } };
  assert.equal(expressaoDoAtaque(h), "1d20+5");
  assert.equal(expressaoDoDano(h), "2d8+3");
  assert.equal(danoFixo({ ataque: { dano: "7" } }), 7);
  assert.equal(expressaoDoDano({ ataque: { dano: "7" } }), null);
});

await t("recarga por token, pedido para a Mesa, duplicar e filtro", () => {
  let a = { id: "A", nome: "Lobo", tamanho: "Grande", hierarquia: "Complexo", pv: 60 };
  a = marcarRecarga(a, "tok1", "h1", true);
  assert.deepEqual(recargasUsadas(a, "tok1"), ["h1"]);
  assert.deepEqual(recargasUsadas(marcarRecarga(a, "tok1", "h1", false), "tok1"), []);
  assert.deepEqual(pedidoParaMesa(a, 4), { ameacaId: "A", nome: "Lobo", url: null, tamanho: 2, pvMax: 60, quantidade: 4 });
  const d = duplicarAmeaca({ ...a, habilidades: [{ id: "h1", nome: "x" }] });
  assert.equal(d.id, null); assert.notEqual(d.habilidades[0].id, "h1"); assert.deepEqual(d.recargas, {});
  const l = filtrarAmeacas([{ nome: "Zé", nd: 3, tipo: "Humanoide" }, { nome: "Árvore", nd: 1, tipo: "Planta" }], { busca: "arv" });
  assert.deepEqual(l.map((x) => x.nome), ["Árvore"]);
  assert.ok(HABILIDADES_PADRAO.every((h) => h.texto && h.cat));
});

await t("API local exige a chave e guarda", async () => {
  const mem = {}; const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const api = criarApiAmeacas(null, st);
  await assert.rejects(api.listar(""));
  const s = await api.salvar("k", { nome: "Lobo" });
  assert.ok(s.id);
  assert.equal((await api.listar("k")).length, 1);
  await api.apagar("k", s.id);
  assert.equal((await api.listar("k")).length, 0);
});


await t("dificuldade escala a sugestão e a ficha (ida e volta)", async () => {
  const { DIFICULDADES } = await import("./ameacas.js");
  assert.deepEqual(DIFICULDADES.map((d) => d.id), ["Fácil", "Padrão", "Difícil", "Mortal"]);
  assert.deepEqual(sugestaoPorNd(4, "Complexo", "Padrão"), sugestaoPorNd(4));
  assert.equal(sugestaoPorNd(4, "Complexo", "Mortal").pv, 115);
  assert.equal(sugestaoPorNd(4, "Complexo", "Mortal").dano, "3d8+5");
  assert.equal(sugestaoPorNd(4, "Complexo", "Fácil").ataque, 5);
  assert.equal(sugestaoPorNd(3, "Simples", "Difícil").dano, "9");
  const a = novaAmeaca({ nd: 4 });
  const m = aplicarSugestao(a, { dificuldade: "Mortal" });
  assert.equal(m.dificuldade, "Mortal"); assert.equal(m.pv, 115); assert.equal(m.habilidades.find((h) => h.ataque).ataque.bonus, 8);
  const v = aplicarSugestao(m, { dificuldade: "Padrão" });
  assert.equal(v.pv, 75); assert.equal(v.habilidades.find((h) => h.ataque).ataque.dano, "2d8+3");
  // ND novo segue a dificuldade escolhida.
  assert.equal(aplicarSugestao(m, { nd: 5 }).pv, sugestaoPorNd(5, "Complexo", "Mortal").pv);
});

// Bestiário: todas as fichas do cap. 8 abrem como ficha válida.
{
  const { BESTIARIO } = await import("./bestiario.js");
  assert.ok(BESTIARIO.length >= 40);
  const ids = new Set();
  for (const b of BESTIARIO) {
    assert.ok(!ids.has(b.id), b.id); ids.add(b.id);
    assert.ok(b.nd >= 1 && b.nd <= 16, b.nome);
    assert.ok(["Simples", "Complexo", "Chefão"].includes(b.hierarquia), b.nome);
    assert.ok(b.hierarquia !== "Simples" || b.pv === 1, b.nome);
    for (const k of ["for", "des", "con", "int", "sab", "car"]) assert.equal(typeof b.atributos[k], "number", b.nome + k);
    for (const h of b.habilidades) {
      assert.ok(h && h.nome && ["P", "A", "B", "R"].includes(h.cat), b.nome + JSON.stringify(h));
      if (h.padrao) assert.ok(HABILIDADES_PADRAO.some((p) => p.id === h.padrao), h.padrao);
      if (h.ataque?.dano && /d/.test(h.ataque.dano)) assert.ok(/^[0-9d+-]+$/.test(expressaoDoDano(h) || ""), b.nome + h.nome + h.ataque.dano);
    }
    // Sincronizar não duplica os padrões que o livro já traz.
    const s = sincronizarPadroes(b).filter((h) => h.padrao);
    assert.equal(new Set(s.map((h) => h.padrao)).size, s.length, b.nome);
  }
  n++;
}
console.log(`ameacas.test.js: ${n} ok`);
