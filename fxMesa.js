// 22/12 (Pedro): efeitos animados na Mesa do DoD, no estilo da ferramenta de
// efeitos do Roll20. Tudo desenhado por código (partículas em SVG), sem
// arquivos de terceiros.
//
// Formas:
//   pontual  — explosão num ponto (passa sozinha);
//   projetil — sai da origem e estoura no alvo (passa sozinha);
//   area     — círculo que fica no mapa até o Mestre apagar (objeto salvo);
//   aura     — presa a um token, anda com ele (objeto salvo).
// Os efeitos que passam vão pelo broadcast do Realtime (como o ping); os que
// ficam são objetos "efeito" do plano.
//
// As partículas são calculadas a partir do id do efeito e do tempo: nenhum
// estado de simulação, então cada tela desenha o mesmo efeito sem trocar
// nada além do pedido inicial.

export const TIPO_EFEITO = "efeito";

export const ELEMENTOS_FX = [
  { id: "fogo", nome: "Fogo", cores: ["#FFF4B8", "#FFB536", "#F2642A", "#B3231C"], brilho: "#FF8A1F", estilo: "subir", forma: "chama" },
  { id: "gelo", nome: "Gelo", cores: ["#FFFFFF", "#D4F4FF", "#86D4F5", "#3D8ED6"], brilho: "#9EDCFF", estilo: "deriva", forma: "cristal" },
  { id: "raio", nome: "Raio", cores: ["#FFFFFF", "#FFF7A8", "#A8DCFF", "#5B7DFF"], brilho: "#BFE3FF", estilo: "faisca", forma: "faisca" },
  { id: "acido", nome: "Ácido / veneno", cores: ["#EEFFA6", "#AEE83E", "#55B02C", "#2C6A1E"], brilho: "#9BE33A", estilo: "bolha", forma: "bolha" },
  { id: "sagrado", nome: "Sagrado / cura", cores: ["#FFFFFF", "#FFF3BD", "#FFD65E", "#E5A52B"], brilho: "#FFE27A", estilo: "subir", forma: "brilho" },
  { id: "sombra", nome: "Sombra", cores: ["#B9A0E2", "#7050AA", "#3B2568", "#160C26"], brilho: "#4A2D80", estilo: "espiral", forma: "fumaca" },
  { id: "arcano", nome: "Arcano", cores: ["#FFFFFF", "#E5BEFF", "#AA6EFF", "#5B3EF0"], brilho: "#B07CFF", estilo: "orbitar", forma: "brilho" },
  { id: "sangue", nome: "Sangue", cores: ["#E24A4A", "#B31D1D", "#7C0F0F", "#4B0707"], brilho: "#A81A1A", estilo: "respingo", forma: "gota" },
  { id: "fumaca", nome: "Fumaça", cores: ["#F0F0F0", "#C4C4C4", "#909090", "#5E5E5E"], brilho: null, estilo: "subir", forma: "fumaca" },
  { id: "terra", nome: "Terra", cores: ["#DCBF90", "#AC8552", "#7C5B34", "#4F3920"], brilho: "#A9824F", estilo: "respingo", forma: "rocha" },
];
export const ELEMENTOS_FX_POR_ID = Object.fromEntries(ELEMENTOS_FX.map((e) => [e.id, e]));

export const FORMAS_FX = [
  { id: "pontual", nome: "Explosão", dica: "Clique num ponto", persistente: false },
  { id: "projetil", nome: "Projétil", dica: "Arraste da origem até o alvo", persistente: false },
  { id: "area", nome: "Área", dica: "Arraste do centro até a borda; fica no mapa até você apagar", persistente: true },
  { id: "aura", nome: "Aura", dica: "Clique num token; clique de novo para tirar", persistente: true },
  // 22/12: rajada que enche uma área de habilidade (cone, linha, círculo,
  // quadrado) — sai junto com o "Criar na Mesa"; não fica na paleta.
  { id: "rajada", nome: "Rajada", dica: "", persistente: false, oculta: true },
];
export const FORMAS_FX_POR_ID = Object.fromEntries(FORMAS_FX.map((f) => [f.id, f]));

