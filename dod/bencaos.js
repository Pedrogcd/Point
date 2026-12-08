// Catálogo das Deusas e bênçãos do Skyfall RPG (Livro Básico, cap. 2,
// p. 209–216), 08/12. Mesmo formato de trilhas e legados: cada item vira uma
// habilidade da ficha do DoD com um clique. Efeitos em resumo nosso; custos,
// dados e página seguem o livro.
//
// Na ficha: f.deusa (nome da Deusa) e f.bencaos (nomes das bênçãos que a
// personagem tem). As bênçãos marcadas entram sozinhas em Habilidades &
// Magias, junto das habilidades e magias que elas dão; com a trilha Devoto
// (2º nível), entra também o Canalizar Divindade da Deusa.
//
// Campos extras:
//   origem   "BEN"
//   deusa    nome da Deusa
//   grupo    "Bênçãos" ou "Canalizar Divindade"
//   bencao   bênção a que o item pertence (a própria ou a que dá a habilidade)
//   magia    (opcional) nome da magia do catálogo que a bênção ensina

export const DEUSAS = [
  { nome: "A Arquiteta", pagina: 210, simbolo: "par de luvas brancas", expiacao: "Achar, planejar e executar uma solução definitiva para o problema de outra pessoa." },
  { nome: "A Caridade", pagina: 210, simbolo: "presente recebido de outro devoto", expiacao: "Abrir mão de algo de grande valor para ajudar alguém em necessidade." },
  { nome: "A Fúria", pagina: 211, simbolo: "carvão em brasa que não queima o dono", expiacao: "Destruir e queimar um objeto pessoal valioso e marcar a pele com os restos." },
  { nome: "A Maré", pagina: 211, simbolo: "concha tegula", expiacao: "Dormir coberto por água selvagem (no descanso longo, PV só gastando dados de vida)." },
  { nome: "A Morte", pagina: 211, simbolo: "livro de couro", expiacao: "Percorrer o corredor d'A Morte e pedir perdão à Deusa d'A Passagem." },
  { nome: "A Ordem", pagina: 212, simbolo: "sabre Yedo perfeitamente equilibrado", expiacao: "Servir de juiz numa disputa entre duas pessoas, com neutralidade." },
  { nome: "A Sorte", pagina: 212, simbolo: "par de dados, um só de 1 e outro só de 6", expiacao: "Passar um dia inteiro decidindo tudo ao acaso." },
  { nome: "A Terra", pagina: 212, simbolo: "venda de ráfia para os olhos", expiacao: "Passar um dia enterrado até o pescoço (a noite fica sem descanso)." },
  { nome: "A Vida", pagina: 213, simbolo: "planta com as raízes expostas", expiacao: "Arriscar-se ou sacrificar o próprio bem-estar para proteger alguém mais fraco." },
  { nome: "O Monitor", pagina: 213, simbolo: "colar de escamas coloridas de iguana", expiacao: "Contemplar o Arcanum por inteiro (dormir um dia inteiro)." },
];
export const NOMES_DAS_DEUSAS = DEUSAS.map((d) => d.nome);

const ARQ = "A Arquiteta", CAR = "A Caridade", FUR = "A Fúria", MAR = "A Maré", MOR = "A Morte",
  ORD = "A Ordem", SOR = "A Sorte", TER = "A Terra", VID = "A Vida", MON = "O Monitor";

function bn(nome, deusa, pagina, d = {}) {
  const { vs, bencao = nome, grupo = "Bênçãos", ...resto } = d;
  return {
    nome, tipo: "habilidade", origem: "BEN", deusa, grupo, bencao, pagina, custo: 0, execucao: "",
    descritores: "BÊNÇÃO",
    ataqueTexto: vs ? `mágico vs ${vs}` : "",
    ataque: vs ? { atributo: "chave", proficiente: true, dano: "", tipoDano: "", somaAtributo: false } : null,
    modificacoes: [],
    ...resto,
  };
}
const passiva = (nome, deusa, pagina, efeito, extra = {}) => bn(nome, deusa, pagina, { passiva: true, efeito, ...extra });
const canalizar = (deusa, pagina, custo, efeito) => passiva(`Canalizar Divindade: ${deusa}`, deusa, pagina,
  `Modificação da Aura Divina (+${custo} PE [ADICIONA]): ${efeito}`, { grupo: "Canalizar Divindade", bencao: "", descritores: "DEVOTO, AURA" });

