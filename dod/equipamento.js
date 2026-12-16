// Equipamento inicial (Livro Básico: classes p. 132, 140, 148; antecedentes
// p. 122–128): o que vai para o Inventário com "Pôr no inventário".
// Cada linha da classe é um item fixo ou uma escolha (a)/(b).
import { ARMAS, ARMADURAS, OUTROS_ITENS } from "./compendio.js";
import { antecedentePorNome } from "./antecedentes.js";
import { armasAutomaticas, TIPOS_DE_DANO, equipamentoAutomatico, valorDoAtributo, bonusDeProficiencia, nivelDaFicha } from "./skyfall.js";

export const EQUIPAMENTO_DA_CLASSE = {
  combatente: { pagina: 132, dinheiro: "3d6+10", linhas: [
    [["Cota de malha"], ["Armadura de couro batido", "Arco longo", "Aljava com flechas"]],
    [["Arma marcial (à escolha)", "Escudo leve"], ["Arma marcial (à escolha)", "Arma marcial (à escolha)"]],
    [["Besta leve", "Bolsa com virotes"], ["Machadinha", "Machadinha"]],
  ] },
  especialista: { pagina: 140, dinheiro: "3d6+10", linhas: [
    [["Armadura de couro", "Adaga", "Adaga"]],
    [["Arma simples (à escolha)", "Arma simples (à escolha)", "Arma simples (à escolha)", "Arma simples (à escolha)"]],
  ] },
  ocultista: { pagina: 148, dinheiro: "3d6+15", linhas: [
    [["Arma simples (à escolha)"]],
    [["Bolsa de componentes mágicos"]],
  ] },
};

const DO_COMPENDIO = new Map([...ARMAS.flatMap((g) => g.itens), ...ARMADURAS.itens].map((x) => [x.nome.toLowerCase(), x]));
const ARMA_DO_COMPENDIO = new Map(ARMAS.flatMap((g) => g.itens.map((x) => [x.nome.toLowerCase(), { ...x, grupo: g.grupo }])));
const NAO_E_ESCOLHA = new Set(["Ataque desarmado", "Escudo leve", "Escudo pesado"]);
const preco = (x) => Number(/\d+/.exec(x.preco || "")?.[0] || 0);

// Itens "à escolha" do equipamento inicial: de que listas do compêndio sai a
// escolha. null = item comum.
export function escolhaDoItem(nome) {
  const n = String(nome || "");
  if (/^Escudo leve ou pesado/i.test(n)) return { tipo: "escudo", opcoes: [{ grupo: "Escudos", itens: ARMADURAS.itens.filter((x) => x.tipo === "Escudo").map((x) => x.nome) }] };
  const simples = /^Arma simples/i.test(n);
  const marcial = /marcial/i.test(n);
  if (!simples && !marcial) return null;
  if (/para vender/i.test(n)) return null;
  const teto = /até T\$ ?(\d+)/i.exec(n);
  const grupos = [simples && "Armas simples", marcial && "Armas marciais"].filter(Boolean);
  return { tipo: "arma", opcoes: grupos.map((g) => ({ grupo: g, itens: ARMAS.find((x) => x.grupo === g).itens
    .filter((x) => !NAO_E_ESCOLHA.has(x.nome) && (!teto || preco(x) <= Number(teto[1]))).map((x) => x.nome) })) };
}

export function rotuloDaOpcao(nome) {
  const a = ARMA_DO_COMPENDIO.get(nome.toLowerCase());
  if (a) return `${a.nome} — ${a.dano}${a.preco && a.preco !== "—" ? ` · ${a.preco}` : ""}`;
  const c = ARMADURAS.itens.find((x) => x.nome === nome);
  return c ? `${c.nome} — RD +${c.reducao} · ${c.preco}` : nome;
}

