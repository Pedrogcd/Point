import assert from "node:assert/strict";
import { FERAS, feraPorId, expressaoDoDanoDaFera, vagasDeCompanheiro, ferasDisponiveis, cargasDoCompanheiro, cargasAtuais, novoCompanheiro, companheirosAposDescanso, companheirosParaMesa, ladoDoToken, ajustesDoCompanheiro, feraAjustada, ID_CONEXAO, vagasDeExplorador } from "./companheiros.js";
import { descansoDaFicha } from "./progressao.js";
import { extrasDoAtaque } from "./skyfall.js";
import { fimDaCena } from "./efeitos.js";
import { tokenDeCompanheiro, podeMoverImagem } from "../mesa.js";

let n = 0;
const t = (nome, fn) => { fn(); n++; };
const hab = (...nomes) => nomes.map((nome, i) => ({ id: `h${i}`, nome }));

t("as 12 feras do cap. 8 têm ficha completa", () => {
  assert.equal(FERAS.length, 12);
  for (const x of FERAS) {
    assert.ok(x.nd >= 1 && x.nd <= 4 && x.pv > 0 && x.pagina >= 488 && x.pagina <= 494, x.id);
    assert.equal(Object.keys(x.atributos).length, 6); assert.equal(Object.keys(x.protecoes).length, 6);
    assert.ok(x.acoes.length && x.companheiro && x.comando, x.id);
  }
});

t("vagas: Companheiro Animal dá 1, Feras no Plural dá 2", () => {
  assert.equal(vagasDeCompanheiro({ habilidades: [] }), 0);
  assert.equal(vagasDeCompanheiro({ habilidades: hab("Companheiro Animal") }), 1);
  assert.equal(vagasDeCompanheiro({ habilidades: hab("Companheiro Animal", "Feras, no Plural") }), 2);
  assert.equal(vagasDeCompanheiro({ habilidades: hab("Comandar Companheiro") }), 1);
  assert.equal(vagasDeCompanheiro({ trilha: "Mestre das Feras", habilidades: [] }), 1);
});

t("ND até o bônus de proficiência; o segundo é diferente do primeiro", () => {
  const f = { nivel: 1, habilidades: hab("Companheiro Animal") };
  assert.ok(ferasDisponiveis(f).every((x) => x.nd <= 2));
  assert.ok(ferasDisponiveis(f).some((x) => x.id === "onca"));
  assert.ok(!ferasDisponiveis(f).some((x) => x.id === "lobo"));
  assert.ok(ferasDisponiveis({ ...f, nivel: 9 }).some((x) => x.id === "velossauro"));
  const g = { nivel: 5, habilidades: hab("Companheiro Animal", "Feras, no Plural"), companheiros: [{ id: "a", fera: "lobo" }] };
  assert.ok(!ferasDisponiveis(g).some((x) => x.id === "lobo"));
  assert.ok(ferasDisponiveis(g, "a").some((x) => x.id === "lobo"));
});

t("cargas: bônus de proficiência (+ atributo-chave com Cuidador de Pet); descanso devolve", () => {
  const f = { nivel: 5, habilidades: hab("Companheiro Animal"), companheiros: [{ id: "a", fera: "lobo", cargasPerdidas: 2 }] };
  assert.equal(cargasDoCompanheiro(f), 3);
  assert.equal(cargasAtuais(f, f.companheiros[0]), 1);
  assert.equal(cargasDoCompanheiro({ ...f, atributoConjuracao: "sab", atributos: { sab: 2 }, habilidades: hab("Companheiro Animal", "Cuidador de Pet") }), 5);
  assert.deepEqual(companheirosAposDescanso(f), [{ id: "a", fera: "lobo", cargasPerdidas: 0 }]);
  assert.equal(descansoDaFicha(f, "descanso").companheiros[0].cargasPerdidas, 0);
  assert.equal(descansoDaFicha(f, "cena").companheiros, undefined);
  assert.equal(novoCompanheiro(f, "onca").nome, "Onça");
});

t("Mesa: token ao lado do dono (Grande = 2×2) ou trazido se já existe", () => {
  const f = { id: "F", nome: "Ngwana", nivel: 1, habilidades: hab("Companheiro Animal"), companheiros: [{ id: "a", fera: "gaviao-gigante", nome: "Simawa" }] };
  const [c] = companheirosParaMesa(f);
  assert.equal(c.lado, 2); assert.equal(ladoDoToken("onca"), 1);
  const dono = { id: "d", tipo: "imagem", fichaId: "F", x: 140, y: 70, w: 70, h: 70, camada: "token" };
  const o = tokenDeCompanheiro(c, { objetosCena: [dono], tamanhoGrade: 70, id: "n", ordem: 3 });
  assert.deepEqual([o.x, o.y, o.w, o.h, o.companheiroId, o.companheiroDe, o.nome], [210, 0, 140, 140, "a", "F", "Simawa"]);
  const ja = { ...o, id: "velho", x: 999 };
  assert.equal(tokenDeCompanheiro(c, { objetosCena: [dono, ja], tamanhoGrade: 70, id: "n2" }).id, "velho");
  const centro = tokenDeCompanheiro(c, { objetosCena: [], tamanhoGrade: 70, centro: [700, 700], id: "n3" });
  assert.deepEqual([centro.x, centro.y], [630, 630]);
  assert.ok(podeMoverImagem(o, { gm: false, camadaAtiva: "token", eu: "Ana", minhas: ["F"] }));
  assert.ok(!podeMoverImagem(o, { gm: false, camadaAtiva: "token", eu: "Bia", minhas: [] }));
});

