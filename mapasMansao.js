// 15/12/2026 (Pedro): mapas simples da campanha da mansão (DoD).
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

// ---- mansão ---------------------------------------------------------
// Todos os andares: 30 x 20 células, corredor no meio (linhas 9 a 11),
// cômodos em cima e embaixo nas larguras 5, 4, 12, 4, 5. A escadaria fica
// sempre no mesmo lugar (embaixo, x 5 a 9), para os andares baterem.
const LARGURAS = [5, 4, 12, 4, 5];
const COR_PISO = ["#e8dcc4", "#e2d3b6", "#ddd0b8", "#e6d8bf", "#dfd2bc"];

function andar(chave, nome, cima, baixo, { salao = false, fundo = "#3a3129", subsolo = false } = {}) {
  const comodos = [];
  const portas = [];
  const vaos = [];
  const marcas = [];
  let x = 0;
  LARGURAS.forEach((w, i) => {
    const nomeCima = cima[i];
    const nomeBaixo = baixo[i];
    const alto = salao && i === 2;
    if (alto) {
      comodos.push({ x, y: 0, w, h: 20, nome: nomeCima, piso: "#efe3c8" });
      vaos.push({ x, y: 9, v: true, len: 2 }, { x: x + w, y: 9, v: true, len: 2 });
      portas.push({ x: x + 5, y: 20, v: false, len: 2 });
      marcas.push({ x: x + 6, y: 2.2, texto: "Escadaria principal ↑" }, { x: x + 6, y: 19.2, texto: "Porta principal · Pátio" });
    } else {
      comodos.push({ x, y: 0, w, h: 9, nome: nomeCima, piso: COR_PISO[i] });
      comodos.push({ x, y: 11, w, h: 9, nome: nomeBaixo, piso: COR_PISO[(i + 2) % 5] });
      const meio = x + Math.floor(w / 2) - (w >= 8 ? 1 : 0);
      const len = w >= 8 ? 2 : 1;
      portas.push({ x: meio, y: 9, v: false, len }, { x: meio, y: 11, v: false, len });
    }
    x += w;
  });
  marcas.push({ x: 7, y: 15.5, texto: subsolo ? "Escada de serviço ↑↓" : "Escada ↑↓" });
  return { chave, nome, cols: 30, rows: 20, fundo, piso: "#cfc2a8", comodos, portas, vaos, marcas, corredor: { y: 9, h: 2, nome: "Corredor" } };
}

// ---- área externa -------------------------------------------------------
function patio() {
  const cols = 40;
  const rows = 28;
  const vaos = [
    { x: 18, y: 0, v: false, len: 4 },
    { x: 0, y: 12, v: true, len: 4 },
    { x: 40, y: 12, v: true, len: 4 },
    { x: 18, y: 28, v: false, len: 4 },
    { x: 4, y: 28, v: false, len: 3 },
    { x: 33, y: 28, v: false, len: 3 },
  ];
  const blocos = [
    { x: 18, y: 12, w: 4, h: 4, tipo: "fonte" },
    { x: 6, y: 5, w: 2, h: 2, tipo: "canteiro" }, { x: 32, y: 5, w: 2, h: 2, tipo: "canteiro" },
    { x: 6, y: 21, w: 2, h: 2, tipo: "canteiro" }, { x: 32, y: 21, w: 2, h: 2, tipo: "canteiro" },
  ];
  const enfeites = [
    { x: 14, y: 3, w: 12, h: 3, nome: "Palanque", cor: "#b89463" },
    { x: 4, y: 9, w: 6, h: 10, nome: "Arena das gincanas", cor: "#cdb98b" },
    { x: 30, y: 9, w: 6, h: 10, nome: "Tendas", cor: "#d9c7a0" },
  ];
  const marcas = [
    { x: 20, y: 1, texto: "↑ Mansão (porta principal)" },
    { x: 2.5, y: 14, texto: "← Labirinto" },
    { x: 37.3, y: 14, texto: "Praça das estátuas →" },
    { x: 20, y: 27, texto: "↓ Floresta densa" },
    { x: 5.5, y: 27, texto: "↓ Campos de caça" },
    { x: 34.5, y: 27, texto: "↓ Campos de caça" },
  ];
  return { chave: "mansao-patio", nome: "Pátio", cols, rows, fundo: "#7d9a5a", piso: "#a7b47a", vaos, blocos, enfeites, marcas, sebe: true };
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

function praca() {
  const cols = 30;
  const rows = 22;
  const blocos = [{ x: 14, y: 10, w: 2, h: 2, tipo: "fonte" }];
  const anel = [[11, 7], [18, 7], [11, 14], [18, 14], [9, 10], [20, 10], [14, 5], [15, 16]];
  const aleia = [];
  for (let y = 3; y <= 18; y += 3) aleia.push([4, y], [25, y]);
  for (let x = 7; x <= 22; x += 3) aleia.push([x, 2], [x, 19]);
  for (const [x, y] of [...anel, ...aleia]) blocos.push({ x, y, w: 1, h: 1, tipo: "estatua" });
  return {
    chave: "mansao-praca", nome: "Praça das estátuas", cols, rows, fundo: "#8a8a80", piso: "#c9c4b4", blocos, sebe: true,
    vaos: [{ x: 13, y: rows, v: false, len: 4 }],
    enfeites: [{ x: 8, y: 6, w: 14, h: 10, nome: "", cor: "#d6d0bf" }],
    marcas: [{ x: 15, y: rows - 0.6, texto: "↓ Pátio" }],
  };
}

function floresta() {
  const cols = 36;
  const rows = 26;
  const rnd = aleatorioComSemente(2612);
  const ocupado = new Set();
  const livre = (x, y) => {
    const dx = x - 18; const dy = y - 13;
    if (dx * dx + dy * dy < 16) return true; // clareira no meio
    if (y < 4 && x >= 15 && x <= 21) return true; // entrada
    if (Math.abs(x - (18 + Math.round(6 * Math.sin(y / 3)))) <= 1) return true; // trilha
    return false;
  };
  const blocos = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (livre(x, y) || ocupado.has(`${x},${y}`) || rnd() > 0.17) continue;
      const grande = rnd() < 0.25 && !livre(x + 1, y) && !livre(x, y + 1) && !livre(x + 1, y + 1) && x < cols - 2 && y < rows - 2
        && !ocupado.has(`${x + 1},${y}`);
      const w = grande ? 2 : 1;
      for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) ocupado.add(`${x + i},${y + j}`);
      blocos.push({ x, y, w, h: w, tipo: "arvore" });
    }
  }
  return {
    chave: "mansao-floresta", nome: "Floresta densa", cols, rows, fundo: "#2e4a2a", piso: "#5e7a45", blocos, sebe: true,
    vaos: [{ x: 16, y: 0, v: false, len: 4 }],
    marcas: [{ x: 18, y: 1, texto: "↑ Pátio" }, { x: 18, y: 13.2, texto: "Clareira" }],
  };
}

