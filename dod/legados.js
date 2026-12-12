// Catálogo de legados e maldições do Skyfall RPG (Livro Básico, cap. 2,
// p. 65–120), 08/12. Mesmo formato das trilhas (dod/trilhas.js): cada item
// vira uma habilidade da ficha do DoD com um clique. Efeitos em resumo nosso;
// custos, dados e página seguem o livro.
//
// Campos extras:
//   origem    "LEG" (legado) ou "MAL" (maldição)
//   legado    nome do legado ou da maldição (igual a LEGADOS/MALDICOES em skyfall.js)
//   grupo     "Legado" / "Maldição" (vem ao escolher no cabeçalho),
//             "Herança: X" (vem quando a herança da ficha é X) ou "Talento"
//   heranca   nome da herança (só nos itens de herança)

const mod = (custo, tipo, efeito, extra = {}) => ({ custo, tipo, efeito, ...extra });

function lg(nome, legado, grupo, pagina, d = {}) {
  const { vs, dano, tipoDano = "", atributo = "chave", ...resto } = d;
  const heranca = grupo.startsWith("Herança: ") ? grupo.slice(9) : undefined;
  return {
    nome, tipo: "habilidade", origem: MALDICOES_DO_CATALOGO.includes(legado) ? "MAL" : "LEG", legado, grupo, ...(heranca ? { heranca } : {}), pagina, custo: 0, execucao: "",
    descritores: legado.toUpperCase(),
    ataqueTexto: vs ? `${atributo === "chave" ? "mágico" : atributo.toUpperCase()} vs ${vs}` : "",
    ataque: vs ? { atributo, proficiente: true, dano: dano || "", tipoDano, somaAtributo: false } : null,
    modificacoes: [],
    ...resto,
  };
}
const tr2 = lg;
const passiva = (nome, legado, grupo, pagina, efeito, extra = {}) => lg(nome, legado, grupo, pagina, { passiva: true, efeito, ...extra });
const melancolia = (nome, legado, pagina, efeito, grupo = "Legado") => passiva(`Melancolia: ${nome}`, legado, grupo, pagina,
  `${efeito} Uma vez por cena, ganha 1 ponto de catarse quando ela gera um momento dramático interessante ou põe você em perigo.`);

export const MALDICOES_DO_CATALOGO = ["Aetherídeo", "Górgon", "Retornado", "Sombrio"];

const ANU = "Anuro", DRA = "Draco", ELF = "Elfe", GNO = "Gnomo", HUM = "Humani", KIS = "Kishin", SAN = "Sanguir",
  TAT = "Tatsunoko", TOR = "Tôra", URO = "Urodelo", WAL = "Walshie",
  HER = "Herculen", PET = "Petalin", JOT = "Jotun", NAG = "Naga", QUE = "Querub", AET = "Aetherídeo", GOR = "Górgon", RET = "Retornado", SOM = "Sombrio";

