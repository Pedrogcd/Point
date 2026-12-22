// Ficha Skyfall RPG do Dance of the Dead (07/12). Só números e nomes do
// Livro Básico (o texto do livro não entra: o site é público). Cálculos:
//   - bônus de proficiência: +2 (níveis 1–4), +3 (5–8), +4 (9–12);
//   - Proteção de um atributo = 10 + atributo + proficiência (se proficiente);
//   - PV máximos pela média da classe: Combatente 10 + CON no 1º nível e
//     6 + CON por nível acima; Especialista 8 / 5; Ocultista 6 / 4;
//   - PE máximos: 3 por nível (todas as classes);
//   - teste: 1d20 + atributo + proficiência (proficiente) ou 2× (expert);
//   - catarse até 5; sombra começa com 5.
import { efeitosDaFicha, somaDeEfeitos, atributoDeEfeito, danoCondicional, acertosDoAtaque, FISICAS, MENTAIS } from "./efeitos.js";
import { ARMADURAS } from "./compendio.js";
import { PROFICIENCIAS_DO_LEGADO as PROF_LEG, ESCOLHAS_DE_PROFICIENCIA as ESC_LEG, HABILIDADES_DE_LEGADO } from "./legados.js";
import { PROFICIENCIAS_DO_ANTECEDENTE, ESCOLHAS_DO_ANTECEDENTE, eventoInicial } from "./antecedentes.js";
import { bonusDeAtributoDosItens, pvDosItens } from "./itensMagicos.js";
import { EQUIPAMENTO_DE_HABILIDADE, periciasDaClasse, protecoesDaClasse, aptidoesDaClasse, nomeDaClasse, escolhidosDaClasse, profDaClasse, armaDaTroca } from "./classesProf.js";

// Proficiências fixas e "à sua escolha" do legado, herança, talento e antecedente.
export const PROFICIENCIAS_DO_LEGADO = { ...PROF_LEG, ...PROFICIENCIAS_DO_ANTECEDENTE,
  // 11/12: talentos de classe que dão perícia.
  "cls-som-do-silencio": { pericias: { Furtividade: "prof", "Preparo Físico": "prof" } } };
// 12/12: magias "à sua escolha" de talentos (tipo "magia"): camadas e
// descritores aceitos; a escolha fica em h.escolhas[id] (ids do catálogo) e a
// ficha põe a magia sozinha (progressao.sincronizarMagiasDeTalentos).
export const ESCOLHAS_DE_MAGIA = {
  "leg-draco-escamas-azuis": [{ id: "truque", tipo: "magia", camadas: ["Truque"], quantos: 1, rotulo: "Arcanum de Fofuxa: 1 truque" }],
  "leg-elfe-procedimento-arcano": [
    { id: "truque", tipo: "magia", camadas: ["Truque"], quantos: 1, rotulo: "Procedimento Arcano: 1 truque" },
    { id: "superficial", tipo: "magia", camadas: ["Superficial"], quantos: 1, rotulo: "Procedimento Arcano: 1 magia superficial" },
  ],
  "leg-jotun-cristal-imortal": [{ id: "truque", tipo: "magia", camadas: ["Truque"], quantos: 1, rotulo: "Cristal Imortal: 1 truque" }],
  "leg-kishin-marca-arcana-pessoal": [{ id: "truque", tipo: "magia", camadas: ["Truque"], quantos: 1, rotulo: "Marca Arcana Pessoal: 1 truque" }],
  "leg-aetherideo-manifestacao-arcana": [
    { id: "truque", tipo: "magia", camadas: ["Truque"], quantos: 1, rotulo: "Manifestação Arcana: 1 truque" },
    // 12/12: +1 superficial quando a ficha tem outro talento de aetherídeo.
    { id: "superficial", tipo: "magia", camadas: ["Superficial"], quantos: 1, rotulo: "Manifestação Arcana: 1 magia superficial",
      extraSe: "outroTalentoAetherideo", rotuloExtra: "Manifestação Arcana: 2 magias superficiais (outro talento de aetherídeo)" },
  ],
  "tri-herdeiro-ancestral-linhagem-demoniaca": [{ id: "superficial", tipo: "magia", camadas: ["Superficial"], descritores: ["ÁCIDO", "ÁCIDA", "NECRÓTICO", "NECRÓTICA", "CONTROLE"], quantos: 1, rotulo: "Linhagem Demoníaca: 1 magia superficial ÁCIDA, NECRÓTICA ou de CONTROLE" }],
  "tri-pactuado-pacto-arcano": [
    { id: "truque", tipo: "magia", camadas: ["Truque"], quantos: 1, rotulo: "Pacto Arcano: 1 truque" },
    { id: "rasa", tipo: "magia", camadas: ["Rasa"], descritores: ["CONTROLE"], quantos: 1, rotulo: "Pacto Arcano: 1 magia rasa de CONTROLE" },
  ],
};
// Magias do catálogo que servem para um pedido de magia.
export function magiaServeNoPedido(m, p) {
  const desc = String(m?.descritores || "").toUpperCase();
  return (p.camadas || []).includes(m?.camada) && (!p.descritores || p.descritores.some((d) => desc.includes(d)));
}
// 12/12: Artimanhas (Especialista): expert em duas perícias, mais uma no 5º e no 9º nível.
const ESCOLHAS_DE_CLASSE = {
  "cls-artimanhas": [{ id: "expert", tipo: "pericia", grau: "expert", quantos: 2, rotulo: "Artimanhas: expert em 2 perícias", extraSe: "artimanhasPorNivel", rotuloExtra: "Artimanhas: expert em perícias (2, +1 no 5º e no 9º nível)" }],
};
export const ESCOLHAS_DE_PROFICIENCIA = { ...ESC_LEG, ...ESCOLHAS_DO_ANTECEDENTE, ...ESCOLHAS_DE_MAGIA, ...ESCOLHAS_DE_CLASSE };
// Condições que abrem uma vaga a mais num pedido (extraSe).
const TALENTOS_AETHERIDEO = new Set(HABILIDADES_DE_LEGADO.filter((h) => h.legado === "Aetherídeo" && h.grupo === "Talento" && h.id !== "leg-aetherideo-manifestacao-arcana").map((h) => h.id));
// Cada condição devolve quantas vagas a mais (0 = nenhuma).
const CONDICOES_DE_EXTRA = {
  outroTalentoAetherideo: (f) => ((f?.habilidades || []).some((h) => TALENTOS_AETHERIDEO.has(h.catalogo)) ? 1 : 0),
  artimanhasPorNivel: (f) => { const n = nivelDaFicha(f); return (n >= 5 ? 1 : 0) + (n >= 9 ? 1 : 0); },
};
// Pedidos de escolha de uma habilidade nesta ficha (com as vagas extras resolvidas).
export function pedidosDaHabilidade(f, h) {
  return (ESCOLHAS_DE_PROFICIENCIA[h?.catalogo] || []).map((p) => {
    const extra = p.extraSe ? Number(CONDICOES_DE_EXTRA[p.extraSe]?.(f)) || 0 : 0;
    return extra ? { ...p, quantos: (p.quantos || 1) + extra, rotulo: p.rotuloExtra || p.rotulo } : p;
  });
}

export const ATRIBUTOS = [
  { id: "for", sigla: "FOR", nome: "Força" },
  { id: "des", sigla: "DES", nome: "Destreza" },
  { id: "con", sigla: "CON", nome: "Constituição" },
  { id: "int", sigla: "INT", nome: "Inteligência" },
  { id: "sab", sigla: "SAB", nome: "Sabedoria" },
  { id: "car", sigla: "CAR", nome: "Carisma" },
];
export const PERICIAS = [
  "Apresentação", "Aptidão", "Arcanismo", "Cultura", "Diplomacia", "Doutrinas", "Furtividade", "Intimidação",
  "Intuição", "Magitec", "Malandragem", "Manipulação", "Medicina", "Natureza", "Percepção", "Preparo Físico",
];
export const LEGADOS = ["Anuro", "Draco", "Elfe", "Gnomo", "Humani", "Kishin", "Sanguir", "Tatsunoko", "Tôra", "Urodelo", "Walshie", "Herculen", "Petalin", "Jotun", "Naga", "Querub"];
export const MALDICOES = ["Aetherídeo", "Górgon", "Retornado", "Sombrio"];
export const CLASSES = [
  { id: "combatente", nome: "Combatente", pv1: 10, pvNivel: 6, dado: "d10" },
  { id: "especialista", nome: "Especialista", pv1: 8, pvNivel: 5, dado: "d8" },
  { id: "ocultista", nome: "Ocultista", pv1: 6, pvNivel: 4, dado: "d6" },
];
export const TRILHAS = [
  "Alquimista", "Artesão de Guilda", "Assassino", "Cavaleiro Tóptero", "Comandante", "Devoto", "Elementalista", "Guerreiro Koi",
  "Herdeiro Ancestral", "Magitécnico", "Malandro", "Mestre das Armas", "Mestre das Feras", "Necromante", "Pactuado",
  "Protetor dos Ermos", "Pugilista", "Vendedor Ambulante",
];
export const NIVEL_MIN = 1;
export const NIVEL_MAX = 12;
export const ATRIBUTO_MIN = -4;
export const ATRIBUTO_MAX = 4;
export const CATARSE_MAX = 5;
export const SOMBRA_INICIAL = 5;