// Ataque da Face a partir de uma arma do compêndio.
export function ataqueDaArma(f, nome, novoId) {
  const a = ARMA_DO_COMPENDIO.get(String(nome).toLowerCase());
  if (!a || NAO_E_ESCOLHA.has(a.nome)) return null;
  const desc = a.descritores || "";
  const distancia = /Disparável/i.test(desc);
  const prof = a.grupo === "Armas simples" || (a.grupo === "Armas marciais" && f?.classe === "combatente")
    || armasAutomaticas(f).some((x) => x.nome.toLowerCase() === a.nome.toLowerCase());
  return { id: novoId("atk"), nome: a.nome, atributo: distancia ? "des" : "for", proficiente: prof, dano: String(a.dano).split("/")[0],
    tipoDano: TIPOS_DE_DANO.find((t) => desc.includes(t)) || "", alcance: !a.alcance || a.alcance === "—" ? "1,5 m" : /Arremessável/i.test(desc) ? `1,5 m / ${a.alcance}` : a.alcance, descritores: desc, inicial: true };
}

// Pacote de equipamento de uma fonte da ficha ("classe" ou "antecedente").
export function pacoteInicial(f, fonte) {
  if (fonte === "classe") {
    const e = EQUIPAMENTO_DA_CLASSE[f?.classe];
    return e ? { fonte, nome: f.classe, rotulo: `Classe (${f.classe[0].toUpperCase()}${f.classe.slice(1)})`, ...e } : null;
  }
  const a = antecedentePorNome(f?.antecedente);
  return a ? { fonte, nome: a.nome, rotulo: `Antecedente (${a.nome})`, pagina: a.pagina, dinheiro: a.dinheiro, linhas: a.itens.map((n) => [[n]]), devedor: a.nome === "Devedor" } : null;
}

// Linhas do Inventário (agrupando repetidos em Qtd; volume e descritores
// vêm do compêndio quando o item está nele).
// Nomes do pacote na ordem, com a opção (a)/(b) escolhida.
export function nomesDoPacote(pacote, escolhas) {
  return pacote.linhas.flatMap((op, i) => op[Math.min(escolhas?.[i] || 0, op.length - 1)]);
}
// trocas: { índice em nomesDoPacote: nome escolhido no compêndio }.
export function itensDoPacote(pacote, escolhas, novoId, trocas = {}) {
  const nomes = nomesDoPacote(pacote, escolhas).map((n, k) => trocas[k] || n);
  const cont = new Map();
  nomes.forEach((n) => cont.set(n, (cont.get(n) || 0) + 1));
  return [...cont].map(([nome, qtd]) => {
    const c = DO_COMPENDIO.get(nome.toLowerCase());
    return { id: novoId("item"), nome, qtd: String(qtd), vol: c && c.volume !== "—" ? String(c.volume) : "", frag: "", descritores: c && c.descritores !== "—" ? c.descritores : "", inicial: pacote.fonte };
  });
}

// Aplica na ficha: itens no fim do Equipamento, trocados somados em T$ e a
// marca de que esse pacote já foi posto.
export function porPacoteNaFicha(f, pacote, escolhas, total, novoId, trocas = {}) {
  const itens = itensDoPacote(pacote, escolhas, novoId, trocas);
  // Armas do pacote viram ataques na Face (uma vez cada; não repete as que já tem).
  const jaTem = new Set((Array.isArray(f.ataques) ? f.ataques : []).map((a) => String(a.nome).toLowerCase()));
  const ataques = itens.map((x) => (jaTem.has(x.nome.toLowerCase()) ? null : ataqueDaArma(f, x.nome, novoId))).filter(Boolean);
  // Armadura e escudo do pacote vão para os campos da ficha, se vazios.
  const extra = {};
  for (const x of itens) {
    const c = ARMADURAS.itens.find((y) => y.nome.toLowerCase() === x.nome.toLowerCase());
    if (!c) continue;
    if (c.tipo === "Escudo" && !f.escudo && !extra.escudo) Object.assign(extra, { escudo: c.nome, escudoBonus: String(c.reducao) });
    if (c.tipo !== "Escudo" && !f.armadura && !extra.armadura) Object.assign(extra, { armadura: c.nome, armaduraRd: String(c.reducao), ...(c.descritores !== "—" ? { armaduraDescritores: c.descritores } : {}) });
  }
  // 11/12: armas do pacote e a armadura/escudo postos nos campos já vêm equipados.
  for (const x of itens) {
    const n = x.nome.toLowerCase();
    if ((ARMA_DO_COMPENDIO.has(n) && !NAO_E_ESCOLHA.has(ARMA_DO_COMPENDIO.get(n).nome)) || n === String(extra.armadura || "").toLowerCase() || n === String(extra.escudo || "").toLowerCase()) x.estado = "equipado";
  }
  if (pacote.devedor && total != null) itens.push({ id: novoId("item"), nome: `Dívida: T$ ${total * 10}`, qtd: "1", vol: "", frag: "", descritores: "", inicial: pacote.fonte });
  const moedas = { ...(f.moedas || {}) };
  if (total != null) moedas.t = String((Number(moedas.t) || 0) + total);
  return {
    ...extra,
    ...(ataques.length ? { ataques: [...(Array.isArray(f.ataques) ? f.ataques : []), ...ataques] } : {}),
    itens: [...(Array.isArray(f.itens) ? f.itens : []), ...itens],
    moedas,
    equipamentoInicial: { ...(f.equipamentoInicial || {}), [pacote.fonte]: pacote.nome },
  };
}