const RAW = [
  // ===== ANURO (p. 67) =======================================================
  melancolia("O Peso do Coração", ANU, 68, "Não entende valor material: tudo é história, narrativa e peso emocional."),
  passiva("Língua Versátil", ANU, "Legado", 68, "\"Sacar ou Guardar um Item\" e \"Manipular um Item\" como ações livres mais vezes por turno (+ bônus de proficiência)."),
  passiva("Anfíbio", ANU, "Legado", 68, "Respira na terra e na água; proficiência em Preparo Físico; nada com o seu deslocamento; sem desvantagem em ATAQUES debaixo d'água."),
  passiva("Corpo Forte", ANU, "Herança: Bufonin", 69, "Tamanho Médio; salto +3 m (2 q)."),
  tr2("Inflar", ANU, "Herança: Bufonin", 69, { custo: 1, execucao: "B", alcance: "pessoal", alvo: "você", duracao: "uma cena", descritores: "ANURO, ASPECTO",
    efeito: "Fica inflado: vantagem em testes de CAR de Intimidação ou Diplomacia e +1,5 m (1 q) de alcance em todos os ATAQUES.", especial: "Corpo Inflável." }),
  passiva("Pele Venenosa", ANU, "Herança: Bufonin", 69, "Resistência a dano VENENOSO."),
  passiva("Corpo Ágil", ANU, "Herança: Ranin", 69, "Tamanho Pequeno; escalada 9 m (6 q)."),
  tr2("Produzir Soro", ANU, "Herança: Ranin", 69, { custo: 1, execucao: "A", alcance: "toque", alvo: "uma criatura voluntária",
    efeito: "Cura Envenenado ou reduz uma doença em um nível.", especial: "Catalisador Epidérmico.",
    modificacoes: [mod(1, "ADICIONA", "Soro Restaurador (talento): CURA, +1d6 PV.", { dano: "1d6", repetivel: true })] }),
  tr2("Esfera Anuri da Destruição", ANU, "Talento", 70, { custo: 1, execucao: "A", alcance: "pessoal", alvo: "você", duracao: "até o fim do turno", descritores: "ANURO, MOVIMENTO",
    efeito: "Não provoca ataques de oportunidade; quando uma criatura entra no alcance de uma arma empunhada, \"Ataque Corpo a Corpo\" como ação livre (uma vez por alvo, sem modificações).",
    especial: "Talento Bolota Devastadora (herança Bufonin). Só inflado." }),
  passiva("Deslocamento Perigoso", ANU, "Talento", 70, "Deslocamento +3 m (2 q); ATAQUES ganham +0 PE [ADICIONA]: durante um deslocamento especial, +1d8 do mesmo tipo."),
  tr2("Catalisar Elementos na Derme", ANU, "Talento", 70, { custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "uma cena", gatilho: "você vai sofrer dano ÁCIDO, ELÉTRICO, GÉLIDO ou ÍGNEO", descritores: "ANURO, ELEMENTAL",
    efeito: "Resistência a esse tipo de dano; o próximo ATAQUE até o fim da cena causa +1d6 ESPECIAL.", especial: "Talento Derme Catalisadora de Elementos (herança Ranin)." }),
  passiva("Linguada Mortal", ANU, "Talento", 70, "Ações da Língua Versátil ganham +2 PE [ADICIONA]: \"Ataque Corpo a Corpo\" com a língua usando a arma recém-sacada, como \"Atacar com Arma Secundária\" (uma vez por turno)."),
  passiva("Soro Restaurador", ANU, "Talento", 70, "\"Produzir Soro\" ganha +1 PE [ADICIONA] (CURA): +1d6 PV, repetível.", { especial: "Pré-requisito: herança Ranin." }),

  // ===== DRACO (p. 71) =======================================================
  melancolia("Sede por Poder", DRA, 72, "Ganância: precisa ter para si aquilo que deseja (ouro, status…), custe o que custar."),
  tr2("Sopro Dracônico", DRA, "Legado", 72, { custo: 2, execucao: "B", alcance: "pessoal", alvo: "criaturas num cone de 3 m (2 q)", duracao: "instantânea", descritores: "DRACO, ATAQUE, ELEMENTAL, MÁGICO",
    vs: "DES", dano: "2d6", metadeNoErro: true, acerto: "2d6 de dano do tipo da sua herança (3d6 no 6º nível, 4d6 no 11º).", erro: "Metade do dano.",
    especial: "Sangue Dracônico: também fala dracônico. Proficiente. Ajuste o dado nos níveis 6 e 11.",
    modificacoes: [
      mod(1, "ADICIONA", "Escamas azuis: ELÉTRICO, +1d6 e move uma criatura afetada dentro da área.", { dano: "1d6" }),
      mod(1, "ADICIONA", "Escamas pretas: NECRÓTICO, +1d6 e uma criatura fica Envenenada até seu próximo turno.", { dano: "1d6" }),
      mod(1, "ADICIONA", "Escamas brancas: GÉLIDO, +1d6 e uma criatura fica Desprotegida (DES) contra o próximo ATAQUE.", { dano: "1d6" }),
      mod(1, "ADICIONA", "Escamas verdes: ÁCIDO, +1d6 e uma criatura fica Desprotegida (CON) até seu próximo turno.", { dano: "1d6" }),
      mod(1, "ADICIONA", "Escamas vermelhas: ÍGNEO, +1d6 e uma criatura fica Em Chamas.", { dano: "1d6" }),
      mod(0, "MUDA", "Sopro Aprimorado (talento): alcance 9 m, esfera de 3 m de raio."),
      mod(0, "MUDA", "Sopro Aprimorado (talento): linha de 9 m."),
    ] }),
  passiva("Armas Dracônicas", DRA, "Legado", 72, "Garras, chifres, cauda ou mordida como arma natural: 1d6 (CONTUNDENTE, PERFURANTE ou CORTANTE, à escolha), ARMA, LEVE, SUPERIOR.", { especial: "Cadastre como ataque na Face da ficha." }),
  passiva("Escamas Azuis", DRA, "Herança: Escamas azuis", 73, "Resistência a ELÉTRICO; o Sopro ganha +1 PE: ELÉTRICO, +1d6 e move uma criatura afetada. Arcanum de Fofuxa: aprende um truque."),
  passiva("Escamas Pretas", DRA, "Herança: Escamas pretas", 73, "Resistência a NECRÓTICO; o Sopro ganha +1 PE: NECRÓTICO, +1d6 e Envenenado. Arcanum de Brunhil: não precisa respirar, beber nem comer; resistência a dano ESPECIAL."),
  passiva("Escamas Brancas", DRA, "Herança: Escamas brancas", 73, "Resistência a GÉLIDO; o Sopro ganha +1 PE: GÉLIDO, +1d6 e Desprotegido (DES). Arcanum de Khulan: proficiência em duas entre Arcanismo, Cultura, Doutrinas e Diplomacia."),
  passiva("Escamas Verdes", DRA, "Herança: Escamas verdes", 73, "Resistência a ÁCIDO; o Sopro ganha +1 PE: ÁCIDO, +1d6 e Desprotegido (CON). Arcanum de Dom Guilherme: ignora terreno difícil."),
  passiva("Escamas Vermelhas", DRA, "Herança: Escamas vermelhas", 73, "Resistência a ÍGNEO; o Sopro ganha +1 PE: ÍGNEO, +1d6 e Em Chamas. Arcanum de Talyiesin: proficiência em duas armas marciais (ou uma regional)."),
  passiva("Escamas Protetoras", DRA, "Talento", 74, "+2 de redução e resistência a dano ENERGÉTICO."),
  passiva("Frenesi Dracônico", DRA, "Talento", 74, "ATAQUES com ARMA ganham +2 PE [ADICIONA]: depois, \"Ataque Corpo a Corpo\" com as armas naturais como ação livre (dano do tipo da herança)."),
  passiva("Sopro Dracônico Aprimorado", DRA, "Talento", 74, "O dado do Sopro vira d8; ganha +0 PE [MUDA] esfera de 3 m a 9 m, ou linha de 9 m."),
  tr2("Impor Presença Dracônica", DRA, "Talento", 74, { custo: 1, execucao: "R", alcance: "9 m (6 q)", alvo: "criaturas à sua escolha", duracao: "instantânea", gatilho: "você rola iniciativa", descritores: "DRACO, ATAQUE, MÁGICO, MEDO",
    vs: "CAR", acerto: "O alvo fica Amedrontado até o fim do seu primeiro turno.", especial: "Talento Presença Dracônica. Proficiente." }),

  // ===== ELFE (p. 75) ========================================================
  melancolia("Capricho Compulsivo", ELF, 76, "Há algo (físico ou conceito) que você considera o belo acima de tudo e precisa consumir."),
  passiva("Adaptável", ELF, "Legado", 76, "Proficiência em duas perícias; ao gastar catarse num teste delas, rola o dado de catarse com vantagem."),
  passiva("Meditação", ELF, "Legado", 76, "Só 4 horas de descanso para os benefícios de um descanso longo."),
  passiva("Procedimento Arcano", ELF, "Herança: Corte do Verão", 77, "Aprende um truque e uma magia superficial (paga PE normalmente)."),
  passiva("Estilo Marcial", ELF, "Herança: Corte do Inverno", 77, "Aprende um Estilo de Combate do Combatente e proficiência em duas armas marciais (ou uma regional)."),
  passiva("Conexão Marítima", ELF, "Herança: Corte do Outono", 77, "Respira na água; natação 9 m (6 q); sem desvantagem para atacar debaixo d'água."),
  passiva("Presente Oceânico", ELF, "Herança: Corte do Outono", 77, "Uma arma simples (ou marcial, se proficiente) de nácar; armadura de nácar a partir do 5º nível e outra arma no 9º. Troca no início de cada arco."),
  passiva("Pele de Casca", ELF, "Herança: Corte da Primavera", 77, "+1 nas Proteções físicas."),
  passiva("Conexão com o Ambiente", ELF, "Herança: Corte da Primavera", 77, "Resistência a dano ESPECIAL (do ambiente)."),
  passiva("Graça Titânica", ELF, "Herança: Sem-Corte", 78, "Deslocamento +1,5 m (1 q); vantagem para manter o equilíbrio."),
  passiva("Treinamento do Povo Comum", ELF, "Herança: Sem-Corte", 78, "Proficiência em duas Aptidões e numa arma regional ou em armaduras leves."),
  // 12/12: herança nova do universo alternativo "Codinome Ampulheta (12:34)", cap. 7, p. 424.
  tr2("Elfe do Crepúsculo", ELF, "Herança: Corte do Crepúsculo", 424, { descritores: "ELFE, CREPÚSCULO",
    efeito: "Depois de um descanso, escolhe um aliado e rola d20 em quantidade igual ao bônus de proficiência; anote cada resultado. A até 9 m (6 q) dele, você ou ele pode gastar 1 PE para trocar o resultado de 1d20 por um dos anotados.",
    rolagem: { dados: "{prof}d20", rotulo: "resultados a anotar (cada d20 vale sozinho)" }, especial: "Clique em Usar depois do descanso para rolar os d20 no chat." }),
  passiva("Deslocamento Titânico", ELF, "Talento", 78, "Deslocamento +3 m (2 q); sem desvantagem em ATAQUES por movimento nem testes de concentração por isso."),
  passiva("Eu Tenho ume Parente", ELF, "Talento", 78, "Em interação social, desafio ou exploração numa cidade, vantagem em testes (quantidade = bônus de proficiência) graças a ume parente famose."),
  passiva("Persistência Élfica", ELF, "Talento", 78, "Testes com vantagem ganham +1 PE [ADICIONA]: rola mais um dado de vantagem (fica com um)."),
  tr2("Inspiração de Sa'Al", ELF, "Talento", 78, { custo: 1, execucao: "B", alcance: "9 m (6 q)", alvo: "um aliado", duracao: "uma cena", descritores: "ELFE, INSPIRAÇÃO, VOZ",
    efeito: "O aliado fica Inspirado: o próximo ATAQUE que acertar soma no dano todos os dados de catarse rolados no teste.", especial: "Talento Voz Encantadora de Sa'Al. Uma vez por criatura por cena." }),

  // ===== GNOMO (p. 79) =======================================================
  melancolia("Gula Fútil", GNO, 80, "Compulsão por acumular e esconder algo específico; cada vez que cede, ganha mais um traço do seu ânima, rumo a virar animal."),
  passiva("Fala Animal", GNO, "Legado", 80, "Conversa com animais Pequenos ou menores pelo ânima; sucesso em interação social com animais conta um sucesso a mais."),
  passiva("Companheiro Ânima", GNO, "Legado", 80, "Um espírito animal fica sempre a até 1,5 m (1 q) de você; só gnomos o veem; não pode ser ferido nem afetado."),
  passiva("Heranças Gnômicas", GNO, "Legado", 81, "Escolha uma herança maior e duas menores, ou duas maiores (ponha pela lista \"+ Habilidade\" > Legados)."),
  tr2("Caça Predatória", GNO, "Herança maior", 81, { custo: 1, execucao: "A", alcance: "pessoal", alvo: "você", duracao: "instantânea", descritores: "GNOMO, MOVIMENTO",
    efeito: "Move metade do deslocamento rumo a uma criatura que veja; se parar adjacente a um inimigo, \"Ataque Corpo a Corpo\" como ação livre.", especial: "Herança maior Predador." }),
  passiva("Dentes Afiados", GNO, "Herança maior", 81, "Armas naturais: 1d6 PERFURANTE, ARMA, LEVE, LETAL."),
  passiva("Membros Alongados", GNO, "Herança maior", 81, "Agarra criaturas até Grandes; +1d6 de dano contra criaturas Agarradas."),
  passiva("Oportunista", GNO, "Herança maior", 81, "Vantagem em todos os ATAQUES feitos como reação."),
  passiva("Corredor", GNO, "Herança menor", 81, "Deslocamento +3 m (2 q)."),
  passiva("Camuflagem", GNO, "Herança menor", 81, "Vantagem em testes de furtividade."),
  passiva("Couraça", GNO, "Herança menor", 81, "+1 de redução."),
  passiva("Escalador", GNO, "Herança menor", 81, "Escalada igual ao deslocamento."),
  passiva("Ataque Feroz", GNO, "Talento", 82, "+1d6 de dano em ATAQUE com ARMA depois de se mover 6 m (4 q) ou mais."),
  passiva("Canalização Animalesca", GNO, "Talento", 82, "Truques ganham +2 PE [ADICIONA]: \"Ataque Corpo a Corpo\" com os Dentes Afiados como ação livre.", { especial: "Pré-requisito: Dentes Afiados." }),
  passiva("Conexão com o Ânima", GNO, "Talento", 82, "Expert numa perícia e proficiência numa Proteção."),
  passiva("Manifestação de Herança", GNO, "Talento", 82, "Mais duas heranças menores ou uma maior."),

  // ===== HUMANI (p. 83) ======================================================
  passiva("Melancolia Herdada", HUM, "Legado", 83, "A melancolia vem da herança: Mortalha (A Morte) ou Maresia (A Maré)."),
  passiva("Tradição Oral", HUM, "Legado", 83, "Vantagem em testes de INT para lembrar fatos; no sucesso, você já passou a informação adiante."),
  melancolia("Inexorável", HUM, 85, "Todo ciclo tem fim e você precisa garantir que ele chegue: nada de missão inacabada ou acordo não cumprido."),
  passiva("A Morte É Minha Companheira", HUM, "Herança: Mortalha", 85, "Ao criar a personagem, role d20 até ter três resultados abaixo de 10 e anote. Nos testes de morte, use esses resultados na ordem (nada os modifica)."),
  tr2("Mortalha Energizante", HUM, "Herança: Mortalha", 85, { execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "uma criatura a até 9 m (6 q) morre",
    efeito: "Ganha PE temporários iguais ao bônus de proficiência.", especial: "Uma vez por descanso.", rolagem: { dados: "{prof}", rotulo: "PE temporários" } }),
  melancolia("Como a Maré", HUM, 86, "Está sempre em fluxo: estagnar (no lugar ou no grupo) começa a transformá-lo em coral.", "Herança: Maresia"),
  passiva("Lobo do Mar", HUM, "Herança: Maresia", 86, "Proficiente em Aptidão (navegação aquática), testes dela como ação livre; turno extra por rodada em Cenas de Desafio no mar ou água corrente."),
  passiva("Maúna Maior", HUM, "Herança: Maresia", 86, "Escolha um talento \"Maúna\" dos humanis."),
  passiva("Aguardar a sua Hora", HUM, "Talento", 84, "Na iniciativa, pode agir por último; se o fizer, pode rerrolar dados (até o bônus de proficiência) até o fim da cena.", { especial: "Pré-requisito: herança Mortalha." }),
  passiva("Caminho do Andarilho", HUM, "Talento", 84, "Deslocamento +3 m (2 q); +3 em FOR para o limite de volume."),
  passiva("Encontro com A Morte", HUM, "Talento", 84, "Ao usar um resultado de \"A Morte É Minha Companheira\", +2 em todos os testes até o fim da cena (acumula).", { especial: "Pré-requisito: herança Mortalha." }),
  passiva("Maúna Caravela", HUM, "Talento", 84, "Resistência a ELÉTRICO; aprende o truque \"Luz\" e a magia superficial \"Presas\".", { especial: "Pré-requisito: herança Maresia." }),
  passiva("Maúna Iguana", HUM, "Talento", 84, "Escalada igual ao deslocamento (cai se parar na vertical); aprende \"Raio Elemental (terra)\" e \"Alarme\".", { especial: "Pré-requisito: herança Maresia." }),
  passiva("Maúna Polvo", HUM, "Talento", 84, "Proficiência em Furtividade; aprende \"Mãos Mágicas\" e \"Escuridão\".", { especial: "Pré-requisito: herança Maresia." }),
  passiva("Maúna Tubarão", HUM, "Talento", 84, "Proficiência em Percepção; aprende \"Marca de Sangue\" e \"Infligir Ferimentos\".", { especial: "Pré-requisito: herança Maresia." }),
  passiva("Transmitir Conhecimento Adquirido", HUM, "Talento", 84, "No fim de uma Cena de Descanso, um aliado fica Inspirado até o próximo descanso: proficiência numa perícia sua."),
  passiva("Vantagem Derradeira", HUM, "Talento", 84, "ATAQUES com atributos mentais ganham +1 PE [ADICIONA]: vantagem contra criatura Machucada.", { especial: "Pré-requisito: herança Mortalha." }),
  passiva("Resistir para Findar", HUM, "Talento", 84, "ATAQUES ganham +1 PE [ADICIONA]: ignora todas as resistências do alvo.", { especial: "Pré-requisito: herança Mortalha." }),

  // ===== KISHIN (p. 87) ======================================================
  melancolia("Fúria em Chamas", KIS, 88, "Temperamento explosivo: uma provocação ou tensão pode fazê-lo entrar em fúria."),
  tr2("Cólera Ardente", KIS, "Legado", 88, { custo: 1, efeito: "Modificação dos ATAQUES enquanto Machucado (+1 PE [ADICIONA]): no acerto, +1d6 do mesmo tipo. A partir do 5º nível, repetível.",
    especial: "Clique em Usar depois de acertar estando Machucado: gasta o PE e rola o dado.", rolagem: { dados: "1d6", rotulo: "dano extra (Cólera Ardente)" },
    modificacoes: [mod(1, "ADICIONA", "Mais 1d6 (a partir do 5º nível).", { dano: "1d6", repetivel: true })] }),
  passiva("Arma d'A Ordem", KIS, "Legado", 88, "Proficiência em duas armas marciais, ou em armaduras leves e escudos, ou numa arma regional."),
  passiva("Resistir ao Não Vivo", KIS, "Herança: Fênix", 89, "Resistência a NECRÓTICO e RADIANTE."),
  tr2("Cinzas Restauradoras", KIS, "Herança: Fênix", 89, { custo: 2, execucao: "R", alcance: "6 m (4 q)", alvo: "uma criatura", duracao: "instantânea", gatilho: "uma criatura no alcance morre", descritores: "KISHIN, CURA",
    efeito: "O alvo recupera 2d6 PV (3d6 no 5º nível, 4d6 no 9º).", rolagem: { dados: "2d6", rotulo: "PV recuperados" }, especial: "A Vida em Morte. Uma vez por criatura por cena; ajuste o dado nos níveis 5 e 9." }),
  passiva("Magiprotetor", KIS, "Herança: Gárgula", 89, "Conjura sem penalidade com armaduras leves e escudos (e pesadas, se for proficiente). Ao atacar quem está Provocado, pode manter a condição até o fim do seu próximo turno."),
  tr2("Marcar para Proteger", KIS, "Herança: Gárgula", 89, { custo: 1, execucao: "B", alcance: "6 m (4 q)", alvo: "uma criatura", duracao: "até o começo do seu próximo turno", descritores: "KISHIN, MARCA",
    efeito: "O alvo fica Provocado e Marcado." }),
  passiva("Conhecimento Arcano Elevado", KIS, "Herança: Hipocampo", 90, "Expert em Arcanismo."),
  passiva("Marca Arcana Pessoal", KIS, "Herança: Hipocampo", 90, "Aprende um truque; truques de ATAQUE ganham +1 PE [MUDA]: o dano vira ENERGÉTICO."),
  passiva("Segredos Guardados", KIS, "Herança: Corvo", 90, "Duas vezes na vida da personagem (sem repetir): aprende uma magia superficial, ou dois truques, ou proficiência numa perícia, Proteção, arma regional ou arma de fogo."),
  passiva("Renegociar", KIS, "Herança: Grifo", 90, "Vantagem em testes de CAR em interação social se alguém já falhou nessa cena."),
  tr2("Liderar pelo Exemplo", KIS, "Herança: Grifo", 90, { custo: 1, execucao: "B", alcance: "9 m (6 q)", alvo: "criaturas à sua escolha", duracao: "até o começo do seu próximo turno", descritores: "KISHIN, INSPIRAÇÃO, VOZ",
    efeito: "Escolha um atributo: os alvos ficam Inspirados e têm vantagem em testes dele (exceto ATAQUES).", especial: "Liderança Alada." }),
  passiva("Força Impactante", KIS, "Talento", 90, "ATAQUE com FOR contra FOR ou CON que acerta: + bônus de proficiência de dano."),
  passiva("Palavras de Ordem", KIS, "Talento", 90, "Habilidades de VOZ e magias com componente verbal: +1d6 no ataque, cura ou dano."),
  passiva("Pressionar Vantagem", KIS, "Talento", 90, "ATAQUE com vantagem: + bônus de proficiência de dano."),
  passiva("Voz em Expansão", KIS, "Talento", 90, "Habilidades de VOZ e magias com componente verbal têm o alcance dobrado."),
  // ===== SANGUIR (p. 91) =====================================================
  melancolia("Persona Non Grata", SAN, 92, "Precisa ser convidado para entrar em propriedade (ou espaço particular) alheia, salvo se deixou lá um objeto pessoal aos cuidados de alguém."),
  passiva("Sangue Maldito", SAN, "Legado", 92, "Resistência a ÁCIDO e NECRÓTICO. Alimentar-se de um humanoide por 1 minuto dá os efeitos de \"Restauração Menor\" e 5 PV temporários (a vítima tem desvantagem em tudo por 24 horas)."),
  tr2("Modificar com Sangue", SAN, "Herança: Byotr", 93, { custo: 1, execucao: "B", alcance: "toque", alvo: "uma arma", duracao: "uma cena",
    efeito: "A arma ganha um descritor de equipamento à sua escolha.", especial: "Alquimia de Vitae. Uma vez por cena." }),
  passiva("Superpredador", SAN, "Herança: Shtarik", 93, "Vantagem em testes para interagir com criaturas que não estão com todos os PV (exceto ATAQUES)."),
  tr2("Finalizar a Caçada", SAN, "Herança: Shtarik", 93, { custo: 1, execucao: "B", alcance: "pessoal", alvo: "você", duracao: "até o começo do seu próximo turno",
    efeito: "Vantagem em todos os testes de ATAQUE.", especial: "Predador Calejado. Só Machucado." }),
  passiva("Força de Vontade", SAN, "Talento", 94, "Proficiência numa Proteção mental e numa física."),
  passiva("Inventividade Acelerada", SAN, "Talento", 94, "Habilidades MÁGICAS custam −1 PE no total (mínimo 1)."),
  passiva("Presas de Warpinier", SAN, "Talento", 94, "ATAQUES com ARMA ganham +2 PE [ADICIONA]: +1d6 PERFURANTE e os benefícios do Sangue Maldito (sem a desvantagem no alvo)."),
  passiva("Vitae em Arma", SAN, "Talento", 94, "Machucado, ATAQUES com a arma do \"Modificar com Sangue\" ganham +0 PE [ADICIONA]: ignoram redução e tratam imunidade como resistência."),

  // ===== TATSUNOKO (p. 95) ===================================================
  melancolia("Testemunha do Esquecimento", TAT, 96, "Seu nome, rosto e feitos estão fadados ao esquecimento: você só testemunha a mudança."),
  passiva("Esquecimento Momentâneo", TAT, "Legado", 96, "Depois de 2 rodadas seguidas numa atividade cotidiana coerente com o lugar, fica socialmente Invisível enquanto continuar. Ação ofensiva quebra (o alvo fica Desorientado se você vencer DES vs SAB)."),
  passiva("Um Oitavo de Forma Dracônica", TAT, "Legado", 96, "Imune a Amedrontado; ataques de MEDO contra você têm desvantagem."),
  passiva("Rede de Contatos da Kobo", TAT, "Legado", 96, "No começo de cada arco, escolha uma perícia proficiente: vantagem nela até o fim do arco."),
  passiva("Servo Elemental", TAT, "Herança: Cromática", 97, "Resistência a ÁCIDO, ELÉTRICO, GÉLIDO ou ÍGNEO (à escolha)."),
  passiva("Mini Guerreiro Dracônico", TAT, "Herança: Cromática", 97, "ATAQUES LEVES ganham o descritor LETAL."),
  passiva("Escudo e Escamas", TAT, "Herança: Metálica", 97, "Proficiente com escudos leves e pesados, que contam como armas simples VERSÁTEIS (1d8/1d10); \"Ataque de Superioridade\" contra até dois tamanhos maiores."),
  passiva("Mini Guardião Dracônico", TAT, "Herança: Metálica", 97, "ATAQUES com escudo, LEVES ou ELEMENTAIS ganham [AMPLIAR 15+]: +2 de redução até seu próximo turno (uma vez por rodada)."),
  passiva("Agir para não Reagir", TAT, "Herança: Mineral", 97, "Proficiência em Percepção; +1d6 de dano nos ATAQUES do seu primeiro turno de combate."),
  passiva("Arbitrar e Julgar", TAT, "Herança: Mineral", 97, "Vantagem em testes para determinar a verdade."),
  passiva("Criado para Matar", TAT, "Talento", 98, "Aprende o truque \"Transmutar em Arma\"; no 5º e no 9º nível aplica as modificações rasa e profunda."),
  passiva("Infiltrador", TAT, "Talento", 98, "Vantagem em Furtividade; errar um ataque Invisível ou furtivo não revela você."),
  passiva("Força nos Números", TAT, "Talento", 98, "ATAQUE contra inimigo em menor número: + bônus de proficiência de dano."),
  passiva("Quebra-lâminas", TAT, "Talento", 98, "Ao reduzir dano CORTANTE ou PERFURANTE a 0 ou menos, a arma atacante fica QUEBRADIÇA; de novo na mesma cena, ela quebra."),

  // ===== TÔRA (p. 99) ========================================================
  melancolia("Do Pó ao Pó", TOR, 100, "Tudo o que você cultiva, constrói e de que se orgulha vira pó."),
  passiva("Resiliência da Mãe Terra", TOR, "Legado", 100, "Ataques contra sua FOR ou CON têm desvantagem. +3 PV e +1 PV por nível.", { especial: "Já somado no PV calculado da ficha." }),
  passiva("Caminho das Pedras", TOR, "Herança: Noatorenho", 101, "Proficiência com armaduras leves e pesadas; conjura normalmente de armadura."),
  tr2("Teimosia", TOR, "Herança: Noatorenho", 101, { custo: 2, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "você falha num teste",
    efeito: "Refaz o teste.", especial: "Cabeça Dura. Uma vez por descanso." }),
  passiva("Toque da Ruína", TOR, "Herança: Törmundiano", 101, "+ bônus de proficiência no dano de ATAQUE contra objetos e Construtos; ataques desarmados e magias de toque ignoram redução."),
  passiva("Lamber as Feridas", TOR, "Herança: Törmundiano", 101, "No descanso curto, dado de vida com 3 ou menos conta como 4; +1 PE por dado de vida gasto."),
  passiva("Abraço da Mãe Terra", TOR, "Talento", 102, "\"Ataque de Superioridade\" ganha [AMPLIAR 10+]: +1d6 ÁCIDO e vantagem no próximo uso até o fim do seu próximo turno."),
  passiva("Conexão com o Pó", TOR, "Talento", 102, "Resistência a ÁCIDO e NECRÓTICO; ao falhar num teste, +2 no próximo até o fim da cena."),
  tr2("Matéria sobre Mente", TOR, "Talento", 102, { custo: 1, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "você é alvo de ATAQUE contra uma Proteção mental",
    efeito: "O ATAQUE vai contra uma Proteção física à sua escolha.", especial: "Talento Resistência da Terra." }),
  passiva("Mudando de Ares", TOR, "Talento", 102, "Deslocamento não pode ser reduzido (exceto por condições); ação extra por rodada em Exploração e Desafio."),

  // ===== URODELO (p. 103) ====================================================
  melancolia("Guarda Eterna", URO, 104, "Jurou proteger algo ou alguém; desviar desse objetivo faz o corpo secar lentamente até a morte."),
  passiva("Em Guarda Constante", URO, "Legado", 104, "Aprende o truque \"Barreira de Proteção\" e a magia superficial \"Alarme\"; proficiência com armas de fogo."),
  tr2("Regenerar Ferimentos", URO, "Legado", 104, { custo: 2, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "você fica Machucado", descritores: "URODELO, CURA",
    efeito: "Recupera PV = bônus de proficiência d6.", rolagem: { dados: "{prof}d6", rotulo: "PV recuperados" }, especial: "Regeneração da Salamandra. Uma vez por descanso.",
    modificacoes: [
      mod(1, "ADICIONA", "Coração Ácido: o próximo ATAQUE que acertar ignora redução."),
      mod(1, "ADICIONA", "Coração Gélido: o próximo ATAQUE que acertar zera o deslocamento do alvo."),
      mod(1, "ADICIONA", "Coração Elétrico: o próximo ATAQUE que acertar causa +1d12 ELÉTRICO."),
      mod(1, "ADICIONA", "Coração Ígneo: o próximo ATAQUE que acertar deixa o alvo Em Chamas."),
    ] }),
  passiva("Coração Ácido", URO, "Herança: Ácida", 105, "Resistência a ÁCIDO; \"Regenerar Ferimentos\" ganha +1 PE: o próximo ATAQUE que acertar ignora redução."),
  passiva("Coração Gélido", URO, "Herança: Gélida", 105, "Resistência a GÉLIDO; \"Regenerar Ferimentos\" ganha +1 PE: o próximo ATAQUE que acertar zera o deslocamento do alvo."),
  passiva("Coração Elétrico", URO, "Herança: Elétrica", 105, "Resistência a ELÉTRICO; \"Regenerar Ferimentos\" ganha +1 PE: o próximo ATAQUE que acertar causa +1d12 ELÉTRICO."),
  passiva("Coração Ígneo", URO, "Herança: Ígnea", 105, "Resistência a ÍGNEO; \"Regenerar Ferimentos\" ganha +1 PE: o próximo ATAQUE que acertar deixa o alvo Em Chamas."),
  passiva("Elemento Aprimorado", URO, "Talento", 106, "Imune ao elemento da sua herança e recebe outra herança de urodelo."),
  passiva("Familiaridade Alquímica", URO, "Talento", 106, "ATAQUES com armas de fogo ganham +0 PE [MUDA]: o dano vira o tipo da sua resistência elemental."),
  passiva("Regeneração Acelerada", URO, "Talento", 106, "Habilidades e magias de CURA recuperam +1d6."),
  passiva("Patinhas Grudentas", URO, "Talento", 106, "Ignora movimento forçado; escalada igual ao deslocamento; escalando, fica Protegido contra \"Ataques à Distância\"."),

  // ===== WALSHIE (p. 107) ====================================================
  melancolia("Prisioneiro de Si", WAL, 108, "Não consegue abrir portas pelo lado de dentro (físicas ou conceituais), nem pedir que abram por fora."),
  passiva("Acredite, é Minha Sorte!", WAL, "Legado", 108, "Pode refazer um teste em que o dado deu 1 (fica com o segundo)."),
  tr2("Sortudo (ou Azarado)", WAL, "Legado", 108, { custo: 1, efeito: "Refaz um teste recém-feito. Se falhar de novo, gasta mais 1 PE.", especial: "Só com 2 PE ou mais." }),
  passiva("Alpavaleiro", WAL, "Herança: Alpaqueira", 109, "Benefícios do Estilo de Combate Montado montado em camelídeos (se aprender o estilo, troque por um talento de walshie ou de Combatente)."),
  tr2("Cuspir como uma Alpaca", WAL, "Herança: Alpaqueira", 109, { custo: 1, execucao: "B", alcance: "3 m (2 q)", alvo: "uma criatura", duracao: "instantânea", descritores: "WALSHIE, ATAQUE, ÁCIDO, MÁGICO",
    vs: "DES", dano: "1d6", tipoDano: "ÁCIDO", acerto: "1d6 de dano ÁCIDO e o alvo fica Desorientado até o começo do seu próximo turno ou até sofrer dano.", especial: "Alpacuspe. Proficiente; uma vez por criatura por cena." }),
  passiva("Intrépido", WAL, "Herança: Desbravadora", 109, "Deslocamento +1,5 m (1 q); ignora terreno difícil não mágico."),
  passiva("Destruidor de Joelhos", WAL, "Herança: Desbravadora", 109, "ATAQUES causam +1d6 do mesmo tipo em criaturas Médias ou maiores."),
  passiva("Guarda do Rebanho", WAL, "Talento", 110, "Iniciativa com SAB em vez de DES; não pode ser surpreendido."),
  passiva("Sorte Favorece os Atrevidos", WAL, "Talento", 110, "Em teste sem proficiência, refaz se o dado der 5 ou menos (fica com o segundo)."),
  passiva("Hábitos Alpaquenses", WAL, "Talento", 110, "Fica acordado e atento nas Cenas de Descanso; recupera PV e PE extras iguais ao bônus de proficiência depois do descanso."),
  passiva("Terrenos (des)Conhecidos", WAL, "Talento", 110, "Em lugar nunca visitado, deslocamento +3 m (2 q) até o fim da cena; em Exploração, uma função a mais na primeira rodada."),

  // ===== LEGADOS DE UNIVERSOS ALTERNATIVOS (cap. 7, p. 416–430) ============
  // Regras opcionais do livro: "Sinfonia do Sangue Macabro (37:34)" traz
  // Herculen e Petalin; "Codinome Ampulheta (12:34)" traz Jotun, Naga e Querub.

  // ===== HERCULEN (p. 417) ===================================================
  melancolia("O Medo Daquilo que Está Ausente", HER, 417, "Teme o que não pode ser visto, tocado ou sentido: a ausência (de luz, de ar, de algo de grande valor pessoal)."),
  passiva("Carapaça Metálica", HER, "Legado", 417, "+2 de redução; conjura magias de armadura sem penalidade."),
  passiva("Chifres Metálicos", HER, "Herança: Polyph", 418, "Armas naturais (chifre): 1d8, ARMA, LEVE, LETAL; tipo à escolha entre CONTUNDENTE, PERFURANTE e CORTANTE."),
  passiva("Força de Vontade Maior", HER, "Herança: Polyph", 418, "Escolha um atributo físico e um mental: a Proteção do mental fica sempre igual à do físico."),
  passiva("Asas Metálicas", HER, "Herança: Myxo", 418, "Pode usar \"Propulsão Alada\"."),
  tr2("Propulsão Alada", HER, "Herança: Myxo", 418, { custo: 1, execucao: "B", alcance: "pessoal", alvo: "você", duracao: "até o fim do turno", descritores: "HERCULEN, MOVIMENTO",
    efeito: "Voo igual ao deslocamento até o fim do turno. Se parar o deslocamento para uma ação ou ação bônus, ou ao fim do turno, precisa estar no chão ou fica Caído." }),
  passiva("Adaptado ao Limite", HER, "Herança: Myxo", 418, "Não precisa respirar, beber nem comer; resistência a dano ESPECIAL."),
  passiva("Peso do Metal", HER, "Talento", 418, "Ignora as penalidades por passar do limite de volume (até o dobro dele) e as de conjurar empunhando escudo."),
  passiva("Metal Elemental", HER, "Talento", 418, "Escolha ÍGNEO, GÉLIDO, ÁCIDO ou ELÉTRICO: resistência a ele e +1 de dano por dado desse tipo."),
  tr2("Resistir até o Fim", HER, "Talento", 418, { custo: 2, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "instantânea", gatilho: "você chega a 0 PV ou menos", descritores: "HERCULEN",
    efeito: "Rola 1d20: se der igual ou menor que sua redução, fica com 1 PV.", rolagem: { dados: "1d20", rotulo: "precisa ser ≤ sua redução" }, especial: "Talento Metal Inquebrável. Uma vez por Arco de Aventura." }),

  // ===== PETALIN (p. 419) ====================================================
  melancolia("E Assim Choram as Flores", PET, 419, "Muito sensível ao clima (físico ou emocional): uma mudança brusca pode tirar sua força vital."),
  tr2("Metamorfose de Seiva", PET, "Legado", 419, { custo: 0, execucao: "B", alcance: "pessoal", alvo: "você", duracao: "uma cena", descritores: "PETALIN, ASPECTO",
    efeito: "Rola um ou mais dados de vida e multiplica por 10: são T$ temporários para criar armas, armaduras e/ou escudos comuns (não mágicos nem de material especial), que surgem adjacentes ou já equipados, sem volume, e somem no fim da cena.",
    rolagem: { dados: "1{dv}", rotulo: "× 10 = T$ temporários (gaste mais dados de vida à mão)" }, especial: "Coração Verde. Uma vez por cena.",
    modificacoes: [mod(2, "ADICIONA", "É proficiente com os equipamentos criados.")] }),
  passiva("Modificação em Vinhas", PET, "Herança: Gemni", 420, "\"Metamorfose de Seiva\" ganha +2 PE [ADICIONA]: um dos equipamentos sai de material especial (empunhando o material e pagando metade do T$ dele)."),
  passiva("Reposição de Energia", PET, "Herança: Gemni", 420, "Escolha dois entre ártico, deserto, montanha e subterrâneo: no fim de um descanso longo num deles, ganha dados de vida temporários (d6) iguais ao bônus de proficiência."),
  passiva("Modificação em Frutos", PET, "Herança: Angio", 420, "\"Metamorfose de Seiva\" ganha +2 PE [ADICIONA]: também pode criar poções, em forma de frutos mágicos."),
  passiva("Energia Verde", PET, "Herança: Angio", 420, "Escolha dois entre aquático, colina, floresta, pântano e planície: no fim de um descanso longo num deles, ganha dados de vida temporários (d6) iguais ao bônus de proficiência."),
  passiva("Folhas que Caem no Outono", PET, "Talento", 420, "No fim de um descanso curto, ganha PV temporários = bônus de proficiência × dados de vida gastos desde o último descanso longo."),
  passiva("Flores que Nascem na Primavera", PET, "Talento", 420, "Vestindo ou empunhando algo da \"Metamorfose de Seiva\", suas magias custam −1 PE."),
  passiva("O Cravo que Briga", PET, "Talento", 420, "\"Metamorfose de Seiva\" ganha +2 PE [ADICIONA]: as armas criadas causam +1d4 de dano."),

  // ===== JOTUN (p. 425) ======================================================
  melancolia("A Lei do Mais Apto", JOT, 425, "Os mais aptos devem prosperar e guiar os necessitados, mesmo que os outros não vejam assim (e mesmo que você não seja o mais apto)."),
  passiva("Grande como um Bloco", JOT, "Legado", 425, "+5 no limite de volume; área de ameaça e alcance corpo a corpo e de magias de toque +1,5 m (1 q).", { especial: "Volume e alcance dos ataques corpo a corpo já somados na ficha." }),
  passiva("Armas Ósseas", JOT, "Herança: Óssea", 426, "Armas naturais (protuberâncias): 1d10, ARMA, PESADA, LETAL; tipo à escolha entre CONTUNDENTE, PERFURANTE e CORTANTE."),
  passiva("Conexão com o Frio Eterno", JOT, "Herança: Óssea", 426, "Imune a GÉLIDO; ATAQUES GÉLIDOS ganham +1 PE [ADICIONA]: no acerto, PV temporários = 2× bônus de proficiência."),
  passiva("Cristal Imortal", JOT, "Herança: Cristalizada", 426, "Aprende um truque à escolha; ao falhar num teste de morte, +1 em dois atributos à escolha."),
  tr2("Transformar em Bloco", JOT, "Talento", 426, { custo: 2, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "até o começo do seu próximo turno", gatilho: "você é acertado por um ataque", descritores: "JOTUN, GÉLIDA",
    efeito: "Vira um bloco de gelo: fica Marcado e vulnerável a ÍGNEO.", especial: "Talento Bloco de Gelo. Uma vez por cena." }),
  passiva("Campeão de Arremesso", JOT, "Talento", 426, "Proficiência em Preparo Físico; ATAQUES ARREMESSÁVEIS com alcance dobrado e +1d6 de dano."),
  passiva("Muitos Músculos", JOT, "Talento", 426, "O dado de dano dos ATAQUES com arma sobe uma categoria (como Ossada de Sauro).", { especial: "Já aplicado no dano dos ataques da lista (tabela 3-17)." }),

  // ===== NAGA (p. 427) =======================================================
  melancolia("O Velho e o Novo", NAG, 427, "Depois de grande estresse, trauma ou mudança, troca de pele e abandona um hábito, crença ou vínculo para adotar outro."),
  tr2("Mudar a Forma da Serpente", NAG, "Legado", 427, { custo: 0, execucao: "B", alcance: "pessoal", alvo: "você", duracao: "até usar de novo", descritores: "NAGA",
    efeito: "Alterna entre a forma Lua (bípede: deslocamento +1,5 m e +2 na Proteção de DES) e a forma Pó (serpente: escalada e +2 na Proteção de FOR).", especial: "Filhos do Pó e da Lua. Uma vez por turno." }),
  passiva("Filho do Pó", NAG, "Herança: Rastejadora", 428, "\"Mudar a Forma da Serpente\" ganha +1 PE [ADICIONA]: ao entrar ou sair da forma Pó, +2 de redução até o começo do seu próximo turno."),
  passiva("Serpente Esmagadora", NAG, "Herança: Rastejadora", 428, "Vantagem em \"Ataques de Superioridade\" e em todos os testes contra criaturas Agarradas."),
  passiva("Filho da Lua", NAG, "Herança: Altiva", 428, "\"Mudar a Forma da Serpente\" ganha +1 PE [ADICIONA]: ao entrar ou sair da forma Lua, move 3 m (2 q) sem provocar ataques de oportunidade."),
  passiva("Guerreiro Lunar", NAG, "Herança: Altiva", 428, "Ignora a redução de criaturas Celestiais, Ínferas e Elementais."),
  passiva("Errante", NAG, "Talento", 428, "Deslocamento +3 m (2 q); uma função a mais em Cenas de Exploração."),
  passiva("Próximo da Terra", NAG, "Talento", 428, "+1 PV por nível; resistência a ÁCIDO.", { especial: "Já somado no PV calculado da ficha." }),
  passiva("Próximo do Céu", NAG, "Talento", 428, "Proficiência em duas perícias à escolha; resistência a ELÉTRICO."),

  // ===== QUERUB (p. 429) =====================================================
  melancolia("A Neutralidade da Ordem Natural", QUE, 429, "Tudo precisa voltar ao equilíbrio: você busca restaurar a ordem natural das coisas e garantir que as leis sejam seguidas."),
  tr2("Canto Angelical", QUE, "Legado", 429, { custo: 2, execucao: "B", alcance: "9 m", alvo: "uma criatura", duracao: "instantânea", descritores: "QUERUB, ATAQUE, TROVEJANTE",
    vs: "CON", dano: "1d10", tipoDano: "TROVEJANTE", acerto: "1d10 de dano TROVEJANTE e você recupera 1 PE.", especial: "O Canto dos Anjos Caídos. Uma vez por turno." }),
  passiva("Arcanjo Vingador", QUE, "Herança: Dominari", 430, "+1d6 de dano contra criaturas Marcadas."),
  passiva("Marca da Vingança", QUE, "Herança: Dominari", 430, "\"Canto Angelical\" ganha +1 PE [ADICIONA]: o alvo fica Marcado (ou a condição sobe +1)."),
  passiva("Asas Angelicais", QUE, "Herança: Virturi", 430, "Pode usar \"Manifestar Asas da Virtude\"."),
  tr2("Manifestar Asas da Virtude", QUE, "Herança: Virturi", 430, { custo: 1, execucao: "B", alcance: "pessoal", alvo: "você", duracao: "até o fim do turno", descritores: "QUERUB, ASPECTO",
    efeito: "Ganha velocidade de voo até o fim do turno." }),
  passiva("Guerreiro Alado", QUE, "Herança: Virturi", 430, "Durante qualquer deslocamento especial, pode mudar o dano dos ATAQUES para RADIANTE."),
  passiva("Apaziguador", QUE, "Talento", 430, "Proficiência em Diplomacia; o primeiro teste em Cenas de Interação Social conta como sucesso crítico."),
  passiva("Canto Inspirador", QUE, "Talento", 430, "Aprende a magia \"Inspiração Heroica\", que custa −1 PE para você."),
  passiva("Mente Fechada", QUE, "Talento", 430, "Proficiência numa Proteção mental à escolha; imune a Encantado."),

  // ===== MALDIÇÕES (p. 111) ==================================================
  passiva("Aetherídeo (Maldição)", AET, "Maldição", 114, "ATAQUES MÁGICOS contra você têm vantagem."),
  passiva("Resistir à Praga", AET, "Maldição", 114, "+3 PV e +1 PV por nível.", { especial: "Já somado no PV calculado da ficha." }),
  tr2("Combustível Arcano", AET, "Maldição", 114, { execucao: "B", alcance: "pessoal", alvo: "você", duracao: "instantânea",
    efeito: "Perde 1d4 PV e ganha a mesma quantidade em PE temporários (1d6 a partir do 5º nível, 1d8 no 9º).", rolagem: { dados: "1d4", rotulo: "PV perdidos = PE temporários" },
    especial: "Sangue Mágico. Uma vez por descanso; ajuste o dado nos níveis 5 e 9." }),
  passiva("Manifestação Arcana", AET, "Talento", 114, "Aprende um truque e uma magia superficial (mais uma superficial por outro talento de aetherídeo)."),
  passiva("Protuberâncias Cristalizadas", AET, "Talento", 114, "Ataques desarmados causam ENERGÉTICO e +1d4 (mais +1d4 por outro talento de aetherídeo)."),
  tr2("Propagador Arcano", AET, "Talento", 114, { custo: 1, execucao: "R", alcance: "9 m (6 q)", alvo: "você", duracao: "instantânea", gatilho: "um aliado no alcance conjura truque ou magia", descritores: "AETHERÍDEO, MÁGICO",
    efeito: "Você vira o ponto de origem do truque ou da magia.", especial: "Talento Sinapses Naturais." }),
  passiva("Górgon (Maldição)", GOR, "Maldição", 116, "Ao ver o próprio reflexo numa cena, fica Paralisado até o fim do seu próximo turno (alguém a 9 m pode mostrar com ação bônus: DES vs CON)."),
  passiva("Sangue Verde", GOR, "Maldição", 116, "Imune a VENENOSO (se já era, resistente a ÁCIDO)."),
  tr2("Olhar Petrificante", GOR, "Maldição", 116, { custo: 2, execucao: "B", alcance: "9 m (6 q)", alvo: "uma criatura", duracao: "instantânea", descritores: "GÓRGON, ATAQUE, MÁGICO",
    vs: "CON", acerto: "O alvo fica Desorientado até o fim do seu próximo turno.", especial: "Olhos Vingativos das Serpentes. Proficiente; uma vez por descanso longo.",
    modificacoes: [{ custo: 0, tipo: "AMPLIAR 20+", ampliar: 20, efeito: "Pode deixar o alvo Paralisado até o fim do seu próximo turno." }] }),
  passiva("Envenenar Corpo e Mente", GOR, "Talento", 116, "Aprende os truques \"Raio Elemental (Terra)\" e \"Corrente Psiônica\"; no 5º nível aplica neles as modificações rasas."),
  passiva("Até o Último Suspiro", GOR, "Talento", 116, "No começo do turno, com PV atuais iguais ou menores que seu nível, ganha 1 ponto de catarse."),
  passiva("Força dos Cardumes", GOR, "Talento", 116, "Lutando em maior número: +1 na Proteção de DES e +2 nos ATAQUES."),
  passiva("Retornado (Maldição)", RET, "Maldição", 118, "Desvantagem em testes de morte (humani mortalha: rola com desvantagem e anota o menor); vulnerável a CONTUNDENTE."),
  passiva("Natureza Esquelética", RET, "Maldição", 118, "Imune a VENENOSO e a Envenenado; não come nem bebe; tipo de criatura Morto-vivo."),
  passiva("Força do Além", RET, "Maldição", 118, "Ao ganhar PV temporários, 1 PE dobra a quantidade."),
  passiva("Calcificado", RET, "Talento", 118, "Resistência a CORTANTE e PERFURANTE."),
  tr2("Fluxo de Memórias Passadas", RET, "Talento", 118, { custo: 2, execucao: "L", alcance: "pessoal", alvo: "você", duracao: "uma cena",
    efeito: "Proficiência numa perícia, arma, armadura, escudo ou Proteção à sua escolha.", especial: "Talento Memórias da Vida Passada. Uma vez por cena." }),
  tr2("Virar uma Pilha de Ossos", RET, "Talento", 118, { custo: 2, execucao: "R", alcance: "pessoal", alvo: "você", duracao: "até o começo do seu próximo turno", gatilho: "você é alvo de ataque contra uma Proteção física",
    efeito: "O ataque tem desvantagem; você vira uma pilha de ossos (Caído e Desprotegido) e gasta dados de vida até o bônus de proficiência, ganhando PV temporários em vez de curar.",
    especial: "Talento Pilha de Ossos (também descanso longo em 4 horas, acordado). Uma vez por descanso.", rolagem: { dados: "{prof}{dv}", rotulo: "PV temporários" } }),
  passiva("Sombrio (Maldição)", SOM, "Maldição", 120, "Começa com duas falhas em testes de morte; rompendo um grilhão, apaga uma (uma vez por nível)."),
  passiva("Visão no Escuro", SOM, "Maldição", 120, "Vê na escuridão completa como à luz do dia."),
  passiva("Presença Sombria", SOM, "Maldição", 120, "Ataques contra você na primeira rodada de combate têm desvantagem."),
  passiva("Cauda Funcional", SOM, "Talento", 120, "A cauda faz ações livres como uma mão livre e empunha escudo leve ou arma LEVE (até para arma secundária)."),
  passiva("Contrato das Sombras", SOM, "Talento", 120, "Ritual de 5 minutos e 3 PE com outra criatura: ela define um curso de ação e gasta 1 Ponto de Sombra; você ganha 2 Pontos de Sombra temporários para esse fim (máximo 2)."),
  passiva("Manto da Mãe Sombra", SOM, "Talento", 120, "Quando alguém a até 18 m gasta um Ponto de Sombra, você fica Inspirado até o fim do seu próximo turno: vantagem em todos os testes e +1d6 ESPECIAL nos ataques."),
];

