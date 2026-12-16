import assert from "node:assert/strict";
import { EFEITOS, EFEITOS_RECEBIDOS, efeitosDaFicha, alternarSituacao, quemDa, expirarEfeitos, fimDaCena, umaArmaNumaMao } from "./efeitos.js";
import { HABILIDADES_DE_LEGADO } from "./legados.js";
import { HABILIDADES_DE_TRILHA } from "./trilhas.js";
import { HABILIDADES_DE_CLASSE } from "./habilidades.js";
import { HABILIDADES_DE_BENCAO } from "./bencaos.js";
import { MAGIAS } from "./magias.js";
import { rolarExpressao } from "../mesa.js";
import { detalheDaRolagem, textoDoDetalhe, partesDoAcerto, partesDoTeste } from "./skyfall.js";
import { protecao, pvCalculado, reducaoTotal, deslocamentoTotal, iniciativaDaFicha, extrasDoAtaque, bonusDeAtaque, fontesDeAcerto, partesDoDano, rolagemComMods, periciasAutomaticas, expressaoDoTeste, expressaoDoDano, tipoDoDano } from "./skyfall.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };
const CATALOGO = [...HABILIDADES_DE_LEGADO, ...HABILIDADES_DE_TRILHA, ...HABILIDADES_DE_CLASSE, ...HABILIDADES_DE_BENCAO, ...MAGIAS];
const com = (...ids) => ids.map((id) => ({ id: `h-${id}`, catalogo: id, nome: CATALOGO.find((h) => h.id === id).nome }));

t("todo efeito aponta para um item do catálogo com o mesmo nome", () => {
  const ids = EFEITOS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of EFEITOS) {
    if (e.recebido) { assert.ok(CATALOGO.some((x) => x.id === e.recebido), e.id); continue; }
    const h = CATALOGO.find((x) => x.id === (e.de || e.id));
    assert.ok(h, e.id);
    if (!e.de) assert.equal(h.nome, e.nomeDe || e.nome, e.id);
    else if (e.nomeDe) assert.equal(h.nome, e.nomeDe, e.id);
    for (const k of ["depende", "escolha"]) if (e[k]) assert.ok(EFEITOS.some((x) => x.id === e[k]), `${e.id} ${k}`);
  }
});
t("fixos valem sozinhos; situacionais só ligados", () => {
  const f = { habilidades: com("leg-gnomo-couraca", "ben-a-terra-o-imovel-e-eterno"), reducaoDano: 2 };
  assert.equal(reducaoTotal(f), 3);
  assert.equal(reducaoTotal({ ...f, situacoes: alternarSituacao(f, "ben-a-terra-o-imovel-e-eterno") }), 4);
  assert.deepEqual(alternarSituacao({ situacoes: ["x"] }, "x"), []);
});
t("vale também para habilidade criada à mão com o mesmo nome", () => {
  assert.equal(efeitosDaFicha({ habilidades: [{ id: "a", nome: "corredor" }] }).length, 1);
});
t("PV de Resiliência da Mãe Terra e Resistir à Praga", () => {
  const f = { classe: "combatente", nivel: 4, atributos: {} };
  assert.equal(pvCalculado({ ...f, habilidades: com("leg-tora-resiliencia-da-mae-terra") }) - pvCalculado(f), 7);
  assert.equal(pvCalculado({ ...f, habilidades: com("leg-aetherideo-resistir-a-praga") }) - pvCalculado(f), 7);
});
t("Proteções físicas e mentais", () => {
  const f = { atributos: {}, habilidades: com("leg-elfe-pele-de-casca", "cls-mente-tranquila") };
  assert.equal(protecao(f, "des"), 11);
  assert.equal(protecao(f, "sab"), 11);
  const g = { atributos: {}, habilidades: com("leg-gorgon-forca-dos-cardumes"), situacoes: ["leg-gorgon-forca-dos-cardumes"] };
  assert.equal(protecao(g, "des"), 11);
  assert.equal(protecao(g, "for"), 10);
  assert.equal(bonusDeAtaque(g, { atributo: "for", proficiente: false }), 2);
});
t("deslocamento soma metros e mostra quadrados", () => {
  const f = { deslocamento: "9 m", habilidades: com("leg-gnomo-corredor", "leg-walshie-intrepido") };
  assert.deepEqual([deslocamentoTotal(f).total, deslocamentoTotal(f).texto], [13.5, "13,5 m (9 q)"]);
  assert.equal(deslocamentoTotal({ deslocamento: "9 m" }).bonus, 0);
});
t("iniciativa: +1d6 e troca para SAB", () => {
  const i = iniciativaDaFicha({ atributos: { sab: 3, des: 1 }, iniciativaOutro: 1, habilidades: com("ben-o-monitor-permanecer-vigilante", "leg-walshie-guarda-do-rebanho") });
  assert.deepEqual([i.atributo, i.valor, i.dados], ["sab", 4, ["1d6"]]);
  assert.equal(iniciativaDaFicha({ atributos: { des: 2 } }).atributo, "des");
});
t("dano: fixos em arma, situacionais só ligados", () => {
  const f = { habilidades: com("tri-necromante-energia-negativa", "ben-a-mare-forca-equivalente", "leg-gnomo-ataque-feroz") };
  assert.deepEqual(extrasDoAtaque(f, { arma: true }).map((x) => x.dados), ["2"]);
  assert.deepEqual(extrasDoAtaque(f, { arma: false }), []);
  const lig = { ...f, situacoes: ["ben-a-mare-forca-equivalente", "leg-gnomo-ataque-feroz"] };
  assert.deepEqual(extrasDoAtaque(lig, { arma: true }).map((x) => x.dados), ["2", "2", "1d6"]);
  assert.deepEqual(extrasDoAtaque(lig, { arma: false }).map((x) => x.dados), ["2"]);
});

