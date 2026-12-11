// Contas do enquadramento do retrato (11/12), usadas por AjustarRetrato.jsx.
export const LADO = 260; // px do círculo no editor
export const SAIDA = 512; // px do recorte salvo

// Limita o deslocamento para a imagem sempre cobrir o círculo.
export function limitar(ox, oy, larg, alt, escala, lado = LADO) {
  const w = larg * escala, h = alt * escala;
  return [Math.min(0, Math.max(lado - w, ox)), Math.min(0, Math.max(lado - h, oy))];
}
// Escala que cobre o círculo com zoom 1.
export const escalaBase = (larg, alt, lado = LADO) => lado / Math.min(larg, alt);
// Retângulo da imagem original que aparece no círculo.
export function recorte(ox, oy, escala, lado = LADO) {
  return { sx: -ox / escala, sy: -oy / escala, lado: lado / escala };
}