const slug = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const HABILIDADES_DE_LEGADO = RAW.map((h) => {
  const id = `leg-${slug(h.legado)}-${slug(h.nome)}`;
  return { ...h, id, modificacoes: (h.modificacoes || []).map((x, i) => ({ id: `${id}-m${i + 1}`, nome: x.ampliar ? `Ampliar ${x.ampliar}+` : `+${x.custo} PE`, ...x })) };
});

export const PAGINA_DO_LEGADO = { [ANU]: 67, [DRA]: 71, [ELF]: 75, [GNO]: 79, [HUM]: 83, [KIS]: 87, [SAN]: 91, [TAT]: 95, [TOR]: 99, [URO]: 103, [WAL]: 107,
  [HER]: 417, [PET]: 419, [JOT]: 425, [NAG]: 427, [QUE]: 429,
  [AET]: 113, [GOR]: 115, [RET]: 117, [SOM]: 119 };

// Heranças de cada legado (para o campo Herança da ficha virar lista).
export function herancasDoLegado(legado) {
  return [...new Set(HABILIDADES_DE_LEGADO.filter((h) => h.legado === legado && h.heranca).map((h) => h.heranca))];
}

// Ordem dos grupos: traços, heranças, listas, talentos.
export function gruposDoLegado(legado) {
  const g = [...new Set(HABILIDADES_DE_LEGADO.filter((h) => h.legado === legado).map((h) => h.grupo))];
  const peso = (x) => (x === "Legado" || x === "Maldição" ? 0 : x.startsWith("Herança") ? 100 : x === "Talento" ? 300 : 200);
  return g.sort((a, b) => peso(a) - peso(b));
}

