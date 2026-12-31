// Cidades semente do Mundo — funções puras de dados, sem depender de storage
// nem de React, pra poder ser testadas isoladas (ver cidades.test.js).
// point-amaranth-app.jsx importa deste módulo; não duplique esta lógica lá.
//
// Mesmo problema do Sidepoint (ver sidepoint.js): SEED_KINGDOMS só entra
// sozinho com o armazenamento vazio, então uma cidade semente nova nunca
// chegaria a quem já tem `point-kingdoms` salvo. Aqui ela é reposta por
// CIDADE, sem flag de "já rodei": comparando por id e por nome, rodar de novo
// com o resultado anterior não muda nada (idempotente).

// Só cidades semente com `id` participam da reposição — cidades antigas sem id
// (ex: Novolar) continuam só na semente inicial, como antes.
function cidadesSementeDe(sementes) {
  const lista = [];
  for (const reino of sementes || []) {
    for (const cidade of reino?.cities || []) {
      if (cidade?.id) lista.push({ reinoId: reino.id, cidade });
    }
  }
  return lista;
}

export function idsCidadesSemente(sementes) {
  return cidadesSementeDe(sementes).map(({ cidade }) => cidade.id);
}

function nomeNormalizado(nome) {
  return String(nome || "").trim().toLowerCase();
}

// `reinos`: point-kingdoms salvo. `sementes`: reinos semente (formato de
// SEED_KINGDOMS). `removidas`: ids de cidades semente apagadas de propósito.
// Pra cada cidade semente, no reino de mesmo id:
// - já existe com o mesmo id → nada muda;
// - já existe com o mesmo nome (sem diferenciar maiúsculas) → completa só `id`
//   e `link` que faltarem, sem tocar na descrição (pode ter sido editada);
// - está nas removidas → não volta;
// - senão → é adicionada ao fim da lista de cidades do reino.
// Devolve o mesmo array quando nada muda.
export function reporCidadesSemente(reinos, sementes, removidas) {
  if (!Array.isArray(reinos)) return reinos;
  const removidasSet = new Set(Array.isArray(removidas) ? removidas : []);
  const porReino = new Map();
  for (const { reinoId, cidade } of cidadesSementeDe(sementes)) {
    if (!porReino.has(reinoId)) porReino.set(reinoId, []);
    porReino.get(reinoId).push(cidade);
  }

  let mudouAlgum = false;
  const resultado = reinos.map((reino) => {
    const sementesDoReino = porReino.get(reino?.id);
    if (!sementesDoReino) return reino;
    let cidades = Array.isArray(reino.cities) ? reino.cities : [];
    let mudou = false;
    for (const semente of sementesDoReino) {
      if (cidades.some((c) => c?.id === semente.id)) continue;
      const idxNome = cidades.findIndex((c) => nomeNormalizado(c?.name) === nomeNormalizado(semente.name));
      if (idxNome >= 0) {
        const atual = cidades[idxNome];
        if (atual.id && atual.link) continue;
        const completada = { ...atual };
        if (!completada.id) completada.id = semente.id;
        if (!completada.link && semente.link) completada.link = semente.link;
        cidades = cidades.map((c, i) => (i === idxNome ? completada : c));
        mudou = true;
        continue;
      }
      if (removidasSet.has(semente.id)) continue;
      cidades = [...cidades, { ...semente }];
      mudou = true;
    }
    if (!mudou) return reino;
    mudouAlgum = true;
    return { ...reino, cities: cidades };
  });
  return mudouAlgum ? resultado : reinos;
}

// Cidades semente que mudaram de grafia. A chave é o id, que não muda (os
// overrides e as removidas apontam pra ele). `nome` e `resumo` são os antigos.
const GRAFIAS_ANTIGAS = {
  suth_becelgeuse: {
    nome: "Becelgeuse",
    resumo: "Cidade de Suth marcada no mapa (grafia a confirmar: no mapa lê-se Becelgeuse ou Becelkeuse); ainda sem descrição.",
  },
  suth_risel: {
    nome: "Risel",
    resumo: "Cidade de Suth marcada no mapa (grafia a confirmar); ainda sem descrição.",
  },
};

// Troca nome e resumo antigos pelos da semente, em quem já tinha os reinos
// salvos. Só mexe no campo que ainda está igual ao antigo: nome ou resumo
// editado pelo usuário fica como está. Devolve o mesmo array quando nada muda.
export function corrigirNomesCidades(reinos, sementes) {
  if (!Array.isArray(reinos)) return reinos;
  const correcoes = cidadesSementeDe(sementes).filter(({ cidade }) => GRAFIAS_ANTIGAS[cidade.id]);
  let mudouAlgum = false;
  const resultado = reinos.map((reino) => {
    const doReino = correcoes.filter(({ reinoId }) => reinoId === reino?.id);
    if (!doReino.length || !Array.isArray(reino.cities)) return reino;
    let mudou = false;
    const cities = reino.cities.map((atual) => {
      const achada = doReino.find(({ cidade }) =>
        atual?.id === cidade.id ||
        nomeNormalizado(atual?.name) === nomeNormalizado(GRAFIAS_ANTIGAS[cidade.id].nome)
      );
      if (!achada) return atual;
      const { cidade } = achada;
      const antiga = GRAFIAS_ANTIGAS[cidade.id];
      const nova = { ...atual };
      if (nomeNormalizado(atual.name) === nomeNormalizado(antiga.nome)) nova.name = cidade.name;
      if (atual.resumo === antiga.resumo) nova.resumo = cidade.resumo;
      if (nova.name === atual.name && nova.resumo === atual.resumo) return atual;
      mudou = true;
      return nova;
    });
    if (!mudou) return reino;
    mudouAlgum = true;
    return { ...reino, cities };
  });
  return mudouAlgum ? resultado : reinos;
}
