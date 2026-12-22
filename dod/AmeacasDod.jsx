// 15/12: aba "Ameaças" do DoD (só o mestre): fichas de monstros e NPCs no
// padrão Skyfall (cap. 8), em cartões; o editor abre numa janela com a
// ficha ao vivo ao lado. As fichas ficam no banco só do mestre
// (supabase/ameacas.sql, chave do mestre em lore_config); nada disso vai no código.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Skull, Plus, Search, X as XIcon, Copy, Trash2, MapPin, Pencil, Camera, Dices, BookOpen, Table2, EyeOff, Minus } from "lucide-react";
import { C } from "./tema.js";
import AreasNaMesa from "./AreasNaMesa.jsx";
import { elementoDaHabilidade } from "../areaNaMesa.js";
import { CHAVE_DOS_LORES } from "../gmSenha.js";
import { uploadPortrait } from "../imageUpload.js";
import { HIERARQUIAS, ARQUETIPOS, TIPOS, TAMANHOS, ATRIBUTOS, PROTECOES, CATEGORIAS, TIPOS_DE_ATAQUE, TIPOS_DE_DANO, ND_MAX, HABILIDADES_PADRAO,
  sugestaoPorNd, xpDaAmeaca, protecao, pvMaximo, novaAmeaca, aplicarSugestao, sincronizarPadroes, habilidadeDoPadrao, novoAtaque, duplicarAmeaca,
  expressaoDoAtaque, expressaoDoDano, danoFixo, resumoDoAtaque, recargasUsadas, filtrarAmeacas, tabelaDeSugestao, novoId, ndValido, profDoNd, DIFICULDADES, dificuldadeValida } from "./ameacas.js";
import { criarApiAmeacas, AcessoNegado, SemTabela } from "./ameacasApi.js";
import { BESTIARIO } from "./bestiario.js";

const fT = "'Cinzel', serif";
const fX = "'Spectral', serif";
const fM = "'IBM Plex Mono', monospace";
const campo = () => ({ width: "100%", boxSizing: "border-box", padding: "6px 8px", borderRadius: 7, border: `1px solid ${C.linha}`, background: C.noite2, color: C.osso, fontFamily: fX, fontSize: 13.5, minWidth: 0 });
const rotulo = () => ({ fontFamily: fM, fontSize: 10, letterSpacing: 0.6, color: C.ossoSuave, textTransform: "uppercase", display: "block", marginBottom: 3 });
const botao = (cor = C.vela, cheio = false) => ({ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 11px", borderRadius: 8, cursor: "pointer", fontFamily: fM, fontSize: 11.5, fontWeight: 600,
  border: `1px solid ${cor}`, background: cheio ? cor : "transparent", color: cheio ? C.noite : cor });
