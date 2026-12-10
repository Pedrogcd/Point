import assert from "node:assert/strict";
import { ANTECEDENTES_DO_LIVRO, HABILIDADES_DE_ANTECEDENTE, ESCOLHAS_DO_ANTECEDENTE, antecedentePorNome } from "./antecedentes.js";
import { PERICIAS, grauNaPericia, protecoesAutomaticas, idiomasAutomaticos } from "./skyfall.js";
import { sincronizarHabilidades } from "./progressao.js";
import { pacoteInicial, porPacoteNaFicha, EQUIPAMENTO_DA_CLASSE, escolhaDoItem, ataqueDaArma } from "./equipamento.js";
import { rolarExpressao } from "../mesa.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };

t("20 antecedentes do livro, cada um completo", () => {
  assert.equal(ANTECEDENTES_DO_LIVRO.length, 20);
  for (const a of ANTECEDENTES_DO_LIVRO) {
  assert.ok(a.pagina >= 122 && a.pagina <= 128, a.nome);
  assert.ok(a.idiomas && a.equipamento && a.evento && a.caracteristica[0] && a.caracteristica[1], a.nome);
  assert.ok(!a.pericias || a.pericias.every((p) => PERICIAS.includes(p)), a.nome);
  }
  assert.equal(new Set(HABILIDADES_DE_ANTECEDENTE.map((h) => h.id)).size, HABILIDADES_DE_ANTECEDENTE.length);
  assert.equal(antecedentePorNome("agouro").nome, "Agouro");
});

t("escolher o antecedente põe a característica; perícia, Proteção e idioma somam", () => {
  let i = 0;
  const novoId = () => `h${i++}`;
  const hs = sincronizarHabilidades({ antecedente: "Estudioso Feérico", habilidades: [] }, novoId);
  assert.deepEqual(hs.map((h) => h.nome), ["Reconhecer Encantos"]);
  hs[0].escolhas = { pericia: ["Natureza"], protecao: ["int"] };
  const f = { nivel: 1, protecoes: [], habilidades: hs };
  assert.equal(grauNaPericia(f, "Natureza"), "prof");
  assert.deepEqual(Object.keys(protecoesAutomaticas(f)), ["int"]);
  assert.deepEqual(idiomasAutomaticos(f), ["élfico", "feérico"]);
  assert.equal(ESCOLHAS_DO_ANTECEDENTE["ant-erudito"][0].quantos, 2);
  assert.ok(!ESCOLHAS_DO_ANTECEDENTE["ant-heroi-do-povo"][0].opcoes);
  const ag = sincronizarHabilidades({ antecedente: "Agouro", habilidades: [] }, novoId).map((h) => h.nome);
  assert.deepEqual(ag, ["Sobrevivente", "Marcas Terríveis"]);
  const troca = sincronizarHabilidades({ antecedente: "Caçador", habilidades: sincronizarHabilidades({ antecedente: "Agouro", habilidades: [] }, novoId) }, novoId).map((h) => h.nome);
  assert.deepEqual(troca, ["Dia de Caçador"]);
});

t("equipamento inicial da classe e do antecedente vai para o inventário", () => {
  for (const a of ANTECEDENTES_DO_LIVRO) assert.ok(rolarExpressao(a.dinheiro), a.nome);
  for (const e of Object.values(EQUIPAMENTO_DA_CLASSE)) assert.ok(rolarExpressao(e.dinheiro));
  let i = 0;
  const novoId = () => `i${i++}`;
  const cls = pacoteInicial({ classe: "combatente" }, "classe");
  const r1 = porPacoteNaFicha({ moedas: { t: "5" }, itens: [{ id: "x", nome: "Corda" }] }, cls, { 0: 1, 1: 1 }, 12, novoId);
  assert.deepEqual(r1.itens.map((x) => [x.nome, x.qtd]), [["Corda", undefined], ["Armadura de couro batido", "1"], ["Arco longo", "1"], ["Aljava com flechas", "1"], ["Arma marcial (à escolha)", "2"], ["Besta leve", "1"], ["Bolsa com virotes", "1"]]);
  assert.equal(r1.itens.find((x) => x.nome === "Besta leve").vol, "2");
  assert.equal(r1.moedas.t, "17");
  assert.deepEqual(r1.equipamentoInicial, { classe: "combatente" });
  const dev = porPacoteNaFicha({}, pacoteInicial({ antecedente: "Devedor" }, "antecedente"), {}, 70, novoId);
  assert.deepEqual([dev.moedas.t, dev.itens[0].nome], ["70", "Dívida: T$ 700"]);
  assert.equal(pacoteInicial({ antecedente: "inventado" }, "antecedente"), null);
});