export function legadoParaFicha(h, novoId) {
  const { legado, grupo, heranca, ...resto } = h;
  return JSON.parse(JSON.stringify({ ...resto, id: novoId("hab"), catalogo: h.id, grupo: `${legado} · ${grupo}` }));
}

// 09/12: traços de cada legado (livro, cap. 2): deslocamento em metros e
// tamanho; nas heranças que mudam o tamanho, vale o da herança. Todos os
// legados são do tipo Humanoide (Retornado vira Morto-vivo).
export const TRACOS_DO_LEGADO = {
  [ANU]: { desloc: 9, tamanho: "" }, [DRA]: { desloc: 9, tamanho: "Médio" }, [ELF]: { desloc: 9, tamanho: "Médio" },
  [GNO]: { desloc: 7.5, tamanho: "Pequeno" }, [HUM]: { desloc: 9, tamanho: "Médio" }, [KIS]: { desloc: 9, tamanho: "Médio" },
  [SAN]: { desloc: 9, tamanho: "Médio" }, [TAT]: { desloc: 7.5, tamanho: "Pequeno" }, [TOR]: { desloc: 7.5, tamanho: "Médio" },
  [URO]: { desloc: 9, tamanho: "Pequeno" }, [WAL]: { desloc: 7.5, tamanho: "Pequeno" },
  [HER]: { desloc: 9, tamanho: "Médio" }, [PET]: { desloc: 9, tamanho: "Médio" }, [JOT]: { desloc: 9, tamanho: "Médio" },
  [NAG]: { desloc: 9, tamanho: "Médio" }, [QUE]: { desloc: 9, tamanho: "Médio" },
};
const TAMANHO_DA_HERANCA = { Bufonin: "Médio", Ranin: "Pequeno" };
const metros = (m) => `${String(m).replace(".", ",")} m (${String(m / 1.5).replace(".", ",")} q)`;
const ehMelancolia = (h) => h.nome.startsWith("Melancolia: ");
const linhaDe = (h) => {
  const custo = h.custo ? ` (${h.custo} PE)` : "";
  const corpo = h.efeito || [h.ataqueTexto, h.acerto].filter(Boolean).join(": ") || h.especial || "";
  return `${h.nome}${custo}: ${corpo}${h.efeito || !h.especial || corpo === h.especial ? "" : ` ${h.especial}`}`.trim();
};

