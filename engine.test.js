// Suíte de testes do motor de combate do Point (universo Amaranth).
// Roda com `node --test` (Node >=20, nativo, sem dependências) ou `npm test`.
// Valida engine.js regra por regra contra docs/SISTEMA_MAGIA.md (modelo de
// combate novo, 14/10) e SISTEMA.md (o que não mudou). Usa Math.random
// mockado (t.mock.method) pra ter dados controlados.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  PROFICIENCIAS_DEFAULT, PROFICIENCIAS_LIST, PROC_ABILITIES, BASE_ATTACK_TYPES, ACERTOS_POR_TIPO,
  GRADE_VALUE, GRADE_ORDER, grauNumero, STAT_LIST, STAT_BASE_DEFAULTS, STAT_PROF_LINK,
  attrBonus, computeMaxHP, computeMaxSP, computeMaxMana, MANA_MIN, MANA_MAX, quebrarMana, repararMana,
  limiarDaHabilidade, findTriggeredProc, computeStat, computeAcertoTipo,
  rollSuccessDice, migrateBrigaProfKey, defaultAttacksForCharacter,
  temDescritor, limiarAtaque, LIMIAR_SUCESSO, LIMIAR_BLINDADO, rolarComSortudo,
  extraDeManaMagica, diceBaseMagica, diceAtaqueFisico, diceAtaqueMagico,
  diceAtaqueAlquimia, diceAtaqueConstructo,
  contagemOficiosMagicos,
  resolveRolagemDefesa, determinarFerimento, aplicarFerimentos, resolveAtaque,
  resolveAtaqueEmArea, descritoresEfetivosDoAtaque, grauSangramento, ferimentosDoAtaque,
  grauQueimadura, resolveQueimadura, LIMIAR_QUEIMADURA, LIMIAR_QUEIMADURA_BLINDADO,
  grauDescritorNumerico, grauPreciso, grauEsmagador, descontoDePrecisoEsmagador, dadoExtraFurtivo, comVantagem, dadosDoOcultarPresenca, resolveOcultarPresenca, temOcultarPresenca, grauEnvenenamento, grauCarga,
  LIMIAR_ENVENENAMENTO, resolveEnvenenamento, resolveSangramento, resolveCarga, grauResistente, grauLetal, aplicarCargasNaRolagem, cargasDepoisDaRolagem, resolveDrenante,
  grauFirme, grauAgil, grauSelado, grauLento, quebrarSP, repararSP,
  aplicarAzarado, cancelarSortudoAzarado, fontesDoDescritor, sortudoDoAtacante, diceRecuperacaoMana,
} from "./engine.js";

const SOCO = BASE_ATTACK_TYPES.find((a) => a.id === "soco");
const ARMA_BRANCA = BASE_ATTACK_TYPES.find((a) => a.id === "arma_branca");

function makeCharacter(overrides = {}) {
  return {
    id: "test",
    atributosGerais: {
      forca: "E", destreza: "E", vigor: "E",
      carisma: "E", manipulacao: "E", compostura: "E",
      inteligencia: "E", perspicacia: "E", resolucao: "E",
    },
    proficiencias: { ...PROFICIENCIAS_DEFAULT },
    statBase: {},
    statTemp: {},
    statLinks: {},
    procs: [],
    descritores: [],
    itens: { armadura: [] },
    ...overrides,
  };
}

function withAttrs(character, attrs) {
  return { ...character, atributosGerais: { ...character.atributosGerais, ...attrs } };
}
function withProfs(character, profs) {
  return { ...character, proficiencias: { ...character.proficiencias, ...profs } };
}
function withDescritores(character, descritores) {
  return { ...character, descritores };
}

// Converte uma sequência de valores de dado (1-10) numa função de Math.random
// que devolve esses valores em ordem, na ordem exata em que o motor os
// consome (dado d = Math.floor(Math.random()*10)+1, então usamos (d-0.5)/10
// pra cair sempre dentro do bucket certo). Lança erro se o motor pedir mais
// dados do que os que foram enfileirados.
function queuedRandom(sequence) {
  let i = 0;
  return () => {
    if (i >= sequence.length) {
      throw new Error(`queuedRandom: pediu mais dados (${i + 1}) do que os ${sequence.length} enfileirados`);
    }
    const v = sequence[i++];
    return (v - 0.5) / 10;
  };
}

function mockDice(t, sequence) {
  t.mock.method(Math, "random", queuedRandom(sequence));
}

// ---------------------------------------------------------------------------
// attrBonus / computeMaxHP / computeMaxSP / computeMaxMana
// ---------------------------------------------------------------------------

describe("attrBonus", () => {
  it("converte grau em bônus E=0, D=1, C=2, B=3, A=4", () => {
    assert.equal(attrBonus("E"), 0);
    assert.equal(attrBonus("D"), 1);
    assert.equal(attrBonus("C"), 2);
    assert.equal(attrBonus("B"), 3);
    assert.equal(attrBonus("A"), 4);
  });
  it("trata grau ausente/inválido como E (bônus 0)", () => {
    assert.equal(attrBonus(undefined), 0);
    assert.equal(attrBonus("Z"), 0);
  });
});

describe("computeMaxHP / computeMaxSP", () => {
  it("HP = 2 + bônus de Vigor", () => {
    assert.equal(computeMaxHP(makeCharacter()), 2); // Vigor E
    assert.equal(computeMaxHP(withAttrs(makeCharacter(), { vigor: 5 })), 6);
  });
  it("25/11: Persistente (passiva de combate aposentada) não dá mais +1 HP/SP", () => {
    const semPersistente = makeCharacter();
    const comPersistente = { ...makeCharacter(), procs: ["persistente"] };
    assert.equal(computeMaxHP(comPersistente), computeMaxHP(semPersistente));
    assert.equal(computeMaxSP(comPersistente), computeMaxSP(semPersistente));
  });
  // "sp_maximo_1" (22/10, docs/revisao/racas-site.json — Mana Concentrada,
  // Coelho/Bode, Leonino, Lobo/Canino, Raposa/Kitsune: "+1 SP máximo").
  it("descritor sp_maximo_1 soma +1 no SP máximo", () => {
    const sem = makeCharacter();
    const com = withDescritores(makeCharacter(), ["sp_maximo_1"]);
    assert.equal(computeMaxSP(com), computeMaxSP(sem) + 1);
  });
  it("sp_maximo_1 e sp_maximo_menos_1 juntos se cancelam", () => {
    const base = computeMaxSP(makeCharacter());
    const comOsDois = withDescritores(makeCharacter(), ["sp_maximo_1", "sp_maximo_menos_1"]);
    assert.equal(computeMaxSP(comOsDois), base);
  });
});

describe("computeMaxMana", () => {
  it("usa mp.max salvo, clampado entre MANA_MIN e MANA_MAX", () => {
    assert.equal(computeMaxMana({ mp: { max: 3 } }), 3);
    assert.equal(computeMaxMana({ mp: { max: 0 } }), MANA_MIN);
    assert.equal(computeMaxMana({ mp: { max: 9 } }), MANA_MAX);
  });
  it("sem mp salvo, usa 3 como base", () => {
    assert.equal(computeMaxMana({}), 3);
  });
  it("Magia Inata (disciplinaMagica.magiaInata) soma +1 MP máximo", () => {
    const c = { mp: { max: 3 }, disciplinaMagica: { magiaInata: true } };
    assert.equal(computeMaxMana(c), 4);
  });
  it("Magia Inata não ultrapassa MANA_MAX", () => {
    const c = { mp: { max: 6 }, disciplinaMagica: { magiaInata: true } };
    assert.equal(computeMaxMana(c), MANA_MAX);
  });
  // "mp_maximo_1" (22/10, docs/revisao/racas-site.json — Mana Fluida,
  // Descendentes de Arcani, Reservatório de Mana: "+1 MP máximo").
  it("descritor mp_maximo_1 soma +1 no MP máximo, sem ultrapassar MANA_MAX", () => {
    assert.equal(computeMaxMana(withDescritores({ mp: { max: 3 } }, ["mp_maximo_1"])), 4);
    assert.equal(computeMaxMana(withDescritores({ mp: { max: 6 } }, ["mp_maximo_1"])), MANA_MAX);
  });
});

// Mana quebrada (21/10, docs/ATUALIZACAO_21-10.md item 3).
describe("quebrarMana / repararMana", () => {
  it("quebrarMana tira de current e soma em quebrada", () => {
    const mp = quebrarMana({ current: 3, max: 3, quebrada: 0 }, 1);
    assert.deepEqual(mp, { current: 2, max: 3, quebrada: 1 });
  });
  it("quebrarMana satura em vez de deixar current negativo (sem mana suficiente)", () => {
    const mp = quebrarMana({ current: 1, max: 3, quebrada: 0 }, 2);
    assert.deepEqual(mp, { current: 0, max: 3, quebrada: 1 }); // só quebrou 1, que era o que tinha
  });
  it("quebrarMana aceita quantidade 2 (Constructo)", () => {
    const mp = quebrarMana({ current: 3, max: 3, quebrada: 0 }, 2);
    assert.deepEqual(mp, { current: 1, max: 3, quebrada: 2 });
  });
  it("quebrarMana soma em cima de quebrada já existente (vários encantamentos ativos)", () => {
    const mp = quebrarMana({ current: 2, max: 3, quebrada: 1 }, 1);
    assert.deepEqual(mp, { current: 1, max: 3, quebrada: 2 });
  });
  it("mp sem quebrada/current definidos (ficha antiga) não quebra, conta como 0", () => {
    const mp = quebrarMana({ max: 3 }, 1);
    assert.equal(mp.current, 0); // sem current salvo, conta como 0 disponível
    assert.equal(mp.quebrada, 0); // nada disponível pra quebrar
  });

  it("repararMana devolve pra current e tira de quebrada", () => {
    const mp = repararMana({ current: 1, max: 3, quebrada: 2 }, 1);
    assert.deepEqual(mp, { current: 2, max: 3, quebrada: 1 });
  });
  it("repararMana satura em vez de deixar quebrada negativa", () => {
    const mp = repararMana({ current: 2, max: 3, quebrada: 1 }, 5);
    assert.deepEqual(mp, { current: 3, max: 3, quebrada: 0 }); // só reparou 1, que era o que tinha quebrado
  });
  it("repararMana nunca deixa current passar do teto max - quebrada", () => {
    // current já no teto possível (max - quebrada = 2), reparar não deveria somar além disso
    const mp = repararMana({ current: 2, max: 3, quebrada: 1 }, 1);
    assert.equal(mp.current, 3); // max(3) - quebrada depois de reparar(0) = 3
    assert.equal(mp.quebrada, 0);
  });
  it("quebrar e depois reparar tudo volta ao estado original", () => {
    const quebrado = quebrarMana({ current: 3, max: 3, quebrada: 0 }, 2);
    const reparado = repararMana(quebrado, 2);
    assert.deepEqual(reparado, { current: 3, max: 3, quebrada: 0 });
  });
});

// quebrarSP/repararSP (21/10, docs/ATUALIZACAO_21-10.md seção 7.1, Regra 6):
// mesma matemática de quebrarMana/repararMana — a diferença ("só recupera
// no descanso longo") é de QUANDO repararSP é chamada na UI, não da função
// em si, que não sabe nada sobre "quando" é permitido.
describe("quebrarSP / repararSP", () => {
  it("quebrarSP tira de current e soma em quebrada", () => {
    const sp = quebrarSP({ current: 3, max: 3, quebrada: 0 }, 1);
    assert.deepEqual(sp, { current: 2, max: 3, quebrada: 1 });
  });
  it("quebrarSP satura em vez de deixar current negativo", () => {
    const sp = quebrarSP({ current: 0, max: 3, quebrada: 0 }, 1);
    assert.deepEqual(sp, { current: 0, max: 3, quebrada: 0 });
  });
  it("repararSP devolve pra current e tira de quebrada", () => {
    const sp = repararSP({ current: 1, max: 3, quebrada: 2 }, 2);
    assert.deepEqual(sp, { current: 3, max: 3, quebrada: 0 });
  });
  it("quebrar e depois reparar tudo volta ao estado original", () => {
    const quebrado = quebrarSP({ current: 3, max: 3, quebrada: 0 }, 1);
    const reparado = repararSP(quebrado, 1);
    assert.deepEqual(reparado, { current: 3, max: 3, quebrada: 0 });
  });
});

// ---------------------------------------------------------------------------
// computeStat
// ---------------------------------------------------------------------------

describe("computeStat", () => {
  it("'defesa' não existe mais em STAT_LIST/STAT_BASE_DEFAULTS (21/10: Defesa substitui Resistência Física, a antiga estatística '8+bônus' saiu — ver resolveRolagemDefesa pra Defesa de verdade)", () => {
    assert.equal(STAT_LIST.some((s) => s.key === "defesa"), false);
    assert.equal(STAT_BASE_DEFAULTS.defesa, undefined);
    assert.equal(STAT_PROF_LINK.defesa, undefined);
  });
  it("Resistência Armadura = 8, sem proficiência vinculada (vestígio — sem função mecânica no resolveAtaque novo)", () => {
    const c = makeCharacter();
    assert.equal(computeStat(c, "resistArmadura"), 8);
    assert.equal(computeStat(withProfs(c, { defesaProf: "A" }), "resistArmadura"), 8);
  });
  it("respeita statBase customizado e statTemp", () => {
    const c = { ...makeCharacter(), statBase: { defesa: 10 }, statTemp: { defesa: -2 } };
    assert.equal(computeStat(c, "defesa"), 8); // 10 - 2 + 0(prof)
  });
  it("Resistência Natural não existe mais como estatística (docs/SISTEMA_MAGIA.md item 2)", () => {
    const c = makeCharacter();
    assert.equal(computeStat(c, "resistNaturalFisica"), 0); // chave desconhecida -> 0, sem quebrar
    assert.equal(computeStat(c, "resistNaturalMagica"), 0);
  });
});

describe("computeAcertoTipo", () => {
  const corpoACorpo = ACERTOS_POR_TIPO.find((e) => e.key === "corpoACorpo");
  const armaDeFogo = ACERTOS_POR_TIPO.find((e) => e.key === "armaDeFogo");

  it("não tem entrada 'Mágico'; 27/10: Armas, Desarmado e Arma de fogo (À distância saiu)", () => {
    assert.equal(ACERTOS_POR_TIPO.find((e) => e.key === "magico"), undefined);
    assert.deepEqual(ACERTOS_POR_TIPO.map((e) => e.prof), ["combateCorpoACorpo", "desarmado", "armasDeFogo"]);
  });
  it("Corpo a corpo = Destreza + Combate Corpo a Corpo (bônus E=0..A=+4)", () => {
    const c = withProfs(withAttrs(makeCharacter(), { destreza: "C" }), { combateCorpoACorpo: "B" });
    const r = computeAcertoTipo(c, corpoACorpo);
    assert.equal(r.doAtributo, 2); // Destreza C
    assert.equal(r.daProficiencia, 3); // Combate Corpo a Corpo B
    assert.equal(r.total, 5);
  });
  it("Arma de fogo = Destreza + Armas de Fogo", () => {
    const c = withProfs(withAttrs(makeCharacter(), { destreza: "A" }), { armasDeFogo: "D" });
    const r = computeAcertoTipo(c, armaDeFogo);
    assert.equal(r.doAtributo, 4); // Destreza A
    assert.equal(r.daProficiencia, 1); // Armas de Fogo D
    assert.equal(r.total, 5);
  });
  it("tudo em grau E dá Acerto 0 nos dois tipos", () => {
    const c = makeCharacter();
    for (const entrada of ACERTOS_POR_TIPO) {
      assert.equal(computeAcertoTipo(c, entrada).total, 0, entrada.key);
    }
  });
});

