// Aba "Lores" do DoD (10/12, pedido do Pedro): só o mestre vê. Cada lore é
// um arquivo (.docx, .pdf, imagem) que o mestre sobe, com mapa, dono e quem
// já recebeu; ele baixa o arquivo como subiu e manda ao jogador por fora.
//
// Segredo de mestre: nada daqui vai no código do site. O banco só responde
// com a "chave dos lores", derivada da senha de GM (ver dod/lores.js).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Scroll, Download, Upload, Trash2, Pencil, Plus, RefreshCw, Copy, X as XIcon, FileText, Check, Settings2, Search, Eye } from "lucide-react";
import { CHAVE_DOS_LORES } from "../gmSenha.js";
import { CampoDeNome } from "../TrilhaArquivos.jsx";
import { sqlDeConfiguracao, jogadoresDasFichas, tituloDoArquivo, filtrarArquivos, donosDosArquivos, donoDe, agruparPorMapa, alternarRecebido, jaEntregue, nomeParaBaixar, TIPOS_ACEITOS, LIMITE_BYTES } from "./lores.js";
import { criarApiLores, AcessoNegado, arquivoParaBase64, baixarBase64, mimeDoArquivo } from "./loresApi.js";
import { gerarPrevia, temPrevia, blobDeBase64, renderizarDocx } from "./loresPrevia.js";

const CHAVE_GUARDADA = CHAVE_DOS_LORES; // gravada ao entrar no GM com a senha
const TIPO_LORE = "text/x-dod-lore";
const campo = (cor) => ({ padding: "5px 8px", borderRadius: 7, border: `1px solid ${cor.borda}`, background: cor.campo, color: cor.texto, fontSize: 13, minWidth: 0 });
const fonteTitulo = "'Cinzel', serif";
const botao = (cor, cheio) => ({ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 8, border: cheio ? "none" : `1px solid ${cor.borda}`, background: cheio ? cor.destaque : "transparent", color: cheio ? cor.botaoTexto : cor.texto, cursor: "pointer", fontSize: 13, fontWeight: cheio ? 700 : 500 });
const icone = (cor) => ({ background: "none", border: "none", cursor: "pointer", padding: 4, color: cor.suave, display: "inline-flex", alignItems: "center" });
const temArquivos = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
const tamanho = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function lerChave() { try { return localStorage.getItem(CHAVE_GUARDADA) || ""; } catch (e) { return ""; } }

export default function LoresDod({ cor, supabase, fichas = [] }) {
  const api = useMemo(() => criarApiLores(supabase), [supabase]);
  const [chave] = useState(lerChave);
  const [pedeConfig, setPedeConfig] = useState(false);
  // A chave só nasce de senha conferida no navegador, então ela não é
  // apagada por erro do banco: "acesso negado" só quer dizer que o banco
  // ainda não conhece a chave (falta o SQL de primeira vez).
  if (!chave) return <SemChave cor={cor} />;
  if (pedeConfig) return <Configurar api={api} cor={cor} chave={chave} onPronto={() => setPedeConfig(false)} />;
  return <PainelLores api={api} chave={chave} cor={cor} fichas={fichas} onTrancar={() => setPedeConfig(true)} />;
}

function Configurar({ api, cor, chave, onPronto }) {
  const [sql, setSql] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { sqlDeConfiguracao(chave).then(setSql); }, [chave]);
  const tentar = async () => {
    setMsg("Conferindo…");
    try { await api.estado(chave); onPronto(); } catch (e) { setMsg(e instanceof AcessoNegado ? "O banco ainda não reconhece a chave: rode o SQL acima e tente de novo." : e.message); }
  };
  return (
    <section style={{ maxWidth: 620, margin: "20px auto", background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 12, padding: "20px 22px", color: cor.texto }}>
      <h2 style={{ margin: "0 0 6px", fontFamily: fonteTitulo, fontSize: 18, letterSpacing: 1.5, display: "flex", alignItems: "center", gap: 8 }}><Scroll size={18} color={cor.destaque} /> Lores</h2>
      <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.5 }}><b>Primeira vez:</b> o banco ainda não conhece a sua senha. Cole este SQL no Supabase (SQL Editor → New query → Run) e depois clique em "Já colei". Ele guarda só um código tirado da senha, nunca a senha.</p>
      <pre data-sql-config style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", background: cor.campo, border: `1px solid ${cor.borda}`, borderRadius: 8, padding: 10, fontSize: 12, margin: "0 0 10px" }}>{sql}</pre>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" onClick={() => navigator.clipboard?.writeText(sql)} style={botao(cor)}><Copy size={14} /> Copiar SQL</button>
        <button type="button" onClick={tentar} style={botao(cor, true)}>Já colei, abrir</button>
      </div>
      {msg && <p role="alert" style={{ margin: "8px 0 0", fontSize: 13 }}>{msg}</p>}
    </section>
  );
}

