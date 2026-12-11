import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { separarIdiomas, juntarIdiomas, sugestoesDeIdiomas, idiomasLivresDoTexto, idiomasDaClasse, gravarEscolhaDaClasse, escolhidosDaClasse } from "./classesProf.js";
import { periciasAutomaticas, protecoesAutomaticas, aptidoesDaFicha, normalizarFicha, sincronizarAptidoes, grauNaPericia } from "./skyfall.js";

describe("Idiomas como etiquetas (11/12)", () => {
  it("separa, tira repetidos e junta de volta em texto", () => {
    assert.deepEqual(separarIdiomas("comum, Élfico; élfico\nbo"), ["comum", "Élfico", "bo"]);
    assert.equal(juntarIdiomas(["comum", "bo", "Comum"]), "comum, bo");
  });
  it("sugere os do livro e os já usados nas fichas", () => {
    const s = sugestoesDeIdiomas([{ idiomas: "comum, kaiju" }]);
    assert.ok(s.includes("kaiju") && s.includes("vampyr"));
    assert.equal(s.filter((x) => x.toLowerCase() === "comum").length, 1);
  });
  it("conta os idiomas à escolha do antecedente e da classe", () => {
    assert.equal(idiomasLivresDoTexto("comum e mais dois à escolha"), 2);
    assert.equal(idiomasLivresDoTexto("comum e vampyr"), 0);
    assert.equal(idiomasDaClasse({ classe: "ocultista" }), 2);
    const f = { classe: "especialista" };
    assert.equal(idiomasDaClasse(f), 1);
    assert.equal(idiomasDaClasse({ ...f, ...gravarEscolhaDaClasse(f, "extras", ["3 idiomas"]) }), 3);
  });
});

describe("Proficiências da classe (11/12)", () => {
  it("fixas e escolhidas entram nas perícias e Proteções", () => {
    let f = { classe: "combatente" };
    f = { ...f, ...gravarEscolhaDaClasse(f, "pericias", ["Cultura", "Percepção"]) };
    f = { ...f, ...gravarEscolhaDaClasse(f, "protecao", ["des"]) };
    const p = periciasAutomaticas(f);
    assert.deepEqual(Object.keys(p).sort(), ["Cultura", "Percepção", "Preparo Físico"]);
    assert.equal(grauNaPericia(f, "Cultura"), "prof");
    assert.deepEqual(Object.keys(protecoesAutomaticas(f)).sort(), ["con", "des"]);
  });
  it("trocar de classe ignora as escolhas da anterior", () => {
    let f = { classe: "combatente" };
    f = { ...f, ...gravarEscolhaDaClasse(f, "pericias", ["Cultura"]) };
    assert.deepEqual(escolhidosDaClasse({ ...f, classe: "ocultista" }, "pericias"), []);
    assert.equal(periciasAutomaticas({ ...f, classe: "ocultista" }).Cultura, undefined);
  });
});

describe("Aptidão escolhida marca a linha da ficha (11/12)", () => {
  const navegante = (escolha) => ({ antecedente: "Navegante", habilidades: [{ id: "h1", nome: "Carteira", catalogo: "ant-navegante", escolhas: { pericia: escolha } }] });
  it("Navegante com Aptidão: uma linha proficiente com a sugestão", () => {
    const f = normalizarFicha(navegante(["Aptidão"]));
    const a = aptidoesDaFicha(f);
    assert.equal(a[0].grau, "prof");
    assert.equal(a[0].nome, "Navegação");
    assert.equal(a[0].autoFonte, "Carteira");
    assert.equal(a[1].grau, "");
  });
  it("trocar a escolha tira a marca e não mexe no resto", () => {
    const f = normalizarFicha(navegante(["Aptidão"]));
    const g = { ...f, aptidoesLista: [...f.aptidoesLista.slice(0, 1), { nome: "Forja", grau: "expert", outro: 0 }, ...f.aptidoesLista.slice(2)] };
    g.habilidades = [{ ...g.habilidades[0], escolhas: { pericia: ["Cultura"] } }];
    const l = sincronizarAptidoes(g);
    assert.deepEqual([l[0].nome, l[0].grau, l[0].auto], ["", "", undefined]);
    assert.deepEqual([l[1].nome, l[1].grau], ["Forja", "expert"]);
  });
  it("aproveita a linha que já tem o mesmo nome e mantém expert", () => {
    const f = { ...navegante(["Aptidão"]), aptidoesLista: [{ nome: "Forja", grau: "prof" }, { nome: "navegação", grau: "expert" }] };
    const l = sincronizarAptidoes(f);
    assert.equal(l[1].auto.startsWith("ant-navegante"), true);
    assert.equal(l[1].grau, "expert");
    assert.equal(l[0].auto, undefined);
  });
  it("já sincronizado não muda nada", () => {
    const f = normalizarFicha({ ...navegante(["Aptidão"]), classe: "combatente" });
    assert.equal(sincronizarAptidoes(f), null);
    assert.equal(aptidoesDaFicha(f).filter((a) => a.auto).length, 2);
  });
});

describe("Armas, armaduras e escudos automáticos (11/12)", () => {
  it("vêm da classe e das habilidades, sem repetir", async () => {
    const { equipamentoAutomatico } = await import("./skyfall.js");
    const e = equipamentoAutomatico({ classe: "especialista", habilidades: [{ id: "a", nome: "Armeiro" }, { id: "b", nome: "Honrar Promessa" }] });
    assert.deepEqual(e.armas.map((x) => x.nome), ["simples", "marciais"]);
    assert.deepEqual(e.armaduras.map((x) => [x.nome, x.fonte]), [["leves", "Especialista"], ["pesadas", "Armeiro"]]);
    assert.deepEqual(e.escudos.map((x) => x.nome), ["todos os escudos"]);
    const c = equipamentoAutomatico({ classe: "combatente" });
    assert.deepEqual([c.armas.length, c.armaduras.length, c.escudos.length], [2, 2, 1]);
  });
});

describe("Inteligência dá truque ou perícia a cada 2 pontos (11/12)", async () => {
  const { vagasDeInteligencia, escolhasDaInteligencia, periciasAutomaticas, sincronizarAptidoes } = await import("./skyfall.js");
  it("conta só pontos positivos, de 2 em 2", () => {
    assert.deepEqual([-1, 0, 1, 2, 3, 4].map((v) => vagasDeInteligencia({ atributos: { int: v } })), [0, 0, 0, 1, 1, 2]);
  });
  it("perícia escolhida marca a ficha; a mais não conta", () => {
    const f = { atributos: { int: 2 }, escolhasInt: [{ tipo: "pericia", valor: "Arcanismo" }, { tipo: "pericia", valor: "Cultura" }] };
    assert.equal(escolhasDaInteligencia(f).length, 1);
    assert.deepEqual(periciasAutomaticas(f).Arcanismo.fontes, ["Inteligência"]);
    assert.equal(periciasAutomaticas(f).Cultura, undefined);
  });
  it("Aptidão pela Inteligência ocupa uma linha", () => {
    const l = sincronizarAptidoes({ atributos: { int: 2 }, escolhasInt: [{ tipo: "pericia", valor: "Aptidão" }] });
    assert.equal(l[0].autoFonte, "Inteligência");
  });
});
