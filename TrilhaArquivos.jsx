// Trilha com arquivos de áudio enviados ao site (08/12). Componentes:
// GerenciadorDeArquivos (GM sobe e remove faixas, vê o espaço usado),
// PlayerLocalArquivos (ouvir sozinho), PlayerDoGmArquivos (toca para todos)
// e PlayerSeguidorArquivos (segue o GM). Lógica pura em audioTrilha.js.
import React, { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Play, Pause, SkipBack, SkipForward, Repeat, Repeat1, Radio, Square, Volume2, ArrowUp, ArrowDown, HardDrive, Loader2, Pencil, Shuffle, GripVertical, ChevronDown, ChevronRight, LayoutList } from "lucide-react";
import { supabase } from "./supabaseClient.js";
import { BUCKET_TRILHAS, ACCEPT, conferirArquivo, caminhoDoArquivo, nomeDaFaixa, pastaDoSite, formatarTamanho, formatarTempo, proximaFaixa, proximaAleatoria, decidirAudio, duracaoTotal, formatarTotal } from "./audioTrilha.js";
import { BATIDA_MS, VOLUME_GM_PADRAO } from "./trilhaAoVivo.js";
import { urlTocavel, guardarNoAparelho, apagarDoAparelho, estaNoAparelho, SUAVE_MS as SUAVE } from "./motorDeAudio.js";

// Arrastar faixas (09/12): o tipo leva { de, faixaId } em JSON.
export const TIPO_FAIXA = "text/x-point-faixa";
export function lerArrasto(ev, tipo) {
  try { return JSON.parse(ev.dataTransfer.getData(tipo) || "null"); } catch (e) { return null; }
}
export function temArrasto(ev, tipo) {
  return [...(ev.dataTransfer?.types || [])].includes(tipo);
}

// Campo de nome que salva no Enter ou ao sair, e cancela no Esc.
export function CampoDeNome({ valor, onSalvar, onCancelar, rotulo, cor, max = 80 }) {
  const [t, setT] = useState(valor);
  const feito = useRef(false);
  const fim = (salvar) => { if (feito.current) return; feito.current = true; if (salvar && t.trim() && t.trim() !== valor) onSalvar(t); else onCancelar(); };
  return (
    <input autoFocus value={t} data-campo-nome maxLength={max} aria-label={rotulo} onChange={(e) => setT(e.target.value)} onFocus={(e) => e.target.select()}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); fim(true); } if (e.key === "Escape") { e.preventDefault(); fim(false); } }}
      onBlur={() => fim(true)}
      style={{ flex: 1, minWidth: 0, padding: "3px 6px", borderRadius: 6, border: `1px solid ${cor.destaque}`, background: cor.campo || "#00000044", color: cor.texto, fontSize: 12.5, outline: "none" }} />
  );
}

