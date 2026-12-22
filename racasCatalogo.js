// Catálogo de raças/habilidades raciais — fonte única: catalogo-racas.json.
// Funções puras (sem React), usadas pela UI (point-amaranth-app.jsx) e pela
// migração de fichas antigas (personagens.js); testadas em racasCatalogo.test.js.
import catalogo from "./catalogo-racas.json" with { type: "json" };
import { PROFICIENCIAS_LIST, grauNumero } from "./engine.js";
import { DISCIPLINAS, getDisciplinaPorId, descritoresDeEncantamentosAtivos, descritoresDeInvocacoesAtivas, BONUS_GRAU_POR_OFICIO, getProficienciaDeOficioPorId, periciasDeOficio, periciaDeOficioCobreArmadura } from "./data/magias.js";
import { BONUS_GRAU_POR_ARQUETIPO, BONUS_GRAU_POR_HABILIDADE_ARQUETIPO } from "./data/arquetipos.js";
import { maestriaDoPersonagem, descritoresDaPostura } from "./data/estilo.js";
import { descritoresDeEquipamentoDefensivo, penalidadeDefesaSemPericiaDoPersonagem, bonusDefesaDeEquipamento } from "./data/armaduras.js";

export const CATALOGO_RACAS = catalogo;

export function listaRacas() {
  return catalogo.racas;
}

export function encontrarRaca(racaId) {
  if (!racaId) return null;
  return catalogo.racas.find((r) => r.id === racaId) || null;
}

export function encontrarPrincipal(raca, principalId) {
  if (!raca || !principalId) return null;
  return raca.principais.find((p) => p.id === principalId) || null;
}

export function encontrarSecundaria(raca, secundariaId) {
  if (!raca || !secundariaId) return null;
  return raca.secundarias.find((s) => s.id === secundariaId) || null;
}

// União sem duplicar dos descritores das entradas ativas (habilidade principal
// e/ou secundária escolhidas). Disciplina (Humano) não carrega descritor no
// catálogo, então nunca entra aqui — ainda não há regra ligada a eles (só
// armazenamento), por pedido do Pedro.
export function descritoresDeSelecao(...entradas) {
  const vistos = new Set();
  const resultado = [];
  for (const entrada of entradas) {
    for (const d of entrada?.descritores || []) {
      if (!vistos.has(d)) {
        vistos.add(d);
        resultado.push(d);
      }
    }
  }
  return resultado;
}

// Checa se o personagem tem um descritor ativo (vindo de `character.descritores`
// — já é a união sem duplicar das habilidades principal/secundária escolhidas,
// ver descritoresDeSelecao). Existe pra não repetir `(character?.descritores ||
// []).includes(id)` em todo lugar que precisa checar um descritor específico
// (ex.: Sortudo, Ignora Blindado) — hoje é só esse `includes`, mas é o ponto
// único pra outras fontes de descritor (ex.: armadura dando Blindado) entrarem
// no futuro sem precisar caçar cada chamada.
export function temDescritor(character, id) {
  return (character?.descritores || []).includes(id);
}

// Remapeamento do esquema antigo (racaId/habilidadePrincipalId/habilidadeSecundariaId,
// enviado nos PRs #30/#31) pro novo (raca/habilidadePrincipal) — os ids de
// habilidade principal mudaram de formato (ex.: "sharkan" -> "descendentes-de-sharkan").
// A raça usa o mesmo id nos dois esquemas, sem remapeamento. A secundária antiga
// não migra: o conceito mudou (antes era só "outra habilidade principal da
// mesma raça", decorativa e neutra; agora é uma lista própria e distinta,
// secundarias[]) — não existe de-para seguro entre os dois.
export const REMAPEAMENTO_HABILIDADE_PRINCIPAL_LEGADO = {
  mana_concentrada: "mana-concentrada",
  mana_fluida: "mana-fluida",
  mana_estatica: "mana-estatica",
  sharkan: "descendentes-de-sharkan",
  arcani: "descendentes-de-arcani",
  sabato: "descendentes-de-sabato",
  coelho_bode: "coelho-bode",
  leonino: "leonino",
  reptiliano: "reptiliano",
  lobo_canino: "lobo-canino",
  urso: "urso",
  radiante: "cla-radiante",
  noctis: "cla-noctis",
  corvus: "cla-corvus",
  seasus: "cla-seasus",
  natrus: "cla-natrus",
  texoni: "texoni",
  kutrefas: "kutrefas",
  terramak: "terramak",
  kurlav: "kurlav",
  haxos: "haxos",
  anjo: "anjo",
  demonio: "demonio",
  fada: "fada",
};

// Inferência de raça/habilidades a partir de texto livre (21/10, pedido do
// Pedro: "migre fichas existentes, ex. Raiko, pelo nome da habilidade") —
// pra fichas de ANTES até do esquema racaId/habilidadePrincipalId (PR #30/
// #31): só têm `character.race` (string livre, ex. "Ningen Leonino") e/ou
// `character.racialAbility.name`/`description` (texto solto, ex. "Niosh —
// Agressividade Oni · Descendente de Arcani", caso da Raiko). Só migra
// quando dá pra ter certeza: exatamente 1 raça (Humano/Niosh/Ningen/Elfo)
// citada pela palavra-chave, e no máximo 1 habilidade principal e 1
// secundária batendo por nome — ambíguo ou sem nenhuma pista vira `null`
// (não force uma raça errada). Dragonato/Tengou nunca batem aqui porque a
// palavra-chave não existe pra eles (não precisa de bloqueio explícito).
const PALAVRA_CHAVE_RACA = { niosh: "niosh", ningen: "ningen", elfo: "elf", humano: "human" };

function normalizarTextoBusca(s) {
  return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// "Coelho / Bode" -> ["Coelho","Bode"]; "Clã Radiante" -> ["Radiante"];
// "Descendentes de Arcani" -> ["Arcani"]; "Leonino (felinos)" -> ["Leonino"].
function apelidosDeHabilidade(nome) {
  const semParenteses = nome.replace(/\([^)]*\)/g, "").trim();
  const semPrefixo = semParenteses.replace(/^Clã\s+/i, "").replace(/^Descendentes?\s+de\s+/i, "");
  const partes = semPrefixo.split("/").map((p) => p.trim()).filter(Boolean);
  return partes.length ? partes : [semPrefixo];
}

// Compara tolerando gênero (Goethiano/Goethiana) via um stem leve (tira só
// a última vogal o/a antes de comparar) — sem isso "Humana (Goethiana)"
// nunca bateria com o nome "Goethiano" do catálogo.
function stemLeve(s) {
  return /[oa]$/.test(s) ? s.slice(0, -1) : s;
}

function habilidadeCitadaNoTexto(habilidadeNome, textoNormalizado) {
  return apelidosDeHabilidade(habilidadeNome).some((apelido) => {
    const stem = stemLeve(normalizarTextoBusca(apelido));
    return stem.length >= 4 && textoNormalizado.includes(stem);
  });
}

export function inferirRacaEHabilidadesDeTextoLivre(ch) {
  const textoRaca = normalizarTextoBusca(ch.race || "");
  const textoCompleto = normalizarTextoBusca(
    `${ch.race || ""} ${ch.racialAbility?.name || ""} ${ch.racialAbility?.description || ""}`,
  );
  const racasCitadas = Object.entries(PALAVRA_CHAVE_RACA).filter(([, chave]) => textoRaca.includes(chave));
  if (racasCitadas.length !== 1) return null;
  const racaId = racasCitadas[0][0];
  const racaInfo = encontrarRaca(racaId);
  if (!racaInfo) return null;
  function melhorMatch(lista) {
    const candidatos = lista.filter((h) => habilidadeCitadaNoTexto(h.nome, textoCompleto));
    return candidatos.length === 1 ? candidatos[0].id : null;
  }
  return {
    raca: racaId,
    habilidadePrincipal: melhorMatch(racaInfo.principais),
    habilidadeSecundaria: melhorMatch(racaInfo.secundarias),
  };
}

