// Catálogo de habilidades de classe do Skyfall RPG (Livro Básico, cap. 2,
// p. 131–152), 10/12. Mesmo formato das magias (dod/magias.js): cada item
// vira uma habilidade da ficha do DoD com um clique. Efeitos em resumo nosso;
// custos, dados e página seguem o livro.
//
// Campos extras:
//   classe   "combatente" | "especialista" | "ocultista"
//   grupo    onde aparece na lista (nível, estilo, façanha, talento…)
//   passiva  sem botão Usar (vale sempre; algumas são aplicadas sozinhas)
//   auto     efeito automático na ficha: "ataquePoderoso" (dano extra em
//            ATAQUES com arma no Ampliar), "golpeMaisPoderoso" (+1 dado nele),
//            "ataqueEspecializado" (dano extra em ataques com vantagem)
//   rolagem.dados aceita {esp} (dado de Ataque Especializado), {prof},
//            {dv} (dado de vida, ex. d10), {con}, {nivel} — ver skyfall.js.

const mod = (custo, tipo, efeito, extra = {}) => ({ custo, tipo, efeito, ...extra });

function hab(nome, classe, grupo, pagina, d = {}) {
  const { vs, dano, tipoDano = "", atributo = "for", mods = [], ...resto } = d;
  return {
    nome, tipo: "habilidade", origem: "CLS", classe, grupo, pagina, custo: 0, execucao: "",
    descritores: classe.toUpperCase(),
    ataqueTexto: vs ? `${atributo === "chave" ? "mágico" : atributo.toUpperCase()} vs ${vs}` : "",
    ataque: vs ? { atributo, proficiente: true, dano: dano || "", tipoDano, somaAtributo: false } : null,
    modificacoes: mods,
    ...resto,
  };
}
const passiva = (nome, classe, grupo, pagina, efeito, extra = {}) => hab(nome, classe, grupo, pagina, { passiva: true, efeito, ...extra });

const C = "combatente", E = "especialista", O = "ocultista";

