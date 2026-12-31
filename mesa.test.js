// Testes das funções puras da Mesa (mesa.js).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseComandoRolagem, rolarDados, identidadesDaMesa, mensagemDeFala, mensagemDeRolagem,
  juntarMensagem, juntarObjeto, tirarObjeto, configDaMesa, encaixarNaGrade, simplificarPontos,
  caminhoDoTraco, linhaParaObjeto, linhaParaMensagem, AUTOR_MESTRE, MAX_DADOS, GRADE_PADRAO,
  criarConexaoMesa,
} from "./mesa.js";

describe("parseComandoRolagem", () => {
  it("/r 5, /r 5d10, alvo e rótulo", () => {
    assert.deepEqual(parseComandoRolagem("/r 5"), { dados: 5, alvo: 6, rotulo: "" });
    assert.deepEqual(parseComandoRolagem("/r 4d10 7+ Ataque de espada"), { dados: 4, alvo: 7, rotulo: "Ataque de espada" });
    assert.deepEqual(parseComandoRolagem("/roll 3 alvo 8"), { dados: 3, alvo: 8, rotulo: "" });
  });
  it("texto comum não é comando; limita a quantidade de dados", () => {
    assert.equal(parseComandoRolagem("olá, taverneiro"), null);
    assert.equal(parseComandoRolagem("/r 999").dados, MAX_DADOS);
  });
});

describe("rolarDados", () => {
  it("conta sucessos >= alvo e 10 sempre", () => {
    const seq = [0.05, 0.55, 0.95, 0.65]; // 1, 6, 10, 7
    let i = 0;
    const r = rolarDados(4, 7, () => seq[i++]);
    assert.deepEqual(r.faces, [1, 6, 10, 7]);
    assert.equal(r.sucessos, 2);
    assert.equal(r.criticos, 1);
  });
});

describe("identidadesDaMesa", () => {
  const personagens = [{ id: "b", name: "Bruna", imageUrl: "x.jpg", visivelJogador: true }, { id: "a", name: "Almah", visivelJogador: true }];
  const npcs = [{ id: "veyla", nome: "Irmã Veyla", img: "mundo/retratos/veyla.jpg" }];
  it("jogador: só fichas, em ordem alfabética", () => {
    assert.deepEqual(identidadesDaMesa({ personagens, npcs }).map((x) => x.nome), ["Almah", "Bruna"]);
  });
  it("mestre: Mestre + fichas + NPCs, imagem resolvida", () => {
    const ids = identidadesDaMesa({ personagens, npcs, gm: true, resolverImagem: (p) => `/Point/${p}` });
    assert.deepEqual(ids.map((x) => x.nome), ["Mestre", "Almah", "Bruna", "Irmã Veyla"]);
    assert.equal(ids.at(-1).img, "/Point/mundo/retratos/veyla.jpg");
  });
});

describe("mensagens", () => {
  it("fala vazia não vira mensagem; fala e rolagem guardam o autor", () => {
    assert.equal(mensagemDeFala(AUTOR_MESTRE, "   "), null);
    const f = mensagemDeFala({ id: "ficha:a", nome: "Almah", img: null, tipo: "ficha" }, " Oi ");
    assert.equal(f.texto, "Oi");
    assert.equal(f.autor.nome, "Almah");
    const r = mensagemDeRolagem(AUTOR_MESTRE, { faces: [6], alvo: 6, sucessos: 1 }, { rotulo: "Percepção", gm: true });
    assert.equal(r.tipo, "rolagem");
    assert.equal(r.texto, "Percepção");
  });
  it("juntarMensagem não duplica e ordena por criação", () => {
    const a = { id: "1", criado_em: "2026-11-07T10:00:00Z" };
    const b = { id: "2", criado_em: "2026-11-07T09:00:00Z" };
    const lista = juntarMensagem(juntarMensagem([], a), b);
    assert.deepEqual(lista.map((m) => m.id), ["2", "1"]);
    assert.equal(juntarMensagem(lista, a), lista);
  });
});

describe("objetos do tabuleiro", () => {
  it("juntar substitui pelo id e ordena; tirar remove", () => {
    let l = juntarObjeto([], { id: "x", ordem: 2 });
    l = juntarObjeto(l, { id: "y", ordem: 1 });
    l = juntarObjeto(l, { id: "x", ordem: 3, novo: true });
    assert.deepEqual(l.map((o) => o.id), ["y", "x"]);
    assert.equal(l[1].novo, true);
    assert.deepEqual(tirarObjeto(l, "y").map((o) => o.id), ["x"]);
  });
  it("config padrão: grade ligada, tamanho padrão", () => {
    assert.deepEqual(configDaMesa([]), { grade: true, tamanhoGrade: GRADE_PADRAO, metrosPorQuadrado: 1.5, largura: 3000, altura: 2000 });
    assert.deepEqual(configDaMesa([{ id: "config", grade: false, tamanhoGrade: 50, metrosPorQuadrado: 2 }]), { grade: false, tamanhoGrade: 50, metrosPorQuadrado: 2, largura: 3000, altura: 2000 });
  });
  it("encaixar na grade", () => {
    assert.equal(encaixarNaGrade(104, 70), 70);
    assert.equal(encaixarNaGrade(106, 70), 140);
  });
  it("simplificar traço mantém as pontas e tira pontos colineares", () => {
    const pts = [[0, 0], [1, 0.1], [2, 0], [3, 0.05], [10, 0]];
    const s = simplificarPontos(pts, 1);
    assert.deepEqual(s, [[0, 0], [10, 0]]);
    assert.equal(caminhoDoTraco(s), "M0,0 L10,0");
  });
  it("linha do banco vira objeto/mensagem", () => {
    assert.deepEqual(linhaParaObjeto({ id: "t1", tipo: "traco", ordem: 5, data: { cor: "#000", pontos: [[1, 2]] } }),
      { cor: "#000", pontos: [[1, 2]], id: "t1", tipo: "traco", ordem: 5 });
    assert.equal(linhaParaMensagem({ id: "1", tipo: "fala", autor: { nome: "A" }, texto: "oi" }).texto, "oi");
  });
});

describe("conexão local (sem Supabase)", () => {
  it("guarda mensagens e objetos e devolve ao carregar", async () => {
    const memoria = new Map();
    globalThis.localStorage = { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) };
    const c = criarConexaoMesa(null);
    assert.equal(c.modo, "local");
    await c.enviarMensagem({ id: "1", criado_em: "2026-11-07T10:00:00Z", tipo: "fala", texto: "oi" });
    await c.salvarObjeto({ id: "img", tipo: "imagem", ordem: 1 });
    let s = await c.carregar();
    assert.equal(s.mensagens.length, 1);
    assert.equal(s.objetos.length, 1);
    await c.apagarObjeto("img");
    await c.limparMensagens();
    s = await c.carregar();
    assert.deepEqual(s, { mensagens: [], objetos: [] });
    delete globalThis.localStorage;
  });
});

describe("separadores do 'Falar como' (07/11)", async () => {
  const { identidadesDaMesa, gruposDeIdentidades } = await import("./mesa.js");
  it("fichas por reino (Outra/sem reino por último) e NPCs por local", () => {
    const personagens = [
      { id: "1", name: "Zed", faction: "Goethia" }, { id: "2", name: "Ana", faction: "Hetalion" },
      { id: "3", name: "Bia", faction: "Outra" }, { id: "4", name: "Caio", faction: "Goethia" }, { id: "5", name: "Dan" },
    ];
    const npcs = [{ id: "v", nome: "Irmã Veyla", local: "Frontier (Katalão)" }];
    const g = gruposDeIdentidades(identidadesDaMesa({ personagens, npcs, gm: true }));
    assert.deepEqual(g.map((x) => x.rotulo), ["Mestre", "Fichas — Goethia", "Fichas — Hetalion", "Fichas — Outra", "Fichas — Sem reino", "NPCs — Frontier (Katalão)"]);
    assert.deepEqual(g[1].itens.map((i) => i.nome), ["Caio", "Zed"]);
  });
});

describe("névoa de guerra (07/11)", async () => {
  const { retanguloDeArraste, camadasDeNevoa } = await import("./mesa.js");
  it("retângulo normalizado em qualquer direção e recortado na mesa; pequeno demais = null", () => {
    assert.deepEqual(retanguloDeArraste([300, 200], [100, 50]), { x: 100, y: 50, w: 200, h: 150 });
    assert.deepEqual(retanguloDeArraste([-50, -50], [100, 100]), { x: 0, y: 0, w: 100, h: 100 });
    assert.equal(retanguloDeArraste([10, 10], [12, 300]), null);
  });
  it("camadas de névoa só com nevoa/revelado, na ordem", () => {
    const c = camadasDeNevoa([{ id: "a", tipo: "revelado", ordem: 3 }, { id: "b", tipo: "traco", ordem: 1 }, { id: "c", tipo: "nevoa", ordem: 2 }]);
    assert.deepEqual(c.map((x) => x.id), ["c", "a"]);
  });
});

