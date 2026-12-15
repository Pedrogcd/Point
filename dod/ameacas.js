// 15/12: Ameaças (monstros e NPCs do mestre) no padrão Skyfall, cap. 8
// (p. 440–448): hierarquia (Simples, Complexo, Chefão), arquétipo, tipo,
// tamanho, ND e XP. O livro não traz tabela de criação: a SUGESTÃO por ND
// (PV, redução, ataque, dano) é a média das fichas do capítulo 8, feita
// pelo app e sempre editável (decisão de Pedro, 15/12/2026).
// Textos das habilidades padrão: resumo nosso, não cópia do livro.
//
// Ficha: { id, nome, nd, hierarquia, arquetipos[], tipo, subtipo, tamanho,
//   desloc, pv, reducao, atributos{for..car}, protProf[], protecoes{},
//   resistencias, imunidades, vulnerabilidades, pericias, descricao, notas,
//   retrato, habilidades[], origem, recargas{tokenId:[habId]} }
// Habilidade: { id, cat: "P"|"A"|"B"|"R", nome, texto, recarga, padrao,
//   ataque?: { tipo, bonus, vs, alcance, alvo, dano, tipoDano, efeito } }
import { bonusDeProficiencia } from "./skyfall.js";

export const HIERARQUIAS = ["Simples", "Complexo", "Chefão"];
export const ARQUETIPOS = ["Atirador", "Bruto", "Cavalaria", "Coletivo", "Defensor", "Flanqueador", "Líder", "Sentinela"];
export const TIPOS = ["Celestial", "Constructo", "Dragão", "Elemental", "Feérico", "Fera", "Gigante", "Gosma", "Humanoide", "Ínfero", "Monstro", "Morto-vivo", "Planta"];
// Tabela 8-1: espaço (lado do token em quadrados) e alcance corpo a corpo.
export const TAMANHOS = [
  { id: "Minúsculo", lado: 1, alcance: "1,5 m (1 q)" },
  { id: "Pequeno", lado: 1, alcance: "1,5 m (1 q)" },
  { id: "Médio", lado: 1, alcance: "1,5 m (1 q)" },
  { id: "Grande", lado: 2, alcance: "3 m (2 q)" },
  { id: "Enorme", lado: 3, alcance: "4,5 m (3 q)" },
  { id: "Imenso", lado: 4, alcance: "6 m (4 q)" },
];
export const ATRIBUTOS = ["for", "des", "con", "int", "sab", "car"];
export const PROTECOES = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];
export const CATEGORIAS = { P: "Passiva", A: "Ação", B: "Ação bônus", R: "Reação" };
export const TIPOS_DE_ATAQUE = ["Ataque Corpo a Corpo", "Ataque à Distância", "Ataque Mágico"];
export const TIPOS_DE_DANO = ["ÁCIDO", "CONTUNDENTE", "CORTANTE", "ELÉTRICO", "ENERGÉTICO", "GÉLIDO", "ÍGNEO", "NECRÓTICO", "PERFURANTE", "PSÍQUICO", "RADIANTE", "TROVEJANTE", "VENENOSO"];
export const ND_MAX = 16;

// Tabela 8-2 / 8-4: XP por ND e hierarquia.
const XP = {
  Simples: [5, 10, 25, 50, 75, 150, 200, 250, 350, 450, 550, 650, 800, 950, 1150, 1300],
  Complexo: [20, 30, 70, 150, 250, 350, 600, 750, 950, 1300, 1650, 1950, 2400, 2800, 3350, 3850],
  Chefão: [50, 100, 200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500],
};
export const ndValido = (nd) => Math.max(1, Math.min(ND_MAX, Math.round(Number(nd) || 1)));
export const xpDaAmeaca = (a) => XP[a?.hierarquia]?.[ndValido(a?.nd) - 1] ?? XP.Complexo[ndValido(a?.nd) - 1];
export const profDoNd = (nd) => bonusDeProficiencia(ndValido(nd));

