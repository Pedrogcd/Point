// Progressão automática da ficha do DoD (08/12; legado, herança e maldição
// na fase 4; Deusa e bênçãos na fase 5): ao escolher classe, trilha
// ou nível, a tabela "Progressão" mostra o que cada nível ganha (tabelas de
// classe do livro, p. 131, 139 e 147) e as habilidades fixas entram sozinhas
// na ficha: as de classe até o nível atual, as iniciais da trilha a partir do
// 2º nível e as avançadas a partir do 7º. Escolhas (estilo, façanha,
// especialidade, tradição, talentos, listas da trilha) aparecem como
// "escolhas do livro" (escolhasDaFicha). O que a ficha pôs sozinha leva automatica: true; se o
// jogador remover, o id vai para f.autoRemovidas e não volta.

import { HABILIDADES_DE_CLASSE, habilidadeParaFicha } from "./habilidades.js";
import { HABILIDADES_DE_TRILHA, trilhaParaFicha } from "./trilhas.js";
import { HABILIDADES_DE_LEGADO, legadoParaFicha } from "./legados.js";
import { HABILIDADES_DE_BENCAO, bencaoParaFicha } from "./bencaos.js";
import { magiaPorNome, paraFicha as magiaParaFicha } from "./magias.js";
import { nivelDaFicha, grauNaPericia, pedidosDaHabilidade, bonusDeProficiencia, peMaximo as peMaximoDaFicha } from "./skyfall.js";
import { MAGIAS } from "./magias.js";
import { companheirosAposDescanso } from "./companheiros.js";
import { invocacoesAposCena } from "./invocacoes.js";
import { habilidadesDoAntecedente, antecedenteParaFicha } from "./antecedentes.js";

