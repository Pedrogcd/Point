// Prévia dos lores (10/12, pedido do Pedro): miniatura da primeira página
// do arquivo, gerada no navegador na hora de subir (e, para lores antigos,
// na primeira vez que a aba os mostra). Fica salva no banco junto do lore
// (coluna "previa"), então só é gerada uma vez.
import { renderAsync } from "docx-preview";
import { toJpeg } from "html-to-image";

export const LARGURA_PREVIA = 360;

function blobDeBase64(b64, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime || "application/octet-stream" });
}
export { blobDeBase64 };

const ehDocx = (nome, mime) => /\.docx$/i.test(nome || "") || /wordprocessingml/.test(mime || "");
const ehImagem = (nome, mime) => /^image\//.test(mime || "") || /\.(png|jpe?g|webp|gif)$/i.test(nome || "");
export const temPrevia = (nome, mime) => ehDocx(nome, mime) || ehImagem(nome, mime);

async function imagemParaJpeg(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = url; });
    const esc = Math.min(1, LARGURA_PREVIA / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * esc); c.height = Math.round(img.naturalHeight * esc);
    const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } finally { URL.revokeObjectURL(url); }
}

// Renderiza o .docx (todas as páginas) dentro de "alvo". Usado na prévia
// grande e, fora da tela, para tirar a miniatura.
export async function renderizarDocx(blob, alvo) {
  alvo.innerHTML = "";
  await renderAsync(blob, alvo, alvo, { inWrapper: false, ignoreLastRenderedPageBreak: false, useBase64URL: true, breakPages: true, experimental: true, className: "lore-docx" });
  const imgs = [...alvo.querySelectorAll("img")];
  await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok; }))));
}

async function docxParaJpeg(blob) {
  const caixa = document.createElement("div");
  caixa.setAttribute("aria-hidden", "true");
  Object.assign(caixa.style, { position: "fixed", left: "-10000px", top: "0", width: "900px", background: "#fff", pointerEvents: "none" });
  document.body.appendChild(caixa);
  try {
    await renderizarDocx(blob, caixa);
    const pagina = caixa.querySelector("section.lore-docx") || caixa;
    const largura = pagina.offsetWidth || 800;
    const altura = Math.min(pagina.offsetHeight || largura * 1.414, largura * 1.414);
    return await toJpeg(pagina, { quality: 0.72, pixelRatio: LARGURA_PREVIA / largura, backgroundColor: "#fff", skipFonts: true, width: largura, height: altura, cacheBust: false });
  } finally { caixa.remove(); }
}

// Devolve um data URL JPEG pequeno, ou null se o tipo não tem prévia.
const comPrazo = (p, ms) => Promise.race([p, new Promise((ok) => setTimeout(() => ok(null), ms))]);
export async function gerarPrevia(blob, nome, mime) {
  try {
    if (ehImagem(nome, mime)) return await comPrazo(imagemParaJpeg(blob), 15000);
    if (ehDocx(nome, mime)) return await comPrazo(docxParaJpeg(blob), 30000);
  } catch (e) { /* sem prévia: o cartão mostra o ícone */ }
  return null;
}
