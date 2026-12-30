// Arquétipos como disciplinas (04/11, docs/revisao/ATUALIZACAO_04-11.md).
// Fonte de verdade: data/arquetipos.json (8 arquétipos × 3 variações = 24
// disciplinas, cada uma com 6 habilidades). Tudo provisório — textos e
// números ficam SÓ no JSON; este arquivo apenas monta, a partir dele:
//   - DISCIPLINAS_ARQUETIPO: uma entrada por variação, no mesmo formato de
//     data/magias.js:DISCIPLINAS (ocupa 1 slot de disciplina; somada lá);
//   - BONUS_GRAU_POR_ARQUETIPO: as 3 fixas (fixaCombate + outrasFixas),
//     traduzidas de nome pra chave de engine.js:PROFICIENCIAS_LIST — o +1
//     grau, o bônus de Combate por disciplina e o teto 3 são aplicados em
//     racasCatalogo.js:bonusGrauDoPersonagem, igual aos ofícios;
//   - as habilidades do personagem pra exibir na ficha (cartões), com as
//     gerais do arquétipo uma vez só quando há duas variações dele, e o
//     custo interpretado (MP, SP ou "1x por cena").
// Nada de efeito de combate é automatizado aqui (spec, tarefa 5).
import ARQUETIPOS_DATA from "./arquetipos.json" with { type: "json" };
import { PROFICIENCIAS_LIST } from "../engine.js";

export const ARQUETIPOS = ARQUETIPOS_DATA;

// 02/12 (edição pelo app, data/edicoesHabilidades.js): o id de cada
// habilidade é fixado aqui, a partir do nome do JSON, pra que renomear pelo
// app não mude o id salvo em slot.habilidadesAtivas.
// 22/12 (Pedro): habilidade inata do arquétipo (a.inata no JSON) — toda
// variação já começa com ela, sem desbloquear. Entra como a primeira
// habilidade de cada variação (geral + inata), então aparece nos cartões, no
// seletor e na edição pelo app como uma geral comum.
for (const a of ARQUETIPOS) {
  for (const v of a.variacoes || []) {
    if (a.inata && !(v.habilidades || []).some((h) => h.inata)) {
      v.habilidades = [{ ...a.inata, origem: "Inata do arquétipo", geral: true, inata: true }, ...(v.habilidades || [])];
    }
    for (const h of v.habilidades || []) {
      if (!h.id) h.id = slug(h.nome);
    }
  }
}

export const TIPO_DISCIPLINA_ARQUETIPO = "arquetipo";

