// Portal de entrada (08/12, pedido do Pedro): ao abrir o site, escolher
// entre o Point (Amaranth, 3d10) e o Dance of the Dead (Skyfall), entrando
// como jogador ou como GM (com a senha). Duas metades, cada uma com a cara
// do seu site. Um link com ?site= pula o portal (main.jsx).
import React, { useState } from "react";
import { Skull, Crown, ArrowRight, Lock, Check } from "lucide-react";
import { senhaGmConfere, gmLiberadoNoNavegador, liberarGmComSenha } from "./gmSenha.js";
import { CHAVE_MODO } from "./mundo.js";

export const CHAVE_MODO_DOD = "dod-modo-visao";
// Onde cada site guarda "Jogador" ou "GM" (lido quando o site monta).
export function salvarModoDoSite(site, modo, storage = globalThis.localStorage) {
  const chave = site === "dod" ? CHAVE_MODO_DOD : CHAVE_MODO;
  try { storage?.setItem(chave, modo === "gm" ? "gm" : "jogador"); } catch (e) { /* ok */ }
}

const SITES = {
  point: {
    nome: "POINT", sobre: "UNIVERSO AMARANTH", sistema: "Sistema 3d10",
    texto: "Reinos, cidades, ofícios e as fichas dos grupos de Amaranth.",
    fundo: "radial-gradient(120% 90% at 30% 15%, #6B5590 0%, #4B3B6B 45%, #2A2040 100%)",
    titulo: "#F0D98C", texto1: "#EFE6F7", texto2: "#CDBFE0", destaque: "#D9B45A", botaoTexto: "#2B2116",
    fonteCorpo: "'Spectral', serif",
  },
  dod: {
    nome: "DANCE OF THE DEAD", sobre: "MESA · SKYFALL RPG", sistema: "Sistema Skyfall (d20)",
    texto: "Uma mesa de fantasia trágica: fichas Skyfall, mesa ao vivo e compêndio.",
    fundo: "radial-gradient(120% 90% at 75% 10%, #3B2E52 0%, #1E1A28 50%, #0F0D15 100%)",
    titulo: "#ECE4D3", texto1: "#ECE4D3", texto2: "#B9AF9C", destaque: "#D9A441", botaoTexto: "#15121C",
    fonteCorpo: "'Spectral', serif",
  },
};

