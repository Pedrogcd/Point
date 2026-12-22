import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  aplicarEdicoes, editarCampo, restaurarChave, normalizarEdicoes,
  catalogoDeHabilidadesEditaveis, definicaoDoCampo, valorOriginal,
} from "./edicoesHabilidades.js";
import { getVariacaoPorId, habilidadesDeArquetipoDoPersonagem, custoDaHabilidade } from "./arquetipos.js";
import { getMagiaPorId, getDisciplinaPorId } from "./magias.js";
import { migrarPersonagem } from "../personagens.js";

const habDe = (disc, id) => getVariacaoPorId(disc).habilidades.find((h) => h.id === id);

describe("Trocas de 02/12 no JSON", () => {
  it("Artista Marcial: Respiração vira Golpe Rápido (geral, 2 MP) nas três variações", () => {
    for (const v of ["percussao", "pontos-vitais", "fluxo"]) {
      const h = habDe(`arquetipo-artista-marcial-${v}`, "golpe-rapido");
      assert.ok(h && h.geral, v);
      assert.equal(h.custo, "2 MP");
      assert.match(h.texto, /Leve ou desarmado\. Os dois ataques são feitos com 1 grau a menos no atributo \(mínimo 1\)\.$/);
      assert.equal(habDe(`arquetipo-artista-marcial-${v}`, "respiracao"), undefined);
    }
  });
  it("Guerreiro Preciso: Golpe Rápido (hoje Golpe Duplo) e Olho da Mente (1 SP desde 22/12)", () => {
    assert.match(habDe("arquetipo-guerreiro-preciso", "golpe-rapido").texto, /Leve ou desarmado/);
    const olho = habDe("arquetipo-guerreiro-preciso", "olho-da-mente");
    assert.equal(olho.nome, "Olho da Mente");
    assert.deepEqual(custoDaHabilidade(olho.custo), { sp: 1 });
  });
  it("fichas salvas com Respiração / Olho na Brecha migram", () => {
    const p = migrarPersonagem({ id: "t", disciplinas: [
      { disciplinaId: "arquetipo-artista-marcial-fluxo", habilidadesAtivas: ["respiracao"] },
      { disciplinaId: "arquetipo-guerreiro-preciso", habilidadesAtivas: ["olho-na-brecha"] },
    ] });
    assert.deepEqual(p.disciplinas[0].habilidadesAtivas, ["golpe-rapido"]);
    assert.deepEqual(p.disciplinas[1].habilidadesAtivas, ["olho-da-mente"]);
  });
});

describe("Edição de habilidades pelo app (02/12)", () => {
  afterEach(() => aplicarEdicoes({}));

  it("catálogo tem os 8 arquétipos, o Mago e as Raças (22/12)", () => {
    const c = catalogoDeHabilidadesEditaveis();
    assert.equal(c.length, 10);
    assert.equal(c.at(-2).grupo, "Mago");
    assert.equal(c.at(-1).grupo, "Raças");
  });

  it("renomear e mudar custo vale na ficha sem perder o desbloqueio", () => {
    const ed = editarCampo(editarCampo({}, "arq:arquetipo-guerreiro-preciso:estocada", "nome", "Estocada Fina"), "arq:arquetipo-guerreiro-preciso:estocada", "custo", "3 MP");
    aplicarEdicoes(ed);
    const h = habilidadesDeArquetipoDoPersonagem([{ disciplinaId: "arquetipo-guerreiro-preciso", habilidadesAtivas: ["estocada"] }]).find((x) => !x.inata);
    assert.equal(h.nome, "Estocada Fina");
    assert.deepEqual(h.custoInfo, { mp: 3 });
    aplicarEdicoes({});
    assert.equal(habDe("arquetipo-guerreiro-preciso", "estocada").nome, "Olhos Afiados");
  });

  it("geral editada muda em todas as variações do arquétipo", () => {
    aplicarEdicoes(editarCampo({}, "arqg:artista-marcial:golpe-rapido", "custo", "1 MP"));
    for (const v of ["percussao", "pontos-vitais", "fluxo"]) assert.equal(habDe(`arquetipo-artista-marcial-${v}`, "golpe-rapido").custo, "1 MP");
  });

  it("custo de magia é número e chega ao motor; passiva remonta o texto da disciplina", () => {
    aplicarEdicoes({ "item:bombardeio_de_mana": { custoMp: "4" }, "var:arquetipo-guerreiro-preciso": { passiva: "Passiva nova." } });
    assert.equal(getMagiaPorId("bombardeio_de_mana").custoMp, 4);
    assert.match(getDisciplinaPorId("arquetipo-guerreiro-preciso").bonusTexto, /Passiva: Passiva nova\.$/);
  });

  it("valor igual ao original, chave desconhecida e número inválido não ficam salvos", () => {
    const orig = valorOriginal("arq:arquetipo-guerreiro-preciso:estocada", "nome");
    assert.deepEqual(normalizarEdicoes({
      "arq:arquetipo-guerreiro-preciso:estocada": { nome: orig },
      "arq:nao-existe:x": { nome: "a" },
      "item:bombardeio_de_mana": { custoMp: "abc" },
    }), {});
    assert.deepEqual(restaurarChave({ a: { nome: "x" } }, "a"), {});
  });
});

describe("22/12: habilidades raciais na aba Habilidades", () => {
  afterEach(() => aplicarEdicoes({}));
  it("as 6 raças entram com principais e secundárias, e a edição chega na ficha", async () => {
    const { encontrarRaca, encontrarPrincipal } = await import("../racasCatalogo.js");
    const g = catalogoDeHabilidadesEditaveis().find((x) => x.grupo === "Raças");
    assert.equal(g.variacoes.length, 6);
    assert.equal(g.variacoes.reduce((n, v) => n + v.habilidades.length, 0), 48);
    aplicarEdicoes(editarCampo({}, "raca:humano:mana-concentrada", "efeito", "Texto novo."));
    assert.equal(encontrarPrincipal(encontrarRaca("humano"), "mana-concentrada").efeito, "Texto novo.");
    assert.equal(definicaoDoCampo("descricao", "raca:humano:mana-concentrada").rotulo, "Descrição");
  });
});
