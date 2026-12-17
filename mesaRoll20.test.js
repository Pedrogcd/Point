// Mesa estilo Roll20 (07/12): dados por expressão, comandos do chat,
// rolagens [[ ]], tabelas, áreas, PV de token, iniciativa d20 e espaços.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  rolarExpressao, textoDaExpressao, rolagensNoTexto, parseComandoChat, mensagemDeFala,
  itensDaTabelaDeTexto, sortearTabela, objetoDeArea, caminhoDaArea, objetoDeTexto, fracaoDePv,
  rolarIniciativaD20, textoDaIniciativaD20, iniciativaDaFichaNaOrdem, handoutsVisiveis, pingsVivos, DURACAO_PING,
  ESPACO_POINT, ESPACO_DOD, SISTEMA_DOD, SISTEMA_POINT, CONDICOES_SKYFALL, condicoesDoToken, comCena, TIPOS_DO_TABULEIRO,
} from "./mesa.js";

const seq = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };
// valor v em dN: (v - 0.5) / N
const face = (v, n) => (v - 0.5) / n;

describe("Dados por expressão", () => {
  it("vantagem (2d20kh1) mantém o maior; 20 natural é crítico", () => {
    const r = rolarExpressao("2d20kh1+3", seq(face(4, 20), face(20, 20)));
    assert.equal(r.total, 23);
    assert.deepEqual(r.grupos[0].mantidos, [1]);
    assert.equal(r.critico, true);
    assert.equal(textoDaExpressao(r), "2d20kh1 (~~4~~, 20) + 3 = 23");
  });
  it("desvantagem, dl, vários grupos e modificador negativo", () => {
    assert.equal(rolarExpressao("2d20kl1", seq(face(15, 20), face(2, 20))).total, 2);
    assert.equal(rolarExpressao("4d6dl1", seq(face(1, 6), face(4, 6), face(5, 6), face(6, 6))).total, 15);
    assert.equal(rolarExpressao("1d8+2d6-1", seq(face(8, 8), face(1, 6), face(2, 6))).total, 10);
    assert.equal(rolarExpressao("d%", seq(face(37, 100))).total, 37);
  });
  it("explosão soma enquanto sair o máximo", () => {
    assert.equal(rolarExpressao("1d6!", seq(face(6, 6), face(6, 6), face(2, 6))).total, 14);
  });
  it("expressões inválidas", () => {
    for (const e of ["", "5", "abc", "1d1", "101d6", "2d20kq1", "1d6+x"]) assert.equal(rolarExpressao(e), null, e);
  });
});

describe("Chat estilo Roll20", () => {
  it("comandos /r /gr /em /ooc /desc", () => {
    assert.deepEqual(parseComandoChat("/r 1d20+5 Ataque"), { tipo: "soma", expressao: "1d20+5", rotulo: "Ataque", secreta: false });
    assert.equal(parseComandoChat("/gr 1d20").secreta, true);
    assert.deepEqual(parseComandoChat("/em dança com os mortos"), { tipo: "emote", texto: "dança com os mortos" });
    assert.equal(parseComandoChat("/ooc volto já").tipo, "ooc");
    assert.equal(parseComandoChat("/desc A lua some.").tipo, "desc");
    assert.equal(parseComandoChat("/r 5"), null, "/r 5 segue sendo a rolagem de sucessos do Point");
    assert.equal(parseComandoChat("olá"), null);
  });
  it("[[ ]] no texto vira rolagem; inválida fica como está", () => {
    const r = rolagensNoTexto("Acerto [[1d20+5]] e [[nada]]", seq(face(10, 20)));
    assert.equal(r.texto, "Acerto ⟦0⟧ e [[nada]]");
    assert.equal(r.inline[0].total, 15);
  });
  it("mensagem de fala aceita tipo e rolagem", () => {
    const m = mensagemDeFala({ id: "x", nome: "A" }, "oi", { tipo: "emote", rolagem: { inline: [] } });
    assert.equal(m.tipo, "emote");
    assert.equal(mensagemDeFala({ id: "x", nome: "A" }, "oi", { tipo: "hack" }).tipo, "fala");
  });
});

