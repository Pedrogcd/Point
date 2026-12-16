// Compêndio do Skyfall RPG no site do Dance of the Dead (07/12). Fonte:
// Livro Básico (Pedro Coimbra e Silvia Sala). Pedro informou que tem
// autorização para publicar o conteúdo; esta primeira versão traz a
// estrutura completa, nomes, números e tabelas, resumos escritos por nós e
// a página do livro (p.) de cada item. O texto integral de cada seção pode
// entrar depois em `texto`, seção a seção.

import { DEUSAS as DEUSAS_DO_CATALOGO, HABILIDADES_DE_BENCAO } from "./bencaos.js";

// Páginas do Livro Básico (numeração impressa do sumário).
import { ANTECEDENTES_DO_LIVRO } from "./antecedentes.js";
export const SECOES = [
  { id: "regras", nome: "Regras básicas" },
  { id: "criacao", nome: "Criação de personagem" },
  { id: "legados", nome: "Legados e maldições" },
  { id: "antecedentes", nome: "Antecedentes" },
  { id: "classes", nome: "Classes" },
  { id: "trilhas", nome: "Trilhas e bênçãos" },
  { id: "pericias", nome: "Perícias" },
  { id: "condicoes", nome: "Condições" },
  { id: "equipamento", nome: "Equipamento" },
  { id: "magia", nome: "Magia" },
  { id: "mundo", nome: "Opath e guildas" },
];

export const REGRAS = [
  { titulo: "Atributos e Proteções", pagina: 19, texto: "Seis atributos: Força (FOR), Destreza (DES), Constituição (CON), Inteligência (INT), Sabedoria (SAB) e Carisma (CAR), usados como modificadores. Cada atributo tem uma Proteção = 10 + atributo + bônus de proficiência (se proficiente naquela Proteção). A Proteção é a dificuldade de ataques e efeitos contra a personagem: ataques com armas costumam ir contra a Proteção de DES." },
  { titulo: "Bônus de proficiência", pagina: 20, texto: "Sobe com o nível: +2 nos níveis 1–4, +3 nos níveis 5–8 e +4 nos níveis 9–12. Soma em perícias, ataques, Proteções e habilidades em que a personagem é proficiente. Expert soma o bônus duas vezes." },
  { titulo: "Testes", pagina: 25, texto: "A Mestre escolhe o atributo; o jogador propõe a perícia. Rola 1d20 + atributo + proficiência (se proficiente na perícia; 2× se expert). Igualou ou passou a CD, sucesso. Testes opostos: vence o maior resultado." },
  { titulo: "Vantagem e desvantagem", pagina: 29, texto: "Com vantagem, rola 2d20 e fica com o maior; com desvantagem, com o menor. A ordem de uma jogada: atributo, perícia, vantagem/desvantagem, expert, dados, soma e, por último, catarse." },
  { titulo: "Catarse", pagina: 21, texto: "Até 5 pontos por personagem. Um ponto rola 1d6 para somar ou subtrair de qualquer jogada (decidido antes de rolar), sempre por último; ou, com uma ação livre, vira pontos de ênfase temporários. Ganha-se pela melancolia do legado, pelo evento marcante do antecedente, por decisão do grupo e pela recarga de habilidades de inimigos (no máximo 1 por fonte por cena)." },
  { titulo: "Pontos temporários", pagina: 22, texto: "Não acumulam (fica a maior quantidade), duram até o próximo descanso e são gastos antes dos permanentes." },
  { titulo: "Ênfase (PE)", pagina: 23, texto: "Reserva para habilidades e magias; personagens de 1º nível têm 3 PE e todas as classes ganham 3 por nível. Recupera em cenas de descanso. Modificações ([ADICIONA], [MUDA], [REMOVE]) gastam PE extras, no máximo o bônus de proficiência por uso." },
  { titulo: "Sombra", pagina: 24, texto: "Toda personagem começa com 5 pontos de sombra." },
  { titulo: "Cenas", pagina: 36, texto: "O jogo se divide em cenas de combate, desafio, interação social, exploração e descanso." },
  { titulo: "Combate: deslocamento e mapa", pagina: 40, texto: "Cada quadrado vale 1,5 m e a diagonal conta como um quadrado. Ataques feitos durante deslocamentos especiais têm desvantagem. Cada criatura tem uma ação por rodada." },
  { titulo: "Ataques", pagina: 41, texto: "Corpo a corpo: FOR vs DES, dano ARMA + FOR. À distância: DES vs DES, dano ARMA + DES (o alvo fica Protegido se você estiver na área de ameaça dele). Superioridade: FOR vs FOR, para empurrar 1,5 m, agarrar, derrubar ou desarmar (criaturas do seu tamanho ou menores). Mágico: usa o atributo-chave de conjuração; no erro, costuma causar metade do dano e nenhum efeito. Em área: uma jogada de ataque por alvo e uma de dano para todos." },
  { titulo: "Dano, resistência e redução", pagina: 43, texto: "Resistência divide o dano por 2 (para baixo); vulnerabilidade multiplica por 2; redução subtrai. Aplica primeiro a redução, depois resistência ou vulnerabilidade." },
  { titulo: "Críticos", pagina: 43, texto: "1 no d20 de ataque é erro crítico (sempre erra). 20 é acerto crítico: sempre acerta e dobra a quantidade de dados de dano (os modificadores somam normalmente; catarse não dobra)." },
  { titulo: "Ajudar", pagina: 41, texto: "Ação: o aliado faz o próximo teste com vantagem até o fim do próximo turno dele." },
  { titulo: "Descanso", pagina: 60, texto: "Cenas de descanso recuperam ênfase e permitem gastar dados de vida para recuperar pontos de vida." },
];

