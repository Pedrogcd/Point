// Tema do site do DoD (08/12): escuro (padrão) ou claro. Uma paleta só,
// compartilhada pelas telas do DoD: trocar o tema copia as cores do tema
// escolhido para `C` e o app redesenha. A escolha fica no navegador.
export const TEMAS = {
  escuro: {
    noite: "#15121C", noite2: "#1E1A28", painel: "#241F31", linha: "#3A3348", osso: "#ECE4D3", ossoSuave: "#B9AF9C",
    vela: "#D9A441", sangue: "#9E2F3C", espectro: "#7FB8AE", vermelho: "#E0707C", lavanda: "#A99BC9",
    cabecalho: "#0F0D15", realce: "#ffffff0d", heroi: "#3B2E52", veu: "#15121CCC",
  },
  claro: {
    noite: "#F1E9D8", noite2: "#E8DDC6", painel: "#FBF7EE", linha: "#D2C4A6", osso: "#2A2233", ossoSuave: "#665A4C",
    vela: "#9A6410", sangue: "#9E2F3C", espectro: "#2C7266", vermelho: "#B23A48", lavanda: "#6A5A98",
    cabecalho: "#E6DAC1", realce: "#0000000a", heroi: "#E2D3EE", veu: "#2A2233CC",
  },
  // 09/12: só para o PDF "versão clara" (papel, sem gastar tinta): fundo
  // branco, painéis brancos com borda cinza e texto quase preto.
  papel: {
    noite: "#FFFFFF", noite2: "#FFFFFF", painel: "#FFFFFF", linha: "#B8B8B8", osso: "#111111", ossoSuave: "#4A4A4A",
    vela: "#6E4A08", sangue: "#8A1F2C", espectro: "#1D5A50", vermelho: "#9B1C2C", lavanda: "#4B3D78",
    cabecalho: "#FFFFFF", realce: "#00000008", heroi: "#FFFFFF", veu: "#111111CC",
  },
};
export const TEMA_PADRAO = "escuro";
export const CHAVE_TEMA_DOD = "dod-tema";
export const C = { ...TEMAS[TEMA_PADRAO] };
// Tema forçado (09/12, PDF claro): enquanto houver, vale por cima do escolhido,
// mesmo que o app redesenhe e chame aplicarTema com o tema do site.
let temaForcado = null;
let temaEscolhido = TEMA_PADRAO;
export function aplicarTema(nome) {
  if (TEMAS[nome] && nome !== temaForcado) temaEscolhido = nome;
  Object.assign(C, TEMAS[temaForcado || nome] || TEMAS[TEMA_PADRAO]);
  return C;
}
export function forcarTema(nome) {
  temaForcado = TEMAS[nome] ? nome : null;
  Object.assign(C, TEMAS[temaForcado || temaEscolhido] || TEMAS[TEMA_PADRAO]);
  return C;
}
export function lerTemaDod() {
  try { const t = localStorage.getItem(CHAVE_TEMA_DOD); return TEMAS[t] ? t : TEMA_PADRAO; } catch (e) { return TEMA_PADRAO; }
}
export function salvarTemaDod(nome) { try { localStorage.setItem(CHAVE_TEMA_DOD, nome); } catch (e) { /* ok */ } }
