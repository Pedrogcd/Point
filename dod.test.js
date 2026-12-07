// Dance of the Dead (07/12): troca de site e página do DoD sem nada do Point.
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { loadAppModule } from "./renderTestUtils.js";
import { lerSiteAtivo, salvarSiteAtivo, siteDaUrl, urlComSite, CHAVE_SITE } from "./siteAtivo.js";

function memoria() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

describe("Troca de site (Point / DoD)", () => {
  it("padrão Point; ?site=dod abre o DoD; escolha fica no navegador", () => {
    const st = memoria();
    assert.equal(lerSiteAtivo({ search: "", storage: st }), "point");
    assert.equal(lerSiteAtivo({ search: "?site=dod", storage: st }), "dod");
    salvarSiteAtivo("dod", st);
    assert.equal(st.getItem(CHAVE_SITE), "dod");
    assert.equal(lerSiteAtivo({ search: "", storage: st }), "dod");
    assert.equal(lerSiteAtivo({ search: "?site=point", storage: st }), "point");
    assert.equal(siteDaUrl("?site=xyz"), null);
  });
  it("urlComSite troca só o parâmetro", () => {
    assert.equal(urlComSite("https://x.io/Point/?a=1#ficha-1", "dod"), "https://x.io/Point/?a=1&site=dod");
    assert.equal(urlComSite("https://x.io/Point/?site=dod", "point"), "https://x.io/Point/");
  });
});

describe("Página do DoD", () => {
  let DodApp;
  before(async () => { DodApp = (await loadAppModule(path.resolve("DodApp.jsx"))).default; });
  it("renderiza o DoD com Skyfall e sem fichas ou nomes do Point", () => {
    const html = renderToStaticMarkup(React.createElement(DodApp, { onTrocarSite: () => {} }));
    assert.match(html, /DANCE OF THE DEAD/);
    assert.match(html, /SKYFALL RPG/);
    for (const termo of ["Amaranth", "Grupo C", "Kiryu", "Almah", "Hetalion", "Suth"]) assert.ok(!html.includes(termo), termo);
  });
});
