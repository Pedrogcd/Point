// 29/12 (Pedro): a inata do arquétipo aparece embaixo da disciplina, já
// marcada, uma vez por arquétipo.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadAppModule } from "./renderTestUtils.js";

const mod = await loadAppModule();
const base = mod.SEED_CHARACTERS[0];
const render = (disciplinas) => renderToStaticMarkup(React.createElement(mod.CharacterSheet, { character: { ...base, disciplinas }, onUpdateCharacter: () => {} }));

describe("Inata embaixo da disciplina (29/12)", () => {
  it("mostra a inata do Ladino uma vez só, com descritor", () => {
    const html = render([{ disciplinaId: "arquetipo-ladino-gatuno", habilidadesAtivas: [] }, { disciplinaId: "arquetipo-ladino-assassino", habilidadesAtivas: [] }]);
    assert.equal(html.split('data-inata="Ocultar Presença"').length - 1, 1);
    const i = html.indexOf('data-inata="Ocultar Presença"');
    const bloco = html.slice(i, i + 3000);
    assert.match(bloco, /Inata · já vem/);
    assert.match(bloco, /Descritores: Oculto/);
  });
  it("disciplina que não é arquétipo não mostra inata; o Caçador mostra Tiro Pronto", () => {
    assert.ok(!render([{ disciplinaId: "magia-inata", habilidadesAtivas: [] }]).includes("data-inata="));
    assert.ok(render([{ disciplinaId: "arquetipo-cacador-atirador", habilidadesAtivas: [] }]).includes('data-inata="Tiro Pronto"'));
  });
});
