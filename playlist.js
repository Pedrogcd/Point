import { normalizarFaixas } from "./audioTrilha.js";

// Trilha sonora: lista de playlists guardada no banco (point_kv, uma chave
// por site). Cada playlist: { id, nome, tipo: "arquivos", faixas } com as
// músicas enviadas ao site pelo GM (ver audioTrilha.js).
export function normalizarPlaylists(bruto) {
  let lista = bruto;
  if (typeof bruto === "string") { try { lista = JSON.parse(bruto); } catch (e) { lista = []; } }
  if (!Array.isArray(lista)) return [];
  return lista
    // 08/12: só playlists de músicas enviadas ao site (links de Spotify,
    // YouTube etc. foram retirados a pedido do Pedro e são ignorados).
    .filter((p) => p && p.tipo === "arquivos")
    .map((p, i) => ({ id: String(p.id || `pl-${i}`), nome: String(p.nome || "").trim() || "Playlist", tipo: "arquivos", faixas: normalizarFaixas(p.faixas) }));
}

// 09/12 (pedido do Pedro): Point e DoD usam as mesmas playlists e músicas.
// Só o "tocar para todos" continua separado por site (trilhaAoVivo.js).
export function chaveDasPlaylists() {
  return "point-playlists";
}

// ---- edição pelo GM (09/12) ----
// Tudo devolve uma lista nova; entrada inválida devolve a mesma lista.
export function renomearPlaylist(lista, id, nome) {
  const n = String(nome || "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!n) return lista;
  return lista.map((p) => (p.id === id ? { ...p, nome: n } : p));
}

export function renomearFaixa(lista, playlistId, faixaId, nome) {
  const n = String(nome || "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!n) return lista;
  return lista.map((p) => (p.id === playlistId ? { ...p, faixas: p.faixas.map((f) => (f.id === faixaId ? { ...f, nome: n } : f)) } : p));
}

function inserirAntes(faixas, faixa, antesDe) {
  const i = antesDe ? faixas.findIndex((f) => f.id === antesDe) : -1;
  return i < 0 ? [...faixas, faixa] : [...faixas.slice(0, i), faixa, ...faixas.slice(i)];
}

// Move uma faixa para outra playlist (ou para outro ponto da mesma), antes
// da faixa `antesDe` (ou no fim). O arquivo continua o mesmo: só muda de
// lista. Se o destino já tem a mesma música, ela só sai da origem.
export function moverFaixa(lista, deId, faixaId, paraId, antesDe = null) {
  const de = lista.find((p) => p.id === deId);
  const faixa = de?.faixas.find((f) => f.id === faixaId);
  const para = lista.find((p) => p.id === paraId);
  if (!faixa || !para || antesDe === faixaId) return lista;
  if (deId === paraId) {
    const resto = de.faixas.filter((f) => f.id !== faixaId);
    return lista.map((p) => (p.id === deId ? { ...p, faixas: inserirAntes(resto, faixa, antesDe) } : p));
  }
  const repetida = para.faixas.some((f) => f.url === faixa.url);
  const nova = para.faixas.some((f) => f.id === faixa.id) ? { ...faixa, id: `${faixa.id}-m`.slice(0, 40) } : faixa;
  return lista.map((p) => {
    if (p.id === deId) return { ...p, faixas: p.faixas.filter((f) => f.id !== faixaId) };
    if (p.id === paraId && !repetida) return { ...p, faixas: inserirAntes(p.faixas, nova, antesDe) };
    return p;
  });
}

// Reordena as playlists: põe `id` antes de `antesDe` (ou no fim).
export function moverPlaylist(lista, id, antesDe = null) {
  const p = lista.find((x) => x.id === id);
  if (!p || id === antesDe) return lista;
  const resto = lista.filter((x) => x.id !== id);
  const i = antesDe ? resto.findIndex((x) => x.id === antesDe) : -1;
  return i < 0 ? [...resto, p] : [...resto.slice(0, i), p, ...resto.slice(i)];
}

// Arquivos da pasta do site que nenhuma playlist usa (09/12). `arquivos`:
// [{ path, url, tamanho, nome }] do Storage. Devolve com `nomeFaixa`.
export function arquivosSemPlaylist(arquivos, lista) {
  const usados = new Set((lista || []).flatMap((p) => (p.faixas || []).flatMap((f) => [f.url, f.path].filter(Boolean))));
  return (arquivos || [])
    .filter((a) => a && !usados.has(a.url) && !usados.has(a.path))
    .map((a) => ({ ...a, nomeFaixa: String(a.nome || "").replace(/\.[^.]+$/, "").replace(/^[a-z0-9]{6,10}-/, "").replace(/-+/g, " ").trim() || "Faixa" }));
}
