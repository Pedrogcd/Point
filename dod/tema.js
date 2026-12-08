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
};
export const TEMA_PADRAO = "escuro";
export const CHAVE_TEMA_DOD = "dod-tema";
export const C = { ...TEMAS[TEMA_PADRAO] };
export function aplicarTema(nome) { Object.assign(C, TEMAS[nome] || TEMAS[TEMA_PADRAO]); return C; }
export function lerTemaDod() {
  try { const t = localStorage.getItem(CHAVE_TEMA_DOD); return TEMAS[t] ? t : TEMA_PADRAO; } catch (e) { return TEMA_PADRAO; }
}
export function salvarTemaDod(nome) { try { localStorage.setItem(CHAVE_TEMA_DOD, nome); } catch (e) { /* ok */ } }