t("Estado de Fluidez: CAR nos ataques com arma, técnicas juntas, opções pagas", () => {
  const base = { atributos: { for: 1, car: 3 }, habilidades: com("tri-guerreiro-koi-estado-de-fluidez", "tri-guerreiro-koi-escamas-grossas-de-carpa", "tri-guerreiro-koi-velocidade-carpal", "tri-guerreiro-koi-guarda-koi-de-honra"), deslocamento: "9 m" };
  const arma = { atributo: "for", arma: true, dano: "1d8" };
  assert.equal(bonusDeAtaque(base, arma), 1);
  const ef = efeitosDaFicha(base);
  assert.ok(!ef.find((e) => e.nome === "Escamas Grossas de Carpa").botao);
  assert.ok(!ef.find((e) => e.nome === "Guarda Koi de Honra").botao);
  const on = { ...base, situacoes: ["tri-guerreiro-koi-estado-de-fluidez"] };
  assert.equal(bonusDeAtaque(on, arma), 3);
  assert.equal(expressaoDoDano(on, arma), "1d8+3");
  assert.equal(bonusDeAtaque(on, { atributo: "for" }), 1);
  assert.equal(protecao(on, "con"), 12);
  assert.equal(deslocamentoTotal(on).total, 12);
  assert.ok(efeitosDaFicha(on).find((e) => e.nome === "Guarda Koi de Honra").botao);
  const guarda = { ...on, situacoes: alternarSituacao(on, "tri-guerreiro-koi-guarda-koi-de-honra") };
  assert.equal(reducaoTotal(guarda), 2);
  assert.deepEqual(alternarSituacao(guarda, "tri-guerreiro-koi-estado-de-fluidez"), []);
  // sem a Fluidez na ficha, a técnica ganha botão próprio
  assert.ok(efeitosDaFicha({ habilidades: com("tri-guerreiro-koi-escamas-grossas-de-carpa") })[0].botao);
});
t("Forma Híbrida: características só com a forma ligada", () => {
  const f = { atributos: {}, deslocamento: "9 m", habilidades: com("tri-protetor-dos-ermos-forma-hibrida", "tri-protetor-dos-ermos-conexao-intrinseca"),
    situacoes: ["tri-protetor-dos-ermos-forma-hibrida:ataque", "tri-protetor-dos-ermos-forma-hibrida:deslocamento", "tri-protetor-dos-ermos-conexao-intrinseca"] };
  assert.equal(bonusDeAtaque(f, { atributo: "for" }), 0);
  const on = { ...f, situacoes: [...f.situacoes, "tri-protetor-dos-ermos-forma-hibrida"] };
  assert.equal(bonusDeAtaque(on, { atributo: "for" }), 2);
  assert.equal(deslocamentoTotal(on).total, 12);
  assert.equal(reducaoTotal(on), 2);
  assert.equal(efeitosDaFicha(on).find((e) => e.id.endsWith(":pv")).pvTemp, 10);
  assert.ok(!efeitosDaFicha({ habilidades: com("tri-protetor-dos-ermos-forma-hibrida") }).some((e) => e.nome.startsWith("Conexão")));
});
t("Dispositivo de Proteção: uma opção por vez", () => {
  const f = { atributos: {}, habilidades: com("tri-magitecnico-dispositivo-de-protecao-avancado") };
  const a = { ...f, situacoes: alternarSituacao(f, "tri-magitecnico-dispositivo-de-protecao-avancado:reducao") };
  assert.equal(reducaoTotal(a), 1);
  const b = { ...a, situacoes: alternarSituacao(a, "tri-magitecnico-dispositivo-de-protecao-avancado:protecoes") };
  assert.deepEqual(b.situacoes, ["tri-magitecnico-dispositivo-de-protecao-avancado:protecoes"]);
  assert.equal(reducaoTotal(b), 0);
  assert.equal(protecao(b, "des"), 11);
  assert.equal(protecao(b, "int"), 10);
});
t("Linhagem Dracônica: atributo-chave nos PV; empoderado, +1 em todas as Proteções", () => {
  const f = { classe: "ocultista", nivel: 5, atributos: { sab: 3, int: 0 }, atributoConjuracao: "sab" };
  const l = { ...f, habilidades: com("tri-herdeiro-ancestral-linhagem-draconica", "tri-herdeiro-ancestral-empoderamento-ancestral", "tri-herdeiro-ancestral-poder-desperto") };
  assert.equal(pvCalculado(l) - pvCalculado(f), 3);
  assert.equal(protecao(l, "for"), 10);
  const emp = { ...l, situacoes: ["tri-herdeiro-ancestral-empoderamento-ancestral"] };
  assert.equal(protecao(emp, "for"), 11);
  assert.equal(protecao(emp, "int"), 14);
  assert.equal(expressaoDoTeste(emp, { atributo: "for" }), "1d20+3");
  assert.equal(bonusDeAtaque(emp, { atributo: "des" }), 3);
  assert.deepEqual(extrasDoAtaque(emp, {}).map((x) => x.dados), ["2d6"]);
  assert.deepEqual(extrasDoAtaque(l, {}), []);
});

