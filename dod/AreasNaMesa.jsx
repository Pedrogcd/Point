import React from "react";
import { Triangle } from "lucide-react";
import { C } from "./tema.js";
import { areasNoTexto, pedirAreaNaMesa } from "../areaNaMesa.js";

const fM = "'IBM Plex Mono', monospace";

// 22/12 (Pedro): texto com área (cone, esfera, linha, cubo) ganha, do lado,
// o botão que cria essa área na Mesa no tamanho certo.
export default function AreasNaMesa({ texto, nome, elemento = null, acao = null }) {
  const areas = areasNoTexto(texto);
  if (!areas.length) return null;
  return areas.map((a) => (
    <button key={`${a.forma}-${a.metros}`} type="button" data-area-na-mesa={a.rotulo} title={`Criar ${a.rotulo.toLowerCase()} na Mesa (clique na origem e aponte)`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); pedirAreaNaMesa(a, nome, elemento, acao); }}
      style={{ display: "inline-flex", alignItems: "center", gap: 3, marginLeft: 6, padding: "0 6px", verticalAlign: "1px", borderRadius: 4, cursor: "pointer", border: `1px solid ${C.vela}`, background: "transparent", color: C.vela, fontFamily: fM, fontSize: 10.5, lineHeight: "16px", whiteSpace: "nowrap" }}>
      <Triangle size={10} /> {areas.length > 1 ? a.rotulo : "Criar na Mesa"}
    </button>
  ));
}

