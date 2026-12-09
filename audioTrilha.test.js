import { test } from "node:test";
import assert from "node:assert/strict";
import { conferirArquivo, caminhoDoArquivo, urlDeTrilhaValida, normalizarFaixas, proximaFaixa, decidirAudio, formatarTamanho, formatarTempo, nomeDaFaixa, pastaDoSite, proximaAleatoria, duracaoTotal, formatarTotal } from "./audioTrilha.js";
import { VELHO_MS } from "./trilhaAoVivo.js";

const URL1 = "https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-dod/mx1-taverna.mp3";

test("conferirArquivo: tipo, extensão e limite de 15 MB", () => {
  assert.equal(conferirArquivo({ name: "a.mp3", type: "audio/mpeg", size: 1000 }).ok, true);
  assert.equal(conferirArquivo({ name: "a.m4a", type: "", size: 1000 }).tipo, "audio/mp4");
  assert.equal(conferirArquivo({ name: "a.ogg", type: "application/octet-stream", size: 10 }).tipo, "audio/ogg");
  assert.equal(conferirArquivo({ name: "foto.jpg", type: "image/jpeg", size: 10 }).ok, false);
  assert.match(conferirArquivo({ name: "grande.mp3", type: "audio/mpeg", size: 16 * 1024 * 1024 }).erro, /15 MB/);
  assert.equal(conferirArquivo({ name: "v.mp3", type: "audio/mpeg", size: 0 }).ok, false);
});

test("caminho, nome e pasta por site", () => {
  assert.equal(caminhoDoArquivo("dod", "Taverna do Dragão (loop).MP3", 36 ** 3), "trilha-point/1000-taverna-do-dragao-loop.mp3");
  assert.equal(caminhoDoArquivo("point", "x.ogg", 1).startsWith("trilha-point/"), true);
  assert.equal(nomeDaFaixa("01_Combate__final.mp3"), "01 Combate final");
  assert.equal(pastaDoSite("dod"), "trilha-point"); // compartilhada desde 09/12
});

test("só URLs das pastas de trilha do próprio Storage", () => {
  assert.equal(urlDeTrilhaValida(URL1), true);
  assert.equal(urlDeTrilhaValida("https://evil.com/a.mp3"), false);
  assert.equal(urlDeTrilhaValida(URL1.replace("trilha-dod", "emrys")), false);
  assert.equal(urlDeTrilhaValida(URL1 + "?x=<script>"), false);
  assert.deepEqual(normalizarFaixas([{ id: "a", nome: "Taverna", url: URL1, tamanho: 10 }, { url: "https://evil.com/x.mp3" }]), [{ id: "a", nome: "Taverna", url: URL1, tamanho: 10 }]);
});

test("proximaFaixa com repetir", () => {
  assert.equal(proximaFaixa(0, 3, "nao"), 1);
  assert.equal(proximaFaixa(2, 3, "nao"), null);
  assert.equal(proximaFaixa(2, 3, "playlist"), 0);
  assert.equal(proximaFaixa(0, 3, "playlist", -1), 2);
  assert.equal(proximaFaixa(1, 3, "faixa", 0), 1);
  assert.equal(proximaFaixa(0, 0, "playlist"), null);
});

test("decidirAudio", () => {
  const faixas = [{ id: "a", url: URL1 }, { id: "b", url: URL1 }];
  const e = { ativo: true, faixas, indice: 1, posicao: 10, tocando: true, t: 0 };
  const c = decidirAudio(e, null, 2000);
  assert.equal(c.tipo, "carregar"); assert.equal(c.faixa.id, "b"); assert.equal(c.posicao, 12);
  assert.equal(decidirAudio(e, { faixaId: "a", tempo: 12, tocando: true }, 2000).tipo, "carregar");
  assert.equal(decidirAudio(e, { faixaId: "b", tempo: 12.5, tocando: true }, 2000).tipo, "nada");
  assert.equal(decidirAudio(e, { faixaId: "b", tempo: 3, tocando: true }, 2000).tipo, "buscar");
  assert.equal(decidirAudio(e, { faixaId: "b", tempo: 12, tocando: false }, 2000).tipo, "tocar");
  assert.equal(decidirAudio({ ...e, tocando: false }, { faixaId: "b", tempo: 10, tocando: true }, 2000).tipo, "pausar");
  assert.equal(decidirAudio(e, { faixaId: "b", tempo: 12, tocando: true }, VELHO_MS + 1).tipo, "pausar");
  assert.equal(decidirAudio({ ativo: false }, null, 0).tipo, "nada");
});

test("formatos", () => {
  assert.equal(formatarTamanho(512 * 1024), "512 KB");
  assert.equal(formatarTamanho(23.4 * 1024 * 1024), "23,4 MB");
  assert.equal(formatarTempo(125.9), "2:05");
});

test("aleatório: não repete na volta e recomeça ou para", () => {
  assert.equal(proximaAleatoria(0, 0), null);
  assert.equal(proximaAleatoria(0, 1, [], "nao"), null);
  assert.equal(proximaAleatoria(0, 1), 0);
  assert.equal(proximaAleatoria(0, 3, [0, 1], "playlist", () => 0), 2);
  assert.equal(proximaAleatoria(2, 3, [0, 1, 2], "nao"), null);
  const r = proximaAleatoria(2, 3, [0, 1, 2], "playlist", () => 0.99);
  assert.ok(r === 0 || r === 1);
});

test("duração: total e formato", () => {
  assert.deepEqual(duracaoTotal([{ duracao: 100 }, { duracao: 65.4 }, {}]), { segundos: 165.4, faltam: 1 });
  assert.deepEqual(duracaoTotal(null), { segundos: 0, faltam: 0 });
  assert.equal(formatarTotal(165.4), "2:45");
  assert.equal(formatarTotal(3600 + 5 * 60 + 9), "1 h 05 min");
  const url = "https://ucadqfozmsflcrudnfee.supabase.co/storage/v1/object/public/retratos/trilha-dod/a.mp3";
  assert.equal(normalizarFaixas([{ url, duracao: 123.6 }])[0].duracao, 124);
  assert.equal(normalizarFaixas([{ url, duracao: -1 }])[0].duracao, undefined);
});
