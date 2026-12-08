// Trilha ao vivo (08/12): player do YouTube (IFrame API) que o GM toca para
// todos e que os jogadores seguem. Lógica de decisão em trilhaAoVivo.js.
import React, { useEffect, useRef, useState } from "react";
import { Radio, Square, Volume2 } from "lucide-react";
import { supabase } from "./supabaseClient.js";
import { storage } from "./storage.js";
import { chaveDaTrilha, normalizarTrilha, decidirSincronia, youtubeDoLink, BATIDA_MS, trilhaVelha } from "./trilhaAoVivo.js";

let apiPromessa = null;
export function carregarApiYoutube() {
  if (typeof window === "undefined") return Promise.reject(new Error("sem janela"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromessa) {
    apiPromessa = new Promise((resolve, reject) => {
      const antes = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { antes?.(); resolve(window.YT); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => { apiPromessa = null; reject(new Error("API do YouTube não carregou")); };
      document.head.appendChild(s);
    });
  }
  return apiPromessa;
}

export function idDestaAba() {
  try {
    let id = sessionStorage.getItem("point-trilha-aba");
    if (!id) { id = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("point-trilha-aba", id); }
    return id;
  } catch (e) { return "aba"; }
}

// Estado da trilha + Realtime. Também avisa quando a lista de playlists
// muda (aoMudarChave), para a lista atualizar sem recarregar.
export function useTrilhaAoVivo(site, chavesExtras = [], aoMudarChave) {
  const chave = chaveDaTrilha(site);
  const [estado, setEstado] = useState(() => {
    const local = storage.getLocal(chave);
    return local ? normalizarTrilha(local.value) : { ativo: false };
  });
  const filaRef = useRef(Promise.resolve());
  // Ignora estados mais velhos que o último visto (Realtime fora de ordem).
  const aplicar = (n) => setEstado((atual) => (n.ativo && atual.ativo && n.t && atual.t && n.t < atual.t ? atual : n));
  const aoMudarRef = useRef(aoMudarChave);
  aoMudarRef.current = aoMudarChave;
  const extras = chavesExtras.join(",");
  useEffect(() => {
    let vivo = true;
    storage.get(chave).then((r) => { if (vivo && r) aplicar(normalizarTrilha(r.value)); }).catch(() => {});
    if (!supabase) return () => { vivo = false; };
    const chaves = [chave, ...extras.split(",").filter(Boolean)];
    const canal = supabase.channel(`trilha-${site}-${Math.random().toString(36).slice(2, 8)}`);
    chaves.forEach((k) => {
      canal.on("postgres_changes", { event: "*", schema: "public", table: "point_kv", filter: `key=eq.${k}` }, (payload) => {
        const valor = payload?.new?.value;
        if (k === chave) aplicar(normalizarTrilha(valor));
        else aoMudarRef.current?.(k, valor);
      });
    });
    canal.subscribe();
    return () => { vivo = false; supabase.removeChannel(canal); };
  }, [chave, site, extras]);
  function publicar(novo) {
    const n = normalizarTrilha(novo);
    setEstado(n);
    // Uma gravação por vez, na ordem: senão "pausa" e "play" seguidos podem
    // chegar trocados no banco e quem entra depois vê o estado errado.
    const texto = JSON.stringify(novo);
    filaRef.current = filaRef.current.then(() => storage.set(chave, texto)).catch(() => {});
  }
  return { estado, publicar };
}

// O YouTube exige no mínimo 200x200 para o player tocar.
const ERROS_YT = {
  2: "Link do YouTube inválido.",
  5: "O navegador não conseguiu tocar este vídeo.",
  100: "Vídeo removido ou privado.",
  101: "O dono do vídeo não permite tocar fora do YouTube.",
  150: "O dono do vídeo não permite tocar fora do YouTube.",
};
export function mensagemDeErroYt(codigo) {
  return ERROS_YT[codigo] || `O YouTube devolveu o erro ${codigo}.`;
}
const caixa = { width: "100%", minHeight: 200, aspectRatio: "16 / 9", borderRadius: 10, overflow: "hidden", background: "#000" };

// Player do GM: o que ele fizer (play, pause, próxima faixa, pular) vira o
// estado publicado para todos.
export function PlayerDoGm({ item, dono, publicar, onParar, cor }) {
  const alvoRef = useRef(null);
  const playerRef = useRef(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    const yt = youtubeDoLink(item.link);
    if (!yt) return undefined;
    let vivo = true;
    let batida = null;
    let adiado = null;
    // Junta mudanças em sequência rápida (buffering, play, pular) numa só.
    function enviar() {
      clearTimeout(adiado);
      adiado = setTimeout(enviarAgora, 350);
    }
    function enviarAgora() {
      const p = playerRef.current;
      if (!p?.getPlayerState) return;
      const estado = p.getPlayerState();
      publicar({
        ativo: true, dono, nome: item.nome, link: item.link,
        videoId: p.getVideoData?.()?.video_id || yt.videoId || null,
        indice: p.getPlaylistIndex?.() ?? 0,
        posicao: p.getCurrentTime?.() || 0,
        tocando: estado === 1 || estado === 3,
        t: Date.now(),
      });
    }
    carregarApiYoutube().then((YT) => {
      if (!vivo || !alvoRef.current) return;
      const div = document.createElement("div");
      alvoRef.current.appendChild(div);
      playerRef.current = new YT.Player(div, {
        width: "100%", height: "100%",
        ...(yt.videoId ? { videoId: yt.videoId } : {}),
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, ...(yt.list ? { listType: "playlist", list: yt.list } : {}) },
        events: {
          onReady: () => { try { playerRef.current.playVideo(); } catch (e) { /* ok */ } enviar(); },
          onStateChange: (ev) => {
            if (ev.data === 1) setErro("");
            // Vídeo único (ou Mix): recomeça sozinho, como trilha de fundo.
            if (ev.data === 0 && !yt.list) { try { playerRef.current.seekTo(0, true); playerRef.current.playVideo(); } catch (e) { /* ok */ } return; }
            if ([0, 1, 2].includes(ev.data)) enviar();
          },
          onError: (ev) => {
            setErro(mensagemDeErroYt(ev.data) + (yt.list && [100, 101, 150].includes(ev.data) ? " Pulando para a próxima." : ""));
            if (yt.list && [100, 101, 150].includes(ev.data)) { try { playerRef.current.nextVideo(); } catch (e) { /* ok */ } }
          },
        },
      });
      batida = setInterval(() => { if (playerRef.current?.getPlayerState?.() === 1) enviar(); }, BATIDA_MS);
    }).catch(() => setErro("Não consegui carregar o player do YouTube."));
    return () => {
      vivo = false;
      clearInterval(batida);
      clearTimeout(adiado);
      try { playerRef.current?.destroy?.(); } catch (e) { /* ok */ }
      playerRef.current = null;
      if (alvoRef.current) alvoRef.current.innerHTML = "";
    };
  }, [item.link, item.nome, dono]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div data-trilha-gm style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
        <Radio size={15} color="#FF5A5A" />
        <span style={{ flex: 1 }}>Tocando para todos: <strong>{item.nome}</strong></span>
        <button type="button" onClick={onParar} aria-label="Parar para todos"
          style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: "transparent", color: cor.texto, cursor: "pointer", fontSize: 12 }}>
          <Square size={12} /> Parar
        </button>
      </div>
      <div ref={alvoRef} style={caixa} />
      {youtubeDoLink(item.link)?.mix && <div style={{ fontSize: 11.5, color: cor.destaque }}>Este link é um Mix do YouTube, que não toca fora do site do YouTube. Estou tocando só o vídeo do link, em loop. Para várias músicas, salve as faixas numa playlist sua no YouTube e use o link dela.</div>}
      <div style={{ fontSize: 11.5, color: cor.suave }}>Play, pause, próxima faixa e pular no player valem para todos que ativaram o som.</div>
      {erro && <div role="alert" style={{ color: "#F2A0A8", fontSize: 12 }}>{erro}</div>}
    </div>
  );
}