export const CRIACAO = {
  pagina: 63,
  passos: ["Escolher o legado (e, se houver, a maldição)", "Escolher o antecedente", "Escolher a classe (e depois as trilhas)", "Determinar os atributos", "Toques finais: proficiências, idiomas, dados de vida, PV, bônus de proficiência, PE e sombra (5)"],
  atributos: [
    { nome: "Valores fixos (equilibrado)", texto: "Distribua +3, +2, +1, +1, +0 e −1; depois +1 em um atributo. Nenhum passa de +3." },
    { nome: "Rolagem (convencional)", texto: "6 × (4d6, descarta o menor) e converte: 3 → −4; 4–5 → −3; 6–7 → −2; 8–9 → −1; 10–11 → +0; 12–13 → +1; 14–15 → +2; 16–17 → +3; 18 → +4. Se a soma ficar abaixo de +6, rerrola o menor. Pode trocar dois valores de lugar." },
    { nome: "Em ordem (arriscado)", texto: "Como a rolagem, mas na ordem FOR, DES, CON, INT, SAB, CAR; soma mínima +4." },
  ],
  paginaAtributos: 153,
};

export const LEGADOS = [
  ["Anuro", 67], ["Draco", 71], ["Elfe", 75], ["Gnomo", 79], ["Humani", 83], ["Kishin", 87],
  ["Sanguir", 91], ["Tatsunoko", 95], ["Tôra", 99], ["Urodelo", 103], ["Walshie", 107],
  ["Herculen", 417], ["Petalin", 419], ["Jotun", 425], ["Naga", 427], ["Querub", 429],
].map(([nome, pagina]) => ({ nome, pagina }));
export const MALDICOES = [["Aetherídeo", 113], ["Górgon", 115], ["Retornado", 117], ["Sombrio", 119]].map(([nome, pagina]) => ({ nome, pagina }));
export const NOTA_LEGADOS = "Herculen e Petalin (universo 37:34) e Jotun, Naga e Querub (universo 12:34) são legados opcionais de universos alternativos (cap. 7). Cada legado tem uma Melancolia, que rende catarse quando interpretada. Truques e magias de legado ou maldição não precisam de componente material nem sofrem com armadura.";

export const ANTECEDENTES = ANTECEDENTES_DO_LIVRO.map(({ nome, pagina }) => ({ nome, pagina }));
export const NOTA_ANTECEDENTES = "Cada antecedente dá proficiência em perícias, idiomas (comum e mais um, em geral), equipamento inicial e um Evento Marcante, que rende catarse quando influencia as decisões da personagem.";

export const CLASSES = [
  { nome: "Combatente", pagina: 131, dado: "1d10", pv1: "10 + CON", pvNivel: "1d10 (ou 6) + CON", pe: "3 por nível",
    armaduras: "leves, pesadas e escudos", armas: "simples e marciais", protecoes: "CON e uma entre FOR ou DES",
    pericias: "Preparo Físico e duas entre Cultura, Intimidação, Intuição, Percepção ou Natureza", extras: "Aptidão (Navegação) de um tipo de veículo e um idioma", dinheiro: "T$ 3d6+10" },
  { nome: "Especialista", pagina: 139, dado: "1d8", pv1: "8 + CON", pvNivel: "1d8 (ou 5) + CON", pe: "3 por nível",
    armaduras: "leves", armas: "simples", protecoes: "duas à escolha",
    pericias: "cinco à escolha", extras: "duas Aptidões e um idioma, ou três idiomas", dinheiro: "T$ 3d6+10" },
  { nome: "Ocultista", pagina: 147, dado: "1d6", pv1: "6 + CON", pvNivel: "1d6 (ou 4) + CON", pe: "3 por nível",
    armaduras: "nenhuma", armas: "simples", protecoes: "o atributo-chave de conjuração e mais uma",
    pericias: "uma entre Arcanismo, Doutrinas ou Natureza e três entre Aptidão, Arcanismo, Cultura, Doutrinas, Intuição, Magitec, Medicina, Natureza ou Percepção", extras: "dois idiomas", dinheiro: "T$ 3d6+15" },
];
export const NOTA_CLASSES = "Toda classe pode trocar uma perícia por proficiência com armas de fogo ou com uma arma regional. Multiclasse e multitrilha: p. 153.";