const limitar = (v, min, max) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));

export function nivelDaFicha(f) { return limitar(f?.nivel ?? 1, NIVEL_MIN, NIVEL_MAX); }
export function bonusDeProficiencia(nivel) {
  const n = limitar(nivel, NIVEL_MIN, NIVEL_MAX);
  return n <= 4 ? 2 : n <= 8 ? 3 : 4;
}
// 09/12: "+1 num atributo à sua escolha (máximo +5)" (Herói Avançado,
// Aumento de Atributo): a habilidade guarda o atributo escolhido
// (atributoEscolhido) e o valor soma sozinho, até +5.
export const ATRIBUTO_MAX_COM_AUMENTO = 5;
export const ehAumentoDeAtributo = (h) => /^\+1 num atributo/.test(h?.efeito || "");
export function atributoBase(f, id) { return limitar(f?.atributos?.[id] ?? 0, ATRIBUTO_MIN, ATRIBUTO_MAX); }
export function aumentosDoAtributo(f, id) { return (f?.habilidades || []).filter((h) => h.atributoEscolhido === id && ehAumentoDeAtributo(h)).map((h) => h.nome); }
export function valorDoAtributo(f, id) {
  const b = atributoBase(f, id);
  const n = aumentosDoAtributo(f, id).length;
  // 15/12: itens mágicos equipados somam por cima (fora do teto do aumento).
  return (n ? Math.min(ATRIBUTO_MAX_COM_AUMENTO, b + n) : b) + bonusDeAtributoDosItens(f, id);
}
// 09/12: perícias e idiomas que vêm do legado/herança (habilidades na ficha).
export function periciasAutomaticas(f) {
  const out = {};
  for (const h of f?.habilidades || []) {
    const d = PROFICIENCIAS_DO_LEGADO[h.catalogo];
    const escolhidas = escolhasDe(h, "pericia").map(([p, pedido]) => [p, pedido.grau || "prof"]);
    for (const [p, g] of [...Object.entries(d?.pericias || {}), ...escolhidas]) {
      const a = out[p] || { grau: "prof", fontes: [] };
      out[p] = { grau: g === "expert" || a.grau === "expert" ? "expert" : "prof", fontes: [...a.fontes, h.nome] };
    }
  }
  // 11/12: Inteligência — uma perícia (ou truque) a cada 2 pontos positivos.
  for (const e of escolhasDaInteligencia(f)) {
    if (e.tipo !== "pericia" || !PERICIAS.includes(e.valor)) continue;
    const a = out[e.valor] || { grau: "prof", fontes: [] };
    out[e.valor] = { grau: a.grau, fontes: [...a.fontes, "Inteligência"] };
  }
  // 11/12: perícias da classe (fixas e escolhidas).
  for (const [p, fonte] of periciasDaClasse(f)) {
    const a = out[p] || { grau: "prof", fontes: [] };
    out[p] = { grau: a.grau, fontes: [...a.fontes, fonte] };
  }
  return out;
}
// 11/12: "Inteligência fornece um truque mágico ou proficiência em perícia
// para cada dois pontos positivos" (Livro Básico, atributos). f.escolhasInt =
// [{ tipo: "pericia", valor } | { tipo: "truque", valor: id da magia, hab: id na ficha }].
export function vagasDeInteligencia(f) { return Math.floor(Math.max(0, valorDoAtributo(f, "int")) / 2); }
export function escolhasDaInteligencia(f) {
  const l = Array.isArray(f?.escolhasInt) ? f.escolhasInt.filter((x) => x && x.tipo && x.valor) : [];
  return l.slice(0, vagasDeInteligencia(f));
}
// 11/12: cada "Aptidão" que vem de escolha (antecedente, legado, classe) ou
// direto da classe ocupa uma linha de Aptidão da ficha, já proficiente.
// [{ chave, fonte, sugestao, grau }]
export function aptidoesAutomaticas(f) {
  const out = [];
  for (const h of f?.habilidades || []) {
    const fixa = PROFICIENCIAS_DO_LEGADO[h.catalogo]?.pericias?.["Aptidão"];
    if (fixa) out.push({ chave: `${h.catalogo}:fixa`, fonte: h.nome, sugestao: "", grau: fixa === "expert" ? "expert" : "prof" });
    escolhasDe(h, "pericia").forEach(([p, pedido], i) => {
      if (p !== "Aptidão") return;
      const sug = /Aptidão \(([^:)]+)/.exec(pedido.rotulo || "");
      const fonte = /^Antecedente: /.test(h.de || "") ? h.de.slice(13) : h.nome;
      out.push({ chave: `${h.catalogo}:${pedido.id || "segredo"}:${i}`, fonte, sugestao: sug ? sug[1].trim() : "", grau: pedido.grau === "expert" ? "expert" : "prof" });
    });
  }
  escolhasDaInteligencia(f).forEach((e, i) => { if (e.valor === "Aptidão") out.push({ chave: `int:${i}`, fonte: "Inteligência", sugestao: "", grau: "prof" }); });
  const p = profDaClasse(f);
  if (p) {
    const fonte = nomeDaClasse(f.classe);
    p.pedidos.filter((x) => x.tipo === "pericia").forEach((x) => {
      if (escolhidosDaClasse(f, x.id).includes("Aptidão")) out.push({ chave: `classe:${f.classe}:${x.id}`, fonte, sugestao: "", grau: "prof" });
    });
    aptidoesDaClasse(f).forEach((a, i) => out.push({ chave: `classe:${f.classe}:apt${i}`, fonte, sugestao: a.sugestao, grau: "prof" }));
  }
  return out;
}
// Põe/tira as Aptidões automáticas nas linhas da ficha (marca a linha com
// auto = chave). Devolve a lista nova ou null se nada mudou.
export function sincronizarAptidoes(f) {
  const l = Array.isArray(f?.aptidoesLista) ? f.aptidoesLista : [];
  const linhas = Array.from({ length: Math.max(APTIDOES_NA_FICHA, l.length) }, (_, i) => ({ nome: "", grau: "", outro: 0, ...(l[i] || {}) }));
  const autos = aptidoesAutomaticas(f);
  const chaves = new Set(autos.map((a) => a.chave));
  let mudou = false;
  linhas.forEach((a, i) => {
    if (a.auto && !chaves.has(a.auto)) {
      const { auto, autoFonte, autoSug, ...resto } = a;
      linhas[i] = { ...resto, grau: a.grau === "prof" ? "" : a.grau, nome: autoSug && a.nome === autoSug ? "" : a.nome };
      mudou = true;
    }
  });
  for (const a of autos) {
    const j = linhas.findIndex((x) => x.auto === a.chave);
    if (j >= 0) {
      if (linhas[j].autoFonte !== a.fonte) { linhas[j] = { ...linhas[j], autoFonte: a.fonte }; mudou = true; }
      continue;
    }
    const n = a.sugestao.toLowerCase();
    let i = n ? linhas.findIndex((x) => !x.auto && String(x.nome).trim().toLowerCase() === n) : -1;
    if (i < 0) i = linhas.findIndex((x) => !x.auto && !String(x.nome).trim() && !x.grau);
    if (i < 0) continue; // sem linha livre
    const x = linhas[i];
    linhas[i] = { ...x, nome: String(x.nome).trim() ? x.nome : a.sugestao, grau: x.grau === "expert" || a.grau === "expert" ? "expert" : "prof", auto: a.chave, autoFonte: a.fonte, autoSug: a.sugestao };
    mudou = true;
  }
  return mudou ? linhas : null;
}
// O que a habilidade guardou em h.escolhas para os pedidos de um tipo:
// [[valor, pedido], ...].
function escolhasDe(h, tipo) {
  const pedidos = ESCOLHAS_DE_PROFICIENCIA[h?.catalogo] || [];
  const doTipo = pedidos.filter((p) => p.tipo === tipo)
    .flatMap((p) => (Array.isArray(h.escolhas?.[p.id]) ? h.escolhas[p.id] : []).map((v) => [v, p]));
  // Segredos Guardados: [{ tipo, valor }] — perícia, Proteção e arma contam aqui.
  const segredos = pedidos.filter((p) => p.tipo === "segredo")
    .flatMap((p) => (Array.isArray(h.escolhas?.[p.id]) ? h.escolhas[p.id] : []).filter((s) => s?.tipo === tipo && s.valor).map((s) => [s.valor, { grau: "prof" }]));
  return [...doTipo, ...segredos];
}
export function protecoesAutomaticas(f) {
  const out = {};
  for (const h of f?.habilidades || []) for (const [id] of escolhasDe(h, "protecao")) out[id] = [...(out[id] || []), h.nome];
  for (const id of protecoesDaClasse(f)) out[id] = [...(out[id] || []), nomeDaClasse(f.classe)];
  return out;
}
export function armasAutomaticas(f) {
  return (f?.habilidades || []).flatMap((h) => escolhasDe(h, "arma").map(([nome]) => ({ nome, fonte: h.nome })));
}
// 11/12: proficiências de armas, armaduras e escudos pelo que a ficha tem
// (classe, habilidades, escolhas de arma do legado). { armas: [{ nome, fonte }], armaduras, escudos }
export function equipamentoAutomatico(f) {
  const out = { armas: [], armaduras: [], escudos: [] };
  const por = (k, nome, fonte) => { if (!out[k].some((x) => x.nome.toLowerCase() === nome.toLowerCase())) out[k].push({ nome, fonte }); };
  const p = profDaClasse(f);
  if (p) for (const k of ["armas", "armaduras", "escudos"]) for (const n of p[k] || []) por(k, n, nomeDaClasse(f.classe));
  if (p && armaDaTroca(f)) por("armas", armaDaTroca(f), `${nomeDaClasse(f.classe)} (troca de perícia)`);
  for (const h of f?.habilidades || []) {
    const e = EQUIPAMENTO_DE_HABILIDADE[h.nome];
    if (e) for (const k of ["armas", "armaduras", "escudos"]) for (const n of e[k] || []) por(k, n, h.nome);
  }
  for (const a of armasAutomaticas(f)) {
    const n = a.nome.toLowerCase();
    if (n.startsWith("armaduras")) {
      if (n.includes("leves")) por("armaduras", "leves", a.fonte);
      if (n.includes("pesadas")) por("armaduras", "pesadas", a.fonte);
      if (n.includes("escudos")) por("escudos", "escudos", a.fonte);
    } else por("armas", a.nome, a.fonte);
  }
  return out;
}
export function idiomasAutomaticos(f) {
  return [...new Set((f?.habilidades || []).flatMap((h) => PROFICIENCIAS_DO_LEGADO[h.catalogo]?.idiomas || []))];
}
export function protecao(f, id) {
  const prof = (f?.protecoes || []).includes(id) || protecoesAutomaticas(f)[id] ? bonusDeProficiencia(nivelDaFicha(f)) : 0;
  // Empoderamento Ancestral: Proteções mentais vão contra o atributo-chave.
  const attr = MENTAIS.includes(id) ? atributoDeEfeito(f, "protMentaisAtributo") || id : id;
  const v = 10 + valorDoAtributo(f, attr) + prof + bonusDeProtecao(f, id);
  // Pele-casca: Proteções físicas não ficam abaixo de 16.
  const min = FISICAS.includes(id) ? Math.max(0, ...efeitosDaFicha(f).filter((e) => e.ativo && e.protMinFisicas).map((e) => e.protMinFisicas)) : 0;
  return Math.max(v, min);
}
// Tipo de dano da rolagem: Linhagem Celeste empoderada muda tudo para RADIANTE.
export function tipoDoDano(f, atk) {
  return efeitosDaFicha(f).find((e) => e.ativo && e.tipoDano)?.tipoDano || atk?.tipoDano || "";
}
// Contexto para os efeitos de habilidades (dod/efeitos.js).
function ctxDosEfeitos(f) {
  const n = nivelDaFicha(f);
  return { n, prof: bonusDeProficiencia(n), attr: (id) => valorDoAtributo(f, id), chave: f?.atributoConjuracao || "int",
    comando: Math.round(Number(f?.comandoBonus)) || bonusDeProficiencia(n), escudo: () => reducaoDoEscudo(f) };
}
// Redução do escudo equipado no Inventário (Combate com Escudo soma nas Proteções físicas).
export function reducaoDoEscudo(f) {
  for (const x of Array.isArray(f?.itens) ? f.itens : []) {
    if (x?.estado !== "equipado") continue;
    const c = ARMADURAS.itens.find((y) => y.tipo === "Escudo" && y.nome.toLowerCase() === String(x.nome || "").trim().toLowerCase());
    if (c) return Number(c.reducao) || 0;
  }
  return 0;
}
// Bônus de habilidades na Proteção (Pele de Casca, Mente Tranquila...).
export function bonusDeProtecao(f, id) {
  const ctx = ctxDosEfeitos(f);
  return (FISICAS.includes(id) ? somaDeEfeitos(f, "protFisicas", ctx) : 0) + (MENTAIS.includes(id) ? somaDeEfeitos(f, "protMentais", ctx) : 0)
    + efeitosDaFicha(f).filter((e) => e.ativo && e.prot?.[id]).reduce((a, e) => a + e.prot[id], 0);
}
// Redução de dano: o valor anotado na ficha + habilidades.
export function bonusDeReducao(f) { return somaDeEfeitos(f, "reducao", ctxDosEfeitos(f)); }
export function reducaoTotal(f) { return (Math.round(Number(f?.reducaoDano)) || 0) + bonusDeReducao(f); }
// Deslocamento: o texto da ficha ("9 m") é a base; habilidades somam metros.
export function bonusDeDeslocamento(f) { return somaDeEfeitos(f, "desloc", ctxDosEfeitos(f)); }
export function deslocamentoTotal(f) {
  let bonus = bonusDeDeslocamento(f);
  const m = /(\d+(?:[.,]\d+)?)/.exec(String(f?.deslocamento ?? ""));
  const base = m ? Number(m[1].replace(",", ".")) : null;
  // Velocidade de Enoch: dobra o deslocamento (base + bônus).
  const dobra = efeitosDaFicha(f).some((e) => e.ativo && e.deslocDobra);
  if (dobra && base != null) bonus = (base + bonus) * 2 - base;
  const total = base != null ? base + bonus : null;
  const fmt = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
  return { base, bonus, total, texto: total != null ? `${fmt(total)} m (${fmt(total / 1.5)} q)` : bonus ? `+${fmt(bonus)} m` : "" };
}
// Iniciativa: atributo (DES, ou SAB com Guarda do Rebanho), bônus e dados extras.
export function iniciativaDaFicha(f) {
  const ativos = efeitosDaFicha(f).filter((e) => e.ativo);
  const atributo = ativos.find((e) => e.iniciativaAtributo)?.iniciativaAtributo || "des";
  const outro = Number(f?.iniciativaOutro) || 0;
  const dados = ativos.filter((e) => e.iniciativaDados).map((e) => e.iniciativaDados);
  const doItem = ativos.reduce((t, e) => t + (Number(e.iniciativa) || 0), 0); // 15/12: itens mágicos
  return { atributo, bonus: outro + doItem, valor: valorDoAtributo(f, atributo) + outro + doItem, dados, fontes: ativos.filter((e) => e.iniciativaDados || e.iniciativaAtributo).map((e) => e.nome) };
}
export function classeDaFicha(f) { return CLASSES.find((c) => c.id === f?.classe) || null; }
// PV máximo: o valor anotado na ficha (pvMaximoManual) vale sobre o
// calculado pela média da classe — fichas vindas do Roll20 ou do papel.
export function pvMaximo(f) {
  const m = Number(f?.pvMaximoManual);
  if (f?.pvMaximoManual != null && f.pvMaximoManual !== "" && Number.isFinite(m) && m > 0) return Math.round(m) + pvDosItens(f); // itens mágicos somam sempre
  return pvCalculado(f);
}
export function pvCalculado(f) {
  const c = classeDaFicha(f);
  if (!c) return null; // sem classe, sem PV calculado
  const con = valorDoAtributo(f, "con");
  const n = nivelDaFicha(f);
  // Bênção "Corpo São e Mente Sã" (A Vida, p. 214): +1 PV por nível.
  const efeitos = somaDeEfeitos(f, "pv", { n, prof: bonusDeProficiencia(n), attr: (id) => valorDoAtributo(f, id), chave: f?.atributoConjuracao || "int" });
  const corpoSao = f?.deusa === "A Vida" && Array.isArray(f?.bencaos) && f.bencaos.includes("Corpo São e Mente Sã") ? n : 0;
  return Math.max(1, c.pv1 + con + (n - 1) * (c.pvNivel + con)) + corpoSao + efeitos;
}
export function peMaximo(f) { return 3 * nivelDaFicha(f); }

