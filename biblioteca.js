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
// Pastas (10/12): só um nome curto; "" = sem pasta.
export const MAX_PASTAS = 60;
export function nomeDePasta(v) { return texto(v, 40); }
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
    pasta: nomeDePasta(i.pasta),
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
    pasta: nomeDePasta(n.pasta),
    // Token (10/12): PV máximo (0 = sem PV), se os jogadores veem e tamanho.
    pvMax: Math.max(0, Math.min(9999, Math.round(Number(n.pvMax) || 0))),
    pvVisivel: !!n.pvVisivel,
    tamanho: Math.max(1, Math.min(4, Math.round(Number(n.tamanho) || 1))),
  };
}

export function lerBiblioteca(bruto) {
  let d = null;
  try { d = typeof bruto === "string" ? JSON.parse(bruto) : bruto; } catch (e) { d = null; }
  const unicos = (lista, chave) => { const vistos = new Set(); return lista.filter((x) => (vistos.has(x[chave]) ? false : (vistos.add(x[chave]), true))); };
  const imagens = unicos((Array.isArray(d?.imagens) ? d.imagens : []).map(normalizarImagem).filter(Boolean), "url");
  const npcs = unicos((Array.isArray(d?.npcs) ? d.npcs : []).map(normalizarNpc).filter(Boolean), "id");
  // Pastas: as guardadas (mesmo vazias) e as que algum item usa.
  const pastas = [...new Set([...(Array.isArray(d?.pastas) ? d.pastas : []).map(nomeDePasta), ...imagens.map((i) => i.pasta), ...npcs.map((n) => n.pasta)].filter(Boolean))].slice(0, MAX_PASTAS);
  return { imagens, npcs, pastas };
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

// ---- pastas ----
const comPastas = (d) => d.pastas || [];
export function criarPasta(dados, nome) {
  const p = nomeDePasta(nome);
  if (!p || comPastas(dados).includes(p) || comPastas(dados).length >= MAX_PASTAS) return dados;
  return { ...dados, pastas: [...comPastas(dados), p] };
}
// Renomear para o nome de outra pasta junta as duas.
export function renomearPasta(dados, velho, novo) {
  const p = nomeDePasta(novo);
  if (!p || p === velho || !comPastas(dados).includes(velho)) return dados;
  const troca = (x) => (x.pasta === velho ? { ...x, pasta: p } : x);
  const pastas = comPastas(dados).includes(p) ? comPastas(dados).filter((x) => x !== velho) : comPastas(dados).map((x) => (x === velho ? p : x));
  return { ...dados, pastas, imagens: dados.imagens.map(troca), npcs: dados.npcs.map(troca) };
}
// Apagar a pasta não apaga nada dentro: os itens ficam "sem pasta".
export function apagarPasta(dados, nome) {
  const tira = (x) => (x.pasta === nome ? { ...x, pasta: "" } : x);
  return { ...dados, pastas: comPastas(dados).filter((x) => x !== nome), imagens: dados.imagens.map(tira), npcs: dados.npcs.map(tira) };
}
// tipo: "imagem" | "npc"
export function moverParaPasta(dados, tipo, id, pasta) {
  const p = nomeDePasta(pasta);
  const base = p ? criarPasta(dados, p) : dados;
  const lista = tipo === "npc" ? "npcs" : "imagens";
  return { ...base, [lista]: base[lista].map((x) => (x.id === id ? { ...x, pasta: p } : x)) };
}
// filtro: null = todas; "" = sem pasta; nome = só a pasta.
export function naPasta(itens, filtro) {
  return filtro === null || filtro === undefined ? itens : itens.filter((x) => (x.pasta || "") === filtro);
}

// Duplicar NPC (10/12): "Guarda" → "Guarda 2", "Guarda 2" → "Guarda 3"
// (sempre o próximo número livre do mesmo nome). A cópia vai logo depois.
export function proximoNomeNumerado(nome, nomes) {
  const base = String(nome || "").replace(/\s+\d+$/, "").trim() || "NPC";
  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^${esc}(?: (\\d+))?$`);
  let maior = 1;
  for (const n of nomes) { const m = re.exec(n); if (m) maior = Math.max(maior, m[1] ? Number(m[1]) : 1); }
  return `${base} ${maior + 1}`.slice(0, 80);
}
export function duplicarNpc(dados, id, { novoId = `npc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}` } = {}) {
  const i = dados.npcs.findIndex((n) => n.id === id);
  if (i < 0) return { dados, id: null };
  const copia = { ...dados.npcs[i], id: novoId, nome: proximoNomeNumerado(dados.npcs[i].nome, dados.npcs.map((n) => n.nome)) };
  // entra depois da última cópia do mesmo nome (Guarda, Guarda 2, Guarda 3…)
  const base = copia.nome.replace(/\s+\d+$/, "");
  let fim = i;
  dados.npcs.forEach((n, k) => { if (k > i && n.nome.replace(/\s+\d+$/, "") === base) fim = k; });
  const npcs = [...dados.npcs.slice(0, fim + 1), copia, ...dados.npcs.slice(fim + 1)];
  return { dados: { ...dados, npcs }, id: novoId };
}

// Arrastar da biblioteca para o tabuleiro (10/12): tipo próprio no
// DataTransfer, com { url, nome, npcId }.
export const TIPO_ARRASTO_BIBLIOTECA = "text/x-point-biblioteca";
export function lerArrastoBiblioteca(texto) {
  let d = null;
  try { d = JSON.parse(texto); } catch (e) { return null; }
  if (!d || !urlValida(d.url)) return null;
  return { url: String(d.url), nome: texto2(d.nome, 80), npcId: texto2(d.npcId, 60) || null };
}
const texto2 = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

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
  return (npcs || []).map((n) => ({ id: `${PREFIXO_NPC}${n.id}`, nome: n.nome, img: n.img, local: n.local || LOCAL_PADRAO, papel: n.papel, texto: n.descricao,
    pvMax: n.pvMax || 0, pvVisivel: !!n.pvVisivel, tamanho: n.tamanho || 1 }));
}
export function idDaBiblioteca(idNaMesa) {
  const t = String(idNaMesa || "");
  return t.startsWith(PREFIXO_NPC) ? t.slice(PREFIXO_NPC.length) : null;
}
// Token de NPC com o tamanho e o PV escolhidos (como no token personalizado).
export function comPvDoNpc(token, { pvMax = 0, pvVisivel = false, tamanho = 1 } = {}, tamanhoGrade = 70) {
  const n = Math.max(1, Math.min(4, Math.round(Number(tamanho) || 1)));
  const max = Math.max(0, Math.min(9999, Math.round(Number(pvMax) || 0)));
  const { pv, pvVisivel: _v, ...resto } = token; // eslint-disable-line no-unused-vars
  return { ...resto, w: tamanhoGrade * n, h: tamanhoGrade * n, ...(max > 0 ? { pv: { atual: max, max }, pvVisivel: !!pvVisivel } : {}) };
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
  const l = { dados: local ? lerBiblioteca(local.value) : lerBiblioteca(null), ouvintes: new Set() };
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
