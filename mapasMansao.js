// 15/12/2026 (Pedro): mapas da campanha da mansão (DoD). 16/12: os planos
// passaram a usar as imagens do Pedro (ver PLANOS_COM_IMAGEM); só o
// labirinto continua desenhado aqui.
// Cada plano é desenhado aqui em células da grade: cômodos retangulares,
// portas, vãos abertos e obstáculos. Daqui saem a imagem do mapa (SVG em
// data URL, camada "mapa"), as paredes e as portas da Mesa (paredes.js).
// Os nomes dos cômodos são neutros: nada de segredo de Mestre aqui.

import { novaParede } from "./paredes.js";

export const PREFIXO_MANSAO = "mansao-";

function aleatorioComSemente(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- arestas da grade -------------------------------------------------
// "h:x:y" = de (x,y) a (x+1,y); "v:x:y" = de (x,y) a (x,y+1).
function arestasDoRetangulo({ x, y, w, h }) {
  const l = [];
  for (let i = x; i < x + w; i++) l.push(`h:${i}:${y}`, `h:${i}:${y + h}`);
  for (let j = y; j < y + h; j++) l.push(`v:${x}:${j}`, `v:${x + w}:${j}`);
  return l;
}
function arestasDaAbertura({ x, y, v, len = 1 }) {
  const l = [];
  for (let k = 0; k < len; k++) l.push(v ? `v:${x}:${y + k}` : `h:${x + k}:${y}`);
  return l;
}
// Junta as arestas em segmentos retos o mais longos possível.
export function juntarArestas(arestas) {
  const linhas = { h: new Map(), v: new Map() };
  for (const a of arestas) {
    const [d, xs, ys] = a.split(":");
    const x = Number(xs);
    const y = Number(ys);
    const chave = d === "h" ? y : x;
    const pos = d === "h" ? x : y;
    if (!linhas[d].has(chave)) linhas[d].set(chave, []);
    linhas[d].get(chave).push(pos);
  }
  const segs = [];
  for (const d of ["h", "v"]) {
    for (const [chave, lista] of [...linhas[d].entries()].sort((a, b) => a[0] - b[0])) {
      const ps = [...new Set(lista)].sort((a, b) => a - b);
      let ini = ps[0];
      let fim = ps[0] + 1;
      const fechar = () => segs.push(d === "h" ? [[ini, chave], [fim, chave]] : [[chave, ini], [chave, fim]]);
      for (const p of ps.slice(1)) {
        if (p === fim) fim = p + 1;
        else { fechar(); ini = p; fim = p + 1; }
      }
      fechar();
    }
  }
  return segs;
}

// Plano em células -> { arestas de parede, portas }.
export function paredesDoPlano(p, { semBlocos = false } = {}) {
  const set = new Set();
  if (p.borda !== false) arestasDoRetangulo({ x: 0, y: 0, w: p.cols, h: p.rows }).forEach((a) => set.add(a));
  for (const c of p.comodos || []) if (!c.semParede) arestasDoRetangulo(c).forEach((a) => set.add(a));
  if (!semBlocos) for (const b of p.blocos || []) arestasDoRetangulo(b).forEach((a) => set.add(a));
  for (const a of p.arestas || []) set.add(a);
  for (const ab of [...(p.portas || []), ...(p.vaos || [])]) arestasDaAbertura(ab).forEach((a) => set.delete(a));
  return { segmentos: juntarArestas([...set]), portas: p.portas || [] };
}

// Labirinto perfeito (backtracker com semente fixa): 13 x 9 salas de 2x2.
function labirinto() {
  const mc = 13;
  const mr = 9;
  const s = 2;
  const rnd = aleatorioComSemente(1513);
  const visit = Array.from({ length: mr }, () => Array(mc).fill(false));
  const aberto = new Set(); // paredes derrubadas entre salas
  const pilha = [[Math.floor(mc / 2), mr - 1]];
  visit[mr - 1][Math.floor(mc / 2)] = true;
  while (pilha.length) {
    const [cx, cy] = pilha[pilha.length - 1];
    const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => [cx + dx, cy + dy, dx, dy])
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < mc && ny < mr && !visit[ny][nx]);
    if (!viz.length) { pilha.pop(); continue; }
    const [nx, ny, dx, dy] = viz[Math.floor(rnd() * viz.length)];
    aberto.add(dx ? `v:${Math.max(cx, nx)}:${cy}` : `h:${cx}:${Math.max(cy, ny)}`);
    visit[ny][nx] = true;
    pilha.push([nx, ny]);
  }
  const arestas = [];
  for (let y = 0; y < mr; y++) {
    for (let x = 0; x < mc; x++) {
      if (x > 0 && !aberto.has(`v:${x}:${y}`)) for (let k = 0; k < s; k++) arestas.push(`v:${x * s}:${y * s + k}`);
      if (y > 0 && !aberto.has(`h:${x}:${y}`)) for (let k = 0; k < s; k++) arestas.push(`h:${x * s + k}:${y * s}`);
    }
  }
  const meio = Math.floor(mc / 2) * s;
  return {
    chave: "mansao-labirinto", nome: "Labirinto de plantas", cols: mc * s, rows: mr * s,
    fundo: "#4f6b3c", piso: "#b9b08a", arestas, sebe: true,
    vaos: [{ x: meio, y: mr * s, v: false, len: s }],
    enfeites: [{ x: meio - 1, y: 6, w: 4, h: 4, nome: "", cor: "#cbbf93" }],
    marcas: [{ x: meio + 1, y: mr * s - 0.6, texto: "↓ Pátio" }, { x: meio + 1, y: 8.2, texto: "Centro" }],
  };
}

