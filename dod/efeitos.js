// Efeitos numéricos de legados, trilhas, classes e bênçãos na ficha do DoD
// (09/12). Cada efeito vale quando a habilidade está em Habilidades & Magias
// (pelo id do catálogo ou pelo nome exato), venha sozinha ou à mão.
//
// Efeitos fixos valem sempre. Os situacionais ("situacao") só valem quando a
// pessoa liga o botão na folha Face (f.situacoes), porque dependem do que
// acontece na cena (ficou parado, está em fluidez, sacou a arma...).
//
// Campos (números, ou função do contexto { n, prof, attr(id) }):
//   pv            PV máximo
//   reducao       redução de dano
//   protFisicas   Proteções de FOR, DES e CON;  protMentais  INT, SAB e CAR
//   prot          { des: 1 } — Proteção específica
//   desloc        metros de deslocamento
//   iniciativaDados "1d6";  iniciativaAtributo "sab"
//   acerto        bônus no acerto de ATAQUES
//   danoArma      dados/valor a mais no dano de ATAQUES com arma
//   danoAtaque    dados/valor a mais no dano de qualquer ATAQUE
//   atributoArma  "car" ou "chave": atributo dos ATAQUES com arma (no lugar de FOR/DES)
//   atributoAtaques "chave": atributo de todos os ATAQUES
//   atributoTestes  "chave": atributo de todos os testes de atributo
//   protMentaisAtributo "chave": Proteções mentais usam o atributo-chave
//   pvTemp        PV temporários dados ao ligar
//   protMinFisicas Proteções físicas não ficam abaixo deste valor (Pele-casca)
//   deslocDobra   dobra o deslocamento total (Velocidade de Enoch)
//
// Ligações entre efeitos (10/12):
//   nomeDe    nome do item do catálogo, quando o efeito tem outro nome
//   de        id do item do catálogo (padrão: o próprio id; vários efeitos podem
//             vir do mesmo item, como as opções do Dispositivo de Proteção)
//   depende   liga junto com outro efeito (técnicas que valem "em fluidez"); se
//             a ficha não tem o efeito-pai, ganha botão próprio
//   escolha   opção que só aparece com o efeito-pai ligado (características
//             da Forma Híbrida, modificações pagas da Fluidez)
//   exclusivo grupo em que só uma opção fica ligada
//   danoSe    { descritores, tipos, casa, valor }: dano a mais só em ATAQUES com
//             um desses descritores ou tipos de dano (Linhagem Demoníaca), ou
//             quando casa(atk, ctx) for verdade (ctx.atributo = atributo do ataque)
//   acertoSe  { descritores, arma, valor }: bônus no acerto só em ATAQUES com
//             um desses descritores (sem acento: "DISPARAV" casa "DISPARÁVEL")
//             ou, com arma: true, só nos ATAQUES com arma (11/12)
//   tipoDano  muda o tipo do dano das rolagens (Linhagem Celeste)
//   expira    desliga sozinho na troca de turno (Mesa "Próximo" ou botão
//             "Próximo turno" da ficha): "inicio" no começo do seu turno,
//             "fim" no fim do seu turno, "comandante" no começo do turno de
//             quem deu o efeito (f.comandoDe; sem ele, no começo do seu)
//             e "cena" no fim do combate (limpar a ordem de turno da Mesa),
//             que também desliga todos os de turno
//   recebido  efeito que outra ficha dá (Comando Tático do Comandante): fica
//             na ficha do alvo, com o bônus do comandante em f.comandoBonus;
//             o valor é o id do talento do Comandante que permite a opção

import { efeitosDosItens } from "./itensMagicos.js";
import { ARMAS, ARMADURAS } from "./compendio.js";