// Grau na perícia: "" (sem), "prof" (proficiente) ou "expert".
export function grauNaPericia(f, pericia) {
  const g = f?.pericias?.[pericia];
  const a = periciasAutomaticas(f)[pericia]?.grau;
  if (g === "expert" || a === "expert") return "expert";
  return g === "prof" || a === "prof" ? "prof" : "";
}
export function bonusDoGrau(f, g) {
  const b = bonusDeProficiencia(nivelDaFicha(f));
  return g === "expert" ? 2 * b : g === "prof" ? b : 0;
}
// Bônus "outro" da coluna OUTRO da ficha (itens, legado, etc.).
export function outroDaPericia(f, pericia) { return Math.round(Number(f?.periciaOutros?.[pericia]) || 0); }
export function bonusDaPericia(f, pericia) {
  return bonusDoGrau(f, grauNaPericia(f, pericia)) + outroDaPericia(f, pericia);
}
// Aptidões (até 4 linhas na ficha), cada uma com grau e bônus próprios.
export const APTIDOES_NA_FICHA = 4;
export function aptidoesDaFicha(f) {
  const l = Array.isArray(f?.aptidoesLista) ? f.aptidoesLista : [];
  return Array.from({ length: APTIDOES_NA_FICHA }, (_, i) => {
    const a = l[i] || {};
    return { nome: String(a.nome || ""), grau: a.grau === "prof" || a.grau === "expert" ? a.grau : "", outro: Math.round(Number(a.outro) || 0),
      ...(a.auto ? { auto: a.auto, autoFonte: a.autoFonte || "", autoSug: a.autoSug || "" } : {}) };
  });
}
export function bonusDaAptidao(f, i) { const a = aptidoesDaFicha(f)[i]; return a ? bonusDoGrau(f, a.grau) + a.outro : 0; }
export function dadoDeVida(f) { return f?.dadoVida || classeDaFicha(f)?.dado || "d8"; }
// Tabela de progressão (folha 3): bônus de proficiência e PE por nível.
export function progressao() {
  return Array.from({ length: NIVEL_MAX }, (_, i) => ({ nivel: i + 1, prof: bonusDeProficiencia(i + 1), pe: 3 * (i + 1) }));
}
// Expressão do teste (para o motor de dados da Mesa): "1d20+5", "2d20kh1+3".
export function expressaoDoTeste(f, { atributo, pericia = null, vantagem = "", bonus = null } = {}) {
  // Empoderamento Ancestral: todo teste de atributo usa o atributo-chave.
  const mod = valorDoAtributo(f, atributoDeEfeito(f, "atributoTestes") || atributo) + (bonus != null ? bonus : pericia ? bonusDaPericia(f, pericia) : 0);
  const d = vantagem === "vantagem" ? "2d20kh1" : vantagem === "desvantagem" ? "2d20kl1" : "1d20";
  return `${d}${mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : ""}`;
}
export function rotuloDoTeste({ atributo, pericia = null, vantagem = "" } = {}) {
  const a = ATRIBUTOS.find((x) => x.id === atributo);
  return `${a ? a.nome : atributo}${pericia ? ` (${pericia})` : ""}${vantagem ? `, com ${vantagem}` : ""}`;
}