t("Linhagem Demoníaca empoderada: atributo-chave no dano ácido, necrótico ou de controle", () => {
  const f = { atributos: { car: 3 }, atributoConjuracao: "car", habilidades: com("tri-herdeiro-ancestral-linhagem-demoniaca", "tri-herdeiro-ancestral-empoderamento-ancestral") };
  const acido = { tipoDano: "Ácido", dano: "1d8" };
  assert.deepEqual(extrasDoAtaque(f, { atk: acido }), []);
  const emp = { ...f, situacoes: ["tri-herdeiro-ancestral-empoderamento-ancestral"] };
  assert.deepEqual(extrasDoAtaque(emp, { atk: acido }).map((x) => x.dados), ["3"]);
  assert.deepEqual(extrasDoAtaque(emp, { atk: { dano: "1d6", descritores: "SUPERFICIAL, CONTROLE, MÁGICO" } }).map((x) => x.dados), ["3"]);
  assert.deepEqual(extrasDoAtaque(emp, { atk: { tipoDano: "Ígneo", dano: "1d6" } }), []);
});
t("Linhagem Celeste: opção do Empoderamento muda o dano para RADIANTE", () => {
  const f = { atributos: {}, habilidades: com("tri-herdeiro-ancestral-linhagem-celeste", "tri-herdeiro-ancestral-empoderamento-ancestral") };
  const atk = { tipoDano: "Cortante" };
  assert.equal(tipoDoDano(f, atk), "Cortante");
  assert.ok(!efeitosDaFicha(f).find((e) => e.id === "tri-herdeiro-ancestral-linhagem-celeste").botao);
  const emp = { ...f, situacoes: ["tri-herdeiro-ancestral-empoderamento-ancestral"] };
  assert.ok(efeitosDaFicha(emp).find((e) => e.id === "tri-herdeiro-ancestral-linhagem-celeste").botao);
  assert.equal(tipoDoDano({ ...emp, situacoes: [...emp.situacoes, "tri-herdeiro-ancestral-linhagem-celeste"] }, atk), "Radiante");
});
t("Comando recebido: bônus do comandante na redução ou nos ataques do alvo", () => {
  const cmd = { id: "c", nome: "Cmd", nivel: 5, habilidades: com("tri-comandante-aliados-protegidos") };
  const [prot, acerto] = EFEITOS_RECEBIDOS;
  assert.deepEqual(quemDa(prot, [cmd]).map((x) => x.id), ["c"]);
  assert.deepEqual(quemDa(acerto, [cmd]), []);
  const alvo = { atributos: {}, nivel: 1, reducaoDano: 1, habilidades: [] };
  assert.equal(reducaoTotal(alvo), 1);
  assert.equal(efeitosDaFicha(alvo).length, 0);
  const ligado = { ...alvo, situacoes: [prot.id], comandoBonus: 3 };
  assert.equal(reducaoTotal(ligado), 4);
  assert.equal(bonusDeAtaque({ ...ligado, situacoes: [acerto.id] }, { atributo: "for" }), 3);
});

