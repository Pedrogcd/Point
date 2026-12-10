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

// Esconde os irmãos de cada ancestral do nó até o <body> (a ficha fica
// sozinha no topo da página: a posição dela não depende da largura da
// janela que o html2canvas usa para copiar a página). Devolve o desfazer.
export function isolarNo(no) {
  const escondidos = [];
  for (let atual = no; atual && atual.parentElement && atual !== document.body; atual = atual.parentElement) {
    for (const irmao of atual.parentElement.children) {
      if (irmao === atual || /^(SCRIPT|STYLE|LINK)$/.test(irmao.tagName) || irmao.hasAttribute("data-so-na-tela")) continue;
      escondidos.push([irmao, irmao.style.display]);
      irmao.style.display = "none";
    }
  }
  return () => { for (const [el, d] of escondidos) el.style.display = d; };
}

// Abre os <details> fechados dentro do nó; devolve o desfazer (fecha só os
// que abriu).
export function abrirRecolhidos(no) {
  const abertos = [...(no?.querySelectorAll?.("details") || [])].filter((d) => !d.open);
  for (const d of abertos) d.open = true;
  return () => { for (const d of abertos) d.open = false; };
}

// ---- Ficha limpa no PDF (09/12) --------------------------------------
// Fica só o que a personagem tem: somem controles de edição, campos vazios,
// opções do catálogo não escolhidas e painéis que ficaram sem nada.
const RE_CONTROLE = /^([+\u2212-]|Linha|Ataque|Habilidade|Magia|Mostrar no chat|Pôr no inventário|Fechar|Cancelar)$|^(Usar|Escolher|Rolar|automático|Travada|Criar)/i;
const RE_MANTER = /proficiên|^Catarse|testes de morte/i;
// Botão que é só ferramenta (true = some do PDF).
export function ehControleDeEdicao(b) {
  const texto = String(b.innerText ?? b.textContent ?? "").trim();
  const aria = b.getAttribute?.("aria-label") || "";
  if (RE_MANTER.test(aria) || /PROTEÇÃO/i.test(texto)) return false;
  const pressed = b.getAttribute?.("aria-pressed");
  if (pressed === "true") return false;
  if (pressed === "false") return true; // opção não marcada (condição, chave…)
  if (/^Escolher/i.test(aria)) return true;
  if (!texto) return true; // só ícone: editar, remover, rolar…
  return RE_CONTROLE.test(texto);
}
// Campo sem nada (input/select/textarea).
export function campoVazio(el) {
  const v = String(el.value ?? "").trim();
  if (el.tagName === "SELECT") return !v || /^[—-]$/.test(el.selectedOptions?.[0]?.textContent?.trim() || "");
  if (el.type === "checkbox" || el.type === "radio") return !el.checked;
  return !v;
}
// Seções de preencher: somem do PDF quando ficam sem nada. As outras
// (atributos, perícias, PV, progressão, características…) ficam sempre.
export const SECOES_DE_PREENCHER = /^(Idiomas|Proficiências|Condições|Ataques|Anotações de cena|Legado|Herança|Melancolia|Antecedente|Evento marcante|Maldição|Recursos de classe|Trilha|Talentos adquiridos|Conjuração|Armadura & escudo|Equipamento|Sigilos & itens encantados|Apresentação|Motivação|Medos|Aliados, laços & guilda|Corredor da morte)$/i;

export function limparParaPdf(no) {
  const escondidos = [];
  const esconder = (el) => { if (!el || el.style.display === "none") return; escondidos.push([el, el.style.display]); el.style.display = "none"; };
  const visivel = (el) => el.getClientRects().length > 0;
  // 1. controles de edição e blocos que só servem para montar a ficha
  no.querySelectorAll("button").forEach((b) => { if (ehControleDeEdicao(b)) esconder(b); });
  no.querySelectorAll("[data-equip-inicial], [data-grupo-classe='proximos']").forEach(esconder);
  // 2. opções do catálogo que a ficha não tem, e grupos que ficaram vazios
  no.querySelectorAll("[data-item-trilha][data-tem='nao']").forEach(esconder);
  no.querySelectorAll("[data-grupo-classe], [data-grupo-trilha]").forEach((g) => { if (![...g.querySelectorAll("[data-item-trilha]")].some(visivel)) esconder(g); });
  // 2b. linhas da Progressão acima do nível da ficha e textos de "nada ainda"
  no.querySelectorAll("[data-nivel-futuro], [data-pdf-vazio]").forEach(esconder);
  // 3. campos vazios (e o rótulo deles)
  no.querySelectorAll("input, select, textarea").forEach((c) => {
    if (!campoVazio(c)) return;
    esconder(c);
    const rot = c.closest("label");
    if (rot && no.contains(rot) && ![...rot.querySelectorAll("input, select, textarea, button")].some(visivel)) esconder(rot);
  });
  // 3b. rótulos soltos: [data-pdf-rotulo] some quando nada visível vem depois
  // dele no mesmo bloco; e o bloco some se ficar sem nada visível
  no.querySelectorAll("[data-pdf-rotulo]").forEach((r) => {
    const depois = [];
    for (let e = r.nextElementSibling; e; e = e.nextElementSibling) depois.push(e);
    // conta só o que mostra algo (um contêiner de botões escondidos não conta)
    if (depois.some((e) => visivel(e) && (String(e.innerText || "").trim() || [...e.querySelectorAll("input, select, textarea, img")].some(visivel)))) return;
    esconder(r);
    const pai = r.parentElement;
    if (pai && pai !== no && ![...pai.children].some(visivel)) esconder(pai);
  });
  // 4. painéis que ficaram sem nada da personagem
  no.querySelectorAll("section").forEach((sec) => {
    const nome = (sec.getAttribute("aria-label") || sec.querySelector("h2,h3,h4")?.textContent || "").trim();
    if (!SECOES_DE_PREENCHER.test(nome)) return;
    const temDado = [...sec.querySelectorAll("input, select, textarea, button, [data-item-trilha], [data-habilidade], [data-ataque], img")].some(visivel);
    if (!temDado) esconder(sec);
  });
  return () => { for (let i = escondidos.length - 1; i >= 0; i--) { const [el, d] = escondidos[i]; el.style.display = d; } };
}

