import assert from "node:assert/strict";
import { INVOCACOES, invocacoesDisponiveis, podeInvocar, novaInvocacao, cargasDaInvocacao, cargasMaxDaInvocacao, invocacoesAposCena, invocacoesParaMesa, bonusDoAtaqueMagico, invocacaoPorId, ferasDaInvocacao } from "./invocacoes.js";
import { descansoDaFicha } from "./progressao.js";
import { bonusDeProficiencia, nivelDaFicha } from "./skyfall.js";
import { MAGIAS } from "./magias.js";
import { HABILIDADES_DE_TRILHA } from "./trilhas.js";
import { expressaoDoDanoDaFera } from "./companheiros.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };
const hab = (...nomes) => nomes.map((nome, i) => ({ id: `h${i}`, nome }));
const sem = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

t("toda invocação aponta para uma magia ou habilidade do catálogo", () => {
  const nomes = new Set([...MAGIAS, ...HABILIDADES_DE_TRILHA].map((x) => sem(x.nome)));
  for (const x of INVOCACOES) assert.ok(nomes.has(sem(x.fonte)), x.fonte);
});

t("aparecem só as da ficha; máximo por tipo (reanimados = proficiência)", () => {
  const f = { nivel: 5, habilidades: hab("Armamento Espectral", "Reanimar Corpos"), invocacoes: [] };
  assert.deepEqual(invocacoesDisponiveis(f).map((x) => x.id), ["armamento-espectral", "reanimado"]);
  const g = { ...f, invocacoes: [novaInvocacao(f, "armamento-espectral"), novaInvocacao(f, "reanimado"), novaInvocacao(f, "reanimado")] };
  assert.equal(podeInvocar(g, "armamento-espectral"), false);
  assert.equal(podeInvocar(g, "reanimado"), true); // prof 3
  assert.equal(podeInvocar({ ...g, invocacoes: [...g.invocacoes, novaInvocacao(g, "reanimado")] }, "reanimado"), false);
  assert.equal(novaInvocacao({ invocacoes: [{ tipo: "reanimado" }] }, "reanimado").nome, "Reanimado 2");
});

t("cargas = bônus de proficiência (ou o máx digitado); ataque mágico = conjuração + prof", () => {
  const f = { nivel: 1, atributoConjuracao: "car", atributos: { car: 3 }, habilidades: hab("Armamento Espectral") };
  const i = { id: "a", tipo: "armamento-espectral", cargasPerdidas: 1 };
  assert.equal(cargasMaxDaInvocacao(f, i), 2); assert.equal(cargasDaInvocacao(f, i), 1);
  assert.equal(cargasMaxDaInvocacao(f, { ...i, cargasMax: "9" }), 9);
  assert.equal(bonusDoAtaqueMagico(f), 5);
  assert.equal(invocacaoPorId("armamento-espectral").acoes(f)[0].dano, "1d8+3");
  assert.equal(invocacaoPorId("reanimado").acoes({ habilidades: hab("Energia Negativa") })[0].dano, "1d8+2");
  assert.equal(invocacaoPorId("familiar").acoes(f, { escolha: "Defensor" }).length, 0);
  for (const x of INVOCACOES) for (const a of x.acoes(f, {})) assert.ok(expressaoDoDanoDaFera(a.dano), `${x.id} ${a.nome}`);
});

t("fim da cena tira as de uma cena; reanimado e familiar ficam", () => {
  const f = { nivel: 1, habilidades: [], invocacoes: [{ id: "1", tipo: "armamento-espectral" }, { id: "2", tipo: "reanimado" }, { id: "3", tipo: "familiar" }] };
  assert.deepEqual(invocacoesAposCena(f).map((i) => i.id), ["2", "3"]);
  assert.deepEqual(descansoDaFicha(f, "cena").invocacoes.map((i) => i.id), ["2", "3"]);
  assert.equal(invocacoesAposCena({ invocacoes: [{ id: "2", tipo: "reanimado" }] }), null);
});

t("Mesa: Gosma é Grande (2×2) e leva as cargas", () => {
  const f = { id: "F", nivel: 1, invocacoes: [{ id: "g", tipo: "gosma-acida", nome: "Gosminha" }] };
  const [m] = invocacoesParaMesa(f);
  assert.deepEqual([m.id, m.fichaId, m.nome, m.lado, m.cargas.max], ["g", "F", "Gosminha", 2, 2]);
});

t("Montaria Arcana: fera de ND até 2 (+ND com a modificação), some no descanso longo", () => {
  const f = { id: "F", nivel: 5, habilidades: hab("Montaria Arcana"), invocacoes: [] };
  const m = novaInvocacao(f, "montaria-arcana");
  assert.deepEqual(ferasDaInvocacao(f, m).map((x) => x.id), ["cavalo", "libelula-gigante"]);
  assert.deepEqual(ferasDaInvocacao(f, { ...m, ndExtra: 2 }).map((x) => x.id), ["cavalo", "libelula-gigante"]);
  const g = { ...f, invocacoes: [{ ...m, escolha: "cavalo" }] };
  const a = invocacaoPorId("montaria-arcana").acoes(g, g.invocacoes[0]);
  assert.deepEqual([a[0].nome, a[0].bonus, a[0].dano, a[0].tipoDano], ["Cascos", 4, "3d8+2", "CONTUNDENTE"]);
  assert.equal(invocacoesAposCena(g, "descanso"), null);
  assert.deepEqual(invocacoesAposCena(g, "longo"), []);
  assert.equal(invocacoesParaMesa(g)[0].lado, 2);
});

t("Familiar Maior: dobro de cargas, +1d6 por proficiência, some no descanso se não for permanente", () => {
  const f = { id: "F", nivel: 5, habilidades: hab("Familiar Maior de Telaril"), invocacoes: [] };
  const fm = { ...novaInvocacao(f, "familiar-maior"), escolha: "lobo" };
  const p = bonusDeProficiencia(nivelDaFicha(f));
  assert.equal(cargasMaxDaInvocacao(f, fm), 2 * p);
  assert.ok(ferasDaInvocacao(f, fm).every((x) => x.nd <= p));
  const a = invocacaoPorId("familiar-maior").acoes(f, fm);
  assert.ok(a[0].dano.endsWith(`+${p}d6`));
  const g = { ...f, invocacoes: [fm] };
  assert.equal(invocacoesAposCena(g, "cena"), null);
  assert.deepEqual(invocacoesAposCena(g, "descanso"), []);
  assert.equal(invocacoesAposCena({ ...f, invocacoes: [{ ...fm, permanente: true }] }, "longo"), null);
});

console.log(`invocacoes.test.js: ${n} ok`);
