// Trilha ao vivo (08/12): o GM toca uma playlist de músicas do site "para
// todos" e os jogadores com o site aberto seguem junto. O estado fica no
// point_kv (uma chave por site), que já chega aos outros aparelhos pelo
// Realtime do Supabase; quem entra depois calcula o ponto certo pelo
// relógio. Aqui só a parte pura (testável); o player está em
// PlayerPlaylist.jsx.

import { normalizarFaixas, REPETIR } from "./audioTrilha.js";

// 16/12 (Pedro): "Volume para todos" começa sempre na metade.
export const VOLUME_GM_PADRAO = 0.5;

export const BATIDA_MS = 20000; // o GM republica o estado enquanto toca
export const VELHO_MS = 75000; // sem batida por isso, o GM saiu
export const TOLERANCIA_S = 2.5; // diferença aceitável antes de pular

export function chaveDaTrilha(site) {
  return site === "dod" ? "point-dod-trilha-ao-vivo" : "point-trilha-ao-vivo";
}

export function normalizarTrilha(bruto) {
  let e = bruto;
  if (typeof e === "string") { try { e = JSON.parse(e); } catch (er) { e = null; } }
  if (!e || typeof e !== "object" || !e.ativo) return { ativo: false };
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  if (e.fonte === "arquivos") {
    // Trilha com arquivos enviados ao site (audioTrilha.js).
    const faixas = normalizarFaixas(e.faixas);
    if (!faixas.length) return { ativo: false };
    return {
      ativo: true,
      fonte: "arquivos",
      dono: String(e.dono || ""),
      nome: String(e.nome || "Trilha"),
      playlistId: String(e.playlistId || ""),
      faixas,
      indice: Math.min(faixas.length - 1, Math.max(0, Math.floor(num(e.indice)))),
      posicao: Math.max(0, num(e.posicao)),
      tocando: Boolean(e.tocando),
      t: num(e.t),
      repetir: REPETIR.includes(e.repetir) ? e.repetir : "playlist",
      volumeGm: Math.min(1, Math.max(0, num(e.volumeGm, VOLUME_GM_PADRAO))),
    };
  }
  return { ativo: false };
}

export function trilhaVelha(estado, agora) {
  return Boolean(estado?.ativo && estado.tocando && agora - estado.t > VELHO_MS);
}

export function posicaoAgora(estado, agora) {
  if (!estado?.ativo) return 0;
  if (!estado.tocando) return estado.posicao;
  return estado.posicao + Math.max(0, agora - estado.t) / 1000;
}
