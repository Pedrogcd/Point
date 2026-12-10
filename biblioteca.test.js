import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lerBiblioteca, registrarImagem, renomearImagem, tirarImagem, podeApagarDoSite, ehArquivoDaMesa, npcsComImagem,
  salvarNpc, tirarNpc, npcsParaMesa, cartaoDoNpc, normalizarNpc, MAX_IMAGENS, PREFIXO_NPC, LOCAL_PADRAO,
  idDaBiblioteca, comPvDoNpc, criarPasta, renomearPasta, apagarPasta, moverParaPasta, naPasta, duplicarNpc, proximoNomeNumerado, lerArrastoBiblioteca,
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
  assert.deepEqual(lerBiblioteca("{quebrado"), { imagens: [], npcs: [], pastas: [] });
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

test("pastas: criar, mover, filtrar, renomear (juntando) e apagar sem perder itens", () => {
  let d = registrarImagem(vazio(), { url: "https://e.com/a.png", nome: "A" });
  d = salvarNpc(d, { id: "n1", nome: "Bruna" });
  d = criarPasta(d, "  Porto Velho ");
  assert.deepEqual(d.pastas, ["Porto Velho"]);
  assert.equal(criarPasta(d, "Porto Velho"), d);
  d = moverParaPasta(d, "npc", "n1", "Sessão 3");
  d = moverParaPasta(d, "imagem", d.imagens[0].id, "Porto Velho");
  assert.deepEqual(d.pastas, ["Porto Velho", "Sessão 3"]);
  assert.equal(naPasta(d.npcs, "Sessão 3").length, 1);
  assert.equal(naPasta(d.npcs, "").length, 0);
  assert.equal(naPasta(d.imagens, null).length, 1);
  const junto = renomearPasta(d, "Sessão 3", "Porto Velho");
  assert.deepEqual(junto.pastas, ["Porto Velho"]);
  assert.equal(junto.npcs[0].pasta, "Porto Velho");
  const r = renomearPasta(d, "Sessão 3", "Sessão 4");
  assert.deepEqual(r.pastas, ["Porto Velho", "Sessão 4"]);
  const sem = apagarPasta(r, "Porto Velho");
  assert.equal(sem.imagens.length, 1);
  assert.equal(sem.imagens[0].pasta, "");
  // releitura guarda a pasta vazia e a usada
  assert.deepEqual(lerBiblioteca(JSON.stringify(criarPasta(sem, "Vazia"))).pastas, ["Sessão 4", "Vazia"]);
});

test("duplicar NPC: próximo número livre, logo depois do original", () => {
  assert.equal(proximoNomeNumerado("Guarda", ["Guarda"]), "Guarda 2");
  assert.equal(proximoNomeNumerado("Guarda 2", ["Guarda", "Guarda 2", "Guarda 5"]), "Guarda 6");
  assert.equal(proximoNomeNumerado("Sr. (x)", ["Sr. (x)"]), "Sr. (x) 2");
  let d = salvarNpc(vazio(), { id: "g", nome: "Guarda", papel: "Guarda", pasta: "Porto" });
  d = salvarNpc(d, { id: "z", nome: "Zé" });
  let r = duplicarNpc(d, "g", { novoId: "g2" });
  r = duplicarNpc(r.dados, "g", { novoId: "g3" });
  assert.deepEqual(r.dados.npcs.map((n) => n.nome), ["Guarda", "Guarda 2", "Guarda 3", "Zé"]);
  assert.equal(r.dados.npcs[2].papel, "Guarda");
  assert.equal(r.dados.npcs[2].pasta, "Porto");
  assert.equal(duplicarNpc(d, "nada").id, null);
});

test("arrasto da biblioteca: só URL de imagem segura", () => {
  assert.deepEqual(lerArrastoBiblioteca(JSON.stringify({ url: "https://e.com/a.png", nome: " A ", npcId: "bib-n1" })), { url: "https://e.com/a.png", nome: "A", npcId: "bib-n1" });
  assert.equal(lerArrastoBiblioteca(JSON.stringify({ url: "javascript:alert(1)" })), null);
  assert.equal(lerArrastoBiblioteca("lixo"), null);
});

test("PV do NPC: guardado no NPC, passado à Mesa e aplicado no token", () => {
  const n = normalizarNpc({ nome: "Guarda", pvMax: "12.4", pvVisivel: 1, tamanho: 9 });
  assert.deepEqual([n.pvMax, n.pvVisivel, n.tamanho], [12, true, 4]);
  assert.deepEqual([normalizarNpc({ nome: "x", pvMax: -3 }).pvMax, normalizarNpc({ nome: "x" }).tamanho], [0, 1]);
  const [m] = npcsParaMesa([{ ...n, id: "g" }]);
  assert.deepEqual([m.id, m.pvMax, m.pvVisivel, m.tamanho], ["bib-g", 12, true, 4]);
  assert.equal(idDaBiblioteca("bib-g"), "g");
  assert.equal(idDaBiblioteca("kael"), null);
  const token = { id: "t", w: 70, h: 70, npcId: "bib-g", pv: { atual: 1, max: 1 }, pvVisivel: true };
  assert.deepEqual(comPvDoNpc(token, { pvMax: "8", pvVisivel: false, tamanho: 2 }, 70), { id: "t", w: 140, h: 140, npcId: "bib-g", pv: { atual: 8, max: 8 }, pvVisivel: false });
  const sem = comPvDoNpc(token, { pvMax: "" }, 70);
  assert.equal(sem.pv, undefined);
  assert.equal(sem.pvVisivel, undefined);
  assert.equal(sem.w, 70);
});