// ---- 16/12: pôr um item do compêndio no Equipamento -------------------
// Catálogo agrupado (armas por tipo, armaduras leves/pesadas, escudos) para
// um menu só; cada opção mostra o resumo (dano, RD, volume, preço).
const semTraco = (v) => (v == null || v === "—" ? "" : String(v));
export const CATALOGO_DE_ITENS = [
  ...ARMAS.map((g) => ({ grupo: g.grupo, itens: g.itens.filter((x) => x.nome !== "Ataque desarmado" && !/^Escudo/.test(x.nome)).map((x) => ({ nome: x.nome, resumo: [x.dano, semTraco(x.volume) && `vol ${x.volume}`, semTraco(x.preco)].filter(Boolean).join(" · ") })) })),
  ...[["Armaduras leves", "Leve"], ["Armaduras pesadas", "Pesada"], ["Escudos", "Escudo"]].map(([grupo, tipo]) => ({ grupo, itens: ARMADURAS.itens.filter((x) => x.tipo === tipo).map((x) => ({ nome: x.nome, resumo: [`RD ${x.reducao}`, `vol ${x.volume}`, semTraco(x.preco)].filter(Boolean).join(" · ") })) })),
  ...OUTROS_ITENS.map((g) => ({ grupo: g.grupo, itens: g.itens.map((x) => ({ nome: x.nome, resumo: [`vol ${x.volume}`, x.preco].join(" · ") })) })),
];
const OUTRO_DO_COMPENDIO = new Map(OUTROS_ITENS.flatMap((g) => g.itens.map((x) => [x.nome.toLowerCase(), { ...x, pagina: g.pagina }])));
export function linhaDoCompendio(nome, novoId) {
  const o = OUTRO_DO_COMPENDIO.get(String(nome || "").toLowerCase());
  if (o) return { id: novoId("item"), nome: o.nome, qtd: "1", vol: String(o.volume), frag: "", descritores: o.efeito ? `${o.efeito} (p. ${o.pagina})` : "", estado: "carregado" };
  const c = DO_COMPENDIO.get(String(nome || "").toLowerCase());
  return { id: novoId("item"), nome: c?.nome || nome, qtd: "1", vol: c && semTraco(c.volume) ? String(c.volume) : "", frag: "", descritores: c ? semTraco(c.descritores) : "", estado: "carregado" };
}
// Já tem a linha? Soma 1 na quantidade; senão, nova linha no fim.
export function porItemDoCompendio(f, nome, novoId) {
  const itens = Array.isArray(f?.itens) ? f.itens : [];
  const n = String(nome).trim().toLowerCase();
  const i = itens.findIndex((x) => String(x.nome || "").trim().toLowerCase() === n);
  if (i >= 0) return { itens: itens.map((x, j) => (j === i ? { ...x, qtd: String(qtdDe(x) + 1) } : x)) };
  return { itens: [...itens, linhaDoCompendio(nome, novoId)] };
}