// ---- sem chave: não pede senha aqui; quem libera é o botão GM ---------------
function SemChave({ cor }) {
  return (
    <section style={{ maxWidth: 620, margin: "20px auto", background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 12, padding: "20px 22px", color: cor.texto }}>
      <h2 style={{ margin: "0 0 6px", fontFamily: fonteTitulo, fontSize: 18, letterSpacing: 1.5, display: "flex", alignItems: "center", gap: 8 }}><Scroll size={18} color={cor.destaque} /> Lores</h2>
      <p style={{ margin: 0, color: cor.suave, fontSize: 13.5, lineHeight: 1.5 }}>Os lores abrem quando você entra como GM. Tranque o GM (cadeado) e entre de novo pelo botão GM.</p>
    </section>
  );
}

// ---- painel ------------------------------------------------------------------
function PainelLores({ api, chave, cor, fichas, onTrancar }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [filtro, setFiltro] = useState({ mapa: null, dono: null, situacao: "todos", busca: "" });
  const [cadastro, setCadastro] = useState(false);
  const [soltandoAqui, setSoltandoAqui] = useState(false);
  const inputArquivos = useRef(null);
  const trancar = useRef(onTrancar);
  trancar.current = onTrancar;

  const recarregar = useCallback(async () => {
    try { setDados(await api.estado(chave)); setErro(""); } catch (e) {
      if (e instanceof AcessoNegado) { trancar.current(); return; }
      setErro(e.message);
    }
  }, [api, chave]);
  useEffect(() => { recarregar(); }, [recarregar]);

  const mapas = useMemo(() => [...(dados?.mapas || [])].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)), [dados]);
  const jogadores = useMemo(() => [...(dados?.jogadores || [])].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || a.nome.localeCompare(b.nome)), [dados]);
  const arquivos = dados?.arquivos || [];
  const visiveis = filtrarArquivos(arquivos, filtro);
  const grupos = agruparPorMapa(visiveis, mapas).filter((g) => g.arquivos.length || (filtro.mapa === null && filtro.dono === null && filtro.situacao === "todos" && !filtro.busca) || filtro.mapa === g.mapa?.id);
  const sugeridos = jogadoresDasFichas(fichas, jogadores);
  const donos = donosDosArquivos(arquivos);

  // Lores sem prévia (subidos antes de existir): gera uma vez, um por vez, e salva.
  const [previas, setPrevias] = useState({});
  const tentadas = useRef(new Set());
  useEffect(() => {
    let vivo = true;
    (async () => {
      for (const a of arquivos) {
        if (!vivo) return;
        if (a.previa || tentadas.current.has(a.id) || !temPrevia(a.nome_arquivo, a.mime)) continue;
        tentadas.current.add(a.id);
        try {
          const r = await api.baixar(chave, a.id);
          if (!r) continue;
          const previa = await gerarPrevia(blobDeBase64(r.arquivo_b64, r.mime), r.nome_arquivo, r.mime);
          if (!previa) { if (vivo) setPrevias((p) => ({ ...p, [a.id]: false })); continue; }
          if (vivo) setPrevias((p) => ({ ...p, [a.id]: previa }));
          await api.salvarArquivo(chave, { id: a.id, previa });
        } catch (e) { if (vivo) setPrevias((p) => ({ ...p, [a.id]: false })); }
      }
    })();
    return () => { vivo = false; };
  }, [arquivos, api, chave]);
  const [vendo, setVendo] = useState(null);

  const fazer = async (msg, fn) => {
    setOcupado(msg); setAviso("");
    try { await fn(); } catch (e) { if (e instanceof AcessoNegado) { onTrancar(); return; } setAviso(e.message || "Algo deu errado."); }
    finally { setOcupado(""); }
  };
  // Novos lores entram no mapa/dono do filtro (se for um só) ou do lugar onde foram soltos.
  const subir = (lista, destino = {}) => fazer("Enviando…", async () => {
    const arqs = [...lista];
    let ok = 0; const grandes = [];
    for (const arq of arqs) {
      if (arq.size > LIMITE_BYTES) { grandes.push(arq.name); continue; }
      setOcupado(`Enviando ${arq.name} (${ok + 1}/${arqs.length})…`);
      const mapa = "mapa" in destino ? destino.mapa : filtro.mapa || null;
      const dono_nome = filtro.dono || "";
      const mime = mimeDoArquivo(arq);
      const previa = temPrevia(arq.name, mime) ? await gerarPrevia(arq, arq.name, mime) : null;
      await api.enviar(chave, { titulo: tituloDoArquivo(arq.name), nome_arquivo: arq.name, mime, mapa, dono_nome, ...(previa ? { previa } : {}) }, await arquivoParaBase64(arq));
      ok += 1;
    }
    await recarregar();
    setAviso(`${ok} lore(s) enviado(s).${grandes.length ? ` Grande(s) demais (máx. ${tamanho(LIMITE_BYTES)}): ${grandes.join(", ")}.` : ""}`);
  });
  const mudar = (a, patch) => fazer("Salvando…", async () => {
    setDados((d) => ({ ...d, arquivos: d.arquivos.map((x) => (x.id === a.id ? { ...x, ...patch } : x)) }));
    await api.salvarArquivo(chave, { id: a.id, ...patch });
    await recarregar();
  });
  const baixar = (a) => fazer(`Baixando ${a.titulo}…`, async () => {
    const r = await api.baixar(chave, a.id);
    if (!r) throw new Error("Arquivo não encontrado.");
    baixarBase64(r.arquivo_b64, r.mime, nomeParaBaixar(r));
  });
  const baixarVisiveis = () => fazer("Baixando…", async () => {
    for (const a of visiveis) {
      const r = await api.baixar(chave, a.id);
      if (r) baixarBase64(r.arquivo_b64, r.mime, nomeParaBaixar(r));
      await new Promise((ok) => setTimeout(ok, 350));
    }
  });
  const apagar = (a) => {
    if (window.confirm(`Apagar "${a.titulo}" da aba? (O seu arquivo original continua com você.)`)) fazer("Apagando…", async () => { await api.apagarArquivo(chave, a.id); await recarregar(); });
  };
  const salvarItem = (tipo, item) => fazer("Salvando…", async () => { await api.salvar(chave, tipo, item); await recarregar(); });
  const apagarItem = (tipo, item, texto) => { if (window.confirm(texto)) fazer("Apagando…", async () => { await api.apagar(chave, tipo, item.id); await recarregar(); }); };

  if (!dados) {
    return <p style={{ color: erro ? "#C0392B" : cor.suave, padding: 20 }}>{erro || "Abrindo os lores…"} {erro && <button type="button" onClick={recarregar} style={botao(cor)}>Tentar de novo</button>}</p>;
  }
  const filtrando = filtro.mapa !== null || filtro.dono !== null || filtro.situacao !== "todos" || filtro.busca;

  return (
    <section data-lores style={{ color: cor.texto }}
      onDragOver={(e) => { if (temArquivos(e)) { e.preventDefault(); setSoltandoAqui(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setSoltandoAqui(false); }}
      onDrop={(e) => { if (!temArquivos(e)) return; e.preventDefault(); setSoltandoAqui(false); subir(e.dataTransfer.files); }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: fonteTitulo, fontSize: 20, letterSpacing: 1.5, display: "flex", alignItems: "center", gap: 8 }}><Scroll size={19} color={cor.destaque} /> Lores</h2>
          <p style={{ margin: "4px 0 0", color: cor.suave, fontSize: 13 }}>Só você vê esta aba. Suba os lores, organize por mapa e dono, marque quem já recebeu e baixe para mandar.{api.local ? " (cópia local: sem banco neste site)" : ""}</p>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" onClick={() => setCadastro((v) => !v)} aria-expanded={cadastro} style={botao(cor)}><Settings2 size={14} /> Mapas e jogadores</button>
          <button type="button" onClick={recarregar} style={botao(cor)} title="Atualizar"><RefreshCw size={14} /></button>
        </div>
      </div>

      {cadastro && <Cadastro mapas={mapas} jogadores={jogadores} sugeridos={sugeridos} cor={cor} salvarItem={salvarItem} apagarItem={apagarItem} />}

      {/* subir */}
      <div data-zona-lores onClick={() => inputArquivos.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputArquivos.current?.click(); }}
        style={{ margin: "0 0 12px", padding: "14px 16px", borderRadius: 10, border: `2px dashed ${soltandoAqui ? cor.destaque : cor.borda}`, background: soltandoAqui ? `${cor.destaque}14` : "transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Upload size={18} color={cor.destaque} />
        <span style={{ fontSize: 13.5 }}><b>Solte aqui os lores</b> (.docx, .pdf, imagem; vários de uma vez) ou clique para escolher. Soltando em cima de um mapa, eles já entram nele.</span>
        <input ref={inputArquivos} type="file" multiple accept={TIPOS_ACEITOS} hidden onChange={(e) => { subir(e.target.files); e.target.value = ""; }} />
      </div>

      {/* filtros */}
      <div data-filtros-lores style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: cor.suave }}>Mapa
          <select aria-label="Filtrar por mapa" value={filtro.mapa ?? "__todos"} onChange={(e) => setFiltro((f) => ({ ...f, mapa: e.target.value === "__todos" ? null : e.target.value }))} style={campo(cor)}>
            <option value="__todos">Todos</option>{mapas.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}<option value="">Sem mapa</option>
          </select>
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: cor.suave }}>Dono
          <select aria-label="Filtrar por dono" value={filtro.dono ?? "__todos"} onChange={(e) => setFiltro((f) => ({ ...f, dono: e.target.value === "__todos" ? null : e.target.value }))} style={campo(cor)}>
            <option value="__todos">Todos</option>{donos.map((n) => <option key={n} value={n}>{n}</option>)}<option value="">Sem dono</option>
          </select>
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: cor.suave }}>Entrega
          <select aria-label="Filtrar por entrega" value={filtro.situacao} onChange={(e) => setFiltro((f) => ({ ...f, situacao: e.target.value }))} style={campo(cor)}>
            <option value="todos">Todos</option><option value="pendente">Ainda não entregues</option><option value="entregue">Já entregues</option>
          </select>
        </label>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, ...campo(cor), padding: "3px 8px" }}>
          <Search size={13} color={cor.suave} />
          <input aria-label="Buscar lore" placeholder="Buscar" value={filtro.busca} onChange={(e) => setFiltro((f) => ({ ...f, busca: e.target.value }))} style={{ border: "none", background: "transparent", color: cor.texto, fontSize: 13, width: 110, outline: "none" }} />
        </span>
        {filtrando && <button type="button" onClick={() => setFiltro({ mapa: null, dono: null, situacao: "todos", busca: "" })} style={{ ...botao(cor), padding: "4px 9px", fontSize: 12 }}><XIcon size={12} /> Limpar</button>}
        <span style={{ fontSize: 12.5, color: cor.suave }}>{visiveis.length} de {arquivos.length}</span>
        {filtrando && visiveis.length > 0 && <button type="button" onClick={baixarVisiveis} style={{ ...botao(cor, true), padding: "5px 10px", fontSize: 12.5 }}><Download size={13} /> Baixar os {visiveis.length}</button>}
      </div>
      {(ocupado || aviso) && <div role="status" style={{ fontSize: 13, color: ocupado ? cor.suave : cor.texto, margin: "0 0 10px" }}>{ocupado || aviso}</div>}

      {!arquivos.length && <p style={{ color: cor.suave, fontSize: 13.5 }}>Nenhum lore ainda. Solte os arquivos acima.</p>}
      {arquivos.length > 0 && !visiveis.length && <p style={{ color: cor.suave, fontSize: 13.5 }}>Nenhum lore com esse filtro.</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {grupos.map((g) => (
          <GrupoDoMapa key={g.mapa?.id || "__sem"} grupo={g} cor={cor} mapas={mapas} jogadores={jogadores} donos={donos}
            onSubir={(lista) => subir(lista, { mapa: g.mapa?.id || null })} onMover={(id) => { const a = arquivos.find((x) => x.id === id); if (a && (a.mapa || null) !== (g.mapa?.id || null)) mudar(a, { mapa: g.mapa?.id || "" }); }}
            onMudar={mudar} onBaixar={baixar} onApagar={apagar} previas={previas} onVer={setVendo} />
        ))}
      </div>
      {vendo && <VerLore a={vendo} api={api} chave={chave} cor={cor} onBaixar={() => baixar(vendo)} onFechar={() => setVendo(null)} />}
    </section>
  );
}

