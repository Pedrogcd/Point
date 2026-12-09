import assert from "node:assert/strict";
import { HABILIDADES_DE_TRILHA, gruposDaTrilha, trilhaParaFicha, PAGINA_DA_TRILHA, CATEGORIAS_DE_TRILHA } from "./trilhas.js";
import { TRILHAS } from "./skyfall.js";
import { sincronizarHabilidades, habilidadesAutomaticas, ganhoDoNivel, recursosDaClasse , escolhasDaFicha, PERICIA_DA_ARTIMANHA, travaDaOpcao, preRequisitoDe } from "./progressao.js";
import { HABILIDADES_DE_LEGADO } from "./legados.js";
import { HABILIDADES_DE_CLASSE } from "./habilidades.js";
import { PERICIAS } from "./skyfall.js";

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

t("escolhas do livro: vagas, quantidades e opções", () => {
  const f = { classe: "combatente", nivel: 6, trilha: "Alquimista", legado: "Gnomo", habilidades: [] };
  const v = Object.fromEntries(escolhasDaFicha(f).map((x) => [x.id, x]));
  assert.equal(v["estilo"].quantos, 1);
  assert.equal(v["facanhas"].quantos, 2);
  assert.equal(v["talento-adquirido"].quantos, 2);
  assert.deepEqual(v["talento-adquirido"].niveis, [4, 6, 8, 10, 12]);
  assert.ok(v["talento-de-legado"].opcoes.every((o) => o.h.legado === "Gnomo" && o.h.grupo === "Talento"));
  assert.ok(v["herancas-gnomicas"] && v["trilha-Fórmula"] && !v["estilo-avancado"]);
  // um talento de legado na ficha conta na vaga de legado, não no adquirido
  const tal = v["talento-de-legado"].opcoes[0].h.id;
  const w = Object.fromEntries(escolhasDaFicha({ ...f, habilidades: [{ catalogo: tal }] }).map((x) => [x.id, x]));
  assert.deepEqual(w["talento-de-legado"].escolhidas, [tal]);
  assert.equal(w["talento-adquirido"].escolhidas.length, 0);
  const e = Object.fromEntries(escolhasDaFicha({ classe: "especialista", nivel: 9, trilha: "Assassino", habilidades: [] }).map((x) => [x.id, x]));
  assert.equal(e["talento-especializado"].quantos, 2);
  assert.equal(e["especialidade"].quantos, 1);
  assert.equal(escolhasDaFicha({ classe: "ocultista", nivel: 1 })[0].id, "tradicao");
});

t("Artimanhas travam fora das perícias em que a ficha é expert", () => {
  const arts = HABILIDADES_DE_CLASSE.filter((h) => h.grupo === "Artimanha");
  assert.equal(Object.keys(PERICIA_DA_ARTIMANHA).length, arts.length);
  assert.ok(arts.every((h) => PERICIAS.includes(PERICIA_DA_ARTIMANHA[h.id])));
  const f = { classe: "especialista", nivel: 1, pericias: { "Furtividade": "expert", "Cultura": "prof" } };
  assert.equal(travaDaOpcao(f, { id: "cls-artimanha-de-furtividade" }), null);
  assert.match(travaDaOpcao(f, { id: "cls-artimanha-de-cultura" }), /expert em Cultura.*proficiente/);
  assert.match(travaDaOpcao(f, { id: "cls-amedrontar" }), /Intimidação.*sem proficiência/);
  assert.equal(travaDaOpcao(f, { id: "cls-ataque-especializado" }), null);
});

t("talentos travam pelo pré-requisito (classe, herança, outra habilidade)", () => {
  const acha = (l, nome) => l.find((h) => h.nome === nome);
  const truque = acha(HABILIDADES_DE_TRILHA, "Truque de Pacto");
  assert.deepEqual(preRequisitoDe(truque), { tipo: "classe", valor: "ocultista" });
  assert.match(travaDaOpcao({ classe: "combatente" }, truque), /Ocultista \(a ficha é Combatente\)/);
  assert.equal(travaDaOpcao({ classe: "ocultista" }, truque), null);
  const soro = acha(HABILIDADES_DE_LEGADO, "Soro Restaurador");
  assert.match(travaDaOpcao({ heranca: "Bufonin" }, soro), /herança Ranin/);
  assert.equal(travaDaOpcao({ heranca: "ranin" }, soro), null);
  assert.equal(preRequisitoDe(acha(HABILIDADES_DE_LEGADO, "Catalisar Elementos na Derme")).valor, "Ranin");
  const disp = acha(HABILIDADES_DE_TRILHA, "Disparo Potencializado");
  assert.match(travaDaOpcao({ habilidades: [] }, disp), /Disparo Arcano/);
  assert.equal(travaDaOpcao({ habilidades: [{ nome: "Disparador Arcano", efeito: 'Aprende o truque "Disparo Arcano".' }] }, disp), null);
  assert.equal(travaDaOpcao({ habilidades: [{ nome: "Disparo Arcano" }] }, disp), null);
  assert.equal(preRequisitoDe(acha(HABILIDADES_DE_TRILHA, "Especialista em Arma Apta")), null);
});

console.log(`trilhas.test.js: ${n} ok`);
