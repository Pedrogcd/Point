// Testes dos arquétipos como disciplinas (04/11, docs/revisao/ATUALIZACAO_04-11.md).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ARQUETIPOS, DISCIPLINAS_ARQUETIPO, BONUS_GRAU_POR_ARQUETIPO, chaveDaProficiencia, idDaVariacao,
  getVariacaoPorId, custoDaHabilidade, custoDoCombo, tagDaHabilidade, habilidadesDeArquetipoDoPersonagem, idDaHabilidade,
} from "./arquetipos.js";
import { DISCIPLINAS, getDisciplinaPorId } from "./magias.js";
import { bonusGrauDoPersonagem, comGrausEfetivos } from "../racasCatalogo.js";
import { migrarPersonagem } from "../personagens.js";
import { PROFICIENCIAS_LIST } from "../engine.js";

describe("dados (data/arquetipos.json)", () => {
  it("8 arquétipos × 3 variações = 24 disciplinas, cada uma com 6 habilidades (2 gerais)", () => {
    assert.equal(ARQUETIPOS.length, 8);
    assert.equal(DISCIPLINAS_ARQUETIPO.length, 24);
    for (const a of ARQUETIPOS) {
      assert.equal(a.variacoes.length, 3, a.arquetipo);
      for (const v of a.variacoes) {
        // 22/12: Guerreiro e Bárbaro Poderoso ganharam Técnicas avançadas (8).
        assert.ok(v.habilidades.filter((h) => !h.inata).length >= 6, v.variacao);
        assert.equal(v.habilidades.filter((h) => h.geral && !h.inata).length, 2, v.variacao);
      }
    }
  });
  it("toda proficiência citada (fixaCombate + outrasFixas) existe no motor — inclusive Magias Gerais", () => {
    for (const a of ARQUETIPOS) {
      for (const v of a.variacoes) {
        for (const nome of [v.fixaCombate, ...v.outrasFixas]) assert.ok(chaveDaProficiencia(nome), `${v.variacao}: ${nome}`);
        const combate = PROFICIENCIAS_LIST.find((p) => p.key === chaveDaProficiencia(v.fixaCombate));
        assert.equal(combate.categoria, "combate", `${v.variacao}: fixaCombate`);
        assert.equal(BONUS_GRAU_POR_ARQUETIPO[idDaVariacao(a.arquetipo, v.variacao)].length, 3, v.variacao);
      }
    }
    assert.equal(chaveDaProficiencia("Magias Gerais"), "magiasGerais");
    assert.equal(chaveDaProficiencia("Armas"), "combateCorpoACorpo");
  });
  it("ids únicos e encontrados em DISCIPLINAS (ofícios continuam lá)", () => {
    const ids = DISCIPLINAS_ARQUETIPO.map((d) => d.id);
    assert.equal(new Set(ids).size, 24);
    assert.equal(getDisciplinaPorId("arquetipo-guerreiro-arcano-runico").variacao, "Rúnico");
    assert.ok(DISCIPLINAS.find((d) => d.id === "oficio-magias-de-guerra"));
  });
});

describe("custo e tag", () => {
  it("custoDaHabilidade", () => {
    assert.deepEqual(custoDaHabilidade("1 MP"), { mp: 1 });
    assert.deepEqual(custoDaHabilidade("2 MP"), { mp: 2 });
    assert.deepEqual(custoDaHabilidade("1 SP"), { sp: 1 });
    assert.deepEqual(custoDaHabilidade("1x por cena"), { porCena: true });
  });
  it("tagDaHabilidade", () => {
    assert.equal(tagDaHabilidade({ geral: true, origem: "Geral do arquétipo" }), "geral");
    assert.equal(tagDaHabilidade({ geral: false, origem: "Compartilhada com Protetor Muralha" }), "compartilhada");
    assert.equal(tagDaHabilidade({ geral: false, origem: "Única" }), "unica");
  });
});

