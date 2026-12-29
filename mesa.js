// Mesa (07/11, pedido do Pedro: "uma aba no site onde é uma região para
// jogar o rpg, seguindo a ideia do roll20" — grid, chat com "falar como"
// personagem e retratinho, dados que todos veem, imagens e desenho no
// tabuleiro que todos veem).
//
// Duas partes, igual sincronizacao.js:
//   1. Funções PURAS (comando de dados, rolagem, mensagens, objetos do
//      tabuleiro, simplificação do traço), testadas em mesa.test.js.
//   2. A conexão: Supabase (tabelas point_mesa_mensagens e
//      point_mesa_objetos, com Realtime — ver supabase/schema.sql) ou, sem
//      Supabase configurado, modo local (localStorage + BroadcastChannel,
//      que sincroniza abas do mesmo navegador).

// ---------------------------------------------------------------------
// 1. Funções puras
// ---------------------------------------------------------------------

import { grauNumero, aplicarFerimentos, limiarAtaque } from "./engine.js";
import { DESCRITORES } from "./data/descritores.js";

export const MESA_LARGURA = 3000;
export const MESA_ALTURA = 2000;
export const GRADE_PADRAO = 70;
export const MAX_MENSAGENS = 300;
export const MAX_DADOS = 30;
// Sucesso padrão do sistema 3d10: 6+ (10 natural sempre sucesso).
export const ALVO_PADRAO = 6;

export const CORES_DESENHO = ["#2B2116", "#A83A2E", "#4A6B96", "#2F8577", "#A9762C", "#F3E9D2"];

export function novoId(prefixo = "m") {
  const aleatorio = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefixo ? `${prefixo}-${aleatorio}` : aleatorio;
}

// "/r 5", "/r 5d10", "/roll 4d10 7+", "/r 3 alvo 8" -> { dados, alvo, rotulo }.
// Qualquer outro texto: null (é fala comum). O rótulo é o resto do texto
// depois do comando ("/r 5 Ataque de espada" -> rotulo "Ataque de espada").
export function parseComandoRolagem(texto) {
  const m = /^\/(?:r|roll|rolar)\s+(\d+)(?:\s*d10)?(?:\s+(?:alvo\s*)?(\d+)\+?(?=\s|$))?\s*(.*)$/i.exec(String(texto || "").trim());
  if (!m) return null;
  const dados = Math.min(MAX_DADOS, Math.max(1, parseInt(m[1], 10)));
  const alvo = m[2] ? Math.min(10, Math.max(2, parseInt(m[2], 10))) : ALVO_PADRAO;
  return { dados, alvo, rotulo: (m[3] || "").trim() };
}

// 09/11 (Pedro): o seletor do chat vai de 2+ a 10+ (antes parava em 6+),
// pra rolagens como a do Leve (5+). Mesmo intervalo do "/r N alvo".
export const ALVOS_DE_ROLAGEM = [2, 3, 4, 5, 6, 7, 8, 9, 10];
// Rola N d10; sucesso quando o dado >= alvo (10 sempre conta). `aleatorio`
// é injetável pra teste.
export function rolarDados(dados, alvo = ALVO_PADRAO, aleatorio = Math.random) {
  const n = Math.min(MAX_DADOS, Math.max(1, Math.floor(dados) || 1));
  const faces = Array.from({ length: n }, () => Math.floor(aleatorio() * 10) + 1);
  const sucessos = faces.filter((d) => d === 10 || d >= alvo).length;
  return { faces, alvo, sucessos, criticos: faces.filter((d) => d === 10).length };
}

// ---- Modificadores da rolagem (15/12, Pedro) -------------------------
// Os descritores escritos na mensagem (ex.: "[Sortudo]", "[Lento 1]") mudam
// a rolagem de d10 do chat, como no motor da ficha:
// - Sortudo N: re-rola os N primeiros 1 ou 2. Azarado N: re-rola os N
//   primeiros sucessos por pouco (alvo 6: o 6 ou o 7) e
//   fica com o novo. Acumulam e se cancelam um por um (29/12).
// - Lento N, Preciso N, Esmagador N: N dados a menos (Preciso/Esmagador:
//   marcar só quando o alvo tem Ágil/Firme, regra de 29/12).
// - Firme N / Ágil N: N dados a menos e N sucessos garantidos.
// - Reabastecer: 1 dado a mais. Veloz: +1 no resultado.
// - Pesado, Arma de fogo, Blindado: 7+; Leve: 1 a menos; Perfurante ignora
//   Blindado/Pesado (limiarAtaque do motor). Somam ao alvo escolhido.
// Quem rola escolhe os que valem naquela rolagem (o app não sabe se é
// ataque, esquiva ou bloqueio).
export const DESCRITORES_DA_ROLAGEM = ["sortudo", "azarado", "lento", "preciso", "esmagador", "firme", "agil", "reabastecer", "veloz", "pesado", "leve", "arma-de-fogo", "blindado", "perfurante"];
export function modificadoresDoTexto(texto) {
  const porId = new Map();
  for (const p of partesDaMensagem(String(texto || ""))) {
    if (!p || typeof p !== "object" || !DESCRITORES_DA_ROLAGEM.includes(p.descritorId)) continue;
    const n = Math.max(1, Number(p.n) || 1); // repetido soma (15/12)
    porId.set(p.descritorId, (porId.get(p.descritorId) || 0) + n);
  }
  return [...porId].map(([id, n]) => ({ id, n }));
}
const NOME_DO_MOD = { sortudo: "Sortudo", azarado: "Azarado", lento: "Lento", preciso: "Preciso", esmagador: "Esmagador", firme: "Firme", agil: "Ágil", reabastecer: "Reabastecer", veloz: "Veloz", pesado: "Pesado", leve: "Leve", "arma-de-fogo": "Arma de fogo", blindado: "Blindado", perfurante: "Perfurante" };
export function planoDaRolagem(dados, alvo = ALVO_PADRAO, mods = []) {
  const tem = (id) => mods.find((m) => m.id === id)?.n || 0;
  const menos = tem("lento") + tem("preciso") + tem("esmagador") + tem("firme") + tem("agil");
  const garantidos = tem("firme") + tem("agil");
  const mais = tem("reabastecer") ? 1 : 0;
  const base = Math.max(0, Math.floor(dados) || 0);
  const final = Math.min(MAX_DADOS, Math.max(0, base - menos + mais));
  let alvoFinal = alvo;
  const doLimiar = ["pesado", "leve", "arma-de-fogo", "blindado", "perfurante"].filter((id) => tem(id));
  if (doLimiar.length) {
    const descritoresAtaque = doLimiar.filter((id) => id !== "blindado").map((id) => id.replace(/-/g, "_"));
    const limiar = limiarAtaque({ atacante: {}, defensor: { descritores: tem("blindado") ? ["blindado"] : [] }, descritoresAtaque });
    alvoFinal = Math.min(10, Math.max(2, limiar + 1 + (alvo - ALVO_PADRAO)));
  }
  const notas = mods.map((m) => {
    const nome = `${NOME_DO_MOD[m.id] || m.id}${["lento", "preciso", "esmagador", "firme", "agil"].includes(m.id) || (DESCRITORES_QUE_ACUMULAM.includes(m.id) && m.n > 1) ? ` ${m.n}` : ""}`;
    return nome;
  });
  const sorte = Math.max(0, tem("sortudo") - tem("azarado")), azar = Math.max(0, tem("azarado") - tem("sortudo"));
  return { dados: final, dadosBase: base, alvo: alvoFinal, garantidos, bonus: tem("veloz") ? 1 : 0, sortudo: sorte, azarado: azar, notas };
}
const contaSucessos = (faces, alvo) => faces.filter((d) => d === 10 || d >= alvo).length;
export function rolarComModificadores(dados, alvo = ALVO_PADRAO, mods = [], aleatorio = Math.random) {
  if (!mods.length) return rolarDados(dados, alvo, aleatorio);
  const p = planoDaRolagem(dados, alvo, mods);
  const d10 = () => Math.floor(aleatorio() * 10) + 1;
  const faces = Array.from({ length: p.dados }, d10);
  const trocas = [];
  // Cada dado é re-rolado no máximo uma vez por efeito; o novo valor fica.
  const rerrolar = (vezes, cond, por) => {
    const usados = new Set();
    for (let k = 0; k < vezes; k++) {
      const i = faces.findIndex((d, j) => !usados.has(j) && cond(d));
      if (i < 0) break;
      usados.add(i);
      const de = faces[i];
      faces[i] = d10();
      trocas.push({ indice: i, de, para: faces[i], por });
    }
  };
  rerrolar(p.sortudo, (d) => d === 1 || d === 2, "Sortudo");
  rerrolar(p.azarado, (d) => d === p.alvo || d === p.alvo + 1, "Azarado");
  return {
    faces, alvo: p.alvo, sucessos: contaSucessos(faces, p.alvo) + p.garantidos + p.bonus, criticos: faces.filter((d) => d === 10).length,
    garantidos: p.garantidos, bonus: p.bonus, trocas, mods: p.notas, dadosBase: p.dadosBase,
  };
}

// ---- Dados por expressão, estilo Roll20 (07/12, Mesa do DoD) ---------
// "2d20kh1+3", "4d6dl1", "1d6!", "d%", "3d8+2d6-1". Termos somados com + e
// -; cada grupo de dados aceita kh/kl/k (manter maiores/menores), dh/dl
// (descartar) e ! (explode no máximo, até 20 vezes por dado). Até 100
// dados por grupo e 10 grupos. Devolve null se a expressão não for válida.
export const MAX_DADOS_EXPRESSAO = 100;
const RE_TERMO = /^(\d*)d(\d+|%)(!)?(?:(kh|kl|k|dh|dl)(\d+))?$/i;
export function rolarExpressao(expressao, aleatorio = Math.random) {
  const limpa = String(expressao || "").replace(/\s+/g, "").toLowerCase();
  if (!limpa || limpa.length > 80 || !/d/.test(limpa)) return null;
  const pedacos = limpa.match(/[+-]?[^+-]+/g);
  if (!pedacos || pedacos.length > 12 || pedacos.join("") !== limpa) return null;
  const grupos = [];
  let total = 0;
  let mod = 0;
  for (const p of pedacos) {
    const sinal = p.startsWith("-") ? -1 : 1;
    const corpo = p.replace(/^[+-]/, "");
    if (/^\d+$/.test(corpo)) { mod += sinal * parseInt(corpo, 10); continue; }
    const m = RE_TERMO.exec(corpo);
    if (!m) return null;
    const qtd = m[1] === "" ? 1 : parseInt(m[1], 10);
    const lados = m[2] === "%" ? 100 : parseInt(m[2], 10);
    if (qtd < 1 || qtd > MAX_DADOS_EXPRESSAO || lados < 2 || lados > 1000 || grupos.length >= 10) return null;
    const explode = !!m[3] && lados > 1;
    const faces = [];
    for (let i = 0; i < qtd; i++) {
      let v = Math.floor(aleatorio() * lados) + 1;
      let soma = v;
      let n = 0;
      while (explode && v === lados && n < 20) { v = Math.floor(aleatorio() * lados) + 1; soma += v; n += 1; }
      faces.push(soma);
    }
    const ordem = faces.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    let mantidos = new Set(faces.map((_, i) => i));
    if (m[4]) {
      const k = Math.min(qtd, Math.max(0, parseInt(m[5], 10)));
      const op = m[4];
      const pegar = (lista) => new Set(lista.map(([, i]) => i));
      if (op === "kh" || op === "k") mantidos = pegar(ordem.slice(qtd - k));
      else if (op === "kl") mantidos = pegar(ordem.slice(0, k));
      else if (op === "dh") mantidos = pegar(ordem.slice(0, qtd - k));
      else if (op === "dl") mantidos = pegar(ordem.slice(k));
    }
    const subtotal = faces.reduce((acc, v, i) => acc + (mantidos.has(i) ? v : 0), 0);
    total += sinal * subtotal;
    grupos.push({ texto: (sinal < 0 ? "-" : "") + corpo, qtd, lados, faces, mantidos: [...mantidos].sort((a, b) => a - b), sinal, subtotal, explode });
  }
  if (!grupos.length) return null;
  total += mod;
  const natural = grupos.length === 1 && grupos[0].lados === 20 && grupos[0].mantidos.length === 1 ? grupos[0].faces[grupos[0].mantidos[0]] : null;
  return { tipo: "soma", expressao: limpa, grupos, mod, total, natural, critico: natural === 20, falhaCritica: natural === 1 };
}
// Detalhe em texto: "2d20kh1 (17, ~~4~~) + 3 = 20".
export function textoDaExpressao(r) {
  if (!r) return "";
  const partes = r.grupos.map((g, n) => `${g.sinal < 0 ? "- " : n > 0 ? "+ " : ""}${g.texto.replace(/^-/, "")} (${g.faces.map((v, i) => (g.mantidos.includes(i) ? v : `~~${v}~~`)).join(", ")})`);
  if (r.mod) partes.push(`${r.mod < 0 ? "- " : "+ "}${Math.abs(r.mod)}`);
  return `${partes.join(" ")} = ${r.total}`;
}

// Rolagens no meio do texto: "Ataco [[1d20+5]] e causo [[2d6+3]]". Troca
// cada [[expr]] por ⟦n⟧ e devolve os resultados (inválidas ficam como
// estavam). Não aninha.
export function rolagensNoTexto(texto, aleatorio = Math.random) {
  const inline = [];
  const saida = String(texto || "").replace(/\[\[([^\[\]]{1,80})\]\]/g, (inteiro, expr) => {
    const r = rolarExpressao(expr, aleatorio);
    if (!r || inline.length >= 10) return inteiro;
    inline.push(r);
    return `⟦${inline.length - 1}⟧`;
  });
  return { texto: saida, inline };
}

