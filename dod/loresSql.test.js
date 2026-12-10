// Testes do supabase/lores.sql num Postgres de verdade (PGlite), com os
// papéis do Supabase: o visitante (anon) não lê tabela nenhuma; o mestre só
// entra com a chave; o jogador só abre o que o token dele libera.
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { gerarToken, hashDoToken, sha256Hex } from "./lores.js";

const SQL = readFileSync(new URL("../supabase/lores.sql", import.meta.url), "utf8");
const CHAVE = "a".repeat(64);
let db;

async function comoAnon(fn) {
  await db.exec("set role anon");
  try { return await fn(); } finally { await db.exec("reset role"); }
}
const rpc = async (sql, params = []) => (await db.query(sql, params)).rows[0];
const valor = async (sql, params) => Object.values(await rpc(sql, params))[0];
const gm = (fn, ...args) => valor(`select public.${fn}($1${args.map((_, i) => `, $${i + 2}`).join("")}) as r`, [CHAVE, ...args]);
const abrir = (token, entrega = null, romper = false) => comoAnon(() => valor("select public.lore_abrir($1, $2, $3) as r", [token, entrega, romper]));

let mapa; let serie; let lore1; let lore2; let ana; let bia;
async function entregar(lore, jogador, extra = {}) {
  const token = gerarToken(webcrypto);
  const token_hash = await hashDoToken(token, webcrypto);
  const [id] = await comoAnon(() => gm("lore_gm_entregar", JSON.stringify([{ lore, jogador, token_hash, ...extra }])));
  return { token, id };
}

before(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec("create role anon; create role authenticated;");
  await db.exec(SQL);
  await db.exec("grant usage on schema public to anon, authenticated;");
  await db.query("insert into public.lore_config (id, chave_hash) values (1, $1)", [await sha256Hex(CHAVE, webcrypto)]);
  // estrutura mínima, criada pelo mestre (como anon + chave, igual ao site)
  await comoAnon(async () => {
    mapa = (await gm("lore_gm_salvar", "mapa", JSON.stringify({ nome: "Mapa 1", ordem: 1 }))).id;
    serie = (await gm("lore_gm_salvar", "serie", JSON.stringify({ mapa, codigo: "A", nome: "Soldado", alma: "Soldado", prefixo_dos_lores: "A", quantidade_prevista: 5 }))).id;
    lore1 = (await gm("lore_gm_salvar", "lore", JSON.stringify({ serie, posicao: 1, codigo_exibido: "A1", nota_mestre: "SEGREDO", gatilho: "no poço" }))).id;
    lore2 = (await gm("lore_gm_salvar", "lore", JSON.stringify({ serie, posicao: 2, codigo_exibido: "A2" }))).id;
    ana = (await gm("lore_gm_salvar", "jogador", JSON.stringify({ nome: "Ana" }))).id;
    bia = (await gm("lore_gm_salvar", "jogador", JSON.stringify({ nome: "Bia" }))).id;
    await gm("lore_gm_anexar", lore1, "principal", "a1.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "UEsDBA==", "<p>Memória A1</p>");
    await gm("lore_gm_anexar", lore1, "mecanica", "a1-mec.pdf", "application/pdf", "JVBERi0=", null);
    await gm("lore_gm_anexar", lore2, "principal", "a2.docx", "x", "UEsDBA==", "<p>Memória A2</p>");
  });
});

