// Aba "NPCs e imagens" (09/12, pedido do Pedro): só para o GM, a mesma no
// Point e no DoD (biblioteca.js). Imagens: histórico do "mostrar a todos" e
// envios daqui; NPCs avulsos que entram nas duas Mesas. Tudo aqui pode ser
// lido por jogadores no banco: nada de segredo de GM.
import React, { useMemo, useRef, useState } from "react";
import { Images, UserRoundPlus, Trash2, Pencil, Eye, Upload, Search, X as XIcon, Save, History, Copy, Folder, FolderPlus } from "lucide-react";
import {
  useBiblioteca, registrarImagem, renomearImagem, tirarImagem, podeApagarDoSite, npcsComImagem,
  salvarNpc, tirarNpc, pedirMostrarNaMesa, PREFIXO_NPC, LOCAL_PADRAO,
  criarPasta, renomearPasta, apagarPasta, moverParaPasta, naPasta, duplicarNpc, TIPO_ARRASTO_BIBLIOTECA,
} from "./biblioteca.js";
import { uploadImagemMesa, removerImagemMesa } from "./imageUpload.js";
import { CampoDeNome } from "./TrilhaArquivos.jsx";
import { TAMANHOS_DE_TOKEN } from "./mesa.js";

const ORIGEM_ROTULO = { colada: "Colada", enviada: "Enviada", mesa: "Da Mesa" };
const botao = (cor, cheio) => ({ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 8, border: cheio ? "none" : `1px solid ${cor.borda}`, background: cheio ? cor.destaque : "transparent", color: cheio ? cor.botaoTexto : cor.texto, cursor: "pointer", fontSize: 13, fontWeight: cheio ? 700 : 500 });
const icone = (cor) => ({ background: "none", border: "none", cursor: "pointer", padding: 4, color: cor.suave, display: "inline-flex", alignItems: "center" });
const NPC_VAZIO = { id: "", nome: "", img: null, papel: "", local: "", descricao: "", pasta: "", pvMax: 0, pvVisivel: false, tamanho: 1 };
// Arrastar um item para uma pasta (10/12).
const TIPO_ITEM = "text/x-point-item";
function arrastarItem(e, tipo, item, paraMesa) {
  e.dataTransfer.effectAllowed = "copyMove";
  e.dataTransfer.setData(TIPO_ITEM, JSON.stringify({ tipo, id: item.id }));
  // Para o tabuleiro da Mesa (aberta em outra janela, ou o painel dela).
  if (paraMesa?.url) e.dataTransfer.setData(TIPO_ARRASTO_BIBLIOTECA, JSON.stringify(paraMesa));
}