describe("na ficha", () => {
  const slot = (id, extra = {}) => ({ disciplinaId: id, habilidadesAtivas: [], ...extra });
  it("+1 nas 3 fixas + (22/12) +1 em todas as de Combate; teto 3", () => {
    const ch = { disciplinas: [slot("arquetipo-guerreiro-modal", { escolhaCombate: "esquiva" })], proficiencias: { combateCorpoACorpo: 3 } };
    assert.deepEqual(bonusGrauDoPersonagem(ch).proficiencias, {
      combateCorpoACorpo: 2, desarmado: 1, armasDeFogo: 1, magiaOfensiva: 1, esquiva: 1, bloqueio: 1, fortitude: 1, vontade: 1,
      atletismo: 1, intuicao: 1,
    });
    assert.equal(comGrausEfetivos(ch).character.proficiencias.combateCorpoACorpo, 3); // já no teto
  });
  it("duas variações do mesmo arquétipo: gerais aparecem uma vez só (10 habilidades, não 12)", () => {
    const hs = habilidadesDeArquetipoDoPersonagem([slot("arquetipo-guerreiro-modal"), slot("arquetipo-guerreiro-poder")], { todas: true });
    assert.equal(hs.length, 15); // + a inata do Guerreiro, uma vez só
    assert.equal(hs.filter((h) => h.nome === "Guarda Alta").length, 1);
  });
  it("04/11: começa sem nenhuma habilidade; só as desbloqueadas aparecem", () => {
    // 22/12: só a inata do arquétipo já vem.
    assert.deepEqual(habilidadesDeArquetipoDoPersonagem([slot("arquetipo-guerreiro-modal")]).map((h) => h.nome), ["Domínio das Armas"]);
    const hs = habilidadesDeArquetipoDoPersonagem([slot("arquetipo-guerreiro-modal", { habilidadesAtivas: ["postura-ofensiva", idDaHabilidade({ nome: "Guarda Alta" })] })]);
    assert.deepEqual(hs.map((h) => h.nome).sort(), ["Domínio das Armas", "Guarda Alta", "Postura de Combate"]);
  });
  it("04/11: geral desbloqueada numa variação vale pra outra do mesmo arquétipo (uma vez só)", () => {
    const hs = habilidadesDeArquetipoDoPersonagem([
      slot("arquetipo-guerreiro-modal", { habilidadesAtivas: [idDaHabilidade({ nome: "Guarda Alta" })] }),
      slot("arquetipo-guerreiro-poder"),
    ]);
    assert.deepEqual(hs.map((h) => h.nome), ["Domínio das Armas", "Guarda Alta"]);
  });
  it("04/11: a migração não corta as habilidades desbloqueadas em 3 (vai até as 6)", () => {
    const ids = getVariacaoPorId("arquetipo-guerreiro-modal").habilidades.map(idDaHabilidade);
    const m = migrarPersonagem({ id: "x", name: "X", disciplinas: [slot("arquetipo-guerreiro-modal", { habilidadesAtivas: ids }), null, null] });
    assert.equal(m.disciplinas[0].habilidadesAtivas.length, ids.length);
  });
  it("slot de arquétipo sobrevive à migração da ficha", () => {
    const m = migrarPersonagem({ id: "x", name: "X", disciplinas: [slot("arquetipo-ladino-gatuno", { escolhaCombate: "esquiva" }), null, null] });
    assert.equal(m.disciplinas[0].disciplinaId, "arquetipo-ladino-gatuno");
    assert.equal(m.disciplinas[0].escolhaCombate, "esquiva");
  });
  it("getVariacaoPorId devolve os dados do JSON", () => {
    assert.equal(getVariacaoPorId("arquetipo-guerreiro-arcano-rúnico"), null);
    assert.equal(getVariacaoPorId("arquetipo-guerreiro-arcano-runico").fixaCombate, "Armas");
  });
});

