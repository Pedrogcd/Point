import assert from "node:assert/strict";
import { HABILIDADES_DE_LEGADO, MALDICOES_DO_CATALOGO, PAGINA_DO_LEGADO, herancasDoLegado, gruposDoLegado, legadoParaFicha, origemDaFicha, preencherOrigem, TRACOS_DO_LEGADO, ESCOLHAS_DE_PROFICIENCIA, podeEscolherArma, TIPOS_DE_SEGREDO, porAptidaoNaFicha, tirarAptidaoDaFicha } from "./legados.js";
import { LEGADOS, MALDICOES, grauNaPericia, periciasAutomaticas, idiomasAutomaticos, valorDoAtributo, atributoBase, ehAumentoDeAtributo, protecao, protecoesAutomaticas, armasAutomaticas } from "./skyfall.js";
import { sincronizarHabilidades, habilidadesAutomaticas, resumoAutomatico, escolhasDaFicha, MAGIAS_DA_HABILIDADE, sincronizarMagiasDeTalentos, quantosDaTrilha, usosDaHabilidade, usosAposDescanso, descansoDaFicha, sincronizarArmasNaturais, usosAposTurno } from "./progressao.js";
import { magiaPorNome, magiasPrincipais } from "./magias.js";
import * as SKY from "./skyfall.js";
import { HABILIDADES_DE_TRILHA } from "./trilhas.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };
let seq = 0;
const novoId = () => `id${++seq}`;

t("todo legado e toda maldição do app têm catálogo e página", () => {
  assert.deepEqual(MALDICOES_DO_CATALOGO, MALDICOES);
  for (const l of LEGADOS) {
    assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.legado === l && h.grupo === "Legado"), l);
    assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.legado === l && h.grupo === "Talento"), l);
    assert.ok(PAGINA_DO_LEGADO[l] >= 65, l);
  }
  for (const m of MALDICOES) {
    assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.legado === m && h.grupo === "Maldição"), m);
    assert.ok(PAGINA_DO_LEGADO[m] >= 112, m);
  }
});
t("ids únicos, páginas 65–120 (ou 416–430, cap. 7), origem LEG/MAL", () => {
  const ids = HABILIDADES_DE_LEGADO.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const h of HABILIDADES_DE_LEGADO) {
    assert.ok((h.pagina >= 65 && h.pagina <= 120) || (h.pagina >= 416 && h.pagina <= 430), h.id);
    assert.equal(h.origem, MALDICOES.includes(h.legado) ? "MAL" : "LEG", h.id);
    for (const m of h.modificacoes) assert.ok(m.id.startsWith(h.id), m.id);
  }
});
t("toda maldição e todo legado têm melancolia ou traço automático", () => {
  for (const l of LEGADOS) assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.legado === l && /^Melancolia/.test(h.nome)), l);
});
t("heranças viram lista e grupos vêm em ordem", () => {
  assert.deepEqual(herancasDoLegado("Kishin"), ["Fênix", "Gárgula", "Hipocampo", "Corvo", "Grifo"]);
  assert.equal(herancasDoLegado("Draco").length, 5);
  assert.equal(gruposDoLegado("Kishin")[0], "Legado");
  assert.equal(gruposDoLegado("Kishin").at(-1), "Talento");
});
t("legadoParaFicha tira campos do catálogo e prefixa o grupo", () => {
  const h = HABILIDADES_DE_LEGADO.find((x) => x.nome === "Cinzas Restauradoras");
  const p = legadoParaFicha(h, novoId);
  assert.equal(p.catalogo, h.id);
  assert.equal(p.grupo, "Kishin · Herança: Fênix");
  assert.ok(!("legado" in p) && !("heranca" in p));
});
t("escolher legado + herança põe traços e herança; trocar herança troca", () => {
  const f = { legado: "Kishin", heranca: "Fênix", habilidades: [] };
  const a = sincronizarHabilidades(f, novoId);
  const nomes = a.map((h) => h.nome);
  assert.ok(nomes.includes("Cinzas Restauradoras"));
  assert.ok(a.every((h) => h.automatica));
  assert.ok(!nomes.includes("Escamas Vermelhas"));
  const b = sincronizarHabilidades({ ...f, heranca: "corvo", habilidades: a }, novoId).map((h) => h.nome);
  assert.ok(!b.includes("Cinzas Restauradoras"));
  assert.ok(HABILIDADES_DE_LEGADO.filter((h) => h.legado === "Kishin" && h.heranca === "Corvo").every((h) => b.includes(h.nome)));
});
t("maldição soma com legado e classe", () => {
  const f = { legado: "Humani", maldicao: "Sombrio", classe: "combatente", nivel: 1, habilidades: [] };
  const auto = habilidadesAutomaticas(f);
  assert.ok(auto.some((x) => x.h.legado === "Sombrio" && x.h.grupo === "Maldição"));
  assert.ok(auto.some((x) => x.h.legado === "Humani"));
  assert.ok(auto.some((x) => x.h.classe === "combatente"));
  assert.ok(resumoAutomatico(f).legado.length > 0);
  assert.ok(!auto.some((x) => x.h.grupo === "Talento"));
});
t("removida não volta; sem legado não põe nada", () => {
  const f = { legado: "Anuro", habilidades: [] };
  const a = sincronizarHabilidades(f, novoId);
  const tirada = a[0];
  const b = sincronizarHabilidades({ ...f, habilidades: a.slice(1), autoRemovidas: [tirada.catalogo] }, novoId);
  assert.equal(b, null);
  assert.equal(habilidadesAutomaticas({ maldicao: "" }).length, 0);
});