export const TRILHAS = [
  ["Alquimista", 157], ["Artesão de Guilda", 161], ["Assassino", 163], ["Cavaleiro Tóptero", 165], ["Comandante", 169], ["Devoto", 171],
  ["Elementalista", 173], ["Guerreiro Koi", 177], ["Herdeiro Ancestral", 180], ["Magitécnico", 183], ["Malandro", 187], ["Mestre das Armas", 189],
  ["Mestre das Feras", 191], ["Necromante", 194], ["Pactuado", 198], ["Protetor dos Ermos", 201], ["Pugilista", 203], ["Vendedor Ambulante", 205],
].map(([nome, pagina]) => ({ nome, pagina }));
export const DEUSAS = { pagina: 209, texto: "Deusas, dogmas e bênçãos (lista de bênçãos na p. 214)." };

export const PERICIAS = [
  ["Apresentação", "Performar para o público, manter um personagem e se apresentar bem (substitui Atuação)."],
  ["Aptidão", "Ferramentas e ofícios: forja, veneno, alquimia, cartografia, culinária, navegação, instrumentos e outros. Vira “Aptidão com ___”."],
  ["Arcanismo", "Magia, Arcanum, itens mágicos, símbolos esotéricos e cosmologia."],
  ["Cultura", "Sociedade, costumes e atualidades de Opath (substitui História)."],
  ["Diplomacia", "Convencer com diplomacia e entender relações políticas (substitui Persuasão)."],
  ["Doutrinas", "Religião, liturgia, deusas, titãs, mitos e rituais (substitui Religião)."],
  ["Furtividade", "Esgueirar-se, passar despercebido e esconder objetos."],
  ["Intimidação", "Ameaçar, coagir e cooptar."],
  ["Intuição", "Perceber intenções e mentiras e prever o próximo movimento."],
  ["Magitec", "Estudo e construção de tecnologia movida a magia; funciona como uma Aptidão."],
  ["Malandragem", "Contatos, malícia urbana, arrombar e sabotar (substitui Prestidigitação)."],
  ["Manipulação", "Mentir e trapacear sem ser notado (substitui Enganação)."],
  ["Medicina", "Primeiros socorros, doenças, ferimentos, remédios e cura."],
  ["Natureza", "Ambiente natural, rastros, animais e sobrevivência (une Natureza, Adestrar Animais e Sobrevivência)."],
  ["Percepção", "Notar, ouvir, procurar pistas e examinar (une Percepção e Investigação)."],
  ["Preparo Físico", "Saltos, corrida, natação, escalada e acrobacias (une Acrobacia e Atletismo)."],
].map(([nome, texto]) => ({ nome, texto, pagina: 27 }));

export const CONDICOES = [
  ["Agarrado", "Está Contido; pode usar uma ação para um teste oposto de FOR e se soltar."],
  ["Agarrando", "Arrasta o agarrado consigo com metade do deslocamento."],
  ["Amedrontado", "Desvantagem em testes de atributo e ataque; não se aproxima da fonte do medo."],
  ["Atordoado", "Incapacitado, não se move, falha em testes de FOR e DES e fica Desprotegido."],
  ["Caído", "Só rasteja até se levantar; desvantagem em ataques."],
  ["Desorientado", "Desprotegido, com desvantagem em testes de sentidos e em ataques."],
  ["Desprotegido", "Ataques contra a Proteção indicada têm vantagem. Protegido anula."],
  ["Em Chamas", "Contador a partir de 1: sofre 1d6 de dano ígneo por contador no início do turno; o contador sobe no fim do turno; uma ação apaga."],
  ["Encantado", "Não ataca quem o encantou, que tem vantagem para interagir socialmente com ele."],
  ["Envenenado", "Desvantagem em testes."],
  ["Incapacitado", "Não faz ações nem reações."],
  ["Inconsciente", "Incapacitado, imóvel, Caído e Desprotegido; ataque bem-sucedido a até 1,5 m é crítico."],
  ["Inspirado", "Sob uma habilidade de INSPIRAÇÃO (uma por vez; dura a cena se nada disser)."],
  ["Invisível", "Não pode ser visto sem magia ou sentido especial; fica Protegido e com vantagem em ataques."],
  ["Machucado", "Com metade dos PV totais ou menos."],
  ["Marcado", "Contador que sobe a cada aplicação na cena; some no fim da cena."],
  ["Paralisado", "Incapacitado, sem mover ou falar, Desprotegido; ataque a até 1,5 m é crítico."],
  ["Petrificado", "Vira pedra: Incapacitado, Desprotegido, resistência a todo dano, imune a veneno e doença."],
  ["Protegido", "Ataques contra a Proteção indicada têm desvantagem. Desprotegido anula."],
  ["Provocado", "Desvantagem para atacar qualquer um que não seja quem provocou."],
].map(([nome, texto]) => ({ nome, texto, pagina: 495 }));