// ---- planos com imagem ------------------------------------------------------
// 16/12/2026 (Pedro): os mapas da mansão e dos arredores agora usam as
// imagens que o Pedro mandou (ficam no Storage do Supabase, pasta
// retratos/mapas/mansao/, fora do repositório). Cada plano diz quantas
// células a imagem tem (cols x rows): a imagem ocupa o plano inteiro e a
// grade da Mesa bate com a grade desenhada. Paredes são linhas (pontos em
// células, podem ser frações); portas são segmentos que abrem um buraco
// na parede onde caem. "origem" desloca coordenadas medidas na imagem
// inteira (a 118 foi recortada em 5 blocos).
const BASE_SUPABASE = (typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_URL) || "https://ucadqfozmsflcrudnfee.supabase.co";
export const PASTA_MAPAS = `${BASE_SUPABASE}/storage/v1/object/public/retratos/mapas/mansao/`;

const r = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const h = (y, x0, x1) => [[x0, y], [x1, y]];
const v = (x, y0, y1) => [[x, y0], [x, y1]];
// portas de 1 célula numa linha horizontal (y) ou vertical (x)
const ph = (y, ...xs) => xs.map((x) => [[x, y], [x + 1, y]]);
const pv = (x, ...ys) => ys.map((y) => [[x, y], [x, y + 1]]);