describe("névoa com formas (07/11)", async () => {
  const { formaDaNevoa, encaixarPonto, circuloDeArraste, fecharPoligono } = await import("./mesa.js");
  it("forma padrão é retângulo (objetos antigos)", () => {
    assert.equal(formaDaNevoa({ tipo: "nevoa", x: 0 }), "retangulo");
    assert.equal(formaDaNevoa({ forma: "poligono" }), "poligono");
  });
  it("encaixar ponto na grade, só se ligado", () => {
    assert.deepEqual(encaixarPonto([104, 36], 70), [70, 70]);
    assert.deepEqual(encaixarPonto([104, 36], 70, false), [104, 36]);
  });
  it("círculo pelo centro e raio; pequeno = null", () => {
    assert.deepEqual(circuloDeArraste([100, 100], [130, 140]), { cx: 100, cy: 100, r: 50 });
    assert.equal(circuloDeArraste([0, 0], [2, 2]), null);
  });
  it("polígono: tira duplicados (duplo clique) e exige 3 pontos com área", () => {
    assert.deepEqual(fecharPoligono([[0, 0], [100, 0], [100, 100], [100, 100]]), [[0, 0], [100, 0], [100, 100]]);
    assert.equal(fecharPoligono([[0, 0], [100, 0]]), null);
    assert.equal(fecharPoligono([[0, 0], [50, 0], [100, 0]]), null); // colinear: sem área
  });
});

describe("camadas das imagens (07/11)", async () => {
  const { camadaDaImagem, imagensDaCamada } = await import("./mesa.js");
  const objs = [
    { id: "m", tipo: "imagem", camada: "mapa" }, { id: "t", tipo: "imagem", camada: "token" },
    { id: "v", tipo: "imagem" }, { id: "g", tipo: "imagem", camada: "gm" }, { id: "x", tipo: "traco" },
  ];
  it("sem camada (antigos) conta como Jogadores", () => {
    assert.equal(camadaDaImagem({}), "token");
  });
  it("camada do Mestre só aparece pro Mestre", () => {
    assert.deepEqual(imagensDaCamada(objs, "gm", true).map((o) => o.id), ["g"]);
    assert.deepEqual(imagensDaCamada(objs, "gm", false), []);
    assert.deepEqual(imagensDaCamada(objs, "token", false).map((o) => o.id), ["t", "v"]);
  });
});

describe("borracha por área (07/11)", async () => {
  const { tracoTocaRetangulo } = await import("./mesa.js");
  const area = { x: 100, y: 100, w: 100, h: 100 };
  it("traço com ponto dentro da área", () => {
    assert.equal(tracoTocaRetangulo([[0, 0], [150, 150]], area), true);
  });
  it("traço que só atravessa a área (pontos fora)", () => {
    assert.equal(tracoTocaRetangulo([[50, 150], [250, 150]], area), true);
  });
  it("traço longe da área", () => {
    assert.equal(tracoTocaRetangulo([[0, 0], [50, 300]], area), false);
  });
});

describe("jogadores e tokens de personagem (07/11)", async () => {
  const { identidadesDaMesa, gruposDeIdentidades, idDoJogador, fichasDoJogador, tokenDePersonagem, podeMoverImagem } = await import("./mesa.js");
  const personagens = [
    { id: "a", name: "Almah", faction: "Suth", visivelJogador: true },
    { id: "s", name: "Segredo", faction: "Suth", visivelJogador: false },
    { id: "k", name: "Kiryu", faction: "Hetalion", visivelJogador: false },
  ];
  it("jogador não vê ficha 'só GM', a não ser que seja dele; as dele vêm primeiro", () => {
    const g = gruposDeIdentidades(identidadesDaMesa({ personagens, minhas: ["k"] }));
    assert.deepEqual(g.map((x) => x.rotulo), ["Minhas fichas", "Fichas — Suth"]);
    assert.deepEqual(g.flatMap((x) => x.itens.map((i) => i.nome)), ["Kiryu", "Almah"]);
  });
  it("registro do jogador pelo nome (sem acento/maiúscula)", () => {
    assert.equal(idDoJogador("Pedro Álvares"), "jogador:pedro-alvares");
    const objs = [{ id: "jogador:ana", tipo: "jogador", nome: "Ana", fichas: ["k"] }];
    assert.deepEqual(fichasDoJogador(objs, "ana"), ["k"]);
    assert.deepEqual(fichasDoJogador(objs, "Bia"), []);
  });
  it("token de ficha guarda fichaId, nome e retrato", () => {
    const t = tokenDePersonagem({ id: "t1", ficha: { id: "a", name: "Almah", imageUrl: "x.jpg" }, x: 0, y: 0, tamanho: 70, dono: "Ana" });
    assert.equal(t.fichaId, "a"); assert.equal(t.nome, "Almah"); assert.equal(t.url, "x.jpg"); assert.equal(t.redondo, true);
  });
  it("quem move: Mestre na camada ativa; jogador só os dele ou de ficha dele", () => {
    const meu = { camada: "token", dono: "Ana" };
    const daFicha = { camada: "token", fichaId: "k" };
    const outro = { camada: "token", dono: "Bia" };
    assert.equal(podeMoverImagem(meu, { gm: false, eu: "ana" }), true);
    assert.equal(podeMoverImagem(daFicha, { gm: false, eu: "Ana", minhas: ["k"] }), true);
    assert.equal(podeMoverImagem(outro, { gm: false, eu: "Ana" }), false);
    assert.equal(podeMoverImagem({ camada: "mapa" }, { gm: true, camadaAtiva: "token" }), false);
  });
});

describe("aba Jogadores do Mestre (07/11)", async () => {
  const { tokensDoJogador, renomearJogador, idsParaExcluirJogador } = await import("./mesa.js");
  const ana = { id: "jogador:ana", tipo: "jogador", nome: "Ana", fichas: ["k"] };
  const objs = [ana, { id: "jogador:bia", tipo: "jogador", nome: "Bia", fichas: [] },
    { id: "t1", tipo: "imagem", dono: "ana" }, { id: "t2", tipo: "imagem", dono: "Bia" }, { id: "t3", tipo: "imagem" }];
  it("tokens do jogador pelo nome (sem diferença de maiúscula)", () => {
    assert.deepEqual(tokensDoJogador(objs, "Ana").map((t) => t.id), ["t1"]);
  });
  it("renomear: registro novo com as fichas, apaga o antigo e passa os tokens", () => {
    const r = renomearJogador(objs, ana, "Ana Clara");
    assert.deepEqual(r.apagar, ["jogador:ana"]);
    assert.equal(r.salvar[0].id, "jogador:ana-clara");
    assert.deepEqual(r.salvar[0].fichas, ["k"]);
    assert.equal(r.salvar[1].dono, "Ana Clara");
  });
  it("renomear pra nome de outro jogador ou vazio: recusa", () => {
    assert.equal(renomearJogador(objs, ana, "bia"), null);
    assert.equal(renomearJogador(objs, ana, "  "), null);
  });
  it("excluir com e sem tokens", () => {
    assert.deepEqual(idsParaExcluirJogador(objs, ana), ["jogador:ana"]);
    assert.deepEqual(idsParaExcluirJogador(objs, ana, { comTokens: true }), ["jogador:ana", "t1"]);
  });
});

describe("sussurro (08/11)", async () => {
  const { mensagemDeFala, mensagemVisivel, destinosDeSussurro, parseSussurro, rotuloDoDestino } = await import("./mesa.js");
  const jogadores = [{ id: "jogador:ana", nome: "Ana" }, { id: "jogador:ana-clara", nome: "Ana Clara" }, { id: "jogador:bia", nome: "Bia" }];
  const autorAna = { id: "ficha:k", nome: "Kiryu", tipo: "ficha" };
  it("mensagem pública: todos veem", () => {
    const m = mensagemDeFala(autorAna, "oi", { jogador: "Ana" });
    assert.equal(m.para, null);
    assert.equal(mensagemVisivel(m, { eu: "Bia" }), true);
  });
  it("sussurro da Ana pro Mestre: Ana e Mestre veem, Bia não", () => {
    const m = mensagemDeFala(autorAna, "segredo", { jogador: "Ana", para: "mestre" });
    assert.equal(m.autor.jogador, "Ana");
    assert.equal(mensagemVisivel(m, { gm: true }), true);
    assert.equal(mensagemVisivel(m, { eu: "ana" }), true);
    assert.equal(mensagemVisivel(m, { eu: "Bia" }), false);
    assert.equal(mensagemVisivel(m, { eu: "" }), false);
  });
  it("sussurro do Mestre pra Bia: só Bia (e o Mestre)", () => {
    const m = mensagemDeFala({ id: "mestre", nome: "Mestre", tipo: "mestre" }, "psst", { gm: true, para: "jogador:bia" });
    assert.equal(mensagemVisivel(m, { eu: "Bia" }), true);
    assert.equal(mensagemVisivel(m, { eu: "Ana" }), false);
  });
  it("opções do 'Para:' e comando /w com nome com espaço", () => {
    assert.deepEqual(destinosDeSussurro(jogadores, { eu: "Ana" }).map((d) => d.id), ["", "mestre", "jogador:ana-clara", "jogador:bia"]);
    assert.deepEqual(destinosDeSussurro(jogadores, { gm: true }).map((d) => d.id), ["", "mestre", "jogador:ana", "jogador:ana-clara", "jogador:bia"]);
    assert.deepEqual(parseSussurro("/w Ana Clara vem cá", jogadores), { para: "jogador:ana-clara", texto: "vem cá" });
    assert.deepEqual(parseSussurro("/w mestre posso roubar?", jogadores), { para: "mestre", texto: "posso roubar?" });
    assert.equal(parseSussurro("/w Zé oi", jogadores), null);
    assert.equal(rotuloDoDestino("jogador:bia", jogadores), "Bia");
  });
});

