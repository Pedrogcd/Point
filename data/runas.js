// Runas de encantamento (02/12, decisão do Pedro — "Encantamentos viram
// runas, no estilo dos Frascos da Alquimia"). Cada encantamento de
// data/magias.js:ENCANTAMENTOS é uma runa:
//   - equipar: põe a runa num engaste (máx. 3, os espaços do ofício) — de
//     graça, não ativa nada;
//   - ativar (clique no engaste): quebra 1 mana, e 1 SP nas fortes
//     (custoSpQuebrado) — usa engine.js:quebrarMana/quebrarSP. Só ativa se a
//     mana (e o SP) existirem de verdade;
//   - reparar: apaga a runa do engaste e devolve a mana; só fora de combate.
//     O SP quebrado não volta aqui (regra de 21/10: só no descanso longo —
//     no app, o "Restaurar MP e SP" da ficha).
// As runas ativas são character.encantamentosAtivos (o mesmo campo de
// antes), então os descritores continuam entrando nos ataques por
// racasCatalogo.js:comGrausEfetivos -> engine.js:descritoresEfetivosDoAtaque.
// Limite de runas ATIVAS além da mana e custo da Perícia Encantada: a
// confirmar pelo Pedro (Pendências) — o app não inventa limite.
import { ENCANTAMENTOS, getEncantamentoPorId } from "./magias.js";
import { quebrarMana, repararMana, quebrarSP } from "../engine.js";
import { resolverDescritorToken } from "./descritores.js";

export const MAX_RUNAS_EQUIPADAS = 3;
// Seção 4 da spec de 02/12: "máx. 3 espaços do ofício; Conduíte ocupa 1".
// Pedro (02/12): o limite de runas ativas é esse mesmo (3); Dreno de Mana e
// Sensor contam à parte; Perícia Encantada fica 1 mana quebrada.
export function maxRunasEquipadas(character) {
  return MAX_RUNAS_EQUIPADAS - (character?.conduiteAtivo ? 1 : 0);
}

export const GRUPOS_RUNA = [
  { id: "ofensivo", nome: "Ofensivo", cor: "#A83A2E" },
  { id: "pessoal", nome: "Pessoal", cor: "#2F8577" },
  { id: "atributo", nome: "Atributo", cor: "#4A6B96" },
  { id: "especial", nome: "Especial", cor: "#A9762C" },
];
const GRUPO_POR_RUNA = {
  encantamento_letal: "ofensivo",
  encantamento_perfurante: "ofensivo",
  encantamento_preciso_1: "ofensivo",
  encantamento_esmagador_1: "ofensivo",
  encantamento_queimadura_1: "ofensivo",
  encantamento_carga_2: "ofensivo",
  encantamento_drenante: "ofensivo",
  encantamento_sortudo: "pessoal",
  encantamento_resistente: "pessoal",
  encantamento_firme_1: "pessoal",
  encantamento_selado_1: "pessoal",
  encantamento_veloz: "pessoal",
  encantamento_potente_forca: "atributo",
  encantamento_potente_destreza: "atributo",
  pericia_encantada: "especial",
};
export function grupoDaRuna(id) {
  const g = GRUPO_POR_RUNA[id] || "especial";
  return GRUPOS_RUNA.find((x) => x.id === g);
}
export const RUNAS = ENCANTAMENTOS.map((e) => ({ ...e, grupo: grupoDaRuna(e.id).id }));

export function custoDaRuna(id) {
  const e = getEncantamentoPorId(id);
  if (!e) return null;
  return { mana: e.custoManaQuebrada || 1, sp: e.custoSpQuebrado ? 1 : 0 };
}
export function textoDoCusto(id) {
  const c = custoDaRuna(id);
  if (!c) return "";
  return `quebra ${c.mana} mana${c.sp ? ` + ${c.sp} SP` : ""}`;
}

// Engastes da ficha: as equipadas (sem repetição, só ids válidos), com as
// ativas sempre dentro (fichas antigas que só tinham encantamentosAtivos).
export function runasEquipadasDaFicha(character) {
  const ativas = (character?.encantamentosAtivos || []).filter((id) => getEncantamentoPorId(id));
  const salvas = (character?.runasEquipadas || []).filter((id) => getEncantamentoPorId(id));
  // A ordem dos engastes é a salva (ativar não muda a runa de lugar); ativas
  // que não estavam salvas entram no fim.
  const lista = [...new Set([...salvas, ...ativas])];
  return lista.slice(0, Math.max(maxRunasEquipadas(character), ativas.length));
}