const PLANOS_COM_IMAGEM = [
  {
    // 117: trilha, lago com estátuas, celeiro e mesas redondas.
    chave: "mansao-patio", nome: "Pátio das gincanas", imagem: "patio.jpg", cols: 17, rows: 28,
    paredes: [r(10.75, 9.5, 15.87, 18.48)],
    portas: [[[10.75, 11.5], [10.75, 12.6]]],
  },
  {
    // 119: jardim com fonte, lago, canteiro em pentagrama. Aberto.
    chave: "mansao-praca", nome: "Jardim", imagem: "jardim.jpg", cols: 28, rows: 28, paredes: [], portas: [],
  },
  {
    // 116: floresta, lamaçal com riacho e a praça murada das estátuas.
    chave: "mansao-floresta", nome: "Floresta e praça das estátuas", imagem: "floresta.jpg", cols: 28, rows: 28,
    paredes: [
      [[14, 26.32], [14, 16.8], [14.56, 16.1], [19.53, 16.1]],
      [[20.23, 16.1], [24.64, 16.1], [26.25, 18.06], [26.25, 26.32], [14, 26.32]],
    ],
    portas: [],
  },
  {
    // 120 (Tom Cartos): térreo.
    chave: "mansao-terreo", nome: "Mansão · Térreo", imagem: "terreo.jpg", cols: 34, rows: 33.5, rowsImagem: 22, escala: 2,
    // 16/12: a frente da mansão (escada, fonte, barracas) embaixo do térreo,
    // na largura da casa; a escada dela bate com a da entrada.
    extras: [{ imagem: "frente.jpg", x: 0, y: 22, w: 34, h: 11.5 }],
    paredes: [
      h(5, 3, 29), v(3, 5, 13), h(13, 3, 11), h(13, 12, 13),
      [[8, 13], [8, 16], [15, 16], [15, 17], [19, 17], [19, 16], [26, 16]],
      v(14, 10, 16), v(12, 5, 11), h(11, 10, 14), v(10, 10, 13), v(13, 11, 12),
      h(10, 14, 20), v(20, 10, 16), h(11, 20, 26), v(22, 5, 11),
      v(29, 5, 9), [[26, 9], [31, 9], [31, 13], [26, 13]], v(26, 9, 16),
      v(11, 1, 4), h(1, 11, 22), [[22, 1], [22, 3], [24, 3], [24, 5]], h(4, 11, 16), v(16, 1, 4), v(18, 1, 4), [[18, 4], [20, 4], [20, 5]],
      h(1, 8, 11), v(8, 1, 3), h(3, 5, 11), v(5, 3, 5), v(7, 3, 5),
      h(7, 3, 12), v(6, 5, 7), v(9, 5, 7), v(11, 5, 7),
      h(8, 5, 11), v(5, 8, 10), v(8, 8, 10), v(11, 8, 10),
      h(10, 4, 11), v(4, 10, 13), v(6, 10, 13),
    ],
    portas: [
      ...ph(5, 9, 19), [[3, 7], [3, 9]], ...ph(13, 9), [[16.5, 17], [17.5, 17]],
      ...pv(12, 9), ...ph(11, 13), ...pv(20, 13), ...ph(11, 21), ...pv(22, 9), ...pv(29, 6), ...pv(26, 10),
      ...ph(4, 14), ...ph(3, 9), ...pv(5, 4),
      ...ph(7, 4, 7, 9, 11), ...ph(8, 6, 9), ...ph(10, 5, 7),
    ],
  },
  {
    // 121 (Tom Cartos): 1º andar.
    chave: "mansao-andar1", nome: "Mansão · 1º andar", imagem: "andar1.jpg", cols: 34, rows: 22, escala: 2,
    paredes: [
      h(5, 3, 15), h(1, 9, 23), v(9, 1, 5), v(11, 1, 5), v(15, 1, 5), v(19, 1, 5), v(23, 1, 5), h(5, 18, 29),
      v(3, 5, 13), h(9, 3, 12), v(6, 5, 9), v(9, 5, 9), v(12, 5, 9),
      h(13, 3, 10), h(10, 3, 15), h(10, 19, 22), v(5, 10, 13),
      v(10, 10, 13), v(11, 10, 12), h(12, 10, 14), v(14, 10, 16), v(9, 13, 16), h(13, 9, 10),
      [[9, 16], [15, 16], [15, 17], [19, 17], [19, 16], [24, 16]],
      v(20, 10, 16), h(12, 20, 24), v(22, 11, 12), v(24, 11, 16), v(22, 5, 11), h(11, 22, 29), v(29, 5, 11),
    ],
    portas: [
      ...ph(5, 13), ...pv(11, 1), ...pv(19, 3),
      ...ph(9, 4, 7, 10), ...ph(10, 4, 8),
      ...ph(12, 12), ...pv(14, 14), ...pv(20, 14), ...ph(12, 21), ...pv(24, 14), ...pv(22, 9),
    ],
  },
  {
    // 118, bloco de cima.
    chave: "mansao-andar2", nome: "Mansão · 2º andar", imagem: "andar2.jpg", cols: 49, rows: 17, origem: [1, 2],
    paredes: [
      [[2, 3], [25, 3], [25, 11], [31, 11], [31, 6], [50, 6], [50, 11], [48, 11], [48, 13], [50, 13], [50, 18], [2, 18], [2, 3]],
      h(4, 3, 25), v(3, 4, 12), h(9, 3, 21), h(12, 3, 21), v(11, 4, 9), v(18, 4, 9), v(21, 9, 12), v(18, 12, 18), v(8, 12, 18),
      v(25, 11, 18), h(11, 31, 48), h(13, 31, 48), v(36, 6, 11), v(41, 6, 11), v(46, 6, 11), v(36, 13, 18), v(41, 13, 18), v(46, 13, 18), v(31, 13, 18),
    ],
    portas: [
      ...pv(25, 5), ...pv(2, 13), ...ph(18, 6),
      ...ph(9, 5, 12, 16, 19), ...ph(12, 5, 9, 15, 19), ...pv(25, 14),
      ...ph(11, 33, 38, 43, 47), ...ph(13, 33, 38, 43, 47),
    ],
  },
  {
    // 118, bloco do meio à esquerda.
    chave: "mansao-andar3", nome: "Mansão · 3º andar", imagem: "andar3.jpg", cols: 25, rows: 17, origem: [1, 18],
    paredes: [
      r(2, 19, 25, 34), h(20, 3, 10), h(20, 16, 25), v(3, 20, 28), v(10, 20, 26), h(26, 3, 10), v(6, 26, 34), h(28, 2, 3),
      v(16, 20, 24), v(18, 20, 24), v(20, 20, 26), h(24, 16, 20), h(26, 20, 25), h(28, 20, 25), v(20, 28, 34),
    ],
    portas: [...ph(26, 4, 7), ...pv(6, 29), ...pv(20, 24, 30), ...ph(24, 16, 18)],
  },
  {
    // 122 (Tom Cartos): telhado com o terraço. Aberto.
    chave: "mansao-telhado", nome: "Mansão · Telhado", imagem: "telhado.jpg", cols: 34, rows: 22, paredes: [], portas: [],
  },
  {
    // 118, bloco do meio à direita.
    chave: "mansao-subsolo1", nome: "Mansão · Subsolo 1", imagem: "subsolo1.jpg", cols: 25, rows: 17, origem: [25, 18],
    paredes: [
      r(26, 19, 49, 34), v(27, 19, 33), h(33, 27, 48), v(48, 19, 26), v(48, 29, 33), v(32, 19, 33), h(23, 27, 32), h(27, 27, 32),
      h(29, 32, 48), v(36, 29, 33), v(40, 29, 33), v(44, 29, 33), v(41, 19, 26), h(26, 41, 48),
    ],
    portas: [...pv(32, 21, 25, 28), ...ph(29, 34, 37, 41, 45), ...ph(26, 43)],
  },
  {
    // 118, bloco de baixo à esquerda.
    chave: "mansao-subsolo2", nome: "Mansão · Subsolo 2", imagem: "subsolo2.jpg", cols: 27, rows: 16, origem: [1, 34],
    paredes: [r(2, 35, 27, 49), h(41, 2, 21), h(43, 2, 21), v(12, 35, 41), v(7, 43, 49), v(21, 35, 41), v(21, 43, 49)],
    portas: [...pv(2, 42), ...ph(41, 3), ...ph(43, 3, 8, 17), ...pv(12, 38)],
  },
  {
    // 118, bloco de baixo à direita.
    chave: "mansao-cripta", nome: "Mansão · Câmaras de pedra", imagem: "cripta.jpg", cols: 21, rows: 16, origem: [28, 34],
    paredes: [r(29, 35, 48, 49), v(35, 35, 49), h(42, 29, 35)],
    portas: [...ph(35, 36), ...ph(49, 36), ...pv(35, 39, 45)],
  },
];

