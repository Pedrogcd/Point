import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { C, TEMAS, aplicarTema, forcarTema } from "./tema.js";

describe("tema forçado (PDF claro)", () => {
  it("vale por cima do tema do site e devolve o escolhido ao soltar", () => {
    aplicarTema("claro");
    assert.equal(C.noite, TEMAS.claro.noite);
    forcarTema("papel");
    assert.equal(C.noite, "#FFFFFF");
    aplicarTema("escuro"); // o app redesenha e troca o tema do site no meio
    assert.equal(C.noite, "#FFFFFF");
    forcarTema(null);
    assert.equal(C.noite, TEMAS.escuro.noite);
    aplicarTema("escuro");
  });
});
