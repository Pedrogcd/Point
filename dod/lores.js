// Lores do DoD (10/12/2026): regras puras da aba "Lores" (sem React, sem
// banco). O banco (supabase/lores.sql) repete as regras de validade da
// entrega; aqui ficam o token, o status derivado, os códigos e a matriz.

// ---- token do link secreto ----------------------------------------------
// 32 bytes aleatórios (256 bits) em base64url. O banco guarda só o sha256.
export const BYTES_DO_TOKEN = 32;
export function gerarToken(cripto = globalThis.crypto) {
  const b = new Uint8Array(BYTES_DO_TOKEN);
  cripto.getRandomValues(b);
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function tokenValidoNoFormato(t) {
  return typeof t === "string" && /^[A-Za-z0-9_-]{40,}$/.test(t);
}
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function sha256Hex(texto, cripto = globalThis.crypto) {
  return hex(await cripto.subtle.digest("SHA-256", new TextEncoder().encode(String(texto ?? ""))));
}
export const hashDoToken = (token, cripto) => sha256Hex(token, cripto);

// Link do jogador: o token vai no "#" (não chega ao servidor nem aos logs).
export function linkDoLore(token, base = "https://pedrogcd.github.io/Point/") {
  return `${base.replace(/[#?].*$/, "")}#l=${token}`;
}
export function tokenDoEndereco(hash) {
  const m = /(?:^#|&)l=([A-Za-z0-9_-]+)/.exec(String(hash || ""));
  return m && tokenValidoNoFormato(m[1]) ? m[1] : null;
}

// ---- chave dos lores (mestre) ---------------------------------------------
// Derivada da senha de GM no navegador, com sal próprio: diferente do hash
// da senha que está no código, então o código não revela a chave. O banco
// guarda só o sha256 dela (lore_config).
const SAL_LORES = "point-lores-v1";
const ITERACOES = 210000;
export async function chaveDosLores(senha, cripto = globalThis.crypto) {
  const enc = new TextEncoder();
  const k = await cripto.subtle.importKey("raw", enc.encode(String(senha ?? "")), "PBKDF2", false, ["deriveBits"]);
  return hex(await cripto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SAL_LORES), iterations: ITERACOES }, k, 256));
}
export async function sqlDeConfiguracao(chave, cripto) {
  const h = await sha256Hex(chave, cripto);
  return `insert into public.lore_config (id, chave_hash) values (1, '${h}') on conflict (id) do update set chave_hash = excluded.chave_hash;`;
}

// ---- validade da entrega (igual a lore_entrega_valida no banco) -----------
export const JANELA_USO_UNICO_MS = 30 * 60 * 1000;
export function estadoDaEntrega(e, agora = Date.now()) {
  if (!e) return "inexistente";
  if (e.revogada_em) return "revogada";
  if (e.expira_em && new Date(e.expira_em).getTime() <= agora) return "expirada";
  if (e.uso_unico && e.aberta_em && agora >= new Date(e.aberta_em).getTime() + JANELA_USO_UNICO_MS) return "usada";
  return e.aberta_em ? "aberta" : "enviada";
}
export const entregaValida = (e, agora) => ["enviada", "aberta"].includes(estadoDaEntrega(e, agora));

// ---- status do lore (derivado, não salvo) ---------------------------------
// vazio (sem anexo) → anexado (sem entregas) → enviado (alguma não aberta) →
// lido (todas abertas). Entregas revogadas não contam.
export function statusDoLore(lore, anexos = [], entregas = []) {
  const temAnexo = anexos.some((a) => a.lore === lore.id && a.tipo === "principal");
  if (!temAnexo) return "vazio";
  const minhas = entregas.filter((e) => e.lore === lore.id && !e.revogada_em);
  if (!minhas.length) return "anexado";
  return minhas.every((e) => e.aberta_em) ? "lido" : "enviado";
}

