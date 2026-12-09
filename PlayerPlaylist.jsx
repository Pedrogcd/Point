// Trilha sonora flutuante (Point e DoD). Botão de nota musical no canto
// inferior esquerdo. Desde 08/12 (pedido do Pedro) só toca músicas enviadas
// ao site pelo GM: nada de link de Spotify/YouTube. O GM (navegador liberado
// com a senha) cria playlists, sobe as músicas e pode "tocar para todos";
// os jogadores ouvem sozinhos ou seguem o GM ao vivo. A lista fica no
// point_kv (chave por site), então vale em todos os aparelhos.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Music, X, Trash2, Star, ChevronDown, Radio, FolderUp, Pencil, GripVertical } from "lucide-react";
import { GerenciadorDeArquivos, PlayerLocalArquivos, PlayerDoGmArquivos, PlayerSeguidorArquivos, CampoDeNome, TIPO_FAIXA, lerArrasto, temArrasto } from "./TrilhaArquivos.jsx";
import { MotorDeAudio } from "./motorDeAudio.js";
import { useTrilhaAoVivo, idDestaAba, convitePendente } from "./TrilhaAoVivo.jsx";
import { posicaoAgora } from "./trilhaAoVivo.js";
import { gmLiberadoNoNavegador } from "./gmSenha.js";
import { useListaDeMusicas, lerDados, EVENTO_TRILHA, TRANSMITINDO, comandarTrilha, abrirAba } from "./trilhaLista.js";
import { chaveDasPlaylists, renomearPlaylist, renomearFaixa, moverFaixa, moverPlaylist } from "./playlist.js";

const TIPO_PLAYLIST = "text/x-point-playlist";

const CORES = {
  point: { fundo: "#2B2140", borda: "#6B5590", texto: "#EFE6F7", suave: "#CDBFE0", destaque: "#D9B45A", botaoTexto: "#2B2116" },
  dod: { fundo: "#1B1724", borda: "#4A3F5E", texto: "#ECE4D3", suave: "#B9AF9C", destaque: "#D9A441", botaoTexto: "#15121C" },
};