// O que a escolha de legado, herança e maldição preenche na folha Origem.
export function origemDaFicha(f) {
  const leg = f?.legado;
  const t = TRACOS_DO_LEGADO[leg];
  const mal = MALDICOES_DO_CATALOGO.includes(f?.maldicao) ? HABILIDADES_DE_LEGADO.filter((h) => h.legado === f.maldicao && h.grupo === "Maldição") : [];
  const tipoCriatura = mal.some((h) => /Morto-vivo/.test(h.efeito || "")) ? "Morto-vivo" : "Humanoide";
  // 10/12: a maldição preenche sozinha mesmo sem legado escolhido.
  if (!t) return f?.maldicao ? { tipoCriatura, maldicaoDetalhe: mal.map(linhaDe).join("\n") } : { tipoCriatura: "", maldicaoDetalhe: "" };
  const doLegado = HABILIDADES_DE_LEGADO.filter((h) => h.legado === leg);
  const her = f.heranca ? doLegado.filter((h) => h.heranca === f.heranca) : [];
  const mel = her.find(ehMelancolia) || doLegado.find((h) => ehMelancolia(h) && h.grupo === "Legado");
  return {
    tipoCriatura,
    tamanho: TAMANHO_DA_HERANCA[f.heranca] || t.tamanho,
    deslocamento: metros(t.desloc),
    legadoDetalhe: doLegado.filter((h) => h.grupo === "Legado" && !ehMelancolia(h)).map(linhaDe).join("\n"),
    herancaDetalhe: her.filter((h) => !ehMelancolia(h)).map(linhaDe).join("\n"),
    maldicaoDetalhe: mal.map(linhaDe).join("\n"),
    melancolia: mel ? `${mel.nome.slice(12)} — ${mel.efeito}` : "",
  };
}
// Campos a gravar quando legado/herança/maldição mudam: só os vazios, os que
// ainda têm o padrão da ficha nova ou o texto que veio da escolha anterior
// (o que a pessoa escreveu à mão fica).
export function preencherOrigem(antes, depois) {
  const nova = origemDaFicha(depois);
  if (!nova) return {};
  const velha = origemDaFicha(antes) || {};
  const padrao = { deslocamento: ["9 m"] };
  const patch = {};
  for (const k of Object.keys(nova)) {
    const atual = antes?.[k];
    if (nova[k] === atual) continue;
    if (!atual || atual === velha[k] || (padrao[k] || []).includes(atual)) patch[k] = nova[k];
  }
  return patch;
}