const RAW = [
  // ===== A ARQUITETA (p. 210) ================================================
  passiva("Aprimorar e Desenvolver", ARQ, 214, "No fim de um descanso longo, pode gastar 2 PE para pôr um descritor de equipamento (não mágico) numa arma; dura até o próximo descanso longo."),
  passiva("O Ofício Edifica a Alma", ARQ, 215, "Proficiência em duas Aptidões à escolha."),
  passiva("Planejar e Improvisar", ARQ, 216, "Sem penalidade por não ter as ferramentas certas; proficiência em ataques improvisados."),
  canalizar(ARQ, 210, 0, "você e os aliados na aura podem trocar o dano de ATAQUES com ARMAS para CONTUNDENTE, CORTANTE ou PERFURANTE ao acertar."),

  // ===== A CARIDADE (p. 210) =================================================
  passiva("Dedicar-se ao Outro", CAR, 214, "Quando ajuda alguém, essa personagem joga um dado de catarse no próximo teste sem gastar catarse."),
  passiva("Partilhar o Fardo", CAR, 215, "Pode usar a habilidade Compartilhar a Dor."),
  bn("Compartilhar a Dor", CAR, 215, { bencao: "Partilhar o Fardo", custo: 1, execucao: "R", descritores: "BÊNÇÃO, MÁGICO", alcance: "9 m (6 q)", alvo: "um aliado",
    duracao: "instantânea", gatilho: "um aliado no alcance sofre dano",
    efeito: "O aliado ganha resistência contra esse dano, e você sofre a mesma quantidade que ele sofreu (depois de resistência e redução), sem poder resistir ou reduzir." }),
  passiva("Presentear é Dar o Coração", CAR, 216, "Quando gasta catarse no teste de outro jogador, joga 2d6 e escolhe o resultado."),
  canalizar(CAR, 210, 1, "aliados na aura recuperam +1d6 PV sempre que são alvo de um efeito de CURA."),

  // ===== A FÚRIA (p. 211) ====================================================
  passiva("Chamas da Vingança", FUR, 214, "Pode usar a habilidade Engolfar em Chamas da Vingança."),
  bn("Engolfar em Chamas da Vingança", FUR, 214, { bencao: "Chamas da Vingança", custo: 1, execucao: "B", descritores: "BÊNÇÃO, MÁGICO, ÍGNEO", alcance: "pessoal", alvo: "você",
    duracao: "até o fim da cena", efeito: "Todo o dano que você causa passa a ser ÍGNEO." }),
  passiva("Aquilo que Alimenta o Fogo", FUR, 214, "Pode usar a habilidade Alimento das Chamas."),
  bn("Alimento das Chamas", FUR, 214, { bencao: "Aquilo que Alimenta o Fogo", custo: 2, execucao: "A", descritores: "BÊNÇÃO, MÁGICO", alcance: "visão", alvo: "uma criatura",
    duracao: "instantânea", vs: "CAR", acerto: "Você descobre o que a criatura mais deseja nesta cena.", efeito: "Ninguém mais percebe que você usou a habilidade." }),
  passiva("Dor em Combustível", FUR, 214, "Na primeira vez que sofre dano na cena, ganha PE temporários iguais ao bônus de proficiência, até o fim do seu próximo turno."),
  canalizar(FUR, 211, 1, "aliados na aura ignoram resistência e imunidade a dano ÍGNEO."),

  // ===== A MARÉ (p. 211) =====================================================
  passiva("Em Constante Movimento", MAR, 215, "Pode usar a habilidade Como o Vento."),
  bn("Como o Vento", MAR, 215, { bencao: "Em Constante Movimento", custo: 1, execucao: "L", descritores: "BÊNÇÃO, MÁGICO, MOVIMENTO", alcance: "pessoal", alvo: "você",
    duracao: "uma cena", efeito: "Deslocamento +3 m (2 q) e vantagem em testes de atividade física e movimentação (menos ataques).",
    especial: "Acaba no fim do seu turno se você não se mover pelo menos 3 m nele." }),
  passiva("Força Equivalente", MAR, 215, "+2 de dano contra criaturas que causaram dano a você nesta cena."),
  passiva("O Vento e a Água", MAR, 215, "Vantagem em todos os testes para se manter em movimento."),
  canalizar(MAR, 211, 1, "aliados na aura ganham +1,5 m de deslocamento."),

  // ===== A MORTE (p. 211) ====================================================
  passiva("Encare o Inexorável", MOR, 215, "Depois de fazer um teste de morte, ganha 1 ponto de catarse."),
  passiva("Negue a Escuridão", MOR, 215, "Ao se devotar, troca todos os Pontos de Sombra por Efígies (as moedas d'A Morte) e não negocia mais com a Sombra. Com Efígies, recupera PV normalmente mas é vulnerável a NECRÓTICO; sem Efígies, só recupera PV descansando e morre ao chegar a 0 PV. No corredor da morte, antes do teste, pode gastar uma Efígie para voltar com 1 PV."),
  passiva("Paz no Fim", MOR, 215, "Quando a personagem morre, escolhe um benefício de aposentadoria (cap. 5)."),
  canalizar(MOR, 211, 1, "quando um aliado na aura passa num teste de morte, você ou um aliado na aura ganha PV temporários iguais a 5 × o bônus de proficiência."),

  // ===== A ORDEM (p. 212) ====================================================
  passiva("A Civilidade e o Equilíbrio", ORD, 214, "Vantagem em testes para perceber mentiras; desvantagem em testes para mentir ou enganar."),
  passiva("A Lei", ORD, 214, "Proficiência em Cultura; nunca esquece uma informação que registrou por escrito."),
  passiva("Restaurar o Caos", ORD, 216, "Num teste em que é proficiente e que não seja ATAQUE, pode gastar 3 PE para ficar com o resultado 10 no dado em vez de rolar."),
  canalizar(ORD, 212, 1, "aliados na aura recebem +1 de redução."),

  // ===== A SORTE (p. 212) ====================================================
  passiva("A Sorte Sorri", SOR, 214, "Ao jogar um dado de catarse, pode gastar 1 PE para jogar d8 em vez de d6."),
  passiva("O Acaso te Protegerá", SOR, 215, "Quando usa catarse para reduzir o dano de um inimigo, pode gastar 1 PE para jogar de novo todos os dados de catarse e escolher o resultado."),
  passiva("O Prêmio", SOR, 215, "Sempre acha um ótimo negócio: vende itens por 10% a mais e compra por 10% a menos."),
  canalizar(SOR, 212, 1, "aliados na aura jogam um dado de catarse a mais e escolhem o resultado."),

  // ===== A TERRA (p. 212) ====================================================
  passiva("Abraço Ctônico", TER, 214, "Aprende o truque Raio Elemental (Terra). No 5º e no 9º nível, conta como tendo acesso a magias RASAS e PROFUNDAS para as modificações desse truque.", { magia: "Raio Elemental" }),
  passiva("O Imóvel é Eterno", TER, 215, "Se não se deslocou no turno, ganha +1 de redução até o começo do seu próximo turno."),
  passiva("O Verdadeiro Contato", TER, 215, "Descalço e tocando o solo, percebe os arredores sem depender da visão até 36 m (24 q)."),
  canalizar(TER, 212, 1, "aliados na área ganham +1 nas Proteções físicas."),

  // ===== A VIDA (p. 213) =====================================================
  passiva("Abraço d'A Vida", VID, 214, "Aprende a magia Curar Ferimentos, que passa a curar +1d8 PV.", { magia: "Curar Ferimentos" }),
  passiva("Corpo São e Mente Sã", VID, 214, "+1 PV máximo por nível de personagem (conta os níveis passados)."),
  passiva("Misericórdia com os Fracos", VID, 215, "Vantagem em testes de CAR para interagir com criaturas Machucadas."),
  canalizar(VID, 213, 1, "aliados na aura ganham resistência a dano NECRÓTICO e RADIANTE."),

  // ===== O MONITOR (p. 213) ==================================================
  passiva("Adequar-se ao Meio", MON, 214, "Vantagem em testes para se esconder ou se misturar a multidões."),
  passiva("Interfira Quando Necessário", MON, 215, "No começo do seu turno, pode escolher não agir: ganha +2 reações na rodada (3 no total)."),
  passiva("Permanecer Vigilante", MON, 215, "+1d6 nos testes de iniciativa."),
  canalizar(MON, 213, 2, "aliados na aura ganham resistência a ÁCIDO, ELÉTRICO, GÉLIDO ou ÍGNEO (você escolhe ao usar a aura)."),
];

const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const HABILIDADES_DE_BENCAO = RAW.map((h) => ({ ...h, id: `ben-${slug(h.deusa)}-${slug(h.nome)}` }));

// As três bênçãos de cada Deusa (para escolher na ficha).
export function bencaosDaDeusa(deusa) {
  return HABILIDADES_DE_BENCAO.filter((h) => h.deusa === deusa && h.grupo === "Bênçãos" && h.bencao === h.nome).map((h) => h.nome);
}

export const deusaPorNome = (nome) => DEUSAS.find((d) => d.nome === nome) || null;

export function bencaoParaFicha(h, novoId) {
  const { deusa, grupo, bencao, magia, ...resto } = h;
  return JSON.parse(JSON.stringify({ ...resto, id: novoId("hab"), catalogo: h.id, grupo: `${deusa} · ${grupo}` }));
}
