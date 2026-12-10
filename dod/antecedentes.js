// Catálogo dos antecedentes do Skyfall RPG (Livro Básico, cap. 2, p. 121–128),
// 09/12. Cada antecedente dá: 1 perícia entre duas (às vezes outra regra),
// idiomas, equipamento inicial, um Evento Marcante (rende catarse) e uma
// característica. Textos em resumo nosso; nomes, custos e páginas do livro.
//
// A característica vira uma habilidade passiva na ficha (catálogo
// "ant-<antecedente>"); é nela que ficam as escolhas de perícia/Proteção,
// que a ficha soma sozinha como as do legado.

const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const A = (nome, pagina, d) => ({ nome, pagina, id: `ant-${slug(nome)}`, idiomasFixos: [], habilidades: [], ...d });

export const ANTECEDENTES_DO_LIVRO = [
  A("Agente de organização", 122, {
    itens: ["Item com o símbolo da organização (até T$ 30)"], dinheiro: "3d6+10",
    pericias: ["Apresentação", "Intimidação"], idiomas: "comum e mais um à escolha",
    equipamento: "Item de até 30 trocados com o símbolo da organização; um contato que arranja conversa com uma figura importante local; T$ 3d6+10.",
    evento: "Catarse quando sua posição na organização lhe trouxer riscos ou quando conseguir esconder sua identidade.",
    caracteristica: ["Máscaras", "Testes para descobrir sua identidade ou suas reais intenções são feitos com desvantagem. Usa a habilidade \"Esconder-se na Multidão\"."],
    habilidades: [{ nome: "Esconder-se na Multidão", custo: 1, execucao: "A", alcance: "pessoal", alvo: "você", duracao: "até o fim do seu próximo turno", efeito: "No meio de uma multidão, você fica Invisível." }],
  }),
  A("Agouro", 122, {
    itens: ["Materiais ritualísticos (componentes de CONTROLE)", "Poção de cura"], dinheiro: "3d6+10",
    pericias: ["Arcanismo", "Doutrinas"], idiomas: "comum e mais um à escolha",
    equipamento: "Materiais ritualísticos (componentes de magias de CONTROLE) e uma poção de cura; T$ 3d6+10.",
    evento: "Catarse quando alguém liga sua marca ao culto ou entidade e isso traz problemas na cena, ou quando descobre algo novo sobre as marcas.",
    caracteristica: ["Sobrevivente", "Sobreviver ao ritual o deixou mais resistente: usa a habilidade \"Marcas Terríveis\"."],
    habilidades: [{ nome: "Marcas Terríveis", custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "você é alvo de habilidade ou magia NECRÓTICA ou de um ataque contra sua SAB", efeito: "Você tem resistência contra esse ATAQUE." }],
  }),
  A("Aristocrata", 123, {
    itens: ["Carta oficial da linhagem", "Roupas finas", "Presente de um aristocrata (até T$ 30)"], dinheiro: "3d10+30",
    pericias: ["Cultura", "Diplomacia"], idiomas: "comum e mais três à escolha",
    equipamento: "Carta oficial da linhagem, roupas finas e um presente de outro aristocrata (até 30 trocados); T$ 3d10+30.",
    evento: "Catarse quando segue à risca um padrão social da nobreza ou quando seu comportamento o põe em perigo.",
    caracteristica: ["Etiquetudo", "Em Cenas de Interação Social, melhora sozinho a atitude de quem é da aristocracia ou se dá bem com ela, e piora a de quem é inimigo da nobreza ou de casas rivais."],
  }),
  A("Artista", 123, {
    itens: ["Itens para a sua arte (T$ 20)", "Uma obra sua", "Roupas comuns ou de fantasia"], dinheiro: "3d6",
    pericias: ["Apresentação", "Aptidão"], idiomas: "comum e mais um à escolha",
    equipamento: "Itens para a sua arte (T$ 20 no total), uma obra sua (ou algo que a represente) e roupas comuns ou de fantasia; T$ 3d6.",
    evento: "Catarse quando sua arte o põe em perigo ou emociona alguém de verdade (ainda falta a sua magnum opus).",
    caracteristica: ["Animar a Plateia", "Em lugar público, 1 PE e 10 minutos de performance: teste de Apresentação ou Aptidão (CD 10). Passando, criaturas inteligentes a até 9 m ficam Encantadas enquanto durar; manter pede novos testes, com CD +1 a cada um."],
  }),
  A("Assistente Magitec", 123, {
    itens: ["Kit de magitec", "Frasco de componente alquímico desconhecido", "Pedaço de projeto magitec"], dinheiro: "3d6+10",
    pericias: ["Arcanismo", "Magitec"], idiomas: "comum e vampyr", idiomasFixos: ["vampyr"],
    equipamento: "Kit de magitec, um frasco de componente alquímico desconhecido (a Mestra define) e um pedaço de projeto magitec inacabado; T$ 3d6+10.",
    evento: "Catarse quando uma engenhoca sua ajuda muito o grupo ou o põe em perigo.",
    caracteristica: ["Engenhoqueiro", "Começa com uma engenhoca magitec de T$ 50. Ao subir de nível e fazer descanso longo numa cidade, pode trocá-la por outra de até T$ 50 × seu nível."],
  }),
  A("Caçador", 124, {
    itens: ["Roupas de viagem", "Armadilha de caça", "Corrente (3 m)", "Arma simples (à escolha)"], dinheiro: "3d6",
    pericias: ["Furtividade", "Natureza"], idiomas: "comum e mais um à escolha",
    equipamento: "Roupas de viagem, armadilha de caça, corrente de 3 m e uma arma simples à escolha; T$ 3d6.",
    evento: "Catarse quando caça uma criatura à sua altura ou quando vira a presa.",
    caracteristica: ["Dia de Caçador", "Em Cenas de Exploração, \"Caça e Coleta\" como ação livre uma vez por rodada. Resistência a dano ESPECIAL por falta de recursos, fome ou fadiga."],
  }),
  A("Comerciante", 124, {
    itens: ["Arma simples ou marcial (até T$ 15, para vender)", "Armadura leve ou escudo (até T$ 20, para vender)", "Baú com cadeado (tesouro até T$ 80)"], dinheiro: "3d6+30",
    pericias: ["Diplomacia", "Manipulação"], idiomas: "comum e mais dois à escolha",
    equipamento: "Mercadoria: uma arma simples (ou marcial, se proficiente) de até T$ 15, uma armadura leve ou escudo (até T$ 20) e um baú trancado com tesouro de até T$ 80; T$ 3d6+30.",
    evento: "Catarse quando uma negociação ajuda muito o grupo ou quando fecha um bom negócio.",
    caracteristica: ["Oferta Relâmpago", "Gasta 1 ponto de catarse: suas habilidades custam −1 PE até o fim do turno (mínimo 1)."],
  }),
  A("Contrabandista", 124, {
    itens: ["Engenhoca contrabandeada com defeito (até T$ 150)", "Arma simples (até T$ 20)"], dinheiro: "3d6+10",
    pericias: ["Aptidão", "Malandragem"], idiomas: "comum e mais um à escolha",
    equipamento: "Engenhoca contrabandeada (até T$ 150) com algum defeito (combine com a Mestra) e uma arma simples de até T$ 20; T$ 3d6+10.",
    evento: "Catarse quando leva mercadorias ou pessoas aonde não deviam estar.",
    caracteristica: ["Crime que Compensa", "Nos cantos sombrios das cidades, vende itens pelo preço cheio e compra armas, armaduras e escudos com 25% de desconto (mas com o descritor QUEBRADIÇO)."],
  }),
  A("Cosmopolita", 125, {
    itens: ["Ingresso para festa exclusiva", "Anel com insígnia de família importante", "Roupas de festa"], dinheiro: "3d6+90",
    pericias: ["Diplomacia", "Intuição"], idiomas: "comum e mais três à escolha",
    equipamento: "Ingresso para uma festa exclusiva, anel com a insígnia de uma família importante e roupas de festa; T$ 3d6+90.",
    evento: "Catarse quando seus contatos ajudam o grupo ou o põem em perigo.",
    caracteristica: ["Popularidade", "Em Cena de Interação Social, o primeiro sucesso já melhora a atitude de uma criatura da cena."],
  }),
  A("Detetive", 125, {
    itens: ["Documentos de casos antigos", "Identificação oficial", "Roupas discretas", "Lampadinha (quebrada)"], dinheiro: "3d6+10",
    pericias: ["Intuição", "Percepção"], idiomas: "comum e mais um à escolha",
    equipamento: "Documentos de casos antigos, identificação oficial, roupas discretas e uma Lampadinha quebrada (consertar custa T$ 50); T$ 3d6+10.",
    evento: "Catarse quando descobre algo novo do seu caso não resolvido ou quando ele o põe em perigo.",
    caracteristica: ["Investigação Precisa", "Uma vez por rodada, vantagem num teste de INT, SAB ou CAR para investigar uma cena, achar ou obter uma informação."],
  }),
  A("Devedor", 125, {
    itens: [], dinheiro: "10d6+30",
    pericias: ["Furtividade", "Malandragem"], idiomas: "comum e mais um à escolha",
    equipamento: "Começa com T$ 10d6+30; a dívida é esse valor × 10.",
    evento: "Catarse quando a dívida o põe em perigo, quando a quita ou quando faz outra.",
    caracteristica: ["Quem deve, teme", "Na iniciativa, qualquer resultado 9 ou menor no dado conta como 10."],
  }),
  A("Erudito", 125, {
    itens: ["Mochila para livros", "Compêndio de história, geografia e biologia", "Lanterna de mão (fluido para 5 cenas)"], dinheiro: "3d6+10",
    pericias: ["Arcanismo", "Cultura", "Doutrinas", "Medicina", "Natureza"], quantos: 2, idiomas: "comum e mais três à escolha",
    equipamento: "Mochila para livros, um compêndio de história, geografia e biologia feito por você e uma lanterna de mão com fluido para 5 cenas; T$ 3d6+10.",
    evento: "Escolha um campo de estudo: catarse quando descobre algo novo dele ou quando ele o põe em perigo.",
    caracteristica: ["Eureka", "Em testes de INT ou SAB para pesquisar ou descobrir informações, 1 PE dá vantagem."],
  }),
  A("Estudioso Feérico", 126, {
    itens: ["Asas preservadas de fada guerreira", "Componentes de magias UTILITÁRIAS"], dinheiro: "3d6+10",
    pericias: ["Arcanismo", "Natureza"], idiomas: "comum, élfico e feérico", idiomasFixos: ["élfico", "feérico"],
    equipamento: "Asas preservadas de uma fada guerreira e componentes de magias UTILITÁRIAS; T$ 3d6+10.",
    evento: "Catarse quando seu estudo das criaturas feéricas traz problemas na cena ou quando descobre algo novo sobre elas.",
    caracteristica: ["Reconhecer Encantos", "Proficiência na Proteção de SAB ou de INT (à escolha)."],
    protecao: ["sab", "int"],
  }),
  A("Herói do Povo", 126, {
    itens: ["Presente de um ato heroico", "Sigilo de 1º grau (1 carga) num equipamento inicial"], dinheiro: "2d6",
    pericias: null, idiomas: "comum e mais um à escolha",
    equipamento: "Um presente de um ato heroico (carta, desenho, troféu…) e um equipamento inicial com Sigilo de 1º grau de uma só carga; T$ 2d6.",
    evento: "Catarse quando resgata alguém em perigo ou se sacrifica por uma causa heroica.",
    caracteristica: ["Chamado Heroico", "Uma vez por cena: ao usar catarse num teste de uma ação heroica, ganha PV temporários iguais ao dado de catarse."],
    rotuloPericia: "1 perícia à escolha (ligada ao seu ato heroico)",
  }),
  A("Juramentado", 126, {
    itens: ["Escudo leve ou pesado (à escolha)", "Kit de curandeiro", "Objeto que prova o juramento"], dinheiro: "3d6+10",
    pericias: ["Percepção", "Medicina"], idiomas: "comum e mais dois à escolha",
    equipamento: "Escudo leve ou pesado, kit de curandeiro e um objeto que prova o juramento; T$ 3d6+10.",
    evento: "Catarse quando se põe em perigo para cumprir os termos do juramento.",
    caracteristica: ["Honrar Promessa", "Proficiência com todos os escudos e numa Proteção que sua classe concede. Quebrar o juramento tira esses benefícios até o fim do Arco (se honrá-lo ou fizer outro)."],
    protecao: "classe",
  }),
  A("Militar", 127, {
    itens: ["Arma simples ou marcial (à escolha)", "Kit de primeiros socorros", "Insígnia militar de um companheiro"], dinheiro: "3d6+10",
    pericias: ["Medicina", "Preparo Físico"], idiomas: "comum e mais um à escolha",
    equipamento: "Uma arma simples (ou marcial, se proficiente), kit de primeiros socorros e a insígnia de alguém importante que treinou com você; T$ 3d6+10.",
    evento: "Catarse quando o passado de guerra o prejudica ou quando ajuda o grupo com seu conhecimento tático.",
    caracteristica: ["Veterano de Campo", "Iniciativa ganha a modificação +1 PE [ADICIONA]: teste de INT, SAB ou CAR contra a CD do ambiente; passando, vantagem em todos os testes na sua primeira rodada."],
  }),
  A("Navegante", 127, {
    itens: ["Veículo pequeno quebrado (guardado)", "Arma simples (até T$ 20)", "Lanterna"], dinheiro: "3d6+10",
    pericias: ["Aptidão", "Cultura"], idiomas: "comum e mais dois à escolha",
    equipamento: "Um veículo pequeno quebrado (terrestre, aquático ou aéreo) guardado num lugar de confiança (a Mestra diz como consertar), uma arma simples de até T$ 20 e uma lanterna; T$ 3d6+10.",
    evento: "Catarse quando seu conhecimento ajuda numa jornada ou quando começa uma Cena de Exploração.",
    caracteristica: ["Carteira Opathiana de Habilitação", "Num veículo, 1 PE dá proficiência na Aptidão para conduzi-lo (expert, se já for proficiente) até o fim da cena."],
    rotuloPericia: "Aptidão (Navegação: aéreos, aquáticos ou terrestres) ou Cultura",
  }),
  A("Procurado", 127, {
    itens: ["Item ligado ao motivo de ser procurado (até T$ 20)"], dinheiro: "3d6+10",
    pericias: ["Furtividade", "Malandragem"], idiomas: "comum e mais dois à escolha",
    equipamento: "Um item de até T$ 20 ligado ao motivo de ser procurado; T$ 3d6+10.",
    evento: "Catarse quando o reconhecem como procurado ou quando se arrisca para não descobrirem quem é.",
    caracteristica: ["Sempre em Fuga", "No começo do turno, 1 PE: +3 m (2 q) de deslocamento até o fim do turno."],
  }),
  A("Proletário", 128, {
    itens: ["Mochila com equipamento do ofício (até T$ 20)", "Arma simples ou marcial do ofício", "Objeto importante para você"], dinheiro: "6d6+10",
    pericias: ["Preparo Físico", "Aptidão"], idiomas: "comum e mais um à escolha",
    equipamento: "Mochila com equipamento do seu ofício (até T$ 20), uma arma simples (ou marcial, se proficiente) ligada ao trabalho e um objeto importante para você; T$ 6d6+10.",
    evento: "Catarse quando sua experiência no ofício contribui para a cena.",
    caracteristica: ["Descanso Merecido", "No começo de uma Cena de Descanso, 1 ponto de catarse: você e os aliados rolam cada dado de vida duas vezes e ficam com o melhor, e recuperam +1 PE por dado de vida usado."],
  }),
  A("Viajante Intrépido", 128, {
    itens: ["Roupas de viajante"], dinheiro: "5d6+30",
    pericias: ["Natureza", "Percepção"], idiomas: "comum, bo e mais dois à escolha", idiomasFixos: ["bo"],
    equipamento: "Roupas de viajante de uma região onde já esteve e T$ 5d6+30 em equipamento de exploração.",
    evento: "Catarse quando aprende algo novo sobre um lugar inédito.",
    caracteristica: ["Pé na Estrada", "Em Cenas de Exploração, \"Suporte\" como ação livre uma vez por rodada; as consequências do deslocamento caem um passo (a pé passa a dar vantagem em testes de SAB)."],
  }),
];

