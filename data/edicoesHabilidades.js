// Edição das habilidades pelo app (02/12, pedido do Pedro): na aba
// Habilidades, o GM edita nome, custo e efeitos das habilidades de todas as
// disciplinas (arquétipos e Mago). As edições ficam no point_kv, chave
// "point-habilidades-edicoes", no formato { [chave]: { [campo]: valor } };
// só o que difere do original é guardado.
//
// Como vale no app inteiro: os dados de data/arquetipos.json e
// data/magias.js são objetos únicos em memória, e aplicarEdicoes() escreve
// os valores editados direto neles (ou o original de volta, quando a edição
// sai). Por isso a ficha, o seletor de disciplina e o motor (custoMp,
// custo "2 MP" -> custoDaHabilidade) passam a ver o valor editado sem saber
// que ele foi editado. Os ids não mudam com o nome (data/arquetipos.js fixa
// o id de cada habilidade no carregamento), então renomear não perde o
// desbloqueio salvo nas fichas.
import { ARQUETIPOS, idDaHabilidade, idDaVariacao, remontarTextosDasDisciplinasDeArquetipo } from "./arquetipos.js";
import CATALOGO_RACAS_JSON from "../catalogo-racas.json" with { type: "json" };
import { MAGIAS, ENCANTAMENTOS, ALQUIMIA, CONSTRUCTO, INVOCACAO, PASSIVA_POR_OFICIO, DISCIPLINAS_OFICIOS } from "./magias.js";

export const CHAVE_EDICOES_HABILIDADES = "point-habilidades-edicoes";

