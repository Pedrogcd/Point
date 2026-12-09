// Equipamento inicial (Livro Básico: classes p. 132, 140, 148; antecedentes
// p. 122–128): o que vai para o Inventário com "Pôr no inventário".
// Cada linha da classe é um item fixo ou uma escolha (a)/(b).
import { ARMAS, ARMADURAS } from "./compendio.js";
import { antecedentePorNome } from "./antecedentes.js";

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
export function itensDoPacote(pacote, escolhas, novoId) {
  const nomes = pacote.linhas.flatMap((op, i) => op[Math.min(escolhas?.[i] || 0, op.length - 1)]);
  const cont = new Map();
  nomes.forEach((n) => cont.set(n, (cont.get(n) || 0) + 1));
  return [...cont].map(([nome, qtd]) => {
    const c = DO_COMPENDIO.get(nome.toLowerCase());
    return { id: novoId("item"), nome, qtd: String(qtd), vol: c && c.volume !== "—" ? String(c.volume) : "", frag: "", descritores: c && c.descritores !== "—" ? c.descritores : "", inicial: pacote.fonte };
  });
}

// Aplica na ficha: itens no fim do Equipamento, trocados somados em T$ e a
// marca de que esse pacote já foi posto.
export function porPacoteNaFicha(f, pacote, escolhas, total, novoId) {
  const itens = itensDoPacote(pacote, escolhas, novoId);
  if (pacote.devedor && total != null) itens.push({ id: novoId("item"), nome: `Dívida: T$ ${total * 10}`, qtd: "1", vol: "", frag: "", descritores: "", inicial: pacote.fonte });
  const moedas = { ...(f.moedas || {}) };
  if (total != null) moedas.t = String((Number(moedas.t) || 0) + total);
  return {
    itens: [...(Array.isArray(f.itens) ? f.itens : []), ...itens],
    moedas,
    equipamentoInicial: { ...(f.equipamentoInicial || {}), [pacote.fonte]: pacote.nome },
  };
}