describe("jogador fala como ele mesmo (08/11)", async () => {
  const { identidadesDaMesa, gruposDeIdentidades } = await import("./mesa.js");
  it("sem ficha nenhuma: só 'Você' (nunca Mestre)", () => {
    const ids = identidadesDaMesa({ personagens: [{ id: "x", name: "Oculto" }], eu: "Bia" });
    assert.deepEqual(ids.map((i) => [i.nome, i.tipo]), [["Bia", "jogador"]]);
    assert.deepEqual(gruposDeIdentidades(ids).map((g) => g.rotulo), ["Você"]);
  });
  it("com fichas: 'Você' primeiro, depois 'Minhas fichas'", () => {
    const g = gruposDeIdentidades(identidadesDaMesa({ personagens: [{ id: "k", name: "Kiryu" }], eu: "Ana", minhas: ["k"] }));
    assert.deepEqual(g.map((x) => x.rotulo), ["Você", "Minhas fichas"]);
  });
});

describe("rolar da ficha (08/11)", async () => {
  const { dadosDaFicha } = await import("./mesa.js");
  it("soma Atributo + Proficiência (+ extra), mínimo 1", () => {
    const f = { atributosGerais: { destreza: 4 }, proficiencias: { combateCorpoACorpo: 2 } };
    assert.deepEqual(dadosDaFicha(f, "destreza", "combateCorpoACorpo"), { atributo: 4, proficiencia: 2, total: 6 });
    assert.equal(dadosDaFicha(f, "destreza", "combateCorpoACorpo", 2).total, 8);
    assert.equal(dadosDaFicha({ atributosGerais: { forca: 0 }, proficiencias: { armas: 0 } }, "forca", "armas").total, 1);
  });
});

describe("lembrar a rolagem por ficha (09/11)", async () => {
  const { escolhaDaFicha, guardarEscolhaDaFicha, ESCOLHA_FICHA_PADRAO } = await import("./mesa.js");
  const listas = { atributos: ["destreza", "forca"], proficiencias: ["combateCorpoACorpo", "armas"] };
  it("sem nada guardado usa o padrão", () => {
    assert.deepEqual(escolhaDaFicha({}, "k", listas), ESCOLHA_FICHA_PADRAO);
    assert.deepEqual(escolhaDaFicha(null, "k"), ESCOLHA_FICHA_PADRAO);
  });
  it("guarda e devolve por ficha, sem misturar", () => {
    let m = guardarEscolhaDaFicha({}, "k", { atributo: "forca", proficiencia: "armas", extra: 2 });
    m = guardarEscolhaDaFicha(m, "a", { atributo: "destreza", proficiencia: "armas", extra: 0 });
    assert.deepEqual(escolhaDaFicha(m, "k", listas), { atributo: "forca", proficiencia: "armas", extra: 2 });
    assert.deepEqual(escolhaDaFicha(m, "a", listas), { atributo: "destreza", proficiencia: "armas", extra: 0 });
  });
  it("chave que não existe mais e extra fora do limite caem no padrão/limite", () => {
    const m = { k: { atributo: "sumiu", proficiencia: "armas", extra: 99 } };
    assert.deepEqual(escolhaDaFicha(m, "k", listas), { atributo: "destreza", proficiencia: "armas", extra: 10 });
  });
});

describe("planos / abas da Mesa (09/11)", async () => {
  const m = await import("./mesa.js");
  const base = [
    { id: "cena:masmorra", tipo: "cena", nome: "Masmorra", ordem: 2 },
    { id: "cena:cidade", tipo: "cena", nome: "Cidade", ordem: 1 },
    { id: "a", tipo: "imagem" },
    { id: "b", tipo: "imagem", cena: "masmorra" },
    { id: "config", tipo: "config", tamanhoGrade: 50 },
    { id: "config:masmorra", tipo: "config", cena: "masmorra", tamanhoGrade: 80 },
    { id: "jogador:ana", tipo: "jogador", nome: "Ana", fichas: [] },
    { id: "jogador:bia", tipo: "jogador", nome: "Bia", fichas: [], cena: "cidade" },
  ];
  it("principal sempre primeiro, depois por ordem", () => {
    assert.deepEqual(m.cenasDaMesa(base).map((c) => c.id), ["principal", "cidade", "masmorra"]);
    assert.equal(m.cenasDaMesa([]).length, 1);
  });
  it("objetos sem cena são do principal; cada plano tem sua grade", () => {
    assert.deepEqual(m.objetosDaCena(base, "principal").filter((o) => o.tipo === "imagem").map((o) => o.id), ["a"]);
    assert.deepEqual(m.objetosDaCena(base, "masmorra").filter((o) => o.tipo === "imagem").map((o) => o.id), ["b"]);
    assert.equal(m.configDaMesa(m.objetosDaCena(base, "masmorra")).tamanhoGrade, 80);
    assert.equal(m.configDaMesa(m.objetosDaCena(base, "principal")).tamanhoGrade, 50);
    assert.equal(m.idDaConfig("masmorra"), "config:masmorra");
    assert.equal(m.objetosDaCena(base, "masmorra").some((o) => o.id === "jogador:ana"), true);
  });
  it("comCena só marca objeto novo do tabuleiro fora do principal", () => {
    assert.equal(m.comCena({ id: "t", tipo: "traco" }, "masmorra").cena, "masmorra");
    assert.equal(m.comCena({ id: "t", tipo: "traco" }, "principal").cena, undefined);
    assert.equal(m.comCena({ id: "j", tipo: "jogador" }, "masmorra").cena, undefined);
    assert.equal(m.comCena({ id: "t", tipo: "traco", cena: "cidade" }, "masmorra").cena, "cidade");
  });
  it("onde cada jogador está: exceção > plano de todos > principal", () => {
    assert.equal(m.cenaDoJogador(base, "Ana"), "principal");
    assert.equal(m.cenaDoJogador(base, "Bia"), "cidade");
    const comEstado = [...base, { id: "estado", tipo: "estado", cenaJogadores: "masmorra" }];
    assert.equal(m.cenaDoJogador(comEstado, "Ana"), "masmorra");
    assert.deepEqual(m.jogadoresNaCena(comEstado, "cidade").map((j) => j.nome), ["Bia"]);
    const plano = [...base, { id: "estado", tipo: "estado", cenaJogadores: "sumiu" }];
    assert.equal(m.cenaDoJogador(plano, "Ana"), "principal");
  });
  it("mover um jogador e levar todos", () => {
    const ana = base.find((o) => o.id === "jogador:ana");
    assert.equal(m.moverJogadorDeCena(base, ana, "masmorra").cena, "masmorra");
    const bia = base.find((o) => o.id === "jogador:bia");
    assert.equal("cena" in m.moverJogadorDeCena(base, bia, "principal"), false);
    const salvar = m.levarTodosParaCena(base, "masmorra");
    assert.equal(salvar[0].cenaJogadores, "masmorra");
    assert.deepEqual(salvar.slice(1).map((j) => [j.id, j.cena]), [["jogador:bia", undefined]]);
  });
  it("apagar plano leva junto os objetos e devolve jogadores ao principal", () => {
    const r = m.apagarCena([...base, { id: "estado", tipo: "estado", cenaJogadores: "cidade" }], "cidade");
    assert.deepEqual(r.apagar, ["cena:cidade"]);
    assert.equal(r.salvar.find((o) => o.id === "estado").cenaJogadores, "principal");
    assert.equal(r.salvar.find((o) => o.id === "jogador:bia").cena, undefined);
    assert.deepEqual(m.apagarCena(base, "masmorra").apagar.sort(), ["b", "cena:masmorra", "config:masmorra"]);
    assert.deepEqual(m.apagarCena(base, "principal"), { apagar: [], salvar: [] });
  });
});

