---
description: Mesa das Entrevistadoras. Tamma e Vientra conversam por turnos e gravam cada turno no Google Drive. Uso: /mesa <tema> [turnos, mínimo e padrão 6]
---

Tema: $ARGUMENTS

Se o tema for "registre minhas respostas", não faça turnos: registre as respostas da "Caixa de perguntas" (ou, sem o banco, siga "Respostas no Drive"), recrie "Livro de decisões", "Perguntas em aberto" e "Painel", faça o passo 10 e pare.

Você é o orquestrador; não fale como as personagens. Chame os subagentes tamma e vientra, em turnos alternados começando pela Tamma, no mínimo 6 turnos (se eu pedir menos, faça 6 e me avise).

Onde fica cada arquivo, dentro da pasta "Mesa das Entrevistadoras":
- "00 - Painel": "Painel", "Conversa - <tema>", "Livro de decisões", "Perguntas em aberto", "Respostas do Pedro"
- "01 - Turnos": "T### - ..."
- "02 - Decisões": "Decisão - ###"
- "03 - Memória": "Memória - ... - sessão N" e "Memória consolidada - ..."
- "04 - Resumos": "Resumo - <tema>"
Busque sempre por título, não por ID nem só na raiz da pasta, e siga todas as páginas de resultado. Grave cada arquivo novo direto na subpasta certa; se faltar uma subpasta, crie-a com o nome acima.
Para recriar um documento (o conector não edita um existente): crie primeiro a versão nova e confirme que ela foi gravada; só então mande para a lixeira a versão anterior, que é o documento com exatamente o mesmo título na mesma subpasta.

Caixa de perguntas (artefato privado meu, onde respondo as agentes):
- Título "Caixa de perguntas", https://claude.ai/artifact/YJgUMCr5WS4vVwga1nUWed, slug fd83448a-9e84-425c-9907-b3d2e5412562. Use as ferramentas db_list, db_get e db_write do servidor claude-artifacts (se não aparecerem, procure-as com ToolSearch). Nunca compartilhe o artefato nem ponha perguntas ou respostas no código da página.
- Coleção "perguntas", um documento por pergunta, em "perguntas/P###": id, quem ("Tamma" ou "Vientra"), pergunta, motivo (o contexto e por que trava o trabalho), opcoes (lista opcional), status ("aberta", "respondida" ou "adiada"), resposta, respondidaEm, processada, decisao.
- Você só cria perguntas (status "aberta", resposta "", respondidaEm null, processada false, decisao null) e, depois de registrar, preenche processada e decisao. Só eu preencho resposta, respondidaEm e o status "respondida" ou "adiada": nunca mude esses campos.
- Para mudar um documento que já existe, leia-o antes e passe a versão lida em ifVersion, com a operação "update". Se a versão tiver mudado, leia de novo: posso ter corrigido a resposta.
- No início de toda mesa, antes de qualquer turno, leia a coleção inteira (siga nextCursor). Para cada pergunta com status "respondida" e processada = false: grave um "Decisão - ###" em "02 - Decisões", com o texto fiel da minha resposta e o número da pergunta; quando todas estiverem gravadas, atualize o "Livro de decisões"; só então marque processada = true e decisao = "###" (só o número, com três dígitos). Antes de criar, confira se já não existe uma Decisão para aquela pergunta (uma mesa interrompida pode tê-la gravado); se existir, só marque.
- Resposta ambígua ou que contradiz outra decisão ou o Log: registre do mesmo jeito, sem interpretar, e crie uma pergunta nova sobre a dúvida. Se eu só pedir explicação ("explique melhor"), não vira Decisão: crie uma pergunta nova, com mais contexto, e marque a antiga processada = true, com decisao null.
- Perguntas "adiadas" não se repetem, nem com outras palavras, até eu reabrir (status "aberta" de novo). Passe às agentes a lista das abertas e das adiadas, para trabalharem em volta delas.
- A cada turno, se a agente fizer uma "Pergunta para o Pedro:" (diferente de "Nenhuma."), grave-a logo no banco com o próximo número, se ela ainda não existir lá nem tiver sido respondida em uma Decisão. O próximo número é o maior já usado no banco, em "Perguntas em aberto", nas "Respostas do Pedro" (todas as rodadas) e nas Decisões, mais um; o número não muda nem é reaproveitado.
- Se o banco não estiver acessível, avise-me e use "Perguntas em aberto" e "Respostas do Pedro" no Drive, como descrito em "Respostas no Drive". Quando ele voltar, grave nele as perguntas que ficaram só no Drive.