t("legado e herança do livro preenchem a folha Origem", () => {
  assert.deepEqual(Object.keys(TRACOS_DO_LEGADO).sort(), [...LEGADOS].sort());
  const o = origemDaFicha({ legado: "Anuro", heranca: "Ranin" });
  assert.equal(o.tipoCriatura, "Humanoide");
  assert.equal(o.tamanho, "Pequeno");
  assert.equal(o.deslocamento, "9 m (6 q)");
  assert.match(o.legadoDetalhe, /^Língua Versátil:/m);
  assert.match(o.herancaDetalhe, /Corpo Ágil/);
  assert.match(o.melancolia, /^O Peso do Coração — /);
  assert.equal(origemDaFicha({ legado: "Gnomo" }).deslocamento, "7,5 m (5 q)");
  assert.match(origemDaFicha({ legado: "Humani", heranca: "Maresia" }).melancolia, /^Como a Maré/);
  assert.equal(origemDaFicha({ legado: "Humani", maldicao: "Retornado" }).tipoCriatura, "Morto-vivo");
  assert.deepEqual(origemDaFicha({ legado: "" }), { tipoCriatura: "", maldicaoDetalhe: "" });
  // 10/12: maldição sem legado também preenche
  const r = origemDaFicha({ maldicao: "Retornado" });
  assert.equal(r.tipoCriatura, "Morto-vivo");
  assert.match(r.maldicaoDetalhe, /Natureza Esquelética/);
  const com = { maldicao: "Retornado", ...r };
  assert.deepEqual(preencherOrigem(com, { ...com, maldicao: "" }), { tipoCriatura: "", maldicaoDetalhe: "" }); // tirar a maldição limpa o que ela pôs
  assert.deepEqual(preencherOrigem({ ...com, tipoCriatura: "Fera" }, { ...com, tipoCriatura: "Fera", maldicao: "" }), { maldicaoDetalhe: "" }); // o escrito à mão fica
  // ficha nova (desloc. "9 m") ganha tudo; texto escrito à mão fica
  const antes = { deslocamento: "9 m", melancolia: "minha" };
  const p = preencherOrigem(antes, { ...antes, legado: "Gnomo" });
  assert.equal(p.deslocamento, "7,5 m (5 q)");
  assert.equal(p.tamanho, "Pequeno");
  assert.equal(p.melancolia, undefined);
  // trocar de legado troca o que veio do anterior
  const g = { legado: "Gnomo", ...origemDaFicha({ legado: "Gnomo" }) };
  const q = preencherOrigem(g, { ...g, legado: "Draco" });
  assert.equal(q.deslocamento, "9 m (6 q)");
  assert.equal(q.tamanho, "Médio");
  assert.match(q.melancolia, /^Sede por Poder/);
});

t("legado dá perícias e idiomas; Herói Avançado soma no atributo até +5", () => {
  const f = sincronizarHabilidades({ legado: "Draco", habilidades: [] }, novoId);
  assert.deepEqual(idiomasAutomaticos({ habilidades: f }), ["dracônico"]);
  const anuro = { legado: "Anuro", pericias: {}, habilidades: sincronizarHabilidades({ legado: "Anuro", habilidades: [] }, novoId) };
  assert.equal(grauNaPericia(anuro, "Preparo Físico"), "prof");
  assert.equal(grauNaPericia({ ...anuro, pericias: { "Preparo Físico": "expert" } }, "Preparo Físico"), "expert");
  assert.equal(grauNaPericia(anuro, "Furtividade"), "");
  const kishin = { habilidades: [{ catalogo: "leg-kishin-conhecimento-arcano-elevado", nome: "Conhecimento Arcano Elevado" }] };
  assert.equal(grauNaPericia(kishin, "Arcanismo"), "expert");
  assert.deepEqual(periciasAutomaticas(kishin).Arcanismo.fontes, ["Conhecimento Arcano Elevado"]);
  const heroi = { nome: "Herói Avançado", efeito: "+1 num atributo à sua escolha (máximo +5).", atributoEscolhido: "for" };
  assert.ok(ehAumentoDeAtributo(heroi));
  const g = { atributos: { for: 4 }, habilidades: [heroi, { ...heroi }] };
  assert.equal(atributoBase(g, "for"), 4);
  assert.equal(valorDoAtributo(g, "for"), 5);
  assert.equal(valorDoAtributo({ atributos: { des: 2 }, habilidades: [{ ...heroi, atributoEscolhido: "des" }] }, "des"), 3);
});

