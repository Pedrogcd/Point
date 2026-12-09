// 09/12: ficha em PDF numa página só (contínua, sem quebras), gerado no
// próprio app e baixado como arquivo. A impressão do navegador não serve:
// no celular ela força A4 e encolhe a ficha numa tira. Aqui a ficha é
// fotografada em fatias (html2canvas) e as fatias vão, uma embaixo da
// outra, numa página do tamanho da ficha (jsPDF). As bibliotecas só
// carregam quando alguém pede o PDF.
export const LARGURA_DO_PDF = 1000; // px de layout da ficha no PDF
const FATIA = 1600; // px por fatia (canvas pequeno: celulares têm limite)
const LARGURA_PT = 595.28; // largura A4 em pontos
const ALTURA_MAX_PT = 14400; // limite de página do PDF

// Nome de arquivo seguro: "Nova ficha" -> "Nova ficha.pdf".
export function nomeDoArquivo(nome) {
  const limpo = String(nome || "Ficha").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return `${limpo || "Ficha"}.pdf`;
}

// Fatias [inicio, altura] para cobrir `altura` px.
export function fatias(altura, passo = FATIA) {
  const out = [];
  for (let y = 0; y < altura; y += passo) out.push([y, Math.min(passo, altura - y)]);
  return out;
}

// Páginas: tudo numa só, a menos que passe do limite do PDF (aí divide).
export function paginas(alturaPt, max = ALTURA_MAX_PT) {
  const n = Math.max(1, Math.ceil(alturaPt / max));
  return Array.from({ length: n }, (_, i) => Math.min(max, alturaPt - i * max));
}

// Fora do PDF: o aviso "Gerando…" e o conteúdo de <details> fechados (o
// html2canvas desenharia o texto escondido por cima do resto).
export function ignorarNoPdf(el) {
  if (el?.hasAttribute?.("data-so-na-tela")) return true;
  const pai = el?.parentElement;
  return !!pai && pai.tagName === "DETAILS" && !pai.open && el.tagName !== "SUMMARY";
}

// Abre os <details> fechados dentro do nó; devolve o desfazer (fecha só os
// que abriu).
export function abrirRecolhidos(no) {
  const abertos = [...(no?.querySelectorAll?.("details") || [])].filter((d) => !d.open);
  for (const d of abertos) d.open = true;
  return () => { for (const d of abertos) d.open = false; };
}

export async function baixarPdfContinuo(no, { nome = "Ficha", fundo = "#ffffff", escala = 2, resumido = false } = {}) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  // 09/12: completo = descrições recolhidas abertas; resumido = como na tela.
  const fechar = resumido ? () => {} : abrirRecolhidos(no);
  try {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    await gerar(no, { html2canvas, jsPDF, nome, fundo, escala });
  } finally {
    fechar();
  }
}

async function gerar(no, { html2canvas, jsPDF, nome, fundo, escala }) {
  const r = no.getBoundingClientRect();
  const x = r.left + window.scrollX;
  const y0 = r.top + window.scrollY;
  const largura = Math.ceil(r.width);
  const altura = Math.ceil(no.scrollHeight || r.height);
  const k = LARGURA_PT / largura; // px -> pt
  const totalPt = altura * k;
  const alturas = paginas(totalPt);
  const doc = new jsPDF({ unit: "pt", format: [LARGURA_PT, alturas[0]], orientation: alturas[0] >= LARGURA_PT ? "portrait" : "landscape", compress: true });
  let pagina = 0;
  let topoDaPagina = 0;
  for (const [ini, alt] of fatias(altura)) {
    const canvas = await html2canvas(no, {
      backgroundColor: fundo, scale: escala, useCORS: true, logging: false,
      ignoreElements: ignorarNoPdf,
      // o marcador do <summary> sairia como "1.", "2."…: no PDF, sem marcador
      onclone: (d) => { const st = d.createElement("style"); st.textContent = "summary{list-style:none;display:block}summary::-webkit-details-marker{display:none}"; d.head.appendChild(st); },
      x, y: y0 + ini, width: largura, height: alt,
      windowWidth: Math.max(document.documentElement.clientWidth, largura + Math.ceil(r.left) + 40),
    });
    const img = canvas.toDataURL("image/jpeg", 0.88);
    let yPt = ini * k - topoDaPagina;
    // fatia que começa depois do fim desta página vai para a próxima
    while (yPt >= alturas[pagina] - 0.5 && pagina < alturas.length - 1) {
      topoDaPagina += alturas[pagina]; pagina += 1; yPt = ini * k - topoDaPagina;
      doc.addPage([LARGURA_PT, alturas[pagina]], alturas[pagina] >= LARGURA_PT ? "portrait" : "landscape");
    }
    doc.addImage(img, "JPEG", 0, yPt, LARGURA_PT, alt * k, undefined, "FAST");
    // se a fatia atravessa a quebra, repete o resto no topo da próxima página
    if (yPt + alt * k > alturas[pagina] + 0.5 && pagina < alturas.length - 1) {
      topoDaPagina += alturas[pagina]; pagina += 1;
      doc.addPage([LARGURA_PT, alturas[pagina]], alturas[pagina] >= LARGURA_PT ? "portrait" : "landscape");
      doc.addImage(img, "JPEG", 0, ini * k - topoDaPagina, LARGURA_PT, alt * k, undefined, "FAST");
    }
  }
  doc.save(nomeDoArquivo(nome));
}