t("expressão de dano das ações da fera", () => {
  assert.equal(expressaoDoDanoDaFera("2d8+3 PERFURANTE"), "2d8+3");
  assert.equal(expressaoDoDanoDaFera("3d8+4 PERFURANTE + 2d6 PSÍQUICO"), "3d8+4+2d6");
  assert.equal(expressaoDoDanoDaFera("3d8+3+1d8 CONTUNDENTE"), "3d8+3+1d8");
  assert.equal(expressaoDoDanoDaFera("—"), null);
  for (const x of FERAS) for (const a of x.acoes) assert.ok(a.dano === "—" || expressaoDoDanoDaFera(a.dano), `${x.id} ${a.nome}`);
});

t("16/12: Conexão Poderosa ligada muda Proteções, cargas e dano do companheiro escolhido", () => {
  const base = { nivel: 5, habilidades: hab("Companheiro Animal", "Feras, no Plural", "Conexão Poderosa"), companheiros: [{ id: "a", fera: "lobo" }, { id: "b", fera: "onca" }] };
  const [a, b] = base.companheiros;
  assert.equal(ajustesDoCompanheiro(base, a).conexao, false);
  assert.equal(feraAjustada(base, a).protecoes.des, 14);
  const lig = { ...base, situacoes: [ID_CONEXAO], conexaoCom: "b" };
  assert.equal(ajustesDoCompanheiro(lig, a).conexao, false);
  assert.equal(cargasDoCompanheiro(lig, b), 5);
  assert.equal(cargasDoCompanheiro(lig, a), 3);
  assert.equal(feraAjustada(lig, b).protecoes.des, 16);
  assert.equal(feraAjustada(lig, b).acoes[0].danoExtra, 3);
  assert.equal(companheirosParaMesa(lig).find((x) => x.id === "b").cargas.max, 5);
  // no "Comandar Companheiro" do dono também entra o bônus de proficiência
  assert.ok(extrasDoAtaque(lig, { atk: { nome: "Comandar Companheiro", dano: "1d10" } }).some((x) => x.dados === "3"));
  assert.ok(!extrasDoAtaque(lig, { atk: { nome: "Espada", dano: "1d8" } }).some((x) => /Conexão/.test(x.rotulo)));
  assert.deepEqual(fimDaCena(lig).situacoes, []);
});

t("16/12: Explorador Feral, Chamado das Feras e Cuidador de Pet no companheiro", () => {
  const f = { nivel: 1, atributos: { sab: 2 }, atributoConjuracao: "sab", pericias: { Percepção: "prof" },
    habilidades: hab("Companheiro Animal", "Explorador Feral", "Explorador Feral", "Chamado das Feras", "Cuidador de Pet"),
    companheiros: [{ id: "a", fera: "onca", explorador: [{ funcao: "Batedor", pericia: "Percepção" }, { funcao: "Guarda" }, { funcao: "sobra" }] }] };
  assert.equal(vagasDeExplorador(f), 2);
  const a = ajustesDoCompanheiro(f, f.companheiros[0]);
  assert.deepEqual(a.pericias, ["Furtividade", "Percepção"]);
  assert.equal(a.explorador.length, 2);
  assert.ok(a.terrenoNatural);
  assert.ok(a.notas.some((x) => /Batedor e Guarda/.test(x)));
  assert.ok(a.notas.some((x) => /Cuidador de Pet/.test(x)));
  // Cuidador de Pet: + SAB no dano só com o botão "alvo adjacente" ligado
  const id = "tri-mestre-das-feras-cuidador-de-pet";
  assert.ok(!extrasDoAtaque(f, { atk: { nome: "Espada", dano: "1d8" } }).some((x) => /Cuidador/.test(x.rotulo)));
  assert.ok(extrasDoAtaque({ ...f, situacoes: [id] }, { atk: { nome: "Espada", dano: "1d8" } }).some((x) => x.dados === "2" && /Cuidador/.test(x.rotulo)));
});

console.log(`companheiros.test.js: ${n} ok`);