describe("Mago: ofícios mágicos como arquétipo (04/11)", () => {
  it("os 5 ofícios e a Magia Inata ficam no arquétipo Mago, com nome 'Mago: <variação>'", async () => {
    const { DISCIPLINAS, nomeDaDisciplina, ARQUETIPO_MAGO } = await import("./magias.js");
    const mago = DISCIPLINAS.filter((d) => d.arquetipo === ARQUETIPO_MAGO);
    assert.equal(mago.length, 6);
    assert.equal(nomeDaDisciplina(DISCIPLINAS.find((d) => d.id === "oficio-encantamentos")), "Mago: Encantamentos");
    assert.equal(nomeDaDisciplina(DISCIPLINAS.find((d) => d.id === "magia-inata")), "Mago: Magia Inata");
    assert.equal(nomeDaDisciplina(DISCIPLINAS.find((d) => d.id === "arquetipo-guerreiro-modal")), "Guerreiro: Modal");
    for (const d of mago) assert.ok(d.foco, d.id);
  });
});

describe("Guerreiro — mudanças de 06/11", async () => {
  const { custoDaHabilidade, habilidadesIniciaisDaVariacao, getVariacaoPorId, idDaHabilidade } = await import("./arquetipos.js");
  it("custo '0 MP (1ª vez da cena); depois 1 MP': 1º uso da cena grátis, depois 1 MP", () => {
    assert.deepEqual(custoDaHabilidade("0 MP (1ª vez da cena); depois 1 MP"), { mp: 1, primeiraGratis: "cena" });
  });
  it("custo do Modal '0 MP (1ª vez do turno); 2 MP para repetir'", () => {
    assert.deepEqual(custoDaHabilidade("0 MP (1ª vez do turno); 2 MP para repetir"), { mp: 2, primeiraGratis: "turno" });
  });
  it("Modal começa com Maestria de Estilo; Poder e Preciso não começam com nada", () => {
    assert.deepEqual(habilidadesIniciaisDaVariacao("arquetipo-guerreiro-modal"), ["maestria-de-estilo"]);
    assert.deepEqual(habilidadesIniciaisDaVariacao("arquetipo-guerreiro-poder"), []);
    assert.deepEqual(habilidadesIniciaisDaVariacao("arquetipo-guerreiro-preciso"), []);
  });
  it("Modal tem as quatro posturas (Ofensiva, Defensiva, Veloz, de Fogo) e não tem mais Troca Fluida", () => {
    const ids = getVariacaoPorId("arquetipo-guerreiro-modal").habilidades.map(idDaHabilidade);
    for (const id of ["postura-ofensiva", "postura-defensiva", "postura-veloz", "postura-de-fogo"]) assert.ok(ids.includes(id), id);
    assert.ok(!ids.includes("troca-fluida") && !ids.includes("postura-agil"));
  });
});

describe("09/11, 3ª e 4ª rodadas", async () => {
  const m = await import("./arquetipos.js");
  it("Resistir à Dor: 1 SP e 1x por cena", () => {
    assert.deepEqual(m.custoDaHabilidade("1 SP (1x por cena)"), { sp: 1, porCena: true });
    const furia = m.getVariacaoPorId("arquetipo-barbaro-poderoso");
    assert.equal(furia.habilidades.find((h) => h.nome === "Resistir à Dor").custo, "1 SP (1x por cena)");
    assert.ok(furia.habilidades.some((h) => h.nome === "Tudo ou Nada") && !furia.habilidades.some((h) => h.nome === "Golpe Descontrolado"));
  });
  it("Inabalável: passiva do ponto de vida temporário", () => {
    // 26/11: a passiva tem as duas partes (PV temporário 1x por dia E Fúria sem SP com PV temporário).
    const passiva = m.getVariacaoPorId("arquetipo-barbaro-inabalavel").passiva;
    assert.match(passiva, /^Uma vez por dia, pode começar um combate já com 1 ponto de vida temporário\./);
    assert.match(passiva, /Enquanto tiver ponto de vida temporário, pode entrar em Fúria sem gastar SP\./); // 30/12: refeita
  });
  it("Guerreiro Poder: passiva Poder dá +1 Força", () => {
    assert.deepEqual(m.BONUS_GRAU_POR_HABILIDADE_ARQUETIPO["arquetipo-guerreiro-poder"].poder, [{ tipo: "atributo", chave: "forca", teto: 4 }]);
    assert.ok(m.getVariacaoPorId("arquetipo-guerreiro-poder").habilidades.some((h) => h.id === "poder" && h.nome === "Força Treinada"));
  });
});