// Tira de um segmento reto o trecho coberto por uma porta na mesma linha.
function tirarTrecho([a, b], [c, d]) {
  const hor = a[1] === b[1] && c[1] === d[1] && a[1] === c[1];
  const ver = a[0] === b[0] && c[0] === d[0] && a[0] === c[0];
  if (!hor && !ver) return [[a, b]];
  const k = hor ? 0 : 1;
  const [s0, s1] = [Math.min(a[k], b[k]), Math.max(a[k], b[k])];
  const [p0, p1] = [Math.min(c[k], d[k]), Math.max(c[k], d[k])];
  if (p1 <= s0 || p0 >= s1) return [[a, b]];
  const ponto = (t) => (hor ? [t, a[1]] : [a[0], t]);
  const sobra = [];
  if (p0 > s0) sobra.push([ponto(s0), ponto(p0)]);
  if (p1 < s1) sobra.push([ponto(p1), ponto(s1)]);
  return sobra;
}

// Plano com imagem -> { segmentos de parede, portas }, em células do plano.
export function paredesDoPlanoComImagem(p) {
  const [ox, oy] = p.origem || [0, 0];
  const mover = ([x, y]) => [x - ox, y - oy];
  let segs = [];
  for (const linha of p.paredes || []) for (let i = 1; i < linha.length; i++) segs.push([mover(linha[i - 1]), mover(linha[i])]);
  const portas = (p.portas || []).map(([a, b]) => [mover(a), mover(b)]);
  for (const pt of portas) segs = segs.flatMap((s) => tirarTrecho(s, pt));
  return { segmentos: segs, portas };
}