// ---- 11/12: itens equipados, carregados ou guardados -------------------
// item.estado: "equipado" | "carregado" (padrão) | "guardado". Guardado não
// conta no Volume; só o equipado conta na armadura, na redução e nos ataques.
export const ESTADOS_DO_ITEM = [["equipado", "Equipado"], ["carregado", "Carregado"], ["guardado", "Guardado"]];
export const estadoDoItem = (x) => (x?.estado === "equipado" || x?.estado === "guardado" ? x.estado : "carregado");
const numero = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const qtdDe = (x) => { const q = numero(x?.qtd); return String(x?.qtd ?? "").trim() === "" ? 1 : Math.max(0, q); };
export function volumeDosItens(f) {
  const out = { equipado: 0, carregado: 0, guardado: 0 };
  for (const x of Array.isArray(f?.itens) ? f.itens : []) out[estadoDoItem(x)] += qtdDe(x) * numero(x.vol);
  const r = (n) => Math.round(n * 100) / 100;
  return { equipado: r(out.equipado), carregado: r(out.carregado), guardado: r(out.guardado), total: r(out.equipado + out.carregado) };
}
const equipados = (f) => (Array.isArray(f?.itens) ? f.itens : []).filter((x) => estadoDoItem(x) === "equipado");
export const itemDoCompendio = (nome) => DO_COMPENDIO.get(String(nome || "").trim().toLowerCase()) || null;
const armaduraDoCompendio = (nome) => ARMADURAS.itens.find((y) => y.nome.toLowerCase() === String(nome || "").trim().toLowerCase()) || null;
// Proficiente na armadura/escudo? (classe, habilidades, campos de texto da ficha)
export function proficienteNaArmadura(f, c) {
  const auto = equipamentoAutomatico(f);
  const txt = (l, k) => [...l.map((x) => x.nome), String(f?.[k] || "")].join(" ").toLowerCase();
  if (c.tipo === "Escudo") return /escudo/.test(txt(auto.escudos, "profEscudos"));
  const t = txt(auto.armaduras, "profArmaduras");
  return c.tipo === "Leve" ? /leve/.test(t) : /pesad/.test(t);
}
// Armadura e escudo equipados no Inventário (os do compêndio).
// { armadura: { nome, rd, tipo, descritores, proficiente } | null, escudo: ... }
export function armaduraEquipada(f) {
  const out = { armadura: null, escudo: null };
  for (const x of equipados(f)) {
    const c = armaduraDoCompendio(x.nome);
    if (!c) continue;
    const k = c.tipo === "Escudo" ? "escudo" : "armadura";
    if (out[k]) continue;
    out[k] = { nome: c.nome, rd: c.reducao, tipo: c.tipo, descritores: x.descritores || (c.descritores !== "—" ? c.descritores : ""), proficiente: proficienteNaArmadura(f, c) };
  }
  return out;
}
// Redução da armadura + escudo equipados (sem proficiência, não reduz).
export function reducaoDaArmadura(f) {
  const { armadura, escudo } = armaduraEquipada(f);
  return [armadura, escudo].reduce((s, a) => s + (a && a.proficiente ? a.rd : 0), 0);
}
// Ataque que é de um item do Inventário só aparece com o item equipado.
// Ataques sem item com o mesmo nome (desarmado, magia, criados à mão) ficam.
export function itemDoAtaque(f, a) {
  const n = String(a?.nome || "").trim().toLowerCase();
  return (Array.isArray(f?.itens) ? f.itens : []).find((x) => String(x.nome || "").trim().toLowerCase() === n) || null;
}
export function ataquesEquipados(f) {
  const l = Array.isArray(f?.ataques) ? f.ataques : [];
  return { ativos: l.filter((a) => { const x = itemDoAtaque(f, a); return !x || estadoDoItem(x) === "equipado"; }),
    guardados: l.filter((a) => { const x = itemDoAtaque(f, a); return x && estadoDoItem(x) !== "equipado"; }) };
}
// Mudar o estado de um item: equipar uma arma do compêndio sem ataque cria o ataque.
export function mudarEstadoDoItem(f, id, estado, novoId) {
  const itens = (Array.isArray(f?.itens) ? f.itens : []).map((x) => (x.id === id ? { ...x, estado } : x));
  const item = itens.find((x) => x.id === id);
  const patch = { itens };
  if (item && estado === "equipado" && !itemDoAtaqueExiste(f, item.nome)) {
    const atk = ataqueDaArma(f, item.nome, novoId);
    if (atk) patch.ataques = [...(Array.isArray(f.ataques) ? f.ataques : []), atk];
  }
  return patch;
}
const itemDoAtaqueExiste = (f, nome) => (Array.isArray(f?.ataques) ? f.ataques : []).some((a) => String(a.nome).trim().toLowerCase() === String(nome).trim().toLowerCase());

