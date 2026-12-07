// Fichas Skyfall do Dance of the Dead (07/12). Guardadas como objetos
// "ficha" nas tabelas da Mesa do DoD (dod_mesa_objetos) — sem tabela nova,
// com tempo real e já visíveis no "Falar como" da Mesa. Os testes rolam no
// chat da Mesa do DoD, falando como a ficha. Cálculos em dod/skyfall.js.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Dices, ArrowLeft, Heart, Flame, Moon, Sparkles, Shield, ScrollText, Feather, Swords, Wand2, Pencil, Check } from "lucide-react";
import {
  ATRIBUTOS, PERICIAS, LEGADOS, MALDICOES, CLASSES, TRILHAS, NIVEL_MIN, NIVEL_MAX, ATRIBUTO_MIN, ATRIBUTO_MAX, CATARSE_MAX,
  bonusDeProficiencia, protecao, pvMaximo, peMaximo, pvAtual, peAtual, grauNaPericia, bonusDaPericia, expressaoDoTeste,
  rotuloDoTeste, fichaNova, normalizarFicha, nivelDaFicha, valorDoAtributo, PROTECOES_DA_CLASSE,
  TIPOS_DE_DANO, CAMADAS, TIPOS_DE_MODIFICACAO, ATRIBUTOS_DE_CONJURACAO, dadosValidos, bonusDeAtaque, expressaoDoAtaque, expressaoDoDano,
  resultadoNatural, custoTotal, motivoParaNaoUsar, textoDoUso,
} from "./skyfall.js";
import { criarConexaoMesa, ESPACO_DOD, novoId, juntarObjeto, tirarObjeto, rolarExpressao, mensagemDeRolagem, mensagemDeFala } from "../mesa.js";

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
  async function falarNoChat(f, texto, { gm = false, tipo = "emote" } = {}) {
    const autor = { id: `ficha:${f.id}`, nome: f.nome || "Ficha", img: f.retrato || null, tipo: "ficha" };
    try { await conexao.enviarMensagem(mensagemDeFala(autor, texto, { gm, tipo })); } catch (e) { setErro("A mensagem não chegou ao chat da Mesa."); }
  }
  return { fichas, salvar, apagar, rolarNoChat, falarNoChat, erro };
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

// ---- Ataques (07/12) -----------------------------------------------
const OPCOES_ATRIBUTO_ATAQUE = [...ATRIBUTOS.map((a) => ({ id: a.id, nome: a.sigla })), { id: "chave", nome: "Conjuração" }];
const pequeno = { ...campo, padding: "5px 7px", fontSize: 13 };

// Rola acerto e dano no chat: 20 natural = crítico (dados dobrados), 1
// natural = erro crítico (sem dano). Magia com "metade no erro" avisa no rótulo.
async function rolarAtaqueCompleto({ f, atk, nome, vantagem, rolarNoChat, gm, metadeNoErro = false }) {
  const r = await rolarNoChat(f, expressaoDoAtaque(f, atk, vantagem), `${nome}: acerto contra a Proteção${vantagem ? ` (${vantagem})` : ""}`, { gm });
  if (!r) return null;
  const nat = resultadoNatural(r.natural);
  if (nat === "erro") return { acerto: r.total, nat };
  const expr = expressaoDoDano(f, atk, { critico: nat === "critico" });
  let dano = null;
  if (expr) {
    const rot = `${nome}: dano${atk.tipoDano ? ` ${atk.tipoDano.toLowerCase()}` : ""}${nat === "critico" ? " (crítico, dados dobrados)" : ""}${metadeNoErro ? " — se errar, metade" : ""}`;
    dano = await rolarNoChat(f, expr, rot, { gm });
  }
  return { acerto: r.total, nat, dano: dano?.total ?? null };
}

