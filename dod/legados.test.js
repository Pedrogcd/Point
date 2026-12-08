import assert from "node:assert/strict";
import { HABILIDADES_DE_LEGADO, MALDICOES_DO_CATALOGO, PAGINA_DO_LEGADO, herancasDoLegado, gruposDoLegado, legadoParaFicha } from "./legados.js";
import { LEGADOS, MALDICOES } from "./skyfall.js";
import { sincronizarHabilidades, habilidadesAutomaticas, resumoAutomatico } from "./progressao.js";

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

console.log(`legados.test.js: ${n} ok`);
