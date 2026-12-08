// Progressão automática da ficha do DoD (08/12; legado, herança e maldição
// na fase 4; Deusa e bênçãos na fase 5): ao escolher classe, trilha
// ou nível, a tabela "Progressão" mostra o que cada nível ganha (tabelas de
// classe do livro, p. 131, 139 e 147) e as habilidades fixas entram sozinhas
// na ficha: as de classe até o nível atual, as iniciais da trilha a partir do
// 2º nível e as avançadas a partir do 7º. Escolhas (estilo, façanha,
// especialidade, tradição, talentos, listas da trilha) continuam no
// "+ Habilidade". O que a ficha pôs sozinha leva automatica: true; se o
// jogador remover, o id vai para f.autoRemovidas e não volta.

import { HABILIDADES_DE_CLASSE, habilidadeParaFicha } from "./habilidades.js";
import { HABILIDADES_DE_TRILHA, trilhaParaFicha } from "./trilhas.js";
import { HABILIDADES_DE_LEGADO, legadoParaFicha } from "./legados.js";
import { HABILIDADES_DE_BENCAO, bencaoParaFicha } from "./bencaos.js";
import { magiaPorNome, paraFicha as magiaParaFicha } from "./magias.js";
import { nivelDaFicha } from "./skyfall.js";

export const NIVEL_DA_TRILHA = 2;
export const NIVEL_DA_TRILHA_AVANCADA = 7;

// O que cada nível dá, por classe (12 níveis).
export const TABELAS_DE_CLASSE = {
  combatente: {
    ganhos: ["Ataque Poderoso (1d6), Estilo de Combate, Façanhas de Combate", "Trilha", "Só um Arranhão", "Talento Adquirido", "Ataque em Sequência",
      "Talento Adquirido (2)", "Trilha Avançada", "Talento Adquirido (3)", "Estilo de Combate Avançado", "Talento Adquirido (4)", "Ataque em Sequência (2)", "Talento Adquirido (5)"],
    recursos: (n) => [
      ["Façanhas de Combate", String([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4][n - 1])],
      ["Ataque Poderoso", ["Ampliar 15+ (1d6)", "Ampliar 15+ (1d6)", "Ampliar 15+ (1d8)", "Ampliar 15+ (1d8)", "Ampliar 15+ (1d8)", "Ampliar 12+ (1d8)", "Ampliar 12+ (1d8)", "Ampliar 12+ (1d8)", "Ampliar 12+ (1d10)", "Ampliar 12+ (1d10)", "Ampliar 12+ (1d10)", "Ampliar 10+ (1d10)"][n - 1]],
    ],
  },
  especialista: {
    ganhos: ["Ataque Especializado, Especialidade, Artimanhas", "Trilha", "Ação Ardilosa", "Talento Adquirido", "Talento Especializado (1), Cambalhota!",
      "Talento Adquirido (2)", "Trilha Avançada, Evasão Especializada", "Talento Adquirido (3)", "Talento Especializado (2)", "Talento Adquirido (4)", "Talento Especializado (3)", "Talento Adquirido (5)"],
    recursos: (n) => [["Ataque Especializado", ["1d6", "1d6", "1d6", "1d8", "1d8", "1d8", "1d8", "1d10", "1d10", "1d10", "1d10", "1d12"][n - 1]]],
  },
  ocultista: {
    ganhos: ["Ocultismo, Conexão Superficial, Tradição Ocultista", "Trilha", "Vislumbre Arcano (1 uso)", "Talento Adquirido", "Conexão Rasa",
      "Talento Adquirido (2)", "Trilha Avançada, Vislumbre Arcano (2 usos)", "Talento Adquirido (3)", "Conexão Profunda", "Talento Adquirido (4)", "Vislumbre Arcano (3 usos)", "Talento Adquirido (5)"],
    recursos: (n) => [
      ["Truques conhecidos", String([3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5][n - 1])],
      ["Camada de magia", n >= 9 ? "Profunda" : n >= 5 ? "Rasa" : "Superficial"],
    ],
  },
};

// Texto de "Característica ganha" de um nível, com o nome da trilha.
export function ganhoDoNivel(f, nivel) {
  const t = TABELAS_DE_CLASSE[f?.classe];
  if (!t) return nivel === NIVEL_DA_TRILHA ? "Trilha" : nivel === NIVEL_DA_TRILHA_AVANCADA ? "Trilha Avançada" : "";
  const trilha = f?.trilha ? ` (${f.trilha})` : "";
  return t.ganhos[nivel - 1].replace(/Trilha Avançada|Trilha(?! Avançada)/, (x) => `${x}${trilha}`);
}

