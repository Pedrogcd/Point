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

export function chaveDasPlaylists(site) {
  return site === "dod" ? "point-dod-playlists" : "point-playlists";
}