const chip = (on, cor = C.vela) => ({ padding: "3px 9px", borderRadius: 999, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${on ? cor : C.linha}`, background: on ? `${cor}22` : "transparent", color: on ? cor : C.ossoSuave });
const sinal = (n) => (Number(n) >= 0 ? `+${Number(n) || 0}` : `${Number(n)}`);
const COR_HIER = () => ({ Simples: C.ossoSuave, Complexo: C.espectro, Chefão: C.sangue });
const ICONE_TIPO = { Celestial: "👼", Constructo: "⚙️", Dragão: "🐉", Elemental: "🔥", Feérico: "🧚", Fera: "🐺", Gigante: "🗿", Gosma: "🟢", Humanoide: "🧍", Ínfero: "😈", Monstro: "👹", "Morto-vivo": "💀", Planta: "🌿" };
export const EVENTO_POR_AMEACA = "dod-por-ameaca";
const CHAVE_ROLAR_ESCONDIDO = "dod-ameacas-escondido";

// ---- dados (carregados no DodApp para a aba e para o popup da Mesa) -------
function lerChave() { try { return localStorage.getItem(CHAVE_DOS_LORES) || ""; } catch (e) { return ""; } }
export function useAmeacas(supabase, ativo) {
  const api = useMemo(() => criarApiAmeacas(supabase), [supabase]);
  const [lista, setLista] = useState([]);
  const [estado, setEstado] = useState("carregando"); // carregando | ok | semChave | semTabela | erro
  const [erro, setErro] = useState("");
  const chave = ativo ? lerChave() : "";
  const recarregar = useCallback(async () => {
    if (!ativo) return;
    if (!chave) { setEstado("semChave"); return; }
    try { setLista(await api.listar(chave)); setEstado("ok"); setErro(""); } catch (e) {
      if (e instanceof AcessoNegado) setEstado("semChave"); else if (e instanceof SemTabela) setEstado("semTabela"); else { setEstado("erro"); setErro(e.message); }
    }
  }, [api, chave, ativo]);
  useEffect(() => { recarregar(); }, [recarregar]);
  const salvar = useCallback(async (a) => {
    const s = await api.salvar(chave, a);
    setLista((l) => (l.some((x) => x.id === s.id) ? l.map((x) => (x.id === s.id ? s : x)) : [s, ...l]));
    return s;
  }, [api, chave]);
  const apagar = useCallback(async (id) => { await api.apagar(chave, id); setLista((l) => l.filter((x) => x.id !== id)); }, [api, chave]);
  return useMemo(() => ({ lista, estado, erro, salvar, apagar, recarregar, local: api.local }), [lista, estado, erro, salvar, apagar, recarregar, api.local]);
}

export function porAmeacaNaMesa(a, quantidade) {
  window.dispatchEvent(new CustomEvent(EVENTO_POR_AMEACA, { detail: { ameaca: a, quantidade } }));
}
function lerEscondido() { try { return localStorage.getItem(CHAVE_ROLAR_ESCONDIDO) === "1"; } catch (e) { return false; } }

// ---- ficha no formato do livro (prévia, cartão aberto e popup da Mesa) ----
export function FichaDaAmeaca({ a, rolar = null, tokenId = null, onRecarga = null, compacta = false }) {
  if (!a) return null;
  const cor = COR_HIER()[a.hierarquia] || C.espectro;
  const usadas = tokenId ? recargasUsadas(a, tokenId) : [];
  const linha = { fontFamily: fX, fontSize: 13, color: C.osso, lineHeight: 1.45, margin: "2px 0" };
  const bt = { padding: "1px 7px", borderRadius: 6, border: `1px solid ${C.vela}`, background: "transparent", color: C.vela, cursor: "pointer", fontSize: 11, fontFamily: fM };
  const grupos = ["P", "A", "B", "R"].map((k) => [k, (a.habilidades || []).filter((h) => (h.cat || "A") === k)]).filter(([, l]) => l.length);
  return (
    <div data-ficha-da-ameaca={a.id || "nova"} style={{ fontFamily: fX, color: C.osso }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        {!compacta && <Retrato a={a} tamanho={54} />}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: fT, fontSize: 17, fontWeight: 700, lineHeight: 1.2 }}>{a.nome || "Sem nome"}</div>
          <div style={{ fontSize: 12.5, color: C.ossoSuave }}>
            <strong style={{ color: cor }}>ND {ndValido(a.nd)}</strong> · {a.tipo}{a.subtipo ? ` (${a.subtipo})` : ""}, {a.tamanho} · {a.hierarquia}{(a.arquetipos || []).length ? ` (${a.arquetipos.join(", ")})` : ""} · {xpDaAmeaca(a)} XP
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", margin: "8px 0 4px", fontFamily: fM, fontSize: 12 }}>
        <span>PV <strong>{pvMaximo(a)}</strong></span><span>Redução <strong>{Number(a.reducao) || 0}</strong></span><span>Desloc. <strong>{a.desloc || "—"}</strong></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 3, textAlign: "center", fontFamily: fM, fontSize: 11.5, margin: "6px 0" }}>
        {PROTECOES.map((P) => (
          <div key={P} style={{ border: `1px solid ${C.linha}`, borderRadius: 6, padding: "3px 0", background: (a.protProf || []).includes(P) ? `${cor}1f` : "transparent" }}>
            <div style={{ color: C.ossoSuave, fontSize: 9.5 }}>{P}</div>
            <div>{sinal(a.atributos?.[P.toLowerCase()] ?? 0)}</div>
            <div style={{ fontWeight: 700 }} title="Proteção">{protecao(a, P)}</div>
          </div>
        ))}
      </div>
      {[["Resistências", a.resistencias], ["Imunidades", a.imunidades], ["Vulnerabilidades", a.vulnerabilidades], ["Perícias", a.pericias]].filter(([, v]) => v).map(([k, v]) => (
        <div key={k} style={{ ...linha, fontSize: 12.5 }}><strong>{k}:</strong> {v}</div>
      ))}
      {grupos.map(([k, l]) => (
        <div key={k} style={{ marginTop: 8 }}>
          <div style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 0.8, fontWeight: 700, color: C.vela, textTransform: "uppercase", borderBottom: `1px solid ${C.linha}`, paddingBottom: 2, marginBottom: 3 }}>{k === "P" ? "Habilidades passivas" : k === "A" ? "Ações" : k === "B" ? "Ações bônus" : "Reações"}</div>
          {l.map((h) => {
            const usada = usadas.includes(h.id);
            const exprDano = expressaoDoDano(h);
            return (
              <div key={h.id} data-habilidade-da-ameaca={h.nome} style={{ ...linha, opacity: usada ? 0.55 : 1 }}>
                <span style={{ display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
                  <span style={{ flex: "1 1 200px" }}>
                    <strong>{h.recarga ? "[RECARGA] " : ""}{h.nome}</strong>{h.ataque ? ` (${h.ataque.tipo})` : ""}{h.ataque ? `: ${resumoDoAtaque(h)}.` : ""}{h.texto ? ` ${h.texto}` : ""}
                    <AreasNaMesa texto={`${h.ataque ? resumoDoAtaque(h) : ""} ${h.texto || ""}`} nome={`${a.nome}: ${h.nome}`} elemento={elementoDaHabilidade(h)} />
                  </span>
                  {rolar && h.ataque && <span style={{ display: "inline-flex", gap: 4 }}>
                    <button type="button" aria-label={`Rolar ataque: ${h.nome}`} style={bt} onClick={() => rolar(expressaoDoAtaque(h), `${a.nome}: ${h.nome} (${h.ataque.tipo} vs ${h.ataque.vs})`)}>ataque</button>
                    {exprDano && <button type="button" aria-label={`Rolar dano: ${h.nome}`} style={bt} onClick={() => rolar(exprDano, `${a.nome}: ${h.nome} (dano ${h.ataque.tipoDano || ""})`)}>dano</button>}
                    {danoFixo(h) != null && <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>dano fixo {danoFixo(h)}</span>}
                  </span>}
                  {h.recarga && onRecarga && tokenId && (
                    <button type="button" aria-pressed={usada} aria-label={`${usada ? "Recuperar" : "Usar"} recarga: ${h.nome}`} style={{ ...bt, borderColor: usada ? C.sangue : C.espectro, color: usada ? C.sangue : C.espectro }}
                      title={usada ? "Volta quando um jogador gasta catarse" : "Usar: ponha 1 catarse na mesa"} onClick={() => onRecarga(h.id, !usada)}>{usada ? "usada" : "recarga"}</button>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      ))}
      {!compacta && a.descricao && <p style={{ ...linha, fontSize: 12.5, color: C.ossoSuave, fontStyle: "italic", marginTop: 8 }}>{a.descricao}</p>}
    </div>
  );
}

function Retrato({ a, tamanho = 64 }) {
  return a.retrato
    ? <img src={a.retrato} alt="" style={{ width: tamanho, height: tamanho, borderRadius: "50%", objectFit: "cover", border: `2px solid ${COR_HIER()[a.hierarquia] || C.linha}`, flex: "none" }} />
    : <div aria-hidden="true" style={{ width: tamanho, height: tamanho, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: tamanho * 0.45, background: C.noite2, border: `2px solid ${COR_HIER()[a.hierarquia] || C.linha}`, flex: "none" }}>{ICONE_TIPO[a.tipo] || "❔"}</div>;
}

// ---- aba ------------------------------------------------------------------
export default function AmeacasDod({ dados, rolarNoChat = null }) {
  const { lista, estado, erro, salvar, apagar, local } = dados;
  const [busca, setBusca] = useState("");
  const [hier, setHier] = useState("");
  const [tipo, setTipo] = useState("");
  const [editando, setEditando] = useState(null); // ficha em edição (cópia)
  const [verTabela, setVerTabela] = useState(false);
  const [verBestiario, setVerBestiario] = useState(false);
  const [qtd, setQtd] = useState({});
  const [escondido, setEscondido] = useState(lerEscondido);
  const [msg, setMsg] = useState("");
  const filtradas = filtrarAmeacas(lista, { busca, hierarquia: hier, tipo });
  const rolarDe = (a) => (rolarNoChat ? (expr, rot) => rolarNoChat({ id: `ameaca:${a.id || "nova"}`, nome: a.nome || "Ameaça", retrato: a.retrato || null }, expr, rot, { gm: escondido }) : null);
  const mudarEscondido = () => { const v = !escondido; setEscondido(v); try { localStorage.setItem(CHAVE_ROLAR_ESCONDIDO, v ? "1" : "0"); } catch (e) { /* ok */ } };

  if (estado === "semChave") return <Aviso titulo="Entre como GM com a senha">A aba de ameaças usa a chave do mestre. Clique em GM no topo e digite a senha de mestre neste navegador.</Aviso>;
  if (estado === "semTabela") return <Aviso titulo="Falta criar a tabela no Supabase">Rode o arquivo <code>supabase/ameacas.sql</code> no SQL Editor do Supabase (uma vez) e recarregue a página.</Aviso>;

  return (
    <section aria-label="Ameaças e NPCs" style={{ display: "grid", gap: 14 }}>
      <header style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <h2 style={{ fontFamily: fT, fontSize: 24, margin: 0, color: C.osso, display: "flex", alignItems: "center", gap: 8 }}><Skull size={22} color={C.vela} /> Ameaças e NPCs</h2>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>só o mestre vê · {lista.length} ficha{lista.length === 1 ? "" : "s"}{local ? " · neste navegador" : ""}</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={botao(C.vela, true)} onClick={() => setEditando(novaAmeaca())}><Plus size={14} /> Nova ficha</button>
        <button type="button" style={botao(C.espectro)} onClick={() => setVerBestiario(true)}><BookOpen size={14} /> Do bestiário</button>
        <button type="button" aria-pressed={verTabela} style={botao(C.lavanda, verTabela)} onClick={() => setVerTabela(!verTabela)}><Table2 size={14} /> Tabela por ND</button>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <label style={{ position: "relative", flex: "1 1 220px" }}>
          <Search size={14} style={{ position: "absolute", left: 9, top: 9, color: C.ossoSuave }} />
          <input aria-label="Buscar ameaça" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, tipo ou arquétipo" style={{ ...campo(), paddingLeft: 28 }} />
        </label>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {["", ...HIERARQUIAS].map((h) => <button key={h || "todas"} type="button" aria-pressed={hier === h} style={chip(hier === h, h ? COR_HIER()[h] : C.vela)} onClick={() => setHier(h)}>{h || "Todas"}</button>)}
        </div>
        <select aria-label="Filtrar por tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ ...campo(), width: "auto" }}>
          <option value="">Todos os tipos</option>{TIPOS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: fM, fontSize: 11, color: C.ossoSuave, cursor: "pointer" }} title="As rolagens das ameaças vão só para o mestre no chat">
          <input type="checkbox" checked={escondido} onChange={mudarEscondido} /> <EyeOff size={13} /> rolar escondido
        </label>
      </div>

      {verTabela && <TabelaPorNd />}
      {estado === "erro" && <p style={{ color: C.vermelho, fontFamily: fX }}>{erro}</p>}
      {msg && <p role="status" style={{ color: C.espectro, fontFamily: fM, fontSize: 12, margin: 0 }}>{msg}</p>}
      {estado === "carregando" && <p style={{ color: C.ossoSuave, fontFamily: fX }}>Carregando…</p>}
      {estado === "ok" && !lista.length && (
        <div style={{ border: `1px dashed ${C.linha}`, borderRadius: 12, padding: 24, textAlign: "center", color: C.ossoSuave, fontFamily: fX }}>
          Nenhuma ficha ainda. Crie uma do zero ou comece de uma criatura do bestiário.
        </div>
      )}

      <div data-lista-ameacas style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
        {filtradas.map((a) => {
          const n = qtd[a.id] || 1;
          const cor = COR_HIER()[a.hierarquia] || C.espectro;
          return (
            <article key={a.id} data-ameaca={a.nome} style={{ background: C.painel, border: `1px solid ${C.linha}`, borderTop: `3px solid ${cor}`, borderRadius: 12, padding: 12, display: "grid", gap: 8, alignContent: "start" }}>
              <button type="button" onClick={() => setEditando(JSON.parse(JSON.stringify(a)))} aria-label={`Editar ${a.nome}`} style={{ all: "unset", cursor: "pointer", display: "flex", gap: 10, alignItems: "center" }}>
                <Retrato a={a} tamanho={52} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: fT, fontSize: 15, fontWeight: 700, color: C.osso, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.nome}</span>
                  <span style={{ display: "block", fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>ND {a.nd} · <span style={{ color: cor }}>{a.hierarquia}</span>{dificuldadeValida(a.dificuldade) !== "Padrão" && <span style={{ color: COR_DIF()[a.dificuldade] }}> · {a.dificuldade}</span>} · {a.tipo}</span>
                </span>
              </button>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", minHeight: 18 }}>
                {(a.arquetipos || []).map((x) => <span key={x} style={{ ...chip(true, cor), cursor: "default", fontSize: 10, padding: "1px 7px" }}>{x}</span>)}
              </div>
              <div style={{ fontFamily: fM, fontSize: 11.5, color: C.osso, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span>PV {pvMaximo(a)}</span><span>F {Number(a.reducao) || 0}</span><span>{xpDaAmeaca(a)} XP</span>
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", border: `1px solid ${C.linha}`, borderRadius: 8 }}>
                  <button type="button" aria-label={`Menos ${a.nome}`} onClick={() => setQtd({ ...qtd, [a.id]: Math.max(1, n - 1) })} style={{ ...botao(C.ossoSuave), border: "none", padding: "5px 6px" }}><Minus size={12} /></button>
                  <span aria-label={`Quantidade de ${a.nome}`} style={{ fontFamily: fM, fontSize: 12, color: C.osso, minWidth: 18, textAlign: "center" }}>{n}</span>
                  <button type="button" aria-label={`Mais ${a.nome}`} onClick={() => setQtd({ ...qtd, [a.id]: Math.min(20, n + 1) })} style={{ ...botao(C.ossoSuave), border: "none", padding: "5px 6px" }}><Plus size={12} /></button>
                </span>
                <button type="button" style={botao(C.vela, true)} onClick={() => porAmeacaNaMesa(a, n)} title="Abre a Mesa e põe os tokens no centro da tela (camada de tokens)"><MapPin size={13} /> Pôr no mapa</button>
                <button type="button" aria-label={`Duplicar ${a.nome}`} title="Duplicar" style={{ ...botao(C.ossoSuave), padding: "6px 7px" }} onClick={() => setEditando(duplicarAmeaca(a))}><Copy size={13} /></button>
              </div>
            </article>
          );
        })}
      </div>

      {editando && <Editor inicial={editando} rolar={rolarDe(editando)} onFechar={() => setEditando(null)}
        onSalvar={async (a, fechar = true) => { const s = await salvar(a); setMsg(`“${s.nome}” salva.`); if (fechar) setEditando(null); else setEditando(s); return s; }}
        onApagar={async (a) => { if (a.id && window.confirm(`Apagar a ficha “${a.nome}”? Os tokens já postos na Mesa ficam, sem ficha.`)) { await apagar(a.id); setEditando(null); setMsg(`“${a.nome}” apagada.`); } }} />}
      {verBestiario && <Bestiario onFechar={() => setVerBestiario(false)} onEscolher={(b) => { setVerBestiario(false); setEditando({ ...duplicarAmeaca(b, b.nome), origem: b.origem || b.id }); }} />}
    </section>
  );
}

function Aviso({ titulo, children }) {
  return (
    <section aria-label="Ameaças e NPCs" style={{ maxWidth: 560, margin: "40px auto", background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 14, padding: 22, fontFamily: fX, color: C.osso }}>
      <h2 style={{ fontFamily: fT, margin: "0 0 8px", display: "flex", gap: 8, alignItems: "center" }}><Skull size={20} color={C.vela} /> {titulo}</h2>
      <p style={{ margin: 0, color: C.ossoSuave, lineHeight: 1.5 }}>{children}</p>
    </section>
  );
}

const COR_DIF = () => ({ Fácil: C.espectro, Padrão: C.lavanda, Difícil: C.vela, Mortal: C.vermelho });
function TabelaPorNd() {
  const [dif, setDif] = useState("Padrão");
  const th = { fontFamily: fM, fontSize: 10, color: C.ossoSuave, textAlign: "left", padding: "4px 6px", borderBottom: `1px solid ${C.linha}`, whiteSpace: "nowrap" };
  const td = { fontFamily: fM, fontSize: 11.5, color: C.osso, padding: "3px 6px", borderBottom: `1px solid ${C.linha}55`, whiteSpace: "nowrap" };
  return (
    <div data-tabela-nd style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, padding: 12, overflowX: "auto" }}>
      <p style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, margin: "0 0 8px" }}>Sugestão do app (média das fichas do cap. 8; o livro não tem tabela de criação). XP da tabela 8-4. Bruto: +1 dado no dano.</p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
        {DIFICULDADES.map((d) => <button key={d.id} type="button" aria-pressed={dif === d.id} title={d.dica} style={chip(dif === d.id, COR_DIF()[d.id])} onClick={() => setDif(d.id)}>{d.id}</button>)}
        <span style={{ fontFamily: fX, fontSize: 12, color: C.ossoSuave }}>{DIFICULDADES.find((d) => d.id === dif).dica}</span>
      </div>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead><tr>{["ND", "Ataque", "Complexo PV", "F", "Dano", "Simples dano", "F", "Chefão PV", "F", "Dano", "XP S / C / Ch"].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
        <tbody>{tabelaDeSugestao(dif).map((r) => (
          <tr key={r.nd}><td style={{ ...td, fontWeight: 700 }}>{r.nd}</td><td style={td}>+{r.complexo.ataque}</td><td style={td}>{r.complexo.pv}</td><td style={td}>{r.complexo.reducao}</td><td style={td}>{r.complexo.dano}</td>
            <td style={td}>{r.simples.dano}</td><td style={td}>{r.simples.reducao}</td><td style={td}>{r.chefao.pv}</td><td style={td}>{r.chefao.reducao}</td><td style={td}>{r.chefao.dano}</td>
            <td style={td}>{r.xp.Simples} / {r.xp.Complexo} / {r.xp.Chefão}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

// ---- janela por cima ------------------------------------------------------
function Janela({ titulo, onFechar, children, largura = 1100 }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") onFechar(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#000000a8", display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "24px 12px", overflowY: "auto" }}>
      <div style={{ width: `min(${largura}px, 100%)`, background: C.noite, border: `1px solid ${C.linha}`, borderRadius: 14, boxShadow: "0 20px 60px #0008" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", borderBottom: `1px solid ${C.linha}` }}>
          <strong style={{ fontFamily: fT, fontSize: 17, color: C.osso, flex: 1 }}>{titulo}</strong>
          <button type="button" aria-label="Fechar" onClick={onFechar} style={{ ...botao(C.ossoSuave), border: "none" }}><XIcon size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Bestiario({ onFechar, onEscolher }) {
  const [busca, setBusca] = useState("");
  const [hier, setHier] = useState("");
  const l = filtrarAmeacas(BESTIARIO, { busca, hierarquia: hier });
  return (
    <Janela titulo="Bestiário do livro (cap. 8)" onFechar={onFechar} largura={900}>
      <div style={{ padding: 14, display: "grid", gap: 10 }}>
        <p style={{ fontFamily: fX, fontSize: 13, color: C.ossoSuave, margin: 0 }}>Escolha uma criatura: ela abre como ficha nova para você ajustar e salvar. Números do livro; textos resumidos.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input aria-label="Buscar no bestiário" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar" style={{ ...campo(), flex: "1 1 200px", width: "auto" }} />
          {["", ...HIERARQUIAS].map((h) => <button key={h || "todas"} type="button" aria-pressed={hier === h} style={chip(hier === h, h ? COR_HIER()[h] : C.vela)} onClick={() => setHier(h)}>{h || "Todas"}</button>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 8 }}>
          {l.map((b) => (
            <button key={b.id} type="button" data-bestiario={b.nome} onClick={() => onEscolher(b)} style={{ all: "unset", cursor: "pointer", display: "flex", gap: 8, alignItems: "center", padding: 8, borderRadius: 10, border: `1px solid ${C.linha}`, background: C.painel }}>
              <Retrato a={b} tamanho={36} />
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: fX, fontSize: 14, fontWeight: 600, color: C.osso }}>{b.nome}</span>
                <span style={{ display: "block", fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>ND {b.nd} · {b.hierarquia}{(b.arquetipos || []).length ? ` (${b.arquetipos.join(", ")})` : ""} · p. {b.pagina}</span>
              </span>
            </button>
          ))}
          {!l.length && <span style={{ fontFamily: fX, color: C.ossoSuave }}>Nada encontrado.</span>}
        </div>
      </div>
    </Janela>
  );
}

// ---- editor ---------------------------------------------------------------
function Editor({ inicial, onFechar, onSalvar, onApagar, rolar }) {
  const [a, setA] = useState(inicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sujo, setSujo] = useState(!inicial.id);
  const [qtd, setQtd] = useState(1);
  const arqRef = useRef(null);
  const muda = (patch) => { setA((x) => ({ ...x, ...patch })); setSujo(true); };
  const mudaSug = (patch) => { setA((x) => aplicarSugestao(x, patch)); setSujo(true); };
  const mudaH = (id, patch) => muda({ habilidades: a.habilidades.map((h) => (h.id === id ? { ...h, ...patch } : h)) });
  const mudaAtq = (id, patch) => muda({ habilidades: a.habilidades.map((h) => (h.id === id ? { ...h, ataque: { ...h.ataque, ...patch } } : h)) });
  const tirarH = (id) => muda({ habilidades: a.habilidades.filter((h) => h.id !== id) });
  const moverH = (id, d) => { const l = [...a.habilidades]; const i = l.findIndex((h) => h.id === id); const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; muda({ habilidades: l }); };
  const alternarArq = (x) => { const arq = (a.arquetipos || []).includes(x) ? a.arquetipos.filter((y) => y !== x) : [...(a.arquetipos || []), x]; const n = { ...a, arquetipos: arq }; muda({ arquetipos: arq, habilidades: sincronizarPadroes(n) }); };
  const s = sugestaoPorNd(a.nd, a.hierarquia, a.dificuldade);
  const fechar = () => { if (!sujo || window.confirm("Fechar sem salvar as mudanças?")) onFechar(); };
  const salvar = async (fecharDepois = true) => {
    setSalvando(true); setErro("");
    try { const r = await onSalvar(a, fecharDepois); if (!fecharDepois && r) { setA(r); setSujo(false); } return r; } catch (e) { setErro(e.message || "Falhou ao salvar."); return null; } finally { setSalvando(false); }
  };
  const subirRetrato = async (arq) => {
    if (!arq) return;
    try { muda({ retrato: await uploadPortrait(arq, `ameaca-${a.id || novoId("a")}`) }); } catch (e) { setErro(e.message || "Falhou ao enviar a imagem."); }
  };
  const porNoMapa = async () => { const r = sujo || !a.id ? await salvar(false) : a; if (r?.id) { porAmeacaNaMesa(r, qtd); onFechar(); } };
  const grade = (n) => ({ display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: 8 });
  const secao = { background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, padding: 12, display: "grid", gap: 10 };
  const tituloSecao = { fontFamily: fT, fontSize: 14, color: C.vela, margin: 0 };

  return (
    <Janela titulo={a.id ? `Editar: ${a.nome}` : "Nova ameaça"} onFechar={fechar}>
      <div data-editor-ameaca style={{ display: "flex", flexWrap: "wrap", gap: 14, padding: 14, alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 560px", minWidth: 0, display: "grid", gap: 12 }}>
          {/* identidade */}
          <div style={secao}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <button type="button" onClick={() => arqRef.current?.click()} aria-label="Trocar retrato" title="Trocar retrato" style={{ all: "unset", cursor: "pointer", position: "relative" }}>
                <Retrato a={a} tamanho={64} />
                <span style={{ position: "absolute", right: -2, bottom: -2, background: C.vela, color: C.noite, borderRadius: "50%", width: 22, height: 22, display: "grid", placeItems: "center" }}><Camera size={12} /></span>
              </button>
              <input ref={arqRef} type="file" accept="image/*" hidden onChange={(e) => subirRetrato(e.target.files?.[0])} />
              <label style={{ flex: 1 }}><span style={rotulo()}>Nome</span><input aria-label="Nome da ameaça" value={a.nome} onChange={(e) => muda({ nome: e.target.value })} style={{ ...campo(), fontFamily: fT, fontSize: 16 }} /></label>
              <label style={{ width: 84 }}><span style={rotulo()}>ND</span>
                <input type="number" min={1} max={ND_MAX} aria-label="ND" value={a.nd} onChange={(e) => mudaSug({ nd: ndValido(e.target.value) })} style={{ ...campo(), fontFamily: fM, fontSize: 16, textAlign: "center" }} /></label>
            </div>
            <div>
              <span style={rotulo()}>Hierarquia</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {HIERARQUIAS.map((h) => <button key={h} type="button" aria-pressed={a.hierarquia === h} style={{ ...chip(a.hierarquia === h, COR_HIER()[h]), padding: "5px 14px", fontSize: 12 }} onClick={() => mudaSug({ hierarquia: h })}>{h}</button>)}
                <span style={{ fontFamily: fX, fontSize: 12, color: C.ossoSuave, alignSelf: "center" }}>{a.hierarquia === "Simples" ? "1 PV, dano fixo, sem ação bônus" : a.hierarquia === "Chefão" ? "3 iniciativas, Resistência de Chefe" : "habilidades de tipo e arquétipo"}</span>
              </div>
            </div>
            <div>
              <span style={rotulo()}>Arquétipos (põem as habilidades padrão)</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ARQUETIPOS.map((x) => <button key={x} type="button" aria-pressed={(a.arquetipos || []).includes(x)} style={chip((a.arquetipos || []).includes(x), C.espectro)} onClick={() => alternarArq(x)}>{x}</button>)}
              </div>
            </div>
            <div style={grade(3)}>
              <label><span style={rotulo()}>Tipo</span><select aria-label="Tipo" value={a.tipo} onChange={(e) => muda({ tipo: e.target.value })} style={campo()}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select></label>
              <label><span style={rotulo()}>Subtipo (opcional)</span><input aria-label="Subtipo" value={a.subtipo || ""} onChange={(e) => muda({ subtipo: e.target.value })} placeholder="ex.: Quimera" style={campo()} /></label>
              <label><span style={rotulo()}>Tamanho</span><select aria-label="Tamanho" value={a.tamanho} onChange={(e) => muda({ tamanho: e.target.value })} style={campo()}>{TAMANHOS.map((t) => <option key={t.id} value={t.id}>{t.id} ({t.lado}×{t.lado})</option>)}</select></label>
            </div>
          </div>

          {/* números */}
          <div style={secao}>
            <h3 style={tituloSecao}>Números</h3>
            <div data-dificuldade>
              <span style={rotulo()}>Dificuldade (escala PV, F, ataque e dano desta ficha)</span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {DIFICULDADES.map((d) => { const on = dificuldadeValida(a.dificuldade) === d.id; return <button key={d.id} type="button" aria-pressed={on} title={d.dica} style={{ ...chip(on, COR_DIF()[d.id]), padding: "5px 14px", fontSize: 12 }} onClick={() => !on && mudaSug({ dificuldade: d.id })}>{d.id}</button>; })}
                <span style={{ fontFamily: fX, fontSize: 12, color: C.ossoSuave }}>{DIFICULDADES.find((d) => d.id === dificuldadeValida(a.dificuldade)).dica}</span>
              </div>
            </div>
            <div style={grade(4)}>
              <label><span style={rotulo()}>PV {a.hierarquia === "Simples" ? "(sempre 1)" : `· sugerido ${s.pv}`}</span>
                <input type="number" aria-label="PV" disabled={a.hierarquia === "Simples"} value={a.hierarquia === "Simples" ? 1 : a.pv} onChange={(e) => muda({ pv: Number(e.target.value) || 0 })} style={campo()} /></label>
              <label><span style={rotulo()}>Redução (F) · sug. {s.reducao}</span><input type="number" aria-label="Redução" value={a.reducao} onChange={(e) => muda({ reducao: Number(e.target.value) || 0 })} style={campo()} /></label>
              <label><span style={rotulo()}>Deslocamento</span><input aria-label="Deslocamento" value={a.desloc || ""} onChange={(e) => muda({ desloc: e.target.value })} style={campo()} /></label>
              <div><span style={rotulo()}>XP (tabela 8-4)</span><div style={{ ...campo(), background: "transparent", fontFamily: fM }}>{xpDaAmeaca(a)}</div></div>
            </div>
            <div>
              <span style={rotulo()}>Atributos · Proteção (clique na proteção para marcar proficiente: +{profDoNd(a.nd)} do ND; digite para fixar)</span>
              <div style={grade(6)}>
                {ATRIBUTOS.map((k) => {
                  const P = k.toUpperCase();
                  const prof = (a.protProf || []).includes(P);
                  return (
                    <div key={k} style={{ display: "grid", gap: 4, textAlign: "center" }}>
                      <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{P}</span>
                      <input type="number" aria-label={`Atributo ${P}`} value={a.atributos?.[k] ?? 0} onChange={(e) => muda({ atributos: { ...a.atributos, [k]: Number(e.target.value) || 0 } })} style={{ ...campo(), textAlign: "center", fontFamily: fM }} />
                      <button type="button" aria-pressed={prof} aria-label={`Proteção ${P} proficiente`} onClick={() => muda({ protProf: prof ? a.protProf.filter((x) => x !== P) : [...(a.protProf || []), P] })}
                        style={{ ...chip(prof, C.espectro), borderRadius: 6, padding: "3px 0", fontWeight: 700 }} title={prof ? "Proficiente (clique para tirar)" : "Marcar proficiente"}>{protecao(a, P)}</button>
                      <input aria-label={`Proteção ${P} fixa`} value={a.protecoes?.[P] ?? ""} placeholder="fixar" onChange={(e) => muda({ protecoes: { ...(a.protecoes || {}), [P]: e.target.value === "" ? "" : Number(e.target.value) || 0 } })} style={{ ...campo(), textAlign: "center", fontSize: 11, padding: "3px 4px" }} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={grade(2)}>
              {[["resistencias", "Resistências"], ["imunidades", "Imunidades"], ["vulnerabilidades", "Vulnerabilidades"], ["pericias", "Perícias"]].map(([k, r]) => (
                <label key={k}><span style={rotulo()}>{r}</span><input aria-label={r} value={a[k] || ""} onChange={(e) => muda({ [k]: e.target.value })} style={campo()} /></label>
              ))}
            </div>
          </div>

          {/* habilidades */}
          <div style={secao}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 style={{ ...tituloSecao, flex: 1 }}>Habilidades</h3>
              <button type="button" style={botao(C.vela, true)} onClick={() => muda({ habilidades: [...a.habilidades, novoAtaque(a)] })}><Plus size={13} /> Ataque sugerido</button>
              <button type="button" style={botao(C.vela)} onClick={() => muda({ habilidades: [...a.habilidades, { id: novoId(), cat: "A", nome: "Nova habilidade", texto: "", recarga: false }] })}><Plus size={13} /> Nova</button>
              <select aria-label="Habilidade do livro" value="" onChange={(e) => { const h = habilidadeDoPadrao(e.target.value); if (h) muda({ habilidades: [...a.habilidades, h] }); }} style={{ ...campo(), width: "auto" }}>
                <option value="">+ Do livro…</option>
                {["Hierarquia", "Arquétipo", "Tipo", "Comum"].map((g) => (
                  <optgroup key={g} label={g}>{HABILIDADES_PADRAO.filter((h) => h.grupo === g).map((h) => <option key={h.id} value={h.id}>{h.nome}{h.variacao ? ` (${h.variacao})` : ""} · {CATEGORIAS[h.cat]}</option>)}</optgroup>
                ))}
              </select>
            </div>
            {a.habilidades.map((h, i) => (
              <div key={h.id} data-editor-habilidade={h.nome} style={{ border: `1px solid ${C.linha}`, borderRadius: 10, padding: 8, display: "grid", gap: 6, background: C.noite2 + "66" }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <select aria-label="Categoria" value={h.cat || "A"} onChange={(e) => mudaH(h.id, { cat: e.target.value })} style={{ ...campo(), width: 120 }}>{Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  <input aria-label="Nome da habilidade" value={h.nome} onChange={(e) => mudaH(h.id, { nome: e.target.value })} style={{ ...campo(), flex: "1 1 160px", width: "auto", fontWeight: 600 }} />
                  <label style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, display: "inline-flex", gap: 4, alignItems: "center" }} title="[RECARGA]: usar põe 1 catarse na mesa; volta quando um jogador gasta catarse">
                    <input type="checkbox" checked={!!h.recarga} onChange={(e) => mudaH(h.id, { recarga: e.target.checked })} /> recarga</label>
                  {!h.ataque && <button type="button" style={{ ...botao(C.ossoSuave), padding: "4px 7px" }} onClick={() => mudaH(h.id, { ataque: novoAtaque(a).ataque })} title="Pôr um teste de ataque nesta habilidade"><Dices size={12} /> + ataque</button>}
                  <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => moverH(h.id, -1)} style={{ ...botao(C.ossoSuave), border: "none", padding: 4 }}>↑</button>
                  <button type="button" aria-label="Descer" disabled={i === a.habilidades.length - 1} onClick={() => moverH(h.id, 1)} style={{ ...botao(C.ossoSuave), border: "none", padding: 4 }}>↓</button>
                  <button type="button" aria-label={`Tirar ${h.nome}`} onClick={() => tirarH(h.id)} style={{ ...botao(C.vermelho), border: "none", padding: 4 }}><Trash2 size={13} /></button>
                </div>
                {h.ataque && (
                  <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.6fr 0.7fr 1fr 1fr 1fr", gap: 6 }}>
                    <select aria-label="Tipo de ataque" value={h.ataque.tipo} onChange={(e) => mudaAtq(h.id, { tipo: e.target.value })} style={campo()}>{TIPOS_DE_ATAQUE.map((t) => <option key={t}>{t}</option>)}</select>
                    <input type="number" aria-label="Bônus de ataque" title={`sugerido +${s.ataque}`} value={h.ataque.bonus} onChange={(e) => mudaAtq(h.id, { bonus: Number(e.target.value) || 0 })} style={{ ...campo(), fontFamily: fM }} />
                    <select aria-label="Contra" value={h.ataque.vs} onChange={(e) => mudaAtq(h.id, { vs: e.target.value })} style={campo()}>{PROTECOES.map((p) => <option key={p}>{p}</option>)}</select>
                    <input aria-label="Alcance" value={h.ataque.alcance || ""} onChange={(e) => mudaAtq(h.id, { alcance: e.target.value })} placeholder="alcance" style={campo()} />
                    <input aria-label="Dano" title={`sugerido ${s.dano}`} value={h.ataque.dano || ""} onChange={(e) => mudaAtq(h.id, { dano: e.target.value })} placeholder={s.dano} style={{ ...campo(), fontFamily: fM }} />
                    <select aria-label="Tipo de dano" value={h.ataque.tipoDano || ""} onChange={(e) => mudaAtq(h.id, { tipoDano: e.target.value })} style={campo()}><option value="">—</option>{TIPOS_DE_DANO.map((t) => <option key={t}>{t}</option>)}</select>
                    <input aria-label="Alvo" value={h.ataque.alvo || ""} onChange={(e) => mudaAtq(h.id, { alvo: e.target.value })} placeholder="alvo" style={{ ...campo(), gridColumn: "span 2" }} />
                    <input aria-label="Efeito no acerto" value={h.ataque.efeito || ""} onChange={(e) => mudaAtq(h.id, { efeito: e.target.value })} placeholder="efeito extra no acerto (ex.: e o alvo fica Caído)" style={{ ...campo(), gridColumn: "span 3" }} />
                    <button type="button" onClick={() => mudaH(h.id, { ataque: undefined })} style={{ ...botao(C.ossoSuave), justifyContent: "center" }}>sem ataque</button>
                  </div>
                )}
                <textarea aria-label="Texto da habilidade" value={h.texto || ""} onChange={(e) => mudaH(h.id, { texto: e.target.value })} rows={h.texto && h.texto.length > 120 ? 3 : 2} placeholder="O que faz (gatilho, efeito, condição...)" style={{ ...campo(), resize: "vertical" }} />
              </div>
            ))}
          </div>

          <div style={secao}>
            <label><span style={rotulo()}>Descrição (aparência, comportamento)</span><textarea aria-label="Descrição" value={a.descricao || ""} onChange={(e) => muda({ descricao: e.target.value })} rows={2} style={{ ...campo(), resize: "vertical" }} /></label>
            <label><span style={rotulo()}>Notas do mestre (táticas, segredos)</span><textarea aria-label="Notas do mestre" value={a.notas || ""} onChange={(e) => muda({ notas: e.target.value })} rows={2} style={{ ...campo(), resize: "vertical" }} /></label>
          </div>
        </div>

        {/* prévia ao vivo */}
        <aside aria-label="Prévia da ficha" style={{ flex: "1 1 340px", minWidth: 0, position: "sticky", top: 0, display: "grid", gap: 10 }}>
          <div style={{ ...secao, background: C.painel }}>
            <span style={rotulo()}>Prévia · como fica na Mesa</span>
            <FichaDaAmeaca a={a} rolar={rolar} />
          </div>
          {erro && <p role="alert" style={{ color: C.vermelho, fontFamily: fX, margin: 0 }}>{erro}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button type="button" style={botao(C.vela, true)} disabled={salvando} onClick={() => salvar(true)}>{salvando ? "Salvando…" : "Salvar"}</button>
            <span style={{ display: "inline-flex", alignItems: "center", border: `1px solid ${C.linha}`, borderRadius: 8 }}>
              <button type="button" aria-label="Menos tokens" onClick={() => setQtd(Math.max(1, qtd - 1))} style={{ ...botao(C.ossoSuave), border: "none", padding: "5px 6px" }}><Minus size={12} /></button>
              <span style={{ fontFamily: fM, fontSize: 12, color: C.osso, minWidth: 18, textAlign: "center" }}>{qtd}</span>
              <button type="button" aria-label="Mais tokens" onClick={() => setQtd(Math.min(20, qtd + 1))} style={{ ...botao(C.ossoSuave), border: "none", padding: "5px 6px" }}><Plus size={12} /></button>
            </span>
            <button type="button" style={botao(C.espectro)} disabled={salvando} onClick={porNoMapa} title="Salva e põe no mapa ativo"><MapPin size={13} /> Salvar e pôr no mapa</button>
            {a.id && <button type="button" style={botao(C.ossoSuave)} onClick={() => { setA(duplicarAmeaca(a)); setSujo(true); }}><Copy size={13} /> Duplicar</button>}
            {a.id && <button type="button" style={{ ...botao(C.vermelho), marginLeft: "auto" }} onClick={() => onApagar(a)}><Trash2 size={13} /> Apagar</button>}
          </div>
          <p style={{ fontFamily: fX, fontSize: 11.5, color: C.ossoSuave, margin: 0 }}><Pencil size={11} /> Mudar ND ou hierarquia recalcula PV, redução e os ataques que ainda estão no número sugerido.</p>
        </aside>
      </div>
    </Janela>
  );
}
