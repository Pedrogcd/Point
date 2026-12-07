// Fichas Skyfall do Dance of the Dead (07/12). Guardadas como objetos
// "ficha" nas tabelas da Mesa do DoD (dod_mesa_objetos) — sem tabela nova,
// com tempo real e já visíveis no "Falar como" da Mesa. Os testes rolam no
// chat da Mesa do DoD, falando como a ficha. Cálculos em dod/skyfall.js.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Dices, ArrowLeft, Heart, Flame, Moon, Sparkles, Shield, ScrollText, Feather } from "lucide-react";
import {
  ATRIBUTOS, PERICIAS, LEGADOS, MALDICOES, CLASSES, TRILHAS, NIVEL_MIN, NIVEL_MAX, ATRIBUTO_MIN, ATRIBUTO_MAX, CATARSE_MAX,
  bonusDeProficiencia, protecao, pvMaximo, peMaximo, pvAtual, peAtual, grauNaPericia, bonusDaPericia, expressaoDoTeste,
  rotuloDoTeste, fichaNova, normalizarFicha, nivelDaFicha, valorDoAtributo, PROTECOES_DA_CLASSE,
} from "./skyfall.js";
import { criarConexaoMesa, ESPACO_DOD, novoId, juntarObjeto, tirarObjeto, rolarExpressao, mensagemDeRolagem } from "../mesa.js";

const C = {
  noite: "#15121C", noite2: "#1E1A28", painel: "#241F31", linha: "#3A3348", osso: "#ECE4D3", ossoSuave: "#B9AF9C",
  vela: "#D9A441", sangue: "#9E2F3C", espectro: "#7FB8AE",
};
const fT = "'Cinzel', serif";
const fX = "'Spectral', serif";
const fM = "'IBM Plex Mono', monospace";
const campo = { width: "100%", boxSizing: "border-box", padding: "7px 9px", borderRadius: 8, border: `1px solid ${C.linha}`, background: C.noite2, color: C.osso, fontFamily: fX, fontSize: 14 };
const rotulo = { display: "block", fontFamily: fM, fontSize: 10.5, letterSpacing: 1, color: C.ossoSuave, marginBottom: 3, textTransform: "uppercase" };
const sinal = (v) => (v > 0 ? `+${v}` : `${v}`);

// Espaço próprio (canal "dod-fichas") pra não dividir o canal com a Mesa.
const ESPACO_FICHAS = { ...ESPACO_DOD, canal: "dod-fichas" };

// Fichas ao vivo: carrega, assina e salva (com espera curta por ficha).
export function useFichasDod(supabase) {
  const conexao = useMemo(() => criarConexaoMesa(supabase, ESPACO_FICHAS), [supabase]);
  const [fichas, setFichas] = useState([]);
  const [erro, setErro] = useState(null);
  const timers = useRef({});
  useEffect(() => {
    let vivo = true;
    async function carregar() {
      try {
        const s = await conexao.carregar();
        if (vivo) setFichas(s.objetos.filter((o) => o.tipo === "ficha").map(normalizarFicha));
      } catch (e) { if (vivo) setErro("Não deu pra carregar as fichas."); }
    }
    carregar();
    const parar = conexao.assinar({
      // O eco de um salvamento mais antigo (o banco devolve cada gravação) não
      // pode desfazer o que foi editado depois: vale a versão mais nova.
      aoObjeto: (o) => {
        if (o.tipo !== "ficha") return;
        setFichas((l) => {
          const atual = l.find((x) => x.id === o.id);
          if (atual && (Number(atual.editadoEm) || 0) > (Number(o.editadoEm) || 0)) return l;
          return juntarObjeto(l, normalizarFicha(o));
        });
      },
      aoApagarObjeto: (id) => setFichas((l) => tirarObjeto(l, id)),
      aoReconectar: carregar,
    });
    return () => { vivo = false; parar(); };
  }, [conexao]);
  function salvar(f) {
    const ficha = normalizarFicha({ ...f, editadoEm: Date.now() });
    setFichas((l) => juntarObjeto(l, ficha));
    clearTimeout(timers.current[ficha.id]);
    timers.current[ficha.id] = setTimeout(() => {
      conexao.salvarObjeto(ficha).then(() => setErro(null)).catch(() => setErro("Falhou ao salvar a ficha — tente de novo."));
    }, 400);
  }
  async function apagar(id) {
    setFichas((l) => tirarObjeto(l, id));
    try { await conexao.apagarObjeto(id); } catch (e) { setErro("Falhou ao apagar."); }
  }
  async function rolarNoChat(f, expressao, rot, { gm = false } = {}) {
    const r = rolarExpressao(expressao);
    if (!r) return null;
    const autor = { id: `ficha:${f.id}`, nome: f.nome || "Ficha", img: f.retrato || null, tipo: "ficha" };
    try { await conexao.enviarMensagem(mensagemDeRolagem(autor, r, { rotulo: rot, gm })); } catch (e) { setErro("A rolagem não chegou ao chat da Mesa."); }
    return r;
  }
  return { fichas, salvar, apagar, rolarNoChat, erro };
}