describe("lores.sql: acesso do visitante e do mestre", () => {
  it("visitante não lê nenhuma tabela, nem a config", async () => {
    for (const t of ["lore_config", "lore_mapas", "lore_series", "lore_lores", "lore_anexos", "lore_jogadores", "lore_entregas"]) {
      await assert.rejects(comoAnon(() => db.query(`select * from public.${t}`)), /permission denied/, t);
    }
  });
  it("visitante não escreve direto", async () => {
    await assert.rejects(comoAnon(() => db.query("insert into public.lore_mapas (nome) values ('x')")), /permission denied/);
    await assert.rejects(comoAnon(() => db.query("update public.lore_entregas set revogada_em = null")), /permission denied/);
  });
  it("funções do mestre recusam chave errada ou vazia", async () => {
    for (const chave of ["b".repeat(64), "", null]) {
      await assert.rejects(comoAnon(() => db.query("select public.lore_gm_estado($1)", [chave])), /acesso negado/);
    }
    await assert.rejects(comoAnon(() => db.query("select public.lore_gm_exigir($1)", [CHAVE])), /permission denied/);
  });
  it("estado do mestre não traz hash de token nem conteúdo de anexo", async () => {
    await entregar(lore1, ana);
    const e = await comoAnon(() => gm("lore_gm_estado"));
    assert.equal(e.mapas.length, 1);
    assert.equal(e.lores.find((l) => l.id === lore1).nota_mestre, "SEGREDO");
    assert.ok(e.entregas.length >= 1);
    assert.ok(e.entregas.every((x) => !("token_hash" in x)));
    assert.ok(e.anexos.every((a) => !("arquivo_b64" in a) && !("html_convertido" in a)));
  });
  it("não entrega lore sem anexo principal; hash precisa ter formato sha256", async () => {
    const vazio = await comoAnon(() => gm("lore_gm_salvar", "lore", JSON.stringify({ serie, posicao: 3, codigo_exibido: "A3" })));
    await assert.rejects(entregar(vazio.id, ana), /sem anexo principal/);
    await assert.rejects(comoAnon(() => gm("lore_gm_entregar", JSON.stringify([{ lore: lore1, jogador: ana, token_hash: "curto" }]))), /check/);
  });
  it("reordenar e apagar", async () => {
    await comoAnon(() => gm("lore_gm_reordenar", "lore", `{${lore2},${lore1}}`));
    const e = await comoAnon(() => gm("lore_gm_estado"));
    assert.equal(e.lores.find((l) => l.id === lore2).posicao, 1);
    await comoAnon(() => gm("lore_gm_reordenar", "lore", `{${lore1},${lore2}}`));
  });
});

describe("lores.sql: token do jogador", () => {
  it("token inválido ou malformado: null (página neutra)", async () => {
    assert.equal(await abrir(gerarToken(webcrypto)), null);
    assert.equal(await abrir("curto"), null);
    assert.equal(await abrir(null), null);
  });
  it("primeiro acesso vem selado; romper registra aberta_em e mostra as duas páginas", async () => {
    const { token, id } = await entregar(lore1, ana, { avisar_ao_abrir: true });
    const selado = await abrir(token);
    assert.equal(selado.selado, true);
    assert.equal(selado.paginas, undefined);
    const aberto = await abrir(token, null, true);
    assert.equal(aberto.selado, false);
    assert.deepEqual(aberto.paginas.map((p) => p.tipo), ["principal", "mecanica"]);
    assert.equal(aberto.paginas[0].html, "<p>Memória A1</p>");
    assert.equal(aberto.paginas[0].b64, null); // docx: só o HTML
    assert.equal(aberto.paginas[1].b64, "JVBERi0=");
    const e = await comoAnon(() => gm("lore_gm_estado"));
    assert.ok(e.entregas.find((x) => x.id === id).aberta_em);
  });
  it("jogador nunca vê nota do mestre, gatilho, código, série ou alma (a menos que o mestre marque)", async () => {
    const { token } = await entregar(lore1, ana);
    const r = await abrir(token, null, true);
    const texto = JSON.stringify(r);
    for (const proibido of ["SEGREDO", "no poço", "Soldado", "\"A1\""]) assert.ok(!texto.includes(proibido), proibido);
    await comoAnon(() => gm("lore_gm_salvar", "lore", JSON.stringify({ id: lore1, serie, posicao: 1, codigo_exibido: "A1", nota_mestre: "SEGREDO", gatilho: "no poço", revelar_codigo: true, revelar_alma: true })));
    const r2 = await abrir(token);
    assert.equal(r2.codigo, "A1");
    assert.equal(r2.alma, "Soldado");
    assert.equal(r2.serie, null);
    assert.equal(r2.gatilho, null);
    assert.ok(!JSON.stringify(r2).includes("SEGREDO"));
    await comoAnon(() => gm("lore_gm_salvar", "lore", JSON.stringify({ id: lore1, serie, posicao: 1, codigo_exibido: "A1", nota_mestre: "SEGREDO", gatilho: "no poço" })));
  });
  it("expiração: link vencido não abre", async () => {
    const { token } = await entregar(lore2, ana, { expira_em: new Date(Date.now() - 1000).toISOString() });
    assert.equal(await abrir(token), null);
    const ok = await entregar(lore2, ana, { expira_em: new Date(Date.now() + 3600e3).toISOString() });
    assert.equal((await abrir(ok.token)).selado, true);
  });
  it("revogação: para de funcionar na hora", async () => {
    const { token, id } = await entregar(lore2, bia);
    assert.ok(await abrir(token));
    await comoAnon(() => gm("lore_gm_revogar", id));
    assert.equal(await abrir(token), null);
    assert.equal(await abrir(token, null, true), null);
  });
  it("uso único: vale só durante a janela depois de romper o selo", async () => {
    const { token, id } = await entregar(lore2, bia, { uso_unico: true });
    assert.equal((await abrir(token)).selado, true); // olhar o selo não gasta
    assert.equal((await abrir(token, null, true)).selado, false);
    assert.ok(await abrir(token)); // ainda dentro da janela
    await db.query("update public.lore_entregas set aberta_em = now() - interval '31 minutes' where id = $1", [id]);
    assert.equal(await abrir(token), null);
  });
  it("isolamento: com o token de um jogador não se abre a entrega de outro", async () => {
    const daAna = await entregar(lore1, ana);
    const daBia = await entregar(lore2, bia);
    assert.equal(await abrir(daAna.token, daBia.id, true), null);
    assert.equal(await abrir(daBia.token, daAna.id), null);
    const r = await abrir(daAna.token);
    assert.ok(r.fragmentos.length >= 1);
    const idsBia = new Set((await comoAnon(() => gm("lore_gm_estado"))).entregas.filter((x) => x.jogador === bia).map((x) => x.id));
    assert.ok(r.fragmentos.every((f) => !idsBia.has(f.entrega)));
  });
  it("meus fragmentos: abre outro fragmento do mesmo jogador pelo id, nunca os revogados", async () => {
    const um = await entregar(lore1, ana);
    const dois = await entregar(lore2, ana);
    const outro = await abrir(um.token, dois.id, true);
    assert.equal(outro.entrega, dois.id);
    assert.equal(outro.paginas[0].html, "<p>Memória A2</p>");
    await comoAnon(() => gm("lore_gm_revogar", dois.id));
    assert.equal(await abrir(um.token, dois.id), null);
    assert.ok(!(await abrir(um.token)).fragmentos.some((f) => f.entrega === dois.id));
    assert.ok((await abrir(um.token)).fragmentos.every((f) => Object.keys(f).sort().join() === "aberto,codigo,entrega,recebido_em,rotulo"));
  });
});

