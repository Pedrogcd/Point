// 15/12: Ameaças do DoD no banco (funções ameaca_gm_* de supabase/ameacas.sql),
// com a mesma chave do mestre das Lores. Sem Supabase (build local, testes
// do navegador), guarda uma cópia no próprio navegador.
import { AcessoNegado } from "./loresApi.js";

export { AcessoNegado };
export const CHAVE_LOCAL_AMEACAS = "dod-ameacas-local";

function rpcSupabase(supabase) {
  return async (nome, args) => {
    const { data, error } = await supabase.rpc(nome, args);
    if (error) {
      if (error.code === "42501" || /acesso negado/i.test(error.message || "")) throw new AcessoNegado();
      if (/function .* does not exist|Could not find the function/i.test(error.message || "")) throw new SemTabela();
      throw new Error(error.message || "Erro no banco.");
    }
    return data;
  };
}
export class SemTabela extends Error {
  constructor() { super("O banco ainda não tem a tabela das ameaças: rode o supabase/ameacas.sql."); this.name = "SemTabela"; }
}

const uuid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
function rpcLocal(storage = globalThis.localStorage) {
  const ler = () => { try { return JSON.parse(storage?.getItem(CHAVE_LOCAL_AMEACAS) || "[]") || []; } catch (e) { return []; } };
  const gravar = (l) => { try { storage?.setItem(CHAVE_LOCAL_AMEACAS, JSON.stringify(l)); } catch (e) { /* cheio */ } };
  const f = {
    ameaca_gm_listar: () => ler(),
    ameaca_gm_salvar: ({ p_dados }) => {
      const l = ler();
      const n = { ...p_dados, id: p_dados.id || uuid(), atualizado_em: new Date().toISOString() };
      gravar(l.some((x) => x.id === n.id) ? l.map((x) => (x.id === n.id ? n : x)) : [n, ...l]);
      return n;
    },
    ameaca_gm_apagar: ({ p_id }) => { gravar(ler().filter((x) => x.id !== p_id)); return null; },
  };
  return async (nome, args) => {
    if (!args?.p_chave) throw new AcessoNegado();
    return f[nome](args);
  };
}

export function criarApiAmeacas(supabase, storage) {
  const rpc = supabase ? rpcSupabase(supabase) : rpcLocal(storage);
  return {
    local: !supabase,
    listar: (chave) => rpc("ameaca_gm_listar", { p_chave: chave, p_campanha: "dod" }),
    salvar: (chave, dados) => rpc("ameaca_gm_salvar", { p_chave: chave, p_dados: dados }),
    apagar: (chave, id) => rpc("ameaca_gm_apagar", { p_chave: chave, p_id: id }),
  };
}