function EmblemaPoint({ tamanho = 92 }) {
  // O mesmo "P" quadriculado do ícone do app, dentro do anel dourado.
  const q = [[30, 22], [38, 22], [46, 22], [54, 22], [30, 30], [62, 30], [30, 38], [62, 38], [30, 46], [38, 46], [46, 46], [54, 46], [30, 54], [30, 62], [30, 70]];
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 100 100" aria-hidden="true" style={{ filter: "drop-shadow(0 6px 18px #00000055)" }}>
      <circle cx="50" cy="50" r="47" fill="#2B2116" />
      <circle cx="50" cy="50" r="41" fill="none" stroke="#C9A24A" strokeWidth="5" />
      {q.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" fill="#F3E9D2" />)}
    </svg>
  );
}
function EmblemaDod({ tamanho = 92 }) {
  return (
    <div aria-hidden="true" style={{ position: "relative", width: tamanho, height: tamanho, filter: "drop-shadow(0 6px 18px #00000088)" }}>
      <svg width={tamanho} height={tamanho} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="portal-lua" cx="40%" cy="40%" r="60%"><stop offset="0%" stopColor="#F4EBD6" /><stop offset="100%" stopColor="#C9B98F" /></radialGradient>
        </defs>
        <circle cx="50" cy="50" r="47" fill="#15121C" stroke="#D9A441" strokeWidth="3" />
        <circle cx="50" cy="50" r="34" fill="url(#portal-lua)" />
        <circle cx="62" cy="42" r="30" fill="#15121C" />
      </svg>
      <Skull size={tamanho * 0.34} color="#D9A441" style={{ position: "absolute", left: tamanho * 0.2, top: tamanho * 0.33 }} />
    </div>
  );
}

function Metade({ id, ultimo, onEntrar }) {
  const s = SITES[id];
  const [pedindoSenha, setPedindoSenha] = useState(false);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [conferindo, setConferindo] = useState(false);
  const [foco, setFoco] = useState(false);
  const liberado = gmLiberadoNoNavegador();
  async function entrarGm(ev) {
    ev?.preventDefault();
    if (liberado) { onEntrar(id, "gm"); return; }
    if (!pedindoSenha) { setPedindoSenha(true); return; }
    setConferindo(true);
    const ok = await senhaGmConfere(senha);
    setConferindo(false);
    if (ok) { await liberarGmComSenha(senha); onEntrar(id, "gm"); } else { setErro("Senha incorreta."); setSenha(""); }
  }
  return (
    <section aria-label={id === "dod" ? "Dance of the Dead" : "Point"} data-portal={id}
      onMouseEnter={() => setFoco(true)} onMouseLeave={() => setFoco(false)}
      style={{ position: "relative", flex: foco ? 1.12 : 1, transition: "flex .45s ease", minHeight: "min(100svh, 760px)", background: s.fundo, display: "flex", alignItems: "center", justifyContent: "center", padding: "64px 24px 48px", overflow: "hidden" }}>
      {/* textura sutil */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: 0.08, background: "repeating-linear-gradient(45deg, #fff 0 1px, transparent 1px 9px)" }} />
      <div style={{ position: "relative", width: "min(380px, 100%)", display: "grid", justifyItems: "center", gap: 14, textAlign: "center" }}>
        <span style={{ visibility: ultimo ? "visible" : "hidden", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, letterSpacing: 2, color: s.texto2, border: `1px solid ${s.texto2}66`, borderRadius: 999, padding: "3px 10px" }}>ÚLTIMA MESA</span>
        {id === "dod" ? <EmblemaDod /> : <EmblemaPoint />}
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 4, color: s.texto2 }}>{s.sobre}</div>
        <h2 style={{ margin: 0, fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: id === "dod" ? "clamp(26px, 3.4vw, 38px)" : "clamp(40px, 5vw, 58px)", letterSpacing: id === "dod" ? 4 : 10, color: s.titulo, lineHeight: 1.1, textShadow: "0 2px 14px #00000055" }}>{s.nome}</h2>
        <p style={{ margin: 0, fontFamily: s.fonteCorpo, fontStyle: "italic", fontSize: 15.5, lineHeight: 1.55, color: s.texto1, maxWidth: 320 }}>{s.texto}</p>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 1.5, color: s.destaque }}>{s.sistema.toUpperCase()}</div>

        <button type="button" onClick={() => onEntrar(id, "jogador")} aria-label={`Entrar no ${id === "dod" ? "DoD" : "Point"}`}
          style={{ marginTop: 10, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "14px 20px", borderRadius: 12, border: "none", cursor: "pointer", background: s.destaque, color: s.botaoTexto, fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: 16, letterSpacing: 2, boxShadow: "0 10px 26px #00000044" }}>
          Entrar <ArrowRight size={18} />
        </button>

        <form onSubmit={entrarGm} style={{ width: "100%", display: "grid", gap: 8 }}>
          {pedindoSenha && !liberado && (
            <div style={{ display: "flex", gap: 6 }}>
              <input type="password" autoFocus value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }} placeholder="Senha de GM" aria-label={`Senha de GM do ${id === "dod" ? "DoD" : "Point"}`}
                style={{ flex: 1, minWidth: 0, padding: "10px 12px", borderRadius: 10, border: `1px solid ${s.texto2}88`, background: "#00000033", color: s.texto1, fontSize: 14, outline: "none" }} />
              <button type="submit" disabled={!senha || conferindo} aria-label="Confirmar senha" style={{ padding: "0 14px", borderRadius: 10, border: "none", background: s.destaque, color: s.botaoTexto, cursor: "pointer" }}><Check size={16} /></button>
            </div>
          )}
          {erro && <div role="alert" style={{ color: "#F2A0A8", fontSize: 12.5, fontFamily: s.fonteCorpo }}>{erro}</div>}
          {!(pedindoSenha && !liberado) && (
            <button type="submit" aria-label={`Entrar como GM no ${id === "dod" ? "DoD" : "Point"}`}
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 16px", borderRadius: 12, cursor: "pointer", background: "transparent", border: `1px solid ${s.texto2}88`, color: s.texto1, fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.5 }}>
              <Crown size={15} color={s.destaque} /> Entrar como GM {!liberado && <Lock size={12} style={{ opacity: 0.7 }} />}
            </button>
          )}
        </form>
      </div>
    </section>
  );
}

export default function Portal({ ultimo, onEntrar }) {
  return (
    <div data-portal-raiz style={{ minHeight: "100svh", background: "#0F0D15", display: "flex", flexDirection: "column" }}>
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Spectral:ital,wght@0,400;0,500;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap'); body { margin: 0; } @media (max-width: 760px) { [data-portal-metades] { flex-direction: column !important; } [data-portal] { min-height: auto !important; flex: none !important; } }"}</style>
      <header style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 2, textAlign: "center", padding: "16px 16px 0", pointerEvents: "none" }}>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 5, color: "#ECE4D3AA" }}>ESCOLHA A SUA MESA</div>
      </header>
      <div data-portal-metades style={{ flex: 1, display: "flex" }}>
        <Metade id="point" ultimo={ultimo === "point"} onEntrar={onEntrar} />
        <div aria-hidden="true" style={{ width: 2, background: "linear-gradient(180deg, transparent, #D9A44188, transparent)" }} />
        <Metade id="dod" ultimo={ultimo === "dod"} onEntrar={onEntrar} />
      </div>
      <footer style={{ textAlign: "center", padding: "10px 16px 14px", fontFamily: "'Spectral', serif", fontStyle: "italic", fontSize: 12.5, color: "#B9AF9C", background: "#0F0D15" }}>
        Dá para trocar depois pelo botão ao lado do nome do site.
      </footer>
    </div>
  );
}