t("itens à escolha saem do compêndio e armas viram ataques", () => {
  assert.equal(escolhaDoItem("Kit de curandeiro"), null);
  assert.deepEqual(escolhaDoItem("Escudo leve ou pesado (à escolha)").opcoes[0].itens, ["Escudo leve", "Escudo pesado"]);
  const ate20 = escolhaDoItem("Arma simples (até T$ 20)").opcoes[0].itens;
  assert.ok(ate20.includes("Adaga") && !ate20.includes("Besta leve") && !ate20.includes("Ataque desarmado"));
  assert.deepEqual(escolhaDoItem("Arma simples ou marcial (à escolha)").opcoes.map((g) => g.grupo), ["Armas simples", "Armas marciais"]);
  let i = 0;
  const novoId = () => `x${i++}`;
  const adaga = ataqueDaArma({ classe: "ocultista" }, "Adaga", novoId);
  assert.deepEqual([adaga.atributo, adaga.dano, adaga.tipoDano, adaga.alcance, adaga.proficiente], ["for", "1d4", "Perfurante", "1,5 m / 9 m", true]);
  assert.equal(ataqueDaArma({ classe: "ocultista" }, "Espada longa", novoId).proficiente, false);
  assert.equal(ataqueDaArma({ classe: "combatente" }, "Arco longo", novoId).atributo, "des");
  assert.equal(ataqueDaArma({}, "Besta leve", novoId).atributo, "des");
  const p = pacoteInicial({ classe: "combatente" }, "classe");
  const r = porPacoteNaFicha({ classe: "combatente", ataques: [{ nome: "Besta leve" }] }, p, { 1: 1 }, null, novoId, { 1: "Espada longa", 2: "Montante" });
  assert.deepEqual(r.ataques.map((a) => a.nome), ["Besta leve", "Espada longa", "Montante"]);
  assert.deepEqual([r.armadura, r.armaduraRd], ["Cota de malha", "3"]);
  assert.ok(r.itens.some((x) => x.nome === "Montante" && x.vol === "5" || x.nome === "Montante"));
  const jur = porPacoteNaFicha({ antecedente: "Juramentado" }, pacoteInicial({ antecedente: "Juramentado" }, "antecedente"), {}, null, novoId, { 0: "Escudo pesado" });
  assert.deepEqual([jur.escudo, jur.escudoBonus, jur.ataques], ["Escudo pesado", "2", undefined]);
});

import { eventoAoTrocarAntecedente, eventoInicial, antecedentePorNome as porNome10 } from "./antecedentes.js";
import { normalizarFicha as normalizar10 } from "./skyfall.js";
const ev = (x) => porNome10(x).evento;
t("evento marcante: escolher antecedente preenche; trocar troca; texto do jogador fica", () => {
  assert.equal(eventoAoTrocarAntecedente("", "", "Agouro"), ev("Agouro"));
  assert.equal(eventoAoTrocarAntecedente(ev("Agouro"), "Agouro", "Agente de organização"), ev("Agente de organização"));
  assert.equal(eventoAoTrocarAntecedente("Meu irmão sumiu no mar.", "Agouro", "Agente de organização"), "Meu irmão sumiu no mar.");
  assert.equal(eventoAoTrocarAntecedente(ev("Agouro"), "Agouro", ""), "");
});
t("evento marcante: ficha antiga ganha o do antecedente; apagado de propósito fica vazio", () => {
  assert.equal(eventoInicial({ antecedente: "Agouro" }), ev("Agouro"));
  assert.equal(eventoInicial({ antecedente: "Agouro", eventoMarcante: "" }), "");
  assert.equal(normalizar10({ id: "x", antecedente: "Agouro" }).eventoMarcante, ev("Agouro"));
  assert.equal(normalizar10({ id: "x" }).eventoMarcante, "");
});

console.log(`antecedentes.test.js: ${n} ok`);