export default function PlayerPlaylist({ site = "point" }) {
  const cor = CORES[site] || CORES.point;
  const chave = chaveDasPlaylists(site);
  const chaveLocal = `${chave}-escolhida`;
  const [aberto, setAberto] = useState(false);
  const { dados, setDados, acoes } = useListaDeMusicas(site);
  const [escolhida, setEscolhida] = useState(() => { try { return localStorage.getItem(chaveLocal); } catch (e) { return null; } });
  const [nome, setNome] = useState("");
  const [renomeando, setRenomeando] = useState(null); // id da playlist em edição
  const [alvoDrop, setAlvoDrop] = useState(null); // playlist sob o arrasto
  const gm = gmLiberadoNoNavegador();

  // Ao vivo: o GM toca para todos; quem tocou em "Ativar som" segue.
  const dono = useMemo(() => idDestaAba(), []);
  const { estado, publicar } = useTrilhaAoVivo(site, [chave], (k, valor) => { if (valor != null) setDados(lerDados(valor), { salvar: false }); });
  const [gmTocando, setGmTocando] = useState(null); // playlist que esta aba transmite
  const [seguindo, setSeguindo] = useState(false);
  const aoVivo = !gmTocando && convitePendente(estado, Date.now());
  useEffect(() => {
    // Outro aparelho de GM assumiu a transmissão: este para de transmitir.
    if (gmTocando && estado.ativo && estado.dono && estado.dono !== dono) setGmTocando(null);
  }, [estado, gmTocando, dono]);

  // Um motor de áudio por aba, destravado dentro do toque.
  const motorRef = useRef(null);
  const motor = () => { if (!motorRef.current) motorRef.current = new MotorDeAudio(); return motorRef.current; };
  function tocarParaTodos(playlist, inicio = 0, posicao = 0) {
    motor().destravar();
    setSeguindo(false);
    setGmTocando({ ...playlist, inicio, posicao, vez: Date.now() });
  }
  // Trilha de combate (09/12): ao começar os Turnos, toca a playlist de
  // combate para todos; ao encerrar, volta ao que tocava antes (mesma
  // faixa e ponto). Lembrado no navegador, caso a página recarregue.
  const chaveAntes = `${chave}-antes-do-combate`;
  function combate(ativo) {
    const comb = dados.lista.find((p) => p.id === dados.combate);
    if (ativo) {
      if (!comb?.faixas?.length || gmTocando?.id === comb.id) return;
      const antes = gmTocando && estado.ativo && estado.dono === dono
        ? { id: gmTocando.id, indice: estado.indice, posicao: posicaoAgora(estado, Date.now()) } : null;
      try { localStorage.setItem(chaveAntes, JSON.stringify(antes)); } catch (e) { /* ok */ }
      tocarParaTodos(comb, 0);
      return;
    }
    let antes = null;
    try { antes = JSON.parse(localStorage.getItem(chaveAntes) || "null"); localStorage.removeItem(chaveAntes); } catch (e) { /* ok */ }
    // O GM trocou a música no meio do combate: deixa como está.
    if (!comb || gmTocando?.id !== comb.id) return;
    const volta = antes && dados.lista.find((p) => p.id === antes.id);
    if (volta?.faixas?.length) tocarParaTodos(volta, antes.indice || 0, antes.posicao || 0);
    else pararParaTodos();
  }
  function pararParaTodos() {
    setGmTocando(null);
    publicar({ ativo: false });
  }
  function ativarSom() {
    motor().destravar();
    setSeguindo(true);
  }

  // Comandos da aba "Música" (mesma página): tocar para todos e parar.
  const comandoRef = useRef(null);
  comandoRef.current = (d) => {
    if (!d || (d.site && d.site !== site) || !gm) return;
    if (d.acao === "combate") { combate(Boolean(d.ativo)); return; }
    if (d.acao === "tocar") { const p = dados.lista.find((x) => x.id === d.playlistId); if (p?.faixas?.length) tocarParaTodos(p, d.indice || 0); }
    if (d.acao === "parar") pararParaTodos();
  };
  useEffect(() => {
    const ouvir = (e) => comandoRef.current?.(e.detail);
    window.addEventListener(EVENTO_TRILHA, ouvir);
    return () => window.removeEventListener(EVENTO_TRILHA, ouvir);
  }, []);
  // A aba "Música" sabe o que esta aba está transmitindo.
  useEffect(() => { TRANSMITINDO[site] = gmTocando?.id || null; comandarTrilha({ site, acao: "estado", tocando: gmTocando?.id || null }); }, [gmTocando?.id, site]);

  const atual = useMemo(() => {
    const { lista, padrao } = dados;
    return lista.find((p) => p.id === escolhida) || lista.find((p) => p.id === padrao) || lista[0] || null;
  }, [dados, escolhida]);

  function escolher(id) {
    setEscolhida(id);
    try { localStorage.setItem(chaveLocal, id); } catch (e) { /* ok */ }
  }
  const { mudarLista, atualizar, urlEmUsoFora } = acoes;
  const moverFaixaPara = (de, faixaId, para, antesDe) => mudarLista((l) => moverFaixa(l, de, faixaId, para, antesDe));
  function soltarNaPlaylist(ev, p) {
    setAlvoDrop(null);
    const faixa = lerArrasto(ev, TIPO_FAIXA);
    if (faixa) { ev.preventDefault(); if (faixa.de !== p.id) moverFaixaPara(faixa.de, faixa.faixaId, p.id, null); return; }
    const pl = lerArrasto(ev, TIPO_PLAYLIST);
    if (pl) { ev.preventDefault(); mudarLista((l) => moverPlaylist(l, pl.id, p.id)); }
  }
  function novaPlaylist(ev) {
    ev?.preventDefault();
    escolher(acoes.novaPlaylist(nome));
    setNome("");
  }
  // GM: lixeira na própria faixa (lista do player).
  const apagarDaLista = gm ? (playlistId, faixa) => acoes.apagarFaixa(playlistId, faixa) : null;
  // Gerenciador do painel recolhido ou aberto (lembrado neste navegador).
  const [gerAberto, setGerAberto] = useState(() => { try { return localStorage.getItem("point-trilha-gerenciador") !== "fechado"; } catch (e) { return true; } });
  function alternarGerenciador() {
    const novo = !gerAberto;
    setGerAberto(novo);
    try { localStorage.setItem("point-trilha-gerenciador", novo ? "aberto" : "fechado"); } catch (e) { /* ok */ }
  }
  const gmPlaylist = gmTocando ? (dados.lista.find((p) => p.id === gmTocando.id) || gmTocando) : null;

  const entrada = { flex: 1, minWidth: 0, padding: "7px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: "#00000033", color: cor.texto, fontSize: 13, outline: "none" };
  const temMusica = dados.lista.some((p) => p.faixas?.length);
  if (!temMusica && !gm && !aoVivo) return null; // nada a tocar e quem vê não pode adicionar
  const vazio = dados.lista.length === 0;

  return (
    <>
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label={aberto ? "Esconder trilha sonora" : "Abrir trilha sonora"} title="Trilha sonora"
        data-player-playlist-botao
        style={{ position: "fixed", left: 14, bottom: 14, zIndex: 900, width: 46, height: 46, borderRadius: "50%", border: `1px solid ${cor.destaque}`, background: cor.fundo, color: cor.destaque, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 8px 22px #00000066" }}>
        {aberto ? <ChevronDown size={20} /> : <Music size={20} />}
        {aoVivo && !seguindo && !aberto && <span aria-hidden="true" style={{ position: "absolute", top: -4, right: -10, fontSize: 9, fontWeight: 700, letterSpacing: 0.5, padding: "1px 5px", borderRadius: 6, background: "#E0393E", color: "#fff" }}>AO VIVO</span>}
        {(seguindo || gmTocando) && !aberto && <span aria-hidden="true" style={{ position: "absolute", top: 3, right: 3, width: 9, height: 9, borderRadius: "50%", background: "#5FD08A", boxShadow: "0 0 6px #5FD08A" }} />}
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
            {dados.lista.filter((p) => gm || p.faixas?.length).map((p) => {
              const n = (p.faixas || []).length;
              const ativo = atual?.id === p.id;
              return (
                <div role="listitem" key={p.id} data-playlist-item={p.id} draggable={gm && renomeando !== p.id}
                  onDragStart={gm ? (e) => { e.dataTransfer.setData(TIPO_PLAYLIST, JSON.stringify({ id: p.id })); e.dataTransfer.effectAllowed = "move"; } : undefined}
                  onDragOver={gm ? (e) => { if (temArrasto(e, TIPO_FAIXA) || temArrasto(e, TIPO_PLAYLIST)) { e.preventDefault(); setAlvoDrop(p.id); } } : undefined}
                  onDragLeave={gm ? () => setAlvoDrop((a) => (a === p.id ? null : a)) : undefined}
                  onDrop={gm ? (e) => soltarNaPlaylist(e, p) : undefined}
                  onDragEnd={gm ? () => setAlvoDrop(null) : undefined}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", borderRadius: 8, background: alvoDrop === p.id ? `${cor.destaque}33` : ativo ? "#ffffff14" : "transparent", border: `1px ${alvoDrop === p.id ? "dashed" : "solid"} ${alvoDrop === p.id || ativo ? cor.destaque + "88" : "transparent"}` }}>
                  {gm ? <GripVertical size={12} color={cor.suave} aria-hidden="true" style={{ flex: "none", cursor: "grab" }} /> : null}
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: cor.destaque, flex: "none" }} />
                  {renomeando === p.id ? (
                    <CampoDeNome valor={p.nome} max={60} rotulo={`Novo nome de ${p.nome}`} cor={cor}
                      onSalvar={(novo) => { mudarLista((l) => renomearPlaylist(l, p.id, novo)); setRenomeando(null); }} onCancelar={() => setRenomeando(null)} />
                  ) : (
                    <button type="button" onClick={() => escolher(p.id)} onDoubleClick={gm ? () => setRenomeando(p.id) : undefined} title={gm ? `Abrir ${p.nome} (dois cliques para renomear)` : `Abrir ${p.nome}`}
                      style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", color: cor.texto, cursor: "pointer", fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", padding: 0 }}>
                      {p.nome} <span style={{ color: cor.suave, fontSize: 11 }}>· {n} faixa{n === 1 ? "" : "s"}</span>
                    </button>
                  )}
                  {gm && n > 0 && (
                    <button type="button" onClick={() => tocarParaTodos(p)} aria-label={`Tocar ${p.nome} para todos`} title="Tocar para todos (ao vivo)"
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: gmTocando?.id === p.id ? "#FF5A5A" : cor.suave }}><Radio size={14} /></button>
                  )}
                  {gm && (
                    <>
                      <button type="button" onClick={() => setRenomeando(p.id)} aria-label={`Renomear ${p.nome}`} title="Renomear"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: cor.suave }}><Pencil size={13} /></button>
                      <button type="button" onClick={() => acoes.definirPadrao(p.id)} aria-label={`Deixar ${p.nome} como padrão`} title="Padrão para todos"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: dados.padrao === p.id ? cor.destaque : cor.suave }}><Star size={14} fill={dados.padrao === p.id ? cor.destaque : "none"} /></button>
                      <button type="button" onClick={() => acoes.removerPlaylist(p.id)} aria-label={`Remover ${p.nome}`} title="Remover"
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: cor.suave }}><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {gmPlaylist && <PlayerDoGmArquivos key={gmTocando.vez} inicio={gmTocando.inicio || 0} posicaoInicial={gmTocando.posicao || 0} onApagar={apagarDaLista} playlist={gmPlaylist} motor={motor()} dono={dono} publicar={publicar} onParar={pararParaTodos} cor={cor} />}
        {aoVivo && seguindo && <PlayerSeguidorArquivos estado={estado} motor={motor()} cor={cor} onDesativar={() => setSeguindo(false)} />}
        {aoVivo && !seguindo && (
          <button type="button" onClick={ativarSom} data-ativar-som
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px 12px", borderRadius: 10, border: "none", background: "#E0393E", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13.5 }}>
            <Radio size={16} /> Ativar som: o GM está tocando {estado.nome}
          </button>
        )}

        {atual && !gmTocando && !(aoVivo && seguindo) && <PlayerLocalArquivos key={atual.id} playlist={atual} cor={cor} onApagar={apagarDaLista} />}
        {gm && atual && <GerenciadorDeArquivos key={`g-${atual.id}`} site={site} playlist={atual} atualizar={atualizar} urlEmUsoFora={urlEmUsoFora} cor={cor}
          recolhido={!gerAberto} onAlternar={alternarGerenciador} onApagar={(faixa) => acoes.apagarFaixa(atual.id, faixa)} onAbrirGestao={() => { abrirAba("musica"); setAberto(false); }}
          outras={dados.lista.filter((p) => p.id !== atual.id)} onMover={moverFaixaPara} onRenomearFaixa={(pl, fx, n) => mudarLista((l) => renomearFaixa(l, pl, fx, n))} />}

        {gm && (
          <form onSubmit={novaPlaylist} style={{ display: "grid", gap: 6, borderTop: vazio ? "none" : `1px solid ${cor.borda}`, paddingTop: vazio ? 0 : 10 }}>
            <div style={{ fontSize: 11.5, color: cor.suave }}>GM: crie uma playlist, envie as músicas e toque no <Radio size={11} style={{ verticalAlign: "-1px" }} /> para tocar para todos.</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome (ex.: Combate, Taverna)" aria-label="Nome da playlist" style={entrada} />
              <button type="submit" aria-label="Nova playlist"
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 12px", borderRadius: 8, border: "none", background: cor.destaque, color: cor.botaoTexto, cursor: "pointer", fontSize: 12.5, fontWeight: 700 }}>
                <FolderUp size={14} /> Criar
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
