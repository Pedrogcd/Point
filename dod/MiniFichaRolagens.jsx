import React, { createContext, useContext, useState } from "react";
import { rolarAtaqueCompleto } from "./FichasDod.jsx";
import { ATRIBUTOS as ATR_SKY, valorDoAtributo, expressaoDoTeste, rotuloDoTeste, partesDoTeste, bonusDeAtaque } from "./skyfall.js";
import { ataquesEquipados } from "./equipamento.js";

// 11/12: a mini ficha da Mesa rola testes e ataques no chat e mostra a
// conta dissecada (a mesma da ficha). rolarNoChat vem do DodApp.
export const RolagemDod = createContext(null);
export function RolagensNaMiniFicha({ f }) {
  const ctx = useContext(RolagemDod);
  const [vant, setVant] = useState("");
  const [ultimo, setUltimo] = useState(null);
  if (!ctx) return null;
  const { rolarNoChat, gm } = ctx;
  const sin = (v) => (v > 0 ? `+${v}` : `${v}`);
  const ataques = ataquesEquipados(f).ativos.map((a) => ({ ...a, arma: true }));
  async function teste(atributo) {
    const rot = rotuloDoTeste({ atributo, vantagem: vant });
    const r = await rolarNoChat(f, expressaoDoTeste(f, { atributo, vantagem: vant }), rot, { gm, detalhe: partesDoTeste(f, { atributo, vantagem: vant }) });
    if (r) setUltimo({ nome: rot, total: r.total, natural: r.natural, linhas: [`${r.detalheTexto} = ${r.total}`] });
  }
  async function atacar(a) {
    const r = await rolarAtaqueCompleto({ f, atk: a, nome: a.nome, vantagem: vant, rolarNoChat, gm, arma: true });
    if (r) setUltimo({ nome: a.nome, total: r.acerto, natural: r.nat === "critico" ? 20 : r.nat === "erro" ? 1 : null, dano: r.dano,
      linhas: [r.detAcerto && `acerto: ${r.detAcerto} = ${r.acerto}`, r.detDano && `dano: ${r.detDano} = ${r.dano}`].filter(Boolean) });
  }
  const bt = (on = false) => ({ padding: "3px 7px", borderRadius: 6, border: "1px solid #C9B78E", background: on ? "#8A6A2E" : "#FBF7EE", color: on ? "#FBF7EE" : "#2B2116", cursor: "pointer", fontSize: 12, fontFamily: "'Spectral', serif" });
  return (
    <div data-rolagens-mini style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid #C9B78E", display: "grid", gap: 6, fontSize: 12.5 }}>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        <strong style={{ fontSize: 10.5, letterSpacing: 0.6, color: "#6B5D45", marginRight: 4 }}>ROLAR</strong>
        {[["", "Normal"], ["vantagem", "Vantagem"], ["desvantagem", "Desvantagem"]].map(([id, nome]) => (
          <button key={id || "normal"} type="button" aria-pressed={vant === id} onClick={() => setVant(id)} style={bt(vant === id)}>{nome}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {ATR_SKY.map((a) => <button key={a.id} type="button" aria-label={`Teste de ${a.nome}`} onClick={() => teste(a.id)} style={bt()}>{a.sigla} {sin(valorDoAtributo(f, a.id))}</button>)}
      </div>
      {ataques.length > 0 && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {ataques.map((a) => <button key={a.id} type="button" aria-label={`Atacar com ${a.nome}`} onClick={() => atacar(a)} style={{ ...bt(), borderColor: "#A2432F", color: "#A2432F" }}>{a.nome} {sin(bonusDeAtaque(f, a))}</button>)}
        </div>
      )}
      {ultimo && (
        <div data-detalhe-da-rolagem style={{ background: "#EADFC4", borderRadius: 8, padding: "6px 8px", display: "grid", gap: 2 }}>
          <div>{ultimo.nome}: <strong style={{ fontSize: 16, color: ultimo.natural === 20 ? "#6B3FA0" : ultimo.natural === 1 ? "#A2432F" : "#2B2116" }}>{ultimo.total}</strong>{ultimo.dano != null ? ` (dano ${ultimo.dano})` : ""}{ultimo.natural === 20 ? " · crítico!" : ultimo.natural === 1 ? " · erro crítico" : ""}</div>
          {ultimo.linhas.map((l, i) => <div key={i} style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11 }}>{l}</div>)}
        </div>
      )}
    </div>
  );
}

