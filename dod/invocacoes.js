// 14/12: invocações (descritor CRIAÇÃO) de magias e habilidades, com mini
// ficha e token na Mesa, do mesmo jeito do companheiro animal.
// Regra geral do CRIAÇÃO (p. 501): cargas de vida = bônus de proficiência
// de quem criou; perde 1 carga sempre que sofre dano; em 0 é destruída;
// usa as Proteções de quem criou; se ataca, é um Ataque Mágico de quem criou.
// A ficha guarda f.invocacoes = [{ id, tipo, nome, cargasPerdidas, cargasMax, escolha, retrato }].
import { bonusDeProficiencia, nivelDaFicha, valorDoAtributo } from "./skyfall.js";
import { FERAS, feraPorId, ladoDoToken, expressaoDoDanoDaFera } from "./companheiros.js";

const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const temHab = (f, nome) => (f?.habilidades || []).some((h) => sem(h.nome) === sem(nome));
export const prof = (f) => bonusDeProficiencia(nivelDaFicha(f));
export const conjuracao = (f) => valorDoAtributo(f, f?.atributoConjuracao || "int");
const mais = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : "");

// acoes(f, inv) → [{ nome, exec, vs, alcance, dano (expressão), tipoDano, extra }]
// cena: some no "Fim da cena" (duração de uma cena).
export const INVOCACOES = [
  { id: "armamento-espectral", nome: "Armamento Espectral", icone: "🗡️", fonte: "Armamento Espectral", pagina: 278, cena: true, max: () => 1,
    desloc: "6 m (4 q) antes ou depois do Golpe", duracao: "uma cena (concentração); acaba se conjurar de novo",
    acoes: (f) => [{ nome: "Golpe Espectral", exec: "ação bônus", vs: "DES", alcance: "1,5 m (1 q)", dano: `1d8${mais(conjuracao(f))}`, tipoDano: "CONTUNDENTE, CORTANTE ou PERFURANTE" }],
    notas: "Arma espectral flutuante. No turno em que conjura, o Golpe Espectral é ação livre." },
  { id: "reanimado", nome: "Reanimado", icone: "💀", fonte: "Reanimar Corpos", fontes: ["Reanimar Corpos", "Exército de Ossos"], pagina: 195, max: (f) => prof(f),
    desloc: "move-se junto com você", duracao: "até ser destruído",
    acoes: (f) => [{ nome: "Comandar Corpos", exec: "ação bônus", vs: "CON", alcance: "adjacente ao reanimado", dano: `1d8${temHab(f, "Energia Negativa") ? "+2" : ""}`, tipoDano: "NECRÓTICO",
      extra: temHab(f, "Energia Negativa") ? "Energia Negativa: +2 e o alvo fica Marcado +1" : "" }],
    notas: "Morto-vivo que entra Marcado; não age sozinho em combate. Máximo de reanimados = bônus de proficiência. Necromancia Aprimorada: suba o máximo de cargas no campo “máx”." },
  { id: "familiar", nome: "Familiar", icone: "🦉", fonte: "Manifestar Familiar", pagina: 282, max: () => 1,
    escolhas: ["Bruto", "Defensor", "Viajante"], desloc: "—", duracao: "instantânea (fica até ser destruído)",
    acoes: (f, inv) => (inv?.escolha || "Bruto") === "Bruto"
      ? [{ nome: "Comando: Bruto", exec: "ação bônus", vs: "DES", alcance: "adjacente ao familiar", dano: `1d6${mais(prof(f))}`, tipoDano: "ENERGÉTICO" }]
      : [],
    notas: "Comando com ação bônus. Defensor: você e aliados adjacentes ao familiar ganham 5 PV temporários. Viajante: você e o familiar trocam de lugar." },
  { id: "gosma-acida", nome: "Gosma Ácida Amigável", icone: "🟢", fonte: "Gosma Ácida Amigável", pagina: 293, cena: true, lado: 2, max: () => 1,
    desloc: "6 m (4 q) antes ou depois do comando", duracao: "uma cena (concentração)",
    acoes: () => [{ nome: "Comandar Gosma", exec: "ação bônus", vs: "FOR", alcance: "criatura na gosma ou adjacente", dano: "1d10", tipoDano: "ÁCIDO",
      extra: "ou: deslocamento do alvo pela metade, ou Agarrado pela gosma" }],
    notas: "Gosma Grande. Ao conjurar: quem está no cubo de 3 m dela ou adjacente sofre 4d10 ácido (vs FOR)." },
  { id: "grande-mao", nome: "Grande Mão Arcana", icone: "✋", fonte: "Grande Mão Arcana", pagina: 300, cena: true, lado: 2, max: () => 1,
    desloc: "18 m (12 q) com ação bônus", duracao: "uma cena (concentração)",
    acoes: () => [{ nome: "Punho Cerrado", exec: "ação", vs: "DES", alcance: "3 m (2 q)", dano: "4d8", tipoDano: "ENERGÉTICO" }],
    notas: "Mão Grande: também faz Ataques de Superioridade (vantagem contra Médios ou menores)." },
  { id: "seraph", nome: "Seraph da Guarda", icone: "👼", fonte: "Seraph da Guarda", pagina: 297, cena: true, max: () => 1,
    desloc: "acompanha a criatura protegida", duracao: "uma cena", acoes: () => [],
    notas: "Quem está adjacente a ele fica Protegido (físico). Ação bônus: passa a acompanhar outra criatura a até 9 m." },
  { id: "cubo-gentil", nome: "Cubo Gentil", icone: "🧊", fonte: "Cubo Gentil", pagina: 291, cena: true, max: () => 1,
    cargas: (f) => ({ dados: `2d6${mais(conjuracao(f))}`, rotulo: "cargas do cubo (role e ponha no “máx”)" }),
    desloc: "6 m (4 q) com ação bônus", duracao: "uma cena", acoes: () => [
      { nome: "Cura (ação, 2 cargas)", exec: "ação", dano: "2d4+2", tipoDano: "cura" },
      { nome: "Cura (ação bônus, 1 carga)", exec: "ação bônus", dano: "1d4+1", tipoDano: "cura" }],
    notas: "Cubo de 1,5 m. Só quem você permitir usa. Não cura mortos-vivos nem constructos." },
  { id: "maos-magicas", nome: "Mãos Mágicas", icone: "🖐️", fonte: "Mãos Mágicas", pagina: 274, cena: true, max: () => 1,
    desloc: "9 m (6 q) por uso (com sua ação)", duracao: "uma cena", acoes: () => [],
    notas: "Mexe em itens e no ambiente; não ataca; carrega até 6 de volume; some a mais de 9 m de você." },
  { id: "magibot", nome: "Magibot", icone: "🤖", fonte: "Construção Rápida de Magibot", pagina: 183, cena: true, max: () => 1,
    desloc: "até um ponto a 9 m quando comandado", duracao: "uma cena", acoes: () => [],
    notas: "Recupera uma carga de item com sigilo adjacente a você. Comandado (ação bônus): distrai um inimigo adjacente (vantagem para o próximo que o atacar até seu próximo turno)." },
  { id: "protossinapse", nome: "Gema da Protossinapse", icone: "💎", fonte: "Protossinapse Distribuidora", pagina: 186, max: () => 1,
    desloc: "6 m (4 q) com ação bônus, até 9 m de você", duracao: "até o próximo descanso", acoes: () => [],
    notas: "Com +1 PE, uma magia de alvo único mirada nela vai para dois alvos no alcance dela." },
  // 15/12: invocações que viram uma fera do bestiário (cap. 8). "fera" diz o ND
  // máximo; a escolha guarda o id da fera. Os ataques são os da fera (ela
  // retém as estatísticas), com o bônus do livro.
  { id: "montaria-arcana", nome: "Montaria Arcana", icone: "🐎", fonte: "Montaria Arcana", pagina: 295, max: () => 1, ate: "longo",
    // 15/12 (Pedro): só feras de montaria: Cavalo e Libélula gigante.
    fera: { ndMax: (f, inv) => 2 + Math.max(0, Number(inv?.ndExtra) || 0), ndExtra: true, so: ["cavalo", "libelula-gigante"] },
    desloc: "o da fera", duracao: "até o próximo descanso longo",
    acoes: (f, inv) => acoesDaFera(inv?.escolha),
    notas: "Montaria (Cavalo ou Libélula gigante) de ND até 2 (+1 no ND por +1 PE, quantas vezes quiser: campo “+ND”). Montado, você tem os benefícios de montaria dela e não testa para conjurar; pode conduzi-la com o atributo de conjuração." },
  { id: "familiar-maior", nome: "Familiar Maior", icone: "🐺", fonte: "Familiar Maior de Telaril", pagina: 300, max: () => 1, ate: "descanso", permanente: true,
    fera: { ndMax: (f) => prof(f) }, cargasMax: (f) => 2 * prof(f),
    desloc: "o da fera", duracao: "até o próximo descanso (permanente com +4 PE)",
    acoes: (f, inv) => [
      ...acoesDaFera(inv?.escolha, `+${prof(f)}d6`),
      { nome: "Comando: Bruto", exec: "ação bônus", vs: "DES", alcance: "adjacente ao familiar", dano: `1d6${mais(prof(f))}`, tipoDano: "ENERGÉTICO" }],
    notas: "Fera (ou objeto transformado em Fera de ND até sua proficiência) desperta como familiar: mantém as estatísticas, +1d6 de dano por bônus de proficiência nos ataques, dobro de cargas de vida e todos os tipos de familiar (Bruto, Defensor: 5 PV temporários a você e aliados adjacentes; Viajante: trocam de lugar). Com +4 PE fica permanente (só um por vez): marque “permanente”." },
];

