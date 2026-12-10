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

// ---- arquivos soltos na aba (10/12, Pedro) ---------------------------------
// "Lore a1 Soldado.docx" → "A1"; "C3 - Décimo.pdf" → "C3"; "M3P4 N1.docx" → "N1"
// quando N1 existe. Devolve os candidatos em ordem (o 1º após "Lore" primeiro).
export function codigosDoNomeDeArquivo(nome) {
  const base = String(nome || "").replace(/\.[^.]+$/, "");
  const achados = [];
  const depoisDeLore = /\blore\s*[-_ ]?\s*([A-Za-z]{1,3}\d{1,2})\b/i.exec(base);
  if (depoisDeLore) achados.push(depoisDeLore[1].toUpperCase());
  for (const m of base.matchAll(/(?:^|[^A-Za-z0-9])([A-Za-z]{1,3}\d{1,2})(?=$|[^A-Za-z0-9])/g)) {
    const c = m[1].toUpperCase();
    if (!achados.includes(c)) achados.push(c);
  }
  return achados;
}
// Encaixa cada arquivo num lore do mapa pelo código exibido. Código que
// aparece em duas séries do mesmo mapa é ambíguo: fica sem lugar.
// Devolve [{ arquivo, lore|null, codigo|null }].
export function encaixarArquivos(arquivos, loresDoMapa) {
  const porCodigo = new Map();
  for (const l of loresDoMapa) {
    const c = String(l.codigo_exibido || "").trim().toUpperCase();
    if (!c) continue;
    porCodigo.set(c, porCodigo.has(c) ? null : l);
  }
  const usados = new Set();
  return arquivos.map((arquivo) => {
    for (const c of codigosDoNomeDeArquivo(arquivo.name ?? arquivo.nome)) {
      const l = porCodigo.get(c);
      if (l && !usados.has(l.id)) { usados.add(l.id); return { arquivo, lore: l, codigo: c }; }
    }
    return { arquivo, lore: null, codigo: null };
  });
}
// Lores do mapa na ordem das séries e posições.
export function loresDoMapa(mapaId, series, lores) {
  const ss = series.filter((s) => s.mapa === mapaId).sort((a, b) => a.ordem - b.ordem);
  return ss.flatMap((s) => loresDaSerie(lores, s.id));
}
// Filtro por classificação: null = todos; "" = sem dono; id = os daquele dono.
export function naClassificacao(lore, filtro) {
  const donos = lore.classificacoes || [];
  if (filtro === null || filtro === undefined) return true;
  if (filtro === "") return donos.length === 0;
  return donos.includes(filtro);
}
// Liga/desliga um dono num lore (devolve a lista nova).
export function alternarDono(lore, id) {
  const donos = lore.classificacoes || [];
  return donos.includes(id) ? donos.filter((x) => x !== id) : [...donos, id];
}
// Nome do arquivo baixado: o original; sem ele, "A1.docx" a partir do mime.
const EXT = { "application/pdf": "pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export function nomeParaBaixar(anexo, lore) {
  if (anexo?.nome_arquivo) return anexo.nome_arquivo;
  return `${lore?.codigo_exibido || "lore"}${EXT[anexo?.mime] ? `.${EXT[anexo.mime]}` : ""}`;
}
export const TIPOS_ACEITOS = ".docx,.doc,.pdf,.odt,.png,.jpg,.jpeg,.webp,.gif";
export const LIMITE_BYTES = 12 * 1024 * 1024; // ~16 MB em base64 (limite do banco)
