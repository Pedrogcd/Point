import { useEffect, useRef } from "react";

// 16/12: o botão "voltar" do navegador anda dentro do site (abas e fichas
// abertas) em vez de sair dele. Cada mudança de navegação vira uma entrada
// no histórico (pushState) e o popstate devolve o estado guardado.
// `chave` separa os sites (Point e DoD) no mesmo history.state.

export function mesmoEstado(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

// Junta o estado de navegação ao history.state atual sem apagar as outras chaves.
export function comNavegacao(estadoAtual, chave, nav) {
  const base = estadoAtual && typeof estadoAtual === "object" ? estadoAtual : {};
  return { ...base, [chave]: nav };
}

export function navDoHistorico(estadoHistorico, chave) {
  const nav = estadoHistorico && typeof estadoHistorico === "object" ? estadoHistorico[chave] : null;
  return nav && typeof nav === "object" ? nav : null;
}

export function useHistoricoDeNavegacao(chave, estado, aplicar) {
  const ultimo = useRef(estado);
  const aplicarRef = useRef(aplicar);
  aplicarRef.current = aplicar;
  useEffect(() => {
    if (typeof window === "undefined" || !window.history) return undefined;
    // Recarregar (ou voltar de outro site) restaura onde estava.
    const salvo = navDoHistorico(window.history.state, chave);
    if (salvo && !mesmoEstado(salvo, ultimo.current)) {
      ultimo.current = salvo;
      aplicarRef.current(salvo);
    } else {
      try { window.history.replaceState(comNavegacao(window.history.state, chave, ultimo.current), ""); } catch (e) { /* ok */ }
    }
    function onPop(ev) {
      const nav = navDoHistorico(ev.state, chave);
      if (!nav || mesmoEstado(nav, ultimo.current)) return;
      ultimo.current = nav;
      aplicarRef.current(nav);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [chave]);
  const serial = JSON.stringify(estado);
  useEffect(() => {
    if (typeof window === "undefined" || !window.history) return;
    if (mesmoEstado(estado, ultimo.current)) return;
    ultimo.current = estado;
    const { pathname, search, hash } = window.location;
    try { window.history.pushState(comNavegacao(window.history.state, chave, estado), "", pathname + search + hash); } catch (e) { /* ok */ }
  }, [serial, chave]); // eslint-disable-line react-hooks/exhaustive-deps
}