function Ataques({ f, muda, rolarNoChat, gm, vantagem, onResultado }) {
  const lista = f.ataques || [];
  const mudaAtk = (id, p) => muda({ ataques: lista.map((a) => (a.id === id ? { ...a, ...p } : a)) });
  return (
    <section aria-label="Ataques" style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 14, padding: 16, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <h3 style={{ margin: 0, fontFamily: fT, fontSize: 14, letterSpacing: 1.2, color: "#E0707C", display: "flex", alignItems: "center", gap: 6 }}><Swords size={15} /> Ataques</h3>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>acerto contra a Proteção do alvo · 20 natural dobra os dados</span>
        <Botao onClick={() => muda({ ataques: [...lista, { id: novoId("atk"), nome: "Novo ataque", atributo: "for", proficiente: true, dano: "1d8", tipoDano: "Cortante", alcance: "1,5 m" }] })} style={{ marginLeft: "auto" }}><Plus size={13} /> Ataque</Botao>
      </div>
      {lista.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhum ataque ainda.</div>}
      {lista.map((a) => {
        const valido = dadosValidos(a.dano);
        return (
          <div key={a.id} data-ataque={a.nome} style={{ display: "grid", gridTemplateColumns: "minmax(120px, 2fr) 100px 70px 90px minmax(90px, 1fr) 80px auto auto", gap: 6, alignItems: "center", background: C.noite2, borderRadius: 8, padding: 6 }}>
            <input aria-label="Nome do ataque" value={a.nome} onChange={(e) => mudaAtk(a.id, { nome: e.target.value })} style={pequeno} />
            <select aria-label="Atributo do ataque" value={a.atributo} onChange={(e) => mudaAtk(a.id, { atributo: e.target.value })} style={pequeno}>
              {OPCOES_ATRIBUTO_ATAQUE.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
            </select>
            <label title="Proficiente com a arma" style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 3 }}>
              <input type="checkbox" checked={!!a.proficiente} onChange={(e) => mudaAtk(a.id, { proficiente: e.target.checked })} aria-label="Proficiente" /> prof
            </label>
            <input aria-label="Dados de dano" value={a.dano} onChange={(e) => mudaAtk(a.id, { dano: e.target.value })} placeholder="1d8" style={{ ...pequeno, borderColor: valido ? C.linha : "#E0707C", fontFamily: fM }} />
            <select aria-label="Tipo de dano" value={a.tipoDano || ""} onChange={(e) => mudaAtk(a.id, { tipoDano: e.target.value })} style={pequeno}>
              <option value="">—</option>{TIPOS_DE_DANO.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input aria-label="Alcance" value={a.alcance || ""} onChange={(e) => mudaAtk(a.id, { alcance: e.target.value })} placeholder="alcance" style={pequeno} />
            <Botao cheio cor="#E0707C" title={`${expressaoDoAtaque(f, a, vantagem)} / dano ${expressaoDoDano(f, a) || "—"}`}
              onClick={async () => onResultado({ nome: a.nome, ...(await rolarAtaqueCompleto({ f, atk: a, nome: a.nome, vantagem, rolarNoChat, gm })) })}>
              <Dices size={13} /> {sinal(bonusDeAtaque(f, a))}
            </Botao>
            <button type="button" aria-label={`Remover ${a.nome}`} onClick={() => muda({ ataques: lista.filter((x) => x.id !== a.id) })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={13} /></button>
          </div>
        );
      })}
    </section>
  );
}

// ---- Habilidades e magias (07/12) -----------------------------------
function EditarHabilidade({ h, onSalvar, onCancelar }) {
  const [d, setD] = useState(() => ({ modificacoes: [], ...h }));
  const set = (p) => setD((x) => ({ ...x, ...p }));
  const atk = d.ataque || null;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "minmax(140px, 2fr) 120px 130px 90px" }}>
        <input aria-label="Nome da habilidade" value={d.nome} onChange={(e) => set({ nome: e.target.value })} style={pequeno} placeholder="Nome" />
        <select aria-label="Tipo" value={d.tipo} onChange={(e) => set({ tipo: e.target.value })} style={pequeno}>
          <option value="habilidade">Habilidade</option><option value="magia">Magia</option>
        </select>
        {d.tipo === "magia" ? (
          <select aria-label="Camada" value={d.camada || ""} onChange={(e) => set({ camada: e.target.value })} style={pequeno}>
            <option value="">camada —</option>{CAMADAS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        ) : <span />}
        <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 4 }}>
          PE <input aria-label="Custo em PE" type="number" min={0} value={d.custo ?? 0} onChange={(e) => set({ custo: Math.max(0, Number(e.target.value) || 0) })} style={{ ...pequeno, width: 56 }} />
        </label>
      </div>
      <textarea aria-label="Efeito" value={d.efeito || ""} onChange={(e) => set({ efeito: e.target.value })} rows={3} placeholder="Efeito (o que a habilidade faz)" style={{ ...pequeno, resize: "vertical" }} />
      <label style={{ fontFamily: fM, fontSize: 11.5, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 5 }}>
        <input type="checkbox" checked={!!atk} onChange={(e) => set({ ataque: e.target.checked ? { atributo: d.tipo === "magia" ? "chave" : "for", proficiente: true, dano: "1d6", tipoDano: "", metadeNoErro: d.tipo === "magia" } : null })} /> Faz ataque com dano
      </label>
      {atk && (
        <div style={{ display: "grid", gap: 6, gridTemplateColumns: "100px 70px 90px minmax(100px, 1fr) auto", alignItems: "center" }}>
          <select aria-label="Atributo do ataque da habilidade" value={atk.atributo} onChange={(e) => set({ ataque: { ...atk, atributo: e.target.value } })} style={pequeno}>
            {OPCOES_ATRIBUTO_ATAQUE.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
          <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}><input type="checkbox" checked={!!atk.proficiente} onChange={(e) => set({ ataque: { ...atk, proficiente: e.target.checked } })} /> prof</label>
          <input aria-label="Dano da habilidade" value={atk.dano || ""} onChange={(e) => set({ ataque: { ...atk, dano: e.target.value } })} style={{ ...pequeno, fontFamily: fM, borderColor: !atk.dano || dadosValidos(atk.dano) ? C.linha : "#E0707C" }} placeholder="2d6" />
          <select aria-label="Tipo de dano da habilidade" value={atk.tipoDano || ""} onChange={(e) => set({ ataque: { ...atk, tipoDano: e.target.value } })} style={pequeno}>
            <option value="">—</option>{TIPOS_DE_DANO.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}><input type="checkbox" checked={!!atk.metadeNoErro} onChange={(e) => set({ ataque: { ...atk, metadeNoErro: e.target.checked } })} /> metade no erro</label>
        </div>
      )}
      <div style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, letterSpacing: 1 }}>MODIFICAÇÕES</div>
      {(d.modificacoes || []).map((m) => (
        <div key={m.id} style={{ display: "grid", gap: 6, gridTemplateColumns: "minmax(110px, 1fr) 110px 70px minmax(140px, 2fr) auto", alignItems: "center" }}>
          <input aria-label="Nome da modificação" value={m.nome} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, nome: e.target.value } : x)) })} style={pequeno} />
          <select aria-label="Tipo da modificação" value={m.tipo || "ADICIONA"} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, tipo: e.target.value } : x)) })} style={pequeno}>
            {TIPOS_DE_MODIFICACAO.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input aria-label="Custo da modificação" type="number" min={0} value={m.custo ?? 1} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, custo: Math.max(0, Number(e.target.value) || 0) } : x)) })} style={pequeno} />
          <input aria-label="Efeito da modificação" value={m.efeito || ""} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, efeito: e.target.value } : x)) })} style={pequeno} placeholder="efeito" />
          <button type="button" aria-label="Remover modificação" onClick={() => set({ modificacoes: d.modificacoes.filter((x) => x.id !== m.id) })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={12} /></button>
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Botao cor={C.ossoSuave} onClick={() => set({ modificacoes: [...(d.modificacoes || []), { id: novoId("mod"), nome: "Modificação", tipo: "ADICIONA", custo: 1, efeito: "" }] })}><Plus size={12} /> Modificação</Botao>
        <Botao cor={C.ossoSuave} onClick={onCancelar} style={{ marginLeft: "auto" }}>Cancelar</Botao>
        <Botao cheio onClick={() => onSalvar({ ...d, nome: (d.nome || "").trim() || "Sem nome" })}><Check size={13} /> Salvar</Botao>
      </div>
    </div>
  );
}