// Sugestão por ND (média das fichas do cap. 8; o mestre edita à vontade).
const ATAQUE = [4, 5, 5, 6, 7, 8, 8, 8, 8, 9, 10, 11, 11, 11, 12, 12];
const DANO = ["1d8+2", "2d6+2", "2d8+3", "2d8+3", "2d8+4", "2d8+4", "2d8+5", "2d8+5", "2d10+4", "2d10+5", "2d10+5", "2d12+6", "3d8+6", "3d8+7", "3d10+7", "3d10+8"];
const pvComplexo = (nd) => (nd <= 4 ? 15 * nd + 15 : 10 * nd + 45);
// Chefão: um dado a mais no dano.
const umDadoAMais = (e) => e.replace(/^(\d+)d/, (_, n) => `${Number(n) + 1}d`);
// 15/12 (Pedro): seletor de dificuldade escala a sugestão; Padrão = livro.
export const DIFICULDADES = [
  { id: "Fácil", pv: 0.75, ataque: -1, reducao: -1, dano: -2, dado: 0, simples: -2, dica: "PV ×0,75, ataque −1, F −1, dano −2" },
  { id: "Padrão", pv: 1, ataque: 0, reducao: 0, dano: 0, dado: 0, simples: 0, dica: "média das fichas do livro" },
  { id: "Difícil", pv: 1.25, ataque: 1, reducao: 1, dano: 2, dado: 0, simples: 2, dica: "PV ×1,25, ataque +1, F +1, dano +2" },
  { id: "Mortal", pv: 1.5, ataque: 2, reducao: 2, dano: 2, dado: 1, simples: 4, dica: "PV ×1,5, ataque +2, F +2, dano +1 dado +2" },
];
export const dificuldadeValida = (d) => (DIFICULDADES.some((x) => x.id === d) ? d : "Padrão");
const escalaDano = (e, k) => {
  const m = String(e).match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!m) return e;
  const b = Math.max(0, Number(m[3] || 0) + k.dano);
  return `${Number(m[1]) + k.dado}d${m[2]}${b ? `+${b}` : ""}`;
};
export function sugestaoPorNd(nd, hierarquia = "Complexo", dificuldade = "Padrão") {
  const n = ndValido(nd);
  const i = n - 1;
  const k = DIFICULDADES.find((x) => x.id === dificuldadeValida(dificuldade));
  const pv = (v) => (k.pv === 1 ? v : Math.max(5, Math.round((v * k.pv) / 5) * 5));
  const red = (v) => Math.max(0, v + k.reducao);
  const ataque = ATAQUE[i] + k.ataque;
  if (hierarquia === "Simples") return { pv: 1, reducao: red(Math.floor(n / 2)), ataque, dano: String(Math.max(1, n + 4 + k.simples)), danoFixo: true };
  if (hierarquia === "Chefão") return { pv: pv(2 * pvComplexo(n)), reducao: red(Math.ceil(n / 2) + 2), ataque, dano: escalaDano(umDadoAMais(DANO[i]), k), danoFixo: false };
  return { pv: pv(pvComplexo(n)), reducao: red(Math.ceil(n / 2)), ataque, dano: escalaDano(DANO[i], k), danoFixo: false };
}
export const tabelaDeSugestao = (dif = "Padrão") => Array.from({ length: ND_MAX }, (_, i) => ({ nd: i + 1, xp: { Simples: XP.Simples[i], Complexo: XP.Complexo[i], Chefão: XP.Chefão[i] },
  simples: sugestaoPorNd(i + 1, "Simples", dif), complexo: sugestaoPorNd(i + 1, "Complexo", dif), chefao: sugestaoPorNd(i + 1, "Chefão", dif) }));

// Proteção = 10 + atributo (+ bônus de proficiência do ND nas marcadas);
// um valor digitado em protecoes[X] vale no lugar.
export function protecao(a, P) {
  const dig = a?.protecoes?.[P];
  if (dig !== undefined && dig !== null && dig !== "") return Number(dig) || 0;
  const atr = Number(a?.atributos?.[P.toLowerCase()]) || 0;
  return 10 + atr + ((a?.protProf || []).includes(P) ? profDoNd(a?.nd) : 0);
}
export const ladoDoTamanho = (t) => TAMANHOS.find((x) => x.id === t)?.lado || 1;
export const alcanceDoTamanho = (t) => TAMANHOS.find((x) => x.id === t)?.alcance || "1,5 m (1 q)";
export const pvMaximo = (a) => (a?.hierarquia === "Simples" ? 1 : Math.max(0, Math.round(Number(a?.pv) || 0)));