// ---------------------------------------------------------------------------
// migrateBrigaProfKey — migração da proficiência "Briga" eliminada
// ---------------------------------------------------------------------------

describe("migrateBrigaProfKey", () => {
  it("converte profKey \"briga\" pra \"combateCorpoACorpo\"", () => {
    const attacks = [{ nome: "Ataque desarmado", profKey: "briga" }, { nome: "Mosquete", profKey: "armasDeFogo" }];
    const migrado = migrateBrigaProfKey(attacks);
    assert.equal(migrado[0].profKey, "combateCorpoACorpo");
    assert.equal(migrado[1].profKey, "armasDeFogo"); // outros ataques não mudam
  });
  it("é idempotente: rodar de novo no resultado não muda nada", () => {
    const attacks = [{ nome: "Ataque desarmado", profKey: "briga" }];
    const uma = migrateBrigaProfKey(attacks);
    const duas = migrateBrigaProfKey(uma);
    assert.deepEqual(duas, uma);
  });
  it("com lista vazia ou ausente, não quebra", () => {
    assert.deepEqual(migrateBrigaProfKey([]), []);
    assert.deepEqual(migrateBrigaProfKey(undefined), []);
  });
});

// ---------------------------------------------------------------------------
// limiarDaHabilidade / findTriggeredProc — mantidas só pra exibição (ver nota
// "órfã" em PROC_ABILITIES no engine.js: resolveAtaque não chama mais
// findTriggeredProc em lugar nenhum).
// ---------------------------------------------------------------------------

describe("limiarDaHabilidade", () => {
  it("limiar = 11 - grau, via proficiência (Manipulação de Mana, ex-Técnica)", () => {
    const golpeCerteiro = PROC_ABILITIES.find((p) => p.id === "golpe_certeiro");
    const c = withProfs(makeCharacter(), { manipulacaoManaProf: "E" });
    assert.equal(limiarDaHabilidade(c, golpeCerteiro), 10);
    assert.equal(limiarDaHabilidade(withProfs(c, { manipulacaoManaProf: "A" }), golpeCerteiro), 6);
  });
  it("limiar = 11 - grau, via atributo", () => {
    const ataquePoderoso = PROC_ABILITIES.find((p) => p.id === "instinto_selvagem");
    const c = withAttrs(makeCharacter(), { forca: "C" });
    assert.equal(limiarDaHabilidade(c, ataquePoderoso), 8);
  });
  it("com múltiplas fontes, usa o melhor (mais baixo) limiar", () => {
    const p = { atributosLimiar: ["forca"], proficienciasLimiar: ["manipulacaoManaProf"] };
    const c = withProfs(withAttrs(makeCharacter(), { forca: "D" }), { manipulacaoManaProf: "A" }); // limiares 9 e 6
    assert.equal(limiarDaHabilidade(c, p), 6);
  });
  it("sem atributo/proficiência de limiar, retorna 10 (padrão)", () => {
    assert.equal(limiarDaHabilidade(makeCharacter(), {}), 10);
  });
});

describe("findTriggeredProc", () => {
  it("retorna null se o personagem não tem a habilidade equipada", () => {
    assert.equal(findTriggeredProc(makeCharacter(), "acerto_proprio", 10, "marcial"), null);
  });
  it("dispara só quando o dado bate o limiar", () => {
    const c = withProfs({ ...makeCharacter(), procs: ["golpe_certeiro"] }, { manipulacaoManaProf: "A" }); // limiar 6
    assert.equal(findTriggeredProc(c, "acerto_proprio", 5, "marcial"), null);
    assert.equal(findTriggeredProc(c, "acerto_proprio", 6, "marcial")?.id, "golpe_certeiro");
  });
  it("respeita restrição de tipo de ataque", () => {
    const c = withProfs({ ...makeCharacter(), procs: ["surto_arcano"] }, { magiasOfensivas: "A" });
    assert.equal(findTriggeredProc(c, "confirmacao_propria", 10, "marcial"), null);
    assert.equal(findTriggeredProc(c, "confirmacao_propria", 10, "magico")?.id, "surto_arcano");
  });
  it("nunca retorna furia_crescente (Mestre do Crítico é tratado à parte)", () => {
    const c = { ...makeCharacter(), procs: ["furia_crescente"] };
    assert.equal(findTriggeredProc(c, "acerto_proprio", 10, "marcial"), null);
  });
});

// ---------------------------------------------------------------------------
// rollSuccessDice / rolarComSortudo
// ---------------------------------------------------------------------------

describe("rollSuccessDice", () => {
  it("sucesso é dado > limiar; 10 natural sempre conta", (t) => {
    mockDice(t, [6, 5, 10, 1]);
    const r = rollSuccessDice(4, 5);
    assert.deepEqual(r.dice, [6, 5, 10, 1]);
    assert.equal(r.successes, 2); // 6 e 10 (5 não é >5, 1 não é >5)
    assert.equal(r.criticos, 1);
    assert.equal(r.superSucesso, false);
  });
  it("3+ sucessos conta como superSucesso", (t) => {
    mockDice(t, [10, 10, 10]);
    const r = rollSuccessDice(3, 5);
    assert.equal(r.successes, 3);
    assert.equal(r.superSucesso, true);
  });
});

describe("rolarComSortudo", () => {
  it("sem o descritor, não re-rola nada", (t) => {
    mockDice(t, [1, 7, 8]);
    const r = rolarComSortudo(3, 5, false);
    assert.deepEqual(r.dice, [1, 7, 8]);
    assert.equal(r.sortudoAplicado, null);
  });
  it("com o descritor, re-rola o PRIMEIRO dado 1 ou 2 (mostra original e novo)", (t) => {
    mockDice(t, [7, 2, 8, /*reroll*/ 9]);
    const r = rolarComSortudo(3, 5, true);
    assert.deepEqual(r.dice, [7, 9, 8]);
    assert.equal(r.sortudoAplicado.indice, 1);
    assert.equal(r.sortudoAplicado.original, 2);
    assert.equal(r.sortudoAplicado.novo, 9);
    assert.equal(r.successes, 3); // 7, 9 e 8 (todos >5 — o 2 virou 9 e passou a contar)
  });
  it("com o descritor mas nenhum dado 1/2, não re-rola", (t) => {
    mockDice(t, [7, 8, 9]);
    const r = rolarComSortudo(3, 5, true);
    assert.deepEqual(r.dice, [7, 8, 9]);
    assert.equal(r.sortudoAplicado, null);
  });
});

// Azarado (21/10, docs/ATUALIZACAO_21-10.md seção 5): oposto do Sortudo —
// re-rola o primeiro SUCESSO (não o primeiro 1/2) e fica com o novo
// resultado incondicionalmente, pra melhor ou pra pior.
describe("aplicarAzarado", () => {
  it("re-rola o primeiro sucesso (dado > limiar ou 10) e fica com o novo resultado", (t) => {
    mockDice(t, [9]); // reroll
    const base = { dice: [1, 7, 2], successes: 1, criticos: 0, superSucesso: false, sortudoAplicado: null };
    const r = aplicarAzarado(base, 5);
    assert.deepEqual(r.dice, [1, 9, 2]);
    assert.equal(r.azaradoAplicado.indice, 1);
    assert.equal(r.azaradoAplicado.original, 7);
    assert.equal(r.azaradoAplicado.novo, 9);
    assert.equal(r.successes, 1); // 9 ainda é sucesso
  });
  it("o novo resultado pode ser PIOR e tirar o sucesso (diferente do Sortudo)", (t) => {
    mockDice(t, [3]); // reroll vira um não-sucesso
    const base = { dice: [1, 7, 2], successes: 1, criticos: 0, superSucesso: false, sortudoAplicado: null };
    const r = aplicarAzarado(base, 5);
    assert.deepEqual(r.dice, [1, 3, 2]);
    assert.equal(r.successes, 0); // perdeu o único sucesso
  });
  it("sem nenhum sucesso no array, não re-rola nada", () => {
    const base = { dice: [1, 2, 3], successes: 0, criticos: 0, superSucesso: false, sortudoAplicado: null };
    const r = aplicarAzarado(base, 5);
    assert.deepEqual(r.dice, [1, 2, 3]);
    assert.equal(r.azaradoAplicado, null);
  });
  it("preserva os outros campos do resultado original (ex.: sortudoAplicado já aplicado antes)", () => {
    const sortudoAplicado = { indice: 1, original: 1, novo: 1 };
    const base = { dice: [1, 1], successes: 0, criticos: 0, superSucesso: false, sortudoAplicado };
    const r = aplicarAzarado(base, 5); // sem sucesso nenhum pra re-rolar
    assert.deepEqual(r.sortudoAplicado, sortudoAplicado);
  });
});

// ---------------------------------------------------------------------------
// temDescritor / limiarAtaque
// ---------------------------------------------------------------------------

describe("temDescritor", () => {
  it("checa o array `descritores` de qualquer entidade (personagem ou ataque/magia)", () => {
    assert.equal(temDescritor({ descritores: ["sortudo"] }, "sortudo"), true);
    assert.equal(temDescritor({ descritores: ["sortudo"] }, "letal"), false);
  });
  it("sem array descritores, não quebra", () => {
    assert.equal(temDescritor({}, "sortudo"), false);
    assert.equal(temDescritor(undefined, "sortudo"), false);
  });
});

describe("limiarAtaque", () => {
  it("padrão 6+ (LIMIAR_SUCESSO) sem Blindado", () => {
    const limiar = limiarAtaque({ atacante: makeCharacter(), defensor: makeCharacter(), descritoresAtaque: [] });
    assert.equal(limiar, LIMIAR_SUCESSO);
  });
  it("7+ (LIMIAR_BLINDADO) contra defensor com Blindado, ataque físico", () => {
    const defensor = withDescritores(makeCharacter(), ["blindado"]);
    const limiar = limiarAtaque({ atacante: makeCharacter(), defensor, descritoresAtaque: [] });
    assert.equal(limiar, LIMIAR_BLINDADO);
  });
  it("Blindado vale pra qualquer ataque, físico ou mágico (14/10: Blindado Mágico não existe mais separado)", () => {
    const defensor = withDescritores(makeCharacter(), ["blindado"]);
    const limiarFisico = limiarAtaque({ atacante: makeCharacter(), defensor, descritoresAtaque: [] });
    assert.equal(limiarFisico, LIMIAR_BLINDADO);
    const limiarMagico = limiarAtaque({ atacante: makeCharacter(), defensor, descritoresAtaque: ["magia"] });
    assert.equal(limiarMagico, LIMIAR_BLINDADO);
  });
  it("Perfurante ignora Blindado (negação vence)", () => {
    const defensor = withDescritores(makeCharacter(), ["blindado"]);
    const limiar = limiarAtaque({ atacante: makeCharacter(), defensor, descritoresAtaque: ["perfurante"] });
    assert.equal(limiar, LIMIAR_SUCESSO);
  });
  it("descritor de personagem ignora_blindado (retrocompatibilidade) também ignora Blindado", () => {
    const atacante = withDescritores(makeCharacter(), ["ignora_blindado"]);
    const defensor = withDescritores(makeCharacter(), ["blindado"]);
    const limiar = limiarAtaque({ atacante, defensor, descritoresAtaque: [] });
    assert.equal(limiar, LIMIAR_SUCESSO);
  });
  // Pesado (21/10, docs/ATUALIZACAO_21-10.md seção 5): "os dados de ataque
  // precisam de 7+; não soma com Blindado" — mesmo limiar elevado (7+),
  // nunca 8+/9+.
  it("Pesado eleva o limiar pra 7+, mesmo sem o defensor ter Blindado", () => {
    const limiar = limiarAtaque({ atacante: makeCharacter(), defensor: makeCharacter(), descritoresAtaque: ["pesado"] });
    assert.equal(limiar, LIMIAR_BLINDADO);
  });
  it("Pesado + defensor Blindado não somam: continua só 7+ (não acumula)", () => {
    const defensor = withDescritores(makeCharacter(), ["blindado"]);
    const limiar = limiarAtaque({ atacante: makeCharacter(), defensor, descritoresAtaque: ["pesado"] });
    assert.equal(limiar, LIMIAR_BLINDADO);
  });
  it("Perfurante vence Pesado também (negação sempre vence)", () => {
    const limiar = limiarAtaque({ atacante: makeCharacter(), defensor: makeCharacter(), descritoresAtaque: ["pesado", "perfurante"] });
    assert.equal(limiar, LIMIAR_SUCESSO);
  });
});

describe("descritoresEfetivosDoAtaque", () => {
  it("ataque desarmado normal não é letal", () => {
    assert.deepEqual(descritoresEfetivosDoAtaque(makeCharacter(), SOCO), []);
  });
  it("desarmado_letal (descritor de personagem) torna o ataque desarmado letal", () => {
    const atacante = withDescritores(makeCharacter(), ["desarmado_letal"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, SOCO), ["letal"]);
  });
  it("não duplica 'letal' num ataque que já é letal (ex.: arma branca)", () => {
    const atacante = withDescritores(makeCharacter(), ["desarmado_letal"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, ARMA_BRANCA), ["letal"]);
  });
  // Queimadura concedida pelo PERSONAGEM (Pedro, 19/10 — Encantamento
  // Flamejante, via racasCatalogo.js:comGrausEfetivos) soma com a do
  // ataque/magia, igual desarmado_letal soma "letal".
  it("Queimadura do personagem (ex.: Encantamento Flamejante) soma nos descritores do ataque", () => {
    const atacante = withDescritores(makeCharacter(), ["queimadura"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, ARMA_BRANCA), ["letal", "queimadura"]);
  });
  it("sem Queimadura no personagem, não adiciona nada", () => {
    assert.deepEqual(descritoresEfetivosDoAtaque(makeCharacter(), ARMA_BRANCA), ["letal"]);
  });
  it("Queimadura do personagem some com desarmado_letal no mesmo ataque desarmado", () => {
    const atacante = withDescritores(makeCharacter(), ["desarmado_letal", "queimadura"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, SOCO), ["letal", "queimadura"]);
  });
  it("desarmado_letal não afeta ataques que não são desarmados", () => {
    const atacanteSemLetal = makeCharacter();
    assert.deepEqual(descritoresEfetivosDoAtaque(atacanteSemLetal, ARMA_BRANCA), ["letal"]);
  });
  // desarmado_perfurante (21/10, Garras e Presas): mesmo padrão de
  // desarmado_letal, pro descritor Perfurante.
  it("desarmado_perfurante (descritor de personagem) torna o ataque desarmado perfurante", () => {
    const atacante = withDescritores(makeCharacter(), ["desarmado_perfurante"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, SOCO), ["perfurante"]);
  });
  it("desarmado_letal e desarmado_perfurante somam no mesmo ataque desarmado", () => {
    const atacante = withDescritores(makeCharacter(), ["desarmado_letal", "desarmado_perfurante"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, SOCO), ["letal", "perfurante"]);
  });
  it("desarmado_perfurante não afeta ataques que não são desarmados", () => {
    const atacante = withDescritores(makeCharacter(), ["desarmado_perfurante"]);
    assert.deepEqual(descritoresEfetivosDoAtaque(atacante, ARMA_BRANCA), ["letal"]);
  });
});

