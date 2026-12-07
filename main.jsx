import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./point-amaranth-app.jsx";
import DodApp from "./DodApp.jsx";
import { lerSiteAtivo, salvarSiteAtivo, urlComSite } from "./siteAtivo.js";

// 07/12: dois sites no mesmo endereço — o Point e o Dance of the Dead
// (siteAtivo.js). Só o escolhido é montado: o DoD não carrega nada do Point.
function Raiz() {
  const [site, setSite] = useState(() => lerSiteAtivo({ search: window.location.search }));
  const trocar = (novo) => {
    salvarSiteAtivo(novo);
    try { window.history.replaceState(null, "", urlComSite(window.location.href, novo)); } catch (e) { /* ok */ }
    window.scrollTo(0, 0);
    setSite(novo);
  };
  return site === "dod" ? <DodApp onTrocarSite={trocar} /> : <App onTrocarSite={trocar} />;
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Raiz />
  </React.StrictMode>
);