function slug(texto) {
  return String(texto || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Nome da proficiência no JSON ("Armas", "Magias Gerais"...) -> chave do
// motor. null se o nome não existir (testado em arquetipos.test.js).
export function chaveDaProficiencia(nome) {
  const alvo = slug(nome);
  return PROFICIENCIAS_LIST.find((p) => slug(p.label) === alvo)?.key || null;
}

export function idDaVariacao(arquetipo, variacao) {
  return `arquetipo-${slug(arquetipo)}-${slug(variacao)}`;
}

function fixasDaVariacao(v) {
  return [v.fixaCombate, ...(v.outrasFixas || [])];
}

function bonusTextoDaVariacao(v) {
  return `Fixas: ${fixasDaVariacao(v).join(", ")}, +1 grau cada (teto 3). Recurso: ${v.recurso}. Passiva: ${v.passiva}`;
}

export const DISCIPLINAS_ARQUETIPO = ARQUETIPOS.flatMap((a) => (a.variacoes || []).map((v) => ({
  id: idDaVariacao(a.arquetipo, v.variacao),
  nome: `${a.arquetipo}: ${v.variacao}`,
  tipo: TIPO_DISCIPLINA_ARQUETIPO,
  arquetipo: a.arquetipo,
  variacao: v.variacao,
  temMagias: false,
  // 04/11: habilidades desbloqueadas aos poucos (ids em
  // slot.habilidadesAtivas, ver idDaHabilidade) — até as 6 da variação.
  habilidadesMax: (v.habilidades || []).length,
  bonusTexto: bonusTextoDaVariacao(v),
  descricao: `${v.foco}. ${v.conceito}`,
})));

// 02/12: depois de uma edição da passiva pelo app, o texto montado acima
// precisa acompanhar (data/edicoesHabilidades.js:aplicarEdicoes).
export function remontarTextosDasDisciplinasDeArquetipo() {
  for (const d of DISCIPLINAS_ARQUETIPO) {
    const v = getVariacaoPorId(d.id);
    if (v) d.bonusTexto = bonusTextoDaVariacao(v);
  }
}

export const BONUS_GRAU_POR_ARQUETIPO = Object.fromEntries(ARQUETIPOS.flatMap((a) => (a.variacoes || []).map((v) => [
  idDaVariacao(a.arquetipo, v.variacao),
  fixasDaVariacao(v).map((nome) => ({ tipo: "proficiencia", chave: chaveDaProficiencia(nome), nome })).filter((b) => b.chave),
])));

// Dados completos da variação (passiva, fraqueza, descritores, habilidades).
export function getVariacaoPorId(id) {
  for (const a of ARQUETIPOS) {
    for (const v of a.variacoes || []) {
      if (idDaVariacao(a.arquetipo, v.variacao) === id) return v;
    }
  }
  return null;
}

export function ehDisciplinaDeArquetipo(id) {
  return !!BONUS_GRAU_POR_ARQUETIPO[id];
}

// "1 MP" -> { mp: 1 }; "1 SP" -> { sp: 1 }; "1x por cena" -> { porCena: true }.
// 06/11 (Maestria de Estilo): "0 MP (1ª vez da cena); depois 1 MP" ->
// { mp: 1, primeiraGratis: "cena" } e "0 MP (1ª vez do turno); 2 MP para
// repetir" -> { mp: 2, primeiraGratis: "turno" } — o primeiro uso da
// cena/turno sai de graça, os seguintes custam o MP.
// Qualquer outro texto: {} (só exibe).
export function custoDaHabilidade(custo) {
  const t = String(custo || "").trim().toLowerCase();
  const gratis = /^0\s*mp\s*\(1ª vez d[ao] (cena|turno)\)[;,]?\s*(?:depois\s*)?(\d+)\s*mp/.exec(t);
  if (gratis) return { mp: parseInt(gratis[2], 10), primeiraGratis: gratis[1] };
  // 09/11 (Resistir à Dor): custo E limite — "1 SP (1x por cena)".
  const comLimite = /^(\d+)\s*(mp|sp)\s*\(1x por cena\)$/.exec(t);
  if (comLimite) return { [comLimite[2]]: parseInt(comLimite[1], 10), porCena: true };
  if (/por cena/.test(t)) return { porCena: true };
  const m = /^(\d+)\s*(mp|sp)$/.exec(t);
  if (m) return { [m[2]]: parseInt(m[1], 10) };
  return {};
}

// 29/12/2026 (Pedro): COMBO. Habilidades do mesmo tipo (Ataque, Defesa ou
// Status) podem ser usadas juntas:
// - só de MP: paga a maior mana + 1 MP por habilidade além da primeira
//   (1, 2 e 2 MP juntas = 2 + 2 = 4 MP);
// - com habilidade de SP: paga o SP dela, e cada habilidade de MP combada
//   custa só +1 MP, qualquer que seja o custo dela (1 SP + 1 MP).
// Só entram habilidades que custam MP ou SP (passivas e "1x por cena" sem
// custo ficam de fora). `custoAgora(h)` devolve o custo efetivo de cada uma
// (ex.: 0 MP quando é a 1ª vez grátis da Maestria de Estilo).
export function custoDoCombo(habilidades = [], custoAgora = (h) => h.custoInfo || custoDaHabilidade(h.custo)) {
  const lista = habilidades.filter(Boolean);
  if (lista.length < 2) return { ok: false, motivo: "Escolha pelo menos duas habilidades." };
  const semCusto = lista.find((h) => { const c = custoAgora(h); return !c.mp && !c.sp && !c.primeiraGratis; });
  if (semCusto) return { ok: false, motivo: `${semCusto.nome} não tem custo de MP ou SP e não entra em combo.` };
  const tipos = [...new Set(lista.map((h) => h.tipo))];
  if (tipos.length > 1) return { ok: false, motivo: `Só combam habilidades do mesmo tipo (aqui há ${tipos.join(" e ")}).` };
  const custos = lista.map((h) => custoAgora(h));
  const sp = custos.reduce((t, c) => t + (c.sp || 0), 0);
  const deMp = custos.filter((c) => !c.sp);
  const mp = sp > 0 ? deMp.length : Math.max(...deMp.map((c) => c.mp || 0)) + (deMp.length - 1);
  return { ok: true, tipo: tipos[0], mp, sp };
}

// "geral" | "compartilhada" | "unica" — a tag do cartão.
export function tagDaHabilidade(h) {
  if (h.inata) return "inata";
  if (h.geral) return "geral";
  if (/^compartilhada/i.test(h.origem || "")) return "compartilhada";
  return "unica";
}

// Id de uma habilidade dentro da variação (o que fica salvo em
// slot.habilidadesAtivas quando ela é desbloqueada).
export function idDaHabilidade(h) {
  return h?.id || slug(h?.nome);
}

// 06/11 (Modal): habilidades com que a variação já começa, lidas da
// passiva no JSON ("Começa com a habilidade Maestria de Estilo, ...") — só
// valem nomes que existem entre as habilidades da variação. Devolve ids.
export function habilidadesIniciaisDaVariacao(disciplinaId) {
  const v = getVariacaoPorId(disciplinaId);
  if (!v) return [];
  const m = /come[cç]a com (?:a habilidade )?(?:a )?([^,.;]+)/i.exec(v.passiva || "");
  if (!m) return [];
  const alvo = slug(m[1]);
  return (v.habilidades || []).filter((h) => idDaHabilidade(h) === alvo).map(idDaHabilidade);
}

// 06/11 e 07/11: habilidades renomeadas/substituídas (id antigo -> novo),
// pra migrar slots salvos (personagens.js:migrarDisciplinas).
export const HABILIDADES_ARQUETIPO_RENOMEADAS = {
  "postura-agil": "postura-veloz",
  "troca-fluida": "postura-de-fogo",
  // 07/11 (Guerreiro Poder): Golpe Devastador foi substituído por Mãos Fortes.
  "golpe-devastador": "maos-fortes",
  // 09/11, segunda rodada (Guerreiro Preciso): Contragolpe foi substituído por Borrão.
  "contragolpe": "borrao",
};

// 09/11 (3ª e 4ª rodadas): trocas que só valem numa variação (o mesmo id
// continua existindo em outra — ex.: Empurrão segue no Protetor Muralha).
export const HABILIDADES_RENOMEADAS_POR_VARIACAO = {
  "arquetipo-guerreiro-poder": { empurrao: "poder" },
  "arquetipo-barbaro-poderoso": { "golpe-descontrolado": "tudo-ou-nada" },
  // 26/11: a habilidade Inamovível passou a se chamar Inabalável.
  "arquetipo-barbaro-inabalavel": { inamovivel: "inabalavel" },
  // 02/12: Artista Marcial troca a geral Respiração por Golpe Rápido, e o
  // Olho na Brecha do Guerreiro Preciso passa a se chamar Olho da Mente.
  "arquetipo-artista-marcial-percussao": { respiracao: "golpe-rapido" },
  "arquetipo-artista-marcial-pontos-vitais": { respiracao: "golpe-rapido" },
  "arquetipo-artista-marcial-fluxo": { respiracao: "golpe-rapido" },
  "arquetipo-guerreiro-preciso": { "olho-na-brecha": "olho-da-mente" },
};

// Variações renomeadas (id antigo -> novo): 04/11 Guardião -> Protetor;
// 13/11 (Pedro aprovou a proposta de 09/11) Bárbaro Fúria -> Poderoso e
// Sanguinário -> Selvagem.
export const VARIACOES_RENOMEADAS = {
  "arquetipo-barbaro-furia": "arquetipo-barbaro-poderoso",
  "arquetipo-barbaro-sanguinario": "arquetipo-barbaro-selvagem",
};
export function idAtualDaVariacao(id) {
  if (typeof id !== "string") return id;
  if (id.startsWith("arquetipo-guardiao-")) return id.replace("arquetipo-guardiao-", "arquetipo-protetor-");
  return VARIACOES_RENOMEADAS[id] || id;
}

// 09/11 (3ª rodada): habilidades passivas que dão grau quando desbloqueadas
// — Guerreiro Poder, "Poder": +1 grau em Força (teto 3, o padrão de
// racasCatalogo.js:comGrausEfetivos).
export const BONUS_GRAU_POR_HABILIDADE_ARQUETIPO = {
  "arquetipo-guerreiro-poder": { poder: [{ tipo: "atributo", chave: "forca", teto: 4 }] },
  // 22/12 (Pedro, revisão 2): Poder passa a teto 4; Velocidade (Preciso) e
  // Força de Bárbaro (Bárbaro Poderoso) são Técnicas avançadas.
  "arquetipo-guerreiro-preciso": { velocidade: [{ tipo: "atributo", chave: "destreza", teto: 4 }] },
  "arquetipo-barbaro-poderoso": { "forca-de-barbaro": [{ tipo: "atributo", chave: "forca", teto: 5 }] },
  // 22/12 (revisão 4): Vigor (Bárbaro Inabalável), Técnica avançada.
  "arquetipo-barbaro-inabalavel": { vigor: [{ tipo: "atributo", chave: "vigor", teto: 5 }] },
};

// 22/12 (Pedro, revisão 2): "Técnica avançada" — habilidade que só pode ser
// desbloqueada por quem tem pelo menos N disciplinas (h.requisito.disciplinas).
export function motivoDoRequisito(h, numDisciplinas) {
  const n = Number(h?.requisito?.disciplinas) || 0;
  if (!n || (Number(numDisciplinas) || 0) >= n) return null;
  return `${h.requisito.rotulo || "Técnica avançada"}: exige pelo menos ${n} disciplinas`;
}

// Habilidades das disciplinas de arquétipo do personagem (lista de slots
// já resolvida, ver racasCatalogo.js:disciplinasDoPersonagem), na ordem dos
// slots. Gerais do mesmo arquétipo aparecem uma vez só (spec, regra 2).
// `chave` identifica a habilidade pro controle de "1x por cena".
// 04/11 (pedido do Pedro): o arquétipo não vem com todas as habilidades —
// elas são desbloqueadas com o tempo (ids em slot.habilidadesAtivas). Por
// padrão só devolve as desbloqueadas; uma geral conta como desbloqueada se
// estiver marcada em qualquer variação do mesmo arquétipo. `todas: true`
// devolve todas, com `desbloqueada` em cada uma.
export function habilidadesDeArquetipoDoPersonagem(slots, { todas = false } = {}) {
  const lista = (slots || []).filter(Boolean);
  const geraisDesbloqueadas = new Set();
  for (const slot of lista) {
    const v = getVariacaoPorId(slot.disciplinaId);
    if (!v) continue;
    for (const h of v.habilidades || []) {
      if (h.geral && (slot.habilidadesAtivas || []).includes(idDaHabilidade(h))) geraisDesbloqueadas.add(`${slug(v.arquetipo)}:${idDaHabilidade(h)}`);
    }
  }
  const out = [];
  const vistas = new Set();
  for (const slot of lista) {
    const v = getVariacaoPorId(slot.disciplinaId);
    if (!v) continue;
    for (const h of v.habilidades || []) {
      const chave = h.geral ? `${slug(v.arquetipo)}:${idDaHabilidade(h)}` : `${slot.disciplinaId}:${idDaHabilidade(h)}`;
      if (vistas.has(chave)) continue;
      const desbloqueada = h.inata ? true : h.geral ? geraisDesbloqueadas.has(chave) : (slot.habilidadesAtivas || []).includes(idDaHabilidade(h));
      if (!desbloqueada && !todas) continue;
      vistas.add(chave);
      out.push({ ...h, chave, desbloqueada, arquetipo: v.arquetipo, variacao: v.variacao, disciplinaId: slot.disciplinaId, tag: tagDaHabilidade(h), custoInfo: custoDaHabilidade(h.custo) });
    }
  }
  return out;
}