function Botao({ children, onClick, cor = C.vela, cheio = false, title, disabled, style }) {
  return (
    <button type="button" onClick={onClick} title={title} disabled={disabled}
      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 11px", borderRadius: 8, cursor: disabled ? "not-allowed" : "pointer",
        border: `1px solid ${cor}`, background: cheio ? cor : "transparent", color: cheio ? C.noite : cor, fontFamily: fT, fontSize: 12, letterSpacing: 0.5, opacity: disabled ? 0.5 : 1, ...style }}>
      {children}
    </button>
  );
}

function Lista({ fichas, gm, onAbrir, onNova, onApagar }) {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontFamily: fT, letterSpacing: 2, color: C.osso, fontSize: 20 }}>Fichas</h2>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{fichas.length} personagem(ns)</span>
        <Botao onClick={onNova} cheio style={{ marginLeft: "auto" }}><Plus size={14} /> Nova ficha</Botao>
      </div>
      {fichas.length === 0 && (
        <div style={{ padding: 24, border: `1px dashed ${C.linha}`, borderRadius: 12, color: C.ossoSuave, fontFamily: fX, fontStyle: "italic", textAlign: "center" }}>
          Nenhuma ficha ainda. Crie a primeira com “Nova ficha”.
        </div>
      )}
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
        {fichas.map((f) => {
          const classe = CLASSES.find((c) => c.id === f.classe);
          return (
            <div key={f.id} data-ficha-dod={f.nome} style={{ position: "relative", background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, overflow: "hidden" }}>
              <button type="button" onClick={() => onAbrir(f.id)} style={{ display: "flex", gap: 12, width: "100%", textAlign: "left", padding: 14, border: "none", background: "transparent", color: C.osso, cursor: "pointer" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", flexShrink: 0, background: f.retrato ? `center/cover url("${f.retrato}")` : C.noite2, border: `2px solid ${C.vela}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fT, color: C.vela }}>
                  {!f.retrato && (f.nome || "?").slice(0, 1)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: fT, fontSize: 15, letterSpacing: 1 }}>{f.nome || "Sem nome"}</div>
                  <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave }}>
                    {[f.legado, classe?.nome, f.trilha].filter(Boolean).join(" · ") || "a definir"} · nível {nivelDaFicha(f)}
                  </div>
                  <div style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, marginTop: 4 }}>
                    <span style={{ color: "#E0707C" }}>PV {pvAtual(f) ?? "—"}/{pvMaximo(f) ?? "—"}</span> · <span style={{ color: C.espectro }}>PE {peAtual(f)}/{peMaximo(f)}</span>
                  </div>
                  {f.jogador && <div style={{ fontFamily: fX, fontSize: 11.5, color: C.ossoSuave, fontStyle: "italic" }}>{f.jogador}</div>}
                </div>
              </button>
              {gm && (
                <button type="button" aria-label={`Apagar ${f.nome}`} title="Apagar ficha" onClick={() => { if (window.confirm(`Apagar a ficha de ${f.nome}?`)) onApagar(f.id); }}
                  style={{ position: "absolute", top: 8, right: 8, border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={14} /></button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Pontos({ total, cheios, cor, onMudar, rotuloAria }) {
  return (
    <div role="group" aria-label={rotuloAria} style={{ display: "flex", gap: 5 }}>
      {Array.from({ length: total }, (_, i) => (
        <button key={i} type="button" aria-label={`${rotuloAria} ${i + 1}`} aria-pressed={i < cheios} onClick={() => onMudar(i < cheios ? i : i + 1)}
          style={{ width: 18, height: 18, borderRadius: "50%", cursor: "pointer", border: `2px solid ${cor}`, background: i < cheios ? cor : "transparent" }} />
      ))}
    </div>
  );
}

function Recurso({ titulo, atual, max, cor, icon: Icon, onMudar }) {
  return (
    <div style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "10px 12px" }}>
      <div style={{ ...rotulo, color: cor, display: "flex", alignItems: "center", gap: 5 }}><Icon size={12} /> {titulo}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button type="button" aria-label={`${titulo} −1`} onClick={() => onMudar(atual - 1)} style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.linha}`, background: "transparent", color: C.osso, cursor: "pointer" }}>−</button>
        <span data-recurso={titulo} style={{ fontFamily: fT, fontSize: 22, color: C.osso, minWidth: 70, textAlign: "center" }}>{atual ?? "—"}<span style={{ fontSize: 14, color: C.ossoSuave }}> / {max ?? "—"}</span></span>
        <button type="button" aria-label={`${titulo} +1`} onClick={() => onMudar(atual + 1)} style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.linha}`, background: "transparent", color: C.osso, cursor: "pointer" }}>+</button>
      </div>
      {max ? <div style={{ height: 5, borderRadius: 3, background: C.linha, marginTop: 6 }}><div style={{ width: `${Math.max(0, Math.min(1, (atual ?? 0) / max)) * 100}%`, height: "100%", borderRadius: 3, background: cor }} /></div> : null}
    </div>
  );
}

