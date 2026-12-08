// Trilha sonora flutuante (08/12, Point e DoD). Botão de nota musical no
// canto inferior esquerdo; abre um painel com o player oficial da
// plataforma (Spotify, YouTube, SoundCloud, Deezer, Apple Music). O GM
// (navegador liberado com a senha) adiciona e remove playlists e escolhe a
// que fica como padrão; todos podem escolher qual ouvir. A lista fica no
// point_kv (chave por site), então vale em todos os aparelhos.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Music, X, Plus, Trash2, Star, ChevronDown, Radio, FolderUp } from "lucide-react";
import { GerenciadorDeArquivos, PlayerLocalArquivos, PlayerDoGmArquivos, PlayerSeguidorArquivos, apagarArquivoDoSite } from "./TrilhaArquivos.jsx";
import { MotorDeAudio } from "./motorDeAudio.js";
import { useTrilhaAoVivo, PlayerDoGm, PlayerSeguidor, idDestaAba, convitePendente } from "./TrilhaAoVivo.jsx";
import { youtubeDoLink } from "./trilhaAoVivo.js";
import { storage } from "./storage.js";
import { gmLiberadoNoNavegador } from "./gmSenha.js";
import { embedDaPlaylist, normalizarPlaylists, chaveDasPlaylists, PLATAFORMAS } from "./playlist.js";

const CORES = {
  point: { fundo: "#2B2140", borda: "#6B5590", texto: "#EFE6F7", suave: "#CDBFE0", destaque: "#D9B45A", botaoTexto: "#2B2116" },
  dod: { fundo: "#1B1724", borda: "#4A3F5E", texto: "#ECE4D3", suave: "#B9AF9C", destaque: "#D9A441", botaoTexto: "#15121C" },
};

function lerDados(texto) {
  let bruto = null;
  try { bruto = JSON.parse(texto); } catch (e) { bruto = null; }
  if (Array.isArray(bruto)) return { lista: normalizarPlaylists(bruto), padrao: null };
  return { lista: normalizarPlaylists(bruto?.lista), padrao: bruto?.padrao ? String(bruto.padrao) : null };
}

