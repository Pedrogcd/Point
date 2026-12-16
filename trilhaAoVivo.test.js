import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizarTrilha, posicaoAgora, trilhaVelha, chaveDaTrilha, VELHO_MS } from "./trilhaAoVivo.js";

const url = "https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-point/a1-x.mp3";

test("chave por site", () => {
  assert.equal(chaveDaTrilha("dod"), "point-dod-trilha-ao-vivo");
  assert.equal(chaveDaTrilha("point"), "point-trilha-ao-vivo");
});

test("normalizarTrilha só aceita músicas do site", () => {
  assert.deepEqual(normalizarTrilha(null), { ativo: false });
  const e = normalizarTrilha(JSON.stringify({ ativo: true, fonte: "arquivos", faixas: [{ id: "a", url }], indice: 9, posicao: -3, tocando: 1, t: 5, repetir: "faixa", volumeGm: 3 }));
  assert.equal(e.fonte, "arquivos"); assert.equal(e.indice, 0); assert.equal(e.posicao, 0); assert.equal(e.tocando, true);
  assert.equal(e.repetir, "faixa"); assert.equal(e.volumeGm, 1);
  assert.deepEqual(normalizarTrilha({ ativo: true, fonte: "arquivos", faixas: [{ url: "https://evil.com/x.mp3" }] }), { ativo: false });
  // transmissão antiga do YouTube: ignorada
  assert.deepEqual(normalizarTrilha({ ativo: true, link: "https://www.youtube.com/playlist?list=PL1", tocando: true }), { ativo: false });
});

test("posição anda com o relógio só tocando; estado velho", () => {
  const e = { ativo: true, posicao: 10, tocando: true, t: 1000 };
  assert.equal(posicaoAgora(e, 6000), 15);
  assert.equal(posicaoAgora({ ...e, tocando: false }, 99999), 10);
  assert.equal(trilhaVelha(e, 1000 + VELHO_MS + 1), true);
  assert.equal(trilhaVelha({ ...e, tocando: false }, 1e12), false);
});

test("volume para todos começa na metade quando não vem no estado (16/12)", async () => {
  const { normalizarTrilha, VOLUME_GM_PADRAO } = await import("./trilhaAoVivo.js");
  assert.equal(VOLUME_GM_PADRAO, 0.5);
  const e = normalizarTrilha(JSON.stringify({ ativo: true, fonte: "arquivos", faixas: [{ id: "a", url }] }));
  assert.equal(e.volumeGm, 0.5);
});
