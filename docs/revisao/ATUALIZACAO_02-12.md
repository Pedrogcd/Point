# Atualização 02/12 — Ofícios mágicos: Alquimia e passiva em destaque

Fonte de verdade: artefato "Sistema Point" (aba Ofícios, tabela ALQUIMIA, e Pendências "Decisão de 02/12"). Dados em `alquimia.json`. Em conflito, vale este arquivo.

## 1. Layout de todas as disciplinas de ofício
- A passiva da disciplina aparece PRIMEIRO e em destaque (bloco dourado/grande, rótulo "Passiva do ofício"), com o texto começando por "Passiva:".
- As proficiências que o ofício dá (fixa de combate + 2 fixas + 1 grau em uma proficiência de combate à escolha) aparecem logo abaixo, em fonte menor e cor neutra. Devem aparecer, mas com menos foco que a passiva.
- Depois, a lista de habilidades.
- Passivas atuais: Magias de guerra (Treino em todas as armas ou a 1ª magia do combate custa 1 MP a menos), Encantamentos (+1 grau numa proficiência por descanso longo), Alquimia (abaixo), Constructo (começa com um constructo, sem quebrar mana), Invocação (armas invocadas treinadas, os dois descritores).

## 2. Alquimia
- Passiva da disciplina (texto exato, NÃO mecanizada: o app não tem descanso longo nem contagem de itens de graça; só exibir): "Passiva: no descanso longo, prepara qualquer habilidade de Alquimia em quantidade igual à Inteligência, sem quebrar mana."
- Proficiências: Fortitude (fixa de combate), Medicina e Ofício (fixas), mais +1 grau em uma proficiência de combate à escolha.
- Nova habilidade passiva "Proficiência em Armas de Fogo": +1 grau em Armas de Fogo (teto 3). Gastando 1 MP em um ataque com arma de fogo, usa os DOIS descritores da arma (curta: Veloz + Sortudo; longa: Perfurante + Sortudo; dispersão: Preciso 1 + Em área). Sem pagar, escolhe um só (regra de 28/10). Substitui o "Treino em Armas de Fogo" na Alquimia; o Treino em Armas de Fogo de Habilidades conjuntas continua para os outros ofícios. Ocupa 1 slot (a confirmar).
- Poções, tônicos e bombas (18 itens, ver alquimia.json) passam a ser habilidades do tipo "Passiva", cada uma com descritores, ferimentos e descritivo. Sensor (Utilidade, 1 MP) e Conduíte mágico (Passiva, +1 grau em Magia Ofensiva) ficam como estavam.
- Custo de preparo dos itens: cota da passiva (0) ou 1 mana quebrada fora da cota. Itens valem até serem usados ou até o próximo descanso longo; qualquer pessoa usa, com os parâmetros de quem criou; bombas rolam Destreza ou Inteligência + Magia Ofensiva, sem Base mágica nem mana extra.
- O que NÃO fazer: não implementar contagem de cota nem descanso longo; não mexer nos outros ofícios além do layout (conteúdo deles segue em revisão).

## 3. Em aberto (não implementar suposições)
- Itens e Proficiência em Armas de Fogo ocupam slots dos 3 do ofício? Assumido: só a Proficiência ocupa 1.
- "Passiva" = item preparado sem custo de MP; descritivo vale ao usar.


## 4. Encantamentos (revisão, mesmo padrão da Alquimia)
Dados em `encantamentos.json`. Passiva em destaque (layout da seção 1): "Passiva: a cada descanso longo, escolhe uma proficiência (qualquer uma, inclusive de Combate) e ganha +1 grau nela até o próximo descanso longo, respeitando o teto 3." Proficiências do ofício em linha menor: Vontade (fixa de combate), Magias Gerais e Ofício, +1 grau em uma proficiência de combate à escolha.

### UI de Runas (análoga aos Frascos da Alquimia)
- Painel "Runas de encantamento": uma runa (ícone) por encantamento, cor pelo grupo (Ofensivo vermelho, Pessoal verde, Atributo azul, Especial dourado). Clicar na runa EQUIPA (máx. 3 espaços do ofício; Conduíte ocupa 1).
- As equipadas ficam em engastes. Clicar no engaste ATIVA a runa: quebra 1 mana (e 1 SP nas fortes: Drenante, Sortudo, Resistente, Selado, Potente Força/Destreza), mostrando o custo antes de confirmar. "Reparar" apaga a runa e devolve a mana (só fora de combate).
- Contadores sempre visíveis: "Mana quebrada X/MP máx" e "SP quebrado Y/SP máx". Não ativar além do que existe.
- Resumo ao vivo: "Seus ataques ganham: ... · Você ganha: ...", com aviso de redundância pela regra geral (Letal repetido = Sangramento 1; Perfurante/Veloz/Sortudo repetidos = +1d10; Preciso/Esmagador repetidos = +1; Resistente repetido = 1 ponto de vida temporário; Firme/Selado repetidos = +1d10 ao defender).
- Passiva: seletor de proficiência (chips) no topo; a escolha é livre no app (não há descanso longo), é somada ao pool respeitando o teto 3 e NÃO é automatizada além disso.
- Os descritores das runas ativas devem entrar automaticamente no ataque da ficha (físico e mágico). Encantamentos de "Você ganha" (Sortudo, Resistente, Firme 1, Selado 1, Veloz, Potente) valem para o personagem. Dreno de Mana (1 MP, ataque) e Sensor ficam como botões de habilidade à parte.
- Em aberto (não supor): limite de runas ativas além da mana; se Perícia Encantada iguala o custo da Proficiência em Armas de Fogo da Alquimia.

## 5. Maestria de Estilo: mesa de estilo (UI)
Mesmas regras de 06/11 e 09/11; só muda a interface, no padrão dos Frascos (Alquimia) e das Runas (Encantamentos).
- Painel com 3 blocos: (1) Postura: cartões Sem postura, Ofensiva, Defensiva, Veloz, de Fogo (só no Guerreiro Modal; Poder e Preciso não têm posturas e pulam este bloco). Trocar custa 0 MP na 1ª troca da cena e 2 MP nas demais; mostrar "Troca grátis 1/1" e MP. Trocar de postura limpa o modificador escolhido. (2) Modificador do próximo ataque: fichas Letal, Preciso 1, Perfurante, Esmagador 1, mais as da postura ativa (Defensiva: Firme 1 ou Ágil 1; Veloz: Veloz; de Fogo: Queimadura 1). Escolhe 1; o botão "Segundo modificador (2 MP)" libera um segundo (só Modal). (3) Resumo "Próximo ataque": arma + modificadores, com a regra de redundância aplicada.
- Cada ficha compara com os descritores da arma equipada e da postura e mostra "repete" quando há redundância: Letal, Preciso 1 e Esmagador 1 repetidos causam Sangramento 1 (teto 2 por ataque); Perfurante repetido ignora também Resistente; Veloz, Sortudo repetidos +1d10.
- Custo: Modal 0 MP na 1ª vez de cada turno (2 MP para repetir); Poder e Preciso 0 MP na 1ª vez da cena e 1 MP depois. O modificador escolhido entra automaticamente no ataque da ficha e é consumido nele.
- Referência visual: mockup mostrado na conversa de 02/12 (cartões de postura coloridos, fichas em pílula, caixa de resumo). Não inventar regras além destas.