t("proficiências à sua escolha: perícia, Proteção e armas", () => {
  assert.ok(Object.keys(ESCOLHAS_DE_PROFICIENCIA).every((id) => HABILIDADES_DE_LEGADO.some((h) => h.id === id)));
  const f = { nivel: 1, atributos: {}, protecoes: [], habilidades: [
    { nome: "Escamas Brancas", catalogo: "leg-draco-escamas-brancas", escolhas: { pericias: ["Cultura", "Doutrinas"] } },
    { nome: "Conexão com o Ânima", catalogo: "leg-gnomo-conexao-com-o-anima", escolhas: { pericia: ["Natureza"], protecao: ["sab"] } },
    { nome: "Arma d'A Ordem", catalogo: "leg-kishin-arma-d-a-ordem", escolhas: { armas: ["Florete", "Montante"] } },
  ] };
  assert.equal(grauNaPericia(f, "Cultura"), "prof");
  assert.equal(grauNaPericia(f, "Natureza"), "expert");
  assert.deepEqual(Object.keys(protecoesAutomaticas(f)), ["sab"]);
  assert.equal(protecao(f, "sab"), 12);
  assert.deepEqual(armasAutomaticas(f).map((a) => a.nome), ["Florete", "Montante"]);
  const grupoDe = (n) => ({ Florete: "marcial", Montante: "marcial", Chicote: "regional", "Armaduras leves e escudos": "extra" }[n]);
  const p = ESCOLHAS_DE_PROFICIENCIA["leg-kishin-arma-d-a-ordem"][0];
  assert.equal(podeEscolherArma(p, ["Florete"], "Montante", "marcial", grupoDe), true);
  assert.equal(podeEscolherArma(p, ["Florete", "Montante"], "Espada longa", "marcial", grupoDe), false);
  assert.equal(podeEscolherArma(p, ["Florete"], "Chicote", "regional", grupoDe), false);
  assert.equal(podeEscolherArma(p, [], "Armaduras leves e escudos", "extra", grupoDe), true);
  assert.equal(podeEscolherArma(p, ["Chicote"], "Florete", "marcial", grupoDe), false);
  const q = ESCOLHAS_DE_PROFICIENCIA["leg-elfe-treinamento-do-povo-comum"].find((x) => x.tipo === "arma");
  assert.equal(podeEscolherArma(q, [], "Florete", "marcial", grupoDe), false);
});

t("Treinamento do Povo Comum, Segredos Guardados e Estilo Marcial viram escolhas", () => {
  const apt = ESCOLHAS_DE_PROFICIENCIA["leg-elfe-treinamento-do-povo-comum"].find((x) => x.tipo === "aptidao");
  assert.equal(apt.quantos, 2);
  const linhas = porAptidaoNaFicha({ aptidoesLista: [{ nome: "Navegação", grau: "" }] }, "navegação");
  assert.equal(linhas[0].grau, "prof");
  const com = porAptidaoNaFicha({ aptidoesLista: linhas }, "Forja");
  assert.deepEqual([com[1].nome, com[1].grau], ["Forja", "prof"]);
  assert.equal(tirarAptidaoDaFicha({ aptidoesLista: com }, "Forja")[1].nome, "");
  assert.equal(porAptidaoNaFicha({ aptidoesLista: Array(4).fill({ nome: "X", grau: "prof" }) }, "Forja"), null);
  assert.equal(TIPOS_DE_SEGREDO.length, 5);
  const f = { nivel: 1, atributos: {}, protecoes: [], habilidades: [
    { nome: "Segredos Guardados", catalogo: "leg-kishin-segredos-guardados", escolhas: { segredos: [{ tipo: "pericia", valor: "Ocultismo" }, { tipo: "arma", valor: "Chicote" }] } },
  ] };
  assert.equal(grauNaPericia(f, "Ocultismo"), "prof");
  assert.deepEqual(armasAutomaticas(f).map((a) => a.nome), ["Chicote"]);
  f.habilidades[0].escolhas.segredos = [{ tipo: "protecao", valor: "sab" }, { tipo: "magia", valor: "x" }];
  assert.deepEqual(Object.keys(protecoesAutomaticas(f)), ["sab"]);
  const vagas = escolhasDaFicha({ classe: "Especialista", nivel: 1, habilidades: [{ catalogo: "leg-elfe-estilo-marcial" }] });
  const v = vagas.find((x) => x.id === "estilo-marcial");
  assert.ok(v && v.de === "leg-elfe-estilo-marcial" && v.opcoes.length >= 5);
});