// Resolve os 6 campos novos (raca/habilidadePrincipal/habilidadeSecundaria/
// disciplinaHumano/descritores/bonusGrauEscolha) a partir de uma ficha que pode
// já estar no esquema novo, no esquema antigo (racaId/...Id), ou em nenhum dos
// dois (ficha anterior a qualquer um dos dois sistemas — tenta inferir do
// texto livre, ver inferirRacaEHabilidadesDeTextoLivre).
//
// 22/10: o gate do esquema novo checa `ch.raca` (truthy), não só
// `!== undefined` — uma ficha migrada ANTES de existir a inferência por
// texto livre já tinha sido salva de volta com `raca: null` (o resultado
// antigo de "não deu pra migrar"), e esse `null` persistido bloquearia a
// inferência pra sempre (fica "migrada" com tudo vazio). `null`/`undefined`
// tratam igual: tenta de novo; só uma raça de verdade escolhida (string)
// trava o resultado.
// Backfill de `bonusGrauFixoSuprimido` pra ficha que já tinha `raca`/
// `habilidadePrincipal` salvos ANTES desse campo existir — ver nota em
// migrarSelecaoRacaLegado. Só suprime quando a raça/principal GRAVADOS ainda
// batem exatamente com o que `inferirRacaEHabilidadesDeTextoLivre` produziria
// agora a partir do `race`/`racialAbility` da própria ficha (prova forte de
// que vieram da inferência, não de uma escolha manual pela UI depois —
// `escolherRaca` sempre zera principal/secundária, então um principal que
// ainda bate com a inferência original não foi re-escolhido). A secundária
// NÃO entra nessa comparação de propósito: `escolherSecundaria` (trocar só a
// secundária) nunca mexe em `bonusGrauFixoSuprimido`, então o jogador pode
// ter trocado só ela sem isso significar "aceitei o bônus de raça de
// verdade" — o bônus fixo da SECUNDÁRIA atual (se houver) ainda entra na
// supressão, calculado com `bonusGrauFixoQueSeriamNovosPorInferencia`.
function bonusGrauFixoSuprimidoRetroativo(ch) {
  if (ch.racaId) return []; // esquema antigo explícito (PR #30/#31) — nunca suprime.
  const inferido = inferirRacaEHabilidadesDeTextoLivre(ch);
  const principalAtual = ch.habilidadePrincipal ?? null;
  if (!inferido || inferido.raca !== ch.raca || inferido.habilidadePrincipal !== principalAtual) return [];
  return bonusGrauFixoQueSeriamNovosPorInferencia(ch.raca, principalAtual, ch.habilidadeSecundaria ?? null);
}

export function migrarSelecaoRacaLegado(ch) {
  if (ch.raca) {
    return {
      raca: ch.raca,
      habilidadePrincipal: ch.habilidadePrincipal ?? null,
      habilidadeSecundaria: ch.habilidadeSecundaria ?? null,
      disciplinaHumano: ch.disciplinaHumano ?? null,
      descritores: ch.descritores ?? [],
      bonusGrauEscolha: ch.bonusGrauEscolha ?? {},
      // Persistido, não recalculado — ver bonusGrauFixoQueSeriamNovosPorInferencia
      // — EXCETO quando é `undefined` de verdade (22/10, correção no mesmo dia:
      // ficha já migrada no navegador do Pedro ANTES de `bonusGrauFixoSuprimido`
      // existir — a migração por texto livre já tinha setado `raca`/habilidades
      // antes de hoje, e sem esse backfill ela ficava travada com o bônus
      // visível pra sempre, já que esse branch nunca mais roda a inferência de
      // novo). Só faz esse backfill quando dá pra confirmar que a raça/principal
      // vieram mesmo da inferência (batem com o que `race`/`racialAbility`
      // ainda produziriam agora) — nunca de uma ficha que passou pelo esquema
      // antigo explícito (`racaId`) ou cuja raça/principal não batem mais com o
      // texto livre (sinal de escolha manual pela UI, que deve dar o bônus de
      // verdade — ver escolherRaca em point-amaranth-app.jsx, que limpa esse
      // campo ao trocar de raça pela UI).
      bonusGrauFixoSuprimido: ch.bonusGrauFixoSuprimido ?? bonusGrauFixoSuprimidoRetroativo(ch),
    };
  }
  const racaId = ch.racaId ?? null;
  if (racaId) {
    const principalIdLegado = ch.habilidadePrincipalId ?? null;
    const habilidadePrincipal = principalIdLegado
      ? (REMAPEAMENTO_HABILIDADE_PRINCIPAL_LEGADO[principalIdLegado] || null)
      : null;
    return {
      raca: racaId, habilidadePrincipal, habilidadeSecundaria: null, disciplinaHumano: null, descritores: [],
      bonusGrauEscolha: {}, bonusGrauFixoSuprimido: [],
    };
  }
  const inferido = inferirRacaEHabilidadesDeTextoLivre(ch);
  if (inferido) {
    const racaInfo = encontrarRaca(inferido.raca);
    const principal = inferido.habilidadePrincipal ? encontrarPrincipal(racaInfo, inferido.habilidadePrincipal) : null;
    const secundaria = inferido.habilidadeSecundaria ? encontrarSecundaria(racaInfo, inferido.habilidadeSecundaria) : null;
    return {
      raca: inferido.raca,
      habilidadePrincipal: inferido.habilidadePrincipal,
      habilidadeSecundaria: inferido.habilidadeSecundaria,
      disciplinaHumano: null,
      descritores: descritoresDeSelecao(principal, secundaria),
      bonusGrauEscolha: {},
      // Snapshot tirado SÓ aqui, na primeira vez que a raça/habilidades
      // deixam de ser `null` por inferência de texto livre — qualquer bônus
      // fixo (sem escolha do jogador) que essa raça/habilidade concederia
      // fica suprimido pra sempre nesta ficha (até o jogador trocar pela UI
      // de verdade, que não passa por aqui) — ver bonusGrauDoPersonagem/
      // tetoGrauDoPersonagem.
      bonusGrauFixoSuprimido: bonusGrauFixoQueSeriamNovosPorInferencia(inferido.raca, inferido.habilidadePrincipal, inferido.habilidadeSecundaria),
    };
  }
  return {
    raca: null, habilidadePrincipal: null, habilidadeSecundaria: null, disciplinaHumano: null, descritores: [],
    bonusGrauEscolha: {}, bonusGrauFixoSuprimido: [],
  };
}

