// Aba "Música" (09/12, pedido do Pedro): visão ampla da trilha sonora, só
// para o GM, no Point e no DoD. Usa o mesmo estado do painel flutuante
// (trilhaLista.js): o que muda aqui aparece lá e nos outros aparelhos.
// Tocar para todos continua no painel (é ele que mantém a música tocando
// ao trocar de aba); daqui o GM só manda o comando.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Music, Radio, Square, Star, Trash2, Pencil, Play, Pause, Search, FolderPlus, HardDrive, ArrowUp, ArrowDown, ListMusic, Swords } from "lucide-react";
import { useListaDeMusicas, comandarTrilha, EVENTO_TRILHA, TRANSMITINDO } from "./trilhaLista.js";
import { GerenciadorDeArquivos, CampoDeNome, TIPO_FAIXA, lerArrasto, temArrasto, espacoUsado, medirDuracao } from "./TrilhaArquivos.jsx";
import { renomearPlaylist, renomearFaixa, moverFaixa, moverPlaylist, arquivosSemPlaylist } from "./playlist.js";
import { BUCKET_TRILHAS, pastaDoSite, formatarTamanho, formatarTempo, formatarTotal, duracaoTotal } from "./audioTrilha.js";
import { supabase } from "./supabaseClient.js";

const TODAS = "__todas";

const icone = (cor, ativo) => ({ background: "none", border: "none", cursor: "pointer", padding: 4, color: ativo ? cor.destaque : cor.suave, display: "inline-flex", alignItems: "center" });
const botao = (cor, cheio) => ({ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 8, border: cheio ? "none" : `1px solid ${cor.borda}`, background: cheio ? cor.destaque : "transparent", color: cheio ? cor.botaoTexto : cor.texto, cursor: "pointer", fontSize: 13, fontWeight: cheio ? 700 : 500 });

// Arquivos da pasta do site no Storage (para achar os que não estão em
// nenhuma playlist).
async function arquivosDoSite(site) {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(BUCKET_TRILHAS).list(pastaDoSite(site), { limit: 1000 });
  if (error) throw error;
  return (data || []).filter((o) => o.name && o.metadata).map((o) => {
    const path = `${pastaDoSite(site)}/${o.name}`;
    return { path, url: supabase.storage.from(BUCKET_TRILHAS).getPublicUrl(path).data.publicUrl, tamanho: Number(o.metadata?.size) || 0, nome: o.name };
  });
}

