// Aba "Lores" do DoD (10/12, pedido do Pedro): só o mestre vê. Os arquivos
// dos lores (.docx, .pdf, imagem) ficam no banco, organizados por mapa →
// série → lore; o mestre solta os arquivos aqui, marca de quem é cada lore
// (classificações) e baixa para mandar aos jogadores por fora.
//
// Segredo de mestre: nada daqui vai no código do site. O banco só responde
// com a "chave dos lores", derivada da senha de GM (ver dod/lores.js).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Scroll, Download, Upload, Trash2, Pencil, Plus, Lock, RefreshCw, KeyRound, Copy, X as XIcon, Tag, FileText } from "lucide-react";
import { senhaGmConfere } from "../gmSenha.js";
import { CampoDeNome } from "../TrilhaArquivos.jsx";
import {
  chaveDosLores, sqlDeConfiguracao, corDaSerie, serieSemCor, loresDaSerie, progressoDaSerie, aConfirmar, novoLore,
  encaixarArquivos, loresDoMapa, naClassificacao, alternarDono, nomeParaBaixar, jogadoresDasFichas, TIPOS_ACEITOS, LIMITE_BYTES,
} from "./lores.js";
import { criarApiLores, AcessoNegado, arquivoParaBase64, baixarBase64, mimeDoArquivo } from "./loresApi.js";

const CHAVE_GUARDADA = "dod-lores-chave";
const TIPO_LORE = "text/x-dod-lore";
const fonteTitulo = "'Cinzel', serif";
const botao = (cor, cheio) => ({ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 8, border: cheio ? "none" : `1px solid ${cor.borda}`, background: cheio ? cor.destaque : "transparent", color: cheio ? cor.botaoTexto : cor.texto, cursor: "pointer", fontSize: 13, fontWeight: cheio ? 700 : 500 });
const icone = (cor) => ({ background: "none", border: "none", cursor: "pointer", padding: 4, color: cor.suave, display: "inline-flex", alignItems: "center" });
const temArquivos = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
const tamanho = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function lerChave() { try { return localStorage.getItem(CHAVE_GUARDADA) || ""; } catch (e) { return ""; } }
function guardarChave(c) { try { if (c) localStorage.setItem(CHAVE_GUARDADA, c); else localStorage.removeItem(CHAVE_GUARDADA); } catch (e) { /* ok */ } }

export default function LoresDod({ cor, supabase, fichas = [] }) {
  const api = useMemo(() => criarApiLores(supabase), [supabase]);
  const [chave, setChave] = useState(lerChave);
  if (!chave) return <Destrancar api={api} cor={cor} onChave={(c) => { guardarChave(c); setChave(c); }} />;
  return <PainelLores api={api} chave={chave} cor={cor} fichas={fichas} onTrancar={() => { guardarChave(""); setChave(""); }} />;
}

