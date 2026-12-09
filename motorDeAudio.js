// Motor de áudio da trilha com arquivos (08/12). Um <audio> por aba,
// passando por um GainNode (Web Audio) para o volume funcionar também no
// iPhone, onde audio.volume é ignorado. Os arquivos ficam guardados no
// aparelho (Cache Storage): cada música é baixada uma vez só.
const CACHE = "point-trilhas-v1";
export const FADE_MS = 900; // descer o volume ao pausar/parar
export const SUAVE_MS = 500; // subir o volume ao começar uma faixa

function temCache() {
  try { return typeof caches !== "undefined" && window.isSecureContext; } catch (e) { return false; }
}

// Silêncio curto (WAV) para "destravar" o <audio> dentro do toque.
function silencioWav() {
  const n = 400;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); txt(8, "WAVE"); txt(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  txt(36, "data"); v.setUint32(40, n * 2, true);
  let bin = "";
  new Uint8Array(buf).forEach((b) => { bin += String.fromCharCode(b); });
  return `data:audio/wav;base64,${btoa(bin)}`;
}

export async function estaNoAparelho(url) {
  if (!temCache()) return false;
  try { return Boolean(await (await caches.open(CACHE)).match(url)); } catch (e) { return false; }
}

// Garante a música no aparelho (baixa uma vez). Devolve o Response guardado.
const baixando = new Map();
export async function guardarNoAparelho(url) {
  if (!temCache()) return null;
  const cache = await caches.open(CACHE);
  const ja = await cache.match(url);
  if (ja) return ja;
  if (!baixando.has(url)) {
    baixando.set(url, (async () => {
      const r = await fetch(url, { mode: "cors" });
      if (!r.ok) throw new Error(`Download falhou (${r.status})`);
      await cache.put(url, r.clone());
      return r;
    })().finally(() => baixando.delete(url)));
  }
  await baixando.get(url);
  return cache.match(url);
}

export async function apagarDoAparelho(url) {
  if (!temCache()) return;
  try { await (await caches.open(CACHE)).delete(url); } catch (e) { /* ok */ }
}

// URL que o <audio> toca: do aparelho (blob:) quando dá; senão a direta.
export async function urlTocavel(url) {
  try {
    const r = await guardarNoAparelho(url);
    if (r) return { src: URL.createObjectURL(await r.blob()), local: true };
  } catch (e) { /* sem cache ou sem rede: tenta direto */ }
  return { src: url, local: false };
}

// iPhone/iPad: o som que passa pelo Web Audio obedece à chave de
// silencioso (e o AudioContext costuma ficar suspenso). Lá o <audio> toca
// direto, e o volume fica nos botões do aparelho.
export function ehIOS() {
  try {
    const ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  } catch (e) { return false; }
}

