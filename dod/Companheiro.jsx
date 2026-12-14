// 14/12: companheiro animal do Mestre das Feras — ficha resumida da fera
// (usada no pop-up da ficha e no pop-up do token na Mesa).
import React, { useState } from "react";
import { expressaoDoDanoDaFera } from "./companheiros.js";
import { ATRIBUTOS } from "./skyfall.js";

const sinal = (v) => (v > 0 ? `+${v}` : `${v}`);

// cor = { texto, suave, linha, destaque }
// compacto: passivas, benefício e aviso ficam atrás de "ver mais".
// rolar(expressao, rotulo): ações viram botões de ataque e dano.
export function FichaDaFera({ fera, cor, mestre = true, compacto = false, rolar = null, nome = null }) {
  const [mais, setMais] = useState(false);
  if (!fera) return null;
  const detalhes = !compacto || mais;
  const bt = { padding: "1px 7px", borderRadius: 6, border: `1px solid ${cor.destaque}`, background: "transparent", color: cor.destaque, cursor: "pointer", fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace" };
  const quem = nome || fera.nome;
  const titulo = { fontSize: 10.5, fontWeight: 700, letterSpacing: 0.8, color: cor.destaque, margin: "10px 0 4px", textTransform: "uppercase" };
  const item = { fontSize: 12.5, lineHeight: 1.45, color: cor.texto, margin: "2px 0" };
  return (
    <div data-ficha-da-fera={fera.id} style={{ color: cor.texto, fontFamily: "'Spectral', serif" }}>
      <div style={{ fontSize: 12, color: cor.suave }}>Fera, {fera.tamanho} · {fera.papel} · ND {fera.nd} · p. {fera.pagina}</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12.5, margin: "8px 0" }}>
        <span>PV <strong>{fera.pv}</strong></span>
        <span data-valor-f title="Número marcado com o ícone “F” na ficha do livro; significado ainda a confirmar">F <strong>{fera.reducao}</strong></span>
        <span>Deslocamento <strong>{fera.desloc}</strong></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "3px 12px", fontSize: 12.5 }}>
        {ATRIBUTOS.map((a) => (
          <div key={a.id} style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px dotted ${cor.linha}` }}>
            <span>{a.sigla} <strong>{sinal(fera.atributos[a.id] ?? 0)}</strong></span><span style={{ color: cor.suave }}>Prot. {fera.protecoes[a.id]}</span>
          </div>
        ))}
      </div>
      {detalhes && fera.passivas.length > 0 && <><div style={titulo}>Passivas</div>{fera.passivas.map((p) => <p key={p} style={item}>{p}</p>)}</>}
      <div style={titulo}>Ações</div>
      {fera.acoes.map((a) => {
        const dano = expressaoDoDanoDaFera(a.dano);
        return (
          <div key={a.nome} data-acao-da-fera={a.nome} style={{ ...item, display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ flex: "1 1 180px" }}><strong>{a.nome}</strong> ({a.tipo}) · {sinal(a.bonus)} vs {a.vs} · {a.alcance}{a.dano !== "—" ? ` · ${a.dano}` : ""}{a.extra ? ` · ${a.extra}` : ""}</span>
            {rolar && <span style={{ display: "flex", gap: 4 }}>
              <button type="button" aria-label={`Rolar ataque: ${a.nome}`} onClick={() => rolar(`1d20+${a.bonus}`, `${quem}: ${a.nome} (ataque vs ${a.vs})`, true)} style={bt}>ataque</button>
              {dano && <button type="button" aria-label={`Rolar dano: ${a.nome}`} onClick={() => rolar(dano, `${quem}: ${a.nome} (dano: ${a.dano})`)} style={bt}>dano</button>}
            </span>}
          </div>
        );
      })}
      {detalhes && fera.bonus.length > 0 && <><div style={titulo}>Ação bônus</div>{fera.bonus.map((p) => <p key={p} style={item}>{p}</p>)}</>}
      {compacto && <button type="button" onClick={() => setMais(!mais)} aria-expanded={mais} style={{ ...bt, border: "none", padding: "4px 0", marginTop: 4 }}>{mais ? "− ver menos" : "+ ver mais (passivas, benefício, Atacar e Machucar)"}</button>}
      {detalhes && mestre && (
        <>
          <div style={titulo}>Para o Mestre das Feras</div>
          <p style={item}><strong>Companheiro:</strong> {fera.companheiro}</p>
          <p style={item}><strong>Atacar e Machucar:</strong> {fera.comando}</p>
        </>
      )}
      {detalhes && <p style={{ ...item, fontSize: 11, color: cor.suave, marginTop: 8 }}>É CRIAÇÃO: não age sozinho em combate (só com “Comandar Companheiro”) e se desloca junto com você. Cargas de vida em 0 ou menos: foge; volta no descanso.</p>}
    </div>
  );
}

// Cargas de vida com −/+ (onMudar recebe o número de cargas atuais).
export function CargasDoCompanheiro({ atual, max, onMudar, cor }) {
  const b = { width: 24, height: 24, borderRadius: 6, border: `1px solid ${cor.linha}`, background: "transparent", color: cor.texto, cursor: "pointer" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", color: cor.texto }}>
      <span style={{ fontSize: 11, color: cor.suave, letterSpacing: 0.6 }}>CARGAS DE VIDA</span>
      <div role="group" aria-label="Cargas de vida do companheiro" style={{ display: "flex", gap: 9, padding: "0 4px" }}>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} data-carga={i < atual ? "cheia" : "vazia"} style={{ width: 12, height: 12, transform: "rotate(45deg)", border: `2px solid ${cor.destaque}`, background: i < atual ? cor.destaque : "transparent" }} />
        ))}
      </div>
      <strong data-cargas-do-companheiro style={{ fontSize: 13 }}>{atual}/{max}</strong>
      {onMudar && <>
        <button type="button" aria-label="Tirar 1 carga do companheiro" onClick={() => onMudar(Math.max(0, atual - 1))} style={b}>−</button>
        <button type="button" aria-label="Devolver 1 carga ao companheiro" onClick={() => onMudar(Math.min(max, atual + 1))} style={b}>+</button>
      </>}
      {atual <= 0 && <span style={{ fontSize: 11.5, color: "#A83A2E", fontWeight: 700 }}>fugiu do combate</span>}
    </div>
  );
}