function CartaoHabilidade({ f, h, muda, rolarNoChat, falarNoChat, gm, vantagem, onResultado }) {
  const [editando, setEditando] = useState(!h.nome || h._nova);
  const [mods, setMods] = useState([]);
  const lista = f.habilidades || [];
  const salvarH = (nova) => { const { _nova, ...limpa } = nova; muda({ habilidades: lista.map((x) => (x.id === h.id ? limpa : x)) }); setEditando(false); };
  const c = custoTotal(h, mods);
  const motivo = motivoParaNaoUsar(f, h, mods);
  const cor = h.tipo === "magia" ? C.espectro : C.vela;
  async function usar() {
    if (motivo) return;
    muda({ pe: peAtual(f) - c.total });
    await falarNoChat(f, textoDoUso(h, mods), { gm });
    let res = null;
    if (h.ataque) res = await rolarAtaqueCompleto({ f, atk: h.ataque, nome: h.nome, vantagem, rolarNoChat, gm, metadeNoErro: !!h.ataque.metadeNoErro });
    onResultado({ nome: `${h.nome} (−${c.total} PE)`, ...(res || {}) });
    setMods([]);
  }
  return (
    <div data-habilidade={h.nome} style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderLeft: `3px solid ${cor}`, borderRadius: 10, padding: 12 }}>
      {editando ? <EditarHabilidade h={h} onSalvar={salvarH} onCancelar={() => (h._nova ? muda({ habilidades: lista.filter((x) => x.id !== h.id) }) : setEditando(false))} /> : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontFamily: fT, fontSize: 15, color: C.osso }}>{h.nome}</strong>
            <span style={{ fontFamily: fM, fontSize: 11, color: cor }}>{h.tipo === "magia" ? `Magia${h.camada ? ` · ${h.camada}` : ""}` : "Habilidade"} · {h.custo || 0} PE</span>
            {h.ataque && <span style={{ fontFamily: fM, fontSize: 11, color: "#E0707C" }}>ataque {sinal(bonusDeAtaque(f, h.ataque))} · {expressaoDoDano(f, h.ataque) || "sem dano"}{h.ataque.tipoDano ? ` ${h.ataque.tipoDano.toLowerCase()}` : ""}</span>}
            <span style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
              <button type="button" aria-label={`Editar ${h.nome}`} onClick={() => setEditando(true)} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Pencil size={13} /></button>
              <button type="button" aria-label={`Remover ${h.nome}`} onClick={() => { if (window.confirm(`Remover ${h.nome}?`)) muda({ habilidades: lista.filter((x) => x.id !== h.id) }); }} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={13} /></button>
            </span>
          </div>
          {h.efeito && <div style={{ fontFamily: fX, fontSize: 13.5, color: C.ossoSuave, marginTop: 4, whiteSpace: "pre-wrap" }}>{h.efeito}</div>}
          {(h.modificacoes || []).length > 0 && (
            <div role="group" aria-label={`Modificações de ${h.nome}`} style={{ display: "grid", gap: 3, marginTop: 6 }}>
              {h.modificacoes.map((m) => (
                <label key={m.id} style={{ fontFamily: fX, fontSize: 13, color: C.osso, display: "flex", gap: 6, alignItems: "baseline" }}>
                  <input type="checkbox" checked={mods.includes(m.id)} onChange={(e) => setMods((l) => (e.target.checked ? [...l, m.id] : l.filter((x) => x !== m.id)))} />
                  <span><strong>{m.nome}</strong> <span style={{ fontFamily: fM, fontSize: 10.5, color: cor }}>+{m.custo || 0} PE [{m.tipo || "ADICIONA"}]</span> {m.efeito}</span>
                </label>
              ))}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <Botao cheio cor={cor} disabled={!!motivo} title={motivo || ""} onClick={usar}>{h.tipo === "magia" ? <Wand2 size={13} /> : <Sparkles size={13} />} Usar ({c.total} PE)</Botao>
            {motivo && <span style={{ fontFamily: fM, fontSize: 11, color: "#E0707C" }}>{motivo}</span>}
          </div>
        </>
      )}
    </div>
  );
}