t("troca de turno desliga os efeitos curtos na hora certa", () => {
  const EMP = "tri-herdeiro-ancestral-empoderamento-ancestral", CEL = "tri-herdeiro-ancestral-linhagem-celeste", IMOVEL = "ben-a-terra-o-imovel-e-eterno";
  const FEROZ = "leg-gnomo-ataque-feroz", FLUIDEZ = "tri-guerreiro-koi-estado-de-fluidez", PROT = "comando-recebido:protecao";
  const f = { id: "a", situacoes: [EMP, CEL, IMOVEL, FEROZ, FLUIDEZ, PROT], comandoDe: "cmd" };
  // fim do meu turno: só o que dura "neste turno"
  assert.deepEqual(expirarEfeitos(f, { sai: "a", entra: "b" }), [EMP, CEL, IMOVEL, FLUIDEZ, PROT]);
  // começo do meu turno: Empoderamento (com a Celeste) e O Imóvel é Eterno
  assert.deepEqual(expirarEfeitos(f, { sai: "z", entra: "a" }), [FEROZ, FLUIDEZ, PROT]);
  // começo do turno do comandante: o Comando recebido
  assert.deepEqual(expirarEfeitos(f, { sai: "a", entra: "cmd" }), [EMP, CEL, IMOVEL, FLUIDEZ]);
  // turno de outro qualquer: nada muda
  assert.equal(expirarEfeitos(f, { sai: "x", entra: "y" }), null);
  // sem comandante guardado, o Comando acaba no começo do próprio turno
  assert.deepEqual(expirarEfeitos({ id: "a", situacoes: [PROT] }, { entra: "a" }), []);
  // botão "Próximo turno" da ficha (sai e entra a própria): sobra o que dura a cena
  assert.deepEqual(expirarEfeitos(f, { sai: "a", entra: "a" }), [FLUIDEZ, PROT]);
  assert.equal(expirarEfeitos({ id: "a" }, { entra: "a" }), null);
});

