// Trilha ao vivo (08/12): o GM toca uma playlist/vídeo do YouTube "para
// todos" e os jogadores com o site aberto seguem junto. O estado fica no
// point_kv (uma chave por site), que já chega aos outros aparelhos pelo
// Realtime do Supabase; quem entra depois calcula o ponto certo pelo
// relógio. Aqui só a parte pura (testável); o player está em
// PlayerPlaylist.jsx.

import { normalizarFaixas, REPETIR } from "./audioTrilha.js";

export const BATIDA_MS = 20000; // o GM republica o estado enquanto toca
export const VELHO_MS = 75000; // sem batida por isso, o GM saiu
export const TOLERANCIA_S = 2.5; // diferença aceitável antes de pular

export function chaveDaTrilha(site) {
  return site === "dod" ? "point-dod-trilha-ao-vivo" : "point-trilha-ao-vivo";
}

const ID_OK = /^[A-Za-z0-9_-]{1,64}$/;

// "Mix" do YouTube (list=RD..., o "start_radio"): gerado na hora para cada
// pessoa, não funciona no player incorporado (toca um pedaço e para). As
// playlists de álbum do YouTube Music (RDCLAK...) são playlists de verdade.
export function ehMix(list) {
  return /^RD/.test(list || "") && !/^RDCLAK/.test(list || "");
}

// Link do YouTube -> { list, videoId } (um dos dois pode faltar).
export function youtubeDoLink(link) {
  let texto = String(link || "").trim();
  if (!texto) return null;
  if (!/^https?:\/\//i.test(texto)) texto = "https://" + texto;
  let u;
  try { u = new URL(texto); } catch (e) { return null; }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  if (!["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) return null;
  const partes = u.pathname.split("/").filter(Boolean);
  const list = u.searchParams.get("list");
  let videoId = host === "youtu.be" ? partes[0] : u.searchParams.get("v");
  if (!videoId && partes[0] === "embed" && partes[1] !== "videoseries") videoId = partes[1];
  const r = {};
  if (ehMix(list)) {
    // Mix: toca o vídeo do link (ou o que deu origem ao mix), em loop.
    if (!videoId && /^RD[A-Za-z0-9_-]{11}$/.test(list)) videoId = list.slice(2);
    r.mix = true;
  } else if (ID_OK.test(list || "")) r.list = list;
  if (ID_OK.test(videoId || "")) r.videoId = videoId;
  if (!r.list && !r.videoId) return null;
  return r;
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
      volumeGm: Math.min(1, Math.max(0, num(e.volumeGm, 1))),
    };
  }
  const yt = youtubeDoLink(e.link);
  if (!yt) return { ativo: false };
  return {
    ativo: true,
    dono: String(e.dono || ""),
    nome: String(e.nome || "Trilha"),
    link: String(e.link),
    list: yt.list || null,
    videoId: ID_OK.test(e.videoId || "") ? e.videoId : yt.videoId || null,
    indice: Math.max(0, Math.floor(num(e.indice))),
    posicao: Math.max(0, num(e.posicao)),
    tocando: Boolean(e.tocando),
    t: num(e.t),
  };
}

export function trilhaVelha(estado, agora) {
  return Boolean(estado?.ativo && estado.tocando && agora - estado.t > VELHO_MS);
}

export function posicaoAgora(estado, agora) {
  if (!estado?.ativo) return 0;
  if (!estado.tocando) return estado.posicao;
  return estado.posicao + Math.max(0, agora - estado.t) / 1000;
}

// Decide o que o player de quem segue deve fazer agora.
// snap: { carregado: "list|videoId" | null, videoId, tempo, tocando }
// Devolve { tipo: "nada" | "carregar" | "trocarFaixa" | "buscar" | "tocar" | "pausar", ... }
export function decidirSincronia(estado, snap, agora) {
  if (!estado?.ativo || trilhaVelha(estado, agora)) {
    return snap?.tocando ? { tipo: "pausar" } : { tipo: "nada" };
  }
  const alvo = posicaoAgora(estado, agora);
  const chave = `${estado.list || ""}|${estado.list ? "" : estado.videoId || ""}`;
  if (!snap || snap.carregado !== chave) {
    return { tipo: "carregar", chave, list: estado.list, videoId: estado.videoId, indice: estado.indice, posicao: alvo, tocar: estado.tocando };
  }
  if (estado.videoId && snap.videoId && snap.videoId !== estado.videoId) {
    return { tipo: "trocarFaixa", indice: estado.indice, videoId: estado.videoId, posicao: alvo, tocar: estado.tocando };
  }
  if (Math.abs((snap.tempo || 0) - alvo) > TOLERANCIA_S && (estado.tocando || Math.abs((snap.tempo || 0) - alvo) > 1)) {
    return { tipo: "buscar", posicao: alvo, tocar: estado.tocando };
  }
  if (estado.tocando && !snap.tocando) return { tipo: "tocar" };
  if (!estado.tocando && snap.tocando) return { tipo: "pausar" };
  return { tipo: "nada" };
}