// 12/12: magias que talentos ensinam entram sozinhas e saem com o talento.
t("talento que ensina magias põe e tira as magias da ficha", () => {
  for (const [id, lista] of Object.entries(MAGIAS_DA_HABILIDADE)) {
    assert.ok([...HABILIDADES_DE_LEGADO, ...HABILIDADES_DE_TRILHA].some((h) => h.id === id), id);
    for (const [nome] of lista) assert.ok(magiaPorNome(nome), `${id}: ${nome}`);
  }
  let k = 0; const id = () => `x${++k}`;
  const iguana = { id: "t1", catalogo: "leg-humani-mauna-iguana", nome: "Maúna Iguana" };
  const f = { habilidades: [iguana] };
  const l = sincronizarMagiasDeTalentos(f, id);
  assert.deepEqual(l.filter((h) => h.deTalento).map((h) => h.catalogo), ["raio-elemental", "alarme"]);
  assert.match(l.find((h) => h.catalogo === "raio-elemental").de, /Maúna Iguana · elemento terra/);
  assert.equal(sincronizarMagiasDeTalentos({ habilidades: l }, id), null); // estável
  // Alarme de dois talentos entra uma vez só
  const dois = sincronizarMagiasDeTalentos({ habilidades: [iguana, { id: "t2", catalogo: "leg-urodelo-em-guarda-constante", nome: "Em Guarda Constante" }] }, id);
  assert.equal(dois.filter((h) => h.catalogo === "alarme").length, 1);
  // tirar o talento tira as magias; recusada não volta
  assert.deepEqual(sincronizarMagiasDeTalentos({ habilidades: l.filter((h) => h.id !== "t1") }, id), []);
  assert.equal(sincronizarMagiasDeTalentos({ habilidades: [iguana], autoRemovidas: ["alarme", "raio-elemental"] }, id), null);
  // magia posta à mão não duplica
  assert.equal(sincronizarMagiasDeTalentos({ habilidades: [iguana, { id: "m1", catalogo: "alarme" }, { id: "m2", catalogo: "raio-elemental" }] }, id), null);
  // a sincronização de classe/legado não tira as magias de talento
  const g = { legado: "Humani", heranca: "Maresia", habilidades: l };
  const s2 = sincronizarHabilidades(g, id) || l;
  assert.ok(s2.some((h) => h.catalogo === "alarme"));
});

t("magia à escolha do talento: só as que servem, entra e sai com a escolha", () => {
  const { ESCOLHAS_DE_MAGIA, magiaServeNoPedido } = SKY;
  for (const [id, pedidos] of Object.entries(ESCOLHAS_DE_MAGIA)) {
    assert.ok([...HABILIDADES_DE_LEGADO, ...HABILIDADES_DE_TRILHA].some((h) => h.id === id), id);
    for (const p of pedidos) assert.ok(magiasPrincipais().some((m) => magiaServeNoPedido(m, p)), `${id}:${p.id} sem opções`);
  }
  const dem = ESCOLHAS_DE_MAGIA["tri-herdeiro-ancestral-linhagem-demoniaca"][0];
  assert.ok(magiasPrincipais().filter((m) => magiaServeNoPedido(m, dem)).every((m) => m.camada === "Superficial" && /ÁCID|NECRÓTIC|CONTROLE/.test(m.descritores)));
  assert.ok(!magiaServeNoPedido(magiaPorNome("Luz"), ESCOLHAS_DE_MAGIA["tri-pactuado-pacto-arcano"][1]));
  let k = 0; const id = () => `y${++k}`;
  const azuis = { id: "t1", catalogo: "leg-draco-escamas-azuis", nome: "Escamas Azuis", escolhas: { truque: ["luz"] } };
  const l = sincronizarMagiasDeTalentos({ habilidades: [azuis], autoRemovidas: ["luz"] }, id);
  const luz = l.find((h) => h.catalogo === "luz");
  assert.ok(luz && luz.deTalento === "leg-draco-escamas-azuis" && /Escamas Azuis · escolhida/.test(luz.de));
  const sem = sincronizarMagiasDeTalentos({ habilidades: l.map((h) => (h.id === "t1" ? { ...h, escolhas: { truque: [] } } : h)) }, id);
  assert.ok(!sem.some((h) => h.catalogo === "luz"));
});