describe("Bárbaro: Poderoso e Selvagem (13/11)", async () => {
  const m = await import("./arquetipos.js");
  it("Poderoso: passiva de armas Pesadas, Golpe Gigante no lugar do Rugido", () => {
    const v = m.getVariacaoPorId("arquetipo-barbaro-poderoso");
    assert.match(v.passiva, /^Ataques com Pesado ganham Sortudo\./);
    assert.match(v.passiva, /Em Fúria, se você tiver ao menos 1 ponto de vida quebrado ou perdido/); // 30/12: refeita
    assert.deepEqual(v.habilidades.map((h) => h.nome), ["Braço Pesado", "Fúria", "Resistir à Dor", "Tudo ou Nada", "Golpe Gigante", "Brutalidade", "Alma de Sangue", "Último Golpe", "Fúria Implacável", "Força de Bárbaro"]);
    assert.equal(m.getVariacaoPorId("arquetipo-barbaro-furia"), null);
  });
  it("Selvagem: fixas Desarmado, Sobrevivência e Percepção; habilidades da revisão 4 (22/12)", () => {
    const v = m.getVariacaoPorId("arquetipo-barbaro-selvagem");
    assert.deepEqual(m.BONUS_GRAU_POR_ARQUETIPO["arquetipo-barbaro-selvagem"].map((b) => b.chave), ["desarmado", "sobrevivencia", "percepcao"]);
    const nomes = v.habilidades.filter((h) => !h.geral).map((h) => h.nome);
    assert.deepEqual(nomes, ["Sede de Mana", "Garras Selvagens", "Corpo Selvagem", "Forma Bestial", "Fúria Instintiva", "Fúria por Sangue"]);
    const hab = (n) => v.habilidades.find((x) => x.nome === n);
    assert.equal(m.idDaHabilidade(hab("Sede de Mana")), "mordida-selvagem");
    assert.equal(m.idDaHabilidade(hab("Corpo Selvagem")), "couro-selvagem");
    assert.deepEqual(m.custoDaHabilidade(hab("Forma Bestial").custo), { mp: 2 });
    assert.equal(hab("Fúria por Sangue").requisito.disciplinas, 2);
  });
  it("ids antigos apontam para os novos", () => {
    assert.equal(m.idAtualDaVariacao("arquetipo-barbaro-furia"), "arquetipo-barbaro-poderoso");
    assert.equal(m.idAtualDaVariacao("arquetipo-barbaro-sanguinario"), "arquetipo-barbaro-selvagem");
    assert.equal(m.idAtualDaVariacao("arquetipo-guardiao-muralha"), "arquetipo-protetor-muralha");
    assert.equal(m.idAtualDaVariacao("arquetipo-guerreiro-poder"), "arquetipo-guerreiro-poder");
  });
});

describe("Bárbaro Inabalável (26/11)", async () => {
  const m = await import("./arquetipos.js");
  const v = m.getVariacaoPorId("arquetipo-barbaro-inabalavel");
  const h = (n) => v.habilidades.find((x) => x.nome === n);
  it("Inamovível vira Inabalável; Contra-Atacar a Dor 1 SP sem Esmagador; Pele de Pedra 2 MP 1x por cena", () => {
    assert.ok(h("Inabalável") && !h("Inamovível"));
    assert.deepEqual(m.custoDaHabilidade(h("Contra-Atacar a Dor").custo), { mp: 2 }); // 30/12
    assert.doesNotMatch(h("Contra-Atacar a Dor").texto, /Esmagador/);
    assert.deepEqual(m.custoDaHabilidade(h("Pele de Pedra").custo), { sp: 1, porCena: true }); // 30/12
    assert.doesNotMatch(h("Pele de Pedra").texto, /os dois ganha 2/); // revisão 4 (22/12)
    assert.match(h("Grito de Resistência").texto, /Resistente \+1/);
    assert.equal(h("Inabalável").tipo, "Passiva");
    assert.ok(h("Vigor de Bárbaro").requisito && h("Fúria Resistente").requisito);
    assert.equal(m.idDaHabilidade(h("Vigor de Bárbaro")), "vigor");
    assert.deepEqual(m.BONUS_GRAU_POR_HABILIDADE_ARQUETIPO["arquetipo-barbaro-inabalavel"].vigor, [{ tipo: "atributo", chave: "vigor", teto: 5 }]);
  });
});