// 16/12: só uma arma de uma mão equipada e nada mais nas mãos (escudo, outra
// arma, arma de duas mãos). Itens fora do compêndio não contam.
const ARMAS_POR_NOME = new Map(ARMAS.flatMap((g) => g.itens).filter((a) => a.nome !== "Ataque desarmado").map((a) => [a.nome.toLowerCase(), a]));
export function umaArmaNumaMao(f) {
  let maos = 0, armas = 0;
  for (const x of Array.isArray(f?.itens) ? f.itens : []) {
    if (x?.estado !== "equipado") continue;
    const n = String(x.nome || "").trim().toLowerCase();
    const escudo = ARMADURAS.itens.some((a) => a.tipo === "Escudo" && n.startsWith(a.nome.toLowerCase()));
    const arma = !escudo && (ARMAS_POR_NOME.get(n) || [...ARMAS_POR_NOME.values()].find((a) => n.startsWith(`${a.nome.toLowerCase()} `)));
    if (!arma && !escudo) continue;
    const q = Math.max(1, Math.round(Number(x.qtd) || 1));
    maos += (escudo ? 1 : Number(arma.maos) || 1) * q;
    if (arma) armas += q;
  }
  return armas === 1 && maos === 1;
}

export const FISICAS = ["for", "des", "con"];
export const MENTAIS = ["int", "sab", "car"];

