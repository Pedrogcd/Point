import assert from "node:assert/strict";
import { EFEITOS, efeitosDaFicha, alternarSituacao } from "./efeitos.js";
import { HABILIDADES_DE_LEGADO } from "./legados.js";
import { HABILIDADES_DE_TRILHA } from "./trilhas.js";
import { HABILIDADES_DE_CLASSE } from "./habilidades.js";
import { HABILIDADES_DE_BENCAO } from "./bencaos.js";
import { protecao, pvCalculado, reducaoTotal, deslocamentoTotal, iniciativaDaFicha, extrasDoAtaque, bonusDeAtaque } from "./skyfall.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };
const CATALOGO = [...HABILIDADES_DE_LEGADO, ...HABILIDADES_DE_TRILHA, ...HABILIDADES_DE_CLASSE, ...HABILIDADES_DE_BENCAO];
const com = (...ids) => ids.map((id) => ({ id: `h-${id}`, catalogo: id, nome: CATALOGO.find((h) => h.id === id).nome }));

t("todo efeito aponta para um item do catálogo com o mesmo nome", () => {
  const ids = EFEITOS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of EFEITOS) {
    const h = CATALOGO.find((x) => x.id === e.id);
    assert.ok(h, e.id);
    assert.equal(h.nome, e.nome);
  }
});
t("fixos valem sozinhos; situacionais só ligados", () => {
  const f = { habilidades: com("leg-gnomo-couraca", "ben-a-terra-o-imovel-e-eterno"), reducaoDano: 2 };
  assert.equal(reducaoTotal(f), 3);
  assert.equal(reducaoTotal({ ...f, situacoes: alternarSituacao(f, "ben-a-terra-o-imovel-e-eterno") }), 4);
  assert.deepEqual(alternarSituacao({ situacoes: ["x"] }, "x"), []);
});
t("vale também para habilidade criada à mão com o mesmo nome", () => {
  assert.equal(efeitosDaFicha({ habilidades: [{ id: "a", nome: "corredor" }] }).length, 1);
});
t("PV de Resiliência da Mãe Terra e Resistir à Praga", () => {
  const f = { classe: "combatente", nivel: 4, atributos: {} };
  assert.equal(pvCalculado({ ...f, habilidades: com("leg-tora-resiliencia-da-mae-terra") }) - pvCalculado(f), 7);
  assert.equal(pvCalculado({ ...f, habilidades: com("leg-aetherideo-resistir-a-praga") }) - pvCalculado(f), 7);
});
t("Proteções físicas e mentais", () => {
  const f = { atributos: {}, habilidades: com("leg-elfe-pele-de-casca", "cls-mente-tranquila") };
  assert.equal(protecao(f, "des"), 11);
  assert.equal(protecao(f, "sab"), 11);
  const g = { atributos: {}, habilidades: com("leg-gorgon-forca-dos-cardumes"), situacoes: ["leg-gorgon-forca-dos-cardumes"] };
  assert.equal(protecao(g, "des"), 11);
  assert.equal(protecao(g, "for"), 10);
  assert.equal(bonusDeAtaque(g, { atributo: "for", proficiente: false }), 2);
});
t("deslocamento soma metros e mostra quadrados", () => {
  const f = { deslocamento: "9 m", habilidades: com("leg-gnomo-corredor", "leg-walshie-intrepido") };
  assert.deepEqual([deslocamentoTotal(f).total, deslocamentoTotal(f).texto], [13.5, "13,5 m (9 q)"]);
  assert.equal(deslocamentoTotal({ deslocamento: "9 m" }).bonus, 0);
});
t("iniciativa: +1d6 e troca para SAB", () => {
  const i = iniciativaDaFicha({ atributos: { sab: 3, des: 1 }, iniciativaOutro: 1, habilidades: com("ben-o-monitor-permanecer-vigilante", "leg-walshie-guarda-do-rebanho") });
  assert.deepEqual([i.atributo, i.valor, i.dados], ["sab", 4, ["1d6"]]);
  assert.equal(iniciativaDaFicha({ atributos: { des: 2 } }).atributo, "des");
});
t("dano: fixos em arma, situacionais só ligados", () => {
  const f = { habilidades: com("tri-necromante-energia-negativa", "ben-a-mare-forca-equivalente", "leg-gnomo-ataque-feroz") };
  assert.deepEqual(extrasDoAtaque(f, { arma: true }).map((x) => x.dados), ["2"]);
  assert.deepEqual(extrasDoAtaque(f, { arma: false }), []);
  const lig = { ...f, situacoes: ["ben-a-mare-forca-equivalente", "leg-gnomo-ataque-feroz"] };
  assert.deepEqual(extrasDoAtaque(lig, { arma: true }).map((x) => x.dados), ["2", "2", "1d6"]);
  assert.deepEqual(extrasDoAtaque(lig, { arma: false }).map((x) => x.dados), ["2"]);
});

console.log(`efeitos.test.js: ${n} ok`);
