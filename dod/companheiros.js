// 14/12: Companheiro Animal do Mestre das Feras (p. 191–192) com as feras
// do capítulo 8 (Animais Diversos, p. 487–494). Cada fera traz a ficha
// resumida (números do livro, texto nosso), o benefício de "Companheiro"
// para o Mestre das Feras e a modificação do Comando Feral "Atacar e
// Machucar". "reducao" guarda o número do ícone "F" da ficha do livro
// (significado a confirmar; o app só mostra, não usa em conta). A ficha guarda f.companheiros = [{ id, fera, nome, cargasPerdidas, retrato }].
import { bonusDeProficiencia, nivelDaFicha, valorDoAtributo, grauNaPericia, PERICIAS } from "./skyfall.js";
import { efeitosDaFicha } from "./efeitos.js";

const ataque = (nome, tipo, bonus, vs, alcance, dano, extra = "") => ({ nome, tipo, bonus, vs, alcance, dano, extra });

export const FERAS = [
  { id: "alpaca", nome: "Alpaca", nd: 1, pagina: 488, tamanho: "Médio", papel: "Complexo (Atirador)", pv: 30, reducao: 1, desloc: "12 m (8 q)",
    atributos: { for: 1, des: 2, con: 1, int: -2, sab: 1, car: 3 }, protecoes: { for: 11, des: 14, con: 11, int: 8, sab: 11, car: 13 },
    passivas: [], acoes: [ataque("Cascos", "corpo a corpo", 4, "DES", "1,5 m (1 q)", "1d8+2 CONTUNDENTE"), ataque("Cuspe Ácido", "à distância", 4, "DES", "6 m (4 q)", "1d12 ÁCIDO")],
    bonus: ["Mirar: deslocamento 0 até o fim do turno e vantagem nos ataques à distância."],
    companheiro: "Você fica proficiente em Diplomacia (expert, se já for).",
    comando: "[MUDA] dano ÁCIDO e o companheiro pode atacar uma criatura a até 9 m (6 q)." },
  { id: "aranha-gigante", nome: "Aranha gigante", nd: 3, pagina: 489, tamanho: "Grande", papel: "Complexo (Flanqueador)", pv: 60, reducao: 2, desloc: "12 m (8 q), escalada",
    atributos: { for: 2, des: 3, con: 2, int: -2, sab: 2, car: -2 }, protecoes: { for: 12, des: 15, con: 12, int: 8, sab: 14, car: 8 },
    passivas: ["Flanqueador: +1d6 de dano ao acertar com vantagem."],
    acoes: [ataque("Presas", "corpo a corpo", 5, "CON", "1,5 m (1 q)", "1d8+2 PERFURANTE"), ataque("Disparo de Teia", "à distância", 5, "DES", "6 m (4 q)", "—", "esfera de 3 m: alvos Contidos até gastarem uma ação; a área vira terreno difícil")],
    bonus: [],
    companheiro: "Resistência a dano VENENOSO (imunidade, se já for resistente).",
    comando: "[MUDA] mágico vs CON, 1d12 VENENOSO; +1d6 se atacar com vantagem." },
  { id: "cavalo", nome: "Cavalo", nd: 1, pagina: 489, tamanho: "Grande ou Médio", papel: "Complexo (Bruto, Cavalaria)", pv: 30, reducao: 1, desloc: "12 m (8 q)",
    atributos: { for: 2, des: 1, con: 1, int: -2, sab: 1, car: 0 }, protecoes: { for: 12, des: 13, con: 11, int: 8, sab: 11, car: 10 },
    passivas: ["Cavalaria: não provoca Ataques de Oportunidade.", "Bruto: dado extra de dano (já na ficha); crítico com 19–20."],
    acoes: [ataque("Cascos", "corpo a corpo", 4, "DES", "1,5 m (1 q)", "3d8+2 CONTUNDENTE")], bonus: [],
    companheiro: "+6 no limite de volume.",
    comando: "[MUDA] no acerto o alvo fica Caído; crítico com 19–20." },
  { id: "capivara", nome: "Capivara", nd: 1, pagina: 490, tamanho: "Médio", papel: "Complexo (Bruto)", pv: 30, reducao: 1, desloc: "9 m (6 q)",
    atributos: { for: 2, des: 0, con: 2, int: -2, sab: 1, car: 3 }, protecoes: { for: 14, des: 10, con: 12, int: 8, sab: 11, car: 13 },
    passivas: ["Mente Tranquila: ataques contra as Proteções mentais dela têm desvantagem.", "Bruto: dado extra de dano (já na ficha); crítico com 19–20."],
    acoes: [ataque("Dentada", "corpo a corpo", 4, "DES", "1,5 m (1 q)", "3d8+2 PERFURANTE")], bonus: [],
    companheiro: "Proficiência numa Proteção mental à sua escolha.",
    comando: "[ADICIONA] no acerto você pode mover o alvo 1,5 m (1 q); crítico com 19–20." },
  { id: "gaviao-gigante", nome: "Gavião gigante", nd: 2, pagina: 490, tamanho: "Grande", papel: "Complexo (Flanqueador)", pv: 45, reducao: 2, desloc: "12 m (8 q), voo",
    atributos: { for: 2, des: 3, con: 0, int: -2, sab: 4, car: -2 }, protecoes: { for: 12, des: 15, con: 12, int: 8, sab: 16, car: 8 },
    passivas: ["Flanqueador: +2d6 de dano ao acertar com vantagem."],
    acoes: [ataque("Garras", "corpo a corpo", 5, "CON", "1,5 m (1 q)", "2d8+2 PERFURANTE")], bonus: [],
    companheiro: "Vantagem em testes para localizar criaturas e objetos.",
    comando: "[ADICIONA] o alvo sangra: na próxima vez que fizer ação e ação bônus no mesmo turno (até o fim da cena), sofre 1d6 ESPECIAL; +1d6 se atacar com vantagem." },
  { id: "jacare-salgado", nome: "Jacaré salgado", nd: 1, pagina: 491, tamanho: "Grande ou Médio", papel: "Complexo (Flanqueador)", pv: 30, reducao: 1, desloc: "9 m (6 q), natação",
    atributos: { for: 2, des: 0, con: 0, int: -2, sab: 2, car: 0 }, protecoes: { for: 12, des: 12, con: 10, int: 8, sab: 12, car: 10 },
    passivas: ["Flanqueador: +2d6 de dano ao acertar com vantagem."],
    acoes: [ataque("Mordida", "corpo a corpo", 4, "DES", "1,5 m (1 q)", "2d8+2 PERFURANTE", "e o alvo fica Agarrado")], bonus: [],
    companheiro: "Você fica proficiente em Furtividade (expert, se já for).",
    comando: "[ADICIONA] no acerto o alvo fica Contido; +1d6 se atacar com vantagem." },
  { id: "libelula-gigante", nome: "Libélula gigante", nd: 2, pagina: 491, tamanho: "Grande", papel: "Complexo (Cavalaria)", pv: 45, reducao: 2, desloc: "12 m (8 q), voo",
    atributos: { for: 1, des: 3, con: 1, int: 0, sab: 2, car: 0 }, protecoes: { for: 11, des: 15, con: 11, int: 10, sab: 12, car: 10 },
    passivas: ["Cavalaria: não provoca Ataques de Oportunidade."],
    acoes: [ataque("Mandíbula", "corpo a corpo", 5, "DES", "1,5 m (1 q)", "2d8+3 PERFURANTE")], bonus: [],
    companheiro: "Imune à condição Encantado.",
    comando: "[ADICIONA] você pode mover o alvo até 3 m (2 q) ou deixá-lo Caído." },
  { id: "lhabrito", nome: "Lhabrito", nd: 3, pagina: 492, tamanho: "Grande", papel: "Complexo (Bruto)", pv: 60, reducao: 2, desloc: "10,5 m (7 q), escalada",
    atributos: { for: 3, des: 2, con: 1, int: -2, sab: 0, car: 1 }, protecoes: { for: 13, des: 14, con: 11, int: 8, sab: 10, car: 11 },
    passivas: ["Bruto: dado extra de dano (já na ficha); crítico com 19–20."],
    acoes: [ataque("Cabeçada", "corpo a corpo", 5, "DES", "1,5 m (1 q)", "3d8+3 CONTUNDENTE"), ataque("Investida", "corpo a corpo", 5, "DES", "move até 10,5 m (7 q) e dá a Cabeçada", "3d8+3+1d8 CONTUNDENTE")], bonus: [],
    companheiro: "Machucado, você tem +2 nos testes de ataque.",
    comando: "[ADICIONA] +1d8 PERFURANTE; crítico com 19–20." },
  { id: "lobo", nome: "Lobo", nd: 3, pagina: 493, tamanho: "Médio", papel: "Complexo (Bruto, Flanqueador)", pv: 60, reducao: 2, desloc: "10,5 m (7 q), escalada",
    atributos: { for: 3, des: 2, con: 1, int: -2, sab: 0, car: 1 }, protecoes: { for: 13, des: 14, con: 11, int: 8, sab: 10, car: 11 },
    passivas: ["Bruto: dado extra de dano (já na ficha); crítico com 19–20.", "Flanqueador: +2d6 de dano ao acertar com vantagem."],
    acoes: [ataque("Mordida", "corpo a corpo", 5, "FOR", "1,5 m (1 q)", "3d8+3 PERFURANTE", "e o alvo fica Caído")], bonus: [],
    companheiro: "+1d6 de dano ao atacar inimigo adjacente a um aliado seu.",
    comando: "[ADICIONA] +1d6 PERFURANTE e o alvo fica Caído; crítico com 19–20." },
  { id: "mariposa-gigante", nome: "Mariposa gigante", nd: 4, pagina: 493, tamanho: "Médio", papel: "Complexo (Bruto)", pv: 75, reducao: 2, desloc: "12 m (8 q), voo",
    atributos: { for: 1, des: 4, con: 0, int: 1, sab: 3, car: 2 }, protecoes: { for: 11, des: 16, con: 10, int: 11, sab: 13, car: 12 },
    passivas: ["Bruto: dado extra de dano (já na ficha); crítico com 19–20."],
    acoes: [ataque("Asas Soníferas", "corpo a corpo", 6, "CON", "1,5 m (1 q)", "4d8+4 VENENOSO", "no crítico o alvo fica Inconsciente")], bonus: [],
    companheiro: "Imune às condições Encantado, Desorientado e Envenenado.",
    comando: "[ADICIONA] +1d12 VENENOSO; crítico com 19–20." },
  { id: "onca", nome: "Onça", nd: 2, pagina: 494, tamanho: "Médio", papel: "Complexo (Bruto, Flanqueador)", pv: 60, reducao: 2, desloc: "12 m (8 q), escalada",
    atributos: { for: 2, des: 3, con: 0, int: -2, sab: 2, car: 0 }, protecoes: { for: 12, des: 15, con: 10, int: 8, sab: 12, car: 10 },
    passivas: ["Flanqueador: +2d6 de dano ao acertar com vantagem."],
    acoes: [ataque("Mordida", "corpo a corpo", 5, "FOR", "1,5 m (1 q)", "2d8+3 PERFURANTE", "e o alvo fica Caído")], bonus: [],
    companheiro: "+1d6 de dano ao atacar inimigo adjacente a um aliado seu.",
    comando: "[ADICIONA] +1d6 PERFURANTE e o alvo fica Caído." },
  { id: "velossauro", nome: "Velossauro", nd: 4, pagina: 494, tamanho: "Grande", papel: "Complexo (Bruto, Flanqueador)", pv: 90, reducao: 3, desloc: "15 m (10 q)",
    atributos: { for: 2, des: 4, con: 0, int: 3, sab: 2, car: 0 }, protecoes: { for: 12, des: 16, con: 10, int: 15, sab: 12, car: 10 },
    passivas: ["Bruto: dado extra de dano (já na ficha); crítico com 19–20.", "Flanqueador: +3d6 de dano ao acertar com vantagem."],
    acoes: [ataque("Garras", "corpo a corpo", 6, "CON", "1,5 m (1 q)", "3d8+4 PERFURANTE + 2d6 PSÍQUICO")], bonus: [],
    companheiro: "Telepatia a até 9 m (6 q) com criaturas de INT 3 ou mais.",
    comando: "[ADICIONA] +2d8 PSÍQUICO; crítico com 19–20; +1d6 se atacar com vantagem." },
];