export function planosDaMansao() {
  return [
    patio(),
    labirinto(),
    praca(),
    floresta(),
    andar("mansao-terreo", "Mansão · Térreo",
      ["Biblioteca", "Escritório", "Salão de entrada", "Sala de jantar", "Cozinha"],
      ["Sala de estar", "Escadaria", null, "Sala de música", "Despensa"], { salao: true }),
    andar("mansao-andar1", "Mansão · 1º andar",
      ["Sala de leitura", "Quarto", "Galeria (sobre o salão)", "Quarto", "Sala de costura"],
      ["Quarto", "Escadaria", "Salão de baile", "Banheiro", "Quarto"]),
    andar("mansao-andar2", "Mansão · 2º andar",
      ["Suíte principal", "Quarto de vestir", "Sala de troféus", "Quarto de hóspedes", "Quarto de hóspedes"],
      ["Estúdio", "Escadaria", "Sala de jogos", "Banheiro", "Quarto"]),
    andar("mansao-andar3", "Mansão · 3º andar",
      ["Observatório", "Depósito", "Sótão", "Quarto de criados", "Quarto de criados"],
      ["Oficina", "Escadaria", "Arquivo", "Depósito", "Rouparia"]),
    andar("mansao-subsolo1", "Mansão · Subsolo 1",
      ["Adega", "Depósito", "Salão de pedra", "Lavanderia", "Despensa fria"],
      ["Caldeira", "Escadaria", "Galeria de pedra", "Depósito", "Oficina"], { fundo: "#26221e", subsolo: true }),
    andar("mansao-subsolo2", "Mansão · Subsolo 2",
      ["Cisterna", "Corredor antigo", "Câmara grande", "Sala fechada", "Poço"],
      ["Túnel", "Escadaria", "Câmara baixa", "Sala fechada", "Túnel"], { fundo: "#1c1916", subsolo: true }),
  ];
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
    const svg = svgDoPlano(p, g);
    objs.push({
      id: `${cena}-mapa`, tipo: "imagem", cena, camada: "mapa", ordem: -1000, nome: p.nome,
      url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, x: 0, y: 0, w: p.cols * g, h: p.rows * g,
    });
    const { segmentos, portas } = paredesDoPlano(p);
    segmentos.forEach(([[ax, ay], [bx, by]], k) => {
      const parede = novaParede({ id: `${cena}-p${k}`, pontos: [[ax * g, ay * g], [bx * g, by * g]], ordem: 0 });
      if (parede) objs.push({ ...parede, cena });
    });
    portas.forEach((pt, k) => {
      const len = pt.len || 1;
      const fim = pt.v ? [pt.x * g, (pt.y + len) * g] : [(pt.x + len) * g, pt.y * g];
      const porta = novaParede({ id: `${cena}-d${k}`, pontos: [[pt.x * g, pt.y * g], fim], porta: true, ordem: 0 });
      if (porta) objs.push({ ...porta, cena });
    });
  });
  return objs;
}