function GrupoDoMapa({ grupo, cor, mapas, jogadores, donos, onSubir, onMover, onMudar, onBaixar, onApagar, previas, onVer }) {
  const [sobre, setSobre] = useState(false);
  const { mapa, arquivos } = grupo;
  const entregues = arquivos.filter(jaEntregue).length;
  return (
    <section data-mapa={mapa?.nome || "Sem mapa"}
      onDragOver={(e) => { const t = [...e.dataTransfer.types]; if (t.includes("Files") || t.includes(TIPO_LORE)) { e.preventDefault(); e.stopPropagation(); setSobre(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSobre(false); }}
      onDrop={(e) => {
        setSobre(false);
        const id = e.dataTransfer.getData(TIPO_LORE);
        if (id) { e.preventDefault(); e.stopPropagation(); onMover(id); return; }
        if (temArquivos(e)) { e.preventDefault(); e.stopPropagation(); onSubir(e.dataTransfer.files); }
      }}
      style={{ background: cor.fundo, border: `1px ${sobre ? "dashed" : "solid"} ${sobre ? cor.destaque : cor.borda}`, borderRadius: 10, padding: "10px 12px" }}>
      <header style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: arquivos.length ? 8 : 0 }}>
        <h3 style={{ margin: 0, fontFamily: fonteTitulo, fontSize: 15, letterSpacing: 0.8 }}>{mapa?.nome || "Sem mapa"}{mapa?.subtitulo && <span style={{ fontFamily: "inherit", fontSize: 12, color: cor.suave, letterSpacing: 0 }}> · {mapa.subtitulo}</span>}</h3>
        <span style={{ fontSize: 12, color: cor.suave }}>{arquivos.length} lore(s){arquivos.length ? ` · ${entregues} entregue(s)` : " · solte arquivos aqui"}</span>
      </header>
      <style>{`.lores-grade { display: grid; gap: 10px; grid-template-columns: repeat(5, minmax(0, 1fr)); }
        @media (max-width: 1100px) { .lores-grade { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (max-width: 720px) { .lores-grade { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 460px) { .lores-grade { grid-template-columns: 1fr; } }`}</style>
      {/* Lores vêm em lotes de 5: uma série por linha em tela larga. */}
      <div className="lores-grade">
        {arquivos.map((a) => <CartaoLore key={a.id} a={a} previa={a.previa || previas[a.id]} semPrevia={previas[a.id] === false} cor={cor} mapas={mapas} jogadores={jogadores} donos={donos} onMudar={onMudar} onBaixar={onBaixar} onApagar={onApagar} onVer={onVer} />)}
      </div>
    </section>
  );
}