// 16/12 (Pedro): "escala" aumenta o plano na Mesa. Com escala 2, cada
// quadrado desenhado na imagem vale 2x2 quadrados da Mesa (o mapa fica
// com o dobro do tamanho); paredes e portas acompanham.
function comEscala(p) {
  const e = p.escala || 1;
  if (e === 1) return p;
  const pt = ([x, y]) => [x * e, y * e];
  return {
    ...p, cols: p.cols * e, rows: p.rows * e,
    rowsImagem: p.rowsImagem ? p.rowsImagem * e : undefined,
    extras: p.extras?.map((x) => ({ ...x, x: x.x * e, y: x.y * e, w: x.w * e, h: x.h * e })),
    origem: p.origem ? pt(p.origem) : undefined,
    paredes: (p.paredes || []).map((l) => l.map(pt)),
    portas: (p.portas || []).map((d) => d.map(pt)),
  };
}

export function planosDaMansao() {
  const [patio, ...resto] = PLANOS_COM_IMAGEM.map(comEscala);
  return [patio, labirinto(), ...resto];
}

// ---- desenho (SVG) -------------------------------------------------------
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function svgDoPlano(p, g = 70) {
  const W = p.cols * g;
  const H = p.rows * g;
  const partes = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`];
  partes.push(`<rect width="${W}" height="${H}" fill="${p.piso}"/>`);
  if (p.corredor) partes.push(`<rect x="0" y="${p.corredor.y * g}" width="${W}" height="${p.corredor.h * g}" fill="#bfae8e"/>`);
  for (const c of p.comodos || []) partes.push(`<rect x="${c.x * g}" y="${c.y * g}" width="${c.w * g}" height="${c.h * g}" fill="${c.piso || "#e5d8bf"}"/>`);
  for (const e of p.enfeites || []) partes.push(`<rect x="${e.x * g}" y="${e.y * g}" width="${e.w * g}" height="${e.h * g}" rx="${g / 4}" fill="${e.cor}" opacity="0.85"/>`);
  for (const b of p.blocos || []) {
    const x = b.x * g; const y = b.y * g; const w = b.w * g; const h = b.h * g;
    if (b.tipo === "arvore") partes.push(`<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2}" fill="#1f3a1c"/><circle cx="${x + w / 2 - w / 8}" cy="${y + h / 2 - h / 8}" r="${w / 3}" fill="#2f5a29"/>`);
    else if (b.tipo === "estatua") partes.push(`<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" fill="#6f6c64"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 3}" fill="#e7e4da" stroke="#55524a" stroke-width="3"/>`);
    else if (b.tipo === "fonte") partes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#8c8a80"/><rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="${w / 2}" fill="#6ea3c4"/>`);
    else if (b.tipo === "canteiro") partes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#5c7d3a"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 5}" fill="#c76b7d"/>`);
    else partes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3b332b"/>`);
  }
  // grade leve
  const linhas = [];
  for (let i = 1; i < p.cols; i++) linhas.push(`M${i * g} 0V${H}`);
  for (let j = 1; j < p.rows; j++) linhas.push(`M0 ${j * g}H${W}`);
  partes.push(`<path d="${linhas.join("")}" stroke="#000" stroke-opacity="0.08" stroke-width="1"/>`);
  // Obstáculos (árvores, estátuas, fontes) já aparecem no desenho: a linha
  // da parede em volta deles só existe na Mesa.
  const { segmentos } = paredesDoPlano(p, { semBlocos: true });
  const corParede = p.sebe ? "#2c4a22" : "#2b2118";
  const largParede = p.sebe ? 16 : 10;
  partes.push(`<path d="${segmentos.map(([[ax, ay], [bx, by]]) => `M${ax * g} ${ay * g}L${bx * g} ${by * g}`).join("")}" stroke="${corParede}" stroke-width="${largParede}" stroke-linecap="square"/>`);
  const texto = (x, y, t, tam, cor = "#3b2f22") => `<text x="${x}" y="${y}" font-family="Georgia,serif" font-size="${tam}" fill="${cor}" text-anchor="middle" dominant-baseline="middle">${esc(t)}</text>`;
  for (const c of p.comodos || []) if (c.nome) partes.push(texto((c.x + c.w / 2) * g, (c.y + c.h / 2) * g, c.nome, c.w >= 8 ? 30 : 22));
  if (p.corredor?.nome) partes.push(texto(W / 2 - 13 * g, (p.corredor.y + p.corredor.h / 2) * g, p.corredor.nome, 20, "#5a4a36"));
  for (const e of p.enfeites || []) if (e.nome) partes.push(texto((e.x + e.w / 2) * g, (e.y + e.h / 2) * g, e.nome, 24));
  for (const m of p.marcas || []) {
    const l = Math.max(120, m.texto.length * 13 + 24);
    partes.push(`<rect x="${m.x * g - l / 2}" y="${m.y * g - 18}" width="${l}" height="36" rx="18" fill="#fffaf0" fill-opacity="0.88" stroke="#7a5c33" stroke-width="2"/>`);
    partes.push(texto(m.x * g, m.y * g + 1, m.texto, 20, "#4a3418"));
  }
  partes.push(`<text x="${W - 16}" y="${H - 16}" font-family="Georgia,serif" font-size="22" fill="#000" fill-opacity="0.35" text-anchor="end">${esc(p.nome)}</text>`);
  partes.push("</svg>");
  return partes.join("");
}