// ---------------------------------------------------------------------------
// Base mágica (2d10 + extra de mana) e pools de dados de ataque
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// grauQueimadura / resolveQueimadura — descritor "Queimadura N" (Pedro, 19/10)
// ---------------------------------------------------------------------------

describe("grauQueimadura", () => {
  it("sem o descritor, devolve 0", () => {
    assert.equal(grauQueimadura([]), 0);
    assert.equal(grauQueimadura(["letal", "perfurante"]), 0);
  });
  it("'queimadura' sem número = grau 1", () => {
    assert.equal(grauQueimadura(["queimadura"]), 1);
  });
  it("'queimadura_N' explícito = grau N", () => {
    assert.equal(grauQueimadura(["queimadura_3"]), 3);
  });
  it("soma todas as ocorrências (ex.: ataque + Encantamento Flamejante)", () => {
    assert.equal(grauQueimadura(["queimadura", "queimadura_2"]), 3);
  });
  it("descritores undefined não quebra", () => {
    assert.equal(grauQueimadura(undefined), 0);
  });
});

describe("resolveQueimadura", () => {
  it("sem o descritor Queimadura, devolve null", () => {
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: makeCharacter(), descritoresAtaque: ["letal"], sucessosLiquidosAtaque: 1 });
    assert.equal(r, null);
  });
  it("sem sucesso líquido no ataque principal, devolve null (não rola nada)", () => {
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: makeCharacter(), descritoresAtaque: ["queimadura"], sucessosLiquidosAtaque: 0 });
    assert.equal(r, null);
  });
  it("rola N d10 PRÓPRIOS (grau da Queimadura), sucesso em 8+, cada sucesso é 1 ferimento à parte", (t) => {
    const defender = makeCharacter(); // Vigor E, grau cheio 1
    mockDice(t, [9, 7, 10]); // 3 dados (queimadura_3): 9 e 10 batem 8+, 7 não
    const r = resolveQueimadura({ attacker: makeCharacter(), defender, descritoresAtaque: ["queimadura_3"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.dados, 3);
    assert.equal(r.limiar, LIMIAR_QUEIMADURA);
    assert.equal(r.sucessos, 2);
    assert.equal(r.tipoFerimento, "agravante"); // 2 >= Vigor grau cheio 1
    assert.equal(r.feridas, 2);
  });
  it("sem nenhum sucesso na rolagem de queimadura, sem ferimento (tipoFerimento null, feridas 0)", (t) => {
    mockDice(t, [5]); // 5 não bate 8+
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: makeCharacter(), descritoresAtaque: ["queimadura"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.sucessos, 0);
    assert.equal(r.tipoFerimento, null);
    assert.equal(r.feridas, 0);
  });
  it("superficial quando sucessos de queimadura < Vigor do alvo (grau cheio)", (t) => {
    const defender = withAttrs(makeCharacter(), { vigor: "D" }); // grau cheio 2
    mockDice(t, [9]); // 1 sucesso < 2
    const r = resolveQueimadura({ attacker: makeCharacter(), defender, descritoresAtaque: ["queimadura"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.sucessos, 1);
    assert.equal(r.tipoFerimento, "superficial");
  });
  it("Letal (do mesmo ataque) reduz o Vigor necessário em 1, igual no ataque normal", (t) => {
    const defender = withAttrs(makeCharacter(), { vigor: "D" }); // grau cheio 2, Letal -> necessário 1
    mockDice(t, [9]); // 1 sucesso
    const r = resolveQueimadura({ attacker: makeCharacter(), defender, descritoresAtaque: ["queimadura", "letal"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.tipoFerimento, "agravante"); // 1 >= (2-1)
  });
  it("9+ contra defensor Blindado (em vez de 8+)", (t) => {
    const defenderBlindado = withDescritores(makeCharacter(), ["blindado"]);
    mockDice(t, [8]); // 8 não basta pro Blindado (precisa 9+)
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: defenderBlindado, descritoresAtaque: ["queimadura"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.limiar, LIMIAR_QUEIMADURA_BLINDADO);
    assert.equal(r.sucessos, 0);
  });
  it("Perfurante no ataque ignora o Blindado do alvo (volta a 8+)", (t) => {
    const defenderBlindado = withDescritores(makeCharacter(), ["blindado"]);
    mockDice(t, [8]);
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: defenderBlindado, descritoresAtaque: ["queimadura", "perfurante"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.limiar, LIMIAR_QUEIMADURA);
    assert.equal(r.sucessos, 1);
  });
  it("natural 10 sempre é sucesso na rolagem de queimadura (rollSuccessDice já garante)", (t) => {
    mockDice(t, [10]);
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: makeCharacter(), descritoresAtaque: ["queimadura"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.sucessos, 1);
  });
  // Selado N (armadura, 21/10 — docs/ATUALIZACAO_21-10.md seção 7.2): "a
  // Queimadura... contra você rolam N dados a menos".
  it("Selado N reduz o grau da Queimadura em N dados", (t) => {
    const defenderSelado = withDescritores(makeCharacter(), ["selado_1"]);
    mockDice(t, [9, 7]); // queimadura_2 - selado_1 = 1 dado só
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: defenderSelado, descritoresAtaque: ["queimadura_2"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.dados, 1);
    assert.equal(r.sucessos, 1);
  });
  it("Selado N pode zerar a Queimadura por completo (grau <= 0 vira null)", (t) => {
    const defenderSelado = withDescritores(makeCharacter(), ["selado_2"]);
    const r = resolveQueimadura({ attacker: makeCharacter(), defender: defenderSelado, descritoresAtaque: ["queimadura"], sucessosLiquidosAtaque: 1 });
    assert.equal(r, null);
  });
});

// ---------------------------------------------------------------------------
// Descritores novos (21/10, docs/ATUALIZACAO_21-10.md seção 5): Preciso N,
// Esmagador N, Envenenamento N, Carga N, Drenante.
// ---------------------------------------------------------------------------

describe("grauDescritorNumerico (generaliza grauQueimadura)", () => {
  it("grauPreciso/grauEsmagador/grauEnvenenamento/grauCarga seguem a mesma convenção", () => {
    assert.equal(grauPreciso(["preciso"]), 1);
    assert.equal(grauPreciso(["preciso_2"]), 2);
    assert.equal(grauEsmagador(["esmagador_3"]), 3);
    assert.equal(grauEnvenenamento(["envenenamento_2"]), 2);
    assert.equal(grauCarga(["carga_2"]), 2);
  });
  it("grauFirme/grauSelado/grauLento (armadura, 21/10) seguem a mesma convenção", () => {
    assert.equal(grauFirme(["firme_1"]), 1);
    assert.equal(grauFirme(["firme_2"]), 2);
    assert.equal(grauSelado(["selado_1"]), 1);
    assert.equal(grauLento(["lento_1"]), 1);
    assert.equal(grauFirme([]), 0);
    assert.equal(grauFirme(undefined), 0);
  });
  it("cada descritor só soma as próprias ocorrências, ignora os outros", () => {
    const ds = ["preciso_2", "esmagador_1", "queimadura", "carga_3"];
    assert.equal(grauPreciso(ds), 2);
    assert.equal(grauEsmagador(ds), 1);
    assert.equal(grauQueimadura(ds), 1);
    assert.equal(grauCarga(ds), 3);
    assert.equal(grauEnvenenamento(ds), 0);
  });
  it("grauDescritorNumerico direto funciona pra qualquer nome", () => {
    assert.equal(grauDescritorNumerico(["foo_5"], "foo"), 5);
    assert.equal(grauDescritorNumerico(["foo"], "foo"), 1);
    assert.equal(grauDescritorNumerico([], "foo"), 0);
  });

  // 23/10 (docs/ATUALIZACAO_23-10.md seção 1, "Acúmulo de descritores"):
  // regra de acúmulo de verdade por descritor — substitui a soma cega de
  // 21/10 que valia pra todos.
  it("Queimadura/Envenenamento/Carga de fontes diferentes SOMAM os N (23/10)", () => {
    assert.equal(grauQueimadura(["queimadura_1", "queimadura_2"]), 3);
    assert.equal(grauEnvenenamento(["envenenamento_1", "envenenamento_2"]), 3);
    assert.equal(grauCarga(["carga_2", "carga_1"]), 3);
  });
  it("Preciso/Lento/Esmagador de fontes diferentes valem só o MAIOR N (23/10)", () => {
    assert.equal(grauPreciso(["preciso_2", "preciso_1"]), 2);
    assert.equal(grauPreciso(["preciso", "preciso_2"]), 2); // "preciso" sozinho = grau 1
    assert.equal(grauLento(["lento_1", "lento_2"]), 2);
    // Esmagador: "ainda não foi decidido" no documento, mas a sugestão dele
    // é tratar como Preciso (maior) — decisão adotada aqui.
    assert.equal(grauEsmagador(["esmagador_1", "esmagador_3"]), 3);
  });
  it("Firme/Selado (armadura) de fontes diferentes NÃO acumulam — só o maior N conta (23/10)", () => {
    assert.equal(grauFirme(["firme_1", "firme_2"]), 2);
    assert.equal(grauSelado(["selado_1", "selado_1"]), 1);
  });
});

describe("resolveEnvenenamento", () => {
  it("sem o descritor Envenenamento, devolve null", () => {
    const r = resolveEnvenenamento({ descritoresAtaque: ["letal"], sucessosLiquidosAtaque: 1 });
    assert.equal(r, null);
  });
  // imune_envenenamento (21/10, Descendentes de Sharkan): zera o efeito por
  // completo, diferente de Selado N (que só desconta grau).
  it("imune_envenenamento zera o efeito por completo, mesmo com grau alto", () => {
    const defenderImune = withDescritores(makeCharacter(), ["imune_envenenamento"]);
    const r = resolveEnvenenamento({ defender: defenderImune, descritoresAtaque: ["envenenamento_5"], sucessosLiquidosAtaque: 3 });
    assert.equal(r, null);
  });
  it("sem sucesso líquido no ataque principal, devolve null", () => {
    const r = resolveEnvenenamento({ descritoresAtaque: ["envenenamento_2"], sucessosLiquidosAtaque: 0 });
    assert.equal(r, null);
  });
  it("rola N d10 a 7+, ignora Blindado e defesa — `defender` só entra pra checar Selado, nunca pro limiar", (t) => {
    mockDice(t, [7, 6]); // envenenamento_2: 7 bate 7+, 6 não
    const r = resolveEnvenenamento({ descritoresAtaque: ["envenenamento_2"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.dados, 2);
    assert.equal(r.sucessos, 1);
  });
  // Selado N (armadura, 21/10): "o Envenenamento... contra você rolam N
  // dados a menos" — mesmo desconto de resolveQueimadura.
  it("Selado N reduz o grau do Envenenamento em N dados", (t) => {
    const defenderSelado = withDescritores(makeCharacter(), ["selado_1"]);
    mockDice(t, [10]); // envenenamento_2 - selado_1 = 1 dado só
    const r = resolveEnvenenamento({ defender: defenderSelado, descritoresAtaque: ["envenenamento_2"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.dados, 1);
  });
  it("Selado N pode zerar o Envenenamento por completo (grau <= 0 vira null)", (t) => {
    const defenderSelado = withDescritores(makeCharacter(), ["selado_3"]);
    const r = resolveEnvenenamento({ defender: defenderSelado, descritoresAtaque: ["envenenamento_2"], sucessosLiquidosAtaque: 1 });
    assert.equal(r, null);
  });
  it("com >=1 sucesso, aplica EXATAMENTE 1 ferimento (nunca mais, não importa quantos sucessos)", (t) => {
    mockDice(t, [10, 10, 10]); // envenenamento_3: 3 sucessos
    const r = resolveEnvenenamento({ descritoresAtaque: ["envenenamento_3"], sucessosLiquidosAtaque: 1, limiteAtual: 0, feridasAtuais: 0 });
    assert.equal(r.sucessos, 3);
    assert.equal(r.aplicouFerimento, true);
    assert.equal(r.feridasDepois, 1); // 1 só, mesmo com 3 sucessos
  });
  it("sem nenhum sucesso, não aplica ferimento nem atualiza o limite", (t) => {
    mockDice(t, [1, 1]); // 2 dados (envenenamento_2), nenhum bate 7+
    const r = resolveEnvenenamento({ descritoresAtaque: ["envenenamento_2"], sucessosLiquidosAtaque: 1, limiteAtual: 1, feridasAtuais: 0 });
    assert.equal(r.aplicouFerimento, false);
    assert.equal(r.limiteDepois, 1);
    assert.equal(r.feridasDepois, 0);
  });
  it("limite = maior N de veneno já recebido (sobe com sucesso de um N maior)", (t) => {
    mockDice(t, [10, 10, 10]); // envenenamento_3, sucesso
    const r = resolveEnvenenamento({ descritoresAtaque: ["envenenamento_3"], sucessosLiquidosAtaque: 1, limiteAtual: 1, feridasAtuais: 1 });
    assert.equal(r.limiteDepois, 3); // max(1, 3)
    assert.equal(r.aplicouFerimento, true); // 1 ferida atual < 3 do novo limite
    assert.equal(r.feridasDepois, 2);
  });
  it("já no limite: sucesso não aplica ferimento ('nada acontece')", (t) => {
    mockDice(t, [10]); // envenenamento_1, sucesso
    const r = resolveEnvenenamento({ descritoresAtaque: ["envenenamento_1"], sucessosLiquidosAtaque: 1, limiteAtual: 1, feridasAtuais: 1 });
    assert.equal(r.aplicouFerimento, false);
    assert.equal(r.feridasDepois, 1);
  });
});

describe("Carga (regra de 22/12: +1 nos próximos N dados de quem usa)", () => {
  it("sem o descritor Carga, devolve null", () => {
    assert.equal(resolveCarga({ descritoresAtaque: ["letal"] }), null);
  });
  it("Carga N dá N cargas a quem usa, acertando ou não; fontes somam", () => {
    assert.deepEqual(resolveCarga({ descritoresAtaque: ["carga_2"] }), { grauAtaque: 2, cargasGanhas: 2 });
    assert.equal(resolveCarga({ descritoresAtaque: ["carga_2", "carga_1"] }).cargasGanhas, 3);
  });
  it("cada carga soma +1 num dos primeiros dados; 10 é o teto e o crítico segue natural", () => {
    const r = aplicarCargasNaRolagem({ dice: [5, 9, 10, 3], successes: 1, criticos: 1 }, 5, 3);
    assert.deepEqual(r.dice, [6, 10, 10, 3]);
    assert.equal(r.successes, 3);
    assert.equal(r.criticos, 1);
    assert.equal(r.cargasUsadas, 3);
  });
  it("mais cargas que dados: sobra para a próxima rolagem", () => {
    const r = aplicarCargasNaRolagem({ dice: [1], successes: 0 }, 5, 3);
    assert.equal(r.cargasUsadas, 1);
    assert.equal(cargasDepoisDaRolagem(3, r.cargasUsadas, 0), 2);
  });
});

describe("resolveDrenante", () => {
  it("sem o descritor Drenante, devolve null", () => {
    assert.equal(resolveDrenante({ descritoresAtaque: ["letal"], sucessosLiquidosAtaque: 1 }), null);
  });
  it("sem sucesso líquido, devolve null", () => {
    assert.equal(resolveDrenante({ descritoresAtaque: ["drenante"], sucessosLiquidosAtaque: 0 }), null);
  });
  it("com >=1 sucesso líquido e o alvo com mana, sinaliza 1 mana roubada do alvo e 1 recuperada pelo atacante", () => {
    const defender = { mp: { current: 2, max: 3 } };
    const r = resolveDrenante({ defender, descritoresAtaque: ["drenante"], sucessosLiquidosAtaque: 1 });
    assert.deepEqual(r, { aplicou: true, manaRoubadaDoAlvo: 1, manaRecuperadaPeloAtacante: 1 });
  });
  // 21/10 (armadura, docs/ATUALIZACAO_21-10.md): decisão anterior
  // ("provisório: atacante recupera mesmo assim") foi substituída — agora
  // sem mana no alvo, o atacante não recupera nada.
  it("com o alvo sem mana (mp.current=0), o atacante não recupera nada", () => {
    const defender = { mp: { current: 0, max: 3 } };
    const r = resolveDrenante({ defender, descritoresAtaque: ["drenante"], sucessosLiquidosAtaque: 1 });
    assert.deepEqual(r, { aplicou: true, manaRoubadaDoAlvo: 0, manaRecuperadaPeloAtacante: 0 });
  });
  it("sem defender nenhum (mp ausente), trata como sem mana — não recupera nada", () => {
    const r = resolveDrenante({ descritoresAtaque: ["drenante"], sucessosLiquidosAtaque: 1 });
    assert.deepEqual(r, { aplicou: true, manaRoubadaDoAlvo: 0, manaRecuperadaPeloAtacante: 0 });
  });
  // Selado N (armadura, seção 7.2): "o Drenante não funciona contra você".
  it("com o alvo Selado, o Drenante não funciona nem um pouco (mesmo com mana)", () => {
    const defender = { mp: { current: 2, max: 3 }, descritores: ["selado_1"] };
    const r = resolveDrenante({ defender, descritoresAtaque: ["drenante"], sucessosLiquidosAtaque: 1 });
    assert.deepEqual(r, { aplicou: false, bloqueadoPorSelado: true, manaRoubadaDoAlvo: 0, manaRecuperadaPeloAtacante: 0 });
  });
});

describe("extraDeManaMagica / diceBaseMagica", () => {
  it("extra = mana gasta ACIMA do custo da magia, mínimo 0", () => {
    assert.equal(extraDeManaMagica(3, 1), 2);
    assert.equal(extraDeManaMagica(1, 1), 0);
    assert.equal(extraDeManaMagica(1, 3), 0); // nunca negativo
    assert.equal(extraDeManaMagica(undefined, undefined), 0);
  });
  it("Base mágica = 2d10 + extra, nunca lê atributo da ficha", () => {
    assert.equal(diceBaseMagica(1, 1), 2);
    assert.equal(diceBaseMagica(3, 1), 4);
  });
});

describe("diceAtaqueFisico", () => {
  it("pool = grau do atributo + grau da proficiência + ajuste da arma", () => {
    const attacker = withProfs(withAttrs(makeCharacter(), { destreza: "C" }), { combateCorpoACorpo: "B" });
    // destreza C=3 + combateCorpoACorpo B=4 + ajusteDados(soco)=1 = 8
    assert.equal(diceAtaqueFisico(attacker, "destreza", "combateCorpoACorpo", 1), 8);
  });
  it("tudo em E = 1+1 = 2, sem ajuste", () => {
    assert.equal(diceAtaqueFisico(makeCharacter(), "destreza", "combateCorpoACorpo", 0), 2);
  });
  it("nunca fica negativo mesmo com ajuste bem negativo", () => {
    assert.equal(diceAtaqueFisico(makeCharacter(), "destreza", "combateCorpoACorpo", -10), 0);
  });
});

describe("contagemOficiosMagicos", () => {
  it("soma a quantidade de ofícios conhecidos + ofícios extras", () => {
    const c = { disciplinaMagica: { oficiosMagicos: ["magias-de-guerra", "alquimia"], oficiosExtras: 1 } };
    assert.equal(contagemOficiosMagicos(c), 3);
  });
  it("sem disciplinaMagica, retorna 0", () => {
    assert.equal(contagemOficiosMagicos({}), 0);
  });
});

// diceRecuperacaoMana (21/10, docs/ATUALIZACAO_21-10.md seção 3/5): extraída
// da UI (point-amaranth-app.jsx:castMagia) pra poder somar o descritor
// Reabastecer ("+1 dado na rolagem de recuperação de mana ao lançar").
describe("diceRecuperacaoMana", () => {
  it("= ofícios + mana gasta, sem Reabastecer", () => {
    const c = { disciplinaMagica: { oficiosMagicos: ["magias-de-guerra"], oficiosExtras: 0 } };
    assert.equal(diceRecuperacaoMana(c, 2), 3); // 1 ofício + 2 mana
  });
  it("Reabastecer soma +1 dado", () => {
    const c = { disciplinaMagica: { oficiosMagicos: ["magias-de-guerra"], oficiosExtras: 0 }, descritores: ["reabastecer"] };
    assert.equal(diceRecuperacaoMana(c, 2), 4); // 1 ofício + 2 mana + 1 Reabastecer
  });
  it("sem personagem/manaGasta, não quebra", () => {
    assert.equal(diceRecuperacaoMana({}, 0), 0);
  });
});

describe("diceAtaqueMagico (24/10: Base mágica + atributo à escolha + Magia Ofensiva)", () => {
  it("Base mágica (2d10+extra) + atributo + Magia Ofensiva + ajuste; ofícios não contam mais", () => {
    const attacker = withProfs(withAttrs({ disciplinaMagica: { oficiosMagicos: ["a", "b", "c"] } }, { inteligencia: "B" }), { magiaOfensiva: "D" });
    // manaGasta=2, custo=1 -> base 3; +4 (Inteligência B) +2 (Magia Ofensiva D) = 9
    assert.equal(diceAtaqueMagico(attacker, 2, 1, "inteligencia", 0), 9);
  });
  it("atributo à escolha: qualquer Atributo Geral (ex.: Carisma)", () => {
    const attacker = withProfs(withAttrs(makeCharacter(), { carisma: "C" }), { magiaOfensiva: "E" });
    assert.equal(diceAtaqueMagico(attacker, 1, 1, "carisma", 0), 2 + 3 + 1);
  });
  it("valor antigo 'oficios' cai em Inteligência; sem Magia Ofensiva salva conta 0", () => {
    const attacker = { atributosGerais: { inteligencia: "D" } };
    assert.equal(diceAtaqueMagico(attacker, 1, 1, "oficios", 1), 2 + 2 + 0 + 1);
  });
  it("Magia Inata soma +1 dado fixo", () => {
    const attacker = { disciplinaMagica: { magiaInata: true }, proficiencias: { magiaOfensiva: "F" } };
    assert.equal(diceAtaqueMagico(attacker, 1, 1, "inteligencia", 0), 2 + 1 + 0 + 1);
  });
});

describe("diceAtaqueAlquimia (24/10: Destreza ou Inteligência + Magia Ofensiva)", () => {
  it("atributo à escolha + Magia Ofensiva, SEM Base mágica", () => {
    const attacker = withProfs(withAttrs(makeCharacter(), { destreza: "C", inteligencia: "B" }), { magiaOfensiva: "D" });
    assert.equal(diceAtaqueAlquimia(attacker, "destreza", 0), 3 + 2);
    assert.equal(diceAtaqueAlquimia(attacker, "inteligencia", 0), 4 + 2);
  });
  it("não soma Magia Inata; ajuste por cima", () => {
    const attacker = { disciplinaMagica: { magiaInata: true }, proficiencias: { magiaOfensiva: "F" } };
    assert.equal(diceAtaqueAlquimia(attacker, "destreza", 2), 1 + 0 + 2);
  });
});

describe("diceAtaqueConstructo (24/10: 2 + atributo do dono + Magia Ofensiva do dono)", () => {
  it("pool = 2 + atributo + Magia Ofensiva", () => {
    const dono = withProfs(withAttrs(makeCharacter(), { inteligencia: "C" }), { magiaOfensiva: "D" });
    assert.equal(diceAtaqueConstructo(dono, "inteligencia"), 2 + 3 + 2);
  });
  it("ofícios do dono não contam mais", () => {
    const dono = { disciplinaMagica: { oficiosMagicos: ["a", "b", "c"] }, proficiencias: { magiaOfensiva: "F" } };
    assert.equal(diceAtaqueConstructo(dono), 2 + 1 + 0);
  });
  it("ajusteDados soma por cima", () => {
    assert.equal(diceAtaqueConstructo({ proficiencias: { magiaOfensiva: 0 } }, "inteligencia", 3), 2 + 1 + 0 + 3);
  });
});

// ---------------------------------------------------------------------------
// resolveRolagemDefesa
// ---------------------------------------------------------------------------

describe("resolveRolagemDefesa", () => {
  it("24/10: esquivar = Destreza + Esquiva; bloquear = Força + Bloqueio", (t) => {
    const defensor = withProfs(withAttrs(makeCharacter(), { destreza: "C", forca: "D" }), { esquiva: "B", bloqueio: "F" });
    mockDice(t, [1, 1, 1, 1, 1, 1, 1, 1, 1]);
    const esq = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" });
    assert.equal(esq.profKey, "esquiva");
    assert.equal(esq.totalDice, 3 + 4);
    const blo = resolveRolagemDefesa({ defensor, defesaAtributo: "forca" });
    assert.equal(blo.profKey, "bloqueio");
    assert.equal(blo.totalDice, 2 + 0);
  });
  it("24/10: vale contra ataque mágico também", (t) => {
    const defensor = withProfs(makeCharacter(), { esquiva: "A" });
    mockDice(t, [1, 1, 1, 1, 1, 1]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza", ehMagia: true });
    assert.equal(r.totalDice, 1 + 5);
  });
  it("defensor no formato antigo (só defesaProf) cai na antiga Defesa", (t) => {
    const defensor = { atributosGerais: { destreza: "E" }, proficiencias: { defesaProf: "C" } };
    mockDice(t, [1, 1, 1, 1]);
    assert.equal(resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" }).totalDice, 1 + 3);
  });
  // Preciso N / Esmagador N (29/12/2026): tiram N dados da defesa de quem
  // tem Ágil (Preciso) ou Firme (Esmagador), qualquer que seja a defesa.
  it("Preciso N: -N dados contra quem tem Ágil, mesmo sem esquivar; sem Ágil, nada", (t) => {
    mockDice(t, Array(20).fill(1));
    const semAgil = withAttrs(makeCharacter(), { destreza: "D" }); // 2 + 1 = 3
    assert.equal(resolveRolagemDefesa({ defensor: semAgil, defesaAtributo: "destreza", descritoresAtaque: ["preciso_2"] }).totalDice, 3);
    const comAgil = withDescritores(withAttrs(makeCharacter(), { vigor: "D" }), ["agil_1"]); // vigor 2 + 1 = 3
    assert.equal(resolveRolagemDefesa({ defensor: comAgil, defesaAtributo: "vigor", descritoresAtaque: ["preciso_2"] }).totalDice, 1);
  });
  it("Preciso N nunca deixa o pool negativo", (t) => {
    mockDice(t, [1]);
    const defensor = withDescritores(makeCharacter(), ["agil_1"]); // vigor 1 + 1 = 2
    assert.equal(resolveRolagemDefesa({ defensor, defesaAtributo: "vigor", descritoresAtaque: ["preciso_3"] }).totalDice, 0);
  });
  it("Esmagador N: -N dados contra quem tem Firme, mesmo sem bloquear; sem Firme, nada", (t) => {
    mockDice(t, Array(20).fill(1));
    const semFirme = withAttrs(makeCharacter(), { forca: "D" });
    assert.equal(resolveRolagemDefesa({ defensor: semFirme, defesaAtributo: "forca", descritoresAtaque: ["esmagador_2"] }).totalDice, 3);
    const comFirme = withDescritores(withAttrs(makeCharacter(), { destreza: "D" }), ["firme_1"]); // esquivando: Firme não age; 3 - 2 = 1
    assert.equal(resolveRolagemDefesa({ defensor: comFirme, defesaAtributo: "destreza", descritoresAtaque: ["esmagador_2"] }).totalDice, 1);
  });
  // Firme N (escudo, 21/10, docs/ATUALIZACAO_21-10.md seção 7.2): "só ao
  // bloquear. Tira N dados... e considera N sucessos como garantidos."
  // Descritor do DEFENSOR (equipamento), não do ataque.
  it("Firme N: tira N dados e soma N sucessos garantidos, só ao bloquear (Força)", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { forca: "C" }), ["firme_1"]); // forca C(3)+defesaProf E(1)=4, -1=3
    mockDice(t, [1, 1, 1]); // nenhum sucesso natural
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "forca" });
    assert.equal(r.totalDice, 3);
    assert.equal(r.firmeGarantidos, 1);
    assert.equal(r.successes, 1); // 0 naturais + 1 garantido
  });
  it("Firme N não se aplica ao esquivar (Destreza)", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { destreza: "C" }), ["firme_2"]);
    mockDice(t, [1, 1, 1, 1]); // forca... digo destreza C(3)+defesaProf E(1)=4, sem redução
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" });
    assert.equal(r.totalDice, 4);
    assert.equal(r.firmeGarantidos, 0);
  });
  // Lento N (armadura Pesada, 21/10): "-N dados em ações físicas (ataque
  // físico e esquiva)" — aqui só a esquiva; bloqueio não é afetado.
  it("Lento N: -N dados só na esquiva (Destreza), não no bloqueio", (t) => {
    const defensorEsquiva = withDescritores(withAttrs(makeCharacter(), { destreza: "C" }), ["lento_1"]); // 3+1=4, -1=3
    mockDice(t, [1, 1, 1]);
    const rEsquiva = resolveRolagemDefesa({ defensor: defensorEsquiva, defesaAtributo: "destreza" });
    assert.equal(rEsquiva.totalDice, 3);
    const defensorBloqueio = withDescritores(withAttrs(makeCharacter(), { forca: "C" }), ["lento_1"]); // sem redução
    mockDice(t, [1, 1, 1, 1]);
    const rBloqueio = resolveRolagemDefesa({ defensor: defensorBloqueio, defesaAtributo: "forca" });
    assert.equal(rBloqueio.totalDice, 4);
  });
  // Bônus de Defesa da armadura equipada (21/10, Regra 2) e penalidade por
  // falta de perícia (21/10, Regra 4) — ambos já vêm somados/anexados no
  // defensor por racasCatalogo.js:comGrausEfetivos; engine.js só consome.
  it("bonusDefesaEquipamento soma dados na defesa, qualquer atributo", (t) => {
    const defensor = { ...makeCharacter(), bonusDefesaEquipamento: 1 }; // destreza E(1)+defesaProf E(1)+1=3
    mockDice(t, [1, 1, 1]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" });
    assert.equal(r.totalDice, 3);
  });
  it("penalidadeDefesaSemPericia tira dados na defesa, qualquer atributo", (t) => {
    const defensor = { ...makeCharacter(), penalidadeDefesaSemPericia: 1 }; // destreza E(1)+defesaProf E(1)-1=1
    mockDice(t, [1]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" });
    assert.equal(r.totalDice, 1);
  });
  it("defensor Sortudo aplica o re-roll na própria rolagem de defesa", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { vigor: "C" }), ["sortudo"]); // 3+1=4 dados
    mockDice(t, [7, 1, 8, 9, /*reroll do 1*/ 10]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "vigor" });
    assert.equal(r.sortudoAplicado.original, 1);
    assert.equal(r.sortudoAplicado.novo, 10);
  });
  // sortudo_esquiva (21/10, Coelho/Bode): Sortudo restrito à esquiva
  // (Destreza), mesma restrição de sortudo_fisico só que por atributo.
  it("sortudo_esquiva aplica o re-roll só quando a defesa usa Destreza (esquivar)", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { destreza: "C" }), ["sortudo_esquiva"]); // 3+1=4
    mockDice(t, [7, 1, 8, 9, /*reroll do 1*/ 10]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" });
    assert.equal(r.sortudoAplicado.original, 1);
  });
  it("sortudo_esquiva não aplica ao bloquear (Força)", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { forca: "C" }), ["sortudo_esquiva"]); // 3+1=4
    mockDice(t, [7, 1, 8, 9]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "forca" });
    assert.equal(r.sortudoAplicado, null);
  });
  it("14/10: Resiste a Magia rola 1 dado a menos contra ataque com descritor Magia", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { vigor: "C" }), ["resiste_a_magia"]); // 3+1=4 dados, -1 = 3
    mockDice(t, [1, 1, 1]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "vigor", ehMagia: true });
    assert.equal(r.totalDice, 3);
    assert.equal(r.resisteAMagia, true);
  });
  it("14/10: Resiste a Magia não reduz dados contra ataque sem o descritor Magia", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { vigor: "C" }), ["resiste_a_magia"]); // 3+1=4 dados, sem redução
    mockDice(t, [1, 1, 1, 1]);
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "vigor" });
    assert.equal(r.totalDice, 4);
    assert.equal(r.resisteAMagia, false);
  });
  it("14/10: Resiste a Magia garante ao menos 1 sucesso mesmo sem nenhum dado acertar", (t) => {
    const defensor = withDescritores(withAttrs(makeCharacter(), { vigor: "C" }), ["resiste_a_magia"]); // 3+1-1=3 dados
    mockDice(t, [1, 1, 1]); // nenhum sucesso natural
    const r = resolveRolagemDefesa({ defensor, defesaAtributo: "vigor", ehMagia: true });
    assert.equal(r.successes, 1);
  });
  // totalDiceManual (14/10, painel Teste — abas Ataque/Magia, pedido do
  // Pedro: "em vez de perguntar o vigor e atributo de defesa do alvo,
  // apenas dê a opção de quantos dados o jogador defensor rola") — pula o
  // cálculo por atributo+proficiência quando informado.
  // 07/11: com tipo de defesa informado, Preciso/Esmagador descontam dos
  // dados digitados (ver o teste "Defesa com dados digitados" no fim).
  it("totalDiceManual ignora atributo/proficiência e usa o número direto (sem tipo de defesa, Preciso não desconta)", (t) => {
    const defensor = withAttrs(makeCharacter(), { vigor: "A", destreza: "A" }); // ignorado
    mockDice(t, [1, 1, 1]);
    const r = resolveRolagemDefesa({ defensor, descritoresAtaque: ["preciso_2"], totalDiceManual: 3 });
    assert.equal(r.totalDice, 3);
  });
  it("totalDiceManual negativo clampa em 0 (rollSuccessDice ainda rola 1 dado)", (t) => {
    const defensor = makeCharacter();
    mockDice(t, [1]);
    const r = resolveRolagemDefesa({ defensor, totalDiceManual: -5 });
    assert.equal(r.totalDice, 0);
  });
  it("totalDiceManual ainda aplica Resiste a Magia por cima (-1 dado)", (t) => {
    const defensor = withDescritores(makeCharacter(), ["resiste_a_magia"]);
    mockDice(t, [1, 1]);
    const r = resolveRolagemDefesa({ defensor, totalDiceManual: 3, ehMagia: true });
    assert.equal(r.totalDice, 2);
    assert.equal(r.resisteAMagia, true);
  });
});