describe("22/12: revisão 2 de Guerreiro e Bárbaro Poderoso", async () => {
  const m = await import("./arquetipos.js");
  const hab = (v, nome) => m.getVariacaoPorId(v).habilidades.find((h) => h.nome === nome);
  it("renomeadas mantêm o id salvo nas fichas", () => {
    assert.equal(m.idDaHabilidade(hab("arquetipo-guerreiro-modal", "Postura de Combate")), "postura-ofensiva");
    assert.equal(m.idDaHabilidade(hab("arquetipo-guerreiro-preciso", "Golpe Duplo")), "golpe-rapido");
    assert.equal(m.idDaHabilidade(hab("arquetipo-guerreiro-preciso", "Olhos Afiados")), "estocada");
  });
  it("custos novos e Fúria Total removida", () => {
    assert.equal(hab("arquetipo-guerreiro-poder", "Golpe Gigante").custo, "2 MP");
    assert.equal(hab("arquetipo-barbaro-poderoso", "Golpe Gigante").custo, "2 MP");
    assert.deepEqual(m.custoDaHabilidade(hab("arquetipo-guerreiro-preciso", "Olho da Mente").custo), { sp: 1 });
    assert.equal(hab("arquetipo-barbaro-poderoso", "Fúria Total"), undefined);
    assert.equal(hab("arquetipo-barbaro-poderoso", "Fúria").descritores, "Transformação");
  });
  it("Técnica avançada exige 2 disciplinas", () => {
    const v = hab("arquetipo-guerreiro-preciso", "Velocidade");
    assert.match(m.motivoDoRequisito(v, 1), /exige pelo menos 2 disciplinas/);
    assert.equal(m.motivoDoRequisito(v, 2), null);
    assert.equal(m.motivoDoRequisito(hab("arquetipo-guerreiro-preciso", "Borrão"), 1), null);
    const avancadas = ["Postura Avançada", "Troca Avançada"].map((n) => hab("arquetipo-guerreiro-modal", n))
      .concat(["Golpe Bem Balanceado", "Estilo Poderoso"].map((n) => hab("arquetipo-guerreiro-poder", n)))
      .concat(["Ímpeto", "Velocidade"].map((n) => hab("arquetipo-guerreiro-preciso", n)))
      .concat(["Fúria Implacável", "Força de Bárbaro"].map((n) => hab("arquetipo-barbaro-poderoso", n)));
    for (const h of avancadas) assert.equal(h.requisito?.disciplinas, 2, h?.nome);
  });
});

