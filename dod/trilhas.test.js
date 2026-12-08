import assert from "node:assert/strict";
import { HABILIDADES_DE_TRILHA, gruposDaTrilha, trilhaParaFicha, PAGINA_DA_TRILHA, CATEGORIAS_DE_TRILHA } from "./trilhas.js";
import { TRILHAS } from "./skyfall.js";
import { sincronizarHabilidades, habilidadesAutomaticas, ganhoDoNivel, recursosDaClasse } from "./progressao.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };

t("toda trilha do app tem catálogo, página e categoria", () => {
  for (const tr of TRILHAS) {
    assert.ok(HABILIDADES_DE_TRILHA.some((h) => h.trilha === tr && h.grupo === "Inicial"), tr);
    assert.ok(HABILIDADES_DE_TRILHA.some((h) => h.trilha === tr && h.grupo === "Avançada"), tr);
    assert.ok(HABILIDADES_DE_TRILHA.some((h) => h.trilha === tr && h.grupo === "Talento"), tr);
    assert.ok(PAGINA_DA_TRILHA[tr] >= 156, tr);
    assert.ok(Object.values(CATEGORIAS_DE_TRILHA).some((l) => l.includes(tr)), tr);
  }
});
t("ids únicos e páginas no capítulo de trilhas", () => {
  const ids = HABILIDADES_DE_TRILHA.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const h of HABILIDADES_DE_TRILHA) {
    assert.ok(h.pagina >= 156 && h.pagina <= 208, h.id);
    assert.ok(TRILHAS.includes(h.trilha), h.id);
    if (h.prereq) assert.ok(["combatente", "especialista", "ocultista"].includes(h.prereq), h.id);
    for (const m of h.modificacoes) assert.ok(m.id.startsWith(h.id), m.id);
  }
});
t("grupos: inicial primeiro, talento por último", () => {
  const g = gruposDaTrilha("Pactuado");
  assert.equal(g[0], "Inicial");
  assert.equal(g[g.length - 1], "Talento");
  assert.ok(g.includes("Invocação de pacto"));
});
t("trilhaParaFicha guarda o catálogo e o grupo com o nome da trilha", () => {
  const h = HABILIDADES_DE_TRILHA.find((x) => x.nome === "Finta Maliciosa");
  const f = trilhaParaFicha(h, (p) => `${p}-1`);
  assert.equal(f.catalogo, h.id);
  assert.equal(f.grupo, "Malandro · Inicial");
  assert.equal(f.trilha, undefined);
  assert.equal(f.ataque.atributo, "car");
});

let seq = 0;
const novoId = (p) => `${p}-${++seq}`;
const nomes = (l) => l.map((h) => h.nome);

t("progressão: classe até o nível, trilha no 2º e no 7º", () => {
  const f = { classe: "combatente", trilha: "Pactuado", nivel: 3, habilidades: [] };
  const l = sincronizarHabilidades(f, novoId);
  assert.ok(nomes(l).includes("Ataque Poderoso"));
  assert.ok(nomes(l).includes("Só um Arranhão"));
  assert.ok(!nomes(l).includes("Atacar em Sequência"));
  assert.ok(nomes(l).includes("Poder do Pacto"));
  assert.ok(!nomes(l).includes("Pacto Reforçado"));
  assert.ok(l.every((h) => h.automatica));
  const f7 = { ...f, nivel: 7, habilidades: l };
  const l7 = sincronizarHabilidades(f7, novoId);
  assert.ok(nomes(l7).includes("Pacto Reforçado"));
  assert.ok(nomes(l7).includes("Atacar em Sequência"));
  assert.equal(sincronizarHabilidades({ ...f7, habilidades: l7 }, novoId), null);
});
t("nível 1 sem trilha; trocar de classe tira só o automático", () => {
  const f = { classe: "ocultista", trilha: "Malandro", nivel: 1, habilidades: [{ id: "x", nome: "Minha", catalogo: "cls-ataque-poderoso" }] };
  const l = sincronizarHabilidades(f, novoId);
  assert.ok(nomes(l).includes("Ocultismo"));
  assert.ok(!nomes(l).includes("Atacante Malicioso"));
  const l2 = sincronizarHabilidades({ ...f, classe: "especialista", habilidades: l }, novoId);
  assert.ok(!nomes(l2).includes("Ocultismo"));
  assert.ok(nomes(l2).includes("Ataque Especializado"));
  assert.ok(nomes(l2).includes("Minha"), "o que o jogador pôs fica");
});
t("o que o jogador removeu não volta", () => {
  const f = { classe: "combatente", nivel: 1, habilidades: [] };
  const l = sincronizarHabilidades(f, novoId);
  const id = l.find((h) => h.nome === "Ataque Poderoso").catalogo;
  const sem = l.filter((h) => h.catalogo !== id);
  const l2 = sincronizarHabilidades({ ...f, nivel: 3, habilidades: sem, autoRemovidas: [id] }, novoId);
  assert.ok(!nomes(l2).includes("Ataque Poderoso"));
  assert.ok(nomes(l2).includes("Só um Arranhão"));
});
t("texto da progressão e recursos pela tabela", () => {
  const f = { classe: "especialista", trilha: "Assassino", nivel: 8 };
  assert.equal(ganhoDoNivel(f, 2), "Trilha (Assassino)");
  assert.equal(ganhoDoNivel(f, 7), "Trilha Avançada (Assassino), Evasão Especializada");
  assert.deepEqual(recursosDaClasse(f), [["Ataque Especializado", "1d10"]]);
  assert.deepEqual(recursosDaClasse({ classe: "ocultista", nivel: 9 }), [["Truques conhecidos", "5"], ["Camada de magia", "Profunda"]]);
  assert.equal(ganhoDoNivel({}, 2), "Trilha");
  assert.equal(habilidadesAutomaticas({}).length, 0);
});

console.log(`trilhas.test.js: ${n} ok`);