function slug(texto) {
  return String(texto || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Campos editáveis: rótulo e tipo do campo no editor.
const CAMPOS = {
  nome: { rotulo: "Nome", tipo: "texto" },
  tipo: { rotulo: "Tipo", tipo: "texto" },
  custo: { rotulo: "Custo", tipo: "texto" },
  descritores: { rotulo: "Descritores", tipo: "texto" },
  texto: { rotulo: "Efeito", tipo: "textoLongo" },
  passiva: { rotulo: "Passiva", tipo: "textoLongo" },
  fraqueza: { rotulo: "Fraqueza", tipo: "textoLongo" },
  custoMp: { rotulo: "Custo (MP)", tipo: "numero" },
  feridas: { rotulo: "Ferimentos", tipo: "numero" },
  ajusteDados: { rotulo: "Ajuste de dados", tipo: "numero" },
  custoManaQuebrada: { rotulo: "Mana quebrada", tipo: "numero" },
  custoSpQuebrado: { rotulo: "SP quebrado", tipo: "numero" },
  integridade: { rotulo: "Integridade", tipo: "numero" },
  custoPreparo: { rotulo: "Custo de preparo", tipo: "texto" },
  descritoresTexto: { rotulo: "Descritores", tipo: "texto" },
  ferimentosTexto: { rotulo: "Ferimentos", tipo: "texto" },
  efeito: { rotulo: "Efeito", tipo: "textoLongo" },
  descricao: { rotulo: "Efeito", tipo: "textoLongo" },
};
// 22/12: rótulo próprio de um campo numa chave (raças: "descricao" é a
// descrição da habilidade, não o efeito).
const ROTULOS_POR_PREFIXO = { raca: { descricao: "Descrição" } };
export function definicaoDoCampo(campo, chave = "") {
  const base = CAMPOS[campo] || { rotulo: campo, tipo: "texto" };
  const rot = ROTULOS_POR_PREFIXO[String(chave).split(":")[0]]?.[campo];
  return rot ? { ...base, rotulo: rot } : base;
}

// Registro: chave -> { campos, alvos: [objetos], originais: [{campo: valor}] }.
// Montado uma vez, no carregamento, a partir dos dados ainda sem edição —
// cada alvo guarda o próprio original (as cópias de uma geral podem ter
// diferenças pequenas entre variações e nenhuma deve sobrescrever a outra).
const REGISTRO = new Map();
function registrar(chave, campos, alvo) {
  let r = REGISTRO.get(chave);
  if (!r) { r = { campos, alvos: [], originais: [] }; REGISTRO.set(chave, r); }
  r.alvos.push(alvo);
  r.originais.push(Object.fromEntries(campos.map((c) => [c, alvo[c]])));
}

const CAMPOS_HABILIDADE_ARQUETIPO = ["nome", "tipo", "custo", "descritores", "texto"];
const CAMPOS_VARIACAO = ["passiva", "fraqueza"];

// Catálogo do editor, na ordem do seletor de disciplinas: arquétipos
// (gerais uma vez por arquétipo, depois cada variação) e o Mago (ofícios).
const CATALOGO = [];

for (const a of ARQUETIPOS) {
  const arq = slug(a.arquetipo);
  const gerais = [];
  const vistasGerais = new Set();
  const variacoes = [];
  for (const v of a.variacoes || []) {
    const disciplinaId = idDaVariacao(a.arquetipo, v.variacao);
    const chaveVar = `var:${disciplinaId}`;
    registrar(chaveVar, CAMPOS_VARIACAO, v);
    const habilidades = [];
    for (const h of v.habilidades || []) {
      const id = idDaHabilidade(h);
      if (h.geral) {
        const chave = `arqg:${arq}:${id}`;
        registrar(chave, CAMPOS_HABILIDADE_ARQUETIPO, h);
        if (!vistasGerais.has(chave)) { vistasGerais.add(chave); gerais.push({ chave, alvo: h, tag: "Geral" }); }
      } else {
        const chave = `arq:${disciplinaId}:${id}`;
        registrar(chave, CAMPOS_HABILIDADE_ARQUETIPO, h);
        habilidades.push({ chave, alvo: h, tag: /^compartilhada/i.test(h.origem || "") ? "Compartilhada" : "Única" });
      }
    }
    variacoes.push({ id: disciplinaId, nome: v.variacao, chavePassiva: chaveVar, alvoPassiva: v, habilidades });
  }
  CATALOGO.push({ grupo: a.arquetipo, gerais, variacoes });
}

// Mago: cada ofício com a passiva e os itens das listas de data/magias.js.
// Só entram os campos que o item já tem (efeito das magias sempre, porque
// é o texto livre de regra delas).
const LISTAS_MAGO = [
  { lista: MAGIAS, campos: ["nome", "custoMp", "feridas", "ajusteDados", "efeito"], sempre: ["efeito"] },
  { lista: ENCANTAMENTOS, campos: ["nome", "custoManaQuebrada", "custoSpQuebrado", "descricao"] },
  { lista: ALQUIMIA, campos: ["nome", "custoPreparo", "descritoresTexto", "ferimentosTexto", "efeito"] },
  { lista: CONSTRUCTO, campos: ["nome", "custoManaQuebrada", "integridade"] },
  { lista: INVOCACAO, campos: ["nome", "custoManaQuebrada", "efeito"] },
];
{
  const porDisciplina = new Map();
  for (const { lista, campos, sempre = [] } of LISTAS_MAGO) {
    for (const item of lista) {
      const usados = campos.filter((c) => item[c] !== undefined || sempre.includes(c));
      const chave = `item:${item.id}`;
      registrar(chave, usados, item);
      const dId = item.disciplinaId || "";
      if (!porDisciplina.has(dId)) porDisciplina.set(dId, []);
      porDisciplina.get(dId).push({ chave, alvo: item, tag: item.tipoHabilidade || item.tipo || "" });
    }
  }
  const variacoes = [];
  for (const d of DISCIPLINAS_OFICIOS) {
    const passiva = PASSIVA_POR_OFICIO[d.id];
    const chavePassiva = passiva ? `ofp:${d.id}` : null;
    if (passiva) registrar(chavePassiva, ["texto"], passiva);
    variacoes.push({ id: d.id, nome: d.variacao || d.nome, chavePassiva, alvoPassiva: passiva || null, habilidades: porDisciplina.get(d.id) || [] });
  }
  if (porDisciplina.get("")?.length) variacoes.push({ id: "magias-gerais", nome: "Magias sem disciplina", chavePassiva: null, alvoPassiva: null, habilidades: porDisciplina.get("") });
  CATALOGO.push({ grupo: "Mago", gerais: [], variacoes });
}

// 22/12 (Pedro): habilidades raciais na mesma aba — cada raça com as
// habilidades principais e secundárias (catalogo-racas.json). O objeto é o
// mesmo que racasCatalogo.js usa, então a edição vale na ficha.
{
  const variacoes = [];
  for (const r of CATALOGO_RACAS_JSON.racas || []) {
    const habilidades = [];
    for (const [lista, rotulo] of [[r.principais, r.principalNome || "Principal"], [r.secundarias, r.secundariaNome || "Secundária"]]) {
      for (const h of lista || []) {
        const chave = `raca:${r.id}:${h.id}`;
        registrar(chave, ["nome", "descricao", "efeito"].filter((c) => typeof h[c] === "string"), h);
        habilidades.push({ chave, alvo: h, tag: rotulo });
      }
    }
    variacoes.push({ id: `raca-${r.id}`, nome: r.nome, chavePassiva: null, alvoPassiva: null, habilidades });
  }
  CATALOGO.push({ grupo: "Raças", rotuloDasVariacoes: "raça(s)", semPrefixo: true, gerais: [], variacoes });
}

export function catalogoDeHabilidadesEditaveis() {
  return CATALOGO;
}

export function camposDaChave(chave) {
  return REGISTRO.get(chave)?.campos || [];
}

export function valorOriginal(chave, campo) {
  return REGISTRO.get(chave)?.originais[0]?.[campo];
}

// Deixa a edição só com o que existe no registro e difere do original
// (lixo de versões antigas, ou um campo que voltou ao original, some).
export function normalizarEdicoes(edicoes) {
  const out = {};
  if (!edicoes || typeof edicoes !== "object") return out;
  for (const [chave, campos] of Object.entries(edicoes)) {
    const r = REGISTRO.get(chave);
    if (!r || !campos || typeof campos !== "object") continue;
    const limpo = {};
    for (const campo of r.campos) {
      if (!(campo in campos)) continue;
      let valor = campos[campo];
      if (definicaoDoCampo(campo).tipo === "numero") {
        valor = Number(valor);
        if (!Number.isFinite(valor)) continue;
      } else if (typeof valor !== "string") continue;
      if (valor !== r.originais[0][campo]) limpo[campo] = valor;
    }
    if (Object.keys(limpo).length) out[chave] = limpo;
  }
  return out;
}

// Aplica nos dados em memória: campo editado ganha o valor da edição, os
// demais voltam ao original de cada alvo. Idempotente.
export function aplicarEdicoes(edicoes) {
  const limpas = normalizarEdicoes(edicoes);
  for (const [chave, r] of REGISTRO) {
    const ed = limpas[chave] || {};
    r.alvos.forEach((alvo, i) => {
      for (const campo of r.campos) {
        const valor = campo in ed ? ed[campo] : r.originais[i][campo];
        if (valor === undefined) delete alvo[campo];
        else alvo[campo] = valor;
      }
    });
  }
  remontarTextosDasDisciplinasDeArquetipo();
  return limpas;
}

// Uma edição de campo: devolve o novo objeto de edições (sem mutar).
export function editarCampo(edicoes, chave, campo, valor) {
  const atual = { ...(edicoes || {}) };
  atual[chave] = { ...(atual[chave] || {}), [campo]: valor };
  return normalizarEdicoes(atual);
}

export function restaurarChave(edicoes, chave) {
  const atual = { ...(edicoes || {}) };
  delete atual[chave];
  return atual;
}