// ---- códigos e cores ------------------------------------------------------
export function codigoPadrao(serie, posicao) {
  return `${serie?.prefixo_dos_lores ?? ""}${posicao}`;
}
export const COR_NEUTRA = "#7C7391"; // cinza-violeta: "cor a definir"
export function corDaSerie(serie) {
  return /^#[0-9A-Fa-f]{6}$/.test(serie?.cor_hex || "") ? serie.cor_hex : COR_NEUTRA;
}
export const serieSemCor = (serie) => !/^#[0-9A-Fa-f]{6}$/.test(serie?.cor_hex || "");

// Lores de uma série, na ordem.
export function loresDaSerie(lores, serieId) {
  return lores.filter((l) => l.serie === serieId).sort((a, b) => a.posicao - b.posicao);
}
// Progresso: anexados / previstos (previstos = quantidade_prevista ou nº de slots).
export function progressoDaSerie(serie, lores, anexos) {
  const meus = loresDaSerie(lores, serie.id);
  const anexados = meus.filter((l) => anexos.some((a) => a.lore === l.id && a.tipo === "principal")).length;
  const previstos = serie.quantidade_prevista ?? meus.length;
  return { anexados, previstos, fracao: previstos ? Math.min(1, anexados / previstos) : 0 };
}
// Coisas "a confirmar" (aviso discreto).
export const aConfirmar = (x) => x?.confirmado === false || x?.a_confirmar === true;

// Próximo lore de uma série (posição seguinte, código com o prefixo).
export function novoLore(serie, lores) {
  const posicao = loresDaSerie(lores, serie.id).reduce((m, l) => Math.max(m, l.posicao), 0) + 1;
  return { serie: serie.id, posicao, codigo_exibido: codigoPadrao(serie, posicao), rotulo_jogador: "Fragmento de memória" };
}
// Ao reordenar: códigos que seguiam o padrão acompanham a nova posição.
export function reordenarLores(serie, ordenados) {
  return ordenados.map((l, i) => {
    const posicao = i + 1;
    const seguiaPadrao = l.codigo_exibido === codigoPadrao(serie, l.posicao) || !l.codigo_exibido;
    return { ...l, posicao, codigo_exibido: seguiaPadrao ? codigoPadrao(serie, posicao) : l.codigo_exibido };
  });
}

// ---- envio em lote --------------------------------------------------------
// Uma entrega para cada lore ANEXADO da série. Devolve os itens (sem token).
export function loresParaEnvioEmLote(serie, lores, anexos) {
  return loresDaSerie(lores, serie.id).filter((l) => anexos.some((a) => a.lore === l.id && a.tipo === "principal"));
}

// ---- matriz jogador × série (mapa "por_jogador") ---------------------------
// Para cada jogador e série do mapa: quantos lores ele já recebeu (entregas
// válidas ou abertas, sem revogadas) de quantos previstos.
export function matrizPorJogador(mapa, { series, lores, entregas, jogadores }) {
  const doMapa = series.filter((s) => s.mapa === mapa.id).sort((a, b) => a.ordem - b.ordem);
  const ativos = jogadores.filter((j) => j.ativo !== false);
  const linhas = ativos.map((j) => {
    const celulas = doMapa.map((s) => {
      const ids = new Set(loresDaSerie(lores, s.id).map((l) => l.id));
      const recebidos = new Set(entregas.filter((e) => e.jogador === j.id && ids.has(e.lore) && !e.revogada_em).map((e) => e.lore)).size;
      const previstos = s.quantidade_prevista ?? ids.size;
      return { serie: s.id, recebidos, previstos, completo: previstos > 0 && recebidos >= previstos };
    });
    return { jogador: j, celulas, completo: celulas.length > 0 && celulas.every((c) => c.completo) };
  });
  // Conjuntos "por jogador" (série com jogador dono): quem ainda não tem um.
  const donos = new Set(doMapa.map((s) => s.jogador).filter(Boolean));
  const semConjunto = ativos.filter((j) => !donos.has(j.id));
  return { series: doMapa, linhas, semConjunto };
}