// ---- habilidades padrão (hierarquia, arquétipo, tipo e comuns) -------------
// "quem": para o texto ("a criatura"). Variações num mesmo id-base.
export const HABILIDADES_PADRAO = [
  { id: "simples", grupo: "Hierarquia", cat: "P", nome: "Simples", hierarquia: "Simples",
    texto: "Simples da cena têm todos a mesma iniciativa. Não têm ação bônus (podem trocar a ação por uma bônus). Não sofrem dano de Erro. Têm 1 PV: morrem se o dano passar da redução." },
  { id: "chefao", grupo: "Hierarquia", cat: "P", nome: "Chefão", hierarquia: "Chefão",
    texto: "Rola iniciativa 3 vezes e tem um turno em cada valor; os 3 turnos dividem o mesmo deslocamento." },
  { id: "resistencia-de-chefe", grupo: "Hierarquia", cat: "P", nome: "Resistência de Chefe", hierarquia: "Chefão",
    texto: "No fim do turno, encerra uma condição entre Incapacitado, Atordoado, Encantado, Amedrontado, Paralisado ou Petrificado." },
  { id: "deslocar-se", grupo: "Hierarquia", cat: "B", nome: "Deslocar-se", hierarquia: "Chefão", texto: "Move-se até o seu deslocamento." },

  { id: "bruto", grupo: "Arquétipo", cat: "P", nome: "Bruto", arquetipo: "Bruto",
    texto: "Os ataques têm um dado extra de dano (ponha no dano do ataque) e são crítico com 19–20." },
  { id: "flanqueador-1d6", grupo: "Arquétipo", cat: "P", nome: "Flanqueador", arquetipo: "Flanqueador", variacao: "+1d6",
    texto: "+1d6 de dano ao acertar um ataque com vantagem." },
  { id: "flanqueador-2d6", grupo: "Arquétipo", cat: "P", nome: "Flanqueador", arquetipo: "Flanqueador", variacao: "+2d6",
    texto: "+2d6 de dano ao acertar um ataque com vantagem." },
  { id: "flanqueador-3d6", grupo: "Arquétipo", cat: "P", nome: "Flanqueador", arquetipo: "Flanqueador", variacao: "+3d6",
    texto: "+3d6 de dano ao acertar um ataque com vantagem." },
  { id: "flanqueador-fixo", grupo: "Arquétipo", cat: "P", nome: "Flanqueador", arquetipo: "Flanqueador", variacao: "Simples (+3)",
    texto: "+3 de dano ao acertar um ataque com vantagem." },
  { id: "cavalaria", grupo: "Arquétipo", cat: "P", nome: "Cavalaria", arquetipo: "Cavalaria", texto: "Não provoca Ataques de Oportunidade." },
  { id: "coletivo", grupo: "Arquétipo", cat: "P", nome: "Coletivo", arquetipo: "Coletivo",
    texto: "Pode dividir o espaço com outras criaturas (o espaço vira terreno difícil). Não recupera PV nem ganha PV temporários. Sofre o dobro de dano de ataques com mais de um alvo." },
  { id: "ataque-multiplo-coletivo", grupo: "Arquétipo", cat: "A", nome: "Ataque Múltiplo Coletivo", arquetipo: "Coletivo",
    texto: "Faz dois ataques (combine os ataques da ficha). Perde esta ação quando fica Machucado." },
  { id: "defensor", grupo: "Arquétipo", cat: "R", nome: "Defensor", arquetipo: "Defensor",
    texto: "Gatilho: um aliado adjacente é alvo de um ataque. Efeito: o ataque passa a mirar esta criatura." },
  { id: "lider", grupo: "Arquétipo", cat: "P", nome: "Líder", arquetipo: "Líder",
    texto: "No começo do turno, como ação livre, dá um comando a um aliado a até 9 m: Movimentar (anda o deslocamento sem provocar Ataques de Oportunidade), Atacar (um ataque com arma) ou Interagir (com um objeto adjacente)." },
  { id: "liderar", grupo: "Arquétipo", cat: "B", nome: "Liderar", arquetipo: "Líder", texto: "Dá mais um comando da habilidade Líder." },
  { id: "sentinela-ataque", grupo: "Arquétipo", cat: "R", nome: "Sentinela", arquetipo: "Sentinela", variacao: "ataque",
    texto: "Gatilho: uma criatura entra ou sai da área de ameaça. Efeito: faz um ataque corpo a corpo contra ela." },
  { id: "sentinela-agarrao", grupo: "Arquétipo", cat: "R", nome: "Sentinela", arquetipo: "Sentinela", variacao: "agarrão",
    texto: "Gatilho: uma criatura entra ou se move na área de ameaça. Efeito: tenta um Agarrão; se acertar, o deslocamento dela vira 0 até o fim do turno." },
  { id: "mirar", grupo: "Arquétipo", cat: "B", nome: "Mirar", arquetipo: "Atirador",
    texto: "Fica com deslocamento 0 até o fim do turno e tem vantagem nos Ataques à Distância até lá." },

  { id: "constructo", grupo: "Tipo", cat: "P", nome: "Constructo", tipo: "Constructo", texto: "Não precisa comer, beber, respirar nem descansar." },
  { id: "morto-vivo", grupo: "Tipo", cat: "P", nome: "Não vivo", tipo: "Morto-vivo", texto: "Não precisa comer, beber nem respirar. Imunidades comuns: Envenenado e dano VENENOSO (confira na ficha)." },

  { id: "ataque-multiplo-2", grupo: "Comum", cat: "A", nome: "Ataque Múltiplo", variacao: "2 ataques", texto: "Faz dois ataques (combine os ataques da ficha)." },
  { id: "ataque-multiplo-3", grupo: "Comum", cat: "A", nome: "Ataque Múltiplo", variacao: "3 ataques", texto: "Faz três ataques (combine os ataques da ficha)." },
  { id: "aparar", grupo: "Comum", cat: "R", nome: "Aparar", texto: "Gatilho: é alvo de um ataque que consegue ver. Efeito: o ataque é feito com desvantagem." },
  { id: "investida", grupo: "Comum", cat: "A", nome: "Investida", texto: "Move-se até o deslocamento em linha e faz um ataque corpo a corpo com +1 dado de dano." },
  { id: "escorregadio", grupo: "Comum", cat: "P", nome: "Escorregadio", texto: "Fica Protegido contra Ataques de Superioridade." },
  { id: "voo-pairar", grupo: "Comum", cat: "P", nome: "Pairar", texto: "Não cai se ficar Caído ou com deslocamento 0 enquanto voa." },
  { id: "recarga-sopro", grupo: "Comum", cat: "A", nome: "Sopro", recarga: true, ataqueEmArea: true,
    texto: "[RECARGA] Cone de 9 m: ataque contra DES de todos na área; acerto causa o dano, erro causa metade." },
];
export const habilidadePadraoPorId = (id) => HABILIDADES_PADRAO.find((h) => h.id === id) || null;

