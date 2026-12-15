// 15/12/2026 (Pedro): campanhas na aba Fichas do DoD. As seções ficam num
// objeto só ({ id: ID_CAMPANHAS, tipo: "campanhas", lista: [{ id, nome }] })
// na mesma tabela das fichas; cada ficha guarda `campanha` (id da seção).
// Ficha sem campanha (ou de uma seção apagada) fica em "Sem campanha".

export const ID_CAMPANHAS = "fichas:campanhas";
export const TIPO_CAMPANHAS = "campanhas";

export function normalizarCampanhas(obj) {
  const vistos = new Set();
  return (Array.isArray(obj?.lista) ? obj.lista : [])
    .filter((c) => c && typeof c.id === "string" && !vistos.has(c.id) && vistos.add(c.id))
    .map((c) => ({ id: c.id, nome: String(c.nome || "").trim().slice(0, 60) || "Sem nome" }));
}

export const objetoDasCampanhas = (lista) => ({ id: ID_CAMPANHAS, tipo: TIPO_CAMPANHAS, ordem: -9990, lista });

export function novaCampanha(lista, nome, id) {
  const n = String(nome || "").trim().slice(0, 60);
  return n ? [...lista, { id, nome: n }] : lista;
}
export function renomearCampanha(lista, id, nome) {
  const n = String(nome || "").trim().slice(0, 60);
  return n ? lista.map((c) => (c.id === id ? { ...c, nome: n } : c)) : lista;
}
export const excluirCampanha = (lista, id) => lista.filter((c) => c.id !== id);
// Fichas que precisam sair da campanha apagada.
export const fichasDaCampanha = (fichas, id) => (fichas || []).filter((f) => f.campanha === id);

// Seções na ordem das campanhas; "Sem campanha" por último (só se tiver ficha
// ou se não houver nenhuma campanha).
export function gruposDeFichas(fichas, lista) {
  const ids = new Set(lista.map((c) => c.id));
  const grupos = lista.map((c) => ({ campanha: c, fichas: (fichas || []).filter((f) => f.campanha === c.id) }));
  const soltas = (fichas || []).filter((f) => !f.campanha || !ids.has(f.campanha));
  if (soltas.length || !lista.length) grupos.push({ campanha: null, fichas: soltas });
  return grupos;
}

export const moverCampanha = (lista, id, delta) => {
  const i = lista.findIndex((c) => c.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= lista.length) return lista;
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  return nova;
};
