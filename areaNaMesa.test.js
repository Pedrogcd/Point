import { test } from "node:test";
import assert from "node:assert/strict";
import { areasNoTexto, areaComTamanho, elementoDoTexto, elementoDaHeranca, elementoDaHabilidade } from "./areaNaMesa.js";
import { HABILIDADES_DE_LEGADO } from "./dod/legados.js";

test("área: lê cone, esfera, linha, cubo e raio do texto", () => {
  assert.deepEqual(areasNoTexto("criaturas num cone de 3 m (2 q)"), [{ forma: "cone", metros: 3, rotulo: "Cone de 3 m" }]);
  assert.deepEqual(areasNoTexto("Sopro Aprimorado (talento): alcance 9 m, esfera de 3 m de raio."), [{ forma: "circulo", metros: 3, rotulo: "Esfera de 3 m" }]);
  assert.deepEqual(areasNoTexto("criaturas numa linha de 9 m").map((a) => a.forma), ["linha"]);
  assert.deepEqual(areasNoTexto("objeto, passagem ou cubo de até 6 m"), [{ forma: "quadrado", metros: 6, rotulo: "Cubo de 6 m" }]);
  assert.deepEqual(areasNoTexto("raio de 3 m")[0].rotulo, "Raio de 3 m");
  assert.deepEqual(areasNoTexto("esfera de 4,5 m em volta")[0].metros, 4.5);
  assert.deepEqual(areasNoTexto("esfera de 3 m a 9 m, ou linha de 9 m.").map((a) => a.rotulo), ["Esfera de 3 m", "Linha de 9 m"]);
  assert.deepEqual(areasNoTexto("alcance 18 m (12 q)"), []);
  assert.deepEqual(areasNoTexto("uma criatura"), []);
});

test("área: Sopro Dracônico tem o cone e as variações do talento", () => {
  const todos = JSON.stringify(HABILIDADES_DE_LEGADO);
  assert.ok(todos.includes("cone de 3 m"));
});

test("área: tamanho fixo apontando para o cursor", () => {
  const g = { tamanhoGrade: 70, metrosPorQuadrado: 1.5 };
  assert.deepEqual(areaComTamanho({ forma: "cone", metros: 3 }, [0, 0], [0, 500], g), { x: 0, y: 0, x2: 0, y2: 140 });
  assert.deepEqual(areaComTamanho({ forma: "circulo", metros: 6 }, [10, 10], [10, 10], g), { x: 10, y: 10, x2: 290, y2: 10 });
  assert.deepEqual(areaComTamanho({ forma: "quadrado", metros: 3 }, [0, 0], [-5, 20], g), { x: 0, y: 0, x2: -140, y2: 140 });
});

test("elemento: escamas de Pedro e tipos de dano", () => {
  assert.equal(elementoDaHeranca("Escamas vermelhas"), "fogo");
  assert.equal(elementoDaHeranca("Escamas azuis"), "raio");
  assert.equal(elementoDaHeranca("Escamas brancas"), "gelo");
  assert.equal(elementoDaHeranca("Escamas verdes"), "acido");
  assert.equal(elementoDaHeranca("Escamas pretas"), "sombra");
  assert.equal(elementoDoTexto("ÍGNEO"), "fogo");
  assert.equal(elementoDoTexto("Radiante"), "sagrado");
  assert.equal(elementoDoTexto("Psíquico"), "arcano");
  assert.equal(elementoDoTexto("raio de 3 m"), null);
  assert.equal(elementoDoTexto("Cortante"), null);
});

test("elemento: Sopro Dracônico segue a escama marcada, senão a herança", () => {
  const sopro = HABILIDADES_DE_LEGADO.find((h) => h.nome === "Sopro Dracônico");
  const mods = sopro.modificacoes || [];
  assert.equal(elementoDaHabilidade(sopro, { heranca: "Escamas brancas" }), "gelo");
  assert.equal(elementoDaHabilidade(sopro, { heranca: "Escamas pretas" }), "sombra");
  const azul = mods.find((m) => /azuis/.test(m.efeito));
  assert.equal(elementoDaHabilidade(sopro, { heranca: "Escamas vermelhas", modsMarcadas: [azul] }), "raio");
  assert.equal(elementoDaHabilidade({ nome: "Bola", ataque: { tipoDano: "Ígneo" } }), "fogo");
  assert.equal(elementoDaHabilidade({ nome: "Golpe", ataque: { tipoDano: "Cortante" } }), null);
});

test("chat: descrição da habilidade com as modificações marcadas", async () => {
  const { textoDaHabilidadeNoChat } = await import("./dod/skyfall.js");
  const { deveAnimarRolagem } = await import("./mesa.js");
  const sopro = HABILIDADES_DE_LEGADO.find((h) => h.nome === "Sopro Dracônico");
  const verm = (sopro.modificacoes || []).find((m) => /vermelhas/.test(m.efeito));
  const t = textoDaHabilidadeNoChat(sopro, [verm.id]);
  assert.match(t, /^\*\*Sopro Dracônico\*\* \(Habilidade · 3 PE\)/);
  assert.match(t, /Alvo: criaturas num cone de 3 m/);
  assert.match(t, /Modificações: Escamas vermelhas: ÍGNEO/);
  assert.equal(deveAnimarRolagem({ criado_em: new Date().toISOString(), rolagem: { acao: "habilidade" } }, { abertaEm: 0 }), false);
});
