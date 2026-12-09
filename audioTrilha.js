// Trilhas com arquivos de áudio (08/12): o GM sobe MP3/OGG/M4A para o
// Storage (bucket "retratos", pasta "trilha-<site>/") e monta playlists "do
// site". Aqui só a parte pura (testável): validar arquivos e URLs, montar o
// caminho, decidir o que o player de quem segue o GM faz, próxima faixa.
import { VELHO_MS, TOLERANCIA_S } from "./trilhaAoVivo.js";

export const BUCKET_TRILHAS = "retratos";
export const LIMITE_BYTES = 15 * 1024 * 1024;
export const TIPOS_ACEITOS = ["audio/mpeg", "audio/mp3", "audio/ogg", "audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/webm"];
const EXTENSOES = { mp3: "audio/mpeg", ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", webm: "audio/webm" };
export const ACCEPT = ".mp3,.ogg,.oga,.opus,.m4a,.aac,.wav,.webm,audio/*";
export const REPETIR = ["playlist", "faixa", "nao"];

// 09/12: as músicas são as mesmas no Point e no DoD; novas vão para uma
// pasta só. (A URL de "trilha-dod/" continua aceita: nenhum arquivo lá hoje.)
export function pastaDoSite() {
  return "trilha-point";
}

// Só aceita áudio do próprio Storage do app, nas pastas de trilha.
const URL_OK = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/retratos\/trilha-(point|dod)\/[A-Za-z0-9._-]+$/;
export function urlDeTrilhaValida(url) {
  return typeof url === "string" && URL_OK.test(url);
}

// Confere um arquivo escolhido: { ok, tipo, erro }.
export function conferirArquivo(arquivo) {
  const nome = String(arquivo?.name || "");
  const ext = (nome.split(".").pop() || "").toLowerCase();
  const tipo = TIPOS_ACEITOS.includes(arquivo?.type) ? arquivo.type : EXTENSOES[ext];
  if (!tipo) return { ok: false, erro: `"${nome}" não é MP3, OGG ou M4A.` };
  if (!(arquivo.size > 0)) return { ok: false, erro: `"${nome}" está vazio.` };
  if (arquivo.size > LIMITE_BYTES) return { ok: false, erro: `"${nome}" passa de 15 MB (${formatarTamanho(arquivo.size)}).` };
  return { ok: true, tipo };
}

export function nomeDaFaixa(nomeArquivo) {
  return String(nomeArquivo || "Faixa").replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Faixa";
}

export function caminhoDoArquivo(site, nomeArquivo, agora = Date.now()) {
  const ext = ((String(nomeArquivo).split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3").slice(0, 5);
  const base = String(nomeArquivo).replace(/\.[^.]+$/, "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0, 40) || "faixa";
  return `${pastaDoSite(site)}/${agora.toString(36)}-${base}.${ext}`;
}

export function formatarTamanho(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024 * 1024) return `${Math.max(0, Math.round(b / 1024))} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
  return `${(b / 1024 / 1024 / 1024).toFixed(2).replace(".", ",")} GB`;
}

export function formatarTempo(s) {
  const t = Math.max(0, Math.floor(Number(s) || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

export function normalizarFaixas(bruto) {
  if (!Array.isArray(bruto)) return [];
  return bruto
    .filter((f) => f && urlDeTrilhaValida(f.url))
    .slice(0, 200)
    .map((f, i) => ({
      id: String(f.id || `f-${i}`).slice(0, 40),
      nome: String(f.nome || "Faixa").slice(0, 80),
      url: f.url,
      ...(f.path ? { path: String(f.path).slice(0, 120) } : {}),
      ...(Number(f.tamanho) > 0 ? { tamanho: Number(f.tamanho) } : {}),
      ...(Number(f.duracao) > 0 && Number(f.duracao) < 36000 ? { duracao: Math.round(Number(f.duracao)) } : {}),
    }));
}

// Próxima faixa (ou null para parar), conforme o modo de repetir.
export function proximaFaixa(indice, total, repetir, direcao = 1) {
  if (total <= 0) return null;
  if (repetir === "faixa" && direcao === 0) return indice;
  const n = indice + (direcao || 1);
  if (n >= 0 && n < total) return n;
  if (repetir === "playlist" || repetir === "faixa") return (n + total) % total;
  return null;
}

// O que o <audio> de quem segue o GM deve fazer agora.
// estado: { ativo, faixas, indice, posicao, tocando, t }
// snap: { faixaId, tempo, tocando } ou null (nada carregado)
export function decidirAudio(estado, snap, agora) {
  const velho = estado?.ativo && estado.tocando && agora - estado.t > VELHO_MS;
  if (!estado?.ativo || velho || !estado.faixas?.length) return snap?.tocando ? { tipo: "pausar" } : { tipo: "nada" };
  const faixa = estado.faixas[Math.min(estado.indice, estado.faixas.length - 1)];
  const alvo = estado.tocando ? estado.posicao + Math.max(0, agora - estado.t) / 1000 : estado.posicao;
  if (!snap || snap.faixaId !== faixa.id) return { tipo: "carregar", faixa, posicao: alvo, tocar: estado.tocando };
  if (Math.abs((snap.tempo || 0) - alvo) > TOLERANCIA_S) return { tipo: "buscar", posicao: alvo, tocar: estado.tocando };
  if (estado.tocando && !snap.tocando) return { tipo: "tocar" };
  if (!estado.tocando && snap.tocando) return { tipo: "pausar" };
  return { tipo: "nada" };
}

// Modo aleatório (09/12): sorteia uma faixa ainda não tocada nesta volta.
// Quando todas já tocaram, recomeça a volta (ou para, com repetir "nao").
export function proximaAleatoria(indice, total, tocadas = [], repetir = "playlist", rnd = Math.random) {
  if (total <= 0) return null;
  if (total === 1) return repetir === "nao" ? null : 0;
  const todas = [...Array(total).keys()].filter((i) => i !== indice);
  let livres = todas.filter((i) => !tocadas.includes(i));
  if (!livres.length) {
    if (repetir === "nao") return null;
    livres = todas;
  }
  return livres[Math.min(livres.length - 1, Math.floor(rnd() * livres.length))];
}

// Duração (09/12): soma das faixas que já têm a duração medida.
export function duracaoTotal(faixas) {
  const lista = faixas || [];
  const medidas = lista.filter((f) => Number(f.duracao) > 0);
  return { segundos: medidas.reduce((t, f) => t + Number(f.duracao), 0), faltam: lista.length - medidas.length };
}
export function formatarTotal(s) {
  const t = Math.max(0, Math.round(Number(s) || 0));
  if (t < 3600) return formatarTempo(t);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h} h ${String(m).padStart(2, "0")} min`;
}
