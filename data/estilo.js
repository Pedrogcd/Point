// Maestria de Estilo — mesa de estilo (02/12, docs/revisao/ATUALIZACAO_02-12.md
// seção 5). Só a interface muda; as regras são as de 06/11 e 09/11
// (data/arquetipos.json), com as respostas do Pedro de 02/12:
//   - trocar de postura (só Guerreiro Modal): 0 MP na 1ª troca da cena,
//     2 MP nas demais (o app não desconta: o jogador reduz o MP); só as
//     posturas desbloqueadas; trocar limpa o modificador escolhido;
//   - os descritores da postura entram sozinhos: Ofensiva dá Letal aos
//     ataques (se o ataque já tem Letal, +1d10); Veloz dá Veloz ao
//     personagem (se já tem Veloz, Sortudo; se já tem Sortudo, Potente
//     Destreza);
//   - modificador do próximo ataque: Letal, Preciso 1, Perfurante,
//     Esmagador 1 + os da postura (Defensiva: Firme 1 ou Ágil 1; Veloz:
//     Veloz; de Fogo: Queimadura 1). Escolhe 1; o Modal paga 2 MP por um
//     segundo. Custo do uso: Modal 0 MP no 1º do turno (2 MP pra repetir);
//     Poder e Preciso 0 MP no 1º da cena e 1 MP depois;
//   - redundância (comparando com a arma/ataque e a postura): Letal, Preciso 1
//     e Esmagador 1 repetidos causam Sangramento 1 (teto 2 por ataque);
//     Perfurante repetido ignora também Resistente; Veloz e Sortudo
//     repetidos, +1d10.
//   - o modificador entra no próximo ataque da ficha e é consumido nele.
// Estado na ficha: character.estilo = { postura, modificadores, segundo };
// usos grátis em usosTurno/usosCena (os mesmos do cartão da habilidade).
import { getVariacaoPorId } from "./arquetipos.js";
import { resolverDescritorToken } from "./descritores.js";

export const ID_MAESTRIA = "maestria-de-estilo";
export const CHAVE_MAESTRIA = "guerreiro:maestria-de-estilo"; // chave da geral (habilidadesDeArquetipoDoPersonagem)
export const CHAVE_TROCA_POSTURA = "guerreiro-modal:troca-de-postura";
export const MODAL = "arquetipo-guerreiro-modal";
export const CUSTO_TROCA_POSTURA = 2;
export const CUSTO_SEGUNDO_MODIFICADOR = 2;

export const POSTURAS = [
  { id: null, nome: "Sem postura", cor: "#6B5D45", extras: [] },
  { id: "postura-ofensiva", nome: "Ofensiva", cor: "#A83A2E", extras: [] },
  { id: "postura-defensiva", nome: "Defensiva", cor: "#4A6B96", extras: ["firme_1", "agil_1"] },
  { id: "postura-veloz", nome: "Veloz", cor: "#2F8577", extras: ["veloz"] },
  { id: "postura-de-fogo", nome: "de Fogo", cor: "#A9762C", extras: ["queimadura_1"] },
];
export const MODIFICADORES_BASE = ["letal", "preciso_1", "perfurante", "esmagador_1"];

function nome(token) {
  const r = resolverDescritorToken(token);
  return r ? `${r.descritor.nome}${r.n != null ? ` ${r.n}` : ""}` : token;
}
function base(token) {
  return resolverDescritorToken(token)?.descritor?.id || String(token || "").replace(/_\d+$/, "");
}

// Slots do Guerreiro com a Maestria desbloqueada. O Modal vale primeiro
// (é ele quem tem posturas e o segundo modificador).
export function maestriaDoPersonagem(slots) {
  const comMaestria = (slots || []).filter(Boolean).filter((s) => {
    const v = getVariacaoPorId(s.disciplinaId);
    return v && v.arquetipo === "Guerreiro" && (s.habilidadesAtivas || []).includes(ID_MAESTRIA);
  });
  if (!comMaestria.length) return null;
  const modal = comMaestria.find((s) => s.disciplinaId === MODAL);
  const slot = modal || comMaestria[0];
  return { disciplinaId: slot.disciplinaId, modal: !!modal, posturasDesbloqueadas: modal ? (modal.habilidadesAtivas || []).filter((id) => id.startsWith("postura-")) : [] };
}