// 14/12: expressão de dano de uma ação ("3d8+4 PERFURANTE + 2d6 PSÍQUICO" → "3d8+4+2d6").
export function expressaoDoDanoDaFera(dano) {
  const partes = String(dano || "").match(/\d+d\d+(?:[+-]\d+(?!d))?/g);
  return partes ? partes.join("+") : null;
}

export const feraPorId = (id) => FERAS.find((x) => x.id === id) || null;

const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const tem = (f, nome) => (f?.habilidades || []).some((h) => sem(h.nome) === sem(nome));

// Quantos companheiros a ficha pode ter (0, 1 ou 2 com "Feras, no Plural").
export function vagasDeCompanheiro(f) {
  // 14/12: vale também quem tem "Comandar Companheiro" ou a trilha marcada
  // (fichas antigas sem a passiva "Companheiro Animal" na lista).
  const doCatalogo = (id) => (f?.habilidades || []).some((h) => h.catalogo === id);
  const temVinculo = tem(f, "Companheiro Animal") || tem(f, "Comandar Companheiro") || doCatalogo("tri-mestre-das-feras-companheiro-animal")
    || sem(f?.trilha) === sem("Mestre das Feras");
  if (!temVinculo) return 0;
  return tem(f, "Feras, no Plural") ? 2 : 1;
}