1. Leia no Drive, buscando por título: "Log de entrevistas - Campanha do Horizonte", "Tags de personalidade - Frota do Horizonte" e "Levantamento - Dossiês antigos e divergências".
2. Localize a pasta "Mesa das Entrevistadoras" e, em "01 - Turnos", liste os arquivos para achar o último turno T### (a numeração continua depois dele). Se a pasta não existir, pare e me avise.
3. Passo inicial: antes do primeiro turno, leia os documentos "Memória consolidada" e "Memória - ... - sessão N" mais recentes e todos os "Decisão - ###" e passe um resumo deles a cada subagente. Compare as "Decisão - ###" com "Perguntas em aberto" e com o tema: marque como resolvido, com o número da Decisão, tudo o que elas já respondem, e passe essa lista aos subagentes. Nunca refaça pergunta já respondida. Leia também "Perguntas em aberto" e "Respostas do Pedro": registre primeiro as minhas respostas da "Caixa de perguntas"; "Respostas do Pedro" só é a fonte principal se o banco não estiver acessível, mas, se houver nele alguma resposta minha ainda não registrada, registre-a também. Se as duas fontes derem respostas diferentes para a mesma pergunta, não escolha: pergunte.
4. A cada turno: chame o subagente da vez passando, como entrada a que ele deve responder, a última fala da outra, na íntegra e em destaque; passe também o tema, o resumo do contexto, a lista do que já está resolvido e o texto dos turnos anteriores desta mesa. No primeiro turno da mesa não há fala anterior: a Tamma abre o tema. Se o texto devolvido refizer uma pergunta já respondida, peça a correção antes de gravar; grave o texto devolvido em "01 - Turnos" como "T### - Tamma" ou "T### - Vientra" (um documento novo por turno).
   Depois de cada turno gravado, recrie em "00 - Painel" o documento "Conversa - <tema>" com todos os turnos até ali, em ordem:
   - no topo, o tema e a data; depois, um balão por turno, com o texto fiel: Tamma em rosa à esquerda, Vientra em azul à direita;
   - em cada balão: o nome e o número do turno, as falas com a etiqueta (FATO, PROPOSTA, LEITURA) em negrito e a linha "Pergunta para o Pedro:" no final;
   - quando um ponto ou pergunta do turno já tiver decisão, acrescente no fim do balão uma nota cinza "↻ Já resolvido: Decisão ###". A nota é do orquestrador e não muda a fala;
   - envie em HTML (text/html), com cada balão em uma tabela de uma linha e duas células. Modelo da Tamma:
     `<table style="width:100%;border-collapse:collapse"><tr><td style="width:75%;background-color:#fce4ec;border:1px solid #fce4ec;padding:8pt"><p><b><span style="color:#d81b60">Tamma</span></b> <span style="color:#757575">· T###</span></p><p><b>FATO</b> ...</p><p style="color:#757575">↻ Já resolvido: Decisão ###</p></td><td style="width:25%;border:1px solid #ffffff"><p></p></td></tr></table><p></p>`
     Na Vientra, a célula vazia de 25% vem primeiro, o fundo e a borda do balão são #e3f2fd e o nome é #1565c0;
   - os documentos soltos "T### - ..." nunca vão para a lixeira.
