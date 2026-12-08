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

export const FISICAS = ["for", "des", "con"];
export const MENTAIS = ["int", "sab", "car"];

export const EFEITOS = [
  // ---- fixos ---------------------------------------------------------------
  { id: "leg-tora-resiliencia-da-mae-terra", nome: "Resiliência da Mãe Terra", pv: ({ n }) => 3 + n },
  { id: "leg-aetherideo-resistir-a-praga", nome: "Resistir à Praga", pv: ({ n }) => 3 + n },
  { id: "leg-draco-escamas-protetoras", nome: "Escamas Protetoras", reducao: 2 },
  { id: "leg-gnomo-couraca", nome: "Couraça", reducao: 1 },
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

  // ---- situacionais (botão na folha Face) ----------------------------------
  { id: "ben-a-terra-o-imovel-e-eterno", nome: "O Imóvel é Eterno", situacao: "não se deslocou neste turno", reducao: 1 },
  { id: "ben-a-mare-forca-equivalente", nome: "Força Equivalente", situacao: "contra quem feriu você nesta cena", danoAtaque: "2" },
  { id: "cls-combate-com-uma-arma", nome: "Combate com uma Arma", situacao: "arma numa mão, a outra livre", protFisicas: 1, danoArma: "1" },
  { id: "cls-pinaculo-defensivo", nome: "Pináculo Defensivo", situacao: "vestindo armadura (+1 a mais com escudo: anote na redução)", reducao: 1 },
  { id: "cls-armadurado-da-cabeca-aos-pes", nome: "Armadurado da Cabeça aos Pés", situacao: "com armadura pesada", reducao: 2 },
  { id: "cls-trajado", nome: "Trajado", situacao: "armadura leve, sem escudo", reducao: 2 },
  { id: "cls-direto-no-peito", nome: "Direto no Peito", situacao: "sem armadura (redução = CON)", reducao: ({ attr }) => Math.max(0, attr("con")) },
  { id: "tri-protetor-dos-ermos-resistencia-natural", nome: "Resistência Natural", situacao: "num dos seus terrenos, sem armadura pesada", reducao: ({ prof }) => prof },
  { id: "tri-guerreiro-koi-escamas-grossas-de-carpa", nome: "Escamas Grossas de Carpa", situacao: "em fluidez", protFisicas: 2 },
  { id: "tri-guerreiro-koi-velocidade-carpal", nome: "Velocidade Carpal", situacao: "em fluidez", desloc: 3 },
  { id: "tri-pugilista-maratonista", nome: "Maratonista", situacao: "sem armadura nem escudo", desloc: ({ prof }) => 3 + 1.5 * (prof - 2) },
  { id: "leg-gorgon-forca-dos-cardumes", nome: "Força dos Cardumes", situacao: "lutando em maior número", prot: { des: 1 }, acerto: 2 },
  { id: "leg-gnomo-ataque-feroz", nome: "Ataque Feroz", situacao: "moveu 6 m ou mais antes do ataque", danoArma: "1d6" },
  { id: "leg-gnomo-membros-alongados", nome: "Membros Alongados", situacao: "contra criatura Agarrada", danoAtaque: "1d6" },
  { id: "leg-tatsunoko-agir-para-nao-reagir", nome: "Agir para não Reagir", situacao: "seu primeiro turno de combate", danoAtaque: "1d6" },
  { id: "cls-audacioso", nome: "Audacioso", situacao: "usou deslocamento especial neste turno", danoAtaque: "1d6" },
  { id: "tri-mestre-das-armas-saque-aprimorado", nome: "Saque Aprimorado", situacao: "sacou a arma neste turno", danoArma: "1d6" },
];

const sem = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

// Efeitos que a ficha tem (pela lista de habilidades), com "ativo" dizendo se
// valem agora (fixo, ou situacional ligado em f.situacoes).
export function efeitosDaFicha(f) {
  const habs = Array.isArray(f?.habilidades) ? f.habilidades : [];
  const ids = new Set(habs.map((h) => h.catalogo).filter(Boolean));
  const nomes = new Set(habs.map((h) => sem(h.nome)));
  const ligados = new Set(Array.isArray(f?.situacoes) ? f.situacoes : []);
  return EFEITOS.filter((e) => ids.has(e.id) || nomes.has(sem(e.nome)))
    .map((e) => ({ ...e, ativo: !e.situacao || ligados.has(e.id) }));
}

// Soma numérica de um campo nos efeitos ativos.
export function somaDeEfeitos(f, campo, ctx) {
  return efeitosDaFicha(f).filter((e) => e.ativo && e[campo] != null)
    .reduce((a, e) => a + (typeof e[campo] === "function" ? e[campo](ctx) : Number(e[campo]) || 0), 0);
}

// Liga/desliga um efeito situacional (devolve a nova lista).
export function alternarSituacao(f, id) {
  const atual = Array.isArray(f?.situacoes) ? f.situacoes : [];
  return atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id];
}