// Ficha nova, já com os padrões do livro (sombra 5, nível 1).
export function fichaNova(id, nome = "Nova ficha") {
  return {
    id, tipo: "ficha", ordem: -7000, nome, jogador: "", retrato: "", legado: "", maldicao: "", antecedente: "", classe: "", trilha: "",
    nivel: 1, atributos: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 }, protecoes: [], pericias: {}, aptidoes: "",
    pv: null, pe: null, catarse: 0, sombra: SOMBRA_INICIAL, deslocamento: "9 m", idiomas: "", equipamento: "", notas: "",
    atributoConjuracao: "", ataques: [], habilidades: [],
  };
}
// Normaliza o que vier do banco (campos faltando, valores fora do limite).
export function normalizarFicha(f) {
  const base = fichaNova(f?.id || "ficha:?");
  const atributos = Object.fromEntries(ATRIBUTOS.map((a) => [a.id, limitar(f?.atributos?.[a.id] ?? 0, ATRIBUTO_MIN, ATRIBUTO_MAX)]));
  const pericias = Object.fromEntries(Object.entries(f?.pericias || {}).filter(([k, v]) => PERICIAS.includes(k) && (v === "prof" || v === "expert")));
  const out = { ...base, ...(f || {}), tipo: "ficha", atributos, pericias, nivel: limitar(f?.nivel ?? 1, NIVEL_MIN, NIVEL_MAX),
    protecoes: (f?.protecoes || []).filter((p) => ATRIBUTOS.some((a) => a.id === p)),
    catarse: limitar(f?.catarse ?? 0, 0, CATARSE_MAX), sombra: limitar(f?.sombra ?? SOMBRA_INICIAL, 0, 99),
    ataques: Array.isArray(f?.ataques) ? f.ataques.filter((a) => a && a.id) : [],
    habilidades: Array.isArray(f?.habilidades) ? f.habilidades.filter((h) => h && h.id) : [] };
  out.eventoMarcante = eventoInicial(f);
  const apt = sincronizarAptidoes(out);
  if (apt) out.aptidoesLista = apt;
  return out;
}
// Recursos atuais (vazio = cheio).
export function pvAtual(f) { const m = pvMaximo(f); return f?.pv == null ? m : Math.min(m ?? Infinity, Math.round(Number(f.pv))); }
export function peAtual(f) { const m = peMaximo(f); return f?.pe == null ? m : Math.max(0, Math.min(m, Math.round(Number(f.pe)))); }
// Proficiências de Proteção da classe, para lembrar na criação.
export const PROTECOES_DA_CLASSE = {
  combatente: "CON e uma entre FOR ou DES",
  especialista: "duas à escolha",
  ocultista: "o atributo de conjuração e mais uma",
};

// ---- Ataques, habilidades e magias (07/12) ---------------------------
// Ataque: atributo (FOR corpo a corpo, DES à distância, atributo-chave na
// magia) + proficiência (se proficiente) contra a Proteção do alvo. Dano:
// dados da arma + atributo. 20 natural sempre acerta e dobra os dados de
// dano; 1 natural sempre erra. Magia que erra causa metade do dano (quando
// a magia diz). Habilidades e magias custam PE; as modificações somam no
// máximo o bônus de proficiência em PE.
export const TIPOS_DE_DANO = ["Contundente", "Cortante", "Perfurante", "Ácido", "Elétrico", "Energético", "Gélido", "Ígneo", "Necrótico", "Psíquico", "Radiante", "Trovejante", "Venenoso", "Especial"];
export const CAMADAS = ["Truque", "Superficial", "Rasa", "Profunda"];
export const TIPOS_DE_MODIFICACAO = ["ADICIONA", "MUDA", "REMOVE"];
export const ATRIBUTOS_DE_CONJURACAO = ["int", "sab", "car"];

