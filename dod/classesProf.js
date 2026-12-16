// 11/12: proficiências que a classe dá (Livro Básico, cap. de classes).
// Fixas entram sozinhas; as "à escolha" ficam em f.escolhasClasse
// ({ classe, <pedido.id>: [...] }) e só valem para a classe gravada lá.
export const PROFICIENCIAS_DA_CLASSE = {
  combatente: {
    armas: ["simples", "marciais"], armaduras: ["leves", "pesadas"], escudos: ["escudos"],
    pericias: ["Preparo Físico"],
    protecoes: ["con"],
    aptidoes: ["Navegação"],
    idiomas: 1,
    pedidos: [
      { id: "pericias", tipo: "pericia", quantos: 2, opcoes: ["Cultura", "Intimidação", "Intuição", "Percepção", "Natureza"], rotulo: "Combatente: 2 perícias" },
      { id: "protecao", tipo: "protecao", quantos: 1, opcoes: ["for", "des"], rotulo: "Combatente: Proteção FOR ou DES" },
    ],
  },
  especialista: {
    armas: ["simples"], armaduras: ["leves"], escudos: [],
    pericias: [],
    protecoes: [],
    aptidoes: [],
    idiomas: 1,
    pedidos: [
      { id: "pericias", tipo: "pericia", quantos: 5, rotulo: "Especialista: 5 perícias" },
      { id: "protecoes", tipo: "protecao", quantos: 2, rotulo: "Especialista: 2 Proteções" },
      { id: "extras", tipo: "opcao", quantos: 1, opcoes: ["2 Aptidões e 1 idioma", "3 idiomas"], rotulo: "Especialista: extras" },
    ],
  },
  ocultista: {
    armas: ["simples"], armaduras: [], escudos: [],
    pericias: [],
    protecoes: [],
    aptidoes: [],
    idiomas: 2,
    pedidos: [
      { id: "base", tipo: "pericia", quantos: 1, opcoes: ["Arcanismo", "Doutrinas", "Natureza"], rotulo: "Ocultista: 1 perícia" },
      { id: "pericias", tipo: "pericia", quantos: 3, opcoes: ["Aptidão", "Arcanismo", "Cultura", "Doutrinas", "Intuição", "Magitec", "Medicina", "Natureza", "Percepção"], rotulo: "Ocultista: 3 perícias" },
      { id: "protecoes", tipo: "protecao", quantos: 2, rotulo: "Ocultista: Proteções (atributo-chave e mais uma)" },
    ],
  },
};

const NOMES = { combatente: "Combatente", especialista: "Especialista", ocultista: "Ocultista" };
export const nomeDaClasse = (id) => NOMES[id] || id;

export function profDaClasse(f) { return PROFICIENCIAS_DA_CLASSE[f?.classe] || null; }

// Escolhas gravadas para a classe atual (trocar de classe zera as anteriores).
export function escolhasDaClasse(f) {
  const e = f?.escolhasClasse;
  return e && e.classe === f?.classe ? e : { classe: f?.classe };
}
export function escolhidosDaClasse(f, id) {
  const v = escolhasDaClasse(f)[id];
  return Array.isArray(v) ? v : [];
}
export function gravarEscolhaDaClasse(f, id, valores) {
  return { escolhasClasse: { ...escolhasDaClasse(f), classe: f?.classe, [id]: valores } };
}

// 16/12: toda classe pode trocar uma perícia por proficiência com armas de
// fogo ou com uma arma regional (exótica). A arma fica em escolhasClasse.troca
// ([nome]) e o pedido de perícias da classe (o último) pede uma a menos.
export const TROCA_DE_PERICIA = "troca";
export function pedidoDaTroca(prof) {
  const ps = (prof?.pedidos || []).filter((x) => x.tipo === "pericia");
  return ps[ps.length - 1] || null;
}
export const armaDaTroca = (f) => escolhidosDaClasse(f, TROCA_DE_PERICIA)[0] || null;
export function quantosDoPedido(f, p) {
  const alvo = pedidoDaTroca(profDaClasse(f));
  return p.quantos - (alvo && alvo.id === p.id && armaDaTroca(f) ? 1 : 0);
}
// Escolher (nome) ou desfazer (null) a troca; sobra de perícia sai da escolha.
export function gravarTrocaDeArma(f, nome) {
  const alvo = pedidoDaTroca(profDaClasse(f));
  const e = { ...escolhasDaClasse(f), classe: f?.classe, [TROCA_DE_PERICIA]: nome ? [nome] : [] };
  if (alvo && nome) e[alvo.id] = escolhidosDaClasse(f, alvo.id).slice(0, alvo.quantos - 1);
  return { escolhasClasse: e };
}

