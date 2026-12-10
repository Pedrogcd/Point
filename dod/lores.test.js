import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  gerarToken, tokenValidoNoFormato, hashDoToken, linkDoLore, tokenDoEndereco, chaveDosLores, sqlDeConfiguracao,
  estadoDaEntrega, entregaValida, JANELA_USO_UNICO_MS, statusDoLore, codigoPadrao, corDaSerie, serieSemCor, COR_NEUTRA,
  progressoDaSerie, aConfirmar, novoLore, reordenarLores, loresParaEnvioEmLote, matrizPorJogador, jogadoresDasFichas,
} from "./lores.js";

describe("token do link secreto", () => {
  it("256 bits em base64url, sempre diferente", () => {
    const t = gerarToken(webcrypto);
    assert.equal(t.length, 43); // 32 bytes → 43 caracteres sem "="
    assert.ok(tokenValidoNoFormato(t));
    assert.notEqual(gerarToken(webcrypto), t);
    assert.equal(new Set(Array.from({ length: 200 }, () => gerarToken(webcrypto))).size, 200);
  });
  it("hash sha256 em hex, igual ao do banco", async () => {
    assert.equal(await hashDoToken("abc", webcrypto), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("link com o token no # e leitura de volta", () => {
    const t = gerarToken(webcrypto);
    const link = linkDoLore(t, "https://pedrogcd.github.io/Point/?site=dod#mesa");
    assert.equal(link, `https://pedrogcd.github.io/Point/#l=${t}`);
    assert.equal(tokenDoEndereco(new URL(link).hash), t);
    assert.equal(tokenDoEndereco("#l=curto"), null);
    assert.equal(tokenDoEndereco("#mesa"), null);
  });
  it("chave dos lores não é o hash da senha de GM e o SQL de configuração só leva o sha256 dela", async () => {
    const chave = await chaveDosLores("senha-de-teste", webcrypto);
    assert.match(chave, /^[0-9a-f]{64}$/);
    assert.notEqual(chave, "3ed14a26dcde89a5648adb07e098f719b6118c5d40ed56d2875eea18082177c1");
    const sql = await sqlDeConfiguracao(chave, webcrypto);
    assert.ok(!sql.includes(chave));
    assert.match(sql, /values \(1, '[0-9a-f]{64}'\)/);
  });
});

describe("validade da entrega (igual ao banco)", () => {
  const agora = Date.parse("2026-12-10T12:00:00Z");
  it("enviada, aberta, revogada, expirada e usada", () => {
    assert.equal(estadoDaEntrega({}, agora), "enviada");
    assert.equal(estadoDaEntrega({ aberta_em: "2026-12-10T11:00:00Z" }, agora), "aberta");
    assert.equal(estadoDaEntrega({ revogada_em: "2026-12-10T11:00:00Z" }, agora), "revogada");
    assert.equal(estadoDaEntrega({ expira_em: "2026-12-10T12:00:00Z" }, agora), "expirada");
    assert.equal(estadoDaEntrega({ expira_em: "2026-12-11T12:00:00Z" }, agora), "enviada");
    const aberta = new Date(agora - JANELA_USO_UNICO_MS + 1000).toISOString();
    assert.equal(estadoDaEntrega({ uso_unico: true, aberta_em: aberta }, agora), "aberta");
    assert.equal(estadoDaEntrega({ uso_unico: true, aberta_em: new Date(agora - JANELA_USO_UNICO_MS).toISOString() }, agora), "usada");
    assert.equal(estadoDaEntrega(null), "inexistente");
    assert.equal(entregaValida({ revogada_em: "x" }, agora), false);
  });
});

describe("status do lore (derivado)", () => {
  const l = { id: "l1" };
  const anexo = [{ lore: "l1", tipo: "principal" }];
  it("vazio → anexado → enviado → lido; revogadas não contam", () => {
    assert.equal(statusDoLore(l, [], []), "vazio");
    assert.equal(statusDoLore(l, [{ lore: "l1", tipo: "mecanica" }], []), "vazio");
    assert.equal(statusDoLore(l, anexo, []), "anexado");
    assert.equal(statusDoLore(l, anexo, [{ lore: "l1" }, { lore: "l1", aberta_em: "x" }]), "enviado");
    assert.equal(statusDoLore(l, anexo, [{ lore: "l1", aberta_em: "x" }, { lore: "l1", aberta_em: "y" }]), "lido");
    assert.equal(statusDoLore(l, anexo, [{ lore: "l1", revogada_em: "x" }]), "anexado");
    assert.equal(statusDoLore(l, anexo, [{ lore: "l2" }]), "anexado");
  });
});

describe("séries, códigos e cores", () => {
  const serie = { id: "s", prefixo_dos_lores: "A", cor_hex: "#757575", quantidade_prevista: 5 };
  it("código padrão e cor (sem cor: cinza-violeta)", () => {
    assert.equal(codigoPadrao(serie, 3), "A3");
    assert.equal(codigoPadrao({}, 1), "1");
    assert.equal(corDaSerie(serie), "#757575");
    assert.equal(corDaSerie({ cor_hex: null }), COR_NEUTRA);
    assert.equal(serieSemCor({ cor_hex: "azul" }), true);
  });
  it("códigos repetidos entre mapas não confundem: tudo é por id", () => {
    const lores = [{ id: "x1", serie: "m1", posicao: 1, codigo_exibido: "A1" }, { id: "x2", serie: "m2", posicao: 1, codigo_exibido: "A1" }];
    assert.deepEqual(statusDoLore(lores[0], [{ lore: "x2", tipo: "principal" }], []), "vazio");
  });
  it("progresso, a confirmar, novo lore e reordenar", () => {
    const lores = [{ id: "1", serie: "s", posicao: 1, codigo_exibido: "A1" }, { id: "2", serie: "s", posicao: 2, codigo_exibido: "Especial" }];
    assert.deepEqual(progressoDaSerie(serie, lores, [{ lore: "1", tipo: "principal" }]), { anexados: 1, previstos: 5, fracao: 0.2 });
    assert.equal(progressoDaSerie({ id: "s", quantidade_prevista: null }, lores, []).previstos, 2);
    assert.equal(aConfirmar({ confirmado: false }), true);
    assert.equal(aConfirmar({ confirmado: true }), false);
    assert.deepEqual(novoLore(serie, lores), { serie: "s", posicao: 3, codigo_exibido: "A3", rotulo_jogador: "Fragmento de memória" });
    const r = reordenarLores(serie, [lores[1], lores[0]]);
    assert.deepEqual(r.map((l) => [l.id, l.posicao, l.codigo_exibido]), [["2", 1, "Especial"], ["1", 2, "A2"]]);
  });
  it("envio em lote: só os lores anexados, na ordem", () => {
    const lores = [{ id: "b", serie: "s", posicao: 2 }, { id: "a", serie: "s", posicao: 1 }, { id: "c", serie: "s", posicao: 3 }];
    assert.deepEqual(loresParaEnvioEmLote(serie, lores, [{ lore: "c", tipo: "principal" }, { lore: "a", tipo: "principal" }]).map((l) => l.id), ["a", "c"]);
  });
});

describe("matriz jogador × série (mapa por jogador)", () => {
  it("conta o recebido por jogador e aponta quem está sem conjunto", () => {
    const mapa = { id: "m3" };
    const series = [{ id: "p3", mapa: "m3", ordem: 1, quantidade_prevista: 2, jogador: "j1" }, { id: "p4", mapa: "m3", ordem: 2, quantidade_prevista: null, jogador: "j2" }, { id: "fora", mapa: "m1", ordem: 1 }];
    const lores = [{ id: "a", serie: "p3", posicao: 1 }, { id: "b", serie: "p3", posicao: 2 }, { id: "c", serie: "p4", posicao: 1 }];
    const jogadores = [{ id: "j1", nome: "Ana" }, { id: "j2", nome: "Bia" }, { id: "j3", nome: "Caio" }, { id: "j4", nome: "Ex", ativo: false }];
    const entregas = [{ lore: "a", jogador: "j1" }, { lore: "a", jogador: "j1" }, { lore: "b", jogador: "j1" }, { lore: "c", jogador: "j2", revogada_em: "x" }];
    const m = matrizPorJogador(mapa, { series, lores, entregas, jogadores });
    assert.deepEqual(m.series.map((s) => s.id), ["p3", "p4"]);
    assert.deepEqual(m.linhas.map((l) => l.celulas.map((c) => `${c.recebidos}/${c.previstos}`)), [["2/2", "0/1"], ["0/2", "0/1"], ["0/2", "0/1"]]);
    assert.equal(m.linhas[0].celulas[0].completo, true);
    assert.deepEqual(m.semConjunto.map((j) => j.nome), ["Caio"]);
  });
  it("jogadores sugeridos das fichas, sem repetir", () => {
    assert.deepEqual(jogadoresDasFichas([{ jogador: "Gabriel" }, { jogador: " gabriel " }, { jogador: "" }, { jogador: "Lia" }], [{ nome: "Lia" }]), ["Gabriel"]);
  });
});

import { tituloDoArquivo, jaEntregue, donosDosArquivos, filtrarArquivos, agruparPorMapa, alternarRecebido, nomeParaBaixar } from "./lores.js";
describe("lores como arquivos", () => {
  const arqs = [
    { id: "1", titulo: "Lore a10", nome_arquivo: "a10.docx", mapa: "m1", dono_nome: "Soldado", recebido_por: ["ana"] },
    { id: "2", titulo: "Lore a2", nome_arquivo: "a2.docx", mapa: "m1", dono_nome: "soldado ", recebido_por: [] },
    { id: "3", titulo: "Solto", nome_arquivo: "s.pdf", mapa: null, dono_nome: "", recebido_por: [] },
    { id: "4", titulo: "Lore b1", nome_arquivo: "b1.pdf", mapa: "m2", recebido_por: ["bia"] },
  ];
  it("título a partir do nome do arquivo", () => {
    assert.equal(tituloDoArquivo("Lore_a1_Soldado.docx"), "Lore a1 Soldado");
    assert.equal(tituloDoArquivo("x.tar.gz"), "x.tar");
    assert.equal(tituloDoArquivo(""), "Lore");
  });
  it("entregue = algum jogador recebeu; dono é nome livre", () => {
    assert.deepEqual(arqs.map(jaEntregue), [true, false, false, true]);
    assert.deepEqual(donosDosArquivos(arqs), ["Soldado"]); // sem repetir por maiúscula/espaço
  });
  it("filtra por mapa, dono, situação e busca", () => {
    const ids = (f) => filtrarArquivos(arqs, f).map((a) => a.id);
    assert.deepEqual(ids({}), ["1", "2", "3", "4"]);
    assert.deepEqual(ids({ mapa: "m1" }), ["1", "2"]);
    assert.deepEqual(ids({ mapa: "" }), ["3"]);
    assert.deepEqual(ids({ dono: "" }), ["3", "4"]);
    assert.deepEqual(ids({ dono: "Soldado", situacao: "pendente" }), ["2"]);
    assert.deepEqual(ids({ busca: "soldado" }), ["1", "2"]);
    assert.deepEqual(ids({ situacao: "entregue" }), ["1", "4"]);
    assert.deepEqual(ids({ busca: "B1" }), ["4"]);
  });
  it("agrupa por mapa na ordem, com números em ordem natural, e sem mapa no fim", () => {
    const g = agruparPorMapa(arqs, [{ id: "m2", ordem: 2 }, { id: "m1", ordem: 1 }, { id: "m3", ordem: 3 }]);
    assert.deepEqual(g.map((x) => x.mapa?.id ?? null), ["m1", "m2", "m3", null]);
    assert.deepEqual(g[0].arquivos.map((a) => a.id), ["2", "1"]);
    assert.equal(g[2].arquivos.length, 0);
  });
  it("alterna quem recebeu e nome para baixar", () => {
    assert.deepEqual(alternarRecebido(arqs[0], "bia"), ["ana", "bia"]);
    assert.deepEqual(alternarRecebido(arqs[0], "ana"), []);
    assert.equal(nomeParaBaixar(arqs[0]), "a10.docx");
    assert.equal(nomeParaBaixar({ titulo: "T" }), "T");
  });
});
