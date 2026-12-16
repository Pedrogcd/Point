import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { juntarArestas, paredesDoPlano, paredesDoPlanoComImagem, planosDaMansao, objetosDaMansao, PREFIXO_MANSAO, PASTA_MAPAS } from "./mapasMansao.js";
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
  it("12 planos, ids únicos, todos com o prefixo e com config do próprio plano", () => {
    const objs = objetosDaMansao({ g: 70 });
    assert.equal(planosDaMansao().length, 12);
    assert.equal(new Set(objs.map((o) => o.id)).size, objs.length);
    for (const p of planosDaMansao()) {
      assert.ok(p.chave.startsWith(PREFIXO_MANSAO));
      const daCena = objetosDaCena(objs, p.chave);
      const c = configDaMesa(daCena);
      assert.deepEqual([c.largura, c.altura, c.tamanhoGrade], [p.cols * 70, p.rows * 70, 70]);
      const imgs = daCena.filter((o) => o.tipo === "imagem" && o.id === `${p.chave}-mapa`);
      assert.equal(imgs.length, 1);
      if (p.imagem) assert.equal(imgs[0].url, `${PASTA_MAPAS}${p.imagem}`);
      else assert.ok(imgs[0].url.startsWith("data:image/svg+xml"));
    }
  });
  it("só o labirinto continua desenhado; o resto usa as imagens", () => {
    assert.deepEqual(planosDaMansao().filter((p) => !p.imagem).map((p) => p.chave), ["mansao-labirinto"]);
  });
  it("térreo e 1º andar em escala 2: o dobro do tamanho na Mesa", () => {
    const ps = planosDaMansao().filter((p) => ["mansao-terreo", "mansao-andar1"].includes(p.chave));
    assert.deepEqual(ps.map((p) => [p.cols, p.rows]), [[68, 67], [68, 44]]);
    const objs = objetosDaMansao({ g: 70 });
    const img = objs.find((o) => o.id === "mansao-terreo-mapa");
    assert.deepEqual([img.w, img.h], [68 * 70, 44 * 70]);
    // a frente da mansão fica logo abaixo do térreo, na mesma largura
    const frente = objs.find((o) => o.id === "mansao-terreo-mapa-2");
    assert.ok(frente.url.endsWith("frente.jpg"));
    assert.deepEqual([frente.x, frente.y, frente.w, frente.h], [0, 44 * 70, 68 * 70, 23 * 70]);
    // a parede de cima da ala oeste (y = 5 na imagem) cai em y = 10 da Mesa
    assert.ok(objs.some((o) => o.cena === "mansao-terreo" && !o.porta && o.pontos?.[0]?.[1] === 10 * 70 && o.pontos?.[1]?.[1] === 10 * 70));
  });
  it("porta abre um buraco na parede onde cai, e a origem desloca o recorte", () => {
    const { segmentos, portas } = paredesDoPlanoComImagem({ origem: [1, 1], paredes: [[[1, 1], [6, 1]]], portas: [[[3, 1], [4, 1]]] });
    assert.deepEqual(segmentos, [[[0, 0], [2, 0]], [[3, 0], [5, 0]]]);
    assert.deepEqual(portas, [[[2, 0], [3, 0]]]);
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
    // térreo em escala 2: tudo medido na imagem vale o dobro na Mesa
    const corredor = [9, 15];
    const quarto = [9, 12];
    assert.equal(caminhoBloqueado(corredor, quarto, segmentosQueBloqueiam(paredes)), true);
    const abertas = paredes.map((p) => (p.porta ? { ...p, aberta: true } : p));
    assert.equal(caminhoBloqueado(corredor, quarto, segmentosQueBloqueiam(abertas)), false);
    // dentro do salão não há parede no caminho
    assert.equal(caminhoBloqueado([26, 14], [40, 14], segmentosQueBloqueiam(paredes)), false);
  });
});