// Devedor: a dívida é o dinheiro inicial × 10. Viajante: o dinheiro é para
// equipamento de exploração.
export const NOTA_DO_DINHEIRO = { "Devedor": "dívida = valor × 10", "Viajante Intrépido": "para equipamento de exploração" };

export const NOMES_DOS_ANTECEDENTES = ANTECEDENTES_DO_LIVRO.map((a) => a.nome);

const mesma = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
export function antecedentePorNome(nome) { return ANTECEDENTES_DO_LIVRO.find((a) => mesma(a.nome, nome)) || null; }

// 10/12 (pedido do Pedro): o Evento Marcante do antecedente entra sozinho
// na ficha. Trocar de antecedente troca o texto, a não ser que o jogador
// já tenha escrito o dele (aí fica). Ficha antiga sem o campo ganha o do
// antecedente; campo apagado de propósito ("") fica vazio.
export function eventoAoTrocarAntecedente(atual, antes, depois) {
  const velho = antecedentePorNome(antes)?.evento || "";
  const novo = antecedentePorNome(depois)?.evento || "";
  const t = String(atual ?? "").trim();
  return !t || t === velho ? novo : atual;
}
export function eventoInicial(f) {
  if (f?.eventoMarcante !== undefined && f?.eventoMarcante !== null) return f.eventoMarcante;
  return antecedentePorNome(f?.antecedente)?.evento || "";
}