// Ataques da fera escolhida (bônus do livro; "extraDano" soma dados).
function acoesDaFera(id, extraDano = "") {
  const x = feraPorId(id);
  if (!x) return [];
  return x.acoes.map((a) => {
    const base = expressaoDoDanoDaFera(a.dano);
    const tipo = (String(a.dano).match(/[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,}(?:\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,})*/) || [""])[0];
    return { nome: a.nome, exec: a.tipo, vs: a.vs, bonus: a.bonus, alcance: a.alcance, dano: base ? base + extraDano : "", tipoDano: tipo, extra: a.extra || "" };
  });
}

// Feras que a invocação pode escolher (pelo ND máximo).
export function ferasDaInvocacao(f, inv) {
  const x = invocacaoPorId(inv?.tipo);
  if (!x?.fera) return [];
  const max = x.fera.ndMax(f, inv);
  return FERAS.filter((y) => y.nd <= max && (!x.fera.so || x.fera.so.includes(y.id)));
}
export const feraDaInvocacao = (inv) => (invocacaoPorId(inv?.tipo)?.fera ? feraPorId(inv?.escolha) : null);
export function ladoDaInvocacao(inv) {
  const x = invocacaoPorId(inv?.tipo);
  if (x?.fera && feraPorId(inv?.escolha)) return ladoDoToken(inv.escolha);
  return x?.lado || 1;
}