export default function GestaoDeMusica({ site = "point", cor }) {
  const { dados, acoes } = useListaDeMusicas(site);
  const { mudarLista } = acoes;
  const [sel, setSel] = useState(() => dados.lista[0]?.id || TODAS);
  const [renomeando, setRenomeando] = useState(null);
  const [alvoDrop, setAlvoDrop] = useState(null);
  const [nome, setNome] = useState("");
  const [busca, setBusca] = useState("");
  const [tocando, setTocando] = useState(() => TRANSMITINDO[site] || null);
  const [previa, setPrevia] = useState(null); // faixa ouvida só aqui
  const [arquivos, setArquivos] = useState(null);
  const [espaco, setEspaco] = useState(null);
  const audioRef = useRef(null);

  // Mede a duração das faixas antigas (enviadas antes de 09/12), uma por vez,
  // e grava todas de uma vez no fim.
  const tentadas = useRef(new Set());
  const [medindo, setMedindo] = useState(0);
  useEffect(() => {
    const faltam = [...new Map(dados.lista.flatMap((p) => p.faixas || []).filter((f) => !f.duracao && !tentadas.current.has(f.url)).map((f) => [f.url, f])).values()];
    if (!faltam.length) return undefined;
    let vivo = true;
    (async () => {
      const medidas = {};
      for (let i = 0; i < faltam.length && vivo; i++) {
        setMedindo(faltam.length - i);
        tentadas.current.add(faltam[i].url);
        const d = await medirDuracao(faltam[i].url);
        if (d) medidas[faltam[i].url] = Math.round(d);
      }
      setMedindo(0);
      if (Object.keys(medidas).length) {
        mudarLista((l) => l.map((p) => ({ ...p, faixas: p.faixas.map((f) => (!f.duracao && medidas[f.url] ? { ...f, duracao: medidas[f.url] } : f)) })));
      }
    })();
    return () => { vivo = false; };
  }, [dados.lista]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const ouvir = (e) => { if (e.detail?.site === site && e.detail.acao === "estado") setTocando(e.detail.tocando); };
    window.addEventListener(EVENTO_TRILHA, ouvir);
    return () => window.removeEventListener(EVENTO_TRILHA, ouvir);
  }, [site]);
  const recarregar = () => {
    arquivosDoSite(site).then(setArquivos).catch(() => setArquivos(null));
    espacoUsado(site).then(setEspaco).catch(() => setEspaco(null));
  };
  useEffect(() => { recarregar(); }, [site]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (previa && audioRef.current) audioRef.current.play().catch(() => {}); }, [previa]);
  useEffect(() => { if (sel !== TODAS && !dados.lista.some((p) => p.id === sel)) setSel(dados.lista[0]?.id || TODAS); }, [dados.lista, sel]);

  const playlist = dados.lista.find((p) => p.id === sel) || null;
  const total = dados.lista.reduce((s, p) => s + (p.faixas?.length || 0), 0);
  const tempoTotal = duracaoTotal(dados.lista.flatMap((p) => p.faixas || [])).segundos;
  const combate = dados.lista.find((p) => p.id === dados.combate) || null;
  const soltos = useMemo(() => (arquivos ? arquivosSemPlaylist(arquivos, dados.lista) : []), [arquivos, dados.lista]);
  const todas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return dados.lista.flatMap((p) => (p.faixas || []).map((f, i) => ({ p, f, i }))).filter(({ f, p }) => !q || f.nome.toLowerCase().includes(q) || p.nome.toLowerCase().includes(q));
  }, [dados.lista, busca]);

  const moverFaixaPara = (de, faixaId, para, antesDe) => mudarLista((l) => moverFaixa(l, de, faixaId, para, antesDe));
  function soltar(ev, p) {
    setAlvoDrop(null);
    const f = lerArrasto(ev, TIPO_FAIXA);
    if (f) { ev.preventDefault(); if (f.de !== p.id) moverFaixaPara(f.de, f.faixaId, p.id, null); return; }
    const pl = lerArrasto(ev, "text/x-point-playlist");
    if (pl) { ev.preventDefault(); mudarLista((l) => moverPlaylist(l, pl.id, p.id)); }
  }
  const tocarParaTodos = (playlistId, indice = 0) => comandarTrilha({ site, acao: "tocar", playlistId, indice });
  const pararParaTodos = () => comandarTrilha({ site, acao: "parar" });
  const ouvirPrevia = (f) => setPrevia((atual) => (atual?.url === f.url ? null : f));
  function adicionarSolto(arq, playlistId) {
    const faixa = { id: `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, nome: arq.nomeFaixa, url: arq.url, path: arq.path, tamanho: arq.tamanho };
    acoes.atualizar(playlistId, (p) => ({ ...p, faixas: [...(p.faixas || []), faixa] }));
  }
  async function apagarSolto(arq) {
    if (!window.confirm(`Apagar o arquivo "${arq.nomeFaixa}" do site? Ele não está em nenhuma playlist.`)) return;
    try { await supabase?.storage.from(BUCKET_TRILHAS).remove([arq.path]); } catch (e) { /* ok */ }
    recarregar();
  }

  const cartao = { background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 12, padding: 14, color: cor.texto, minWidth: 0 };
  const campo = { flex: 1, minWidth: 0, padding: "7px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: cor.campo, color: cor.texto, fontSize: 13, outline: "none" };
  const nomeTocando = dados.lista.find((p) => p.id === tocando)?.nome;

  return (
    <div data-gestao-musica style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 14, fontFamily: "'Spectral', serif", color: cor.texto }}>
      <header style={{ ...cartao, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <Music size={20} color={cor.destaque} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <h2 style={{ margin: 0, fontFamily: "'Cinzel', serif", fontSize: 18, letterSpacing: 1.2 }}>Gestão de música</h2>
          <div style={{ fontSize: 12.5, color: cor.suave }}>
            {dados.lista.length} playlist{dados.lista.length === 1 ? "" : "s"} · {total} faixa{total === 1 ? "" : "s"}{tempoTotal ? ` · ${formatarTotal(tempoTotal)}` : ""}
            {espaco ? ` · ${formatarTamanho(espaco.bytes)} em ${espaco.arquivos} arquivo${espaco.arquivos === 1 ? "" : "s"}` : ""} · só o GM vê esta aba
            {medindo ? ` · medindo a duração de ${medindo} faixa${medindo === 1 ? "" : "s"}…` : ""}
          </div>
          <div data-gestao-combate style={{ fontSize: 12.5, marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
            <Swords size={13} color={combate ? cor.destaque : cor.suave} />
            {combate ? <span>Combate: <strong>{combate.nome}</strong> toca para todos ao <strong>Começar</strong> os Turnos da Mesa; ao limpar a ordem, volta à música de antes.</span>
              : <span style={{ color: cor.suave }}>Sem playlist de combate: marque uma com as espadas para ela tocar ao começar os Turnos.</span>}
          </div>
        </div>
        {tocando ? (
          <div data-gestao-tocando style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <Radio size={15} color="#E0393E" /> Tocando para todos: <strong>{nomeTocando || "…"}</strong>
            <button type="button" onClick={pararParaTodos} style={botao(cor)} aria-label="Parar para todos (aba)"><Square size={12} /> Parar</button>
          </div>
        ) : <div style={{ fontSize: 12.5, color: cor.suave }}>Nada tocando para todos.</div>}
      </header>

      {previa && (
        <div data-gestao-previa style={{ ...cartao, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13 }}>Prévia (só você ouve): <strong>{previa.nome}</strong></span>
          <audio ref={audioRef} src={previa.url} controls style={{ flex: 1, minWidth: 220, height: 34 }} onEnded={() => setPrevia(null)} />
          <button type="button" onClick={() => setPrevia(null)} style={botao(cor)}>Fechar</button>
        </div>
      )}

      <div className="gestao-grade">
        {/* Playlists */}
        <section style={{ ...cartao, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 6 }} aria-label="Playlists">
          <h3 style={{ margin: "0 0 4px", fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.2, color: cor.destaque, textTransform: "uppercase" }}>Playlists</h3>
          <button type="button" onClick={() => setSel(TODAS)} data-gestao-todas
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", borderRadius: 8, border: `1px solid ${sel === TODAS ? cor.destaque : "transparent"}`, background: sel === TODAS ? `${cor.destaque}22` : "transparent", color: cor.texto, cursor: "pointer", fontSize: 13.5, textAlign: "left" }}>
            <ListMusic size={14} /> Todas as faixas <span style={{ color: cor.suave, fontSize: 11.5 }}>· {total}</span>
          </button>
          {dados.lista.map((p, i) => {
            const n = (p.faixas || []).length;
            const ativa = sel === p.id;
            return (
              <div key={p.id} data-gestao-playlist={p.id} draggable={renomeando !== p.id}
                onDragStart={(e) => { e.dataTransfer.setData("text/x-point-playlist", JSON.stringify({ id: p.id })); e.dataTransfer.effectAllowed = "move"; }}
                onDragOver={(e) => { if (temArrasto(e, TIPO_FAIXA) || temArrasto(e, "text/x-point-playlist")) { e.preventDefault(); setAlvoDrop(p.id); } }}
                onDragLeave={() => setAlvoDrop((a) => (a === p.id ? null : a))} onDrop={(e) => soltar(e, p)} onDragEnd={() => setAlvoDrop(null)}
                style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 6px", borderRadius: 8, border: `1px ${alvoDrop === p.id ? "dashed" : "solid"} ${alvoDrop === p.id || ativa ? cor.destaque : "transparent"}`, background: alvoDrop === p.id ? `${cor.destaque}33` : ativa ? `${cor.destaque}22` : "transparent" }}>
                {tocando === p.id && <Radio size={13} color="#E0393E" aria-label="tocando para todos" />}
                {renomeando === p.id ? (
                  <CampoDeNome valor={p.nome} max={60} rotulo={`Novo nome de ${p.nome}`} cor={cor}
                    onSalvar={(novo) => { mudarLista((l) => renomearPlaylist(l, p.id, novo)); setRenomeando(null); }} onCancelar={() => setRenomeando(null)} />
                ) : (
                  <button type="button" onClick={() => setSel(p.id)} onDoubleClick={() => setRenomeando(p.id)} title="Dois cliques para renomear"
                    style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", color: cor.texto, cursor: "pointer", fontSize: 13.5, padding: "2px 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.nome} <span style={{ color: cor.suave, fontSize: 11.5 }}>· {n}{duracaoTotal(p.faixas).segundos ? ` · ${formatarTotal(duracaoTotal(p.faixas).segundos)}` : ""}</span>
                  </button>
                )}
                {n > 0 && <button type="button" onClick={() => tocarParaTodos(p.id)} aria-label={`Tocar ${p.nome} para todos (aba)`} title="Tocar para todos" style={icone(cor, tocando === p.id)}><Radio size={14} /></button>}
                <button type="button" onClick={() => acoes.definirCombate(p.id)} aria-pressed={dados.combate === p.id} aria-label={dados.combate === p.id ? `${p.nome} é a playlist de combate (desligar)` : `Usar ${p.nome} no combate`} title="Playlist de combate (toca ao começar os Turnos)" style={icone(cor, dados.combate === p.id)}><Swords size={13} /></button>
                <button type="button" onClick={() => setRenomeando(p.id)} aria-label={`Renomear playlist ${p.nome}`} title="Renomear" style={icone(cor)}><Pencil size={13} /></button>
                <button type="button" onClick={() => acoes.definirPadrao(p.id)} aria-label={`Padrão: ${p.nome}`} title="Padrão para todos" style={icone(cor, dados.padrao === p.id)}><Star size={13} fill={dados.padrao === p.id ? cor.destaque : "none"} /></button>
                <button type="button" onClick={() => mudarLista((l) => moverPlaylist(l, p.id, l[i - 1]?.id))} disabled={i === 0} aria-label={`Subir playlist ${p.nome}`} style={{ ...icone(cor), opacity: i === 0 ? 0.3 : 1 }}><ArrowUp size={13} /></button>
                <button type="button" onClick={() => mudarLista((l) => moverPlaylist(l, p.id, l[i + 2]?.id || null))} disabled={i === dados.lista.length - 1} aria-label={`Descer playlist ${p.nome}`} style={{ ...icone(cor), opacity: i === dados.lista.length - 1 ? 0.3 : 1 }}><ArrowDown size={13} /></button>
                <button type="button" onClick={() => acoes.removerPlaylist(p.id)} aria-label={`Apagar playlist ${p.nome}`} title="Apagar playlist" style={icone(cor)}><Trash2 size={13} /></button>
              </div>
            );
          })}
          <form onSubmit={(e) => { e.preventDefault(); setSel(acoes.novaPlaylist(nome)); setNome(""); }} style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nova playlist (ex.: Taverna)" aria-label="Nome da nova playlist" style={campo} />
            <button type="submit" style={botao(cor, true)} aria-label="Criar playlist"><FolderPlus size={14} /> Criar</button>
          </form>
          <div style={{ fontSize: 11.5, color: cor.suave }}>Arraste uma faixa até uma playlist para mover; arraste as playlists para reordenar.</div>
        </section>

        {/* Faixas */}
        <section style={{ ...cartao, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10 }} aria-label="Faixas">
          {sel === TODAS ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Search size={15} color={cor.suave} />
                <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar faixa ou playlist" aria-label="Buscar faixa" style={campo} />
              </div>
              <div role="table" aria-label="Todas as faixas" style={{ display: "grid", gap: 2 }}>
                {todas.length === 0 && <div style={{ fontSize: 13, color: cor.suave }}>{total ? "Nenhuma faixa com esse nome." : "Nenhuma faixa enviada ainda."}</div>}
                {todas.map(({ p, f, i }) => (
                  <div role="row" key={`${p.id}-${f.id}`} data-gestao-faixa={f.id} draggable
                    onDragStart={(e) => { e.dataTransfer.setData(TIPO_FAIXA, JSON.stringify({ de: p.id, faixaId: f.id })); e.dataTransfer.effectAllowed = "move"; }}
                    style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 6px", borderRadius: 6, borderBottom: `1px solid ${cor.borda}55`, fontSize: 13, cursor: "grab" }}>
                    <button type="button" onClick={() => ouvirPrevia(f)} aria-label={`Prévia de ${f.nome}`} title="Ouvir só aqui" style={icone(cor, previa?.url === f.url)}>{previa?.url === f.url ? <Pause size={13} /> : <Play size={13} />}</button>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.nome}</span>
                    <button type="button" onClick={() => setSel(p.id)} style={{ ...icone(cor), fontSize: 11.5, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title="Abrir a playlist">{p.nome}</button>
                    <span style={{ fontSize: 11, color: cor.suave, width: 36, textAlign: "right" }}>{f.duracao ? formatarTempo(f.duracao) : "—"}</span>
                    <span style={{ fontSize: 11, color: cor.suave, width: 58, textAlign: "right" }}>{f.tamanho ? formatarTamanho(f.tamanho) : ""}</span>
                    <button type="button" onClick={() => tocarParaTodos(p.id, i)} aria-label={`Tocar ${f.nome} para todos`} title="Tocar para todos a partir desta" style={icone(cor)}><Radio size={13} /></button>
                    <button type="button" onClick={() => acoes.apagarFaixa(p.id, f).then(recarregar)} aria-label={`Apagar ${f.nome} de ${p.nome}`} style={icone(cor)}><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            </>
          ) : playlist ? (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0, flex: 1, fontFamily: "'Cinzel', serif", fontSize: 15, letterSpacing: 1 }}>{playlist.nome}</h3>
                {playlist.faixas.length > 0 && (tocando === playlist.id
                  ? <button type="button" onClick={pararParaTodos} style={botao(cor)}><Square size={13} /> Parar para todos</button>
                  : <button type="button" onClick={() => tocarParaTodos(playlist.id)} style={botao(cor, true)} aria-label={`Tocar ${playlist.nome} para todos (botão)`}><Radio size={14} /> Tocar para todos</button>)}
              </div>
              <GerenciadorDeArquivos key={`gm-${playlist.id}`} site={site} playlist={playlist} cor={cor} completo
                atualizar={acoes.atualizar} urlEmUsoFora={acoes.urlEmUsoFora}
                outras={dados.lista.filter((p) => p.id !== playlist.id)} onMover={moverFaixaPara}
                onRenomearFaixa={(pl, fx, n) => mudarLista((l) => renomearFaixa(l, pl, fx, n))}
                onApagar={async (faixa) => { const ok = await acoes.apagarFaixa(playlist.id, faixa); if (ok) recarregar(); return ok; }}
                acoesExtras={(f, i) => (
                  <>
                    <button type="button" onClick={() => ouvirPrevia(f)} aria-label={`Prévia de ${f.nome}`} title="Ouvir só aqui" style={icone(cor, previa?.url === f.url)}>{previa?.url === f.url ? <Pause size={12} /> : <Play size={12} />}</button>
                    <button type="button" onClick={() => tocarParaTodos(playlist.id, i)} aria-label={`Tocar ${f.nome} para todos`} title="Tocar para todos a partir desta" style={icone(cor)}><Radio size={12} /></button>
                  </>
                )} />
            </>
          ) : <div style={{ fontSize: 13, color: cor.suave }}>Crie uma playlist para começar.</div>}
        </section>
      </div>

      {/* Arquivos que ficaram no site sem playlist */}
      <section style={{ ...cartao, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 6 }} aria-label="Arquivos sem playlist" data-gestao-soltos>
        <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8, fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.2, color: cor.destaque, textTransform: "uppercase" }}>
          <HardDrive size={14} /> Arquivos sem playlist {arquivos ? `(${soltos.length})` : ""}
        </h3>
        {!arquivos && <div style={{ fontSize: 12.5, color: cor.suave }}>Lista de arquivos indisponível (sem conexão com o banco).</div>}
        {arquivos && soltos.length === 0 && <div style={{ fontSize: 12.5, color: cor.suave }}>Todos os arquivos enviados estão em alguma playlist.</div>}
        {soltos.length > 0 && <div style={{ fontSize: 12, color: cor.suave }}>Ocupam espaço sem tocar em lugar nenhum: devolva a uma playlist ou apague para liberar {formatarTamanho(soltos.reduce((s, a) => s + a.tamanho, 0))}.</div>}
        {soltos.map((a) => (
          <div key={a.path} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, flexWrap: "wrap" }}>
            <button type="button" onClick={() => ouvirPrevia({ nome: a.nomeFaixa, url: a.url })} aria-label={`Prévia de ${a.nomeFaixa}`} style={icone(cor, previa?.url === a.url)}><Play size={13} /></button>
            <span style={{ flex: 1, minWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.nomeFaixa}</span>
            <span style={{ fontSize: 11, color: cor.suave }}>{formatarTamanho(a.tamanho)}</span>
            {dados.lista.length > 0 && (
              <select value="" onChange={(e) => e.target.value && adicionarSolto(a, e.target.value)} aria-label={`Pôr ${a.nomeFaixa} numa playlist`}
                style={{ ...campo, flex: "none", width: "auto", padding: "4px 6px", fontSize: 12 }}>
                <option value="">+ Pôr na playlist…</option>
                {dados.lista.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            )}
            <button type="button" onClick={() => apagarSolto(a)} aria-label={`Apagar arquivo ${a.nomeFaixa}`} style={icone(cor)}><Trash2 size={13} /></button>
          </div>
        ))}
      </section>
      <style>{".gestao-grade{display:grid;gap:14px;grid-template-columns:minmax(0,1fr);align-items:start}@media (min-width:860px){.gestao-grade{grid-template-columns:minmax(260px,1fr) minmax(0,2fr)}} @keyframes girar{to{transform:rotate(360deg)}} .girar{animation:girar 1s linear infinite}"}</style>
    </div>
  );
}

// Paletas da aba por site.
export const CORES_GESTAO_POINT = { fundo: "#FBF5E6", borda: "#C9B78E", texto: "#2B2116", suave: "#6B5D45", destaque: "#8A5A12", botaoTexto: "#FFF8E8", campo: "#FFFFFF" };
export function coresGestaoDod(C) {
  return { fundo: C.painel, borda: C.linha, texto: C.osso, suave: C.ossoSuave, destaque: C.vela, botaoTexto: C.noite, campo: C.noite2 };
}