describe("22/12: inata do arquétipo", async () => {
  const m = await import("./arquetipos.js");
  it("toda variação do Guerreiro e do Bárbaro já vem com a inata, sem desbloquear", () => {
    for (const id of ["arquetipo-guerreiro-modal", "arquetipo-guerreiro-poder", "arquetipo-guerreiro-preciso", "arquetipo-barbaro-poderoso", "arquetipo-barbaro-selvagem", "arquetipo-barbaro-inabalavel"]) {
      const hs = m.habilidadesDeArquetipoDoPersonagem([{ disciplinaId: id, habilidadesAtivas: [] }]);
      assert.equal(hs.length, 1, id);
      assert.equal(hs[0].tag, "inata");
      assert.equal(hs[0].desbloqueada, true);
    }
    assert.deepEqual(m.custoDaHabilidade(m.getVariacaoPorId("arquetipo-guerreiro-modal").habilidades[0].custo), { mp: 1 });
    // 29/12: o Ladino ganhou a inata Ocultar Presença.
    const lad = m.habilidadesDeArquetipoDoPersonagem([{ disciplinaId: "arquetipo-ladino-gatuno", habilidadesAtivas: [] }]);
    assert.deepEqual(lad.map((h) => [h.nome, h.tag]), [["Ocultar Presença", "inata"]]);
    // 29/12: o Caçador também ganhou a sua (Tiro Pronto).
    assert.deepEqual(m.habilidadesDeArquetipoDoPersonagem([{ disciplinaId: "arquetipo-cacador-atirador", habilidadesAtivas: [] }]).map((h) => h.nome), ["Tiro Pronto"]);
  });
});

describe("Tipos e combo (29/12)", () => {
  it("toda habilidade é Ataque, Defesa, Status, Utilidade ou Passiva", () => {
    for (const a of ARQUETIPOS) {
      const hs = a.variacoes.flatMap((v) => v.habilidades).concat(a.inata ? [a.inata] : []);
      for (const h of hs) assert.ok(["Ataque", "Defesa", "Status", "Utilidade", "Passiva"].includes(h.tipo), `${h.nome}: ${h.tipo}`);
    }
  });
  const hab = (nome, tipo, custo) => ({ nome, tipo, custo });
  it("só de MP: maior mana + 1 por habilidade a mais", () => {
    assert.deepEqual(custoDoCombo([hab("a", "Ataque", "1 MP"), hab("b", "Ataque", "2 MP")]), { ok: true, tipo: "Ataque", mp: 3, sp: 0 });
    assert.equal(custoDoCombo([hab("a", "Ataque", "1 MP"), hab("b", "Ataque", "2 MP"), hab("c", "Ataque", "2 MP")]).mp, 4);
  });
  it("com SP: paga o SP e +1 MP por habilidade de mana", () => {
    assert.deepEqual(custoDoCombo([hab("a", "Ataque", "1 SP"), hab("b", "Ataque", "2 MP")]), { ok: true, tipo: "Ataque", mp: 1, sp: 1 });
  });
  it("tipos diferentes, passiva ou uma habilidade só não combam", () => {
    assert.equal(custoDoCombo([hab("a", "Ataque", "1 MP"), hab("b", "Defesa", "1 MP")]).ok, false);
    assert.equal(custoDoCombo([hab("a", "Ataque", "1 MP"), hab("b", "Ataque", "—")]).ok, false);
    assert.equal(custoDoCombo([hab("a", "Ataque", "1 MP")]).ok, false);
  });
});

describe("29/12: as cinco inatas aprovadas", () => {
  it("todo arquétipo tem inata, que já vem em toda variação", () => {
    const esperadas = { "Caçador": "Tiro Pronto", "Comandante": "Voz de Comando", "Protetor": "Escudo como Arma", "Artista Marcial": "Corpo como Arma", "Guerreiro Arcano": "Arma Canalizada" };
    for (const a of ARQUETIPOS) {
      assert.ok(a.inata, a.arquetipo);
      if (esperadas[a.arquetipo]) assert.equal(a.inata.nome, esperadas[a.arquetipo]);
      for (const v of a.variacoes) assert.equal(v.habilidades.filter((h) => h.inata).length, 1, v.variacao);
    }
  });
});

describe("29/12: tipo Passiva", () => {
  it("as habilidades sem gasto de recurso viram Passiva e não entram em combo", async () => {
    const { ARQUETIPOS } = await import("./arquetipos.js");
    const hs = ARQUETIPOS.flatMap((a) => a.variacoes.flatMap((v) => v.habilidades));
    for (const n of ["Força Treinada", "Ataque Oculto", "Fúria Resistente", "Mãos Fortes", "Proteger", "Contra-ataque", "Pacto Arcano"]) assert.equal(hs.find((h) => h.nome === n).tipo, "Passiva", n);
    for (const h of hs.filter((h) => h.tipo === "Passiva")) assert.ok(!/MP|SP/.test(h.custo), `${h.nome}: ${h.custo}`);
  });
});