// ---- entrar (senha de mestre → chave dos lores) ------------------------------
function Destrancar({ api, cor, onChave }) {
  const [senha, setSenha] = useState("");
  const [estado, setEstado] = useState({ fase: "senha" });
  const tentar = async (chave) => {
    try { await api.estado(chave); onChave(chave); } catch (e) {
      if (e instanceof AcessoNegado) setEstado({ fase: "sql", chave, sql: await sqlDeConfiguracao(chave) });
      else setEstado({ fase: "erro", msg: e.message, chave });
    }
  };
  const entrar = async (e) => {
    e.preventDefault();
    setEstado({ fase: "conferindo" });
    if (!(await senhaGmConfere(senha))) { setEstado({ fase: "senha", erro: "Senha errada." }); return; }
    const chave = await chaveDosLores(senha);
    setSenha("");
    await tentar(chave);
  };
  return (
    <section style={{ maxWidth: 620, margin: "20px auto", background: cor.fundo, border: `1px solid ${cor.borda}`, borderRadius: 12, padding: "20px 22px", color: cor.texto }}>
      <h2 style={{ margin: "0 0 6px", fontFamily: fonteTitulo, fontSize: 18, letterSpacing: 1.5, display: "flex", alignItems: "center", gap: 8 }}><Scroll size={18} color={cor.destaque} /> Lores</h2>
      <p style={{ margin: "0 0 14px", color: cor.suave, fontSize: 13.5, lineHeight: 1.5 }}>Os lores ficam trancados no banco. Digite a senha de mestre para abrir (uma vez por aparelho).</p>
      {(estado.fase === "senha" || estado.fase === "conferindo") && (
        <form onSubmit={entrar} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input type="password" autoComplete="current-password" aria-label="Senha de mestre" placeholder="Senha de mestre" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus
            style={{ flex: "1 1 220px", padding: "8px 10px", borderRadius: 8, border: `1px solid ${cor.borda}`, background: cor.campo, color: cor.texto, fontSize: 14 }} />
          <button type="submit" disabled={!senha || estado.fase === "conferindo"} style={botao(cor, true)}><KeyRound size={14} /> {estado.fase === "conferindo" ? "Conferindo…" : "Abrir lores"}</button>
          {estado.erro && <div role="alert" style={{ width: "100%", color: "#C0392B", fontSize: 13 }}>{estado.erro}</div>}
        </form>
      )}
      {estado.fase === "sql" && (
        <div>
          <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.5 }}><b>Primeira vez:</b> o banco ainda não conhece a sua senha. Cole este SQL no Supabase (SQL Editor → New query → Run) e depois clique em "Já colei". Ele guarda só um código tirado da senha, nunca a senha.</p>
          <pre data-sql-config style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", background: cor.campo, border: `1px solid ${cor.borda}`, borderRadius: 8, padding: 10, fontSize: 12, margin: "0 0 10px" }}>{estado.sql}</pre>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={() => navigator.clipboard?.writeText(estado.sql)} style={botao(cor)}><Copy size={14} /> Copiar SQL</button>
            <button type="button" onClick={() => tentar(estado.chave)} style={botao(cor, true)}>Já colei, abrir</button>
            <button type="button" onClick={() => setEstado({ fase: "senha" })} style={botao(cor)}>Voltar</button>
          </div>
        </div>
      )}
      {estado.fase === "erro" && (
        <div role="alert" style={{ fontSize: 13.5 }}>
          <p style={{ margin: "0 0 8px", color: "#C0392B" }}>{estado.msg}</p>
          <button type="button" onClick={() => tentar(estado.chave)} style={botao(cor, true)}>Tentar de novo</button>
        </div>
      )}
    </section>
  );
}

