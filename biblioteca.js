// Biblioteca de NPCs e imagens (09/12, pedido do Pedro): a mesma para o
// Point e o DoD, guardada no point_kv (chave "point-biblioteca").
//   imagens: histórico do "mostrar a todos" (Ctrl + clique e Ctrl + V na
//            Mesa) e imagens enviadas pela aba "NPCs e imagens".
//   npcs:    NPCs avulsos da mesa (nome, retrato, papel, local, descrição
//            pública), que entram no "Falar como" e nos tokens das duas Mesas.
// O point_kv pode ser lido por qualquer um: aqui só vai o que os jogadores
// podem ver. Segredo de GM nunca entra.
import { useSyncExternalStore } from "react";
import { storage } from "./storage.js";

export const CHAVE_BIBLIOTECA = "point-biblioteca";
export const MAX_IMAGENS = 200;
export const ORIGENS = ["colada", "enviada", "mesa"];

const texto = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const urlValida = (u) => /^(https?:\/\/|data:image\/)/i.test(String(u || "")) && String(u).length <= 3000000;

export function normalizarImagem(i) {
  if (!i || typeof i !== "object" || !urlValida(i.url)) return null;
  return {
    id: texto(i.id, 40) || `img-${Date.now().toString(36)}`,
    url: String(i.url),
    nome: texto(i.nome, 80),
    origem: ORIGENS.includes(i.origem) ? i.origem : "mesa",
    fichaId: texto(i.fichaId, 60) || null,
    npcId: texto(i.npcId, 60) || null,
    vezes: Math.max(0, Math.floor(Number(i.vezes) || 0)),
    ultima: Number(i.ultima) || 0,
  };
}

export function normalizarNpc(n) {
  if (!n || typeof n !== "object") return null;
  const nome = texto(n.nome, 80);
  if (!nome) return null;
  return {
    id: texto(n.id, 40) || `npc-${Date.now().toString(36)}`,
    nome,
    img: urlValida(n.img) ? String(n.img) : null,
    papel: texto(n.papel, 80),
    local: texto(n.local, 80),
    descricao: String(n.descricao ?? "").trim().slice(0, 600),
  };
}

export function lerBiblioteca(bruto) {
  let d = null;
  try { d = typeof bruto === "string" ? JSON.parse(bruto) : bruto; } catch (e) { d = null; }
  const unicos = (lista, chave) => { const vistos = new Set(); return lista.filter((x) => (vistos.has(x[chave]) ? false : (vistos.add(x[chave]), true))); };
  const imagens = unicos((Array.isArray(d?.imagens) ? d.imagens : []).map(normalizarImagem).filter(Boolean), "url");
  const npcs = unicos((Array.isArray(d?.npcs) ? d.npcs : []).map(normalizarNpc).filter(Boolean), "id");
  return { imagens, npcs };
}

// Imagem que pode ser apagada do site: colada ou enviada, guardada na pasta
// "mesa/" do Storage (ou data: URL no modo local). As do tabuleiro e os
// retratos das fichas só saem do histórico.
export function ehArquivoDaMesa(url) {
  return /\/object\/public\/retratos\/mesa\//.test(String(url || "")) || /^data:image\//.test(String(url || ""));
}
export function podeApagarDoSite(img) {
  return !!img && (img.origem === "colada" || img.origem === "enviada") && ehArquivoDaMesa(img.url);
}

// Corta o histórico: primeiro as mais antigas que não são arquivos próprios
// (não deixam lixo no Storage); só depois as outras.
function cortar(imagens, max = MAX_IMAGENS) {
  if (imagens.length <= max) return imagens;
  const sobra = imagens.length - max;
  const ordem = imagens.map((x, i) => ({ x, i })).sort((a, b) => (podeApagarDoSite(a.x) - podeApagarDoSite(b.x)) || (a.x.ultima - b.x.ultima));
  const fora = new Set(ordem.slice(0, sobra).map((o) => o.i));
  return imagens.filter((_, i) => !fora.has(i));
}

// Registra uma imagem mostrada (ou enviada). Se a URL já está, só soma.
export function registrarImagem(dados, item, { agora = Date.now(), mostrada = true } = {}) {
  const base = normalizarImagem({ ...item, vezes: 0, ultima: agora });
  if (!base) return dados;
  const ja = dados.imagens.find((i) => i.url === base.url);
  if (ja) {
    const atual = { ...ja, nome: ja.nome || base.nome, fichaId: ja.fichaId || base.fichaId, npcId: ja.npcId || base.npcId, vezes: ja.vezes + (mostrada ? 1 : 0), ultima: agora };
    return { ...dados, imagens: [atual, ...dados.imagens.filter((i) => i !== ja)] };
  }
  return { ...dados, imagens: cortar([{ ...base, vezes: mostrada ? 1 : 0 }, ...dados.imagens]) };
}