// Habilidades de catálogo de cada antecedente: a característica (passiva) e
// as habilidades que ela concede.
const base = (a, extra) => ({ tipo: "habilidade", origem: "ANT", antecedente: a.nome, grupo: "Antecedente", pagina: a.pagina, custo: 0, execucao: "",
  descritores: a.nome.toUpperCase(), ataqueTexto: "", ataque: null, modificacoes: [], ...extra });
export const HABILIDADES_DE_ANTECEDENTE = ANTECEDENTES_DO_LIVRO.flatMap((a) => [
  base(a, { id: a.id, nome: a.caracteristica[0], passiva: true, efeito: a.caracteristica[1] }),
  ...a.habilidades.map((h) => base(a, { id: `${a.id}-${slug(h.nome)}`, ...h })),
]);
export function habilidadesDoAntecedente(nome) {
  const a = antecedentePorNome(nome);
  return a ? HABILIDADES_DE_ANTECEDENTE.filter((h) => h.antecedente === a.nome) : [];
}
export function antecedenteParaFicha(h, novoId) {
  const { antecedente, grupo, ...resto } = h;
  return JSON.parse(JSON.stringify({ ...resto, id: novoId("hab"), catalogo: h.id, grupo, de: `Antecedente: ${antecedente}` }));
}