// ND máximo: o bônus de proficiência; com "Feras, no Plural" a partir do
// 10º nível um dos companheiros pode ser ND 5.
export function ndMaximo(f, { outro = null } = {}) {
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  if (tem(f, "Feras, no Plural") && nivelDaFicha(f) >= 10 && !(outro && (feraPorId(outro.fera)?.nd || 0) > prof)) return Math.max(prof, 5);
  return prof;
}

// Feras que esta vaga pode escolher (ND permitido; diferente do outro companheiro).
export function ferasDisponiveis(f, companheiroId = null) {
  const outro = (f?.companheiros || []).find((c) => c.id !== companheiroId) || null;
  const max = ndMaximo(f, { outro });
  return FERAS.filter((x) => x.nd <= max && x.id !== outro?.fera);
}

// Cargas de vida: + bônus de proficiência (Companheiro Animal) + atributo-chave
// de conjuração com "Cuidador de Pet". Em 0 ou menos, foge do combate.
// 16/12: com c, soma as 2 cargas da Conexão Poderosa se ela estiver nele.
export function cargasDoCompanheiro(f, c = null) {
  let n = bonusDeProficiencia(nivelDaFicha(f));
  if (tem(f, "Cuidador de Pet")) n += Math.max(0, valorDoAtributo(f, f?.atributoConjuracao || "int"));
  if (c && conexaoEm(f, c)) n += 2;
  return n;
}
export function cargasAtuais(f, c) { return Math.max(0, cargasDoCompanheiro(f, c) - (Number(c?.cargasPerdidas) || 0)); }