// Mapeamento manual (não vem do catalogo-racas.json) de quais habilidades dão
// +1 grau PERMANENTE numa proficiência ou atributo — pedido do Pedro: "coloque
// na ficha pintado de azul... mostrar que o crescimento da perícia é devido a
// uma habilidade". É DISTINTO dos vários "+1 dado"/"+1d10" condicionais que
// outras partes do `efeito` também descrevem (esses valem só numa rolagem
// específica, não mudam o grau salvo — fora do escopo daqui).
//
// Curado à mão, não derivado de `bonus[]`, porque esse array do catálogo é
// incompleto pra esse fim. Toda entrada aqui foi conferida contra o `efeito`
// de cada uma das habilidades do catálogo em 13/10 (catálogo "2026-10-11" v3
// — Elfo reescrito com vários bônus de grau novos, e Resistência Física/
// Resistência Mágica entraram como proficiências que também recebem esse
// bônus, igual qualquer outra): essas habilidades mencionam "+1 grau" ou "+1
// na(s) proficiência(s)" — a maioria tem uma chave FIXA (tabela abaixo) e 2
// (Mana Concentrada, Homúnculo) deixam a escolha pro jogador (ver
// BONUS_GRAU_ESCOLHA_POR_HABILIDADE); Homúnculo tem as duas coisas ao mesmo
// tempo (Atletismo é fixo, Força-ou-Destreza é escolha). Se o catálogo mudar
// nomes de raça/efeito de novo, conferir aqui também (racasCatalogo.test.js
// tem uma checagem automática: toda habilidade cujo `efeito` contenha essas
// frases-chave precisa estar numa das duas tabelas, e vice-versa).
//
// "Descendentes de Sabato" SAIU daqui em 14/10 (mais tarde, pedido do Pedro:
// "todos os nioshes tenham +1 de força também das habilidades de raça
// principal") — o +1 grau em Força deixou de ser exclusivo de quem escolhe
// Sabato como principal e virou um bônus de TODA a raça Niosh, veja
// BONUS_GRAU_FIXO_POR_RACA logo abaixo. O texto de `efeito` de Sabato no
// catálogo foi reescrito pra não repetir a frase "+1 grau" (evita a
// checagem automática pedir essa habilidade de volta nesta tabela) — ele
// ainda tem o bônus, só que herdado da raça, não mais próprio dele.
export const BONUS_GRAU_POR_HABILIDADE = {
  // "goethiano" SAIU daqui em 21/10 (pedido do Pedro): o +1 grau em Vigor
  // (sem teto) foi removido de vez — Goethiano virou +1 HP máximo (ver
  // engine.js:computeMaxHP, descritor "hp_maximo_1") + os descritores
  // "resistente" e "blindado" (ver catalogo-racas.json, campo `descritores`
  // — "blindado" já existia, "resistente" é novo). Nenhum bônus de grau.
  homunculo: [{ tipo: "proficiencia", chave: "atletismo" }],
  "coelho-bode": [{ tipo: "proficiencia", chave: "sobrevivencia" }],
  leonino: [{ tipo: "proficiencia", chave: "investigacao" }],
  reptiliano: [{ tipo: "proficiencia", chave: "intimidacao" }],
  "lobo-canino": [{ tipo: "proficiencia", chave: "lideranca" }],
  "raposa-kitsune": [
    { tipo: "proficiencia", chave: "intuicao" },
    { tipo: "proficiencia", chave: "malandragem" },
  ],
  "sentidos-agucados": [
    { tipo: "atributo", chave: "perspicacia" },
    { tipo: "proficiencia", chave: "intuicao" },
  ],
  "camuflagem-animal": [
    { tipo: "proficiencia", chave: "furtividade" },
    { tipo: "proficiencia", chave: "sobrevivencia" },
  ],
  // "adaptado" (Niosh) virou bônus de GRAU de verdade em 21/10 — antes era
  // "+1 dado" solto no texto, sem entrada aqui (mecanismo indefinido).
  adaptado: [
    { tipo: "proficiencia", chave: "sobrevivencia" },
    { tipo: "proficiencia", chave: "atletismo" },
    { tipo: "proficiencia", chave: "furtividade" },
  ],
  "escamas-fortes": [{ tipo: "atributo", chave: "forca" }],
  "corpo-resistente": [{ tipo: "atributo", chave: "vigor" }],
  // "resistMagicaProf"/"magiasOfensivas" saíram do catálogo em 14/10 (docs/
  // MUDANCAS_RACAS_E_MAGIA.md) — as habilidades que bonificavam essas chaves
  // perderam essa parte do bônus (ver tabela "Raças" do documento). Goethiano
  // e Pele Grossa ganharam `teto: "A"` (sem teto C) nesse mesmo documento.
  //
  // 21/10 (docs/ATUALIZACAO_21-10.md item 1 + pedido do Pedro sobre o
  // descritor Resistente): "mana-estatica" PERDEU o bônus de grau em
  // Resistência Física/Defesa de vez — virou só o descritor "resistente"
  // (ver catalogo-racas.json, campo `descritores`), sem bônus de grau
  // nenhum.
  //
  // 21/10 (seção 8.4, revisão posterior): "pele-grossa" SAIU daqui de vez —
  // tinha trocado de Resistência Física pra Defesa (+1 grau, teto A) no
  // item 1, mas a seção 8.4 revisa de novo: "não dá mais +1 grau em
  // Defesa", vira só o descritor Blindado (ver catalogo-racas.json).
  "cla-radiante": [{ tipo: "atributo", chave: "carisma" }],
  "cla-noctis": [{ tipo: "atributo", chave: "manipulacao" }],
  // 24/10 (docs/ATUALIZACAO_24-10.md seção 0.5): Corvus, Seasus e Natrus
  // trocam "conta como 1 ofício mágico a mais" por +1 grau em Magia
  // Ofensiva (teto C) — ver BONUS_OFICIO_EXTRA_POR_HABILIDADE, esvaziado.
  "cla-corvus": [
    { tipo: "proficiencia", chave: "furtividade" },
    { tipo: "proficiencia", chave: "magiaOfensiva" },
  ],
  "cla-seasus": [
    { tipo: "proficiencia", chave: "magiasGerais" },
    { tipo: "proficiencia", chave: "magiaOfensiva" },
  ],
  "cla-natrus": [
    { tipo: "proficiencia", chave: "sobrevivencia" },
    { tipo: "proficiencia", chave: "magiaOfensiva" },
  ],
  "resistencia-a-dor": [{ tipo: "atributo", chave: "resolucao" }],
  "arte-e-tradicao": [
    { tipo: "proficiencia", chave: "etiqueta" },
    { tipo: "proficiencia", chave: "atuacao" },
    { tipo: "proficiencia", chave: "malandragem" },
  ],
};

// Habilidades cujo bônus de grau é à ESCOLHA do jogador (pedido confirmado em
// 13/10) — as chaves concretas não vêm do catálogo, são guardadas por
// personagem em `character.bonusGrauEscolha[habilidadeId]` (preenchida pela
// UI em CharacterForm). Cada entrada é um ARRAY de escolhas independentes
// (21/10, docs/ATUALIZACAO_21-10.md seção 8.3: "Mana Concentrada dá duas
// proficiências, que podem ser a mesma" — por isso é um array, não um valor
// só; antes de 21/10 era sempre um valor único, generalizado aqui porque
// nenhuma ficha salva ainda usava esse campo com valor real pra migrar).
// `character.bonusGrauEscolha[habId]` guarda um ARRAY de valores escolhidos,
// na mesma ordem/índice das escolhas aqui — "podem ser a mesma" funciona
// de graça: se o jogador escolher a mesma chave nas duas, os dois +1
// somam na mesma proficiência (bonusGrauDoPersonagem soma por posição).
// `opcoes` nunca inclui proficiência de Combate (seção 8.3: "o +1 grau em
// proficiência nunca é de Combate", pra Humano).
export const BONUS_GRAU_ESCOLHA_POR_HABILIDADE = {
  "mana-concentrada": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  "mana-fluida": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  "mana-estatica": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  // Descendentes de Sharkan (Niosh, 21/10, seção 8.4): "+1 grau numa
  // proficiência Física à escolha" — só as proficiências de categoria
  // "fisica" (Atletismo/Ofício/Condução/Roubo/Furtividade/Sobrevivência),
  // não qualquer não-combate.
  "descendentes-de-sharkan": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria === "fisica").map((p) => p.key) },
  ],
  // Regra geral do Elfo (22/10, confirmado pelo Pedro: a frase "regra de
  // todos os tipos de elfo" em docs/revisao/racas-site.json, dentro do
  // texto do Clã Corvus, vale pros 5 clãs — não só o Corvus, que CHEGOU A
  // PERDER esse bônus numa revisão anterior da seção 8. Corrigido: todo
  // clã (a habilidade PRINCIPAL do Elfo) dá +1 grau numa proficiência à
  // escolha, não-Combate — além do que cada clã já tem de próprio.
  "cla-radiante": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  "cla-noctis": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  "cla-corvus": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  "cla-seasus": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
  "cla-natrus": [
    { tipo: "proficiencia", opcoes: PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => p.key) },
  ],
};