const uid = (p = "h") => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const novoId = uid;

// Cópia de uma habilidade padrão para a ficha (o texto fica editável).
export function habilidadeDoPadrao(id) {
  const p = habilidadePadraoPorId(id);
  if (!p) return null;
  return { id: uid(), cat: p.cat, nome: p.nome, texto: p.texto, recarga: !!p.recarga, padrao: p.id };
}

// Ataque novo com os números sugeridos pelo ND.
export function novoAtaque(a, { nome = "Ataque", tipo = "Ataque Corpo a Corpo", vs = "DES" } = {}) {
  const s = sugestaoPorNd(a?.nd, a?.hierarquia, a?.dificuldade);
  const alcance = tipo === "Ataque Corpo a Corpo" ? alcanceDoTamanho(a?.tamanho) : "9 m (6 q)";
  return { id: uid(), cat: "A", nome, texto: "", recarga: false,
    ataque: { tipo, bonus: s.ataque, vs, alcance, alvo: "uma criatura", dano: s.dano, tipoDano: tipo === "Ataque Mágico" ? "ENERGÉTICO" : "CORTANTE", efeito: "" } };
}

// Padrões que a hierarquia e os arquétipos trazem sozinhos.
const PADROES_AUTOMATICOS = { Simples: ["simples"], Chefão: ["chefao", "resistencia-de-chefe", "deslocar-se"],
  Bruto: ["bruto"], Cavalaria: ["cavalaria"], Coletivo: ["coletivo"], Defensor: ["defensor"], Flanqueador: ["flanqueador-1d6"],
  Líder: ["lider"], Sentinela: ["sentinela-ataque"], Atirador: ["mirar"] };
