import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./point-amaranth-app.jsx";
import DodApp from "./DodApp.jsx";
import PlayerPlaylist from "./PlayerPlaylist.jsx";
import Portal, { salvarModoDoSite } from "./Portal.jsx";
import { lerSiteAtivo, salvarSiteAtivo, urlComSite, siteDaUrl } from "./siteAtivo.js";

// 07/12: dois sites no mesmo endereço — o Point e o Dance of the Dead
// (siteAtivo.js). Só o escolhido é montado: o DoD não carrega nada do Point.
// 08/12: sem ?site= no link, abre primeiro o Portal (Point ou DoD, como
// jogador ou GM).
function Raiz() {
  const [site, setSite] = useState(() => lerSiteAtivo({ search: window.location.search }));
  const [noPortal, setNoPortal] = useState(() => {
    if (siteDaUrl(window.location.search)) return false;
    // Recarregar a página na mesma aba não volta ao portal.
    try { return sessionStorage.getItem("point-portal-visto") !== "1"; } catch (e) { return true; }
  });
  const trocar = (novo) => {
    salvarSiteAtivo(novo);
    setNoPortal(false);
    try { sessionStorage.setItem("point-portal-visto", "1"); } catch (e) { /* ok */ }
    try { window.history.replaceState(null, "", urlComSite(window.location.href, novo)); } catch (e) { /* ok */ }
    window.scrollTo(0, 0);
    setSite(novo);
  };
  if (noPortal) {
    return <Portal ultimo={site} onEntrar={(novo, modo) => { salvarModoDoSite(novo, modo); trocar(novo); setNoPortal(false); }} />;
  }
  return (
    <>
      {site === "dod" ? <DodApp onTrocarSite={trocar} /> : <App onTrocarSite={trocar} />}
      <PlayerPlaylist key={site} site={site} />
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Raiz />
  </React.StrictMode>
);
