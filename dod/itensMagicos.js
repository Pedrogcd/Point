// 15/12/2026 (Pedro): itens mágicos que mudam números da ficha do DoD.
// Cada item (f.itensMagicos) tem nome, descrição, "equipado" e efeitos; os
// efeitos só valem com o item equipado e entram no mesmo caminho das
// habilidades (dod/efeitos.js:efeitosDaFicha), então somam nas Proteções,
// redução, deslocamento, PV, acerto, dano e iniciativa. Atributos somam em
// skyfall.js:valorDoAtributo.

export const ATRIBUTOS_DO_ITEM = [["for", "FOR"], ["des", "DES"], ["con", "CON"], ["int", "INT"], ["sab", "SAB"], ["car", "CAR"]];

// Campos numéricos do editor: [chave, rótulo, sufixo].
export const CAMPOS_DO_ITEM = [
  ["protFisicas", "Proteções físicas (FOR, DES, CON)"],
  ["protMentais", "Proteções mentais (INT, SAB, CAR)"],
  ["reducao", "Redução de dano"],
  ["desloc", "Deslocamento", "m"],
  ["pv", "PV máximo"],
  ["acerto", "Acerto dos ataques"],
  ["iniciativa", "Iniciativa"],
];

const num = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };

export function novoItemMagico(id) {
  return { id, nome: "", descricao: "", equipado: true, efeitos: {} };
}

export function itensMagicosDaFicha(f) {
  return (Array.isArray(f?.itensMagicos) ? f.itensMagicos : []).filter((x) => x && x.id);
}
export const itensMagicosEquipados = (f) => itensMagicosDaFicha(f).filter((x) => x.equipado !== false);

// Efeitos no formato de dod/efeitos.js (sempre ativos, sem botão).
export function efeitosDosItens(f) {
  return itensMagicosEquipados(f).map((x) => {
    const e = x.efeitos || {};
    const out = { id: `item:${x.id}`, nome: x.nome || "Item mágico", item: true, rotulo: "item mágico" };
    for (const [k] of CAMPOS_DO_ITEM) if (num(e[k])) out[k] = num(e[k]);
    const prot = Object.fromEntries(ATRIBUTOS_DO_ITEM.map(([a]) => [a, num(e.prot?.[a])]).filter(([, v]) => v));
    if (Object.keys(prot).length) out.prot = prot;
    const dano = String(e.danoAtaque || "").trim();
    if (dano) out.danoAtaque = dano;
    return out;
  });
}

// Bônus de atributo dos itens equipados.
export function bonusDeAtributoDosItens(f, id) {
  return itensMagicosEquipados(f).reduce((a, x) => a + num(x.efeitos?.atributos?.[id]), 0);
}

// "+1 Proteções físicas · +1 FOR · +1d6 de dano"
// PV máximo dos itens: soma também sobre o PV máximo digitado à mão (Pedro, 16/12).
export function pvDosItens(f) {
  return itensMagicosEquipados(f).reduce((a, x) => a + num(x.efeitos?.pv), 0);
}
export function resumoDoItem(x) {
  const e = x?.efeitos || {};
  const s = (v) => (v > 0 ? `+${v}` : `${v}`);
  const partes = [];
  for (const [a, sig] of ATRIBUTOS_DO_ITEM) if (num(e.atributos?.[a])) partes.push(`${s(num(e.atributos[a]))} ${sig}`);
  for (const [k, rot, suf] of CAMPOS_DO_ITEM) if (num(e[k])) partes.push(`${s(num(e[k]))}${suf ? ` ${suf}` : ""} ${rot.replace(/ \(.*\)/, "")}`);
  for (const [a, sig] of ATRIBUTOS_DO_ITEM) if (num(e.prot?.[a])) partes.push(`${s(num(e.prot[a]))} Proteção de ${sig}`);
  if (String(e.danoAtaque || "").trim()) partes.push(`+${String(e.danoAtaque).trim()} de dano nos ataques`);
  return partes.join(" · ");
}
