import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lerBiblioteca, registrarImagem, renomearImagem, tirarImagem, podeApagarDoSite, ehArquivoDaMesa, npcsComImagem,
  salvarNpc, tirarNpc, npcsParaMesa, cartaoDoNpc, normalizarNpc, MAX_IMAGENS, PREFIXO_NPC, LOCAL_PADRAO,
} from "./biblioteca.js";

const base = "https://x.supabase.co/storage/v1/object/public/retratos/";
const vazio = () => lerBiblioteca(null);

test("lerBiblioteca: descarta lixo, URL perigosa e repetidos", () => {
  const d = lerBiblioteca(JSON.stringify({
    imagens: [{ url: `${base}mesa/a.jpg`, nome: "A", origem: "colada" }, { url: "javascript:alert(1)" }, { url: `${base}mesa/a.jpg`, nome: "dup" }, null, { url: "https://e.com/b.png", origem: "xpto" }],
    npcs: [{ id: "n1", nome: "  Bruna  ", img: "javascript:x" }, { nome: "" }, { id: "n1", nome: "Outra" }],
  }));
  assert.equal(d.imagens.length, 2);
  assert.equal(d.imagens[0].nome, "A");
  assert.equal(d.imagens[1].origem, "mesa");
  assert.deepEqual(d.npcs.map((n) => [n.nome, n.img]), [["Bruna", null]]);
  assert.deepEqual(lerBiblioteca("{quebrado"), { imagens: [], npcs: [] });
});

test("registrarImagem: nova no topo; repetida soma e sobe", () => {
  let d = registrarImagem(vazio(), { url: `${base}mesa/a.jpg`, nome: "A", origem: "colada" }, { agora: 1 });
  d = registrarImagem(d, { url: "https://e.com/b.png", nome: "B" }, { agora: 2 });
  d = registrarImagem(d, { url: `${base}mesa/a.jpg`, nome: "outro" }, { agora: 3 });
  assert.deepEqual(d.imagens.map((i) => [i.nome, i.vezes, i.ultima]), [["A", 2, 3], ["B", 1, 2]]);
  const enviada = registrarImagem(vazio(), { url: `${base}mesa/c.jpg`, origem: "enviada" }, { mostrada: false });
  assert.equal(enviada.imagens[0].vezes, 0);
  assert.equal(registrarImagem(d, { url: "javascript:1" }), d);
});

test("histórico cheio corta primeiro as que não deixam arquivo no site", () => {
  let d = registrarImagem(vazio(), { url: `${base}mesa/colada.jpg`, origem: "colada" }, { agora: 0 });
  for (let i = 1; i <= MAX_IMAGENS; i++) d = registrarImagem(d, { url: `https://e.com/${i}.png` }, { agora: i });
  assert.equal(d.imagens.length, MAX_IMAGENS);
  assert.ok(d.imagens.some((i) => i.origem === "colada"));
  assert.ok(!d.imagens.some((i) => i.url === "https://e.com/1.png"));
});

test("só colada/enviada na pasta mesa/ (ou data:) pode ser apagada do site", () => {
  assert.equal(podeApagarDoSite({ origem: "colada", url: `${base}mesa/a.jpg` }), true);
  assert.equal(podeApagarDoSite({ origem: "enviada", url: "data:image/jpeg;base64,AA" }), true);
  assert.equal(podeApagarDoSite({ origem: "mesa", url: `${base}mesa/a.jpg` }), false);
  assert.equal(podeApagarDoSite({ origem: "colada", url: `${base}kiryu/1.jpg` }), false);
  assert.equal(ehArquivoDaMesa("https://e.com/mesa/a.jpg"), false);
});

test("renomear, tirar e NPC usando a imagem", () => {
  let d = registrarImagem(vazio(), { url: "https://e.com/a.png" });
  const id = d.imagens[0].id;
  d = renomearImagem(d, id, "  Mapa   da   vila ");
  assert.equal(d.imagens[0].nome, "Mapa da vila");
  d = salvarNpc(d, { id: "n1", nome: "Bruna", img: "https://e.com/a.png" });
  assert.deepEqual(npcsComImagem(d, "https://e.com/a.png").map((n) => n.nome), ["Bruna"]);
  assert.equal(tirarImagem(d, id).imagens.length, 0);
});

test("NPCs: salvar novo, editar, apagar e formato da Mesa", () => {
  let d = salvarNpc(vazio(), { id: "n1", nome: "Bruna", papel: "Taverneira", descricao: "Ri alto." });
  d = salvarNpc(d, { id: "n2", nome: "Tor", local: "Porto" });
  d = salvarNpc(d, { id: "n1", nome: "Bruna Velha", papel: "Taverneira" });
  assert.deepEqual(d.npcs.map((n) => n.nome), ["Bruna Velha", "Tor"]);
  assert.equal(salvarNpc(d, { nome: "  " }), d);
  const mesa = npcsParaMesa(d.npcs);
  assert.deepEqual(mesa.map((n) => [n.id, n.local]), [[`${PREFIXO_NPC}n1`, LOCAL_PADRAO], [`${PREFIXO_NPC}n2`, "Porto"]]);
  assert.equal(tirarNpc(d, "n1").npcs.length, 1);
  assert.equal(normalizarNpc({ nome: "x".repeat(200), descricao: "y".repeat(900) }).nome.length, 80);
});

test("cartaoDoNpc: papel e local; sem dados não há cartão", () => {
  const [n] = npcsParaMesa([{ id: "a", nome: "Tor", papel: "Ferreiro", local: "", descricao: "Braços enormes." }]);
  assert.deepEqual(cartaoDoNpc(n), { nome: "Tor", linha: "Ferreiro", descricao: "Braços enormes." });
  assert.deepEqual(cartaoDoNpc({ nome: "X", papel: "Guarda", local: "Porto" }), { nome: "X", linha: "Guarda · Porto", descricao: "" });
  assert.equal(cartaoDoNpc({ nome: "Só nome" }), null);
  assert.equal(cartaoDoNpc(null), null);
});