describe("Ferramentas de mesa", () => {
  it("tabela sorteável com pesos", () => {
    const itens = itensDaTabelaDeTexto("3x Ouro\nNada | 2\nEspada");
    assert.deepEqual(itens.map((i) => i.peso), [3, 2, 1]);
    assert.equal(sortearTabela({ itens }, () => 0.1).texto, "Ouro");
    assert.equal(sortearTabela({ itens }, () => 0.99).texto, "Espada");
    assert.equal(sortearTabela({ itens: [] }), null);
  });
  it("área e texto são objetos do plano", () => {
    const a = objetoDeArea({ id: "a1", forma: "cone", x: 0, y: 0, x2: 100, y2: 0 });
    assert.ok(caminhoDaArea(a).startsWith("M 0 0"));
    assert.equal(objetoDeArea({ id: "a2", forma: "estrela", x: 0, y: 0, x2: 9, y2: 9 }), null);
    assert.equal(objetoDeTexto({ id: "t", x: 1, y: 1, texto: "  " }), null);
    assert.ok(TIPOS_DO_TABULEIRO.includes("texto") && TIPOS_DO_TABULEIRO.includes("area"));
    assert.equal(comCena(a, "c2").cena, "c2");
  });
  it("handouts: jogador só vê os visíveis", () => {
    const objs = [{ id: "h1", tipo: "handout", titulo: "B", visivel: true }, { id: "h2", tipo: "handout", titulo: "A", visivel: false }];
    assert.deepEqual(handoutsVisiveis(objs, false).map((h) => h.id), ["h1"]);
    assert.deepEqual(handoutsVisiveis(objs, true).map((h) => h.id), ["h2", "h1"]);
  });
  it("PV do token, iniciativa d20 e pings", () => {
    assert.equal(fracaoDePv({ atual: 5, max: 10 }), 0.5);
    assert.equal(fracaoDePv({ atual: 5 }), null);
    const { ini, resumo } = rolarIniciativaD20({ entradas: [{ id: "a", nome: "A", bonus: 2 }, { id: "b", nome: "B" }] }, { aleatorio: seq(face(10, 20), face(18, 20)) });
    assert.deepEqual(ini.entradas.map((e) => [e.nome, e.valor]), [["B", 18], ["A", 12]]);
    assert.match(textoDaIniciativaD20(resumo), /A 12 \[d20 10 \+2\]/);
    assert.equal(pingsVivos([{ t: 0 }, { t: 1000 }], 1000 + DURACAO_PING - 1).length, 1);
  });
  it("iniciativa d20 usa a da ficha; jogador põe a sua na ordem", () => {
    const base = { entradas: [{ id: "a", nome: "A", fichaId: "f1" }, { id: "b", nome: "B", bonus: 1 }] };
    const { ini, resumo } = rolarIniciativaD20(base, { aleatorio: seq(face(10, 20), face(4, 6), face(5, 20)), expressaoDe: (e) => (e.fichaId ? "1d20+3+1d6" : null) });
    assert.deepEqual(ini.entradas.map((e) => [e.nome, e.valor]), [["A", 17], ["B", 6]]);
    assert.match(textoDaIniciativaD20(resumo), /A 17 \[1d20\+3\+1d6\]/);
    const v1 = iniciativaDaFichaNaOrdem({ entradas: [], vez: null }, { id: "x", fichaId: "f2", nome: "Kael", valor: 14 });
    assert.deepEqual(v1.entradas.map((e) => [e.nome, e.valor, e.fichaId]), [["Kael", 14, "f2"]]);
    const v2 = iniciativaDaFichaNaOrdem({ entradas: [{ id: "t", nome: "Tok", tokenId: "tk", valor: 0 }, { id: "y", nome: "Y", valor: 9 }] }, { id: "z", fichaId: "f3", tokenId: "tk", nome: "Kael", valor: "12" });
    assert.deepEqual(v2.entradas.map((e) => [e.id, e.valor, e.fichaId]), [["t", 12, "f3"], ["y", 9, undefined]]);
  });
  it("Point e DoD têm mesas separadas; DoD usa condições do Skyfall", () => {
    assert.notEqual(ESPACO_POINT.tabelaObjetos, ESPACO_DOD.tabelaObjetos);
    assert.equal(SISTEMA_POINT.espaco.tabelaMensagens, "point_mesa_mensagens");
    assert.equal(SISTEMA_DOD.dados, "d20");
    assert.equal(SISTEMA_DOD.descritores, false);
    assert.deepEqual(condicoesDoToken({ condicoes: ["caido", "provocado"] }, CONDICOES_SKYFALL).map((c) => c.nome), ["Caído", "Provocado"]);
  });
});