const RAW = [
  // ===== COMBATENTE (p. 131) ==================================================
  passiva("Ataque Poderoso", C, "Nível 1", 133, "Seus ATAQUES com ARMA ganham Ampliar: se o d20 do ataque (sem somar bônus) der o valor da tabela ou mais, +1 dado de dano do mesmo tipo. Nível 1–2: 15+ (1d6); 3–5: 15+ (1d8); 6–8: 12+ (1d8); 9–11: 12+ (1d10); 12: 10+ (1d10).",
    { auto: "ataquePoderoso", especial: "A ficha rola o dado extra sozinha nos ataques com arma quando o Ampliar bate." }),
  passiva("Façanhas de Combate", C, "Nível 1", 133, "Você recebe a façanha do seu estilo de combate e mais façanhas pela tabela (1 no 1º ao 3º nível, 3 no 7º, 4 no 10º). Escolha na lista de façanhas."),
  // Estilos (escolha um)
  passiva("Combate com Duas Armas", C, "Estilo de combate", 133, "Ao \"Atacar com Arma Secundária\", soma o atributo do ataque no dano."),
  passiva("Combate com Escudo", C, "Estilo de combate", 133, "Soma a redução do escudo nas Proteções físicas."),
  passiva("Combate com Arma a Distância", C, "Estilo de combate", 133, "Sem desvantagem em ataques à distância contra adjacentes; +2 em ATAQUES ARREMESSÁVEIS e DISPARÁVEIS."),
  passiva("Combate com Arma Pesada", C, "Estilo de combate", 133, "Em ATAQUES com arma PESADA, rerrola dados de dano que derem 1 ou 2 (fica com o segundo)."),
  passiva("Combate com uma Arma", C, "Estilo de combate", 133, "+1 nas Proteções físicas e no dano empunhando uma arma numa mão com a outra livre."),
  passiva("Combate Desarmado", C, "Estilo de combate", 133, "Ataques desarmados (com uma mão livre) viram ARMA, CONTUNDENTE e LEVE, com 1d6 de dano e proficiência.", { especial: "Cria sozinho o \"Ataque desarmado\" na lista de Ataques (1d8 com Punhos de Ferro)." }),
  passiva("Combate Montado", C, "Estilo de combate", 133, "Monta e desmonta com ação livre, sem testes para se manter montado; reação para deixar a montaria imune ao dano de um ataque; todos os benefícios de combate montado."),
  // Façanhas
  hab("Derrubar e Avançar", C, "Façanha de combate", 133, { custo: 1, efeito: "Junto de um \"Ataque de Superioridade\": se acertar, também causa o dano normal da sua ARMA.", especial: "Use logo depois do ataque de superioridade (gasta o PE e avisa no chat)." }),
  hab("Mira Fatal", C, "Façanha de combate", 133, { custo: 1, execucao: "L", alcance: "pessoal", alvo: "você", duracao: "até o fim do turno",
    efeito: "Seu deslocamento vira 0 m e o próximo \"Ataque à Distância\" é feito com vantagem.", especial: "Só no início do seu turno (façanha com arma à distância)." }),
  hab("Façanha com Arma Pesada", C, "Façanha de combate", 133, { efeito: "Em ATAQUES com arma PESADA (+0 PE): vantagem no ataque, mas fica Desprotegido contra o próximo ataque até o início do seu próximo turno.", especial: "Marque vantagem no teste antes de atacar." }),
  hab("Façanha Desarmada", C, "Façanha de combate", 134, { custo: 2, efeito: "Depois de acertar um ataque desarmado, faz um \"Ataque de Superioridade\" como ação livre." }),
  hab("Façanha de Duas Armas", C, "Façanha de combate", 134, { custo: 2, efeito: "Depois de um ATAQUE com arma, \"Atacar com Arma Secundária\" como ação livre (com outra arma LEVE na mão secundária)." }),
  hab("Façanha com Escudo", C, "Façanha de combate", 134, { custo: 1, efeito: "Empunhando escudo: quem você atacar fica Provocado até o começo do seu próximo turno.",
    mods: [mod(1, "ADICIONA", "Mais uma criatura Provocada (ataque em vários alvos; até o bônus de proficiência).", { repetivel: true })] }),
  hab("Façanha com Uma Arma", C, "Façanha de combate", 134, { custo: 1, efeito: "Atacando com uma arma e a outra mão livre: \"Desengajar\" como ação livre, ou quem entrar ou se mover na sua área de ameaça até seu próximo turno provoca ataque de oportunidade." }),
  hab("Façanha Montada", C, "Façanha de combate", 134, { custo: 2, efeito: "Ao acertar um ATAQUE com arma MONTADO, sua montaria faz um \"Ataque Corpo a Corpo\"." }),
  hab("Oportunismo Marcial", C, "Façanha de combate", 134, { custo: 2, efeito: "Ao acertar um \"Ataque de Oportunidade\": recupera a reação e o deslocamento do alvo vira 0 até o fim do turno." }),
  hab("Precisão Vantajosa", C, "Façanha de combate", 134, { custo: 1, efeito: "Num ATAQUE com vantagem, rola mais um dado de vantagem (fica com um só).", especial: "Antes do ataque: a ficha rola 3d20 e fica com o maior se você usar com vantagem marcada." }),
  // Níveis
  hab("Atacar em Sequência", C, "Nível 5", 135, { custo: 1, execucao: "A", alcance: "pessoal", alvo: "você", duracao: "instantânea",
    efeito: "Faz duas vezes qualquer combinação de \"Ataque Corpo a Corpo\", \"Ataque à Distância\" e \"Ataque de Superioridade\" como ação livre.",
    mods: [mod(0, "ADICIONA", "Ataque em Sequência (2), nível 11: mais um ataque.")] }),
  hab("Só um Arranhão", C, "Nível 3", 135, { execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "você começa o turno Machucado",
    efeito: "Gasta dados de vida (até o bônus de proficiência) e ganha PV temporários = dados + CON + proficiência. Recupera a reação.",
    rolagem: { dados: "{prof}{dv}+{con}+{prof}", rotulo: "PV temporários (todos os dados de vida permitidos)" } }),
  // Estilos avançados (nível 9)
  hab("Surto de Adrenalina", C, "Estilo de combate avançado", 136, { custo: 3, execucao: "L", alcance: "pessoal", alvo: "você", duracao: "instantânea",
    efeito: "Ganha uma ação extra até o fim do turno.", especial: "Uma vez por cena (Combate Multiacionado)." }),
  hab("Tente de Novo", C, "Estilo de combate avançado", 136, { custo: 2, execucao: "R", alcance: "pessoal", alvo: "você", gatilho: "você é acertado por um ataque",
    efeito: "Quem atacou repete o ataque.", especial: "Uma vez por rodada. Combate Ultraprotegido também dá proficiência numa Proteção." }),
  hab("Ataque Carregado", C, "Estilo de combate avançado", 136, { custo: 4, execucao: "A", descritores: "COMBATENTE, MOVIMENTO", alcance: "pessoal", alvo: "você",
    efeito: "Avança até seu deslocamento e faz \"Atacar em Sequência\" contra a criatura: todos os ataques com vantagem e +2d6 de dano do mesmo tipo.", especial: "Uma vez por cena; recupera se matar alguém com esses ataques (Combate Supercarregado)." }),
  passiva("Combate Hiperdanoso", C, "Estilo de combate avançado", 136, "Os dados de dano das suas ARMAS sobem uma categoria (tabela 3-17).", { especial: "Já aplicado no dano dos ataques da lista; soma com Muitos Músculos." }),
  passiva("Pináculo Defensivo", C, "Estilo de combate avançado", 136, "+1 na redução da armadura que veste e do escudo que empunha."),
  passiva("Combate Megacrítico", C, "Estilo de combate avançado", 136, "Seus ATAQUES fazem crítico com 18–20."),
  // Talentos
  passiva("Armadurado da Cabeça aos Pés", C, "Talento de Combatente", 138, "Com armadura pesada, +2 na redução dela."),
  passiva("Aumento de Atributo (Combatente)", C, "Talento de Combatente", 138, "+1 num atributo à sua escolha (máximo +5). Pode repetir para atributos diferentes."),
  passiva("Direto no Peito", C, "Talento de Combatente", 138, "Sem armadura, redução de dano igual à sua CON."),
  passiva("Especialização em Arma", C, "Talento de Combatente", 138, "+2 nos ATAQUES com uma arma escolhida. Repetível para outras armas; troca no começo de um Arco de Aventura."),
  passiva("Façanha Adicional", C, "Talento de Combatente", 138, "Mais uma Façanha de Combate."),
  passiva("Golpe Ainda Mais Poderoso", C, "Talento de Combatente", 138, "O Ataque Poderoso causa mais um dado do mesmo tipo.", { auto: "golpeMaisPoderoso" }),
  hab("Ataque da Muralha", C, "Talento de Combatente", 138, { custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", gatilho: "você zerou o dano de um ataque corpo a corpo ou um inimigo adjacente errou você",
    efeito: "Quem atacou sofre dano contundente igual à sua redução. Recupera a reação.", especial: "Talento Intocável." }),
  passiva("No Ponto Certo", C, "Talento de Combatente", 138, "Com arma LEVE, soma INT no dano."),
  passiva("Pew Pew", C, "Talento de Combatente", 138, "ATAQUES ARREMESSÁVEIS ou DISPARÁVEIS com arma sacada no mesmo turno causam +1d6. Armas RECARREGÁVEIS: Ampliar 10+ recarrega junto do ataque."),
  passiva("Pressionando com Escudo", C, "Talento de Combatente", 138, "Com escudo, ao acertar um adjacente (+0 PE), move ele 1,5 m (1 q) para qualquer lado."),
  hab("Aquecimento Rápido", C, "Talento de Combatente", 138, { custo: 2, execucao: "L", alcance: "pessoal", alvo: "você",
    efeito: "Depois de rolar iniciativa, ganha PV temporários iguais ao seu nível de Combatente.", especial: "Talento Puro Músculo: também 2 PV temporários por nível ao fim de cada descanso longo. Não vale de armadura.",
    rolagem: { dados: "{nivel}", rotulo: "PV temporários" } }),

  // ===== ESPECIALISTA (p. 139) ================================================
  passiva("Ataque Especializado", E, "Nível 1", 141, "ATAQUES com vantagem que causam dano: +1 dado de dano (1d6 no 1º–3º nível, 1d8 no 4º–7º, 1d10 no 8º–11º, 1d12 no 12º). Uma vez por turno.",
    { auto: "ataqueEspecializado", especial: "A ficha soma o dado sozinha quando você ataca com vantagem marcada." }),
  passiva("Artimanhas", E, "Nível 1", 142, "Expert em duas perícias (mais uma no 5º e no 9º nível) e acesso às artimanhas dessas perícias."),
  // Especialidades
  hab("Inspirar Através das Palavras", E, "Especialidade", 141, { custo: 1, execucao: "R", descritores: "ESPECIALISTA, INSPIRAÇÃO, VOZ", alcance: "18 m (12 q)", alvo: "um aliado", duracao: "uma cena", gatilho: "você passou num teste",
    efeito: "O aliado fica Inspirado: pode somar seu dado de Ataque Especializado num teste (aí deixa de estar Inspirado). Recupera a reação.", especial: "Uma vez por rodada (Medidor de Palavras).",
    rolagem: { dados: "{esp}", rotulo: "dado do aliado inspirado" } }),
  hab("Rato de Biblioteca", E, "Especialidade", 141, { custo: 1, efeito: "Você ou um aliado a até 9 m que veja e ouça você soma seu dado de Ataque Especializado num teste de INT (não ataque).",
    rolagem: { dados: "{esp}", rotulo: "somar no teste de INT" } }),
  hab("Sexto Sentido", E, "Especialidade", 141, { custo: 1, efeito: "Você nunca é emboscado e pode somar seu dado de Ataque Especializado num teste de SAB (não ataque).",
    rolagem: { dados: "{esp}", rotulo: "somar no teste de SAB" } }),
  hab("Resistir com Unhas e Dentes", E, "Especialidade", 141, { custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", gatilho: "você sofre dano",
    efeito: "Rola o dado de Ataque Especializado e soma à sua redução contra esse dano.", especial: "Uma vez por rodada (Unhas e Dentes).",
    rolagem: { dados: "{esp}", rotulo: "redução extra" } }),
  // Artimanhas
  passiva("Artimanha de Apresentação", E, "Artimanha", 142, "No descanso curto, quem gastar dados de vida recupera também o seu dado de Ataque Especializado."),
  passiva("Artimanha de Aptidões", E, "Artimanha", 142, "Em Cenas de Descanso, um teste de Aptidão com vantagem e sem penalidade; +2 na Produção da guilda."),
  passiva("Artimanha de Arcanismo", E, "Artimanha", 142, "Examinando um item mágico por 1 minuto, teste de INT (CD 15 + 2 por sigilo) para saber todos os bônus dele."),
  passiva("Artimanha de Cultura", E, "Artimanha", 142, "Com uma ação, teste de INT para entender uma frase em idioma desconhecido: CD 10 ler, 15 ouvir, 20 falar (+10 se raro ou extinto)."),
  passiva("Artimanha de Diplomacia", E, "Artimanha", 142, "Ao começar uma negociação de compra, teste de CAR contra a Proteção de CAR do outro lado: 10% de desconto ou 10% a mais na venda."),
  hab("Receber Bênção", E, "Artimanha", 142, { custo: 2, execucao: "L", alcance: "pessoal", alvo: "você", duracao: "até o próximo descanso longo",
    efeito: "Recebe uma bênção de uma das deusas escolhidas (tantas quanto o bônus de proficiência).", especial: "Só no fim de uma Cena de Descanso, uma vez por cena (Artimanha de Doutrinas)." }),
  passiva("Artimanha de Furtividade", E, "Artimanha", 142, "\"Esconder-se\" como ação bônus."),
  hab("Amedrontar", E, "Artimanha", 142, { custo: 1, execucao: "B", descritores: "ESPECIALISTA, ATAQUE, MEDO", alcance: "9 m (6 q)", alvo: "uma criatura", duracao: "instantânea",
    vs: "CON", atributo: "car", acerto: "O alvo fica Amedrontado até o fim do primeiro turno dele.", especial: "Ataque de FOR ou CAR (troque na ficha se preferir FOR); você é proficiente (Artimanha de Intimidação).",
    mods: [mod(1, "MUDA", "Vira ação livre, usada logo depois de rolar iniciativa.")] }),
  passiva("Artimanha de Intuição", E, "Artimanha", 143, "Pode usar DES (Intuição) na iniciativa, mesmo que outra característica troque o atributo."),
  passiva("Artimanha de Medicina", E, "Artimanha", 143, "Quem você estabiliza com \"Prestar Primeiros Socorros\" acorda com PV = seu dado de Ataque Especializado (uma vez por cena por criatura)."),
  hab("Sabotar Equipamento Magitec", E, "Artimanha", 143, { execucao: "B", alcance: "toque", alvo: "um equipamento magitec", duracao: "uma cena",
    efeito: "Teste de DES ou INT (Magitec): CD 10 pequeno, 15 médio, 20 grande ou maior. Se passar, o equipamento desliga." }),
  passiva("Artimanha de Malandragem", E, "Artimanha", 143, "Ao chegar numa cidade, teste de CAR (CD 10 capital, 15 cidade, 20 vila): você tem um contato Prestativo que dá informação ou pouso de graça."),
  passiva("Artimanha de Manipulação", E, "Artimanha", 143, "Falsifica uma página em poucos minutos com DES ou INT: CD 10 simples, 15 oficial, 20 com selos."),
  hab("Avaliar a Natureza do Inimigo", E, "Artimanha", 143, { custo: 1, execucao: "B", alcance: "9 m (6 q)", alvo: "uma criatura", duracao: "instantânea",
    vs: "SAB", atributo: "sab", acerto: "Descobre a Proteção mais alta ou a mais baixa do alvo.",
    mods: [{ custo: 0, tipo: "AMPLIAR 15+", ampliar: 15, efeito: "Descobre as duas." }] }),
  passiva("Artimanha de Percepção", E, "Artimanha", 143, "Ao começar uma cena de investigação, teste de INT ou SAB contra a CD do lugar como ação livre: descobre o que houve, por onde fugiram ou o que está escondido (um)."),
  passiva("Artimanha de Preparo Físico", E, "Artimanha", 143, "Levanta sem gastar movimento nem ação bônus; +1,5 m (1 q) de deslocamento."),
  // Níveis
  passiva("Ação Ardilosa", E, "Nível 3", 144, "Ação bônus para \"Correr\", \"Desengajar\" ou \"Prestar Primeiros Socorros\"."),
  hab("Cambalhota Especializada!", E, "Nível 5", 144, { custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", gatilho: "você é acertado por um ataque sem vantagem",
    efeito: "Fica Caído e ganha resistência contra o dano desse ataque.", especial: "Se tiver Resistir com Unhas e Dentes, recupera a reação." }),
  passiva("Evasão Especializada", E, "Nível 7", 144, "Ataque em área contra Proteção física que causa metade no erro: se errar, nenhum dano; se acertar, metade."),
  passiva("Talento Especializado", E, "Nível 5", 144, "Um talento de trilha a mais no 5º, 9º e 11º nível."),
  // Talentos
  passiva("Armeiro", E, "Talento de Especialista", 146, "Proficiência com armas marciais e armaduras pesadas."),
  passiva("Aumento de Atributo (Especialista)", E, "Talento de Especialista", 146, "+1 num atributo à sua escolha (máximo +5). Pode repetir para atributos diferentes."),
  passiva("Audacioso", E, "Talento de Especialista", 146, "Escalada e natação iguais ao deslocamento; +1d6 de dano nos ATAQUES num turno em que usou deslocamento especial."),
  passiva("Dado Especializado", E, "Talento de Especialista", 146, "Quando você ou um aliado tira 1 ou 2 no dado de Ataque Especializado, rerrola (fica com o segundo)."),
  passiva("Expert de Verdade", E, "Talento de Especialista", 146, "Expert em mais duas perícias em que é proficiente. Repetível."),
  hab("Expertise Especializada", E, "Talento de Especialista", 146, { custo: 1, efeito: "Vantagem num teste de perícia em que é expert.", especial: "Marque vantagem antes de rolar o teste." }),
  passiva("Expertise Crítica", E, "Talento de Especialista", 146, "Crítico numa perícia de expert: suas habilidades de Especialista custam −1 PE até o fim da cena (mínimo 1)."),
  hab("Inspiração Especializada", E, "Talento de Especialista", 146, { custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", gatilho: "um aliado a até 9 m usa seu dado de Ataque Especializado",
    efeito: "Ganha PV temporários iguais ao resultado do dado; com 4 ou mais, recupera a reação.", especial: "Talento Tomado pela Especialização." }),
  passiva("Trajado", E, "Talento de Especialista", 146, "Com armadura leve e sem escudo, +2 na redução da armadura."),
  passiva("Se Dá Certo, Não é Estúpido, é Genial!", E, "Talento de Especialista", 146, "Proficiente em ataques improvisados, pode gastar PE neles e causa o dobro dos dados; o item vira ARMA (pequeno: ARREMESSÁVEL ou LEVE; grande: duas mãos, ALONGADA ou ESPALHAFATOSA)."),
  passiva("Sob Pressão", E, "Talento de Especialista", 146, "Pode escolher 10 em qualquer teste de perícia em que é expert."),

  // ===== OCULTISTA (p. 147) ===================================================
  passiva("Ocultismo", O, "Nível 1", 149, "Escolha o atributo-chave de conjuração (INT, SAB ou CAR, para sempre). Proficiente em todos os ATAQUES MÁGICOS (menos os de ARMA). Ao subir de nível, pode trocar uma magia por outra de camada que conjure."),
  passiva("Conexão Superficial", O, "Nível 1", 149, "Aprende e conjura magias de camada superficial; modificações até o bônus de proficiência em PE. Truques conhecidos: 3 (4 no 5º nível, 5 no 9º)."),
  passiva("Conexão Rasa", O, "Nível 5", 151, "Aprende magias de camada rasa; truques OFENSIVOS ganham a modificação [RASA] sozinhos.", { especial: "Na ficha, a Camada máxima Rasa marca a [RASA] dos truques automaticamente." }),
  passiva("Conexão Profunda", O, "Nível 9", 151, "Aprende magias de camada profunda; truques OFENSIVOS ganham a modificação [PROFUNDA] sozinhos.", { especial: "Na ficha, a Camada máxima Profunda marca a [PROFUNDA] dos truques automaticamente." }),
  passiva("Tradição do Foco", O, "Tradição ocultista", 149, "Só conjura empunhando o foco arcano (objeto, arma ou escudo imbuído no fim de um descanso). Com o foco, ignora componentes materiais e faz os somáticos com a mão do foco. Magias: 3 no 1º nível, +1 por nível."),
  passiva("Tradição Inata", O, "Tradição ocultista", 150, "Ignora componentes materiais e somáticos, mas toda magia precisa de componente verbal. +1 no limite de PE em modificações. Magias: 2 no 1º nível, +1 em cada nível par."),
  passiva("Tradição da Invocação", O, "Tradição ocultista", 150, "Magias saem da sua Invocação Sintonizada (uma magia de CRIAÇÃO ativa), salvo CRIAÇÃO, truques e magias de trilha/legado; alcance pessoal vira toque. Magias de CRIAÇÃO custam −1 PE. Mais uma invocação por camada nova. Magias: 3 + 1 de CRIAÇÃO no 1º nível, +1 por nível."),
  hab("Convergência Estelar", O, "Nível 3", 150, { execucao: "R", alcance: "9 m (6 q)", alvo: "você", duracao: "instantânea", gatilho: "você ou alguém no alcance conjura magia superficial ou mais profunda",
    efeito: "Ganha PE temporários iguais ao bônus de proficiência.", especial: "1 vez por descanso (2 no 7º nível, 3 no 11º).",
    rolagem: { dados: "{prof}", rotulo: "PE temporários" },
    mods: [mod(0, "MUDA", "Convergência Galáctica (talento): o dobro do bônus de proficiência.", { dano: "{prof}" })] }),
  // Talentos
  passiva("Aumento de Atributo (Ocultista)", O, "Talento de Ocultista", 152, "+1 num atributo à sua escolha (máximo +5). Pode repetir para atributos diferentes."),
  passiva("Cadência Mágica de Combate", O, "Talento de Ocultista", 152, "Depois de conjurar com ação bônus, livre ou reação, usa o atributo de conjuração no ataque e dano com ARMA até o fim do turno."),
  passiva("Conhecimento Oculto", O, "Talento de Ocultista", 152, "Aprende duas magias de camadas que conjura. Repetível."),
  passiva("Convergência Galáctica", O, "Talento de Ocultista", 152, "Convergência Estelar dá PE temporários iguais ao dobro do bônus de proficiência (marque a modificação dela)."),
  passiva("Estudos Especializados", O, "Talento de Ocultista", 152, "+1 no limite de PE de modificações em magias de um tipo (CONTROLE, OFENSIVO ou UTILITÁRIO). Repetível com tipos diferentes."),
  passiva("Foco em Magia", O, "Talento de Ocultista", 152, "Uma magia custa −1 PE (mínimo 1). Repetível. Ajuste o custo dela na ficha (lápis)."),
  passiva("Mente Tranquila", O, "Talento de Ocultista", 152, "+1 nas Proteções mentais e vantagem em testes de concentração."),
  passiva("Magia Ligeira", O, "Talento de Ocultista", 152, "Suas magias ganham uma modificação: +2 PE (rasa +3, profunda +4) para conjurar como ação livre. Uma vez por rodada."),
  passiva("Magia Penetrante", O, "Talento de Ocultista", 152, "ATAQUES MÁGICOS com dano ganham Ampliar 15+: ignora redução do alvo igual ao bônus de proficiência."),
  passiva("Som do Silêncio", O, "Talento de Ocultista", 152, "Proficiência em Furtividade e Preparo Físico; suas magias podem tirar o componente verbal (+0 PE)."),
  passiva("Suporte Efetivo", O, "Talento de Ocultista", 152, "Soma o atributo de conjuração na cura das magias de CURA."),
];