// Dados válidos: "1d8", "2d6+1d4", "1d10+2". Sem atributo (vem à parte).
export function dadosValidos(expr) {
  return /^\s*\d{0,2}d\d{1,3}(\s*[+-]\s*(\d{0,2}d\d{1,3}|\d{1,3}))*\s*$/i.test(String(expr || ""));
}
// Crítico: dobra a quantidade de cada grupo de dados ("1d4+1d6+3" -> "2d4+2d6+3").
export function dobrarDados(expr) {
  return String(expr || "").replace(/(\d*)d(\d+)/gi, (_, n, l) => `${(n === "" ? 1 : Number(n)) * 2}d${l}`);
}
function comMod(base, mod) {
  return `${base}${mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : ""}`;
}
// Descritores que deixam escolher FOR ou DES (Livro Básico p. 229):
//   LEVE — pode usar DES em vez de FOR no ataque e no dano;
//   ARREMESSÁVEL — ataque à distância pode usar FOR no ataque e no dano;
//   COMPOSTO — ataque à distância pode aplicar FOR no dano.
// A ficha usa sozinha o maior; com atk.atributoManual vale o escolhido.
const temDescritor = (atk, nome) => new RegExp(`(^|[^\\p{L}])${nome}([^\\p{L}]|$)`, "iu").test(String(atk?.descritores || ""));
export function ehLeve(atk) { return temDescritor(atk, "leve"); }
// À distância: atk.modo ("distancia"/"corpo"); sem modo, pelo alcance
// ("1,5 m / 9 m" = corpo a corpo até escolher arremessar).
export function ehDistancia(atk) {
  if (atk?.modo === "distancia") return true;
  if (atk?.modo === "corpo") return false;
  const a = String(atk?.alcance || "");
  if (a.includes("/")) return false;
  const m = /(\d+(?:[.,]\d+)?)\s*m\b/.exec(a);
  return !!m && Number(m[1].replace(",", ".")) > 1.5;
}
export function temDoisModos(atk) { return String(atk?.alcance || "").includes("/"); }
// Descritores que liberam a troca FOR/DES neste ataque (ou no dano).
export function descritoresDeTroca(atk, { dano = false } = {}) {
  const longe = ehDistancia(atk);
  const out = [];
  if (!longe && ehLeve(atk)) out.push("LEVE");
  if (longe && temDescritor(atk, "arremessável")) out.push("ARREMESSÁVEL");
  if (longe && dano && temDescritor(atk, "composto")) out.push("COMPOSTO");
  return out;
}
// Atributo do ataque (ou do dano) e o porquê (mostrado no cartão).
export function atributoDoAtaqueComMotivo(f, atk, { dano = false } = {}) {
  let base = atk?.atributo === "chave" ? (f?.atributoConjuracao || "int") : (atk?.atributo || "for");
  let motivo = "";
  const troca = descritoresDeTroca(atk, { dano });
  if ((base === "for" || base === "des") && troca.length) {
    if (atk?.atributoManual) motivo = "escolha manual";
    else {
      const fr = valorDoAtributo(f, "for"), de = valorDoAtributo(f, "des");
      base = de > fr ? "des" : fr > de ? "for" : base;
      motivo = `${troca.join(" + ")}: maior entre FOR (${fr}) e DES (${de})`;
    }
  }
  // Efeitos de habilidade ligados (dod/efeitos.js): Empoderamento Ancestral
  // vale em todo ATAQUE; Estado de Fluidez troca FOR/DES nos ataques com arma.
  const todos = atributoDeEfeito(f, "atributoAtaques");
  if (todos) return { atributo: todos, motivo: "efeito ligado" };
  if (atk?.arma && (base === "for" || base === "des")) {
    const chave = efeitosDaFicha(f).some((e) => e.ativo && e.atributoArma === "chave");
    if (chave) return { atributo: f?.atributoConjuracao || "int", motivo: "efeito ligado" };
    const ef = atributoDeEfeito(f, "atributoArma");
    if (ef) return { atributo: ef, motivo: "efeito ligado" };
  }
  return { atributo: base, motivo };
}
// Texto para o chat da Mesa: modo do ataque e atributo usado com o motivo.
export function modoDoAtaque(atk) {
  if (temDoisModos(atk)) return ehDistancia(atk) ? "arremesso" : "corpo a corpo";
  return ehDistancia(atk) ? "à distância" : /\d\s*m\b/.test(String(atk?.alcance || "")) ? "corpo a corpo" : "";
}
const MOTIVO_CURTO = (m) => (!m ? "" : m === "escolha manual" ? "manual" : m === "efeito ligado" ? "efeito" : m.split(":")[0]);
function fmtAtributoNoChat(f, { atributo, motivo }) {
  const sig = ATRIBUTOS.find((x) => x.id === atributo)?.sigla || String(atributo).toUpperCase();
  const v = valorDoAtributo(f, atributo);
  return `${sig} ${v >= 0 ? "+" : ""}${v}${motivo ? ` (${MOTIVO_CURTO(motivo)})` : ""}`;
}
// Rótulo da rolagem de dano: atributo somado ao dano e o motivo ("" se não soma).
export function textoDoDanoNoChat(f, atk) {
  if (atk?.somaAtributo === false || !dadosValidos(atk?.dano)) return "";
  return `soma ${fmtAtributoNoChat(f, atributoDoAtaqueComMotivo(f, atk, { dano: true }))}`;
}
export function textoDoAtributoNoChat(f, atk) {
  const fmt = (x) => fmtAtributoNoChat(f, x);
  const u = atributoDoAtaqueComMotivo(f, atk);
  const d = atributoDoAtaqueComMotivo(f, atk, { dano: true });
  const partes = [modoDoAtaque(atk), fmt(u)].filter(Boolean);
  if (atk?.somaAtributo !== false && dadosValidos(atk?.dano) && d.atributo !== u.atributo) partes.push(`dano com ${fmt(d)}`);
  return partes.join(" · ");
}
export function atributoDoAtaque(f, atk) { return atributoDoAtaqueComMotivo(f, atk).atributo; }
export function bonusDeAtaque(f, atk) {
  const prof = atk?.proficiente ? bonusDeProficiencia(nivelDaFicha(f)) : 0;
  return valorDoAtributo(f, atributoDoAtaque(f, atk)) + prof + acertosDoAtaque(f, atk, ctxDosEfeitos(f)).reduce((a, x) => a + x.valor, 0);
}
// Habilidades que mudam o acerto deste ataque: [{ nome, valor }].
export function fontesDeAcerto(f, atk) { return acertosDoAtaque(f, atk, ctxDosEfeitos(f)); }
export function expressaoDoAtaque(f, atk, vantagem = "") {
  const d = vantagem === "vantagem" ? "2d20kh1" : vantagem === "desvantagem" ? "2d20kl1" : "1d20";
  return comMod(d, bonusDeAtaque(f, atk));
}
// 12/12: categorias de dano (tabela 3-17, p. 240): d3, d4, d6, d8, d10, d12,
// 2d6, 2d8, 2d10, 2d12. Sobe o primeiro grupo de dados da expressão.
export const CATEGORIAS_DE_DANO = ["1d3", "1d4", "1d6", "1d8", "1d10", "1d12", "2d6", "2d8", "2d10", "2d12"];
export function subirCategoria(dano, n = 1) {
  const e = String(dano || "").replace(/\s+/g, "");
  const m = /^(\d*)d(\d+)/i.exec(e);
  if (!m || n <= 0) return e;
  const atual = `${m[1] || "1"}d${m[2]}`;
  const i = CATEGORIAS_DE_DANO.indexOf(atual);
  if (i < 0) return e;
  return CATEGORIAS_DE_DANO[Math.min(CATEGORIAS_DE_DANO.length - 1, i + n)] + e.slice(m[0].length);
}
// Habilidades que sobem o dado dos ATAQUES com arma (os da lista de Ataques).
// Somam entre si (12/12, Pedro): com os dois, sobe duas categorias.
const SOBE_DADO_DA_ARMA = { "leg-jotun-muitos-musculos": "Muitos Músculos", "cls-combate-hiperdanoso": "Combate Hiperdanoso" };
// Só no ataque desarmado (nome ou descritor "desarmado"): Imparável (Pugilista).
const SOBE_DADO_DESARMADO = { "tri-pugilista-imparavel": "Imparável" };
export const ehDesarmado = (atk) => /desarmad/i.test(`${atk?.nome || ""} ${atk?.descritores || ""}`);
export function fontesDeCategoria(f, atk) {
  if (!atk?.arma || (Array.isArray(atk.partesDano) && atk.partesDano.length)) return [];
  const desarmado = ehDesarmado(atk);
  return (f?.habilidades || []).filter((h) => SOBE_DADO_DA_ARMA[h.catalogo] || (desarmado && SOBE_DADO_DESARMADO[h.catalogo])).map((h) => h.nome);
}
export function danoDaArma(f, atk) {
  return subirCategoria(atk?.dano, fontesDeCategoria(f, atk).length);
}
// Grande como um Bloco (Jotun): +1,5 m no alcance corpo a corpo (o campo
// guarda o da arma; aqui é o que vale na mesa).
const ALCANCE_CORPO = { "leg-jotun-grande-como-um-bloco": 1.5 };
export function alcanceDoAtaque(f, atk) {
  const txt = String(atk?.alcance || "");
  if (ehDistancia(atk)) return null;
  const extra = (f?.habilidades || []).reduce((n, h) => n + (ALCANCE_CORPO[h.catalogo] || 0), 0);
  const m = /(\d+(?:[.,]\d+)?)\s*m\b/.exec(txt.split("/")[0]);
  if (!extra || !m) return null;
  const v = Number(m[1].replace(",", ".")) + extra;
  const fmt = (x) => String(x).replace(".", ",");
  return { texto: `${fmt(v)} m (${fmt(v / 1.5)} q)`, fontes: (f.habilidades || []).filter((h) => ALCANCE_CORPO[h.catalogo]).map((h) => h.nome) };
}
export function expressaoDoDano(f, atk, { critico = false } = {}) {
  if (!dadosValidos(atk?.dano)) return null;
  const base = danoDaArma(f, atk);
  const dados = critico ? dobrarDados(base) : base;
  const mod = atk.somaAtributo === false ? 0 : valorDoAtributo(f, atributoDoAtaqueComMotivo(f, atk, { dano: true }).atributo);
  return comMod(dados, mod);
}
// 09/12: parcelas do dano para o resumo no chat. `partes` na ordem em que
// a expressão foi montada ([{ rotulo, expr }]); cada grupo de dados da
// rolagem é atribuído à parte de onde veio, números fixos somam direto.
// Devolve null se as contas não fecharem com o total (expressão diferente).
export function parcelasDoDano(partes, r) {
  if (!r || !Array.isArray(r.grupos)) return null;
  let gi = 0;
  const lista = [];
  for (const p of partes || []) {
    const termos = String(p.expr || "").replace(/\s+/g, "").match(/[+-]?[^+-]+/g) || [];
    let valor = 0;
    for (const t of termos) {
      const sinal = t.startsWith("-") ? -1 : 1;
      const corpo = t.replace(/^[+-]/, "");
      if (/^\d+$/.test(corpo)) { valor += sinal * Number(corpo); continue; }
      const g = r.grupos[gi++];
      if (!g) return null;
      valor += sinal * g.subtotal;
    }
    const soFixo = termos.every((t) => /^[+-]?\d+$/.test(t));
    if (!termos.length || (soFixo && valor === 0)) continue;
    const ja = lista.find((x) => x.rotulo === p.rotulo);
    if (ja) { ja.valor += valor; ja.vezes += 1; } else lista.push({ rotulo: p.rotulo, valor, vezes: 1 });
  }
  if (gi !== r.grupos.length || lista.reduce((a, x) => a + x.valor, 0) !== r.total) return null;
  return lista;
}
// 11/12: decomposição da rolagem para mostrar como se chegou no total:
// cada parte ([{ rotulo, expr, semExpr }]) com os dados que saíram nela e os
// números fixos. Devolve null se as contas não fecharem com o total.
export function detalheDaRolagem(partes, r) {
  if (!r || !Array.isArray(r.grupos)) return null;
  let gi = 0;
  const lista = [];
  for (const p of partes || []) {
    const termos = String(p.expr ?? "").replace(/\s+/g, "").match(/[+-]?[^+-]+/g) || [];
    let valor = 0, fixo = 0;
    const dados = [];
    for (const t of termos) {
      const sinal = t.startsWith("-") ? -1 : 1;
      const corpo = t.replace(/^[+-]/, "");
      if (/^\d+$/.test(corpo)) { valor += sinal * Number(corpo); fixo += sinal * Number(corpo); continue; }
      const g = r.grupos[gi++];
      if (!g) return null;
      valor += sinal * g.subtotal;
      dados.push({ sinal, texto: g.texto.replace(/^-/, ""), faces: g.faces, mantidos: g.mantidos, subtotal: g.subtotal });
    }
    // 11/12: somas de valor 0 também aparecem ("FOR 0"), para ver a conta toda.
    if (!termos.length) continue;
    lista.push({ rotulo: String(p.rotulo || ""), expr: String(p.expr ?? "").replace(/\s+/g, ""), semExpr: !!p.semExpr, dados, fixo, valor });
  }
  if (gi !== r.grupos.length || lista.reduce((a, x) => a + x.valor, 0) !== r.total) return null;
  return lista;
}
// "d20: 14 (9 descartado) + DES 3 + proficiência 2 + Mestre Proficiente 2"
export function textoDoDetalhe(lista) {
  const facesDe = (g) => {
    const k = g.faces.filter((_, i) => g.mantidos.includes(i));
    const fora = g.faces.filter((_, i) => !g.mantidos.includes(i));
    return `${k.join("+") || "0"}${fora.length ? ` (${fora.join(", ")} descartado${fora.length > 1 ? "s" : ""})` : ""}`;
  };
  return (lista || []).map((x, i) => {
    const neg = x.valor < 0;
    const sep = i === 0 ? (neg ? "− " : "") : neg ? " − " : " + ";
    if (!x.dados.length) return `${sep}${x.rotulo ? `${x.rotulo} ` : ""}${Math.abs(x.valor)}`;
    const nome = [x.rotulo, x.semExpr ? "" : x.expr].filter(Boolean).join(" ");
    const faces = x.dados.map((g, j) => `${j ? (g.sinal < 0 ? " − " : " + ") : ""}${facesDe(g)}`).join("") + (x.fixo ? ` ${x.fixo < 0 ? "−" : "+"} ${Math.abs(x.fixo)}` : "");
    const somou = x.fixo || x.dados.length > 1 || x.dados.some((g) => g.mantidos.length > 1);
    return `${sep}${nome ? `${nome}: ` : ""}${faces}${somou ? ` = ${Math.abs(x.valor)}` : ""}`;
  }).join("");
}
// Partes do acerto de um ataque: d20, atributo, proficiência e habilidades.
export function partesDoAcerto(f, atk, vantagem = "") {
  const d = vantagem === "vantagem" ? "2d20kh1" : vantagem === "desvantagem" ? "2d20kl1" : "1d20";
  const id = atributoDoAtaque(f, atk);
  const prof = atk?.proficiente ? bonusDeProficiencia(nivelDaFicha(f)) : 0;
  return [{ rotulo: vantagem ? `d20 (${vantagem})` : "d20", expr: d, semExpr: true },
    { rotulo: ATRIBUTOS.find((x) => x.id === id)?.sigla || String(id).toUpperCase(), expr: String(valorDoAtributo(f, id)) },
    { rotulo: "proficiência", expr: String(prof) },
    ...fontesDeAcerto(f, atk).map((x) => ({ rotulo: x.nome, expr: String(x.valor) }))];
}
// Partes de um teste: d20, atributo e perícia (ou bônus) e dados extras.
export function partesDoTeste(f, { atributo, pericia = null, vantagem = "", bonus = null, dadosExtras = [] } = {}) {
  const d = vantagem === "vantagem" ? "2d20kh1" : vantagem === "desvantagem" ? "2d20kl1" : "1d20";
  const id = atributoDeEfeito(f, "atributoTestes") || atributo;
  return [{ rotulo: vantagem ? `d20 (${vantagem})` : "d20", expr: d, semExpr: true },
    { rotulo: ATRIBUTOS.find((x) => x.id === id)?.sigla || String(id).toUpperCase(), expr: String(valorDoAtributo(f, id)) },
    bonus != null ? { rotulo: "bônus", expr: String(bonus) } : pericia ? { rotulo: pericia, expr: String(bonusDaPericia(f, pericia)) } : null,
    ...dadosExtras.map((x) => ({ rotulo: "extra", expr: x }))].filter(Boolean);
}
export function textoDasParcelas(lista) {
  return (lista || []).map((x, i) => `${i === 0 ? (x.valor < 0 ? "−" : "") : x.valor < 0 ? "− " : "+ "}${Math.abs(x.valor)} ${x.rotulo}${x.vezes > 1 ? ` ×${x.vezes}` : ""}`).join(" ");
}
// 09/12: prévia das parcelas antes de rolar ("8d6 + 2d6 mod. +1 PE ×2 + 3 INT").
// Partes de mesmo rótulo se juntam (dados iguais somam a quantidade); a
// primeira parte ("dados"/"arma") vai sem rótulo.
export function previaDasParcelas(partes) {
  const grupos = [];
  for (const p of partes || []) {
    const expr = String(p.expr || "").replace(/\s+/g, "");
    if (!expr || valorFixo(expr) === 0) continue;
    const g = grupos.find((x) => x.rotulo === p.rotulo);
    if (g) { g.exprs.push(expr); g.vezes += 1; } else grupos.push({ rotulo: p.rotulo, exprs: [expr], vezes: 1 });
  }
  const juntar = (exprs) => {
    const m = exprs.map((e) => /^(\d*)d(\d+)$/i.exec(e));
    if (m.every((x) => x && x[2] === m[0][2])) return `${m.reduce((a, x) => a + (x[1] === "" ? 1 : Number(x[1])), 0)}d${m[0][2]}`;
    const fixo = exprs.every((e) => valorFixo(e) != null) ? exprs.reduce((a, e) => a + valorFixo(e), 0) : null;
    return fixo != null ? String(fixo) : exprs.join("+");
  };
  return grupos.map((g, i) => {
    let e = juntar(g.exprs);
    const neg = /^-\d+$/.test(e);
    if (neg) e = e.slice(1);
    const rot = i === 0 && /^(dados|arma)$/.test(g.rotulo) ? "" : ` ${g.rotulo}${g.vezes > 1 ? ` ×${g.vezes}` : ""}`;
    return `${i === 0 ? (neg ? "−" : "") : neg ? "− " : "+ "}${e}${rot}`;
  }).join(" ");
}
// 09/12: média e máximo de uma lista de partes (só NdX e números; senão null).
export function mediaEMaximo(partes) {
  let media = 0;
  let maximo = 0;
  for (const p of partes || []) {
    const termos = String(p.expr || "").replace(/\s+/g, "").match(/[+-]?[^+-]+/g) || [];
    for (const t of termos) {
      const sinal = t.startsWith("-") ? -1 : 1;
      const corpo = t.replace(/^[+-]/, "");
      const m = /^(\d*)d(\d+)$/i.exec(corpo);
      if (/^\d+$/.test(corpo)) { media += sinal * Number(corpo); maximo += sinal * Number(corpo); }
      else if (m) { const n = m[1] === "" ? 1 : Number(m[1]); const l = Number(m[2]); media += sinal * n * (l + 1) / 2; maximo += sinal * (sinal > 0 ? n * l : n); }
      else return null;
    }
  }
  return { media, maximo };
}
const numeroCurto = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));
// "média 35, máx. 60" (e "crítico: média 70" quando passar as partes do crítico).
export function textoDaMedia(partes, partesDoCritico = null) {
  const e = mediaEMaximo(partes);
  if (!e) return "";
  const c = partesDoCritico ? mediaEMaximo(partesDoCritico) : null;
  return `média ${numeroCurto(e.media)}, máx. ${numeroCurto(e.maximo)}${c ? ` · crítico: média ${numeroCurto(c.media)}, máx. ${numeroCurto(c.maximo)}` : ""}`;
}
// Partes do dano do ataque, na mesma ordem de expressaoDoDano + extras.
export function partesDoDano(f, atk, extras = [], { critico = false } = {}) {
  if (!dadosValidos(atk?.dano)) return [];
  const base = danoDaArma(f, atk);
  const subiu = fontesDeCategoria(f, atk);
  const dobra = (e) => (critico ? dobrarDados(e) : e);
  const partes = Array.isArray(atk.partesDano) && atk.partesDano.length
    ? atk.partesDano.map((p) => ({ rotulo: p.rotulo, expr: dobra(String(p.expr).replace(/\s+/g, "")) }))
    : [{ rotulo: atk?.arma ? (subiu.length ? `arma (${subiu.join(", ")})` : "arma") : "dados", expr: dobra(base) }];
  if (atk.somaAtributo !== false) {
    const id = atributoDoAtaqueComMotivo(f, atk, { dano: true }).atributo;
    const v = valorDoAtributo(f, id);
    partes.push({ rotulo: ATRIBUTOS.find((x) => x.id === id)?.sigla || String(id).toUpperCase(), expr: String(v) });
  }
  for (const x of extras) partes.push({ rotulo: String(x.rotulo || "extra").replace(/\s*\(.*\)\s*$/, ""), expr: critico ? dobrarDados(x.dados) : x.dados });
  return partes;
}
// Resultado do ataque pelo d20 natural (null se não for 1 nem 20).
export function resultadoNatural(natural) {
  return natural === 20 ? "critico" : natural === 1 ? "erro" : null;
}