// Escolhas de proficiência (mesmo formato de ESCOLHAS_DE_PROFICIENCIA) e
// idiomas fixos (mesmo formato de PROFICIENCIAS_DO_LEGADO).
export const ESCOLHAS_DO_ANTECEDENTE = Object.fromEntries(ANTECEDENTES_DO_LIVRO.map((a) => {
  const ped = [{ id: "pericia", tipo: "pericia", quantos: a.quantos || 1, ...(a.pericias ? { opcoes: a.pericias } : {}),
    rotulo: `${a.nome}: ${a.rotuloPericia || (a.quantos ? `${a.quantos} perícias` : `${a.pericias.join(" ou ")}`)}` }];
  if (a.protecao) ped.push({ id: "protecao", tipo: "protecao", quantos: 1, ...(Array.isArray(a.protecao) ? { opcoes: a.protecao } : { daClasse: true }),
    rotulo: `${a.nome}: Proteção ${Array.isArray(a.protecao) ? a.protecao.map((x) => x.toUpperCase()).join(" ou ") : "(da sua classe)"}` });
  return [a.id, ped];
}));
export const PROFICIENCIAS_DO_ANTECEDENTE = Object.fromEntries(ANTECEDENTES_DO_LIVRO.filter((a) => a.idiomasFixos.length).map((a) => [a.id, { idiomas: a.idiomasFixos }]));