// ---------------------------------------------------------------------------
// determinarFerimento / aplicarFerimentos
// ---------------------------------------------------------------------------

describe("determinarFerimento", () => {
  it("sem sucesso líquido, sem ferimento", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 0, vigorGrauCheio: 1 }), null);
  });
  it("agravante quando sucessos líquidos >= Vigor (grau cheio)", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 3, vigorGrauCheio: 3 }), "agravante");
  });
  it("superficial quando sucessos líquidos < Vigor", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 2, vigorGrauCheio: 3 }), "superficial");
  });
  it("Letal reduz o Vigor necessário em 1 (mínimo 1)", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 2, vigorGrauCheio: 3, letal: true }), "agravante");
    assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 1, letal: true }), "agravante"); // mínimo 1, não 0
  });
  it("superficialForcado sempre causa superficial, mesmo com sucessos líquidos altos", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 10, vigorGrauCheio: 1, superficialForcado: true }), "superficial");
  });
  it("Vigor em grau F (0): sem Letal, qualquer sucesso líquido > 0 já é agravante (vigorNecessario=0)", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 0 }), "agravante");
  });
  it("Vigor em grau F (0) com Letal: ainda cai no piso de 1 (igual Vigor E), não fica negativo", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 0, letal: true }), "agravante");
  });
  // Resistente (21/10, docs/ATUALIZACAO_21-10.md seção 2 + pedido do Pedro):
  // soma +1 ao Vigor necessário. Não acumula (é booleano). Anula Letal.
  describe("Resistente (21/10)", () => {
    it("soma +1 ao Vigor necessário", () => {
      assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 1, resistente: true }), "superficial"); // precisaria de 2
      assert.equal(determinarFerimento({ sucessosLiquidos: 2, vigorGrauCheio: 1, resistente: true }), "agravante");
    });
    it("Letal e Resistente juntos se anulam — volta pro Vigor normal (nem +1 nem -1)", () => {
      assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 1, letal: true, resistente: true }), "agravante"); // Vigor normal = 1
      assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 2, letal: true, resistente: true }), "superficial"); // Vigor normal = 2
    });
    it("sem Letal, Resistente sozinho não deixa o Vigor necessário menor que o normal", () => {
      assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 1, resistente: true }), "superficial");
    });
  });
});

