// Ficha Skyfall RPG do Dance of the Dead (07/12). Só números e nomes do
// Livro Básico (o texto do livro não entra: o site é público). Cálculos:
//   - bônus de proficiência: +2 (níveis 1–4), +3 (5–8), +4 (9–12);
//   - Proteção de um atributo = 10 + atributo + proficiência (se proficiente);
//   - PV máximos pela média da classe: Combatente 10 + CON no 1º nível e
//     6 + CON por nível acima; Especialista 8 / 5; Ocultista 6 / 4;
//   - PE máximos: 3 por nível (todas as classes);
//   - teste: 1d20 + atributo + proficiência (proficiente) ou 2× (expert);
//   - catarse até 5; sombra começa com 5.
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
export const LEGADOS = ["Anuro", "Draco", "Elfe", "Gnomo", "Humani", "Kishin", "Sanguir", "Tatsunoko", "Tôra", "Urodelo", "Walshie"];
export const MALDICOES = ["Aetherídeo", "Górgon", "Retornado", "Sombrio"];
export const CLASSES = [
  { id: "combatente", nome: "Combatente", pv1: 10, pvNivel: 6 },
  { id: "especialista", nome: "Especialista", pv1: 8, pvNivel: 5 },
  { id: "ocultista", nome: "Ocultista", pv1: 6, pvNivel: 4 },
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
export function valorDoAtributo(f, id) { return limitar(f?.atributos?.[id] ?? 0, ATRIBUTO_MIN, ATRIBUTO_MAX); }
export function protecao(f, id) {
  const prof = (f?.protecoes || []).includes(id) ? bonusDeProficiencia(nivelDaFicha(f)) : 0;
  return 10 + valorDoAtributo(f, id) + prof;
}
export function classeDaFicha(f) { return CLASSES.find((c) => c.id === f?.classe) || null; }
export function pvMaximo(f) {
  const c = classeDaFicha(f);
  if (!c) return null; // sem classe, sem PV calculado
  const con = valorDoAtributo(f, "con");
  const n = nivelDaFicha(f);
  return Math.max(1, c.pv1 + con + (n - 1) * (c.pvNivel + con));
}
export function peMaximo(f) { return 3 * nivelDaFicha(f); }

// Grau na perícia: "" (sem), "prof" (proficiente) ou "expert".
export function grauNaPericia(f, pericia) {
  const g = f?.pericias?.[pericia];
  return g === "prof" || g === "expert" ? g : "";
}
export function bonusDaPericia(f, pericia) {
  const g = grauNaPericia(f, pericia);
  const b = bonusDeProficiencia(nivelDaFicha(f));
  return g === "expert" ? 2 * b : g === "prof" ? b : 0;
}
// Expressão do teste (para o motor de dados da Mesa): "1d20+5", "2d20kh1+3".
export function expressaoDoTeste(f, { atributo, pericia = null, vantagem = "" } = {}) {
  const mod = valorDoAtributo(f, atributo) + (pericia ? bonusDaPericia(f, pericia) : 0);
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
  };
}
// Normaliza o que vier do banco (campos faltando, valores fora do limite).
export function normalizarFicha(f) {
  const base = fichaNova(f?.id || "ficha:?");
  const atributos = Object.fromEntries(ATRIBUTOS.map((a) => [a.id, limitar(f?.atributos?.[a.id] ?? 0, ATRIBUTO_MIN, ATRIBUTO_MAX)]));
  const pericias = Object.fromEntries(Object.entries(f?.pericias || {}).filter(([k, v]) => PERICIAS.includes(k) && (v === "prof" || v === "expert")));
  const out = { ...base, ...(f || {}), tipo: "ficha", atributos, pericias, nivel: limitar(f?.nivel ?? 1, NIVEL_MIN, NIVEL_MAX),
    protecoes: (f?.protecoes || []).filter((p) => ATRIBUTOS.some((a) => a.id === p)),
    catarse: limitar(f?.catarse ?? 0, 0, CATARSE_MAX), sombra: limitar(f?.sombra ?? SOMBRA_INICIAL, 0, 99) };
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