// 09/12: proficiências de perícia e idiomas que vêm sozinhos com uma
// habilidade de legado/herança (ou talento) na ficha. Só o que é fixo; o que
// é "à sua escolha" (ex.: Arcanum de Khulan) continua manual.
export const PROFICIENCIAS_DO_LEGADO = {
  "leg-anuro-anfibio": { pericias: { "Preparo Físico": "prof" } },
  "leg-draco-sopro-draconico": { idiomas: ["dracônico"] },
  "leg-kishin-conhecimento-arcano-elevado": { pericias: { Arcanismo: "expert" } },
  "leg-tatsunoko-agir-para-nao-reagir": { pericias: { "Percepção": "prof" } },
  "leg-humani-mauna-polvo": { pericias: { Furtividade: "prof" } },
  "leg-humani-mauna-tubarao": { pericias: { "Percepção": "prof" } },
  "leg-jotun-campeao-de-arremesso": { pericias: { "Preparo Físico": "prof" } },
  "leg-querub-apaziguador": { pericias: { Diplomacia: "prof" } },
};

// 09/12: escolhas de proficiência "à sua escolha" do legado/herança/talento.
// A habilidade guarda o que foi escolhido em h.escolhas[pedido.id] e a ficha
// soma sozinha (perícia, Proteção, arma). tipo "arma": 2 armas marciais, ou
// 1 arma regional, ou uma das opções extras (sozinha); soRegional: só 1
// regional ou uma das extras. Sem `opcoes` na perícia, vale qualquer uma.
export const ESCOLHAS_DE_PROFICIENCIA = {
  "leg-draco-escamas-brancas": [{ id: "pericias", tipo: "pericia", quantos: 2, opcoes: ["Arcanismo", "Cultura", "Doutrinas", "Diplomacia"], rotulo: "Arcanum de Khulan: 2 perícias" }],
  "leg-draco-escamas-vermelhas": [{ id: "armas", tipo: "arma", rotulo: "Arcanum de Talyiesin: 2 armas marciais (ou 1 regional)" }],
  "leg-elfe-adaptavel": [{ id: "pericias", tipo: "pericia", quantos: 2, rotulo: "Adaptável: 2 perícias" }],
  "leg-elfe-estilo-marcial": [{ id: "armas", tipo: "arma", rotulo: "Estilo Marcial: 2 armas marciais (ou 1 regional)" }],
  "leg-elfe-treinamento-do-povo-comum": [
    { id: "aptidoes", tipo: "aptidao", quantos: 2, rotulo: "Treinamento do Povo Comum: 2 Aptidões" },
    { id: "arma", tipo: "arma", soRegional: true, extras: ["Armaduras leves"], rotulo: "Treinamento do Povo Comum: 1 arma regional ou armaduras leves" },
  ],
  // Duas vezes na vida, sem repetir o tipo: h.escolhas.segredos = [{ tipo, valor }].
  "leg-kishin-segredos-guardados": [{ id: "segredos", tipo: "segredo", quantos: 2, rotulo: "Segredos Guardados: 2 escolhas (sem repetir)" }],
  "leg-gnomo-conexao-com-o-anima": [
    { id: "pericia", tipo: "pericia", quantos: 1, grau: "expert", rotulo: "Conexão com o Ânima: expert numa perícia" },
    { id: "protecao", tipo: "protecao", quantos: 1, rotulo: "Conexão com o Ânima: uma Proteção" },
  ],
  "leg-kishin-arma-d-a-ordem": [{ id: "armas", tipo: "arma", extras: ["Armaduras leves e escudos"], rotulo: "Arma d'A Ordem: 2 armas marciais, ou armaduras leves e escudos, ou 1 regional" }],
  "leg-naga-proximo-do-ceu": [{ id: "pericias", tipo: "pericia", quantos: 2, rotulo: "Próximo do Céu: 2 perícias" }],
  "leg-querub-mente-fechada": [{ id: "protecao", tipo: "protecao", quantos: 1, opcoes: ["int", "sab", "car"], rotulo: "Mente Fechada: Proteção mental" }],
  "leg-sanguir-forca-de-vontade": [
    { id: "mental", tipo: "protecao", quantos: 1, opcoes: ["int", "sab", "car"], rotulo: "Força de Vontade: Proteção mental" },
    { id: "fisica", tipo: "protecao", quantos: 1, opcoes: ["for", "des", "con"], rotulo: "Força de Vontade: Proteção física" },
  ],
};
// Pode pôr `nome` (do grupo "marcial", "regional" ou "extra") na escolha?
export function podeEscolherArma(pedido, atuais, nome, grupo, grupoDe) {
  if (atuais.includes(nome)) return true;
  if (pedido.soRegional) return atuais.length === 0 && (grupo === "regional" || grupo === "extra");
  if (grupo === "regional" || grupo === "extra") return atuais.length === 0;
  return atuais.length < 2 && atuais.every((a) => grupoDe(a) === "marcial");
}