// ---- 16/12: talentos do Mestre das Feras que mudam o companheiro ----------
// Conexão Poderosa (p. 193) é o botão situacional da Face (f.situacoes): o
// alvo é f.conexaoCom (ou o primeiro companheiro). Enquanto ligada: +1 em
// todas as Proteções, +2 cargas e + bônus de proficiência no dano.
export const ID_CONEXAO = "tri-mestre-das-feras-conexao-poderosa";
export const FUNCOES_DE_EXPLORACAO = ["Batedor", "Caçador ou coletor", "Cartógrafo", "Guarda", "Navegador", "Suporte"];
const quantas = (f, nome) => (f?.habilidades || []).filter((h) => sem(h.nome) === sem(nome)).length;
export const temConexao = (f) => tem(f, "Conexão Poderosa") || tem(f, "Melhores Amigos");
export const conexaoLigada = (f) => efeitosDaFicha(f).some((e) => e.id === ID_CONEXAO && e.ativo);
export function alvoDaConexao(f) {
  const lista = f?.companheiros || [];
  return (lista.find((c) => c.id === f?.conexaoCom) || lista[0] || null)?.id || null;
}
export const conexaoEm = (f, c) => !!c && conexaoLigada(f) && alvoDaConexao(f) === c.id;
// Vagas do Explorador Feral (o talento pode ser escolhido mais vezes).
export const vagasDeExplorador = (f) => quantas(f, "Explorador Feral");
// Perícias em que o dono é proficiente (para o Explorador Feral escolher).
export const periciasDoDono = (f) => PERICIAS.filter((p) => grauNaPericia(f, p));

