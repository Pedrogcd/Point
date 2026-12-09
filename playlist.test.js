import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizarPlaylists, chaveDasPlaylists, renomearPlaylist, renomearFaixa, moverFaixa, moverPlaylist, arquivosSemPlaylist } from "./playlist.js";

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
  assert.equal(chaveDasPlaylists("dod"), "point-playlists"); // compartilhadas desde 09/12
  assert.equal(chaveDasPlaylists("point"), "point-playlists");
});

const u = (n) => `https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-dod/${n}.mp3`;
const base = () => [
  { id: "a", nome: "Batalha", tipo: "arquivos", faixas: [{ id: "1", nome: "Um", url: u("1") }, { id: "2", nome: "Dois", url: u("2") }, { id: "3", nome: "Tres", url: u("3") }] },
  { id: "b", nome: "Taverna", tipo: "arquivos", faixas: [{ id: "9", nome: "Nove", url: u("9") }] },
];

test("renomear playlist e faixa", () => {
  const l = base();
  assert.equal(renomearPlaylist(l, "b", "  Taverna   do Porto ")[1].nome, "Taverna do Porto");
  assert.equal(renomearPlaylist(l, "b", "   "), l);
  assert.equal(renomearFaixa(l, "a", "2", "Duelo")[0].faixas[1].nome, "Duelo");
  assert.equal(renomearFaixa(l, "a", "2", ""), l);
});

test("mover faixa entre playlists e dentro da mesma", () => {
  const l = moverFaixa(base(), "a", "2", "b");
  assert.deepEqual(l[0].faixas.map((f) => f.id), ["1", "3"]);
  assert.deepEqual(l[1].faixas.map((f) => f.id), ["9", "2"]);
  assert.deepEqual(moverFaixa(base(), "a", "3", "b", "9")[1].faixas.map((f) => f.id), ["3", "9"]);
  assert.deepEqual(moverFaixa(base(), "a", "3", "a", "1")[0].faixas.map((f) => f.id), ["3", "1", "2"]);
  assert.deepEqual(moverFaixa(base(), "a", "1", "a")[0].faixas.map((f) => f.id), ["2", "3", "1"]);
  // destino já tem a mesma música: só sai da origem
  const d = base(); d[1].faixas.push({ id: "x", nome: "Um", url: u("1") });
  const m = moverFaixa(d, "a", "1", "b");
  assert.equal(m[0].faixas.length, 2); assert.equal(m[1].faixas.length, 2);
  // id repetido no destino ganha outro id
  const e = base(); e[1].faixas.push({ id: "2", nome: "Outra", url: u("7") });
  assert.deepEqual(moverFaixa(e, "a", "2", "b")[1].faixas.map((f) => f.id), ["9", "2", "2-m"]);
  assert.equal(moverFaixa(base(), "a", "zz", "b").length, 2);
});

test("reordenar playlists", () => {
  assert.deepEqual(moverPlaylist(base(), "b", "a").map((p) => p.id), ["b", "a"]);
  assert.deepEqual(moverPlaylist(base(), "a").map((p) => p.id), ["b", "a"]);
});

test("arquivos do site sem playlist", () => {
  const l = base();
  const soltos = arquivosSemPlaylist([
    { path: "trilha-dod/1.mp3", url: u("1"), tamanho: 10, nome: "1.mp3" },
    { path: "trilha-dod/mj4k2x9a-combate-final.mp3", url: u("cf"), tamanho: 20, nome: "mj4k2x9a-combate-final.mp3" },
  ], l);
  assert.equal(soltos.length, 1);
  assert.equal(soltos[0].nomeFaixa, "combate final");
  assert.deepEqual(arquivosSemPlaylist(null, l), []);
});