// ---- painel ------------------------------------------------------------------
function PainelLores({ api, chave, cor, fichas, onTrancar }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [mapaId, setMapaId] = useState(null);
  const [filtro, setFiltro] = useState(null); // null = todos, "" = sem dono, id
  const [semLugar, setSemLugar] = useState([]); // arquivos que não encaixaram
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

  const mapas = useMemo(() => [...(dados?.mapas || [])].sort((a, b) => a.ordem - b.ordem), [dados]);
  const mapa = mapas.find((m) => m.id === mapaId) || mapas[0] || null;
  const series = useMemo(() => (dados?.series || []).filter((s) => s.mapa === mapa?.id).sort((a, b) => a.ordem - b.ordem), [dados, mapa]);
  const lores = dados?.lores || [];
  const anexos = dados?.anexos || [];
  const jogadores = useMemo(() => [...(dados?.jogadores || [])].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)), [dados]);
  const doMapa = useMemo(() => (mapa ? loresDoMapa(mapa.id, dados?.series || [], lores) : []), [mapa, dados, lores]);
  const anexoDe = (loreId, tipo = "principal") => anexos.find((a) => a.lore === loreId && a.tipo === tipo);
  const visiveis = doMapa.filter((l) => naClassificacao(l, filtro));
  const comArquivo = visiveis.filter((l) => anexoDe(l.id));
  const sugeridos = jogadoresDasFichas(fichas, jogadores);

  const fazer = async (msg, fn) => {
    setOcupado(msg); setAviso("");
    try { await fn(); } catch (e) { if (e instanceof AcessoNegado) { onTrancar(); return; } setAviso(e.message || "Algo deu errado."); }
    finally { setOcupado(""); }
  };

  const anexar = (lore, arquivo, tipo = "principal") => fazer(`Enviando ${arquivo.name}…`, async () => {
    if (arquivo.size > LIMITE_BYTES) throw new Error(`${arquivo.name} tem ${tamanho(arquivo.size)}; o limite é ${tamanho(LIMITE_BYTES)}.`);
    const ja = anexoDe(lore.id, tipo);
    if (ja && !window.confirm(`${lore.codigo_exibido || "Este lore"} já tem "${ja.nome_arquivo}". Trocar por "${arquivo.name}"?`)) return;
    const b64 = await arquivoParaBase64(arquivo);
    await api.anexar(chave, lore.id, tipo, arquivo.name, mimeDoArquivo(arquivo), b64);
    await recarregar();
  });
  const soltarVarios = (lista) => fazer("Lendo os arquivos…", async () => {
    const arquivos = [...lista];
    if (!arquivos.length) return;
    const encaixe = encaixarArquivos(arquivos, doMapa);
    const sobra = [];
    let ok = 0;
    for (const { arquivo, lore } of encaixe) {
      if (!lore) { sobra.push(arquivo); continue; }
      if (arquivo.size > LIMITE_BYTES) { sobra.push(arquivo); continue; }
      const ja = anexoDe(lore.id);
      if (ja && !window.confirm(`${lore.codigo_exibido} já tem "${ja.nome_arquivo}". Trocar por "${arquivo.name}"?`)) continue;
      setOcupado(`Enviando ${arquivo.name} → ${lore.codigo_exibido}…`);
      await api.anexar(chave, lore.id, "principal", arquivo.name, mimeDoArquivo(arquivo), await arquivoParaBase64(arquivo));
      ok += 1;
    }
    setSemLugar((s) => [...s, ...sobra]);
    await recarregar();
    setAviso(`${ok} arquivo(s) encaixado(s) no ${mapa?.nome || "mapa"}${sobra.length ? `; ${sobra.length} sem lugar (escolha abaixo)` : ""}.`);
  });
  const baixar = (lore, tipo = "principal") => fazer("Baixando…", async () => {
    const a = await api.anexo(chave, lore.id, tipo);
    if (!a) throw new Error("Arquivo não encontrado.");
    baixarBase64(a.arquivo_b64, a.mime, nomeParaBaixar(a, lore));
  });
  const baixarTodos = () => fazer("Baixando…", async () => {
    for (const l of comArquivo) {
      const a = await api.anexo(chave, l.id, "principal");
      if (a) baixarBase64(a.arquivo_b64, a.mime, nomeParaBaixar(a, l));
      await new Promise((r) => setTimeout(r, 350));
    }
  });
  const tirar = (lore, tipo = "principal") => {
    const a = anexoDe(lore.id, tipo);
    if (a && window.confirm(`Tirar "${a.nome_arquivo}" de ${lore.codigo_exibido}? O arquivo sai do site (o seu original continua com você).`)) fazer("Tirando…", async () => { await api.removerAnexo(chave, lore.id, tipo); await recarregar(); });
  };
  const classificar = (lore, ids) => fazer("Salvando…", async () => {
    setDados((d) => ({ ...d, lores: d.lores.map((l) => (l.id === lore.id ? { ...l, classificacoes: ids } : l)) }));
    await api.classificar(chave, lore.id, ids);
    await recarregar();
  });
  const novaClassificacao = (nome) => fazer("Salvando…", async () => {
    const n = String(nome || "").trim().slice(0, 40);
    if (!n) return;
    const j = await api.salvar(chave, "jogador", { nome: n, ordem: jogadores.length + 1, ativo: true });
    await recarregar();
    if (j?.id) setFiltro(j.id);
  });
  const renomearClassificacao = (j, nome) => fazer("Salvando…", async () => { await api.salvar(chave, "jogador", { ...j, nome: String(nome).trim().slice(0, 40) || j.nome }); await recarregar(); });
  const apagarClassificacao = (j) => {
    if (window.confirm(`Apagar a classificação "${j.nome}"? Os lores continuam; só deixam de estar marcados como de ${j.nome}.`)) fazer("Apagando…", async () => { await api.apagar(chave, "jogador", j.id); setFiltro(null); await recarregar(); });
  };
  const maisUm = (serie) => fazer("Criando…", async () => { await api.salvar(chave, "lore", novoLore(serie, lores)); await recarregar(); });
  const apagarLore = (lore) => {
    if (window.confirm(`Apagar o espaço ${lore.codigo_exibido}${anexoDe(lore.id) ? " e o arquivo dele" : ""}?`)) fazer("Apagando…", async () => { await api.apagar(chave, "lore", lore.id); await recarregar(); });
  };

  if (!dados) {
    return <p style={{ color: erro ? "#C0392B" : cor.suave, padding: 20 }}>{erro || "Abrindo os lores…"} {erro && <button type="button" onClick={recarregar} style={botao(cor)}>Tentar de novo</button>}</p>;
  }

  return (
    <section data-lores style={{ color: cor.texto }}
      onDragOver={(e) => { if (temArquivos(e)) { e.preventDefault(); setSoltandoAqui(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setSoltandoAqui(false); }}
      onDrop={(e) => { if (!temArquivos(e)) return; e.preventDefault(); setSoltandoAqui(false); soltarVarios(e.dataTransfer.files); }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: fonteTitulo, fontSize: 20, letterSpacing: 1.5, display: "flex", alignItems: "center", gap: 8 }}><Scroll size={19} color={cor.destaque} /> Lores</h2>
          <p style={{ margin: "4px 0 0", color: cor.suave, fontSize: 13 }}>Só você vê esta aba. Solte os arquivos, marque de quem é cada lore e baixe para mandar ao jogador.{api.local ? " (cópia local: sem banco neste site)" : ""}</p>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={recarregar} style={botao(cor)} title="Atualizar"><RefreshCw size={14} /> Atualizar</button>
          <button type="button" onClick={onTrancar} style={botao(cor)} title="Esquecer a chave neste aparelho"><Lock size={14} /> Trancar</button>
        </div>
      </div>

      {/* mapas */}
      <div role="tablist" aria-label="Mapas" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {mapas.map((m) => {
          const ls = loresDoMapa(m.id, dados.series, lores);
          const n = ls.filter((l) => anexoDe(l.id)).length;
          const ativo = m.id === mapa?.id;
          return (
            <button key={m.id} type="button" role="tab" aria-selected={ativo} onClick={() => { setMapaId(m.id); setSemLugar([]); }}
              style={{ ...botao(cor), borderColor: ativo ? cor.destaque : cor.borda, background: ativo ? `${cor.destaque}22` : "transparent", flexDirection: "column", alignItems: "flex-start", gap: 1, padding: "6px 12px" }}>
              <span style={{ fontFamily: fonteTitulo, fontSize: 13 }}>{m.nome}{aConfirmar(m) ? " ·" : ""}</span>
              <span style={{ fontSize: 11, color: cor.suave }}>{m.subtitulo ? `${m.subtitulo} · ` : ""}{n}/{ls.length}</span>
            </button>
          );
        })}
        {!mapas.length && <span style={{ color: cor.suave, fontSize: 13 }}>Nenhum mapa no banco: rode o seed dos Lores no Supabase.</span>}
      </div>
      {mapa?.nota_mestre && <p style={{ margin: "0 0 10px", fontSize: 12.5, color: cor.suave, fontStyle: "italic" }}>{mapa.nota_mestre}</p>}

      {/* classificações */}
      <BarraDeClassificacoes jogadores={jogadores} lores={doMapa} filtro={filtro} setFiltro={setFiltro} cor={cor} sugeridos={sugeridos}
        onNova={novaClassificacao} onRenomear={renomearClassificacao} onApagar={apagarClassificacao}
        onSoltarLore={(loreId, jId) => { const l = lores.find((x) => x.id === loreId); if (l && !(l.classificacoes || []).includes(jId)) classificar(l, [...(l.classificacoes || []), jId]); }} />

      {/* soltar arquivos */}
      <div data-zona-lores onClick={() => inputArquivos.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputArquivos.current?.click(); }}
        style={{ margin: "10px 0", padding: "14px 16px", borderRadius: 10, border: `2px dashed ${soltandoAqui ? cor.destaque : cor.borda}`, background: soltandoAqui ? `${cor.destaque}14` : "transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Upload size={18} color={cor.destaque} />
        <span style={{ fontSize: 13.5 }}><b>Solte aqui os arquivos dos lores</b> (ou clique para escolher). O nome diz o lugar: "Lore a1 Soldado.docx" vai para A1 do {mapa?.nome || "mapa aberto"}. Para pôr num lugar específico, solte o arquivo em cima do lore.</span>
        <input ref={inputArquivos} type="file" multiple accept={TIPOS_ACEITOS} hidden onChange={(e) => { soltarVarios(e.target.files); e.target.value = ""; }} />
      </div>
      {(ocupado || aviso) && <div role="status" style={{ fontSize: 13, color: ocupado ? cor.suave : cor.texto, margin: "0 0 10px" }}>{ocupado || aviso}</div>}

      {semLugar.length > 0 && (
        <div data-sem-lugar style={{ border: `1px solid ${cor.borda}`, borderRadius: 10, padding: 12, marginBottom: 12, background: cor.fundo }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Sem lugar ({semLugar.length}): escolha o lore de cada um</div>
          {semLugar.map((arq, i) => (
            <div key={`${arq.name}-${i}`} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "4px 0" }}>
              <FileText size={14} /> <span style={{ fontSize: 13, flex: "1 1 200px", overflowWrap: "anywhere" }}>{arq.name} <span style={{ color: cor.suave }}>({tamanho(arq.size)})</span></span>
              <select aria-label={`Lore para ${arq.name}`} defaultValue="" onChange={(e) => { const l = doMapa.find((x) => x.id === e.target.value); if (l) { setSemLugar((s) => s.filter((_, j) => j !== i)); anexar(l, arq); } }}
                style={{ padding: "4px 6px", borderRadius: 6, border: `1px solid ${cor.borda}`, background: cor.campo, color: cor.texto }}>
                <option value="">Pôr em…</option>
                {series.map((s) => (
                  <optgroup key={s.id} label={`${s.codigo} · ${s.nome}`}>
                    {loresDaSerie(lores, s.id).map((l) => <option key={l.id} value={l.id}>{l.codigo_exibido}{anexoDe(l.id) ? " (trocar)" : ""}</option>)}
                  </optgroup>
                ))}
              </select>
              <button type="button" onClick={() => setSemLugar((s) => s.filter((_, j) => j !== i))} title="Descartar" aria-label={`Descartar ${arq.name}`} style={icone(cor)}><XIcon size={14} /></button>
            </div>
          ))}
        </div>
      )}

      {filtro !== null && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "0 0 10px" }}>
          <span style={{ fontSize: 13 }}>{visiveis.length} lore(s) {filtro === "" ? "sem dono" : `de ${jogadores.find((j) => j.id === filtro)?.nome || "?"}`} no {mapa?.nome}, {comArquivo.length} com arquivo.</span>
          {comArquivo.length > 0 && <button type="button" onClick={baixarTodos} style={botao(cor, true)}><Download size={14} /> Baixar os {comArquivo.length}</button>}
        </div>
      )}

      {/* séries */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 330px), 1fr))", gap: 12 }}>
        {series.map((s) => {
          const ls = loresDaSerie(lores, s.id).filter((l) => naClassificacao(l, filtro));
          if (filtro !== null && !ls.length) return null;
          const p = progressoDaSerie(s, lores, anexos);
          const c = corDaSerie(s);
          return (
            <article key={s.id} data-serie={s.codigo} style={{ background: cor.fundo, border: `1px solid ${cor.borda}`, borderTop: `4px solid ${c}`, borderRadius: 10, padding: "10px 12px" }}>
              <header style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: fonteTitulo, fontSize: 14.5, letterSpacing: 0.5 }}><span style={{ color: c }}>{s.codigo}</span> · {s.nome}</div>
                  <div style={{ fontSize: 11.5, color: cor.suave }}>
                    {s.alma && s.alma !== s.nome ? `alma: ${s.alma} · ` : ""}{serieSemCor(s) ? "cor a definir" : c}{aConfirmar(s) ? " · a confirmar" : ""}
                  </div>
                </div>
                <span style={{ fontSize: 12, color: cor.suave, whiteSpace: "nowrap" }}>{p.anexados}/{p.previstos ?? "?"}</span>
              </header>
              {s.formato && <div style={{ fontSize: 11.5, color: cor.suave, fontStyle: "italic", margin: "4px 0 0" }}>{s.formato}</div>}
              {s.nota_mestre && <div style={{ fontSize: 11.5, color: cor.suave, margin: "2px 0 0" }}>{s.nota_mestre}</div>}
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                {ls.map((l) => (
                  <CartaoLore key={l.id} lore={l} cor={cor} corSerie={c} jogadores={jogadores}
                    anexo={anexoDe(l.id)} mecanica={anexoDe(l.id, "mecanica")}
                    onArquivo={(arq, tipo) => anexar(l, arq, tipo)} onBaixar={(tipo) => baixar(l, tipo)} onTirar={(tipo) => tirar(l, tipo)}
                    onDonos={(ids) => classificar(l, ids)} onApagar={() => apagarLore(l)} />
                ))}
                {!ls.length && <div style={{ fontSize: 12.5, color: cor.suave }}>Nenhum lore nesta série ainda.</div>}
              </div>
              {filtro === null && <button type="button" onClick={() => maisUm(s)} style={{ ...botao(cor), marginTop: 8, padding: "4px 10px", fontSize: 12 }}><Plus size={13} /> Lore</button>}
            </article>
          );
        })}
        {mapa && !series.length && <p style={{ color: cor.suave, fontSize: 13 }}>Este mapa ainda não tem séries.</p>}
      </div>
    </section>
  );
}