describe("planos: reordenar, duplicar, esconder, câmera (09/11)", async () => {
  const m = await import("./mesa.js");
  const base = [
    { id: "cena:a", tipo: "cena", nome: "A", ordem: 1 },
    { id: "cena:b", tipo: "cena", nome: "B", ordem: 2 },
    { id: "cena:c", tipo: "cena", nome: "C", ordem: 3 },
    { id: "i-1", tipo: "imagem", cena: "b", url: "x" },
    { id: "config:b", tipo: "config", cena: "b", tamanhoGrade: 80 },
    { id: "i-2", tipo: "imagem", url: "p" },
    { id: "jogador:ana", tipo: "jogador", nome: "Ana", fichas: [], cena: "c" },
  ];
  const aplicar = (objs, salvar) => salvar.reduce((l, o) => m.juntarObjeto(l, o), objs);
  it("reordenar: arrastar C para antes de A", () => {
    const mud = m.reordenarCenas(base, "c", "a");
    assert.deepEqual(m.cenasDaMesa(aplicar(base, mud)).map((c) => c.id), ["principal", "c", "a", "b"]);
    assert.deepEqual(m.reordenarCenas(base, "principal", "a"), []);
    assert.deepEqual(m.reordenarCenas(base, "a", "a"), []);
  });
  it("duplicar copia o tabuleiro com ids novos, logo depois do original", () => {
    let n = 0;
    const r = m.duplicarCena(base, "b", (p) => `${p}-novo${++n}`);
    const objs = aplicar(base, r.salvar);
    assert.deepEqual(m.cenasDaMesa(objs).map((c) => c.nome), ["Principal", "A", "B", "B (cópia)", "C"]);
    const copia = m.objetosDaCena(objs, r.chave).filter((o) => o.tipo === "imagem");
    assert.equal(copia.length, 1); assert.notEqual(copia[0].id, "i-1"); assert.equal(copia[0].url, "x");
    assert.equal(m.configDaMesa(m.objetosDaCena(objs, r.chave)).tamanhoGrade, 80);
    assert.equal(m.objetosDaCena(objs, "b").filter((o) => o.tipo === "imagem").length, 1);
    const p = m.duplicarCena(base, "principal", (x) => `${x}-z${++n}`);
    assert.equal(p.salvar.filter((o) => o.tipo === "imagem")[0].url, "p");
  });
  it("plano oculto não recebe jogador", () => {
    assert.equal(m.cenaDoJogador(base, "Ana"), "c");
    const oculto = aplicar(base, [{ id: "cena:c", tipo: "cena", nome: "C", ordem: 3, oculto: true }]);
    assert.equal(m.cenasDaMesa(oculto).find((c) => c.id === "c").oculto, true);
    assert.equal(m.cenaDoJogador(oculto, "Ana"), "principal");
  });
  it("câmera do Mestre se ajusta à tela de quem recebe", () => {
    const objs = [...base, { id: m.idDaCamera("b"), tipo: "camera", centro: [500, 400], zoom: 2, t: 1 }];
    assert.equal(m.cameraDaCena(objs, "b").zoom, 2);
    assert.equal(m.cameraDaCena(objs, "a"), null);
    assert.deepEqual(m.camParaTela(m.cameraDaCena(objs, "b"), { w: 400, h: 200 }), { zoom: 2, x: 400, y: 350 });
    assert.ok(m.apagarCena(objs, "b").apagar.includes("camera:b"));
  });
});

describe("régua, iniciativa, vida e animação (09/11)", async () => {
  const m = await import("./mesa.js");
  it("régua: quadrados e metros (1,5 m por quadrado)", () => {
    assert.deepEqual(m.medirDistancia([35, 35], [35 + 70 * 4, 35], { tamanhoGrade: 70 }), { quadrados: 4, metros: 6 });
    assert.deepEqual(m.medirDistancia([0, 0], [210, 280], { tamanhoGrade: 70, metrosPorQuadrado: 1 }), { quadrados: 5, metros: 5 });
    assert.equal(m.textoDistancia({ quadrados: 1, metros: 1.5 }), "1 quadrado · 1,5 m");
    assert.deepEqual(m.centroDoQuadrado([80, 10], 70), [105, 35]);
  });
  it("iniciativa: ordena por valor, empate na ordem de entrada, sem repetir token", () => {
    let ini = m.iniciativaDaCena([], "principal");
    ini = m.adicionarNaIniciativa(ini, { id: "a", nome: "Almah", valor: 3, tokenId: "t1" });
    ini = m.adicionarNaIniciativa(ini, { id: "k", nome: "Kiryu", valor: 5, tokenId: "t2" });
    ini = m.adicionarNaIniciativa(ini, { id: "v", nome: "Veyla", valor: 3 });
    ini = m.adicionarNaIniciativa(ini, { id: "x", nome: "Almah de novo", valor: 9, tokenId: "t1" });
    assert.deepEqual(ini.entradas.map((e) => e.id), ["k", "a", "v"]);
    ini = m.valorNaIniciativa(ini, "v", 7);
    assert.deepEqual(ini.entradas.map((e) => e.id), ["v", "k", "a"]);
  });
  it("iniciativa: passar a vez dá a volta e conta a rodada; tirar a da vez passa pra próxima", () => {
    let ini = { ...m.iniciativaDaCena([], "c"), entradas: [{ id: "a" }, { id: "b" }, { id: "c" }] };
    ini = m.passarVez(ini); assert.equal(ini.vez, "a"); assert.equal(ini.rodada, 1);
    ini = m.passarVez(m.passarVez(ini)); assert.equal(ini.vez, "c");
    ini = m.passarVez(ini); assert.equal(ini.vez, "a"); assert.equal(ini.rodada, 2);
    ini = m.passarVez(ini, -1); assert.equal(ini.vez, "c"); assert.equal(ini.rodada, 1);
    ini = m.tirarDaIniciativa(ini, "c"); assert.equal(ini.vez, "a");
    ini = m.tirarDaIniciativa(m.tirarDaIniciativa(ini, "a"), "b"); assert.equal(ini.vez, null);
    assert.equal(m.idDaIniciativa("c"), "iniciativa:c");
  });
  it("vida: inteiros, quebrados (superficial) e perdidos (agravante)", () => {
    assert.deepEqual(m.pontosDeVida({ current: 3, max: 5, superficiais: 1 }), ["inteiro", "inteiro", "quebrado", "perdido", "perdido"]);
    assert.deepEqual(m.pontosDeVida({ max: 2 }), ["inteiro", "inteiro"]);
    assert.deepEqual(m.pontosDeVida(null), []);
    assert.equal(m.podeVerVida({ fichaId: "k" }, { gm: false, minhas: ["k"] }), true);
    assert.equal(m.podeVerVida({ fichaId: "k" }, { gm: false, minhas: [] }), false);
    assert.equal(m.podeVerVida({ npcId: "n" }, { gm: true }), false);
  });
  it("animação só em rolagem nova", () => {
    const agora = Date.parse("2026-11-09T12:00:05Z");
    const msg = { rolagem: {}, criado_em: "2026-11-09T12:00:04Z" };
    assert.equal(m.deveAnimarRolagem(msg, { abertaEm: agora - 60000, agora }), true);
    assert.equal(m.deveAnimarRolagem({ ...msg, criado_em: "2026-11-09T12:00:00Z" }, { abertaEm: agora, agora }), false);
    assert.equal(m.deveAnimarRolagem({ criado_em: msg.criado_em }, { abertaEm: 0, agora }), false);
  });
});

describe("rolar iniciativa (09/11)", async () => {
  const m = await import("./mesa.js");
  const sempre = (v) => () => v; // aleatorio fixo: 0.7 → face 8 (sucesso); 0.1 → face 2
  const fichas = {
    a: { atributosGerais: { destreza: 3 }, proficiencias: { percepcao: 1 }, descritores: [] },
    k: { atributosGerais: { destreza: 2 }, proficiencias: { percepcao: 2 }, descritores: ["veloz"] },
  };
  let base = m.iniciativaDaCena([], "principal");
  base = m.adicionarNaIniciativa(base, { id: "a", nome: "Almah", fichaId: "a" });
  base = m.adicionarNaIniciativa(base, { id: "k", nome: "Kiryu", fichaId: "k" });
  base = m.adicionarNaIniciativa(base, { id: "g", nome: "Goblin", valor: 4 });
  it("ficha rola Destreza + Percepção (padrão); Veloz +1; NPC fica com o valor digitado", () => {
    const { ini, resumo } = m.rolarIniciativa(base, { fichaDe: (e) => fichas[e.fichaId] || null, aleatorio: sempre(0.7) });
    assert.deepEqual(resumo.map((r) => [r.nome, r.dados, r.sucessos, r.valor]), [["Almah", 4, 4, 4], ["Kiryu", 4, 4, 5]]);
    // Kiryu 5; Almah 4 e Goblin 4 empatam → Destreza (Almah 3) e ficha antes de NPC
    assert.deepEqual(ini.entradas.map((e) => e.id), ["k", "a", "g"]);
    assert.equal(ini.vez, null); assert.equal(ini.rodada, 1);
    assert.match(m.textoDaIniciativa(resumo, "Destreza + Percepção"), /^Iniciativa \(Destreza \+ Percepção\): Almah 4 \[8 8 8 8\] · Kiryu 5 \(Veloz \+1\)/);
  });
  it("empate: maior Destreza primeiro; depois ficha antes de NPC", () => {
    const e = m.ordenarIniciativa([
      { id: "npc", valor: 2 }, { id: "d1", valor: 2, fichaId: "x", desempate: 1 }, { id: "d3", valor: 2, fichaId: "y", desempate: 3 },
    ]);
    assert.deepEqual(e.map((x) => x.id), ["d3", "d1", "npc"]);
  });
  it("Mestre escolhe outro Atributo + Proficiência; Veloz manual liga/desliga", () => {
    const { resumo } = m.rolarIniciativa(base, { fichaDe: (e) => fichas[e.fichaId] || null, atributo: "destreza", proficiencia: "esquiva", aleatorio: sempre(0.1) });
    assert.deepEqual(resumo.map((r) => [r.dados, r.sucessos]), [[4, 0], [3, 0]]); // proficiência ausente conta como grau mínimo (1)
    let ini = m.velozNaIniciativa(base, "g", true);
    assert.equal(ini.entradas.find((x) => x.id === "g").valor, 5);
    ini = m.velozNaIniciativa(ini, "g", false);
    assert.equal(ini.entradas.find((x) => x.id === "g").valor, 4);
  });
});