// ---- objetos da Mesa -----------------------------------------------------
// Tudo que o botão "Montar campanha: Mansão" grava: os planos, a config de
// cada um, a imagem do mapa, as paredes e as portas (fechadas). Os ids são
// fixos, então montar de novo atualiza em vez de duplicar.
export function objetosDaMansao({ g = 70, ordemInicial = 1 } = {}) {
  const objs = [];
  planosDaMansao().forEach((p, i) => {
    const cena = p.chave;
    objs.push({ id: `cena:${cena}`, tipo: "cena", nome: p.nome, ordem: ordemInicial + i });
    objs.push({ id: `config:${cena}`, tipo: "config", cena, ordem: -9999, grade: true, tamanhoGrade: g, largura: p.cols * g, altura: p.rows * g });
    const url = p.imagem ? `${PASTA_MAPAS}${p.imagem}` : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDoPlano(p, g))}`;
    objs.push({ id: `${cena}-mapa`, tipo: "imagem", cena, camada: "mapa", ordem: -1000, nome: p.nome, url, x: 0, y: 0, w: p.cols * g, h: (p.rowsImagem || p.rows) * g });
    (p.extras || []).forEach((x, k) => objs.push({
      id: `${cena}-mapa-${k + 2}`, tipo: "imagem", cena, camada: "mapa", ordem: -1000, nome: `${p.nome} (${k + 2})`,
      url: `${PASTA_MAPAS}${x.imagem}`, x: x.x * g, y: x.y * g, w: x.w * g, h: x.h * g,
    }));
    const { segmentos, portas } = p.imagem ? paredesDoPlanoComImagem(p) : paredesDoPlano(p);
    segmentos.forEach(([[ax, ay], [bx, by]], k) => {
      const parede = novaParede({ id: `${cena}-p${k}`, pontos: [[ax * g, ay * g], [bx * g, by * g]], ordem: 0 });
      if (parede) objs.push({ ...parede, cena });
    });
    portas.forEach((pt, k) => {
      const [ini, fim] = Array.isArray(pt) ? pt : [[pt.x, pt.y], pt.v ? [pt.x, pt.y + (pt.len || 1)] : [pt.x + (pt.len || 1), pt.y]];
      const porta = novaParede({ id: `${cena}-d${k}`, pontos: [[ini[0] * g, ini[1] * g], [fim[0] * g, fim[1] * g]], porta: true, ordem: 0 });
      if (porta) objs.push({ ...porta, cena });
    });
  });
  return objs;
}