// Habilidades cujo bônus é um DESCRITOR à escolha do jogador (21/10, novo —
// Homúnculo: "um Potente à escolha (Força, Destreza ou ofício mágico)",
// docs/ATUALIZACAO_21-10.md seção 8.3) — diferente de
// BONUS_GRAU_ESCOLHA_POR_HABILIDADE (que bonifica um GRAU), aqui a escolha
// vira um descritor de personagem direto (reaproveita os mesmos "Potente
// Força/Destreza/ofício mágico" que a armadura já usa — ver data/armaduras.js
// e comGrausEfetivos abaixo, que já sabe aplicar esses três descritores
// onde quer que venham). Guardado em `character.descritorEscolha[habId]`.
export const DESCRITOR_ESCOLHA_POR_HABILIDADE = {
  homunculo: { opcoes: ["potente_forca", "potente_destreza", "potente_oficio_magico"] },
};

// BONUS_GRAU_ESCOLHA_POR_RACA (bônus de grau à escolha concedido pela RAÇA
// em si, independente de qual principal/secundária escolhida) foi RETIRADO
// em 21/10 (docs/ATUALIZACAO_21-10.md seção 8) — existia só pra Humano e
// Elfo ("todo tipo de humano"/"todo tipo de elfo" ganha +1 grau numa
// proficiência à escolha). A seção 8.3 revisa Humano com uma escolha de
// proficiência DIFERENTE por cada tipo de mana (Mana Concentrada=2, Mana
// Fluida=1, Mana Estática=1 — ver BONUS_GRAU_ESCOLHA_POR_HABILIDADE acima),
// substituindo o bônus de raça único; a seção 8.6 não menciona mais nenhuma
// escolha de proficiência genérica pra nenhum clã élfico — o bônus de Elfo
// foi retirado de vez, sem substituto. `character.bonusGrauEscolhaRaca`
// fica como campo legado nas fichas salvas, só não é mais lido aqui.

// Bônus de grau FIXO (chave já definida, sem escolha do jogador) concedido
// pela RAÇA em si, não por uma habilidade principal/secundária específica —
// pedido do Pedro (14/10, mais tarde): "todos os nioshes tenham +1 de força
// também das habilidades de raça principal", ou seja, deixa de depender de
// escolher especificamente "Descendentes de Sabato" como principal — todo
// Niosh ganha, não importa qual principal/secundária escolheu. É a versão
// FIXA de BONUS_GRAU_ESCOLHA_POR_RACA acima (aquela é só pra bônus à escolha
// do jogador); "Descendentes de Sabato" tinha essa entrada em
// BONUS_GRAU_POR_HABILIDADE antes de virar bônus de raça — ver nota lá.
export const BONUS_GRAU_FIXO_POR_RACA = {
  niosh: [{ tipo: "atributo", chave: "forca" }],
};

// 22/10 (bug reportado pelo Pedro com a ficha da Raiko: "força está com um
// azul aumentando sendo que não era pra ter mais nada aumentando a força") —
// quando `migrarSelecaoRacaLegado` infere raça/habilidades de uma ficha bem
// antiga (texto livre, ver inferirRacaEHabilidadesDeTextoLivre), `raca` passa
// a ter um valor de verdade PELA PRIMEIRA VEZ. Isso ativa, de uma hora pra
// outra, qualquer BONUS_GRAU_FIXO_POR_RACA/BONUS_GRAU_POR_HABILIDADE (fixo,
// sem escolha do jogador) ligado a essa raça/habilidade — ex.: toda Niosh
// ganha +1 Força (ver acima) — um bônus mecânico que a ficha hand-authored
// nunca modelou. Uma primeira tentativa (compensar o valor BASE pra baixo 1
// grau, mantendo o EFETIVO igual) ainda deixava a barra da ficha com o selo
// azul "Bônus de habilidade de raça" — o pedido do Pedro era que NADA
// aparecesse aumentando a Força, não só que o número final batesse. Por
// isso: o bônus fica SUPRIMIDO de vez pra essa ficha (nem soma, nem aparece),
// até o jogador trocar a raça/habilidade pela UI de verdade (escolha
// explícita, aí o bônus vale normal, sem supressão).
//
// Snapshot tirado SÓ na primeira migração por texto livre (nunca na seleção
// explícita de raça pela UI) e persistido em `character.bonusGrauFixoSuprimido`
// (mesmo padrão não-destrutivo de `bonusGrauEscolha`) — ver
// migrarSelecaoRacaLegado. Escolhas (BONUS_GRAU_ESCOLHA_POR_HABILIDADE) nunca
// entram aqui: exigem `character.bonusGrauEscolha` explícito, que uma ficha
// migrada nunca tem — não têm como silenciosamente ativar.
export function bonusGrauFixoQueSeriamNovosPorInferencia(raca, habilidadePrincipal, habilidadeSecundaria) {
  const entradas = [];
  for (const b of BONUS_GRAU_FIXO_POR_RACA[raca] || []) entradas.push(b);
  for (const habId of [habilidadePrincipal, habilidadeSecundaria]) {
    for (const b of BONUS_GRAU_POR_HABILIDADE[habId] || []) entradas.push(b);
  }
  return entradas;
}

// Checa se um bônus { tipo, chave } está na lista suprimida da ficha.
function bonusEstaSuprimido(suprimidos, b) {
  return (suprimidos || []).some((s) => s.tipo === b.tipo && s.chave === b.chave);
}

// Habilidades que concedem "ofícios mágicos extras" (docs/MUDANCAS_RACAS_E_
// MAGIA.md: "Campo 'ofícios extras' para raças e habilidades") — soma na
// contagem de Ofícios Mágicos (engine.js:contagemOficiosMagicos) SEM contar
// contra o limite de 3 disciplinas escolhidas pelo jogador.
//
// 24/10 (seção 0.5): esvaziado — os 3 clãs que estavam aqui (Natrus,
// Corvus, Seasus) passaram a dar +1 grau em Magia Ofensiva (ver
// BONUS_GRAU_POR_HABILIDADE). Mantido (vazio) pra quem ainda importa.
export const BONUS_OFICIO_EXTRA_POR_HABILIDADE = {};

