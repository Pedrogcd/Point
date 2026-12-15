import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { juntarArestas, paredesDoPlano, planosDaMansao, objetosDaMansao, PREFIXO_MANSAO } from "./mapasMansao.js";
import { paredesDaCena, segmentosQueBloqueiam, caminhoBloqueado } from "./paredes.js";
import { objetosDaCena, configDaMesa } from "./mesa.js";

describe("mapas da mansão", () => {
  it("junta arestas vizinhas num segmento só", () => {
    assert.deepEqual(juntarArestas(["h:0:0", "h:1:0", "h:3:0"]), [[[0, 0], [2, 0]], [[3, 0], [4, 0]]]);
  });
  it("porta tira a parede do vão", () => {
    const { segmentos, portas } = paredesDoPlano({ cols: 4, rows: 2, portas: [{ x: 1, y: 0, v: false, len: 2 }] });
    assert.equal(portas.length, 1);
    assert.ok(segmentos.some(([a, b]) => a[1] === 0 && b[1] === 0 && a[0] === 0 && b[0] === 1));
    assert.ok(segmentos.some(([a, b]) => a[1] === 0 && a[0] === 3 && b[0] === 4));
  });
  it("10 planos, ids únicos, todos com o prefixo e com config do próprio plano", () => {
    const objs = objetosDaMansao({ g: 70 });
    assert.equal(planosDaMansao().length, 10);
    assert.equal(new Set(objs.map((o) => o.id)).size, objs.length);
    for (const p of planosDaMansao()) {
      assert.ok(p.chave.startsWith(PREFIXO_MANSAO));
      const daCena = objetosDaCena(objs, p.chave);
      const c = configDaMesa(daCena);
      assert.deepEqual([c.largura, c.altura, c.tamanhoGrade], [p.cols * 70, p.rows * 70, 70]);
      assert.equal(daCena.filter((o) => o.tipo === "imagem").length, 1);
    }
  });
  it("labirinto: toda sala é alcançável da entrada", () => {
    const lab = planosDaMansao().find((p) => p.chave === "mansao-labirinto");
    const segs = segmentosQueBloqueiam(paredesDaCena(objetosDaCena(objetosDaMansao({ g: 1 }), lab.chave)).map((o) => o));
    const s = 2;
    const mc = lab.cols / s; const mr = lab.rows / s;
    const visto = new Set(["6,8"]);
    const fila = [[6, 8]];
    while (fila.length) {
      const [x, y] = fila.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx; const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= mc || ny >= mr || visto.has(`${nx},${ny}`)) continue;
        if (caminhoBloqueado([x * s + 1, y * s + 1], [nx * s + 1, ny * s + 1], segs)) continue;
        visto.add(`${nx},${ny}`); fila.push([nx, ny]);
      }
    }
    assert.equal(visto.size, mc * mr);
  });
  it("térreo: porta fechada barra o corredor -> quarto; aberta deixa passar", () => {
    const objs = objetosDaMansao({ g: 1 });
    const paredes = paredesDaCena(objetosDaCena(objs, "mansao-terreo"));
    const corredor = [2.5, 10];
    const biblioteca = [2.5, 5];
    assert.equal(caminhoBloqueado(corredor, biblioteca, segmentosQueBloqueiam(paredes)), true);
    const abertas = paredes.map((p) => (p.porta ? { ...p, aberta: true } : p));
    assert.equal(caminhoBloqueado(corredor, biblioteca, segmentosQueBloqueiam(abertas)), false);
    // corredor -> salão de entrada é vão aberto
    assert.equal(caminhoBloqueado([7, 10], [15, 10], segmentosQueBloqueiam(paredes)), false);
  });
});