function BarraDeClassificacoes({ jogadores, lores, filtro, setFiltro, cor, sugeridos, onNova, onRenomear, onApagar, onSoltarLore }) {
  const [nova, setNova] = useState(false);
  const [renomeando, setRenomeando] = useState(false);
  const [sobre, setSobre] = useState(null);
  const conta = (f) => lores.filter((l) => naClassificacao(l, f)).length;
  const chip = (valor, rotulo, j) => {
    const ativo = filtro === valor;
    return (
      <button key={valor === null ? "__todos" : `c:${valor}`} type="button" aria-pressed={ativo} onClick={() => setFiltro(valor)} data-classificacao={j ? j.nome : valor === null ? "__todos" : "__sem"}
        onDragOver={j ? (e) => { if ([...e.dataTransfer.types].includes(TIPO_LORE)) { e.preventDefault(); setSobre(valor); } } : undefined}
        onDragLeave={() => setSobre(null)}
        onDrop={j ? (e) => { const id = e.dataTransfer.getData(TIPO_LORE); setSobre(null); if (id) { e.preventDefault(); onSoltarLore(id, j.id); } } : undefined}
        style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 999, fontSize: 12.5, cursor: "pointer", color: cor.texto,
          border: `1px ${sobre === valor ? "dashed" : "solid"} ${ativo || sobre === valor ? cor.destaque : cor.borda}`, background: ativo ? `${cor.destaque}22` : "transparent" }}>
        {j && <Tag size={12} />}{rotulo} <span style={{ color: cor.suave, fontSize: 11 }}>{conta(valor)}</span>
      </button>
    );
  };
  const atual = jogadores.find((j) => j.id === filtro);
  return (
    <div data-barra-classificacoes style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
      <span style={{ fontSize: 12, color: cor.suave, marginRight: 2 }}>De quem é:</span>
      {chip(null, "Todos")}
      {chip("", "Sem dono")}
      {jogadores.map((j) => (renomeando && filtro === j.id ? (
        <span key={`r:${j.id}`} style={{ display: "inline-flex", width: 160 }}>
          <CampoDeNome valor={j.nome} rotulo="Nome da classificação" cor={cor} max={40} onSalvar={(t) => { onRenomear(j, t); setRenomeando(false); }} onCancelar={() => setRenomeando(false)} />
        </span>
      ) : chip(j.id, j.nome, j)))}
      {nova ? (
        <span style={{ display: "inline-flex", width: 170 }}>
          <CampoDeNome valor="" rotulo="Nova classificação (ex.: nome do jogador)" cor={cor} max={40} onSalvar={(t) => { onNova(t); setNova(false); }} onCancelar={() => setNova(false)} />
        </span>
      ) : (
        <button type="button" onClick={() => setNova(true)} style={{ ...botao(cor), padding: "5px 10px", fontSize: 12.5 }}><Plus size={13} /> Classificação</button>
      )}
      {sugeridos.map((n) => <button key={`s:${n}`} type="button" onClick={() => onNova(n)} title="Criar a partir das fichas" style={{ ...botao(cor), padding: "4px 9px", fontSize: 12, borderStyle: "dashed", color: cor.suave }}><Plus size={12} /> {n}</button>)}
      {atual && !renomeando && (
        <span style={{ display: "inline-flex", gap: 2 }}>
          <button type="button" onClick={() => setRenomeando(true)} title="Renomear" aria-label={`Renomear ${atual.nome}`} style={icone(cor)}><Pencil size={14} /></button>
          <button type="button" onClick={() => onApagar(atual)} title="Apagar classificação" aria-label={`Apagar a classificação ${atual.nome}`} style={icone(cor)}><Trash2 size={14} /></button>
        </span>
      )}
    </div>
  );
}