t("Manifestação Arcana: 2ª superficial só com outro talento de aetherídeo", () => {
  const man = { id: "t1", catalogo: "leg-aetherideo-manifestacao-arcana", nome: "Manifestação Arcana", escolhas: { superficial: ["alarme", "presas"] } };
  const sup = (f) => SKY.pedidosDaHabilidade(f, man).find((p) => p.id === "superficial");
  assert.equal(sup({ habilidades: [man] }).quantos, 1);
  const outro = { id: "t2", catalogo: "leg-aetherideo-protuberancias-cristalizadas", nome: "Protuberâncias Cristalizadas" };
  assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.id === outro.catalogo));
  assert.equal(sup({ habilidades: [man, outro] }).quantos, 2);
  let k = 0; const id = () => `z${++k}`;
  const so1 = sincronizarMagiasDeTalentos({ habilidades: [man] }, id);
  assert.deepEqual(so1.filter((h) => h.deTalento).map((h) => h.catalogo), ["alarme"]);
  const com2 = sincronizarMagiasDeTalentos({ habilidades: [man, outro] }, id);
  assert.deepEqual(com2.filter((h) => h.deTalento).map((h) => h.catalogo), ["alarme", "presas"]);
});

t("vagas que crescem com o nível e com talentos", () => {
  const q = (trilha, g, nivel, cats = []) => quantosDaTrilha({ trilha, nivel, habilidades: cats.map((c) => ({ catalogo: c })) }, g);
  assert.deepEqual([2, 5, 9].map((n) => q("Alquimista", "Fórmula", n)), [2, 3, 4]);
  assert.deepEqual([2, 5, 9].map((n) => q("Alquimista", "Catalisador", n)), [1, 2, 3]);
  assert.equal(q("Cavaleiro Tóptero", "Comando tóptero", 2, ["cls-combate-montado"]), 3);
  assert.equal(q("Guerreiro Koi", "Técnica secreta", 5, ["tri-guerreiro-koi-tecnica-refinada", "tri-guerreiro-koi-tecnica-refinada"]), 5);
  assert.equal(q("Mestre das Armas", "Ativação especial", 2, ["tri-mestre-das-armas-descritivo-ativado"]), 4);
  assert.equal(q("Mestre das Armas", "Ativação especial", 9, ["tri-mestre-das-armas-manobras-adicionais", "tri-mestre-das-armas-descritivo-ativado", "tri-mestre-das-armas-descritivo-ativado"]), 9);
  assert.equal(q("Pactuado", "Invocação de pacto", 7, ["tri-pactuado-pacto-reforcado", "tri-pactuado-invocacao-adicional"]), 5);
  assert.equal(q("Magitécnico", "Protótipo", 2, ["tri-magitecnico-prototipo-adicional"]), 2);
  assert.equal(q("Magitécnico", "Protótipo avançado", 7), 0);
  assert.equal(q("Vendedor Ambulante", "Treco", 2), null);
  const vagas = escolhasDaFicha({ classe: "ocultista", trilha: "Alquimista", nivel: 5, habilidades: [] });
  assert.equal(vagas.find((v) => v.id === "trilha-Fórmula").quantos, 3);
  const art = { id: "a", catalogo: "cls-artimanhas", nome: "Artimanhas", escolhas: { expert: ["Furtividade"] } };
  assert.deepEqual([1, 5, 9].map((n) => SKY.pedidosDaHabilidade({ nivel: n, habilidades: [art] }, art)[0].quantos), [2, 3, 4]);
  assert.equal(SKY.periciasAutomaticas({ nivel: 1, habilidades: [art] }).Furtividade.grau, "expert");
});

t("12/12: usos por descanso — Recarga Elemental cresce com o bônus e volta no descanso", () => {
  const rec = { id: "h1", catalogo: "tri-elementalista-recarga-elemental", nome: "Recarga Elemental" };
  const conv = { id: "h2", catalogo: "cls-convergencia-estelar", nome: "Convergência Estelar" };
  const olhar = { id: "h3", catalogo: "leg-gorgon-olhar-petrificante", nome: "Olhar Petrificante" };
  const koi = { id: "h4", catalogo: "tri-guerreiro-koi-invocacao-carpal", nome: "Invocação Carpal" };
  const f = (nivel, usosGastos = {}) => ({ nivel, habilidades: [rec, conv, olhar, koi], usosGastos });
  assert.equal(usosDaHabilidade(f(1), rec).max, 1);
  assert.equal(usosDaHabilidade(f(5), rec).max, 2);
  assert.equal(usosDaHabilidade(f(9), rec).max, 3);
  assert.equal(usosDaHabilidade(f(6), conv).max, 1);
  assert.equal(usosDaHabilidade(f(7), conv).max, 2);
  assert.equal(usosDaHabilidade(f(11), conv).max, 3);
  assert.equal(usosDaHabilidade(f(5, { h1: 2 }), rec).restantes, 0);
  assert.equal(usosDaHabilidade(f(1), { id: "x", catalogo: "cls-pinaculo-defensivo" }), null);
  const gastos = { h1: 1, h2: 1, h3: 1, h4: 1 };
  assert.deepEqual(usosAposDescanso(f(5, gastos), "cena"), { h1: 1, h2: 1, h3: 1 });
  assert.deepEqual(usosAposDescanso(f(5, gastos), "descanso"), { h3: 1 });
  assert.deepEqual(usosAposDescanso(f(5, gastos), "longo"), {});
});