// Artimanhas do Especialista: cada uma pede ser expert na sua perícia (p. 141).
export const PERICIA_DA_ARTIMANHA = {
  "cls-artimanha-de-apresentacao": "Apresentação", "cls-artimanha-de-aptidoes": "Aptidão", "cls-artimanha-de-arcanismo": "Arcanismo",
  "cls-artimanha-de-cultura": "Cultura", "cls-artimanha-de-diplomacia": "Diplomacia", "cls-receber-bencao": "Doutrinas",
  "cls-artimanha-de-furtividade": "Furtividade", "cls-amedrontar": "Intimidação", "cls-artimanha-de-intuicao": "Intuição",
  "cls-artimanha-de-medicina": "Medicina", "cls-sabotar-equipamento-magitec": "Magitec", "cls-artimanha-de-malandragem": "Malandragem",
  "cls-artimanha-de-manipulacao": "Manipulação", "cls-avaliar-a-natureza-do-inimigo": "Natureza", "cls-artimanha-de-percepcao": "Percepção",
  "cls-artimanha-de-preparo-fisico": "Preparo Físico",
};
const NOME_DA_CLASSE = { combatente: "Combatente", especialista: "Especialista", ocultista: "Ocultista" };
const semAcento = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/["“”]/g, "").trim().toLowerCase();
// Pré-requisito escrito no catálogo (classe, herança, nível ou outra
// habilidade); null quando não há ou quando não dá para conferir sozinho.
export function preRequisitoDe(h) {
  if (h?.prereq) return { tipo: "classe", valor: h.prereq };
  const txt = String(h?.especial || "");
  const m = /Pré-requisito:\s*([^.]+)\./i.exec(txt) || (h?.grupo === "Talento" ? /\((herança [^)]+)\)/i.exec(txt) : null);
  if (!m) return null;
  const v = m[1].trim();
  let x;
  if ((x = /^herança\s+(.+)$/i.exec(v))) return { tipo: "heranca", valor: x[1].trim() };
  if ((x = /(\d+)º nível/i.exec(v))) return { tipo: "nivel", valor: Number(x[1]) };
  if (/^(combatente|especialista|ocultista)$/i.test(v)) return { tipo: "classe", valor: v.toLowerCase() };
  if (/expert|proficien|^ter\b|^você\b/i.test(v)) return null; // depende de detalhe que a ficha não guarda
  return { tipo: "habilidade", valor: v.replace(/["“”]/g, "").trim() };
}
// Motivo para uma opção do livro ficar travada nesta ficha (ou null).
export function travaDaOpcao(f, h) {
  const p = PERICIA_DA_ARTIMANHA[h?.id];
  if (p) {
    const g = grauNaPericia(f, p);
    return g === "expert" ? null : `Precisa ser expert em ${p} (hoje: ${g === "prof" ? "proficiente" : "sem proficiência"}).`;
  }
  const r = preRequisitoDe(h);
  if (!r) return null;
  if (r.tipo === "classe") return f?.classe === r.valor ? null : `Pré-requisito: ${NOME_DA_CLASSE[r.valor] || r.valor} (a ficha é ${NOME_DA_CLASSE[f?.classe] || "sem classe"}).`;
  if (r.tipo === "heranca") return semAcento(f?.heranca) === semAcento(r.valor) ? null : `Pré-requisito: herança ${r.valor} (a ficha tem ${f?.heranca || "nenhuma"}).`;
  if (r.tipo === "nivel") return nivelDaFicha(f) >= r.valor ? null : `Pré-requisito: ${r.valor}º nível (a ficha está no ${nivelDaFicha(f)}º).`;
  const alvo = semAcento(r.valor);
  const tem = (f?.habilidades || []).some((x) => semAcento(x.nome) === alvo || new RegExp(`aprende[^.]*["“]${r.valor}["”]`, "i").test(x.efeito || ""));
  return tem ? null : `Pré-requisito: ter "${r.valor}" na ficha.`;
}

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
  const doAntecedente = habilidadesDoAntecedente(f?.antecedente).map((h) => ({ h, paraFicha: antecedenteParaFicha }));
  return [...doAntecedente, ...doLegado.map((h) => ({ h, paraFicha: legadoParaFicha })), ...daDeusa.map((h) => ({ h, paraFicha: bencaoParaFicha })), ...magias, ...daClasse.map((h) => ({ h, paraFicha: habilidadeParaFicha })), ...daTrilha.map((h) => ({ h, paraFicha: trilhaParaFicha }))];
}

// Devolve a lista de habilidades atualizada (ou null se nada mudou): tira o
// que a ficha pôs sozinha e não vale mais (trocou de classe/trilha, baixou o
// nível) e põe o que falta. Nada que o jogador pôs à mão é tocado.
export function sincronizarHabilidades(f, novoId) {
  const lista = Array.isArray(f?.habilidades) ? f.habilidades : [];
  const recusadas = new Set(f?.autoRemovidas || []);
  const alvo = habilidadesAutomaticas(f);
  const querIds = new Set(alvo.map((x) => x.h.id));
  const mantidas = lista.filter((x) => !x.automatica || x.deTalento || querIds.has(x.catalogo));
  const tem = new Set(mantidas.map((x) => x.catalogo).filter(Boolean));
  const novas = alvo.filter((x) => !tem.has(x.h.id) && !recusadas.has(x.h.id)).map((x) => ({ ...x.paraFicha(x.h, novoId), automatica: true }));
  if (!novas.length && mantidas.length === lista.length) return null;
  return [...mantidas, ...novas];
}

// 12/12: magias que um talento/habilidade ensina ("aprende 'Luz' e 'Presas'").
// Entram sozinhas quando a habilidade está na ficha (venha sozinha ou à mão)
// e saem se ela sair. Nota: elemento ou detalhe que o texto fixa.
export const MAGIAS_DA_HABILIDADE = {
  "leg-humani-mauna-caravela": [["Luz"], ["Presas"]],
  "leg-humani-mauna-iguana": [["Raio Elemental", "elemento terra"], ["Alarme"]],
  "leg-humani-mauna-polvo": [["Mãos Mágicas"], ["Escuridão"]],
  "leg-humani-mauna-tubarao": [["Marca de Sangue"], ["Infligir Ferimentos"]],
  "leg-tatsunoko-criado-para-matar": [["Transmutar em Arma"]],
  "leg-urodelo-em-guarda-constante": [["Barreira de Proteção"], ["Alarme"]],
  "leg-gorgon-envenenar-corpo-e-mente": [["Raio Elemental", "elemento terra"], ["Corrente Psiônica"]],
  "tri-artesao-de-guilda-artesao-arcano": [["Reparar"], ["Transmutar em Arma"]],
  "tri-cavaleiro-toptero-efeito-libelula": [["Tufão", "só conjurável montado na libélula"]],
  "tri-herdeiro-ancestral-linhagem-celeste": [["Curar Ferimentos", "+0 PE [MUDA]: ataque RADIANTE (Linhagem Celeste)"]],
  "tri-pactuado-disparador-arcano": [["Disparo Arcano"]],
  "leg-querub-canto-inspirador": [["Inspiração Heroica", "custa −1 PE (Canto Inspirador)"]],
};
export function magiasDeTalentos(f) {
  const out = [];
  const vistas = new Set();
  for (const h of Array.isArray(f?.habilidades) ? f.habilidades : []) {
    for (const [nome, nota] of MAGIAS_DA_HABILIDADE[h.catalogo] || []) {
      const m = magiaPorNome(nome);
      if (!m || vistas.has(m.id)) continue;
      vistas.add(m.id);
      out.push({ m, talento: h.catalogo, nomeTalento: h.nome, nota });
    }
    // 12/12: magias escolhidas no cartão do talento (ESCOLHAS_DE_MAGIA).
    for (const p of pedidosDaHabilidade(f, h).filter((x) => x.tipo === "magia")) {
      const ids = Array.isArray(h.escolhas?.[p.id]) ? h.escolhas[p.id].slice(0, p.quantos || 99) : [];
      for (const idM of ids) {
        const m = MAGIAS.find((x) => x.id === idM);
        if (!m || vistas.has(m.id)) continue;
        vistas.add(m.id);
        out.push({ m, talento: h.catalogo, nomeTalento: h.nome, nota: "escolhida" });
      }
    }
  }
  return out;
}
export function sincronizarMagiasDeTalentos(f, novoId) {
  const lista = Array.isArray(f?.habilidades) ? f.habilidades : [];
  const recusadas = new Set(f?.autoRemovidas || []);
  const alvo = magiasDeTalentos(f);
  const quer = new Set(alvo.map((x) => x.m.id));
  const mantidas = lista.filter((x) => !x.deTalento || quer.has(x.catalogo));
  const tem = new Set(mantidas.map((x) => x.catalogo).filter(Boolean));
  const novas = alvo.filter((x) => !tem.has(x.m.id) && (!recusadas.has(x.m.id) || x.nota === "escolhida")).flatMap((x) => magiaParaFicha(x.m, novoId)
    .map((y, i) => ({ ...y, automatica: true, deTalento: x.talento, ...(i === 0 ? { de: `${x.nomeTalento}${x.nota ? ` · ${x.nota}` : ""}` } : {}) })));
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

// 12/12: quantas escolhas cada lista da trilha dá nesta ficha. "A cada aumento
// do bônus de proficiência" = +1 no 5º e +1 no 9º nível (bônus 2 → 3 → 4).
// Talentos que dão "mais um(a)" somam (repetíveis contam cada cópia). null =
// sem conta fixa (trecos, habilidades de reanimado).
export function quantosDaTrilha(f, grupo) {
  const aumentos = Math.max(0, bonusDeProficiencia(nivelDaFicha(f)) - 2);
  const qtos = (id) => (f?.habilidades || []).filter((h) => h.catalogo === id).length;
  const tem = (id) => qtos(id) > 0;
  switch (grupo) {
    case "Linhagem": return 1;
    case "Fórmula": return 2 + aumentos;
    case "Catalisador": return 1 + aumentos;
    case "Comando tóptero": return 2 + (tem("cls-combate-montado") ? 1 : 0) + aumentos;
    case "Técnica secreta": return 2 + aumentos + qtos("tri-guerreiro-koi-tecnica-refinada");
    case "Ativação especial": { const d = qtos("tri-mestre-das-armas-descritivo-ativado"); return 2 + aumentos + (tem("tri-mestre-das-armas-manobras-adicionais") ? 2 : 0) + (d ? d + 1 : 0); }
    case "Invocação de pacto": return 2 + aumentos + (tem("tri-pactuado-pacto-reforcado") ? 1 : 0) + qtos("tri-pactuado-invocacao-adicional");
    case "Protótipo": return 1 + (tem("tri-magitecnico-magitec-senior") ? 1 : 0) + qtos("tri-magitecnico-prototipo-adicional");
    case "Protótipo avançado": return tem("tri-magitecnico-magitec-senior") ? 1 : 0;
    case "Treco diferenciado": return tem("tri-vendedor-ambulante-estoque-ampliado") ? 1 : 0;
    default: return null;
  }
}

// 09/12: escolhas do livro. Cada "vaga" diz o que a ficha pode escolher
// (estilo, façanhas, especialidade, tradição, talentos, listas da trilha e
// do legado), de onde vêm as opções, quantas são e em que nível(is) da
// tabela ela aparece; `de` liga a vaga à habilidade que fala da escolha.
// Cada opção { h, paraFicha }; `escolhidas` são os itens do catálogo já na
// ficha que contam para a vaga (cada um conta numa vaga só).
export function escolhasDaFicha(f) {
  const n = nivelDaFicha(f);
  const c = f?.classe;
  const vagas = [];
  const daClasse = (pred) => HABILIDADES_DE_CLASSE.filter((h) => h.classe === c && pred(h.grupo)).map((h) => ({ h, paraFicha: habilidadeParaFicha }));
  const daTrilha = (pred) => (f?.trilha ? HABILIDADES_DE_TRILHA.filter((h) => h.trilha === f.trilha && pred(h.grupo)).map((h) => ({ h, paraFicha: trilhaParaFicha })) : []);
  const doLegado = (nome, pred) => (nome ? HABILIDADES_DE_LEGADO.filter((h) => h.legado === nome && pred(h)).map((h) => ({ h, paraFicha: legadoParaFicha })) : []);
  const talentosDeLegado = [...doLegado(f?.legado, (h) => h.grupo === "Talento"), ...doLegado(f?.maldicao, (h) => h.grupo === "Talento")];
  const t = TABELAS_DE_CLASSE[c];
  const niveisCom = (re) => (t ? t.ganhos.map((g, i) => (re.test(g) ? i + 1 : null)).filter(Boolean) : []);
  const ate = (lista) => lista.filter((x) => x <= n);
  if (talentosDeLegado.length) vagas.push({ id: "talento-de-legado", rotulo: "Talento de Legado", quantos: 1, niveis: [1], opcoes: talentosDeLegado, origem: "legado" });
  if (f?.legado === "Gnomo") {
    vagas.push({ id: "herancas-gnomicas", rotulo: "Heranças Gnômicas (1 maior + 2 menores, ou 2 maiores)", quantos: 3, niveis: [1], de: "leg-gnomo-herancas-gnomicas", origem: "legado",
      opcoes: doLegado("Gnomo", (h) => h.grupo === "Herança maior" || h.grupo === "Herança menor") });
  }
  if (f?.legado === "Humani") {
    vagas.push({ id: "mauna-maior", rotulo: "Maúna Maior (talento Maúna)", quantos: 1, niveis: [1], de: "leg-humani-mauna-maior", origem: "legado",
      opcoes: doLegado("Humani", (h) => h.grupo === "Talento" && /Maúna/i.test(h.nome)), ...(f.habilidades || []).some((x) => x.catalogo === "leg-humani-mauna-maior") ? {} : { so: "com Maúna Maior" } });
  }
  if (c === "combatente") {
    const facanhas = Number((recursosDaClasse(f).find(([k]) => k === "Façanhas de Combate") || [])[1]) || 1;
    vagas.push({ id: "estilo", rotulo: "Estilo de Combate", quantos: 1, niveis: [1], de: "cls-facanhas-de-combate", origem: "classe", opcoes: daClasse((g) => g === "Estilo de combate") });
    vagas.push({ id: "facanhas", rotulo: "Façanhas de Combate", quantos: facanhas, niveis: [1, 4, 7, 10], de: "cls-facanhas-de-combate", origem: "classe", opcoes: daClasse((g) => g === "Façanha de combate") });
    if (n >= 9) vagas.push({ id: "estilo-avancado", rotulo: "Estilo de Combate Avançado", quantos: 1, niveis: [9], origem: "classe", opcoes: daClasse((g) => g === "Estilo de combate avançado") });
  }
  if (c === "especialista") {
    vagas.push({ id: "especialidade", rotulo: "Especialidade", quantos: 1, niveis: [1], origem: "classe", opcoes: daClasse((g) => g === "Especialidade") });
    vagas.push({ id: "artimanhas", rotulo: "Artimanhas (das perícias em que é expert)", quantos: null, niveis: [1], de: "cls-artimanhas", origem: "classe", opcoes: daClasse((g) => g === "Artimanha") });
    const esp = ate(niveisCom(/Talento Especializado/));
    if (esp.length) vagas.push({ id: "talento-especializado", rotulo: "Talento Especializado (talento de trilha)", quantos: esp.length, niveis: niveisCom(/Talento Especializado/), de: "cls-talento-especializado", origem: "trilha", opcoes: daTrilha((g) => g === "Talento") });
  }
  // Estilo Marcial (Elfe, Corte do Inverno): um Estilo de Combate do Combatente.
  if ((f?.habilidades || []).some((x) => x.catalogo === "leg-elfe-estilo-marcial")) {
    vagas.push({ id: "estilo-marcial", rotulo: "Estilo Marcial (Estilo de Combate)", quantos: 1, niveis: [1], de: "leg-elfe-estilo-marcial", origem: "legado",
      opcoes: HABILIDADES_DE_CLASSE.filter((h) => h.classe === "combatente" && h.grupo === "Estilo de combate").map((h) => ({ h, paraFicha: habilidadeParaFicha })) });
  }
  if (c === "ocultista") vagas.push({ id: "tradicao", rotulo: "Tradição Ocultista", quantos: 1, niveis: [1], de: "cls-ocultismo", origem: "classe", opcoes: daClasse((g) => g === "Tradição ocultista") });
  if (f?.trilha && n >= NIVEL_DA_TRILHA) {
    const extras = [...new Set(HABILIDADES_DE_TRILHA.filter((h) => h.trilha === f.trilha && !["Inicial", "Avançada", "Talento"].includes(h.grupo)).map((h) => h.grupo))];
    extras.forEach((g) => {
      const de = { "Linhagem": "tri-herdeiro-ancestral-sangue-ancestral", "Protótipo": "tri-magitecnico-prototipista" }[g];
      const avancado = /avançad/i.test(g);
      if (avancado && n < NIVEL_DA_TRILHA_AVANCADA) return;
      const q = quantosDaTrilha(f, g);
      if (q === 0) return; // lista que só um talento abre (Protótipo avançado, Treco diferenciado)
      vagas.push({ id: `trilha-${g}`, rotulo: `${g[0].toUpperCase()}${g.slice(1)} (${f.trilha})`, quantos: q, niveis: [avancado ? NIVEL_DA_TRILHA_AVANCADA : NIVEL_DA_TRILHA], ...(de ? { de } : {}), origem: "trilha", opcoes: daTrilha((x) => x === g) });
    });
  }
  const adq = ate(niveisCom(/Talento Adquirido/));
  if (adq.length) {
    vagas.push({ id: "talento-adquirido", rotulo: "Talento Adquirido (classe, trilha, legado ou maldição)", quantos: adq.length, niveis: niveisCom(/Talento Adquirido/), origem: "talento",
      opcoes: [...daClasse((g) => /^Talento de /.test(g)), ...daTrilha((g) => g === "Talento"), ...talentosDeLegado] });
  }
  // Quem já está na ficha conta em uma vaga só, na ordem acima.
  const naFicha = new Set((f?.habilidades || []).map((x) => x.catalogo).filter(Boolean));
  const usados = new Set();
  for (const v of vagas) {
    const ids = v.opcoes.map((o) => o.h.id).filter((id) => naFicha.has(id) && !usados.has(id));
    v.escolhidas = v.quantos ? ids.slice(0, v.quantos) : ids;
    v.escolhidas.forEach((id) => usados.add(id));
  }
  return vagas.filter((v) => v.opcoes.length && !v.so);
}

// 12/12: usos limitados ("uma vez por descanso", "uma vez por cena").
// Contador na ficha: f.usosGastos[h.id] = quantos já gastou. Volta no
// descanso (ou no fim da cena, para os "por cena"). Quantos: base,
// +1 por aumento do bônus de proficiência (porAumento) ou por nível.
const POR_RODADA = { recarga: "rodada", base: 1 };
const POR_CENA = { recarga: "cena", base: 1 };
const POR_DESCANSO = { recarga: "descanso", base: 1 };
export const USOS_DA_HABILIDADE = {
  "leg-humani-mortalha-energizante": POR_DESCANSO,
  "leg-tora-teimosia": POR_DESCANSO,
  "leg-urodelo-regenerar-ferimentos": POR_DESCANSO,
  "leg-aetherideo-combustivel-arcano": POR_DESCANSO,
  "leg-retornado-virar-uma-pilha-de-ossos": POR_DESCANSO,
  "leg-gorgon-olhar-petrificante": { recarga: "longo", base: 1 },
  "tri-elementalista-recarga-elemental": { recarga: "descanso", base: 1, porAumento: true },
  "cls-convergencia-estelar": { recarga: "descanso", base: 1, porNivel: [[7, 2], [11, 3]] },
  // 13/12: até o bônus de proficiência por rodada, +1 PE a cada uso na mesma rodada.
  "tri-pugilista-rapido-como-um-raio": { recarga: "rodada", base: 0, porProf: true, custoPorUso: 1 },
  // 13/12: "uma vez por rodada" / "uma vez por turno" (zera no fim do seu turno).
  "cls-tente-de-novo": POR_RODADA,
  "cls-ataque-especializado": POR_RODADA,
  "cls-inspirar-atraves-das-palavras": POR_RODADA,
  "cls-resistir-com-unhas-e-dentes": POR_RODADA,
  "cls-magia-ligeira": POR_RODADA,
  "tri-assassino-encarada-mortifera": POR_RODADA,
  "tri-malandro-bater-e-correr": POR_RODADA,
  "tri-necromante-invocador-especializado": POR_RODADA,
  "leg-anuro-linguada-mortal": POR_RODADA,
  "leg-tatsunoko-mini-guardiao-draconico": POR_RODADA,
  "leg-naga-mudar-a-forma-da-serpente": POR_RODADA,
  "leg-querub-canto-angelical": POR_RODADA,
  "detonacao-ruidosa": POR_RODADA,
  "leg-sanguir-modificar-com-sangue": POR_CENA,
  "leg-petalin-metamorfose-de-seiva": POR_CENA,
  "leg-jotun-transformar-em-bloco": POR_CENA,
  "leg-retornado-fluxo-de-memorias-passadas": POR_CENA,
  "tri-elementalista-expandir-aura-elemental": POR_CENA,
  "tri-guerreiro-koi-invocacao-carpal": POR_CENA,
  "tri-magitecnico-empoderamento-magitec": POR_CENA,
  "tri-necromante-armadura-de-ossos": POR_CENA,
  "cls-surto-de-adrenalina": POR_CENA,
  "cls-ataque-carregado": POR_CENA,
};
export const ROTULO_DA_RECARGA = { rodada: "por rodada", cena: "por cena", descanso: "por descanso", longo: "por descanso longo" };
// Melancolias dos legados: "uma vez por cena, ganha 1 ponto de catarse".
export function regraDeUsos(catalogo) {
  if (!catalogo) return null;
  if (USOS_DA_HABILIDADE[catalogo]) return USOS_DA_HABILIDADE[catalogo];
  if (/^leg-.+-melancolia-/.test(catalogo)) return { ...POR_CENA, catarse: 1 };
  return null;
}
export function usosDaHabilidade(f, h) {
  const u = regraDeUsos(h?.catalogo);
  if (!u) return null;
  const nivel = nivelDaFicha(f);
  let max = u.base;
  if (u.porAumento) max += Math.max(0, bonusDeProficiencia(nivel) - 2);
  if (u.porProf) max += bonusDeProficiencia(nivel);
  for (const [n, v] of u.porNivel || []) if (nivel >= n) max = v;
  const gastos = Math.min(max, Math.max(0, Number(f?.usosGastos?.[h.id]) || 0));
  return { max, gastos, restantes: max - gastos, recarga: u.recarga, rotulo: ROTULO_DA_RECARGA[u.recarga], catarse: u.catarse || 0, custoExtra: (u.custoPorUso || 0) * gastos };
}
// Recargas que cada pausa devolve: o descanso longo também conta como
// descanso e como fim de cena; a cena de descanso também fecha a cena.
const DEVOLVE = { rodada: ["rodada"], cena: ["rodada", "cena"], descanso: ["rodada", "cena", "descanso"], longo: ["rodada", "cena", "descanso", "longo"] };
// Fim do seu turno ("Próximo turno" da ficha ou da Mesa): zera os usos por rodada. null se nada muda.
export function usosAposTurno(f) {
  const antes = f?.usosGastos || {};
  const depois = usosAposDescanso(f, "rodada");
  return Object.keys(depois).length === Object.keys(antes).length ? null : depois;
}
// A Cena de Descanso (e o descanso longo) também enche os PE (12/12, Pedro).
export function descansoDaFicha(f, tipo) {
  const descanso = tipo === "descanso" || tipo === "longo";
  // 14/12: no descanso o companheiro animal volta e recupera as cargas.
  const companheiros = descanso ? companheirosAposDescanso(f) : null;
  // 14/12: invocações de uma cena somem no fim da cena (e no descanso).
  const invocacoes = invocacoesAposCena(f, tipo);
  return { usosGastos: usosAposDescanso(f, tipo), ...(descanso ? { pe: peMaximoDaFicha(f) } : {}), ...(companheiros ? { companheiros } : {}), ...(invocacoes ? { invocacoes } : {}) };
}
export function usosAposDescanso(f, tipo) {
  const vale = new Set(DEVOLVE[tipo] || []);
  const gastos = { ...(f?.usosGastos || {}) };
  for (const h of f?.habilidades || []) {
    const u = regraDeUsos(h.catalogo);
    if (u && vale.has(u.recarga)) delete gastos[h.id];
  }
  return gastos;
}

// 12/12: armas naturais de legado viram um ataque na ficha enquanto a
// habilidade estiver lá (sai junto com ela). Tipo de dano: escolhido no
// cartão da habilidade (h.tipoNatural); sem escolha, o primeiro da lista.
export const ARMAS_NATURAIS = {
  "leg-herculen-chifres-metalicos": { nome: "Chifres Metálicos", dano: "1d8", descritores: "ARMA, LEVE, LETAL", tipos: ["Contundente", "Perfurante", "Cortante"] },
  "leg-jotun-armas-osseas": { nome: "Armas Ósseas", dano: "1d10", descritores: "ARMA, PESADA, LETAL", tipos: ["Contundente", "Perfurante", "Cortante"] },
  "leg-gnomo-dentes-afiados": { nome: "Dentes Afiados", dano: "1d6", descritores: "ARMA, LEVE, LETAL", tipos: ["Perfurante"] },
};
export function tipoDaArmaNatural(h) {
  const d = ARMAS_NATURAIS[h?.catalogo];
  if (!d) return null;
  return d.tipos.includes(h.tipoNatural) ? h.tipoNatural : d.tipos[0];
}
// 13/12: Combate Desarmado (Combatente) e Punhos de Ferro (Pugilista) dão o
// "Ataque desarmado" ARMA, CONTUNDENTE, LEVE, proficiente: 1d6, ou 1d8 com os dois.
const DA_DESARMADO = ["cls-combate-desarmado", "tri-pugilista-punhos-de-ferro"];
export function ataqueDesarmadoDaFicha(f) {
  const n = DA_DESARMADO.filter((id) => (f?.habilidades || []).some((h) => h.catalogo === id)).length;
  return n ? { dano: n >= 2 ? "1d8" : "1d6" } : null;
}
export function sincronizarArmasNaturais(f, novoId) {
  const ataques = Array.isArray(f?.ataques) ? f.ataques : [];
  const habs = (f?.habilidades || []).filter((h) => ARMAS_NATURAIS[h.catalogo]);
  const ids = new Set(habs.map((h) => h.id));
  const desarmado = ataqueDesarmadoDaFicha(f);
  if (desarmado) ids.add("desarmado");
  let mudou = false;
  const out = ataques.flatMap((a) => {
    if (!a.natural || ids.has(a.natural)) return [a];
    mudou = true;
    // Desarmado que já existia à mão volta como era; o criado sozinho sai.
    if (a.original) { const { natural, original, ...resto } = a; return [{ ...resto, ...original }]; }
    return [];
  }).map((a) => {
    const h = a.natural && habs.find((x) => x.id === a.natural);
    const tipo = h && tipoDaArmaNatural(h);
    if (h && a.tipoDano !== tipo) { mudou = true; return { ...a, tipoDano: tipo }; }
    if (a.natural === "desarmado" && a.dano !== desarmado.dano) { mudou = true; return { ...a, dano: desarmado.dano }; }
    return a;
  });
  // Desarmado: adota o "Ataque desarmado" feito à mão (ou do compêndio) em vez de duplicar.
  if (desarmado && !out.some((a) => a.natural === "desarmado")) {
    const i = out.findIndex((a) => !a.natural && /^ataque desarmado$/i.test(String(a.nome || "").trim()));
    const novo = { nome: "Ataque desarmado", natural: "desarmado", atributo: "for", proficiente: true, dano: desarmado.dano, tipoDano: "Contundente", alcance: "1,5 m", descritores: "ARMA, CONTUNDENTE, LEVE" };
    if (i >= 0) {
      const o = out[i];
      out[i] = { ...o, ...novo, atributo: o.atributo || "for", original: { dano: o.dano ?? "", tipoDano: o.tipoDano ?? "", proficiente: !!o.proficiente, descritores: o.descritores ?? "" } };
    }
    else out.push({ id: novoId("atk"), ...novo });
    mudou = true;
  }
  for (const h of habs) {
    if (out.some((a) => a.natural === h.id)) continue;
    const d = ARMAS_NATURAIS[h.catalogo];
    out.push({ id: novoId("atk"), nome: d.nome, natural: h.id, atributo: "for", proficiente: true, dano: d.dano, tipoDano: tipoDaArmaNatural(h), alcance: "1,5 m", descritores: d.descritores });
    mudou = true;
  }
  return mudou ? out : null;
}