function Habilidades({ f, muda, rolarNoChat, falarNoChat, gm, vantagem, onResultado }) {
  const lista = f.habilidades || [];
  const nova = (tipo) => muda({ habilidades: [...lista, { id: novoId("hab"), nome: "", tipo, camada: tipo === "magia" ? "Superficial" : "", custo: tipo === "magia" ? 2 : 1, efeito: "", modificacoes: [], ataque: null, _nova: true }] });
  return (
    <section aria-label="Habilidades e magias" style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 14, padding: 16, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, fontFamily: fT, fontSize: 14, letterSpacing: 1.2, color: C.espectro, display: "flex", alignItems: "center", gap: 6 }}><Wand2 size={15} /> Habilidades e magias</h3>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>PE {peAtual(f)}/{peMaximo(f)} · modificações até +{bonusDeProficiencia(nivelDaFicha(f))} PE</span>
        <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 5 }}>
          Atributo de conjuração
          <select aria-label="Atributo de conjuração" value={f.atributoConjuracao || ""} onChange={(e) => muda({ atributoConjuracao: e.target.value })} style={{ ...pequeno, width: "auto" }}>
            <option value="">—</option>{ATRIBUTOS_DE_CONJURACAO.map((id) => <option key={id} value={id}>{ATRIBUTOS.find((a) => a.id === id).sigla}</option>)}
          </select>
        </label>
        <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <Botao onClick={() => nova("habilidade")}><Plus size={13} /> Habilidade</Botao>
          <Botao cor={C.espectro} onClick={() => nova("magia")}><Plus size={13} /> Magia</Botao>
        </span>
      </div>
      {lista.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhuma habilidade ou magia ainda.</div>}
      {lista.map((h) => <CartaoHabilidade key={h.id} f={f} h={h} muda={muda} rolarNoChat={rolarNoChat} falarNoChat={falarNoChat} gm={gm} vantagem={vantagem} onResultado={onResultado} />)}
    </section>
  );
}