// Comandos do chat no estilo Roll20: /r /roll (rolagem), /gr (só o Mestre
// vê), /em /me (emote), /ooc (fora do personagem), /desc (narração).
export function parseComandoChat(texto) {
  const t = String(texto || "").trim();
  const m = /^\/(r|roll|rolar|gr|gmroll|em|me|ooc|desc)\s+([\s\S]+)$/i.exec(t);
  if (!m) return null;
  const cmd = m[1].toLowerCase();
  const resto = m[2].trim();
  if (cmd === "em" || cmd === "me") return { tipo: "emote", texto: resto };
  if (cmd === "ooc") return { tipo: "ooc", texto: resto };
  if (cmd === "desc") return { tipo: "desc", texto: resto };
  const exp = /^(\S+)\s*(.*)$/.exec(resto);
  const r = exp && rolarExpressao(exp[1]) ? { expressao: exp[1], rotulo: exp[2].trim() } : null;
  if (!r) return null;
  return { tipo: "soma", ...r, secreta: cmd === "gr" || cmd === "gmroll" };
}

// Quem fala no chat: { id, nome, img, tipo: "mestre" | "ficha" | "npc" }.
// Jogador: só as fichas. Mestre: "Mestre (narrador)", fichas e NPCs do
// mundo. `resolverImagem` transforma caminho relativo em URL (assetUrl).
export const AUTOR_MESTRE = { id: "mestre", nome: "Mestre", img: null, tipo: "mestre" };

// 07/11 (Pedro): cada identidade ganha `grupo` — de onde ela é — pra o
// "Falar como" mostrar separadores: fichas pelo reino (faction) e NPCs pela
// cidade/local (`local`, montado pelo app). Ordem: Mestre, fichas por reino
// (A-Z, "Outra"/sem reino por último), NPCs por local (A-Z).
const SEM_REINO = "Sem reino";
function reinoDaFicha(p) {
  const f = String(p?.faction || "").trim();
  return !f || f === "—" ? SEM_REINO : f;
}
function pesoDoGrupo(grupo) {
  return grupo === GRUPO_VOCE ? -2 : grupo === GRUPO_MINHAS ? -1 : grupo === "Outra" ? 1 : grupo === SEM_REINO ? 2 : 0;
}

// `minhas` (07/11): ids das fichas atribuídas ao jogador desta tela — vêm
// primeiro, no grupo "Minhas fichas". Jogador só vê fichas visíveis pra
// jogadores (visivelJogador, igual à aba Personagens) ou atribuídas a ele.
export const GRUPO_MINHAS = "Minhas fichas";
// `eu` (08/11): o jogador sempre pode falar como ele mesmo (grupo
// "Você", primeiro da lista) — antes, sem ficha nenhuma, ele caía em
// "Mestre".
export const GRUPO_VOCE = "Você";
export function identidadesDaMesa({ personagens = [], npcs = [], gm = false, resolverImagem = (x) => x, minhas = [], eu = "" } = {}) {
  const porGrupoENome = (a, b) => (pesoDoGrupo(a.grupo) - pesoDoGrupo(b.grupo))
    || a.grupo.localeCompare(b.grupo, "pt-BR") || a.nome.localeCompare(b.nome, "pt-BR");
  const minhasSet = new Set(minhas || []);
  const fichas = (personagens || [])
    .filter((p) => p?.id && p.name && (gm || p.visivelJogador || minhasSet.has(p.id)))
    .map((p) => ({
      id: `ficha:${p.id}`, nome: p.name, img: p.imageUrl ? resolverImagem(p.imageUrl) : null, tipo: "ficha",
      grupo: minhasSet.has(p.id) ? GRUPO_MINHAS : reinoDaFicha(p),
    }))
    .sort(porGrupoENome);
  if (!gm) {
    const id = idDoJogador(eu);
    return id ? [{ id, nome: String(eu).trim(), img: null, tipo: "jogador", grupo: GRUPO_VOCE }, ...fichas] : fichas;
  }
  const doMundo = (npcs || [])
    .filter((n) => n?.id && n.nome)
    .map((n) => ({ id: `npc:${n.id}`, nome: n.nome, img: n.img ? resolverImagem(n.img) : null, tipo: "npc", grupo: n.local || "Mundo" }))
    .sort(porGrupoENome);
  return [{ ...AUTOR_MESTRE, grupo: "Mestre" }, ...fichas, ...doMundo];
}

// 17/12 (Pedro): o Mestre cria um nome temporário para falar no chat
// (um figurante qualquer). Fica só neste navegador; tipo "npc" (borda
// dourada no avatar). id "temp:<slug>".
export const GRUPO_TEMPORARIOS = "Nomes temporários";
export const CHAVE_NOMES_TEMPORARIOS = "mesa-nomes-temporarios";
export function identidadeTemporaria(nome) {
  const n = String(nome || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!n) return null;
  const slug = n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "nome";
  return { id: `temp:${slug}`, nome: n, img: null, tipo: "npc", grupo: GRUPO_TEMPORARIOS };
}
export function lerNomesTemporarios(storage = globalThis.localStorage) {
  try {
    const l = JSON.parse(storage?.getItem(CHAVE_NOMES_TEMPORARIOS) || "[]");
    const vistos = new Set();
    return (Array.isArray(l) ? l : []).map(identidadeTemporaria).filter((i) => i && !vistos.has(i.id) && vistos.add(i.id)).map((i) => i.nome);
  } catch (e) { return []; }
}