// Disciplinas (docs/DISCIPLINAS_MAGIA.md, 14/10): até 3 slots por personagem
// (character.disciplinas, array de até 3 `{ disciplinaId, habilidadesAtivas }`
// ou `null` pra slot vazio — mesmo padrão posicional de `character.procs`).
// Substitui o antigo `disciplinaMagica.oficiosMagicos`/`magiaInata` (checkbox
// solto, 14/10 anterior) — agora esses dois são DERIVADOS daqui, nunca mais
// guardados direto na ficha (ver comGrausEfetivos). Troca o antigo painel
// "Classes" (2 caixas de texto livre) na ficha.

// "Vaga de Disciplina" (secundária do Humano com `disciplina: true` no
// catálogo) virou um 4º encaixe de Disciplina de verdade — pedido do Pedro
// (14/10, mesmo dia): INDEPENDENTE dos 3 normais, não compete por espaço com
// eles. Guardado à parte em `character.disciplinaExtraHumano` (mesmo formato
// de um item de `character.disciplinas`: `{ disciplinaId, habilidadesAtivas }`
// ou `null`) por não ser posicional como os outros 3. Só conta de verdade
// enquanto a secundária ESCOLHIDA continuar sendo essa — se o jogador trocar
// de secundária depois, o dado salvo não é apagado (mesmo padrão não-
// destrutivo do resto do app), só para de valer até voltar a escolher essa
// secundária de novo. Substitui por completo o antigo `disciplinaHumano`
// (texto livre nome+grau E/D/C, sem ligação com o catálogo real) — esse
// campo antigo fica intocado nos dados existentes, só não é mais lido aqui.
export function temEncaixeExtraDeDisciplina(character) {
  const raca = encontrarRaca(character?.raca);
  const secundaria = encontrarSecundaria(raca, character?.habilidadeSecundaria);
  return secundaria?.disciplina === true;
}

// 22/12: bônus de Combate das disciplinas — +1 por disciplina com
// disciplina escolhida, teto 3 (ver bonusGrauDoPersonagem).
export const TETO_BONUS_COMBATE_DISCIPLINAS = 3;
export function bonusDeCombatePorDisciplinas(character) {
  const n = disciplinasDoPersonagem(character).filter((s) => s?.disciplinaId && getDisciplinaPorId(s.disciplinaId)).length;
  return Math.min(TETO_BONUS_COMBATE_DISCIPLINAS, n);
}

export function disciplinasDoPersonagem(character) {
  const normais = (character?.disciplinas || []).filter(Boolean);
  const extra = temEncaixeExtraDeDisciplina(character) ? character?.disciplinaExtraHumano : null;
  return extra ? [...normais, extra] : normais;
}

// Ids das disciplinas do tipo "oficio-magico" escolhidas (conta 1 cada no
// pool de ataque mágico/recuperação de mana — engine.js:contagemOficiosMagicos).
// Magia Inata (tipo "magia-inata") nunca entra aqui.
export function oficiosMagicosDoPersonagem(character) {
  return disciplinasDoPersonagem(character)
    .map((d) => getDisciplinaPorId(d.disciplinaId))
    .filter((def) => def?.tipo === "oficio-magico")
    .map((def) => def.id);
}

export function temMagiaInataDoPersonagem(character) {
  return disciplinasDoPersonagem(character).some((d) => d.disciplinaId === "magia-inata");
}

// União das magias equipadas em TODAS as disciplinas do personagem (cada
// disciplina tem seu próprio limite de 3 — ver DISCIPLINAS em
// data/magias.js — mas o seletor de conjuração do painel Magia mostra o
// total disponível, sem precisar saber de qual disciplina veio cada uma).
export function magiasAtivasDoPersonagem(character) {
  const vistas = new Set();
  const resultado = [];
  for (const d of disciplinasDoPersonagem(character)) {
    for (const magiaId of d.habilidadesAtivas || []) {
      // 23/10: habilidades de proficiência (data/magias.js:
      // PROFICIENCIAS_DE_OFICIO) moram no mesmo array mas não são magias.
      if (getProficienciaDeOficioPorId(magiaId)) continue;
      if (!vistas.has(magiaId)) {
        vistas.add(magiaId);
        resultado.push(magiaId);
      }
    }
  }
  return resultado;
}

// Soma os "ofícios extras" das habilidades ATIVAS do personagem (mesmo
// critério de bonusGrauDoPersonagem: principal + secundária).
export function oficiosExtrasDoPersonagem(character) {
  const raca = encontrarRaca(character?.raca);
  const principal = encontrarPrincipal(raca, character?.habilidadePrincipal);
  const secundaria = encontrarSecundaria(raca, character?.habilidadeSecundaria);
  let total = 0;
  for (const hab of [principal, secundaria]) {
    if (hab && BONUS_OFICIO_EXTRA_POR_HABILIDADE[hab.id]) total += BONUS_OFICIO_EXTRA_POR_HABILIDADE[hab.id];
  }
  return total;
}

// Descritores escolhidos pelo jogador via DESCRITOR_ESCOLHA_POR_HABILIDADE
// (21/10, hoje só Homúnculo: "um Potente à escolha") — `character.
// descritorEscolha[habId]` guarda a chave escolhida. Mesmo critério de
// oficiosExtrasDoPersonagem (principal + secundária); devolve a lista pra
// comGrausEfetivos somar em `character.descritores`.
export function descritorEscolhidoDoPersonagem(character) {
  const raca = encontrarRaca(character?.raca);
  const principal = encontrarPrincipal(raca, character?.habilidadePrincipal);
  const secundaria = encontrarSecundaria(raca, character?.habilidadeSecundaria);
  const resultado = [];
  for (const hab of [principal, secundaria]) {
    if (!hab) continue;
    const escolha = DESCRITOR_ESCOLHA_POR_HABILIDADE[hab.id];
    if (!escolha) continue;
    const chave = character?.descritorEscolha?.[hab.id];
    if (chave && escolha.opcoes.includes(chave)) resultado.push(chave);
  }
  return resultado;
}

// Transformação (Ningen, 21/10, docs/ATUALIZACAO_21-10.md seção 8.5):
// "gasta 1 SP; na forma bestial ganha Potente Força e Potente Destreza...
// dura até destransformar". Diferente dos outros ganhos de descritor
// (sempre ativos quando a habilidade é escolhida), este só vale enquanto
// `character.transformadoAtivo` estiver ligado (toggle da UI, que gasta o
// SP ao ativar — ver point-amaranth-app.jsx). O "-1 dado em testes
// mentais" NÃO está aqui — não há um pool de "teste mental" genérico no
// motor pra descontar (só o painel Teste, que não lê character.descritores
// pra penalidade nenhuma) — listado como não mecanizado no relatório.
export function descritoresDeTransformacaoAtiva(character) {
  if (character?.habilidadeSecundaria === "transformacao" && character?.transformadoAtivo) {
    return ["potente_forca", "potente_destreza"];
  }
  return [];
}