const DURACAO_EXPLOSAO = 1500; // ms
const VELOCIDADE_PROJETIL = 9; // quadrados por segundo
const DURACAO_RAIO = 650;
const DURACAO_RAJADA = 1900;
export const AREAS_DA_RAJADA = ["cone", "linha", "circulo", "quadrado"];

// Tempo de voo de um projétil (ms), pela distância em quadrados.
export function tempoDeVoo(ef, g = 70) {
  if (ef.elemento === "raio") return DURACAO_RAIO;
  const d = Math.hypot((ef.x2 ?? ef.x) - ef.x, (ef.y2 ?? ef.y) - ef.y) / Math.max(1, g);
  return Math.round(Math.min(1400, Math.max(250, (d / VELOCIDADE_PROJETIL) * 1000)));
}
// Quanto tempo um efeito que passa fica na tela (ms).
export function duracaoDoEfeito(ef, g = 70) {
  if (ef.forma === "projetil") return tempoDeVoo(ef, g) + DURACAO_EXPLOSAO;
  if (ef.forma === "rajada") return DURACAO_RAJADA;
  return DURACAO_EXPLOSAO;
}

const num = (v, padrao = 0) => (Number.isFinite(Number(v)) ? Number(v) : padrao);

// Pedido de efeito que passa (broadcast). Devolve null se não serve.
export function normalizarEfeitoFx(p) {
  if (!p || typeof p !== "object") return null;
  const forma = FORMAS_FX_POR_ID[p.forma] && !FORMAS_FX_POR_ID[p.forma].persistente ? p.forma : null;
  const elemento = ELEMENTOS_FX_POR_ID[p.elemento] ? p.elemento : null;
  if (!forma || !elemento || !p.id) return null;
  const ef = { id: String(p.id).slice(0, 40), forma, elemento, x: num(p.x), y: num(p.y), cena: p.cena || null, autor: String(p.autor || "").slice(0, 40) };
  if (forma === "projetil" || forma === "rajada") { ef.x2 = num(p.x2, ef.x); ef.y2 = num(p.y2, ef.y); }
  if (forma === "rajada") {
    if (!AREAS_DA_RAJADA.includes(p.area)) return null;
    ef.area = p.area;
    ef.g = num(p.g, 70);
  }
  return ef;
}

// Objeto salvo de um efeito que fica (área ou aura).
export function objetoDeEfeito({ id, forma, elemento, x, y, r, tokenId, ordem = 0 }) {
  if (!id || !ELEMENTOS_FX_POR_ID[elemento]) return null;
  if (forma === "area") {
    const raio = num(r);
    if (!(raio > 0)) return null;
    return { id, tipo: TIPO_EFEITO, forma, elemento, x: num(x), y: num(y), r: raio, ordem };
  }
  if (forma === "aura") {
    if (!tokenId) return null;
    return { id, tipo: TIPO_EFEITO, forma, elemento, tokenId, ordem };
  }
  return null;
}

// Aura já presa a um token com esse elemento (para o clique tirar).
export function auraDoToken(objetos, tokenId, elemento) {
  return (objetos || []).find((o) => o.tipo === TIPO_EFEITO && o.forma === "aura" && o.tokenId === tokenId && (!elemento || o.elemento === elemento)) || null;
}