// ---------------------------------------------------------------------------
// Grau F (14/10, docs/DISCIPLINAS_MAGIA.md e pedido do Pedro): selecionável
// abaixo de E em qualquer Atributo Geral/Proficiência, reduz em exatamente 1
// o dado daquele componente nos pools que somam atributo+proficiência direto
// (GRADE_VALUE.F = 0, um a menos que E = 1). Ponto crítico testado aqui: como
// 0 é falsy em JS, todo cálculo precisa usar `?? 1` (nullish coalescing) em
// vez de `|| 1` — senão F silenciosamente vira E (bug que esses testes
// pegariam de volta se alguém reintroduzir `|| 1` por engano).
// ---------------------------------------------------------------------------

describe("Grau F — abaixo de E, reduz 1 dado (14/10)", () => {
  it("GRADE_VALUE.F é 0, um a menos que GRADE_VALUE.E (1)", () => {
    assert.equal(GRADE_VALUE.F, 0);
    assert.equal(GRADE_VALUE.E, 1);
  });
  it("24/10: graus viram número — GRADE_ORDER é 0..5 (F=0 ... A=5)", () => {
    assert.deepEqual(GRADE_ORDER, [0, 1, 2, 3, 4, 5]);
  });
  it("grauNumero aceita letra, número e string numérica; ausente cai em 1 (o antigo E)", () => {
    assert.equal(grauNumero("F"), 0);
    assert.equal(grauNumero("c"), 3);
    assert.equal(grauNumero(4), 4);
    assert.equal(grauNumero("2"), 2);
    assert.equal(grauNumero(undefined), 1);
    assert.equal(grauNumero(undefined, 0), 0);
    assert.equal(grauNumero(9), 5);
    assert.equal(grauNumero("S"), 1);
  });

  it("diceAtaqueFisico: atributo F reduz exatamente 1 dado comparado a E (resto igual)", () => {
    const comE = withProfs(withAttrs(makeCharacter(), { destreza: "E" }), { combateCorpoACorpo: "C" });
    const comF = withProfs(withAttrs(makeCharacter(), { destreza: "F" }), { combateCorpoACorpo: "C" });
    const poolE = diceAtaqueFisico(comE, "destreza", "combateCorpoACorpo", 0);
    const poolF = diceAtaqueFisico(comF, "destreza", "combateCorpoACorpo", 0);
    assert.equal(poolE - poolF, 1);
    assert.equal(poolF, 3); // destreza F(0) + combateCorpoACorpo C(3)
  });
  it("diceAtaqueFisico: proficiência F reduz exatamente 1 dado comparado a E", () => {
    const comE = withProfs(makeCharacter(), { combateCorpoACorpo: "E" });
    const comF = withProfs(makeCharacter(), { combateCorpoACorpo: "F" });
    assert.equal(diceAtaqueFisico(comE, "destreza", "combateCorpoACorpo", 0) - diceAtaqueFisico(comF, "destreza", "combateCorpoACorpo", 0), 1);
  });
  it("diceAtaqueFisico: os dois em F nunca fica negativo (piso em 0)", () => {
    const attacker = withProfs(withAttrs(makeCharacter(), { destreza: "F" }), { combateCorpoACorpo: "F" });
    assert.equal(diceAtaqueFisico(attacker, "destreza", "combateCorpoACorpo", 0), 0);
  });

  it("diceAtaqueMagico (fonte inteligencia): Inteligência F reduz exatamente 1 dado comparado a E", (t) => {
    const comE = withAttrs(makeCharacter(), { inteligencia: "E" });
    const comF = withAttrs(makeCharacter(), { inteligencia: "F" });
    assert.equal(
      diceAtaqueMagico(comE, 1, 1, "inteligencia", 0) - diceAtaqueMagico(comF, 1, 1, "inteligencia", 0),
      1
    );
  });

  it("resolveRolagemDefesa: Defesa em E dá 2 dados (vigor E + prof E)", (t) => {
    const comE = withProfs(makeCharacter(), { defesaProf: "E" });
    mockDice(t, [1, 1]);
    const rE = resolveRolagemDefesa({ defensor: comE, defesaAtributo: "vigor" });
    assert.equal(rE.totalDice, 2);
  });
  it("resolveRolagemDefesa: Esquiva em F (sem treino) dá 0 dados de proficiência (destreza E + F = 1)", (t) => {
    const comF = withProfs(makeCharacter(), { esquiva: "F" });
    mockDice(t, [1]);
    const rF = resolveRolagemDefesa({ defensor: comF, defesaAtributo: "destreza" });
    assert.equal(rF.totalDice, 1);
  });

  it("resolveAtaque: defensor com Vigor F faz qualquer sucesso líquido virar agravante", (t) => {
    const attacker = withProfs(withAttrs(makeCharacter(), { destreza: "A" }), { combateCorpoACorpo: "A" }); // 5+5=10 dados
    const defender = withAttrs(makeCharacter(), { vigor: "F" }); // defesa: vigor F(0) + defesaProf E(1) = 1 dado
    mockDice(t, [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, /*defesa*/ 1]); // ataque: 10 sucessos; defesa: nenhum
    const totalDiceAtaque = diceAtaqueFisico(attacker, "destreza", "combateCorpoACorpo", 0);
    const r = resolveAtaque({ attacker, defender, totalDiceAtaque, defesaAtributo: "vigor" });
    assert.equal(r.tipoFerimento, "agravante");
  });

  it("attrBonus(F) fica no mesmo piso de attrBonus(E) — 0, não negativo (não mexe em HP/MP/stats derivados)", () => {
    assert.equal(attrBonus("F"), 0);
    assert.equal(attrBonus("E"), 0);
  });

  it("painel de Teste (ficha): grau F de atributo ou perícia reduz 1 dado do pool, igual aos outros componentes do cálculo (mesma fórmula de diceAtaqueFisico)", () => {
    // Regressão específica do bug `|| 1`: GRADE_VALUE.F é 0 (falsy) — qualquer
    // ponto do código que ainda usasse `GRADE_VALUE[grau] || 1` trataria F
    // como E silenciosamente. Cobre a fórmula usada no painel de Teste da
    // ficha (point-amaranth-app.jsx) replicando o mesmo cálculo aqui.
    const poolComE = (GRADE_VALUE.E ?? 1) + (GRADE_VALUE.C ?? 1);
    const poolComF = (GRADE_VALUE.F ?? 1) + (GRADE_VALUE.C ?? 1);
    assert.equal(poolComE - poolComF, 1);
  });
});

describe("aplicarFerimentos", () => {
  it("agravante reduz 1 HP de verdade", () => {
    const hp = aplicarFerimentos({ current: 3, max: 5, superficiais: 0 }, "agravante");
    assert.equal(hp.current, 2);
    assert.equal(hp.superficiais, 0);
  });
  it("superficial não reduz HP, só marca", () => {
    const hp = aplicarFerimentos({ current: 3, max: 5, superficiais: 0 }, "superficial");
    assert.equal(hp.current, 3);
    assert.equal(hp.superficiais, 1);
  });
  it("com todos os pontos restantes já marcados como superficial, o próximo ferimento vira agravante", () => {
    const hp = aplicarFerimentos({ current: 3, max: 5, superficiais: 3 }, "superficial");
    assert.equal(hp.current, 2); // virou agravante
    assert.equal(hp.superficiais, 2); // clampado ao novo current
  });
  it("quantidade > 1 aplica o mesmo ferimento várias vezes", () => {
    const hp = aplicarFerimentos({ current: 3, max: 5, superficiais: 0 }, "agravante", 2);
    assert.equal(hp.current, 1);
  });
  it("current nunca fica negativo", () => {
    const hp = aplicarFerimentos({ current: 1, max: 5, superficiais: 0 }, "agravante", 5);
    assert.equal(hp.current, 0);
  });
});

// ---------------------------------------------------------------------------
// resolveAtaque — integração: ataque vs defesa vs ferimento
// ---------------------------------------------------------------------------

