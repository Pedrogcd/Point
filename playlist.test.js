import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizarPlaylists, chaveDasPlaylists } from "./playlist.js";

const url = "https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-dod/a1-taverna.mp3";

test("só playlists de músicas do site; links de plataforma são ignorados", () => {
  const l = normalizarPlaylists([
    { id: "x", nome: "Taverna", tipo: "arquivos", faixas: [{ id: "f1", nome: "T", url }, { url: "https://evil.com/a.mp3" }] },
    { id: "y", tipo: "arquivos" },
    { id: "z", nome: "Spotify", link: "https://open.spotify.com/playlist/abc" },
    null,
  ]);
  assert.equal(l.length, 2);
  assert.deepEqual(l[0].faixas, [{ id: "f1", nome: "T", url }]);
  assert.deepEqual(l[1], { id: "y", nome: "Playlist", tipo: "arquivos", faixas: [] });
});

test("entrada inválida e chaves por site", () => {
  assert.deepEqual(normalizarPlaylists("lixo"), []);
  assert.deepEqual(normalizarPlaylists({}), []);
  assert.equal(chaveDasPlaylists("dod"), "point-dod-playlists");
  assert.equal(chaveDasPlaylists("point"), "point-playlists");
});
