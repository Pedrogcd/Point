import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  RUNAS, GRUPOS_RUNA, grupoDaRuna, runasEquipadasDaFicha, equiparRuna, desequiparRuna,
  motivoParaNaoAtivar, ativarRuna, repararRuna, resumoDasRunas, MAX_RUNAS_EQUIPADAS,
} from "./runas.js";
import { comGrausEfetivos } from "../racasCatalogo.js";
import { descritoresEfetivosDoAtaque } from "../engine.js";

const base = (extra = {}) => ({ id: "t", mp: { current: 3, max: 3, quebrada: 0 }, sp: { current: 3, max: 3, quebrada: 0 }, encantamentosAtivos: [], ...extra });
const aplicar = (c, patch) => ({ ...c, ...patch });

describe("Runas de encantamento (02/12)", () => {
  it("uma runa por encantamento, nos 4 grupos com as cores", () => {
    assert.equal(RUNAS.length, 15);
    assert.deepEqual(GRUPOS_RUNA.map((g) => g.cor), ["#A83A2E", "#2F8577", "#4A6B96", "#A9762C"]);
    assert.equal(grupoDaRuna("encantamento_letal").id, "ofensivo");
    assert.equal(grupoDaRuna("encantamento_veloz").id, "pessoal");
    assert.equal(grupoDaRuna("encantamento_potente_forca").id, "atributo");
    assert.equal(grupoDaRuna("pericia_encantada").id, "especial");
  });
  it("equipar até 3; sem repetir", () => {
    let c = base();
    for (const id of ["encantamento_letal", "encantamento_sortudo", "encantamento_veloz"]) c = aplicar(c, equiparRuna(c, id));
    assert.equal(runasEquipadasDaFicha(c).length, MAX_RUNAS_EQUIPADAS);
    assert.equal(equiparRuna(c, "encantamento_firme_1"), null);
    assert.equal(equiparRuna(base({ runasEquipadas: ["encantamento_letal"] }), "encantamento_letal"), null);
  });
  it("ativar quebra 1 mana (e 1 SP nas fortes); não passa do que existe", () => {
    let c = base({ runasEquipadas: ["encantamento_sortudo", "encantamento_letal"] });
    c = aplicar(c, ativarRuna(c, "encantamento_sortudo"));
    assert.deepEqual([c.mp.current, c.mp.quebrada, c.sp.current, c.sp.quebrada], [2, 1, 2, 1]);
    assert.deepEqual(c.encantamentosAtivos, ["encantamento_sortudo"]);
    const semMana = base({ runasEquipadas: ["encantamento_letal"], mp: { current: 0, max: 3, quebrada: 3 } });
    assert.equal(motivoParaNaoAtivar(semMana, "encantamento_letal"), "Sem mana para quebrar.");
    assert.equal(ativarRuna(semMana, "encantamento_letal"), null);
    const semSp = base({ runasEquipadas: ["encantamento_sortudo"], sp: { current: 0, max: 3, quebrada: 0 } });
    assert.equal(ativarRuna(semSp, "encantamento_sortudo"), null);
    assert.equal(ativarRuna(base(), "encantamento_letal"), null, "precisa estar equipada");
  });
  it("reparar apaga a runa e devolve a mana, só fora de combate; SP quebrado fica", () => {
    let c = base({ runasEquipadas: ["encantamento_sortudo"] });
    c = aplicar(c, ativarRuna(c, "encantamento_sortudo"));
    assert.equal(repararRuna(c, "encantamento_sortudo", { emCombate: true }), null);
    c = aplicar(c, repararRuna(c, "encantamento_sortudo"));
    assert.deepEqual([c.mp.current, c.mp.quebrada, c.sp.quebrada], [3, 0, 1]);
    assert.deepEqual(c.encantamentosAtivos, []);
    assert.deepEqual(runasEquipadasDaFicha(c), []);
  });
  it("ativa não sai do engaste sem reparar; fichas antigas com ativos ganham engaste", () => {
    const c = base({ encantamentosAtivos: ["encantamento_letal"] });
    assert.deepEqual(runasEquipadasDaFicha(c), ["encantamento_letal"]);
    assert.equal(desequiparRuna(c, "encantamento_letal"), null);
  });
  it("resumo separa ataque e você, e avisa redundância", () => {
    const c = base({ encantamentosAtivos: ["encantamento_letal", "encantamento_resistente", "encantamento_preciso_1", "pericia_encantada"] });
    const r = resumoDasRunas(c, ["letal", "resistente"]);
    assert.deepEqual(r.ataque, ["letal", "preciso_1"]);
    assert.deepEqual(r.voce, ["resistente"]);
    assert.deepEqual(r.especiais, ["Perícia Encantada"]);
    assert.deepEqual(r.avisos, ["Letal repetido: causa Sangramento 1", "Resistente repetido: 1 ponto de vida temporário"]);
    assert.deepEqual(resumoDasRunas(c, ["preciso_2"]).avisos, ["Preciso repetido: +1 (Preciso 2)"]);
  });
  it("descritores das runas ativas entram no ataque (inclusive Esmagador)", () => {
    const c = comGrausEfetivos(base({ encantamentosAtivos: ["encantamento_esmagador_1", "encantamento_letal"] })).character;
    const d = descritoresEfetivosDoAtaque(c, { descritores: [] });
    assert.ok(d.includes("esmagador_1") && d.includes("letal"), JSON.stringify(d));
  });
  it("passiva: proficiência escolhida +1 grau só com o ofício equipado, teto 3", () => {
    const comOficio = { disciplinas: [{ disciplinaId: "oficio-encantamentos", habilidadesAtivas: [] }], proficiencias: { medicina: 1, armasDeFogo: 3 } };
    assert.equal(comGrausEfetivos({ ...comOficio, passivaEncantamentos: "medicina" }).character.proficiencias.medicina, 2);
    assert.equal(comGrausEfetivos({ ...comOficio, passivaEncantamentos: "armasDeFogo" }).character.proficiencias.armasDeFogo, 3);
    assert.equal(comGrausEfetivos({ disciplinas: [], proficiencias: { medicina: 1 }, passivaEncantamentos: "medicina" }).character.proficiencias.medicina, 1);
  });
});

describe("Runas: engastes não trocam de lugar ao ativar", () => {
  it("ordem salva se mantém", () => {
    let c = base({ runasEquipadas: ["encantamento_letal", "encantamento_sortudo", "encantamento_veloz"] });
    c = aplicar(c, ativarRuna(c, "encantamento_sortudo"));
    assert.deepEqual(runasEquipadasDaFicha(c), ["encantamento_letal", "encantamento_sortudo", "encantamento_veloz"]);
  });
});

describe("Runas: Conduíte ocupa 1 dos 3 espaços (spec 02/12, seção 4)", () => {
  it("com Conduíte, só 2 runas equipadas", () => {
    let c = base({ conduiteAtivo: true });
    c = aplicar(c, equiparRuna(c, "encantamento_letal"));
    c = aplicar(c, equiparRuna(c, "encantamento_veloz"));
    assert.equal(equiparRuna(c, "encantamento_sortudo"), null);
  });
});
