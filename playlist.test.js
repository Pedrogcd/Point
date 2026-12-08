import { test } from "node:test";
import assert from "node:assert/strict";
import { embedDaPlaylist, normalizarPlaylists, chaveDasPlaylists } from "./playlist.js";

test("Spotify: playlist, intl e código de incorporar", () => {
  const a = embedDaPlaylist("https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS?si=abc");
  assert.equal(a.plataforma, "spotify");
  assert.equal(a.url, "https://open.spotify.com/embed/playlist/37i9dQZF1DX8Uebhn9wzrS?utm_source=generator&theme=0");
  assert.equal(embedDaPlaylist("https://open.spotify.com/intl-pt/album/4aawyAB9vmqN3uQ7FjRGTy").tipo, "album");
  const iframe = '<iframe style="border-radius:12px" src="https://open.spotify.com/embed/playlist/abc123?utm_source=generator" width="100%"></iframe>';
  assert.equal(embedDaPlaylist(iframe).url, "https://open.spotify.com/embed/playlist/abc123?utm_source=generator&theme=0");
  assert.equal(embedDaPlaylist("https://open.spotify.com/track/xyz").altura, 152);
});

test("YouTube: playlist, vídeo, youtu.be e YouTube Music", () => {
  assert.equal(embedDaPlaylist("https://www.youtube.com/playlist?list=PLabc_-1").url, "https://www.youtube.com/embed/videoseries?list=PLabc_-1");
  assert.equal(embedDaPlaylist("https://music.youtube.com/playlist?list=OLAK5uy").tipo, "playlist");
  assert.equal(embedDaPlaylist("https://youtu.be/dQw4w9WgXcQ").url, "https://www.youtube.com/embed/dQw4w9WgXcQ");
  assert.equal(embedDaPlaylist("youtube.com/watch?v=dQw4w9WgXcQ").tipo, "video");
});

test("Mix do YouTube incorpora o vídeo", () => {
  const m = embedDaPlaylist("https://www.youtube.com/watch?v=TTYhbNVw0Cs&list=RDTTYhbNVw0Cs&start_radio=1");
  assert.equal(m.url, "https://www.youtube.com/embed/TTYhbNVw0Cs?loop=1&playlist=TTYhbNVw0Cs");
  assert.equal(m.mix, true);
});

test("SoundCloud, Deezer e Apple Music", () => {
  const s = embedDaPlaylist("https://soundcloud.com/artista/sets/trilha-rpg");
  assert.equal(s.tipo, "playlist");
  assert.ok(s.url.startsWith("https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartista%2Fsets%2Ftrilha-rpg"));
  assert.equal(embedDaPlaylist("https://www.deezer.com/br/playlist/1234567").url, "https://widget.deezer.com/widget/dark/playlist/1234567");
  assert.equal(embedDaPlaylist("https://music.apple.com/br/playlist/rpg/pl.u-abc").url, "https://embed.music.apple.com/br/playlist/rpg/pl.u-abc");
});

test("recusa link desconhecido ou malicioso", () => {
  assert.equal(embedDaPlaylist(""), null);
  assert.equal(embedDaPlaylist("https://evil.com/playlist/1"), null);
  assert.equal(embedDaPlaylist("javascript:alert(1)"), null);
  assert.equal(embedDaPlaylist('<iframe src="https://evil.com/x"></iframe>'), null);
  assert.equal(embedDaPlaylist("https://open.spotify.com/playlist/a\"b"), null);
});

test("normalizarPlaylists e chaves por site", () => {
  const l = normalizarPlaylists(JSON.stringify([{ id: "1", nome: " Combate ", link: "https://youtu.be/dQw4w9WgXcQ" }, { nome: "x", link: "https://evil.com" }, null]));
  assert.deepEqual(l, [{ id: "1", nome: "Combate", link: "https://youtu.be/dQw4w9WgXcQ" }]);
  assert.deepEqual(normalizarPlaylists("lixo"), []);
  assert.equal(chaveDasPlaylists("dod"), "point-dod-playlists");
  assert.equal(chaveDasPlaylists("point"), "point-playlists");
});

test("playlists do site (arquivos) passam pela normalização", () => {
  const url = "https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-dod/a1-taverna.mp3";
  const l = normalizarPlaylists([{ id: "x", nome: "Taverna", tipo: "arquivos", faixas: [{ id: "f1", nome: "T", url }, { url: "https://evil.com/a.mp3" }] }, { id: "y", tipo: "arquivos" }]);
  assert.equal(l.length, 2);
  assert.deepEqual(l[0].faixas, [{ id: "f1", nome: "T", url }]);
  assert.deepEqual(l[1].faixas, []);
});