const baseDoPadrao = (id) => habilidadePadraoPorId(id)?.arquetipo || habilidadePadraoPorId(id)?.hierarquia || null;

// Ajusta as habilidades quando muda hierarquia/arquétipos: tira as padrão
// que não valem mais e põe as que faltam. As do mestre ficam.
export function sincronizarPadroes(a) {
  const quer = [...(PADROES_AUTOMATICOS[a?.hierarquia] || []), ...(a?.arquetipos || []).flatMap((x) => PADROES_AUTOMATICOS[x] || [])];
  // Flanqueador de Simples é o fixo.
  const ajusta = (id) => (id === "flanqueador-1d6" && a?.hierarquia === "Simples" ? "flanqueador-fixo" : id);
  const queridos = quer.map(ajusta);
  const bases = new Set([...(a?.arquetipos || []), a?.hierarquia]);
  const lista = a?.habilidades || [];
  const ficam = lista.filter((h) => !h.padrao || !baseDoPadrao(h.padrao) || bases.has(baseDoPadrao(h.padrao)));
  // Quem já tem uma variação do mesmo arquétipo (ex.: Flanqueador +2d6) não ganha outra.
  const temBase = (id) => ficam.some((h) => h.padrao && (h.padrao === id || (habilidadePadraoPorId(h.padrao)?.nome === habilidadePadraoPorId(id)?.nome && baseDoPadrao(h.padrao) === baseDoPadrao(id))));
  const novas = queridos.filter((id, i) => queridos.indexOf(id) === i && !temBase(id)).map(habilidadeDoPadrao).filter(Boolean);
  // Simples não tem ação bônus nem Chefão em Simples, etc.: a lista resultante.
  return [...novas.filter((h) => h.cat === "P"), ...ficam, ...novas.filter((h) => h.cat !== "P")];
}

export function novaAmeaca({ nd = 1, hierarquia = "Complexo", nome = "Nova ameaça", dificuldade = "Padrão" } = {}) {
  const s = sugestaoPorNd(nd, hierarquia, dificuldade);
  const a = { id: null, nome, nd: ndValido(nd), hierarquia, dificuldade: dificuldadeValida(dificuldade), arquetipos: [], tipo: "Humanoide", subtipo: "", tamanho: "Médio", desloc: "9 m (6 q)",
    pv: s.pv, reducao: s.reducao, atributos: { for: 1, des: 1, con: 1, int: 0, sab: 0, car: 0 }, protProf: ["DES"], protecoes: {},
    resistencias: "", imunidades: "", vulnerabilidades: "", pericias: "", descricao: "", notas: "", retrato: "", habilidades: [], origem: null };
  a.habilidades = [...sincronizarPadroes(a), novoAtaque(a)];
  return a;
}

