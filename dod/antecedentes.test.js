import assert from "node:assert/strict";
import { ANTECEDENTES_DO_LIVRO, HABILIDADES_DE_ANTECEDENTE, ESCOLHAS_DO_ANTECEDENTE, antecedentePorNome } from "./antecedentes.js";
import { PERICIAS, grauNaPericia, protecoesAutomaticas, idiomasAutomaticos } from "./skyfall.js";
import { sincronizarHabilidades } from "./progressao.js";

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

console.log(`antecedentes.test.js: ${n} ok`);