const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const HABILIDADES_DE_CLASSE = RAW.map((h) => ({
  ...h,
  id: `cls-${slug(h.nome)}`,
  modificacoes: (h.modificacoes || []).map((x, i) => ({ id: `cls-${slug(h.nome)}-m${i + 1}`, nome: x.ampliar ? `Ampliar ${x.ampliar}+` : `+${x.custo} PE`, ...x })),
}));

export const CLASSES_DO_CATALOGO = [
  { id: "combatente", nome: "Combatente", pagina: 131 },
  { id: "especialista", nome: "Especialista", pagina: 139 },
  { id: "ocultista", nome: "Ocultista", pagina: 147 },
];

// Ordem dos grupos na lista: níveis primeiro, depois escolhas e talentos.
export function gruposDaClasse(classe) {
  const g = [...new Set(HABILIDADES_DE_CLASSE.filter((h) => h.classe === classe).map((h) => h.grupo))];
  const peso = (x) => { const n = /^Nível (\d+)/.exec(x); return n ? Number(n[1]) : x.startsWith("Talento") ? 200 : 100; };
  return g.sort((a, b) => peso(a) - peso(b));
}

export function habilidadePorId(id) { return HABILIDADES_DE_CLASSE.find((h) => h.id === id) || null; }

export function habilidadeParaFicha(h, novoId) {
  const { classe, grupo, ...resto } = h;
  return JSON.parse(JSON.stringify({ ...resto, id: novoId("hab"), catalogo: h.id, grupo }));
}