// Tabelas de equipamento (Capítulo 3). Preço em T$ (trocados).
const arma = (nome, preco, dano, alcance, volume, descritores, maos) => ({ nome, preco, dano, alcance, volume, descritores, maos });
export const ARMAS = [
  { grupo: "Armas simples", pagina: 222, itens: [
    arma("Adaga", "T$ 2", "1d4", "9 m", 1, "Perfurante, Arremessável, Leve", 1),
    arma("Ataque desarmado", "—", "1d3", "—", "—", "Contundente, Leve", 1),
    arma("Clava", "—", "1d6", "—", 2, "Contundente", 1),
    arma("Bastão curto", "—", "1d4", "—", 1, "Contundente, Leve", 1),
    arma("Besta leve", "T$ 35", "1d6", "18 m", 2, "Perfurante, Disparável, Recarregável (1 B)", 1),
    arma("Foice", "T$ 4", "1d6", "—", 1, "Cortante, Leve", 1),
    arma("Funda", "—", "1d4", "18 m", 0, "Contundente, Disparável, Composto, Recarregável (1 L)", 1),
    arma("Lança", "T$ 2", "1d6", "6 m", 2, "Perfurante, Arremessável", 1),
    arma("Maça", "T$ 12", "1d6", "—", 2, "Contundente", 1),
    arma("Arco curto", "T$ 30", "1d6", "18 m", 2, "Perfurante, Disparável, Recarregável (1 L)", 2),
    arma("Bastão longo", "—", "1d6/1d8", "—", 2, "Contundente, Dupla", 2),
    arma("Lança longa", "T$ 15", "1d8", "—", 2, "Perfurante", 2),
    arma("Tacape", "—", "1d10", "—", 3, "Contundente, Pesada", 2),
  ] },
  { grupo: "Armas marciais", pagina: 224, itens: [
    arma("Escudo leve", "T$ 5", "1d4", "—", 2, "Contundente, Leve", 1),
    arma("Escudo pesado", "T$ 15", "1d6", "—", 3, "Contundente, Pesado", 1),
    arma("Espada curta", "T$ 10", "1d6", "—", 2, "Cortante, Leve", 1),
    arma("Espada longa", "T$ 15", "1d8", "—", 2, "Cortante, Versátil (1d10)", 1),
    arma("Florete", "T$ 20", "1d6", "—", 2, "Perfurante, Leve", 1),
    arma("Machadinha", "T$ 6", "1d6", "9 m", 1, "Arremessável, Cortante", 1),
    arma("Machado de batalha", "T$ 10", "1d8", "—", 3, "Cortante, Versátil (1d10)", 1),
    arma("Mangual", "T$ 8", "1d8", "—", 2, "Contundente, Superior", 1),
    arma("Martelo de batalha", "T$ 12", "1d8", "—", 3, "Contundente, Versátil (1d10)", 1),
    arma("Picareta", "T$ 8", "1d6", "—", 2, "Perfurante", 1),
    arma("Tridente", "T$ 15", "1d8", "—", 2, "Perfurante, Superior", 1),
    arma("Alabarda", "T$ 10", "1d10", "—", 3, "Cortante, Alongada, Pesada", 2),
    arma("Arco longo", "T$ 100", "1d8", "18 m", 3, "Perfurante, Composto, Disparável, Recarregável (1 L)", 2),
    arma("Besta pesada", "T$ 50", "1d10", "18 m", 2, "Perfurante, Disparável, Recarregável (1 A)", 2),
    arma("Gadanho", "T$ 18", "2d4", "—", 3, "Cortante, Letal, Pesada", 2),
    arma("Lança de montaria", "T$ 10", "1d8", "—", 3, "Perfurante, Montada", 2),
    arma("Machado de guerra", "T$ 20", "1d12", "—", 3, "Cortante, Pesada", 2),
    arma("Martelo de guerra", "T$ 22", "1d12", "—", 3, "Contundente, Pesada", 2),
    arma("Montante", "T$ 50", "2d6", "—", 3, "Cortante, Pesada", 2),
  ] },
  { grupo: "Armas de fogo", pagina: 225, itens: [
    arma("Pistola de duelo", "T$ 90", "2d4", "9 m", 1, "Perfurante, Disparável, Recarregável (1 A)", 1),
    arma("Revólver", "T$ 250", "2d6", "18 m", 1, "Perfurante, Disparável, Recarregável (4 A + B)", 1),
    arma("Canhão de chão", "T$ 450", "2d10", "18 m", 4, "Perfurante, Disparável, Letal, Recarregável (1 A + B)", 2),
    arma("Escopeta", "T$ 600", "2d8", "9 m", 3, "Perfurante, Disparável, Espalhafatosa, Recarregável (1 A)", 2),
    arma("Rifle", "T$ 750", "2d8", "18 m", 3, "Perfurante, Disparável, Preciso, Recarregável (1 A)", 2),
  ] },
  { grupo: "Armas regionais", pagina: 226, itens: [
    arma("Bumerangue", "T$ 10", "1d8", "18 m", 1, "Contundente, Arremessável, Leve, Retornável", 1),
    arma("Chicote", "T$ 2", "1d6", "—", 1, "Cortante, Alongada, Leve", 1),
    arma("Leque", "T$ 100", "1d4", "—", 1, "Cortante, Eficiente (Manipulação e Malandragem), Leve", 1),
    arma("Lâmina retrátil", "T$ 35", "1d6", "—", 1, "Cortante, Leve, Letal", 1),
    arma("Piolet", "T$ 100", "1d6", "—", 1, "Perfurante, Eficiente (Preparo Físico), Leve", 1),
    arma("Sabre flexível", "T$ 60", "1d8", "—", 2, "Perfurante, Leve, Superior", 1),
    arma("Yedo", "T$ 100", "1d8", "—", 2, "Cortante, Leve, Versátil (1d10)", 1),
    arma("Foice e corrente", "T$ 25", "1d6/1d8", "6 m", 3, "Cortante, Arremessável, Dupla, Leve, Retornável, Superior", 2),
    arma("Wol-do", "T$ 150", "2d6", "—", 4, "Cortante, Alongada, Letal, Leve", 2),
  ] },
];
export const ARMADURAS = { pagina: 227, nota: "Armaduras e escudos reduzem o dano de ataques contra Proteções físicas. Sem proficiência, a armadura não dá a redução. Combatentes usam leves, pesadas e escudos; Especialistas, leves; Ocultistas podem trocar uma perícia por proficiência.", itens: [
  { nome: "Armadura acolchoada", tipo: "Leve", preco: "T$ 5", reducao: 1, volume: 1, descritores: "Barulhenta" },
  { nome: "Armadura de couro", tipo: "Leve", preco: "T$ 20", reducao: 1, volume: 2, descritores: "—" },
  { nome: "Armadura de couro batido", tipo: "Leve", preco: "T$ 45", reducao: 2, volume: 3, descritores: "—" },
  { nome: "Cota de malha", tipo: "Pesada", preco: "T$ 40", reducao: 3, volume: 3, descritores: "Barulhenta" },
  { nome: "Armadura lamelar", tipo: "Pesada", preco: "T$ 100", reducao: 3, volume: 4, descritores: "—" },
  { nome: "Armadura de talas", tipo: "Pesada", preco: "T$ 350", reducao: 4, volume: 7, descritores: "Barulhenta" },
  { nome: "Armadura de placas", tipo: "Pesada", preco: "T$ 1500", reducao: 5, volume: 9, descritores: "Barulhenta" },
  { nome: "Escudo leve", tipo: "Escudo", preco: "T$ 10", reducao: 1, volume: 2, descritores: "—" },
  { nome: "Escudo pesado", tipo: "Escudo", preco: "T$ 20", reducao: 2, volume: 3, descritores: "—" },
] };
// 16/12: outros itens das tabelas 3-8 a 3-10 e 3-14 (p. 231–237): nome,
// preço, volume e um efeito resumido (com página para o texto completo).
const outro = (nome, preco, volume, efeito = "") => ({ nome, preco, volume, efeito });
export const OUTROS_ITENS = [
  { grupo: "Equipamentos diversos", pagina: 231, itens: [
    outro("Aríete portátil", "T$ 4", 3, "vantagem em FOR para arrombar portas"),
    outro("Armadilha de caça", "T$ 5", 3, "ataque +3 vs DES, 1d4 perfurante, prende (FOR 13)"),
    outro("Bolsa para componentes", "T$ 25", 1, "guarda componentes de magia sem custo"),
    outro("Cadeado", "T$ 10", 1, "abrir sem a chave: DES 15"),
    outro("Caixa para fogo", "T$ 1", 1, "acende tocha com uma ação"),
    outro("Corda de cânhamo (15 m)", "T$ 1", 2, "2 PV; romper: FOR 17"),
    outro("Corda de seda (15 m)", "T$ 10", 1, "2 PV; romper: FOR 17"),
    outro("Corrente (3 m)", "T$ 5", 2, "10 PV; romper: FOR 20"),
    outro("Kit de curandeiro", "T$ 5", 1, "10 usos; ação: estabiliza com 0 PV"),
    outro("Lanterna", "T$ 5", 1, "luz 4,5 m + meia-luz 9 m; 6 h por frasco de óleo"),
    outro("Mochila", "T$ 2", 1, "carrega até 8 de volume"),
    outro("Pá", "T$ 2", 1),
    outro("Pé-de-cabra", "T$ 2", 1, "vantagem em FOR onde caiba alavanca"),
    outro("Pedra de amolar", "T$ 1", 1),
    outro("Rações (1 dia)", "T$ 1", 1),
    outro("Roupas (comuns)", "T$ 2", 1),
    outro("Roupas (fantasia)", "T$ 5", 1),
    outro("Roupas (finas)", "T$ 15", 1),
    outro("Roupas (viagem)", "T$ 2", 1),
    outro("Saco de dormir", "T$ 1", 1),
    outro("Tenda (para duas pessoas)", "T$ 2", 3),
    outro("Tocha", "T$ 2", 1, "1 h; luz 6 m + meia-luz 6 m; acerto corpo a corpo: 1 ígneo"),
  ] },
  { grupo: "Munição", pagina: 231, itens: [
    outro("Flechas (20)", "T$ 1", 1, "perdida ao disparar"),
    outro("Dardos de zarabatana (50)", "T$ 1", 1, "perdida ao disparar"),
    outro("Virotes de besta (20)", "T$ 1", 1, "perdida ao disparar"),
    outro("Balas de funda (20)", "T$ 1", 1, "perdida ao disparar"),
    outro("Cápsulas de disparo (20)", "T$ 10", 1, "perdida ao disparar"),
  ] },
  { grupo: "Poções e consumíveis", pagina: 233, itens: [
    outro("Ácido", "T$ 150", 1, "ação, 6 m: ataque à distância, 2d6 ácido"),
    outro("Antitoxina", "T$ 150", 1, "Protegido contra VENENOSO/Envenenado até o próximo descanso"),
    outro("Antídoto", "T$ 50", 1, "num descanso: remove uma doença"),
    outro("Fogo kishi", "T$ 100", 1, "ação, 6 m: DES vs DES, 1d4 ígneo e Em Chamas"),
    outro("Poção de cura", "T$ 250", 1, "cura 2d4+2 PV"),
    outro("Poção de cura maior", "T$ 500", 1, "cura 4d4+4 PV"),
    outro("Poção de cura superior", "T$ 1.000", 1, "cura 8d4+8 PV"),
    outro("Poção de cura suprema", "T$ 2.500", 1, "cura 10d4+20 PV"),
    outro("Poção de escalada", "T$ 50", 1, "escalada = deslocamento até o fim da cena"),
    outro("Poção de força de gigante", "T$ 900", 1, "FOR vira +5 até o fim da cena"),
    outro("Poção de invisibilidade", "T$ 250", 1, "Invisível até o fim da cena ou até atacar/conjurar"),
    outro("Poção de resistência a dano", "T$ 250", 1, "resistência a um tipo (d10) até o fim da cena"),
    outro("Poção de respirar na água", "T$ 50", 1, "respira submerso até o próximo descanso longo"),
    outro("Poção de simpatia animal", "T$ 50", 1, "\"Simpatia Animal\" sem PE até o descanso longo"),
    outro("Poção de velocidade", "T$ 900", 1, "+1 ação bônus até o fim da cena"),
  ] },
  { grupo: "Venenos", pagina: 233, itens: [
    outro("Veneno básico", "T$ 100", 1, "ação: arma ou 3 munições; POTENTE, +1d4 venenoso"),
    outro("Veneno de serpente", "K$ 2", 1, "como o básico, +3d6 venenoso"),
    outro("Veneno de serpe silvestre", "K$ 12", 1, "como o básico, +7d6 venenoso"),
    outro("Veneno de lótus selvagem", "K$ 20", 1, "como o básico, +12d6 venenoso"),
  ] },
  { grupo: "Engenhocas magitec", pagina: 236, itens: [
    outro("Águalin", "T$ 100", 1, "purifica água (10 L por carga)"),
    outro("Bolsão", "T$ 300", 2, "+20 de limite de volume; itens de até 5"),
    outro("Carteira", "T$ 150", 1, "guarda até K$ 10 em moedas e gemas"),
    outro("Lampadinha", "T$ 100", 2, "luz que se ajusta; fixa num lugar; 6 h"),
    outro("Lunax", "T$ 150", 1, "relógio de hora e dia, até no subterrâneo"),
    outro("Precision T", "T$ 50", 1, "temperatura exata; 3 medições"),
    outro("Salva-Sono", "T$ 50", 2, "protege de sonhos ruins"),
    outro("Tá-ali!", "T$ 300", 1, "aponta para o marco; Magitec no teste de Navegador"),
  ] },
];
export const DESCRITORES_DE_EQUIPAMENTO = [
  ["Alongada", "Alcança um espaço adicional."], ["Arremessável", "Pode ser arremessada, usando FOR no ataque à distância."],
  ["Barulhenta", "Atrapalha quem tenta ser furtivo."], ["Composto", "Ataques à distância com ela podem somar FOR no dano."],
  ["Contundente / Cortante / Perfurante", "Tipo de dano físico da arma."], ["Disparável", "Usa munição e precisa ser recarregada."],
  ["Dupla", "Permite o ataque com duas armas."], ["Eficiente", "Vantagem no teste da perícia indicada."],
  ["Espalhafatosa", "Chama atenção ao ser usada."], ["Leve", "Arma pequena e ágil."],
  ["Letal", "Efeito extra no acerto crítico."], ["Montada", "Feita para uso montado."],
  ["Pesada", "Exige grande força para usar."], ["Preciso", "+2 nas jogadas de ataque."],
  ["Recarregável (X)", "Quantas munições cabem e a ação para recarregar."], ["Retornável", "Volta para quem arremessou."],
  ["Superior", "Arma de qualidade superior."], ["Versátil (dado)", "Arma de uma mão que usa o dado maior com duas mãos."],
].map(([nome, texto]) => ({ nome, texto, pagina: 229 }));
export const OUTROS_EQUIPAMENTOS = [
  ["Volume e limite de carga", 219], ["Riqueza e moedas (T$, trocados)", 219], ["Equipamento inicial", 220],
  ["Equipamentos diversos e serviços", 231], ["Poções, venenos e consumíveis mágicos", 233], ["Alimentação, hospedagem e transporte", 235],
  ["Engenhocas magitec", 236], ["Sinapses", 238], ["Materiais especiais", 239], ["Sigilos e fragmentos arcanos", 241],
].map(([nome, pagina]) => ({ nome, pagina }));