// Efeitos que ficam, com posição resolvida: a aura segue o centro do token;
// a de um token apagado some.
export function efeitosFixosDoPlano(objetos) {
  const lista = objetos || [];
  const porId = new Map(lista.map((o) => [o.id, o]));
  const saida = [];
  for (const o of lista) {
    if (o.tipo !== TIPO_EFEITO || !ELEMENTOS_FX_POR_ID[o.elemento]) continue;
    if (o.forma === "area" && o.r > 0) saida.push({ ...o });
    else if (o.forma === "aura") {
      const t = porId.get(o.tokenId);
      if (!t) continue;
      const w = num(t.w, 70);
      const h = num(t.h, 70);
      saida.push({ ...o, x: num(t.x) + w / 2, y: num(t.y) + h / 2, r: Math.min(w, h) * 0.62 });
    }
  }
  return saida;
}

// ---- partículas -------------------------------------------------------

function hashTexto(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// Números "aleatórios" fixos para (efeito, partícula, ciclo).
function sorteio(semente, i, ciclo = 0) {
  let a = (semente ^ Math.imul(i + 1, 0x9E3779B1) ^ Math.imul(ciclo + 7, 0x85EBCA77)) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const corNaIdade = (el, f) => el.cores[Math.min(el.cores.length - 1, Math.max(0, Math.floor(f * el.cores.length)))];
const fade = (f) => (f < 0.15 ? f / 0.15 : f > 0.7 ? Math.max(0, (1 - f) / 0.3) : 1);

// Uma partícula pelo estilo do elemento: posição relativa à origem e tamanho
// na idade `a` (s), com vida `vida` (s). `g` = tamanho do quadrado.
function movimento(el, rnd, a, vida, g, explosao) {
  const f = a / vida;
  const ang = rnd() * Math.PI * 2;
  const v0 = explosao ? (1.2 + rnd() * 2.6) * g : 0;
  // empurrão inicial da explosão, que freia
  const freio = explosao ? (1 - Math.exp(-3.2 * a)) / 3.2 : 0;
  let dx = Math.cos(ang) * v0 * freio;
  let dy = Math.sin(ang) * v0 * freio;
  const lado = rnd() - 0.5;
  const ritmo = 0.6 + rnd() * 0.8;
  let tam = (0.08 + rnd() * 0.12) * g;
  let giro = rnd() * 360 + a * (rnd() - 0.5) * 240;
  switch (el.estilo) {
    case "subir":
      dx += Math.sin(a * 5 * ritmo + lado * 9) * 0.12 * g + lado * 0.3 * g * a;
      dy -= ritmo * 0.9 * g * a;
      tam *= el.forma === "fumaca" ? 1.6 + f * 2.2 : 1.4 - f * 0.9;
      break;
    case "deriva":
      dx += lado * 0.35 * g * a;
      dy += ritmo * 0.25 * g * a;
      tam *= 1.1 - f * 0.4;
      giro += a * 90;
      break;
    case "faisca":
      dx += lado * 0.6 * g * a;
      dy += (rnd() - 0.5) * 0.6 * g * a;
      tam *= 1.6;
      break;
    case "bolha":
      dx += Math.sin(a * 4 + lado * 7) * 0.08 * g;
      dy -= ritmo * 0.4 * g * a;
      tam *= 0.7 + f * 1.1;
      break;
    case "espiral": {
      const r0 = explosao ? 0 : 0.5 * g;
      const th = ang + a * 2.4 * (lado > 0 ? 1 : -1);
      dx += Math.cos(th) * r0 * (1 - f);
      dy += Math.sin(th) * r0 * (1 - f) - 0.15 * g * a;
      tam *= 1.5 + f * 1.5;
      break;
    }
    case "orbitar": {
      const th = ang + a * 3 * ritmo;
      const rr = (0.25 + rnd() * 0.35) * g;
      dx += Math.cos(th) * rr - Math.cos(ang) * rr;
      dy += Math.sin(th) * rr * 0.6 - Math.sin(ang) * rr * 0.6 - 0.25 * g * a;
      tam *= 1.2 - f * 0.6;
      break;
    }
    case "respingo":
      dx += lado * 0.2 * g * a;
      dy += 0.15 * g * a;
      tam *= el.forma === "rocha" ? 1.1 : 0.9;
      break;
    default:
      break;
  }
  return { dx, dy, tam: Math.max(0.5, tam), giro, f };
}

// Desenho de uma partícula: { k: "c" | "p" | "brilho", ... }.
function desenho(el, x, y, m, op) {
  const cor = corNaIdade(el, m.f);
  const o = op * fade(m.f);
  if (o <= 0.01) return null;
  const s = m.tam;
  switch (el.forma) {
    case "cristal": {
      const d = `M 0 ${-s * 1.6} L ${s * 0.55} 0 L 0 ${s * 1.6} L ${-s * 0.55} 0 Z`;
      return { k: "p", d, x, y, giro: m.giro, cor, o, borda: el.cores[3] };
    }
    case "faisca": {
      const d = `M ${-s} ${-s * 0.3} L ${-s * 0.2} ${s * 0.25} L ${s * 0.1} ${-s * 0.35} L ${s} ${s * 0.3}`;
      return { k: "l", d, x, y, giro: m.giro, cor, o, w: Math.max(1, s * 0.28) };
    }
    case "bolha":
      return { k: "c", x, y, r: s, cor: "none", borda: cor, w: Math.max(1, s * 0.3), o, miolo: `${cor}55` };
    case "rocha": {
      const d = `M ${-s} ${-s * 0.4} L ${-s * 0.2} ${-s} L ${s * 0.9} ${-s * 0.5} L ${s * 0.7} ${s * 0.7} L ${-s * 0.5} ${s * 0.9} Z`;
      return { k: "p", d, x, y, giro: m.giro, cor, o, borda: el.cores[3] };
    }
    case "fumaca":
      return { k: "c", x, y, r: s * 1.3, cor, o: o * 0.7, suave: true };
    case "gota":
      return { k: "c", x, y, r: s * 0.8, cor, o };
    case "brilho": {
      const d = `M 0 ${-s * 1.5} L ${s * 0.3} ${-s * 0.3} L ${s * 1.5} 0 L ${s * 0.3} ${s * 0.3} L 0 ${s * 1.5} L ${-s * 0.3} ${s * 0.3} L ${-s * 1.5} 0 L ${-s * 0.3} ${-s * 0.3} Z`;
      return { k: "p", d, x, y, giro: m.giro * 0.2, cor, o };
    }
    default: // chama: bolha macia, mais quente no começo
      return { k: "c", x, y, r: s * 1.5, cor, o, suave: true };
  }
}

// Raio zigue-zague de (x1,y1) a (x2,y2), refeito a cada 60 ms.
function caminhoDeRaio(x1, y1, x2, y2, semente, quadro, g) {
  const rnd = sorteio(semente, 999, quadro);
  const n = Math.max(4, Math.round(Math.hypot(x2 - x1, y2 - y1) / (g * 0.45)));
  const nx = -(y2 - y1);
  const ny = x2 - x1;
  const len = Math.hypot(nx, ny) || 1;
  let d = `M ${x1} ${y1}`;
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const desvio = (rnd() - 0.5) * g * 0.7;
    d += ` L ${x1 + (x2 - x1) * f + (nx / len) * desvio} ${y1 + (y2 - y1) * f + (ny / len) * desvio}`;
  }
  return `${d} L ${x2} ${y2}`;
}

function explosao(el, semente, x, y, a, g, lista, n = 34, escala = 1) {
  if (a < 0 || a > DURACAO_EXPLOSAO / 1000) return;
  const fa = a / (DURACAO_EXPLOSAO / 1000);
  // clarão + onda
  if (el.brilho) lista.push({ k: "brilho", x, y, r: g * escala * (0.4 + fa * 1.6), cor: el.brilho, o: Math.max(0, 1 - fa * 2.2) });
  lista.push({ k: "c", x, y, r: g * escala * (0.3 + fa * 2.2), cor: "none", borda: el.cores[1], w: Math.max(1, g * 0.06 * (1 - fa)), o: Math.max(0, 0.8 - fa * 1.3) });
  if (el.id === "raio" && a < 0.45) {
    const quadro = Math.floor(a * 1000 / 60);
    for (let i = 0; i < 4; i++) {
      const rnd = sorteio(semente, 500 + i, quadro);
      const ang = rnd() * Math.PI * 2;
      const comp = g * escala * (0.8 + rnd() * 1.2);
      lista.push({ k: "l", d: caminhoDeRaio(x, y, x + Math.cos(ang) * comp, y + Math.sin(ang) * comp, semente + i, quadro, g * 0.6), x: 0, y: 0, giro: 0, cor: el.cores[(i % 2) + 1], o: 0.9, w: Math.max(1.5, g * 0.05) });
    }
  }
  for (let i = 0; i < n; i++) {
    const rnd = sorteio(semente, i);
    const vida = 0.6 + rnd() * 0.8;
    const atraso = rnd() * 0.12;
    const ai = a - atraso;
    if (ai < 0 || ai > vida) continue;
    const m = movimento(el, rnd, ai, vida, g * escala, true);
    const d = desenho(el, x + m.dx, y + m.dy, m, 1);
    if (d) lista.push(d);
  }
}

// Um ponto ao acaso dentro da área da habilidade (a mesma geometria da
// ferramenta de área da Mesa) e a distância dele até a origem (0 a 1).
function pontoNaArea(ef, rnd, g) {
  const { x, y, x2, y2 } = ef;
  const L = Math.max(1, Math.hypot(x2 - x, y2 - y));
  const ang = Math.atan2(y2 - y, x2 - x);
  if (ef.area === "circulo") {
    const d = Math.sqrt(rnd()) * L;
    const t = rnd() * Math.PI * 2;
    return { px: x + Math.cos(t) * d, py: y + Math.sin(t) * d, f: d / L, dir: t };
  }
  if (ef.area === "cone") {
    const d = Math.sqrt(rnd()) * L;
    const t = ang + (rnd() - 0.5) * (Math.PI / 2);
    return { px: x + Math.cos(t) * d, py: y + Math.sin(t) * d, f: d / L, dir: t };
  }
  if (ef.area === "quadrado") {
    const lado = Math.max(Math.abs(x2 - x), Math.abs(y2 - y));
    const sx = x2 >= x ? 1 : -1;
    const sy = y2 >= y ? 1 : -1;
    const u = rnd();
    const v = rnd();
    return { px: x + sx * u * lado, py: y + sy * v * lado, f: Math.max(u, v), dir: Math.atan2(sy * v, sx * u) };
  }
  // linha: um quadrado de largura
  const d = rnd() * L;
  const lado = (rnd() - 0.5) * g;
  return { px: x + Math.cos(ang) * d - Math.sin(ang) * lado, py: y + Math.sin(ang) * d + Math.cos(ang) * lado, f: d / L, dir: ang };
}

// Rajada: uma onda que sai da origem e enche a área; cada partícula nasce
// quando a frente da onda passa por ela e corre um pouco na mesma direção.
function pontosDaRajada(el, ef, semente, a, g, lista) {
  if (a < 0 || a > DURACAO_RAJADA / 1000) return;
  const L = Math.hypot(ef.x2 - ef.x, ef.y2 - ef.y);
  const tamanho = ef.area === "linha" ? (L * g) / (g * g) : ef.area === "circulo" ? Math.PI * (L / g) ** 2 : ef.area === "cone" ? (Math.PI / 4) * (L / g) ** 2 : (L / g) ** 2 * 2;
  const n = Math.round(Math.min(110, Math.max(30, tamanho * 9)));
  const onda = 0.45; // s para a frente da onda chegar na borda
  const fa = a / (DURACAO_RAJADA / 1000);
  if (el.brilho) {
    const meio = ef.area === "circulo" ? [ef.x, ef.y] : [(ef.x + ef.x2) / 2, (ef.y + ef.y2) / 2];
    lista.push({ k: "brilho", x: meio[0], y: meio[1], r: Math.max(g, L * (ef.area === "circulo" ? 1.1 : 0.7)), cor: el.brilho, o: Math.max(0, 0.55 * (1 - fa * 1.3)) });
  }
  for (let i = 0; i < n; i++) {
    const rnd = sorteio(semente, 300 + i);
    const p = pontoNaArea(ef, rnd, g);
    const nasce = p.f * onda + rnd() * 0.15;
    const vida = 0.7 + rnd() * 0.7;
    const ai = a - nasce;
    if (ai < 0 || ai > vida) continue;
    const empurra = (1 - Math.exp(-3 * ai)) / 3 * g * (0.8 + rnd());
    const m = movimento(el, rnd, ai, vida, g, false);
    const d = desenho(el, p.px + Math.cos(p.dir) * empurra + m.dx, p.py + Math.sin(p.dir) * empurra + m.dy, m, 1);
    if (d) lista.push(d);
  }
  if (el.id === "raio" && a < 1) {
    const quadro = Math.floor(a * 1000 / 70);
    for (let i = 0; i < 3; i++) {
      const rnd = sorteio(semente, 900 + i, quadro);
      const p = pontoNaArea(ef, rnd, g);
      lista.push({ k: "l", d: caminhoDeRaio(ef.x, ef.y, p.px, p.py, semente + i, quadro, g * 0.7), x: 0, y: 0, giro: 0, cor: i ? el.cores[2] : "#FFFFFF", o: 0.9 * (1 - a), w: Math.max(1.5, g * 0.05) });
    }
  }
}

// Tudo o que um efeito desenha no instante `agora` (ms). `t0` = quando
// começou (efeitos que passam); os que ficam rodam em laço.
export function desenhosDoEfeito(ef, agora, g = 70) {
  const el = ELEMENTOS_FX_POR_ID[ef.elemento];
  if (!el) return [];
  const semente = hashTexto(String(ef.id));
  const lista = [];
  if (ef.forma === "pontual") {
    explosao(el, semente, ef.x, ef.y, (agora - (ef.t0 || 0)) / 1000, g, lista);
    return lista;
  }
  if (ef.forma === "rajada") {
    pontosDaRajada(el, ef, semente, (agora - (ef.t0 || 0)) / 1000, ef.g || g, lista);
    return lista;
  }
  if (ef.forma === "projetil") {
    const T = tempoDeVoo(ef, g) / 1000;
    const a = (agora - (ef.t0 || 0)) / 1000;
    const x2 = ef.x2 ?? ef.x;
    const y2 = ef.y2 ?? ef.y;
    if (el.id === "raio") {
      if (a <= T) {
        const quadro = Math.floor(a * 1000 / 60);
        const o = a > T * 0.7 ? (T - a) / (T * 0.3) : 1;
        lista.push({ k: "l", d: caminhoDeRaio(ef.x, ef.y, x2, y2, semente, quadro, g), x: 0, y: 0, giro: 0, cor: el.brilho, o: o * 0.5, w: g * 0.22 });
        lista.push({ k: "l", d: caminhoDeRaio(ef.x, ef.y, x2, y2, semente, quadro, g), x: 0, y: 0, giro: 0, cor: "#FFFFFF", o, w: Math.max(2, g * 0.06) });
      }
      explosao(el, semente, x2, y2, a - T * 0.6, g, lista, 22, 0.7);
      return lista;
    }
    // rastro
    const N = 46;
    for (let i = 0; i < N; i++) {
      const nasce = (i / N) * T;
      const rnd = sorteio(semente, 100 + i);
      const vida = 0.35 + rnd() * 0.35;
      const ai = a - nasce;
      if (ai < 0 || ai > vida) continue;
      const px = ef.x + (x2 - ef.x) * (nasce / T) + (rnd() - 0.5) * g * 0.15;
      const py = ef.y + (y2 - ef.y) * (nasce / T) + (rnd() - 0.5) * g * 0.15;
      const m = movimento(el, rnd, ai, vida, g * 0.8, false);
      const d = desenho(el, px + m.dx, py + m.dy, m, 0.9);
      if (d) lista.push(d);
    }
    // cabeça
    if (a <= T) {
      const f = a / T;
      const hx = ef.x + (x2 - ef.x) * f;
      const hy = ef.y + (y2 - ef.y) * f;
      if (el.brilho) lista.push({ k: "brilho", x: hx, y: hy, r: g * 0.55, cor: el.brilho, o: 0.9 });
      lista.push({ k: "c", x: hx, y: hy, r: g * 0.16, cor: el.cores[0], o: 1 });
    }
    explosao(el, semente, x2, y2, a - T, g, lista);
    return lista;
  }
  // área e aura: laço contínuo
  const r = Math.max(g * 0.3, num(ef.r, g));
  const t = agora / 1000;
  if (ef.forma === "area") {
    if (el.brilho) lista.push({ k: "brilho", x: ef.x, y: ef.y, r: r * 1.08, cor: el.brilho, o: 0.32 + Math.sin(t * 2.1) * 0.06 });
    else lista.push({ k: "c", x: ef.x, y: ef.y, r, cor: el.cores[2], o: 0.18 });
    lista.push({ k: "c", x: ef.x, y: ef.y, r, cor: "none", borda: el.cores[2], w: Math.max(1, g * 0.03), o: 0.45, tracejado: true });
  } else if (el.brilho) {
    lista.push({ k: "brilho", x: ef.x, y: ef.y, r: r * 1.25, cor: el.brilho, o: 0.28 + Math.sin(t * 2.6) * 0.08 });
  }
  const n = ef.forma === "aura" ? 18 : Math.round(Math.min(80, Math.max(24, 14 * (r / g) ** 2)));
  for (let i = 0; i < n; i++) {
    const base = sorteio(semente, i);
    const vida = 0.9 + base() * 1.1;
    const fase = base() * vida;
    const ciclo = Math.floor((t + fase) / vida);
    const ai = (t + fase) - ciclo * vida;
    const rnd = sorteio(semente, i, ciclo);
    let px;
    let py;
    if (ef.forma === "aura") {
      const ang = rnd() * Math.PI * 2;
      const rr = r * (0.75 + rnd() * 0.35);
      px = ef.x + Math.cos(ang) * rr;
      py = ef.y + Math.sin(ang) * rr;
    } else {
      const ang = rnd() * Math.PI * 2;
      const rr = Math.sqrt(rnd()) * r * 0.92;
      px = ef.x + Math.cos(ang) * rr;
      py = ef.y + Math.sin(ang) * rr;
    }
    const m = movimento(el, rnd, ai, vida, g * (ef.forma === "aura" ? 0.7 : 1), false);
    const d = desenho(el, px + m.dx, py + m.dy, m, 0.95);
    if (d) lista.push(d);
  }
  // raios saltando dentro da área
  if (el.id === "raio") {
    const quadro = Math.floor(agora / 90);
    const rnd = sorteio(semente, 777, quadro);
    if (rnd() < 0.45) {
      const a1 = rnd() * Math.PI * 2;
      const a2 = a1 + Math.PI * (0.5 + rnd());
      const r1 = r * (0.3 + rnd() * 0.6);
      lista.push({ k: "l", d: caminhoDeRaio(ef.x + Math.cos(a1) * r1, ef.y + Math.sin(a1) * r1, ef.x + Math.cos(a2) * r1, ef.y + Math.sin(a2) * r1, semente, quadro, g * 0.6), x: 0, y: 0, giro: 0, cor: "#FFFFFF", o: 0.9, w: Math.max(1.5, g * 0.04) });
    }
  }
  return lista;
}