t("12/12: Melancolia 1/cena dá catarse; Cena de descanso enche os PE", () => {
  const mel = { id: "m1", catalogo: "leg-anuro-melancolia-o-peso-do-coracao", nome: "Melancolia" };
  const f = { nivel: 3, pe: 1, habilidades: [mel], usosGastos: { m1: 1 } };
  const u = usosDaHabilidade(f, mel);
  assert.equal(u.max, 1); assert.equal(u.recarga, "cena"); assert.equal(u.catarse, 1); assert.equal(u.restantes, 0);
  assert.deepEqual(descansoDaFicha(f, "cena"), { usosGastos: {} });
  assert.deepEqual(descansoDaFicha(f, "descanso"), { usosGastos: {}, pe: 9 });
  assert.equal(descansoDaFicha(f, "longo").pe, 9);
});
t("12/12: 5 legados de universos alternativos e a herança Corte do Crepúsculo", () => {
  for (const l of ["Herculen", "Petalin", "Jotun", "Naga", "Querub"]) {
    assert.ok(LEGADOS.includes(l), l);
    assert.ok(TRACOS_DO_LEGADO[l], l);
    assert.ok(PAGINA_DO_LEGADO[l] >= 416, l);
    assert.equal(herancasDoLegado(l).length, 2, l);
    assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.legado === l && h.nome.startsWith("Melancolia: ")), l);
    assert.ok(HABILIDADES_DE_LEGADO.some((h) => h.legado === l && h.grupo === "Talento"), l);
  }
  assert.ok(herancasDoLegado("Elfe").includes("Corte do Crepúsculo"));
  const ids = HABILIDADES_DE_LEGADO.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
  const o = origemDaFicha({ legado: "Naga", heranca: "Altiva" });
  assert.match(o.melancolia, /^O Velho e o Novo/);
  assert.match(o.herancaDetalhe, /Filho da Lua/);
  assert.equal(grauNaPericia({ habilidades: [{ catalogo: "leg-querub-apaziguador" }] }, "Diplomacia"), "prof");
  assert.equal(usosDaHabilidade({ habilidades: [] }, { id: "x", catalogo: "leg-naga-melancolia-o-velho-e-o-novo" }).recarga, "cena");
});
t("12/12: armas naturais dos legados viram ataque e seguem o tipo escolhido", () => {
  const chifre = { id: "h1", catalogo: "leg-herculen-chifres-metalicos", nome: "Chifres Metálicos" };
  const dentes = { id: "h2", catalogo: "leg-gnomo-dentes-afiados", nome: "Dentes Afiados" };
  const a1 = sincronizarArmasNaturais({ habilidades: [chifre, dentes], ataques: [{ id: "x", nome: "Espada" }] }, novoId);
  assert.equal(a1.length, 3);
  const c = a1.find((a) => a.natural === "h1");
  assert.equal(c.dano, "1d8"); assert.equal(c.tipoDano, "Contundente"); assert.equal(c.nome, "Chifres Metálicos");
  assert.equal(a1.find((a) => a.natural === "h2").tipoDano, "Perfurante");
  assert.equal(sincronizarArmasNaturais({ habilidades: [chifre, dentes], ataques: a1 }, novoId), null);
  const a2 = sincronizarArmasNaturais({ habilidades: [{ ...chifre, tipoNatural: "Cortante" }], ataques: a1 }, novoId);
  assert.deepEqual(a2.map((a) => [a.nome, a.tipoDano || ""]), [["Espada", ""], ["Chifres Metálicos", "Cortante"]]);
  const osso = sincronizarArmasNaturais({ habilidades: [{ id: "h3", catalogo: "leg-jotun-armas-osseas" }], ataques: [] }, novoId)[0];
  assert.equal(osso.dano, "1d10"); assert.match(osso.descritores, /PESADA/);
});
t("12/12: Grande como um Bloco (+5 volume, +1,5 m corpo a corpo) e Muitos Músculos (dado +1 categoria)", () => {
  assert.equal(SKY.subirCategoria("1d8"), "1d10");
  assert.equal(SKY.subirCategoria("1d12+2"), "2d6+2");
  assert.equal(SKY.subirCategoria("d4"), "1d6");
  assert.equal(SKY.subirCategoria("2d12"), "2d12");
  const bloco = { id: "b", catalogo: "leg-jotun-grande-como-um-bloco", nome: "Grande como um Bloco" };
  const musc = { id: "m", catalogo: "leg-jotun-muitos-musculos", nome: "Muitos Músculos" };
  const f = { habilidades: [bloco, musc], atributos: { for: 2 } };
  const espada = { nome: "Espada", dano: "1d8", alcance: "1,5 m", atributo: "for", arma: true };
  assert.equal(SKY.expressaoDoDano(f, espada), "1d10+2");
  assert.equal(SKY.partesDoDano(f, espada)[0].rotulo, "arma (Muitos Músculos)");
  assert.equal(SKY.expressaoDoDano(f, { ...espada, arma: false }), "1d8+2");
  assert.equal(SKY.alcanceDoAtaque(f, espada).texto, "3 m (2 q)");
  assert.equal(SKY.alcanceDoAtaque(f, { ...espada, alcance: "18 m" }), null);
  assert.equal(SKY.alcanceDoAtaque({ habilidades: [] }, espada), null);
});
t("12/12: Combate Hiperdanoso sobe o dado e soma com Muitos Músculos", () => {
  const hip = { id: "c", catalogo: "cls-combate-hiperdanoso", nome: "Combate Hiperdanoso" };
  const musc = { id: "m", catalogo: "leg-jotun-muitos-musculos", nome: "Muitos Músculos" };
  const espada = { nome: "Espada", dano: "1d8", alcance: "1,5 m", atributo: "for", arma: true };
  assert.equal(SKY.expressaoDoDano({ habilidades: [hip] }, espada), "1d10");
  assert.equal(SKY.expressaoDoDano({ habilidades: [hip, musc] }, espada), "1d12");
  assert.equal(SKY.partesDoDano({ habilidades: [musc, hip] }, espada)[0].rotulo, "arma (Muitos Músculos, Combate Hiperdanoso)");
});
t("12/12: Imparável sobe o dado só do ataque desarmado", () => {
  assert.ok(HABILIDADES_DE_TRILHA.some((h) => h.id === "tri-pugilista-imparavel"));
  const imp = { id: "i", catalogo: "tri-pugilista-imparavel", nome: "Imparável" };
  const soco = { nome: "Ataque desarmado", dano: "1d6", alcance: "1,5 m", atributo: "for", arma: true };
  assert.equal(SKY.expressaoDoDano({ habilidades: [imp] }, soco), "1d8");
  assert.equal(SKY.expressaoDoDano({ habilidades: [imp] }, { ...soco, nome: "Espada" }), "1d6");
  assert.equal(SKY.expressaoDoDano({ habilidades: [imp] }, { ...soco, nome: "Soco", descritores: "ARMA, DESARMADO" }), "1d8");
  assert.equal(SKY.expressaoDoDano({ habilidades: [imp, { id: "c", catalogo: "cls-combate-hiperdanoso", nome: "Combate Hiperdanoso" }] }, soco), "1d10");
});
t("13/12: Combate Desarmado e Punhos de Ferro criam o Ataque desarmado (1d6; 1d8 com os dois)", () => {
  const cd = { id: "a", catalogo: "cls-combate-desarmado", nome: "Combate Desarmado" };
  const pf = { id: "b", catalogo: "tri-pugilista-punhos-de-ferro", nome: "Punhos de Ferro" };
  const l1 = sincronizarArmasNaturais({ habilidades: [cd], ataques: [] }, novoId);
  assert.equal(l1.length, 1);
  assert.deepEqual([l1[0].nome, l1[0].dano, l1[0].tipoDano, l1[0].proficiente, l1[0].descritores], ["Ataque desarmado", "1d6", "Contundente", true, "ARMA, CONTUNDENTE, LEVE"]);
  assert.equal(sincronizarArmasNaturais({ habilidades: [cd], ataques: l1 }, novoId), null);
  const l2 = sincronizarArmasNaturais({ habilidades: [cd, pf], ataques: l1 }, novoId);
  assert.equal(l2.length, 1); assert.equal(l2[0].dano, "1d8"); assert.equal(l2[0].id, l1[0].id);
  assert.deepEqual(sincronizarArmasNaturais({ habilidades: [], ataques: l2 }, novoId), []);
  // Adota o desarmado do compêndio (1d3) em vez de duplicar.
  const l3 = sincronizarArmasNaturais({ habilidades: [pf], ataques: [{ id: "z", nome: "Ataque desarmado", dano: "1d3", atributo: "des" }] }, novoId);
  assert.deepEqual(l3.map((a) => [a.id, a.dano, a.atributo, a.natural]), [["z", "1d6", "des", "desarmado"]]);
  const l4 = sincronizarArmasNaturais({ habilidades: [], ataques: l3 }, novoId);
  assert.deepEqual(l4.map((a) => [a.id, a.dano, a.natural, a.original]), [["z", "1d3", undefined, undefined]]);
});
t("13/12: Rápido como um Raio — usos por rodada = bônus de prof., +1 PE por uso, zera no fim do turno", () => {
  const r = { id: "r", catalogo: "tri-pugilista-rapido-como-um-raio", nome: "Rápido como um Raio" };
  const outro = { id: "o", catalogo: "leg-tora-teimosia", nome: "Teimosia" };
  const f = (nivel, usosGastos = {}) => ({ nivel, habilidades: [r, outro], usosGastos });
  assert.equal(usosDaHabilidade(f(1), r).max, 2);
  assert.equal(usosDaHabilidade(f(9), r).max, 4);
  assert.equal(usosDaHabilidade(f(1), r).custoExtra, 0);
  assert.equal(usosDaHabilidade(f(1, { r: 1 }), r).custoExtra, 1);
  assert.equal(usosDaHabilidade(f(1, { r: 1 }), r).rotulo, "por rodada");
  assert.deepEqual(usosAposTurno(f(1, { r: 2, o: 1 })), { o: 1 });
  assert.equal(usosAposTurno(f(1, { o: 1 })), null);
  assert.deepEqual(usosAposDescanso(f(1, { r: 1, o: 1 }), "cena"), { o: 1 });
});
t("13/12: Velocidade de Enoch dobra o deslocamento e dá +2 nas Proteções físicas quando ligada", () => {
  const f = { deslocamento: "9 m", habilidades: [{ id: "x", catalogo: "leg-elfe-graca-titanica", nome: "Graça Titânica" }], situacoes: [] };
  assert.equal(SKY.deslocamentoTotal(f).total, 10.5);
  const on = { ...f, situacoes: ["magia:velocidade-de-enoch"] };
  assert.equal(SKY.deslocamentoTotal(on).total, 21);
  assert.equal(SKY.bonusDeProtecao(on, "des") - SKY.bonusDeProtecao(f, "des"), 2);
  assert.equal(SKY.bonusDeProtecao(on, "int"), SKY.bonusDeProtecao(f, "int"));
});
t("13/12: habilidades uma vez por rodada/turno têm contador por rodada", () => {
  for (const id of ["cls-tente-de-novo", "cls-magia-ligeira", "cls-ataque-especializado", "leg-querub-canto-angelical", "detonacao-ruidosa"]) {
    const u = usosDaHabilidade({ habilidades: [] }, { id: "h", catalogo: id });
    assert.deepEqual([u.max, u.recarga], [1, "rodada"], id);
  }
  assert.deepEqual(usosAposTurno({ habilidades: [{ id: "h", catalogo: "cls-tente-de-novo" }], usosGastos: { h: 1 } }), {});
});
t("13/12: outras magias em você (Elo, Escudo Arcano, Pele-casca, Arma Elemental, Atoleiro, Pó Ruidoso)", () => {
  const base = { atributos: { des: 0, sab: 0 }, habilidades: [], situacoes: [] };
  const com = (id) => ({ ...base, situacoes: [`magia:${id}`] });
  assert.equal(SKY.protecao(com("elo-do-destino-de-taliyesin"), "sab") - SKY.protecao(base, "sab"), 1);
  assert.equal(SKY.protecao(com("escudo-arcano"), "des") - SKY.protecao(base, "des"), 2);
  assert.equal(SKY.protecao(com("pele-casca"), "des"), 16);
  assert.equal(SKY.protecao(com("pele-casca"), "sab"), 10);
  const espada = { nome: "Espada", dano: "1d8", arma: true, atributo: "for" };
  assert.ok(SKY.extrasDoAtaque(com("arma-elemental"), { arma: true, atk: espada }).some((x) => x.dados === "1d4"));
  assert.ok(SKY.extrasDoAtaque(com("atoleiro-magico-de-dom-guilherme"), { arma: false, atk: { ...espada, arma: false } }).some((x) => x.dados === "2d6"));
  const adaga = { ...espada, nome: "Adaga", descritores: "Perfurante, Arremessável, Leve" };
  assert.ok(SKY.extrasDoAtaque(com("po-ruidoso-catalisado"), { arma: true, atk: adaga }).some((x) => x.dados === "2d6"));
  assert.ok(!SKY.extrasDoAtaque(com("po-ruidoso-catalisado"), { arma: true, atk: espada }).some((x) => x.dados === "2d6"));
});
console.log(`legados.test.js: ${n} ok`);