// modIds pode repetir o mesmo id (modificação aplicada mais de uma vez).
// Modificação de catarse (PC) não conta no limite de PE.
// Nome curto da modificação no resumo: "+2 PE" vira "mod. +2 PE".
const rotuloDaMod = (m) => (/^\+?\d+\s*PE$/i.test(String(m?.nome || "").trim()) ? `mod. ${m.nome}` : m?.nome || "mod.");
function modsEscolhidas(hab, modIds = []) {
  const porId = new Map((hab?.modificacoes || []).map((m) => [m.id, m]));
  return modIds.map((id) => porId.get(id)).filter(Boolean);
}
export function custoTotal(hab, modIds = []) {
  const mods = modsEscolhidas(hab, modIds);
  const extra = mods.reduce((a, m) => a + (m.catarse ? 0 : Number(m.custo) || 0), 0);
  const catarse = mods.reduce((a, m) => a + (Number(m.catarse) || 0), 0);
  const base = Math.max(0, Number(hab?.custo) || 0);
  return { base, extra, total: base + extra, catarse };
}
// Por que não dá pra usar (null = dá).
export function motivoParaNaoUsar(f, hab, modIds = []) {
  const c = custoTotal(hab, modIds);
  const limite = bonusDeProficiencia(nivelDaFicha(f));
  if (c.extra > limite) return `Modificações passam do limite (${c.extra} PE; máximo ${limite}).`;
  if (peAtual(f) < c.total) return `PE insuficiente (${peAtual(f)} de ${c.total}).`;
  if (c.catarse > (f?.catarse ?? 0)) return `Catarse insuficiente (${f?.catarse ?? 0} de ${c.catarse}).`;
  return null;
}
// Ataque com as modificações escolhidas: a última que troca o dano
// (danoBase) vale, as que somam dados entram no fim.
export function ataqueComMods(hab, modIds = []) {
  if (!hab?.ataque) return null;
  const mods = modsEscolhidas(hab, modIds);
  const troca = [...mods].reverse().find((m) => m.danoBase);
  const extras = mods.filter((m) => m.dano).map((m) => m.dano);
  const base = troca ? troca.danoBase : hab.ataque.dano;
  const dano = [base, ...extras].filter(Boolean).join("+");
  // 09/12: de onde vem cada pedaço do dano, pro resumo de parcelas no chat.
  const partesDano = troca || extras.length ? [{ rotulo: troca ? `dados (${rotuloDaMod(troca)})` : "dados", expr: base }, ...mods.filter((m) => m.dano).map((m) => ({ rotulo: rotuloDaMod(m), expr: m.dano }))].filter((p) => p.expr) : null;
  return { ...hab.ataque, dano, ...(partesDano ? { partesDano } : {}), ...(troca?.tipoDano ? { tipoDano: troca.tipoDano } : {}), ...(troca && "somaAtributo" in troca ? { somaAtributo: troca.somaAtributo } : {}) };
}
// ---- Dados que crescem com o nível (10/12) ---------------------------
// Ataque Poderoso (Combatente, p. 131) e Ataque Especializado (p. 139).
export function ataquePoderoso(nivel) {
  const n = limitar(nivel, NIVEL_MIN, NIVEL_MAX);
  return { ampliar: n >= 12 ? 10 : n >= 6 ? 12 : 15, dado: n >= 9 ? "d10" : n >= 3 ? "d8" : "d6" };
}
export function dadoEspecializado(nivel) {
  const n = limitar(nivel, NIVEL_MIN, NIVEL_MAX);
  return n >= 12 ? "1d12" : n >= 8 ? "1d10" : n >= 4 ? "1d8" : "1d6";
}
// Troca {esp}, {prof}, {dv}, {con}, {nivel} e {chave} pelos valores da ficha.
export function resolverDados(f, texto) {
  const nivel = nivelDaFicha(f);
  const valores = {
    esp: dadoEspecializado(nivel), prof: String(bonusDeProficiencia(nivel)), dv: String(dadoDeVida(f)).replace(/^1?d/, "d"),
    con: String(valorDoAtributo(f, "con")), nivel: String(nivel), chave: String(valorDoAtributo(f, f?.atributoConjuracao || "int")),
  };
  return String(texto || "").replace(/\{(\w+)\}/g, (x, k) => valores[k] ?? x).replace(/\+-/g, "-").replace(/\+0(?![\dd])/g, "");
}
// Total de uma expressão sem dados ("3+2") ou null.
export function valorFixo(expr) {
  const e = String(expr || "").replace(/\s+/g, "");
  if (!/^[+-]?\d+([+-]\d+)*$/.test(e)) return null;
  return e.match(/[+-]?\d+/g).reduce((a, n) => a + Number(n), 0);
}
const temHabilidade = (f, auto) => (f?.habilidades || []).some((h) => h.auto === auto);
// Dados extras automáticos de classe num ataque já rolado.
// 11/12 (Pedro): o Ampliar do Ataque Poderoso olha só o d20 natural (o dado
// mantido, na vantagem), não o total com os bônus.
export function extrasDoAtaque(f, { arma = false, vantagem = "", natural = 0, atk = null } = {}) {
  const extras = [];
  if (arma && temHabilidade(f, "ataquePoderoso")) {
    const p = ataquePoderoso(nivelDaFicha(f));
    const n = temHabilidade(f, "golpeMaisPoderoso") ? 2 : 1;
    if ((Number(natural) || 0) >= p.ampliar) extras.push({ dados: `${n}${p.dado}`, rotulo: `Ataque Poderoso (d20 ${natural}, Ampliar ${p.ampliar}+)` });
  }
  if (vantagem === "vantagem" && temHabilidade(f, "ataqueEspecializado")) extras.push({ dados: dadoEspecializado(nivelDaFicha(f)), rotulo: "Ataque Especializado (1×/turno)" });
  // Legados, trilhas, classes e bênçãos (dod/efeitos.js): fixos e situacionais ligados.
  const ctx = { ...ctxDosEfeitos(f), atributo: atk ? atributoDoAtaque(f, atk) : null };
  for (const e of efeitosDaFicha(f)) {
    if (!e.ativo) continue;
    const v = e.danoAtaque || (arma ? e.danoArma : null);
    const d = typeof v === "function" ? v(ctx) : v || danoCondicional(e, atk, ctx);
    if (d) extras.push({ dados: String(d), rotulo: `${e.nome}${e.rotulo ? ` (${e.rotulo})` : ""}` });
  }
  return extras;
}
// Camada que a ficha alcança: campo "Camada máxima" ou, no Ocultista, o nível.
export function camadaDaFicha(f) {
  if (f?.camadaMaxima) return f.camadaMaxima;
  if (f?.classe === "ocultista") { const n = nivelDaFicha(f); return n >= 9 ? "Profunda" : n >= 5 ? "Rasa" : "Superficial"; }
  return "";
}
// Modificações de camada que valem sozinhas (truques ofensivos): só a mais funda.
export function modsAutomaticas(f, hab) {
  const camada = camadaDaFicha(f);
  const alvo = camada === "Profunda" ? "Profunda" : camada === "Rasa" ? "Rasa" : null;
  if (!alvo) return [];
  const m = (hab?.modificacoes || []).find((x) => x.camada === alvo);
  return m ? [m.id] : [];
}