t("fim do combate desliga os efeitos de cena, de turno e as posturas de luta, não o equipamento", () => {
  const FL = "tri-guerreiro-koi-estado-de-fluidez", GK = "tri-guerreiro-koi-guarda-koi-de-honra", FH = "tri-protetor-dos-ermos-forma-hibrida";
  const f = { situacoes: [FL, GK, FH, "tri-protetor-dos-ermos-forma-hibrida:ataque", "ben-a-mare-forca-equivalente", "tri-magitecnico-dispositivo-de-protecao-avancado:reducao",
    "ben-a-terra-o-imovel-e-eterno", "comando-recebido:protecao", "cls-trajado", "cls-combate-com-uma-arma", "cls-pinaculo-defensivo", "cls-direto-no-peito", "cls-armadurado-da-cabeca-aos-pes"] };
  const r = fimDaCena(f);
  assert.deepEqual(r.situacoes, ["cls-trajado", "cls-armadurado-da-cabeca-aos-pes"]);
  assert.ok(r.nomes.includes("Combate com uma Arma") && r.nomes.includes("Pináculo Defensivo") && r.nomes.includes("Direto no Peito"));
  assert.ok(r.nomes.includes("Estado de Fluidez") && r.nomes.includes("Guarda Koi de Honra") && r.nomes.includes("Força Equivalente"));
  assert.equal(fimDaCena({ situacoes: ["cls-trajado"] }), null);
  assert.equal(fimDaCena({}), null);
});

// 11/12: bônus que dependem do ATAQUE.
t("Combate com Arma a Distância: +2 só em ARREMESSÁVEIS e DISPARÁVEIS", () => {
  const base = { nivel: 1, atributos: { des: 2, for: 1 } };
  const besta = { nome: "Besta leve", atributo: "des", proficiente: true, dano: "1d8", descritores: "DISPARÁVEL, PERFURANTE", arma: true };
  const espada = { nome: "Espada", atributo: "for", proficiente: true, dano: "1d8", descritores: "CORTANTE", arma: true };
  const f = { ...base, habilidades: com("cls-combate-com-arma-a-distancia") };
  assert.equal(bonusDeAtaque(f, besta) - bonusDeAtaque(base, besta), 2);
  assert.equal(bonusDeAtaque(f, espada), bonusDeAtaque(base, espada));
  assert.equal(bonusDeAtaque(f, { ...besta, descritores: "Arremessavel" }) - bonusDeAtaque(base, besta), 2);
  assert.deepEqual(fontesDeAcerto(f, besta), [{ nome: "Combate com Arma a Distância", valor: 2 }]);
});
t("Mestre Proficiente: +2 só nos ATAQUES com arma", () => {
  const base = { nivel: 1, atributos: { for: 1 } };
  const f = { ...base, habilidades: com("tri-mestre-das-armas-mestre-proficiente") };
  const atk = { nome: "Espada", atributo: "for", dano: "1d8" };
  assert.equal(bonusDeAtaque(f, { ...atk, arma: true }) - bonusDeAtaque(base, atk), 2);
  assert.equal(bonusDeAtaque(f, atk), bonusDeAtaque(base, atk));
});
t("Especialização em Arma: +2 só nos ataques com a arma escolhida em cada cópia", () => {
  const besta = { nome: "Besta leve", atributo: "des", dano: "1d8", arma: true };
  const espada = { nome: "Espada longa", atributo: "for", dano: "1d8", arma: true };
  const h = com("cls-especializacao-em-arma")[0];
  assert.equal(bonusDeAtaque({ nivel: 1, atributos: {}, habilidades: [h] }, besta), 0);
  const f = { nivel: 1, atributos: {}, habilidades: [{ ...h, armaEscolhida: "besta leve" }, { ...h, id: "h2", armaEscolhida: "Espada longa" }] };
  assert.equal(bonusDeAtaque(f, besta), 2);
  assert.equal(bonusDeAtaque(f, espada), 2);
  assert.equal(bonusDeAtaque(f, { ...besta, nome: "Arco curto" }), 0);
  assert.deepEqual(fontesDeAcerto(f, besta), [{ nome: "Especialização em Arma (besta leve)", valor: 2 }]);
});
t("Pew Pew só com a situação ligada", () => {
  const atk = { nome: "Adaga", atributo: "des", dano: "1d4", descritores: "ARREMESSÁVEL", arma: true };
  const f = { nivel: 1, atributos: {}, habilidades: com("cls-pew-pew") };
  assert.equal(extrasDoAtaque(f, { arma: true, atk }).length, 0);
  const g = { ...f, situacoes: ["cls-pew-pew"] };
  assert.ok(extrasDoAtaque(g, { arma: true, atk }).some((x) => x.dados === "1d6" && /Pew Pew/.test(x.rotulo)));
  assert.equal(extrasDoAtaque(g, { arma: true, atk: { ...atk, descritores: "CORTANTE" } }).length, 0);
});
t("Arma Drenante soma o bônus de proficiência em ataques com arma", () => {
  const f = { nivel: 5, atributos: {}, habilidades: com("tri-pactuado-arma-drenante") };
  const atk = { nome: "Espada", atributo: "for", dano: "1d8" };
  assert.ok(extrasDoAtaque(f, { arma: true, atk }).some((x) => x.dados === "3" && /NECRÓTICO/.test(x.rotulo)));
  assert.equal(extrasDoAtaque(f, { arma: false, atk }).length, 0);
});
t("Força Impactante: só em ataque de FOR, com a situação ligada", () => {
  const f = { nivel: 1, atributos: { for: 2 }, habilidades: com("leg-kishin-forca-impactante"), situacoes: ["leg-kishin-forca-impactante"] };
  assert.ok(extrasDoAtaque(f, { arma: true, atk: { nome: "Machado", atributo: "for", dano: "1d8" } }).some((x) => x.dados === "2"));
  assert.equal(extrasDoAtaque(f, { arma: true, atk: { nome: "Arco", atributo: "des", dano: "1d8" } }).length, 0);
});
t("Combate com Escudo soma a redução do escudo equipado nas Proteções físicas", () => {
  const base = { nivel: 1, atributos: {}, itens: [{ id: "i1", nome: "Escudo leve", estado: "equipado" }] };
  const f = { ...base, habilidades: com("cls-combate-com-escudo") };
  assert.ok(protecao(f, "des") > protecao(base, "des"));
  assert.equal(protecao(f, "sab"), protecao(base, "sab"));
  assert.equal(protecao({ ...f, itens: [{ id: "i1", nome: "Escudo leve", estado: "carregado" }] }, "des"), protecao(base, "des"));
});
t("Malandro do Bom / Malícia Aumentando somam +1d6 no Atacante Malicioso; Suporte Clerical +1d6 na cura", () => {
  const am = { id: "h1", catalogo: "tri-malandro-atacante-malicioso", nome: "Atacante Malicioso", rolagem: { dados: "{prof}d6", rotulo: "dano extra" } };
  const f = { nivel: 1, atributos: {}, habilidades: [am, ...com("tri-malandro-malandro-do-bom", "tri-malandro-malicia-aumentando")] };
  assert.equal(rolagemComMods(f, am).expressao, "2d6+1d6+1d6");
  const cura = { id: "h2", nome: "Curar Ferimentos", tipo: "magia", descritores: "SUPERFICIAL, CONTROLE, CURA, MÁGICO", rolagem: { dados: "1d8", rotulo: "cura" } };
  const g = { nivel: 1, atributos: {}, habilidades: [cura, ...com("tri-devoto-suporte-clerical")] };
  assert.equal(rolagemComMods(g, cura).expressao, "1d8+1d6");
});
t("Som do Silêncio dá Furtividade e Preparo Físico", () => {
  const p = periciasAutomaticas({ nivel: 1, atributos: {}, habilidades: com("cls-som-do-silencio") });
  assert.ok(JSON.stringify(p).includes("Furtividade") && JSON.stringify(p).includes("Preparo Físico"));
});