function situacaoDo(a) {
  return (a.recebido_por || []).length ? { txt: "Entregue", cor: "#3E8E5E" } : { txt: "Não entregue", cor: "#D9822B" };
}

// Dono = nome livre (quem escreveu o lore). Salva ao sair do campo ou no Enter.
function CampoDono({ a, cor, donos, onMudar }) {
  const [v, setV] = useState(donoDe(a));
  useEffect(() => { setV(donoDe(a)); }, [a.dono_nome]); // eslint-disable-line react-hooks/exhaustive-deps
  const salvar = () => { const t = v.trim().slice(0, 120); if (t !== donoDe(a)) onMudar(a, { dono_nome: t }); };
  const lista = `donos-lores`;
  return (
    <>
      <input aria-label={`Dono de ${a.titulo}`} list={lista} value={v} placeholder="Quem é?" maxLength={120}
        onChange={(e) => setV(e.target.value)} onBlur={salvar} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setV(donoDe(a)); } }}
        style={{ ...campo(cor), padding: "3px 6px", fontSize: 12.5, textTransform: "none", letterSpacing: 0, width: "100%", boxSizing: "border-box" }} />
      <datalist id={lista}>{donos.map((n) => <option key={n} value={n} />)}</datalist>
    </>
  );
}

function CartaoLore({ a, previa, semPrevia, cor, mapas, jogadores, donos, onMudar, onBaixar, onApagar, onVer }) {
  const [editando, setEditando] = useState(false);
  const recebidos = a.recebido_por || [];
  const sit = situacaoDo(a);
  const ehPdf = /\.pdf$/i.test(a.nome_arquivo || "");
  return (
    <article data-lore={a.titulo} draggable={!editando} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData(TIPO_LORE, a.id); }}
      style={{ border: `1px solid ${cor.borda}`, borderRadius: 14, background: cor.campo, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 1px 3px #0000000f" }}>
      <button type="button" onClick={() => onVer(a)} aria-label={`Ver ${a.titulo}`} title="Ver o lore"
        style={{ position: "relative", display: "block", width: "100%", height: 170, padding: 0, border: "none", borderBottom: `1px solid ${cor.borda}`, cursor: "zoom-in", background: previa ? "#fff" : cor.fundo, overflow: "hidden" }}>
        {previa
          ? <img data-previa src={previa} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", display: "block" }} />
          : <span style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 6, color: cor.suave, fontSize: 12 }}><FileText size={30} color={cor.destaque} />{ehPdf ? "PDF" : temPrevia(a.nome_arquivo, a.mime) && !semPrevia ? "Gerando prévia…" : (a.nome_arquivo.split(".").pop() || "").toUpperCase()}</span>}
        <span style={{ position: "absolute", top: 8, left: 8, display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 9px", borderRadius: 999, background: sit.cor, color: "#fff", fontSize: 10.5, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", fontFamily: "system-ui, sans-serif" }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: "#fff" }} />{sit.txt}
        </span>
      </button>
      <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 4 }}>
          {editando ? (
            <span style={{ flex: 1, display: "inline-flex" }}>
              <CampoDeNome valor={a.titulo} rotulo="Nome do lore" cor={cor} max={120} onSalvar={(t) => { onMudar(a, { titulo: t.trim().slice(0, 120) || a.titulo }); setEditando(false); }} onCancelar={() => setEditando(false)} />
            </span>
          ) : (
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: fonteTitulo, fontSize: 15, fontWeight: 700, lineHeight: 1.25 }}>{a.titulo || a.nome_arquivo}</span>
              <span style={{ display: "block", fontSize: 11.5, color: cor.suave, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={a.nome_arquivo}>{a.nome_arquivo} · {tamanho(a.tamanho)}</span>
            </span>
          )}
          {!editando && <button type="button" onClick={() => setEditando(true)} title="Renomear" aria-label={`Renomear ${a.titulo}`} style={icone(cor)}><Pencil size={13} /></button>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: cor.suave }}>Mapa
            <select aria-label={`Mapa de ${a.titulo}`} value={a.mapa || ""} onChange={(e) => onMudar(a, { mapa: e.target.value })} style={{ ...campo(cor), padding: "3px 5px", fontSize: 12.5, textTransform: "none", letterSpacing: 0 }}>
              <option value="">Sem mapa</option>{mapas.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: cor.suave }}>Dono
            <CampoDono a={a} cor={cor} donos={donos} onMudar={onMudar} />
          </label>
        </div>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase", color: cor.suave, marginBottom: 3 }}>Já recebeu</div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {!jogadores.length && <span style={{ fontSize: 12, fontStyle: "italic", color: cor.suave }}>cadastre os jogadores em "Mapas e jogadores"</span>}
            {jogadores.map((j) => {
              const tem = recebidos.includes(j.id);
              return (
                <button key={j.id} type="button" aria-pressed={tem} onClick={() => onMudar(a, { recebido_por: alternarRecebido(a, j.id) })}
                  title={tem ? `${j.nome} já recebeu (clique para desmarcar)` : `Marcar que ${j.nome} recebeu`} aria-label={`${j.nome} recebeu ${a.titulo}`}
                  style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "1px 8px", borderRadius: 999, fontSize: 11.5, cursor: "pointer",
                    border: `1px solid ${tem ? "#3E8E5E" : cor.borda}`, background: tem ? "#3E8E5E" : "transparent", color: tem ? "#fff" : cor.suave }}>
                  {tem && <Check size={11} />}{j.nome}
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: "auto", paddingTop: 4 }}>
          <button type="button" onClick={() => onBaixar(a)} aria-label={`Baixar ${a.titulo}`} style={{ ...botao(cor, true), padding: "5px 12px", fontSize: 12.5, flex: 1, justifyContent: "center" }}><Download size={13} /> Baixar</button>
          <button type="button" onClick={() => onVer(a)} title="Ver" aria-label={`Abrir ${a.titulo}`} style={{ ...botao(cor), padding: "5px 9px" }}><Eye size={14} /></button>
          <button type="button" onClick={() => onApagar(a)} title="Apagar da aba" aria-label={`Apagar ${a.titulo}`} style={icone(cor)}><Trash2 size={14} /></button>
        </div>
      </div>
    </article>
  );
}

