import React, { useEffect, useState } from "react";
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
    // 16/12: trocar de site vira uma entrada no histórico (o "voltar" volta ao outro site).
    try {
      const url = urlComSite(window.location.href, novo);
      if (siteDaUrl(window.location.search) && siteDaUrl(window.location.search) !== novo) window.history.pushState({}, "", url);
      else window.history.replaceState(window.history.state, "", url);
    } catch (e) { /* ok */ }
    window.scrollTo(0, 0);
    setSite(novo);
  };
  useEffect(() => {
    const onPop = () => {
      const daUrl = siteDaUrl(window.location.search);
      if (!daUrl) return;
      setNoPortal(false);
      setSite((atual) => { if (atual === daUrl) return atual; salvarSiteAtivo(daUrl); return daUrl; });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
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

// 10/12: versão nova do site. O service worker (autoUpdate) assume a página
// sem recarregar, então quem abria o site via a versão antiga até o próximo
// F5. Agora: se a versão nova chega logo ao abrir, recarrega sozinho; se
// chega com o site já em uso, aparece um aviso com "Atualizar" (não recarrega
// no meio de uma edição). Procura versão nova a cada 30 minutos.
if ("serviceWorker" in navigator) {
  const abertoEm = Date.now();
  const tinhaControle = !!navigator.serviceWorker.controller;
  let avisado = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!tinhaControle || avisado) return;
    avisado = true;
    if (Date.now() - abertoEm < 15000) { window.location.reload(); return; }
    const aviso = document.createElement("div");
    aviso.setAttribute("role", "status");
    aviso.setAttribute("data-versao-nova", "");
    aviso.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;display:flex;gap:10px;align-items:center;padding:10px 14px;border-radius:10px;background:#2B2116;color:#F3E9D2;font:14px 'Spectral',serif;box-shadow:0 6px 20px #0006";
    aviso.textContent = "Tem versão nova do site.";
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Atualizar";
    botao.style.cssText = "border:1px solid #C8A45A;background:#C8A45A;color:#2B2116;border-radius:8px;padding:5px 12px;cursor:pointer;font:600 13px 'Cinzel',serif";
    botao.onclick = () => window.location.reload();
    aviso.appendChild(botao);
    document.body.appendChild(aviso);
  });
  navigator.serviceWorker.ready.then((reg) => setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000)).catch(() => {});
}