describe("lores.sql: classificações (de quem é cada lore)", () => {
  it("o mestre marca donos; ids que não são classificação são ignorados; apagar a classificação limpa o lore", async () => {
    const r = await comoAnon(() => gm("lore_gm_classificar", lore2, [ana, bia, ana, "00000000-0000-0000-0000-000000000000"]));
    assert.deepEqual([...r.classificacoes].sort(), [ana, bia].sort());
    // salvar o lore (renomear etc.) não apaga os donos
    await comoAnon(() => gm("lore_gm_salvar", "lore", JSON.stringify({ id: lore2, serie, posicao: 2, codigo_exibido: "A2" })));
    const est = await comoAnon(() => gm("lore_gm_estado", "dod"));
    assert.equal(est.lores.find((l) => l.id === lore2).classificacoes.length, 2);
    const tmp = (await comoAnon(() => gm("lore_gm_salvar", "jogador", JSON.stringify({ nome: "Temporária" })))).id;
    await comoAnon(() => gm("lore_gm_classificar", lore2, [ana, tmp]));
    await comoAnon(() => gm("lore_gm_apagar", "jogador", tmp));
    const depois = await comoAnon(() => gm("lore_gm_estado", "dod"));
    assert.deepEqual(depois.lores.find((l) => l.id === lore2).classificacoes, [ana]);
  });
  it("sem a chave, ninguém classifica", async () => {
    await assert.rejects(comoAnon(() => valor("select public.lore_gm_classificar($1, $2, $3) as r", ["b".repeat(64), lore2, [ana]])), /acesso negado/);
  });
});

