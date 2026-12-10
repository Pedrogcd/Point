import assert from "node:assert/strict";
import { HABILIDADES_DE_LEGADO, MALDICOES_DO_CATALOGO, PAGINA_DO_LEGADO, herancasDoLegado, gruposDoLegado, legadoParaFicha, origemDaFicha, preencherOrigem, TRACOS_DO_LEGADO, ESCOLHAS_DE_PROFICIENCIA, podeEscolherArma, TIPOS_DE_SEGREDO, porAptidaoNaFicha, tirarAptidaoDaFicha } from "./legados.js";
import { LEGADOS, MALDICOES, grauNaPericia, periciasAutomaticas, idiomasAutomaticos, valorDoAtributo, atributoBase, ehAumentoDeAtributo, protecao, protecoesAutomaticas, armasAutomaticas } from "./skyfall.js";
import { sincronizarHabilidades, habilidadesAutomaticas, resumoAutomatico, escolhasDaFicha } from "./progressao.js";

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
t("ids únicos, páginas 65–120, origem LEG/MAL", () => {
  const ids = HABILIDADES_DE_LEGADO.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const h of HABILIDADES_DE_LEGADO) {
    assert.ok(h.pagina >= 65 && h.pagina <= 120, h.id);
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

console.log(`legados.test.js: ${n} ok`);