// Teto (grau máximo) de cada bônus de grau, por chave — default "C" quando
// uma habilidade não especifica `teto` em BONUS_GRAU_POR_HABILIDADE. Função
// separada de bonusGrauDoPersonagem de propósito: aquela função já é testada
// com deepEqual exato contra números de passos simples (sem teto misturado
// junto) — mudar sua forma quebraria esses testes à toa.
export function tetoGrauDoPersonagem(character) {
  const raca = encontrarRaca(character?.raca);
  const principal = encontrarPrincipal(raca, character?.habilidadePrincipal);
  const secundaria = encontrarSecundaria(raca, character?.habilidadeSecundaria);
  const resultado = { proficiencias: {}, atributos: {} };
  for (const hab of [principal, secundaria]) {
    if (!hab) continue;
    const bonus = BONUS_GRAU_POR_HABILIDADE[hab.id];
    if (!bonus) continue;
    for (const b of bonus) {
      if (!b.teto || bonusEstaSuprimido(character?.bonusGrauFixoSuprimido, b)) continue;
      const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
      const teto = grauNumero(b.teto, TETO_PADRAO);
      if (teto > (alvo[b.chave] ?? TETO_PADRAO)) alvo[b.chave] = teto;
    }
  }
  // 22/12: passivas de arquétipo com teto próprio (Poder teto 4, Velocidade
  // teto 4, Força de Bárbaro teto 5), só quando desbloqueadas.
  for (const slot of disciplinasDoPersonagem(character)) {
    const porHabilidade = BONUS_GRAU_POR_HABILIDADE_ARQUETIPO[slot.disciplinaId] || {};
    for (const hid of slot.habilidadesAtivas || []) {
      for (const b of porHabilidade[hid] || []) {
        if (!b.teto) continue;
        const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
        const teto = grauNumero(b.teto, TETO_PADRAO);
        if (teto > (alvo[b.chave] ?? TETO_PADRAO)) alvo[b.chave] = teto;
      }
    }
  }
  // Teto do bônus FIXO de raça (BONUS_GRAU_FIXO_POR_RACA) — mesmo padrão do
  // loop acima, só que por raça em vez de por habilidade.
  const fixoRaca = BONUS_GRAU_FIXO_POR_RACA[character?.raca];
  if (fixoRaca) {
    for (const b of fixoRaca) {
      if (!b.teto || bonusEstaSuprimido(character?.bonusGrauFixoSuprimido, b)) continue;
      const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
      const teto = grauNumero(b.teto, TETO_PADRAO);
      if (teto > (alvo[b.chave] ?? TETO_PADRAO)) alvo[b.chave] = teto;
    }
  }
  return resultado;
}

// Soma os bônus de grau das habilidades ATIVAS do personagem (principal +
// secundária — Disciplina do Humano não dá bônus de grau, não tem entrada no
// catálogo pra isso). Duas habilidades podem bonificar a mesma chave — os
// passos somam antes de aplicar o teto (ver grauComBonus). Quando a habilidade
// tem bônus à escolha (BONUS_GRAU_ESCOLHA_POR_HABILIDADE) e o jogador ainda não
// escolheu (ou escolheu algo fora de `opcoes`), esse bônus simplesmente não
// soma nada — não há valor "padrão" que faça sentido escolher por ele.
export function bonusGrauDoPersonagem(character) {
  const raca = encontrarRaca(character?.raca);
  const principal = encontrarPrincipal(raca, character?.habilidadePrincipal);
  const secundaria = encontrarSecundaria(raca, character?.habilidadeSecundaria);
  const resultado = { proficiencias: {}, atributos: {} };
  for (const hab of [principal, secundaria]) {
    if (!hab) continue;
    const bonus = BONUS_GRAU_POR_HABILIDADE[hab.id];
    if (bonus) {
      for (const b of bonus) {
        if (bonusEstaSuprimido(character?.bonusGrauFixoSuprimido, b)) continue;
        const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
        alvo[b.chave] = (alvo[b.chave] || 0) + 1;
      }
    }
    // 21/10: cada entrada de BONUS_GRAU_ESCOLHA_POR_HABILIDADE é um ARRAY de
    // escolhas independentes (ver comentário na constante) — Mana Concentrada
    // tem 2, as outras têm 1. `character.bonusGrauEscolha[hab.id]` guarda um
    // array de valores escolhidos, na mesma ordem.
    const escolhas = BONUS_GRAU_ESCOLHA_POR_HABILIDADE[hab.id];
    if (escolhas) {
      const escolhidos = character?.bonusGrauEscolha?.[hab.id];
      const lista = Array.isArray(escolhidos) ? escolhidos : (escolhidos ? [escolhidos] : []);
      escolhas.forEach((escolha, i) => {
        const chave = lista[i];
        if (chave && escolha.opcoes.includes(chave)) {
          const alvo = escolha.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
          alvo[chave] = (alvo[chave] || 0) + 1;
        }
      });
    }
  }
  // Bônus de grau FIXO da RAÇA em si (não de uma habilidade específica, sem
  // escolha do jogador) — ver BONUS_GRAU_FIXO_POR_RACA (14/10, pedido do
  // Pedro: "todos os nioshes tenham +1 de força também das habilidades de
  // raça principal" — vale pra qualquer Niosh, não só quem escolhe
  // Descendentes de Sabato como principal).
  const fixoRaca = BONUS_GRAU_FIXO_POR_RACA[character?.raca];
  if (fixoRaca) {
    for (const b of fixoRaca) {
      if (bonusEstaSuprimido(character?.bonusGrauFixoSuprimido, b)) continue;
      const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
      alvo[b.chave] = (alvo[b.chave] || 0) + 1;
    }
  }
  // 23/10 (docs/ATUALIZACAO_23-10.md seção 2b): cada ofício mágico EQUIPADO
  // dá 3 proficiências fixas (+1 grau cada) — ver BONUS_GRAU_POR_OFICIO em
  // data/magias.js. Substitui o bloco hard-coded de antes (14/10, só pra
  // Magias de guerra: Magias Gerais/Acadêmicos/Tecnologia) — a tabela nova
  // generaliza pros 5 ofícios e corrige Magias de guerra pra Política no
  // lugar de Acadêmicos. "Os bônus de disciplinas diferentes somam até o
  // teto C" é automático: se dois ofícios diferentes derem +1 na mesma
  // chave, os passos somam aqui (`(alvo[chave]||0)+1` por ofício) antes do
  // teto ser aplicado em comGrausEfetivos, mesmo mecanismo de
  // BONUS_GRAU_POR_HABILIDADE. Conduíte e Magia Inata não têm entrada na
  // tabela (não dão proficiências — Magia Inata vira +1d10 fixo nas
  // rolagens de magia e +1 MP, ver engine.js:diceAtaqueMagico/
  // computeMaxMana).
  for (const oficioId of oficiosMagicosDoPersonagem(character)) {
    for (const b of BONUS_GRAU_POR_OFICIO[oficioId] || []) {
      const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
      alvo[b.chave] = (alvo[b.chave] || 0) + 1;
    }
  }
  // 02/12 (Alquimia): habilidade passiva de ofício que dá grau quando está
  // equipada no slot do ofício dono — Proficiência em Armas de Fogo, +1 em
  // Armas de Fogo (teto 3 em comGrausEfetivos).
  for (const slot of disciplinasDoPersonagem(character)) {
    for (const id of slot.habilidadesAtivas || []) {
      const p = getProficienciaDeOficioPorId(id);
      if (!p || p.disciplinaId !== slot.disciplinaId) continue;
      for (const b of p.bonusGrau || []) {
        const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
        alvo[b.chave] = (alvo[b.chave] || 0) + 1;
      }
    }
  }
  // 02/12 (Encantamentos): a passiva do ofício é uma proficiência à escolha
  // (character.passivaEncantamentos, chips no topo das runas na ficha), +1
  // grau, teto 3 em comGrausEfetivos. Só vale com o ofício equipado.
  const profPassivaEnc = character?.passivaEncantamentos;
  if (profPassivaEnc && PROFICIENCIAS_LIST.some((p) => p.key === profPassivaEnc)
    && disciplinasDoPersonagem(character).some((s) => s.disciplinaId === "oficio-encantamentos")) {
    resultado.proficiencias[profPassivaEnc] = (resultado.proficiencias[profPassivaEnc] || 0) + 1;
  }
  // 04/11 (docs/revisao/ATUALIZACAO_04-11.md, regra 1): disciplina de
  // arquétipo dá +1 grau nas 3 fixas da variação (fixaCombate + 2 outras,
  // ver data/arquetipos.js:BONUS_GRAU_POR_ARQUETIPO). A escolha livre de
  // Combate é a mesma de todas as disciplinas (logo abaixo); teto 3 em
  // comGrausEfetivos. Duas variações com a mesma fixa somam (até o teto).
  for (const slot of disciplinasDoPersonagem(character)) {
    for (const b of BONUS_GRAU_POR_ARQUETIPO[slot.disciplinaId] || []) {
      resultado.proficiencias[b.chave] = (resultado.proficiencias[b.chave] || 0) + 1;
    }
    // 09/11: passiva desbloqueada que dá grau (Guerreiro Poder: "Poder",
    // +1 Força, teto 3).
    const porHabilidade = BONUS_GRAU_POR_HABILIDADE_ARQUETIPO[slot.disciplinaId] || {};
    for (const hid of slot.habilidadesAtivas || []) {
      for (const b of porHabilidade[hid] || []) {
        const alvo = b.tipo === "atributo" ? resultado.atributos : resultado.proficiencias;
        alvo[b.chave] = (alvo[b.chave] || 0) + 1;
      }
    }
  }
  // 22/12 (Pedro): acabou a escolha livre de Combate por disciplina. Agora
  // cada disciplina dá +1 grau em TODAS as proficiências de Combate: 1
  // disciplina = +1, 2 = +2, 3 ou mais = +3 (o bônus das disciplinas tem
  // teto 3). Soma com o resto e o grau final continua com teto 3 em
  // comGrausEfetivos; passar de 3 só com habilidade específica.
  // slot.escolhaCombate antigo fica salvo na ficha, mas não é mais lido.
  const bonusCombate = bonusDeCombatePorDisciplinas(character);
  if (bonusCombate) {
    for (const chave of CHAVES_COMBATE) resultado.proficiencias[chave] = (resultado.proficiencias[chave] || 0) + bonusCombate;
  }
  return resultado;
}