export class MotorDeAudio {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = "auto";
    this.audio.crossOrigin = "anonymous";
    this.audio.setAttribute("playsinline", "");
    this.ctx = null;
    this.ganho = null;
    this.vol = { gm: 1, meu: 1, fade: 1 };
    this.fadeTok = 0;
    this.rampaId = null;
    this.faixaId = null;
    this.carregando = false;
    this.blobAtual = null;
    this.token = 0;
    this.destravado = false;
  }

  // Chamar DENTRO do toque/clique: libera o som.
  destravar() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* ok */ }
    // Fora do iPhone, o volume passa por um GainNode, mas só depois que o
    // navegador confirma que o áudio está rodando (senão ficaria mudo).
    if (!ehIOS()) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC && !this.ctx) this.ctx = new AC();
        const ctx = this.ctx;
        const ligar = () => {
          if (this.ganho || !ctx || ctx.state !== "running") return;
          const fonte = ctx.createMediaElementSource(this.audio);
          this.ganho = ctx.createGain();
          fonte.connect(this.ganho).connect(ctx.destination);
          this.aplicarVolume();
        };
        const r = ctx?.resume?.();
        if (r?.then) r.then(ligar).catch(() => {}); else ligar();
      } catch (e) { /* sem Web Audio: o <audio> toca direto */ }
    }
    if (!this.destravado && !this.faixaId) {
      try {
        this.audio.src = silencioWav();
        const p = this.audio.play();
        p?.catch?.(() => {});
      } catch (e) { /* ok */ }
    }
    this.destravado = true;
  }

  aplicarVolume() {
    const v = Math.max(0, Math.min(1, this.vol.gm * this.vol.meu * this.vol.fade));
    if (this.ganho) { this.ganho.gain.value = v; this.audio.volume = 1; } else this.audio.volume = v;
  }
  setVolume(parcial) { this.vol = { ...this.vol, ...parcial }; this.aplicarVolume(); }

  // Carrega a faixa e vai para a posição (número ou função chamada depois
  // do download, para quem entra no meio não ficar atrasado).
  async carregar(faixa, posicao = 0, tocar = true) {
    const meu = ++this.token;
    this.faixaId = faixa.id;
    this.carregando = true;
    try {
      const { src, local } = await urlTocavel(faixa.url);
      if (meu !== this.token) { if (local) URL.revokeObjectURL(src); return false; }
      if (this.blobAtual) URL.revokeObjectURL(this.blobAtual);
      this.blobAtual = local ? src : null;
      this.audio.src = src;
      await new Promise((resolve) => {
        if (this.audio.readyState >= 1) return resolve();
        const pronto = () => { this.audio.removeEventListener("loadedmetadata", pronto); this.audio.removeEventListener("error", pronto); resolve(); };
        this.audio.addEventListener("loadedmetadata", pronto);
        this.audio.addEventListener("error", pronto);
      });
      if (meu !== this.token) return false;
      const alvo = typeof posicao === "function" ? posicao() : posicao;
      const dur = this.audio.duration;
      this.audio.currentTime = Number.isFinite(dur) && dur > 1 ? Math.min(Math.max(0, alvo), dur - 0.3) : Math.max(0, alvo);
      if (tocar) await this.tocar(SUAVE_MS); else this.audio.pause();
      return true;
    } finally {
      if (meu === this.token) this.carregando = false;
    }
  }

  // Volume ajustável pelo app? (no iPhone, só pelos botões do aparelho)
  volumeAjustavel() { return !ehIOS(); }
  // Tocando "de mentira": o <audio> anda mas o áudio do app está suspenso.
  semSom() { return Boolean(this.ganho && this.ctx && this.ctx.state !== "running"); }

  // Fade (09/12): o volume sobe ou desce aos poucos em vez de cortar. No
  // iPhone o volume é do aparelho, então lá só espera e corta.
  // Interrompe a rampa em curso; a promessa dela se resolve (quem espera
  // confere o fadeTok para saber se ainda vale).
  pararRampa() {
    clearInterval(this.rampaId);
    const fim = this.rampaFim;
    this.rampaFim = null;
    if (fim) fim();
  }
  rampa(alvo, ms) {
    this.pararRampa();
    const ini = this.vol.fade;
    const t0 = Date.now();
    return new Promise((resolve) => {
      if (!(ms > 0)) { this.setVolume({ fade: alvo }); resolve(); return; }
      this.rampaFim = resolve;
      this.rampaId = setInterval(() => {
        const k = Math.min(1, (Date.now() - t0) / ms);
        this.setVolume({ fade: ini + (alvo - ini) * k });
        if (k >= 1) { clearInterval(this.rampaId); this.rampaFim = null; resolve(); }
      }, 40);
    });
  }
  // Espera o fim de um pararSuave em curso (para a próxima música entrar
  // depois que a anterior desceu).
  async esperarSaida() { if (this.saida) await this.saida; }

  // Tocar; com `suave` (ms), começa baixo e sobe.
  async tocar(suave = 0) {
    this.fadeTok++;
    this.pararRampa();
    this.setVolume({ fade: suave > 0 ? 0 : 1 });
    this.ctx?.resume?.();
    try {
      await this.audio.play();
      if (suave > 0) this.rampa(1, suave);
      return true;
    } catch (e) { this.bloqueado = true; this.setVolume({ fade: 1 }); return false; }
  }
  pausar() { this.fadeTok++; this.pararRampa(); this.setVolume({ fade: 1 }); this.audio.pause(); }
  // Desce o volume e pausa (cancelado se alguém tocar ou trocar de faixa no meio).
  async pausarSuave(ms = FADE_MS) {
    if (!this.tocando()) { this.pausar(); return; }
    const tk = this.token;
    const ftk = ++this.fadeTok;
    await this.rampa(0, ms);
    if (ftk !== this.fadeTok) return;
    if (tk === this.token) this.audio.pause();
    this.setVolume({ fade: 1 });
  }
  buscar(s) { try { this.audio.currentTime = Math.max(0, s); } catch (e) { /* ok */ } }
  tempo() { return this.audio.currentTime || 0; }
  duracao() { const d = this.audio.duration; return Number.isFinite(d) ? d : 0; }
  tocando() { return !this.audio.paused && !this.audio.ended && this.faixaId != null; }
  on(evento, fn) { this.audio.addEventListener(evento, fn); return () => this.audio.removeEventListener(evento, fn); }
  parar() {
    this.token++;
    this.fadeTok++;
    this.pararRampa();
    this.setVolume({ fade: 1 });
    this.audio.pause();
    this.faixaId = null;
    this.carregando = false;
  }
  // Para com fade; se outra faixa começar no meio, ela vence.
  pararSuave(ms = FADE_MS) {
    const tk = ++this.token;
    this.faixaId = null;
    this.carregando = false;
    if (this.audio.paused) return;
    const ftk = ++this.fadeTok;
    const saida = this.rampa(0, ms).then(() => {
      if (this.saida === saida) this.saida = null;
      if (ftk !== this.fadeTok) return;
      if (tk === this.token) this.audio.pause();
      this.setVolume({ fade: 1 });
    });
    this.saida = saida;
  }
}