export function equiparRuna(character, id) {
  const equipadas = runasEquipadasDaFicha(character);
  if (!getEncantamentoPorId(id) || equipadas.includes(id) || equipadas.length >= maxRunasEquipadas(character)) return null;
  return { runasEquipadas: [...equipadas, id] };
}
// Tirar do engaste uma runa que não está ativa (ativa só sai reparando).
export function desequiparRuna(character, id) {
  if ((character?.encantamentosAtivos || []).includes(id)) return null;
  const equipadas = runasEquipadasDaFicha(character);
  if (!equipadas.includes(id)) return null;
  return { runasEquipadas: equipadas.filter((x) => x !== id) };
}

// Por que não dá pra ativar (null = dá).
export function motivoParaNaoAtivar(character, id) {
  const c = custoDaRuna(id);
  if (!c) return "Runa desconhecida.";
  if (!runasEquipadasDaFicha(character).includes(id)) return "Equipe a runa num engaste primeiro.";
  if ((character?.encantamentosAtivos || []).includes(id)) return "Já está ativa.";
  if ((character?.mp?.current ?? 0) < c.mana) return "Sem mana para quebrar.";
  if (c.sp && (character?.sp?.current ?? 0) < c.sp) return "Sem SP para quebrar.";
  return null;
}
export function ativarRuna(character, id) {
  if (motivoParaNaoAtivar(character, id)) return null;
  const c = custoDaRuna(id);
  const patch = {
    runasEquipadas: runasEquipadasDaFicha(character),
    encantamentosAtivos: [...(character.encantamentosAtivos || []), id],
    mp: quebrarMana(character.mp || { current: 0, max: 3, quebrada: 0 }, c.mana),
  };
  if (c.sp) patch.sp = quebrarSP(character.sp || { current: 0, max: 3, quebrada: 0 }, c.sp);
  return patch;
}
// Reparar: apaga a runa (sai do engaste e deixa de valer) e devolve a mana.
export function repararRuna(character, id, { emCombate = false } = {}) {
  if (emCombate) return null;
  const ativas = character?.encantamentosAtivos || [];
  if (!ativas.includes(id)) return null;
  const c = custoDaRuna(id);
  return {
    encantamentosAtivos: ativas.filter((x) => x !== id),
    runasEquipadas: runasEquipadasDaFicha(character).filter((x) => x !== id),
    mp: repararMana(character.mp || { current: 0, max: 3, quebrada: 0 }, c.mana),
  };
}

// Resumo ao vivo: o que as runas ativas dão, separado entre ataque e
// personagem, e os avisos de redundância (o descritor já vem de outra
// fonte — raça, arma, equipamento). Tabela do Pedro (02/12).
const REDUNDANCIA = {
  letal: "Letal repetido: causa Sangramento 1",
  perfurante: "Perfurante repetido: +1d10",
  veloz: "Veloz repetido: +1d10",
  sortudo: "Sortudo repetido: +1d10",
  preciso: "Preciso repetido: +1 (Preciso 2)",
  esmagador: "Esmagador repetido: +1 (Esmagador 2)",
  resistente: "Resistente repetido: 1 ponto de vida temporário",
  firme: "Firme repetido: +1d10 ao defender",
  selado: "Selado repetido: +1d10 ao defender",
};
function base(token) {
  return resolverDescritorToken(token)?.descritor?.id || String(token).replace(/_\d+$/, "");
}
export function resumoDasRunas(character, outrasFontes = []) {
  const ativas = (character?.encantamentosAtivos || []).map((id) => getEncantamentoPorId(id)).filter(Boolean);
  const ataque = [];
  const voce = [];
  const especiais = [];
  for (const e of ativas) {
    const grupo = grupoDaRuna(e.id).id;
    if (!(e.descritoresConcedidos || []).length) { especiais.push(e.nome); continue; }
    for (const d of e.descritoresConcedidos) (grupo === "ofensivo" ? ataque : voce).push(d);
  }
  const outras = new Set((outrasFontes || []).map(base));
  const avisos = [];
  for (const d of [...ataque, ...voce]) {
    const b = base(d);
    if (outras.has(b) && REDUNDANCIA[b] && !avisos.includes(REDUNDANCIA[b])) avisos.push(REDUNDANCIA[b]);
  }
  return { ataque, voce, especiais, avisos };
}