// Rolagem sem ataque (cura, dano automático, cargas): expressão e quantas vezes.
export function rolagemComMods(f, hab, modIds = []) {
  const r = hab?.rolagem;
  if (!r) return null;
  const mods = modsEscolhidas(hab, modIds);
  const bonus = bonusDeBencao(f, hab);
  let dados = resolverDados(f, [r.dados, ...mods.filter((m) => m.dano).map((m) => m.dano), ...bonus.map((b) => b.dados)].join("+"));
  if (r.somaAtributo) {
    const v = valorDoAtributo(f, f?.atributoConjuracao || "int");
    if (v) dados += v > 0 ? `+${v}` : `${v}`;
  }
  const vezes = (r.vezes || 1) + mods.reduce((a, m) => a + (Number(m.dardos) || 0), 0);
  const rotulo = [r.rotulo || "", ...bonus.map((b) => `+${b.dados} ${b.nome}`)].filter(Boolean).join(" · ");
  const comDano = mods.filter((m) => m.dano);
  let partes = null;
  if (comDano.length || bonus.length) {
    partes = [{ rotulo: "dados", expr: resolverDados(f, r.dados) }, ...comDano.map((m) => ({ rotulo: rotuloDaMod(m), expr: resolverDados(f, m.dano) })), ...bonus.map((b) => ({ rotulo: b.nome, expr: resolverDados(f, b.dados) }))];
    if (r.somaAtributo) { const id = f?.atributoConjuracao || "int"; const v = valorDoAtributo(f, id); if (v) partes.push({ rotulo: ATRIBUTOS.find((x) => x.id === id)?.sigla || id.toUpperCase(), expr: String(v) }); }
  }
  return { expressao: dados, vezes, rotulo, ...(partes ? { partes } : {}) };
}
// Bênçãos que mudam a rolagem de uma habilidade da ficha (valem enquanto a
// bênção estiver marcada no cabeçalho, venha a magia sozinha ou à mão).
export function bonusDeBencao(f, hab) {
  const tem = (deusa, b) => f?.deusa === deusa && Array.isArray(f?.bencaos) && f.bencaos.includes(b);
  const out = [];
  // Abraço d'A Vida (A Vida, p. 214): Curar Ferimentos cura +1d8.
  if ((hab?.catalogo === "curar-ferimentos" || hab?.nome === "Curar Ferimentos") && tem("A Vida", "Abraço d'A Vida")) out.push({ dados: "1d8", nome: "Abraço d'A Vida" });
  // 11/12: talentos que aumentam a rolagem de outra habilidade da ficha.
  const habs = Array.isArray(f?.habilidades) ? f.habilidades : [];
  const temHab = (id, nome) => habs.some((h) => h.catalogo === id || String(h.nome || "").trim().toLowerCase() === nome.toLowerCase());
  if (hab?.catalogo === "tri-malandro-atacante-malicioso" || hab?.nome === "Atacante Malicioso") {
    [["tri-malandro-malandro-do-bom", "Malandro do Bom"], ["tri-malandro-malicia-aumentando", "Malícia Aumentando"]]
      .forEach(([id, nome]) => { if (temHab(id, nome)) out.push({ dados: "1d6", nome }); });
  }
  if (hab?.tipo === "magia" && /\bCURA\b/i.test(String(hab.descritores || "")) && /cura/i.test(String(hab.rolagem?.rotulo || "")) && temHab("tri-devoto-suporte-clerical", "Suporte Clerical"))
    out.push({ dados: "1d6", nome: "Suporte Clerical" });
  return out;
}
// Modificações "Ampliar n+" ativas para um resultado de ataque. 12/12 (Pedro):
// todo Ampliar olha só o d20 natural (o dado mantido na vantagem), não o total.
export function ampliacoesAtivas(hab, natural, modIds = []) {
  const escolhidas = new Set(modIds);
  const d20 = Number(natural) || 0;
  return (hab?.modificacoes || []).filter((m) => m.ampliar && d20 >= m.ampliar && (!m.catarse || escolhidas.has(m.id)));
}
export function textoDoUso(hab, modIds = []) {
  const c = custoTotal(hab, modIds);
  const vezes = {};
  modsEscolhidas(hab, modIds).forEach((m) => { vezes[m.id] = (vezes[m.id] || 0) + 1; });
  const mods = (hab?.modificacoes || []).filter((m) => vezes[m.id]).map((m) => `${m.nome}${m.tipo && !m.nome.includes(m.tipo) ? ` [${m.tipo}]` : ""}${vezes[m.id] > 1 ? ` ×${vezes[m.id]}` : ""}`);
  const camada = hab?.tipo === "magia" && hab.camada ? ` (${hab.camada})` : "";
  return `usa ${hab?.nome || "habilidade"}${camada} — ${c.total} PE${c.catarse ? ` + ${c.catarse} catarse` : ""}${mods.length ? ` · ${mods.join(", ")}` : ""}${hab?.efeito ? `: ${hab.efeito}` : ""}`;
}