describe("resolveAtaque", () => {
  it("sucessos líquidos = sucessos do atacante - sucessos da defesa (mínimo 0)", (t) => {
    const attacker = makeCharacter();
    const defender = makeCharacter();
    // ataque: 3 dados, 2 sucessos (7,8,1); defesa: 2 dados, 1 sucesso (9,1)
    mockDice(t, [7, 8, 1, /*defesa*/ 9, 1]);
    const r = resolveAtaque({ attacker, defender, tipoAtaque: "marcial", totalDiceAtaque: 3, defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.successes, 2);
    assert.equal(r.rolagemDefesa.successes, 1);
    assert.equal(r.sucessosLiquidos, 1);
  });
  it("defesa nunca deixa os sucessos líquidos negativos", (t) => {
    mockDice(t, [6, /*defesa*/ 9, 9]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender: makeCharacter(), tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.sucessosLiquidos, 0);
    assert.equal(r.tipoFerimento, null);
    assert.equal(r.feridas, 0);
  });
  it("ferimento agravante quando sucessos líquidos >= Vigor do defensor", (t) => {
    const defender = makeCharacter(); // Vigor E = grau cheio 1
    mockDice(t, [7, /*defesa sem sucesso*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.sucessosLiquidos, 1);
    assert.equal(r.tipoFerimento, "agravante"); // 1 >= Vigor grau cheio 1
    assert.equal(r.feridas, 1);
  });
  it("Letal: reduz o Vigor necessário, pode virar agravante que seria superficial", (t) => {
    const defender = withAttrs(makeCharacter(), { vigor: "D" }); // grau cheio 2
    // defesa: vigor D(2) + defesaProf E(1) = 3 dados
    mockDice(t, [7, /*defesa*/ 1, 1, 1]); // sucessosLiquidos = 1
    const semLetal = resolveAtaque({ attacker: makeCharacter(), defender, tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(semLetal.tipoFerimento, "superficial"); // 1 < 2
    const restore = Math.random;
    Math.random = queuedRandom([7, 1, 1, 1]);
    try {
      const comLetal = resolveAtaque({ attacker: makeCharacter(), defender, tipoAtaque: "marcial", totalDiceAtaque: 1, descritoresAtaque: ["letal"], defesaAtributo: "vigor" });
      assert.equal(comLetal.tipoFerimento, "agravante"); // 1 >= (2-1)
    } finally {
      Math.random = restore;
    }
  });
  it("magia marcada 'superficial' sempre causa ferimento superficial", (t) => {
    const defender = makeCharacter(); // Vigor E = 1, qualquer sucesso líquido já bateria agravante
    mockDice(t, [7, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor", superficial: true });
    assert.equal(r.tipoFerimento, "superficial");
  });
  it("respeita o número de feridas do ataque/magia quando causa ferimento", (t) => {
    mockDice(t, [7, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender: makeCharacter(), tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor", feridas: 2 });
    assert.equal(r.feridas, 2);
  });
  it("Blindado eleva o limiar do atacante pra 7+", (t) => {
    const defender = withDescritores(makeCharacter(), ["blindado"]);
    mockDice(t, [7, /*defesa*/ 1, 1]); // 7 não bate 7+ (precisa >6, ou seja 7 conta — checar limiar exato)
    const r = resolveAtaque({ attacker: makeCharacter(), defender, tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.limiar, LIMIAR_BLINDADO);
    assert.equal(r.rolagemAtaque.successes, 1); // 7 > 6 (LIMIAR_BLINDADO) ainda é sucesso
  });
  it("Blindado bloqueia um dado 6 (que passaria no limiar padrão)", (t) => {
    const defender = withDescritores(makeCharacter(), ["blindado"]);
    mockDice(t, [6, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, tipoAtaque: "marcial", totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.successes, 0); // 6 não é >6
  });
  it("atacante Sortudo (próprio ou do ataque) aplica o re-roll na rolagem de ataque", (t) => {
    mockDice(t, [1, /*reroll*/ 9, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender: makeCharacter(), tipoAtaque: "marcial", totalDiceAtaque: 1, descritoresAtaque: ["sortudo"], defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.sortudoAplicado.novo, 9);
  });
  // sortudo_fisico (14/10, Descendentes de Sabato, pedido do Pedro: "ganhe o
  // descritor sortudo para ataques físicos") — versão restrita do Sortudo
  // normal que só vale quando o ataque NÃO tem o descritor "magia".
  it("atacante com sortudo_fisico aplica o re-roll num ataque FÍSICO (sem descritor magia)", (t) => {
    const attacker = withDescritores(makeCharacter(), ["sortudo_fisico"]);
    mockDice(t, [1, /*reroll*/ 9, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker, defender: makeCharacter(), tipoAtaque: "marcial", totalDiceAtaque: 1, descritoresAtaque: [], defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.sortudoAplicado.novo, 9);
  });
  it("atacante com sortudo_fisico NÃO re-rola num ataque MÁGICO (descritor magia presente)", (t) => {
    const attacker = withDescritores(makeCharacter(), ["sortudo_fisico"]);
    mockDice(t, [1, /*defesa*/ 1, 1]); // sem reroll — só 3 dados consumidos
    const r = resolveAtaque({ attacker, defender: makeCharacter(), tipoAtaque: "magico", totalDiceAtaque: 1, descritoresAtaque: ["magia"], defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.sortudoAplicado, null);
    assert.deepEqual(r.rolagemAtaque.dice, [1]);
  });
  it("sortudo normal (não o _fisico) continua valendo em ataque mágico também", (t) => {
    const attacker = withDescritores(makeCharacter(), ["sortudo"]);
    mockDice(t, [1, /*reroll*/ 9, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker, defender: makeCharacter(), tipoAtaque: "magico", totalDiceAtaque: 1, descritoresAtaque: ["magia"], defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.sortudoAplicado.novo, 9);
  });
  // limiarOverride / totalDiceDefesaManual (14/10, painel Teste — abas
  // Ataque/Magia, pedido do Pedro): a aba Magia ganhou um "Limiar de
  // sucesso" manual (pula limiarAtaque) e as abas Ataque/Magia passaram a
  // pedir "quantos dados o defensor rola" direto em vez de atributo de
  // defesa (ver resolveRolagemDefesa:totalDiceManual).
  it("limiarOverride ignora o cálculo automático de Blindado/Perfurante", (t) => {
    const defender = withDescritores(makeCharacter(), ["blindado"]); // normalmente forçaria limiar 6 (7+)
    mockDice(t, [6, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, totalDiceAtaque: 1, defesaAtributo: "vigor", limiarOverride: 5 });
    assert.equal(r.limiar, 5);
    assert.equal(r.rolagemAtaque.successes, 1); // 6 > 5, sucesso (não precisaria de 7+)
  });
  it("totalDiceDefesaManual repassa pra resolveRolagemDefesa (bypassa atributo/proficiência do alvo)", (t) => {
    const defender = withAttrs(makeCharacter(), { vigor: "A" }); // ignorado
    mockDice(t, [7, /*defesa*/ 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, totalDiceAtaque: 1, defesaAtributo: "vigor", totalDiceDefesaManual: 1 });
    assert.equal(r.rolagemDefesa.totalDice, 1);
  });

  // Queimadura (Pedro, 19/10) — resolveAtaque chama resolveQueimadura por
  // cima da resolução normal, sem misturar os sucessos dos dois.
  it("sem o descritor Queimadura, result.queimadura é null", (t) => {
    mockDice(t, [7, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender: makeCharacter(), totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.queimadura, null);
  });
  it("com Queimadura e sucesso líquido >=1, rola a queimadura separada (ferimentos à parte)", (t) => {
    const defender = makeCharacter(); // Vigor E, grau cheio 1
    mockDice(t, [7, /*defesa*/ 1, 1, /*queimadura*/ 9]);
    const r = resolveAtaque({
      attacker: makeCharacter(), defender, totalDiceAtaque: 1,
      descritoresAtaque: ["queimadura"], defesaAtributo: "vigor",
    });
    assert.equal(r.sucessosLiquidos, 1);
    assert.equal(r.tipoFerimento, "agravante");
    assert.equal(r.feridas, 1);
    assert.ok(r.queimadura);
    assert.equal(r.queimadura.dados, 1);
    assert.equal(r.queimadura.sucessos, 1);
    assert.equal(r.queimadura.tipoFerimento, "agravante");
    assert.equal(r.queimadura.feridas, 1);
  });
  it("sem sucesso líquido no ataque principal (defesa cancela tudo), Queimadura não dispara", (t) => {
    mockDice(t, [6, /*defesa*/ 9, 9]); // sucessosLiquidos = 0, nenhum dado extra de queimadura consumido
    const r = resolveAtaque({
      attacker: makeCharacter(), defender: makeCharacter(), totalDiceAtaque: 1,
      descritoresAtaque: ["queimadura"], defesaAtributo: "vigor",
    });
    assert.equal(r.sucessosLiquidos, 0);
    assert.equal(r.queimadura, null);
  });

  // Azarado (21/10, descritor do DEFENSOR): re-rola o primeiro sucesso do
  // ATACANTE dentro de resolveAtaque.
  it("defensor Azarado re-rola o primeiro sucesso do atacante", (t) => {
    const defender = withDescritores(makeCharacter(), ["azarado"]);
    // ataque: 3 dados (1,7,2) -> 1 sucesso (o 7); reroll do 7 vira 10; defesa: 2 dados sem sucesso
    mockDice(t, [1, 7, 2, /*reroll azarado*/ 10, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, totalDiceAtaque: 3, defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.azaradoAplicado.original, 7);
    assert.equal(r.rolagemAtaque.azaradoAplicado.novo, 10);
    assert.equal(r.rolagemAtaque.successes, 1); // 10 ainda é sucesso
  });
  it("sem Azarado no defensor, não mexe na rolagem do atacante", (t) => {
    const defender = makeCharacter();
    mockDice(t, [1, 7, 2, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, totalDiceAtaque: 3, defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.azaradoAplicado, undefined);
    assert.deepEqual(r.rolagemAtaque.dice, [1, 7, 2]);
  });

  // Descritores novos (21/10) wired no resultado de resolveAtaque.
  it("result.resistente reflete o descritor do defensor", (t) => {
    const defender = withDescritores(makeCharacter(), ["resistente"]);
    mockDice(t, [7, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender, totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.resistente, true);
    assert.equal(r.tipoFerimento, "superficial"); // Vigor necessário 1+1=2, só 1 sucesso líquido
  });
  it("result.envenenamento/carga/drenante são wired e null quando o ataque não tem o descritor", (t) => {
    mockDice(t, [7, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender: makeCharacter(), totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.envenenamento, null);
    assert.equal(r.carga, null);
    assert.equal(r.drenante, null);
  });
  it("Drenante: wired no resultado quando o ataque tem o descritor, houve sucesso líquido e o alvo tem mana", (t) => {
    mockDice(t, [7, /*defesa*/ 1, 1]);
    const defender = { ...makeCharacter(), mp: { current: 2, max: 3 } };
    const r = resolveAtaque({
      attacker: makeCharacter(), defender, totalDiceAtaque: 1,
      descritoresAtaque: ["drenante"], defesaAtributo: "vigor",
    });
    assert.deepEqual(r.drenante, { aplicou: true, manaRoubadaDoAlvo: 1, manaRecuperadaPeloAtacante: 1 });
  });
  it("Carga: as cargas guardadas entram no ataque e as do ataque ficam para depois", (t) => {
    mockDice(t, [5, /*defesa*/ 1, 1]);
    const r = resolveAtaque({
      attacker: makeCharacter(), defender: makeCharacter(), totalDiceAtaque: 1,
      descritoresAtaque: ["carga_2"], defesaAtributo: "vigor", cargasDoAtacante: 1,
    });
    assert.deepEqual(r.rolagemAtaque.dice, [6]); // 5 + 1 da carga guardada
    assert.equal(r.rolagemAtaque.successes, 1);
    assert.deepEqual(r.carga, { cargasAntes: 1, cargasUsadas: 1, cargasGanhas: 2, cargasDepois: 2 });
  });
  it("Envenenamento: wired e respeita limiteAtual/feridasAtuais passados", (t) => {
    mockDice(t, [7, /*defesa*/ 1, 1, /*envenenamento_1*/ 10]);
    const r = resolveAtaque({
      attacker: makeCharacter(), defender: makeCharacter(), totalDiceAtaque: 1,
      descritoresAtaque: ["envenenamento_1"], defesaAtributo: "vigor",
      envenenamentoLimiteAtual: 0, envenenamentoFeridasAtuais: 0,
    });
    assert.equal(r.envenenamento.aplicouFerimento, true);
    assert.equal(r.envenenamento.limiteDepois, 1);
  });
});

describe("resolveAtaque — Queimadura concedida pelo personagem (Encantamento Flamejante, 19/10)", () => {
  it("character.descritores com 'queimadura' NÃO entra automaticamente — quem chama precisa montar descritoresAtaque via descritoresEfetivosDoAtaque", (t) => {
    // resolveAtaque é agnóstico a quem monta descritoresAtaque (docs/
    // SISTEMA_MAGIA.md) — a soma do descritor de PERSONAGEM acontece em
    // descritoresEfetivosDoAtaque (ver describe acima), não dentro de
    // resolveAtaque. Este teste documenta essa fronteira.
    const attacker = withDescritores(makeCharacter(), ["queimadura"]);
    mockDice(t, [7, /*defesa*/ 1, 1]); // sem dado extra de queimadura: descritoresAtaque não foi passado
    const r = resolveAtaque({ attacker, defender: makeCharacter(), totalDiceAtaque: 1, defesaAtributo: "vigor" });
    assert.equal(r.queimadura, null);
  });
});

// ---------------------------------------------------------------------------
// resolveAtaqueEmArea — "Em área": rola uma vez, cada alvo defende por si
// ---------------------------------------------------------------------------

describe("resolveAtaqueEmArea", () => {
  it("rola o ataque uma única vez e aplica contra a defesa de cada alvo", (t) => {
    const alvo1 = makeCharacter(); // defesa: vigor E(1)+defesaProf E(1) = 2 dados
    const alvo2 = withAttrs(makeCharacter(), { vigor: "C" }); // defesa: vigor C(3)+defesaProf E(1) = 4 dados
    mockDice(t, [7, 8, /*defesa alvo1*/ 1, 1, /*defesa alvo2*/ 1, 1, 1, 1]);
    const r = resolveAtaqueEmArea({
      attacker: makeCharacter(), defenders: [alvo1, alvo2], tipoAtaque: "marcial",
      totalDiceAtaque: 2, defesaAtributo: "vigor",
    });
    assert.equal(r.rolagemAtaqueBase.successes, 2); // mesma rolagem reaproveitada
    assert.equal(r.resultados.length, 2);
    assert.equal(r.resultados[0].sucessosAtaque, 2);
    assert.equal(r.resultados[1].sucessosAtaque, 2);
  });
  it("cada alvo tem seu próprio limiar (Blindado individual)", (t) => {
    const alvoBlindado = withDescritores(makeCharacter(), ["blindado"]);
    const alvoNormal = makeCharacter();
    mockDice(t, [6, /*defesa alvoBlindado*/ 1, 1, /*defesa alvoNormal*/ 1, 1]);
    const r = resolveAtaqueEmArea({
      attacker: makeCharacter(), defenders: [alvoBlindado, alvoNormal], tipoAtaque: "marcial",
      totalDiceAtaque: 1, defesaAtributo: "vigor",
    });
    assert.equal(r.resultados[0].sucessosAtaque, 0); // 6 não bate 7+ pro Blindado
    assert.equal(r.resultados[1].sucessosAtaque, 1); // 6 bate 6+ pro normal
  });
  it("Queimadura (19/10) é resolvida por alvo, a partir dos sucessos líquidos de cada um", (t) => {
    const alvo1 = makeCharacter(); // Vigor E, defesa 2 dados
    const alvo2 = withAttrs(makeCharacter(), { vigor: "D" }); // Vigor D (grau cheio 2), defesa 3 dados
    mockDice(t, [
      7, // ataque base, 1 sucesso
      /*defesa alvo1*/ 1, 1,
      /*queimadura alvo1*/ 9,
      /*defesa alvo2*/ 1, 1, 1,
      /*queimadura alvo2*/ 9,
    ]);
    const r = resolveAtaqueEmArea({
      attacker: makeCharacter(), defenders: [alvo1, alvo2], tipoAtaque: "marcial",
      totalDiceAtaque: 1, defesaAtributo: "vigor", descritoresAtaque: ["queimadura"],
    });
    assert.ok(r.resultados[0].queimadura);
    assert.equal(r.resultados[0].queimadura.sucessos, 1);
    assert.equal(r.resultados[0].queimadura.tipoFerimento, "agravante"); // 1 >= Vigor grau cheio 1
    assert.ok(r.resultados[1].queimadura);
    assert.equal(r.resultados[1].queimadura.sucessos, 1);
    assert.equal(r.resultados[1].queimadura.tipoFerimento, "superficial"); // 1 < Vigor grau cheio 2
  });
  it("defesaAtributoPorDefensor escolhe o atributo de defesa individualmente", (t) => {
    const alvo1 = withAttrs(makeCharacter(), { vigor: "B" });
    const alvo2 = withAttrs(makeCharacter(), { destreza: "B" });
    mockDice(t, [7, /*defesa alvo1 (vigor B=4 + defesaProf E=1 = 5)*/ 1, 1, 1, 1, 1, /*defesa alvo2 (destreza B=4+1=5)*/ 1, 1, 1, 1, 1]);
    const r = resolveAtaqueEmArea({
      attacker: makeCharacter(), defenders: [alvo1, alvo2], tipoAtaque: "marcial",
      totalDiceAtaque: 1, defesaAtributoPorDefensor: (d) => (d === alvo1 ? "vigor" : "destreza"),
    });
    assert.equal(r.resultados[0].rolagemDefesa.totalDice, 5);
    assert.equal(r.resultados[1].rolagemDefesa.totalDice, 5);
  });
});

// ---------------------------------------------------------------------------
// defaultAttacksForCharacter / BASE_ATTACK_TYPES
// ---------------------------------------------------------------------------

describe("defaultAttacksForCharacter", () => {
  it("retorna Ataque desarmado, Arma branca e Revólver", () => {
    const nomes = defaultAttacksForCharacter().map((a) => a.nome);
    assert.deepEqual(nomes, ["Ataque desarmado", "Arma branca", "Revólver"]);
  });
  it("ataques desarmados não são letais por padrão; os outros dois são", () => {
    const [desarmado, armaBranca, revolver] = defaultAttacksForCharacter();
    assert.equal(desarmado.descritores.includes("letal"), false);
    assert.equal(armaBranca.descritores.includes("letal"), true);
    assert.equal(revolver.descritores.includes("letal"), true);
  });
});

// ---------------------------------------------------------------------------
// Fichas do Grupo Aurora (Sidepoint) — confere Defesa/Acerto/HP/SP (Resistência
// Natural saiu da ficha em 14/10, não é mais testada aqui).
// ---------------------------------------------------------------------------

// 21/10: a antiga estatística "defesa" (computeStat, fórmula "8 + bônus")
// saiu de STAT_LIST/STAT_BASE_DEFAULTS/STAT_PROF_LINK (docs/ATUALIZACAO_21-10.md
// item 1, "remova a fórmula antiga Defesa = 8+bônus e o painel antigo de
// Defesa") — por isso os valores "esperado.defesa" abaixo (que já refletiam
// essa fórmula morta, nunca lida por resolveAtaque de verdade) saíram do
// teste junto. A Defesa de verdade agora é a rolagem em resolveRolagemDefesa
// (ver describe acima), que já usa defesaProf.
describe("fichas do Grupo Aurora (Sidepoint)", () => {
  // 25/11: Persistente não soma mais +1 HP/SP (passivas de combate aposentadas) — HP/SP esperados ajustados.
  const corpoACorpo = ACERTOS_POR_TIPO.find((e) => e.key === "corpoACorpo");
  const armaDeFogo = ACERTOS_POR_TIPO.find((e) => e.key === "armaDeFogo");

  const AURORA = [
    {
      nome: "Leon Winters",
      atributosGerais: { destreza: "C", vigor: "E" },
      proficiencias: { combateCorpoACorpo: "C", armasDeFogo: "E", defesaProf: "D" },
      procs: ["golpe_certeiro", "reflexo_agil", "persistente"],
      esperado: { acerto: [4, 2], hp: 2, sp: 3 },
    },
    {
      nome: "Merkel Winters",
      atributosGerais: { destreza: "D", vigor: "D" },
      proficiencias: { combateCorpoACorpo: "C", armasDeFogo: "E", defesaProf: "D" },
      procs: ["persistente", "instinto_selvagem", "furia_crescente"],
      esperado: { acerto: [3, 1], hp: 3, sp: 3 },
    },
    {
      nome: "Raiko",
      atributosGerais: { destreza: "E", vigor: "D" },
      proficiencias: { combateCorpoACorpo: "D", armasDeFogo: "E", defesaProf: "E" },
      procs: ["golpe_penetrante", "furia_crescente", "instinto_selvagem"],
      esperado: { acerto: [1, 0], hp: 3, sp: 3 },
    },
    {
      nome: "Akira Cagliostro",
      atributosGerais: { destreza: "C", vigor: "E" },
      proficiencias: { combateCorpoACorpo: "E", armasDeFogo: "E", defesaProf: "D" },
      procs: ["reflexo_agil", "golpe_certeiro", "persistente"],
      esperado: { acerto: [2, 2], hp: 2, sp: 3 },
    },
    {
      nome: "K (Kanny)",
      atributosGerais: { destreza: "C", vigor: "E" },
      proficiencias: { combateCorpoACorpo: "D", armasDeFogo: "D", defesaProf: "E" },
      procs: ["reflexo_agil", "golpe_certeiro", "furia_crescente"],
      esperado: { acerto: [3, 3], hp: 2, sp: 3 },
    },
    {
      nome: "Mevil Ishran",
      atributosGerais: { destreza: "E", vigor: "D" },
      proficiencias: { combateCorpoACorpo: "D", armasDeFogo: "E", defesaProf: "D" },
      procs: ["persistente", "blindagem_reativa", "fortaleza_viva"],
      esperado: { acerto: [1, 0], hp: 3, sp: 3 },
    },
  ];

  for (const ficha of AURORA) {
    it(`${ficha.nome}: Defesa, Acerto por tipo e HP/SP batem com a ficha`, () => {
      const c = makeCharacter({
        atributosGerais: { ...makeCharacter().atributosGerais, ...ficha.atributosGerais },
        proficiencias: { ...PROFICIENCIAS_DEFAULT, ...ficha.proficiencias },
        procs: ficha.procs,
        sp: { max: 3 }, // no arquivo de sementes, sp.max salvo é sempre 3 — computeMaxSP soma o +1 do Persistente
      });
      assert.equal(computeAcertoTipo(c, corpoACorpo).total, ficha.esperado.acerto[0], "Acerto corpo a corpo");
      assert.equal(computeAcertoTipo(c, armaDeFogo).total, ficha.esperado.acerto[1], "Acerto arma de fogo");
      assert.equal(computeMaxHP(c), ficha.esperado.hp, "HP máximo");
      assert.equal(computeMaxSP(c), ficha.esperado.sp, "SP máximo");
    });
  }
});

describe("Arma de fogo (29/10)", () => {
  it("limiar 7+ como Pesado; Perfurante ignora", () => {
    assert.equal(limiarAtaque({ atacante: {}, defensor: {}, descritoresAtaque: ["arma_de_fogo"] }), LIMIAR_BLINDADO);
    assert.equal(limiarAtaque({ atacante: {}, defensor: {}, descritoresAtaque: ["arma_de_fogo", "perfurante"] }), LIMIAR_SUCESSO);
  });
  it("passando do Vigor: 1 agravante + 1 superficial; senão 2 superficiais", () => {
    assert.deepEqual(ferimentosDoAtaque("agravante", 1, ["arma_de_fogo"]), { feridas: 2, agravantes: 1, superficiais: 1 });
    assert.deepEqual(ferimentosDoAtaque("superficial", 1, ["arma_de_fogo"]), { feridas: 2, agravantes: 0, superficiais: 2 });
    assert.deepEqual(ferimentosDoAtaque(null, 2, ["arma_de_fogo"]), { feridas: 0, agravantes: 0, superficiais: 0 });
  });
  it("sem Arma de fogo nem Pesado, regra de sempre (todos do mesmo tipo)", () => {
    assert.deepEqual(ferimentosDoAtaque("agravante", 2, ["letal"]), { feridas: 2, agravantes: 2, superficiais: 0 });
  });
  it("todo ataque de arma de fogo ganha o descritor, inclusive ataque salvo antigo", () => {
    assert.ok(descritoresEfetivosDoAtaque({}, { tipo: "arma_de_fogo", descritores: ["letal"] }).includes("arma_de_fogo"));
    assert.ok(!descritoresEfetivosDoAtaque({}, { tipo: "marcial", descritores: ["letal"] }).includes("arma_de_fogo"));
  });
});

describe("Sangramento (04/11, igual ao Envenenamento)", () => {
  it("sem sucesso líquido no ataque, nada", () => {
    assert.equal(resolveSangramento({ descritoresAtaque: ["sangramento_1"], sucessosLiquidosAtaque: 0 }), null);
  });
  it("Sangramento 1 com sucesso (7+): 1 ferimento superficial e limite 1", (t) => {
    mockDice(t, [7]);
    const r = resolveSangramento({ descritoresAtaque: ["sangramento_1"], sucessosLiquidosAtaque: 2 });
    assert.equal(r.dados, 1);
    assert.equal(r.aplicouFerimento, true);
    assert.equal(r.limiteDepois, 1);
  });
  it("já no limite: nada acontece", (t) => {
    mockDice(t, [9]);
    const r = resolveSangramento({ descritoresAtaque: ["sangramento_1"], sucessosLiquidosAtaque: 1, limiteAtual: 1, feridasAtuais: 1 });
    assert.equal(r.aplicouFerimento, false);
  });
  it("6 não é sucesso (precisa de 7+)", (t) => {
    mockDice(t, [6]);
    assert.equal(resolveSangramento({ descritoresAtaque: ["sangramento_1"], sucessosLiquidosAtaque: 1 }).aplicouFerimento, false);
  });
  it("Imune a Envenenamento não protege do Sangramento", (t) => {
    mockDice(t, [8]);
    const r = resolveSangramento({ defender: { descritores: ["imune_envenenamento"] }, descritoresAtaque: ["sangramento_1"], sucessosLiquidosAtaque: 1 });
    assert.equal(r.aplicouFerimento, true);
  });
});

describe("Redundância de Letal → Sangramento 1 (05/11)", () => {
  it("arma com Letal + Letal racial: o ataque ganha Sangramento 1", () => {
    const d = descritoresEfetivosDoAtaque({ descritores: ["letal"] }, { descritores: ["letal"] });
    assert.ok(d.includes("sangramento_1"));
  });
  it("arma sem Letal + Letal racial: só Letal, sem Sangramento", () => {
    const d = descritoresEfetivosDoAtaque({ descritores: ["letal"] }, { descritores: [] });
    assert.ok(d.includes("letal"));
    assert.ok(!d.some((x) => x.startsWith("sangramento")));
  });
  it("arma com Letal e personagem sem Letal: nada muda", () => {
    const d = descritoresEfetivosDoAtaque({ descritores: [] }, { descritores: ["letal"] });
    assert.deepEqual(d, ["letal"]);
  });
  it("teto de 2 por ataque e soma com Sangramento que o ataque já tenha", () => {
    const d = descritoresEfetivosDoAtaque({ descritores: ["letal"] }, { descritores: ["letal", "letal", "letal", "sangramento_1"] });
    assert.ok(d.includes("sangramento_2"));
    assert.equal(grauSangramento(d), 3);
  });
});

describe("Defesa com dados digitados + tipo de defesa (07/11)", () => {
  it("Preciso/Esmagador com dados digitados: valem pelo Ágil/Firme do alvo (29/12)", (t) => {
    mockDice(t, Array(20).fill(1));
    const base = { totalDiceManual: 4 };
    assert.equal(resolveRolagemDefesa({ ...base, defensor: { descritores: [] }, defesaAtributo: "destreza", descritoresAtaque: ["preciso_2"] }).totalDice, 4);
    assert.equal(resolveRolagemDefesa({ ...base, defensor: { descritores: ["agil_1"] }, defesaAtributo: "forca", descritoresAtaque: ["preciso_2"] }).totalDice, 2);
    const outra = resolveRolagemDefesa({ ...base, defensor: { descritores: ["firme_1"] }, descritoresAtaque: ["preciso_2", "esmagador_1"] });
    assert.equal(outra.totalDice, 3);
    assert.equal(outra.profKey, null);
  });
});

describe("Ágil N igual ao Firme, na esquiva (07/11)", () => {
  it("vale o maior N entre fontes", () => {
    assert.equal(grauAgil(["agil_1", "agil_2"]), 2);
  });
  it("esquivando: tira N dados e soma N sucessos garantidos; bloqueando: nada", (t) => {
    mockDice(t, Array(20).fill(1));
    const defensor = withDescritores(withAttrs(makeCharacter(), { destreza: 3 }), ["agil_1"]);
    const esq = resolveRolagemDefesa({ defensor, defesaAtributo: "destreza" });
    const blq = resolveRolagemDefesa({ defensor, defesaAtributo: "forca" });
    assert.equal(esq.agilGarantidos, 1);
    assert.equal(esq.successes, 1); // dados todos 1: só o garantido
    assert.equal(blq.agilGarantidos, 0);
    const semAgil = resolveRolagemDefesa({ defensor: { ...defensor, descritores: [] }, defesaAtributo: "destreza" });
    assert.equal(esq.totalDice, semAgil.totalDice - 1);
  });
});

describe("Leve (09/11): 1 a menos no limiar, no máximo 1 agravante, anula com Pesado", () => {
  const c = () => makeCharacter();
  const blindado = () => ({ ...makeCharacter(), descritores: ["blindado"] });
  it("acerta com 5+ (6+ contra Blindado)", () => {
    assert.equal(limiarAtaque({ atacante: c(), defensor: c(), descritoresAtaque: ["leve"] }), LIMIAR_SUCESSO - 1);
    assert.equal(limiarAtaque({ atacante: c(), defensor: blindado(), descritoresAtaque: ["leve"] }), LIMIAR_SUCESSO);
  });
  it("Leve + Pesado se anulam (6+, 7+ contra Blindado)", () => {
    assert.equal(limiarAtaque({ atacante: c(), defensor: c(), descritoresAtaque: ["leve", "pesado"] }), LIMIAR_SUCESSO);
    assert.equal(limiarAtaque({ atacante: c(), defensor: blindado(), descritoresAtaque: ["leve", "pesado"] }), LIMIAR_BLINDADO);
  });
  it("arma de fogo curta (Leve + Arma de fogo): 6+", () => {
    assert.equal(limiarAtaque({ atacante: c(), defensor: c(), descritoresAtaque: ["veloz", "arma_de_fogo", "leve"] }), LIMIAR_SUCESSO);
  });
  it("no máximo 1 agravante; arma de fogo continua 1 agravante + 1 superficial", () => {
    assert.deepEqual(ferimentosDoAtaque("agravante", 2, ["leve"]), { feridas: 2, agravantes: 1, superficiais: 1 });
    assert.deepEqual(ferimentosDoAtaque("agravante", 1, ["leve"]), { feridas: 1, agravantes: 1, superficiais: 0 });
    assert.deepEqual(ferimentosDoAtaque("agravante", 2, ["leve", "arma_de_fogo"]), { feridas: 2, agravantes: 1, superficiais: 1 });
    // Leve + Pesado se anulam: ataque normal, 1 ferimento.
    assert.deepEqual(ferimentosDoAtaque("agravante", 2, ["leve", "pesado"]), { feridas: 1, agravantes: 1, superficiais: 0 });
  });
});

describe("Pesado (09/11): 2 ferimentos, nunca 2 agravantes", () => {
  it("passando do Vigor: 1 agravante + 1 superficial; abaixo: 2 superficiais", () => {
    assert.deepEqual(ferimentosDoAtaque("agravante", 2, ["pesado", "letal"]), { feridas: 2, agravantes: 1, superficiais: 1 });
    assert.deepEqual(ferimentosDoAtaque("superficial", 2, ["pesado"]), { feridas: 2, agravantes: 0, superficiais: 2 });
  });
  it("qualquer ataque com Pesado causa 2 (ex.: Golpe Gigante numa arma de 1 ferimento)", () => {
    assert.deepEqual(ferimentosDoAtaque("agravante", 1, ["pesado", "em_area"]), { feridas: 2, agravantes: 1, superficiais: 1 });
  });
});

describe("Magia Inata como disciplina no slot (02/12)", () => {
  it("+1 MP máximo com \"magia-inata\" em disciplinas, no encaixe extra ou no flag antigo", () => {
    assert.equal(computeMaxMana({ mp: { max: 3 }, disciplinas: [{ disciplinaId: "arquetipo-artista-marcial-fluxo" }, { disciplinaId: "magia-inata" }, null] }), 4);
    assert.equal(computeMaxMana({ mp: { max: 3 }, disciplinas: [], disciplinaExtraHumano: { disciplinaId: "magia-inata" } }), 4);
    assert.equal(computeMaxMana({ mp: { max: 3 }, disciplinaMagica: { magiaInata: true } }), 4);
    assert.equal(computeMaxMana({ mp: { max: 3 }, disciplinas: [{ disciplinaId: "oficio-alquimia" }] }), 3);
  });
  it("+1d10 no ataque mágico com Magia Inata no slot", () => {
    const sem = { atributosGerais: { inteligencia: 2 }, proficiencias: { magiaOfensiva: 1 }, disciplinas: [] };
    const com = { ...sem, disciplinas: [{ disciplinaId: "magia-inata" }] };
    assert.equal(diceAtaqueMagico(com, 0, 0) - diceAtaqueMagico(sem, 0, 0), 1);
  });
});

// 15/12/2026 (Pedro): Sortudo e Azarado acumulam na ficha.
describe("Sortudo/Azarado acumulados", () => {
  const comRandom = (seq, fn) => { const orig = Math.random; let i = 0; Math.random = () => seq[i++ % seq.length]; try { return fn(); } finally { Math.random = orig; } };
  it("Sortudo 2 re-rola os dois primeiros 1 ou 2", () => {
    // dados 1, 2, 1 (0.0, 0.1, 0.0) e depois 10, 8
    const r = comRandom([0.0, 0.1, 0.0, 0.95, 0.75], () => rolarComSortudo(3, 5, 2));
    assert.deepEqual(r.dice, [10, 8, 1]);
    assert.equal(r.sortudoAplicados.length, 2);
    assert.equal(r.sortudoAplicado.indice, 0);
  });
  it("true continua valendo 1", () => {
    const r = comRandom([0.0, 0.1, 0.95], () => rolarComSortudo(2, 5, true));
    assert.deepEqual(r.dice, [10, 2]);
  });
  it("Azarado 2 re-rola os dois primeiros 6 ou 7 (29/12); 8, 9 e 10 ficam", () => {
    const base = { dice: [8, 6, 9, 7, 10, 7], successes: 6, criticos: 1, superSucesso: true };
    const r = comRandom([0.0, 0.35], () => aplicarAzarado(base, 5, 2));
    assert.deepEqual(r.dice, [8, 1, 9, 4, 10, 7]);
    assert.equal(r.successes, 4);
    assert.equal(r.azaradoAplicados.length, 2);
  });
  it("dado re-rolado não volta: se o novo for 7, o Azarado passa ao próximo", () => {
    const base = { dice: [7, 6], successes: 2, criticos: 0, superSucesso: false };
    const r = comRandom([0.65], () => aplicarAzarado(base, 5, 1)); // 7 -> 7
    assert.deepEqual(r.dice, [7, 6]);
    assert.equal(r.azaradoAplicados.length, 1);
  });
  it("Sortudo e Azarado se cancelam um por um", () => {
    assert.deepEqual(cancelarSortudoAzarado(2, 1), { sortudo: 1, azarado: 0 });
    assert.deepEqual(cancelarSortudoAzarado(1, 3), { sortudo: 0, azarado: 2 });
    assert.deepEqual(cancelarSortudoAzarado(1, 1), { sortudo: 0, azarado: 0 });
  });
  it("conta as fontes: personagem + arma, sem contar a cópia duas vezes", () => {
    const atk = { descritores: ["sortudo"], fontesDescritores: { sortudo: 2 } };
    assert.equal(fontesDoDescritor(atk, "sortudo"), 2);
    assert.equal(sortudoDoAtacante(atk, ["sortudo", "sortudo"]), 3); // arma + cópia do personagem
    assert.equal(sortudoDoAtacante({ descritores: [] }, ["sortudo"]), 1);
    assert.equal(sortudoDoAtacante({ descritores: ["sortudo_fisico"] }, ["magia"], true), 0);
  });
});

describe("comRecursosCalculados (16/12)", () => {
  it("troca o máximo salvo pelo calculado e limita o atual", async () => {
    const { comRecursosCalculados, computeMaxSP, computeMaxHP } = await import("./engine.js");
    const c = withDescritores({ ...makeCharacter(), sp: { current: 3, max: 3 }, hp: { current: 9, max: 9 } }, ["sp_maximo_1"]);
    const r = comRecursosCalculados(c);
    assert.equal(r.sp.max, computeMaxSP(c));
    assert.equal(r.sp.max, 4);
    assert.equal(r.sp.current, 3);
    assert.equal(r.hp.max, computeMaxHP(c));
    assert.equal(r.hp.current, r.hp.max);
    assert.equal(comRecursosCalculados(null), null);
  });
});

describe("Resistente +N e Letal +N acumulam (22/12, revisão 4)", () => {
  it("grau: o descritor vale 1 e cada +N soma por cima", () => {
    assert.equal(grauResistente(["resistente"]), 1);
    assert.equal(grauResistente(["resistente", "resistente_mais_1"]), 2);
    assert.equal(grauResistente(["resistente_mais_1"]), 1);
    assert.equal(grauLetal(["letal", "letal_mais_1"]), 2);
  });
  it("Vigor necessário = Vigor + Resistente − Letal (mínimo 1)", () => {
    assert.equal(determinarFerimento({ sucessosLiquidos: 3, vigorGrauCheio: 1, resistente: 2 }), "agravante");
    assert.equal(determinarFerimento({ sucessosLiquidos: 2, vigorGrauCheio: 1, resistente: 2 }), "superficial");
    assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 3, letal: 2 }), "agravante");
    assert.equal(determinarFerimento({ sucessosLiquidos: 1, vigorGrauCheio: 2, letal: 1, resistente: 1 }), "superficial");
    assert.equal(determinarFerimento({ sucessosLiquidos: 2, vigorGrauCheio: 2, letal: true, resistente: true }), "agravante");
  });
});

describe("Preciso/Esmagador contra Ágil/Firme (29/12)", () => {
  it("Preciso N tira N dados só de quem tem Ágil; Esmagador N só de quem tem Firme", () => {
    assert.equal(descontoDePrecisoEsmagador(["preciso_2"], { descritores: ["agil_1"] }), 2);
    assert.equal(descontoDePrecisoEsmagador(["preciso_2"], { descritores: [] }), 0);
    assert.equal(descontoDePrecisoEsmagador(["esmagador_1"], { descritores: ["firme_2"] }), 1);
    assert.equal(descontoDePrecisoEsmagador(["esmagador_1"], { descritores: ["agil_1"] }), 0);
    assert.equal(descontoDePrecisoEsmagador(["preciso_1", "esmagador_2"], { descritores: ["agil_1", "firme_1"] }), 3);
  });
  it("vale em qualquer defesa, inclusive com dados digitados à mão", (t) => {
    mockDice(t, Array(20).fill(1));
    const r = resolveRolagemDefesa({ defensor: { descritores: ["agil_1"] }, defesaAtributo: "vigor", descritoresAtaque: ["preciso_2"], totalDiceManual: 4 });
    assert.equal(r.totalDice, 2);
    const s = resolveRolagemDefesa({ defensor: { descritores: [] }, defesaAtributo: "destreza", descritoresAtaque: ["preciso_2"], totalDiceManual: 4 });
    assert.equal(s.totalDice, 4);
  });
});

describe("Furtivo + Camuflagem Animal (29/12)", () => {
  it("+1d10 só com o descritor Furtivo no ataque e o marcador da Camuflagem Animal", () => {
    const ningen = { descritores: ["furtivo_ataque_extra"] };
    assert.equal(dadoExtraFurtivo(ningen, ["furtivo"]), 1);
    assert.equal(dadoExtraFurtivo(ningen, []), 0);
    assert.equal(dadoExtraFurtivo({ descritores: [] }, ["furtivo"]), 0);
    assert.equal(dadoExtraFurtivo({ descritores: [], habilidadeSecundaria: "camuflagem-animal" }, ["furtivo"]), 1); // ficha antiga
  });
  it("resolveAtaque rola o dado a mais", (t) => {
    mockDice(t, Array(20).fill(1));
    const r = resolveAtaque({ attacker: withDescritores(makeCharacter(), ["furtivo_ataque_extra"]), defender: makeCharacter(), totalDiceAtaque: 2, descritoresAtaque: ["furtivo"], defesaAtributo: "vigor" });
    assert.equal(r.rolagemAtaque.dice.length, 3);
    assert.equal(r.dadoFurtivo, 1);
  });
});

describe("Ocultar Presença (29/12)", () => {
  it("pool normal (Destreza ou Manipulação + Furtividade) ou 3d10 fixo", () => {
    const c = { atributosGerais: { destreza: 3, manipulacao: 2 }, proficiencias: { furtividade: 2 } };
    assert.equal(dadosDoOcultarPresenca(c, "destreza"), 5);
    assert.equal(dadosDoOcultarPresenca(c, "manipulacao"), 4);
    assert.equal(dadosDoOcultarPresenca(c, "custom"), 3);
  });
  it("os sucessos da rolagem viram a dificuldade para localizar", (t) => {
    mockDice(t, [10, 7, 1]);
    const r = resolveOcultarPresenca({ atributosGerais: {}, proficiencias: {} }, "custom");
    assert.equal(r.totalDice, 3);
    assert.equal(r.sucessos, 2);
  });
  it("quem tem a habilidade: Ladino (inata), Camuflagem Animal", () => {
    assert.ok(temOcultarPresenca({}, [{ nome: "Ocultar Presença" }]));
    assert.ok(temOcultarPresenca({ habilidadeSecundaria: "camuflagem-animal" }));
    assert.ok(!temOcultarPresenca({ descritores: [] }, [{ nome: "Outra" }]));
  });
});

describe("Ataque Furtivo do Ladino soma com a Camuflagem Animal (29/12)", () => {
  it("Ladino +1d10, Ningen Ladino com Camuflagem +2d10, sem Furtivo nada", () => {
    const ladino = { disciplinas: [{ disciplinaId: "arquetipo-ladino-assassino" }], descritores: [] };
    assert.equal(dadoExtraFurtivo(ladino, ["furtivo"]), 1);
    assert.equal(dadoExtraFurtivo({ ...ladino, habilidadeSecundaria: "camuflagem-animal" }, ["furtivo"]), 2);
    assert.equal(dadoExtraFurtivo(ladino, []), 0);
  });
});

describe("Azarado novo no ataque (29/12)", () => {
  it("sucesso 8, 9 ou 10 não é re-rolado", () => {
    const base = { dice: [8, 9, 10], successes: 3, criticos: 1, superSucesso: true };
    assert.equal(aplicarAzarado(base, 5, 3).azaradoAplicado, null);
  });
  it("Sortudo do atacante cancela o Azarado do defensor", (t) => {
    mockDice(t, [1, 7, 2, /*defesa*/ 1, 1]);
    const r = resolveAtaque({ attacker: withDescritores(makeCharacter(), ["sortudo"]), defender: withDescritores(makeCharacter(), ["azarado"]), totalDiceAtaque: 3, defesaAtributo: "vigor" });
    assert.deepEqual(r.rolagemAtaque.dice, [1, 7, 2]);
    assert.equal(r.rolagemAtaque.sortudoAplicado, null);
  });
});

describe("Vantagem (29/12): rola duas vezes e fica com a melhor", () => {
  it("sem o descritor rola uma vez só", () => {
    let n = 0;
    const r = comVantagem(() => ({ successes: ++n }), []);
    assert.equal(n, 1);
    assert.equal(r.vantagem, null);
  });
  it("com vantagem fica com a rolagem de mais sucessos", () => {
    const rolagens = [{ successes: 1, dice: [7] }, { successes: 3, dice: [9, 9, 9] }];
    const r = comVantagem(() => rolagens.shift(), ["vantagem"]);
    assert.equal(r.rolagem.successes, 3);
    assert.equal(r.vantagem.descartada.successes, 1);
  });
  it("no ataque: rola o pool duas vezes", (t) => {
    mockDice(t, [1, 1, /*segunda*/ 9, 9, /*defesa*/ ...Array(20).fill(1)]);
    const r = resolveAtaque({ attacker: makeCharacter(), defender: makeCharacter(), totalDiceAtaque: 2, descritoresAtaque: ["vantagem"], defesaAtributo: "vigor", totalDiceDefesaManual: 1 });
    assert.equal(r.rolagemAtaque.successes, 2);
    assert.equal(r.vantagem.descartada.successes, 0);
  });
});

describe("Super Blindado N (29/12)", async () => {
  const { aplicarSuperBlindado, grauSuperBlindado } = await import("./engine.js");
  it("ignora o superficial quando o ataque tem menos de N sucessos líquidos", () => {
    const r = aplicarSuperBlindado({ tipoFerimento: "superficial", feridas: 1, agravantes: 0, superficiais: 1 }, 2, 3);
    assert.equal(r.superficiais, 0); assert.equal(r.feridas, 0); assert.equal(r.tipoFerimento, null); assert.equal(r.superBlindadoIgnorou, 1);
  });
  it("com N sucessos ou mais, nada muda; o agravante continua", () => {
    assert.equal(aplicarSuperBlindado({ tipoFerimento: "superficial", feridas: 1, agravantes: 0, superficiais: 1 }, 3, 3).superficiais, 1);
    const pesado = aplicarSuperBlindado({ tipoFerimento: "agravante", feridas: 2, agravantes: 1, superficiais: 1 }, 2, 3);
    assert.deepEqual([pesado.agravantes, pesado.superficiais, pesado.feridas, pesado.tipoFerimento], [1, 0, 1, "agravante"]);
  });
  it("vale o maior N entre fontes", () => {
    assert.equal(grauSuperBlindado(["super_blindado_2", "super_blindado_4"]), 4);
    assert.equal(grauSuperBlindado(["blindado"]), 0);
  });
});

describe("Super Blindado anula todos os superficiais (29/12)", async () => {
  const { superBlindadoNosExtras } = await import("./engine.js");
  it("tira o superficial de Envenenamento/Sangramento e de Queimadura", () => {
    const ven = superBlindadoNosExtras({ aplicouFerimento: true, feridasAntes: 0, feridasDepois: 1 }, 2, 3);
    assert.deepEqual([ven.aplicouFerimento, ven.feridasDepois, ven.superBlindado], [false, 0, true]);
    const q = superBlindadoNosExtras({ tipoFerimento: "superficial", feridas: 2 }, 1, 3);
    assert.deepEqual([q.tipoFerimento, q.feridas], [null, 0]);
  });
  it("não mexe no agravante nem com ataque de N sucessos ou mais", () => {
    assert.equal(superBlindadoNosExtras({ tipoFerimento: "agravante", feridas: 2 }, 1, 3).feridas, 2);
    assert.equal(superBlindadoNosExtras({ aplicouFerimento: true, feridasAntes: 0, feridasDepois: 1 }, 3, 3).aplicouFerimento, true);
    assert.equal(superBlindadoNosExtras(null, 1, 3), null);
  });
});