export function recursosDaClasse(f) {
  const t = TABELAS_DE_CLASSE[f?.classe];
  return t ? t.recursos(nivelDaFicha(f)) : [];
}

const nivelDoGrupo = (g) => { const m = /^Nível (\d+)/.exec(g || ""); return m ? Number(m[1]) : null; };

// Itens do catálogo que a ficha deve ter pela classe, trilha e nível.
export function habilidadesAutomaticas(f) {
  const n = nivelDaFicha(f);
  const daClasse = HABILIDADES_DE_CLASSE.filter((h) => h.classe === f?.classe && nivelDoGrupo(h.grupo) != null && nivelDoGrupo(h.grupo) <= n);
  const daTrilha = f?.trilha ? HABILIDADES_DE_TRILHA.filter((h) => h.trilha === f.trilha
    && ((h.grupo === "Inicial" && n >= NIVEL_DA_TRILHA) || (h.grupo === "Avançada" && n >= NIVEL_DA_TRILHA_AVANCADA))) : [];
  const mesma = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  const doLegado = HABILIDADES_DE_LEGADO.filter((h) => (f?.legado && h.legado === f.legado && (h.grupo === "Legado" || (h.heranca && mesma(h.heranca, f.heranca))))
    || (f?.maldicao && h.legado === f.maldicao && h.grupo === "Maldição"));
  const minhas = new Set(Array.isArray(f?.bencaos) ? f.bencaos : []);
  const daDeusa = f?.deusa ? HABILIDADES_DE_BENCAO.filter((h) => h.deusa === f.deusa
    && ((h.grupo === "Bênçãos" && minhas.has(h.bencao)) || (h.grupo === "Canalizar Divindade" && f.trilha === "Devoto" && n >= NIVEL_DA_TRILHA))) : [];
  const magias = daDeusa.map((h) => h.magia && magiaPorNome(h.magia)).filter(Boolean).map((m) => ({ h: { ...m, deusa: f.deusa }, paraFicha: (x, id) => magiaParaFicha(m, id)[0] }));
  return [...doLegado.map((h) => ({ h, paraFicha: legadoParaFicha })), ...daDeusa.map((h) => ({ h, paraFicha: bencaoParaFicha })), ...magias, ...daClasse.map((h) => ({ h, paraFicha: habilidadeParaFicha })), ...daTrilha.map((h) => ({ h, paraFicha: trilhaParaFicha }))];
}

// Devolve a lista de habilidades atualizada (ou null se nada mudou): tira o
// que a ficha pôs sozinha e não vale mais (trocou de classe/trilha, baixou o
// nível) e põe o que falta. Nada que o jogador pôs à mão é tocado.
export function sincronizarHabilidades(f, novoId) {
  const lista = Array.isArray(f?.habilidades) ? f.habilidades : [];
  const recusadas = new Set(f?.autoRemovidas || []);
  const alvo = habilidadesAutomaticas(f);
  const querIds = new Set(alvo.map((x) => x.h.id));
  const mantidas = lista.filter((x) => !x.automatica || querIds.has(x.catalogo));
  const tem = new Set(mantidas.map((x) => x.catalogo).filter(Boolean));
  const novas = alvo.filter((x) => !tem.has(x.h.id) && !recusadas.has(x.h.id)).map((x) => ({ ...x.paraFicha(x.h, novoId), automatica: true }));
  if (!novas.length && mantidas.length === lista.length) return null;
  return [...mantidas, ...novas];
}

// Lista de nomes que a ficha preencheu, para mostrar na folha de classe.
export function resumoAutomatico(f) {
  const alvo = habilidadesAutomaticas(f);
  return {
    classe: alvo.filter((x) => x.h.classe).map((x) => x.h.nome),
    inicial: alvo.filter((x) => x.h.trilha && x.h.grupo === "Inicial").map((x) => x.h.nome),
    avancada: alvo.filter((x) => x.h.trilha && x.h.grupo === "Avançada").map((x) => x.h.nome),
    legado: alvo.filter((x) => x.h.legado).map((x) => x.h.nome),
    bencao: alvo.filter((x) => x.h.deusa).map((x) => x.h.nome),
  };
}
