// 14/12: companheiro animal do Mestre das Feras — ficha resumida da fera
// (usada no pop-up da ficha e no pop-up do token na Mesa).
import React, { useState } from "react";
import { expressaoDoDanoDaFera } from "./companheiros.js";
import { invocacaoPorId, bonusDoAtaqueMagico , feraDaInvocacao } from "./invocacoes.js";
import { ATRIBUTOS } from "./skyfall.js";

const sinal = (v) => (v > 0 ? `+${v}` : `${v}`);

// cor = { texto, suave, linha, destaque }
// compacto: passivas, benefício e aviso ficam atrás de "ver mais".
// rolar(expressao, rotulo): ações viram botões de ataque e dano.
// ajustes: ajustesDoCompanheiro (talentos do Mestre das Feras) — perícias e notas.
export function FichaDaFera({ fera, cor, mestre = true, compacto = false, rolar = null, nome = null, ajustes = null }) {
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
        <span>Deslocamento <strong>{fera.desloc}</strong>{ajustes?.terrenoNatural ? " · ignora terreno difícil natural" : ""}</span>
      </div>
      {ajustes?.pericias?.length > 0 && <div data-pericias-da-fera style={{ fontSize: 12.5, marginBottom: 6 }}>Perícias (proficiente): <strong>{ajustes.pericias.join(", ")}</strong></div>}
      {ajustes?.prot > 0 && <div style={{ fontSize: 11.5, color: cor.destaque, marginBottom: 4 }}>Proteções com +{ajustes.prot} da Conexão Poderosa</div>}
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
        const base = expressaoDoDanoDaFera(a.dano);
        const dano = base && a.danoExtra ? `${base}+${a.danoExtra}` : base;
        return (
          <div key={a.nome} data-acao-da-fera={a.nome} style={{ ...item, display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ flex: "1 1 180px" }}><strong>{a.nome}</strong> ({a.tipo}) · {sinal(a.bonus)} vs {a.vs} · {a.alcance}{a.dano !== "—" ? ` · ${a.dano}${a.danoExtra ? ` +${a.danoExtra} (Conexão)` : ""}` : ""}{a.extra ? ` · ${a.extra}` : ""}</span>
            {rolar && <span style={{ display: "flex", gap: 4 }}>
              <button type="button" aria-label={`Rolar ataque: ${a.nome}`} onClick={() => rolar(`1d20+${a.bonus}`, `${quem}: ${a.nome} (ataque vs ${a.vs})`, true)} style={bt}>ataque</button>
              {dano && <button type="button" aria-label={`Rolar dano: ${a.nome}`} onClick={() => rolar(dano, `${quem}: ${a.nome} (dano: ${a.dano}${a.danoExtra ? ` +${a.danoExtra} Conexão Poderosa` : ""})`)} style={bt}>dano</button>}
            </span>}
          </div>
        );
      })}
      {ajustes?.notas?.length > 0 && <div data-talentos-da-fera><div style={titulo}>Talentos do Mestre das Feras</div>{ajustes.notas.map((t) => <p key={t} style={item}>{t}</p>)}</div>}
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

// 14/12: mini ficha de uma invocação (magia/habilidade com CRIAÇÃO).
// rolar(expressao, rotulo, comVantagem) opcional.
export function FichaDaInvocacao({ f, inv, cor, rolar = null }) {
  const x = invocacaoPorId(inv?.tipo);
  if (!x) return null;
  const item = { fontSize: 12.5, lineHeight: 1.45, color: cor.texto, margin: "2px 0" };
  const titulo = { fontSize: 10.5, fontWeight: 700, letterSpacing: 0.8, color: cor.destaque, margin: "8px 0 3px", textTransform: "uppercase" };
  const bt = { padding: "1px 7px", borderRadius: 6, border: `1px solid ${cor.destaque}`, background: "transparent", color: cor.destaque, cursor: "pointer", fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace" };
  const acoes = x.acoes(f, inv);
  const bonus = bonusDoAtaqueMagico(f);
  const quem = inv.nome || x.nome;
  const fera = feraDaInvocacao(inv);
  return (
    <div data-ficha-da-invocacao={x.id} style={{ color: cor.texto, fontFamily: "'Spectral', serif" }}>
      <div style={{ fontSize: 12, color: cor.suave }}>{x.fonte} · p. {x.pagina} · {x.duracao}</div>
      {fera ? <div data-fera-da-invocacao={fera.id} style={{ fontSize: 12.5, margin: "4px 0" }}>
        <strong>{fera.nome}</strong> · ND {fera.nd} · {fera.tamanho} · Deslocamento <strong>{fera.desloc}</strong>
        <div style={{ fontSize: 11.5, color: cor.suave }}>Proteções: {Object.entries(fera.protecoes).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(" · ")}</div>
        {[...fera.passivas, ...fera.bonus].map((t) => <div key={t} style={{ fontSize: 11.5 }}>• {t}</div>)}
      </div>
        : <div style={{ fontSize: 12.5, margin: "4px 0" }}>Deslocamento <strong>{x.desloc}</strong> · Proteções: {x.fera ? "escolha a fera" : "as de quem criou"}{x.lado === 2 ? " · Grande (2×2)" : ""}</div>}
      {acoes.length > 0 && <div style={titulo}>Ações</div>}
      {acoes.map((a) => {
        const cura = a.tipoDano === "cura";
        return (
          <div key={a.nome} data-acao-da-invocacao={a.nome} style={{ ...item, display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
            <span style={{ flex: "1 1 180px" }}><strong>{a.nome}</strong> ({a.exec}){a.vs ? ` · ${sinal(a.bonus ?? bonus)} vs ${a.vs}` : ""}{a.alcance ? ` · ${a.alcance}` : ""} · {a.dano || "—"} {cura ? "PV" : a.tipoDano}{a.extra ? ` · ${a.extra}` : ""}</span>
            {rolar && <span style={{ display: "flex", gap: 4 }}>
              {a.vs && <button type="button" aria-label={`Rolar ataque: ${a.nome}`} onClick={() => rolar(`1d20+${a.bonus ?? bonus}`, `${quem}: ${a.nome} (${a.bonus != null ? "ataque" : "Ataque Mágico"} vs ${a.vs})`, true)} style={bt}>ataque</button>}
              {a.dano && <button type="button" aria-label={`Rolar ${cura ? "cura" : "dano"}: ${a.nome}`} onClick={() => rolar(a.dano, `${quem}: ${a.nome} (${cura ? "cura" : `dano ${a.tipoDano}`})`)} style={bt}>{cura ? "cura" : "dano"}</button>}
            </span>}
          </div>
        );
      })}
      {x.cargas && rolar && (
        <div style={item}><button type="button" onClick={() => rolar(x.cargas(f).dados, `${quem}: ${x.cargas(f).rotulo}`)} style={bt}>rolar {x.cargas(f).dados}</button> <span style={{ color: cor.suave, fontSize: 11.5 }}>{x.cargas(f).rotulo}</span></div>
      )}
      <p style={{ ...item, fontSize: 11.5, color: cor.suave, marginTop: 6 }}>{x.notas}</p>
    </div>
  );
}