// [[perícia, fonte], ...]: fixas + escolhidas.
export function periciasDaClasse(f) {
  const p = profDaClasse(f);
  if (!p) return [];
  const fonte = nomeDaClasse(f.classe);
  const escolhidas = p.pedidos.filter((x) => x.tipo === "pericia").flatMap((x) => escolhidosDaClasse(f, x.id).slice(0, quantosDoPedido(f, x)));
  return [...p.pericias, ...escolhidas].map((n) => [n, fonte]);
}
export function protecoesDaClasse(f) {
  const p = profDaClasse(f);
  if (!p) return [];
  return [...p.protecoes, ...p.pedidos.filter((x) => x.tipo === "protecao").flatMap((x) => escolhidosDaClasse(f, x.id))];
}
// Aptidões que a classe dá direto: [{ fonte, sugestao }].
export function aptidoesDaClasse(f) {
  const p = profDaClasse(f);
  if (!p) return [];
  const fonte = nomeDaClasse(f.classe);
  const out = p.aptidoes.map((s) => ({ fonte, sugestao: s }));
  if (f.classe === "especialista" && escolhidosDaClasse(f, "extras")[0] === "2 Aptidões e 1 idioma") out.push({ fonte, sugestao: "" }, { fonte, sugestao: "" });
  return out;
}
export function idiomasDaClasse(f) {
  const p = profDaClasse(f);
  if (!p) return 0;
  if (f.classe === "especialista") return escolhidosDaClasse(f, "extras")[0] === "3 idiomas" ? 3 : 1;
  return p.idiomas;
}

// Idiomas: os que o livro cita + os já usados nas fichas.
// 11/12: lista do livro (planilha de ficha Skyfall, aba LISTAS) + feérico.
export const IDIOMAS_CONHECIDOS = ["comum", "abissal", "anuri", "bo", "celestial", "dracônico", "élfico", "feérico", "kia", "kishi", "tôranio", "vampyr"];
export const chaveIdioma = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function separarIdiomas(texto) {
  const vistos = new Set();
  return String(texto || "").split(/[,;\n]+|\s+e\s+/).map((s) => s.trim().replace(/[.]+$/, "").trim()).filter((s) => {
    const k = chaveIdioma(s);
    if (!s || vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}
export function juntarIdiomas(lista) { return separarIdiomas(lista.join(", ")).join(", "); }
export function sugestoesDeIdiomas(fichas = []) {
  const todos = [...IDIOMAS_CONHECIDOS, ...fichas.flatMap((x) => separarIdiomas(x?.idiomas))];
  const vistos = new Map();
  for (const s of todos) if (!vistos.has(chaveIdioma(s))) vistos.set(chaveIdioma(s), s);
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, "pt"));
}
const POR_EXTENSO = { um: 1, uma: 1, dois: 2, duas: 2, "três": 3, tres: 3, quatro: 4 };
// Quantos idiomas "à escolha" o texto do antecedente dá ("comum e mais dois à escolha").
export function idiomasLivresDoTexto(texto) {
  const m = /mais (\w+) à escolha/i.exec(String(texto || ""));
  return m ? POR_EXTENSO[m[1].toLowerCase()] || 0 : 0;
}

// 11/12: armas, armaduras e escudos que habilidades na ficha dão direto
// (pelo nome da habilidade; só as sem "ou").
export const EQUIPAMENTO_DE_HABILIDADE = {
  "Armeiro": { armas: ["marciais"], armaduras: ["pesadas"] },
  "Caminho das Pedras": { armaduras: ["leves", "pesadas"] },
  "Em Guarda Constante": { armas: ["de fogo"] },
  "Armadura Divina": { armaduras: ["leves", "pesadas"], escudos: ["escudos"] },
  "Troca Agilizada": { armas: ["marciais"] },
  "Honrar Promessa": { escudos: ["todos os escudos"] },
};