// 22/12 (Pedro): descrição da habilidade que vai para o chat quando a área
// dela é posta na Mesa (com as modificações marcadas no cartão).
export function textoDaHabilidadeNoChat(hab, modIds = []) {
  if (!hab) return "";
  const c = custoTotal(hab, modIds);
  const tipo = hab.tipo === "magia" ? `Magia${hab.camada ? ` · ${hab.camada}` : ""}` : "Habilidade";
  const linhas = [`**${hab.nome || "Habilidade"}** (${tipo} · ${c.total} PE${c.catarse ? ` + ${c.catarse} catarse` : ""})`];
  const campos = [["Alcance", hab.alcance], ["Alvo", hab.alvo], ["Duração", hab.duracao], ["Ataque", hab.ataqueTexto], ["Acerto", hab.acerto], ["Erro", hab.erro], ["Efeito", hab.efeito], ["Especial", hab.especial]];
  for (const [rot, v] of campos) if (v) linhas.push(`${rot}: ${v}`);
  const vezes = {};
  modsEscolhidas(hab, modIds).forEach((m) => { vezes[m.id] = (vezes[m.id] || 0) + 1; });
  const mods = (hab.modificacoes || []).filter((m) => vezes[m.id]);
  if (mods.length) linhas.push(`Modificações: ${mods.map((m) => `${m.efeito || m.nome}${vezes[m.id] > 1 ? ` (×${vezes[m.id]})` : ""}`).join(" · ")}`);
  return linhas.join("\n").slice(0, 1900);
}