// 29/12 (Pedro): NPCs da biblioteca (os do painel "Biblioteca" e os
// modelos de token personalizado) também falam no chat, no grupo
// "Biblioteca". Só para o Mestre. Nome repetido fica uma vez só.
export const GRUPO_BIBLIOTECA = "Biblioteca";
export function identidadesDaBiblioteca({ npcs = [], modelos = [], resolverImagem = (x) => x, jaTem = [] } = {}) {
  const nomes = new Set((jaTem || []).map((i) => String(i.nome || "").trim().toLowerCase()));
  const out = [];
  const por = (id, nome, img) => {
    const k = String(nome || "").trim().toLowerCase();
    if (!k || nomes.has(k)) return;
    nomes.add(k);
    out.push({ id, nome: String(nome).trim(), img: img ? resolverImagem(img) : null, tipo: "npc", grupo: GRUPO_BIBLIOTECA });
  };
  for (const n of npcs || []) if (n?.id) por(`npc:bib-${n.id}`, n.nome, n.img);
  for (const m of modelos || []) if (m?.id) por(`modelo:${m.id}`, m.nome, m.url);
  return out.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
// 29/12 (Pedro): quem tem token neste plano aparece primeiro no "Falar
// como" (grupo "Na mesa", logo depois de Mestre/Você).
export const GRUPO_NA_MESA = "Na mesa";
// 29/12 (Pedro): o Mestre atribui um token de NPC a um jogador (campo
// `dono`); o jogador move o token e fala como ele (grupo "Meus NPCs").
// Fica de fora o token-avatar do próprio jogador (nome = jogador).
export const GRUPO_MEUS_NPCS = "Meus NPCs";
export function ehTokenDeNpcDoJogador(o, eu) {
  if (o?.tipo !== "imagem" || !o.redondo || o.fichaId || o.companheiroDe || o.companheiroId) return false;
  const s = slugJogador(eu);
  if (!s || !o.dono || slugJogador(o.dono) !== s) return false;
  return !!(o.npcId || o.modeloId) || slugJogador(o.nome) !== s;
}
export function identidadesDosNpcsDoJogador(objetos, eu, resolverImagem = (x) => x) {
  return (objetos || []).filter((o) => ehTokenDeNpcDoJogador(o, eu))
    .map((o) => ({ id: `token:${o.id}`, nome: String(o.nome || "NPC"), img: o.url ? resolverImagem(o.url) : null, tipo: "npc", grupo: GRUPO_MEUS_NPCS }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
export function idsDeIdentidadeDosTokens(tokens) {
  const ids = new Set();
  for (const o of tokens || []) {
    if (o?.tipo !== "imagem") continue;
    ids.add(`token:${o.id}`);
    if (o.fichaId) ids.add(`ficha:${o.fichaId}`);
    if (o.npcId) ids.add(`npc:${o.npcId}`);
    if (o.modeloId) ids.add(`modelo:${o.modeloId}`);
  }
  return ids;
}
export function comTokensNaFrente(identidades, tokens) {
  const ids = idsDeIdentidadeDosTokens(tokens);
  if (!ids.size) return identidades || [];
  const topo = [];
  const naMesa = [];
  const resto = [];
  for (const i of identidades || []) {
    if (i.tipo === "mestre" || i.tipo === "jogador") topo.push(i);
    else if (ids.has(i.id)) naMesa.push({ ...i, grupo: GRUPO_NA_MESA });
    else resto.push(i);
  }
  naMesa.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return [...topo, ...naMesa, ...resto];
}

// Separadores do "Falar como": [{ rotulo, itens }] na ordem das identidades.
// Rótulo: "Mestre", "Fichas — Hetalion", "NPCs — Frontier".
export function gruposDeIdentidades(identidades) {
  const grupos = [];
  for (const i of identidades || []) {
    const rotulo = i.grupo === GRUPO_TEMPORARIOS || i.grupo === GRUPO_NA_MESA || i.grupo === GRUPO_BIBLIOTECA || i.grupo === GRUPO_MEUS_NPCS ? i.grupo : i.tipo === "mestre" ? "Mestre" : i.tipo === "jogador" ? GRUPO_VOCE : i.grupo === GRUPO_MINHAS ? GRUPO_MINHAS : `${i.tipo === "npc" ? "NPCs" : "Fichas"} — ${i.grupo || SEM_REINO}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.rotulo === rotulo) ultimo.itens.push(i);
    else grupos.push({ rotulo, itens: [i] });
  }
  return grupos;
}

// Névoa de guerra (07/11): objetos "nevoa" (cobre) e "revelado" (abre um
// buraco), aplicados na ordem — o mais novo vale por cima. Só retângulos
// { x, y, w, h }. Normaliza um retângulo arrastado em qualquer direção e
// recorta na mesa; devolve null se ficar pequeno demais.
export function retanguloDeArraste([x1, y1], [x2, y2], minimo = 8, { largura = MESA_LARGURA, altura = MESA_ALTURA } = {}) {
  const x = Math.max(0, Math.min(x1, x2));
  const y = Math.max(0, Math.min(y1, y2));
  const w = Math.min(largura, Math.max(x1, x2)) - x;
  const h = Math.min(altura, Math.max(y1, y2)) - y;
  return w >= minimo && h >= minimo ? { x, y, w, h } : null;
}

// 07/11 (Pedro: "linhas e retas que se conectam e formas" pra criar as
// zonas que os personagens veem): além do retângulo, névoa em círculo e em
// polígono (pontos clicados um a um). Campo `forma` no objeto:
//   retangulo { x, y, w, h } (padrão, inclusive os antigos sem `forma`)
//   circulo   { cx, cy, r }
//   poligono  { pontos: [[x, y], ...] }
export function formaDaNevoa(o) {
  return o?.forma === "circulo" || o?.forma === "poligono" ? o.forma : "retangulo";
}

// Encaixa um ponto no canto mais próximo da grade (pra contornar salas).
export function encaixarPonto([x, y], tamanho, ligado = true) {
  if (!ligado || !tamanho) return [x, y];
  return [encaixarNaGrade(x, tamanho), encaixarNaGrade(y, tamanho)];
}

export function circuloDeArraste([x1, y1], [x2, y2], minimo = 8) {
  const r = Math.hypot(x2 - x1, y2 - y1);
  return r >= minimo ? { cx: x1, cy: y1, r: Math.round(r * 10) / 10 } : null;
}

export function pontosPerto([x1, y1], [x2, y2], tolerancia) {
  return Math.hypot(x2 - x1, y2 - y1) <= tolerancia;
}

// Fecha um polígono: tira pontos repetidos em sequência (o duplo clique
// gera dois) e o último se ele voltou ao primeiro; precisa de 3 pontos e
// alguma área. Devolve os pontos ou null.
export function fecharPoligono(pontos, tolerancia = 1) {
  const limpos = [];
  for (const p of pontos || []) {
    if (!limpos.length || !pontosPerto(limpos[limpos.length - 1], p, tolerancia)) limpos.push([p[0], p[1]]);
  }
  if (limpos.length > 3 && pontosPerto(limpos[0], limpos[limpos.length - 1], tolerancia)) limpos.pop();
  if (limpos.length < 3) return null;
  let area = 0;
  for (let i = 0; i < limpos.length; i++) {
    const [ax, ay] = limpos[i];
    const [bx, by] = limpos[(i + 1) % limpos.length];
    area += ax * by - bx * ay;
  }
  return Math.abs(area) / 2 >= 16 ? limpos : null;
}

// Camadas das imagens (07/11, pedido do Pedro: "layer de mapa, layer do
// jogador e layer de gm"), no estilo do Roll20:
//   mapa  — fundo (mapas, cenário); fica embaixo de tudo.
//   token — Jogadores: tokens e imagens que todos veem (valor antigo mantido).
//   gm    — só o Mestre vê (notas, armadilhas, inimigos escondidos); os
//           jogadores nem recebem pra desenhar.
export const CAMADAS_IMAGEM = [
  { id: "mapa", nome: "Mapa" },
  { id: "token", nome: "Jogadores" },
  { id: "gm", nome: "Mestre" },
];
export function camadaDaImagem(o) {
  return o?.camada === "mapa" || o?.camada === "gm" ? o.camada : "token";
}
// Imagens de uma camada que esta tela pode ver (a camada do Mestre some
// pra quem não é Mestre).
export function imagensDaCamada(objetos, camada, gm) {
  if (camada === "gm" && !gm) return [];
  return (objetos || []).filter((o) => o.tipo === "imagem" && camadaDaImagem(o) === camada);
}

// Borracha por área (07/11): um traço é apagado se algum ponto dele cai no
// retângulo ou se algum segmento cruza o retângulo.
function segmentosCruzam([ax, ay], [bx, by], [cx, cy], [dx, dy]) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (d === 0) return false;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d;
  const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
export function tracoTocaRetangulo(pontos, { x, y, w, h }) {
  const pts = pontos || [];
  const dentro = ([px, py]) => px >= x && px <= x + w && py >= y && py <= y + h;
  if (pts.some(dentro)) return true;
  const lados = [[[x, y], [x + w, y]], [[x + w, y], [x + w, y + h]], [[x + w, y + h], [x, y + h]], [[x, y + h], [x, y]]];
  for (let i = 1; i < pts.length; i++) {
    if (lados.some(([a, b]) => segmentosCruzam(pts[i - 1], pts[i], a, b))) return true;
  }
  return false;
}

// 02/12 (Pedro: "a borracha apagar só uma parte do que seleciona e não
// tudo"): corta o traço pelo retângulo. Devolve os trechos que ficam FORA
// (o que sobra do traço) e os que ficam DENTRO (o que a borracha leva, pra
// pré-visualização). Cada trecho é uma lista de pontos com pelo menos 2.
// Recorte de cada segmento por Liang–Barsky, então o corte cai exatamente
// na borda do retângulo, mesmo com pontos espaçados.
function trechoDentro([ax, ay], [bx, by], { x, y, w, h }) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const bordas = [[-dx, ax - x], [dx, x + w - ax], [-dy, ay - y], [dy, y + h - ay]];
  for (const [p, q] of bordas) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
    else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return t0 <= t1 ? [t0, t1] : null;
}
export function cortarTracoNoRetangulo(pontos, area) {
  const pts = (pontos || []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const { x, y, w, h } = area;
  const dentroPt = ([px, py]) => px >= x && px <= x + w && py >= y && py <= y + h;
  if (pts.length < 2) return dentroPt(pts[0] || [NaN, NaN]) ? { fora: [], dentro: [pts] } : { fora: pts.length ? [pts] : [], dentro: [] };
  const fora = [];
  const dentro = [];
  let atualFora = [];
  let atualDentro = [];
  const fecharFora = () => { if (atualFora.length >= 2) fora.push(atualFora); atualFora = []; };
  const fecharDentro = () => { if (atualDentro.length >= 2) dentro.push(atualDentro); atualDentro = []; };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const clip = trechoDentro(a, b, area);
    const em = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (!clip) {
      fecharDentro();
      if (!atualFora.length) atualFora.push(a);
      atualFora.push(b);
      continue;
    }
    const [t0, t1] = clip;
    if (t0 > 0) { if (!atualFora.length) atualFora.push(a); atualFora.push(em(t0)); }
    fecharFora();
    if (!atualDentro.length) atualDentro.push(em(t0));
    atualDentro.push(em(t1));
    if (t1 < 1) { fecharDentro(); atualFora = [em(t1), b]; }
  }
  fecharFora();
  fecharDentro();
  return { fora, dentro };
}

// ---- Descritores no chat e na mesa (02/12) ------------------------
// Pedro: "colocar descritores no chat e na mesa para os jogadores verem o
// que são cada um e o que fazem". No chat, "[Preciso 2]" (nome do
// descritor entre colchetes, com N opcional) vira o selo com a explicação;
// o botão de descritor do chat insere esse texto. Na mesa, o Mestre coloca
// um marcador { tipo: "descritor", descritorId, n, x, y }.
function normalizarNome(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}
const DESCRITOR_POR_NOME = new Map();
for (const d of DESCRITORES) {
  DESCRITOR_POR_NOME.set(normalizarNome(d.nome), d);
  DESCRITOR_POR_NOME.set(normalizarNome(d.id.replace(/_/g, " ")), d);
}
// "Preciso 2" -> { descritor, n: 2 }; "Letal" -> { descritor, n: null }.
// 15/12 (Pedro): Sortudo e Azarado acumulam ([Sortudo 2] re-rola os dois
// primeiros 1 ou 2), mesmo sem N no catálogo.
export const DESCRITORES_QUE_ACUMULAM = ["sortudo", "azarado"];
const contaN = (d) => !!d && (d.temN || DESCRITORES_QUE_ACUMULAM.includes(d.id));
export function acharDescritorPorNome(texto) {
  const t = normalizarNome(texto);
  if (!t) return null;
  const direto = DESCRITOR_POR_NOME.get(t);
  if (direto) return { descritor: direto, n: null };
  const m = /^(.*\S)\s+(\d{1,2})$/.exec(t);
  if (m) {
    const d = DESCRITOR_POR_NOME.get(m[1]);
    if (contaN(d)) return { descritor: d, n: Number(m[2]) };
  }
  return null;
}
// Texto de mensagem -> partes: strings e { descritorId, n } (só os
// colchetes que batem com um descritor; o resto do texto fica como está).
// 16/12 (Pedro): imagens e GIFs no chat. Um link https terminado em
// .png/.jpg/.gif/.webp (ou os de GIF do Tenor/Giphy), ou a imagem enviada
// pelo botão do chat (o envio põe o link no texto), aparece como imagem.
// data:image só no modo local (sem Supabase).
const RE_IMAGEM_CHAT = /(https:\/\/[^\s<>"']+?\.(?:png|jpe?g|gif|webp|avif)(?:\?[^\s<>"']*)?(?=$|[\s)\]]))|(https:\/\/(?:media\d*\.giphy\.com|i\.giphy\.com|media\d*\.tenor\.com)\/[^\s<>"']+)|(data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+)/gi;
export function pedacosComImagens(texto) {
  const t = String(texto ?? "");
  if (!/https:\/\/|data:image\//i.test(t)) return [{ texto: t }];
  const pedacos = [];
  let pos = 0;
  let m;
  RE_IMAGEM_CHAT.lastIndex = 0;
  while ((m = RE_IMAGEM_CHAT.exec(t))) {
    if (m.index > pos) pedacos.push({ texto: t.slice(pos, m.index) });
    pedacos.push({ imagem: m[0] });
    pos = m.index + m[0].length;
  }
  if (pos < t.length) pedacos.push({ texto: t.slice(pos) });
  return pedacos.length ? pedacos : [{ texto: t }];
}

// 16/12 (Pedro): negrito e itálico no chat, como no Discord:
// **negrito**, *itálico*, ***os dois*** (e ****ação****, do jeito das
// notas de narrativa, também vira os dois). Devolve pedaços
// { texto, negrito, italico }; sem marcação, um pedaço só.
const RE_MARCACAO = /(\*{2,4})(?=\S)([^\n]*?\S)\1|\*(?=[^\s*])([^*\n]*?[^\s*])\*|\*(?=[^\s*])([^*\s])\*/g;
export function marcacaoDoTexto(texto) {
  const t = String(texto ?? "");
  if (!t.includes("*")) return [{ texto: t, negrito: false, italico: false }];
  const pedacos = [];
  let pos = 0;
  let m;
  RE_MARCACAO.lastIndex = 0;
  while ((m = RE_MARCACAO.exec(t))) {
    if (m.index > pos) pedacos.push({ texto: t.slice(pos, m.index), negrito: false, italico: false });
    if (m[1]) pedacos.push({ texto: m[2], negrito: true, italico: m[1].length >= 3 });
    else pedacos.push({ texto: m[3] ?? m[4], negrito: false, italico: true });
    pos = m.index + m[0].length;
  }
  if (pos < t.length) pedacos.push({ texto: t.slice(pos), negrito: false, italico: false });
  return pedacos.length ? pedacos : [{ texto: t, negrito: false, italico: false }];
}

export function partesDaMensagem(texto) {
  if (!texto || typeof texto !== "string") return [texto ?? ""];
  const partes = [];
  const re = /\[([^\[\]\n]{1,40})\]/g;
  let pos = 0;
  let m;
  while ((m = re.exec(texto))) {
    const achado = acharDescritorPorNome(m[1]);
    if (!achado) continue;
    if (m.index > pos) partes.push(texto.slice(pos, m.index));
    partes.push({ descritorId: achado.descritor.id, n: achado.n });
    pos = m.index + m[0].length;
  }
  if (pos < texto.length) partes.push(texto.slice(pos));
  return partes.length ? partes : [texto];
}
export function textoDoDescritorNoChat(descritor, n = null) {
  const mostra = descritor.temN ? n : DESCRITORES_QUE_ACUMULAM.includes(descritor.id) && n > 1 ? n : null;
  return `[${descritor.nome}${mostra ? ` ${mostra}` : ""}]`;
}
// 15/12 (Pedro): escolher de novo um descritor com N que já está no texto
// soma no mesmo colchete: [Queimadura 1] + Queimadura 1 = [Queimadura 2].
// Sem N (ou ainda não está no texto), acrescenta no fim.
export function adicionarDescritorAoTexto(texto, descritor, n = null) {
  const t = String(texto || "");
  if (!contaN(descritor) && partesDaMensagem(t).some((p) => p && typeof p === "object" && p.descritorId === descritor?.id)) return t;
  if (contaN(descritor)) {
    const somar = Math.max(1, Number(n) || 1);
    const re = /\[([^\[\]\n]{1,40})\]/g;
    let m;
    while ((m = re.exec(t))) {
      const achado = acharDescritorPorNome(m[1]);
      if (achado?.descritor?.id !== descritor.id) continue;
      const total = Math.min(99, (achado.n || 1) + somar);
      return `${t.slice(0, m.index)}${textoDoDescritorNoChat(descritor, total)}${t.slice(m.index + m[0].length)}`;
    }
  }
  return `${t}${t && !/\s$/.test(t) ? " " : ""}${textoDoDescritorNoChat(descritor, n)} `;
}
export function marcadorDeDescritor({ id, descritorId, n = null, x, y, ordem = 0 }) {
  const d = DESCRITORES.find((x) => x.id === descritorId);
  if (!d) return null;
  return { id, tipo: "descritor", descritorId, n: d.temN && Number(n) > 0 ? Number(n) : null, x, y, ordem };
}

// ---- Jogadores e tokens de personagem (07/11) ----------------------
// Sem login: cada navegador diz quem é (nome do jogador, salvo no
// localStorage). Os jogadores ficam registrados como objetos "jogador" da
// mesa — { id: "jogador:<slug>", nome, fichas: [ids de ficha] } — e o
// Mestre atribui fichas a eles.
export function slugJogador(nome) {
  return String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function idDoJogador(nome) {
  const s = slugJogador(nome);
  return s ? `jogador:${s}` : null;
}
export function jogadoresDaMesa(objetos) {
  return (objetos || []).filter((o) => o.tipo === "jogador").sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
}
export function fichasDoJogador(objetos, nome) {
  const id = idDoJogador(nome);
  return (objetos || []).find((o) => o.id === id)?.fichas || [];
}

// Aba Jogadores do Mestre (07/11): tokens de cada jogador, renomear e
// excluir. Funções puras que devolvem o que salvar/apagar.
export function tokensDoJogador(objetos, nome) {
  const s = slugJogador(nome);
  return (objetos || []).filter((o) => o.tipo === "imagem" && o.dono && slugJogador(o.dono) === s);
}

// Renomear muda o id (vem do nome): cria o registro novo com as mesmas
// fichas, apaga o antigo e passa os tokens dele pro nome novo. null se o
// nome for vazio ou já for de outro jogador.
export function renomearJogador(objetos, jogador, novoNome) {
  const nome = String(novoNome || "").trim().slice(0, 40);
  const idNovo = idDoJogador(nome);
  if (!idNovo || !jogador) return null;
  if (idNovo !== jogador.id && (objetos || []).some((o) => o.id === idNovo)) return null;
  const salvar = [{ ...jogador, id: idNovo, nome }, ...tokensDoJogador(objetos, jogador.nome).map((t) => ({ ...t, dono: nome }))];
  return { salvar, apagar: idNovo === jogador.id ? [] : [jogador.id] };
}

// Excluir: apaga o registro; com `comTokens`, também os tokens que ele
// colocou na mesa.
export function idsParaExcluirJogador(objetos, jogador, { comTokens = false } = {}) {
  if (!jogador) return [];
  return [jogador.id, ...(comTokens ? tokensDoJogador(objetos, jogador.nome).map((t) => t.id) : [])];
}

// Token de personagem: imagem na camada (padrão Jogadores) ligada a uma
// ficha (fichaId) ou NPC (npcId), ou avatar de um jogador (só dono).
// `dono` = nome do jogador que colocou (ele pode mover).
export function tokenDePersonagem({ id, ficha, npc, avatarUrl, dono = null, x, y, tamanho, camada = "token", ordem = 0, resolverImagem = (u) => u }) {
  const base = { id, tipo: "imagem", camada, ordem, x, y, w: tamanho, h: tamanho, dono: dono || null, redondo: true };
  if (ficha) return { ...base, fichaId: ficha.id, nome: ficha.name, url: ficha.imageUrl ? resolverImagem(ficha.imageUrl) : null };
  if (npc) return { ...base, npcId: npc.id, nome: npc.nome, url: npc.img ? resolverImagem(npc.img) : null };
  return { ...base, nome: dono || "Avatar", url: avatarUrl || null };
}

// Quem pode mover uma imagem: o Mestre, só as da camada ativa; o jogador,
// só tokens da camada Jogadores que ele colocou (dono) ou de fichas
// atribuídas a ele.
export function podeMoverImagem(o, { gm, camadaAtiva, eu, minhas = [] }) {
  if (gm) return camadaDaImagem(o) === camadaAtiva;
  if (camadaDaImagem(o) !== "token") return false;
  if (eu && o.dono && slugJogador(o.dono) === slugJogador(eu)) return true;
  // 14/12: companheiro animal anda com quem tem a ficha do dono.
  return (!!o.fichaId && (minhas || []).includes(o.fichaId)) || (!!o.companheiroDe && (minhas || []).includes(o.companheiroDe));
}

// 14/12: token de um companheiro (Mestre das Feras) ao lado do token do
// dono neste plano (à direita), ou no centro da tela se o dono não estiver
// no mapa. Se o companheiro já tem token aqui, ele é trazido para o lado.
// comp = { id, fichaId, nome, url, lado } (lado em quadrados).
export function tokenDeCompanheiro(comp, { objetosCena = [], tamanhoGrade = GRADE_PADRAO, centro = [0, 0], id, ordem = 0, dono = null } = {}) {
  const t = tamanhoGrade;
  const lado = t * (Number(comp.lado) || 1);
  const doDono = objetosCena.find((o) => o.tipo === "imagem" && o.fichaId === comp.fichaId);
  const ja = objetosCena.find((o) => o.tipo === "imagem" && o.companheiroId === comp.id);
  const x = doDono ? (Number(doDono.x) || 0) + (Number(doDono.w) || t) : encaixarNaGrade(centro[0] - lado / 2, t);
  const y = doDono ? (Number(doDono.y) || 0) + (Number(doDono.h) || t) - lado : encaixarNaGrade(centro[1] - lado / 2, t);
  if (ja) return { ...ja, x, y };
  return { id, tipo: "imagem", camada: doDono?.camada || "token", ordem, x, y, w: lado, h: lado, redondo: true, dono: dono || null,
    nome: comp.nome, url: comp.url || null, companheiroId: comp.id, companheiroDe: comp.fichaId };
}

// Rolar da ficha (08/11): dados = grau do Atributo + grau da Proficiência
// (+ extra), igual ao painel Teste da ficha. `efetivo` é a ficha com os
// bônus já aplicados (racasCatalogo.js:comGrausEfetivos). Mínimo 1 dado.
export function dadosDaFicha(efetivo, atributo, proficiencia, extra = 0) {
  const a = grauNumero(efetivo?.atributosGerais?.[atributo]);
  const p = grauNumero(efetivo?.proficiencias?.[proficiencia]);
  return { atributo: a, proficiencia: p, total: Math.max(1, a + p + (Number(extra) || 0)) };
}

// Lembrar por ficha (09/11): a última combinação Atributo + Proficiência
// (e extras) de cada ficha, guardada no aparelho. Chaves inválidas caem no
// padrão.
export const ESCOLHA_FICHA_PADRAO = { atributo: "destreza", proficiencia: "combateCorpoACorpo", extra: 0 };
export function escolhaDaFicha(mapa, fichaId, { atributos = null, proficiencias = null } = {}) {
  const salva = (mapa && typeof mapa === "object" && fichaId != null ? mapa[fichaId] : null) || {};
  const ok = (lista, v) => typeof v === "string" && (!lista || lista.includes(v));
  const extra = Math.max(0, Math.min(10, Math.round(Number(salva.extra) || 0)));
  return {
    atributo: ok(atributos, salva.atributo) ? salva.atributo : ESCOLHA_FICHA_PADRAO.atributo,
    proficiencia: ok(proficiencias, salva.proficiencia) ? salva.proficiencia : ESCOLHA_FICHA_PADRAO.proficiencia,
    extra,
  };
}
export function guardarEscolhaDaFicha(mapa, fichaId, escolha) {
  const base = mapa && typeof mapa === "object" ? mapa : {};
  if (fichaId == null) return base;
  return { ...base, [fichaId]: { atributo: escolha.atributo, proficiencia: escolha.proficiencia, extra: Number(escolha.extra) || 0 } };
}

export function camadasDeNevoa(objetos) {
  return (objetos || []).filter((o) => o.tipo === "nevoa" || o.tipo === "revelado").sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
}

// `jogador` (07/11): nome do jogador que mandou (vazio pro Mestre) — pra
// saber quem pode ver o sussurro que ele mandou e pra quem responder.
function autorResumido(autor, jogador) {
  const a = autor || AUTOR_MESTRE;
  return { id: a.id, nome: a.nome, img: a.img || null, tipo: a.tipo || "ficha", ...(jogador ? { jogador } : {}) };
}

// Sussurro (08/11): `para` — null (todos), "mestre" ou "jogador:<slug>".
// 07/12: `tipo` também pode ser "emote", "ooc" ou "desc" (comandos /em,
// /ooc e /desc) e `rolagem` leva as rolagens [[ ]] do texto ({ inline }).
export const TIPOS_DE_FALA = ["fala", "emote", "ooc", "desc"];
export function mensagemDeFala(autor, texto, { gm = false, agora = new Date(), para = null, jogador = null, tipo = "fala", rolagem = null } = {}) {
  const t = String(texto || "").trim();
  if (!t) return null;
  return { id: novoId(""), criado_em: agora.toISOString(), tipo: TIPOS_DE_FALA.includes(tipo) ? tipo : "fala", autor: autorResumido(autor, jogador), texto: /data:image\//.test(t) ? t : t.slice(0, 2000), rolagem, gm: !!gm, para: para || null };
}

export function mensagemDeRolagem(autor, rolagem, { rotulo = "", gm = false, agora = new Date(), para = null, jogador = null, cor = null } = {}) {
  const c = corDeDadoValida(cor);
  const rol = c && rolagem && typeof rolagem === "object" && !rolagem.cor ? { ...rolagem, cor: c } : rolagem;
  return { id: novoId(""), criado_em: agora.toISOString(), tipo: "rolagem", autor: autorResumido(autor, jogador), texto: String(rotulo || "").slice(0, 200), rolagem: rol, gm: !!gm, para: para || null };
}

// 09/12: cor do dado de cada um (fica no navegador; vai junto na rolagem,
// então todos veem os dados na cor de quem rolou).
export const CHAVE_COR_DADO = "mesa-cor-dado";
export const CORES_DE_DADO = [
  { nome: "Marfim", cor: "#f4ecd8" }, { nome: "Ônix", cor: "#26221f" }, { nome: "Rubi", cor: "#b3261e" },
  { nome: "Âmbar", cor: "#d08a1c" }, { nome: "Ouro", cor: "#c9a227" }, { nome: "Esmeralda", cor: "#2f8a57" },
  { nome: "Turquesa", cor: "#1f8f8a" }, { nome: "Safira", cor: "#2554a8" }, { nome: "Ametista", cor: "#6f3fa8" },
  { nome: "Rosa", cor: "#c2457a" }, { nome: "Osso", cor: "#cfc6b4" }, { nome: "Sangue", cor: "#6b0f14" },
];
export function corDeDadoValida(cor) {
  const c = String(cor || "").trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(c) ? c : null;
}
export function lerCorDoDado(storage = globalThis.localStorage) {
  try { return corDeDadoValida(storage?.getItem(CHAVE_COR_DADO)); } catch (e) { return null; }
}
export function salvarCorDoDado(cor, storage = globalThis.localStorage) {
  const c = corDeDadoValida(cor);
  try { if (c) storage?.setItem(CHAVE_COR_DADO, c); else storage?.removeItem(CHAVE_COR_DADO); } catch (e) { /* sem storage: vale só nesta aba */ }
  return c;
}
// Texto legível sobre a cor do dado (claro sobre escuro e vice-versa).
export function corDoTextoNoDado(cor) {
  const c = corDeDadoValida(cor);
  if (!c) return "#ffffff";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? "#231c14" : "#ffffff";
}

// Quem vê uma mensagem: sem `para`, todo mundo. Sussurro: o Mestre vê
// todos (pra acompanhar a mesa); o jogador vê os que mandou e os que são
// pra ele. Atenção: é só na tela — o banco não esconde (sem login).
export function mensagemVisivel(m, { gm = false, eu = "" } = {}) {
  if (!m?.para) return true;
  if (gm) return true;
  const meu = slugJogador(eu);
  if (!meu) return false;
  if (m.autor?.jogador && slugJogador(m.autor.jogador) === meu) return true;
  return m.para === `jogador:${meu}`;
}

// Opções do "Para:" — Todos, Mestre (jogador) e cada jogador (menos eu).
export function destinosDeSussurro(jogadores, { gm = false, eu = "" } = {}) {
  const meu = slugJogador(eu);
  const lista = [{ id: "", nome: "Todos" }];
  // Pro Mestre, "mestre" é "só eu": nota ou rolagem secreta.
  lista.push(gm ? { id: "mestre", nome: "Só eu (secreto)" } : { id: "mestre", nome: "Mestre (sussurro)" });
  for (const j of jogadores || []) {
    if (slugJogador(j.nome) !== meu) lista.push({ id: j.id, nome: `${j.nome} (sussurro)` });
  }
  return lista;
}

// "/w Nome mensagem" ou "/w mestre mensagem" -> { para, texto } (o nome
// mais longo que bate ganha, pra nomes com espaço). null se não for /w ou
// se o nome não existir.
export function parseSussurro(texto, jogadores) {
  const m = /^\/(?:w|s|sussurro)\s+(.+)$/i.exec(String(texto || "").trim());
  if (!m) return null;
  const resto = m[1];
  const baixo = resto.toLowerCase();
  const candidatos = [{ id: "mestre", nome: "mestre" }, { id: "mestre", nome: "gm" }, ...(jogadores || []).map((j) => ({ id: j.id, nome: j.nome }))]
    .sort((a, b) => b.nome.length - a.nome.length);
  for (const c of candidatos) {
    const n = c.nome.toLowerCase();
    if (baixo.startsWith(n) && (baixo.length === n.length || /\s/.test(baixo[n.length]))) {
      return { para: c.id, texto: resto.slice(n.length).trim() };
    }
  }
  return null;
}

export function rotuloDoDestino(para, jogadores) {
  if (!para) return "";
  if (para === "mestre") return "Mestre";
  return (jogadores || []).find((j) => j.id === para)?.nome || para.replace(/^jogador:/, "");
}

// Junta uma mensagem (Realtime ou envio local) na lista: sem duplicar pelo
// id, em ordem de criação, guardando só as últimas MAX_MENSAGENS.
export function juntarMensagem(lista, msg) {
  if (!msg?.id) return lista;
  if ((lista || []).some((m) => m.id === msg.id)) return lista;
  const nova = [...(lista || []), msg].sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)));
  return nova.length > MAX_MENSAGENS ? nova.slice(-MAX_MENSAGENS) : nova;
}

// Objetos do tabuleiro: { id, tipo: "imagem" | "traco" | "config", ordem, ... }.
// imagem: { url, x, y, w, h, camada: "mapa" | "token" | "gm" }
// traco:  { pontos: [[x, y], ...], cor, largura }
// config: id "config" — { grade: boolean, tamanhoGrade: number }
export function juntarObjeto(lista, obj) {
  if (!obj?.id) return lista;
  const sem = (lista || []).filter((o) => o.id !== obj.id);
  return [...sem, obj].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
}

export function tirarObjeto(lista, id) {
  return (lista || []).some((o) => o.id === id) ? lista.filter((o) => o.id !== id) : lista;
}

export const METROS_POR_QUADRADO_PADRAO = 1.5;
// 02/12 (Pedro): o Mestre muda o tamanho da mesa, por cena. Em unidades do
// mundo (as mesmas de x/y dos objetos); o editor mostra em quadrados.
export const MESA_TAMANHO_MIN = 500;
export const MESA_TAMANHO_MAX = 12000;
function tamanhoDaMesa(v, padrao) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(MESA_TAMANHO_MAX, Math.max(MESA_TAMANHO_MIN, Math.round(n))) : padrao;
}
export function configDaMesa(objetos) {
  const c = (objetos || []).find((o) => o.id === "config" || o.tipo === "config") || {};
  const metros = Number(c.metrosPorQuadrado);
  return {
    grade: c.grade !== false,
    tamanhoGrade: Number(c.tamanhoGrade) > 10 ? Number(c.tamanhoGrade) : GRADE_PADRAO,
    metrosPorQuadrado: metros > 0 ? metros : METROS_POR_QUADRADO_PADRAO,
    largura: tamanhoDaMesa(c.largura, MESA_LARGURA),
    altura: tamanhoDaMesa(c.altura, MESA_ALTURA),
  };
}
// Quadrados -> tamanho salvo (largura/altura), com os limites acima.
export function tamanhoEmQuadrados(quadrados, tamanhoGrade) {
  return tamanhoDaMesa(Number(quadrados) * (tamanhoGrade || GRADE_PADRAO), MESA_LARGURA);
}

// Encaixa uma posição na grade (canto do quadrado).
export function encaixarNaGrade(valor, tamanho) {
  if (!tamanho) return valor;
  return Math.round(valor / tamanho) * tamanho;
}

// Ramer–Douglas–Peucker pra não guardar centenas de pontos por traço.
export function simplificarPontos(pontos, tolerancia = 1.5) {
  const pts = (pontos || []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (pts.length <= 2) return pts;
  const manter = new Array(pts.length).fill(false);
  manter[0] = true;
  manter[pts.length - 1] = true;
  const pilha = [[0, pts.length - 1]];
  while (pilha.length) {
    const [ini, fim] = pilha.pop();
    const [x1, y1] = pts[ini];
    const [x2, y2] = pts[fim];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const comprimento = Math.hypot(dx, dy) || 1;
    let maior = -1;
    let idx = -1;
    for (let i = ini + 1; i < fim; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / comprimento;
      if (d > maior) { maior = d; idx = i; }
    }
    if (maior > tolerancia && idx > 0) {
      manter[idx] = true;
      pilha.push([ini, idx], [idx, fim]);
    }
  }
  return pts.filter((_, i) => manter[i]).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}

export function caminhoDoTraco(pontos) {
  const pts = pontos || [];
  if (!pts.length) return "";
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]} l0.1,0`;
  return pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
}

// Linha do banco -> objeto do app (e vice-versa). As tabelas guardam o
// objeto inteiro em `data` (jsonb).
export function linhaParaObjeto(linha) {
  if (!linha?.id) return null;
  return { ...(linha.data || {}), id: linha.id, tipo: linha.tipo || linha.data?.tipo, ordem: linha.ordem ?? linha.data?.ordem ?? 0 };
}

export function linhaParaMensagem(linha) {
  if (!linha?.id) return null;
  return { id: linha.id, criado_em: linha.criado_em, tipo: linha.tipo, autor: linha.autor, texto: linha.texto || "", rolagem: linha.rolagem || null, gm: !!linha.gm, para: linha.para || null };
}

// ---------------------------------------------------------------------
// 2. Conexão (Supabase ou local)
// ---------------------------------------------------------------------

export const TABELA_MENSAGENS = "point_mesa_mensagens";
export const TABELA_OBJETOS = "point_mesa_objetos";
// 07/12: cada site tem a sua mesa (tabelas, cache local e canal próprios) —
// o Dance of the Dead não vê nada da mesa do Point e vice-versa.
export const ESPACO_POINT = { tabelaMensagens: TABELA_MENSAGENS, tabelaObjetos: TABELA_OBJETOS, chaveLocalMensagens: "point-mesa-mensagens", chaveLocalObjetos: "point-mesa-objetos", canal: "point-mesa" };
export const ESPACO_DOD = { tabelaMensagens: "dod_mesa_mensagens", tabelaObjetos: "dod_mesa_objetos", chaveLocalMensagens: "dod-mesa-mensagens", chaveLocalObjetos: "dod-mesa-objetos", canal: "dod-mesa" };

function lerLocal(chave) {
  try { return JSON.parse(localStorage.getItem(chave) || "[]"); } catch (e) { return []; }
}
function gravarLocal(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* cheio ou bloqueado: segue só na memória */ }
}

// Devolve { modo, carregar, enviarMensagem, limparMensagens, salvarObjeto,
// apagarObjeto, assinar }. `assinar({ aoMensagem, aoApagarMensagens,
// aoObjeto, aoApagarObjeto, aoStatus })` devolve a função que cancela.
export function criarConexaoMesa(supabase, espaco = ESPACO_POINT) {
  if (supabase) return conexaoSupabase(supabase, espaco);
  return conexaoLocal(espaco);
}

function conexaoSupabase(supabase, espaco) {
  const TABELA_MENSAGENS = espaco.tabelaMensagens;
  const TABELA_OBJETOS = espaco.tabelaObjetos;
  let canalAtual = null;
  return {
    modo: "online",
    async carregar() {
      const [m, o] = await Promise.all([
        supabase.from(TABELA_MENSAGENS).select("*").order("criado_em", { ascending: false }).limit(MAX_MENSAGENS),
        supabase.from(TABELA_OBJETOS).select("*").order("ordem", { ascending: true }),
      ]);
      if (m.error || o.error) throw (m.error || o.error);
      return {
        mensagens: (m.data || []).map(linhaParaMensagem).filter(Boolean).reverse(),
        objetos: (o.data || []).map(linhaParaObjeto).filter(Boolean),
      };
    },
    async enviarMensagem(msg) {
      const { error } = await supabase.from(TABELA_MENSAGENS).insert({
        id: msg.id, criado_em: msg.criado_em, tipo: msg.tipo, autor: msg.autor, texto: msg.texto, rolagem: msg.rolagem, gm: msg.gm,
        ...(msg.para ? { para: msg.para } : {}),
      });
      if (error) throw error;
    },
    async limparMensagens() {
      const { error } = await supabase.from(TABELA_MENSAGENS).delete().gte("criado_em", "1970-01-01");
      if (error) throw error;
    },
    // 17/12: apagar uma mensagem só.
    async apagarMensagem(id) {
      const { error } = await supabase.from(TABELA_MENSAGENS).delete().eq("id", id);
      if (error) throw error;
    },
    async salvarObjeto(obj) {
      const { id, tipo, ordem, ...resto } = obj;
      const { error } = await supabase.from(TABELA_OBJETOS).upsert({ id, tipo, ordem: ordem ?? 0, data: { ...resto, tipo } });
      if (error) throw error;
    },
    // 15/12: vários objetos de uma vez (ex.: montar os mapas da mansão).
    async salvarObjetos(lista) {
      for (let i = 0; i < lista.length; i += 100) {
        const linhas = lista.slice(i, i + 100).map(({ id, tipo, ordem, ...resto }) => ({ id, tipo, ordem: ordem ?? 0, data: { ...resto, tipo } }));
        const { error } = await supabase.from(TABELA_OBJETOS).upsert(linhas);
        if (error) throw error;
      }
    },
    async apagarObjeto(id) {
      const { error } = await supabase.from(TABELA_OBJETOS).delete().eq("id", id);
      if (error) throw error;
    },
    // 07/12: ping (efêmero, não vai pro banco) pelo broadcast do Realtime.
    async enviarPing(ping) {
      if (canalAtual) await canalAtual.send({ type: "broadcast", event: "ping", payload: ping });
    },
    // 22/12: efeito animado que passa (explosão, projétil) — efêmero, como o ping.
    async enviarEfeito(ef) {
      if (canalAtual) await canalAtual.send({ type: "broadcast", event: "efeito", payload: ef });
    },
    // 09/12: Ctrl + clique mostra uma imagem a todos (efêmero, como o ping).
    async enviarMostrar(m) {
      if (canalAtual) await canalAtual.send({ type: "broadcast", event: "mostrar", payload: m });
    },
    assinar({ aoMensagem, aoApagarMensagem, aoObjeto, aoApagarObjeto, aoStatus, aoReconectar, aoPing, aoMostrar, aoEfeito }) {
      const canal = supabase
        .channel(espaco.canal, { config: { broadcast: { self: false } } })
        .on("broadcast", { event: "ping" }, ({ payload }) => { if (payload) aoPing?.(payload); })
        .on("broadcast", { event: "efeito" }, ({ payload }) => { if (payload) aoEfeito?.(payload); })
        .on("broadcast", { event: "mostrar" }, ({ payload }) => { const m = normalizarMostrar(payload); if (m) aoMostrar?.(m); })
        .on("postgres_changes", { event: "*", schema: "public", table: TABELA_MENSAGENS }, (payload) => {
          if (payload.eventType === "DELETE") { if (payload.old?.id) aoApagarMensagem?.(payload.old.id); }
          else { const msg = linhaParaMensagem(payload.new); if (msg) aoMensagem?.(msg); }
        })
        .on("postgres_changes", { event: "*", schema: "public", table: TABELA_OBJETOS }, (payload) => {
          if (payload.eventType === "DELETE") { if (payload.old?.id) aoApagarObjeto?.(payload.old.id); }
          else { const obj = linhaParaObjeto(payload.new); if (obj) aoObjeto?.(obj); }
        })
        .subscribe((status) => {
          aoStatus?.(status);
          if (status === "SUBSCRIBED") aoReconectar?.();
        });
      canalAtual = canal;
      return () => { if (canalAtual === canal) canalAtual = null; supabase.removeChannel(canal); };
    },
  };
}

// Imagem mostrada a todos (09/12): { id, url, nome, autor }. Só aceita
// imagem http(s), data: de imagem ou blob: — nada de javascript: etc.
export function normalizarMostrar(m) {
  if (!m || typeof m !== "object") return null;
  const url = String(m.url || "");
  if (!/^(https?:\/\/|data:image\/|blob:)/i.test(url) || url.length > 3000000) return null;
  const texto = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
  const c = m.cartao && typeof m.cartao === "object" ? { nome: texto(m.cartao.nome, 80), linha: texto(m.cartao.linha, 160), descricao: texto(m.cartao.descricao, 400) } : null;
  return {
    id: String(m.id || "").slice(0, 40) || `m-${Date.now()}`, url, nome: String(m.nome || "").slice(0, 80), autor: String(m.autor || "").slice(0, 40),
    ...(c && (c.linha || c.descricao) ? { cartao: c } : {}),
    ...(m.origem === "colada" ? { origem: "colada" } : {}),
  };
}

// Cartão público da ficha (09/12) para o "mostrar a todos": só o que os
// jogadores já veem. Point: ficha visível aos jogadores (raça, epíteto e
// traços marcantes). DoD: legado, classe, trilha e a Apresentação.
export function resumirDescricao(texto, max = 280) {
  const t = String(texto || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max);
  const fim = Math.max(corte.lastIndexOf(". "), corte.lastIndexOf(" "));
  return `${corte.slice(0, fim > max * 0.6 ? fim + (corte[fim] === "." ? 1 : 0) : max).trim()}…`;
}
export function cartaoPublicoPoint(p) {
  if (!p || !p.visivelJogador) return null;
  const linha = [p.race, p.epithet].filter((x) => x && x !== "—").join(" · ");
  const descricao = resumirDescricao(p.traits);
  return linha || descricao ? { nome: p.name || "", linha, descricao } : null;
}

function conexaoLocal(espaco) {
  const CHAVE_LOCAL_MENSAGENS = espaco.chaveLocalMensagens;
  const CHAVE_LOCAL_OBJETOS = espaco.chaveLocalObjetos;
  const temCanal = typeof BroadcastChannel !== "undefined";
  // Canal aberto só pelo tempo de mandar o aviso (um canal aberto à toa
  // segura o processo do Node nos testes); quem ouve abre o seu em assinar.
  const avisar = (evento) => {
    if (!temCanal) return;
    try { const c = new BroadcastChannel(espaco.canal); c.postMessage(evento); c.close(); } catch (e) { /* ignora */ }
  };
  return {
    modo: "local",
    async carregar() {
      return { mensagens: lerLocal(CHAVE_LOCAL_MENSAGENS), objetos: lerLocal(CHAVE_LOCAL_OBJETOS) };
    },
    async enviarMensagem(msg) {
      gravarLocal(CHAVE_LOCAL_MENSAGENS, juntarMensagem(lerLocal(CHAVE_LOCAL_MENSAGENS), msg));
      avisar({ tipo: "mensagem", msg });
    },
    async limparMensagens() {
      const ids = lerLocal(CHAVE_LOCAL_MENSAGENS).map((m) => m.id);
      gravarLocal(CHAVE_LOCAL_MENSAGENS, []);
      ids.forEach((id) => avisar({ tipo: "apagarMensagem", id }));
    },
    async apagarMensagem(id) {
      gravarLocal(CHAVE_LOCAL_MENSAGENS, lerLocal(CHAVE_LOCAL_MENSAGENS).filter((m) => m.id !== id));
      avisar({ tipo: "apagarMensagem", id });
    },
    async salvarObjeto(obj) {
      gravarLocal(CHAVE_LOCAL_OBJETOS, juntarObjeto(lerLocal(CHAVE_LOCAL_OBJETOS), obj));
      avisar({ tipo: "objeto", obj });
    },
    async salvarObjetos(lista) {
      gravarLocal(CHAVE_LOCAL_OBJETOS, lista.reduce((l, o) => juntarObjeto(l, o), lerLocal(CHAVE_LOCAL_OBJETOS)));
      lista.forEach((obj) => avisar({ tipo: "objeto", obj }));
    },
    async apagarObjeto(id) {
      gravarLocal(CHAVE_LOCAL_OBJETOS, tirarObjeto(lerLocal(CHAVE_LOCAL_OBJETOS), id));
      avisar({ tipo: "apagarObjeto", id });
    },
    async enviarPing(ping) { avisar({ tipo: "ping", ping }); },
    async enviarEfeito(ef) { avisar({ tipo: "efeito", ef }); },
    async enviarMostrar(m) { avisar({ tipo: "mostrar", m }); },
    assinar({ aoMensagem, aoApagarMensagem, aoObjeto, aoApagarObjeto, aoStatus, aoPing, aoMostrar, aoEfeito }) {
      aoStatus?.("LOCAL");
      if (!temCanal) return () => {};
      const canal = new BroadcastChannel(espaco.canal);
      const ouvir = (e) => {
        const ev = e.data || {};
        if (ev.tipo === "mensagem") aoMensagem?.(ev.msg);
        else if (ev.tipo === "apagarMensagem") aoApagarMensagem?.(ev.id);
        else if (ev.tipo === "objeto") aoObjeto?.(ev.obj);
        else if (ev.tipo === "apagarObjeto") aoApagarObjeto?.(ev.id);
        else if (ev.tipo === "ping") aoPing?.(ev.ping);
        else if (ev.tipo === "efeito") aoEfeito?.(ev.ef);
        else if (ev.tipo === "mostrar") { const m = normalizarMostrar(ev.m); if (m) aoMostrar?.(m); }
      };
      canal.addEventListener("message", ouvir);
      return () => { canal.removeEventListener("message", ouvir); canal.close(); };
    },
  };
}

// ---- Planos (09/11): abas da Mesa ----------------------------------
// Cada plano é um tabuleiro próprio (mapa, tokens, desenhos, névoa e grade).
// O plano "principal" sempre existe; objetos antigos sem `cena` são dele.
// Plano: { id: "cena:<chave>", tipo: "cena", nome, ordem }.
// Onde estão os jogadores: { id: "estado", tipo: "estado", cenaJogadores }
// (plano de todos) e, por jogador, `cena` no objeto "jogador" (exceção).
export const CENA_PRINCIPAL = "principal";
// 07/12: "texto" (ferramenta de texto) e "area" (área de efeito) também
// são do plano.
export const TIPOS_DO_TABULEIRO = ["imagem", "traco", "nevoa", "revelado", "config", "descritor", "texto", "area", "parede", "explorado", "efeito"];
export function cenaDoObjeto(o) {
  return o?.cena || CENA_PRINCIPAL;
}
export function idDaCena(chave) {
  return `cena:${chave}`;
}
export function cenasDaMesa(objetos) {
  const salvas = (objetos || []).filter((o) => o.tipo === "cena" && typeof o.id === "string" && o.id.startsWith("cena:"));
  const chave = (o) => o.id.slice(5);
  const principal = salvas.find((o) => chave(o) === CENA_PRINCIPAL);
  const outras = salvas.filter((o) => chave(o) !== CENA_PRINCIPAL)
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  return [
    { id: CENA_PRINCIPAL, nome: principal?.nome || "Principal", principal: true },
    ...outras.map((o) => ({ id: chave(o), nome: o.nome || "Plano", ordem: o.ordem ?? 0, oculto: !!o.oculto })),
  ];
}
// Só os objetos do tabuleiro deste plano (o resto — jogadores, planos,
// estado — passa direto).
export function objetosDaCena(objetos, cena) {
  return (objetos || []).filter((o) => !TIPOS_DO_TABULEIRO.includes(o.tipo) || cenaDoObjeto(o) === cena);
}
export function idDaConfig(cena) {
  return !cena || cena === CENA_PRINCIPAL ? "config" : `config:${cena}`;
}
// Objeto novo do tabuleiro ganha o plano em que foi criado.
export function comCena(obj, cena) {
  if (!obj || !TIPOS_DO_TABULEIRO.includes(obj.tipo) || obj.cena) return obj;
  return cena && cena !== CENA_PRINCIPAL ? { ...obj, cena } : obj;
}
export function estadoDaMesa(objetos) {
  return (objetos || []).find((o) => o.id === "estado") || { id: "estado", tipo: "estado", ordem: -9998 };
}
// Plano em que um jogador está: o dele (se o Mestre separou), senão o de
// todos, senão o principal. Plano apagado cai no principal.
export function cenaDoJogador(objetos, nome) {
  // Plano oculto (09/11) não recebe jogador: quem estava lá volta.
  const existe = new Set(cenasDaMesa(objetos).filter((c) => !c.oculto).map((c) => c.id));
  const id = idDoJogador(nome);
  const proprio = (objetos || []).find((o) => o.id === id)?.cena;
  if (proprio && existe.has(proprio)) return proprio;
  const geral = estadoDaMesa(objetos).cenaJogadores;
  return geral && existe.has(geral) ? geral : CENA_PRINCIPAL;
}
export function jogadoresNaCena(objetos, cena) {
  return jogadoresDaMesa(objetos).filter((j) => cenaDoJogador(objetos, j.nome) === cena);
}
// Mover um jogador: se for pro plano de todos, tira a exceção.
export function moverJogadorDeCena(objetos, jogador, cena) {
  const geral = cenaDoJogador([...(objetos || []).filter((o) => o.tipo !== "jogador")], "");
  const { cena: _velha, ...resto } = jogador;
  return cena === geral ? resto : { ...resto, cena };
}
// Levar todos: muda o plano de todos e tira as exceções. Devolve o que
// salvar.
export function levarTodosParaCena(objetos, cena) {
  const estado = { ...estadoDaMesa(objetos), cenaJogadores: cena };
  const jogadores = jogadoresDaMesa(objetos).filter((j) => j.cena).map(({ cena: _c, ...resto }) => resto);
  return [estado, ...jogadores];
}
// Apagar um plano: ids de tudo que é dele (objetos + o próprio plano) e
// os jogadores/estado que precisam voltar pro principal.
export function apagarCena(objetos, cena) {
  if (!cena || cena === CENA_PRINCIPAL) return { apagar: [], salvar: [] };
  const apagar = [
    ...(objetos || []).filter((o) => TIPOS_DO_TABULEIRO.includes(o.tipo) && cenaDoObjeto(o) === cena).map((o) => o.id),
    idDaCena(cena),
    ...(objetos || []).filter((o) => o.id === `camera:${cena}`).map((o) => o.id),
  ];
  const salvar = [];
  const estado = estadoDaMesa(objetos);
  if (estado.cenaJogadores === cena) salvar.push({ ...estado, cenaJogadores: CENA_PRINCIPAL });
  jogadoresDaMesa(objetos).filter((j) => j.cena === cena).forEach(({ cena: _c, ...resto }) => salvar.push(resto));
  return { apagar, salvar };
}

// ---- Planos: reordenar, duplicar, esconder, câmera (09/11) --------
// Reordenar: tira `deId` e põe na posição de `paraId`. O Principal fica
// sempre primeiro. Devolve os objetos de plano que mudaram de ordem.
export function reordenarCenas(objetos, deId, paraId) {
  const cenas = cenasDaMesa(objetos).filter((c) => !c.principal);
  const de = cenas.findIndex((c) => c.id === deId);
  const para = cenas.findIndex((c) => c.id === paraId);
  if (de < 0 || para < 0 || de === para) return [];
  const lista = [...cenas];
  const [movida] = lista.splice(de, 1);
  lista.splice(para, 0, movida);
  return lista
    .map((c, i) => ({ c, ordem: i + 1 }))
    .filter(({ c, ordem }) => c.ordem !== ordem)
    .map(({ c, ordem }) => ({ ...(objetos || []).find((o) => o.id === idDaCena(c.id)), ordem }));
}
// Duplicar: plano novo logo depois do original, com cópia de tudo o que é
// do tabuleiro (ids novos). Devolve { chave, salvar }.
export function duplicarCena(objetos, cena, gerarId = novoId) {
  const origem = cenasDaMesa(objetos).find((c) => c.id === cena);
  if (!origem) return { chave: null, salvar: [] };
  const chave = gerarId("c");
  const plano = { id: idDaCena(chave), tipo: "cena", nome: `${origem.nome} (cópia)`.slice(0, 40), ordem: (origem.ordem ?? 0) + 0.5, oculto: !!origem.oculto };
  const copias = (objetos || [])
    .filter((o) => TIPOS_DO_TABULEIRO.includes(o.tipo) && cenaDoObjeto(o) === cena && o.tipo !== "explorado")
    .map((o) => ({ ...o, id: o.tipo === "config" ? idDaConfig(chave) : gerarId(o.id.split("-")[0] || "i"), cena: chave }));
  return { chave, salvar: [plano, ...copias] };
}
// Câmera (09/11): o Mestre "puxa" a visão dos jogadores daquele plano —
// guarda o centro e o zoom; cada tela ajusta ao próprio tamanho.
export function idDaCamera(cena) {
  return `camera:${cena || CENA_PRINCIPAL}`;
}
export function cameraDaCena(objetos, cena) {
  return (objetos || []).find((o) => o.id === idDaCamera(cena)) || null;
}
export function camParaTela(camera, tamanho) {
  if (!camera || !tamanho?.w) return null;
  const zoom = Math.min(3, Math.max(0.15, Number(camera.zoom) || 1));
  const [cx, cy] = camera.centro || [0, 0];
  return { zoom, x: cx - tamanho.w / 2 / zoom, y: cy - tamanho.h / 2 / zoom };
}

// ---- Régua (09/11) ---------------------------------------------------
// Distância em linha reta, em quadrados (1 casa decimal) e metros
// (1 quadrado = config.metrosPorQuadrado, padrão 1,5 m). Com grade, as
// pontas encaixam no centro do quadrado.
export function centroDoQuadrado([x, y], tamanho) {
  if (!tamanho) return [x, y];
  return [Math.floor(x / tamanho) * tamanho + tamanho / 2, Math.floor(y / tamanho) * tamanho + tamanho / 2];
}
export function medirDistancia(a, b, { tamanhoGrade, metrosPorQuadrado = METROS_POR_QUADRADO_PADRAO } = {}) {
  const px = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const quadrados = Math.round((px / (tamanhoGrade || GRADE_PADRAO)) * 10) / 10;
  const metros = Math.round(quadrados * metrosPorQuadrado * 10) / 10;
  return { quadrados, metros };
}
export function textoDistancia({ quadrados, metros }) {
  const n = (v) => String(v).replace(".", ",");
  return `${n(quadrados)} ${quadrados === 1 ? "quadrado" : "quadrados"} · ${n(metros)} m`;
}

// ---- Ordem de turno / iniciativa (09/11) -----------------------------
// Regra (Pedro, 09/11): ficha rola sucessos (6+) de Atributo + Proficiência
// que o Mestre escolhe na hora (padrão Destreza + Percepção); Veloz soma +1
// no resultado; empate: maior Destreza, depois ficha (PC) antes de NPC/nome
// livre. NPC e nome livre: o Mestre digita o valor. Um objeto por plano:
// { id: "iniciativa:<plano>", tipo: "iniciativa", entradas: [{ id, nome,
//   img, valor, tokenId, fichaId, veloz, desempate }], vez, rodada }.
export function idDaIniciativa(cena) {
  return `iniciativa:${cena || CENA_PRINCIPAL}`;
}
export function iniciativaDaCena(objetos, cena) {
  const o = (objetos || []).find((x) => x.id === idDaIniciativa(cena));
  return o || { id: idDaIniciativa(cena), tipo: "iniciativa", ordem: -9996, entradas: [], vez: null, rodada: 1 };
}
export function ordenarIniciativa(entradas) {
  const des = (e) => (Number.isFinite(Number(e.desempate)) && e.desempate !== null ? Number(e.desempate) : -1);
  return (entradas || []).map((e, i) => ({ e, i }))
    .sort((a, b) => (Number(b.e.valor) || 0) - (Number(a.e.valor) || 0)
      || des(b.e) - des(a.e)
      || (b.e.fichaId ? 1 : 0) - (a.e.fichaId ? 1 : 0)
      || a.i - b.i)
    .map(({ e }) => e);
}
export function adicionarNaIniciativa(ini, entrada) {
  if (entrada.tokenId && ini.entradas.some((e) => e.tokenId === entrada.tokenId)) return ini;
  const nova = {
    id: entrada.id, nome: entrada.nome || "?", img: entrada.img || null, valor: Number(entrada.valor) || 0,
    tokenId: entrada.tokenId || null, fichaId: entrada.fichaId || null, veloz: !!entrada.veloz,
    desempate: entrada.desempate ?? null,
  };
  const entradas = ordenarIniciativa([...ini.entradas, nova]);
  return { ...ini, entradas, vez: ini.vez ?? null };
}
export function valorNaIniciativa(ini, id, valor) {
  return { ...ini, entradas: ordenarIniciativa(ini.entradas.map((e) => (e.id === id ? { ...e, valor: Number(valor) || 0 } : e))) };
}
export function tirarDaIniciativa(ini, id) {
  const lista = ini.entradas;
  const i = lista.findIndex((e) => e.id === id);
  if (i < 0) return ini;
  const entradas = lista.filter((e) => e.id !== id);
  let vez = ini.vez;
  if (vez === id) vez = entradas.length ? entradas[i % entradas.length].id : null;
  return { ...ini, entradas, vez };
}
// Avança (+1) ou volta (-1) a vez; ao passar do último, nova rodada.
export function passarVez(ini, passo = 1) {
  const lista = ini.entradas;
  if (!lista.length) return { ...ini, vez: null };
  const i = lista.findIndex((e) => e.id === ini.vez);
  if (i < 0) return { ...ini, vez: lista[passo > 0 ? 0 : lista.length - 1].id, rodada: ini.rodada || 1 };
  let j = i + passo;
  let rodada = ini.rodada || 1;
  if (j >= lista.length) { j = 0; rodada += 1; }
  if (j < 0) { j = lista.length - 1; rodada = Math.max(1, rodada - 1); }
  return { ...ini, vez: lista[j].id, rodada };
}
export function limparIniciativa(ini) {
  return { ...ini, entradas: [], vez: null, rodada: 1 };
}

// ---- Vida no token (09/11) -------------------------------------------
// hp da ficha = { current, max, superficiais }. Devolve os pontos para a
// barra: "inteiro", "quebrado" (superficial) ou "perdido" (agravante).
export function pontosDeVida(hp) {
  const max = Math.max(0, Math.round(Number(hp?.max) || 0));
  if (!max) return [];
  const atual = Math.max(0, Math.min(max, Math.round(Number(hp?.current ?? max))));
  const quebrados = Math.max(0, Math.min(atual, Math.round(Number(hp?.superficiais) || 0)));
  return Array.from({ length: max }, (_, i) => (i >= atual ? "perdido" : i >= atual - quebrados ? "quebrado" : "inteiro"));
}
// Quem vê a vida de um token: o Mestre vê todas; o jogador, só a das
// fichas dele.
export function podeVerVida(o, { gm, minhas = [] }) {
  if (!o?.fichaId) return false;
  return !!gm || (minhas || []).includes(o.fichaId);
}

// ---- Animação de dados (09/11) ---------------------------------------
// Só anima rolagem nova (chegou depois que a Mesa abriu e é recente).
export function deveAnimarRolagem(msg, { abertaEm, agora = Date.now(), janela = 8000 }) {
  // 22/12: mensagem de habilidade (botões de rolar) não é rolagem.
  if (!msg?.rolagem || msg.rolagem.acao) return false;
  const t = Date.parse(msg.criado_em);
  if (!Number.isFinite(t)) return !!msg._pendente;
  return t >= abertaEm - 1000 && agora - t < janela;
}

// Veloz liga/desliga na entrada: +1/−1 no valor (09/11).
export function velozNaIniciativa(ini, id, veloz) {
  return {
    ...ini,
    entradas: ordenarIniciativa(ini.entradas.map((e) => {
      if (e.id !== id || !!e.veloz === !!veloz) return e;
      return { ...e, veloz: !!veloz, valor: (Number(e.valor) || 0) + (veloz ? 1 : -1) };
    })),
  };
}
export const INICIATIVA_PADRAO = { atributo: "destreza", proficiencia: "percepcao" };
// Rola a iniciativa das entradas com ficha. `fichaDe(entrada)` devolve a
// ficha EFETIVA (com bônus — comGrausEfetivos) ou null. Devolve a nova
// iniciativa e um resumo por ficha para o chat.
export function rolarIniciativa(ini, { fichaDe, atributo = INICIATIVA_PADRAO.atributo, proficiencia = INICIATIVA_PADRAO.proficiencia, aleatorio = Math.random } = {}) {
  const resumo = [];
  const entradas = ini.entradas.map((e) => {
    const ficha = fichaDe ? fichaDe(e) : null;
    if (!ficha) return e;
    const conta = dadosDaFicha(ficha, atributo, proficiencia);
    const r = rolarDados(conta.total, ALVO_PADRAO, aleatorio);
    const veloz = (ficha.descritores || []).includes("veloz") || !!e.veloz;
    const valor = r.sucessos + (veloz ? 1 : 0);
    const desempate = grauNumero(ficha.atributosGerais?.destreza);
    resumo.push({ nome: e.nome, dados: conta.total, faces: r.faces, sucessos: r.sucessos, veloz, valor });
    return { ...e, valor, veloz, desempate };
  });
  return { ini: { ...ini, entradas: ordenarIniciativa(entradas), vez: null, rodada: 1 }, resumo };
}
export function textoDaIniciativa(resumo, rotulo) {
  if (!resumo.length) return "";
  const partes = resumo.map((r) => `${r.nome} ${r.valor}${r.veloz ? " (Veloz +1)" : ""} [${r.faces.join(" ")}]`);
  return `Iniciativa (${rotulo}): ${partes.join(" · ")}`;
}

// ---- Dano no token (09/11) -------------------------------------------
// O Mestre aplica ferimento direto no token de ficha; grava no hp da ficha
// com a regra de sempre (engine.js:aplicarFerimentos — com todos os pontos
// quebrados, o superficial vira agravante). "tirarQuebrado" e
// "recuperarPonto" são correções manuais (desfazem 1 superficial / 1
// agravante), não uma regra de cura.
export function ferimentoNoHp(hp, acao) {
  const max = Math.max(0, Number(hp?.max) || 0);
  const base = { ...hp, current: Math.max(0, Math.min(max, Number(hp?.current ?? max))), superficiais: Math.max(0, Number(hp?.superficiais) || 0) };
  if (acao === "superficial" || acao === "agravante") return aplicarFerimentos(base, acao, 1);
  if (acao === "tirarQuebrado") return { ...base, superficiais: Math.max(0, base.superficiais - 1) };
  if (acao === "recuperarPonto") return { ...base, current: Math.min(max, base.current + 1) };
  return base;
}
export function textoDoFerimento(nome, acao, antes, depois) {
  const vida = `vida ${depois.current}/${depois.max}${depois.superficiais ? `, ${depois.superficiais} ${depois.superficiais === 1 ? "quebrado" : "quebrados"}` : ""}`;
  if (acao === "superficial") {
    const virou = depois.current < antes.current;
    return virou
      ? `${nome} sofreu 1 ferimento superficial — virou agravante (todos os pontos já estavam quebrados) (${vida}).`
      : `${nome} sofreu 1 ferimento superficial (${vida}).`;
  }
  if (acao === "agravante") return `${nome} sofreu 1 ferimento agravante (${vida}).`;
  if (acao === "tirarQuebrado") return `${nome}: 1 ponto quebrado desfeito (${vida}).`;
  if (acao === "recuperarPonto") return `${nome}: 1 ponto de vida recuperado (${vida}).`;
  return "";
}

// ---- Condições no token (09/11) --------------------------------------
// Marcadores visuais que o Mestre liga/desliga; não mexem em regra.
export const CONDICOES = [
  { id: "envenenado", nome: "Envenenado", letra: "V", cor: "#4C8A3A" },
  { id: "sangrando", nome: "Sangrando", letra: "S", cor: "#A83A2E" },
  { id: "queimando", nome: "Queimando", letra: "Q", cor: "#D9682A" },
  { id: "carregado", nome: "Carregado (Carga)", letra: "C", cor: "#3F6FB0" },
  { id: "atordoado", nome: "Atordoado", letra: "A", cor: "#7A5BA8" },
  { id: "caido", nome: "Caído", letra: "↓", cor: "#6B5D45" },
  { id: "marcado", nome: "Marcado", letra: "M", cor: "#A9762C" },
];
// 07/12: condições do Skyfall RPG (Apêndice A do Livro Básico — só os
// nomes; a regra fica com a mesa).
export const CONDICOES_SKYFALL = [
  ["agarrado", "Agarrado", "Ag", "#6B5D45"], ["amedrontado", "Amedrontado", "Am", "#7A5BA8"], ["atordoado", "Atordoado", "At", "#8E6BB8"],
  ["caido", "Caído", "↓", "#6B5D45"], ["desorientado", "Desorientado", "Do", "#A9762C"], ["desprotegido", "Desprotegido", "Dp", "#A83A2E"],
  ["em-chamas", "Em Chamas", "🔥", "#D9682A"], ["encantado", "Encantado", "En", "#C25B9C"], ["envenenado", "Envenenado", "V", "#4C8A3A"],
  ["incapacitado", "Incapacitado", "In", "#5A5A6A"], ["inconsciente", "Inconsciente", "Zz", "#3A3A4A"], ["inspirado", "Inspirado", "Is", "#D9A441"],
  ["invisivel", "Invisível", "Iv", "#7FB8AE"], ["machucado", "Machucado", "Ma", "#9E2F3C"], ["marcado", "Marcado", "M", "#A9762C"],
  ["paralisado", "Paralisado", "Pa", "#4A6B96"], ["petrificado", "Petrificado", "Pe", "#8A8A8A"], ["protegido", "Protegido", "Pr", "#2F8577"],
  ["provocado", "Provocado", "Pv", "#B5532E"],
].map(([id, nome, letra, cor]) => ({ id, nome, letra, cor }));

export function condicoesDoToken(o, lista = CONDICOES) {
  const ids = new Set(o?.condicoes || []);
  return lista.filter((c) => ids.has(c.id));
}
export function alternarCondicao(o, id) {
  const atuais = o?.condicoes || [];
  const condicoes = atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id];
  return { ...o, condicoes };
}

// ---- Macros de rolagem por ficha (09/11) -----------------------------
// Um objeto por ficha: { id: "macros:<fichaId>", tipo: "macros", fichaId,
// macros: [{ id, nome, atributo, proficiencia, extra }] }. O Mestre edita
// as de qualquer ficha; o jogador, as das fichas dele.
export function idDosMacros(fichaId) {
  return `macros:${fichaId}`;
}
export function macrosDaFicha(objetos, fichaId) {
  const o = (objetos || []).find((x) => x.id === idDosMacros(fichaId));
  return o || { id: idDosMacros(fichaId), tipo: "macros", ordem: -9995, fichaId, macros: [] };
}
export function adicionarMacro(obj, macro) {
  const nome = String(macro.nome || "").trim().slice(0, 40);
  if (!nome) return obj;
  const novo = { id: macro.id, nome, atributo: macro.atributo, proficiencia: macro.proficiencia, extra: Math.max(0, Math.min(10, Number(macro.extra) || 0)) };
  return { ...obj, macros: [...(obj.macros || []).filter((m) => m.nome.toLowerCase() !== nome.toLowerCase()), novo].slice(-12) };
}
export function tirarMacro(obj, id) {
  return { ...obj, macros: (obj.macros || []).filter((m) => m.id !== id) };
}
export function podeEditarMacros(fichaId, { gm, minhas = [] }) {
  return !!fichaId && (!!gm || (minhas || []).includes(fichaId));
}

// ---- Re-rolar um dado (09/11) ----------------------------------------
// Clicar num dado de uma rolagem do chat rola só ele de novo. O banco não
// edita mensagens (só cria/apaga), então sai uma mensagem NOVA com a
// rolagem atualizada e o registro do que mudou ({ indice, de, para }) —
// todo mundo vê. Pode re-rolar: o Mestre (qualquer rolagem) e o jogador
// (as rolagens que ele mesmo mandou).
// 17/12 (Pedro): apagar uma mensagem do chat. O Mestre apaga qualquer uma;
// o jogador, só as que ele mesmo mandou.
export function podeApagarMensagem(m, { gm = false, eu = "" } = {}) {
  if (!m?.id) return false;
  if (gm) return true;
  const meu = slugJogador(eu);
  return !!meu && !!m.autor?.jogador && slugJogador(m.autor.jogador) === meu;
}
export function podeRerrolar(m, { gm = false, eu = "" } = {}) {
  if (m?.tipo !== "rolagem" || !Array.isArray(m.rolagem?.faces) || !m.rolagem.faces.length) return false;
  if (gm) return true;
  const meu = slugJogador(eu);
  return !!meu && !!m.autor?.jogador && slugJogador(m.autor.jogador) === meu;
}
export function rerrolarDado(rolagem, indice, aleatorio = Math.random) {
  const faces = [...(rolagem?.faces || [])];
  if (indice < 0 || indice >= faces.length) return rolagem;
  const de = faces[indice];
  const para = Math.floor(aleatorio() * 10) + 1;
  faces[indice] = para;
  const alvo = rolagem.alvo ?? ALVO_PADRAO;
  return {
    ...rolagem, faces, alvo,
    sucessos: faces.filter((d) => d === 10 || d >= alvo).length + (Number(rolagem.garantidos) || 0) + (Number(rolagem.bonus) || 0),
    criticos: faces.filter((d) => d === 10).length,
    rerrolagem: { indice, de, para },
  };
}
export function mensagemDeRerrolagem(m, indice, { gm = false, porMestre = false, aleatorio = Math.random, agora = new Date() } = {}) {
  const rolagem = rerrolarDado(m.rolagem, indice, aleatorio);
  const r = rolagem.rerrolagem;
  if (!r) return null;
  const base = String(m.texto || "").replace(/^Re-rolagem[^—]*—\s*/, "");
  const rotulo = `Re-rolagem do dado ${r.indice + 1} (${r.de} → ${r.para})${porMestre ? " pelo Mestre" : ""}${base ? ` — ${base}` : ""}`;
  return mensagemDeRolagem(m.autor, rolagem, { rotulo, gm, agora, para: m.para || null, jogador: m.autor?.jogador || null });
}

// ---- Mesa estilo Roll20 (07/12) --------------------------------------
// Ferramentas de mesa que não dependem de sistema: texto no tabuleiro,
// áreas de efeito, handouts (Diário), tabelas sorteáveis, barra de PV em
// token sem ficha e iniciativa d20.

// Texto no tabuleiro: { id, tipo: "texto", x, y, texto, cor, tamanho }.
export function objetoDeTexto({ id, x, y, texto, cor = "#2B2116", tamanho = 28, ordem = 0 }) {
  const t = String(texto || "").trim().slice(0, 200);
  if (!t) return null;
  return { id, tipo: "texto", x, y, texto: t, cor, tamanho: Math.max(10, Math.min(120, Number(tamanho) || 28)), ordem };
}

// Área de efeito: círculo (raio), quadrado (lado a partir do canto), cone
// (90° a partir da origem) ou linha (largura de 1 quadrado). Origem (x, y)
// e ponto final (x2, y2) do arraste.
export const FORMAS_DE_AREA = [
  { id: "circulo", nome: "Círculo" }, { id: "cone", nome: "Cone" }, { id: "linha", nome: "Linha" }, { id: "quadrado", nome: "Quadrado" },
];
export function objetoDeArea({ id, forma, x, y, x2, y2, cor = "#A83A2E", ordem = 0 }) {
  if (!FORMAS_DE_AREA.some((f) => f.id === forma)) return null;
  if (Math.hypot(x2 - x, y2 - y) < 4) return null;
  return { id, tipo: "area", forma, x, y, x2, y2, cor, ordem };
}
export function caminhoDaArea(a, tamanhoGrade = GRADE_PADRAO) {
  const { x, y, x2, y2 } = a;
  const r = Math.hypot(x2 - x, y2 - y);
  const ang = Math.atan2(y2 - y, x2 - x);
  const p = (d, t) => [x + d * Math.cos(t), y + d * Math.sin(t)];
  if (a.forma === "circulo") return `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  if (a.forma === "quadrado") {
    const lado = Math.max(Math.abs(x2 - x), Math.abs(y2 - y));
    const sx = x2 >= x ? 1 : -1;
    const sy = y2 >= y ? 1 : -1;
    return `M ${x} ${y} L ${x + sx * lado} ${y} L ${x + sx * lado} ${y + sy * lado} L ${x} ${y + sy * lado} Z`;
  }
  if (a.forma === "cone") {
    const [ax, ay] = p(r, ang - Math.PI / 4);
    const [bx, by] = p(r, ang + Math.PI / 4);
    return `M ${x} ${y} L ${ax} ${ay} A ${r} ${r} 0 0 1 ${bx} ${by} Z`;
  }
  const meia = (tamanhoGrade || GRADE_PADRAO) / 2;
  const [ax, ay] = [x + meia * Math.cos(ang - Math.PI / 2), y + meia * Math.sin(ang - Math.PI / 2)];
  const [bx, by] = [x + meia * Math.cos(ang + Math.PI / 2), y + meia * Math.sin(ang + Math.PI / 2)];
  const dx = x2 - x;
  const dy = y2 - y;
  return `M ${ax} ${ay} L ${ax + dx} ${ay + dy} L ${bx + dx} ${by + dy} L ${bx} ${by} Z`;
}

// Handout (Diário): { id: "handout:<id>", tipo: "handout", titulo, texto,
// img, visivel }. Jogador só vê os visíveis.
// 17/12 (Pedro): jogadores também criam entradas. `dono` (nome do jogador)
// marca quem escreveu: o dono vê e edita as suas (mesmo as só dele); o
// Mestre vê todas.
export function handoutsVisiveis(objetos, gm, eu = "") {
  const meu = slugJogador(eu);
  return (objetos || []).filter((o) => o.tipo === "handout" && (gm || o.visivel || (meu && o.dono && slugJogador(o.dono) === meu)))
    .sort((a, b) => String(a.titulo).localeCompare(String(b.titulo), "pt-BR"));
}
export function podeEditarHandout(h, { gm = false, eu = "" } = {}) {
  if (!h) return false;
  if (gm) return true;
  const meu = slugJogador(eu);
  return !!meu && !!h.dono && slugJogador(h.dono) === meu;
}

// Tabela sorteável: { id: "tabela:<id>", tipo: "tabela", nome, itens: [{ texto, peso }] }.
export function itensDaTabelaDeTexto(texto) {
  // Uma linha por item; "3x Texto" ou "Texto | 3" dá peso 3.
  return String(texto || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 200).map((l) => {
    let m = /^(\d+)\s*x\s+(.+)$/i.exec(l);
    if (m) return { texto: m[2].trim(), peso: Math.max(1, parseInt(m[1], 10)) };
    m = /^(.+?)\s*\|\s*(\d+)$/.exec(l);
    if (m) return { texto: m[1].trim(), peso: Math.max(1, parseInt(m[2], 10)) };
    return { texto: l, peso: 1 };
  });
}
export function sortearTabela(tabela, aleatorio = Math.random) {
  const itens = (tabela?.itens || []).filter((i) => i && i.texto);
  const total = itens.reduce((a, i) => a + (Math.max(1, Number(i.peso) || 1)), 0);
  if (!total) return null;
  let alvo = aleatorio() * total;
  for (const i of itens) {
    alvo -= Math.max(1, Number(i.peso) || 1);
    if (alvo < 0) return i;
  }
  return itens[itens.length - 1];
}

// Barra de PV de token sem ficha (DoD): { atual, max } -> fração 0..1.
export function fracaoDePv(pv) {
  const max = Number(pv?.max) || 0;
  if (max <= 0) return null;
  return Math.max(0, Math.min(1, (Number(pv?.atual) || 0) / max));
}

// Iniciativa d20 (DoD): cada entrada rola 1d20 + bônus (e.bonus).
export function rolarIniciativaD20(ini, { aleatorio = Math.random, expressaoDe = null } = {}) {
  const resumo = [];
  const entradas = ini.entradas.map((e) => {
    // 09/12: com ficha, rola a iniciativa da ficha (ex.: 1d20+3+1d6).
    const expr = expressaoDe ? expressaoDe(e) : null;
    const r = expr ? rolarExpressao(expr, aleatorio) : null;
    if (r) {
      resumo.push({ nome: e.nome, valor: r.total, expressao: expr });
      return { ...e, valor: r.total };
    }
    const d = Math.floor(aleatorio() * 20) + 1;
    const bonus = Number(e.bonus) || 0;
    resumo.push({ nome: e.nome, valor: d + bonus, faces: [d], bonus });
    return { ...e, valor: d + bonus };
  });
  return { ini: { ...ini, entradas: ordenarIniciativa(entradas), vez: null, rodada: 1 }, resumo };
}
export function textoDaIniciativaD20(resumo) {
  if (!resumo.length) return "";
  return `Iniciativa: ${resumo.map((r) => (r.expressao ? `${r.nome} ${r.valor} [${r.expressao}]` : `${r.nome} ${r.valor} [d20 ${r.faces[0]}${r.bonus ? (r.bonus > 0 ? ` +${r.bonus}` : ` ${r.bonus}`) : ""}]`)).join(" · ")}`;
}
// 09/12: o jogador (ou o Mestre) põe a iniciativa de uma ficha na ordem:
// atualiza a entrada dessa ficha (ou do token dela) ou cria uma nova.
export function iniciativaDaFichaNaOrdem(ini, { id, fichaId, tokenId = null, nome, img = null, valor }) {
  const v = Number(valor) || 0;
  const existe = ini.entradas.find((e) => (fichaId && e.fichaId === fichaId) || (tokenId && e.tokenId === tokenId));
  if (existe) return { ...ini, entradas: ordenarIniciativa(ini.entradas.map((e) => (e === existe ? { ...e, valor: v, fichaId: e.fichaId || fichaId } : e))) };
  return adicionarNaIniciativa(ini, { id, nome, img, tokenId, fichaId, valor: v });
}

// Ping: { x, y, cena, cor, autor, t }. Dura alguns segundos na tela.
export const DURACAO_PING = 2500;
export function pingsVivos(pings, agora = Date.now()) {
  return (pings || []).filter((p) => agora - (p.t || 0) < DURACAO_PING);
}

// Sistemas de mesa: Point (3d10 por sucessos) e DoD (Skyfall, d20).
export const SISTEMA_POINT = { id: "point", dados: "sucesso", condicoes: CONDICOES, descritores: true, espaco: ESPACO_POINT, prefixo: "point-mesa" };
export const SISTEMA_DOD = { id: "dod", dados: "d20", condicoes: CONDICOES_SKYFALL, descritores: false, espaco: ESPACO_DOD, prefixo: "dod-mesa", efeitos: true };


// ---- Tokens personalizados (08/12) -----------------------------------
// O Mestre cria tokens de NPC ou monstro (nome, imagem, tamanho, PV) e pode
// guardá-los na biblioteca da Mesa (objetos tipo "modelo-token", fora do
// tabuleiro) para pôr de novo depois, com numeração automática.
export const TAMANHOS_DE_TOKEN = [
  { id: 1, nome: "Pequeno/Médio (1×1)" },
  { id: 2, nome: "Grande (2×2)" },
  { id: 3, nome: "Enorme (3×3)" },
  { id: 4, nome: "Colossal (4×4)" },
];
export function modelosDeToken(objetos) {
  return (objetos || []).filter((o) => o?.tipo === "modelo-token").sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt"));
}
// "Goblin" com "Goblin" e "Goblin 2" já na mesa -> "Goblin 3".
export function nomeNumerado(nome, objetos) {
  const base = String(nome || "Token").trim() || "Token";
  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^${esc}(?: (\\d+))?$`);
  let maior = 0;
  let algum = false;
  for (const o of objetos || []) {
    if (o?.tipo !== "imagem") continue;
    const m = re.exec(String(o.nome || ""));
    if (m) { algum = true; maior = Math.max(maior, m[1] ? Number(m[1]) : 1); }
  }
  return algum ? `${base} ${maior + 1}` : base;
}
// 29/12 (Pedro): editar um token guardado na biblioteca. Devolve o modelo
// atualizado (mesmo id); campos vazios zeram.
export function modeloEditado(modelo, d) {
  const n = (v) => Math.max(0, Math.min(9999, Math.round(Number(v) || 0)));
  return {
    ...modelo, nome: String(d?.nome || modelo?.nome || "Token").trim().slice(0, 40), url: d?.url || null,
    tamanho: Math.max(1, Math.min(4, Number(d?.tamanho) || 1)),
    pvMax: n(d?.pvMax), mpMax: n(d?.mpMax), spMax: n(d?.spMax), pvVisivel: !!d?.pvVisivel,
  };
}
export function tokenPersonalizado({ id, modelo, x, y, tamanhoGrade, camada = "token", ordem = 0, nome }) {
  const n = Math.max(1, Math.min(4, Number(modelo?.tamanho) || 1));
  const lado = tamanhoGrade * n;
  const max = Math.max(0, Math.round(Number(modelo?.pvMax) || 0));
  // 29/12 (Pedro): token da biblioteca também com MP e SP.
  const mp = Math.max(0, Math.round(Number(modelo?.mpMax) || 0));
  const sp = Math.max(0, Math.round(Number(modelo?.spMax) || 0));
  return {
    id, tipo: "imagem", camada, ordem, x, y, w: lado, h: lado, redondo: true, dono: null,
    nome: nome || modelo?.nome || "Token", url: modelo?.url || null, modeloId: modelo?.id || null,
    ...(max > 0 ? { pv: { atual: max, max } } : {}),
    ...(mp > 0 ? { mp: { atual: mp, max: mp } } : {}),
    ...(sp > 0 ? { sp: { atual: sp, max: sp } } : {}),
    ...(max > 0 || mp > 0 || sp > 0 ? { pvVisivel: !!modelo?.pvVisivel } : {}),
  };
}

// 08/12: giro do token em graus (rodinha do mouse), sempre inteiro de 0 a 359.
export function normalizarGiro(g) {
  const n = Math.round(Number(g) || 0) % 360;
  return n < 0 ? n + 360 : n + 0; // "+ 0" tira o -0
}

// 08/12: token debaixo de um ponto do mundo (o de cima, se houver vários).
// Só tokens redondos; `pode(o)` filtra quem a pessoa pode mexer.
export function tokenNoPonto(objetos, [x, y], pode = () => true) {
  const candidatos = (objetos || []).filter((o) => o?.tipo === "imagem" && o.redondo && pode(o));
  for (let i = candidatos.length - 1; i >= 0; i--) {
    const o = candidatos[i];
    const r = Math.min(o.w, o.h) / 2;
    if (Math.hypot(x - (o.x + o.w / 2), y - (o.y + o.h / 2)) <= r) return o;
  }
  return null;
}

// 16/12: Ctrl + arrastar no fundo desenha uma zona; seleciona os tokens
// (redondos) cujo centro cai dentro dela e que a pessoa pode mexer.
export function tokensNoRetangulo(objetos, area, pode = () => true) {
  if (!area) return [];
  return (objetos || []).filter((o) => {
    if (o?.tipo !== "imagem" || !o.redondo || !pode(o)) return false;
    const cx = o.x + o.w / 2;
    const cy = o.y + o.h / 2;
    return cx >= area.x && cx <= area.x + area.w && cy >= area.y && cy <= area.y + area.h;
  }).map((o) => o.id);
}

// Move um grupo de tokens pelo mesmo deslocamento (a partir das posições originais).
export function moverGrupo(originais, dx, dy) {
  return (originais || []).map((o) => ({ ...o, x: o.x + dx, y: o.y + dy }));
}

// 08/12: setas do teclado movem a imagem/token selecionado. Um quadrado da
// grade por toque (ou `passo` px sem grade). Devolve {x, y} ou null se a
// tecla não for seta.
const SETAS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
export function moverPorSeta(o, tecla, passo) {
  const d = SETAS[tecla];
  if (!d || !o) return null;
  return { x: (Number(o.x) || 0) + d[0] * passo, y: (Number(o.y) || 0) + d[1] * passo };
}

// 08/12: régua que move — o token anda o mesmo tanto que a régua mediu
// (início e fim já vêm no centro do quadrado quando há grade, então o token
// continua encaixado).
export function moverPelaRegua(o, inicio, fim) {
  if (!o || !inicio || !fim) return o;
  return { ...o, x: o.x + (fim[0] - inicio[0]), y: o.y + (fim[1] - inicio[1]) };
}

// 08/12: barras de recurso em cima do token. A ficha pode trazer as
// barras prontas (`barrasMesa`, o DoD manda PV, PE e Catarse); senão usa
// HP/MP/SP da ficha do Point. Token sem ficha: só o PV do próprio token.
// Cada barra: { id, rotulo, atual, max, cor, pontos? } — `pontos` (Point,
// HP) traz o estado de cada ponto (inteiro/quebrado/perdido).
// 29/12 (Pedro): HP vermelho, MP azul, SP verde (cores bem distintas).
export const CORES_BARRAS = { hp: "#C8392E", pv: "#3F8F4E", mp: "#2F6FD0", pe: "#4A6B96", sp: "#3E9B47", catarse: "#C98A2B" };
function barra(id, rotulo, atual, max, extra = {}) {
  const m = Math.max(0, Math.round(Number(max) || 0));
  if (!m) return null;
  const a = Math.max(0, Math.min(m, Math.round(Number(atual ?? m))));
  return { id, rotulo, atual: a, max: m, cor: CORES_BARRAS[id], ...extra };
}
// 29/12 (Pedro): no Point, token sem ficha mostra HP (vermelho), MP e SP
// como as fichas; no DoD (d20) continua só o PV.
export function barrasDoToken(o, ficha, { d20 = true } = {}) {
  if (ficha && Array.isArray(ficha.barrasMesa)) {
    return ficha.barrasMesa.map((b) => barra(b.id, b.rotulo, b.atual, b.max)).filter(Boolean);
  }
  if (ficha && (ficha.hp || ficha.mp || ficha.sp)) {
    return [
      barra("hp", "HP", ficha.hp?.current, ficha.hp?.max, { pontos: pontosDeVida(ficha.hp) }),
      barra("mp", "MP", ficha.mp?.current, ficha.mp?.max),
      barra("sp", "SP", ficha.sp?.current, ficha.sp?.max),
    ].filter(Boolean);
  }
  if (!d20) {
    return [
      o?.pv ? barra("hp", "HP", o.pv.atual, o.pv.max) : null,
      o?.mp ? barra("mp", "MP", o.mp.atual, o.mp.max) : null,
      o?.sp ? barra("sp", "SP", o.sp.atual, o.sp.max) : null,
    ].filter(Boolean);
  }
  if (o?.pv) return [barra("pv", "PV", o.pv.atual, o.pv.max)].filter(Boolean);
  return [];
}

// 08/12: campo de número que aceita conta (estilo Roll20). "27-8" → 19;
// começando com sinal, mexe no valor atual: "-8" → atual − 8, "+5" →
// atual + 5. Só + e −, números inteiros. Texto inválido → null (o campo
// volta ao valor de antes).
export function avaliarValor(texto, atual = 0) {
  const t = String(texto ?? "").replace(/\s+/g, "").replace(/−/g, "-");
  if (!t || !/^[+-]?\d+([+-]\d+)*$/.test(t)) return null;
  const relativo = /^[+-]/.test(t);
  const soma = (t.match(/[+-]?\d+/g) || []).reduce((s, n) => s + Number(n), 0);
  return relativo ? (Number(atual) || 0) + soma : soma;
}

// ---- Derrotados (10/12) -------------------------------------------------
// Token sem ficha (NPC, monstro) com PV máximo e PV atual em 0 ou menos.
export function tokenDerrotado(o) {
  if (!o || o.fichaId || !o.pv) return false;
  const max = Number(o.pv.max) || 0;
  return max > 0 && (Number(o.pv.atual) || 0) <= 0;
}
// Acabou de cair: não estava derrotado antes e está agora.
export function caiuAgora(antes, depois) {
  return !tokenDerrotado(antes) && tokenDerrotado(depois);
}
// Ids dos tokens derrotados (para a ordem de turno).
export function idsDerrotados(objetos) {
  return new Set((objetos || []).filter(tokenDerrotado).map((o) => o.id));
}
// Tira da ordem de turno todas as entradas de tokens derrotados; se a vez
// era de um deles, passa para o próximo que fica.
export function tirarDerrotadosDaIniciativa(ini, objetos) {
  const mortos = idsDerrotados(objetos);
  return ini.entradas.filter((e) => e.tokenId && mortos.has(e.tokenId)).reduce((acc, e) => tirarDaIniciativa(acc, e.id), ini);
}
