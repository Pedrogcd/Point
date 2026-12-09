// Lista de playlists da trilha, compartilhada entre o painel flutuante
// (PlayerPlaylist.jsx) e a aba "Música" do GM (GestaoDeMusica.jsx), 09/12.
// Um estado por site, guardado no point_kv; quem muda grava, e o painel
// repassa as mudanças que chegam de outros aparelhos (Realtime).
import { useSyncExternalStore } from "react";
import { storage } from "./storage.js";
import { normalizarPlaylists, chaveDasPlaylists } from "./playlist.js";
import { apagarArquivoDoSite } from "./TrilhaArquivos.jsx";

export function lerDados(texto) {
  let bruto = null;
  try { bruto = typeof texto === "string" ? JSON.parse(texto) : texto; } catch (e) { bruto = null; }
  if (Array.isArray(bruto)) return { lista: normalizarPlaylists(bruto), padrao: null, combate: null };
  // combate (09/12): playlist que toca para todos ao começar os Turnos.
  return { lista: normalizarPlaylists(bruto?.lista), padrao: bruto?.padrao ? String(bruto.padrao) : null, combate: bruto?.combate ? String(bruto.combate) : null };
}

const lojas = new Map();
function loja(site) {
  // Uma loja por chave: Point e DoD dividem a mesma lista (09/12).
  const chave = chaveDasPlaylists(site);
  if (lojas.has(chave)) return lojas.get(chave);
  const local = storage.getLocal(chave);
  const l = { chave, dados: local ? lerDados(local.value) : { lista: [], padrao: null }, ouvintes: new Set() };
  l.avisar = () => l.ouvintes.forEach((f) => f());
  l.mudar = (fnOuValor, { salvar = true } = {}) => {
    const novo = typeof fnOuValor === "function" ? fnOuValor(l.dados) : fnOuValor;
    if (!novo || novo === l.dados) return;
    l.dados = novo;
    if (salvar) storage.set(chave, JSON.stringify(novo));
    l.avisar();
  };
  lojas.set(chave, l);
  storage.get(chave).then((r) => { if (r) l.mudar(lerDados(r.value), { salvar: false }); }).catch(() => {});
  return l;
}

// Para testes: esquece o estado guardado.
export function _limparLojas() { lojas.clear(); }

// Hook: { dados, setDados, acoes }.
export function useListaDeMusicas(site) {
  const l = loja(site);
  const dados = useSyncExternalStore((f) => { l.ouvintes.add(f); return () => l.ouvintes.delete(f); }, () => l.dados, () => l.dados);
  return { dados, setDados: l.mudar, acoes: acoesDaLista(l.mudar, () => l.dados) };
}

export function acoesDaLista(mudar, ler) {
  const mudarLista = (fn) => mudar((d) => { const lista = fn(d.lista); return lista === d.lista ? d : { ...d, lista }; });
  const urlEmUsoFora = (url, playlistId, faixaId) => ler().lista.some((p) => (p.faixas || []).some((f) => f.url === url && !(p.id === playlistId && f.id === faixaId)));
  return {
    mudarLista,
    urlEmUsoFora,
    atualizar: (id, fn) => mudarLista((lista) => lista.map((p) => (p.id === id ? fn(p) : p))),
    definirPadrao: (id) => mudar((d) => ({ ...d, padrao: id })),
    // Liga ou desliga a playlist de combate (a mesma de novo desliga).
    definirCombate: (id) => mudar((d) => ({ ...d, combate: d.combate === id ? null : id })),
    // Tira a faixa da playlist; apaga o arquivo do site se nenhuma outra usa.
    async apagarFaixa(playlistId, faixa, { perguntar = true } = {}) {
      if (perguntar && typeof window !== "undefined" && !window.confirm(`Apagar "${faixa.nome}" desta playlist?`)) return false;
      const fora = urlEmUsoFora(faixa.url, playlistId, faixa.id);
      mudarLista((lista) => lista.map((p) => (p.id === playlistId ? { ...p, faixas: p.faixas.filter((f) => f.id !== faixa.id) } : p)));
      if (!fora) { try { await apagarArquivoDoSite(faixa); } catch (e) { /* ok */ } }
      return true;
    },
    removerPlaylist(id) {
      const alvo = ler().lista.find((p) => p.id === id);
      if (alvo?.faixas?.length && typeof window !== "undefined" && !window.confirm(`Apagar a playlist "${alvo.nome}" e as ${alvo.faixas.length} músicas dela do site?`)) return false;
      mudar((d) => {
        const lista = d.lista.filter((p) => p.id !== id);
        return { ...d, lista, padrao: d.padrao === id ? (lista[0]?.id || null) : d.padrao, combate: d.combate === id ? null : d.combate };
      });
      if (alvo) {
        const emUso = new Set(ler().lista.flatMap((p) => (p.faixas || []).map((f) => f.url)));
        alvo.faixas.filter((f) => !emUso.has(f.url)).forEach((f) => apagarArquivoDoSite(f).catch(() => {}));
      }
      return true;
    },
    novaPlaylist(nome) {
      const id = `pl-${Date.now().toString(36)}`;
      mudar((d) => ({ ...d, lista: [...d.lista, { id, nome: String(nome || "").trim().slice(0, 60) || `Playlist ${d.lista.length + 1}`, tipo: "arquivos", faixas: [] }], padrao: d.padrao || id }));
      return id;
    },
  };
}

// Comandos entre o painel e a aba (mesma página): tocar para todos, abrir aba.
export const EVENTO_TRILHA = "point-trilha-comando";
// Playlist que esta aba transmite para todos, por site (o painel atualiza).
export const TRANSMITINDO = {};
export function comandarTrilha(detalhe) {
  try { window.dispatchEvent(new CustomEvent(EVENTO_TRILHA, { detail: detalhe })); } catch (e) { /* ok */ }
}
export const EVENTO_ABRIR_ABA = "point-abrir-aba";
export function abrirAba(aba) {
  try { window.dispatchEvent(new CustomEvent(EVENTO_ABRIR_ABA, { detail: { aba } })); } catch (e) { /* ok */ }
}