// Aplica `passos` graus de bônus a partir de `grauBase`, com teto configurável
// (padrão "C") — regra do Pedro: "aumentos de proficiência e atributo de raça
// são +1 grau, com teto C". Algumas habilidades (14/10, docs/MUDANCAS_RACAS_E_
// MAGIA.md: Goethiano em Vigor, Pele Grossa em Resistência Física) passaram a
// não ter teto C — sobem até A. Grau já no teto (ou acima) não sobe mais por
// esse bônus (nem desce).
export const CHAVES_COMBATE = PROFICIENCIAS_LIST.filter((p) => p.categoria === "combate").map((p) => p.key);

// 24/10: graus são números 0..5 (engine.js:grauNumero) — teto padrão 3
// (o antigo C). Aceita letra na entrada; devolve sempre número.
export const TETO_PADRAO = 3;

export function grauComBonus(grauBase, passos, teto = TETO_PADRAO) {
  const base = grauNumero(grauBase);
  if (!passos) return base;
  const tetoN = grauNumero(teto, TETO_PADRAO);
  if (base >= tetoN) return base;
  return Math.min(tetoN, base + passos);
}

// Mapa de graus (atributosGerais/proficiencias) com todos os valores em
// número — o character efetivo nunca devolve letra, mesmo de ficha antiga.
function grausEmNumero(mapa) {
  const out = {};
  for (const [chave, valor] of Object.entries(mapa || {})) out[chave] = grauNumero(valor);
  return out;
}

