// 11/12 (pedido do Pedro): enquadrar o retrato. Arrasta a imagem dentro do
// círculo e dá zoom; ao salvar, o recorte (512 px, quadrado) vira o retrato
// da ficha, e a imagem inteira fica guardada para reajustar depois. Como o
// recorte vira a própria imagem, ele vale em todo lugar (ficha, token, chat).
import React, { useEffect, useRef, useState } from "react";

import { LADO, SAIDA, limitar, escalaBase, recorte } from "./enquadro.js";

export default function AjustarRetrato({ fonte, cores, onSalvar, onCancelar }) {
  const C = cores;
  const [img, setImg] = useState(null);
  const [erro, setErro] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState([0, 0]);
  const [salvando, setSalvando] = useState(false);
  const arrasto = useRef(null);

  useEffect(() => {
    let url = "";
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => {
      setImg(i);
      const e = escalaBase(i.naturalWidth, i.naturalHeight);
      setPos([(LADO - i.naturalWidth * e) / 2, (LADO - i.naturalHeight * e) / 2]);
    };
    i.onerror = () => setErro("Não deu para abrir a imagem.");
    if (typeof fonte === "string") i.src = fonte; else { url = URL.createObjectURL(fonte); i.src = url; }
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [fonte]);

  const escala = img ? escalaBase(img.naturalWidth, img.naturalHeight) * zoom : 1;
  const mover = (nx, ny, z = zoom) => {
    if (!img) return;
    const e = escalaBase(img.naturalWidth, img.naturalHeight) * z;
    setPos(limitar(nx, ny, img.naturalWidth, img.naturalHeight, e));
  };
  // Zoom em torno do centro do círculo.
  const mudarZoom = (z) => {
    if (!img) return;
    const nz = Math.min(5, Math.max(1, z));
    const e0 = escala, e1 = escalaBase(img.naturalWidth, img.naturalHeight) * nz;
    const cx = (LADO / 2 - pos[0]) / e0, cy = (LADO / 2 - pos[1]) / e0;
    setZoom(nz);
    setPos(limitar(LADO / 2 - cx * e1, LADO / 2 - cy * e1, img.naturalWidth, img.naturalHeight, e1));
  };

  async function salvar() {
    if (!img) return;
    setSalvando(true); setErro("");
    try {
      const { sx, sy, lado } = recorte(pos[0], pos[1], escala);
      const c = document.createElement("canvas");
      c.width = SAIDA; c.height = SAIDA;
      c.getContext("2d").drawImage(img, sx, sy, lado, lado, 0, 0, SAIDA, SAIDA);
      const blob = await new Promise((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error("Não deu para gerar a imagem."))), "image/jpeg", 0.85));
      await onSalvar(blob);
    } catch (e) {
      setErro(/tainted|insecure|cross-origin/i.test(e?.message || "") ? "Esta imagem não pode ser recortada aqui: envie o arquivo de novo pelo retrato." : (e?.message || "Não deu para salvar."));
      setSalvando(false);
    }
  }

  const botao = (cheio) => ({ padding: "7px 14px", borderRadius: 8, cursor: "pointer", border: cheio ? "none" : `1px solid ${C.linha}`, background: cheio ? C.vela : "transparent", color: cheio ? C.noite : C.osso, fontWeight: cheio ? 700 : 400, fontSize: 13 });
  return (
    <div role="dialog" aria-modal="true" aria-label="Ajustar retrato" onClick={onCancelar}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#000000b3", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: C.painel || C.noite2, border: `1px solid ${C.linha}`, borderRadius: 14, padding: 18, width: "min(340px, 100%)", color: C.osso, display: "grid", gap: 12, justifyItems: "center" }}>
        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, letterSpacing: 1.5, color: C.vela, justifySelf: "start" }}>Ajustar retrato</div>
        <div data-enquadro
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); arrasto.current = { x: e.clientX, y: e.clientY, ox: pos[0], oy: pos[1] }; }}
          onPointerMove={(e) => { const a = arrasto.current; if (a) mover(a.ox + e.clientX - a.x, a.oy + e.clientY - a.y); }}
          onPointerUp={() => { arrasto.current = null; }}
          onPointerCancel={() => { arrasto.current = null; }}
          onWheel={(e) => mudarZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))}
          style={{ position: "relative", width: LADO, height: LADO, borderRadius: "50%", overflow: "hidden", border: `3px solid ${C.vela}`, cursor: img ? "grab" : "default", touchAction: "none", background: C.noite, userSelect: "none" }}>
          {img && <img src={img.src} alt="" draggable={false} style={{ position: "absolute", left: pos[0], top: pos[1], width: img.naturalWidth * escala, height: img.naturalHeight * escala, maxWidth: "none", pointerEvents: "none" }} />}
          {!img && !erro && <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: C.ossoSuave }}>Abrindo…</span>}
        </div>
        <div style={{ fontSize: 12, color: C.ossoSuave, textAlign: "center" }}>Arraste a imagem para escolher o que aparece; use o zoom (ou a rodinha do mouse).</div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", fontSize: 12, color: C.ossoSuave }}>Zoom
          <input type="range" aria-label="Zoom do retrato" min={1} max={5} step={0.01} value={zoom} onChange={(e) => mudarZoom(Number(e.target.value))} style={{ flex: 1 }} />
        </label>
        {erro && <div role="alert" style={{ color: C.vermelho, fontSize: 12.5, textAlign: "center" }}>{erro}</div>}
        <div style={{ display: "flex", gap: 8, justifySelf: "end" }}>
          <button type="button" onClick={onCancelar} style={botao(false)}>Cancelar</button>
          <button type="button" onClick={salvar} disabled={!img || salvando} style={botao(true)}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </div>
    </div>
  );
}