// 11/12: decomposição da rolagem (dado a dado e cada soma com o nome).
t("detalhe da rolagem: acerto, dano e teste fecham com o total", () => {
  const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
  const f = { nivel: 1, atributos: { des: 3 }, habilidades: com("tri-mestre-das-armas-mestre-proficiente") };
  const atk = { nome: "Arco longo", atributo: "des", proficiente: true, dano: "1d8", arma: true };
  // d20 com vantagem: 0.6 → 13, 0.3 → 7
  const r = rolarExpressao(bonusDeAtaque(f, atk) > 0 ? `2d20kh1+${bonusDeAtaque(f, atk)}` : "2d20kh1", seq([0.6, 0.3]));
  const l = detalheDaRolagem(partesDoAcerto(f, atk, "vantagem"), r);
  assert.equal(textoDoDetalhe(l), "d20 (vantagem): 13 (7 descartado) + DES 3 + proficiência 2 + Mestre Proficiente 2");
  assert.equal(r.total, 20);
  const extras = [{ dados: "2d6", rotulo: "Ataque Poderoso (Ampliar 15+)" }];
  const rd = rolarExpressao(`${expressaoDoDano(f, atk)}+2d6`, seq([0.5, 0.0, 0.99]));
  assert.equal(textoDoDetalhe(detalheDaRolagem(partesDoDano(f, atk, extras), rd)), "arma 1d8: 5 + DES 3 + Ataque Poderoso 2d6: 1+6 = 7");
  const rt = rolarExpressao("1d20+3", seq([0.45]));
  assert.equal(textoDoDetalhe(detalheDaRolagem(partesDoTeste(f, { atributo: "des", pericia: "Furtividade" }), rt)), "d20: 10 + DES 3 + Furtividade 0");
  const g = { nivel: 1, atributos: {} };
  const r0 = rolarExpressao(expressaoDoDano(g, { ...atk, atributo: "for" }), seq([0.5]));
  assert.equal(textoDoDetalhe(detalheDaRolagem(partesDoDano(g, { ...atk, atributo: "for" }), r0)), "arma 1d8: 5 + FOR 0");
  const ra = rolarExpressao("1d20", seq([0.5]));
  assert.equal(textoDoDetalhe(detalheDaRolagem(partesDoAcerto(g, { ...atk, atributo: "for", proficiente: false }), ra)), "d20: 11 + FOR 0 + proficiência 0");
  assert.equal(detalheDaRolagem([{ rotulo: "d20", expr: "1d20" }], rt), null); // não fecha → null
});