export const EFEITOS = [
  // ---- fixos ---------------------------------------------------------------
  // ---- 11/12: bônus de acerto e dano que dependem do ATAQUE ----------------
  { id: "cls-combate-com-arma-a-distancia", nome: "Combate com Arma a Distância", acertoSe: { descritores: ["ARREMESSAV", "DISPARAV"], valor: 2 }, rotulo: "ARREMESSÁVEIS e DISPARÁVEIS" },
  { id: "tri-mestre-das-armas-mestre-proficiente", nome: "Mestre Proficiente", acertoSe: { arma: true, valor: 2 }, rotulo: "ATAQUES com ARMA" },
  { id: "tri-pactuado-arma-drenante", nome: "Arma Drenante", danoArma: ({ prof }) => prof, rotulo: "NECRÓTICO" },
  { id: "cls-combate-com-escudo", nome: "Combate com Escudo", protFisicas: ({ escudo }) => (escudo ? escudo() : 0) },
  { id: "leg-tora-resiliencia-da-mae-terra", nome: "Resiliência da Mãe Terra", pv: ({ n }) => 3 + n },
  { id: "leg-aetherideo-resistir-a-praga", nome: "Resistir à Praga", pv: ({ n }) => 3 + n },
  { id: "leg-draco-escamas-protetoras", nome: "Escamas Protetoras", reducao: 2 },
  { id: "leg-gnomo-couraca", nome: "Couraça", reducao: 1 },
  { id: "leg-herculen-carapaca-metalica", nome: "Carapaça Metálica", reducao: 2 },
  { id: "leg-naga-proximo-da-terra", nome: "Próximo da Terra", pv: ({ n }) => n },
  { id: "leg-naga-errante", nome: "Errante", desloc: 3 },
  { id: "leg-jotun-campeao-de-arremesso", nome: "Campeão de Arremesso", danoSe: { descritores: ["ARREMESSAV"], valor: "1d6" }, rotulo: "ARREMESSÁVEIS" },
  { id: "tri-comandante-resistencia-exemplar", nome: "Resistência Exemplar", reducao: 1 },
  { id: "leg-elfe-pele-de-casca", nome: "Pele de Casca", protFisicas: 1 },
  { id: "cls-mente-tranquila", nome: "Mente Tranquila", protMentais: 1 },
  { id: "leg-anuro-deslocamento-perigoso", nome: "Deslocamento Perigoso", desloc: 3 },
  { id: "leg-elfe-graca-titanica", nome: "Graça Titânica", desloc: 1.5 },
  { id: "leg-elfe-deslocamento-titanico", nome: "Deslocamento Titânico", desloc: 3 },
  { id: "leg-gnomo-corredor", nome: "Corredor", desloc: 3 },
  { id: "leg-humani-caminho-do-andarilho", nome: "Caminho do Andarilho", desloc: 3 },
  { id: "leg-walshie-intrepido", nome: "Intrépido", desloc: 1.5 },
  { id: "tri-protetor-dos-ermos-caminho-natural", nome: "Caminho Natural", desloc: 3 },
  { id: "cls-artimanha-de-preparo-fisico", nome: "Artimanha de Preparo Físico", desloc: 1.5 },
  { id: "ben-o-monitor-permanecer-vigilante", nome: "Permanecer Vigilante", iniciativaDados: "1d6" },
  { id: "leg-walshie-guarda-do-rebanho", nome: "Guarda do Rebanho", iniciativaAtributo: "sab" },
  { id: "tri-necromante-energia-negativa", nome: "Energia Negativa", danoArma: "2", rotulo: "+2 necrótico" },
  { id: "tri-herdeiro-ancestral-linhagem-draconica", nome: "Linhagem Dracônica", pv: ({ attr, chave }) => attr(chave) },

  // ---- situacionais (botão na folha Face) ----------------------------------
  { id: "ben-a-terra-o-imovel-e-eterno", expira: "inicio", nome: "O Imóvel é Eterno", situacao: "não se deslocou neste turno", reducao: 1 },
  { id: "ben-a-mare-forca-equivalente", expira: "cena", nome: "Força Equivalente", situacao: "contra quem feriu você nesta cena", danoAtaque: "2" },
  // 16/12 (Pedro): liga sozinho quando o Equipamento tem só uma arma de uma mão equipada (sem escudo nem outra arma); o botão fica para armas fora do compêndio.
  { id: "cls-combate-com-uma-arma", expira: "cena", nome: "Combate com uma Arma", situacao: "arma numa mão, a outra livre", auto: (f) => umaArmaNumaMao(f), protFisicas: 1, danoArma: "1" },
  { id: "cls-pinaculo-defensivo", expira: "cena", nome: "Pináculo Defensivo", situacao: "vestindo armadura (+1 a mais com escudo: anote na redução)", reducao: 1 },
  { id: "cls-armadurado-da-cabeca-aos-pes", nome: "Armadurado da Cabeça aos Pés", situacao: "com armadura pesada", reducao: 2 },
  { id: "cls-trajado", nome: "Trajado", situacao: "armadura leve, sem escudo", reducao: 2 },
  { id: "cls-direto-no-peito", expira: "cena", nome: "Direto no Peito", situacao: "sem armadura (redução = CON)", reducao: ({ attr }) => Math.max(0, attr("con")) },
  { id: "tri-protetor-dos-ermos-resistencia-natural", nome: "Resistência Natural", situacao: "num dos seus terrenos, sem armadura pesada", reducao: ({ prof }) => prof },
  // Estado de Fluidez (Guerreiro Koi, p. 177) e o que vale com ele.
  { id: "tri-guerreiro-koi-estado-de-fluidez", expira: "cena", nome: "Estado de Fluidez", situacao: "em fluidez (2 PE, uma cena)", atributoArma: "car" },
  { id: "tri-guerreiro-koi-guarda-koi-de-honra", nome: "Guarda Koi de Honra", situacao: "pagou +1 PE na Fluidez", escolha: "tri-guerreiro-koi-estado-de-fluidez", reducao: 2 },
  { id: "tri-guerreiro-koi-nao-julgue-um-livro-pela-carpa", nome: "Não Julgue um Livro pela Carpa", situacao: "pagou +1 PE na Fluidez", escolha: "tri-guerreiro-koi-estado-de-fluidez", atributoArma: "chave" },
  { id: "tri-guerreiro-koi-escamas-grossas-de-carpa", expira: "cena", nome: "Escamas Grossas de Carpa", situacao: "em fluidez", depende: "tri-guerreiro-koi-estado-de-fluidez", protFisicas: 2 },
  { id: "tri-guerreiro-koi-velocidade-carpal", expira: "cena", nome: "Velocidade Carpal", situacao: "em fluidez", depende: "tri-guerreiro-koi-estado-de-fluidez", desloc: 3 },
  // Forma Híbrida (Protetor dos Ermos, p. 201): características numéricas.
  { id: "tri-protetor-dos-ermos-forma-hibrida", expira: "cena", nome: "Forma Híbrida", situacao: "forma híbrida (1 PE, uma cena; características = bônus de proficiência)" },
  { id: "tri-protetor-dos-ermos-forma-hibrida:ataque", de: "tri-protetor-dos-ermos-forma-hibrida", nome: "Híbrida: +2 nos ataques", situacao: "característica escolhida", escolha: "tri-protetor-dos-ermos-forma-hibrida", acerto: 2 },
  { id: "tri-protetor-dos-ermos-forma-hibrida:deslocamento", de: "tri-protetor-dos-ermos-forma-hibrida", nome: "Híbrida: deslocamento +3 m", situacao: "característica escolhida", escolha: "tri-protetor-dos-ermos-forma-hibrida", desloc: 3 },
  { id: "tri-protetor-dos-ermos-forma-hibrida:pv", de: "tri-protetor-dos-ermos-forma-hibrida", nome: "Híbrida: +10 PV temporários", situacao: "característica escolhida", escolha: "tri-protetor-dos-ermos-forma-hibrida", pvTemp: 10 },
  { id: "tri-protetor-dos-ermos-conexao-intrinseca", nomeDe: "Conexão Intrínseca", nome: "Conexão Intrínseca: +2 de redução", situacao: "pagou +1 PE na Forma Híbrida", escolha: "tri-protetor-dos-ermos-forma-hibrida", reducao: 2 },
  // Dispositivo de Proteção Avançado (Magitécnico, p. 185): um benefício por vez.
  { id: "tri-magitecnico-dispositivo-de-protecao-avancado:reducao", expira: "cena", de: "tri-magitecnico-dispositivo-de-protecao-avancado", nomeDe: "Dispositivo de Proteção Avançado", nome: "Dispositivo de Proteção: redução +1", situacao: "ativado (ação bônus)", exclusivo: "dispositivo", reducao: 1 },
  { id: "tri-magitecnico-dispositivo-de-protecao-avancado:protecoes", expira: "cena", de: "tri-magitecnico-dispositivo-de-protecao-avancado", nomeDe: "Dispositivo de Proteção Avançado", nome: "Dispositivo de Proteção: +1 nas Proteções físicas", situacao: "ativado (ação bônus)", exclusivo: "dispositivo", protFisicas: 1 },
  // Empoderamento Ancestral (Herdeiro Ancestral, p. 180) e o que vale empoderado.
  { id: "tri-herdeiro-ancestral-empoderamento-ancestral", expira: "inicio", nome: "Empoderamento Ancestral", situacao: "empoderado (1 PE, até seu próximo turno)", atributoAtaques: "chave", atributoTestes: "chave", protMentaisAtributo: "chave" },
  { id: "tri-herdeiro-ancestral-linhagem-draconica:empoderado", de: "tri-herdeiro-ancestral-linhagem-draconica", nome: "Linhagem Dracônica empoderada", situacao: "empoderado", depende: "tri-herdeiro-ancestral-empoderamento-ancestral", protFisicas: 1, protMentais: 1 },
  { id: "tri-herdeiro-ancestral-linhagem-demoniaca", nome: "Linhagem Demoníaca", situacao: "empoderado", depende: "tri-herdeiro-ancestral-empoderamento-ancestral",
    danoSe: { descritores: ["ÁCIDO", "ÁCIDA", "NECRÓTICO", "NECRÓTICA", "CONTROLE"], tipos: ["Ácido", "Necrótico"], valor: ({ attr, chave }) => attr(chave) }, rotulo: "atributo-chave" },
  { id: "tri-herdeiro-ancestral-linhagem-celeste", nome: "Linhagem Celeste: dano RADIANTE", nomeDe: "Linhagem Celeste", situacao: "empoderado, escolheu mudar o dano", escolha: "tri-herdeiro-ancestral-empoderamento-ancestral", tipoDano: "Radiante" },
  { id: "tri-herdeiro-ancestral-poder-desperto", nome: "Poder Desperto", situacao: "empoderado neste turno", depende: "tri-herdeiro-ancestral-empoderamento-ancestral", danoAtaque: ({ prof }) => `${prof - 1}d6` },
  { id: "tri-pugilista-maratonista", nome: "Maratonista", situacao: "sem armadura nem escudo", desloc: ({ prof }) => 3 + 1.5 * (prof - 2) },
  { id: "cls-pew-pew", expira: "fim", nome: "Pew Pew", situacao: "arma sacada neste turno", danoSe: { descritores: ["ARREMESSAV", "DISPARAV"], valor: "1d6" }, rotulo: "arma sacada" },
  { id: "leg-kishin-forca-impactante", nome: "Força Impactante", situacao: "ATAQUE de FOR contra FOR ou CON", danoSe: { casa: (atk, ctx) => ctx.atributo === "for", valor: ({ prof }) => prof } },
  // 16/12: talentos do Mestre das Feras que mexem com o companheiro (dod/companheiros.js).
  { id: "tri-mestre-das-feras-cuidador-de-pet", nome: "Cuidador de Pet", situacao: "alvo adjacente ao seu companheiro", danoAtaque: ({ attr }) => (attr("sab") > 0 ? String(attr("sab")) : null), rotulo: "SAB" },
  { id: "tri-mestre-das-feras-conexao-poderosa", expira: "cena", nome: "Conexão Poderosa", situacao: "companheiro a até 18 m (4 PE, uma cena)",
    danoSe: { casa: (atk) => /comandar companheiro/i.test(String(atk?.nome || "")), valor: ({ prof }) => prof }, rotulo: "dano do companheiro" },
  { id: "tri-pugilista-agarradinho", nome: "Agarradinho", situacao: "acertando quem você está Agarrando", danoAtaque: "2d6", rotulo: "CONTUNDENTE" },
  { id: "leg-gorgon-forca-dos-cardumes", expira: "cena", nome: "Força dos Cardumes", situacao: "lutando em maior número", prot: { des: 1 }, acerto: 2 },
  { id: "leg-gnomo-ataque-feroz", expira: "fim", nome: "Ataque Feroz", situacao: "moveu 6 m ou mais antes do ataque", danoArma: "1d6" },
  { id: "leg-querub-arcanjo-vingador", expira: "cena", nome: "Arcanjo Vingador", situacao: "contra criatura Marcada", danoAtaque: "1d6" },
  { id: "leg-naga-mudar-a-forma-da-serpente:lua", de: "leg-naga-mudar-a-forma-da-serpente", nomeDe: "Mudar a Forma da Serpente", nome: "Forma Lua: +1,5 m e +2 Proteção de DES", situacao: "na forma Lua", exclusivo: "forma-naga", desloc: 1.5, prot: { des: 2 } },
  { id: "leg-naga-mudar-a-forma-da-serpente:po", de: "leg-naga-mudar-a-forma-da-serpente", nomeDe: "Mudar a Forma da Serpente", nome: "Forma Pó: escalada e +2 Proteção de FOR", situacao: "na forma Pó", exclusivo: "forma-naga", prot: { for: 2 } },
  { id: "leg-gnomo-membros-alongados", expira: "cena", nome: "Membros Alongados", situacao: "contra criatura Agarrada", danoAtaque: "1d6" },
  { id: "leg-tatsunoko-agir-para-nao-reagir", expira: "fim", nome: "Agir para não Reagir", situacao: "seu primeiro turno de combate", danoAtaque: "1d6" },
  { id: "cls-audacioso", expira: "fim", nome: "Audacioso", situacao: "usou deslocamento especial neste turno", danoAtaque: "1d6" },
  { id: "tri-mestre-das-armas-saque-aprimorado", expira: "fim", nome: "Saque Aprimorado", situacao: "sacou a arma neste turno", danoArma: "1d6" },

  // ---- 13/12: magias que alguém conjura em você (botão na Face do alvo) ----
  //   magia: id da magia no catálogo; o botão aparece quando alguma ficha da
  //   mesa (ou esta) sabe a magia. deslocDobra: dobra o deslocamento total.
  { id: "magia:velocidade-de-enoch", magia: true, recebido: "velocidade-de-enoch", expira: "cena", nome: "Velocidade de Enoch",
    situacao: "sob a magia (uma cena, concentração); ação bônus extra por turno, não para conjurar; ao acabar, letargia: não se move nem age até o fim do próximo turno",
    deslocDobra: true, protFisicas: 2 },
  { id: "magia:elo-do-destino-de-taliyesin", magia: true, recebido: "elo-do-destino-de-taliyesin", expira: "cena", nome: "Elo do Destino de Taliyesin",
    situacao: "a até 18 m de quem conjurou (uma cena); resistência a todo dano, e quem conjurou sofre o mesmo dano", protFisicas: 1, protMentais: 1 },
  { id: "magia:escudo-arcano", magia: true, recebido: "escudo-arcano", expira: "turno", nome: "Escudo Arcano", situacao: "reação, até o fim do turno (desliga na troca de turno)", protFisicas: 2, protMentais: 2 },
  { id: "magia:pele-casca", magia: true, recebido: "pele-casca", expira: "cena", nome: "Pele-casca", situacao: "uma cena (concentração)", protMinFisicas: 16 },
  { id: "magia:arma-elemental", magia: true, recebido: "arma-elemental", expira: "cena", nome: "Arma Elemental", situacao: "arma encantada (uma cena, concentração); ganha MÁGICO e ELEMENTAL", danoArma: "1d4", rotulo: "do elemento escolhido" },
  { id: "magia:atoleiro-magico-de-dom-guilherme", magia: true, recebido: "atoleiro-magico-de-dom-guilherme", expira: "cena", nome: "Atoleiro Mágico (poupado)", nomeDe: "Atoleiro Mágico de Dom Guilherme",
    situacao: "dentro da poça e poupado por quem conjurou", danoAtaque: "2d6", rotulo: "venenoso" },
  { id: "magia:po-ruidoso-catalisado", magia: true, recebido: "po-ruidoso-catalisado", expira: "cena", nome: "Pó Ruidoso Catalisado",
    situacao: "arma DISPARÁVEL ou ARREMESSÁVEL catalisada (uma cena); a Detonação Ruidosa encerra a magia", danoSe: { descritores: ["ARREMESSAV", "DISPARAV"], valor: "2d6" }, rotulo: "trovejante" },

  // só lembrete (não somam nada sozinhas): o botão marca que a magia está em você
  { id: "magia:inspiracao-heroica", magia: true, recebido: "inspiracao-heroica", expira: "cena", nome: "Inspiração Heroica", lembrete: true,
    situacao: "Inspirado (uma cena, concentração): some 1d4 num teste de atributo ou de morte, ou 1d4 à Proteção atacada; ao usar, desligue" },
  { id: "magia:raio-do-enfraquecimento", magia: true, recebido: "raio-do-enfraquecimento", expira: "cena", nome: "Raio do Enfraquecimento", lembrete: true,
    situacao: "metade do dano em ATAQUES não mágicos; no fim de cada turno seu, quem conjurou repete o ataque (se falhar, acaba)" },
  { id: "magia:aspecto-aracnoide", magia: true, recebido: "aspecto-aracnoide", expira: "cena", nome: "Aspecto Aracnoide", lembrete: true,
    situacao: "uma cena: escala com o deslocamento terrestre e pode usar Bola de Teia e Tecer Teia" },
  { id: "magia:mapeamento-de-brunmul", magia: true, recebido: "mapeamento-de-brunmul", expira: "cena", nome: "Mapeamento de Brunmul", lembrete: true,
    situacao: "segurando o mapa, na região mapeada: +10 em testes de Cenas de Exploração (não funciona em lugar fechado)" },

  // ---- recebidos de outra ficha (Comando Tático, Comandante p. 169–170) ----
  { id: "comando-recebido:protecao", expira: "comandante", nome: "Comando recebido: Proteção Avançada", situacao: "até o próximo turno do comandante", recebido: "tri-comandante-aliados-protegidos", reducao: ({ comando }) => comando },
  { id: "comando-recebido:acerto", expira: "comandante", nome: "Comando recebido: Acerto Avançado", situacao: "até o próximo turno do comandante", recebido: "tri-comandante-aliados-combativos", acerto: ({ comando }) => comando },
];
export const EFEITOS_RECEBIDOS = EFEITOS.filter((e) => e.recebido && !e.magia);
export const EFEITOS_DE_MAGIA = EFEITOS.filter((e) => e.magia);