export const MAGIA = {
  pagina: 260,
  regras: [
    { titulo: "Camadas do Arcanum", pagina: 262, texto: "As magias vêm em camadas: Truques, Superficial, Rasa e Profunda. Ter acesso a camadas superiores fortalece os truques ofensivos que você conhece." },
    { titulo: "Conjurando", pagina: 264, texto: "Cada magia lista custo em PE, camada, tipo, tempo de execução (ação, ação bônus, reação ou mais tempo), alcance, componentes, duração e descritores. Magias de tempo longo exigem concentração; se ela quebrar, a magia falha e o PE é gasto." },
    { titulo: "Modificações", pagina: 263, texto: "PE extras mudam ou ampliam a magia, no máximo o bônus de proficiência por conjuração; cada modificação vale uma vez, salvo indicação. Algumas modificações de truque usam catarse (só Ocultistas)." },
    { titulo: "Alcances e áreas", pagina: 265, texto: "Cone, cilindro, esfera, linha, toque e pessoal." },
    { titulo: "Armaduras e o Arcanum", pagina: 268, texto: "Conjurar vestindo armadura é mais difícil, exceto magias de legado ou maldição." },
    { titulo: "Tipos de magia", pagina: 268, texto: "Controle, Ofensivo e Utilitário." },
  ],
  listas: [
    { camada: "Truques", pagina: 271, tipos: {
      Controle: ["Abraço da Noite", "Barreira de Proteção", "Drenar Fortitude", "Orientação", "Resistência de Ruedim", "Sorriso de Sa’Al"],
      Ofensivo: ["Corrente Psiônica", "Disparo Arcano", "Lâmina Cósmica", "Mão Esquelética de Brunhil", "Palminha Sagrada", "Raio Elemental"],
      Utilitário: ["Ilusão Menor", "Luz", "Mãos Mágicas", "Marca de Sangue", "Reparar", "Transmutar em Arma"] } },
    { camada: "Camada Superficial", pagina: 277, tipos: {
      Controle: ["Curar Ferimentos", "Elo do Destino de Talyiesin", "Escudo Arcano", "Escuridão", "Inspiração Heroica", "Pele-Casca", "Profanar Solo", "Reflexos de Thyesba", "Restauração Menor", "Silêncio Sepulcral", "Sono de Notzferah", "Sugestão"],
      Ofensivo: ["Aríete Elemental", "Arma Elemental", "Armamento Espectral", "Grito Agonizante de Warpinier", "Infligir Ferimentos", "Malícia Mental de Fofuxa", "Manifestação das Profundezas", "Mísseis Mágicos de Clebinho", "Presas", "Raio Brilhoso da Fé", "Raio do Enfraquecimento", "Tufão"],
      Utilitário: ["Alarme", "Augúrio", "Compreensão", "Detectar Magia", "Força Anuro", "Imagem Silenciosa", "Manifestar Familiar", "Passo Nebuloso", "Queda Suave", "Simpatia Animal", "Tele-entrega", "Ventriloquismo"] } },
    { camada: "Camada Rasa", pagina: 288, tipos: {
      Controle: ["Acalma-multidão", "Aspecto Aracnoide", "Cubo Gentil", "Imobilizar Criatura", "Invisibilidade da Testemunha", "Pele de Urodelo", "Psionismo", "Velocidade de Enoch"],
      Ofensivo: ["Amarras Elementais", "Asas Douradas de Seraph", "Bola de Fogo", "Derreter Mente", "Desespero das Almas Perdidas", "Gosma Ácida Amigável", "Maldição Fúngica de Simon", "Pó Ruidoso Catalisado"],
      Utilitário: ["Atoleiro Mágico de Dom Guilherme", "Carroça Astral", "Ligação Telepática", "Mapeamento de Brunmul", "Montaria Arcana", "Portal Dimensional", "Revelar Motivação Oculta", "Seraph da Guarda"] } },
    { camada: "Camada Profunda", pagina: 298, tipos: {
      Controle: ["Escolher a Proteção", "Quarteto de Sopro da Ordem", "Palavras de Poder", "Regeneração de Mirandinha"],
      Ofensivo: ["Carruagem Elemental de Ruedim", "Ilha Cadente", "Cone de Peste", "Raio Ricocheteante de Roberto"],
      Utilitário: ["Atração Gravitacional de Carminha", "Familiar Maior de Telaril", "Grande Mão Arcana", "Porta com P Maiúsculo"] } },
  ],
};