describe("dano, condições e macros no token (09/11)", async () => {
  const m = await import("./mesa.js");
  it("superficial quebra; com todos quebrados vira agravante; agravante tira ponto", () => {
    let hp = { current: 2, max: 3, superficiais: 1 };
    let d = m.ferimentoNoHp(hp, "superficial");
    assert.deepEqual([d.current, d.superficiais], [2, 2]);
    assert.match(m.textoDoFerimento("Almah", "superficial", hp, d), /^Almah sofreu 1 ferimento superficial \(vida 2\/3, 2 quebrados\)/);
    const d2 = m.ferimentoNoHp(d, "superficial");
    assert.deepEqual([d2.current, d2.superficiais], [1, 1]);
    assert.match(m.textoDoFerimento("Almah", "superficial", d, d2), /virou agravante/);
    const d3 = m.ferimentoNoHp({ current: 3, max: 3 }, "agravante");
    assert.deepEqual([d3.current, d3.superficiais], [2, 0]);
  });
  it("correções manuais: desfazer quebrado e recuperar ponto (sem passar do máximo)", () => {
    assert.equal(m.ferimentoNoHp({ current: 2, max: 3, superficiais: 1 }, "tirarQuebrado").superficiais, 0);
    assert.equal(m.ferimentoNoHp({ current: 2, max: 3, superficiais: 0 }, "tirarQuebrado").superficiais, 0);
    assert.equal(m.ferimentoNoHp({ current: 2, max: 3 }, "recuperarPonto").current, 3);
    assert.equal(m.ferimentoNoHp({ current: 3, max: 3 }, "recuperarPonto").current, 3);
  });
  it("condições ligam/desligam e vêm na ordem do catálogo", () => {
    let t = { id: "t" };
    t = m.alternarCondicao(t, "sangrando");
    t = m.alternarCondicao(t, "envenenado");
    assert.deepEqual(m.condicoesDoToken(t).map((c) => c.id), ["envenenado", "sangrando"]);
    t = m.alternarCondicao(t, "sangrando");
    assert.deepEqual(t.condicoes, ["envenenado"]);
  });
  it("macros: adiciona (nome único, sem vazio), tira, e quem pode editar", () => {
    let o = m.macrosDaFicha([], "k");
    o = m.adicionarMacro(o, { id: "1", nome: "Espada", atributo: "destreza", proficiencia: "combateCorpoACorpo", extra: 1 });
    o = m.adicionarMacro(o, { id: "2", nome: "  ", atributo: "forca", proficiencia: "atletismo" });
    o = m.adicionarMacro(o, { id: "3", nome: "espada", atributo: "forca", proficiencia: "combateCorpoACorpo", extra: 99 });
    assert.deepEqual(o.macros.map((x) => [x.id, x.atributo, x.extra]), [["3", "forca", 10]]);
    assert.equal(m.tirarMacro(o, "3").macros.length, 0);
    assert.equal(m.macrosDaFicha([o], "k").macros.length, 1);
    assert.equal(m.podeEditarMacros("k", { gm: false, minhas: ["k"] }), true);
    assert.equal(m.podeEditarMacros("k", { gm: false, minhas: [] }), false);
  });
});