const sem = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

// Efeitos que a ficha tem (pela lista de habilidades), com "ativo" dizendo se
// valem agora e "botao" dizendo se aparecem como botão na folha Face.
export function efeitosDaFicha(f) {
  return [...efeitosDeHabilidades(f), ...efeitosDosItens(f).map((e) => ({ ...e, ativo: true, botao: false }))];
}
function efeitosDeHabilidades(f) {
  const habs = Array.isArray(f?.habilidades) ? f.habilidades : [];
  const ids = new Set(habs.map((h) => h.catalogo).filter(Boolean));
  const nomes = new Set(habs.map((h) => sem(h.nome)));
  const ligados = new Set(Array.isArray(f?.situacoes) ? f.situacoes : []);
  const nomeDoItem = (e) => e.nomeDe || (e.de ? EFEITOS.find((x) => x.id === e.de)?.nome : null) || e.nome;
  const tem = (e) => ids.has(e.de || e.id) || nomes.has(sem(nomeDoItem(e))) || nomes.has(sem(e.nome));
  const presentes = EFEITOS.filter((e) => (e.recebido ? ligados.has(e.id) : tem(e)));
  const porId = new Map(presentes.map((e) => [e.id, e]));
  const ativo = (e) => {
    if (!e.situacao) return true;
    if (e.auto && e.auto(f)) return true;
    const pai = porId.get(e.depende || e.escolha);
    if (e.depende && pai) return ativo(pai);
    if (e.escolha) return !!pai && ativo(pai) && ligados.has(e.id);
    return ligados.has(e.id);
  };
  const botao = (e) => {
    if (!e.situacao || e.recebido) return false;
    const pai = porId.get(e.depende || e.escolha);
    if (e.depende) return !pai;
    if (e.escolha) return !!pai && ativo(pai);
    return true;
  };
  return presentes.map((e) => ({ ...e, ativo: ativo(e), botao: botao(e), autoLigado: !!(e.auto && e.auto(f)), pai: e.depende || e.escolha ? porId.get(e.depende || e.escolha)?.nome : undefined }));
}

