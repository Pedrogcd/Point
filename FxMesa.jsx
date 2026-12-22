// 22/12: camada de efeitos animados da Mesa (fxMesa.js calcula; aqui só
// desenha). Tem o próprio relógio: a cada quadro só esta camada redesenha,
// não a Mesa inteira.
import React, { useEffect, useState } from "react";
import { ELEMENTOS_FX, desenhosDoEfeito } from "./fxMesa.js";

const CORES_SUAVES = [...new Set(ELEMENTOS_FX.flatMap((e) => e.cores))];

function useRelogio(ativo) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ativo) return undefined;
    let quieto = false;
    try { quieto = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches; } catch (e) { /* ignora */ }
    let id = 0;
    let ultimo = 0;
    const passo = (t) => {
      // ~30 quadros por segundo bastam; com "reduzir movimento", ~4.
      if (t - ultimo >= (quieto ? 250 : 33)) { ultimo = t; setAgora(Date.now()); }
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [ativo]);
  return agora;
}

function Desenho({ d }) {
  if (d.k === "brilho") return <circle cx={d.x} cy={d.y} r={d.r} fill={`url(#fx-brilho-${d.cor.slice(1)})`} opacity={d.o} />;
  if (d.k === "c" && d.suave) return <circle cx={d.x} cy={d.y} r={d.r} fill={`url(#fx-suave-${d.cor.slice(1)})`} opacity={d.o} />;
  if (d.k === "c") {
    return (
      <circle cx={d.x} cy={d.y} r={d.r} fill={d.miolo || d.cor} opacity={d.o}
        stroke={d.borda || "none"} strokeWidth={d.borda ? d.w : 0} strokeDasharray={d.tracejado ? `${d.w * 6} ${d.w * 4}` : undefined} />
    );
  }
  const transform = d.x || d.y || d.giro ? `translate(${d.x} ${d.y}) rotate(${d.giro || 0})` : undefined;
  if (d.k === "l") return <path d={d.d} transform={transform} fill="none" stroke={d.cor} strokeWidth={d.w} strokeLinecap="round" strokeLinejoin="round" opacity={d.o} />;
  return <path d={d.d} transform={transform} fill={d.cor} stroke={d.borda || "none"} strokeWidth={d.borda ? 0.8 : 0} opacity={d.o} />;
}

export default function CamadaDeEfeitos({ efeitos, g = 70, apagavel = false, onApagar = null }) {
  const agora = useRelogio(efeitos.length > 0);
  if (!efeitos.length) return null;
  return (
    <g data-fx-camada={efeitos.length}>
      <defs>
        {ELEMENTOS_FX.filter((e) => e.brilho).map((e) => (
          <radialGradient key={e.id} id={`fx-brilho-${e.brilho.slice(1)}`}>
            <stop offset="0%" stopColor={e.brilho} stopOpacity={0.85} />
            <stop offset="45%" stopColor={e.brilho} stopOpacity={0.35} />
            <stop offset="100%" stopColor={e.brilho} stopOpacity={0} />
          </radialGradient>
        ))}
        {CORES_SUAVES.map((c) => (
          <radialGradient key={c} id={`fx-suave-${c.slice(1)}`}>
            <stop offset="0%" stopColor={c} stopOpacity={1} />
            <stop offset="55%" stopColor={c} stopOpacity={0.55} />
            <stop offset="100%" stopColor={c} stopOpacity={0} />
          </radialGradient>
        ))}
      </defs>
      {efeitos.map((ef) => (
        <g key={ef.id} data-fx={`${ef.forma}:${ef.elemento}`} pointerEvents="none">
          {desenhosDoEfeito(ef, agora, g).map((d, i) => <Desenho key={i} d={d} />)}
          {apagavel && ef.forma === "area" && (
            <circle cx={ef.x} cy={ef.y} r={ef.r} fill="transparent" pointerEvents="all" style={{ cursor: "pointer" }}
              data-fx-apagar={ef.id}
              onPointerDown={(ev) => { ev.stopPropagation(); onApagar?.(ef.id); }} />
          )}
        </g>
      ))}
    </g>
  );
}
