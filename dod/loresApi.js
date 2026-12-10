// Lores do DoD: chamadas ao banco (funções lore_gm_* do supabase/lores.sql).
// Sem Supabase (build local, testes do navegador), usa uma cópia local no
// próprio navegador com as mesmas funções — só para desenvolvimento.

export class AcessoNegado extends Error {
  constructor() { super("acesso negado"); this.name = "AcessoNegado"; }
}

function rpcSupabase(supabase) {
  return async (nome, args) => {
    const { data, error } = await supabase.rpc(nome, args);
    if (error) {
      if (error.code === "42501" || /acesso negado/i.test(error.message || "")) throw new AcessoNegado();
      if (/function .* does not exist|Could not find the function/i.test(error.message || "")) throw new Error("O banco ainda não tem esta função dos Lores: rode o SQL novo no Supabase.");
      throw new Error(error.message || "Erro no banco.");
    }
    return data;
  };
}

// ---- cópia local (desenvolvimento) ------------------------------------------
const CHAVE_LOCAL = "dod-lores-local";
const uid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
function rpcLocal(storage = globalThis.localStorage) {
  let mem = null;
  const ler = () => {
    if (mem) return mem;
    try { mem = JSON.parse(storage?.getItem(CHAVE_LOCAL) || "null"); } catch (e) { mem = null; }
    mem = { mapas: [], series: [], lores: [], anexos: [], jogadores: [], ...(mem || {}) };
    return mem;
  };
  const gravar = () => { try { storage?.setItem(CHAVE_LOCAL, JSON.stringify(mem)); } catch (e) { /* arquivo grande: fica só na memória */ } };
  const semConteudo = (a) => ({ id: a.id, lore: a.lore, tipo: a.tipo, nome_arquivo: a.nome_arquivo, mime: a.mime, tamanho: a.tamanho, tem_html: !!a.html_convertido, enviado_em: a.enviado_em });
  const tabela = { mapa: "mapas", serie: "series", lore: "lores", jogador: "jogadores" };
  const f = {
    lore_gm_estado: () => { const d = ler(); return { mapas: d.mapas, series: d.series, lores: d.lores, anexos: d.anexos.map(semConteudo), jogadores: d.jogadores, entregas: [] }; },
    lore_gm_salvar: ({ p_tipo, p_dados }) => {
      const d = ler(); const t = tabela[p_tipo]; if (!t) throw new Error(`tipo inválido: ${p_tipo}`);
      const novo = { ...p_dados, id: p_dados.id || uid() };
      if (p_tipo === "lore") novo.classificacoes = d.lores.find((l) => l.id === novo.id)?.classificacoes || [];
      d[t] = d[t].some((x) => x.id === novo.id) ? d[t].map((x) => (x.id === novo.id ? { ...x, ...novo } : x)) : [...d[t], novo];
      gravar(); return d[t].find((x) => x.id === novo.id);
    },
    lore_gm_apagar: ({ p_tipo, p_id }) => {
      const d = ler(); const t = tabela[p_tipo]; if (!t) return null;
      d[t] = d[t].filter((x) => x.id !== p_id);
      if (p_tipo === "jogador") d.lores = d.lores.map((l) => ({ ...l, classificacoes: (l.classificacoes || []).filter((x) => x !== p_id) }));
      if (p_tipo === "lore") d.anexos = d.anexos.filter((a) => a.lore !== p_id);
      gravar(); return null;
    },
    lore_gm_anexar: ({ p_lore, p_tipo, p_nome, p_mime, p_b64, p_html }) => {
      const d = ler();
      const a = { id: uid(), lore: p_lore, tipo: p_tipo, nome_arquivo: p_nome, mime: p_mime, tamanho: Math.floor((p_b64 || "").length * 3 / 4), arquivo_b64: p_b64, html_convertido: p_html, enviado_em: new Date().toISOString() };
      d.anexos = [...d.anexos.filter((x) => !(x.lore === p_lore && x.tipo === p_tipo)), a];
      gravar(); return semConteudo(a);
    },
    lore_gm_anexo: ({ p_lore, p_tipo }) => ler().anexos.find((a) => a.lore === p_lore && a.tipo === p_tipo) || null,
    lore_gm_remover_anexo: ({ p_lore, p_tipo }) => { const d = ler(); d.anexos = d.anexos.filter((a) => !(a.lore === p_lore && a.tipo === p_tipo)); gravar(); return null; },
    lore_gm_classificar: ({ p_lore, p_ids }) => {
      const d = ler(); const validos = new Set(d.jogadores.map((j) => j.id));
      d.lores = d.lores.map((l) => (l.id === p_lore ? { ...l, classificacoes: [...new Set(p_ids || [])].filter((x) => validos.has(x)) } : l));
      gravar(); return d.lores.find((l) => l.id === p_lore);
    },
  };
  return async (nome, args) => {
    if (!args?.p_chave) throw new AcessoNegado();
    const fn = f[nome]; if (!fn) throw new Error(`função desconhecida: ${nome}`);
    return fn(args);
  };
}

export function criarApiLores(supabase, storage) {
  const rpc = supabase ? rpcSupabase(supabase) : rpcLocal(storage);
  return {
    local: !supabase,
    estado: (chave) => rpc("lore_gm_estado", { p_chave: chave, p_campanha: "dod" }),
    salvar: (chave, tipo, dados) => rpc("lore_gm_salvar", { p_chave: chave, p_tipo: tipo, p_dados: dados }),
    apagar: (chave, tipo, id) => rpc("lore_gm_apagar", { p_chave: chave, p_tipo: tipo, p_id: id }),
    anexar: (chave, lore, tipo, nome, mime, b64) => rpc("lore_gm_anexar", { p_chave: chave, p_lore: lore, p_tipo: tipo, p_nome: nome, p_mime: mime, p_b64: b64, p_html: null }),
    anexo: (chave, lore, tipo) => rpc("lore_gm_anexo", { p_chave: chave, p_lore: lore, p_tipo: tipo }),
    removerAnexo: (chave, lore, tipo) => rpc("lore_gm_remover_anexo", { p_chave: chave, p_lore: lore, p_tipo: tipo }),
    classificar: (chave, lore, ids) => rpc("lore_gm_classificar", { p_chave: chave, p_lore: lore, p_ids: ids }),
  };
}

// Arquivo ↔ base64 (sem o prefixo data:).
export function arquivoParaBase64(arquivo) {
  return new Promise((ok, falha) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ""));
    r.onerror = () => falha(r.error || new Error("Não deu para ler o arquivo."));
    r.readAsDataURL(arquivo);
  });
}
export function baixarBase64(b64, mime, nome) {
  const bin = atob(b64 || "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: mime || "application/octet-stream" }));
  const a = document.createElement("a");
  a.href = url; a.download = nome || "lore"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const MIME_POR_EXT = { docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword", pdf: "application/pdf", odt: "application/vnd.oasis.opendocument.text", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
export function mimeDoArquivo(arquivo) {
  if (arquivo?.type) return arquivo.type;
  const ext = /\.([a-z0-9]+)$/i.exec(arquivo?.name || "")?.[1]?.toLowerCase();
  return MIME_POR_EXT[ext] || "application/octet-stream";
}
