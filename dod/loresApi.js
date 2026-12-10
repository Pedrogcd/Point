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
    mem = { mapas: [], jogadores: [], arquivos: [], ...(mem || {}) };
    return mem;
  };
  const gravar = () => { try { storage?.setItem(CHAVE_LOCAL, JSON.stringify(mem)); } catch (e) { /* arquivo grande: fica só na memória */ } };
  const semConteudo = ({ arquivo_b64, ...resto }) => resto;
  const validos = (ids) => [...new Set(ids || [])].filter((x) => ler().jogadores.some((j) => j.id === x));
  const tabela = { mapa: "mapas", jogador: "jogadores" };
  const f = {
    lore_gm_arquivos: () => { const d = ler(); return { mapas: d.mapas, jogadores: d.jogadores, arquivos: d.arquivos.map(semConteudo) }; },
    lore_gm_salvar: ({ p_tipo, p_dados }) => {
      const d = ler(); const t = tabela[p_tipo]; if (!t) throw new Error(`tipo inválido: ${p_tipo}`);
      const novo = { ...p_dados, id: p_dados.id || uid() };
      d[t] = d[t].some((x) => x.id === novo.id) ? d[t].map((x) => (x.id === novo.id ? { ...x, ...novo } : x)) : [...d[t], novo];
      gravar(); return d[t].find((x) => x.id === novo.id);
    },
    lore_gm_apagar: ({ p_tipo, p_id }) => {
      const d = ler(); const t = tabela[p_tipo]; if (!t) return null;
      d[t] = d[t].filter((x) => x.id !== p_id);
      if (p_tipo === "jogador") d.arquivos = d.arquivos.map((a) => ({ ...a, dono: a.dono === p_id ? null : a.dono, recebido_por: (a.recebido_por || []).filter((x) => x !== p_id) }));
      if (p_tipo === "mapa") d.arquivos = d.arquivos.map((a) => ({ ...a, mapa: a.mapa === p_id ? null : a.mapa }));
      gravar(); return null;
    },
    lore_gm_arquivo_enviar: ({ p_dados, p_b64 }) => {
      const d = ler();
      const a = { id: uid(), campanha: "dod", mapa: p_dados.mapa || null, dono: p_dados.dono || null, recebido_por: [], titulo: p_dados.titulo || "", nome_arquivo: p_dados.nome_arquivo || "", mime: p_dados.mime || "", tamanho: Math.floor((p_b64 || "").length * 3 / 4), arquivo_b64: p_b64, previa: p_dados.previa || "", dono_nome: p_dados.dono_nome || "", criado_em: new Date().toISOString() };
      d.arquivos = [...d.arquivos, a]; gravar(); return semConteudo(a);
    },
    lore_gm_arquivo_salvar: ({ p_dados }) => {
      const d = ler();
      d.arquivos = d.arquivos.map((a) => {
        if (a.id !== p_dados.id) return a;
        const n = { ...a };
        if ("titulo" in p_dados) n.titulo = p_dados.titulo;
        if ("mapa" in p_dados) n.mapa = p_dados.mapa || null;
        if ("dono" in p_dados) n.dono = p_dados.dono || null;
        if ("recebido_por" in p_dados) n.recebido_por = validos(p_dados.recebido_por);
        if ("previa" in p_dados) n.previa = p_dados.previa || "";
        if ("dono_nome" in p_dados) n.dono_nome = String(p_dados.dono_nome || "").trim().slice(0, 120);
        return n;
      });
      gravar(); return semConteudo(d.arquivos.find((a) => a.id === p_dados.id));
    },
    lore_gm_arquivo_baixar: ({ p_id }) => { const a = ler().arquivos.find((x) => x.id === p_id); return a ? { nome_arquivo: a.nome_arquivo, mime: a.mime, arquivo_b64: a.arquivo_b64 } : null; },
    lore_gm_arquivo_apagar: ({ p_id }) => { const d = ler(); d.arquivos = d.arquivos.filter((a) => a.id !== p_id); gravar(); return null; },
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
    estado: (chave) => rpc("lore_gm_arquivos", { p_chave: chave, p_campanha: "dod" }),
    salvar: (chave, tipo, dados) => rpc("lore_gm_salvar", { p_chave: chave, p_tipo: tipo, p_dados: dados }),
    apagar: (chave, tipo, id) => rpc("lore_gm_apagar", { p_chave: chave, p_tipo: tipo, p_id: id }),
    enviar: (chave, dados, b64) => rpc("lore_gm_arquivo_enviar", { p_chave: chave, p_dados: dados, p_b64: b64 }),
    salvarArquivo: (chave, dados) => rpc("lore_gm_arquivo_salvar", { p_chave: chave, p_dados: dados }),
    baixar: (chave, id) => rpc("lore_gm_arquivo_baixar", { p_chave: chave, p_id: id }),
    apagarArquivo: (chave, id) => rpc("lore_gm_arquivo_apagar", { p_chave: chave, p_id: id }),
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