// Tipos de escolha de Segredos Guardados (Kishin, herança Corvo).
export const TIPOS_DE_SEGREDO = [
  ["magia", "Uma magia superficial"], ["truques", "Dois truques"], ["pericia", "Proficiência numa perícia"],
  ["protecao", "Proficiência numa Proteção"], ["arma", "Arma regional ou de fogo"],
];

// Aptidões escolhidas por um legado vão para as linhas de Aptidão da ficha (grau prof).
function linhasDeAptidao(f) {
  const l = Array.isArray(f?.aptidoesLista) ? f.aptidoesLista : [];
  return Array.from({ length: Math.max(4, l.length) }, (_, i) => ({ nome: "", grau: "", outro: 0, ...(l[i] || {}) }));
}
export function porAptidaoNaFicha(f, nome) {
  const n = String(nome || "").trim();
  const linhas = linhasDeAptidao(f);
  if (!n) return linhas;
  const igual = (a) => a.nome.trim().toLowerCase() === n.toLowerCase();
  let i = linhas.findIndex(igual);
  if (i < 0) i = linhas.findIndex((a) => !a.nome.trim());
  if (i < 0) return null; // sem linha livre
  linhas[i] = { ...linhas[i], nome: linhas[i].nome || n, grau: linhas[i].grau === "expert" ? "expert" : "prof" };
  return linhas;
}
export function tirarAptidaoDaFicha(f, nome) {
  const n = String(nome || "").trim().toLowerCase();
  return linhasDeAptidao(f).map((a) => (a.nome.trim().toLowerCase() === n && a.grau === "prof" ? { nome: "", grau: "", outro: 0 } : a));
}
