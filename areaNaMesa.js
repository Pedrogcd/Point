// 22/12 (Pedro): habilidade com área (cone, esfera, linha, cubo…) ganha um
// botão ao lado do texto que cria essa área na Mesa, já no tamanho certo:
// a pessoa só clica na origem e aponta.

export const EVENTO_AREA_NA_MESA = "mesa-area-pedida";

const PALAVRAS = {
  cone: "cone", linha: "linha", cubo: "quadrado", quadrado: "quadrado",
  esfera: "circulo", raio: "circulo", "círculo": "circulo", circulo: "circulo", cilindro: "circulo", "emanação": "circulo", emanacao: "circulo",
};
const NOMES = { cone: "Cone", linha: "Linha", quadrado: "Cubo", circulo: "Esfera" };
const RE = /\b(cone|linha|cubo|quadrado|esfera|raio|c[ií]rculo|cilindro|emana[cç][aã]o)\s+de\s+(?:até\s+)?(\d+(?:[.,]\d+)?)\s*m\b/gi;

// Áreas citadas num texto: [{ forma, metros, rotulo }], sem repetir.
// "esfera de 6 m" e "raio de 3 m" = círculo com esse raio; "cone/linha de
// 9 m" = comprimento; "cubo de 6 m" = lado.
export function areasNoTexto(texto) {
  const saida = [];
  for (const m of String(texto || "").matchAll(RE)) {
    const forma = PALAVRAS[m[1].toLowerCase()];
    const metros = Number(m[2].replace(",", "."));
    if (!forma || !(metros > 0)) continue;
    if (saida.some((a) => a.forma === forma && a.metros === metros)) continue;
    const pal = m[1].toLowerCase();
    const nome = forma === "circulo" && pal !== "esfera" ? (pal === "raio" ? "Raio" : pal.charAt(0).toUpperCase() + pal.slice(1)) : NOMES[forma];
    saida.push({ forma, metros, rotulo: `${nome} de ${String(metros).replace(".", ",")} m` });
  }
  return saida;
}

export function pedirAreaNaMesa(area, nome = "", elemento = null, acao = null) {
  if (typeof window === "undefined" || !area) return;
  window.dispatchEvent(new CustomEvent(EVENTO_AREA_NA_MESA, { detail: { forma: area.forma, metros: area.metros, rotulo: area.rotulo, nome: String(nome || "").slice(0, 60), elemento: elemento || null, acao: acao || null } }));
}

// Pontos da área (como a ferramenta de área guarda: origem + ponto) com o
// tamanho fixo, apontando da origem para `alvo`.
export function areaComTamanho({ forma, metros }, origem, alvo, { tamanhoGrade = 70, metrosPorQuadrado = 1.5 } = {}) {
  const L = (Number(metros) / (metrosPorQuadrado || 1.5)) * tamanhoGrade;
  const [x, y] = origem;
  let dx = alvo[0] - x;
  let dy = alvo[1] - y;
  if (Math.hypot(dx, dy) < 1) { dx = 1; dy = 0; }
  if (forma === "quadrado") return { x, y, x2: x + (dx >= 0 ? L : -L), y2: y + (dy >= 0 ? L : -L) };
  const d = Math.hypot(dx, dy);
  return { x, y, x2: x + (dx / d) * L, y2: y + (dy / d) * L };
}

// ---- Elemento do efeito animado (22/12) ------------------------------
// Pedro: Escamas vermelhas = fogo, azuis = raio, brancas = gelo, verdes =
// ácido, pretas = sombra. Lido do tipo de dano (ÍGNEO, GÉLIDO…) e, quando a
// habilidade diz "do tipo da sua herança", da cor da herança da ficha.
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const TIPOS_PARA_ELEMENTO = [
  [/\bigneo\b|\bfogo\b|\bchamas?\b/, "fogo"],
  [/\bgelido\b|\bgelo\b|\bfrio\b/, "gelo"],
  [/\beletrico\b|\brelampago\b|\btrovejante\b|\btrovao\b/, "raio"],
  [/\bacido\b|\bvenenoso\b|\bveneno\b/, "acido"],
  [/\bnecrotico\b|\bsombras?\b|\btrevas\b/, "sombra"],
  [/\bradiante\b|\bsagrado\b|\bcura\b/, "sagrado"],
  [/\bpsiquico\b|\benergetico\b|\barcano\b/, "arcano"],
];
const CORES_PARA_ELEMENTO = [[/vermelh/, "fogo"], [/azu/, "raio"], [/branc/, "gelo"], [/verde/, "acido"], [/pret/, "sombra"]];

// Primeiro tipo de dano citado no texto (na ordem em que aparece).
export function elementoDoTexto(texto) {
  const t = semAcento(texto);
  let melhor = null;
  for (const [re, el] of TIPOS_PARA_ELEMENTO) {
    const m = t.match(re);
    if (m && (melhor === null || m.index < melhor.i)) melhor = { i: m.index, el };
  }
  return melhor ? melhor.el : null;
}
export function elementoDaHeranca(heranca) {
  const t = semAcento(heranca);
  if (!t) return null;
  const cor = CORES_PARA_ELEMENTO.find(([re]) => re.test(t));
  return cor ? cor[1] : elementoDoTexto(t);
}

// Elemento de uma habilidade: modificações marcadas > tipo do dano >
// herança (se o dano é "da sua herança") > descritores e texto.
export function elementoDaHabilidade(h, { heranca = "", modsMarcadas = [] } = {}) {
  if (!h) return null;
  for (const m of modsMarcadas) {
    const el = elementoDoTexto(`${m?.nome || ""} ${m?.efeito || ""}`);
    if (el) return el;
  }
  const doTipo = elementoDoTexto(h.ataque?.tipoDano);
  if (doTipo) return doTipo;
  const tudo = [h.acerto, h.efeito, h.especial, h.alvo, h.texto].filter(Boolean).join(" ");
  if (/heran[cç]a/i.test(tudo)) {
    const daHeranca = elementoDaHeranca(heranca);
    if (daHeranca) return daHeranca;
  }
  return elementoDoTexto(`${h.descritores || ""} ${tudo}`);
}