// Devolve `{ character, bonusAplicado }`: uma cópia do personagem com
// proficiencias/atributosGerais já no grau EFETIVO (base + bônus racial, com
// teto — ver tetoGrauDoPersonagem) e `disciplinaMagica` já montado a partir
// de `character.disciplinas` (oficiosMagicos/magiaInata/magiasAtivas — ver
// oficiosMagicosDoPersonagem/temMagiaInataDoPersonagem/magiasAtivasDoPersonagem
// — mais oficiosExtras, base salva + bônus racial de oficiosExtrasDoPersonagem)
// — é isso que deve ir pra qualquer cálculo de dado (ataques, testes, barras
// da ficha, pool mágico), nunca o personagem cru. `bonusAplicado` dá, por
// chave, o número de passos REALMENTE aplicados (já descontado o teto — ex.:
// uma habilidade que daria +1 num grau já no teto não aplica nada) — é o que
// a UI usa pra saber quantos segmentos pintar de azul na barrinha.
// `disciplinaMagica` é sempre recalculado (nunca devolve o mesmo objeto
// salvo na ficha) porque é inteiramente derivado de `character.disciplinas`,
// nunca mais lido direto — por isso, diferente de antes, esta função não
// devolve mais o mesmo `character` por referência quando não há bônus de
// grau/ofício extra (só proficiencias/atributosGerais continuam sem clonar
// nesse caso).
const DESCRITORES_QUE_ACUMULAM_NA_FICHA = ["sortudo", "azarado", "sortudo_fisico", "sortudo_esquiva"];
export function comGrausEfetivos(character) {
  if (!character) return { character, bonusAplicado: { proficiencias: {}, atributos: {} } };
  const bonus = bonusGrauDoPersonagem(character);
  const oficiosExtrasRaciais = oficiosExtrasDoPersonagem(character);
  // Conduíte mágico (21/10, docs/ATUALIZACAO_21-10.md item 4): "existe em
  // todo ofício, ocupa 1 dos 3 espaços, conta +1 ofício. Só um Conduíte
  // funciona por vez" — por isso é um único flag GLOBAL do personagem
  // (`character.conduiteAtivo`), não um por disciplina: ligar o Conduíte de
  // uma disciplina "desliga" automaticamente o de qualquer outra, porque só
  // existe esse um booleano. Soma +1 ofício do mesmo jeito que os ofícios
  // extras raciais (Clã Corvus/Seasus/Natrus) já somavam. TODO: "ocupa 1 dos
  // 3 espaços de habilidade do ofício" não é validado — hoje não há limite
  // de 3 habilidades por ofício mágico implementado nem pra Encantamentos
  // (ver CONTEXTO.md).
  const bonusConduite = character.conduiteAtivo ? 1 : 0;
  // Encantamento Flamejante e qualquer outro encantamento futuro (19/10, ver
  // data/magias.js:ENCANTAMENTOS/descritoresDeEncantamentosAtivos): soma os
  // descritores concedidos pelos encantamentos ATIVOS do personagem
  // (character.encantamentosAtivos) nos descritores de PERSONAGEM, de onde
  // engine.js:descritoresEfetivosDoAtaque lê pra aplicar o efeito (ex.:
  // Queimadura 1) em qualquer ataque dele, físico ou mágico.
  // Equipamento defensivo (21/10, docs/ATUALIZACAO_21-10.md seção 7 — ver
  // data/armaduras.js:descritoresDeEquipamentoDefensivo): soma os
  // descritores da armadura/escudo/acessório EQUIPADOS (Resistente,
  // Blindado, Firme N, Selado N, Lento N, Campo de Mana, Potente Força/
  // Destreza/ofício mágico) do mesmo jeito. Sem clonar quando não há nada
  // ativo/equipado (igual ao resto da função).
  const descritoresEncantamentos = descritoresDeEncantamentosAtivos(character);
  // Invocações ativas (23/10, docs/ATUALIZACAO_23-10.md seção 7, ver
  // data/magias.js:INVOCACAO/descritoresDeInvocacoesAtivas) — mesmo
  // mecanismo de ENCANTAMENTOS (toggle de mana quebrada, soma descritores
  // em character.descritores): Escudo Invocado dá Firme 1, Arma de Brasa dá
  // Queimadura 1. Invocar Arma não concede descritor (não mecanizado).
  const descritoresInvocacoes = descritoresDeInvocacoesAtivas(character);
  const descritoresEquipamento = descritoresDeEquipamentoDefensivo(character);
  // Descritor à escolha de habilidade racial (21/10 — hoje só Homúnculo,
  // "um Potente à escolha"; ver DESCRITOR_ESCOLHA_POR_HABILIDADE acima).
  const descritoresEscolhidos = descritorEscolhidoDoPersonagem(character);
  const descritoresTransformacao = descritoresDeTransformacaoAtiva(character);
  const descritoresExtrasSemPostura = [...descritoresEncantamentos, ...descritoresInvocacoes, ...descritoresEquipamento, ...descritoresEscolhidos, ...descritoresTransformacao];
  // 02/12 (Maestria de Estilo, Guerreiro Modal): Postura Veloz dá Veloz ao
  // personagem (se já tem, Sortudo; se já tem Sortudo, Potente Destreza).
  const descritoresPostura = character?.estilo?.postura
    ? descritoresDaPostura(character, maestriaDoPersonagem(disciplinasDoPersonagem(character)), [...(character.descritores || []), ...descritoresExtrasSemPostura])
    : [];
  const descritoresExtras = [...descritoresExtrasSemPostura, ...descritoresPostura];
  const descritoresSomados = descritoresExtras.length
    ? [...new Set([...(character.descritores || []), ...descritoresExtras])]
    : character.descritores;
  // 05/11 (docs/revisao/ATUALIZACAO_04-11.md, "Mudanças de regra de 05/11",
  // item 3): Resistente só vale até o primeiro ferimento agravante que o
  // personagem sofre na cena. A ficha guarda a marca em
  // character.agravanteNaCena (marcada na ficha, zerada no "Fim de cena");
  // com ela, o Resistente sai dos descritores efetivos — de qualquer fonte
  // (raça, armadura, encantamento, arquétipo) — até a cena seguinte.
  const descritores = character.agravanteNaCena && (descritoresSomados || []).includes("resistente")
    ? descritoresSomados.filter((d) => d !== "resistente")
    : descritoresSomados;
  // Potente Força/Potente Destreza (armadura, seção 7.2): "+1 grau, até C"
  // — lidos do character JÁ com os descritores do equipamento mesclados
  // (senão a própria armadura equipada nunca veria o bônus que ela dá).
  // Potente ofício mágico: "+1 ofício, soma com o Conduíte" — mesmo
  // mecanismo de oficiosExtras que o Conduíte já usava.
  // 24/10 (seção 1): Potente ofício mágico e Conduíte dão +1 grau em Magia
  // Ofensiva (teto C) em vez de +1 ofício. O Conduíte continua somando 1
  // em oficiosExtras só pra recuperação de mana (engine.js:
  // diceRecuperacaoMana), parte que o documento deixa "a revisar".
  const descritoresSet = new Set(descritores || []);
  if (descritoresSet.has("potente_oficio_magico")) bonus.proficiencias.magiaOfensiva = (bonus.proficiencias.magiaOfensiva || 0) + 1;
  if (bonusConduite) bonus.proficiencias.magiaOfensiva = (bonus.proficiencias.magiaOfensiva || 0) + 1;
  if (descritoresSet.has("potente_forca")) bonus.atributos.forca = (bonus.atributos.forca || 0) + 1;
  if (descritoresSet.has("potente_destreza")) bonus.atributos.destreza = (bonus.atributos.destreza || 0) + 1;
  const disciplinaMagica = {
    ...(character.disciplinaMagica || {}),
    oficiosMagicos: oficiosMagicosDoPersonagem(character),
    oficiosExtras: (character.disciplinaMagica?.oficiosExtras || 0) + oficiosExtrasRaciais + bonusConduite,
    magiaInata: temMagiaInataDoPersonagem(character),
    magiasAtivas: magiasAtivasDoPersonagem(character),
  };
  // Penalidade de Defesa por falta de perícia de armadura/escudo (Regra 4,
  // seção 7.1) — anexada direto no character efetivo, pra
  // engine.js:resolveRolagemDefesa ler o número sem precisar conhecer
  // armadura nenhuma (ver data/armaduras.js:penalidadeDefesaSemPericiaDoPersonagem).
  // 23/10 (segunda parte): perícias de arma/armadura que os ofícios dão
  // (passiva de Magias de guerra + habilidades de proficiência escolhidas)
  // — anexadas no character efetivo pra ficha liberar o Descritor 2 da arma
  // (data/magias.js:periciaDeOficioCobreArma) e aqui tirar a penalidade.
  const periciasOficio = periciasDeOficio(disciplinasDoPersonagem(character));
  const penalidadeDefesaSemPericia = penalidadeDefesaSemPericiaDoPersonagem(character, (peca) => periciaDeOficioCobreArmadura(periciasOficio, peca));
  // Bônus de Defesa em dados da armadura/escudo/acessório equipados (Regra
  // 2, seção 7.1) — mesmo princípio: anexado direto, engine.js só soma o
  // número.
  const bonusDefesaEquipamento = bonusDefesaDeEquipamento(character);
  const bonusAplicado = { proficiencias: {}, atributos: {} };
  const tetos = tetoGrauDoPersonagem(character);
  const proficiencias = grausEmNumero(character.proficiencias);
  for (const [chave, passos] of Object.entries(bonus.proficiencias)) {
    const base = grauNumero(proficiencias[chave]);
    const novoGrau = grauComBonus(base, passos, tetos.proficiencias[chave] ?? TETO_PADRAO);
    proficiencias[chave] = novoGrau;
    bonusAplicado.proficiencias[chave] = novoGrau - base;
  }
  const atributosGerais = grausEmNumero(character.atributosGerais);
  for (const [chave, passos] of Object.entries(bonus.atributos)) {
    const base = grauNumero(atributosGerais[chave]);
    const novoGrau = grauComBonus(base, passos, tetos.atributos[chave] ?? TETO_PADRAO);
    atributosGerais[chave] = novoGrau;
    bonusAplicado.atributos[chave] = novoGrau - base;
  }
  // 15/12/2026 (Pedro): Sortudo e Azarado acumulam. `descritores` junta as
  // fontes sem repetir; aqui contamos quantas fontes dão cada um (a ficha
  // como está + cada encantamento/invocação/equipamento/postura...).
  // `descritoresProprios` guarda a lista antes da mescla, para contar certo
  // se a ficha passar por aqui de novo.
  const descritoresProprios = character.descritoresProprios ?? character.descritores ?? [];
  const fontesDescritores = {};
  for (const nome of DESCRITORES_QUE_ACUMULAM_NA_FICHA) {
    const n = (descritoresProprios.includes(nome) ? 1 : 0) + descritoresExtras.filter((d) => d === nome).length;
    if (n > 1) fontesDescritores[nome] = n;
  }
  return { character: { ...character, proficiencias, atributosGerais, disciplinaMagica, descritores, descritoresProprios, fontesDescritores, penalidadeDefesaSemPericia, bonusDefesaEquipamento, periciasOficio }, bonusAplicado };
}
