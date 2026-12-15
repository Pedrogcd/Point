// 15/12/2026 (Pedro): paredes e portas da Mesa.
// Parede: { id, tipo: "parede", cena, ordem, pontos: [[x,y], ...] } (linha
// com 2 ou mais pontos, no mundo da Mesa). Porta: a mesma coisa com
// `porta: true`, só 2 pontos, e `aberta` (true/false).
// Os tokens dos jogadores não atravessam parede nem porta fechada; o Mestre
// passa por tudo. (Etapa 2: as mesmas linhas cortam a visão.)

export const TIPO_PAREDE = "parede";

export function paredesDaCena(objetosCena) {
  return (objetosCena || []).filter((o) => o?.tipo === TIPO_PAREDE && Array.isArray(o.pontos) && o.pontos.length >= 2);
}

// Segmentos [ax, ay, bx, by] que bloqueiam: paredes e portas fechadas.
export function segmentosQueBloqueiam(paredes) {
  const segs = [];
  for (const p of paredes || []) {
    if (p.porta && p.aberta) continue;
    for (let i = 1; i < p.pontos.length; i++) {
      const [ax, ay] = p.pontos[i - 1];
      const [bx, by] = p.pontos[i];
      if (ax !== bx || ay !== by) segs.push([ax, ay, bx, by]);
    }
  }
  return segs;
}

const orient = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const EPS = 1e-9;
function noSegmento(ax, ay, bx, by, cx, cy) {
  return Math.min(ax, bx) - EPS <= cx && cx <= Math.max(ax, bx) + EPS && Math.min(ay, by) - EPS <= cy && cy <= Math.max(ay, by) + EPS;
}
// Os segmentos p1-p2 e q1-q2 se tocam (inclui encostar na ponta e colinear
// sobreposto: andar "em cima" da parede também é bloqueado).
export function segmentosSeCruzam([x1, y1], [x2, y2], [x3, y3], [x4, y4]) {
  const d1 = orient(x3, y3, x4, y4, x1, y1);
  const d2 = orient(x3, y3, x4, y4, x2, y2);
  const d3 = orient(x1, y1, x2, y2, x3, y3);
  const d4 = orient(x1, y1, x2, y2, x4, y4);
  if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) && ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) return true;
  if (Math.abs(d1) <= EPS && noSegmento(x3, y3, x4, y4, x1, y1)) return true;
  if (Math.abs(d2) <= EPS && noSegmento(x3, y3, x4, y4, x2, y2)) return true;
  if (Math.abs(d3) <= EPS && noSegmento(x1, y1, x2, y2, x3, y3)) return true;
  if (Math.abs(d4) <= EPS && noSegmento(x1, y1, x2, y2, x4, y4)) return true;
  return false;
}

export function caminhoBloqueado(a, b, segs) {
  if (!a || !b || (a[0] === b[0] && a[1] === b[1])) return false;
  return (segs || []).some(([ax, ay, bx, by]) => segmentosSeCruzam(a, b, [ax, ay], [bx, by]));
}

export const centroDoToken = (o) => [Number(o.x) + Number(o.w || 0) / 2, Number(o.y) + Number(o.h || 0) / 2];

// O token pode ir de `antes` (objeto) até a posição nova {x, y}? O caminho
// é a reta entre os centros.
export function movimentoBloqueado(antes, depois, segs) {
  if (!antes || !depois) return false;
  const fim = centroDoToken({ ...antes, ...depois });
  return caminhoBloqueado(centroDoToken(antes), fim, segs);
}

// Ponto da parede no canto da grade mais perto (as paredes correm nas
// linhas da grade). Sem grade, fica onde clicou.
export function encaixarNoCanto([x, y], grade, ligado = true) {
  if (!ligado || !(grade > 0)) return [x, y];
  return [Math.round(x / grade) * grade, Math.round(y / grade) * grade];
}