describe("limiar do dado no chat (09/11)", async () => {
  const m = await import("./mesa.js");
  it("seletor vai de 2+ a 10+ e o /r aceita o mesmo intervalo", () => {
    assert.deepEqual(m.ALVOS_DE_ROLAGEM, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(m.parseComandoRolagem("/r 3 5+").alvo, 5);
    assert.equal(m.parseComandoRolagem("/r 3 1+").alvo, 2);
    assert.equal(m.rolarDados(4, 3, () => 0.15).sucessos, 0);
    assert.equal(m.rolarDados(4, 2, () => 0.15).sucessos, 4);
  });
});

describe("re-rolar um dado do chat (09/11)", async () => {
  const m = await import("./mesa.js");
  const msg = { id: "x", tipo: "rolagem", texto: "Destreza + Armas", autor: { id: "ficha:k", nome: "Kiryu", tipo: "ficha", jogador: "Ana" }, rolagem: { faces: [1, 4, 8], alvo: 6, sucessos: 1, criticos: 0 }, para: "mestre" };
  it("re-rola só o dado clicado e recalcula os sucessos", () => {
    const r = m.rerrolarDado(msg.rolagem, 0, () => 0.95);
    assert.deepEqual(r.faces, [10, 4, 8]);
    assert.equal(r.sucessos, 2); assert.equal(r.criticos, 1);
    assert.deepEqual(r.rerrolagem, { indice: 0, de: 1, para: 10 });
    assert.deepEqual(msg.rolagem.faces, [1, 4, 8]);
  });
  it("vira mensagem nova, mesmo autor e mesmo destino, com o rótulo do que mudou", () => {
    const n = m.mensagemDeRerrolagem(msg, 1, { aleatorio: () => 0.65 });
    assert.notEqual(n.id, "x");
    assert.equal(n.para, "mestre"); assert.equal(n.autor.jogador, "Ana");
    assert.equal(n.texto, "Re-rolagem do dado 2 (4 → 7) — Destreza + Armas");
    const n2 = m.mensagemDeRerrolagem(n, 2, { aleatorio: () => 0.05, porMestre: true });
    assert.equal(n2.texto, "Re-rolagem do dado 3 (8 → 1) pelo Mestre — Destreza + Armas");
  });
  it("quem pode: Mestre sempre; jogador só as próprias", () => {
    assert.equal(m.podeRerrolar(msg, { gm: true }), true);
    assert.equal(m.podeRerrolar(msg, { eu: "Ana" }), true);
    assert.equal(m.podeRerrolar(msg, { eu: "Bia" }), false);
    assert.equal(m.podeRerrolar({ ...msg, tipo: "fala" }, { gm: true }), false);
  });
});

describe("Mesa 02/12: tamanho, borracha parcial e descritores", async () => {
  const m = await import("./mesa.js");
  it("tamanho da mesa vem da config da cena, com limites", () => {
    assert.deepEqual([m.configDaMesa([]).largura, m.configDaMesa([]).altura], [m.MESA_LARGURA, m.MESA_ALTURA]);
    const c = m.configDaMesa([{ id: "config", tipo: "config", largura: 5000, altura: 99999 }]);
    assert.equal(c.largura, 5000);
    assert.equal(c.altura, m.MESA_TAMANHO_MAX);
    assert.equal(m.tamanhoEmQuadrados(60, 70), 4200);
    assert.deepEqual(m.retanguloDeArraste([100, 100], [4500, 300], 8, { largura: 5000, altura: 2000 }), { x: 100, y: 100, w: 4400, h: 200 });
  });
  it("borracha corta só o pedaço do traço dentro da área", () => {
    const { fora, dentro } = m.cortarTracoNoRetangulo([[0, 50], [100, 50]], { x: 40, y: 0, w: 20, h: 100 });
    assert.deepEqual(fora, [[[0, 50], [40, 50]], [[60, 50], [100, 50]]]);
    assert.deepEqual(dentro, [[[40, 50], [60, 50]]]);
    const naBorda = m.cortarTracoNoRetangulo([[0, 0], [10, 0], [10, 10]], { x: -5, y: -5, w: 30, h: 30 });
    assert.deepEqual(naBorda.fora, []);
    const longe = m.cortarTracoNoRetangulo([[0, 0], [10, 0]], { x: 50, y: 50, w: 10, h: 10 });
    assert.deepEqual(longe.fora, [[[0, 0], [10, 0]]]);
  });
  it("[Nome N] no chat vira descritor; o resto continua texto", () => {
    assert.deepEqual(m.partesDaMensagem("ataco com [Preciso 2] e [letal], não [xyz]"), [
      "ataco com ", { descritorId: "preciso", n: 2 }, " e ", { descritorId: "letal", n: null }, ", não [xyz]",
    ]);
    assert.deepEqual(m.partesDaMensagem("sem nada"), ["sem nada"]);
    assert.equal(m.textoDoDescritorNoChat({ nome: "Preciso", temN: true }, 2), "[Preciso 2]");
    assert.equal(m.textoDoDescritorNoChat({ nome: "Letal", temN: false }, 2), "[Letal]");
  });
  it("marcador de descritor na mesa é objeto do tabuleiro (vai com a cena)", () => {
    const d = m.marcadorDeDescritor({ id: "d1", descritorId: "letal", n: 3, x: 10, y: 20 });
    assert.deepEqual(d, { id: "d1", tipo: "descritor", descritorId: "letal", n: null, x: 10, y: 20, ordem: 0 });
    assert.equal(m.marcadorDeDescritor({ id: "d2", descritorId: "nao-existe", x: 0, y: 0 }), null);
    assert.ok(m.TIPOS_DO_TABULEIRO.includes("descritor"));
    assert.equal(m.comCena(d, "c2").cena, "c2");
  });
});

describe("normalizarGiro (08/12: rodinha gira o token)", async () => {
  const { normalizarGiro } = await import("./mesa.js");
  it("mantém entre 0 e 359 e arredonda", () => {
    assert.equal(normalizarGiro(0), 0);
    assert.equal(normalizarGiro(15), 15);
    assert.equal(normalizarGiro(360), 0);
    assert.equal(normalizarGiro(375), 15);
    assert.equal(normalizarGiro(-15), 345);
    assert.equal(normalizarGiro(-720), 0);
    assert.equal(normalizarGiro(14.6), 15);
  });
  it("valor inválido vira 0", () => {
    assert.equal(normalizarGiro(undefined), 0);
    assert.equal(normalizarGiro("x"), 0);
    assert.equal(normalizarGiro(null), 0);
  });
});

describe("token: setas e régua que move (08/12)", async () => {
  const { tokenNoPonto, moverPorSeta, moverPelaRegua } = await import("./mesa.js");
  const a = { id: "a", tipo: "imagem", redondo: true, x: 0, y: 0, w: 70, h: 70 };
  const b = { id: "b", tipo: "imagem", redondo: true, x: 35, y: 0, w: 70, h: 70 };
  const mapa = { id: "m", tipo: "imagem", x: -500, y: -500, w: 2000, h: 2000 };
  it("acha o token de cima debaixo do ponto e respeita quem pode mexer", () => {
    assert.equal(tokenNoPonto([mapa, a, b], [50, 35]).id, "b");
    assert.equal(tokenNoPonto([mapa, a, b], [10, 35]).id, "a");
    assert.equal(tokenNoPonto([mapa, a, b], [50, 35], (o) => o.id === "a").id, "a");
    assert.equal(tokenNoPonto([mapa, a, b], [300, 300]), null);
    assert.equal(tokenNoPonto([mapa, a, b], [2, 2]), null); // canto fora do círculo
  });
  it("setas andam um passo; outra tecla não faz nada", () => {
    assert.deepEqual(moverPorSeta(a, "ArrowRight", 70), { x: 70, y: 0 });
    assert.deepEqual(moverPorSeta(a, "ArrowUp", 70), { x: 0, y: -70 });
    assert.deepEqual(moverPorSeta(a, "ArrowLeft", 10), { x: -10, y: 0 });
    assert.deepEqual(moverPorSeta(a, "ArrowDown", 70), { x: 0, y: 70 });
    assert.equal(moverPorSeta(a, "Enter", 70), null);
  });
  it("régua leva o token o mesmo tanto que mediu", () => {
    const m = moverPelaRegua(a, [35, 35], [245, 105]);
    assert.equal(m.x, 210); assert.equal(m.y, 70); assert.equal(m.id, "a");
  });
});

describe("barrasDoToken (08/12)", async () => {
  const { barrasDoToken } = await import("./mesa.js");
  it("DoD: usa as barras que a ficha manda", () => {
    const b = barrasDoToken({}, { barrasMesa: [{ id: "pv", rotulo: "PV", atual: 20, max: 27 }, { id: "pe", rotulo: "PE", atual: 8, max: 9 }, { id: "catarse", rotulo: "Catarse", atual: 0, max: 5 }] });
    assert.deepEqual(b.map((x) => [x.id, x.atual, x.max]), [["pv", 20, 27], ["pe", 8, 9], ["catarse", 0, 5]]);
  });
  it("Point: HP (com pontos), MP e SP da ficha; corta fora do limite", () => {
    const b = barrasDoToken({}, { hp: { current: 2, max: 3, superficiais: 1 }, mp: { current: 9, max: 3 }, sp: { current: 1, max: 3 } });
    assert.deepEqual(b.map((x) => [x.id, x.atual, x.max]), [["hp", 2, 3], ["mp", 3, 3], ["sp", 1, 3]]);
    assert.deepEqual(b[0].pontos, ["inteiro", "quebrado", "perdido"]);
  });
  it("sem máximo não tem barra; token sem ficha usa o PV dele", () => {
    assert.deepEqual(barrasDoToken({}, { hp: { current: 0, max: 0 } }), []);
    assert.deepEqual(barrasDoToken({ pv: { atual: 5, max: 10 } }, null).map((x) => [x.id, x.atual]), [["pv", 5]]);
    assert.deepEqual(barrasDoToken({}, null), []);
  });
});

describe("avaliarValor (08/12: conta no campo de PV/PE)", async () => {
  const { avaliarValor } = await import("./mesa.js");
  it("conta absoluta", () => {
    assert.equal(avaliarValor("27-8", 27), 19);
    assert.equal(avaliarValor("27 - 8 + 2", 0), 21);
    assert.equal(avaliarValor("12", 27), 12);
  });
  it("começando com sinal mexe no valor atual", () => {
    assert.equal(avaliarValor("-8", 27), 19);
    assert.equal(avaliarValor("+5", 20), 25);
    assert.equal(avaliarValor("−3", 10), 7); // sinal tipográfico
    assert.equal(avaliarValor("-5-3", 20), 12);
  });
  it("texto inválido não muda nada", () => {
    assert.equal(avaliarValor("", 5), null);
    assert.equal(avaliarValor("abc", 5), null);
    assert.equal(avaliarValor("2*3", 5), null);
    assert.equal(avaliarValor("10-", 5), null);
  });
});

it("mostrar a todos: só imagem segura passa", async () => {
  const { normalizarMostrar } = await import("./mesa.js");
  assert.equal(normalizarMostrar({ url: "javascript:alert(1)" }), null);
  assert.equal(normalizarMostrar(null), null);
  assert.equal(normalizarMostrar({ url: "data:text/html,oi" }), null);
  const m = normalizarMostrar({ id: "m1", url: "https://x.supabase.co/a.png", nome: "Akira", autor: "Mestre" });
  assert.deepEqual(m, { id: "m1", url: "https://x.supabase.co/a.png", nome: "Akira", autor: "Mestre" });
  assert.ok(normalizarMostrar({ url: "data:image/png;base64,AAA" }));
});

it("cartão público do mostrar a todos", async () => {
  const { cartaoPublicoPoint, resumirDescricao, normalizarMostrar } = await import("./mesa.js");
  assert.equal(cartaoPublicoPoint({ name: "X", race: "Elfo", visivelJogador: false, traits: "segredo" }), null);
  assert.deepEqual(cartaoPublicoPoint({ name: "Akira", race: "Ookami", epithet: "—", visivelJogador: true, traits: "Ruiva, sorriso largo." }), { nome: "Akira", linha: "Ookami", descricao: "Ruiva, sorriso largo." });
  assert.equal(cartaoPublicoPoint({ name: "Y", visivelJogador: true }), null);
  const longo = "Frase um curta. ".repeat(40);
  const r = resumirDescricao(longo, 100);
  assert.ok(r.length <= 101 && r.endsWith("…"));
  const m = normalizarMostrar({ url: "https://a/b.png", cartao: { nome: "A", linha: "L", descricao: "D".repeat(900) } });
  assert.equal(m.cartao.descricao.length, 400);
  assert.equal(normalizarMostrar({ url: "https://a/b.png", cartao: { nome: "A" } }).cartao, undefined);
});

describe("normalizarMostrar: origem (09/12)", () => {
  it("só guarda a origem \"colada\"", async () => {
    const { normalizarMostrar } = await import("./mesa.js");
    assert.equal(normalizarMostrar({ url: "https://e.com/a.png", origem: "colada" }).origem, "colada");
    assert.equal(normalizarMostrar({ url: "https://e.com/a.png", origem: "javascript" }).origem, undefined);
  });
});

describe("derrotados (10/12)", () => {
  it("só token sem ficha, com PV máximo e PV atual 0 ou menos", async () => {
    const { tokenDerrotado, caiuAgora } = await import("./mesa.js");
    assert.equal(tokenDerrotado({ pv: { atual: 0, max: 10 } }), true);
    assert.equal(tokenDerrotado({ pv: { atual: -2, max: 10 } }), true);
    assert.equal(tokenDerrotado({ pv: { atual: 1, max: 10 } }), false);
    assert.equal(tokenDerrotado({ pv: { atual: 0, max: 0 } }), false);
    assert.equal(tokenDerrotado({ fichaId: "kiryu", pv: { atual: 0, max: 10 } }), false);
    assert.equal(tokenDerrotado({}), false);
    assert.equal(caiuAgora({ pv: { atual: 1, max: 5 } }, { pv: { atual: 0, max: 5 } }), true);
    assert.equal(caiuAgora({ pv: { atual: 0, max: 5 } }, { pv: { atual: -1, max: 5 } }), false);
    assert.equal(caiuAgora(undefined, { pv: { atual: 0, max: 5 } }), true);
  });
  it("tirar derrotados da ordem de turno passa a vez para o próximo vivo", async () => {
    const { tirarDerrotadosDaIniciativa, idsDerrotados } = await import("./mesa.js");
    const objetos = [
      { id: "a", pv: { atual: 0, max: 5 } }, { id: "b", pv: { atual: 3, max: 5 } }, { id: "c", pv: { atual: 0, max: 5 } }, { id: "k", fichaId: "kiryu" },
    ];
    assert.deepEqual([...idsDerrotados(objetos)], ["a", "c"]);
    const ini = { entradas: [{ id: "e1", tokenId: "k" }, { id: "e2", tokenId: "a" }, { id: "e3", tokenId: "c" }, { id: "e4", tokenId: "b" }, { id: "e5", nome: "Livre" }], vez: "e2", rodada: 2 };
    const r = tirarDerrotadosDaIniciativa(ini, objetos);
    assert.deepEqual(r.entradas.map((e) => e.id), ["e1", "e4", "e5"]);
    assert.equal(r.vez, "e4");
    assert.equal(r.rodada, 2);
    assert.equal(tirarDerrotadosDaIniciativa({ entradas: [], vez: null }, objetos).entradas.length, 0);
  });
});

describe("modificadores da rolagem pelos descritores da mensagem (15/12)", async () => {
  const { modificadoresDoTexto, planoDaRolagem, rolarComModificadores, rerrolarDado } = await import("./mesa.js");
  const seq = (valores) => { let i = 0; return () => valores[i++ % valores.length]; };
  it("lê só os descritores que mexem na rolagem, com N", () => {
    assert.deepEqual(modificadoresDoTexto("[Sortudo] ataque [Lento 2] [Queimadura 1]"), [{ id: "sortudo", n: 1 }, { id: "lento", n: 2 }]);
    assert.deepEqual(modificadoresDoTexto("sem nada"), []);
  });
  it("dados a menos/mais, garantidos, limiar", () => {
    const p = planoDaRolagem(10, 6, modificadoresDoTexto("[Lento 1] [Firme 2] [Reabastecer] [Pesado]"));
    assert.equal(p.dados, 8); assert.equal(p.garantidos, 2); assert.equal(p.alvo, 7);
    assert.equal(planoDaRolagem(5, 6, modificadoresDoTexto("[Leve]")).alvo, 5);
    assert.equal(planoDaRolagem(5, 6, modificadoresDoTexto("[Leve] [Blindado]")).alvo, 6);
    assert.equal(planoDaRolagem(5, 6, modificadoresDoTexto("[Blindado] [Perfurante]")).alvo, 6);
    assert.equal(planoDaRolagem(5, 6, modificadoresDoTexto("[Pesado] [Blindado]")).alvo, 7);
  });
  it("Sortudo re-rola o primeiro 1 ou 2; Azarado o primeiro sucesso", () => {
    // d10 = floor(x*10)+1: 0.0→1, 0.75→8, 0.35→4, 0.95→10
    const r = rolarComModificadores(3, 6, [{ id: "sortudo", n: 1 }], seq([0.0, 0.75, 0.35, 0.95]));
    assert.deepEqual(r.faces, [10, 8, 4]);
    assert.deepEqual(r.trocas, [{ indice: 0, de: 1, para: 10, por: "Sortudo" }]);
    assert.equal(r.sucessos, 2);
    const a = rolarComModificadores(3, 6, [{ id: "azarado", n: 1 }], seq([0.35, 0.65, 0.0, 0.1]));
    assert.deepEqual(a.faces, [4, 2, 1]); assert.equal(a.sucessos, 0); assert.equal(a.trocas[0].por, "Azarado");
  });
  it("Sortudo e Azarado acumulam (15/12)", () => {
    assert.deepEqual(modificadoresDoTexto("[Sortudo 2] [Azarado]"), [{ id: "sortudo", n: 2 }, { id: "azarado", n: 1 }]);
    assert.deepEqual(modificadoresDoTexto("[Sortudo] [Sortudo]"), [{ id: "sortudo", n: 2 }]);
    // faces 1, 2, 1 -> Sortudo 2 re-rola os dois primeiros (para 10 e 8); o terceiro fica
    const r = rolarComModificadores(3, 6, [{ id: "sortudo", n: 2 }], seq([0.0, 0.1, 0.0, 0.95, 0.75]));
    assert.deepEqual(r.faces, [10, 8, 1]);
    assert.deepEqual(r.trocas.map((t) => t.indice), [0, 1]);
    assert.ok(r.mods.includes("Sortudo 2"));
    // Azarado 2 (29/12): só 6 e 7 — faces 6, 9, 7: o 6 e o 7 viram 1 e 4; o 9 fica
    const a = rolarComModificadores(3, 6, [{ id: "azarado", n: 2 }], seq([0.55, 0.85, 0.65, 0.0, 0.35]));
    assert.deepEqual(a.faces, [1, 9, 4]);
    assert.equal(a.sucessos, 1);
    // Sortudo 1 + Azarado 2 = Azarado 1
    const c = rolarComModificadores(2, 6, [{ id: "sortudo", n: 1 }, { id: "azarado", n: 2 }], seq([0.65, 0.65, 0.0]));
    assert.deepEqual(c.faces, [1, 7]);
  });
  it("garantidos e Veloz somam no resultado e continuam após re-rolar um dado", () => {
    const r = rolarComModificadores(4, 6, [{ id: "firme", n: 1 }, { id: "veloz", n: 1 }], seq([0.0]));
    assert.equal(r.faces.length, 3); assert.equal(r.sucessos, 2);
    assert.equal(rerrolarDado(r, 0, () => 0.95).sucessos, 3);
  });
  it("sem modificadores é a rolagem de sempre", () => {
    assert.deepEqual(Object.keys(rolarComModificadores(3, 6, [], seq([0.5]))).sort(), ["alvo", "criticos", "faces", "sucessos"]);
  });
});

describe("descritor com N escolhido de novo soma (15/12)", async () => {
  const { adicionarDescritorAoTexto, modificadoresDoTexto } = await import("./mesa.js");
  const { DESCRITORES } = await import("./data/descritores.js");
  const d = (id) => DESCRITORES.find((x) => x.id === id);
  it("Queimadura 1 + Queimadura 1 = Queimadura 2, no mesmo lugar", () => {
    let t = adicionarDescritorAoTexto("Ataque", d("queimadura"), 1);
    assert.equal(t, "Ataque [Queimadura 1] ");
    t = adicionarDescritorAoTexto(`${t}de fogo`, d("queimadura"), 1);
    assert.equal(t, "Ataque [Queimadura 2] de fogo");
    assert.equal(adicionarDescritorAoTexto(t, d("queimadura"), 3), "Ataque [Queimadura 5] de fogo");
  });
  it("Ágil soma; sem N não repete", () => {
    assert.equal(adicionarDescritorAoTexto("[Ágil 1]", d("agil"), 1), "[Ágil 2]");
    assert.equal(adicionarDescritorAoTexto("[Sortudo]", d("sortudo")), "[Sortudo 2]");
    assert.equal(adicionarDescritorAoTexto("[Azarado 2] x", d("azarado")), "[Azarado 3] x");
    assert.equal(adicionarDescritorAoTexto("oi", d("sortudo")), "oi [Sortudo] ");
  });
  it("repetidos digitados somam na rolagem", () => {
    assert.deepEqual(modificadoresDoTexto("[Lento 1] [Lento 1]"), [{ id: "lento", n: 2 }]);
  });
});

it("tokensNoRetangulo pega só tokens com o centro dentro da zona e que posso mexer", async () => {
  const { tokensNoRetangulo, moverGrupo } = await import("./mesa.js");
  const objs = [
    { id: "a", tipo: "imagem", redondo: true, x: 0, y: 0, w: 70, h: 70 },
    { id: "b", tipo: "imagem", redondo: true, x: 100, y: 0, w: 70, h: 70 },
    { id: "c", tipo: "imagem", redondo: true, x: 400, y: 400, w: 70, h: 70 },
    { id: "m", tipo: "imagem", x: 0, y: 0, w: 900, h: 900 },
    { id: "d", tipo: "imagem", redondo: true, x: 50, y: 50, w: 70, h: 70, travado: true },
  ];
  const area = { x: 0, y: 0, w: 200, h: 120 };
  assert.deepEqual(tokensNoRetangulo(objs, area), ["a", "b", "d"]);
  assert.deepEqual(tokensNoRetangulo(objs, area, (o) => !o.travado), ["a", "b"]);
  assert.deepEqual(tokensNoRetangulo(objs, null), []);
  assert.deepEqual(moverGrupo([{ id: "a", x: 10, y: 20 }], 70, -10), [{ id: "a", x: 80, y: 10 }]);
});

it("marcacaoDoTexto: **negrito**, *itálico*, ***os dois*** (16/12)", async () => {
  const { marcacaoDoTexto: f } = await import("./mesa.js");
  assert.deepEqual(f("oi **forte** e *leve*").map((p) => [p.texto, p.negrito, p.italico]), [["oi ", false, false], ["forte", true, false], [" e ", false, false], ["leve", false, true]]);
  assert.deepEqual(f("***ambos***")[0], { texto: "ambos", negrito: true, italico: true });
  assert.deepEqual(f("****ação****")[0], { texto: "ação", negrito: true, italico: true });
  assert.equal(f("2 * 3 * 4").length, 1);
  assert.equal(f("2 * 3 * 4")[0].italico, false);
  assert.equal(f("**")[0].texto, "**");
});

it("pedacosComImagens: links de imagem/GIF viram imagem no chat (16/12)", async () => {
  const { pedacosComImagens: f, mensagemDeFala } = await import("./mesa.js");
  assert.deepEqual(f("olha https://x.com/a.gif legal"), [{ texto: "olha " }, { imagem: "https://x.com/a.gif" }, { texto: " legal" }]);
  assert.deepEqual(f("https://media.tenor.com/abc/tenor.gif"), [{ imagem: "https://media.tenor.com/abc/tenor.gif" }]);
  assert.deepEqual(f("https://site.com/pagina"), [{ texto: "https://site.com/pagina" }]);
  assert.deepEqual(f("http://x.com/a.png"), [{ texto: "http://x.com/a.png" }]);
  const longa = "data:image/gif;base64," + "A".repeat(3000);
  assert.equal(mensagemDeFala({ nome: "A" }, longa).texto, longa);
  assert.equal(mensagemDeFala({ nome: "A" }, "x".repeat(3000)).texto.length, 2000);
});

it("podeApagarMensagem: Mestre apaga qualquer uma, jogador só as suas (17/12)", async () => {
  const { podeApagarMensagem: f } = await import("./mesa.js");
  const minha = { id: "1", autor: { nome: "K", jogador: "Ana" } };
  const doMestre = { id: "2", autor: { nome: "Mestre", tipo: "mestre" } };
  assert.equal(f(minha, { gm: true }), true);
  assert.equal(f(doMestre, { gm: true }), true);
  assert.equal(f(minha, { eu: "ana" }), true);
  assert.equal(f(minha, { eu: "Bia" }), false);
  assert.equal(f(doMestre, { eu: "Ana" }), false);
  assert.equal(f(minha, {}), false);
  assert.equal(f(null, { gm: true }), false);
});

it("nomes temporários do Mestre (17/12)", async () => {
  const { identidadeTemporaria: f, lerNomesTemporarios, gruposDeIdentidades, AUTOR_MESTRE, GRUPO_TEMPORARIOS } = await import("./mesa.js");
  assert.deepEqual(f("  Guarda   da Ponte "), { id: "temp:guarda-da-ponte", nome: "Guarda da Ponte", img: null, tipo: "npc", grupo: GRUPO_TEMPORARIOS });
  assert.equal(f("Taverneiro Ávila").id, "temp:taverneiro-avila");
  assert.equal(f("   "), null);
  const mem = { getItem: () => JSON.stringify(["Guarda", "guarda", "", "Velho"]) };
  assert.deepEqual(lerNomesTemporarios(mem), ["Guarda", "Velho"]);
  assert.deepEqual(lerNomesTemporarios({ getItem: () => "lixo" }), []);
  const g = gruposDeIdentidades([{ ...AUTOR_MESTRE }, f("Guarda"), f("Velho")]);
  assert.deepEqual(g.map((x) => [x.rotulo, x.itens.length]), [["Mestre", 1], [GRUPO_TEMPORARIOS, 2]]);
});

describe("'Falar como': tokens na frente e NPCs da biblioteca (29/12)", async () => {
  const m = await import("./mesa.js");
  const base = m.identidadesDaMesa({
    gm: true,
    personagens: [{ id: "a", name: "Almah" }, { id: "k", name: "Kiryu" }, { id: "e", name: "Emeaver" }],
    npcs: [{ id: "n1", nome: "Lorde X", local: "Suth" }],
  });
  it("quem tem token no plano vem logo depois do Mestre, no grupo 'Na mesa'", () => {
    const l = m.comTokensNaFrente(base, [{ tipo: "imagem", fichaId: "k" }, { tipo: "imagem", fichaId: "e" }, { tipo: "desenho", fichaId: "a" }]);
    assert.deepEqual(l.slice(0, 3).map((i) => [i.nome, i.grupo]), [["Mestre", "Mestre"], ["Emeaver", "Na mesa"], ["Kiryu", "Na mesa"]]);
    assert.equal(m.gruposDeIdentidades(l)[1].rotulo, "Na mesa");
    assert.equal(l.length, base.length);
  });
  it("NPCs da biblioteca e modelos de token entram uma vez só e podem ir para 'Na mesa'", () => {
    const bib = m.identidadesDaBiblioteca({ npcs: [{ id: "b1", nome: "Blade" }], modelos: [{ id: "m1", nome: "Blade" }, { id: "m2", nome: "Capitão Oruvel" }], jaTem: base });
    assert.deepEqual(bib.map((i) => i.id), ["npc:bib-b1", "modelo:m2"]);
    assert.equal(m.gruposDeIdentidades(bib)[0].rotulo, "Biblioteca");
    const l = m.comTokensNaFrente([...base, ...bib], [{ tipo: "imagem", modeloId: "m2", nome: "Capitão Oruvel 2" }, { tipo: "imagem", npcId: "bib-b1" }]);
    assert.deepEqual(l.filter((i) => i.grupo === "Na mesa").map((i) => i.nome), ["Blade", "Capitão Oruvel"]);
  });
  it("sem token, a ordem não muda", () => {
    assert.deepEqual(m.comTokensNaFrente(base, []), base);
  });
});

describe("Tokens da biblioteca com HP, MP e SP (29/12)", async () => {
  const m = await import("./mesa.js");
  it("token personalizado nasce com HP, MP e SP do modelo", () => {
    const t = m.tokenPersonalizado({ id: "t", modelo: { id: "modelo:x", nome: "Blade", pvMax: 10, mpMax: 4, spMax: 2 }, x: 0, y: 0, tamanhoGrade: 70 });
    assert.deepEqual([t.pv, t.mp, t.sp], [{ atual: 10, max: 10 }, { atual: 4, max: 4 }, { atual: 2, max: 2 }]);
  });
  it("no Point, token sem ficha mostra barras HP/MP/SP; no DoD, só PV", () => {
    const o = { pv: { atual: 5, max: 10 }, mp: { atual: 1, max: 4 }, sp: { atual: 2, max: 2 } };
    assert.deepEqual(m.barrasDoToken(o, null, { d20: false }).map((b) => [b.id, b.atual, b.max]), [["hp", 5, 10], ["mp", 1, 4], ["sp", 2, 2]]);
    assert.deepEqual(m.barrasDoToken(o, null).map((b) => b.id), ["pv"]);
  });
  it("editar o modelo da biblioteca mantém o id e troca os valores", () => {
    const e = m.modeloEditado({ id: "modelo:x", tipo: "modelo-token", ordem: -8000, nome: "Blade", pvMax: 10 }, { nome: " Blade Rubra ", url: "u", tamanho: "2", pvMax: "12", mpMax: "3", spMax: "", pvVisivel: true });
    assert.deepEqual(e, { id: "modelo:x", tipo: "modelo-token", ordem: -8000, nome: "Blade Rubra", url: "u", tamanho: 2, pvMax: 12, mpMax: 3, spMax: 0, pvVisivel: true });
  });
});

describe("Token de NPC atribuído a jogador (29/12)", async () => {
  const m = await import("./mesa.js");
  const objs = [
    { id: "a", tipo: "imagem", redondo: true, nome: "Blade", modeloId: "modelo:x", dono: "Berta", cena: "c1" },
    { id: "b", tipo: "imagem", redondo: true, nome: "Berta", dono: "Berta" },
    { id: "c", tipo: "imagem", redondo: true, nome: "Kiryu", fichaId: "k", dono: "Berta" },
    { id: "d", tipo: "imagem", redondo: true, nome: "Goblin", modeloId: "modelo:g", dono: null },
  ];
  it("só o token de NPC do jogador vira identidade (não o avatar nem a ficha)", () => {
    assert.deepEqual(m.identidadesDosNpcsDoJogador(objs, "berta").map((i) => [i.id, i.grupo]), [["token:a", "Meus NPCs"]]);
    assert.equal(m.ehTokenDeNpcDoJogador(objs[3], "Berta"), false);
  });
  it("token no plano leva a identidade para 'Na mesa'; o jogador pode mover", () => {
    const ids = m.identidadesDosNpcsDoJogador(objs, "Berta");
    assert.equal(m.comTokensNaFrente(ids, [objs[0]])[0].grupo, "Na mesa");
    assert.equal(m.podeMoverImagem({ ...objs[0], camada: "token" }, { gm: false, camadaAtiva: "token", eu: "Berta" }), true);
  });
});