t("13/12: Escudo Arcano (expira \"turno\") desliga em qualquer troca de turno", () => {
  const f = { id: "a", situacoes: ["magia:escudo-arcano", "magia:pele-casca"] };
  assert.deepEqual(expirarEfeitos(f, { sai: "b", entra: "c" }), ["magia:pele-casca"]);
});
t("13/12: magias só lembrete em \"Magias em você\" não somam nada", () => {
  for (const id of ["inspiracao-heroica", "raio-do-enfraquecimento", "aspecto-aracnoide", "mapeamento-de-brunmul"]) {
    const e = EFEITOS.find((x) => x.id === `magia:${id}`);
    assert.ok(e && e.magia && e.lembrete, id);
    assert.deepEqual(Object.keys(e).filter((k) => !["id", "magia", "recebido", "expira", "nome", "lembrete", "situacao"].includes(k)), [], id);
  }
});
t("16/12: Combate com uma Arma liga sozinho com uma arma de uma mão equipada e a outra mão livre", () => {
  const base = { atributos: { for: 1, des: 1, con: 0, int: 0, sab: 0, car: 0 }, habilidades: [{ id: "h", nome: "Combate com uma Arma", catalogo: "cls-combate-com-uma-arma" }] };
  const com = (...itens) => ({ ...base, itens: itens.map(([nome, estado = "equipado"], i) => ({ id: `i${i}`, nome, qtd: "1", estado })) });
  assert.equal(umaArmaNumaMao(com(["Espada longa"])), true);
  assert.equal(umaArmaNumaMao(com(["Espada longa"], ["Escudo leve"])), false);
  assert.equal(umaArmaNumaMao(com(["Espada longa"], ["Adaga"])), false);
  assert.equal(umaArmaNumaMao(com(["Montante"])), false);
  assert.equal(umaArmaNumaMao(com(["Espada longa"], ["Escudo leve", "carregado"])), true);
  const f = com(["Espada longa"]);
  assert.equal(protecao(f, "des") - protecao(base, "des"), 1);
  assert.equal(protecao(f, "int") - protecao(base, "int"), 0);
  assert.ok(extrasDoAtaque(f, { arma: true }).some((x) => x.dados === "1" && /Combate com uma Arma/.test(x.rotulo)));
  assert.ok(!extrasDoAtaque(com(["Espada longa"], ["Escudo leve"]), { arma: true }).some((x) => /Combate com uma Arma/.test(x.rotulo)));
});

console.log(`efeitos.test.js: ${n} ok`);