// Barra de pastas: Todas, Sem pasta, cada pasta (solte itens nela), nova.
function BarraDePastas({ dados, pasta, setPasta, mudar, cor }) {
  const [nova, setNova] = useState(false);
  const [renomeando, setRenomeando] = useState(false);
  const [sobre, setSobre] = useState(undefined);
  const conta = (p) => naPasta(dados.imagens, p).length + naPasta(dados.npcs, p).length;
  const chip = (valor, rotulo, extra = {}) => {
    const ativo = pasta === valor;
    const soltavel = valor !== null;
    return (
      <button key={valor === null ? "__todas" : `p:${valor}`} type="button" onClick={() => setPasta(valor)} aria-pressed={ativo} data-pasta={valor === null ? "__todas" : valor}
        onDragOver={soltavel ? (e) => { if ([...e.dataTransfer.types].includes(TIPO_ITEM)) { e.preventDefault(); setSobre(valor); } } : undefined}
        onDragLeave={() => setSobre(undefined)}
        onDrop={soltavel ? (e) => { const t = e.dataTransfer.getData(TIPO_ITEM); setSobre(undefined); if (!t) return; e.preventDefault(); try { const { tipo, id } = JSON.parse(t); mudar((d) => moverParaPasta(d, tipo, id, valor)); } catch (er) { /* ok */ } } : undefined}
        style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 999, fontSize: 12.5, cursor: "pointer", color: cor.texto,
          border: `1px ${sobre === valor ? "dashed" : "solid"} ${ativo || sobre === valor ? cor.destaque : cor.borda}`, background: ativo ? `${cor.destaque}22` : "transparent", ...extra }}>
        {valor ? <Folder size={13} /> : null}{rotulo} <span style={{ color: cor.suave, fontSize: 11 }}>{conta(valor)}</span>
      </button>
    );
  };
  return (
    <div data-barra-pastas style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
      {chip(null, "Todas")}
      {chip("", "Sem pasta")}
      {(dados.pastas || []).map((p) => (renomeando && pasta === p ? (
        <span key={`r:${p}`} style={{ display: "inline-flex", width: 160 }}>
          <CampoDeNome valor={p} rotulo="Nome da pasta" cor={cor} max={40} onSalvar={(t) => { mudar((d) => renomearPasta(d, p, t)); setPasta(t.trim().slice(0, 40)); setRenomeando(false); }} onCancelar={() => setRenomeando(false)} />
        </span>
      ) : chip(p, p)))}
      {nova ? (
        <span style={{ display: "inline-flex", width: 160 }}>
          <CampoDeNome valor="" rotulo="Nome da nova pasta" cor={cor} max={40} onSalvar={(t) => { mudar((d) => criarPasta(d, t)); setPasta(t.trim().slice(0, 40)); setNova(false); }} onCancelar={() => setNova(false)} />
        </span>
      ) : (
        <button type="button" onClick={() => setNova(true)} style={{ ...botao(cor), padding: "5px 10px", fontSize: 12.5 }}><FolderPlus size={14} /> Nova pasta</button>
      )}
      {pasta && !renomeando && (
        <span style={{ display: "inline-flex", gap: 2 }}>
          <button type="button" onClick={() => setRenomeando(true)} title="Renomear pasta" aria-label={`Renomear a pasta ${pasta}`} style={icone(cor)}><Pencil size={14} /></button>
          <button type="button" onClick={() => { if (window.confirm(`Apagar a pasta "${pasta}"? O que está nela fica "sem pasta" (nada é apagado).`)) { mudar((d) => apagarPasta(d, pasta)); setPasta(null); } }} title="Apagar pasta" aria-label={`Apagar a pasta ${pasta}`} style={icone(cor)}><Trash2 size={14} /></button>
        </span>
      )}
    </div>
  );
}

function SeletorDePasta({ valor, pastas, onMudar, cor, rotulo }) {
  return (
    <select value={valor || ""} onChange={(e) => onMudar(e.target.value)} aria-label={rotulo} title={rotulo}
      style={{ minWidth: 0, maxWidth: "100%", padding: "3px 4px", borderRadius: 6, border: `1px solid ${cor.borda}`, background: cor.campo, color: cor.texto, fontSize: 11.5 }}>
      <option value="">Sem pasta</option>
      {pastas.map((p) => <option key={p} value={p}>{p}</option>)}
    </select>
  );
}