// Atributo que um efeito ativo impõe (o primeiro que tiver o campo), ou null.
export function atributoDeEfeito(f, campo) {
  const e = efeitosDaFicha(f).find((x) => x.ativo && x[campo]);
  if (!e) return null;
  return e[campo] === "chave" ? (f?.atributoConjuracao || "int") : e[campo];
}

// Comparação de descritores sem acento e em maiúsculas.
const semAcento = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
const temAlgum = (atk, lista = []) => { const desc = semAcento(atk?.descritores); return lista.some((d) => desc.includes(semAcento(d))); };

// Dano extra condicional (danoSe) que vale para este ataque.
export function danoCondicional(e, atk, ctx) {
  if (!e?.danoSe || !atk) return null;
  const { descritores = [], tipos = [], casa: teste } = e.danoSe;
  const casa = temAlgum(atk, descritores) || tipos.includes(atk.tipoDano) || (typeof teste === "function" && !!teste(atk, ctx || {}));
  if (!casa) return null;
  const v = typeof e.danoSe.valor === "function" ? e.danoSe.valor(ctx) : e.danoSe.valor;
  return Number(v) > 0 || /d/.test(String(v)) ? String(v) : null;
}

// Bônus de acerto condicional (acertoSe) que vale para este ataque.
export function acertoCondicional(e, atk, ctx) {
  if (!e?.acertoSe || !atk) return 0;
  const { descritores, arma } = e.acertoSe;
  const casa = (descritores && temAlgum(atk, descritores)) || (arma && atk.arma);
  if (!casa) return 0;
  const v = typeof e.acertoSe.valor === "function" ? e.acertoSe.valor(ctx) : e.acertoSe.valor;
  return Number(v) || 0;
}
// 11/12: Especialização em Arma (repetível): cada cópia na ficha guarda a arma
// escolhida em h.armaEscolhida e dá +2 nos ATAQUES com esse nome.
export const ESPECIALIZACAO_EM_ARMA = "cls-especializacao-em-arma";
const ehEspecializacao = (h) => h?.catalogo === ESPECIALIZACAO_EM_ARMA || sem(h?.nome) === sem("Especialização em Arma");
export const especializacoesDaFicha = (f) => (Array.isArray(f?.habilidades) ? f.habilidades : []).filter(ehEspecializacao);
export function especializacoesDoAtaque(f, atk) {
  const n = String(atk?.nome || "").trim().toLowerCase();
  if (!n) return [];
  return especializacoesDaFicha(f).filter((h) => String(h.armaEscolhida || "").trim().toLowerCase() === n)
    .map((h) => ({ nome: `Especialização em Arma (${h.armaEscolhida})`, valor: 2 }));
}