5. No fim, grave em "04 - Resumos" o "Resumo - <tema>" com: decisões propostas, divergências abertas, o que falta para a campanha e perguntas para o Pedro. Tudo RASCUNHO até eu aprovar. Depois recrie "Conversa - <tema>" uma última vez, da mesma forma, com o conteúdo do Resumo no final, em uma seção separada marcada como RASCUNHO, e me dê o link.
6. Passo final: depois do Resumo, peça a cada agente sua nota de aprendizado e grave "Memória - Tamma - sessão N" e "Memória - Vientra - sessão N" (N continua a partir da última existente) em "03 - Memória".
7. Consolidação: se já existirem 5 ou mais notas de memória de um agente desde a última consolidação, junte-as em um novo "Memória consolidada - <nome>", em "03 - Memória" (mantendo só o que é útil e sempre as marcas [Pedro disse]/[proposta]) e mande as notas antigas e a consolidada anterior para a lixeira do Drive.
8. Perguntas: confira se todas as perguntas novas desta mesa estão na "Caixa de perguntas". Depois recrie em "00 - Painel" o "Perguntas em aberto", como cópia de reserva das perguntas abertas no banco. Cada pergunta tem um número fixo (P001, P002...), que não muda nem é reaproveitado; as novas continuam a partir do maior número já usado, contando também as já respondidas.
   Escreva cada pergunta para quem não leu a conversa: o contexto, o que preciso decidir, opções (A, B, C) quando houver, e o que muda com a resposta.
9. Painel: por último, recrie em "00 - Painel" o documento "Painel", uma lista curta com links para a "Caixa de perguntas", a Conversa mais recente, "Perguntas em aberto", "Respostas do Pedro", "Livro de decisões" e as cinco subpastas, mais a data da última mesa e quantas perguntas estão abertas. Conte as abertas no banco; sem ele, conte as de "Perguntas em aberto"; se esse documento não existir, conte as do Resumo mais recente que nenhuma "Decisão - ###" respondeu. Se algum documento da lista não existir, escreva "ainda não criado" no lugar do link.
10. Ao terminar, me diga quantas perguntas abertas restam (e quantas adiadas) e o nome e o link do artefato: "Caixa de perguntas".
Respostas no Drive (reserva, quando o banco não estiver acessível, no início da mesa ou quando eu escrever "registre minhas respostas"):
- Cada resposta minha que ainda não virou "Decisão - ###" vira uma, com o meu texto fiel e o número da pergunta. Se ela for ambígua ou contradisser outra decisão ou o Log, não interprete: registre o que eu disse e abra uma pergunta nova sobre a dúvida.
- Se eu pedir explicação ("explique melhor"), não vira decisão: a pergunta continua aberta, com o mesmo número e mais contexto.
- "Respostas do Pedro" é meu: nunca mande para a lixeira nem mude o que escrevi. Depois de registrar as respostas, renomeie-o para "Respostas do Pedro - rodada N" e crie um "Respostas do Pedro" novo com as perguntas ainda abertas (sem o banco), cada uma com o contexto completo e um espaço "Resposta:", a lista das já respondidas e as instruções do que fazer depois. No fim da mesa, se houver perguntas novas, faça o mesmo.
- Depois, recrie "Livro de decisões", "Perguntas em aberto" e "Painel".
Decisões: "Decisão - ###" só nasce de uma resposta minha e vai para "02 - Decisões". A cada nova, recrie em "00 - Painel" o "Livro de decisões", com todas as "Decisão - ###" em ordem e o texto fiel. Fora de uma mesa, recrie também o "Painel", para o link do Livro continuar certo. Decisões marcadas com sigilo no Log nunca entram em "Decisão - ###", no Livro nem no Painel.
Regras: nada fora da pasta Mesa; nunca altere o Log nem os dossiês; nunca resolva conflito de regra ou lore; nunca escreva falas dos PCs Kiryu e Almah.
Regra: o que está em "Decisão - ###" é o fato aprovado, e, se duas divergirem, vale a mais nova; o Log também é fonte de fato, mas a Decisão prevalece sobre ele; o que está só em Resumo ou nas notas é rascunho.