export default function GestaoDeBiblioteca({ cor }) {
  const { dados, mudar } = useBiblioteca();
  const [filtro, setFiltro] = useState("todas");
  const [busca, setBusca] = useState("");
  const [renomeando, setRenomeando] = useState(null);
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const [npc, setNpc] = useState(null); // NPC em edição (novo ou existente)
  const [escolhendoRetrato, setEscolhendoRetrato] = useState(false);
  const [pasta, setPasta] = useState(null); // null = todas; "" = sem pasta
  const pastaNova = pasta || ""; // itens novos entram na pasta aberta
  const arquivoRef = useRef(null);
  const retratoRef = useRef(null);

  const cartao = { background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 12, padding: 14, boxSizing: "border-box", minWidth: 0 };
  const titulo = { margin: "0 0 8px", fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.2, color: cor.destaque, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 6 };
  const campo = { width: "100%", boxSizing: "border-box", padding: "7px 9px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: cor.campo, color: cor.texto, fontSize: 13.5, fontFamily: "inherit" };

  const q = busca.trim().toLowerCase();
  const imagens = useMemo(() => naPasta(dados.imagens, pasta)
    .filter((i) => (filtro === "coladas" ? podeApagarDoSite(i) : filtro === "mesa" ? i.origem === "mesa" : true))
    .filter((i) => !q || (i.nome || "").toLowerCase().includes(q)), [dados.imagens, filtro, q, pasta]);
  const npcs = useMemo(() => naPasta(dados.npcs, pasta).filter((n) => !q || `${n.nome} ${n.papel} ${n.local}`.toLowerCase().includes(q)).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), [dados.npcs, q, pasta]);

  async function enviar(arquivos, { paraRetrato = false } = {}) {
    const lista = [...(arquivos || [])].filter((a) => /^image\//.test(a.type));
    if (!lista.length) { setErro("Escolha um arquivo de imagem."); return null; }
    setErro("");
    let ultima = null;
    for (const a of lista) {
      setEnviando((n) => n + 1);
      try {
        const { url } = await uploadImagemMesa(a);
        const nome = a.name.replace(/\.[^.]+$/, "").slice(0, 80);
        mudar((d) => { const r = registrarImagem(d, { url, nome, origem: "enviada", pasta: pastaNova }, { mostrada: false }); return pastaNova ? moverParaPasta(r, "imagem", r.imagens.find((i) => i.url === url)?.id, pastaNova) : r; });
        ultima = { url, nome };
      } catch (e) {
        setErro(`Não deu pra enviar "${a.name}".`);
      } finally {
        setEnviando((n) => n - 1);
      }
      if (paraRetrato) break;
    }
    return ultima;
  }

  async function apagar(img) {
    const donos = npcsComImagem(dados, img.url);
    if (podeApagarDoSite(img)) {
      if (donos.length) { window.alert(`Esta imagem é o retrato de ${donos.map((n) => n.nome).join(", ")}. Troque o retrato antes de apagar.`); return; }
      if (!window.confirm(`Apagar "${img.nome || "imagem"}" do site? Se ela estiver no tabuleiro de alguma Mesa, some de lá também. Não dá para desfazer.`)) return;
      try { await removerImagemMesa(img.url); } catch (e) { setErro("Não deu pra apagar a imagem do site."); return; }
    }
    mudar((d) => tirarImagem(d, img.id));
  }

  function salvar() {
    if (!npc?.nome?.trim()) { setErro("Dê um nome ao NPC."); return; }
    const id = npc.id || `npc-${Date.now().toString(36)}`;
    mudar((d) => salvarNpc(d, { ...npc, id }));
    setNpc(null);
    setErro("");
  }

  const soltar = {
    onDragOver: (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); setArrastando(true); } },
    onDragLeave: () => setArrastando(false),
    onDrop: (e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); setArrastando(false); enviar(e.dataTransfer.files); } },
  };

  return (
    <div data-gestao-biblioteca style={{ color: cor.texto, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontFamily: "'Cinzel', serif", fontSize: 22, color: cor.texto, display: "flex", alignItems: "center", gap: 8 }}><Images size={22} /> NPCs e imagens</h2>
        <span style={{ fontSize: 12.5, color: cor.suave }}>A mesma no Point e no DoD · {dados.npcs.length} NPC{dados.npcs.length === 1 ? "" : "s"} · {dados.imagens.length} imagens</span>
        <div style={{ position: "relative", marginLeft: "auto", minWidth: 0, flex: "0 1 260px" }}>
          <Search size={14} style={{ position: "absolute", left: 9, top: 9, color: cor.suave }} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar NPC ou imagem" aria-label="Buscar NPC ou imagem" style={{ ...campo, paddingLeft: 28 }} />
        </div>
      </div>
      <div style={{ fontSize: 12, color: cor.suave, fontStyle: "italic" }}>
        Os jogadores conseguem ler o que fica guardado aqui (nome, papel, local e descrição). Não escreva segredos de mestre.
      </div>
      <BarraDePastas dados={dados} pasta={pasta} setPasta={setPasta} mudar={mudar} cor={cor} />
      {erro && <div role="alert" style={{ fontSize: 13, color: "#B4442F" }}>{erro}</div>}

      <div className="biblioteca-grade">
        {/* NPCs */}
        <section style={{ ...cartao, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8, alignContent: "start" }} aria-label="NPCs">
          <h3 style={titulo}><UserRoundPlus size={15} /> NPCs</h3>
          {!npc && <button type="button" onClick={() => setNpc({ ...NPC_VAZIO, pasta: pastaNova })} style={botao(cor, true)}><UserRoundPlus size={15} /> Novo NPC</button>}
          {npc && (
            <div data-form-npc style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8, padding: 10, borderRadius: 10, border: `1px solid ${cor.destaque}`, background: `${cor.destaque}11` }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <button type="button" onClick={() => setEscolhendoRetrato((v) => !v)} title="Escolher retrato" aria-label="Escolher retrato"
                  style={{ width: 72, height: 72, flex: "0 0 72px", borderRadius: 10, border: `1px dashed ${cor.borda}`, background: cor.campo, cursor: "pointer", padding: 0, overflow: "hidden", color: cor.suave, fontSize: 11 }}>
                  {npc.img ? <img src={npc.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : "Retrato"}
                </button>
                <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 6 }}>
                  <input value={npc.nome} onChange={(e) => setNpc({ ...npc, nome: e.target.value })} placeholder="Nome" aria-label="Nome do NPC" maxLength={80} style={campo} autoFocus />
                  <input value={npc.papel} onChange={(e) => setNpc({ ...npc, papel: e.target.value })} placeholder="Papel (ex.: taverneiro, capitã da guarda)" aria-label="Papel do NPC" maxLength={80} style={campo} />
                </div>
              </div>
              {escolhendoRetrato && (
                <div data-escolher-retrato style={{ display: "grid", gap: 6 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button type="button" onClick={() => retratoRef.current?.click()} style={botao(cor)}><Upload size={14} /> Enviar do computador</button>
                    {npc.img && <button type="button" onClick={() => setNpc({ ...npc, img: null })} style={botao(cor)}><XIcon size={14} /> Sem retrato</button>}
                  </div>
                  {dados.imagens.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(56px, 1fr))", gap: 5, maxHeight: 180, overflowY: "auto" }}>
                      {dados.imagens.map((i) => (
                        <button key={i.id} type="button" onClick={() => { setNpc({ ...npc, img: i.url }); setEscolhendoRetrato(false); }} title={i.nome || "Imagem"} aria-label={`Usar ${i.nome || "imagem"} como retrato`}
                          style={{ padding: 0, border: `2px solid ${npc.img === i.url ? cor.destaque : "transparent"}`, borderRadius: 7, overflow: "hidden", cursor: "pointer", background: "transparent" }}>
                          <img src={i.url} alt="" loading="lazy" style={{ width: "100%", height: 52, objectFit: "cover", display: "block" }} />
                        </button>
                      ))}
                    </div>
                  )}
                  <input ref={retratoRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files; const r = await enviar(f, { paraRetrato: true }); e.target.value = ""; if (r) { setNpc((n) => (n ? { ...n, img: r.url } : n)); setEscolhendoRetrato(false); } }} />
                </div>
              )}
              <input value={npc.local} onChange={(e) => setNpc({ ...npc, local: e.target.value })} placeholder={`Local (agrupa no "Falar como"; vazio: ${LOCAL_PADRAO})`} aria-label="Local do NPC" maxLength={80} style={campo} />
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: cor.suave }}>
                <Folder size={14} /> Pasta
                <SeletorDePasta valor={npc.pasta} pastas={dados.pastas || []} onMudar={(v) => setNpc({ ...npc, pasta: v })} cor={cor} rotulo="Pasta do NPC" />
              </label>
              {/* 10/12: valores do token (também mudam ao soltar o NPC na Mesa). */}
              <div data-token-do-npc style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 12.5, color: cor.suave }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  PV máx.
                  <input type="number" min={0} max={9999} value={npc.pvMax || ""} placeholder="sem PV" onChange={(e) => setNpc({ ...npc, pvMax: e.target.value })} aria-label="PV máximo do NPC"
                    style={{ ...campo, width: 80, padding: "5px 7px" }} />
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <input type="checkbox" checked={!!npc.pvVisivel} onChange={(e) => setNpc({ ...npc, pvVisivel: e.target.checked })} aria-label="Jogadores veem o PV" /> jogadores veem o PV
                </label>
                <select value={npc.tamanho || 1} onChange={(e) => setNpc({ ...npc, tamanho: Number(e.target.value) })} aria-label="Tamanho do token do NPC"
                  style={{ ...campo, width: "auto", padding: "5px 7px", fontSize: 12.5 }}>
                  {TAMANHOS_DE_TOKEN.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                </select>
              </div>
              <textarea value={npc.descricao} onChange={(e) => setNpc({ ...npc, descricao: e.target.value })} placeholder="Descrição pública (aparece no cartão quando você mostra o NPC)" aria-label="Descrição pública do NPC" maxLength={600} rows={3} style={{ ...campo, resize: "vertical" }} />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button type="button" onClick={salvar} style={botao(cor, true)}><Save size={14} /> Salvar</button>
                <button type="button" onClick={() => { setNpc(null); setEscolhendoRetrato(false); setErro(""); }} style={botao(cor)}>Cancelar</button>
              </div>
            </div>
          )}
          {npcs.length === 0 ? (
            <div style={{ fontSize: 12.5, color: cor.suave, fontStyle: "italic" }}>{q ? "Nenhum NPC com esse nome." : "Nenhum NPC ainda. Os que você criar aparecem no \"Falar como\" e viram token nas Mesas do Point e do DoD."}</div>
          ) : npcs.map((n) => (
            <div key={n.id} data-npc-biblioteca={n.id} draggable onDragStart={(e) => arrastarItem(e, "npc", n, n.img ? { url: n.img, nome: n.nome, npcId: `${PREFIXO_NPC}${n.id}` } : null)}
              title="Arraste para uma pasta ou para o tabuleiro da Mesa" style={{ cursor: "grab", display: "flex", alignItems: "center", gap: 10, padding: "6px 4px", borderTop: `1px solid ${cor.borda}66`, minWidth: 0 }}>
              <div style={{ width: 42, height: 42, flex: "0 0 42px", borderRadius: "50%", overflow: "hidden", background: cor.campo, border: `1px solid ${cor.borda}`, display: "flex", alignItems: "center", justifyContent: "center", color: cor.suave, fontFamily: "'Cinzel', serif" }}>
                {n.img ? <img src={n.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : n.nome.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.nome}</div>
                <div style={{ fontSize: 12, color: cor.suave, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{[n.papel, n.local || LOCAL_PADRAO, n.pvMax ? `PV ${n.pvMax}${n.pvVisivel ? " (visível)" : ""}` : "", pasta === null && n.pasta ? `📁 ${n.pasta}` : ""].filter(Boolean).join(" · ")}</div>
              </div>
              {n.img && <button type="button" onClick={() => pedirMostrarNaMesa({ url: n.img, nome: n.nome, npcId: `${PREFIXO_NPC}${n.id}` })} title="Mostrar para todos na Mesa" aria-label={`Mostrar ${n.nome} na Mesa`} style={icone(cor)}><Eye size={16} /></button>}
              <button type="button" onClick={() => mudar((d) => duplicarNpc(d, n.id).dados)} title="Duplicar (cria Nome 2, Nome 3…)" aria-label={`Duplicar ${n.nome}`} style={icone(cor)}><Copy size={15} /></button>
              <button type="button" onClick={() => { setNpc({ ...n }); setEscolhendoRetrato(false); }} title="Editar" aria-label={`Editar ${n.nome}`} style={icone(cor)}><Pencil size={15} /></button>
              <button type="button" onClick={() => { if (window.confirm(`Apagar o NPC "${n.nome}"? Tokens dele que estiverem na Mesa ficam só com a imagem.`)) mudar((d) => tirarNpc(d, n.id)); }} title="Apagar NPC" aria-label={`Apagar ${n.nome}`} style={icone(cor)}><Trash2 size={15} /></button>
            </div>
          ))}
        </section>

        {/* Imagens */}
        <section {...soltar} data-soltar-imagens style={{ ...cartao, outline: arrastando ? `2px dashed ${cor.destaque}` : "none", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8, alignContent: "start" }} aria-label="Imagens">
          <h3 style={titulo}><History size={15} /> Imagens</h3>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {[["todas", "Todas"], ["coladas", "Coladas e enviadas"], ["mesa", "Da Mesa"]].map(([id, r]) => (
              <button key={id} type="button" onClick={() => setFiltro(id)} aria-pressed={filtro === id}
                style={{ ...botao(cor), padding: "4px 10px", fontSize: 12, borderColor: filtro === id ? cor.destaque : cor.borda, background: filtro === id ? `${cor.destaque}22` : "transparent" }}>{r}</button>
            ))}
            <button type="button" onClick={() => arquivoRef.current?.click()} style={{ ...botao(cor, true), marginLeft: "auto" }} disabled={enviando > 0}>
              <Upload size={14} /> {enviando > 0 ? "Enviando…" : "Enviar imagens"}
            </button>
            <input ref={arquivoRef} type="file" accept="image/*" multiple hidden onChange={(e) => { enviar(e.target.files); e.target.value = ""; }} />
          </div>
          <div style={{ fontSize: 12, color: cor.suave }}>Arraste imagens do computador para cá; arraste um item até uma pasta para guardá-lo nela, ou até o tabuleiro da Mesa (com o site aberto em outra janela, ou pelo botão Imagens do chat da Mesa). O olho mostra a imagem para todos na Mesa; a lixeira das coladas e enviadas apaga o arquivo do site.</div>
          {imagens.length === 0 ? (
            <div style={{ fontSize: 12.5, color: cor.suave, fontStyle: "italic", padding: "18px 0", textAlign: "center" }}>
              {q || filtro !== "todas" ? "Nenhuma imagem neste filtro." : "Nada ainda. Ctrl + clique numa imagem da Mesa ou Ctrl + V com a Mesa aberta guarda aqui."}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
              {imagens.map((i) => {
                const donos = npcsComImagem(dados, i.url);
                return (
                  <div key={i.id} data-imagem-biblioteca={i.id} draggable onDragStart={(e) => arrastarItem(e, "imagem", i, { url: i.url, nome: i.nome, npcId: i.npcId })}
                    title="Arraste para uma pasta ou para o tabuleiro da Mesa" style={{ cursor: "grab", borderRadius: 10, overflow: "hidden", border: `1px solid ${cor.borda}`, background: cor.campo, minWidth: 0 }}>
                    <img src={i.url} alt={i.nome || "Imagem"} loading="lazy" draggable={false} style={{ width: "100%", height: 110, objectFit: "cover", display: "block" }} />
                    <div style={{ padding: "6px 8px", display: "grid", gap: 2 }}>
                      {renomeando === i.id ? (
                        <CampoDeNome valor={i.nome} rotulo="Nome da imagem" cor={cor} onSalvar={(t) => { mudar((d) => renomearImagem(d, i.id, t)); setRenomeando(null); }} onCancelar={() => setRenomeando(null)} />
                      ) : (
                        <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={i.nome}>{i.nome || <span style={{ color: cor.suave, fontWeight: 400 }}>Sem nome</span>}</div>
                      )}
                      <div style={{ fontSize: 11, color: cor.suave }}>
                        {ORIGEM_ROTULO[i.origem]}{i.vezes ? ` · mostrada ${i.vezes}×` : ""}{donos.length ? ` · retrato de ${donos.map((n) => n.nome).join(", ")}` : ""}
                      </div>
                      <SeletorDePasta valor={i.pasta} pastas={dados.pastas || []} onMudar={(v) => mudar((d) => moverParaPasta(d, "imagem", i.id, v))} cor={cor} rotulo={`Pasta de ${i.nome || "imagem"}`} />
                      <div style={{ display: "flex", gap: 2, marginTop: 2 }}>
                        <button type="button" onClick={() => pedirMostrarNaMesa(i)} title="Mostrar para todos na Mesa" aria-label={`Mostrar ${i.nome || "imagem"} na Mesa`} style={icone(cor)}><Eye size={15} /></button>
                        <button type="button" onClick={() => setNpc({ ...NPC_VAZIO, nome: i.nome, img: i.url, pasta: i.pasta || pastaNova })} title="Criar NPC com esta imagem" aria-label={`Criar NPC com ${i.nome || "imagem"}`} style={icone(cor)}><UserRoundPlus size={15} /></button>
                        <button type="button" onClick={() => setRenomeando(i.id)} title="Renomear" aria-label={`Renomear ${i.nome || "imagem"}`} style={icone(cor)}><Pencil size={14} /></button>
                        <button type="button" onClick={() => apagar(i)} title={podeApagarDoSite(i) ? "Apagar do site" : "Tirar do histórico"} aria-label={podeApagarDoSite(i) ? `Apagar ${i.nome || "imagem"} do site` : `Tirar ${i.nome || "imagem"} do histórico`} style={{ ...icone(cor), marginLeft: "auto" }}>
                          {podeApagarDoSite(i) ? <Trash2 size={15} /> : <XIcon size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
      <style>{".biblioteca-grade{display:grid;gap:14px;grid-template-columns:minmax(0,1fr);align-items:start}@media (min-width:900px){.biblioteca-grade{grid-template-columns:minmax(280px,1fr) minmax(0,2fr)}}"}</style>
    </div>
  );
}