export function estiloDaFicha(character) {
  const e = character?.estilo || {};
  return { postura: e.postura || null, modificadores: Array.isArray(e.modificadores) ? e.modificadores : [], segundo: !!e.segundo };
}

export function posturaAtiva(character, maestria) {
  if (!maestria?.modal) return null;
  const p = estiloDaFicha(character).postura;
  return p && maestria.posturasDesbloqueadas.includes(p) ? POSTURAS.find((x) => x.id === p) : null;
}

export function modificadoresDisponiveis(character, maestria) {
  const p = posturaAtiva(character, maestria);
  return [...MODIFICADORES_BASE, ...(p?.extras || [])];
}

const usado = (character, onde, chave) => !!(onde === "turno" ? character?.usosTurno : character?.usosCena)?.[chave];

// Custo de começar um uso da Maestria agora.
export function custoDoUso(character, maestria) {
  if (!maestria) return null;
  const onde = maestria.modal ? "turno" : "cena";
  if (!usado(character, onde, CHAVE_MAESTRIA)) return { mp: 0, gratis: onde };
  return { mp: maestria.modal ? 2 : 1, gratis: null };
}
export function trocaGratisRestante(character) {
  return usado(character, "cena", CHAVE_TROCA_POSTURA) ? 0 : 1;
}

// Trocar de postura (Modal). null = não dá.
export function trocarPostura(character, maestria, novaId) {
  if (!maestria?.modal) return null;
  if (novaId && !maestria.posturasDesbloqueadas.includes(novaId)) return null;
  const atual = posturaAtiva(character, maestria)?.id || null;
  if ((novaId || null) === atual) return null;
  const estilo = { ...estiloDaFicha(character), postura: novaId || null, modificadores: [], segundo: false };
  // 02/12, mais tarde (Pedro): trocar de postura não desconta MP no app —
  // a 1ª troca da cena continua marcada como a grátis; as demais custam
  // 2 MP, mas quem desconta é o próprio jogador.
  if (trocaGratisRestante(character)) {
    return { estilo, usosCena: { ...(character.usosCena || {}), [CHAVE_TROCA_POSTURA]: true } };
  }
  return { estilo };
}

// Escolher (ou trocar) o modificador. Começar um uso cobra o custo do uso;
// trocar a ficha dentro do mesmo uso não cobra de novo. Com o segundo
// modificador pago, guarda até 2 (o mais antigo sai).
export function escolherModificador(character, maestria, token) {
  if (!maestria || !modificadoresDisponiveis(character, maestria).includes(token)) return null;
  const e = estiloDaFicha(character);
  if (e.modificadores.includes(token)) return null;
  const limite = e.segundo ? 2 : 1;
  const modificadores = [...e.modificadores, token].slice(-limite);
  if (e.modificadores.length) return { estilo: { ...e, modificadores } };
  const c = custoDoUso(character, maestria);
  const patch = { estilo: { ...e, modificadores } };
  if (c.gratis === "turno") patch.usosTurno = { ...(character.usosTurno || {}), [CHAVE_MAESTRIA]: true };
  else if (c.gratis === "cena") patch.usosCena = { ...(character.usosCena || {}), [CHAVE_MAESTRIA]: true };
  else {
    const mp = character.mp || { current: 0, max: 3 };
    if ((mp.current || 0) < c.mp) return null;
    patch.mp = { ...mp, current: mp.current - c.mp };
  }
  return patch;
}

