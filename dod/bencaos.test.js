import assert from "node:assert/strict";
import { DEUSAS, NOMES_DAS_DEUSAS, HABILIDADES_DE_BENCAO, bencaosDaDeusa, bencaoParaFicha } from "./bencaos.js";
import { sincronizarHabilidades, habilidadesAutomaticas, resumoAutomatico } from "./progressao.js";
import { pvCalculado, rolagemComMods } from "./skyfall.js";
import { magiaPorNome } from "./magias.js";
import { buscarNoCompendio } from "./compendio.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };
let seq = 0;
const novoId = () => `id${++seq}`;

t("dez Deusas, cada uma com três bênçãos e um Canalizar Divindade", () => {
  assert.equal(DEUSAS.length, 10);
  for (const d of NOMES_DAS_DEUSAS) {
    assert.equal(bencaosDaDeusa(d).length, 3, d);
    assert.equal(HABILIDADES_DE_BENCAO.filter((h) => h.deusa === d && h.grupo === "Canalizar Divindade").length, 1, d);
  }
});
t("ids únicos, páginas 209–216, sub-habilidades presas a uma bênção da Deusa", () => {
  const ids = HABILIDADES_DE_BENCAO.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const h of HABILIDADES_DE_BENCAO) {
    assert.ok(h.pagina >= 209 && h.pagina <= 216, h.id);
    assert.equal(h.origem, "BEN");
    if (h.grupo === "Bênçãos") assert.ok(bencaosDaDeusa(h.deusa).includes(h.bencao), h.id);
    if (h.magia) assert.ok(magiaPorNome(h.magia), h.magia);
  }
});
t("bencaoParaFicha tira campos do catálogo e prefixa o grupo", () => {
  const h = HABILIDADES_DE_BENCAO.find((x) => x.nome === "Compartilhar a Dor");
  const p = bencaoParaFicha(h, novoId);
  assert.equal(p.catalogo, h.id);
  assert.equal(p.grupo, "A Caridade · Bênçãos");
  assert.ok(!("deusa" in p) && !("bencao" in p));
  assert.equal(p.execucao, "R");
});
t("marcar bênçãos põe elas, as habilidades e a magia que dão", () => {
  const f = { deusa: "A Fúria", bencaos: ["Chamas da Vingança"], habilidades: [] };
  const nomes = sincronizarHabilidades(f, novoId).map((h) => h.nome);
  assert.ok(nomes.includes("Chamas da Vingança") && nomes.includes("Engolfar em Chamas da Vingança"));
  assert.ok(!nomes.includes("Alimento das Chamas"));
  const v = sincronizarHabilidades({ deusa: "A Vida", bencaos: ["Abraço d'A Vida"], habilidades: [] }, novoId).map((h) => h.nome);
  assert.ok(v.includes("Curar Ferimentos"));
});
t("desmarcar ou trocar a Deusa tira o que veio sozinho", () => {
  const f = { deusa: "A Maré", bencaos: ["Em Constante Movimento"], habilidades: [] };
  const a = sincronizarHabilidades(f, novoId);
  const b = sincronizarHabilidades({ ...f, deusa: "A Morte", bencaos: [], habilidades: a }, novoId);
  assert.deepEqual(b, []);
});
t("Canalizar Divindade só com Devoto a partir do 2º nível", () => {
  const f = { deusa: "A Ordem", bencaos: [], trilha: "Devoto", classe: "ocultista", nivel: 1 };
  assert.ok(!habilidadesAutomaticas(f).some((x) => x.h.grupo === "Canalizar Divindade"));
  assert.ok(habilidadesAutomaticas({ ...f, nivel: 2 }).some((x) => x.h.nome === "Canalizar Divindade: A Ordem"));
  assert.ok(!habilidadesAutomaticas({ ...f, nivel: 2, trilha: "Alquimista" }).some((x) => x.h.grupo === "Canalizar Divindade"));
  assert.ok(resumoAutomatico({ ...f, nivel: 2 }).bencao.length === 1);
});
t("Corpo São e Mente Sã soma 1 PV por nível", () => {
  const f = { classe: "combatente", nivel: 3, atributos: {} };
  assert.equal(pvCalculado({ ...f, deusa: "A Vida", bencaos: ["Corpo São e Mente Sã"] }) - pvCalculado(f), 3);
});
t("busca do compêndio acha Deusas e bênçãos", () => {
  assert.ok(buscarNoCompendio("O Prêmio").some((r) => r.secao === "trilhas"));
  assert.ok(buscarNoCompendio("Monitor").length > 0);
});

t("Abraço d'A Vida soma +1d8 na cura de Curar Ferimentos (automática ou à mão)", () => {
  const f = { deusa: "A Vida", bencaos: ["Abraço d'A Vida"], classe: "ocultista", nivel: 1, atributos: { int: 2 }, atributoConjuracao: "int" };
  const auto = sincronizarHabilidades({ ...f, habilidades: [] }, novoId).find((h) => h.nome === "Curar Ferimentos");
  const r = rolagemComMods(f, auto, []);
  assert.equal(r.expressao, "1d8+1d8+2");
  assert.match(r.rotulo, /Abraço d'A Vida/);
  const mao = { ...magiaPorNome("Curar Ferimentos"), catalogo: "curar-ferimentos" };
  assert.equal(rolagemComMods(f, mao, [mao.modificacoes[0].id]).expressao, "1d8+1d8+1+1d8+2");
  assert.equal(rolagemComMods({ ...f, bencaos: [] }, auto, []).expressao, "1d8+2");
  assert.equal(rolagemComMods({ ...f, deusa: "A Morte" }, auto, []).expressao, "1d8+2");
});

console.log(`bencaos.test.js: ${n} ok`);