export function renomearImagem(dados, id, nome) {
  return { ...dados, imagens: dados.imagens.map((i) => (i.id === id ? { ...i, nome: texto(nome, 80) } : i)) };
}
export function tirarImagem(dados, id) {
  return { ...dados, imagens: dados.imagens.filter((i) => i.id !== id) };
}

// NPCs que usam a imagem (para não apagar o retrato de alguém).
export function npcsComImagem(dados, url) {
  return dados.npcs.filter((n) => n.img === url);
}

export function salvarNpc(dados, npc) {
  const n = normalizarNpc(npc);
  if (!n) return dados;
  const ja = dados.npcs.some((x) => x.id === n.id);
  return { ...dados, npcs: ja ? dados.npcs.map((x) => (x.id === n.id ? n : x)) : [...dados.npcs, n] };
}
export function tirarNpc(dados, id) {
  return { ...dados, npcs: dados.npcs.filter((n) => n.id !== id) };
}

// NPCs da biblioteca no formato que a Mesa usa ({ id, nome, img, local, papel, texto }).
export const PREFIXO_NPC = "bib-";
export const LOCAL_PADRAO = "NPCs da mesa";
export function npcsParaMesa(npcs) {
  return (npcs || []).map((n) => ({ id: `${PREFIXO_NPC}${n.id}`, nome: n.nome, img: n.img, local: n.local || LOCAL_PADRAO, papel: n.papel, texto: n.descricao }));
}

// Cartão público de um NPC para o "mostrar a todos".
export function cartaoDoNpc(n, resumir) {
  if (!n) return null;
  const linha = [n.papel, n.local && n.local !== LOCAL_PADRAO ? n.local : ""].filter(Boolean).join(" · ");
  const descricao = resumir ? resumir(n.texto ?? n.descricao) : String(n.texto ?? n.descricao ?? "");
  return linha || descricao ? { nome: n.nome || "", linha, descricao } : null;
}

// ---- loja compartilhada (uma só, para os dois sites) ----
let lojaAtual = null;
function loja() {
  if (lojaAtual) return lojaAtual;
  const local = storage.getLocal(CHAVE_BIBLIOTECA);
  const l = { dados: local ? lerBiblioteca(local.value) : { imagens: [], npcs: [] }, ouvintes: new Set() };
  l.mudar = (fn, { salvar = true } = {}) => {
    const novo = typeof fn === "function" ? fn(l.dados) : fn;
    if (!novo || novo === l.dados) return;
    l.dados = novo;
    if (salvar) storage.set(CHAVE_BIBLIOTECA, JSON.stringify(novo));
    l.ouvintes.forEach((f) => f());
  };
  l.recarregar = () => storage.get(CHAVE_BIBLIOTECA).then((r) => { if (r) l.mudar(lerBiblioteca(r.value), { salvar: false }); }).catch(() => {});
  lojaAtual = l;
  l.recarregar();
  return l;
}
export function _limparBiblioteca() { lojaAtual = null; }
export function recarregarBiblioteca() { loja().recarregar(); }
export function mudarBiblioteca(fn) { loja().mudar(fn); }

export function useBiblioteca() {
  const l = loja();
  const dados = useSyncExternalStore((f) => { l.ouvintes.add(f); return () => l.ouvintes.delete(f); }, () => l.dados, () => l.dados);
  return { dados, mudar: l.mudar };
}

// "Mostrar na Mesa" a partir da aba: guarda o pedido e abre a Mesa, que
// mostra assim que estiver conectada.
let pedido = null;
export const EVENTO_MOSTRAR_NA_MESA = "point-mesa-mostrar";
export function pedirMostrarNaMesa(item) {
  pedido = item;
  // mesmo evento de trilhaLista.abrirAba (sem importar o .jsx da trilha)
  try { window.dispatchEvent(new CustomEvent("point-abrir-aba", { detail: { aba: "mesa" } })); } catch (e) { /* ok */ }
  try { window.dispatchEvent(new CustomEvent(EVENTO_MOSTRAR_NA_MESA)); } catch (e) { /* ok */ }
}
export function pegarPedidoDeMostrar() {
  const p = pedido;
  pedido = null;
  return p;
}
export function temPedidoDeMostrar() { return !!pedido; }