export const invocacaoPorId = (id) => INVOCACOES.find((x) => x.id === id) || null;

// Invocações que a ficha pode criar (tem a magia ou habilidade de origem).
export function invocacoesDisponiveis(f) {
  return INVOCACOES.filter((x) => (x.fontes || [x.fonte]).some((n) => temHab(f, n)));
}

export function cargasMaxDaInvocacao(f, inv) {
  const n = Number(inv?.cargasMax);
  return Number.isFinite(n) && inv?.cargasMax !== "" && inv?.cargasMax != null ? Math.max(0, Math.round(n)) : (invocacaoPorId(inv?.tipo)?.cargasMax?.(f) ?? prof(f));
}
export const cargasDaInvocacao = (f, inv) => Math.max(0, cargasMaxDaInvocacao(f, inv) - (Number(inv?.cargasPerdidas) || 0));

export function novaInvocacao(f, tipo) {
  const x = invocacaoPorId(tipo);
  const quantas = (f?.invocacoes || []).filter((i) => i.tipo === tipo).length;
  return { id: `inv-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, tipo, nome: quantas ? `${x?.nome} ${quantas + 1}` : x?.nome || "Invocação",
    cargasPerdidas: 0, cargasMax: null, ...(x?.escolhas ? { escolha: x.escolhas[0] } : {}), ...(x?.fera ? { escolha: ferasDaInvocacao(f, { tipo }).at(-1)?.id || "" } : {}), retrato: "" };
}
export function podeInvocar(f, tipo) {
  const x = invocacaoPorId(tipo);
  return !!x && (f?.invocacoes || []).filter((i) => i.tipo === tipo).length < x.max(f);
}

// Ataque Mágico de quem criou: atributo de conjuração + proficiência.
export const bonusDoAtaqueMagico = (f) => conjuracao(f) + prof(f);

// "Fim da cena": somem as invocações que duram uma cena. No descanso somem
// também as que duram "até o próximo descanso" (menos as permanentes) e,
// no descanso longo, as que duram até ele.
export function invocacoesAposCena(f, tipo = "cena") {
  const lista = f?.invocacoes || [];
  const vai = (i) => {
    const x = invocacaoPorId(i.tipo);
    if (!x) return false;
    if (x.cena) return true;
    if (x.ate === "descanso" && (tipo === "descanso" || tipo === "longo")) return !i.permanente;
    if (x.ate === "longo" && tipo === "longo") return true;
    return false;
  };
  const ficam = lista.filter((i) => !vai(i));
  return ficam.length === lista.length ? null : ficam;
}

// Para a Mesa (mesmo formato do companheiro: token ao lado do dono).
export function invocacoesParaMesa(f) {
  return (f?.invocacoes || []).filter((i) => invocacaoPorId(i.tipo)).map((i) => {
    const x = invocacaoPorId(i.tipo);
    return { id: i.id, fichaId: f.id, nome: i.nome || x.nome, fera: feraDaInvocacao(i)?.nome || x.nome, url: i.retrato || null, lado: ladoDaInvocacao(i),
      cargas: { atual: cargasDaInvocacao(f, i), max: cargasMaxDaInvocacao(f, i) } };
  });
}