// Jogadores sugeridos a partir das fichas do DoD (campo "jogador").
export function jogadoresDasFichas(fichas, existentes = []) {
  const ja = new Set(existentes.map((j) => j.nome.trim().toLowerCase()));
  const saida = [];
  for (const f of fichas || []) {
    const n = String(f.jogador || "").trim();
    if (n && !ja.has(n.toLowerCase())) { ja.add(n.toLowerCase()); saida.push(n); }
  }
  return saida;
}

// ---- lores como arquivos (10/12, Pedro: versão simples) --------------------
// Cada lore é um arquivo com mapa, dono e quem já recebeu.
export const tituloDoArquivo = (nome) => String(nome || "").replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim() || "Lore";
// filtro: { mapa: null|""|id, dono: null|""|id, situacao: "todos"|"pendente"|"entregue", busca: "" }
// "pendente" = o dono ainda não recebeu (ou ninguém recebeu, se não tem dono).
// 10/12: o dono do lore é um nome livre (o personagem/NPC que escreveu),
// não um jogador; entregue = algum jogador já recebeu.
export function jaEntregue(a) {
  return (a.recebido_por || []).length > 0;
}
export const donoDe = (a) => String(a?.dono_nome || "").trim();
export function donosDosArquivos(arquivos) {
  const vistos = new Map();
  for (const n of arquivos.map(donoDe).filter(Boolean)) if (!vistos.has(n.toLowerCase())) vistos.set(n.toLowerCase(), n);
  return [...vistos.values()].sort((x, y) => x.localeCompare(y, "pt-BR", { numeric: true, sensitivity: "base" }));
}
export function filtrarArquivos(arquivos, f = {}) {
  const busca = String(f.busca || "").trim().toLowerCase();
  return arquivos.filter((a) => {
    if (f.mapa !== null && f.mapa !== undefined && (a.mapa || "") !== f.mapa) return false;
    if (f.dono !== null && f.dono !== undefined && donoDe(a).toLowerCase() !== String(f.dono).trim().toLowerCase()) return false;
    if (f.situacao === "pendente" && jaEntregue(a)) return false;
    if (f.situacao === "entregue" && !jaEntregue(a)) return false;
    if (busca && !`${a.titulo} ${a.nome_arquivo} ${donoDe(a)}`.toLowerCase().includes(busca)) return false;
    return true;
  });
}
// Grupos por mapa, na ordem dos mapas; "Sem mapa" no fim (só se tiver algo).
export function agruparPorMapa(arquivos, mapas) {
  const ordem = [...mapas].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  const porTitulo = (a, b) => String(a.titulo).localeCompare(String(b.titulo), "pt-BR", { numeric: true, sensitivity: "base" });
  const grupos = ordem.map((m) => ({ mapa: m, arquivos: arquivos.filter((a) => a.mapa === m.id).sort(porTitulo) }));
  const ids = new Set(ordem.map((m) => m.id));
  const soltos = arquivos.filter((a) => !a.mapa || !ids.has(a.mapa)).sort(porTitulo);
  if (soltos.length) grupos.push({ mapa: null, arquivos: soltos });
  return grupos;
}
export function alternarRecebido(a, jogadorId) {
  const r = a.recebido_por || [];
  return r.includes(jogadorId) ? r.filter((x) => x !== jogadorId) : [...r, jogadorId];
}
// Nome do arquivo baixado: o original; sem ele, o título.
export const nomeParaBaixar = (a) => a?.nome_arquivo || `${a?.titulo || "lore"}`;
export const TIPOS_ACEITOS = ".docx,.doc,.pdf,.odt,.txt,.png,.jpg,.jpeg,.webp,.gif";
export const LIMITE_BYTES = 12 * 1024 * 1024; // ~16 MB em base64 (limite do banco)