export default function PlayerPlaylist({ site = "point" }) {
  const cor = CORES[site] || CORES.point;
  const chave = chaveDasPlaylists(site);
  const chaveLocal = `${chave}-escolhida`;
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState(() => {
    const local = storage.getLocal(chave);
    return local ? lerDados(local.value) : { lista: [], padrao: null };
  });
  const [escolhida, setEscolhida] = useState(() => { try { return localStorage.getItem(chaveLocal); } catch (e) { return null; } });
  const [ligado, setLigado] = useState(false); // só monta o iframe depois do primeiro clique
  const [nome, setNome] = useState("");
  const [link, setLink] = useState("");
  const [erro, setErro] = useState("");
  const gm = gmLiberadoNoNavegador();
  // 08/12: trilha ao vivo (GM toca para todos, só YouTube).
  const dono = useMemo(() => idDestaAba(), []);
  const { estado, publicar } = useTrilhaAoVivo(site, [chave], (k, valor) => { if (valor != null) setDados(lerDados(JSON.stringify(valor))); });
  const [gmTocando, setGmTocando] = useState(null); // item que esta aba transmite
  const [seguindo, setSeguindo] = useState(false);
  const aoVivo = !gmTocando && convitePendente(estado, Date.now());
  useEffect(() => {
    // Outro aparelho de GM assumiu a transmissão: este para de transmitir.
    if (gmTocando && estado.ativo && estado.dono && estado.dono !== dono) setGmTocando(null);
  }, [estado, gmTocando, dono]);
  // Um motor de áudio por aba (trilha com arquivos), destravado no toque.
  const motorRef = useRef(null);
  const motor = () => { if (!motorRef.current) motorRef.current = new MotorDeAudio(); return motorRef.current; };
  function tocarParaTodos(item) {
    if (item.tipo === "arquivos") motor().destravar();
    setLigado(false);
    setSeguindo(false);
    setGmTocando(item);
  }
  function pararParaTodos() {
    setGmTocando(null);
    publicar({ ativo: false });
  }
  function ativarSom() {
    if (estado.fonte === "arquivos") motor().destravar();
    setLigado(false);
    setSeguindo(true);
  }

  useEffect(() => {
    let vivo = true;
    storage.get(chave).then((r) => { if (vivo && r) setDados(lerDados(r.value)); }).catch(() => {});
    return () => { vivo = false; };
  }, [chave]);

  const atual = useMemo(() => {
    const { lista, padrao } = dados;
    return lista.find((p) => p.id === escolhida) || lista.find((p) => p.id === padrao) || lista[0] || null;
  }, [dados, escolhida]);
  const embed = atual ? embedDaPlaylist(atual.link) : null;

  function gravar(novo) {
    setDados(novo);
    storage.set(chave, JSON.stringify(novo));
  }
  function escolher(id) {
    setEscolhida(id);
    setLigado(true);
    try { localStorage.setItem(chaveLocal, id); } catch (e) { /* ok */ }
  }
  function adicionar(ev) {
    ev.preventDefault();
    const e = embedDaPlaylist(link);
    if (!e) { setErro("Link não reconhecido. Use o link de Compartilhar do Spotify, YouTube, SoundCloud, Deezer ou Apple Music."); return; }
    const id = `pl-${Date.now().toString(36)}`;
    const nomeFinal = nome.trim() || `${PLATAFORMAS[e.plataforma].nome} ${dados.lista.length + 1}`;
    gravar({ lista: [...dados.lista, { id, nome: nomeFinal, link: link.trim() }], padrao: dados.padrao || id });
    setNome(""); setLink(""); setErro("");
    escolher(id);
  }
  function remover(id) {
    const alvo = dados.lista.find((p) => p.id === id);
    if (alvo?.tipo === "arquivos" && alvo.faixas?.length && !window.confirm(`Apagar a playlist "${alvo.nome}" e as ${alvo.faixas.length} músicas dela do site?`)) return;
    const lista = dados.lista.filter((p) => p.id !== id);
    gravar({ lista, padrao: dados.padrao === id ? (lista[0]?.id || null) : dados.padrao });
    if (alvo?.tipo === "arquivos") {
      const emUso = new Set(lista.flatMap((p) => (p.faixas || []).map((f) => f.url)));
      alvo.faixas.filter((f) => !emUso.has(f.url)).forEach((f) => apagarArquivoDoSite(f).catch(() => {}));
    }
  }
  // Altera uma playlist a partir do estado mais recente (uploads em série).
  function atualizar(id, fn) {
    setDados((d) => {
      const novo = { ...d, lista: d.lista.map((p) => (p.id === id ? fn(p) : p)) };
      storage.set(chave, JSON.stringify(novo));
      return novo;
    });
  }
  function urlEmUsoFora(url, playlistId, faixaId) {
    return dados.lista.some((p) => (p.faixas || []).some((f) => f.url === url && !(p.id === playlistId && f.id === faixaId)));
  }
  function novaPlaylistDoSite() {
    const id = `pl-${Date.now().toString(36)}`;
    const nomeFinal = nome.trim() || `Músicas do site ${dados.lista.filter((p) => p.tipo === "arquivos").length + 1}`;
    gravar({ lista: [...dados.lista, { id, nome: nomeFinal, tipo: "arquivos", faixas: [] }], padrao: dados.padrao || id });
    setNome("");
    setEscolhida(id);
    try { localStorage.setItem(chaveLocal, id); } catch (e) { /* ok */ }
  }
  const gmPlaylistArquivos = gmTocando?.tipo === "arquivos" ? (dados.lista.find((p) => p.id === gmTocando.id) || gmTocando) : null;

  const entrada = { flex: 1, minWidth: 0, padding: "7px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: "#00000033", color: cor.texto, fontSize: 13, outline: "none" };
  const vazio = dados.lista.length === 0;
  if (vazio && !gm && !aoVivo) return null; // nada a tocar e quem vê não pode adicionar

  return (
    <>
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label={aberto ? "Esconder trilha sonora" : "Abrir trilha sonora"} title="Trilha sonora"
        data-player-playlist-botao
        style={{ position: "fixed", left: 14, bottom: 14, zIndex: 900, width: 46, height: 46, borderRadius: "50%", border: `1px solid ${cor.destaque}`, background: cor.fundo, color: cor.destaque, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 8px 22px #00000066" }}>
        {aberto ? <ChevronDown size={20} /> : <Music size={20} />}
        {aoVivo && !seguindo && !aberto && <span aria-hidden="true" style={{ position: "absolute", top: -4, right: -10, fontSize: 9, fontWeight: 700, letterSpacing: 0.5, padding: "1px 5px", borderRadius: 6, background: "#E0393E", color: "#fff" }}>AO VIVO</span>}
        {(ligado || seguindo || gmTocando) && !aberto && <span aria-hidden="true" style={{ position: "absolute", top: 3, right: 3, width: 9, height: 9, borderRadius: "50%", background: "#5FD08A", boxShadow: "0 0 6px #5FD08A" }} />}
      </button>

      {/* O painel só se esconde (não desmonta), para a música não parar. */}
      <section data-player-playlist aria-label="Trilha sonora" aria-hidden={!aberto}
        style={{ position: "fixed", left: 14, bottom: 70, zIndex: 900, width: "min(360px, calc(100vw - 28px))", maxHeight: "calc(100svh - 100px)", overflowY: "auto", background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 14, boxShadow: "0 16px 40px #000000aa", color: cor.texto, padding: 12, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10, boxSizing: "border-box",
          visibility: aberto ? "visible" : "hidden", opacity: aberto ? 1 : 0, transform: aberto ? "none" : "translateY(8px)", transition: "opacity .18s, transform .18s", pointerEvents: aberto ? "auto" : "none" }}>
        <header style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Music size={16} color={cor.destaque} />
          <strong style={{ fontFamily: "'Cinzel', serif", letterSpacing: 1, fontSize: 14, flex: 1 }}>Trilha sonora</strong>
          <button type="button" onClick={() => setAberto(false)} aria-label="Fechar painel" style={{ background: "none", border: "none", color: cor.suave, cursor: "pointer", padding: 2 }}><X size={16} /></button>
        </header>

        {!vazio && (
          <div role="list" style={{ display: "grid", gap: 4 }}>
            {dados.lista.map((p) => {
              const arquivos = p.tipo === "arquivos";
              const e = arquivos ? null : embedDaPlaylist(p.link);
              const plat = arquivos ? { nome: `Do site · ${(p.faixas || []).length} faixa${(p.faixas || []).length === 1 ? "" : "s"}`, cor: cor.destaque } : PLATAFORMAS[e.plataforma];
              const ativo = atual?.id === p.id;
              return (
                <div role="listitem" key={p.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", borderRadius: 8, background: ativo ? "#ffffff14" : "transparent", border: `1px solid ${ativo ? cor.destaque + "88" : "transparent"}` }}>
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: plat.cor, flex: "none" }} />
                  <button type="button" onClick={() => escolher(p.id)} title={`Tocar ${p.nome}`}
                    style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", color: cor.texto, cursor: "pointer", fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", padding: 0 }}>
                    {p.nome} <span style={{ color: cor.suave, fontSize: 11 }}>· {plat.nome}</span>
                  </button>
                  {gm && ((arquivos && p.faixas?.length) || (!arquivos && e.plataforma === "youtube" && youtubeDoLink(p.link))) && (
                    <button type="button" onClick={() => tocarParaTodos(p)} aria-label={`Tocar ${p.nome} para todos`} title="Tocar para todos (ao vivo)"
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: gmTocando?.id === p.id ? "#FF5A5A" : cor.suave }}><Radio size={14} /></button>
                  )}
                  {gm && (
                    <>
                      <button type="button" onClick={() => gravar({ ...dados, padrao: p.id })} aria-label={`Deixar ${p.nome} como padrão`} title="Padrão para todos"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: dados.padrao === p.id ? cor.destaque : cor.suave }}><Star size={14} fill={dados.padrao === p.id ? cor.destaque : "none"} /></button>
                      <button type="button" onClick={() => remover(p.id)} aria-label={`Remover ${p.nome}`} title="Remover"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: cor.suave }}><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {gmTocando && !gmPlaylistArquivos && <PlayerDoGm item={gmTocando} dono={dono} publicar={publicar} onParar={pararParaTodos} cor={cor} />}
        {gmPlaylistArquivos && <PlayerDoGmArquivos playlist={gmPlaylistArquivos} motor={motor()} dono={dono} publicar={publicar} onParar={pararParaTodos} cor={cor} />}
        {aoVivo && seguindo && estado.fonte !== "arquivos" && <PlayerSeguidor estado={estado} cor={cor} onDesativar={() => setSeguindo(false)} />}
        {aoVivo && seguindo && estado.fonte === "arquivos" && <PlayerSeguidorArquivos estado={estado} motor={motor()} cor={cor} onDesativar={() => setSeguindo(false)} />}
        {aoVivo && !seguindo && (
          <button type="button" onClick={ativarSom} data-ativar-som
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px 12px", borderRadius: 10, border: "none", background: "#E0393E", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13.5 }}>
            <Radio size={16} /> Ativar som: o GM está tocando {estado.nome}
          </button>
        )}

        {atual?.tipo === "arquivos" && !gmTocando && !(aoVivo && seguindo) && <PlayerLocalArquivos key={atual.id} playlist={atual} cor={cor} />}
        {gm && atual?.tipo === "arquivos" && <GerenciadorDeArquivos key={`g-${atual.id}`} site={site} playlist={atual} atualizar={atualizar} urlEmUsoFora={urlEmUsoFora} cor={cor} />}

        {embed && !gmTocando && !(aoVivo && seguindo) && (ligado ? (
          <iframe key={embed.url} title={`Player: ${atual.nome}`} src={embed.url} width="100%" height={embed.altura} loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"
            style={{ border: "none", borderRadius: 10, background: "#000" }} />
        ) : (
          <button type="button" onClick={() => setLigado(true)}
            style={{ padding: "10px 12px", borderRadius: 10, border: "none", background: cor.destaque, color: cor.botaoTexto, fontWeight: 700, cursor: "pointer", fontSize: 13.5 }}>
            Carregar o player: {atual.nome}
          </button>
        ))}

        {gm && (
          <form onSubmit={adicionar} style={{ display: "grid", gap: 6, borderTop: vazio ? "none" : `1px solid ${cor.borda}`, paddingTop: vazio ? 0 : 10 }}>
            <div style={{ fontSize: 11.5, color: cor.suave }}>GM: cole o link da playlist (Spotify, YouTube, SoundCloud, Deezer, Apple Music). Nas do YouTube, o botão <Radio size={11} style={{ verticalAlign: "-1px" }} /> toca para todos ao vivo.</div>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome (ex.: Combate, Taverna)" aria-label="Nome da playlist" style={entrada} />
            <div style={{ display: "flex", gap: 6 }}>
              <input value={link} onChange={(e) => { setLink(e.target.value); setErro(""); }} placeholder="https://open.spotify.com/playlist/…" aria-label="Link da playlist" style={entrada} />
              <button type="submit" disabled={!link.trim()} aria-label="Adicionar playlist" style={{ padding: "0 12px", borderRadius: 8, border: "none", background: cor.destaque, color: cor.botaoTexto, cursor: "pointer" }}><Plus size={16} /></button>
            </div>
            {erro && <div role="alert" style={{ color: "#F2A0A8", fontSize: 12 }}>{erro}</div>}
            <button type="button" onClick={novaPlaylistDoSite} aria-label="Nova playlist com músicas do site"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 10px", borderRadius: 8, border: `1px dashed ${cor.destaque}`, background: "transparent", color: cor.destaque, cursor: "pointer", fontSize: 12.5 }}>
              <FolderUp size={14} /> Nova playlist com músicas enviadas ao site
            </button>
          </form>
        )}
      </section>
    </>
  );
}