// Efeitos ativos que mudam o acerto deste ataque: [{ nome, valor }].
export function acertosDoAtaque(f, atk, ctx) {
  return [...efeitosDaFicha(f).filter((e) => e.ativo)
    .map((e) => ({ nome: e.nome, valor: e.acertoSe ? acertoCondicional(e, atk, ctx) : typeof e.acerto === "function" ? e.acerto(ctx) : Number(e.acerto) || 0 }))
    .filter((x) => x.valor), ...especializacoesDoAtaque(f, atk)];
}

// Fichas que podem dar um efeito recebido (têm o talento do Comandante).
export function quemDa(efeito, fichas = []) {
  return fichas.filter((x) => (x?.habilidades || []).some((h) => h.catalogo === efeito.recebido || sem(h.nome) === sem(nomeDoCatalogo(efeito.recebido))));
}
const nomeDoCatalogo = (id) => ({ "tri-comandante-aliados-protegidos": "Aliados Protegidos", "tri-comandante-aliados-combativos": "Aliados Combativos", "velocidade-de-enoch": "Velocidade de Enoch",
  "elo-do-destino-de-taliyesin": "Elo do Destino de Taliyesin", "inspiracao-heroica": "Inspiração Heroica", "raio-do-enfraquecimento": "Raio do Enfraquecimento", "aspecto-aracnoide": "Aspecto Aracnoide", "mapeamento-de-brunmul": "Mapeamento de Brunmul", "escudo-arcano": "Escudo Arcano", "pele-casca": "Pele-casca", "arma-elemental": "Arma Elemental",
  "atoleiro-magico-de-dom-guilherme": "Atoleiro Mágico de Dom Guilherme", "po-ruidoso-catalisado": "Pó Ruidoso Catalisado" })[id] || id;