import { modelosDeToken, nomeNumerado, tokenPersonalizado, TIPOS_DO_TABULEIRO as TIPOS_TAB } from "./mesa.js";
describe("Tokens personalizados de NPC e monstro (08/12)", () => {
  it("numera tokens com o mesmo nome", () => {
    assert.equal(nomeNumerado("Goblin", []), "Goblin");
    assert.equal(nomeNumerado("Goblin", [{ tipo: "imagem", nome: "Goblin" }]), "Goblin 2");
    assert.equal(nomeNumerado("Goblin", [{ tipo: "imagem", nome: "Goblin" }, { tipo: "imagem", nome: "Goblin 4" }, { tipo: "imagem", nome: "Goblin Rei" }]), "Goblin 5");
    assert.equal(nomeNumerado("Ogro (chefe)", [{ tipo: "imagem", nome: "Ogro (chefe)" }]), "Ogro (chefe) 2");
  });
  it("cria o token com tamanho em quadrados e PV cheio", () => {
    const t = tokenPersonalizado({ id: "i1", modelo: { id: "modelo:1", nome: "Ogro", url: "u", tamanho: 2, pvMax: 30, pvVisivel: true }, x: 0, y: 0, tamanhoGrade: 70, nome: "Ogro 2" });
    assert.equal(t.w, 140); assert.equal(t.h, 140); assert.equal(t.redondo, true);
    assert.deepEqual(t.pv, { atual: 30, max: 30 }); assert.equal(t.pvVisivel, true);
    assert.equal(t.nome, "Ogro 2"); assert.equal(t.modeloId, "modelo:1");
    const s = tokenPersonalizado({ id: "i2", modelo: { nome: "Rato", tamanho: 9 }, x: 0, y: 0, tamanhoGrade: 70 });
    assert.equal(s.w, 280); assert.equal(s.pv, undefined);
  });
  it("biblioteca fica fora do tabuleiro e em ordem alfabética", () => {
    assert.equal(TIPOS_TAB.includes("modelo-token"), false);
    assert.deepEqual(modelosDeToken([{ tipo: "modelo-token", nome: "Zumbi" }, { tipo: "imagem", nome: "X" }, { tipo: "modelo-token", nome: "Árvore" }]).map((m) => m.nome), ["Árvore", "Zumbi"]);
  });
});

import { mensagemDeRolagem as msgRol, corDeDadoValida, lerCorDoDado, salvarCorDoDado, corDoTextoNoDado, CORES_DE_DADO } from "./mesa.js";
describe("Cor do dado (09/12)", () => {
  it("vai junto na rolagem, guarda no navegador e escolhe texto legível", () => {
    const m = msgRol({ nome: "A" }, { tipo: "soma", total: 3 }, { cor: "#B3261E" });
    assert.equal(m.rolagem.cor, "#b3261e");
    assert.equal(msgRol({ nome: "A" }, { tipo: "soma", total: 3 }, { cor: "vermelho" }).rolagem.cor, undefined);
    assert.equal(corDeDadoValida("#12345"), null);
    const mem = new Map(); const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
    assert.equal(lerCorDoDado(st), null);
    salvarCorDoDado("#2F8A57", st); assert.equal(lerCorDoDado(st), "#2f8a57");
    salvarCorDoDado(null, st); assert.equal(lerCorDoDado(st), null);
    assert.equal(corDoTextoNoDado("#f4ecd8"), "#231c14");
    assert.equal(corDoTextoNoDado("#26221f"), "#ffffff");
    assert.ok(CORES_DE_DADO.every((c) => corDeDadoValida(c.cor) === c.cor));
  });
});

describe("Diário dos jogadores (17/12)", () => {
  it("dono vê e edita as suas; os outros só as visíveis; Mestre vê tudo", async () => {
    const { handoutsVisiveis: v, podeEditarHandout: e } = await import("./mesa.js");
    const objs = [
      { id: "a", tipo: "handout", titulo: "A", visivel: true, dono: "Ana" },
      { id: "b", tipo: "handout", titulo: "B", visivel: false, dono: "Ana" },
      { id: "c", tipo: "handout", titulo: "C", visivel: false },
    ];
    assert.deepEqual(v(objs, false, "ana").map((h) => h.id), ["a", "b"]);
    assert.deepEqual(v(objs, false, "Bia").map((h) => h.id), ["a"]);
    assert.deepEqual(v(objs, true).map((h) => h.id), ["a", "b", "c"]);
    assert.equal(e(objs[1], { eu: "Ana" }), true);
    assert.equal(e(objs[0], { eu: "Bia" }), false);
    assert.equal(e(objs[2], { eu: "Ana" }), false);
    assert.equal(e(objs[2], { gm: true }), true);
  });
});