// ---- 11/12: limite de volume pela FOR (tabela 3-1, p. 219) --------------
// FOR −3: 10 · −2: 12 · −1: 14 · 0: 16 · +1: 19 · +2: 22 · +3: 25 · +4: 28 · +5: 31
// (2 por ponto abaixo de 0, 3 por ponto acima). O campo da ficha troca a
// base; habilidades somam por cima, como no deslocamento.
export function limitePorFor(v) { const n = Math.round(Number(v) || 0); return n <= 0 ? 16 + 2 * n : 16 + 3 * n; }
export function limiteDeVolume(f) {
  const nomes = new Set((f?.habilidades || []).map((h) => h.nome));
  const forca = valorDoAtributo(f, "for");
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  const tabela = limitePorFor(forca);
  const fontes = [];
  let attr = forca;
  let extra = 0;
  if (nomes.has("Transporte de Mercadorias")) {
    const k = valorDoAtributo(f, f?.atributoConjuracao || "int");
    if (k > attr) attr = k;
    extra += prof;
    fontes.push("Transporte de Mercadorias");
  }
  if (nomes.has("Caminho do Andarilho")) { attr += 3; fontes.push("Caminho do Andarilho"); }
  if (nomes.has("Grande como um Bloco")) { extra += 5; fontes.push("Grande como um Bloco"); }
  if (nomes.has("Espaço Extra")) { extra += prof; fontes.push("Espaço Extra"); }
  // Bolsão (engenhoca magitec): +20 no limite enquanto estiver com você (não guardado).
  const bolsoes = (Array.isArray(f?.itens) ? f.itens : []).filter((x) => /^bols[aã]o\b/i.test(String(x.nome || "").trim()) && estadoDoItem(x) !== "guardado")
    .reduce((n, x) => n + Math.max(1, Math.round(qtdDe(x))), 0);
  if (bolsoes) { extra += 20 * bolsoes; fontes.push(`Bolsão${bolsoes > 1 ? ` ×${bolsoes}` : ""}`); }
  const bonus = limitePorFor(attr) + extra - tabela;
  const manual = String(f?.volumeLimite ?? "").trim() !== "" && Number.isFinite(Number(f.volumeLimite)) ? Math.round(Number(f.volumeLimite)) : null;
  const base = manual ?? tabela;
  return { tabela, manual, base, bonus, total: base + bonus, fontes };
}

// Move o item `de` para a posição do item `para` (antes dele subindo, depois descendo).
export function moverNaLista(lista, de, para) {
  const i = lista.findIndex((x) => x.id === de);
  const j = lista.findIndex((x) => x.id === para);
  if (i < 0 || j < 0 || i === j) return lista;
  const nova = [...lista];
  const [x] = nova.splice(i, 1);
  nova.splice(j, 0, x);
  return nova;
}

// 13/12: mãos ocupadas pelo que está equipado no Inventário: armas do
// compêndio (coluna "mãos") e escudos contam 1 ou 2 cada (× quantidade).
// Itens que não são arma nem escudo (armaduras, ferramentas) não contam.
export function maosOcupadas(f) {
  const itens = [];
  let total = 0;
  for (const x of equipados(f)) {
    const n = String(x.nome || "").trim().toLowerCase();
    if (!n || n === "ataque desarmado") continue;
    const arma = ARMA_DO_COMPENDIO.get(n) || [...ARMA_DO_COMPENDIO.values()].find((a) => n.startsWith(`${a.nome.toLowerCase()} `));
    const escudo = !arma && ARMADURAS.itens.find((a) => a.tipo === "Escudo" && n.startsWith(a.nome.toLowerCase()));
    const maos = arma ? Number(arma.maos) || 1 : escudo ? 1 : 0;
    if (!maos) continue;
    const q = Math.max(1, Math.round(qtdDe(x)));
    total += maos * q;
    itens.push(`${x.nome}${q > 1 ? ` ×${q}` : ""}`);
  }
  return { total, itens };
}