function distanciaAoSegmento([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
// Parede (ou porta) mais perto do ponto, até `tolerancia`.
export function paredeNoPonto(paredes, ponto, tolerancia = 10) {
  let melhor = null;
  let dist = tolerancia;
  for (const p of paredes || []) {
    for (let i = 1; i < p.pontos.length; i++) {
      const d = distanciaAoSegmento(ponto, p.pontos[i - 1], p.pontos[i]);
      if (d <= dist) { dist = d; melhor = p; }
    }
  }
  return melhor;
}

export const meioDaPorta = (p) => [(p.pontos[0][0] + p.pontos[1][0]) / 2, (p.pontos[0][1] + p.pontos[1][1]) / 2];

export function novaParede({ id, pontos, porta = false, ordem = 0 }) {
  const limpos = (pontos || []).filter((pt, i, l) => i === 0 || pt[0] !== l[i - 1][0] || pt[1] !== l[i - 1][1]);
  if (limpos.length < 2) return null;
  return porta
    ? { id, tipo: TIPO_PAREDE, porta: true, aberta: false, ordem, pontos: [limpos[0], limpos[limpos.length - 1]] }
    : { id, tipo: TIPO_PAREDE, ordem, pontos: limpos };
}

// ---- 15/12/2026: visão dinâmica (etapa 2) -------------------------------
// Polígono do que se vê a partir de `origem`: raios lançados para cada ponta
// de parede (e um pouco antes e depois dela), parando na parede ou porta
// fechada mais perto. A borda da mesa também fecha a visão.
function bateNoRaio(ox, oy, dx, dy, [ax, ay, bx, by]) {
  const sx = bx - ax;
  const sy = by - ay;
  const den = dx * sy - dy * sx;
  if (Math.abs(den) < 1e-12) return Infinity;
  const t = ((ax - ox) * sy - (ay - oy) * sx) / den;
  const u = ((ax - ox) * dy - (ay - oy) * dx) / den;
  return t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? t : Infinity;
}

export function poligonoDeVisao(origem, segs, { largura, altura }) {
  const [ox, oy] = origem;
  const todos = [...(segs || []), [0, 0, largura, 0], [largura, 0, largura, altura], [largura, altura, 0, altura], [0, altura, 0, 0]];
  const pontas = new Map();
  for (const [ax, ay, bx, by] of todos) { pontas.set(`${ax},${ay}`, [ax, ay]); pontas.set(`${bx},${by}`, [bx, by]); }
  const angulos = [];
  for (const [px, py] of pontas.values()) {
    const a = Math.atan2(py - oy, px - ox);
    angulos.push(a - 1e-4, a, a + 1e-4);
  }
  angulos.sort((a, b) => a - b);
  const pontos = [];
  for (const a of angulos) {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let t = Infinity;
    for (const s of todos) { const tt = bateNoRaio(ox, oy, dx, dy, s); if (tt < t) t = tt; }
    if (t === Infinity) continue;
    const p = [Math.round((ox + dx * t) * 10) / 10, Math.round((oy + dy * t) * 10) / 10];
    const ult = pontos[pontos.length - 1];
    if (!ult || ult[0] !== p[0] || ult[1] !== p[1]) pontos.push(p);
  }
  return pontos;
}

// Ponto dentro do polígono (par-ímpar).
export function pontoNoPoligono([x, y], pol) {
  let dentro = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [xi, yi] = pol[i];
    const [xj, yj] = pol[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

// ---- 15/12/2026: memória do explorado ------------------------------------
// Quadrados da grade cujo centro já esteve na visão de um token. Guardados
// como um mapa de bits em base64 (1 bit por quadrado).
export function gradeDaMesa({ largura, altura, tamanhoGrade }) {
  const g = tamanhoGrade > 0 ? tamanhoGrade : 70;
  return { g, cols: Math.ceil(largura / g), rows: Math.ceil(altura / g) };
}
export function celulasNaVisao(poligonos, config) {
  const { g, cols, rows } = gradeDaMesa(config);
  const vistas = new Set();
  for (const pol of poligonos || []) {
    if (!pol || pol.length < 3) continue;
    const xs = pol.map((p) => p[0]);
    const ys = pol.map((p) => p[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs) / g));
    const x1 = Math.min(cols - 1, Math.floor(Math.max(...xs) / g));
    const y0 = Math.max(0, Math.floor(Math.min(...ys) / g));
    const y1 = Math.min(rows - 1, Math.floor(Math.max(...ys) / g));
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const i = cy * cols + cx;
        if (!vistas.has(i) && pontoNoPoligono([(cx + 0.5) * g, (cy + 0.5) * g], pol)) vistas.add(i);
      }
    }
  }
  return vistas;
}
export function codificarCelulas(celulas, total) {
  const bytes = new Uint8Array(Math.ceil(total / 8));
  for (const i of celulas) if (i >= 0 && i < total) bytes[i >> 3] |= 1 << (i & 7);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
export function decodificarCelulas(texto, total) {
  const set = new Set();
  if (!texto) return set;
  let s = "";
  try { s = atob(texto); } catch (e) { return set; }
  for (let k = 0; k < s.length; k++) {
    const b = s.charCodeAt(k);
    for (let bit = 0; bit < 8; bit++) if (b & (1 << bit)) { const i = k * 8 + bit; if (i < total) set.add(i); }
  }
  return set;
}
// Caminho SVG dos quadrados (faixas horizontais juntas).
export function caminhoDasCelulas(celulas, config) {
  const { g, cols, rows } = gradeDaMesa(config);
  const partes = [];
  for (let cy = 0; cy < rows; cy++) {
    let ini = -1;
    for (let cx = 0; cx <= cols; cx++) {
      const tem = cx < cols && celulas.has(cy * cols + cx);
      if (tem && ini < 0) ini = cx;
      if (!tem && ini >= 0) { partes.push(`M${ini * g} ${cy * g}h${(cx - ini) * g}v${g}h${-(cx - ini) * g}z`); ini = -1; }
    }
  }
  return partes.join("");
}
export const idDoExplorado = (cena, jogadorId) => `explorado:${cena}:${jogadorId}`;