function Ficha({ f, salvar, rolarNoChat, falarNoChat, onVoltar, gm }) {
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

      {/* 07/12: ataques e habilidades/magias */}
      <Ataques f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} vantagem={teste.vantagem}
        onResultado={(r) => setUltimo({ rot: r.nome, total: r.acerto, expr: r.nat === "critico" ? "crítico!" : r.nat === "erro" ? "erro crítico" : `dano ${r.dano ?? "—"}`, natural: r.nat === "critico" ? 20 : r.nat === "erro" ? 1 : null })} />
      <Habilidades f={f} muda={muda} rolarNoChat={rolarNoChat} falarNoChat={falarNoChat} gm={gm} vantagem={teste.vantagem}
        onResultado={(r) => setUltimo({ rot: r.nome, total: r.acerto ?? "usado", expr: r.acerto == null ? "enviado ao chat" : r.nat === "critico" ? "crítico!" : r.nat === "erro" ? "erro crítico" : `dano ${r.dano ?? "—"}`, natural: r.nat === "critico" ? 20 : r.nat === "erro" ? 1 : null })} />

      {/* Anotações */}
      <section style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {[["aptidoes", "Aptidões", Feather], ["idiomas", "Idiomas", Feather], ["deslocamento", "Deslocamento", Shield], ["equipamento", "Equipamento e riqueza", Shield], ["notas", "Notas", ScrollText]].map(([k, t, Icon]) => (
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
  const { fichas, salvar, apagar, rolarNoChat, falarNoChat, erro } = dados;
  const [abertaId, setAbertaId] = useState(null);
  const aberta = fichas.find((f) => f.id === abertaId) || null;
  return (
    <div>
      {erro && <div role="alert" style={{ marginBottom: 10, color: "#E0707C", fontFamily: fX }}>{erro}</div>}
      {aberta
        ? <Ficha f={aberta} gm={gm} salvar={salvar} rolarNoChat={rolarNoChat} falarNoChat={falarNoChat} onVoltar={() => setAbertaId(null)} />
        : <Lista fichas={fichas} gm={gm} onAbrir={setAbertaId} onApagar={apagar}
            onNova={() => { const f = fichaNova(`ficha:${novoId("f")}`); salvar(f); setAbertaId(f.id); }} />}
    </div>
  );
}