// Troca de turno: devolve as situações que sobram (ou null se nada muda).
// sai = id da ficha cujo turno acabou; entra = id da ficha cujo turno começa.
export function expirarEfeitos(f, { sai = null, entra = null } = {}) {
  const atual = Array.isArray(f?.situacoes) ? f.situacoes : [];
  if (!atual.length) return null;
  const acaba = (e) => (e.expira === "fim" && sai === f.id) || (e.expira === "inicio" && entra === f.id) || (e.expira === "turno" && (sai != null || entra != null))
    || (e.expira === "comandante" && entra != null && entra === (f.comandoDe || f.id));
  const fora = new Set(EFEITOS.filter((e) => atual.includes(e.id) && acaba(e)).map((e) => e.id));
  // opções de um efeito que acabou também acabam
  EFEITOS.forEach((e) => { if (e.escolha && fora.has(e.escolha)) fora.add(e.id); });
  const resto = atual.filter((x) => !fora.has(x));
  return resto.length === atual.length ? null : resto;
}

// Fim do combate (limpar a ordem de turno): desliga os efeitos de cena e de
// turno, e as opções deles. Devolve { situacoes, nomes } ou null.
export function fimDaCena(f) {
  const atual = Array.isArray(f?.situacoes) ? f.situacoes : [];
  const fora = new Set(EFEITOS.filter((e) => atual.includes(e.id) && e.expira).map((e) => e.id));
  EFEITOS.forEach((e) => { if (e.escolha && fora.has(e.escolha) && atual.includes(e.id)) fora.add(e.id); });
  if (!fora.size) return null;
  const nomes = EFEITOS.filter((e) => fora.has(e.id)).map((e) => e.nome);
  return { situacoes: atual.filter((x) => !fora.has(x)), nomes };
}

// Soma numérica de um campo nos efeitos ativos.
export function somaDeEfeitos(f, campo, ctx) {
  return efeitosDaFicha(f).filter((e) => e.ativo && e[campo] != null)
    .reduce((a, e) => a + (typeof e[campo] === "function" ? e[campo](ctx) : Number(e[campo]) || 0), 0);
}

// Liga/desliga um efeito situacional (devolve a nova lista).
export function alternarSituacao(f, id) {
  const atual = Array.isArray(f?.situacoes) ? f.situacoes : [];
  // Desligar um efeito-pai também desliga as opções dele (escolhe de novo ao religar).
  if (atual.includes(id)) return atual.filter((x) => x !== id && EFEITOS.find((e) => e.id === x)?.escolha !== id);
  const grupo = EFEITOS.find((e) => e.id === id)?.exclusivo;
  const fora = grupo ? new Set(EFEITOS.filter((e) => e.exclusivo === grupo).map((e) => e.id)) : new Set();
  return [...atual.filter((x) => !fora.has(x)), id];
}