// Lore aberto em tamanho grande (docx renderizado, pdf/imagem do navegador).
function VerLore({ a, api, chave, cor, onBaixar, onFechar }) {
  const alvo = useRef(null);
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("Abrindo…");
  const fechar = useRef(onFechar);
  fechar.current = onFechar;
  useEffect(() => {
    let vivo = true; let criado = "";
    (async () => {
      try {
        const r = await api.baixar(chave, a.id);
        if (!vivo || !r) return;
        const blob = blobDeBase64(r.arquivo_b64, r.mime);
        if (/\.docx$/i.test(r.nome_arquivo) || /wordprocessingml/.test(r.mime || "")) { await renderizarDocx(blob, alvo.current); if (vivo) setMsg(""); return; }
        if (/pdf|^image\//.test(r.mime || "") || /\.(pdf|png|jpe?g|webp|gif)$/i.test(r.nome_arquivo)) { criado = URL.createObjectURL(blob); setUrl(criado); setMsg(""); return; }
        setMsg("Este tipo de arquivo não abre aqui. Use Baixar.");
      } catch (e) { if (vivo) setMsg(e.message || "Não deu para abrir."); }
    })();
    const esc = (e) => { if (e.key === "Escape") fechar.current(); };
    window.addEventListener("keydown", esc);
    return () => { vivo = false; window.removeEventListener("keydown", esc); if (criado) URL.revokeObjectURL(criado); };
  }, [a.id, api, chave]);
  const ehImg = /^image\//.test(a.mime || "") || /\.(png|jpe?g|webp|gif)$/i.test(a.nome_arquivo);
  return (
    <div role="dialog" aria-modal="true" aria-label={a.titulo} onClick={onFechar} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#000000b3", display: "flex", flexDirection: "column", alignItems: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(960px, 100%)", display: "flex", alignItems: "center", gap: 8, marginBottom: 10, color: "#fff" }}>
        <span style={{ flex: 1, fontFamily: fonteTitulo, fontSize: 16, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.titulo}</span>
        <button type="button" onClick={onBaixar} style={botao(cor, true)}><Download size={14} /> Baixar</button>
        <button type="button" onClick={onFechar} aria-label="Fechar" style={{ ...botao(cor), color: "#fff", borderColor: "#ffffff66" }}><XIcon size={14} /></button>
      </div>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(960px, 100%)", flex: 1, minHeight: 0, overflow: "auto", background: "#e8e4dc", borderRadius: 10 }}>
        {msg && <p style={{ padding: 20, margin: 0, color: "#333" }}>{msg}</p>}
        <style>{`[data-ver-docx] section.lore-docx { background: #fff; margin: 16px auto; box-shadow: 0 2px 10px #0003; }`}</style>
        <div ref={alvo} data-ver-docx style={{ display: url ? "none" : "block", padding: "1px 8px" }} />
        {url && (ehImg ? <img src={url} alt={a.titulo} style={{ maxWidth: "100%", display: "block", margin: "0 auto" }} /> : <iframe title={a.titulo} src={url} style={{ width: "100%", height: "100%", border: "none", minHeight: "80vh" }} />)}
      </div>
    </div>
  );
}

function Cadastro({ mapas, jogadores, sugeridos, cor, salvarItem, apagarItem }) {
  const [novo, setNovo] = useState(null); // "mapa" | "jogador"
  const [editando, setEditando] = useState(null); // id
  const lista = (tipo, itens, rotulo) => (
    <div style={{ flex: "1 1 260px", minWidth: 0 }}>
      <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>{rotulo}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {itens.map((it) => (
          <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {editando === it.id ? (
              <span style={{ flex: 1, display: "inline-flex" }}>
                <CampoDeNome valor={it.nome} rotulo={`Nome de ${it.nome}`} cor={cor} max={60} onSalvar={(t) => { salvarItem(tipo, { ...it, nome: t.trim().slice(0, 60) || it.nome }); setEditando(null); }} onCancelar={() => setEditando(null)} />
              </span>
            ) : (
              <span style={{ flex: 1, fontSize: 13 }}>{it.nome}{it.subtitulo ? <span style={{ color: cor.suave }}> · {it.subtitulo}</span> : null}</span>
            )}
            {editando !== it.id && <button type="button" onClick={() => setEditando(it.id)} aria-label={`Renomear ${it.nome}`} title="Renomear" style={icone(cor)}><Pencil size={13} /></button>}
            <button type="button" aria-label={`Apagar ${it.nome}`} title="Apagar" style={icone(cor)}
              onClick={() => apagarItem(tipo, it, tipo === "mapa" ? `Apagar o ${it.nome}? Os lores dele ficam "sem mapa" (nenhum arquivo é apagado).` : `Apagar ${it.nome}? Saem as marcas de entrega dele.`)}><Trash2 size={13} /></button>
          </div>
        ))}
        {novo === tipo ? (
          <CampoDeNome valor="" rotulo={tipo === "mapa" ? "Nome do novo mapa" : "Nome do jogador"} cor={cor} max={60} onSalvar={(t) => { if (t.trim()) salvarItem(tipo, { nome: t.trim().slice(0, 60), ordem: itens.length + 1, ...(tipo === "jogador" ? { ativo: true } : {}) }); setNovo(null); }} onCancelar={() => setNovo(null)} />
        ) : (
          <button type="button" onClick={() => setNovo(tipo)} style={{ ...botao(cor), padding: "4px 10px", fontSize: 12.5, alignSelf: "flex-start" }}><Plus size={13} /> {tipo === "mapa" ? "Novo mapa" : "Novo jogador"}</button>
        )}
        {tipo === "jogador" && sugeridos.length > 0 && (
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", fontSize: 12, color: cor.suave }}>Das fichas:
            {sugeridos.map((n) => <button key={n} type="button" onClick={() => salvarItem("jogador", { nome: n, ordem: itens.length + 1, ativo: true })} style={{ ...botao(cor), padding: "2px 8px", fontSize: 12, borderStyle: "dashed" }}><Plus size={11} /> {n}</button>)}
          </div>
        )}
      </div>
    </div>
  );
  return (
    <div data-cadastro-lores style={{ display: "flex", gap: 16, flexWrap: "wrap", background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
      {lista("mapa", mapas, "Mapas")}
      {lista("jogador", jogadores, "Jogadores (quem recebe)")}
    </div>
  );
}
