// 09/12: ficha em PDF numa página só (contínua, sem quebras). Usa a
// impressão do navegador ("Salvar como PDF"): esconde tudo que não é a
// ficha, mede a altura e pede uma página (@page) do tamanho exato dela.
const ID_DO_ESTILO = "ficha-pdf-pagina";

// Esconde os irmãos de cada ancestral do nó até o <body>; devolve o desfazer.
export function isolarNo(no) {
  const escondidos = [];
  for (let atual = no; atual && atual.parentElement && atual !== document.body; atual = atual.parentElement) {
    for (const irmao of atual.parentElement.children) {
      if (irmao === atual || irmao.tagName === "SCRIPT" || irmao.tagName === "STYLE" || irmao.tagName === "LINK") continue;
      escondidos.push([irmao, irmao.style.display]);
      irmao.style.display = "none";
    }
  }
  return () => { for (const [el, d] of escondidos) el.style.display = d; };
}

// CSS da página contínua: largura e altura em px, sem margem, com as cores.
export function cssDaPagina(largura, altura, fundo) {
  const w = Math.max(320, Math.ceil(largura));
  const h = Math.max(200, Math.ceil(altura) + 2);
  return `@page { size: ${w}px ${h}px; margin: 0; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: ${fundo} !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  [data-so-na-tela] { display: none !important; }
}`;
}

// Prepara a página e abre a impressão; devolve o desfazer.
export function imprimirContinuo(no, { fundo = "#000" } = {}) {
  const desfazerIsolar = isolarNo(no);
  window.scrollTo(0, 0);
  const altura = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  const largura = Math.max(document.documentElement.scrollWidth, no.getBoundingClientRect().width);
  let estilo = document.getElementById(ID_DO_ESTILO);
  if (!estilo) { estilo = document.createElement("style"); estilo.id = ID_DO_ESTILO; document.head.appendChild(estilo); }
  estilo.textContent = cssDaPagina(largura, altura, fundo);
  const tituloAntes = document.title;
  return {
    titulo: (t) => { document.title = t; },
    desfazer: () => { desfazerIsolar(); estilo.remove(); document.title = tituloAntes; },
  };
}
