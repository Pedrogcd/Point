import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { nomeDoArquivo, fatias, paginas, ignorarNoPdf, abrirRecolhidos } from "./pdfDaFicha.js";

describe("PDF contínuo da ficha", () => {
  it("nome do arquivo seguro", () => {
    assert.equal(nomeDoArquivo("Kiryu / Raposa: 3"), "Kiryu Raposa 3.pdf");
    assert.equal(nomeDoArquivo(""), "Ficha.pdf");
  });
  it("fatias cobrem a altura toda", () => {
    assert.deepEqual(fatias(4000, 1600), [[0, 1600], [1600, 1600], [3200, 800]]);
    assert.deepEqual(fatias(100, 1600), [[0, 100]]);
  });
  it("uma página só até o limite do PDF; depois divide", () => {
    assert.deepEqual(paginas(4000), [4000]);
    assert.deepEqual(paginas(30000, 14400), [14400, 14400, 1200]);
  });
  it("ignora o aviso e o conteúdo de <details> fechado", () => {
    const el = (tagName, pai = null, attrs = {}) => ({ tagName, parentElement: pai, hasAttribute: (k) => k in attrs });
    const fechado = { tagName: "DETAILS", open: false };
    const aberto = { tagName: "DETAILS", open: true };
    assert.equal(ignorarNoPdf(el("DIV", null, { "data-so-na-tela": "" })), true);
    assert.equal(ignorarNoPdf(el("DIV", fechado)), true);
    assert.equal(ignorarNoPdf(el("SUMMARY", fechado)), false);
    assert.equal(ignorarNoPdf(el("DIV", aberto)), false);
  });
  it("abre os <details> fechados e, ao desfazer, fecha só os que abriu", () => {
    const a = { open: false }, b = { open: true }, c = { open: false };
    const no = { querySelectorAll: () => [a, b, c] };
    const desfazer = abrirRecolhidos(no);
    assert.deepEqual([a.open, b.open, c.open], [true, true, true]);
    desfazer();
    assert.deepEqual([a.open, b.open, c.open], [false, true, false]);
  });
});
