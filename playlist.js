import { normalizarFaixas } from "./audioTrilha.js";

// Trilha sonora (08/12, pedido do Pedro): o GM cola o link de uma playlist
// de plataforma de áudio e o app mostra o player oficial da plataforma
// (iframe). Aqui fica só a parte pura: reconhecer o link e montar a URL de
// incorporação. Só hosts conhecidos viram iframe (nada de URL arbitrária).

export const PLATAFORMAS = {
  spotify: { nome: "Spotify", cor: "#1DB954" },
  youtube: { nome: "YouTube", cor: "#FF3D3D" },
  soundcloud: { nome: "SoundCloud", cor: "#FF7A1A" },
  deezer: { nome: "Deezer", cor: "#A238FF" },
  apple: { nome: "Apple Music", cor: "#FA4D6B" },
};

// Aceita o link copiado ("Compartilhar > Copiar link") ou o código <iframe>
// de "Incorporar" de cada plataforma.
export function embedDaPlaylist(entrada) {
  let texto = String(entrada || "").trim();
  if (!texto) return null;
  const src = texto.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
  if (src) texto = src[1];
  if (!/^https?:\/\//i.test(texto)) texto = "https://" + texto;
  let u;
  try { u = new URL(texto); } catch (e) { return null; }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const partes = u.pathname.split("/").filter(Boolean);

  if (host === "open.spotify.com") {
    const p = partes[0] === "embed" ? partes.slice(1) : partes;
    const sem = /^intl-/.test(p[0] || "") ? p.slice(1) : p;
    const [tipo, id] = sem;
    if (!["playlist", "album", "track", "artist", "episode", "show"].includes(tipo) || !/^[A-Za-z0-9]+$/.test(id || "")) return null;
    return { plataforma: "spotify", tipo, url: `https://open.spotify.com/embed/${tipo}/${id}?utm_source=generator&theme=0`, altura: tipo === "track" || tipo === "episode" ? 152 : 352 };
  }

  if (["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
    let lista = u.searchParams.get("list");
    const ok = (s) => /^[A-Za-z0-9_-]+$/.test(s || "");
    // Mix do YouTube (list=RD...): não funciona incorporado; toca o vídeo.
    if (/^RD/.test(lista || "") && !/^RDCLAK/.test(lista || "")) {
      const v = u.searchParams.get("v") || (/^RD[A-Za-z0-9_-]{11}$/.test(lista) ? lista.slice(2) : null);
      if (ok(v)) return { plataforma: "youtube", tipo: "video", mix: true, url: `https://www.youtube.com/embed/${v}?loop=1&playlist=${v}`, altura: 220 };
      lista = null;
    }
    if (ok(lista)) return { plataforma: "youtube", tipo: "playlist", url: `https://www.youtube.com/embed/videoseries?list=${lista}`, altura: 220 };
    let video = host === "youtu.be" ? partes[0] : u.searchParams.get("v");
    if (!video && partes[0] === "embed") video = partes[1];
    if (ok(video)) return { plataforma: "youtube", tipo: "video", url: `https://www.youtube.com/embed/${video}`, altura: 220 };
    return null;
  }

  if (host === "w.soundcloud.com") {
    const interno = u.searchParams.get("url");
    return interno ? embedDaPlaylist(interno) : null;
  }
  if (host === "soundcloud.com" || host === "m.soundcloud.com" || host === "api.soundcloud.com") {
    if (partes.length < 1) return null;
    const ehLista = partes.includes("sets") || partes[0] === "playlists";
    const alvo = `https://${host === "api.soundcloud.com" ? host : "soundcloud.com"}/${partes.join("/")}`;
    return { plataforma: "soundcloud", tipo: ehLista ? "playlist" : "track", url: `https://w.soundcloud.com/player/?url=${encodeURIComponent(alvo)}&color=%23d9a441&visual=false&show_comments=false`, altura: ehLista ? 360 : 166 };
  }

  if (host === "deezer.com" || host === "widget.deezer.com") {
    const p = partes.filter((x) => !/^[a-z]{2}$/.test(x) && x !== "widget" && x !== "dark" && x !== "light");
    const [tipo, id] = p;
    if (!["playlist", "album", "track", "artist"].includes(tipo) || !/^\d+$/.test(id || "")) return null;
    return { plataforma: "deezer", tipo, url: `https://widget.deezer.com/widget/dark/${tipo}/${id}`, altura: tipo === "track" ? 150 : 320 };
  }

  if (host === "music.apple.com" || host === "embed.music.apple.com") {
    if (partes.length < 2) return null;
    const tipo = partes.includes("playlist") ? "playlist" : partes.includes("album") ? "album" : "musica";
    return { plataforma: "apple", tipo, url: `https://embed.music.apple.com/${partes.join("/")}${u.search}`, altura: tipo === "musica" ? 175 : 450 };
  }
  return null;
}

// Lista guardada no banco: [{ id, nome, link }] ou, para as playlists "do
// site" (arquivos enviados pelo GM), { id, nome, tipo: "arquivos", faixas }.
export function normalizarPlaylists(bruto) {
  let lista = bruto;
  if (typeof bruto === "string") { try { lista = JSON.parse(bruto); } catch (e) { lista = []; } }
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((p) => p && (p.tipo === "arquivos" || (typeof p.link === "string" && embedDaPlaylist(p.link))))
    .map((p, i) => (p.tipo === "arquivos"
      ? { id: String(p.id || `pl-${i}`), nome: String(p.nome || "").trim() || "Playlist", tipo: "arquivos", faixas: normalizarFaixas(p.faixas) }
      : { id: String(p.id || `pl-${i}`), nome: String(p.nome || "").trim() || "Playlist", link: p.link.trim() }));
}

export function chaveDasPlaylists(site) {
  return site === "dod" ? "point-dod-playlists" : "point-playlists";
}
