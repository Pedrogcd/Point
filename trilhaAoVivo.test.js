import { test } from "node:test";
import assert from "node:assert/strict";
import { youtubeDoLink, normalizarTrilha, posicaoAgora, trilhaVelha, decidirSincronia, chaveDaTrilha, VELHO_MS } from "./trilhaAoVivo.js";

test("youtubeDoLink", () => {
  assert.deepEqual(youtubeDoLink("https://www.youtube.com/playlist?list=PLx_1"), { list: "PLx_1" });
  assert.deepEqual(youtubeDoLink("https://youtu.be/dQw4w9WgXcQ"), { videoId: "dQw4w9WgXcQ" });
  assert.deepEqual(youtubeDoLink("https://www.youtube.com/watch?v=abc&list=PL9"), { list: "PL9", videoId: "abc" });
  assert.equal(youtubeDoLink("https://open.spotify.com/playlist/x"), null);
  assert.equal(youtubeDoLink("https://youtube.com/watch?v=<script>"), null);
  assert.equal(chaveDaTrilha("dod"), "point-dod-trilha-ao-vivo");
});

test("Mix do YouTube vira o vídeo, em loop", () => {
  assert.deepEqual(youtubeDoLink("https://www.youtube.com/watch?v=TTYhbNVw0Cs&list=RDTTYhbNVw0Cs&start_radio=1"), { mix: true, videoId: "TTYhbNVw0Cs" });
  assert.deepEqual(youtubeDoLink("https://www.youtube.com/playlist?list=RDTTYhbNVw0Cs"), { mix: true, videoId: "TTYhbNVw0Cs" });
  assert.deepEqual(youtubeDoLink("https://music.youtube.com/playlist?list=RDCLAK5uy_abc"), { list: "RDCLAK5uy_abc" });
  assert.equal(youtubeDoLink("https://www.youtube.com/playlist?list=RDMMxyz"), null);
});

test("normalizarTrilha recusa lixo e link que não é do YouTube", () => {
  assert.deepEqual(normalizarTrilha(null), { ativo: false });
  assert.deepEqual(normalizarTrilha({ ativo: true, link: "https://evil.com" }), { ativo: false });
  const e = normalizarTrilha(JSON.stringify({ ativo: true, link: "https://www.youtube.com/playlist?list=PL1", videoId: "v1", indice: 2.7, posicao: -3, tocando: 1, t: 1000 }));
  assert.equal(e.list, "PL1"); assert.equal(e.indice, 2); assert.equal(e.posicao, 0); assert.equal(e.tocando, true);
});

test("posição anda com o relógio só tocando; estado velho", () => {
  const e = { ativo: true, posicao: 10, tocando: true, t: 1000 };
  assert.equal(posicaoAgora(e, 6000), 15);
  assert.equal(posicaoAgora({ ...e, tocando: false }, 99999), 10);
  assert.equal(trilhaVelha(e, 1000 + VELHO_MS + 1), true);
  assert.equal(trilhaVelha({ ...e, tocando: false }, 1e12), false);
});

test("decidirSincronia", () => {
  const e = { ativo: true, list: "PL1", videoId: "v2", indice: 1, posicao: 30, tocando: true, t: 0 };
  assert.equal(decidirSincronia(e, null, 0).tipo, "carregar");
  const snap = { carregado: "PL1|", videoId: "v2", tempo: 30, tocando: true };
  assert.equal(decidirSincronia(e, snap, 1000).tipo, "nada"); // 31 vs 30: dentro da tolerância
  assert.equal(decidirSincronia(e, { ...snap, videoId: "v1" }, 0).tipo, "trocarFaixa");
  const b = decidirSincronia(e, { ...snap, tempo: 5 }, 0);
  assert.equal(b.tipo, "buscar"); assert.equal(b.posicao, 30);
  assert.equal(decidirSincronia(e, { ...snap, tocando: false }, 0).tipo, "tocar");
  assert.equal(decidirSincronia({ ...e, tocando: false }, snap, 0).tipo, "pausar");
  assert.equal(decidirSincronia({ ativo: false }, snap, 0).tipo, "pausar");
  assert.equal(decidirSincronia(e, snap, VELHO_MS + 1).tipo, "pausar"); // GM sumiu
  // vídeo único: chave pelo id
  assert.equal(decidirSincronia({ ativo: true, list: null, videoId: "x", posicao: 0, tocando: false, t: 0 }, null, 0).chave, "|x");
});

test("normalizarTrilha com arquivos", () => {
  const url = "https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-point/a1-x.mp3";
  const e = normalizarTrilha({ ativo: true, fonte: "arquivos", faixas: [{ id: "a", url }], indice: 9, tocando: true, t: 5, repetir: "faixa", volumeGm: 3 });
  assert.equal(e.fonte, "arquivos"); assert.equal(e.indice, 0); assert.equal(e.repetir, "faixa"); assert.equal(e.volumeGm, 1);
  assert.deepEqual(normalizarTrilha({ ativo: true, fonte: "arquivos", faixas: [{ url: "https://evil.com/x.mp3" }] }), { ativo: false });
});