export const MUNDO = {
  regioes: [
    ["Arquipélago de Huma", 340], ["Confederação de Lim’Sa", 344], ["Deserto de Mirmir", 349], ["Norvak", 353], ["Protetorado de Forah", 358],
    ["Reino de Blurgh’ta", 361], ["República de Wam’Mawina", 366], ["Tatsumari", 369], ["Thur Thur", 373], ["Tormund", 378],
  ].map(([nome, pagina]) => ({ nome, pagina })),
  outros: [
    ["Cosmologia: a Teoria da Sopa Cósmica", 327], ["O planeta de Op e seus satélites", 331], ["Linha do tempo de Opath", 332],
    ["A Garoa e o Além-mar", 381], ["As Quedas", 382], ["Varmah, Lápis e Walsh", 388],
    ["Guildas de aventureiros", 305], ["Criando uma guilda", 307], ["Habilidades e instalações de guilda", 317], ["Aposentadoria", 321],
    ["A Mestre: funções e aventuras", 394], ["Ameaças (criaturas)", 440],
  ].map(([nome, pagina]) => ({ nome, pagina })),
};

// Busca simples em todo o compêndio: devolve [{ secao, titulo, texto, pagina }].
export function indiceDoCompendio() {
  const out = [];
  const add = (secao, titulo, texto, pagina) => out.push({ secao, titulo, texto: texto || "", pagina });
  REGRAS.forEach((r) => add("regras", r.titulo, r.texto, r.pagina));
  CRIACAO.atributos.forEach((a) => add("criacao", a.nome, a.texto, CRIACAO.paginaAtributos));
  LEGADOS.forEach((l) => add("legados", l.nome, "Legado", l.pagina));
  MALDICOES.forEach((m) => add("legados", m.nome, "Maldição", m.pagina));
  ANTECEDENTES.forEach((a) => add("antecedentes", a.nome, "Antecedente", a.pagina));
  CLASSES.forEach((c) => add("classes", c.nome, `PV ${c.pv1}; ${c.pvNivel} por nível; PE ${c.pe}; ${c.armaduras}; ${c.armas}`, c.pagina));
  TRILHAS.forEach((t) => add("trilhas", t.nome, "Trilha", t.pagina));
  DEUSAS_DO_CATALOGO.forEach((d) => add("trilhas", d.nome, "Deusa", d.pagina));
  HABILIDADES_DE_BENCAO.filter((h) => h.grupo === "Bênçãos").forEach((h) => add("trilhas", h.nome, `Bênção (${h.deusa}): ${h.efeito || ""}`, h.pagina));
  PERICIAS.forEach((p) => add("pericias", p.nome, p.texto, p.pagina));
  CONDICOES.forEach((c) => add("condicoes", c.nome, c.texto, c.pagina));
  ARMAS.forEach((g) => g.itens.forEach((a) => add("equipamento", a.nome, `${g.grupo}: ${a.dano}, ${a.descritores}, ${a.preco}`, g.pagina)));
  ARMADURAS.itens.forEach((a) => add("equipamento", a.nome, `${a.tipo}: redução ${a.reducao}, ${a.preco}`, ARMADURAS.pagina));
  DESCRITORES_DE_EQUIPAMENTO.forEach((d) => add("equipamento", d.nome, d.texto, d.pagina));
  MAGIA.regras.forEach((r) => add("magia", r.titulo, r.texto, r.pagina));
  MAGIA.listas.forEach((l) => Object.entries(l.tipos).forEach(([tipo, nomes]) => nomes.forEach((n) => add("magia", n, `${l.camada} · ${tipo}`, l.pagina))));
  MUNDO.regioes.forEach((r) => add("mundo", r.nome, "Região de Opath", r.pagina));
  MUNDO.outros.forEach((r) => add("mundo", r.nome, "", r.pagina));
  return out;
}
export function buscarNoCompendio(termo) {
  const t = String(termo || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  if (t.length < 2) return [];
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return indiceDoCompendio().filter((i) => norm(i.titulo).includes(t) || norm(i.texto).includes(t));
}