// Segundo modificador (só Modal, 2 MP); desligar antes do ataque devolve.
export function alternarSegundo(character, maestria) {
  if (!maestria?.modal) return null;
  const e = estiloDaFicha(character);
  const mp = character.mp || { current: 0, max: 3 };
  if (e.segundo) {
    return { estilo: { ...e, segundo: false, modificadores: e.modificadores.slice(0, 1) }, mp: { ...mp, current: (mp.current || 0) + CUSTO_SEGUNDO_MODIFICADOR } };
  }
  if ((mp.current || 0) < CUSTO_SEGUNDO_MODIFICADOR) return null;
  return { estilo: { ...e, segundo: true }, mp: { ...mp, current: mp.current - CUSTO_SEGUNDO_MODIFICADOR } };
}

// Aplica postura + modificadores num ataque. `descritores` = do próprio
// ataque (arma/características). Devolve os descritores finais, dados
// extras e as linhas do resumo.
const SANGRAMENTO_REDUNDANCIA_MAX = 2;
export function aplicarEstiloNoAtaque(character, maestria, descritores = []) {
  const lista = [...(descritores || [])];
  let dadosExtras = 0;
  const linhas = [];
  const p = posturaAtiva(character, maestria);
  if (p?.id === "postura-ofensiva") {
    if (lista.some((d) => base(d) === "letal")) { dadosExtras += 1; linhas.push("Postura Ofensiva: o ataque já tem Letal, +1d10"); }
    else { lista.push("letal"); linhas.push("Postura Ofensiva: + Letal"); }
  }
  let sangramento = 0;
  const temNaPostura = (b) => b === "veloz" && p?.id === "postura-veloz";
  for (const m of maestria ? estiloDaFicha(character).modificadores : []) {
    const b = base(m);
    const repete = lista.some((d) => base(d) === b) || temNaPostura(b);
    if (!repete) { lista.push(m); linhas.push(`+ ${nome(m)}`); continue; }
    if (b === "letal" || b === "preciso" || b === "esmagador") {
      if (sangramento < SANGRAMENTO_REDUNDANCIA_MAX) sangramento += 1;
      linhas.push(`${nome(m)} repete: Sangramento 1`);
    } else if (b === "perfurante") {
      if (!lista.includes("ignora_resistente")) lista.push("ignora_resistente");
      linhas.push("Perfurante repete: ignora também Resistente");
    } else if (b === "veloz" || b === "sortudo") {
      dadosExtras += 1;
      linhas.push(`${nome(m)} repete: +1d10`);
    } else {
      linhas.push(`${nome(m)} repete`);
    }
  }
  if (sangramento) {
    const atual = lista.find((d) => base(d) === "sangramento");
    const nAtual = atual ? Number(/_(\d+)$/.exec(atual)?.[1] || 1) : 0;
    // O Sangramento de redundância (teto 2) soma com o que o ataque já tem.
    const total = nAtual + sangramento;
    const sem = lista.filter((d) => base(d) !== "sangramento");
    sem.push(`sangramento_${total}`);
    return { descritores: sem, dadosExtras, linhas };
  }
  return { descritores: lista, dadosExtras, linhas };
}

// O ataque consome os modificadores (a postura continua).
export function consumirModificadores(character) {
  const e = estiloDaFicha(character);
  if (!e.modificadores.length && !e.segundo) return null;
  return { estilo: { ...e, modificadores: [], segundo: false } };
}

// Postura Veloz: descritores de PERSONAGEM (racasCatalogo.js:comGrausEfetivos).
// `jaTem` = descritores que o personagem já tem sem a postura.
export function descritoresDaPostura(character, maestria, jaTem = []) {
  const p = posturaAtiva(character, maestria);
  if (p?.id !== "postura-veloz") return [];
  const tem = new Set((jaTem || []).map(base));
  if (!tem.has("veloz")) return ["veloz"];
  if (!tem.has("sortudo")) return ["sortudo"];
  return ["potente_destreza"];
}

// "repete" nas fichas: comparando com a arma equipada e a postura.
export function repeteNaFicha(token, character, maestria, descritoresArma = []) {
  const b = base(token);
  const p = posturaAtiva(character, maestria);
  if ((descritoresArma || []).some((d) => base(d) === b)) return true;
  if (b === "letal" && p?.id === "postura-ofensiva") return true;
  if (b === "veloz" && p?.id === "postura-veloz") return true;
  return false;
}
