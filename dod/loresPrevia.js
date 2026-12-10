// Visualizar um lore (10/12): o .docx é renderizado no navegador só quando
// o mestre clica para ver (nada é baixado antes disso).
import { renderAsync } from "docx-preview";

export function blobDeBase64(b64, mime) {
  const bin = atob(b64 || "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime || "application/octet-stream" });
}

export async function renderizarDocx(blob, alvo) {
  alvo.innerHTML = "";
  await renderAsync(blob, alvo, alvo, { inWrapper: false, ignoreLastRenderedPageBreak: false, useBase64URL: true, breakPages: true, experimental: true, className: "lore-docx" });
}