describe("lores.sql: lores como arquivos (mapa, dono, quem já recebeu)", () => {
  it("visitante não lê lore_arquivos", async () => {
    await assert.rejects(comoAnon(() => db.query("select * from public.lore_arquivos")), /permission denied/);
  });
  it("anexos antigos viram arquivos uma vez só (rodar o SQL de novo não duplica)", async () => {
    await db.exec(SQL);
    await db.exec(SQL);
    const r = await db.query("select count(*)::int n from public.lore_arquivos where origem is not null");
    assert.equal(r.rows[0].n, 3); // a1, a2 e a 2ª página de a1
    const t = (await db.query("select titulo from public.lore_arquivos where origem is not null order by titulo")).rows.map((x) => x.titulo);
    assert.deepEqual(t, ["A1", "A1 (2ª página)", "A2"]);
  });
  it("sobe, lista sem o conteúdo, organiza, baixa e apaga", async () => {
    const a = await comoAnon(() => gm("lore_gm_arquivo_enviar", JSON.stringify({ titulo: "Lore a1 Soldado", nome_arquivo: "Lore a1 Soldado.docx", mime: "application/x", mapa }), "UEsDBAo="));
    assert.equal(a.arquivo_b64, undefined);
    assert.equal(a.mapa, mapa);
    const lista = await comoAnon(() => gm("lore_gm_arquivos", "dod"));
    assert.ok(lista.arquivos.every((x) => x.arquivo_b64 === undefined));
    assert.ok(lista.mapas.some((m) => m.id === mapa) && lista.jogadores.some((j) => j.id === ana));
    const s = await comoAnon(() => gm("lore_gm_arquivo_salvar", JSON.stringify({ id: a.id, dono: ana, recebido_por: [ana, bia, ana, "00000000-0000-0000-0000-000000000000"] })));
    assert.equal(s.dono, ana);
    assert.deepEqual([...s.recebido_por].sort(), [ana, bia].sort());
    assert.equal(s.mapa, mapa); // o que não veio fica como estava
    const b = await comoAnon(() => gm("lore_gm_arquivo_baixar", a.id));
    assert.deepEqual(b, { nome_arquivo: "Lore a1 Soldado.docx", mime: "application/x", arquivo_b64: "UEsDBAo=" });
    const sem = await comoAnon(() => gm("lore_gm_arquivo_salvar", JSON.stringify({ id: a.id, mapa: "" })));
    assert.equal(sem.mapa, null);
    await comoAnon(() => gm("lore_gm_arquivo_apagar", a.id));
    assert.equal(await comoAnon(() => gm("lore_gm_arquivo_baixar", a.id)), null);
  });
  it("guarda a prévia ao subir e ao salvar, e ela vem na lista", async () => {
    const a = await comoAnon(() => gm("lore_gm_arquivo_enviar", JSON.stringify({ titulo: "p", previa: "data:image/jpeg;base64,AAA" }), "eA=="));
    assert.equal(a.previa, "data:image/jpeg;base64,AAA");
    const s2 = await comoAnon(() => gm("lore_gm_arquivo_salvar", JSON.stringify({ id: a.id, titulo: "q" })));
    assert.equal(s2.previa, "data:image/jpeg;base64,AAA"); // o que não veio fica
    await comoAnon(() => gm("lore_gm_arquivo_salvar", JSON.stringify({ id: a.id, previa: "data:image/jpeg;base64,BBB" })));
    const x = (await comoAnon(() => gm("lore_gm_arquivos", "dod"))).arquivos.find((y) => y.id === a.id);
    assert.equal(x.previa, "data:image/jpeg;base64,BBB");
    const d = await comoAnon(() => gm("lore_gm_arquivo_salvar", JSON.stringify({ id: a.id, dono_nome: "  O Soldado  " })));
    assert.equal(d.dono_nome, "O Soldado");
    const n = await comoAnon(() => gm("lore_gm_arquivo_enviar", JSON.stringify({ titulo: "n", dono_nome: "Lorde Pedreira" }), "eA=="));
    assert.equal(n.dono_nome, "Lorde Pedreira");
    await comoAnon(() => gm("lore_gm_arquivo_apagar", n.id));
    await comoAnon(() => gm("lore_gm_arquivo_apagar", a.id));
  });
  it("apagar um jogador tira ele do dono e de quem recebeu", async () => {
    const tmp = (await comoAnon(() => gm("lore_gm_salvar", "jogador", JSON.stringify({ nome: "Cora" })))).id;
    const a = await comoAnon(() => gm("lore_gm_arquivo_enviar", JSON.stringify({ titulo: "x", dono: tmp }), "eA=="));
    await comoAnon(() => gm("lore_gm_arquivo_salvar", JSON.stringify({ id: a.id, recebido_por: [tmp, ana] })));
    await comoAnon(() => gm("lore_gm_apagar", "jogador", tmp));
    const x = (await comoAnon(() => gm("lore_gm_arquivos", "dod"))).arquivos.find((y) => y.id === a.id);
    assert.equal(x.dono, null);
    assert.deepEqual(x.recebido_por, [ana]);
  });
  it("sem a chave certa, nada", async () => {
    for (const [fn, args] of [["lore_gm_arquivos", ["dod"]], ["lore_gm_arquivo_baixar", ["00000000-0000-0000-0000-000000000000"]], ["lore_gm_arquivo_enviar", ["{}", "eA=="]]]) {
      await assert.rejects(comoAnon(() => valor(`select public.${fn}($1${args.map((_, i) => `, $${i + 2}`).join("")}) as r`, ["b".repeat(64), ...args])), /acesso negado/, fn);
    }
    await assert.rejects(comoAnon(() => valor("select public.lore_validos($1) as r", [[ana]])), /permission denied/);
  });
});