export async function baixarPdfContinuo(no, { nome = "Ficha", fundo = "#ffffff", escala = 2, resumido = false, limpo = true } = {}) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  // 09/12: completo = descrições recolhidas abertas; resumido = como na tela.
  const fechar = resumido ? () => {} : abrirRecolhidos(no);
  const sujar = limpo ? limparParaPdf(no) : () => {};
  const encolher = expandirTextos(no);
  const soltar = isolarNo(no);
  const rolagem = [window.scrollX, window.scrollY];
  window.scrollTo(0, 0);
  try {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    await gerar(no, { html2canvas, jsPDF, nome, fundo, escala });
  } finally {
    soltar();
    encolher();
    window.scrollTo(rolagem[0], rolagem[1]);
    sujar();
    fechar();
  }
}

// 10/12: no computador a ficha fica centralizada na tela e a cópia que o
// html2canvas faz nem sempre a põe no mesmo lugar (saía cortada de um lado).
// Na cópia, a ficha vai para o canto (0, 0): ancestrais sem margem nem
// recuo, e as fatias são tiradas a partir de x = 0.
export function encostarNoCanto(clone) {
  const alvo = clone.querySelector("[data-ficha-pdf='sim']");
  if (!alvo) return false;
  for (let el = alvo; el && el !== clone.documentElement; el = el.parentElement) {
    if (el !== alvo) Object.assign(el.style, { margin: "0", padding: "0", maxWidth: "none", width: "auto", border: "0", transform: "none", position: "static", display: "block", minWidth: "0", boxShadow: "none" });
  }
  Object.assign(alvo.style, { margin: "0", position: "absolute", left: "0", top: "0" });
  return true;
}
// Caixas de texto crescem até caber o texto todo (na página de verdade, para
// a altura do PDF já contar com isso). Devolve o desfazer.
export function expandirTextos(no) {
  const feitos = [];
  for (const t of no?.querySelectorAll?.("textarea") || []) {
    if (t.scrollHeight > t.clientHeight + 1) { feitos.push([t, t.style.height]); t.style.height = `${t.scrollHeight + 2}px`; }
  }
  return () => { for (const [t, h] of feitos) t.style.height = h; };
}
// O html2canvas desenha <textarea> numa linha só (o resto sai cortado): na
// cópia, cada caixa de texto vira um bloco com o texto inteiro quebrado.
export function textosInteiros(clone, original) {
  const orig = [...(original?.querySelectorAll?.("textarea") || [])];
  const copias = [...(clone.querySelector("[data-ficha-pdf='sim']")?.querySelectorAll("textarea") || [])];
  copias.forEach((t, i) => {
    const valor = orig[i]?.value ?? t.value ?? "";
    const cs = orig[i] ? getComputedStyle(orig[i]) : null;
    const div = clone.createElement("div");
    div.style.cssText = t.style.cssText;
    Object.assign(div.style, { whiteSpace: "pre-wrap", overflowWrap: "anywhere", height: orig[i] ? `${orig[i].offsetHeight}px` : "auto", minHeight: "0", overflow: "visible", resize: "none", ...(cs ? { padding: cs.padding, fontFamily: cs.fontFamily, fontSize: cs.fontSize, lineHeight: cs.lineHeight, color: cs.color, background: cs.backgroundColor, border: cs.border, borderRadius: cs.borderRadius, boxSizing: cs.boxSizing, width: cs.width } : {}) });
    div.textContent = valor;
    if (t.style.display === "none") div.style.display = "none";
    t.replaceWith(div);
  });
}

async function gerar(no, { html2canvas, jsPDF, nome, fundo, escala }) {
  const r = no.getBoundingClientRect();
  const x = 0;
  const y0 = 0;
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
      onclone: (d) => { const st = d.createElement("style"); st.textContent = "summary{list-style:none;display:block}summary::-webkit-details-marker{display:none}"; d.head.appendChild(st); textosInteiros(d, no); encostarNoCanto(d); },
      x, y: y0 + ini, width: largura, height: alt,
      windowWidth: largura + 40, scrollX: 0, scrollY: 0,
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