// Tudo o que os talentos mudam neste companheiro.
export function ajustesDoCompanheiro(f, c) {
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  const conexao = conexaoEm(f, c);
  const vagas = vagasDeExplorador(f);
  const explorador = (Array.isArray(c?.explorador) ? c.explorador : []).slice(0, vagas);
  const pericias = [...new Set([...(tem(f, "Chamado das Feras") ? ["Furtividade"] : []), ...explorador.map((x) => x.pericia).filter(Boolean)])];
  const notas = [];
  if (tem(f, "Cuidador de Pet")) notas.push(`Cuidador de Pet: +${Math.max(0, valorDoAtributo(f, f?.atributoConjuracao || "int"))} cargas (já somadas); seus ATAQUES contra alvo adjacente a ele causam +SAB de dano (botão na Face).`);
  if (temConexao(f)) notas.push(conexao ? `Conexão Poderosa ligada: +1 nas Proteções, +2 cargas e +${prof} de dano (já somados).` : "Conexão Poderosa: ligue (4 PE, uma cena) para +1 nas Proteções, +2 cargas e + bônus de proficiência no dano.");
  if (vagas) {
    const funcoes = explorador.map((x) => x.funcao).filter(Boolean);
    notas.push(`Explorador Feral: ${funcoes.length ? `função de ${funcoes.join(" e ")}` : `ocupa ${vagas === 1 ? "uma função" : `${vagas} funções`}`} em Cenas de Exploração; ignora terreno difícil natural.`);
  }
  if (tem(f, "Chamado das Feras")) notas.push("Chamado das Feras: proficiente em Furtividade; seus comandos ignoram VOZ.");
  if (tem(f, "Conjuração Animal")) notas.push("Conjuração Animal: suas magias com ele como alvo custam −1 PE.");
  return { conexao, prot: conexao ? 1 : 0, dano: conexao ? prof : 0, pericias, explorador, vagasExplorador: vagas, terrenoNatural: vagas > 0, notas };
}
// A fera com os números ajustados (Proteções e dano das ações).
export function feraAjustada(f, c) {
  const x = feraPorId(c?.fera);
  if (!x) return null;
  const a = ajustesDoCompanheiro(f, c);
  if (!a.prot && !a.dano) return x;
  return { ...x, protecoes: Object.fromEntries(Object.entries(x.protecoes).map(([k, v]) => [k, v + a.prot])),
    acoes: x.acoes.map((ac) => (ac.dano && ac.dano !== "—" && a.dano ? { ...ac, danoExtra: a.dano } : ac)) };
}

export function novoCompanheiro(f, fera) {
  const x = feraPorId(fera);
  return { id: `comp-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, fera, nome: x?.nome || "Companheiro", cargasPerdidas: 0, retrato: "" };
}

// Descanso: o companheiro volta e recupera as cargas.
export function companheirosAposDescanso(f) {
  const lista = f?.companheiros || [];
  return lista.some((c) => Number(c.cargasPerdidas)) ? lista.map((c) => ({ ...c, cargasPerdidas: 0 })) : null;
}

// Tamanho do token em quadrados (Grande = 2×2).
export const ladoDoToken = (fera) => (/^Grande\b/.test(feraPorId(fera)?.tamanho || "") ? 2 : 1);

// Dados que a Mesa usa para pôr o token ao lado do dono.
export function companheirosParaMesa(f) {
  return (f?.companheiros || []).filter((c) => feraPorId(c.fera)).map((c) => {
    const x = feraPorId(c.fera);
    return { id: c.id, fichaId: f.id, nome: c.nome || x.nome, fera: x.nome, url: c.retrato || null, lado: ladoDoToken(c.fera),
      cargas: { atual: cargasAtuais(f, c), max: cargasDoCompanheiro(f, c) } };
  });
}