function Ficha({ f, salvar, rolarNoChat, onVoltar, gm }) {
  const [teste, setTeste] = useState({ atributo: "des", vantagem: "" });
  const [ultimo, setUltimo] = useState(null);
  const muda = (p) => salvar({ ...f, ...p });
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  const pvMax = pvMaximo(f);
  async function rolar(pericia = null, atributo = teste.atributo) {
    const expr = expressaoDoTeste(f, { atributo, pericia, vantagem: teste.vantagem });
    const rot = rotuloDoTeste({ atributo, pericia, vantagem: teste.vantagem });
    const r = await rolarNoChat(f, expr, rot, { gm });
    if (r) setUltimo({ rot, total: r.total, expr, natural: r.natural });
  }
  const select = (valor, opcoes, onChange, aria) => (
    <select aria-label={aria} value={valor} onChange={(e) => onChange(e.target.value)} style={campo}>
      <option value="">—</option>
      {opcoes.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.id} value={o.id}>{o.nome}</option>))}
    </select>
  );
  return (
    <div data-ficha-aberta={f.nome} style={{ display: "grid", gap: 14 }}>
      <div><Botao onClick={onVoltar} cor={C.ossoSuave}><ArrowLeft size={14} /> Todas as fichas</Botao></div>

      {/* Identidade */}
      <section style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 14, padding: 18, display: "grid", gap: 14, gridTemplateColumns: "auto minmax(0, 1fr)" }}>
        <div style={{ width: 110, height: 110, borderRadius: "50%", background: f.retrato ? `center/cover url("${f.retrato}")` : C.noite2, border: `3px solid ${C.vela}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fT, fontSize: 36, color: C.vela }}>
          {!f.retrato && (f.nome || "?").slice(0, 1)}
        </div>
        <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", alignContent: "start" }}>
          <label style={{ gridColumn: "1 / -1" }}><span style={rotulo}>Nome</span>
            <input aria-label="Nome" value={f.nome} onChange={(e) => muda({ nome: e.target.value })} style={{ ...campo, fontFamily: fT, fontSize: 20, letterSpacing: 1 }} /></label>
          <label><span style={rotulo}>Jogador</span><input aria-label="Jogador" value={f.jogador} onChange={(e) => muda({ jogador: e.target.value })} style={campo} /></label>
          <label><span style={rotulo}>Nível</span><input aria-label="Nível" type="number" min={NIVEL_MIN} max={NIVEL_MAX} value={f.nivel} onChange={(e) => muda({ nivel: e.target.value })} style={campo} /></label>
          <label><span style={rotulo}>Legado</span>{select(f.legado, LEGADOS, (v) => muda({ legado: v }), "Legado")}</label>
          <label><span style={rotulo}>Maldição</span>{select(f.maldicao, MALDICOES, (v) => muda({ maldicao: v }), "Maldição")}</label>
          <label><span style={rotulo}>Classe</span>{select(f.classe, CLASSES, (v) => muda({ classe: v }), "Classe")}</label>
          <label><span style={rotulo}>Trilha</span>{select(f.trilha, TRILHAS, (v) => muda({ trilha: v }), "Trilha")}</label>
          <label><span style={rotulo}>Antecedente</span><input aria-label="Antecedente" value={f.antecedente} onChange={(e) => muda({ antecedente: e.target.value })} style={campo} /></label>
          <label><span style={rotulo}>Retrato (link)</span><input aria-label="Retrato" value={f.retrato} onChange={(e) => muda({ retrato: e.target.value })} placeholder="https://…" style={campo} /></label>
          <div style={{ gridColumn: "1 / -1", fontFamily: fM, fontSize: 11.5, color: C.ossoSuave }}>
            Bônus de proficiência <strong style={{ color: C.vela }}>{sinal(prof)}</strong>
            {f.classe && <> · Proteções da classe: {PROTECOES_DA_CLASSE[f.classe]}</>}
          </div>
        </div>
      </section>

      {/* Atributos e Proteções */}
      <section aria-label="Atributos" style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
        {ATRIBUTOS.map((a) => {
          const v = valorDoAtributo(f, a.id);
          const temProt = (f.protecoes || []).includes(a.id);
          return (
            <div key={a.id} data-atributo={a.id} style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, padding: "12px 10px", textAlign: "center" }}>
              <div style={{ fontFamily: fM, fontSize: 11, letterSpacing: 2, color: C.espectro }}>{a.sigla}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <button type="button" aria-label={`${a.nome} −1`} disabled={v <= ATRIBUTO_MIN} onClick={() => muda({ atributos: { ...f.atributos, [a.id]: v - 1 } })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", fontSize: 18 }}>−</button>
                <span style={{ fontFamily: fT, fontSize: 30, color: C.osso, minWidth: 44 }}>{sinal(v)}</span>
                <button type="button" aria-label={`${a.nome} +1`} disabled={v >= ATRIBUTO_MAX} onClick={() => muda({ atributos: { ...f.atributos, [a.id]: v + 1 } })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", fontSize: 18 }}>+</button>
              </div>
              <div style={{ fontFamily: fX, fontSize: 12, color: C.ossoSuave }}>{a.nome}</div>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, fontFamily: fM, fontSize: 11, color: temProt ? C.vela : C.ossoSuave, marginTop: 6 }}>
                <input type="checkbox" checked={temProt} aria-label={`Proficiente na Proteção de ${a.nome}`}
                  onChange={() => muda({ protecoes: temProt ? f.protecoes.filter((x) => x !== a.id) : [...(f.protecoes || []), a.id] })} />
                Proteção <strong data-protecao={a.id}>{protecao(f, a.id)}</strong>
              </label>
              <button type="button" onClick={() => rolar(null, a.id)} title={`Teste de ${a.nome}`} style={{ marginTop: 6, border: `1px solid ${C.linha}`, background: "transparent", color: C.vela, borderRadius: 6, padding: "2px 8px", cursor: "pointer", fontFamily: fM, fontSize: 11 }}>
                <Dices size={11} style={{ verticalAlign: -1 }} /> testar
              </button>
            </div>
          );
        })}
      </section>

      {/* Recursos */}
      <section style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <Recurso titulo="Pontos de vida" icon={Heart} cor="#E0707C" atual={pvAtual(f)} max={pvMax} onMudar={(v) => muda({ pv: Math.min(v, pvMax ?? v) })} />
        <Recurso titulo="Pontos de ênfase" icon={Sparkles} cor={C.espectro} atual={peAtual(f)} max={peMaximo(f)} onMudar={(v) => muda({ pe: Math.max(0, Math.min(v, peMaximo(f))) })} />
        <div style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "10px 12px", display: "grid", gap: 6 }}>
          <span style={{ ...rotulo, color: C.vela, display: "flex", alignItems: "center", gap: 5 }}><Flame size={12} /> Catarse ({f.catarse}/{CATARSE_MAX})</span>
          <Pontos total={CATARSE_MAX} cheios={f.catarse} cor={C.vela} rotuloAria="Catarse" onMudar={(n) => muda({ catarse: n })} />
          <Botao disabled={f.catarse <= 0} onClick={async () => { const r = await rolarNoChat(f, "1d6", "dado de catarse (soma ou tira)", { gm }); if (r) { muda({ catarse: f.catarse - 1 }); setUltimo({ rot: "Catarse", total: r.total, expr: "1d6" }); } }}>
            Usar catarse (1d6)
          </Botao>
        </div>
        <div style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "10px 12px", display: "grid", gap: 6 }}>
          <span style={{ ...rotulo, color: "#A99BC9", display: "flex", alignItems: "center", gap: 5 }}><Moon size={12} /> Sombra</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button type="button" aria-label="Sombra −1" onClick={() => muda({ sombra: f.sombra - 1 })} style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.linha}`, background: "transparent", color: C.osso, cursor: "pointer" }}>−</button>
            <span data-recurso="Sombra" style={{ fontFamily: fT, fontSize: 22, color: C.osso, minWidth: 30, textAlign: "center" }}>{f.sombra}</span>
            <button type="button" aria-label="Sombra +1" onClick={() => muda({ sombra: f.sombra + 1 })} style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.linha}`, background: "transparent", color: C.osso, cursor: "pointer" }}>+</button>
          </div>
        </div>
      </section>

      {/* Testes e perícias */}
      <section style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 14, padding: 16, display: "grid", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h3 style={{ margin: 0, fontFamily: fT, fontSize: 14, letterSpacing: 1.2, color: C.vela, display: "flex", alignItems: "center", gap: 6 }}><ScrollText size={15} /> Perícias e testes</h3>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: fM, fontSize: 11.5, color: C.ossoSuave, marginLeft: "auto" }}>
            Atributo do teste
            <select aria-label="Atributo do teste" value={teste.atributo} onChange={(e) => setTeste({ ...teste, atributo: e.target.value })} style={{ ...campo, width: "auto", padding: "4px 6px" }}>
              {ATRIBUTOS.map((a) => <option key={a.id} value={a.id}>{a.sigla} {sinal(valorDoAtributo(f, a.id))}</option>)}
            </select>
          </label>
          <div role="group" aria-label="Vantagem" style={{ display: "flex", gap: 4 }}>
            {[["", "Normal"], ["vantagem", "Vantagem"], ["desvantagem", "Desvantagem"]].map(([id, nome]) => (
              <button key={id || "normal"} type="button" aria-pressed={teste.vantagem === id} onClick={() => setTeste({ ...teste, vantagem: id })}
                style={{ padding: "4px 9px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${teste.vantagem === id ? C.vela : C.linha}`, background: teste.vantagem === id ? `${C.vela}22` : "transparent", color: teste.vantagem === id ? C.vela : C.ossoSuave }}>{nome}</button>
            ))}
          </div>
        </div>
        {ultimo && (
          <div data-ultimo-teste={ultimo.total} style={{ fontFamily: fX, fontSize: 14, color: C.osso, background: C.noite2, borderRadius: 8, padding: "8px 12px", border: `1px solid ${ultimo.natural === 20 ? C.espectro : ultimo.natural === 1 ? C.sangue : C.linha}` }}>
            {ultimo.rot}: <strong style={{ fontFamily: fT, fontSize: 20, color: C.vela }}>{ultimo.total}</strong> <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>({ultimo.expr}) · enviado ao chat da Mesa</span>
          </div>
        )}
        <div style={{ display: "grid", gap: 6, gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
          {PERICIAS.map((p) => {
            const g = grauNaPericia(f, p);
            const prox = g === "" ? "prof" : g === "prof" ? "expert" : "";
            return (
              <div key={p} data-pericia={p} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 8px", borderRadius: 8, background: C.noite2, border: `1px solid ${g ? `${C.vela}66` : C.linha}` }}>
                <button type="button" aria-label={`${p}: ${g || "sem proficiência"}`} title="Clique: sem → proficiente → expert" onClick={() => muda({ pericias: { ...f.pericias, [p]: prox || undefined } })}
                  style={{ width: 26, height: 22, borderRadius: 5, cursor: "pointer", border: `1px solid ${g ? C.vela : C.linha}`, background: g === "expert" ? C.vela : g === "prof" ? `${C.vela}33` : "transparent", color: g === "expert" ? C.noite : C.vela, fontFamily: fM, fontSize: 10, fontWeight: 700 }}>
                  {g === "expert" ? "E" : g === "prof" ? "P" : "–"}
                </button>
                <span style={{ flex: 1, fontFamily: fX, fontSize: 13.5, color: g ? C.osso : C.ossoSuave }}>{p}</span>
                <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{sinal(valorDoAtributo(f, teste.atributo) + bonusDaPericia(f, p))}</span>
                <button type="button" aria-label={`Testar ${p}`} onClick={() => rolar(p)} style={{ border: "none", background: "transparent", color: C.vela, cursor: "pointer" }}><Dices size={14} /></button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Anotações */}
      <section style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {[["aptidoes", "Aptidões", Feather], ["idiomas", "Idiomas", Feather], ["deslocamento", "Deslocamento", Shield], ["equipamento", "Equipamento e riqueza", Shield], ["notas", "Habilidades, magias e notas", ScrollText]].map(([k, t, Icon]) => (
          <label key={k} style={{ gridColumn: k === "notas" ? "1 / -1" : undefined, background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, padding: 12 }}>
            <span style={{ ...rotulo, display: "flex", alignItems: "center", gap: 5 }}><Icon size={11} /> {t}</span>
            {k === "deslocamento" ? <input aria-label={t} value={f[k]} onChange={(e) => muda({ [k]: e.target.value })} style={campo} />
              : <textarea aria-label={t} value={f[k]} rows={k === "notas" ? 6 : 3} onChange={(e) => muda({ [k]: e.target.value })} style={{ ...campo, resize: "vertical", lineHeight: 1.5 }} />}
          </label>
        ))}
      </section>
    </div>
  );
}

export default function FichasDod({ dados, gm }) {
  const { fichas, salvar, apagar, rolarNoChat, erro } = dados;
  const [abertaId, setAbertaId] = useState(null);
  const aberta = fichas.find((f) => f.id === abertaId) || null;
  return (
    <div>
      {erro && <div role="alert" style={{ marginBottom: 10, color: "#E0707C", fontFamily: fX }}>{erro}</div>}
      {aberta
        ? <Ficha f={aberta} gm={gm} salvar={salvar} rolarNoChat={rolarNoChat} onVoltar={() => setAbertaId(null)} />
        : <Lista fichas={fichas} gm={gm} onAbrir={setAbertaId} onApagar={apagar}
            onNova={() => { const f = fichaNova(`ficha:${novoId("f")}`); salvar(f); setAbertaId(f.id); }} />}
    </div>
  );
}
