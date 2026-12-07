// Qual site abre (07/12, pedido do Pedro): o Point (Amaranth, sistema 3d10)
// ou o Dance of the Dead (DoD, sistema Skyfall RPG) — dois sites separados
// no mesmo endereço. O botão ao lado do nome troca; a escolha fica no
// navegador e o link "?site=dod" abre direto no DoD.
export const CHAVE_SITE = "point-site-ativo";
export const SITES = ["point", "dod"];

export function siteDaUrl(search) {
  try {
    const v = new URLSearchParams(search || "").get("site");
    return SITES.includes(v) ? v : null;
  } catch (e) { return null; }
}

export function lerSiteAtivo({ search = "", storage = globalThis.localStorage } = {}) {
  const daUrl = siteDaUrl(search);
  if (daUrl) return daUrl;
  try {
    const salvo = storage?.getItem(CHAVE_SITE);
    return SITES.includes(salvo) ? salvo : "point";
  } catch (e) { return "point"; }
}

export function salvarSiteAtivo(site, storage = globalThis.localStorage) {
  if (!SITES.includes(site)) return;
  try { storage?.setItem(CHAVE_SITE, site); } catch (e) { /* sem storage: só nesta aba */ }
}

// Endereço com ?site= trocado (o resto da busca e o #hash ficam).
export function urlComSite(href, site) {
  const u = new URL(href);
  if (site === "point") u.searchParams.delete("site"); else u.searchParams.set("site", site);
  if (site !== "point") u.hash = "";
  return u.toString();
}