const btn = (cor, extra = {}) => ({ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5, padding: "6px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: "transparent", color: cor.texto, cursor: "pointer", fontSize: 12, ...extra });
const icone = (cor, ativo) => ({ background: "none", border: "none", cursor: "pointer", padding: 3, color: ativo ? cor.destaque : cor.suave, display: "inline-flex" });

// ---- espaço usado (pasta do site no Storage) ----
export async function espacoUsado(site) {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(BUCKET_TRILHAS).list(pastaDoSite(site), { limit: 1000 });
  if (error) throw error;
  const itens = (data || []).filter((o) => o.name && o.metadata);
  return { bytes: itens.reduce((s, o) => s + (Number(o.metadata?.size) || 0), 0), arquivos: itens.length };
}

// Duração de um áudio (segundos) só pelos metadados; null se não der.
export function medirDuracao(src, limiteMs = 10000) {
  return new Promise((resolve) => {
    let a;
    try { a = new Audio(); } catch (e) { resolve(null); return; }
    let feito = false;
    const fim = (v) => { if (feito) return; feito = true; clearTimeout(t); try { a.removeAttribute("src"); a.load(); } catch (e) { /* ok */ } resolve(v); };
    const t = setTimeout(() => fim(null), limiteMs);
    a.preload = "metadata";
    a.crossOrigin = "anonymous";
    a.addEventListener("loadedmetadata", () => fim(Number.isFinite(a.duration) && a.duration > 0 ? a.duration : null));
    a.addEventListener("error", () => fim(null));
    a.src = src;
  });
}
async function duracaoDoArquivo(arq) {
  let url = null;
  try { url = URL.createObjectURL(arq); return await medirDuracao(url, 6000); } catch (e) { return null; } finally { if (url) URL.revokeObjectURL(url); }
}

export async function apagarArquivoDoSite(faixa) {
  if (faixa.path && supabase) await supabase.storage.from(BUCKET_TRILHAS).remove([faixa.path]);
  await apagarDoAparelho(faixa.url);
}

// ---- GM: subir, ordenar e remover faixas ----
export function GerenciadorDeArquivos({ site, playlist, atualizar, urlEmUsoFora, cor, outras = [], onMover, onRenomearFaixa, onApagar, recolhido = false, onAlternar, onAbrirGestao, completo = false, acoesExtras }) {
  const [editando, setEditando] = useState(null); // id da faixa em edição
  const [alvo, setAlvo] = useState(null); // faixa sobre a qual se arrasta
  const [soltando, setSoltando] = useState(false); // arquivos do computador por cima
  const total = duracaoTotal(playlist.faixas);
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState([]); // [{ nome, estado }]
  const [erros, setErros] = useState([]);
  const [espaco, setEspaco] = useState(null);
  const recarregarEspaco = () => espacoUsado(site).then(setEspaco).catch(() => setEspaco(null));
  useEffect(() => { recarregarEspaco(); }, [site]); // eslint-disable-line react-hooks/exhaustive-deps

  async function enviar(arquivos) {
    const lista = [...arquivos];
    setErros([]);
    const problemas = [];
    for (const arq of lista) {
      const c = conferirArquivo(arq);
      if (!c.ok) { problemas.push(c.erro); continue; }
      setEnviando((e) => [...e, { nome: arq.name }]);
      try {
        if (!supabase) throw new Error("Sem conexão com o banco.");
        const path = caminhoDoArquivo(site, arq.name);
        const { error } = await supabase.storage.from(BUCKET_TRILHAS).upload(path, arq, { contentType: c.tipo, cacheControl: "31536000", upsert: false });
        if (error) throw error;
        const url = supabase.storage.from(BUCKET_TRILHAS).getPublicUrl(path).data.publicUrl;
        const duracao = await duracaoDoArquivo(arq);
        const faixa = { id: `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, nome: nomeDaFaixa(arq.name), url, path, tamanho: arq.size, ...(duracao ? { duracao: Math.round(duracao) } : {}) };
        atualizar(playlist.id, (p) => ({ ...p, faixas: [...(p.faixas || []), faixa] }));
        // Quem subiu já fica com a música no aparelho.
        try { const cache = await caches.open("point-trilhas-v1"); await cache.put(url, new Response(arq, { headers: { "Content-Type": c.tipo } })); } catch (e) { /* ok */ }
      } catch (e) {
        problemas.push(`"${arq.name}": ${String(e.message || "falhou ao enviar").replace(/\.$/, "")}.`);
      } finally {
        setEnviando((e) => e.filter((x) => x.nome !== arq.name));
      }
    }
    setErros(problemas);
    recarregarEspaco();
  }

  async function remover(faixa) {
    if (onApagar) { if (await onApagar(faixa)) recarregarEspaco(); return; }
    if (!window.confirm(`Apagar "${faixa.nome}" desta playlist?`)) return;
    atualizar(playlist.id, (p) => ({ ...p, faixas: p.faixas.filter((f) => f.id !== faixa.id) }));
    if (!urlEmUsoFora(faixa.url, playlist.id, faixa.id)) {
      try { await apagarArquivoDoSite(faixa); } catch (e) { /* ok */ }
      recarregarEspaco();
    }
  }
  function mover(i, d) {
    atualizar(playlist.id, (p) => {
      const f = [...p.faixas];
      const j = i + d;
      if (j < 0 || j >= f.length) return p;
      [f[i], f[j]] = [f[j], f[i]];
      return { ...p, faixas: f };
    });
  }

  return (
    <div data-gerenciador-arquivos
      onDragOver={(e) => { if (temArrasto(e, "Files")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; setSoltando(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSoltando(false); }}
      onDrop={(e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); setSoltando(false); enviar(e.dataTransfer.files); } }}
      style={{ position: "relative", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 6, padding: 8, borderRadius: 10, border: `${soltando ? 2 : 1}px dashed ${soltando ? cor.destaque : cor.borda}`, background: soltando ? `${cor.destaque}1F` : "transparent" }}>
      {soltando && <div data-soltar-aqui style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 10, background: `${cor.fundo}E6`, color: cor.destaque, fontWeight: 700, fontSize: 14, pointerEvents: "none", zIndex: 2, textAlign: "center", padding: 8 }}>Solte para enviar para {playlist.nome}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {onAlternar ? (
          <button type="button" onClick={onAlternar} aria-expanded={!recolhido} aria-label={recolhido ? "Mostrar faixas enviadas" : "Esconder faixas enviadas"} title={recolhido ? "Mostrar as faixas" : "Esconder as faixas"}
            style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 4, background: "none", border: "none", color: cor.texto, cursor: "pointer", padding: 0, textAlign: "left" }}>
            {recolhido ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
            <strong style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Faixas de {playlist.nome}</strong>
            <span style={{ fontSize: 11, color: cor.suave, flex: "none" }}>({(playlist.faixas || []).length}{total.segundos ? ` · ${formatarTotal(total.segundos)}` : ""})</span>
          </button>
        ) : (
          <strong style={{ fontSize: 12.5, flex: 1 }}>Faixas de {playlist.nome}
            <span data-tempo-total style={{ fontWeight: 400, fontSize: 11.5, color: cor.suave }}> · {(playlist.faixas || []).length} faixa{(playlist.faixas || []).length === 1 ? "" : "s"}{total.segundos ? ` · ${formatarTotal(total.segundos)}${total.faltam ? ` (+${total.faltam} sem duração)` : ""}` : ""}</span>
          </strong>
        )}
        {onAbrirGestao && <button type="button" onClick={onAbrirGestao} aria-label="Abrir a gestão de música" title="Gestão de música (aba)" style={icone(cor)}><LayoutList size={14} /></button>}
        <button type="button" onClick={() => inputRef.current?.click()} style={btn(cor, { background: cor.destaque, color: cor.botaoTexto, border: "none", fontWeight: 700 })} aria-label="Enviar músicas">
          <Upload size={13} /> Enviar músicas
        </button>
        <input ref={inputRef} type="file" accept={ACCEPT} multiple hidden aria-label="Arquivos de música" data-input-musicas
          onChange={(e) => { const f = e.target.files; if (f?.length) enviar(f); e.target.value = ""; }} />
      </div>
      {!recolhido && <div style={{ fontSize: 11, color: cor.suave }}>MP3, OGG ou M4A, até 15 MB cada{completo ? " — ou arraste os arquivos do computador para cá" : ""}. Use músicas livres para uso: os arquivos ficam públicos.</div>}
      {recolhido ? null : (playlist.faixas || []).length > 1 || outras.length ? <div style={{ fontSize: 11, color: cor.suave }}>Arraste pela alça para reordenar ou solte sobre outra playlist acima para mover. No celular, use o seletor ⇄.</div> : null}
      {!recolhido && (playlist.faixas || []).map((f, i) => (
        <div key={f.id} data-faixa-gerenciador={f.id} draggable={editando !== f.id}
          onDragStart={(e) => { e.dataTransfer.setData(TIPO_FAIXA, JSON.stringify({ de: playlist.id, faixaId: f.id })); e.dataTransfer.effectAllowed = "move"; }}
          onDragOver={(e) => { if (temArrasto(e, TIPO_FAIXA)) { e.preventDefault(); setAlvo(f.id); } }}
          onDragLeave={() => setAlvo((a) => (a === f.id ? null : a))}
          onDrop={(e) => { const d = lerArrasto(e, TIPO_FAIXA); setAlvo(null); if (d) { e.preventDefault(); onMover?.(d.de, d.faixaId, playlist.id, f.id); } }}
          onDragEnd={() => setAlvo(null)}
          style={{ display: "flex", flexWrap: completo ? "wrap" : undefined, alignItems: "center", gap: 4, fontSize: 12.5, borderTop: `2px solid ${alvo === f.id ? cor.destaque : "transparent"}`, cursor: "grab" }}>
          <GripVertical size={12} color={cor.suave} aria-hidden="true" style={{ flex: "none" }} />
          <span style={{ color: cor.suave, width: 18, textAlign: "right" }}>{i + 1}</span>
          {editando === f.id ? (
            <CampoDeNome valor={f.nome} rotulo={`Novo nome de ${f.nome}`} cor={cor} onSalvar={(n) => { onRenomearFaixa?.(playlist.id, f.id, n); setEditando(null); }} onCancelar={() => setEditando(null)} />
          ) : (
            <span onDoubleClick={() => setEditando(f.id)} title="Dois cliques para renomear" style={{ flex: completo ? "1 1 150px" : 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.nome}</span>
          )}
          {completo && editando !== f.id ? <span data-duracao style={{ fontSize: 10.5, color: cor.suave, width: 34, textAlign: "right" }}>{f.duracao ? formatarTempo(f.duracao) : "—"}</span> : null}
          {completo && f.tamanho && editando !== f.id ? <span style={{ fontSize: 10.5, color: cor.suave }}>{formatarTamanho(f.tamanho)}</span> : null}
          {acoesExtras && editando !== f.id ? acoesExtras(f, i) : null}
          <button type="button" onClick={() => setEditando(f.id)} aria-label={`Renomear ${f.nome}`} title="Renomear" style={icone(cor)}><Pencil size={12} /></button>
          {outras.length > 0 && (
            <select value="" aria-label={`Mover ${f.nome} para outra playlist`} title="Mover para outra playlist"
              onChange={(e) => { if (e.target.value) onMover?.(playlist.id, f.id, e.target.value, null); }}
              style={{ width: 30, padding: 0, border: "none", background: "transparent", color: cor.suave, cursor: "pointer", fontSize: 12, appearance: "none", textAlign: "center" }}>
              <option value="">⇄</option>
              {outras.map((p) => <option key={p.id} value={p.id} style={{ color: "#000" }}>Mover para {p.nome}</option>)}
            </select>
          )}
          {completo && <button type="button" onClick={() => mover(i, -1)} aria-label={`Subir ${f.nome}`} style={icone(cor)}><ArrowUp size={12} /></button>}
          {completo && <button type="button" onClick={() => mover(i, 1)} aria-label={`Descer ${f.nome}`} style={icone(cor)}><ArrowDown size={12} /></button>}
          <button type="button" onClick={() => remover(f)} aria-label={`Apagar ${f.nome}`} style={icone(cor)}><Trash2 size={12} /></button>
        </div>
      ))}
      {!recolhido && (playlist.faixas || []).length > 0 && (
        <div aria-hidden="true" onDragOver={(e) => { if (temArrasto(e, TIPO_FAIXA)) { e.preventDefault(); setAlvo("fim"); } }} onDragLeave={() => setAlvo(null)}
          onDrop={(e) => { const d = lerArrasto(e, TIPO_FAIXA); setAlvo(null); if (d) { e.preventDefault(); onMover?.(d.de, d.faixaId, playlist.id, null); } }}
          style={{ height: 8, borderTop: `2px solid ${alvo === "fim" ? cor.destaque : "transparent"}` }} />
      )}
      {enviando.map((e) => (
        <div key={e.nome} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: cor.suave }}>
          <Loader2 size={12} className="girar" /> Enviando {e.nome}…
        </div>
      ))}
      {erros.map((e) => <div key={e} role="alert" style={{ color: "#F2A0A8", fontSize: 12 }}>{e}</div>)}
      {!recolhido && <div data-espaco-usado style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: cor.suave }}>
        <HardDrive size={12} />
        {espaco ? `Espaço usado pelas músicas deste site: ${formatarTamanho(espaco.bytes)} (${espaco.arquivos} arquivo${espaco.arquivos === 1 ? "" : "s"})` : "Espaço usado: indisponível"}
      </div>}
      <style>{"@keyframes girar{to{transform:rotate(360deg)}} .girar{animation:girar 1s linear infinite}"}</style>
    </div>
  );
}

// ---- ouvir sozinho (sem sincronia) ----
// Linha de faixa nas listas dos players; com onApagar (GM), lixeira ao lado.
function LinhaDaFaixa({ f, i, ativa, onTocar, onApagar, cor, rotulo }) {
  return (
    <div role="listitem" data-linha-faixa={f.id} style={{ display: "flex", alignItems: "center", gap: 2, borderRadius: 6, background: ativa ? "#ffffff14" : "none" }}>
      <button type="button" onClick={onTocar} aria-label={rotulo}
        style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", color: cor.texto, cursor: "pointer", fontSize: 12.5, padding: "3px 6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {i + 1}. {f.nome}
      </button>
      {onApagar && <button type="button" onClick={onApagar} aria-label={`Apagar ${f.nome} da playlist`} title="Apagar da playlist" style={icone(cor)}><Trash2 size={12} /></button>}
    </div>
  );
}

export function PlayerLocalArquivos({ playlist, cor, onApagar }) {
  const audioRef = useRef(null);
  const [indice, setIndice] = useState(0);
  const [src, setSrc] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const faixas = playlist.faixas || [];
  const faixa = faixas[Math.min(indice, faixas.length - 1)];
  const [comecou, setComecou] = useState(false);
  useEffect(() => {
    if (!faixa || !comecou) return undefined;
    let vivo = true;
    let blob = null;
    setCarregando(true);
    urlTocavel(faixa.url).then(({ src: s, local }) => {
      if (!vivo) { if (local) URL.revokeObjectURL(s); return; }
      if (local) blob = s;
      setSrc(s);
      setCarregando(false);
      const prox = faixas[proximaFaixa(indice, faixas.length, "playlist")];
      if (prox) guardarNoAparelho(prox.url).catch(() => {});
    });
    return () => { vivo = false; if (blob) setTimeout(() => URL.revokeObjectURL(blob), 1000); };
  }, [faixa?.url, comecou]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (src && audioRef.current) audioRef.current.play().catch(() => {}); }, [src]);
  if (!faixas.length) return <div style={{ fontSize: 12, color: cor.suave }}>Esta playlist ainda não tem músicas.</div>;
  return (
    <div data-player-local-arquivos style={{ display: "grid", gap: 6 }}>
      {!comecou ? (
        <button type="button" onClick={() => setComecou(true)} style={{ padding: "10px 12px", borderRadius: 10, border: "none", background: cor.destaque, color: cor.botaoTexto, fontWeight: 700, cursor: "pointer", fontSize: 13.5 }}>
          Ouvir: {playlist.nome}
        </button>
      ) : (
        <>
          <div style={{ fontSize: 12.5 }}>{carregando ? "Baixando… " : "Tocando: "}<strong>{faixa?.nome}</strong></div>
          <audio ref={audioRef} src={src || undefined} controls style={{ width: "100%" }}
            onEnded={() => setIndice((i) => proximaFaixa(i, faixas.length, "playlist") ?? 0)} />
        </>
      )}
      <div role="list" style={{ display: "grid", gap: 2, maxHeight: 150, overflowY: "auto" }}>
        {faixas.map((f, i) => (
          <LinhaDaFaixa key={f.id} f={f} i={i} cor={cor} ativa={i === indice && comecou} onTocar={() => { setComecou(true); setIndice(i); }}
            onApagar={onApagar ? () => onApagar(playlist.id, f) : null} />
        ))}
      </div>
    </div>
  );
}

function BarraDeTempo({ motor, cor, onBuscar }) {
  const [t, setT] = useState({ tempo: 0, dur: 0 });
  useEffect(() => {
    const atualizar = () => setT({ tempo: motor.tempo(), dur: motor.duracao() });
    const tirar = [motor.on("timeupdate", atualizar), motor.on("loadedmetadata", atualizar), motor.on("seeked", atualizar)];
    return () => tirar.forEach((f) => f());
  }, [motor]);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: cor.suave }}>
      <span data-tempo>{formatarTempo(t.tempo)}</span>
      {onBuscar ? (
        <input type="range" min={0} max={Math.max(1, t.dur)} step={1} value={Math.min(t.tempo, t.dur || 0)} aria-label="Posição da música"
          onChange={(e) => onBuscar(Number(e.target.value))} style={{ flex: 1, accentColor: cor.destaque }} />
      ) : (
        <div style={{ flex: 1, height: 4, borderRadius: 2, background: "#ffffff22", overflow: "hidden" }}>
          <div style={{ width: `${t.dur ? (100 * t.tempo) / t.dur : 0}%`, height: "100%", background: cor.destaque }} />
        </div>
      )}
      <span>{formatarTempo(t.dur)}</span>
    </div>
  );
}

// ---- GM toca para todos ----
export function PlayerDoGmArquivos({ playlist, motor, dono, publicar, onParar, cor, inicio = 0, posicaoInicial = 0, onApagar }) {
  const faixas = playlist.faixas || [];
  const [indice, setIndice] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [repetir, setRepetir] = useState("playlist");
  const [volumeGm, setVolumeGm] = useState(VOLUME_GM_PADRAO); // 16/12: começa na metade
  const [aleatorio, setAleatorio] = useState(false);
  const tocadas = useRef([]); // índices já tocados nesta volta (aleatório)
  const faixaAtualId = useRef(null);
  const est = useRef({});
  est.current = { ...est.current, indice, repetir, volumeGm, faixas, aleatorio };
  const adiado = useRef(null);

  function enviarAgora() {
    const { indice: i, repetir: r, volumeGm: v, faixas: fs } = est.current;
    publicar({
      ativo: true, fonte: "arquivos", dono, nome: playlist.nome, playlistId: playlist.id,
      faixas: fs.map(({ id, nome, url }) => ({ id, nome, url })),
      indice: i, posicao: motor.tempo(), tocando: motor.tocando() && !est.current.pausando, t: Date.now(), repetir: r, volumeGm: v,
    });
  }
  function enviar() { clearTimeout(adiado.current); adiado.current = setTimeout(enviarAgora, 350); }

  async function irPara(i, tocar = true, posicao = 0) {
    const fs = est.current.faixas;
    if (!fs[i]) return;
    // Desce o volume da faixa que estava tocando antes de trocar.
    if (motor.tocando()) { est.current.pausando = true; enviarAgora(); await motor.rampa(0, 350); }
    est.current.pausando = false;
    setIndice(i);
    est.current.indice = i;
    faixaAtualId.current = fs[i].id;
    if (!tocadas.current.includes(i)) tocadas.current = [...tocadas.current, i];
    setCarregando(true);
    await motor.carregar(fs[i], posicao, tocar);
    setCarregando(false);
    enviar();
    const prox = fs[proximaFaixa(i, fs.length, "playlist")];
    if (prox) guardarNoAparelho(prox.url).catch(() => {});
  }

  useEffect(() => {
    motor.setVolume({ gm: 1 });
    // Se a música anterior ainda está descendo (troca de playlist), espera.
    motor.esperarSaida().then(() => irPara(Math.min(Math.max(0, inicio), Math.max(0, faixas.length - 1)), true, posicaoInicial));
    const tirar = [
      motor.on("play", () => { setTocando(true); enviar(); }),
      motor.on("pause", () => { setTocando(false); enviar(); }),
      motor.on("seeked", () => enviar()),
      motor.on("ended", () => {
        const { indice: i, repetir: r, faixas: fs, aleatorio: al } = est.current;
        if (r === "faixa") { motor.buscar(0); motor.tocar(); enviar(); return; }
        const n = seguinte(i, fs.length, r, al);
        if (n == null) { setTocando(false); enviar(); } else irPara(n, true);
      }),
    ];
    const batida = setInterval(() => { if (motor.tocando()) enviarAgora(); }, BATIDA_MS);
    return () => { tirar.forEach((f) => f()); clearInterval(batida); clearTimeout(adiado.current); motor.pararSuave(); };
  }, [playlist.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Próxima faixa no fim ou no botão: em ordem ou sorteada.
  function seguinte(i, total, r, al) {
    if (!al) return proximaFaixa(i, total, r);
    const n = proximaAleatoria(i, total, tocadas.current, r);
    if (n != null && tocadas.current.length >= total) tocadas.current = [];
    return n;
  }

  // Faixas adicionadas, removidas, movidas ou renomeadas durante a
  // transmissão vão para todos; a faixa que toca continua a mesma.
  const assinatura = faixas.map((f) => `${f.id}:${f.nome}`).join("|");
  useEffect(() => {
    const j = faixas.findIndex((f) => f.id === faixaAtualId.current);
    if (j >= 0 && j !== est.current.indice) { setIndice(j); est.current.indice = j; }
    tocadas.current = tocadas.current.filter((k) => k < faixas.length);
    enviar();
  }, [assinatura, playlist.nome]); // eslint-disable-line react-hooks/exhaustive-deps

  function mudarVolume(v) { setVolumeGm(v); est.current.volumeGm = v; motor.setVolume({ gm: v }); enviar(); }
  function pausar() {
    est.current.pausando = true;
    enviarAgora(); // quem segue começa a baixar o volume junto
    motor.pausarSuave().finally(() => { est.current.pausando = false; });
  }
  function mudarAleatorio() { const a = !aleatorio; setAleatorio(a); est.current.aleatorio = a; tocadas.current = [indice]; }
  function mudarRepetir() {
    const r = repetir === "playlist" ? "faixa" : repetir === "faixa" ? "nao" : "playlist";
    setRepetir(r); est.current.repetir = r; enviar();
  }
  const faixa = faixas[indice];

  return (
    <div data-trilha-gm-arquivos style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
        <Radio size={15} color="#FF5A5A" />
        <span style={{ flex: 1, minWidth: 0 }}>Tocando para todos: <strong>{playlist.nome}</strong></span>
        <button type="button" onClick={onParar} aria-label="Parar para todos" style={btn(cor)}><Square size={12} /> Parar</button>
      </div>
      <div style={{ fontSize: 13 }}>{carregando ? "Carregando " : ""}<strong data-faixa-atual>{faixa?.nome || "—"}</strong> <span style={{ color: cor.suave, fontSize: 11 }}>({indice + 1}/{faixas.length})</span></div>
      <BarraDeTempo motor={motor} cor={cor} onBuscar={(s) => motor.buscar(s)} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <button type="button" aria-label="Faixa anterior" onClick={() => irPara(proximaFaixa(indice, faixas.length, "playlist", -1) ?? 0, true)} style={btn(cor)}><SkipBack size={14} /></button>
        <button type="button" aria-label={tocando ? "Pausar para todos" : "Tocar para todos"} onClick={() => (tocando ? pausar() : motor.tocar(SUAVE))}
          style={btn(cor, { background: cor.destaque, color: cor.botaoTexto, border: "none", padding: "8px 16px" })}>{tocando ? <Pause size={16} /> : <Play size={16} />}</button>
        <button type="button" aria-label="Próxima faixa" onClick={() => irPara(seguinte(indice, faixas.length, "playlist", aleatorio) ?? 0, true)} style={btn(cor)}><SkipForward size={14} /></button>
        <button type="button" aria-label={aleatorio ? "Aleatório: ligado" : "Aleatório: desligado"} aria-pressed={aleatorio} title={aleatorio ? "Ordem aleatória" : "Em ordem"} onClick={mudarAleatorio}
          style={btn(cor, { color: aleatorio ? cor.destaque : cor.suave })}><Shuffle size={14} /></button>
        <button type="button" aria-label={`Repetir: ${repetir}`} title={repetir === "playlist" ? "Repetir a playlist" : repetir === "faixa" ? "Repetir esta faixa" : "Sem repetir"} onClick={mudarRepetir}
          style={btn(cor, { color: repetir === "nao" ? cor.suave : cor.destaque })}>{repetir === "faixa" ? <Repeat1 size={14} /> : <Repeat size={14} />}</button>
      </div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: cor.suave }}>
        <Volume2 size={14} /> Volume para todos
        <input type="range" min={0} max={100} value={Math.round(volumeGm * 100)} onChange={(e) => mudarVolume(Number(e.target.value) / 100)} aria-label="Volume para todos" style={{ flex: 1, accentColor: cor.destaque }} />
      </label>
      <div role="list" style={{ display: "grid", gap: 2, maxHeight: 140, overflowY: "auto" }}>
        {faixas.map((f, i) => (
          <LinhaDaFaixa key={f.id} f={f} i={i} cor={cor} ativa={i === indice} onTocar={() => irPara(i, true)} rotulo={`Tocar faixa ${f.nome} para todos`}
            onApagar={onApagar && i !== indice ? () => onApagar(playlist.id, f) : null} />
        ))}
      </div>
    </div>
  );
}

// ---- jogador segue o GM ----
export function PlayerSeguidorArquivos({ estado, motor, cor, onDesativar }) {
  const estadoRef = useRef(estado);
  estadoRef.current = estado;
  const [meuVolume, setMeuVolume] = useState(() => { try { return Number(localStorage.getItem("point-trilha-volume")) || 80; } catch (e) { return 80; } });
  const [bloqueado, setBloqueado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [noAparelho, setNoAparelho] = useState(false);

  async function sincronizar() {
    if (motor.carregando) return;
    const snap = motor.faixaId ? { faixaId: motor.faixaId, tempo: motor.tempo(), tocando: motor.tocando() } : null;
    const a = decidirAudio(estadoRef.current, snap, Date.now());
    if (a.tipo === "carregar") {
      setCarregando(true);
      setNoAparelho(await estaNoAparelho(a.faixa.url));
      const ok = await motor.carregar(a.faixa, () => {
        const e = estadoRef.current;
        return e.tocando ? e.posicao + Math.max(0, Date.now() - e.t) / 1000 : e.posicao;
      }, a.tocar);
      setCarregando(false);
      setNoAparelho(true);
      if (ok && a.tocar && !motor.tocando()) setBloqueado(true);
      const e = estadoRef.current;
      const prox = e.faixas?.[proximaFaixa(e.indice, e.faixas.length, "playlist")];
      if (prox) guardarNoAparelho(prox.url).catch(() => {});
    } else if (a.tipo === "buscar") {
      motor.buscar(a.posicao);
      if (a.tocar && !motor.tocando() && !(await motor.tocar())) setBloqueado(true);
      if (!a.tocar) motor.pausar();
    } else if (a.tipo === "tocar") {
      if (!(await motor.tocar(SUAVE))) setBloqueado(true);
    } else if (a.tipo === "pausar") motor.pausarSuave();
  }

  useEffect(() => {
    const tirar = motor.on("playing", () => setBloqueado(false));
    const ciclo = setInterval(() => {
      sincronizar();
      // O GM está tocando e aqui não sai som: pede um toque.
      const e = estadoRef.current;
      if (e.tocando && !motor.carregando && motor.faixaId && (!motor.tocando() || motor.semSom())) setBloqueado(true);
    }, 3000);
    return () => { tirar(); clearInterval(ciclo); motor.pararSuave(); };
  }, [motor]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { sincronizar(); }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { motor.setVolume({ gm: estado.volumeGm ?? VOLUME_GM_PADRAO, meu: meuVolume / 100 }); }, [estado.volumeGm, meuVolume, motor]);

  function mudarVolume(v) {
    setMeuVolume(v);
    try { localStorage.setItem("point-trilha-volume", String(v)); } catch (e) { /* ok */ }
  }
  const faixa = estado.faixas?.[estado.indice];
  return (
    <div data-trilha-seguidor-arquivos style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
        <Radio size={15} color="#FF5A5A" />
        <span style={{ flex: 1, minWidth: 0 }}>Ao vivo com o GM: <strong>{estado.nome}</strong>{!estado.tocando && " (pausado)"}</span>
        <button type="button" onClick={onDesativar} aria-label="Desativar som" style={btn(cor)}>Sair</button>
      </div>
      <div style={{ fontSize: 13 }}><strong data-faixa-seguida>{faixa?.nome}</strong> {carregando && <span style={{ color: cor.suave, fontSize: 11 }}>{noAparelho ? "(abrindo do aparelho…)" : "(baixando…)"}</span>}</div>
      <BarraDeTempo motor={motor} cor={cor} />
      {bloqueado && (
        <button type="button" onClick={() => { motor.destravar(); motor.tocar().then((ok) => ok && setBloqueado(false)); }}
          style={{ padding: "9px 12px", borderRadius: 10, border: "none", background: "#E0393E", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>
          Toque aqui para liberar o som
        </button>
      )}
      {!motor.volumeAjustavel() && <div style={{ fontSize: 11.5, color: cor.suave }}>No iPhone, o volume é pelos botões do aparelho.</div>}
      {motor.volumeAjustavel() && <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: cor.suave }}>
        <Volume2 size={14} /> Meu volume
        <input type="range" min={0} max={100} value={meuVolume} onChange={(e) => mudarVolume(Number(e.target.value))} aria-label="Volume" style={{ flex: 1, accentColor: cor.destaque }} />
      </label>}
    </div>
  );
}
