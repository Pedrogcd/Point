// Senha da área de GM (07/12, pedido do Pedro). A senha em si não fica no
// código: só o PBKDF2-SHA256 dela (sal fixo, 210 mil iterações), conferido
// no navegador com WebCrypto. Ao acertar, o navegador guarda o próprio hash
// como "liberado" e não pede de novo.
//
// Atenção: é uma trava de interface, não segurança de servidor. O site é
// público e o banco aceita escrita sem login; quem abre o código consegue
// contornar. Por isso os segredos de GM continuam fora do repositório (ver
// CLAUDE.md) — a senha só evita que jogadores entrem no modo GM por acaso.
import { chaveDosLores } from "./dod/lores.js";

export const CHAVE_GM_LIBERADO = "point-gm-liberado";
const SAL = "point-gm-v1";
const ITERACOES = 210000;
export const HASH_SENHA_GM = "3ed14a26dcde89a5648adb07e098f719b6118c5d40ed56d2875eea18082177c1";

function cripto() {
  return globalThis.crypto?.subtle || null;
}

export async function hashDaSenha(senha) {
  const subtle = cripto();
  if (!subtle) throw new Error("Este navegador não tem WebCrypto.");
  const enc = new TextEncoder();
  const chave = await subtle.importKey("raw", enc.encode(String(senha ?? "")), "PBKDF2", false, ["deriveBits"]);
  const bits = await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SAL), iterations: ITERACOES }, chave, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function senhaGmConfere(senha) {
  try { return (await hashDaSenha(senha)) === HASH_SENHA_GM; } catch (e) { return false; }
}

// 10/12: GM liberado = hash da senha + chave dos lores guardados. Navegador
// liberado antes da aba Lores (sem a chave) pede a senha uma vez ao entrar
// como GM, e daí a aba Lores abre sozinha (nunca pede senha dentro dela).
export const CHAVE_DOS_LORES = "dod-lores-chave";
export function gmLiberadoNoNavegador(storage = globalThis.localStorage) {
  try { return storage?.getItem(CHAVE_GM_LIBERADO) === HASH_SENHA_GM && !!storage?.getItem(CHAVE_DOS_LORES); } catch (e) { return false; }
}
export function liberarGmNoNavegador(storage = globalThis.localStorage) {
  try { storage?.setItem(CHAVE_GM_LIBERADO, HASH_SENHA_GM); } catch (e) { /* sem storage: vale só nesta aba */ }
}
export function bloquearGmNoNavegador(storage = globalThis.localStorage) {
  try { storage?.removeItem(CHAVE_GM_LIBERADO); storage?.removeItem(CHAVE_DOS_LORES); } catch (e) { /* idem */ }
}

// 10/12: ao entrar como GM com a senha, o navegador também guarda a "chave
// dos lores" (derivada da senha, ver dod/lores.js), e a aba Lores abre sem
// pedir senha de novo. Trancar o GM apaga as duas.
export async function liberarGmComSenha(senha, storage = globalThis.localStorage) {
  liberarGmNoNavegador(storage);
  try {
    storage?.setItem(CHAVE_DOS_LORES, await chaveDosLores(senha));
  } catch (e) { /* sem WebCrypto/storage: a aba Lores pede a senha */ }
}