describe("29/12: Forma Bestial é Transformação", () => {
  it("tem o descritor Transformação, como a Fúria", async () => {
    const { ARQUETIPOS } = await import("./arquetipos.js");
    const h = ARQUETIPOS.flatMap((a) => a.variacoes.flatMap((v) => v.habilidades)).find((x) => x.nome === "Forma Bestial");
    assert.equal(h.descritores, "Transformação");
  });
});

describe("29/12: Ladino revisado na página", () => {
  it("Assassino: passiva Letal +1, Sede de Sangue com id antigo, técnicas avançadas", async () => {
    const { ARQUETIPOS } = await import("./arquetipos.js");
    const v = ARQUETIPOS.flatMap((a) => a.variacoes).find((x) => x.arquetipo === "Ladino" && x.variacao === "Assassino");
    assert.match(v.passiva, /Letal \+1/);
    assert.equal(v.habilidades.find((h) => h.nome === "Sede de Sangue").id, "sangue-continuo");
    const gran = v.habilidades.find((h) => h.nome === "Gran Assassino 1");
    assert.equal(gran.id, "morte-silenciosa");
    assert.equal(gran.requisito.disciplinas, 2);
    assert.equal(v.habilidades.find((h) => h.nome === "Passos Ocultos").tipo, "Utilidade");
  });
});

describe("30/12: propostas aceitas na página (Modal, Poder, Trapaceiro)", () => {
  it("Modal: troca de postura na passiva; Poder: renomeadas mantêm o id", async () => {
    const m = await import("./arquetipos.js");
    const modal = m.getVariacaoPorId("arquetipo-guerreiro-modal");
    assert.match(modal.passiva, /troca grátis como reação/);
    assert.deepEqual(m.habilidadesIniciaisDaVariacao("arquetipo-guerreiro-modal"), ["maestria-de-estilo"]);
    for (const n of ["Postura de Combate", "Postura Defensiva", "Postura Veloz", "Postura de Fogo"]) assert.equal(modal.habilidades.find((h) => h.nome === n).custo, "Troca de postura", n);
    const poder = m.getVariacaoPorId("arquetipo-guerreiro-poder").habilidades;
    assert.equal(m.idDaHabilidade(poder.find((h) => h.nome === "Força Treinada")), "poder");
    assert.equal(m.idDaHabilidade(poder.find((h) => h.nome === "Estilo Poderoso")), "postura-poderosa");
    assert.equal(poder.find((h) => h.nome === "Golpe Bem Balanceado").descritores, "Vantagem");
    assert.match(m.getVariacaoPorId("arquetipo-ladino-trapaceiro").passiva, /no estado Oculto/);
  });
});

describe("30/12: Bárbaro Poderoso e Inabalável refeitos", () => {
  it("mantêm os ids antigos e trazem os ajustes do Pedro", async () => {
    const m = await import("./arquetipos.js");
    const po = m.getVariacaoPorId("arquetipo-barbaro-poderoso").habilidades;
    assert.equal(m.idDaHabilidade(po.find((h) => h.nome === "Fúria Implacável")), "furia-inabalada");
    assert.doesNotMatch(po.find((h) => h.nome === "Fúria Implacável").texto, /2 pontos de vida/);
    assert.ok(po.find((h) => h.nome === "Último Golpe"));
    const ina = m.getVariacaoPorId("arquetipo-barbaro-inabalavel");
    assert.match(ina.habilidades.find((h) => h.nome === "Fúria Resistente").texto, /ao menos 1 ferimento agravante/);
    assert.ok(ina.habilidades.find((h) => h.nome === "Ainda de Pé"));
    assert.deepEqual(ina.descritores, ["Resistente", "Super Blindado", "Selado"]);
  });
});