function CartaoLore({ lore, cor, corSerie, jogadores, anexo, mecanica, onArquivo, onBaixar, onTirar, onDonos, onApagar }) {
  const [sobre, setSobre] = useState(false);
  const input = useRef(null);
  const inputMec = useRef(null);
  const donos = lore.classificacoes || [];
  const livres = jogadores.filter((j) => !donos.includes(j.id));
  const linhaArquivo = (a, tipo, ref, rotuloVazio) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
      {a ? (
        <>
          <FileText size={14} color={corSerie} style={{ flexShrink: 0 }} />
          <span title={a.nome_arquivo} style={{ fontSize: 12.5, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.nome_arquivo} <span style={{ color: cor.suave }}>· {tamanho(a.tamanho)}</span></span>
          <button type="button" onClick={() => onBaixar(tipo)} title="Baixar" aria-label={`Baixar ${lore.codigo_exibido}${tipo === "mecanica" ? " (2ª página)" : ""}`} style={{ ...botao(cor, true), padding: "3px 8px", fontSize: 12 }}><Download size={13} /> Baixar</button>
          <button type="button" onClick={() => ref.current?.click()} title="Trocar o arquivo" aria-label={`Trocar ${lore.codigo_exibido}`} style={icone(cor)}><Upload size={14} /></button>
          <button type="button" onClick={() => onTirar(tipo)} title="Tirar o arquivo" aria-label={`Tirar o arquivo de ${lore.codigo_exibido}`} style={icone(cor)}><XIcon size={14} /></button>
        </>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} style={{ ...botao(cor), padding: "3px 8px", fontSize: 12, borderStyle: "dashed", color: cor.suave }}><Upload size={13} /> {rotuloVazio}</button>
      )}
      <input ref={ref} type="file" accept={TIPOS_ACEITOS} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onArquivo(f, tipo); e.target.value = ""; }} />
    </div>
  );
  return (
    <div data-lore={lore.codigo_exibido} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "link"; e.dataTransfer.setData(TIPO_LORE, lore.id); }}
      onDragOver={(e) => { if (temArquivos(e)) { e.preventDefault(); e.stopPropagation(); setSobre(true); } }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => { if (!temArquivos(e)) return; e.preventDefault(); e.stopPropagation(); setSobre(false); const f = e.dataTransfer.files?.[0]; if (f) onArquivo(f, "principal"); }}
      style={{ border: `1px ${sobre ? "dashed" : "solid"} ${sobre ? corSerie : cor.borda}`, borderLeft: `3px solid ${anexo ? corSerie : cor.borda}`, borderRadius: 8, padding: "6px 8px", background: sobre ? `${corSerie}14` : cor.campo, cursor: "grab" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <span style={{ fontFamily: fonteTitulo, fontSize: 14, minWidth: 30, color: anexo ? cor.texto : cor.suave }}>{lore.codigo_exibido || "—"}</span>
        <div style={{ flex: 1, minWidth: 0 }}>{linhaArquivo(anexo, "principal", input, "Pôr arquivo")}</div>
        <button type="button" onClick={onApagar} title="Apagar este espaço" aria-label={`Apagar o espaço ${lore.codigo_exibido}`} style={{ ...icone(cor), opacity: 0.6 }}><Trash2 size={13} /></button>
      </div>
      {(lore.segunda_pagina_prevista || mecanica) && <div style={{ margin: "4px 0 0 38px" }}>{linhaArquivo(mecanica, "mecanica", inputMec, "Pôr 2ª página")}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", margin: "5px 0 0 38px" }}>
        {donos.map((id) => {
          const j = jogadores.find((x) => x.id === id);
          return j ? (
            <button key={id} type="button" onClick={() => onDonos(alternarDono(lore, id))} title={`Tirar ${j.nome}`} aria-label={`Tirar ${j.nome} de ${lore.codigo_exibido}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "1px 7px", borderRadius: 999, border: `1px solid ${corSerie}`, background: `${corSerie}22`, color: cor.texto, fontSize: 11.5, cursor: "pointer" }}>
              <Tag size={10} /> {j.nome} <XIcon size={10} />
            </button>
          ) : null;
        })}
        {livres.length > 0 && (
          <select value="" aria-label={`De quem é ${lore.codigo_exibido}`} onChange={(e) => { if (e.target.value) onDonos([...donos, e.target.value]); }}
            style={{ padding: "1px 4px", borderRadius: 6, border: `1px solid ${cor.borda}`, background: "transparent", color: cor.suave, fontSize: 11.5 }}>
            <option value="">+ de quem é</option>
            {livres.map((j) => <option key={j.id} value={j.id}>{j.nome}</option>)}
          </select>
        )}
      </div>
    </div>
  );
}
