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

export function pedirAreaNaMesa(area, nome = "") {
  if (typeof window === "undefined" || !area) return;
  window.dispatchEvent(new CustomEvent(EVENTO_AREA_NA_MESA, { detail: { forma: area.forma, metros: area.metros, rotulo: area.rotulo, nome: String(nome || "").slice(0, 60) } }));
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