// Mudou ND ou hierarquia: PV e redução vão para a sugestão nova; ataques
// que ainda estavam no número sugerido antigo acompanham.
// Trocar só a dificuldade escala os números atuais (vale para fichas do
// livro e para o que o mestre já editou): PV pela razão, F/ataque/dano pela diferença.
export function mudarDificuldade(a, dificuldade) {
  const de = DIFICULDADES.find((x) => x.id === dificuldadeValida(a?.dificuldade));
  const para = DIFICULDADES.find((x) => x.id === dificuldadeValida(dificuldade));
  const d = { dano: para.dano - de.dano, dado: para.dado - de.dado };
  const n = { ...a, dificuldade: para.id };
  if (a.hierarquia !== "Simples") n.pv = Math.max(5, Math.round((Number(a.pv) || 0) * para.pv / de.pv / 5) * 5);
  n.reducao = Math.max(0, (Number(a.reducao) || 0) + para.reducao - de.reducao);
  n.habilidades = (a.habilidades || []).map((h) => {
    if (!h.ataque) return h;
    const at = { ...h.ataque };
    if (at.bonus !== "" && at.bonus != null && !Number.isNaN(Number(at.bonus))) at.bonus = Number(at.bonus) + para.ataque - de.ataque;
    const dn = String(at.dano ?? "").trim();
    if (/^\d+$/.test(dn)) at.dano = String(Math.max(1, Number(dn) + para.simples - de.simples));
    else if (dn) at.dano = escalaDano(dn, d);
    return { ...h, ataque: at };
  });
  return n;
}
export function aplicarSugestao(a, patch) {
  if (patch && Object.keys(patch).length === 1 && "dificuldade" in patch) return mudarDificuldade(a, patch.dificuldade);
  const antes = sugestaoPorNd(a?.nd, a?.hierarquia, a?.dificuldade);
  const n = { ...a, ...patch };
  const s = sugestaoPorNd(n.nd, n.hierarquia, n.dificuldade);
  n.pv = s.pv;
  n.reducao = s.reducao;
  n.habilidades = sincronizarPadroes(n).map((h) => {
    if (!h.ataque) return h;
    const at = { ...h.ataque };
    if (Number(at.bonus) === antes.ataque) at.bonus = s.ataque;
    if (String(at.dano) === String(antes.dano)) at.dano = s.dano;
    return { ...h, ataque: at };
  });
  return n;
}

export function duplicarAmeaca(a, nome) {
  const copia = JSON.parse(JSON.stringify(a || {}));
  return { ...copia, id: null, nome: nome || `${a?.nome || "Ameaça"} (cópia)`, recargas: {}, habilidades: (copia.habilidades || []).map((h) => ({ ...h, id: uid() })) };
}

// ---- rolagens --------------------------------------------------------------
const sinal = (n) => (Number(n) >= 0 ? `+${Number(n)}` : `${Number(n)}`);
export const expressaoDoAtaque = (h) => `1d20${sinal(Number(h?.ataque?.bonus) || 0)}`;
// Dano: "2d8+3" rola; número puro (Simples) é fixo.
export function expressaoDoDano(h) {
  const d = String(h?.ataque?.dano || "").replace(/\s+/g, "");
  if (!d || d === "—") return null;
  return /d/i.test(d) ? d : null;
}
export const danoFixo = (h) => { const d = String(h?.ataque?.dano || "").trim(); return /^\d+$/.test(d) ? Number(d) : null; };
export function resumoDoAtaque(h) {
  const t = h?.ataque;
  if (!t) return "";
  return [`${sinal(Number(t.bonus) || 0)} vs ${t.vs || "DES"}`, t.alcance, t.alvo, t.dano ? `${t.dano} ${t.tipoDano || ""}`.trim() : "", t.efeito].filter(Boolean).join(" · ");
}

// ---- Recarga (p. 445): usar põe 1 catarse na mesa; volta quando um
// jogador gasta catarse (o mestre escolhe qual, se houver várias).
export const recargasUsadas = (a, tokenId) => (a?.recargas?.[tokenId] || []);
export function marcarRecarga(a, tokenId, habId, usada) {
  const atual = new Set(recargasUsadas(a, tokenId));
  if (usada) atual.add(habId); else atual.delete(habId);
  return { ...a, recargas: { ...(a?.recargas || {}), [tokenId]: [...atual] } };
}

// ---- para a Mesa -----------------------------------------------------------
export function pedidoParaMesa(a, quantidade = 1) {
  return { ameacaId: a.id, nome: a.nome || "Ameaça", url: a.retrato || null, tamanho: ladoDoTamanho(a.tamanho),
    pvMax: pvMaximo(a), quantidade: Math.max(1, Math.min(20, Math.round(Number(quantidade) || 1))) };
}

// Busca/filtro da lista.
const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export function filtrarAmeacas(lista, { busca = "", hierarquia = "", tipo = "" } = {}) {
  const b = sem(busca).trim();
  return (lista || []).filter((a) => (!hierarquia || a.hierarquia === hierarquia) && (!tipo || a.tipo === tipo)
    && (!b || sem([a.nome, a.tipo, a.subtipo, ...(a.arquetipos || [])].join(" ")).includes(b)))
    .sort((x, y) => (Number(x.nd) || 0) - (Number(y.nd) || 0) || String(x.nome).localeCompare(String(y.nome), "pt"));
}