// Player de quem segue o GM. Criado só depois do toque em "Ativar som"
// (os navegadores exigem um toque para tocar com som).
export function PlayerSeguidor({ estado, cor, onDesativar }) {
  const alvoRef = useRef(null);
  const playerRef = useRef(null);
  const carregadoRef = useRef(null);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;
  const [pronto, setPronto] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [erroYt, setErroYt] = useState("");
  const [volume, setVolume] = useState(() => { try { return Number(localStorage.getItem("point-trilha-volume")) || 80; } catch (e) { return 80; } });

  function sincronizar() {
    const p = playerRef.current;
    if (!p?.getPlayerState) return;
    const st = p.getPlayerState();
    const snap = carregadoRef.current ? {
      carregado: carregadoRef.current,
      videoId: p.getVideoData?.()?.video_id || null,
      tempo: p.getCurrentTime?.() || 0,
      tocando: st === 1 || st === 3,
    } : null;
    const a = decidirSincronia(estadoRef.current, snap, Date.now());
    try {
      if (a.tipo === "carregar") {
        carregadoRef.current = a.chave;
        if (a.list) {
          const op = { list: a.list, listType: "playlist", index: a.indice, startSeconds: a.posicao };
          if (a.tocar) p.loadPlaylist(op); else p.cuePlaylist(op);
        } else {
          const op = { videoId: a.videoId, startSeconds: a.posicao };
          if (a.tocar) p.loadVideoById(op); else p.cueVideoById(op);
        }
      } else if (a.tipo === "trocarFaixa") {
        if (estadoRef.current.list) p.playVideoAt(a.indice);
        else p.loadVideoById({ videoId: a.videoId, startSeconds: a.posicao });
        if (!a.tocar) setTimeout(() => { try { p.pauseVideo(); } catch (e) { /* ok */ } }, 800);
      } else if (a.tipo === "buscar") {
        p.seekTo(a.posicao, true);
        if (a.tocar) p.playVideo(); else p.pauseVideo();
      } else if (a.tipo === "tocar") p.playVideo();
      else if (a.tipo === "pausar") p.pauseVideo();
    } catch (e) { /* player ainda carregando: tenta de novo no próximo ciclo */ }
  }

  useEffect(() => {
    let vivo = true;
    carregarApiYoutube().then((YT) => {
      if (!vivo || !alvoRef.current) return;
      const div = document.createElement("div");
      alvoRef.current.appendChild(div);
      playerRef.current = new YT.Player(div, {
        width: "100%", height: "100%",
        playerVars: { playsinline: 1, rel: 0, controls: 0, disablekb: 1 },
        events: {
          onReady: () => { setPronto(true); try { playerRef.current.setVolume(volume); } catch (e) { /* ok */ } sincronizar(); },
          onStateChange: (ev) => { if (ev.data === 1) { setBloqueado(false); setErroYt(""); } },
          onError: (ev) => setErroYt(mensagemDeErroYt(ev.data)),
        },
      });
    }).catch(() => {});
    const ciclo = setInterval(() => sincronizar(), 4000);
    return () => {
      vivo = false;
      clearInterval(ciclo);
      try { playerRef.current?.destroy?.(); } catch (e) { /* ok */ }
      playerRef.current = null;
      carregadoRef.current = null;
      if (alvoRef.current) alvoRef.current.innerHTML = "";
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (pronto) sincronizar(); }, [estado, pronto]); // eslint-disable-line react-hooks/exhaustive-deps

  // Se o GM está tocando e, depois de uns segundos, aqui não toca, o
  // navegador (iPhone, principalmente) quer um toque no próprio vídeo.
  useEffect(() => {
    if (!pronto || !estado.tocando) return undefined;
    const t = setTimeout(() => {
      const st = playerRef.current?.getPlayerState?.();
      if (st !== 1 && st !== 3) setBloqueado(true);
    }, 5000);
    return () => clearTimeout(t);
  }, [pronto, estado.tocando, estado.videoId]);

  function mudarVolume(v) {
    setVolume(v);
    try { playerRef.current?.setVolume?.(v); localStorage.setItem("point-trilha-volume", String(v)); } catch (e) { /* ok */ }
  }

  return (
    <div data-trilha-seguidor style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
        <Radio size={15} color="#FF5A5A" />
        <span style={{ flex: 1 }}>Ao vivo com o GM: <strong>{estado.nome}</strong>{!estado.tocando && " (pausado)"}</span>
        <button type="button" onClick={onDesativar} aria-label="Desativar som"
          style={{ padding: "5px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: "transparent", color: cor.texto, cursor: "pointer", fontSize: 12 }}>Sair</button>
      </div>
      <div ref={alvoRef} style={caixa} />
      {erroYt && <div role="alert" style={{ fontSize: 12, color: "#F2A0A8" }}>{erroYt}</div>}
      {bloqueado && <div role="status" style={{ fontSize: 12, color: cor.destaque }}>Toque no vídeo acima para liberar o som (exigência do navegador).</div>}
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: cor.suave }}>
        <Volume2 size={14} />
        <input type="range" min={0} max={100} value={volume} onChange={(e) => mudarVolume(Number(e.target.value))} aria-label="Volume" style={{ flex: 1, accentColor: cor.destaque }} />
      </label>
    </div>
  );
}

export function convitePendente(estado, agora) {
  return Boolean(estado?.ativo && !trilhaVelha(estado, agora));
}
