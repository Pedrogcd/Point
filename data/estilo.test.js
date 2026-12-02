import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  maestriaDoPersonagem, trocarPostura, escolherModificador, alternarSegundo, aplicarEstiloNoAtaque,
  consumirModificadores, modificadoresDisponiveis, custoDoUso, trocaGratisRestante, repeteNaFicha,
  CHAVE_MAESTRIA, descritoresDaPostura,
} from "./estilo.js";
import { comGrausEfetivos } from "../racasCatalogo.js";
import { resolveAtaque } from "../engine.js";

const modal = (ativas = ["maestria-de-estilo", "postura-ofensiva", "postura-defensiva", "postura-veloz"]) => [{ disciplinaId: "arquetipo-guerreiro-modal", habilidadesAtivas: ativas }];
const ficha = (extra = {}) => ({ id: "g", mp: { current: 3, max: 3 }, disciplinas: modal(), ...extra });
const ap = (c, p) => ({ ...c, ...p });

describe("Mesa de estilo (02/12, seção 5)", () => {
  it("acha a Maestria (Modal com posturas desbloqueadas; Preciso sem posturas)", () => {
    const m = maestriaDoPersonagem(modal());
    assert.equal(m.modal, true);
    assert.deepEqual(m.posturasDesbloqueadas, ["postura-ofensiva", "postura-defensiva", "postura-veloz"]);
    const p = maestriaDoPersonagem([{ disciplinaId: "arquetipo-guerreiro-preciso", habilidadesAtivas: ["maestria-de-estilo"] }]);
    assert.equal(p.modal, false);
    assert.equal(maestriaDoPersonagem([{ disciplinaId: "arquetipo-guerreiro-preciso", habilidadesAtivas: [] }]), null);
  });
  it("troca de postura: marca a grátis da cena, não desconta MP (o jogador desconta); bloqueada não troca; limpa o modificador", () => {
    const m = maestriaDoPersonagem(modal());
    let c = ficha({ mp: { current: 0, max: 3 }, estilo: { modificadores: ["letal"] } });
    c = ap(c, trocarPostura(c, m, "postura-ofensiva"));
    assert.equal(trocaGratisRestante(c), 0);
    assert.deepEqual(c.estilo.modificadores, []);
    c = ap(c, trocarPostura(c, m, "postura-defensiva"));
    assert.equal(c.estilo.postura, "postura-defensiva");
    assert.equal(c.mp.current, 0, "MP não muda");
    assert.equal(trocarPostura(c, m, "postura-de-fogo"), null, "não desbloqueada");
  });
  it("modificadores: base + os da postura", () => {
    const m = maestriaDoPersonagem(modal());
    assert.deepEqual(modificadoresDisponiveis(ficha({ estilo: { postura: "postura-defensiva" } }), m), ["letal", "preciso_1", "perfurante", "esmagador_1", "firme_1", "agil_1"]);
    assert.deepEqual(modificadoresDisponiveis(ficha({ estilo: { postura: "postura-veloz" } }), m), ["letal", "preciso_1", "perfurante", "esmagador_1", "veloz"]);
  });
  it("custo do uso: Modal 1º do turno grátis, depois 2 MP; Poder/Preciso 1º da cena grátis, depois 1 MP", () => {
    const m = maestriaDoPersonagem(modal());
    let c = ficha();
    c = ap(c, escolherModificador(c, m, "letal"));
    assert.equal(c.usosTurno[CHAVE_MAESTRIA], true);
    assert.equal(c.mp.current, 3);
    c = ap(c, escolherModificador(c, m, "preciso_1"));
    assert.deepEqual(c.estilo.modificadores, ["preciso_1"], "troca dentro do mesmo uso não cobra");
    c = ap(c, consumirModificadores(c));
    c = ap(c, escolherModificador(c, m, "letal"));
    assert.equal(c.mp.current, 1, "repetir no turno: 2 MP");
    const mp = maestriaDoPersonagem([{ disciplinaId: "arquetipo-guerreiro-preciso", habilidadesAtivas: ["maestria-de-estilo"] }]);
    assert.deepEqual(custoDoUso({ usosCena: { [CHAVE_MAESTRIA]: true } }, mp), { mp: 1, gratis: null });
    assert.deepEqual(custoDoUso({}, mp), { mp: 0, gratis: "cena" });
  });
  it("segundo modificador (Modal): 2 MP, guarda 2; desligar devolve", () => {
    const m = maestriaDoPersonagem(modal());
    let c = ficha();
    c = ap(c, escolherModificador(c, m, "letal"));
    c = ap(c, alternarSegundo(c, m));
    assert.equal(c.mp.current, 1);
    c = ap(c, escolherModificador(c, m, "perfurante"));
    assert.deepEqual(c.estilo.modificadores, ["letal", "perfurante"]);
    c = ap(c, alternarSegundo(c, m));
    assert.deepEqual([c.mp.current, c.estilo.modificadores], [3, ["letal"]]);
  });
  it("redundância no ataque: Letal/Preciso/Esmagador repetidos = Sangramento 1 (teto 2); Perfurante ignora Resistente", () => {
    const m = maestriaDoPersonagem(modal());
    const c = ficha({ estilo: { modificadores: ["letal", "esmagador_1"], segundo: true } });
    const r = aplicarEstiloNoAtaque(c, m, ["letal", "esmagador_1"]);
    assert.ok(r.descritores.includes("sangramento_2"), JSON.stringify(r));
    const sem = aplicarEstiloNoAtaque(ficha({ estilo: { modificadores: ["preciso_1"] } }), m, []);
    assert.deepEqual(sem.descritores, ["preciso_1"]);
    const perf = aplicarEstiloNoAtaque(ficha({ estilo: { modificadores: ["perfurante"] } }), m, ["perfurante"]);
    assert.ok(perf.descritores.includes("ignora_resistente"));
    const alvo = { atributosGerais: { vigor: 2 }, descritores: ["resistente"] };
    const res = resolveAtaque({ attacker: {}, defender: alvo, totalDiceAtaque: 1, descritoresAtaque: perf.descritores, totalDiceDefesaManual: 0 });
    assert.equal(res.resistente, false);
  });
  it("Postura Ofensiva: ataque ganha Letal; se já tem Letal, +1d10 (e Letal do modificador repete)", () => {
    const m = maestriaDoPersonagem(modal());
    const c = ficha({ estilo: { postura: "postura-ofensiva", modificadores: ["letal"] } });
    assert.equal(repeteNaFicha("letal", c, m, []), true);
    const r = aplicarEstiloNoAtaque(c, m, []);
    assert.ok(r.descritores.includes("letal") && r.descritores.includes("sangramento_1"), JSON.stringify(r));
    assert.equal(aplicarEstiloNoAtaque(ficha({ estilo: { postura: "postura-ofensiva" } }), m, ["letal"]).dadosExtras, 1);
  });
  it("Postura Veloz dá Veloz ao personagem (Sortudo se já tem Veloz)", () => {
    const m = maestriaDoPersonagem(modal());
    const c = ficha({ estilo: { postura: "postura-veloz" } });
    assert.deepEqual(descritoresDaPostura(c, m, []), ["veloz"]);
    assert.deepEqual(descritoresDaPostura(c, m, ["veloz"]), ["sortudo"]);
    assert.ok(comGrausEfetivos(c).character.descritores.includes("veloz"));
    assert.ok(!comGrausEfetivos(ficha({ estilo: { postura: "postura-de-fogo" } })).character.descritores?.includes("veloz"));
  });
});
