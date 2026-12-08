// Trilha ao vivo (08/12): o GM toca para todos e os jogadores seguem. Aqui
// fica o estado compartilhado (point_kv + Realtime do Supabase); os players
// estão em TrilhaArquivos.jsx e a lógica pura em trilhaAoVivo.js.
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient.js";
import { storage } from "./storage.js";
import { chaveDaTrilha, normalizarTrilha, trilhaVelha } from "./trilhaAoVivo.js";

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

export function convitePendente(estado, agora) {
  return Boolean(estado?.ativo && !trilhaVelha(estado, agora));
}
