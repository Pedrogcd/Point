// Fichas Skyfall do Dance of the Dead (07/12). Guardadas como objetos
// "ficha" nas tabelas da Mesa do DoD (dod_mesa_objetos) — sem tabela nova,
// com tempo real e já visíveis no "Falar como" da Mesa. Os testes rolam no
// chat da Mesa do DoD, falando como a ficha. Cálculos em dod/skyfall.js.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Dices, ArrowLeft, Heart, Flame, Moon, Sparkles, Shield, ScrollText, Feather, Swords, Wand2, Pencil, Check, Camera, BookOpen, Minus, Search, FileDown, X, GripHorizontal, Maximize2, ChevronDown, ChevronRight } from "lucide-react";
import AreasNaMesa from "./AreasNaMesa.jsx";
import { elementoDaHabilidade } from "../areaNaMesa.js";
import {
  ATRIBUTOS, PERICIAS, LEGADOS, MALDICOES, CLASSES, TRILHAS, NIVEL_MIN, NIVEL_MAX, ATRIBUTO_MIN, ATRIBUTO_MAX, CATARSE_MAX,
  ESCOLHAS_DE_PROFICIENCIA, pedidosDaHabilidade, magiaServeNoPedido, bonusDeProficiencia, protecao, tipoDoDano, reducaoTotal, bonusDeReducao, deslocamentoTotal, iniciativaDaFicha, pvMaximo, peMaximo, pvAtual, peAtual, grauNaPericia, bonusDaPericia, expressaoDoTeste, atributoBase, aumentosDoAtributo, ehAumentoDeAtributo, periciasAutomaticas, idiomasAutomaticos, sincronizarAptidoes, vagasDeInteligencia, escolhasDaInteligencia, equipamentoAutomatico, ATRIBUTO_MAX_COM_AUMENTO, protecoesAutomaticas, armasAutomaticas,
  rotuloDoTeste, fichaNova, normalizarFicha, nivelDaFicha, valorDoAtributo, PROTECOES_DA_CLASSE,
  pvCalculado, classeDaFicha, aptidoesDaFicha, bonusDaAptidao, dadoDeVida, progressao,
  TIPOS_DE_DANO, CAMADAS, TIPOS_DE_MODIFICACAO, ATRIBUTOS_DE_CONJURACAO, dadosValidos, bonusDeAtaque, fontesDeAcerto, expressaoDoAtaque, expressaoDoDano,
  atributoDoAtaqueComMotivo, textoDoAtributoNoChat, textoDoDanoNoChat, partesDoDano, parcelasDoDano, textoDasParcelas, detalheDaRolagem, textoDoDetalhe, partesDoAcerto, partesDoTeste, previaDasParcelas, textoDaMedia, descritoresDeTroca, temDoisModos, ehDistancia, resultadoNatural, custoTotal, motivoParaNaoUsar, textoDaHabilidadeNoChat, fontesDeCategoria, danoDaArma, alcanceDoAtaque, textoDoUso, ataqueComMods, rolagemComMods, ampliacoesAtivas, extrasDoAtaque, modsAutomaticas, valorFixo, camadaDaFicha, dobrarDados,
} from "./skyfall.js";
import { baixarPdfContinuo, LARGURA_DO_PDF } from "./pdfDaFicha.js";
import { HABILIDADES_DE_CLASSE, CLASSES_DO_CATALOGO, gruposDaClasse, habilidadeParaFicha } from "./habilidades.js";
import { HABILIDADES_DE_TRILHA, gruposDaTrilha, trilhaParaFicha, CATEGORIAS_DE_TRILHA, PAGINA_DA_TRILHA } from "./trilhas.js";
import { moverNaLista, limiteDeVolume, ESTADOS_DO_ITEM, estadoDoItem, volumeDosItens, armaduraEquipada, reducaoDaArmadura, ataquesEquipados, itemDoAtaque, mudarEstadoDoItem } from "./equipamento.js";
import { chaveIdioma, profDaClasse, escolhidosDaClasse, gravarEscolhaDaClasse, quantosDoPedido, armaDaTroca, gravarTrocaDeArma, pedidoDaTroca, nomeDaClasse, idiomasDaClasse, separarIdiomas, juntarIdiomas, sugestoesDeIdiomas, idiomasLivresDoTexto } from "./classesProf.js";
import { HABILIDADES_DE_LEGADO, MALDICOES_DO_CATALOGO, PAGINA_DO_LEGADO, gruposDoLegado, herancasDoLegado, legadoParaFicha, preencherOrigem, podeEscolherArma, TIPOS_DE_SEGREDO, porAptidaoNaFicha, tirarAptidaoDaFicha } from "./legados.js";
import { ARMAS as ARMAS_DO_LIVRO } from "./compendio.js";
import { NOMES_DOS_ANTECEDENTES, antecedentePorNome, habilidadesDoAntecedente, NOTA_DO_DINHEIRO, eventoAoTrocarAntecedente } from "./antecedentes.js";
import { maosOcupadas, pacoteInicial, porPacoteNaFicha, nomesDoPacote, escolhaDoItem, rotuloDaOpcao, CATALOGO_DE_ITENS, porItemDoCompendio } from "./equipamento.js";
import { HABILIDADES_DE_BENCAO, NOMES_DAS_DEUSAS, bencaosDaDeusa, bencaoParaFicha } from "./bencaos.js";
import { efeitosDaFicha, alternarSituacao, expirarEfeitos, EFEITOS_RECEBIDOS, EFEITOS_DE_MAGIA, quemDa, especializacoesDaFicha } from "./efeitos.js";
import { ganhoDoNivel, recursosDaClasse, resumoAutomatico, sincronizarHabilidades, sincronizarMagiasDeTalentos, escolhasDaFicha, travaDaOpcao, usosDaHabilidade, descansoDaFicha, usosAposTurno, sincronizarArmasNaturais, ARMAS_NATURAIS, tipoDaArmaNatural } from "./progressao.js";
import { magiasPrincipais, paraFicha, CAMADAS_DE_MAGIA } from "./magias.js";
import { uploadPortrait } from "../imageUpload.js";
import { ATRIBUTOS_DO_ITEM, CAMPOS_DO_ITEM, novoItemMagico, itensMagicosDaFicha, resumoDoItem } from "./itensMagicos.js";
import { ID_CAMPANHAS, normalizarCampanhas, objetoDasCampanhas, novaCampanha, renomearCampanha, excluirCampanha, fichasDaCampanha, gruposDeFichas, moverCampanha } from "./campanhas.js";
import { feraPorId, ferasDisponiveis, vagasDeCompanheiro, cargasDoCompanheiro, cargasAtuais, novoCompanheiro, companheirosParaMesa, ajustesDoCompanheiro, feraAjustada, temConexao, conexaoEm, ID_CONEXAO, FUNCOES_DE_EXPLORACAO, periciasDoDono } from "./companheiros.js";
import { FichaDaFera, CargasDoCompanheiro, FichaDaInvocacao } from "./Companheiro.jsx";
import { invocacaoPorId, invocacoesDisponiveis, podeInvocar, novaInvocacao, cargasDaInvocacao, cargasMaxDaInvocacao, invocacoesParaMesa , ferasDaInvocacao, feraDaInvocacao } from "./invocacoes.js";
import AjustarRetrato from "./AjustarRetrato.jsx";
import { RolagemNaMesa } from "../MesaView.jsx";
import { CONDICOES_SKYFALL, criarConexaoMesa, ESPACO_DOD, novoId, juntarObjeto, tirarObjeto, rolarExpressao, mensagemDeRolagem, mensagemDeFala, lerCorDoDado } from "../mesa.js";

import { C, forcarTema } from "./tema.js";
const fT = "'Cinzel', serif";
const fX = "'Spectral', serif";
const fM = "'IBM Plex Mono', monospace";
// Estilos com getters: leem a paleta na hora (o tema pode mudar).
const campo = { width: "100%", boxSizing: "border-box", padding: "7px 9px", borderRadius: 8, get border() { return `1px solid ${C.linha}`; }, get background() { return C.noite2; }, get color() { return C.osso; }, fontFamily: fX, fontSize: 14 };
const rotulo = { display: "block", fontFamily: fM, fontSize: 10.5, letterSpacing: 1, get color() { return C.ossoSuave; }, marginBottom: 3, textTransform: "uppercase" };
const sinal = (v) => (v > 0 ? `+${v}` : `${v}`);

// Espaço próprio (canal "dod-fichas") pra não dividir o canal com a Mesa.
const ESPACO_FICHAS = { ...ESPACO_DOD, canal: "dod-fichas" };

// Fichas ao vivo: carrega, assina e salva (com espera curta por ficha).
export function useFichasDod(supabase) {
  const conexao = useMemo(() => criarConexaoMesa(supabase, ESPACO_FICHAS), [supabase]);
  const [fichas, setFichas] = useState([]);
  const [campanhas, setCampanhas] = useState([]); // 15/12: seções da aba Fichas
  const [erro, setErro] = useState(null);
  const timers = useRef({});
  const apagadas = useRef(new Set()); // eco atrasado de um salvamento não ressuscita ficha apagada
  useEffect(() => {
    let vivo = true;
    async function carregar() {
      try {
        const s = await conexao.carregar();
        if (vivo) setFichas(s.objetos.filter((o) => o.tipo === "ficha").map(normalizarFicha));
        if (vivo) setCampanhas(normalizarCampanhas(s.objetos.find((o) => o.id === ID_CAMPANHAS)));
      } catch (e) { if (vivo) setErro("Não deu pra carregar as fichas."); }
    }
    carregar();
    const parar = conexao.assinar({
      // O eco de um salvamento mais antigo (o banco devolve cada gravação) não
      // pode desfazer o que foi editado depois: vale a versão mais nova.
      aoObjeto: (o) => {
        if (o.id === ID_CAMPANHAS) { setCampanhas(normalizarCampanhas(o)); return; }
        if (o.tipo !== "ficha" || apagadas.current.has(o.id)) return;
        setFichas((l) => {
          const atual = l.find((x) => x.id === o.id);
          if (atual && (Number(atual.editadoEm) || 0) > (Number(o.editadoEm) || 0)) return l;
          return juntarObjeto(l, normalizarFicha(o));
        });
      },
      aoApagarObjeto: (id) => setFichas((l) => tirarObjeto(l, id)),
      aoReconectar: carregar,
    });
    return () => { vivo = false; parar(); };
  }, [conexao]);
  function salvar(f) {
    const ficha = normalizarFicha({ ...f, editadoEm: Date.now() });
    setFichas((l) => juntarObjeto(l, ficha));
    clearTimeout(timers.current[ficha.id]);
    timers.current[ficha.id] = setTimeout(() => {
      conexao.salvarObjeto(ficha).then(() => setErro(null)).catch(() => setErro("Falhou ao salvar a ficha — tente de novo."));
    }, 400);
  }
  function salvarCampanhas(lista) {
    setCampanhas(lista);
    conexao.salvarObjeto(objetoDasCampanhas(lista)).then(() => setErro(null)).catch(() => setErro("Falhou ao salvar as campanhas — tente de novo."));
  }
  async function apagar(id) {
    // 14/12: um salvamento pendente (400 ms) não pode recriar a ficha apagada.
    clearTimeout(timers.current[id]);
    apagadas.current.add(id);
    setFichas((l) => tirarObjeto(l, id));
    try { await conexao.apagarObjeto(id); } catch (e) { setErro("Falhou ao apagar."); }
  }
  async function rolarNoChat(f, expressao, rot, { gm = false, parcelas = null, detalhe = null } = {}) {
    const r = rolarExpressao(expressao);
    if (!r) return null;
    // 11/12: decomposição ("d20: 14 + DES 3 + proficiência 2 + ...") no chat e na ficha.
    const lista = detalhe ? detalheDaRolagem(detalhe, r) : null;
    const texto = lista ? textoDoDetalhe(lista) : null;
    if (texto) r.parcelas = texto.slice(0, 300);
    // 09/12: resumo de onde vem cada parcela ("7 arma + 3 FOR + 4 Ataque Poderoso").
    else if (parcelas) { const t = parcelas(r); if (t) r.parcelas = t.slice(0, 200); }
    r.detalheTexto = texto || textoDoDetalhe(detalheDaRolagem([{ rotulo: "", expr: r.expressao }], r) || []);
    const autor = { id: `ficha:${f.id}`, nome: f.nome || "Ficha", img: f.retrato || null, tipo: "ficha" };
    const m = mensagemDeRolagem(autor, r, { rotulo: rot, gm, cor: lerCorDoDado() });
    mostrarRolagemNaFicha(m);
    try { await conexao.enviarMensagem(m); } catch (e) { setErro("A rolagem não chegou ao chat da Mesa."); }
    return r;
  }
  async function falarNoChat(f, texto, { gm = false, tipo = "emote" } = {}) {
    const autor = { id: `ficha:${f.id}`, nome: f.nome || "Ficha", img: f.retrato || null, tipo: "ficha" };
    try { await conexao.enviarMensagem(mensagemDeFala(autor, texto, { gm, tipo })); } catch (e) { setErro("A mensagem não chegou ao chat da Mesa."); }
  }
  return { fichas, campanhas, salvarCampanhas, salvar, apagar, rolarNoChat, falarNoChat, erro };
}

// 11/12: a rolagem feita na ficha aparece animada por cima dela, igual à
// Mesa (dados girando, 20/máximo e 1 natural destacados, total no fim).
const ouvintesDeRolagem = new Set();
function mostrarRolagemNaFicha(m) { for (const fn of ouvintesDeRolagem) fn(m); }
function RolagensNaFicha() {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    const fn = (m) => {
      const chave = `${m.id || Math.random()}`;
      setLista((l) => [...l.slice(-2), { ...m, _k: chave }]);
      setTimeout(() => setLista((l) => l.filter((x) => x._k !== chave)), 3300);
    };
    ouvintesDeRolagem.add(fn);
    return () => ouvintesDeRolagem.delete(fn);
  }, []);
  if (!lista.length) return null;
  return (
    <div data-so-na-tela data-rolagens-na-ficha style={{ position: "fixed", left: "50%", top: "38%", transform: "translate(-50%, -50%)", zIndex: 900, display: "grid", gap: 8, justifyItems: "center", pointerEvents: "none" }}>
      <style>{`@keyframes mesaRolaEntra { 0% { transform: translate(-160px, -60px) rotate(-620deg) scale(0.5); opacity: 0; } 55% { opacity: 1; } 75% { transform: translate(8px, 4px) rotate(18deg) scale(1.08); } 100% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; } }
@keyframes mesaRolaTotal { 0% { transform: scale(0.4); opacity: 0; } 70% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
@keyframes mesaRolaSai { from { opacity: 1; } to { opacity: 0; } }`}</style>
      {lista.map((m) => <RolagemNaMesa key={m._k} m={m} />)}
    </div>
  );
}

function Botao({ children, onClick, cor = C.vela, cheio = false, title, disabled, style }) {
  return (
    <button type="button" onClick={onClick} title={title} disabled={disabled}
      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 11px", borderRadius: 8, cursor: disabled ? "not-allowed" : "pointer",
        border: `1px solid ${cor}`, background: cheio ? cor : "transparent", color: cheio ? C.noite : cor, fontFamily: fT, fontSize: 12, letterSpacing: 0.5, opacity: disabled ? 0.5 : 1, ...style }}>
      {children}
    </button>
  );
}

function Lista({ fichas, gm, onAbrir, onNova, onApagar, campanhas = [], onCampanhas, onMover }) {
  // 15/12 (Pedro): fichas em seções de campanha. O Mestre cria, renomeia,
  // reordena e apaga campanhas e arrasta as fichas entre elas.
  const [sobre, setSobre] = useState(undefined); // id da seção sob o arraste ("" = sem campanha)
  const grupos = gruposDeFichas(fichas, campanhas);
  const criar = () => {
    const nome = window.prompt("Nome da campanha:", "");
    if (nome && nome.trim()) onCampanhas(novaCampanha(campanhas, nome, `camp-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`));
  };
  const renomear = (c) => {
    const nome = window.prompt("Novo nome da campanha:", c.nome);
    if (nome && nome.trim() && nome.trim() !== c.nome) onCampanhas(renomearCampanha(campanhas, c.id, nome));
  };
  const excluir = (c) => {
    const n = fichasDaCampanha(fichas, c.id).length;
    if (!window.confirm(`Apagar a campanha "${c.nome}"?${n ? ` As ${n} ficha(s) dela vão para "Sem campanha" (nenhuma ficha é apagada).` : ""}`)) return;
    fichasDaCampanha(fichas, c.id).forEach((f) => onMover(f.id, null));
    onCampanhas(excluirCampanha(campanhas, c.id));
  };
  const soltar = (ev, campanhaId) => {
    ev.preventDefault();
    setSobre(undefined);
    const id = ev.dataTransfer.getData("text/ficha-dod");
    if (id) onMover(id, campanhaId);
  };
  const cartao = (f) => {
          const classe = CLASSES.find((c) => c.id === f.classe);
          return (
            <div key={f.id} data-ficha-dod={f.nome} draggable={gm && campanhas.length > 0}
              onDragStart={(ev) => { ev.dataTransfer.setData("text/ficha-dod", f.id); ev.dataTransfer.effectAllowed = "move"; }}
              style={{ cursor: gm && campanhas.length > 0 ? "grab" : undefined, position: "relative", background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, overflow: "hidden" }}>
              <button type="button" onClick={() => onAbrir(f.id)} style={{ display: "flex", gap: 12, width: "100%", textAlign: "left", padding: gm ? "14px 14px 38px" : 14, border: "none", background: "transparent", color: C.osso, cursor: "pointer" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", flexShrink: 0, background: f.retrato ? `center/cover url("${f.retrato}")` : C.noite2, border: `2px solid ${C.vela}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fT, color: C.vela }}>
                  {!f.retrato && (f.nome || "?").slice(0, 1)}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: fT, fontSize: 15, letterSpacing: 1 }}>{f.nome || "Sem nome"}</div>
                  <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave }}>
                    {[f.legado, classe?.nome, f.trilha].filter(Boolean).join(" · ") || "a definir"} · nível {nivelDaFicha(f)}
                  </div>
                  <div style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, marginTop: 4 }}>
                    <span style={{ color: C.vermelho }}>PV {pvAtual(f) ?? "—"}/{pvMaximo(f) ?? "—"}</span> · <span style={{ color: C.espectro }}>PE {peAtual(f)}/{peMaximo(f)}</span>
                  </div>
                  {f.jogador && <div style={{ fontFamily: fX, fontSize: 11.5, color: C.ossoSuave, fontStyle: "italic" }}>{f.jogador}</div>}
                </div>
              </button>
              {gm && (
                <button type="button" aria-label={`Apagar ${f.nome}`} title="Apagar ficha" onClick={() => { if (window.confirm(`Apagar a ficha de ${f.nome || "Sem nome"}? Não dá para desfazer.`)) onApagar(f.id); }}
                  style={{ position: "absolute", bottom: 8, right: 8, display: "flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 7, border: `1px solid ${C.vermelho}`, background: "transparent", color: C.vermelho, cursor: "pointer", fontFamily: fM, fontSize: 10.5 }}><Trash2 size={12} /> Apagar</button>
              )}
            </div>
          );
  };
  const grade = { display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" };
  const mini = { display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 7, border: `1px solid ${C.linha}`, background: "transparent", color: C.ossoSuave, cursor: "pointer", fontFamily: fM, fontSize: 10.5 };
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontFamily: fT, letterSpacing: 2, color: C.osso, fontSize: 20 }}>Fichas</h2>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{fichas.length} personagem(ns)</span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {gm && onCampanhas && <Botao onClick={criar}><Plus size={14} /> Nova campanha</Botao>}
          <Botao onClick={onNova} cheio><Plus size={14} /> Nova ficha</Botao>
        </span>
      </div>
      {fichas.length === 0 && (
        <div style={{ padding: 24, border: `1px dashed ${C.linha}`, borderRadius: 12, color: C.ossoSuave, fontFamily: fX, fontStyle: "italic", textAlign: "center" }}>
          Nenhuma ficha ainda. Crie a primeira com “Nova ficha”.
        </div>
      )}
      {campanhas.length === 0
        ? <div style={grade}>{fichas.map(cartao)}</div>
        : grupos.map(({ campanha: c, fichas: lista }, gi) => {
          const chave = c ? c.id : "";
          const alvo = gm && sobre === chave;
          return (
            <section key={chave || "sem"} data-campanha={c ? c.nome : "sem campanha"}
              onDragOver={gm ? (ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; if (sobre !== chave) setSobre(chave); } : undefined}
              onDragLeave={gm ? (ev) => { if (!ev.currentTarget.contains(ev.relatedTarget)) setSobre(undefined); } : undefined}
              onDrop={gm ? (ev) => soltar(ev, c ? c.id : null) : undefined}
              style={{ display: "grid", gap: 10, padding: 12, borderRadius: 14, border: `1px ${alvo ? "solid" : "dashed"} ${alvo ? C.vela : C.linha}`, background: alvo ? C.noite2 : "transparent" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontFamily: fT, letterSpacing: 1.5, fontSize: 15, color: c ? C.vela : C.ossoSuave }}>{c ? c.nome : "Sem campanha"}</h3>
                <span style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>{lista.length} ficha(s)</span>
                {gm && c && (
                  <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                    <button type="button" style={mini} title="Subir" aria-label={`Subir ${c.nome}`} disabled={gi === 0} onClick={() => onCampanhas(moverCampanha(campanhas, c.id, -1))}>↑</button>
                    <button type="button" style={mini} title="Descer" aria-label={`Descer ${c.nome}`} disabled={gi === campanhas.length - 1} onClick={() => onCampanhas(moverCampanha(campanhas, c.id, 1))}>↓</button>
                    <button type="button" style={mini} title="Renomear campanha" onClick={() => renomear(c)}><Pencil size={12} /> Renomear</button>
                    <button type="button" style={{ ...mini, borderColor: C.vermelho, color: C.vermelho }} title="Apagar campanha (as fichas ficam)" onClick={() => excluir(c)}><Trash2 size={12} /> Apagar</button>
                  </span>
                )}
              </div>
              {lista.length ? <div style={grade}>{lista.map(cartao)}</div> : (
                <div style={{ padding: 14, color: C.ossoSuave, fontFamily: fX, fontStyle: "italic", fontSize: 13 }}>{gm ? "Arraste fichas para cá." : "Nenhuma ficha."}</div>
              )}
            </section>
          );
        })}
    </div>
  );
}

// ---- Ataques (07/12) -----------------------------------------------
const OPCOES_ATRIBUTO_ATAQUE = [...ATRIBUTOS.map((a) => ({ id: a.id, nome: a.sigla })), { id: "chave", nome: "Conjuração" }];
const pequeno = { width: "100%", boxSizing: "border-box", borderRadius: 8, get border() { return `1px solid ${C.linha}`; }, get background() { return C.noite2; }, get color() { return C.osso; }, fontFamily: fX, padding: "5px 7px", fontSize: 13 };

// Rola acerto e dano no chat: 20 natural = crítico (dados dobrados), 1
// natural = erro crítico (sem dano). Magia com "metade no erro" avisa no rótulo.
export async function rolarAtaqueCompleto({ f, atk, nome, vantagem, rolarNoChat, gm, metadeNoErro = false, arma = false }) {
  const r = await rolarNoChat(f, expressaoDoAtaque(f, atk, vantagem), `${nome}: acerto contra a Proteção${vantagem ? ` (${vantagem})` : ""} — ${textoDoAtributoNoChat(f, atk)}`, { gm, detalhe: partesDoAcerto(f, atk, vantagem) });
  if (!r) return null;
  const nat = resultadoNatural(r.natural);
  const detAcerto = r.detalheTexto;
  if (nat === "erro") return { acerto: r.total, natural: r.natural, nat, detAcerto };
  // 10/12: Ataque Poderoso e Ataque Especializado somam dados sozinhos.
  const extras = dadosValidos(atk.dano) ? extrasDoAtaque(f, { arma, vantagem, natural: r.natural, atk }) : [];
  const tipo = tipoDoDano(f, atk);
  const base = expressaoDoDano(f, atk, { critico: nat === "critico" });
  const expr = base && extras.length ? `${base}+${extras.map((x) => (nat === "critico" ? dobrarDados(x.dados) : x.dados)).join("+")}` : base;
  let dano = null;
  if (expr) {
    const rot = `${nome}: dano${tipo ? ` ${tipo.toLowerCase()}` : ""}${extras.length ? ` + ${extras.map((x) => x.rotulo).join(" + ")}` : ""}${nat === "critico" ? " (crítico, dados dobrados)" : ""}${metadeNoErro ? " — se errar, metade" : ""}${textoDoDanoNoChat(f, atk) ? ` — ${textoDoDanoNoChat(f, atk)}` : ""}`;
    const partes = partesDoDano(f, atk, extras, { critico: nat === "critico" });
    dano = await rolarNoChat(f, expr, rot, { gm, detalhe: partes, parcelas: (rr) => textoDasParcelas(parcelasDoDano(partes, rr)) });
  }
  return { acerto: r.total, natural: r.natural, nat, dano: dano?.total ?? null, detAcerto, detDano: dano?.detalheTexto || null };
}

function Ataques({ f, muda, rolarNoChat, gm, vantagem, onResultado }) {
  const lista = f.ataques || [];
  const { ativos, guardados } = ataquesEquipados(f);
  const mudaAtk = (id, p) => {
    const nat = "tipoDano" in p && lista.find((a) => a.id === id)?.natural;
    // Arma natural: o tipo escolhido aqui também vai para a habilidade (fonte do ataque).
    muda({ ataques: lista.map((a) => (a.id === id ? { ...a, ...p } : a)), ...(nat ? { habilidades: (f.habilidades || []).map((h) => (h.id === nat ? { ...h, tipoNatural: p.tipoDano } : h)) } : {}) });
  };
  return (
    <section aria-label="Ataques" style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 10, padding: 12, display: "grid", gap: 8, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <h3 style={{ margin: 0, fontFamily: fT, fontSize: 14, letterSpacing: 1.2, color: C.vermelho, display: "flex", alignItems: "center", gap: 6 }}><Swords size={15} /> Ataques</h3>
        <Botao onClick={() => muda({ ataques: [...lista, { id: novoId("atk"), nome: "Novo ataque", atributo: "for", proficiente: true, dano: "1d8", tipoDano: "Cortante", alcance: "1,5 m" }] })} style={{ marginLeft: "auto" }}><Plus size={13} /> Ataque</Botao>
      </div>
      {ativos.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>{guardados.length ? "Nenhuma arma equipada." : "Nenhum ataque ainda."}</div>}
      {guardados.length > 0 && (
        <div data-ataques-guardados style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>
          não equipadas:
          {guardados.map((a) => { const x = itemDoAtaque(f, a); return <button key={a.id} type="button" aria-label={`Equipar ${a.nome}`} title="Equipar (Inventário)" onClick={() => muda(mudarEstadoDoItem(f, x.id, "equipado", novoId))} style={estiloChip(false, false)}>{a.nome} · equipar</button>; })}
        </div>
      )}
      {ativos.map((a0) => {
        const a = { ...a0, arma: true }; // ataques da lista são com arma (Estado de Fluidez etc.)
        const valido = dadosValidos(a.dano);
        return (
          <div key={a.id} data-ataque={a.nome} style={{ display: "grid", gap: 5, background: C.noite2, borderRadius: 8, padding: 7 }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input aria-label="Nome do ataque" value={a.nome} onChange={(e) => mudaAtk(a.id, { nome: e.target.value })} style={{ ...pequeno, flex: 1, minWidth: 0, fontFamily: fT }} />
              <Botao cheio cor={C.vermelho} title={`${expressaoDoAtaque(f, a, vantagem)} / dano ${expressaoDoDano(f, a) || "—"}`}
                onClick={async () => onResultado({ nome: a.nome, ...(await rolarAtaqueCompleto({ f, atk: a, nome: a.nome, vantagem, rolarNoChat, gm, arma: true })) })}>
                <Dices size={13} /> {sinal(bonusDeAtaque(f, a))}
              </Botao>
              <button type="button" aria-label={`Remover ${a.nome}`} onClick={() => muda({ ataques: lista.filter((x) => x.id !== a.id) })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={13} /></button>
            </div>
            <div style={{ display: "grid", gap: 5, gridTemplateColumns: "repeat(auto-fit, minmax(min(64px, 100%), 1fr))", alignItems: "center" }}>
              <select aria-label="Atributo do ataque" value={a.atributo} onChange={(e) => mudaAtk(a.id, { atributo: e.target.value, atributoManual: true })} style={pequeno}>
                {OPCOES_ATRIBUTO_ATAQUE.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
              </select>
              <label title="Proficiente com a arma" style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 3 }}>
                <input type="checkbox" checked={!!a.proficiente} onChange={(e) => mudaAtk(a.id, { proficiente: e.target.checked })} aria-label="Proficiente" /> prof
              </label>
              <input aria-label="Dados de dano" value={a.dano} onChange={(e) => mudaAtk(a.id, { dano: e.target.value })} placeholder="1d8" style={{ ...pequeno, borderColor: valido ? C.linha : C.vermelho, fontFamily: fM }} />
              <select aria-label="Tipo de dano" value={a.tipoDano || ""} onChange={(e) => mudaAtk(a.id, { tipoDano: e.target.value })} style={pequeno}>
                <option value="">—</option>{TIPOS_DE_DANO.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input aria-label="Alcance" value={a.alcance || ""} onChange={(e) => mudaAtk(a.id, { alcance: e.target.value })} placeholder="alcance" style={pequeno} />
            </div>
            {(() => {
              const bon = fontesDeAcerto(f, a);
              const cat = fontesDeCategoria(f, a);
              const alc = alcanceDoAtaque(f, a);
              // 13/12: desarmado do Combate Desarmado (ou do Punhos de Ferro) precisa de uma mão livre.
              const fontesMao = (f.habilidades || []).filter((h) => h.catalogo === "cls-combate-desarmado" || h.catalogo === "tri-pugilista-punhos-de-ferro").map((h) => h.nome);
              const maoLivre = a.natural === "desarmado" && fontesMao.length > 0;
              const maos = maoLivre ? maosOcupadas(f) : null;
              const aviso = maoLivre && (
                <div data-mao-livre={maos.total >= 2 ? "ocupadas" : "ok"} style={{ fontFamily: fM, fontSize: 10.5, color: maos.total >= 2 ? C.vermelho : C.ossoSuave }}>
                  precisa de uma mão livre ({[...new Set(fontesMao)].join(", ")}){maos.total >= 2 ? ` — as duas mãos estão ocupadas: ${maos.itens.join(", ")}` : ""}
                </div>
              );
              const extra0 = (cat.length || alc) && (
                <div data-ajuste-do-ataque={a.nome} style={{ fontFamily: fM, fontSize: 10.5, color: C.vela }}>
                  {cat.length > 0 && <span data-dano-subido>dano {danoDaArma(f, a)} ({cat.join(", ")})</span>}
                  {cat.length > 0 && alc && " · "}
                  {alc && <span data-alcance-efetivo>alcance {alc.texto} ({alc.fontes.join(", ")})</span>}
                </div>
              );
              const extra = (extra0 || aviso) ? <>{aviso}{extra0}</> : null;
              if (extra && bon.length) return <>{extra}<div data-acerto-de={a.nome} style={{ fontFamily: fM, fontSize: 10.5, color: C.vela }}>acerto: {bon.map((x) => `${sinal(x.valor)} ${x.nome}`).join(" · ")}</div></>;
              if (extra) return extra;
              return bon.length ? <div data-acerto-de={a.nome} style={{ fontFamily: fM, fontSize: 10.5, color: C.vela }}>acerto: {bon.map((x) => `${sinal(x.valor)} ${x.nome}`).join(" · ")}</div> : null;
            })()}
            {(() => {
              const sig = (id) => ATRIBUTOS.find((x) => x.id === id)?.sigla || String(id).toUpperCase();
              const u = atributoDoAtaqueComMotivo(f, a);
              const d = atributoDoAtaqueComMotivo(f, a, { dano: true });
              const escolhido = a.atributo === "chave" ? (f.atributoConjuracao || "int") : a.atributo;
              const podeAuto = descritoresDeTroca(a).length || descritoresDeTroca(a, { dano: true }).length;
              const chip = (on) => ({ padding: "1px 6px", borderRadius: 6, fontFamily: fM, fontSize: 10.5, cursor: "pointer", border: `1px solid ${on ? C.vela : C.linha}`, background: on ? C.vela : "transparent", color: on ? C.noite : C.ossoSuave });
              const mostra = u.motivo || u.atributo !== escolhido || d.atributo !== u.atributo || temDoisModos(a);
              if (!mostra) return null;
              return (
                <div data-atributo-usado={u.atributo} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontFamily: fM, fontSize: 10.5, color: C.vela }}>
                  {temDoisModos(a) && ["corpo", "distancia"].map((m) => (
                    <button key={m} type="button" aria-pressed={(ehDistancia(a) ? "distancia" : "corpo") === m} aria-label={`${a.nome}: ${m === "corpo" ? "corpo a corpo" : "à distância (arremesso)"}`}
                      onClick={() => mudaAtk(a.id, { modo: m })} style={chip((ehDistancia(a) ? "distancia" : "corpo") === m)}>{m === "corpo" ? "corpo a corpo" : "arremesso"}</button>
                  ))}
                  <span>usa {sig(u.atributo)} ({sinal(valorDoAtributo(f, u.atributo))}){u.motivo ? ` — ${u.motivo}` : ""}</span>
                  {d.atributo !== u.atributo && <span>· dano com {sig(d.atributo)} ({sinal(valorDoAtributo(f, d.atributo))}){d.motivo && d.motivo !== u.motivo ? ` — ${d.motivo}` : ""}</span>}
                  {podeAuto && a.atributoManual ? <button type="button" onClick={() => mudaAtk(a.id, { atributoManual: false })} style={chip(false)} title="Volta a usar sozinho o maior entre FOR e DES">automático</button> : null}
                  {podeAuto && !a.atributoManual ? <span style={{ color: C.ossoSuave }}>(troque no seletor para escolher)</span> : null}
                </div>
              );
            })()}
            <input aria-label={`Descritores de ${a.nome}`} value={a.descritores || ""} onChange={(e) => mudaAtk(a.id, { descritores: e.target.value })} placeholder="descritores" style={{ ...pequeno, fontSize: 12, padding: "3px 7px", color: C.ossoSuave }} />
          </div>
        );
      })}
      <div style={{ fontFamily: fM, fontSize: 9.5, color: C.ossoSuave }}>Corpo a corpo: prof. + FOR · à distância: prof. + DES · ataque vs Proteção de DES do alvo · 20 natural dobra os dados</div>
    </section>
  );
}

// ---- Habilidades e magias (07/12) -----------------------------------
function EditarHabilidade({ h, onSalvar, onCancelar }) {
  const [d, setD] = useState(() => ({ modificacoes: [], ...h }));
  const set = (p) => setD((x) => ({ ...x, ...p }));
  const atk = d.ataque || null;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "minmax(140px, 2fr) 120px 130px 90px" }}>
        <input aria-label="Nome da habilidade" value={d.nome} onChange={(e) => set({ nome: e.target.value })} style={pequeno} placeholder="Nome" />
        <select aria-label="Tipo" value={d.tipo} onChange={(e) => set({ tipo: e.target.value })} style={pequeno}>
          <option value="habilidade">Habilidade</option><option value="magia">Magia</option>
        </select>
        {d.tipo === "magia" ? (
          <select aria-label="Camada" value={d.camada || ""} onChange={(e) => set({ camada: e.target.value })} style={pequeno}>
            <option value="">camada —</option>{CAMADAS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        ) : <span />}
        <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 4 }}>
          PE <input aria-label="Custo em PE" type="number" min={0} value={d.custo ?? 0} onChange={(e) => set({ custo: Math.max(0, Number(e.target.value) || 0) })} style={{ ...pequeno, width: 56 }} />
        </label>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <div role="group" aria-label="Execução" style={{ display: "flex", gap: 3 }}>
          {EXECUCOES.map(([id, nome]) => <button key={id} type="button" title={nome} aria-pressed={d.execucao === id} onClick={() => set({ execucao: d.execucao === id ? "" : id })}
            style={{ width: 26, height: 24, borderRadius: 5, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${d.execucao === id ? C.vela : C.linha}`, background: d.execucao === id ? C.vela : "transparent", color: d.execucao === id ? C.noite : C.ossoSuave }}>{id}</button>)}
        </div>
        <div role="group" aria-label="Origem" style={{ display: "flex", gap: 3 }}>
          {ORIGENS_HAB.map((id) => <button key={id} type="button" aria-pressed={d.origem === id} onClick={() => set({ origem: d.origem === id ? "" : id })}
            style={{ padding: "0 6px", height: 24, borderRadius: 5, cursor: "pointer", fontFamily: fM, fontSize: 10.5, border: `1px solid ${d.origem === id ? C.espectro : C.linha}`, background: d.origem === id ? `${C.espectro}33` : "transparent", color: d.origem === id ? C.espectro : C.ossoSuave }}>{id}</button>)}
        </div>
        <input aria-label="Descritores da habilidade" value={d.descritores || ""} onChange={(e) => set({ descritores: e.target.value })} placeholder="descritores (ATAQUE, VOZ…)" style={{ ...pequeno, flex: 1, minWidth: 140 }} />
      </div>
      <div style={{ display: "grid", gap: 6, gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))" }}>
        {[["alcance", "Alcance"], ["alvo", "Alvo"], ["duracao", "Duração"], ["ataqueTexto", "Ataque (atr. vs prot.)"], ["gatilho", "Gatilho (reação)"], ["pagina", "Página"]].map(([k, t]) => (
          <input key={k} aria-label={t} value={d[k] || ""} onChange={(e) => set({ [k]: e.target.value })} placeholder={t} style={pequeno} />
        ))}
      </div>
      <input aria-label="Acerto" value={d.acerto || ""} onChange={(e) => set({ acerto: e.target.value })} placeholder="Acerto" style={pequeno} />
      <input aria-label="Erro" value={d.erro || ""} onChange={(e) => set({ erro: e.target.value })} placeholder="Erro" style={pequeno} />
      <textarea aria-label="Efeito" value={d.efeito || ""} onChange={(e) => set({ efeito: e.target.value })} rows={3} placeholder="Efeito (o que a habilidade faz)" style={{ ...pequeno, resize: "vertical" }} />
      <label style={{ fontFamily: fM, fontSize: 11.5, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 5 }}>
        <input type="checkbox" checked={!!atk} onChange={(e) => set({ ataque: e.target.checked ? { atributo: d.tipo === "magia" ? "chave" : "for", proficiente: true, dano: "1d6", tipoDano: "", metadeNoErro: d.tipo === "magia" } : null })} /> Faz ataque com dano
      </label>
      {atk && (
        <div style={{ display: "grid", gap: 6, gridTemplateColumns: "100px 70px 90px minmax(100px, 1fr) auto", alignItems: "center" }}>
          <select aria-label="Atributo do ataque da habilidade" value={atk.atributo} onChange={(e) => set({ ataque: { ...atk, atributo: e.target.value } })} style={pequeno}>
            {OPCOES_ATRIBUTO_ATAQUE.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
          <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}><input type="checkbox" checked={!!atk.proficiente} onChange={(e) => set({ ataque: { ...atk, proficiente: e.target.checked } })} /> prof</label>
          <input aria-label="Dano da habilidade" value={atk.dano || ""} onChange={(e) => set({ ataque: { ...atk, dano: e.target.value } })} style={{ ...pequeno, fontFamily: fM, borderColor: !atk.dano || dadosValidos(atk.dano) ? C.linha : C.vermelho }} placeholder="2d6" />
          <select aria-label="Tipo de dano da habilidade" value={atk.tipoDano || ""} onChange={(e) => set({ ataque: { ...atk, tipoDano: e.target.value } })} style={pequeno}>
            <option value="">—</option>{TIPOS_DE_DANO.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}><input type="checkbox" checked={!!atk.metadeNoErro} onChange={(e) => set({ ataque: { ...atk, metadeNoErro: e.target.checked } })} /> metade no erro</label>
        </div>
      )}
      <div style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, letterSpacing: 1 }}>MODIFICAÇÕES</div>
      {(d.modificacoes || []).map((m) => (
        <div key={m.id} style={{ display: "grid", gap: 6, gridTemplateColumns: "minmax(110px, 1fr) 110px 70px minmax(140px, 2fr) auto", alignItems: "center" }}>
          <input aria-label="Nome da modificação" value={m.nome} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, nome: e.target.value } : x)) })} style={pequeno} />
          <select aria-label="Tipo da modificação" value={m.tipo || "ADICIONA"} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, tipo: e.target.value } : x)) })} style={pequeno}>
            {TIPOS_DE_MODIFICACAO.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input aria-label="Custo da modificação" type="number" min={0} value={m.custo ?? 1} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, custo: Math.max(0, Number(e.target.value) || 0) } : x)) })} style={pequeno} />
          <input aria-label="Efeito da modificação" value={m.efeito || ""} onChange={(e) => set({ modificacoes: d.modificacoes.map((x) => (x.id === m.id ? { ...x, efeito: e.target.value } : x)) })} style={pequeno} placeholder="efeito" />
          <button type="button" aria-label="Remover modificação" onClick={() => set({ modificacoes: d.modificacoes.filter((x) => x.id !== m.id) })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={12} /></button>
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Botao cor={C.ossoSuave} onClick={() => set({ modificacoes: [...(d.modificacoes || []), { id: novoId("mod"), nome: "Modificação", tipo: "ADICIONA", custo: 1, efeito: "" }] })}><Plus size={12} /> Modificação</Botao>
        <Botao cor={C.ossoSuave} onClick={onCancelar} style={{ marginLeft: "auto" }}>Cancelar</Botao>
        <Botao cheio onClick={() => onSalvar({ ...d, nome: (d.nome || "").trim() || "Sem nome" })}><Check size={13} /> Salvar</Botao>
      </div>
    </div>
  );
}

// 09/12: escolhas do livro. Onde a ficha fala de uma escolha (Talento
// Adquirido, Estilo de Combate, Façanhas, Especialidade, Tradição, Talento de
// Legado, listas da trilha…), um botão abre as opções; escolher põe a
// habilidade na ficha, e "Tirar" tira.
function EscolhaDoLivro({ f, muda, vaga }) {
  const [aberta, setAberta] = useState(false);
  const k = vaga.escolhidas.length;
  const falta = vaga.quantos ? k < vaga.quantos : k === 0;
  return (
    <>
      <button type="button" data-escolha={vaga.id} aria-label={`Escolher: ${vaga.rotulo}`} onClick={() => setAberta(true)}
        title={falta ? "Clique para ver as opções do livro" : "Ver ou trocar a escolha"}
        style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 12, cursor: "pointer", fontFamily: fM, fontSize: 11,
          border: `1px solid ${falta ? C.vela : C.linha}`, background: falta ? `${C.vela}26` : "transparent", color: falta ? C.vela : C.ossoSuave }}>
        {falta ? <Plus size={11} /> : <Check size={11} />} {vaga.rotulo.replace(/ \(.*\)$/, "")}{vaga.quantos ? ` ${k}/${vaga.quantos}` : k ? ` (${k})` : ""}
      </button>
      {aberta && <PainelDeEscolha f={f} muda={muda} vaga={vaga} onFechar={() => setAberta(false)} />}
    </>
  );
}
function PainelDeEscolha({ f, muda, vaga, onFechar }) {
  const [busca, setBusca] = useState("");
  const lista = f.habilidades || [];
  const naFicha = new Set(lista.map((x) => x.catalogo).filter(Boolean));
  const sem = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = sem(busca.trim());
  const opcoes = vaga.opcoes.filter((o) => !q || sem(`${o.h.nome} ${o.h.efeito || ""} ${o.h.acerto || ""}`).includes(q))
    .map((o) => ({ ...o, trava: travaDaOpcao(f, o.h) })).sort((a, b) => !!a.trava - !!b.trava);
  const origem = (h) => (h.trilha ? `${h.trilha} · ${h.grupo}` : h.legado ? `${h.legado} · ${h.grupo}` : CLASSES_DO_CATALOGO.find((c) => c.id === h.classe)?.nome ? `${CLASSES_DO_CATALOGO.find((c) => c.id === h.classe).nome} · ${h.grupo}` : h.grupo);
  const k = vaga.escolhidas.length;
  const cheia = vaga.quantos && k >= vaga.quantos;
  const por = (o) => muda({ habilidades: [...lista, o.paraFicha(o.h, novoId)] });
  const tirar = (o) => muda({ habilidades: lista.filter((x) => x.catalogo !== o.h.id) });
  return (
    <div onClick={onFechar} style={{ position: "fixed", inset: 0, zIndex: 950, background: "#0009", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-label={vaga.rotulo} data-painel-escolha={vaga.id} onClick={(e) => e.stopPropagation()}
        style={{ width: "min(640px, 100%)", maxHeight: "86vh", display: "flex", flexDirection: "column", gap: 8, background: C.noite2, border: `1px solid ${C.vela}`, borderRadius: 12, padding: 12, boxSizing: "border-box", boxShadow: "0 18px 50px #000a" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <strong style={{ fontFamily: fT, fontSize: 14, color: C.vela, letterSpacing: 0.8, flex: 1 }}>{vaga.rotulo}</strong>
          <span style={{ fontFamily: fM, fontSize: 11.5, color: cheia ? C.vela : C.ossoSuave }}>{vaga.quantos ? `${k} de ${vaga.quantos}` : `${k} escolhida${k === 1 ? "" : "s"}`}</span>
          <Botao cor={C.ossoSuave} onClick={onFechar}>Fechar</Botao>
        </div>
        {vaga.opcoes.length > 6 && (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <Search size={14} color={C.ossoSuave} />
            <input aria-label="Buscar opção" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar…" style={{ ...pequeno, flex: 1 }} />
          </div>
        )}
        <div style={{ display: "grid", gap: 5, overflowY: "auto", minHeight: 0 }}>
          {opcoes.map((o) => {
            const h = o.h;
            const tem = naFicha.has(h.id);
            const prereq = /Pré-requisito[^.]*\./.exec(h.especial || "")?.[0];
            const trava = o.trava;
            return (
              <div key={h.id} data-opcao={h.id} data-travada={trava ? "" : undefined} style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "6px 8px", borderRadius: 8, border: `1px solid ${tem ? C.vela : C.linha}`, background: tem ? `${C.vela}14` : "transparent", opacity: trava && !tem ? 0.55 : 1 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: fT, fontSize: 13, color: C.osso }}>{h.nome} <span style={{ fontFamily: fM, fontSize: 10.5, color: C.vela }}>{h.passiva ? "passiva" : `${h.custo} PE${h.execucao ? ` · ${(EXECUCOES.find((e) => e[0] === h.execucao) || [])[1]}` : ""}`} · p. {h.pagina}</span></div>
                  <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, marginTop: 1 }}>{origem(h)}</div>
                  <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, marginTop: 2, lineHeight: 1.4 }}>{h.efeito || [h.ataqueTexto, h.acerto].filter(Boolean).join(": ")}</div>
                  {prereq && !trava && <div style={{ fontFamily: fX, fontSize: 12, color: C.ossoSuave, marginTop: 2 }}>✓ {prereq}</div>}
                  {trava && <div data-motivo-trava style={{ fontFamily: fX, fontSize: 12, color: C.sangue, marginTop: 2 }}>🔒 {trava}</div>}
                </div>
                {trava && !tem
                  ? <Botao cor={C.ossoSuave} disabled title={trava}>🔒 Travada</Botao>
                  : tem
                  ? <Botao cor={C.ossoSuave} onClick={() => tirar(o)} title="Tirar da ficha"><Trash2 size={12} /> Tirar</Botao>
                  : <Botao cheio={!cheia} onClick={() => por(o)} title={cheia ? "A vaga já está completa, mas dá para pôr mesmo assim" : "Pôr na ficha"}><Plus size={12} /> Escolher</Botao>}
              </div>
            );
          })}
          {opcoes.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhuma opção com essa busca.</div>}
        </div>
      </div>
    </div>
  );
}
// 11/12: arma escolhida da Especialização em Arma (+2 nos ATAQUES com ela).
function ArmaDaEspecializacao({ f, h, muda }) {
  const lista = f.habilidades || [];
  const naFicha = [...new Set((f.ataques || []).map((a) => String(a.nome || "").trim()).filter(Boolean))];
  const doLivro = ARMAS_DO_LIVRO.flatMap((g) => g.itens.map((x) => x.nome)).filter((n) => !naFicha.some((x) => x.toLowerCase() === n.toLowerCase()));
  const outras = especializacoesDaFicha(f).filter((x) => x.id !== h.id && x.armaEscolhida).map((x) => x.armaEscolhida.toLowerCase());
  const valor = h.armaEscolhida || "";
  const temAtaque = !valor || naFicha.some((x) => x.toLowerCase() === valor.toLowerCase());
  const repetida = valor && outras.includes(valor.toLowerCase());
  const escolher = (v) => muda({ habilidades: lista.map((x) => (x.id === h.id ? { ...x, armaEscolhida: v } : x)) });
  return (
    <div data-especializacao style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 6, fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>
      <span>Arma escolhida:</span>
      <select aria-label="Arma da Especialização" value={valor} onChange={(e) => escolher(e.target.value)} style={{ ...pequeno, width: "auto", borderColor: valor ? C.vela : C.vermelho }}>
        <option value="">— escolha —</option>
        {naFicha.length > 0 && <optgroup label="Ataques da ficha">{naFicha.map((n) => <option key={n} value={n}>{n}</option>)}</optgroup>}
        <optgroup label="Armas do livro">{doLivro.map((n) => <option key={n} value={n}>{n}</option>)}</optgroup>
      </select>
      {valor ? <span style={{ color: C.vela }}>+2 nos ataques com {valor}</span> : <span style={{ color: C.vermelho }}>sem arma, não soma</span>}
      {valor && !temAtaque && <span>(ainda não há ataque com esse nome na Face)</span>}
      {repetida && <span style={{ color: C.vermelho }}>já escolhida em outra cópia (repetível só para outras armas)</span>}
    </div>
  );
}
function EscolhasDoLivro({ f, muda, filtro = () => true, vazio = null }) {
  const vagas = escolhasDaFicha(f).filter(filtro);
  if (!vagas.length) return vazio;
  return (
    <span data-escolhas style={{ display: "inline-flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
      {vagas.map((v) => <EscolhaDoLivro key={v.id} f={f} muda={muda} vaga={v} />)}
    </span>
  );
}

// 09/12: proficiências "à sua escolha" do legado/herança/talento (Arcanum
// de Khulan, Conexão com o Ânima, armas marciais…): botões no cartão e na
// Origem; a escolha fica na habilidade (h.escolhas) e a ficha soma sozinha.
const NOMES_DE_ARMAS = (grupo) => (ARMAS_DO_LIVRO.find((g) => g.grupo === grupo)?.itens || []).map((a) => a.nome);
function SeletorDeArma({ p, sel, aoEscolher, rotulo, deFogo }) {
  const marciais = p.soRegional ? [] : NOMES_DE_ARMAS("Armas marciais");
  const regionais = NOMES_DE_ARMAS("Armas regionais");
  const fogo = deFogo ? NOMES_DE_ARMAS("Armas de fogo") : [];
  const extras = p.extras || [];
  const grupoDe = (n) => (extras.includes(n) ? "extra" : regionais.includes(n) || fogo.includes(n) ? "regional" : "marcial");
  const livres = [["Armas marciais", marciais], ["Armas regionais", regionais], ["Armas de fogo", fogo], ["Outras", extras]]
    .map(([g, nomes]) => [g, nomes.filter((n) => !sel.includes(n) && podeEscolherArma(p, sel, n, grupoDe(n), grupoDe))]).filter(([, nomes]) => nomes.length);
  if (!livres.length) return null;
  return (
    <select aria-label={rotulo} value="" onChange={(e) => e.target.value && aoEscolher(e.target.value)} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}>
      <option value="">+ escolher…</option>
      {livres.map(([g, nomes]) => <optgroup key={g} label={g}>{nomes.map((n) => <option key={n} value={n}>{n}</option>)}</optgroup>)}
    </select>
  );
}

// Segredos Guardados (Kishin Corvo): duas escolhas na vida, sem repetir o tipo.
function EscolhaDeSegredos({ f, muda, h, p, chip }) {
  const [tipo, setTipo] = useState("");
  const [truque, setTruque] = useState("");
  const lista = f.habilidades || [];
  const sel = (Array.isArray(h.escolhas?.[p.id]) ? h.escolhas[p.id] : []).filter((x) => x && x.tipo);
  const usados = sel.map((x) => x.tipo);
  const cheio = sel.length >= p.quantos;
  const nomeDoTipo = (t) => TIPOS_DE_SEGREDO.find(([id]) => id === t)?.[1] || t;
  const jaTem = new Set(lista.map((x) => x.catalogo).filter(Boolean));
  const magiasDe = (camada) => magiasPrincipais().filter((m) => m.camada === camada && !jaTem.has(m.id));
  function gravar(novaSel, habilidades) {
    muda({ habilidades: habilidades.map((x) => (x.id === h.id ? { ...x, escolhas: { ...(x.escolhas || {}), [p.id]: novaSel } } : x)) });
  }
  function escolher(t, valor) {
    let habs = lista;
    if (t === "magia" || t === "truques") {
      const nomes = Array.isArray(valor) ? valor : [valor];
      const novas = nomes.flatMap((id) => { const m = magiasPrincipais().find((x) => x.id === id); return m ? paraFicha(m, novoId).map((x) => ({ ...x, segredoDe: `${h.id}:${t}` })) : []; });
      habs = [...lista, ...novas];
    }
    gravar([...sel, { tipo: t, valor }], habs);
    setTipo(""); setTruque("");
  }
  function tirar(i) {
    const s = sel[i];
    const habs = lista.filter((x) => x.segredoDe !== `${h.id}:${s.tipo}`);
    gravar(sel.filter((_, j) => j !== i), habs);
  }
  const rotuloDoValor = (s) => {
    const nomes = (Array.isArray(s.valor) ? s.valor : [s.valor]).map((v) => (s.tipo === "protecao" ? ATRIBUTOS.find((a) => a.id === v)?.sigla : magiasPrincipais().find((m) => m.id === v)?.nome || v));
    const curto = { magia: "Magia", truques: "Truques", pericia: "Perícia", protecao: "Proteção", arma: "Arma" }[s.tipo] || s.tipo;
    return `${curto}: ${nomes.join(", ")}`;
  };
  const opt = (v, n) => <option key={v} value={v}>{n}</option>;
  let escolhaDoValor = null;
  const rot = `${p.rotulo} — ${nomeDoTipo(tipo)}`;
  if (tipo === "magia") escolhaDoValor = <select aria-label={rot} value="" onChange={(e) => e.target.value && escolher("magia", e.target.value)} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}><option value="">+ magia superficial…</option>{magiasDe("Superficial").map((m) => opt(m.id, m.nome))}</select>;
  if (tipo === "truques") escolhaDoValor = <select aria-label={rot} value="" onChange={(e) => { const v = e.target.value; if (!v) return; if (truque && truque !== v) escolher("truques", [truque, v]); else setTruque(v); }} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}><option value="">{truque ? `+ 2º truque (1º: ${magiasPrincipais().find((m) => m.id === truque)?.nome})…` : "+ 1º truque…"}</option>{magiasDe("Truque").filter((m) => m.id !== truque).map((m) => opt(m.id, m.nome))}</select>;
  if (tipo === "pericia") escolhaDoValor = <select aria-label={rot} value="" onChange={(e) => e.target.value && escolher("pericia", e.target.value)} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}><option value="">+ perícia…</option>{PERICIAS.map((n) => opt(n, n))}</select>;
  if (tipo === "protecao") escolhaDoValor = <select aria-label={rot} value="" onChange={(e) => e.target.value && escolher("protecao", e.target.value)} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}><option value="">+ Proteção…</option>{ATRIBUTOS.map((a) => opt(a.id, a.sigla))}</select>;
  if (tipo === "arma") escolhaDoValor = <SeletorDeArma p={{ soRegional: true }} sel={[]} deFogo rotulo={rot} aoEscolher={(v) => escolher("arma", v)} />;
  return (
    <>
      {sel.map((s, i) => <button key={i} type="button" aria-pressed aria-label={`Tirar segredo ${rotuloDoValor(s)}`} title="Clique para tirar" onClick={() => tirar(i)} style={chip(true, false)}>{rotuloDoValor(s)} ×</button>)}
      {!cheio && TIPOS_DE_SEGREDO.filter(([t]) => !usados.includes(t)).map(([t, nome]) => (
        <button key={t} type="button" aria-pressed={tipo === t} aria-label={`${p.rotulo}: ${nome}`} onClick={() => { setTipo(tipo === t ? "" : t); setTruque(""); }} style={chip(tipo === t, false)}>{nome}</button>
      ))}
      {!cheio && escolhaDoValor}
    </>
  );
}

function EscolhaDeAptidoes({ f, muda, h, p, sel, gravarComPatch, chip }) {
  const [texto, setTexto] = useState("");
  const cheio = sel.length >= p.quantos;
  function por() {
    const n = texto.trim();
    if (!n || sel.some((x) => x.toLowerCase() === n.toLowerCase())) return;
    const linhas = porAptidaoNaFicha(f, n);
    if (!linhas) { alert("Não há linha de Aptidão livre na ficha."); return; }
    gravarComPatch([...sel, n], { aptidoesLista: linhas });
    setTexto("");
  }
  return (
    <>
      {sel.map((v) => <button key={v} type="button" aria-pressed aria-label={`Tirar aptidão ${v}`} title="Clique para tirar" onClick={() => gravarComPatch(sel.filter((x) => x !== v), { aptidoesLista: tirarAptidaoDaFicha(f, v) })} style={chip(true, false)}>{v} ×</button>)}
      {!cheio && (
        <>
          <input aria-label={p.rotulo} value={texto} placeholder="ex.: Forja, Navegação" onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && por()} style={{ ...pequeno, width: 130, padding: "2px 4px" }} />
          <button type="button" onClick={por} disabled={!texto.trim()} style={chip(false, !texto.trim())}>Pôr</button>
        </>
      )}
    </>
  );
}

// 11/12: escolhas de perícia/Proteção/opção da classe (f.escolhasClasse).
function EscolhasDaClasse({ f, muda }) {
  const prof = profDaClasse(f);
  if (!prof) return null;
  const chip = estiloChip;
  const fixas = [...prof.pericias, ...prof.protecoes.map((x) => `Proteção ${ATRIBUTOS.find((a) => a.id === x)?.sigla}`), ...prof.aptidoes.map((x) => `Aptidão (${x})`)];
  return (
    <div data-escolhas-classe={f.classe} style={{ display: "grid", gap: 5 }}>
      {fixas.length > 0 && <div style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>✓ {nomeDaClasse(f.classe)} (fixas): {fixas.join(", ")}</div>}
      {prof.pedidos.map((p) => {
        const q = quantosDoPedido(f, p);
        const sel = escolhidosDaClasse(f, p.id).slice(0, q);
        const cheio = sel.length >= q;
        const gravar = (v) => muda(gravarEscolhaDaClasse(f, p.id, v));
        const rot = q === p.quantos ? p.rotulo : `${p.rotulo.replace(/\d+ perícias?/, `${q} ${q === 1 ? "perícia" : "perícias"}`)} (1 trocada por arma)`;
        return (
          <div key={p.id} data-pedido={`classe:${p.id}`} style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontFamily: fM, fontSize: 10.5, color: cheio ? C.ossoSuave : C.vela }}>{cheio ? "✓ " : "Escolha — "}{rot} ({sel.length}/{q}):</span>
            <ChipsDoPedido p={{ ...p, quantos: q }} sel={sel} gravar={gravar} chip={chip} unico={p.tipo === "opcao"} />
          </div>
        );
      })}
      {pedidoDaTroca(prof) && (
        <div data-troca-de-pericia style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>Opcional — trocar 1 perícia por arma de fogo ou regional (exótica):</span>
          {armaDaTroca(f)
            ? <button type="button" aria-pressed aria-label={`Desfazer troca: ${armaDaTroca(f)}`} title="Clique para desfazer a troca" onClick={() => muda(gravarTrocaDeArma(f, null))} style={chip(true, false)}>{armaDaTroca(f)} ×</button>
            : <SeletorDeArma p={{ soRegional: true }} sel={[]} deFogo rotulo={`${nomeDaClasse(f.classe)}: trocar 1 perícia por arma`} aoEscolher={(v) => muda(gravarTrocaDeArma(f, v))} />}
        </div>
      )}
    </div>
  );
}
const estiloChip = (marcado, desab) => ({ padding: "2px 7px", borderRadius: 6, fontFamily: fM, fontSize: 11, cursor: desab ? "not-allowed" : "pointer", opacity: desab ? 0.4 : 1,
  border: `1px solid ${marcado ? C.vela : C.linha}`, background: marcado ? C.vela : "transparent", color: marcado ? C.noite : C.osso });
function ChipsDoPedido({ p, sel, gravar, chip, unico = false }) {
  const cheio = p.quantos && sel.length >= p.quantos;
  const opcoes = p.opcoes || (p.tipo === "pericia" ? PERICIAS : ATRIBUTOS.map((a) => a.id));
  return opcoes.map((v) => {
    const marcado = sel.includes(v);
    const desab = !marcado && cheio && !unico;
    const nome = p.tipo === "protecao" ? ATRIBUTOS.find((a) => a.id === v)?.sigla : v;
    const clicar = () => gravar(marcado ? sel.filter((x) => x !== v) : unico ? [v] : [...sel, v]);
    return <button key={v} type="button" aria-pressed={marcado} disabled={desab} aria-label={`${p.rotulo}: ${nome}`} onClick={clicar} style={chip(marcado, desab)}>{nome}</button>;
  });
}

// 11/12: num só lugar, tudo que dá proficiência "à escolha": classe,
// antecedente, legado, herança, talentos. O que for escolhido já marca a ficha.
function PainelDeEscolhas({ f, muda }) {
  const comPedidos = (f.habilidades || []).filter((h) => ESCOLHAS_DE_PROFICIENCIA[h.catalogo]);
  const temClasse = !!profDaClasse(f);
  const temInt = vagasDeInteligencia(f) > 0 || (f.escolhasInt || []).length > 0;
  if (!temClasse && !comPedidos.length && !temInt) return null;
  const faltam = pedidosPendentes(f);
  return (
    <Bloco titulo="Escolhas de proficiência" extra={faltam ? `faltam ${faltam}` : "tudo escolhido"}>
      <div data-painel-escolhas style={{ display: "grid", gap: 8 }}>
        {temClasse && <EscolhasDaClasse f={f} muda={muda} />}
        {temInt && <EscolhasDaInteligencia f={f} muda={muda} />}
        {comPedidos.map((h) => <EscolhasDeProficiencia key={h.id} f={f} muda={muda} h={h} />)}
      </div>
    </Bloco>
  );
}
function pedidosPendentes(f) {
  let n = escolhasDaInteligencia(f).length < vagasDeInteligencia(f) ? 1 : 0;
  const prof = profDaClasse(f);
  if (prof) for (const p of prof.pedidos) if (escolhidosDaClasse(f, p.id).length < quantosDoPedido(f, p)) n++;
  for (const h of f.habilidades || []) for (const p of pedidosDaHabilidade(f, h)) {
    const k = Array.isArray(h.escolhas?.[p.id]) ? h.escolhas[p.id].length : 0;
    if (p.tipo === "arma" ? k === 0 : k < (p.quantos || 1)) n++;
  }
  return n;
}

// 11/12: Inteligência dá um truque ou uma perícia a cada 2 pontos positivos.
function EscolhasDaInteligencia({ f, muda }) {
  const vagas = vagasDeInteligencia(f);
  const todas = Array.isArray(f.escolhasInt) ? f.escolhasInt.filter((x) => x && x.tipo && x.valor) : [];
  const lista = f.habilidades || [];
  const cheio = todas.length >= vagas;
  const jaTem = new Set(lista.map((x) => x.catalogo).filter(Boolean));
  const pericias = PERICIAS.filter((p) => !todas.some((e) => e.tipo === "pericia" && e.valor === p));
  const truques = magiasPrincipais().filter((m) => m.camada === "Truque" && !jaTem.has(m.id));
  const nome = (e) => (e.tipo === "truque" ? `Truque: ${magiasPrincipais().find((m) => m.id === e.valor)?.nome || e.valor}` : e.valor);
  const porPericia = (v) => v && muda({ escolhasInt: [...todas, { tipo: "pericia", valor: v }] });
  const porTruque = (id) => {
    const m = magiasPrincipais().find((x) => x.id === id);
    if (!m) return;
    const novas = paraFicha(m, novoId).map((x, i) => (i === 0 ? { ...x, de: "Inteligência" } : x));
    muda({ escolhasInt: [...todas, { tipo: "truque", valor: id, hab: novas[0].id }], habilidades: [...lista, ...novas] });
  };
  const tirar = (i) => {
    const e = todas[i];
    muda({ escolhasInt: todas.filter((_, j) => j !== i), ...(e.tipo === "truque" ? { habilidades: lista.filter((x) => x.id !== e.hab) } : {}) });
  };
  const sel = { ...pequeno, width: "auto", padding: "2px 4px" };
  return (
    <div data-escolhas-int style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
      <span style={{ fontFamily: fM, fontSize: 10.5, color: cheio ? C.ossoSuave : C.vela }}>{cheio ? "✓ " : "Escolha — "}Inteligência {sinal(valorDoAtributo(f, "int"))}: truque ou perícia a cada 2 pontos ({Math.min(todas.length, vagas)}/{vagas}):</span>
      {todas.map((e, i) => <button key={i} type="button" aria-label={`Tirar ${nome(e)}`} title={i >= vagas ? "A mais: a INT não dá mais essa escolha" : "Clique para tirar"} onClick={() => tirar(i)} style={{ ...estiloChip(i < vagas, false), ...(i >= vagas ? { borderColor: C.sangue, color: C.sangue } : {}) }}>{nome(e)} ×</button>)}
      {!cheio && <select aria-label="Inteligência: perícia" value="" onChange={(e) => porPericia(e.target.value)} style={sel}><option value="">+ perícia…</option>{pericias.map((p) => <option key={p} value={p}>{p}</option>)}</select>}
      {!cheio && <select aria-label="Inteligência: truque" value="" onChange={(e) => porTruque(e.target.value)} style={sel}><option value="">+ truque…</option>{truques.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select>}
    </div>
  );
}

// 11/12: idiomas como etiquetas; escolhe dos conhecidos (livro + outras
// fichas) ou escreve um novo. Continua gravado como texto ("comum, élfico").
function CampoIdiomas({ f, muda, fichas = [] }) {
  const [texto, setTexto] = useState("");
  const lista = separarIdiomas(f.idiomas);
  const tem = new Set(lista.map((x) => chaveIdioma(x)));
  const fixos = new Set(idiomasAutomaticos(f).map((x) => x.toLowerCase()));
  const sugestoes = sugestoesDeIdiomas(fichas).filter((x) => !tem.has(chaveIdioma(x)));
  // 11/12: todos os idiomas (livro + outras fichas + os desta) sempre como opção.
  const todasAsOpcoes = sugestoesDeIdiomas([...fichas, f]);
  const por = (v) => { const n = String(v || "").trim(); if (n && !tem.has(chaveIdioma(n))) muda({ idiomas: juntarIdiomas([...lista, n]) }); setTexto(""); };
  const tirar = (v) => muda({ idiomas: juntarIdiomas(lista.filter((x) => x !== v)) });
  const a = antecedentePorNome(f.antecedente);
  const livres = (a ? idiomasLivresDoTexto(a.idiomas) : 0) + idiomasDaClasse(f);
  const esperado = livres + (a && /comum/i.test(a.idiomas) ? 1 : 0) + fixos.size;
  const fontes = [a && `${a.nome}: ${a.idiomas}`, idiomasDaClasse(f) && `${nomeDaClasse(f.classe)}: ${idiomasDaClasse(f)} à escolha`, fixos.size && `legado: ${[...fixos].join(", ")}`].filter(Boolean);
  return (
    <div data-idiomas style={{ display: "grid", gap: 6 }}>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", minHeight: 24 }}>
        {lista.length === 0 && <span style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>nenhum idioma</span>}
        {lista.map((v) => <button key={v} type="button" data-idioma={v} aria-label={`Tirar idioma ${v}`} title="Clique para tirar" onClick={() => tirar(v)} style={estiloChip(true, false)}>{v} ×</button>)}
      </div>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <input aria-label="Novo idioma" list="dod-idiomas" value={texto} placeholder="adicionar idioma…" onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && por(texto)} style={{ ...pequeno, flex: 1, minWidth: 0, padding: "3px 6px" }} />
        <datalist id="dod-idiomas">{sugestoes.map((x) => <option key={x} value={x} />)}</datalist>
        <button type="button" onClick={() => por(texto)} disabled={!texto.trim()} style={estiloChip(false, !texto.trim())}>Pôr</button>
      </div>
      <div data-idiomas-opcoes style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {todasAsOpcoes.map((x) => {
          const marcado = tem.has(chaveIdioma(x));
          return <button key={x} type="button" aria-pressed={marcado} aria-label={`${marcado ? "Tirar" : "Pôr"} idioma ${x}`} onClick={() => (marcado ? tirar(lista.find((y) => chaveIdioma(y) === chaveIdioma(x))) : por(x))} style={estiloChip(marcado, false)}>{marcado ? "✓" : "+"} {x}</button>;
        })}
      </div>
      {fontes.length > 0 && <div data-idiomas-fontes style={{ fontFamily: fM, fontSize: 10, color: lista.length < esperado ? C.vela : C.ossoSuave }}>{fontes.join(" · ")}{esperado ? ` — ${lista.length} de ${esperado}` : ""}</div>}
    </div>
  );
}

function EscolhasDeProficiencia({ f, muda, h }) {
  const pedidos = pedidosDaHabilidade(f, h);
  if (!pedidos.length) return null;
  const lista = f.habilidades || [];
  const atual = (p) => (Array.isArray(h.escolhas?.[p.id]) ? h.escolhas[p.id] : []);
  const gravar = (p, valores) => muda({ habilidades: lista.map((x) => (x.id === h.id ? { ...x, escolhas: { ...(x.escolhas || {}), [p.id]: valores } } : x)) });
  const chip = (marcado, desab) => ({ padding: "2px 7px", borderRadius: 6, fontFamily: fM, fontSize: 11, cursor: desab ? "not-allowed" : "pointer", opacity: desab ? 0.4 : 1,
    border: `1px solid ${marcado ? C.vela : C.linha}`, background: marcado ? C.vela : "transparent", color: marcado ? C.noite : C.osso });
  return (
    <div data-escolhas-prof={h.catalogo} style={{ display: "grid", gap: 5, marginTop: 5 }}>
      {pedidos.map((p) => {
        const sel = atual(p);
        const cheio = p.quantos && sel.length >= p.quantos;
        const alternar = (v) => gravar(p, sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v]);
        let corpo;
        if (p.tipo === "segredo") {
          corpo = <EscolhaDeSegredos f={f} muda={muda} h={h} p={p} chip={chip} />;
        } else if (p.tipo === "magia") {
          // 12/12: magia à escolha do talento: a ficha põe a magia sozinha.
          const nomeM = (id) => magiasPrincipais().find((m) => m.id === id)?.nome || id;
          const jaTem = new Set(lista.map((x) => x.catalogo).filter(Boolean));
          const livres = magiasPrincipais().filter((m) => magiaServeNoPedido(m, p) && !sel.includes(m.id) && !jaTem.has(m.id));
          corpo = (
            <>
              {sel.map((v) => <button key={v} type="button" aria-pressed aria-label={`Tirar ${nomeM(v)}`} title="Clique para tirar (sai da ficha)" onClick={() => alternar(v)} style={chip(true, false)}>{nomeM(v)} ×</button>)}
              {!cheio && (
                <select aria-label={p.rotulo} value="" onChange={(e) => e.target.value && alternar(e.target.value)} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}>
                  <option value="">+ escolher magia…</option>
                  {livres.map((m) => <option key={m.id} value={m.id}>{m.nome}{p.camadas.length > 1 ? ` (${m.camada})` : ""}</option>)}
                </select>
              )}
            </>
          );
        } else if (p.tipo === "aptidao") {
          const gravarComPatch = (valores, patch) => muda({ ...patch, habilidades: lista.map((x) => (x.id === h.id ? { ...x, escolhas: { ...(x.escolhas || {}), [p.id]: valores } } : x)) });
          corpo = <EscolhaDeAptidoes f={f} muda={muda} h={h} p={p} sel={sel} gravarComPatch={gravarComPatch} chip={chip} />;
        } else if (p.tipo === "pericia" || p.tipo === "protecao") {
          const opcoes = p.tipo === "pericia" ? (p.opcoes || PERICIAS) : (p.opcoes || ATRIBUTOS.map((a) => a.id));
          corpo = opcoes.map((v) => {
            const marcado = sel.includes(v);
            const desab = !marcado && cheio;
            const nome = p.tipo === "protecao" ? ATRIBUTOS.find((a) => a.id === v)?.sigla : v;
            return <button key={v} type="button" aria-pressed={marcado} disabled={desab} aria-label={`${p.rotulo}: ${nome}`} onClick={() => alternar(v)} style={chip(marcado, desab)}>{nome}</button>;
          });
        } else {
          corpo = (
            <>
              {sel.map((v) => <button key={v} type="button" aria-pressed aria-label={`Tirar ${v}`} title="Clique para tirar" onClick={() => alternar(v)} style={chip(true, false)}>{v} ×</button>)}
              <SeletorDeArma p={p} sel={sel} rotulo={p.rotulo} aoEscolher={alternar} />
            </>
          );
        }
        const falta = p.tipo === "arma" ? sel.length === 0 : !cheio;
        return (
          <div key={p.id} data-pedido={`${h.catalogo}:${p.id}`} style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontFamily: fM, fontSize: 10.5, color: falta ? C.vela : C.ossoSuave }}>{falta ? "Escolha — " : "✓ "}{p.rotulo}{p.quantos ? ` (${sel.length}/${p.quantos})` : ""}:</span>
            {corpo}
          </div>
        );
      })}
    </div>
  );
}

// 12/12: habilidades com usos limitados e os botões que os devolvem.
function UsosEDescanso({ f, muda, passarTurno }) {
  const comUsos = (f.habilidades || []).map((h) => [h, usosDaHabilidade(f, h)]).filter(([, u]) => u);
  const descansar = (tipo) => muda(descansoDaFicha(f, tipo));
  return (
    <Bloco titulo="Usos e descanso" cor={C.vela} extra="cena de descanso enche os PE">
      {comUsos.length > 0 && <div data-usos-da-ficha style={{ display: "grid", gap: 3, fontFamily: fM, fontSize: 11.5, color: C.osso }}>
        {comUsos.map(([h, u]) => (
          <div key={h.id} style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ flex: 1 }}>{h.nome}</span>
            <span style={{ color: u.restantes ? C.osso : C.vermelho }}>{u.restantes}/{u.max}</span>
            <span style={{ color: C.ossoSuave, fontSize: 10, minWidth: 110, textAlign: "right" }}>{u.rotulo}</span>
          </div>
        ))}
      </div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: comUsos.length ? 8 : 0 }}>
        {passarTurno && comUsos.some(([, u]) => u.recarga === "rodada") && <Botao onClick={passarTurno} title="Fim do seu turno: zera os usos “por rodada” e desliga os efeitos de turno">Próximo turno</Botao>}
        <Botao onClick={() => descansar("cena")} title="Devolve os usos “por cena”">Fim da cena</Botao>
        <Botao onClick={() => descansar("descanso")} title="Enche os PE e devolve os usos “por cena” e “por descanso”">Cena de descanso</Botao>
        <Botao onClick={() => descansar("longo")} title="Enche os PE e devolve todos os usos, inclusive “por descanso longo”">Descanso longo</Botao>
      </div>
    </Bloco>
  );
}

// 14/12: Companheiro Animal (Mestre das Feras, p. 191): escolha da fera
// (ND até o bônus de proficiência), cargas de vida, ficha da fera num
// pop-up e botão para pôr o token na Mesa ao lado do dono.
export const EVENTO_POR_COMPANHEIRO = "dod-por-companheiro";
const COR_FERA = () => ({ texto: C.osso, suave: C.ossoSuave, linha: C.linha, destaque: C.vela });
function PopupDoCompanheiro({ f, c, muda, onFechar, rolarFera = null }) {
  const fera = feraPorId(c.fera);
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onFechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
  const mudaC = (patch) => muda({ companheiros: (f.companheiros || []).map((x) => (x.id === c.id ? { ...x, ...patch } : x)) });
  return (
    <div data-popup-companheiro onClick={(e) => { e.stopPropagation(); onFechar(); }} style={{ position: "fixed", inset: 0, zIndex: 60, background: "#0008", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" aria-label={`Companheiro: ${c.nome}`} onClick={(e) => e.stopPropagation()}
        style={{ width: "min(560px, 100%)", maxHeight: "85vh", overflowY: "auto", boxSizing: "border-box", background: C.painel, border: `1px solid ${C.vela}`, borderRadius: 12, padding: 16, display: "grid", gap: 10, boxShadow: "0 12px 40px #0008" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {c.retrato ? <img src={c.retrato} alt="" style={{ width: 46, height: 46, borderRadius: "50%", objectFit: "cover", border: `2px solid ${C.vela}` }} /> : <span style={{ fontSize: 30 }}>🐾</span>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ fontFamily: fT, fontSize: 17, color: C.osso }}>{c.nome}</strong>
            <div style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{fera?.nome} · companheiro de {f.nome || "—"}</div>
          </div>
          <button type="button" aria-label="Fechar" onClick={onFechar} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><X size={16} /></button>
        </div>
        <CargasDoCompanheiro atual={cargasAtuais(f, c)} max={cargasDoCompanheiro(f, c)} cor={COR_FERA()} onMudar={(n) => mudaC({ cargasPerdidas: cargasDoCompanheiro(f, c) - n })} />
        <TalentosNoCompanheiro f={f} c={c} muda={muda} />
        <FichaDaFera fera={feraAjustada(f, c)} cor={COR_FERA()} rolar={rolarFera} nome={c.nome} ajustes={ajustesDoCompanheiro(f, c)} />
        <Campo rot="Imagem do token (link)"><input aria-label="Imagem do companheiro" value={c.retrato || ""} placeholder="https://…" onChange={(e) => mudaC({ retrato: e.target.value })} style={campo} /></Campo>
        <Botao cheio onClick={() => { onFechar(); porCompanheiroNaMesa(f, c.id); }} title="Abre a Mesa e põe o token ao lado do seu">Pôr na Mesa</Botao>
      </div>
    </div>
  );
}
// 16/12: o que o dono escolhe dos talentos do Mestre das Feras neste
// companheiro: ligar a Conexão Poderosa nele e, no Explorador Feral, a
// função de exploração e a perícia (uma por vez que o talento foi escolhido).
function TalentosNoCompanheiro({ f, c, muda }) {
  const a = ajustesDoCompanheiro(f, c);
  if (!temConexao(f) && !a.vagasExplorador) return null;
  const ligada = conexaoEm(f, c);
  const alternar = () => {
    const sit = (f.situacoes || []).filter((x) => x !== ID_CONEXAO);
    muda(ligada ? { situacoes: sit } : { situacoes: [...sit, ID_CONEXAO], conexaoCom: c.id });
  };
  const exp = Array.from({ length: a.vagasExplorador }, (_, i) => a.explorador[i] || {});
  const mudaExp = (i, patch) => muda({ companheiros: (f.companheiros || []).map((x) => (x.id === c.id ? { ...x, explorador: exp.map((e, j) => (j === i ? { ...e, ...patch } : e)) } : x)) });
  const sel = { ...pequeno, width: "auto", padding: "2px 4px" };
  return (
    <div data-talentos-no-companheiro style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>
      {temConexao(f) && <button type="button" aria-pressed={ligada} onClick={alternar} title="Conexão Poderosa (4 PE, uma cena): +1 nas Proteções, +2 cargas e + bônus de proficiência no dano enquanto ele estiver a até 18 m. É o mesmo botão da Face."
        style={estiloChip(ligada, false)}>{ligada ? "✓ " : ""}Conexão Poderosa</button>}
      {exp.map((e, i) => (
        <span key={i} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
          Explorador Feral{exp.length > 1 ? ` ${i + 1}` : ""}:
          <select aria-label={`Explorador Feral ${i + 1}: função`} value={e.funcao || ""} onChange={(ev) => mudaExp(i, { funcao: ev.target.value })} style={sel}>
            <option value="">função…</option>{FUNCOES_DE_EXPLORACAO.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select aria-label={`Explorador Feral ${i + 1}: perícia`} value={e.pericia || ""} onChange={(ev) => mudaExp(i, { pericia: ev.target.value })} style={sel}>
            <option value="">perícia…</option>{periciasDoDono(f).map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </span>
      ))}
    </div>
  );
}
function porCompanheiroNaMesa(f, id) {
  const comp = [...companheirosParaMesa(f), ...invocacoesParaMesa(f)].find((x) => x.id === id);
  if (comp) window.dispatchEvent(new CustomEvent(EVENTO_POR_COMPANHEIRO, { detail: comp }));
}
const CHAVE_COMPANHEIRO_RECOLHIDO = "dod-companheiro-recolhido";
function lerRecolhido() { try { return localStorage.getItem(CHAVE_COMPANHEIRO_RECOLHIDO) === "1"; } catch (e) { return false; } }
// 14/12: retrato do companheiro (clique para enviar do computador).
function RetratoDoCompanheiro({ f, c, mudaC, icone = "🐾" }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const input = useRef(null);
  async function enviar(ev) {
    const arq = ev.target.files?.[0];
    ev.target.value = "";
    if (!arq) return;
    setEnviando(true); setErro("");
    try { mudaC(c.id, { retrato: await uploadPortrait(arq, `companheiro-${f.id}-${c.id}`) }); } catch (e) { setErro(e.message || "Falhou ao enviar a imagem."); }
    setEnviando(false);
  }
  return (
    <>
      <button type="button" data-retrato-companheiro onClick={() => input.current?.click()} title={erro || (c.retrato ? "Trocar a imagem do companheiro" : "Enviar uma imagem do companheiro (vira o token na Mesa)")} aria-label={`Imagem de ${c.nome}`}
        style={{ width: 52, height: 52, flex: "0 0 52px", borderRadius: "50%", padding: 0, overflow: "hidden", cursor: "pointer", border: `2px solid ${erro ? C.vermelho : C.vela}`, background: C.noite2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, position: "relative" }}>
        {c.retrato ? <img src={c.retrato} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : icone}
        {!c.retrato && !enviando && <Camera size={12} color={C.vela} style={{ position: "absolute", right: 4, bottom: 4 }} />}
        {enviando && <span style={{ position: "absolute", inset: 0, background: "#0008", color: C.osso, fontFamily: fM, fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center" }}>enviando…</span>}
      </button>
      <input ref={input} type="file" accept="image/*" onChange={enviar} style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
    </>
  );
}
// 14/12: invocações de magias e habilidades (CRIAÇÃO): mini ficha, cargas,
// rolagens e token na Mesa ao lado do dono.
const CHAVE_INVOCACOES_RECOLHIDO = "dod-invocacoes-recolhido";
function Invocacoes({ f, muda, rolar = null }) {
  const fontes = invocacoesDisponiveis(f);
  const [recolhido, setRecolhido] = useState(() => { try { return localStorage.getItem(CHAVE_INVOCACOES_RECOLHIDO) === "1"; } catch (e) { return false; } });
  const lista = (f.invocacoes || []).filter((i) => invocacaoPorId(i.tipo));
  if (!fontes.length && !lista.length) return null;
  const recolher = () => { const v = !recolhido; setRecolhido(v); try { localStorage.setItem(CHAVE_INVOCACOES_RECOLHIDO, v ? "1" : "0"); } catch (e) { /* ok */ } };
  const mudaI = (id, patch) => muda({ invocacoes: (f.invocacoes || []).map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const rolarI = rolar ? (expressao, rotuloExtra, comVantagem = false) => rolar({ expressao, rotuloExtra, comVantagem }) : null;
  const pequenoNum = { ...campo, width: 52, padding: "2px 4px", textAlign: "center", fontSize: 12 };
  return (
    <Bloco titulo="Invocações" cor={C.espectro} extra={
      <button type="button" onClick={recolher} aria-expanded={!recolhido} aria-label={recolhido ? "Abrir as invocações" : "Recolher as invocações"}
        style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", fontFamily: fM, fontSize: 10.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
        {recolhido ? <>{lista.map((i) => `${i.nome} ${cargasDaInvocacao(f, i)}/${cargasMaxDaInvocacao(f, i)}`).join(" · ") || "abrir"} <ChevronRight size={13} /></> : <>magias e habilidades com CRIAÇÃO <ChevronDown size={13} /></>}
      </button>}>
      {!recolhido && <div data-invocacoes style={{ display: "grid", gap: 10 }}>
        {fontes.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {fontes.map((x) => (
            <Botao key={x.id} cor={C.espectro} disabled={!podeInvocar(f, x.id)} title={podeInvocar(f, x.id) ? `${x.fonte}: cria ${x.nome} na ficha` : `Já tem o máximo (${x.max(f)})`}
              onClick={() => muda({ invocacoes: [...(f.invocacoes || []), novaInvocacao(f, x.id)] })}>{x.icone} Invocar {x.nome}</Botao>
          ))}
        </div>}
        {lista.map((i) => {
          const x = invocacaoPorId(i.tipo);
          const max = cargasMaxDaInvocacao(f, i);
          return (
            <div key={i.id} data-invocacao={i.tipo} style={{ display: "grid", gap: 6, paddingTop: 8, borderTop: `1px dashed ${C.linha}` }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <RetratoDoCompanheiro f={f} c={{ ...i, retrato: i.retrato || "" }} mudaC={mudaI} icone={x.icone} />
                <input aria-label="Nome da invocação" value={i.nome || ""} onChange={(e) => mudaI(i.id, { nome: e.target.value })} style={{ ...campo, flex: "1 1 120px", width: "auto" }} />
                {x.escolhas && <select aria-label="Tipo da invocação" value={i.escolha || x.escolhas[0]} onChange={(e) => mudaI(i.id, { escolha: e.target.value })} style={{ ...campo, flex: "0 1 130px", width: "auto" }}>
                  {x.escolhas.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>}
                {x.fera && <select aria-label="Fera da invocação" value={i.escolha || ""} onChange={(e) => mudaI(i.id, { escolha: e.target.value })} style={{ ...campo, flex: "0 1 170px", width: "auto" }}>
                  {!feraDaInvocacao(i) && <option value="">— fera —</option>}
                  {ferasDaInvocacao(f, i).map((y) => <option key={y.id} value={y.id}>{y.nome} (ND {y.nd})</option>)}
                </select>}
                {x.fera?.ndExtra && <label style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 4 }} title="Modificação +1 PE: +1 no ND (repetível)">+ND
                  <input type="number" min={0} aria-label="ND extra da montaria" value={i.ndExtra ?? ""} placeholder="0" onChange={(e) => mudaI(i.id, { ndExtra: e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0) })} style={pequenoNum} /></label>}
                {x.permanente && <label style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 4 }} title="Modificação +4 PE: não some no descanso">
                  <input type="checkbox" aria-label="Familiar permanente" checked={!!i.permanente} onChange={(e) => mudaI(i.id, { permanente: e.target.checked })} /> permanente</label>}
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <CargasDoCompanheiro atual={cargasDaInvocacao(f, i)} max={max} cor={COR_FERA()} onMudar={(n) => mudaI(i.id, { cargasPerdidas: max - n })} />
                <label style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, display: "flex", alignItems: "center", gap: 4 }}>máx
                  <input type="number" min={0} aria-label="Máximo de cargas da invocação" value={i.cargasMax ?? ""} placeholder={String(max)} onChange={(e) => mudaI(i.id, { cargasMax: e.target.value === "" ? null : e.target.value })} style={pequenoNum} /></label>
              </div>
              <FichaDaInvocacao f={f} inv={i} cor={COR_FERA()} rolar={rolarI} />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Botao onClick={() => porCompanheiroNaMesa(f, i.id)} title="Abre a Mesa e põe o token ao lado do seu">Pôr na Mesa</Botao>
                <Botao cor={C.ossoSuave} onClick={() => muda({ invocacoes: (f.invocacoes || []).filter((x2) => x2.id !== i.id) })} title="Dispensar / destruída" style={{ marginLeft: "auto" }}><Trash2 size={13} /> Dispensar</Botao>
              </div>
            </div>
          );
        })}
        <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave }}>CRIAÇÃO (p. 501): cargas = seu bônus de proficiência; perde 1 por dano; usa suas Proteções; ataca com o seu Ataque Mágico. As de uma cena somem no “Fim da cena”; as “até o descanso” somem no descanso.</div>
      </div>}
    </Bloco>
  );
}

function CompanheiroAnimal({ f, muda, rolar = null }) {
  const vagas = vagasDeCompanheiro(f);
  const [aberto, setAberto] = useState(null);
  const [recolhido, setRecolhido] = useState(lerRecolhido);
  if (!vagas) return null;
  const recolher = () => { const v = !recolhido; setRecolhido(v); try { localStorage.setItem(CHAVE_COMPANHEIRO_RECOLHIDO, v ? "1" : "0"); } catch (e) { /* ok */ } };
  const rolarFera = rolar ? (expressao, rotuloExtra, comVantagem = false) => rolar({ expressao, rotuloExtra, comVantagem }) : null;
  const lista = (f.companheiros || []).slice(0, vagas);
  const max = cargasDoCompanheiro(f);
  const mudaC = (id, patch) => muda({ companheiros: (f.companheiros || []).map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const abertoC = lista.find((c) => c.id === aberto) || null;
  return (
    <Bloco titulo="Companheiro animal" cor={C.vela} extra={
      <button type="button" onClick={recolher} aria-expanded={!recolhido} aria-label={recolhido ? "Abrir o companheiro animal" : "Recolher o companheiro animal"}
        style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", fontFamily: fM, fontSize: 10.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
        {recolhido ? <>{lista.map((c) => `${c.nome} ${cargasAtuais(f, c)}/${cargasDoCompanheiro(f, c)}`).join(" · ") || "abrir"} <ChevronRight size={13} /></> : <>{`ND até ${Math.max(0, ...ferasDisponiveis(f).map((x) => x.nd))} · ${max} cargas`} <ChevronDown size={13} /></>}
      </button>}>
      {!recolhido && <div data-companheiros style={{ display: "grid", gap: 10 }}>
        {lista.map((c) => {
          const fera = feraPorId(c.fera);
          return (
            <div key={c.id} data-companheiro={c.fera} style={{ display: "grid", gap: 6, paddingBottom: 8, borderBottom: `1px dashed ${C.linha}` }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <RetratoDoCompanheiro f={f} c={c} mudaC={mudaC} />
                <input aria-label="Nome do companheiro" value={c.nome || ""} onChange={(e) => mudaC(c.id, { nome: e.target.value })} style={{ ...campo, flex: "1 1 120px", width: "auto" }} />
                <select aria-label="Fera do companheiro" value={c.fera} onChange={(e) => { const n = feraPorId(e.target.value); mudaC(c.id, { fera: e.target.value, ...(c.nome === fera?.nome ? { nome: n?.nome } : {}) }); }} style={{ ...campo, flex: "1 1 140px", width: "auto" }}>
                  {[fera, ...ferasDisponiveis(f, c.id).filter((x) => x.id !== c.fera)].filter(Boolean).map((x) => <option key={x.id} value={x.id}>{x.nome} (ND {x.nd})</option>)}
                </select>
              </div>
              <CargasDoCompanheiro atual={cargasAtuais(f, c)} max={cargasDoCompanheiro(f, c)} cor={COR_FERA()} onMudar={(n) => mudaC(c.id, { cargasPerdidas: cargasDoCompanheiro(f, c) - n })} />
              <TalentosNoCompanheiro f={f} c={c} muda={muda} />
              {fera && <FichaDaFera fera={feraAjustada(f, c)} cor={COR_FERA()} compacto rolar={rolarFera} nome={c.nome} ajustes={ajustesDoCompanheiro(f, c)} />}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Botao onClick={() => setAberto(c.id)} title="Abrir num pop-up (com o link da imagem do token)">Ampliar</Botao>
                <Botao onClick={() => porCompanheiroNaMesa(f, c.id)} title="Abre a Mesa e põe o token ao lado do seu">Pôr na Mesa</Botao>
                <Botao cor={C.ossoSuave} onClick={() => { if (window.confirm(`Desfazer o vínculo com ${c.nome}?`)) muda({ companheiros: (f.companheiros || []).filter((x) => x.id !== c.id) }); }} title="Desfazer o vínculo" style={{ marginLeft: "auto" }}><Trash2 size={13} /></Botao>
              </div>
            </div>
          );
        })}
        {lista.length < vagas && (
          <select aria-label="Escolher a fera do companheiro" value="" onChange={(e) => e.target.value && muda({ companheiros: [...lista, novoCompanheiro(f, e.target.value)] })} style={campo}>
            <option value="">{lista.length ? "Escolher o segundo companheiro (Feras, no Plural)…" : "Escolher a fera (num descanso longo)…"}</option>
            {ferasDisponiveis(f).map((x) => <option key={x.id} value={x.id}>{x.nome} — ND {x.nd} · {x.tamanho} · {x.companheiro}</option>)}
          </select>
        )}
        <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave }}>Na Mesa: abra o seu token e use “Pôr … ao lado”. O companheiro volta e recupera as cargas na Cena de descanso.</div>
      </div>}
      {abertoC && <PopupDoCompanheiro f={f} c={abertoC} muda={muda} rolarFera={rolarFera} onFechar={() => setAberto(null)} />}
    </Bloco>
  );
}

// 22/12: usar uma habilidade (gasta PE, catarse e usos; manda o uso e as
// rolagens ao chat). O cartão e o botão "Usar" do chat da Mesa usam isto.
// `cobrar: false` só rola os dados ("Só rolar" no chat).
export function motivoDoUso(f, h, mods = []) {
  const usos = usosDaHabilidade(f, h);
  const hCusto = usos?.custoExtra ? { ...h, custo: (Number(h.custo) || 0) + usos.custoExtra } : h;
  return usos && usos.restantes <= 0 ? `Sem usos (0 de ${usos.max} ${usos.rotulo}).` : motivoParaNaoUsar(f, hCusto, mods);
}
export async function usarHabilidade({ f, h, mods = [], vantagem = null, rolarNoChat, falarNoChat, gm = false, muda, cobrar = true }) {
  const usos = usosDaHabilidade(f, h);
  const hCusto = usos?.custoExtra ? { ...h, custo: (Number(h.custo) || 0) + usos.custoExtra } : h;
  const c = custoTotal(hCusto, mods);
  if (cobrar) {
    muda({ pe: peAtual(f) - c.total, ...(c.catarse ? { catarse: Math.max(0, (f.catarse || 0) - c.catarse) } : {}), ...(usos ? { usosGastos: { ...(f.usosGastos || {}), [h.id]: usos.gastos + 1 } } : {}) });
    await falarNoChat(f, textoDoUso(h, mods), { gm });
  }
  let res = null;
  const atk = ataqueComMods(h, mods);
  if (atk) {
    res = await rolarAtaqueCompleto({ f, atk: { ...atk, descritores: h.descritores }, nome: h.nome, vantagem, rolarNoChat, gm, metadeNoErro: !!atk.metadeNoErro });
    const amp = res && res.nat !== "erro" ? ampliacoesAtivas(h, res.natural, mods) : [];
    for (const m of amp) await falarNoChat(f, `${h.nome} — Ampliar ${m.ampliar}+ (d20 ${res.natural}): ${m.efeito}`, { gm });
  }
  const rol = rolagemComMods(f, h, mods);
  const fixo = rol ? valorFixo(rol.expressao) : null;
  if (fixo != null) await falarNoChat(f, `${h.nome}${rol.rotulo ? `: ${rol.rotulo}` : ""} = ${fixo}`, { gm });
  else if (rol && dadosValidos(rol.expressao)) {
    for (let i = 0; i < rol.vezes; i++) {
      const r = await rolarNoChat(f, rol.expressao, `${h.nome}${rol.rotulo ? `: ${rol.rotulo}` : ""}${rol.vezes > 1 ? ` (${i + 1}/${rol.vezes})` : ""}`, { gm, detalhe: rol.partes || null, parcelas: rol.partes ? (rr) => textoDasParcelas(parcelasDoDano(rol.partes, rr)) : null });
      if (!res && r) res = { dano: r.total, detDano: r.detalheTexto };
    }
  }
  return res;
}
// O que vai junto com "Criar na Mesa": quem usa, a descrição para o chat e
// o que os botões do chat precisam para rolar.
export function acaoDaHabilidade(f, h, mods = []) {
  if (!f?.id || !h?.id) return null;
  const temDados = !!ataqueComMods(h, mods) || !!rolagemComMods(f, h, mods);
  return {
    fichaId: f.id, habilidadeId: h.id, mods: [...mods], custo: custoTotal(h, mods).total, temDados,
    autor: { id: `ficha:${f.id}`, nome: f.nome || "Ficha", img: f.retrato || null, tipo: "ficha" },
    descricao: textoDaHabilidadeNoChat(h, mods),
  };
}

function CartaoHabilidade({ f, h, muda, rolarNoChat, falarNoChat, gm, vantagem, onResultado }) {
  const [editando, setEditando] = useState(!h.nome || h._nova);
  const auto = modsAutomaticas(f, h);
  const [escolhidas, setMods] = useState([]);
  const mods = [...auto, ...escolhidas.filter((x) => !auto.includes(x))];
  // 22/12: elemento do efeito animado que sai junto com "Criar na Mesa".
  const elementoFx = elementoDaHabilidade(h, { heranca: f.heranca, modsMarcadas: (h.modificacoes || []).filter((m) => mods.includes(m.id)) });
  const acaoFx = acaoDaHabilidade(f, h, mods);
  const lista = f.habilidades || [];
  const salvarH = (nova) => { const { _nova, ...limpa } = nova; muda({ habilidades: lista.map((x) => (x.id === h.id ? limpa : x)) }); setEditando(false); };
  const usos = usosDaHabilidade(f, h);
  // Custo que cresce a cada uso na mesma rodada (Rápido como um Raio).
  const hCusto = usos?.custoExtra ? { ...h, custo: (Number(h.custo) || 0) + usos.custoExtra } : h;
  const c = custoTotal(hCusto, mods);
  const marcarUsos = (n) => muda({ usosGastos: { ...(f.usosGastos || {}), [h.id]: n } });
  const motivo = usos && usos.restantes <= 0 ? `Sem usos (0 de ${usos.max} ${usos.rotulo}).` : motivoParaNaoUsar(f, hCusto, mods);
  const cor = h.tipo === "magia" ? C.espectro : C.vela;
  async function usar() {
    if (motivo) return;
    const res = await usarHabilidade({ f, h, mods, vantagem, rolarNoChat, falarNoChat, gm, muda });
    onResultado({ nome: `${h.nome} (−${c.total} PE${c.catarse ? `, −${c.catarse} catarse` : ""})`, ...(res || {}) });
    setMods([]);
  }
  return (
    <div data-habilidade={h.nome} style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderLeft: `3px solid ${cor}`, borderRadius: 10, padding: 12 }}>
      {editando ? <EditarHabilidade h={h} onSalvar={salvarH} onCancelar={() => (h._nova ? muda({ habilidades: lista.filter((x) => x.id !== h.id) }) : setEditando(false))} /> : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontFamily: fT, fontSize: 15, color: C.osso }}>{h.nome}</strong>
            <span style={{ fontFamily: fM, fontSize: 11, color: cor }}>{h.tipo === "magia" ? `Magia${h.camada ? ` · ${h.camada}` : ""}` : "Habilidade"} · {h.custo || 0} PE</span>
            {h.ataque && <span style={{ fontFamily: fM, fontSize: 11, color: C.vermelho }}>ataque {sinal(bonusDeAtaque(f, h.ataque))} · {expressaoDoDano(f, ataqueComMods(h, mods)) || "sem dano"}{h.ataque.tipoDano ? ` ${h.ataque.tipoDano.toLowerCase()}` : ""}</span>}
            {h.de && <span style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>de {h.de}</span>}
            {h.passiva && <span style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, border: `1px solid ${C.linha}`, borderRadius: 4, padding: "0 5px" }}>passiva{h.auto ? " · automática" : ""}</span>}
            <span style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
              <button type="button" aria-label={`Editar ${h.nome}`} onClick={() => setEditando(true)} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Pencil size={13} /></button>
              <button type="button" aria-label={`Remover ${h.nome}`} onClick={() => { if (window.confirm(`Remover ${h.nome}?`)) muda({ habilidades: lista.filter((x) => x.id !== h.id), ...(h.automatica && h.catalogo ? { autoRemovidas: [...(f.autoRemovidas || []), h.catalogo] } : {}) }); }} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={13} /></button>
            </span>
          </div>
          {(h.execucao || h.origem || h.descritores) && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4, fontFamily: fM, fontSize: 10.5 }}>
              {h.execucao && <span title={EXECUCOES.find((e) => e[0] === h.execucao)?.[1]} style={{ background: C.vela, color: C.noite, borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>{h.execucao}</span>}
              {h.origem && <span style={{ border: `1px solid ${C.espectro}`, color: C.espectro, borderRadius: 4, padding: "0 5px" }}>{h.origem}</span>}
              {h.descritores && <span style={{ color: C.ossoSuave, letterSpacing: 1 }}>{h.descritores.toUpperCase()}</span>}
            </div>
          )}
          {[["alcance", "Alcance"], ["alvo", "Alvo"], ["duracao", "Duração"], ["ataqueTexto", "Ataque"], ["gatilho", "Gatilho"], ["acerto", "Acerto"], ["erro", "Erro"]].some(([k]) => h[k]) && (
            <div style={{ display: "grid", gap: "2px 12px", gridTemplateColumns: "repeat(auto-fit, minmax(min(180px, 100%), 1fr))", marginTop: 4, fontFamily: fX, fontSize: 13, color: C.osso }}>
              {[["alcance", "Alcance"], ["alvo", "Alvo"], ["duracao", "Duração"], ["ataqueTexto", "Ataque"], ["gatilho", "Gatilho"], ["acerto", "Acerto"], ["erro", "Erro"]].filter(([k]) => h[k]).map(([k, t]) => (
                <div key={k}><strong style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, letterSpacing: 0.5 }}>{t.toUpperCase()}:</strong> {h[k]}<AreasNaMesa texto={h[k]} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></div>
              ))}
            </div>
          )}
          {h.efeito && <div style={{ fontFamily: fX, fontSize: 13.5, color: C.ossoSuave, marginTop: 4, whiteSpace: "pre-wrap" }}><strong style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 0.5 }}>EFEITO:</strong> {h.efeito}<AreasNaMesa texto={h.efeito} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></div>}
          {h.especial && <div style={{ fontFamily: fX, fontSize: 13, color: C.ossoSuave, marginTop: 2 }}><strong style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 0.5 }}>ESPECIAL:</strong> {h.especial}<AreasNaMesa texto={h.especial} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></div>}
          {usos && (
            <div data-usos={`${usos.restantes}/${usos.max}`} role="group" aria-label={`Usos de ${h.nome}`} style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap", marginTop: 5, fontFamily: fM, fontSize: 11 }}>
              <span style={{ color: usos.restantes ? C.ossoSuave : C.vermelho }}>Usos {usos.restantes}/{usos.max} {usos.rotulo}:</span>
              {Array.from({ length: usos.max }, (_, i) => {
                const disponivel = i < usos.restantes;
                return <button key={i} type="button" aria-pressed={disponivel} aria-label={`${h.nome}: uso ${i + 1}${disponivel ? " disponível" : " gasto"}`} title={disponivel ? "Clique para gastar" : "Clique para devolver"}
                  onClick={() => marcarUsos(disponivel ? usos.max - i : usos.max - i - 1)}
                  style={{ width: 14, height: 14, padding: 0, borderRadius: "50%", cursor: "pointer", border: `1px solid ${cor}`, background: disponivel ? cor : "transparent" }} />;
              })}
              {usos.catarse > 0 && <button type="button" disabled={!usos.restantes || (f.catarse || 0) >= CATARSE_MAX} title={!usos.restantes ? "Já usou nesta cena" : (f.catarse || 0) >= CATARSE_MAX ? "Catarse no máximo" : "Gasta o uso da cena e ganha 1 catarse"}
                onClick={() => muda({ catarse: Math.min(CATARSE_MAX, (f.catarse || 0) + usos.catarse), usosGastos: { ...(f.usosGastos || {}), [h.id]: usos.gastos + 1 } })}
                style={{ padding: "1px 7px", borderRadius: 6, fontFamily: fM, fontSize: 10.5, cursor: "pointer", border: `1px solid ${cor}`, background: "transparent", color: C.osso }}>Ganhar {usos.catarse} catarse</button>}
              {usos.custoExtra > 0 && <span data-custo-extra style={{ color: C.vela, fontSize: 10 }}>+{usos.custoExtra} PE neste uso</span>}
              <span style={{ color: C.ossoSuave, fontSize: 10 }}>{usos.recarga === "rodada" ? "volta no próximo turno" : usos.recarga === "cena" ? "volta no fim da cena" : usos.recarga === "longo" ? "volta no descanso longo" : "volta no descanso"}</span>
            </div>
          )}
          {ARMAS_NATURAIS[h.catalogo] && (
            <div data-arma-natural={h.catalogo} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 5, fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>
              <span>Ataque <strong style={{ color: C.osso }}>{ARMAS_NATURAIS[h.catalogo].nome}</strong> ({ARMAS_NATURAIS[h.catalogo].dano}) na lista de Ataques · dano:</span>
              {ARMAS_NATURAIS[h.catalogo].tipos.length > 1
                ? <select aria-label={`Tipo de dano de ${h.nome}`} value={tipoDaArmaNatural(h)} onChange={(e) => muda({ habilidades: lista.map((x) => (x.id === h.id ? { ...x, tipoNatural: e.target.value } : x)) })} style={{ ...pequeno, width: "auto", padding: "2px 4px" }}>
                    {ARMAS_NATURAIS[h.catalogo].tipos.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                : <span style={{ color: C.osso }}>{tipoDaArmaNatural(h)}</span>}
            </div>
          )}
          {h.catalogo && <div style={{ marginTop: 4 }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => v.de === h.catalogo} /></div>}
          {especializacoesDaFicha({ habilidades: [h] }).length > 0 && <ArmaDaEspecializacao f={f} h={h} muda={muda} />}
          <EscolhasDeProficiencia f={f} muda={muda} h={h} />
          {ehAumentoDeAtributo(h) && (
            <div data-escolha-atributo={h.id} style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", marginTop: 5 }}>
              <span style={{ fontFamily: fM, fontSize: 10.5, color: h.atributoEscolhido ? C.ossoSuave : C.vela }}>{h.atributoEscolhido ? "+1 em:" : "Escolha o atributo:"}</span>
              {ATRIBUTOS.map((a) => {
                const marcado = h.atributoEscolhido === a.id;
                const cheio = !marcado && valorDoAtributo(f, a.id) >= ATRIBUTO_MAX_COM_AUMENTO;
                return (
                  <button key={a.id} type="button" aria-pressed={marcado} disabled={cheio} aria-label={`${h.nome}: +1 em ${a.nome}`} title={cheio ? "Já está em +5" : marcado ? "Clique para desfazer" : `+1 em ${a.nome}`}
                    onClick={() => muda({ habilidades: lista.map((x) => (x.id === h.id ? { ...x, atributoEscolhido: marcado ? "" : a.id } : x)) })}
                    style={{ padding: "2px 7px", borderRadius: 6, fontFamily: fM, fontSize: 11, cursor: cheio ? "not-allowed" : "pointer", opacity: cheio ? 0.4 : 1,
                      border: `1px solid ${marcado ? C.vela : C.linha}`, background: marcado ? C.vela : "transparent", color: marcado ? C.noite : C.osso }}>{a.sigla}</button>
                );
              })}
            </div>
          )}
          {h.pagina && <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, textAlign: "right" }}>pág. {h.pagina}</div>}
          {(h.modificacoes || []).length > 0 && (
            <div role="group" aria-label={`Modificações de ${h.nome}`} style={{ display: "grid", gap: 3, marginTop: 6 }}>
              {h.modificacoes.map((m) => {
                const n = mods.filter((x) => x === m.id).length;
                if (auto.includes(m.id)) return <div key={m.id} data-mod={m.id} data-mod-auto="" style={{ fontFamily: fX, fontSize: 13, color: C.osso, display: "flex", gap: 6, alignItems: "baseline" }}><input type="checkbox" checked disabled aria-label={`${m.nome} automática`} /><span><strong style={{ fontFamily: fM, fontSize: 11, color: cor }}>[{m.camada.toUpperCase()}] automática (camada {camadaDaFicha(f).toLowerCase()})</strong> {m.efeito}</span></div>;
                const custo = m.camada ? `[${m.camada.toUpperCase()}] grátis com a camada` : m.ampliar && !m.catarse ? `Ampliar ${m.ampliar}+ · automático` : m.catarse ? `+${m.catarse} catarse` : `+${m.custo || 0} PE`;
                const tipo = m.tipo && !m.camada && !(m.ampliar && !m.catarse) ? ` [${m.tipo}]` : "";
                const nomeProprio = m.nome && !/^(\+|\[|Ampliar )/.test(m.nome) && m.nome !== "Modificação" ? m.nome : "";
                const texto = <span>{nomeProprio && <><strong>{nomeProprio}</strong> </>}<strong style={{ fontFamily: fM, fontSize: 11, color: cor }}>{custo}{tipo}</strong> {m.efeito}<AreasNaMesa texto={m.efeito} nome={`${h.nome}${nomeProprio ? ` (${nomeProprio})` : ""}`} elemento={elementoFx} acao={acaoFx} /></span>;
                if (m.ampliar && !m.catarse) return <div key={m.id} data-mod={m.id} style={{ fontFamily: fX, fontSize: 13, color: C.osso, paddingLeft: 22 }}>{texto}</div>;
                if (m.repetivel) return (
                  <div key={m.id} data-mod={m.id} style={{ fontFamily: fX, fontSize: 13, color: C.osso, display: "flex", gap: 6, alignItems: "baseline" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 2, flexShrink: 0 }}>
                      <button type="button" aria-label={`Menos ${m.nome}`} disabled={!n} onClick={() => setMods((l) => { const i = l.lastIndexOf(m.id); return i < 0 ? l : [...l.slice(0, i), ...l.slice(i + 1)]; })} style={{ width: 18, height: 18, padding: 0, border: `1px solid ${C.linha}`, borderRadius: 4, background: "transparent", color: C.osso, cursor: "pointer" }}><Minus size={11} /></button>
                      <span style={{ fontFamily: fM, fontSize: 12, minWidth: 14, textAlign: "center" }}>{n}</span>
                      <button type="button" aria-label={`Mais ${m.nome}`} disabled={m.max != null && n >= m.max} onClick={() => setMods((l) => [...l, m.id])} style={{ width: 18, height: 18, padding: 0, border: `1px solid ${C.linha}`, borderRadius: 4, background: "transparent", color: C.osso, cursor: "pointer" }}><Plus size={11} /></button>
                    </span>
                    {texto}
                  </div>
                );
                return (
                  <label key={m.id} data-mod={m.id} style={{ fontFamily: fX, fontSize: 13, color: C.osso, display: "flex", gap: 6, alignItems: "baseline" }}>
                    <input type="checkbox" checked={n > 0} onChange={(e) => setMods((l) => (e.target.checked ? [...l, m.id] : l.filter((x) => x !== m.id)))} />
                    {texto}
                  </label>
                );
              })}
            </div>
          )}
          {!h.passiva && (() => {
            // 09/12: prévia do dano com as modificações marcadas, em parcelas.
            const atkM = ataqueComMods(h, mods);
            const rolM = rolagemComMods(f, h, mods);
            const linhas = [
              atkM?.partesDano && ["dano", previaDasParcelas(partesDoDano(f, atkM)), textoDaMedia(partesDoDano(f, atkM), partesDoDano(f, atkM, [], { critico: true }))],
              rolM?.partes && [h.rolagem?.rotulo || "rolagem", `${previaDasParcelas(rolM.partes)}${rolM.vezes > 1 ? ` (${rolM.vezes}×)` : ""}`, `${textoDaMedia(rolM.partes)}${rolM.vezes > 1 ? " cada" : ""}`],
            ].filter((x) => x && x[1]);
            return linhas.length ? (
              <div data-previa-do-dano style={{ marginTop: 6, fontFamily: fM, fontSize: 11.5, color: C.osso, display: "grid", gap: 2 }}>
                {linhas.map(([t, v, med]) => <div key={t}><strong style={{ fontSize: 10.5, color: C.ossoSuave, letterSpacing: 0.5 }}>PRÉVIA ({t.toUpperCase()}):</strong> {v}{med && !/^\s*cada$/.test(med) ? <span data-media-do-dano style={{ color: C.ossoSuave }}> — {med}</span> : null}</div>)}
              </div>
            ) : null;
          })()}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            {h.passiva
              ? <Botao cor={C.ossoSuave} onClick={() => falarNoChat(f, `${h.nome} (passiva): ${h.efeito || ""}`, { gm })}>Mostrar no chat</Botao>
              : <Botao cheio cor={cor} disabled={!!motivo} title={motivo || ""} onClick={usar}>{h.tipo === "magia" ? <Wand2 size={13} /> : <Sparkles size={13} />} Usar ({c.total} PE{c.catarse ? ` + ${c.catarse} PC` : ""})</Botao>}
            {motivo && <span style={{ fontFamily: fM, fontSize: 11, color: C.vermelho }}>{motivo}</span>}
          </div>
        </>
      )}
    </div>
  );
}

// Escolher magias do catálogo (dod/magias.js) e pôr na ficha (08/12).
export function SeletorDeMagias({ jaTem = [], onEscolher, onFechar, onCriarDoZero }) {
  const [busca, setBusca] = useState("");
  const [camada, setCamada] = useState("");
  const sem = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = sem(busca.trim());
  const lista = magiasPrincipais().filter((m) => (!camada || m.camada === camada) && (!q || sem(`${m.nome} ${m.descritores} ${m.efeito || ""} ${m.acerto || ""}`).includes(q)));
  return (
    <div role="dialog" aria-label="Magias do compêndio" style={{ border: `1px solid ${C.espectro}`, borderRadius: 10, padding: 10, background: C.noite2, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <strong style={{ fontFamily: fT, fontSize: 13, color: C.espectro, letterSpacing: 0.8 }}>Nova magia</strong>
        <span style={{ fontFamily: fX, fontSize: 13, color: C.ossoSuave }}>escolha uma do livro abaixo ou</span>
        {onCriarDoZero && <Botao cor={C.espectro} onClick={onCriarDoZero}><Pencil size={12} /> Criar do zero</Botao>}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <Search size={14} color={C.ossoSuave} />
        <input aria-label="Buscar magia" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar (nome, dano, efeito…)" style={{ ...pequeno, flex: 1, minWidth: 150 }} />
        {["", ...CAMADAS_DE_MAGIA].map((c) => (
          <button key={c || "todas"} type="button" aria-pressed={camada === c} onClick={() => setCamada(c)} style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${camada === c ? C.espectro : C.linha}`, background: camada === c ? `${C.espectro}33` : "transparent", color: camada === c ? C.espectro : C.ossoSuave }}>{c || "Todas"}</button>
        ))}
        <Botao cor={C.ossoSuave} onClick={onFechar}>Fechar</Botao>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 4, maxHeight: 340, overflowY: "auto" }}>
        {lista.map((m) => {
          const tem = jaTem.includes(m.id);
          return (
            <div key={m.id} data-catalogo={m.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "5px 7px", borderRadius: 7, border: `1px solid ${C.linha}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: fT, fontSize: 13, color: C.osso }}>{m.nome} <span style={{ fontFamily: fM, fontSize: 10.5, color: C.espectro }}>{m.camada} · {m.custo} PE · {m.tipoMagia}{m.ataque?.dano ? ` · ${m.ataque.dano}${m.ataque.tipoDano ? ` ${m.ataque.tipoDano.toLowerCase()}` : ""}` : ""}</span></div>
                <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.acerto || m.efeito}</div>
              </div>
              <Botao cor={C.espectro} cheio={!tem} disabled={tem} onClick={() => onEscolher(m)} title={tem ? "Já está na ficha" : "Pôr na ficha"}>{tem ? <Check size={12} /> : <Plus size={12} />} {tem ? "Na ficha" : "Pôr"}</Botao>
            </div>
          );
        })}
        {lista.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhuma magia com essa busca.</div>}
      </div>
    </div>
  );
}

// Escolher habilidades de classe (dod/habilidades.js, 10/12) e de trilha
// (dod/trilhas.js, 08/12) do catálogo.
export function SeletorDeHabilidades({ classeInicial = "", trilhaInicial = "", legadoInicial = "", deusaInicial = "", abaInicial = "", jaTem = [], onEscolher, onFechar, onCriarDoZero }) {
  const [busca, setBusca] = useState("");
  const [aba, setAba] = useState(abaInicial || (CLASSES_DO_CATALOGO.some((c) => c.id === classeInicial) ? classeInicial : trilhaInicial ? "trilha" : "combatente"));
  const [trilha, setTrilha] = useState(TRILHAS.includes(trilhaInicial) ? trilhaInicial : TRILHAS[0]);
  const [legado, setLegado] = useState([...LEGADOS, ...MALDICOES_DO_CATALOGO].includes(legadoInicial) ? legadoInicial : LEGADOS[0]);
  const [deusa, setDeusa] = useState(NOMES_DAS_DEUSAS.includes(deusaInicial) ? deusaInicial : NOMES_DAS_DEUSAS[0]);
  const sem = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = sem(busca.trim());
  const todas = [...HABILIDADES_DE_CLASSE, ...HABILIDADES_DE_TRILHA, ...HABILIDADES_DE_LEGADO, ...HABILIDADES_DE_BENCAO];
  const doGrupo = (h) => (q && (h.trilha || h.legado || h.deusa) ? `${h.trilha || h.legado || h.deusa} · ${h.grupo}` : h.grupo);
  const lista = q
    ? todas.filter((h) => sem(`${h.nome} ${h.grupo} ${h.trilha || ""} ${h.legado || ""} ${h.deusa || ""} ${h.efeito || ""} ${h.acerto || ""}`).includes(q))
    : aba === "trilha" ? HABILIDADES_DE_TRILHA.filter((h) => h.trilha === trilha)
    : aba === "legado" ? HABILIDADES_DE_LEGADO.filter((h) => h.legado === legado)
    : aba === "bencao" ? HABILIDADES_DE_BENCAO.filter((h) => h.deusa === deusa) : HABILIDADES_DE_CLASSE.filter((h) => h.classe === aba);
  const grupos = q ? [...new Set(lista.map(doGrupo))] : aba === "trilha" ? gruposDaTrilha(trilha) : aba === "legado" ? gruposDoLegado(legado) : aba === "bencao" ? ["Bênçãos", "Canalizar Divindade"] : gruposDaClasse(aba);
  const abaBotao = (id, nome) => (
    <button key={id} type="button" aria-pressed={!q && aba === id} onClick={() => { setAba(id); setBusca(""); }} style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${!q && aba === id ? C.vela : C.linha}`, background: !q && aba === id ? `${C.vela}33` : "transparent", color: !q && aba === id ? C.vela : C.ossoSuave }}>{nome}</button>
  );
  const origem = (h) => (h.trilha || h.legado || h.deusa || CLASSES_DO_CATALOGO.find((c) => c.id === h.classe)?.nome);
  return (
    <div role="dialog" aria-label="Habilidades do compêndio" style={{ border: `1px solid ${C.vela}`, borderRadius: 10, padding: 10, background: C.noite2, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <strong style={{ fontFamily: fT, fontSize: 13, color: C.vela, letterSpacing: 0.8 }}>Nova habilidade</strong>
        <span style={{ fontFamily: fX, fontSize: 13, color: C.ossoSuave }}>escolha uma do livro abaixo ou</span>
        {onCriarDoZero && <Botao onClick={onCriarDoZero}><Pencil size={12} /> Criar do zero</Botao>}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <Search size={14} color={C.ossoSuave} />
        <input aria-label="Buscar habilidade" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar em classes, trilhas, legados e bênçãos…" style={{ ...pequeno, flex: 1, minWidth: 150 }} />
        {CLASSES_DO_CATALOGO.map((c) => abaBotao(c.id, c.nome))}
        {abaBotao("trilha", "Trilhas")}
        {!q && aba === "trilha" && (
          <select aria-label="Trilha da lista" value={trilha} onChange={(e) => setTrilha(e.target.value)} style={{ ...pequeno, width: "auto" }}>
            {TRILHAS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        {abaBotao("legado", "Legados")}
        {!q && aba === "legado" && (
          <select aria-label="Legado da lista" value={legado} onChange={(e) => setLegado(e.target.value)} style={{ ...pequeno, width: "auto" }}>
            <optgroup label="Legados">{LEGADOS.map((t) => <option key={t} value={t}>{t}</option>)}</optgroup>
            <optgroup label="Maldições">{MALDICOES_DO_CATALOGO.map((t) => <option key={t} value={t}>{t}</option>)}</optgroup>
          </select>
        )}
        {abaBotao("bencao", "Bênçãos")}
        {!q && aba === "bencao" && (
          <select aria-label="Deusa da lista" value={deusa} onChange={(e) => setDeusa(e.target.value)} style={{ ...pequeno, width: "auto" }}>
            {NOMES_DAS_DEUSAS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        <Botao cor={C.ossoSuave} onClick={onFechar}>Fechar</Botao>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 4, maxHeight: 380, overflowY: "auto" }}>
        {grupos.map((g) => (
          <React.Fragment key={g}>
            <div style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 1.5, color: C.ossoSuave, marginTop: 4 }}>{g.toUpperCase()}{!q && aba === "trilha" && g === "Inicial" ? " · 2º NÍVEL" : !q && aba === "trilha" && g === "Avançada" ? " · 7º NÍVEL" : ""}</div>
            {lista.filter((h) => doGrupo(h) === g).map((h) => {
              const tem = jaTem.includes(h.id);
              return (
                <div key={h.id} data-catalogo={h.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "5px 7px", borderRadius: 7, border: `1px solid ${C.linha}` }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: fT, fontSize: 13, color: C.osso }}>{h.nome} <span style={{ fontFamily: fM, fontSize: 10.5, color: C.vela }}>{h.passiva ? "passiva" : `${h.custo} PE${h.execucao ? ` · ${(EXECUCOES.find((e) => e[0] === h.execucao) || [])[1]}` : ""}`}{h.prereq ? ` · só ${CLASSES_DO_CATALOGO.find((c) => c.id === h.prereq)?.nome}` : ""}{q ? ` · ${origem(h)}` : ""}</span></div>
                    <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{h.acerto || h.efeito}</div>
                  </div>
                  <Botao cheio={!tem} disabled={tem} onClick={() => onEscolher(h)} title={tem ? "Já está na ficha" : "Pôr na ficha"}>{tem ? <Check size={12} /> : <Plus size={12} />} {tem ? "Na ficha" : "Pôr"}</Botao>
                </div>
              );
            })}
          </React.Fragment>
        ))}
        {lista.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhuma habilidade com essa busca.</div>}
      </div>
    </div>
  );
}

function Habilidades({ f, muda, rolarNoChat, falarNoChat, gm, vantagem, onResultado }) {
  const lista = f.habilidades || [];
  const [catalogo, setCatalogo] = useState(false);
  const [catalogoHab, setCatalogoHab] = useState(false);
  // 11/12: arrastar pela alça (⋯ no topo do cartão) muda a ordem.
  const [pegando, setPegando] = useState(null);
  const [arrastando, setArrastando] = useState(null);
  const [sobre, setSobre] = useState(null);
  const jaTem = lista.map((h) => h.catalogo).filter(Boolean);
  const nova = (tipo) => muda({ habilidades: [...lista, { id: novoId("hab"), nome: "", tipo, camada: tipo === "magia" ? "Superficial" : "", custo: tipo === "magia" ? 2 : 1, efeito: "", modificacoes: [], ataque: null, _nova: true }] });
  return (
    <section aria-label="Habilidades e magias" style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 10, padding: 12, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, fontFamily: fT, fontSize: 14, letterSpacing: 1.2, color: C.espectro, display: "flex", alignItems: "center", gap: 6 }}><Wand2 size={15} /> Habilidades e magias</h3>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>PE {peAtual(f)}/{peMaximo(f)} · modificações até +{bonusDeProficiencia(nivelDaFicha(f))} PE</span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <Botao cheio={catalogoHab} onClick={() => { setCatalogoHab((v) => !v); setCatalogo(false); }} title="Escolher do compêndio do livro ou criar do zero"><Plus size={13} /> Habilidade <BookOpen size={12} /></Botao>
          <Botao cheio={catalogo} cor={C.espectro} onClick={() => { setCatalogo((v) => !v); setCatalogoHab(false); }} title="Escolher do compêndio do livro ou criar do zero"><Plus size={13} /> Magia <BookOpen size={12} /></Botao>
        </span>
      </div>
      {catalogoHab && <SeletorDeHabilidades classeInicial={f.classe} trilhaInicial={f.trilha} legadoInicial={f.legado} deusaInicial={f.deusa} jaTem={jaTem} onFechar={() => setCatalogoHab(false)} onCriarDoZero={() => { setCatalogoHab(false); nova("habilidade"); }} onEscolher={(h) => muda({ habilidades: [...lista, h.deusa ? bencaoParaFicha(h, novoId) : h.legado ? legadoParaFicha(h, novoId) : h.trilha ? trilhaParaFicha(h, novoId) : habilidadeParaFicha(h, novoId)] })} />}
      {catalogo && <SeletorDeMagias jaTem={jaTem} onFechar={() => setCatalogo(false)} onCriarDoZero={() => { setCatalogo(false); nova("magia"); }} onEscolher={(m) => muda({ habilidades: [...lista, ...paraFicha(m, novoId)] })} />}
      {lista.length === 0 && <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhuma habilidade ou magia ainda.</div>}
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))", alignItems: "start" }}>
      {lista.map((h) => (
        <div key={h.id} data-arrastar-hab={h.id} draggable={pegando === h.id}
          onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", h.id); } catch (x) { /* ok */ } setArrastando(h.id); }}
          onDragEnd={() => { setArrastando(null); setPegando(null); setSobre(null); }}
          onDragOver={(e) => { if (!arrastando || arrastando === h.id) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (sobre !== h.id) setSobre(h.id); }}
          onDragLeave={() => sobre === h.id && setSobre(null)}
          onDrop={(e) => { e.preventDefault(); if (arrastando && arrastando !== h.id) muda({ habilidades: moverNaLista(lista, arrastando, h.id) }); setArrastando(null); setPegando(null); setSobre(null); }}
          style={{ position: "relative", opacity: arrastando === h.id ? 0.45 : 1, outline: sobre === h.id ? `2px dashed ${C.vela}` : "none", outlineOffset: 2, borderRadius: 10 }}>
          <button type="button" data-so-na-tela aria-label={`Arrastar ${h.nome || "habilidade"}`} title="Arraste para mudar a ordem"
            onPointerDown={() => setPegando(h.id)} onPointerUp={() => !arrastando && setPegando(null)}
            style={{ position: "absolute", top: 4, left: "50%", transform: "translateX(-50%)", zIndex: 2, border: "none", background: "transparent", color: C.ossoSuave, cursor: "grab", padding: "0 10px", lineHeight: 0 }}><GripHorizontal size={14} /></button>
          <CartaoHabilidade f={f} h={h} muda={muda} rolarNoChat={rolarNoChat} falarNoChat={falarNoChat} gm={gm} vantagem={vantagem} onResultado={onResultado} />
        </div>
      ))}
      </div>
    </section>
  );
}

// ---- Ficha no formato da folha em PDF (08/12) --------------------------
// Seis folhas da "Ficha Skyfall — E se... a Terceira Grande Queda?":
// Face (folha 1), Origem (2), Classe & Trilha (3), Habilidades & Magias
// (4 e 5) e Inventário & Crônica (6).
const FOLHAS = [
  { id: "face", nome: "Face" },
  { id: "origem", nome: "Origem" },
  { id: "classe", nome: "Classe & Trilha" },
  { id: "habilidades", nome: "Habilidades & Magias" },
  { id: "inventario", nome: "Inventário & Crônica" },
];
const EXECUCOES = [["A", "ação"], ["B", "ação bônus"], ["R", "reação"], ["L", "livre"], ["N", "mais de uma ação"]];
const ORIGENS_HAB = ["LEG", "CLS", "TRI", "MAG", "ITEM"];

function Faixa({ titulo, extra, cor = C.vela }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", background: C.noite, borderBottom: `1px solid ${C.linha}`, margin: "-12px -12px 10px", padding: "7px 12px", borderRadius: "10px 10px 0 0" }}>
      <span style={{ fontFamily: fT, fontSize: 12.5, letterSpacing: 2.5, color: cor, textTransform: "uppercase" }}>{titulo}</span>
      {extra && <span style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, marginLeft: "auto" }}>{extra}</span>}
    </div>
  );
}
function Bloco({ titulo, extra, cor, children, style }) {
  return (
    <section aria-label={titulo} style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 10, padding: 12, minWidth: 0, ...style }}>
      {titulo && <Faixa titulo={titulo} extra={extra} cor={cor} />}
      {children}
    </section>
  );
}
function Campo({ rot, children, style }) {
  return <label style={{ display: "block", minWidth: 0, ...style }}><span style={rotulo}>{rot}</span>{children}</label>;
}
function Texto({ f, muda, k, rot, linhas = 3, placeholder }) {
  return <textarea aria-label={rot} value={f[k] || ""} rows={linhas} placeholder={placeholder} onChange={(e) => muda({ [k]: e.target.value })} style={{ ...campo, resize: "vertical", lineHeight: 1.5 }} />;
}
function Linha({ f, muda, k, rot, ...rest }) {
  return <input aria-label={rot} value={f[k] ?? ""} onChange={(e) => muda({ [k]: e.target.value })} style={campo} {...rest} />;
}
// Número com − e +; vazio vira null (usa o calculado).
function Contador({ valor, onMudar, rot, min = -99, max = 999, grande = false }) {
  const v = Number(valor) || 0;
  const b = { width: 26, height: 26, borderRadius: 6, border: `1px solid ${C.linha}`, background: "transparent", color: C.osso, cursor: "pointer" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <button type="button" aria-label={`${rot} −1`} onClick={() => onMudar(Math.max(min, v - 1))} style={b}>−</button>
      <span data-recurso={rot} style={{ fontFamily: fT, fontSize: grande ? 26 : 18, color: C.osso, minWidth: grande ? 46 : 30, textAlign: "center" }}>{valor ?? "—"}</span>
      <button type="button" aria-label={`${rot} +1`} onClick={() => onMudar(Math.min(max, v + 1))} style={b}>+</button>
    </div>
  );
}
function Caixinhas({ total, marcadas, onMudar, rot, cor }) {
  return (
    <div role="group" aria-label={rot} style={{ display: "flex", gap: 5 }}>
      {Array.from({ length: total }, (_, i) => (
        <button key={i} type="button" aria-label={`${rot} ${i + 1}`} aria-pressed={i < marcadas} onClick={() => onMudar(i < marcadas ? i : i + 1)}
          style={{ width: 20, height: 20, borderRadius: 4, cursor: "pointer", border: `2px solid ${cor}`, background: i < marcadas ? cor : "transparent" }} />
      ))}
    </div>
  );
}
// Tabela editável simples (talentos, itens, sigilos, recursos).
function TabelaEditavel({ linhas, colunas, onMudar, novo, rot, rotuloNovo = "Linha", rodape = null }) {
  const l = Array.isArray(linhas) ? linhas : [];
  const muda = (id, p) => onMudar(l.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: colunas.length > 3 ? 460 : 0 }}>
          <thead><tr>{colunas.map((c) => <th key={c.k} style={{ ...rotulo, display: "table-cell", textAlign: "left", padding: "0 4px 3px", width: c.largura }}>{c.rotulo}</th>)}<th style={{ width: 24 }} /></tr></thead>
          <tbody>
            {l.map((x) => (
              <tr key={x.id}>
                {colunas.map((c) => (
                  <td key={c.k} style={{ padding: 2 }}>
                    {c.opcoes
                      ? <select aria-label={`${rot}: ${c.rotulo}${x.nome ? ` (${x.nome})` : ""}`} value={c.valor ? c.valor(x) : x[c.k] ?? ""} onChange={(e) => (c.aoMudar ? c.aoMudar(x, e.target.value) : muda(x.id, { [c.k]: e.target.value }))} style={{ ...pequeno, padding: "3px 2px", ...(c.estilo ? c.estilo(x) : {}) }}>
                          {c.opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                        </select>
                      : <input aria-label={`${rot}: ${c.rotulo}`} value={x[c.k] ?? ""} onChange={(e) => muda(x.id, { [c.k]: e.target.value })} style={{ ...pequeno, padding: "4px 6px" }} />}
                  </td>
                ))}
                <td><button type="button" aria-label={`Remover linha de ${rot}`} onClick={() => onMudar(l.filter((y) => y.id !== x.id))} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={12} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>{rodape}<Botao cor={C.ossoSuave} onClick={() => onMudar([...l, { id: novoId("l"), ...novo }])}><Plus size={12} /> {rotuloNovo}</Botao></div>
    </div>
  );
}
// 16/12 (Pedro): pôr no Equipamento um item do compêndio, num menu só,
// agrupado e com o resumo de cada item (dano/RD, volume, preço).
function ItemDoCompendio({ aoEscolher }) {
  return (
    <select aria-label="Adicionar item do compêndio" value="" onChange={(e) => e.target.value && aoEscolher(e.target.value)}
      style={{ ...pequeno, width: 220, maxWidth: "100%", padding: "4px 8px", borderColor: C.vela, color: C.vela, cursor: "pointer" }}>
      <option value="">+ Item do compêndio…</option>
      {CATALOGO_DE_ITENS.map((g) => <optgroup key={g.grupo} label={g.grupo}>{g.itens.map((x) => <option key={x.nome} value={x.nome}>{x.nome} — {x.resumo}</option>)}</optgroup>)}
    </select>
  );
}
// 15/12 (Pedro): itens mágicos que mudam números da ficha (dod/itensMagicos.js).
// Equipado: os efeitos já entram nas Proteções, atributos, PV, redução,
// deslocamento, acerto, dano e iniciativa.
function ItensMagicos({ f, muda }) {
  const itens = itensMagicosDaFicha(f);
  const [aberto, setAberto] = useState(null);
  const gravar = (lista) => muda({ itensMagicos: lista });
  const mudaItem = (id, p) => gravar(itens.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const mudaEfeito = (x, p) => mudaItem(x.id, { efeitos: { ...(x.efeitos || {}), ...p } });
  const numero = (v) => (String(v).trim() === "" || String(v).trim() === "-" ? v : Number(String(v).replace(",", ".")) || 0);
  const caixa = { ...pequeno, padding: "4px 6px", width: 64 };
  const campoNum = (x, rot, valor, aoMudar, suf) => (
    <label style={{ display: "grid", gap: 2, fontFamily: fM, fontSize: 10, color: C.ossoSuave }}>
      <span>{rot}{suf ? ` (${suf})` : ""}</span>
      <input aria-label={`${x.nome || "Item"}: ${rot}`} inputMode="numeric" value={valor ?? ""} placeholder="0" onChange={(e) => aoMudar(numero(e.target.value))} style={caixa} />
    </label>
  );
  return (
    <Bloco titulo="Itens mágicos" extra="equipados, os efeitos já somam na ficha">
      {itens.length === 0 && <div style={{ fontFamily: fX, fontSize: 13, color: C.ossoSuave, fontStyle: "italic", marginBottom: 6 }}>Nenhum item mágico. Ex.: um anel que dá +1 nas Proteções físicas.</div>}
      <div style={{ display: "grid", gap: 6 }}>
        {itens.map((x) => {
          const resumo = resumoDoItem(x);
          const ab = aberto === x.id;
          return (
            <div key={x.id} data-item-magico={x.nome || "sem nome"} style={{ border: `1px solid ${x.equipado !== false ? C.espectro : C.linha}`, borderRadius: 10, padding: 8, display: "grid", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: fM, fontSize: 11, color: x.equipado !== false ? C.espectro : C.ossoSuave }}>
                  <input type="checkbox" checked={x.equipado !== false} onChange={(e) => mudaItem(x.id, { equipado: e.target.checked })} aria-label={`${x.nome || "Item"} equipado`} /> equipado
                </label>
                <input aria-label="Nome do item mágico" value={x.nome || ""} placeholder="Nome (ex.: Anel de Proteção)" onChange={(e) => mudaItem(x.id, { nome: e.target.value })} style={{ ...pequeno, padding: "4px 6px", flex: "1 1 160px", fontWeight: 600 }} />
                <Botao cor={C.ossoSuave} onClick={() => setAberto(ab ? null : x.id)}>{ab ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Efeitos</Botao>
                <button type="button" aria-label={`Remover ${x.nome || "item mágico"}`} onClick={() => { if (window.confirm(`Remover ${x.nome || "este item mágico"}?`)) gravar(itens.filter((y) => y.id !== x.id)); }} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><Trash2 size={13} /></button>
              </div>
              {resumo && <div data-resumo-item style={{ fontFamily: fM, fontSize: 11, color: x.equipado !== false ? C.espectro : C.ossoSuave }}>{resumo}{x.equipado === false ? " (não equipado: não soma)" : ""}</div>}
              {ab && (
                <div style={{ display: "grid", gap: 8 }}>
                  <div>
                    <span style={rotulo}>Atributos</span>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {ATRIBUTOS_DO_ITEM.map(([a, sig]) => <React.Fragment key={a}>{campoNum(x, sig, x.efeitos?.atributos?.[a], (v) => mudaEfeito(x, { atributos: { ...(x.efeitos?.atributos || {}), [a]: v } }))}</React.Fragment>)}
                    </div>
                  </div>
                  <div>
                    <span style={rotulo}>Proteções</span>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {campoNum(x, "Físicas", x.efeitos?.protFisicas, (v) => mudaEfeito(x, { protFisicas: v }))}
                      {campoNum(x, "Mentais", x.efeitos?.protMentais, (v) => mudaEfeito(x, { protMentais: v }))}
                      {ATRIBUTOS_DO_ITEM.map(([a, sig]) => <React.Fragment key={a}>{campoNum(x, `Só ${sig}`, x.efeitos?.prot?.[a], (v) => mudaEfeito(x, { prot: { ...(x.efeitos?.prot || {}), [a]: v } }))}</React.Fragment>)}
                    </div>
                  </div>
                  <div>
                    <span style={rotulo}>Combate e outros</span>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "end" }}>
                      {CAMPOS_DO_ITEM.filter(([k]) => k !== "protFisicas" && k !== "protMentais").map(([k, rot, suf]) => <React.Fragment key={k}>{campoNum(x, rot, x.efeitos?.[k], (v) => mudaEfeito(x, { [k]: v }), suf)}</React.Fragment>)}
                      <label style={{ display: "grid", gap: 2, fontFamily: fM, fontSize: 10, color: C.ossoSuave }}>
                        <span>Dano extra nos ataques</span>
                        <input aria-label={`${x.nome || "Item"}: dano extra`} value={x.efeitos?.danoAtaque || ""} placeholder="ex.: 1d6" onChange={(e) => mudaEfeito(x, { danoAtaque: e.target.value })} style={{ ...caixa, width: 90 }} />
                      </label>
                    </div>
                  </div>
                  <label style={{ display: "grid", gap: 2 }}>
                    <span style={rotulo}>Descrição e outros efeitos (texto)</span>
                    <textarea aria-label={`${x.nome || "Item"}: descrição`} value={x.descricao || ""} rows={2} onChange={(e) => mudaItem(x.id, { descricao: e.target.value })} style={{ ...pequeno, padding: "5px 7px", resize: "vertical" }} />
                  </label>
                </div>
              )}
              {!ab && x.descricao && <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave }}>{x.descricao}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 6 }}><Botao cor={C.ossoSuave} onClick={() => { const n = novoItemMagico(novoId("im")); gravar([...itens, n]); setAberto(n.id); }}><Plus size={12} /> Item mágico</Botao></div>
    </Bloco>
  );
}
const grade = (min) => ({ display: "grid", gap: 10, gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`, alignItems: "start" });

// 08/12: clicar no retrato abre o seletor de arquivo; a imagem é reduzida
// (até 512 px) e sobe pro bucket público "retratos", como no Point.
function RetratoComUpload({ f, muda }) {
  const entrada = useRef(null);
  const [estado, setEstado] = useState({ enviando: false, erro: null });
  // 11/12: antes de subir, abre o enquadramento (arrastar + zoom).
  const [ajuste, setAjuste] = useState(null); // { fonte: File | url, novo: bool }
  const pasta = `dod-${String(f.id).replace(/^ficha:/, "")}`;
  function escolher(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) { setEstado({ enviando: false, erro: "Escolha um arquivo de imagem." }); return; }
    setEstado({ enviando: false, erro: null });
    setAjuste({ fonte: arquivo, novo: true });
  }
  const original = f.retratoDe === f.retrato && f.retratoOriginal ? f.retratoOriginal : f.retrato;
  async function salvarAjuste(blob) {
    setEstado({ enviando: true, erro: null });
    try {
      const url = await uploadPortrait(blob, pasta);
      const patch = { retrato: url, retratoDe: url };
      if (ajuste.novo) patch.retratoOriginal = await uploadPortrait(ajuste.fonte, pasta, 1400);
      else patch.retratoOriginal = original;
      muda(patch);
      setAjuste(null);
      setEstado({ enviando: false, erro: null });
    } catch (err) {
      setEstado({ enviando: false, erro: err?.message || "Não deu pra enviar a imagem." });
      throw err;
    }
  }
  return (
    <>
      <button type="button" onClick={() => entrada.current?.click()} disabled={estado.enviando} aria-label="Trocar retrato (enviar imagem do computador)" title="Clique para enviar uma imagem do computador"
        style={{ position: "relative", width: 96, height: 96, padding: 0, borderRadius: "50%", cursor: estado.enviando ? "wait" : "pointer", background: f.retrato ? `center/cover url("${f.retrato}")` : C.noite2, border: `3px solid ${C.vela}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fT, fontSize: 32, color: C.vela, overflow: "hidden" }}>
        {!f.retrato && !estado.enviando && (f.nome || "?").slice(0, 1)}
        <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "3px 0 5px", background: C.veu, color: C.osso, fontFamily: fM, fontSize: 9.5, letterSpacing: 0.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 3 }}>
          <Camera size={11} /> {estado.enviando ? "enviando…" : "trocar"}
        </span>
      </button>
      {f.retrato && !estado.enviando && <button type="button" data-so-na-tela onClick={() => setAjuste({ fonte: original, novo: false })} style={{ background: "none", border: `1px solid ${C.linha}`, borderRadius: 999, padding: "2px 10px", cursor: "pointer", color: C.ossoSuave, fontFamily: fM, fontSize: 10, letterSpacing: 0.5 }}>ajustar</button>}
      {ajuste && <AjustarRetrato fonte={ajuste.fonte} cores={C} onSalvar={salvarAjuste} onCancelar={() => setAjuste(null)} />}
      <input ref={entrada} type="file" accept="image/*" onChange={escolher} aria-label="Arquivo do retrato" style={{ display: "none" }} />
      {estado.erro
        ? <div role="alert" style={{ maxWidth: 120, textAlign: "center", fontFamily: fX, fontSize: 11.5, color: C.vermelho }}>{estado.erro}</div>
        : <div style={{ fontFamily: fT, fontSize: 11, letterSpacing: 3, color: C.ossoSuave }}>SKYFALL</div>}
    </>
  );
}

function Cabecalho({ f, muda }) {
  const select = (valor, opcoes, onChange, aria) => (
    <select aria-label={aria} value={valor || ""} onChange={(e) => onChange(e.target.value)} style={campo}>
      <option value="">—</option>
      {opcoes.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.id} value={o.id}>{o.nome}</option>))}
    </select>
  );
  return (
    <section aria-label="Identidade" style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, padding: 14, display: "grid", gap: 14, gridTemplateColumns: "auto minmax(0, 1fr)" }}>
      <div style={{ display: "grid", gap: 6, justifyItems: "center", alignContent: "start" }}>
        <RetratoComUpload f={f} muda={muda} />
      </div>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(130px, 100%), 1fr))", alignContent: "start" }}>
        <Campo rot="Nome da personagem" style={{ gridColumn: "span 2" }}><input aria-label="Nome" value={f.nome} onChange={(e) => muda({ nome: e.target.value })} style={{ ...campo, fontFamily: fT, fontSize: 18, letterSpacing: 1 }} /></Campo>
        <Campo rot="Jogador(a)"><Linha f={f} muda={muda} k="jogador" rot="Jogador" /></Campo>
        <Campo rot="Pronomes"><Linha f={f} muda={muda} k="pronomes" rot="Pronomes" /></Campo>
        <Campo rot="Classe">{select(f.classe, CLASSES, (v) => muda({ classe: v }), "Classe")}</Campo>
        <Campo rot="Nível"><input aria-label="Nível" type="number" min={NIVEL_MIN} max={NIVEL_MAX} value={f.nivel} onChange={(e) => muda({ nivel: e.target.value })} style={campo} /></Campo>
        <Campo rot="Trilha">{select(f.trilha, TRILHAS, (v) => muda({ trilha: v }), "Trilha")}</Campo>
        <Campo rot="Legado">{select(f.legado, LEGADOS, (v) => muda({ legado: v }), "Legado")}</Campo>
        <Campo rot="Herança"><CampoHeranca f={f} muda={muda} aria="Herança" /></Campo>
        <Campo rot="Antecedente"><CampoAntecedente f={f} muda={muda} aria="Antecedente" /></Campo>
        <Campo rot="Maldição">{select(f.maldicao, MALDICOES, (v) => muda({ maldicao: v }), "Maldição")}</Campo>
        <Campo rot="Deusa">{select(f.deusa, NOMES_DAS_DEUSAS, (v) => muda({ deusa: v, bencaos: [] }), "Deusa")}</Campo>
        {f.deusa && <Bencaos f={f} muda={muda} />}
        <Campo rot="Tipo de criatura"><Linha f={f} muda={muda} k="tipoCriatura" rot="Tipo de criatura" /></Campo>
        <Campo rot="Tamanho"><Linha f={f} muda={muda} k="tamanho" rot="Tamanho" /></Campo>
        <Campo rot="Progressão / XP"><Linha f={f} muda={muda} k="xp" rot="Progressão" /></Campo>
        <Campo rot="Retrato (link)"><Linha f={f} muda={muda} k="retrato" rot="Retrato" placeholder="https://…" /></Campo>
      </div>
    </section>
  );
}

// As três bênçãos da Deusa da ficha: marcar põe sozinho em Habilidades & Magias.
// Devoto: duas no 2º nível (Devoção Exemplar), a terceira no 7º.
function Bencaos({ f, muda }) {
  const tem = Array.isArray(f.bencaos) ? f.bencaos : [];
  const n = nivelDaFicha(f);
  const dica = f.trilha === "Devoto" ? (n >= 7 ? "Devoto: as três" : n >= 2 ? "Devoto: duas (a 3ª no 7º)" : "Devoto: a partir do 2º nível") : "outras fontes: marque as que recebeu";
  return (
    <div style={{ minWidth: 0, gridColumn: "span 2" }}>
      <span style={rotulo}>{`Bênçãos · ${dica}`}</span>
      <div role="group" aria-label="Bênçãos" data-bencaos style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {bencaosDaDeusa(f.deusa).map((b) => {
          const on = tem.includes(b);
          return (
            <button key={b} type="button" aria-pressed={on} onClick={() => muda({ bencaos: on ? tem.filter((x) => x !== b) : [...tem, b] })}
              style={{ padding: "4px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${on ? C.espectro : C.linha}`, background: on ? `${C.espectro}33` : "transparent", color: on ? C.espectro : C.ossoSuave }}>
              {on ? "✓ " : ""}{b}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Atributos({ f, muda, rolar }) {
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  return (
    <section aria-label="Atributos" style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(112px, 100%), 1fr))" }}>
      <div style={{ background: C.noite, border: `1px solid ${C.vela}`, borderRadius: 10, padding: 10, textAlign: "center", display: "grid", alignContent: "center", gap: 4 }}>
        <div style={{ fontFamily: fT, fontSize: 10.5, letterSpacing: 1.5, color: C.vela }}>BÔNUS DE PROFICIÊNCIA</div>
        <div data-proficiencia={prof} style={{ fontFamily: fT, fontSize: 30, color: C.osso }}>{sinal(prof)}</div>
        <div style={{ fontFamily: fM, fontSize: 9.5, color: C.ossoSuave }}>Proteção = 10 + atributo + prof. (se ●)</div>
      </div>
      {ATRIBUTOS.map((a) => {
        const v = valorDoAtributo(f, a.id);
        const base = atributoBase(f, a.id);
        const aumentos = aumentosDoAtributo(f, a.id);
        const protAuto = protecoesAutomaticas(f)[a.id];
        const temProt = (f.protecoes || []).includes(a.id) || !!protAuto;
        return (
          <div key={a.id} data-atributo={a.id} style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "8px 6px", textAlign: "center" }}>
            <div style={{ fontFamily: fT, fontSize: 16, letterSpacing: 2, color: C.osso }}>{a.sigla}</div>
            <div style={{ fontFamily: fM, fontSize: 9.5, color: C.ossoSuave, letterSpacing: 1 }}>{a.nome.toUpperCase()}</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 2 }}>
              <button type="button" aria-label={`${a.nome} −1`} disabled={base <= ATRIBUTO_MIN} onClick={() => muda({ atributos: { ...f.atributos, [a.id]: base - 1 } })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", fontSize: 18 }}>−</button>
              <button type="button" title={`Teste de ${a.nome}`} onClick={() => rolar({ atributo: a.id })} style={{ border: "none", background: "transparent", cursor: "pointer", fontFamily: fT, fontSize: 28, color: C.osso, minWidth: 44 }}>{sinal(v)}</button>
              <button type="button" aria-label={`${a.nome} +1`} disabled={base >= ATRIBUTO_MAX} onClick={() => muda({ atributos: { ...f.atributos, [a.id]: base + 1 } })} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", fontSize: 18 }}>+</button>
            </div>
            {aumentos.length > 0 && <div data-aumento-atributo={a.id} title={aumentos.join(", ")} style={{ fontFamily: fM, fontSize: 9.5, color: C.vela, marginBottom: 3 }}>base {sinal(base)} · +{aumentos.length} {aumentos.length === 1 ? aumentos[0] : "aumentos"}</div>}
            <button type="button" aria-label={`Proficiente na Proteção de ${a.nome}`} aria-pressed={temProt}
              title={protAuto ? `Proficiente por: ${protAuto.join(", ")}` : undefined}
              onClick={() => { const salva = (f.protecoes || []).includes(a.id); muda({ protecoes: salva ? f.protecoes.filter((x) => x !== a.id) : [...(f.protecoes || []), a.id] }); }}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, border: `1px solid ${temProt ? C.vela : C.linha}`, borderRadius: 999, background: "transparent", padding: "2px 8px", cursor: "pointer", color: temProt ? C.vela : C.ossoSuave, fontFamily: fM, fontSize: 10.5 }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", border: `1.5px solid currentColor`, background: temProt ? C.vela : "transparent" }} />
              PROTEÇÃO <strong data-protecao={a.id} style={{ fontFamily: fT, fontSize: 14, color: C.osso }}>{protecao(f, a.id)}</strong>
            </button>
          </div>
        );
      })}
    </section>
  );
}

function BotaoGrau({ g, onClick, rot }) {
  return (
    <button type="button" aria-label={`${rot}: ${g || "sem proficiência"}`} title="Clique: sem → proficiente → expert" onClick={onClick}
      style={{ width: 18, height: 18, flexShrink: 0, borderRadius: "50%", cursor: "pointer", border: `2px solid ${g ? C.vela : C.linha}`, background: g === "expert" ? C.vela : g === "prof" ? `${C.vela}55` : "transparent", color: C.noite, fontFamily: fM, fontSize: 9, fontWeight: 700, padding: 0, lineHeight: "14px" }}>
      {g === "expert" ? "E" : ""}
    </button>
  );
}
const proximoGrau = (g) => (g === "" ? "prof" : g === "prof" ? "expert" : "");

function Pericias({ f, muda, rolar, atributoTeste }) {
  const autoPericias = periciasAutomaticas(f);
  const aptidoes = aptidoesDaFicha(f);
  const mudaApt = (i, p) => muda({ aptidoesLista: aptidoes.map((a, j) => (j === i ? { ...a, ...p } : a)) });
  const total = (b) => sinal(valorDoAtributo(f, atributoTeste) + b);
  const numero = { ...pequeno, width: 44, padding: "3px 4px", textAlign: "center" };
  const linha = { display: "flex", alignItems: "center", gap: 6, padding: "3px 0", borderBottom: `1px solid ${C.linha}55` };
  const linhas = [];
  PERICIAS.forEach((p) => {
    if (p === "Aptidão") {
      aptidoes.forEach((a, i) => linhas.push(
        <div key={`apt${i}`} data-pericia={`Aptidão ${i + 1}`} style={linha}>
          <BotaoGrau g={a.grau} rot={`Aptidão ${i + 1}`} onClick={() => mudaApt(i, { grau: proximoGrau(a.grau) })} />
          <span style={{ fontFamily: fX, fontSize: 13, color: a.grau ? C.osso : C.ossoSuave }}>Aptidão{a.auto && <span data-aptidao-auto={i + 1} title={`Proficiente por: ${a.autoFonte}`} style={{ fontFamily: fM, fontSize: 9.5, color: C.vela, marginLeft: 4, display: "inline-block", maxWidth: 76, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "bottom" }}>· {a.autoFonte}</span>}</span>
          <input aria-label={`Aptidão ${i + 1}: qual`} value={a.nome} placeholder={a.auto ? "qual? (ex.: Navegação)" : "____"} onChange={(e) => mudaApt(i, { nome: e.target.value })} style={{ ...pequeno, flex: 1, minWidth: 0, padding: "3px 6px" }} />
          <input aria-label={`Aptidão ${i + 1}: outro`} type="number" value={a.outro || ""} onChange={(e) => mudaApt(i, { outro: e.target.value })} style={numero} />
          <span style={{ fontFamily: fM, fontSize: 12, color: C.osso, width: 30, textAlign: "right" }}>{total(bonusDaAptidao(f, i))}</span>
          <button type="button" aria-label={`Testar Aptidão ${a.nome || i + 1}`} onClick={() => rolar({ atributo: atributoTeste, pericia: `Aptidão${a.nome ? ` com ${a.nome}` : ""}`, bonus: bonusDaAptidao(f, i) })} style={{ border: "none", background: "transparent", color: C.vela, cursor: "pointer", padding: 0 }}><Dices size={14} /></button>
        </div>));
      return;
    }
    const g = grauNaPericia(f, p);
    const doLegado = autoPericias[p];
    linhas.push(
      <div key={p} data-pericia={p} style={linha}>
        <BotaoGrau g={g} rot={p} onClick={() => muda({ pericias: { ...f.pericias, [p]: proximoGrau(g) || undefined } })} />
        <span style={{ flex: 1, fontFamily: fX, fontSize: 13.5, color: g ? C.osso : C.ossoSuave, textTransform: "uppercase", letterSpacing: 0.5 }}>{p}{doLegado && <span data-pericia-auto={p} title={`${doLegado.grau === "expert" ? "Expert" : "Proficiente"} por: ${doLegado.fontes.join(", ")}`} style={{ fontFamily: fM, fontSize: 9.5, color: C.vela, textTransform: "none", marginLeft: 6 }}>· {doLegado.fontes[0]}</span>}</span>
        <input aria-label={`${p}: outro`} type="number" value={f.periciaOutros?.[p] || ""} onChange={(e) => muda({ periciaOutros: { ...(f.periciaOutros || {}), [p]: e.target.value } })} style={numero} />
        <span style={{ fontFamily: fM, fontSize: 12, color: C.osso, width: 30, textAlign: "right" }}>{total(bonusDaPericia(f, p))}</span>
        <button type="button" aria-label={`Testar ${p}`} onClick={() => rolar({ atributo: atributoTeste, pericia: p })} style={{ border: "none", background: "transparent", color: C.vela, cursor: "pointer", padding: 0 }}><Dices size={14} /></button>
      </div>);
  });
  return (
    <Bloco titulo="Perícias" extra={`OUTRO · TOTAL (${ATRIBUTOS.find((a) => a.id === atributoTeste)?.sigla})`}>
      <div>{linhas}</div>
      <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, marginTop: 6 }}>○ sem · ◐ proficiente · ● expert (2× o bônus)</div>
    </Bloco>
  );
}

// Efeitos numéricos de habilidades (dod/efeitos.js): os fixos já estão nas
// contas; os situacionais valem enquanto o botão estiver ligado.
function EfeitosDeHabilidades({ f, fichas = [], muda, passarTurno }) {
  const efeitos = efeitosDaFicha(f).filter((e) => !e.item); // itens mágicos têm o bloco deles
  // Comando Tático recebido: aparece quando alguma ficha (esta ou outra) tem o talento.
  const todas = [f, ...fichas.filter((x) => x.id !== f.id)];
  const recebidos = EFEITOS_RECEBIDOS.map((e) => ({ ...e, quem: quemDa(e, todas), ativo: (f.situacoes || []).includes(e.id) })).filter((e) => e.quem.length || e.ativo);
  // Comandos Táticos que esta ficha deu e ainda estão ligados em outras.
  const deiComando = fichas.some((x) => x.id !== f.id && x.comandoDe === f.id && (x.situacoes || []).some((id) => id.startsWith("comando-recebido:")));
  const magiasEmMim = EFEITOS_DE_MAGIA.map((e) => ({ ...e, quem: quemDa(e, todas), ativo: (f.situacoes || []).includes(e.id) })).filter((e) => e.quem.length || e.ativo);
  if (!efeitos.length && !recebidos.length && !magiasEmMim.length) return null;
  const fixos = efeitos.filter((e) => !e.situacao);
  const sit = efeitos.filter((e) => e.situacao && !e.recebido);
  const profDe = (x) => bonusDeProficiencia(nivelDaFicha(x));
  const alternarRecebido = (e) => {
    const situacoes = alternarSituacao(f, e.id);
    const ligando = situacoes.includes(e.id);
    const cmd = [...e.quem].sort((a, b) => profDe(b) - profDe(a))[0];
    const bonus = cmd ? profDe(cmd) : Number(f.comandoBonus) || profDe(f);
    muda({ situacoes, ...(ligando ? { comandoBonus: bonus, comandoDe: cmd?.id || null } : {}) });
  };
  const sig = (x) => (x === "chave" ? "atributo-chave" : ATRIBUTOS.find((a) => a.id === x)?.sigla || x);
  const resumo = (e) => [e.pv && "PV", e.pvTemp && `+${e.pvTemp} PV temporários`, e.reducao && "redução", (e.protFisicas || e.protMentais || e.prot) && (e.protFisicas && e.protFisicas === e.protMentais ? `+${e.protFisicas} em todas as Proteções` : "Proteções"), e.desloc && "deslocamento", e.deslocDobra && "deslocamento ×2", e.protMinFisicas && `Proteções físicas ≥ ${e.protMinFisicas}`, e.lembrete && "lembrete (não soma nada)",
    (e.iniciativaDados || e.iniciativaAtributo) && "iniciativa", (e.acerto || e.acertoSe) && "acerto", (e.danoArma || e.danoAtaque) && "dano", e.danoSe && (e.danoSe.descritores?.includes("ÁCIDO") ? "dano em ataques ácidos, necróticos ou de controle" : "dano"), e.tipoDano && `dano vira ${e.tipoDano.toUpperCase()}`,
    e.atributoArma && `ataques com arma usam ${sig(e.atributoArma)}`, e.atributoAtaques && `ataques e testes com ${sig(e.atributoAtaques)}`].filter(Boolean).join(", ");
  // Botões: cada efeito-pai seguido das opções dele.
  const raiz = sit.filter((e) => e.botao && !e.escolha);
  const ordem = raiz.flatMap((e) => [e, ...sit.filter((x) => x.botao && x.escolha === e.id)]);
  const juntos = sit.filter((e) => e.depende && !e.botao);
  const alternar = (e) => {
    const situacoes = alternarSituacao(f, e.id);
    const ligando = situacoes.includes(e.id);
    muda({ situacoes, ...(ligando && e.pvTemp ? { pvTemp: Math.max(Number(f.pvTemp) || 0, e.pvTemp) } : {}) });
  };
  return (
    <Bloco titulo="Efeitos de habilidades" extra="já somados na ficha e nas rolagens">
      {passarTurno && ((f.situacoes || []).length > 0 || deiComando) && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
          <Botao onClick={passarTurno} title="Começa o seu próximo turno: desliga o que dura até o fim do turno ou até o começo do próximo (e os Comandos Táticos que você deu)">Próximo turno</Botao>
        </div>
      )}
      {fixos.length > 0 && (
        <div data-efeitos-fixos style={{ fontFamily: fX, fontSize: 13, color: C.ossoSuave, marginBottom: sit.length ? 8 : 0 }}>
          Sempre: {fixos.map((e) => `${e.nome} (${resumo(e)})`).join(" · ")}
        </div>
      )}
      {ordem.length > 0 && (
        <>
          <div style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, marginBottom: 4 }}>LIGUE QUANDO VALER</div>
          <div role="group" aria-label="Efeitos situacionais" style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {ordem.map((e) => (
              <button key={e.id} type="button" data-efeito={e.id} aria-pressed={e.ativo} disabled={e.autoLigado} onClick={() => alternar(e)} title={e.autoLigado ? `${e.nome}: ligado sozinho pelo que está equipado no Inventário` : `${e.nome}: ${e.situacao}`}
                style={{ padding: "4px 8px", borderRadius: 6, cursor: e.autoLigado ? "default" : "pointer", fontFamily: fM, fontSize: 11, textAlign: "left", marginLeft: e.escolha ? 14 : 0, border: `1px ${e.escolha ? "dashed" : "solid"} ${e.ativo ? C.espectro : C.linha}`, background: e.ativo ? `${C.espectro}33` : "transparent", color: e.ativo ? C.espectro : C.ossoSuave }}>
                {e.ativo ? "✓ " : e.escolha ? "↳ " : ""}{e.nome} <span style={{ opacity: 0.8 }}>· {e.autoLigado ? "automático (equipamento)" : e.situacao}{resumo(e) ? ` · ${resumo(e)}` : ""}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {recebidos.length > 0 && (
        <div data-comando-recebido style={{ marginTop: 8 }}>
          <div style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, marginBottom: 4 }}>COMANDO TÁTICO RECEBIDO · bônus do comandante</div>
          <div role="group" aria-label="Comando recebido" style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
            {recebidos.map((e) => (
              <button key={e.id} type="button" data-efeito={e.id} aria-pressed={e.ativo} onClick={() => alternarRecebido(e)} title={e.quem.length ? `Comandante: ${e.quem.map((x) => x.nome).join(", ")}` : e.situacao}
                style={{ padding: "4px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, textAlign: "left", border: `1px solid ${e.ativo ? C.vela : C.linha}`, background: e.ativo ? `${C.vela}33` : "transparent", color: e.ativo ? C.vela : C.ossoSuave }}>
                {e.ativo ? "✓ " : ""}{e.nome.replace("Comando recebido: ", "")} <span style={{ opacity: 0.8 }}>· +{e.ativo ? f.comandoBonus : e.quem.length ? Math.max(...e.quem.map(profDe)) : profDe(f)} {e.reducao ? "na redução" : "nos ataques"} · {e.situacao}</span>
              </button>
            ))}
            {recebidos.some((e) => e.ativo) && (
              <label style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave, display: "flex", gap: 4, alignItems: "center" }}>bônus
                <input aria-label="Bônus do comandante" type="number" min={2} max={4} value={f.comandoBonus ?? ""} onChange={(e) => muda({ comandoBonus: e.target.value })} style={{ ...pequeno, width: 48, padding: "2px 4px", textAlign: "center" }} />
              </label>
            )}
          </div>
        </div>
      )}
      {magiasEmMim.length > 0 && (
        <div data-magias-em-voce style={{ marginTop: 8 }}>
          <div style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, marginBottom: 4 }}>MAGIAS EM VOCÊ · ligue quando conjurarem em você</div>
          <div role="group" aria-label="Magias em você" style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {magiasEmMim.map((e) => (
              <button key={e.id} type="button" data-efeito={e.id} aria-pressed={e.ativo} onClick={() => muda({ situacoes: alternarSituacao(f, e.id) })}
                title={e.quem.length ? `Sabem conjurar: ${e.quem.map((x) => x.nome || "esta ficha").join(", ")}` : e.situacao}
                style={{ padding: "4px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, textAlign: "left", border: `1px solid ${e.ativo ? C.espectro : C.linha}`, background: e.ativo ? `${C.espectro}33` : "transparent", color: e.ativo ? C.espectro : C.osso }}>
                {e.ativo ? "✓ " : ""}{e.nome} <span style={{ opacity: 0.8 }}>· {resumo(e)} · {e.situacao}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {juntos.length > 0 && (
        <div data-efeitos-juntos style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, marginTop: 6 }}>
          {[...new Set(juntos.map((e) => e.pai))].map((pai) => (
            <div key={pai}>Com {pai} ligado, valem também: {juntos.filter((e) => e.pai === pai).map((e) => `${e.ativo ? "✓ " : ""}${e.nome} (${resumo(e)})`).join(" · ")}</div>
          ))}
        </div>
      )}
    </Bloco>
  );
}

function Combate({ f, fichas, muda, rolar, passarTurno }) {
  const pvMax = pvMaximo(f);
  const calc = pvCalculado(f);
  const dv = f.dadosVida || {};
  const testes = f.testesMorte || {};
  const condicoes = f.condicoes || [];
  const caixa = { background: C.noite2, border: `1px solid ${C.linha}`, borderRadius: 8, padding: 8, textAlign: "center" };
  const ini = iniciativaDaFicha(f);
  const sigla = (id) => ATRIBUTOS.find((a) => a.id === id)?.sigla || id;
  const desl = deslocamentoTotal(f);
  const redBonus = bonusDeReducao(f);
  const redArm = armaduraEquipada(f);
  const notinha = { fontFamily: fM, fontSize: 10, color: C.espectro, marginTop: 3 };
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div style={caixa}>
          <div style={rotulo}>Iniciativa</div>
          <button type="button" data-iniciativa onClick={() => rolar({ atributo: ini.atributo, bonus: ini.bonus, dadosExtras: ini.dados, rotuloExtra: `Iniciativa${ini.dados.length ? ` (+${ini.dados.join("+")})` : ""}` })} title={`Rolar iniciativa (${sigla(ini.atributo)})`} style={{ border: "none", background: "transparent", cursor: "pointer", fontFamily: fT, fontSize: 22, color: C.osso }}>{sinal(ini.valor)}{ini.dados.map((d) => <span key={d} style={{ fontSize: 14 }}> +{d}</span>)}</button>
          {(ini.atributo !== "des" || ini.dados.length > 0) && <div style={notinha}>{sigla(ini.atributo)} · {ini.fontes.join(", ")}</div>}
          <input aria-label="Iniciativa: outro bônus" type="number" value={f.iniciativaOutro || ""} placeholder="outro" onChange={(e) => muda({ iniciativaOutro: e.target.value })} style={{ ...pequeno, padding: "2px 4px", textAlign: "center" }} />
        </div>
        <div style={caixa}><div style={rotulo}>Desloc. m·q</div><Linha f={f} muda={muda} k="deslocamento" rot="Deslocamento" />
          {desl.bonus ? <div data-deslocamento-total style={notinha}>com habilidades: {desl.texto}</div> : null}</div>
        <div style={caixa}><div style={rotulo}>Red. dano</div>
          <div data-reducao-total title="armadura e escudo equipados (com proficiência) + habilidades + outro" style={{ fontFamily: fT, fontSize: 22, color: C.osso, textAlign: "center" }}>{reducaoTotal(f) + reducaoDaArmadura(f)}</div>
          {(redArm.armadura || redArm.escudo || redBonus) ? <div style={notinha}>{[redArm.armadura && `${redArm.armadura.nome} ${redArm.armadura.proficiente ? redArm.armadura.rd : "0 (sem prof.)"}`, redArm.escudo && `${redArm.escudo.nome} ${redArm.escudo.proficiente ? redArm.escudo.rd : "0 (sem prof.)"}`, redBonus && `habilidades ${redBonus}`].filter(Boolean).join(" · ")}</div> : null}
          <input aria-label="Redução de dano" type="number" value={f.reducaoDano ?? ""} placeholder="outro" onChange={(e) => muda({ reducaoDano: e.target.value })} style={{ ...pequeno, padding: "2px 4px", textAlign: "center" }} /></div>
      </div>
      <EfeitosDeHabilidades f={f} fichas={fichas} muda={muda} passarTurno={passarTurno} />

      <Bloco titulo="Pontos de vida" cor={C.vermelho}>
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr auto" }}>
          <div style={{ ...caixa, display: "grid", justifyItems: "center", gap: 4 }}>
            <div style={rotulo}>Atuais</div>
            <Contador rot="PV atuais" grande valor={pvAtual(f)} min={-(pvMax || 99)} max={pvMax ?? 999} onMudar={(v) => muda({ pv: v })} />
            {pvMax ? <div style={{ width: "100%", height: 5, borderRadius: 3, background: C.linha }}><div style={{ width: `${Math.max(0, Math.min(1, (pvAtual(f) ?? 0) / pvMax)) * 100}%`, height: "100%", borderRadius: 3, background: C.vermelho }} /></div> : null}
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <Campo rot="Máximo"><input aria-label="PV máximo" type="number" value={f.pvMaximoManual ?? ""} placeholder={calc != null ? String(calc) : "—"} onChange={(e) => muda({ pvMaximoManual: e.target.value === "" ? null : e.target.value })} style={{ ...campo, width: 80, textAlign: "center" }} /></Campo>
            <Campo rot="Temporário"><input aria-label="PV temporários" type="number" value={f.pvTemp ?? ""} onChange={(e) => muda({ pvTemp: e.target.value })} style={{ ...campo, width: 80, textAlign: "center" }} /></Campo>
          </div>
        </div>
        <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, marginTop: 6 }}>
          Máximo vazio = calculado pela classe ({calc ?? "—"}); itens mágicos equipados somam sempre. PV negativos: morre ao chegar a −{pvMax ?? "PV máx."}.
        </div>
      </Bloco>

      <Bloco titulo="Dados de vida" cor={C.vermelho}>
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          <Campo rot="Tipo (d)"><input aria-label="Tipo do dado de vida" value={dadoDeVida(f)} onChange={(e) => muda({ dadoVida: e.target.value })} style={{ ...campo, textAlign: "center" }} /></Campo>
          <Campo rot="Total"><input aria-label="Dados de vida totais" type="number" value={dv.total ?? nivelDaFicha(f)} onChange={(e) => muda({ dadosVida: { ...dv, total: e.target.value } })} style={{ ...campo, textAlign: "center" }} /></Campo>
          <Campo rot="Usados"><input aria-label="Dados de vida usados" type="number" value={dv.usados ?? 0} onChange={(e) => muda({ dadosVida: { ...dv, usados: e.target.value } })} style={{ ...campo, textAlign: "center" }} /></Campo>
        </div>
      </Bloco>

      <Bloco titulo="Pontos de ênfase" cor={C.espectro} extra="modificações até o bônus de prof.">
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "auto 1fr auto", alignItems: "center" }}>
          <div style={{ ...caixa }}><div style={rotulo}>Máximo</div><div style={{ fontFamily: fT, fontSize: 20, color: C.osso }}>{peMaximo(f)}</div></div>
          <div style={{ ...caixa, display: "grid", justifyItems: "center" }}><div style={rotulo}>Atuais</div><Contador rot="PE atuais" grande valor={peAtual(f)} min={0} max={peMaximo(f)} onMudar={(v) => muda({ pe: v })} /></div>
          <div style={{ ...caixa }}><div data-pdf-rotulo style={rotulo}>Temp.</div><input aria-label="PE temporários" type="number" value={f.peTemp ?? ""} onChange={(e) => muda({ peTemp: e.target.value })} style={{ ...campo, width: 56, textAlign: "center" }} /></div>
        </div>
        <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, marginTop: 6 }}>Recupera em Cena de Descanso.</div>
      </Bloco>

      <UsosEDescanso f={f} muda={muda} passarTurno={passarTurno} />

      <Bloco titulo="Catarse" cor={C.vela} extra="1d6 · soma ou subtrai">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div role="group" aria-label="Catarse" style={{ display: "flex", gap: 6 }}>
            {Array.from({ length: CATARSE_MAX }, (_, i) => (
              <button key={i} type="button" aria-label={`Catarse ${i + 1}`} aria-pressed={i < f.catarse} onClick={() => muda({ catarse: i < f.catarse ? i : i + 1 })}
                style={{ width: 18, height: 18, transform: "rotate(45deg)", cursor: "pointer", border: `2px solid ${C.vela}`, background: i < f.catarse ? C.vela : "transparent" }} />
            ))}
          </div>
          <Botao disabled={f.catarse <= 0} onClick={() => rolar({ expressao: "1d6", rotuloExtra: "Dado de catarse (soma ou tira)", depois: () => muda({ catarse: f.catarse - 1 }) })} style={{ marginLeft: "auto" }}>Usar (1d6)</Botao>
        </div>
        <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, marginTop: 6 }}>máx. 5 · ao ganhar com 5, entregue a um aliado envolvido</div>
      </Bloco>

      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))" }}>
        <Bloco titulo="Pontos de sombra" cor={C.lavanda} extra="não se recuperam">
          <Contador rot="Sombra" valor={f.sombra} min={0} onMudar={(v) => muda({ sombra: v })} />
        </Bloco>
        <Bloco titulo="Testes de morte" cor={C.sangue}>
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ ...rotulo, margin: 0, width: 62 }}>Sucessos</span><Caixinhas total={3} marcadas={Number(testes.sucessos) || 0} cor={C.espectro} rot="Sucessos nos testes de morte" onMudar={(n) => muda({ testesMorte: { ...testes, sucessos: n } })} /></div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ ...rotulo, margin: 0, width: 62 }}>Falhas</span><Caixinhas total={3} marcadas={Number(testes.falhas) || 0} cor={C.sangue} rot="Falhas nos testes de morte" onMudar={(n) => muda({ testesMorte: { ...testes, falhas: n } })} /></div>
          </div>
          <div style={{ fontFamily: fM, fontSize: 9.5, color: C.ossoSuave, marginTop: 4 }}>falhas são permanentes</div>
        </Bloco>
      </div>

      <Bloco titulo="Condições">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {CONDICOES_SKYFALL.map(({ id, nome, cor }) => {
            const on = condicoes.includes(id);
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => muda({ condicoes: on ? condicoes.filter((x) => x !== id) : [...condicoes, id] })}
                style={{ padding: "2px 7px", borderRadius: 999, cursor: "pointer", fontFamily: fM, fontSize: 10.5, border: `1px solid ${on ? cor : C.linha}`, background: on ? cor : "transparent", color: on ? "#fff" : C.ossoSuave }}>{nome}</button>
            );
          })}
        </div>
      </Bloco>
    </div>
  );
}

// 12/12: detalhe de uma habilidade em texto (índice da Face e pop-up).
const CAMPOS_DO_DETALHE = [["alcance", "Alcance"], ["alvo", "Alvo"], ["duracao", "Duração"], ["ataqueTexto", "Ataque"], ["gatilho", "Gatilho"], ["acerto", "Acerto"], ["erro", "Erro"]];
function DetalheDaHabilidade({ f, h }) {
  const elementoFx = elementoDaHabilidade(h, { heranca: f.heranca });
  const acaoFx = acaoDaHabilidade(f, h, []);
  const t = (rot, txt) => <div><strong style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 0.5, color: C.ossoSuave }}>{rot}:</strong> {txt}</div>;
  const atk = h.ataque && dadosValidos(h.ataque.dano) ? `${sinal(bonusDeAtaque(f, h.ataque))} · dano ${expressaoDoDano(f, h.ataque) || "—"}${h.ataque.tipoDano ? ` ${String(h.ataque.tipoDano).toLowerCase()}` : ""}` : h.ataque ? sinal(bonusDeAtaque(f, h.ataque)) : "";
  return (
    <div data-detalhe-habilidade={h.nome} style={{ display: "grid", gap: 3, fontFamily: fX, fontSize: 13, color: C.osso, lineHeight: 1.4 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>
        <span style={{ color: h.tipo === "magia" ? C.espectro : C.vela }}>{h.tipo === "magia" ? `Magia${h.camada ? ` · ${h.camada}` : ""}` : "Habilidade"}</span>
        <span>· {h.custo || 0} PE</span>
        {h.execucao && <span>· {EXECUCOES.find((e) => e[0] === h.execucao)?.[1] || h.execucao}</span>}
        {h.passiva && <span>· passiva</span>}
        {h.de && <span>· de {h.de}</span>}
      </div>
      {h.descritores && <div style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave, letterSpacing: 1 }}>{String(h.descritores).toUpperCase()}</div>}
      {CAMPOS_DO_DETALHE.filter(([k]) => h[k]).map(([k, rot]) => <React.Fragment key={k}>{t(rot.toUpperCase(), <>{h[k]}<AreasNaMesa texto={h[k]} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></>)}</React.Fragment>)}
      {atk && t("ROLAGEM", atk)}
      {h.efeito && <div style={{ whiteSpace: "pre-wrap" }}>{t("EFEITO", <>{h.efeito}<AreasNaMesa texto={h.efeito} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></>)}</div>}
      {h.especial && t("ESPECIAL", <>{h.especial}<AreasNaMesa texto={h.especial} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></>)}
      {(h.modificacoes || []).length > 0 && (
        <div style={{ display: "grid", gap: 2 }}>
          <strong style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 0.5, color: C.ossoSuave }}>MODIFICAÇÕES:</strong>
          {h.modificacoes.map((m) => <div key={m.id || m.nome} style={{ paddingLeft: 10 }}>• <span style={{ fontFamily: fM, fontSize: 11, color: C.vela }}>{m.nome}{m.tipo && !String(m.nome || "").includes(m.tipo) ? ` [${m.tipo}]` : ""}</span> {m.efeito}<AreasNaMesa texto={m.efeito} nome={h.nome} elemento={elementoFx} acao={acaoFx} /></div>)}
        </div>
      )}
      {!h.efeito && !h.especial && !CAMPOS_DO_DETALHE.some(([k]) => h[k]) && <div style={{ fontStyle: "italic", color: C.ossoSuave }}>Sem descrição.</div>}
    </div>
  );
}
function PopupDaHabilidade({ f, h, onFechar, irPara }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onFechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
  return (
    <div data-popup-habilidade onClick={(e) => { e.stopPropagation(); onFechar(); }} style={{ position: "fixed", inset: 0, zIndex: 60, background: "#0008", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" aria-label={h.nome} onClick={(e) => e.stopPropagation()}
        style={{ width: "min(560px, 100%)", maxHeight: "85vh", overflowY: "auto", boxSizing: "border-box", background: C.painel, border: `1px solid ${h.tipo === "magia" ? C.espectro : C.vela}`, borderRadius: 12, padding: 16, display: "grid", gap: 10, boxShadow: "0 12px 40px #0008" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <strong style={{ fontFamily: fT, fontSize: 17, color: C.osso, flex: 1 }}>{h.nome}</strong>
          {irPara && <Botao cor={C.ossoSuave} onClick={() => { onFechar(); irPara(); }} title="Abrir na folha Habilidades & Magias (para usar)">Ver na folha</Botao>}
          <button type="button" aria-label="Fechar" onClick={onFechar} style={{ border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer" }}><X size={16} /></button>
        </div>
        <DetalheDaHabilidade f={f} h={h} />
      </div>
    </div>
  );
}

function IndiceHabilidades({ f, irPara }) {
  const lista = f.habilidades || [];
  // 12/12: clicar no nome abre o detalhe logo abaixo (clicar de novo fecha);
  // o ícone ao lado abre a habilidade num pop-up.
  const [abertas, setAbertas] = useState(() => new Set());
  const [popup, setPopup] = useState(null);
  const alternar = (id) => setAbertas((a) => { const n = new Set(a); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const hPopup = popup ? lista.find((x) => x.id === popup) : null;
  const icone = { border: "none", background: "transparent", color: C.ossoSuave, cursor: "pointer", padding: 2, display: "inline-flex" };
  return (
    <Bloco titulo="Índice de habilidades" extra="clique para ver; ⤢ abre em janela">
      {lista.length === 0 ? <div style={{ fontFamily: fX, fontStyle: "italic", color: C.ossoSuave, fontSize: 13 }}>Nenhuma ainda.</div> : (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Exec.", "Habilidade / magia", "PE"].map((t) => <th key={t} style={{ ...rotulo, display: "table-cell", textAlign: "left", padding: "0 4px 3px" }}>{t}</th>)}</tr></thead>
          <tbody>
            {lista.map((h) => {
              const aberta = abertas.has(h.id);
              return (
                <React.Fragment key={h.id}>
                  <tr style={{ borderTop: `1px solid ${C.linha}55` }}>
                    <td style={{ padding: 4, fontFamily: fM, color: C.vela }}>{h.execucao || "—"}</td>
                    <td style={{ padding: 4 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <button type="button" aria-expanded={aberta} aria-label={`${aberta ? "Fechar" : "Abrir"} ${h.nome}`} onClick={() => alternar(h.id)}
                          style={{ border: "none", background: "transparent", color: C.osso, cursor: "pointer", padding: 0, fontFamily: fX, fontSize: 13.5, textAlign: "left", display: "inline-flex", alignItems: "center", gap: 3, flex: 1 }}>
                          {aberta ? <ChevronDown size={12} color={C.vela} /> : <ChevronRight size={12} color={C.ossoSuave} />}{h.nome}
                        </button>
                        <button type="button" data-so-na-tela aria-label={`Abrir ${h.nome} em janela`} title="Abrir em janela" onClick={() => setPopup(h.id)} style={icone}><Maximize2 size={12} /></button>
                      </span>
                    </td>
                    <td style={{ padding: 4, fontFamily: fM, color: C.espectro }}>{h.custo || 0}</td>
                  </tr>
                  {aberta && (
                    <tr data-habilidade-aberta={h.nome}>
                      <td colSpan={3} style={{ padding: "2px 6px 8px 22px" }}>
                        <div style={{ borderLeft: `2px solid ${h.tipo === "magia" ? C.espectro : C.vela}`, paddingLeft: 8 }}>
                          <DetalheDaHabilidade f={f} h={h} />
                          {irPara && <button type="button" onClick={irPara} style={{ ...icone, fontFamily: fM, fontSize: 10.5, marginTop: 4, textDecoration: "underline" }}>ver na folha Habilidades & Magias</button>}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      )}
      <div style={{ fontFamily: fM, fontSize: 9.5, color: C.ossoSuave, marginTop: 6 }}>A ação · B ação bônus · R reação · L livre · N mais de uma ação</div>
      {hPopup && <PopupDaHabilidade f={f} h={hPopup} onFechar={() => setPopup(null)} irPara={irPara} />}
    </Bloco>
  );
}

// 11/12: o que a ficha já dá (classe, legado, habilidades) aparece sozinho.
function ProfAutomatica({ itens, vazio = null }) {
  if (!itens.length) return vazio ? <div style={{ ...campo, color: C.ossoSuave }}>{vazio}</div> : null;
  return (
    <div data-prof-auto style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 4 }}>
      {itens.map((x) => <span key={x.nome} title={`por: ${x.fonte}`} style={{ fontFamily: fM, fontSize: 11.5, padding: "2px 7px", borderRadius: 6, border: `1px solid ${C.vela}88`, color: C.osso }}>{x.nome} <span style={{ fontSize: 9.5, color: C.vela }}>· {x.fonte}</span></span>)}
    </div>
  );
}
function protecoesComFonte(f) {
  const auto = protecoesAutomaticas(f);
  return ATRIBUTOS.filter((a) => (f.protecoes || []).includes(a.id) || auto[a.id]).map((a) => ({ nome: a.sigla, fonte: auto[a.id]?.join(", ") || "ficha" }));
}
function FolhaFace({ f, fichas, muda, rolar, passarTurno, ataques, irPara, atributoTeste }) {
  const auto = equipamentoAutomatico(f);
  return (
    <div style={grade(300)}>
      <div style={{ display: "grid", gap: 10 }}>
        <PainelDeEscolhas f={f} muda={muda} />
        <Pericias f={f} muda={muda} rolar={rolar} atributoTeste={atributoTeste} />
        <Bloco titulo="Idiomas"><CampoIdiomas f={f} muda={muda} fichas={fichas} /></Bloco>
        <Bloco titulo="Proficiências">
          <div style={{ display: "grid", gap: 6 }}>
            <Campo rot="Armas"><ProfAutomatica itens={auto.armas} /><Linha f={f} muda={muda} k="profArmas" rot="Proficiência: armas" placeholder="outras armas" /></Campo>
            <Campo rot="Armaduras"><ProfAutomatica itens={auto.armaduras} /><Linha f={f} muda={muda} k="profArmaduras" rot="Proficiência: armaduras" placeholder="outras armaduras" /></Campo>
            <Campo rot="Escudos"><ProfAutomatica itens={auto.escudos} /><Linha f={f} muda={muda} k="profEscudos" rot="Proficiência: escudos" placeholder="outros escudos" /></Campo>
            <Campo rot="Proteções"><ProfAutomatica itens={protecoesComFonte(f)} vazio="—" /></Campo>
            <Campo rot="Outras"><Texto f={f} muda={muda} k="profOutras" rot="Outras proficiências" linhas={2} /></Campo>
          </div>
        </Bloco>
      </div>
      <Combate f={f} fichas={fichas} muda={muda} rolar={rolar} passarTurno={passarTurno} />
      <div style={{ display: "grid", gap: 10 }}>
        {ataques}
        <IndiceHabilidades f={f} irPara={irPara} />
        <Bloco titulo="Anotações de cena"><Texto f={f} muda={muda} k="notasCena" rot="Anotações de cena" linhas={6} /></Bloco>
        <CompanheiroAnimal f={f} muda={muda} rolar={rolar} />
        <Invocacoes f={f} muda={muda} rolar={rolar} />
      </div>
    </div>
  );
}

// 09/12: herança escolhida da lista do livro (a do legado da ficha). Gnomo
// escolhe heranças maiores e menores como habilidades ("+ Habilidade").
function CampoHeranca({ f, muda, aria }) {
  const lista = herancasDoLegado(f.legado);
  if (!f.legado) return <div style={{ ...campo, color: C.ossoSuave, fontStyle: "italic" }}>escolha o legado</div>;
  if (!lista.length) {
    return f.legado === "Gnomo"
      ? <div style={{ ...campo, padding: "4px 6px" }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => v.id === "herancas-gnomicas"} /></div>
      : <Linha f={f} muda={muda} k="heranca" rot={aria} />;
  }
  return (
    <select aria-label={aria} value={f.heranca || ""} onChange={(e) => muda({ heranca: e.target.value })} style={campo}>
      <option value="">—</option>
      {f.heranca && !lista.includes(f.heranca) && <option value={f.heranca}>{f.heranca}</option>}
      {lista.map((x) => <option key={x} value={x}>{x}</option>)}
    </select>
  );
}

function FolhaOrigem({ f, muda, rolarNoChat, gm }) {
  return (
    <div style={grade(320)}>
      <div style={{ display: "grid", gap: 10 }}>
        <Bloco titulo="Legado" extra="escolha do livro: preenche tipo, tamanho, deslocamento, características, herança, melancolia e as habilidades">
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(110px, 100%), 1fr))", marginBottom: 8 }}>
            <Campo rot="Nome / escolha">
              <select aria-label="Legado (origem)" value={f.legado || ""} onChange={(e) => muda({ legado: e.target.value })} style={campo}>
                <option value="">—</option>
                {f.legado && !LEGADOS.includes(f.legado) && <option value={f.legado}>{f.legado}</option>}
                {LEGADOS.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </Campo>
            <Campo rot="Tipo de criatura"><Linha f={f} muda={muda} k="tipoCriatura" rot="Tipo de criatura (origem)" /></Campo>
            <Campo rot="Tamanho"><Linha f={f} muda={muda} k="tamanho" rot="Tamanho (origem)" /></Campo>
            <Campo rot="Desloc."><Linha f={f} muda={muda} k="deslocamento" rot="Deslocamento (origem)" /></Campo>
          </div>
          <Texto f={f} muda={muda} k="legadoDetalhe" rot="Características do legado" linhas={6} />
          <div style={{ marginTop: 6 }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => v.origem === "legado" && v.id !== "herancas-gnomicas"} /></div>
          {(f.habilidades || []).filter((h) => ESCOLHAS_DE_PROFICIENCIA[h.catalogo] && h.origem !== "ANT").map((h) => <EscolhasDeProficiencia key={h.id} f={f} muda={muda} h={h} />)}
        </Bloco>
        <Bloco titulo="Herança" extra="detalhes de criação, benefícios e habilidades">
          <Campo rot="Nome / escolha" style={{ marginBottom: 8 }}><CampoHeranca f={f} muda={muda} aria="Herança (origem)" /></Campo>
          <Texto f={f} muda={muda} k="herancaDetalhe" rot="Detalhes da herança" linhas={4} />
        </Bloco>
        <Bloco titulo="Melancolia" cor={C.lavanda} extra="como ela pesa em você desde a Queda"><Texto f={f} muda={muda} k="melancolia" rot="Melancolia" linhas={4} /></Bloco>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <Bloco titulo="Antecedente" extra="proficiências, habilidades, idiomas e equipamento">
          <Campo rot="Nome / escolha" style={{ marginBottom: 8 }}><CampoAntecedente f={f} muda={muda} aria="Antecedente (origem)" /></Campo>
          <AntecedenteDoLivro f={f} muda={muda} />
          {antecedentePorNome(f.antecedente) && <div style={{ marginBottom: 8 }}><EquipamentoInicial f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} fonte="antecedente" /></div>}
          {antecedentePorNome(f.antecedente) && <div style={{ ...rotulo, marginTop: 4 }}>Anotações do antecedente</div>}
          <Texto f={f} muda={muda} k="antecedenteDetalhe" rot="Detalhes do antecedente" linhas={antecedentePorNome(f.antecedente) ? 3 : 5} placeholder={antecedentePorNome(f.antecedente) ? "anotações livres (o que você ganhou, quem é seu contato…)" : undefined} />
        </Bloco>
        <Bloco titulo="Evento marcante" cor={C.vela} extra="do antecedente · é assim que você ganha catarse"><Texto f={f} muda={muda} k="eventoMarcante" rot="Evento marcante" linhas={3} placeholder="como o seu passado ainda pesa nas suas decisões" /></Bloco>
        <Bloco titulo="Maldição" cor={C.sangue} extra="Aetherídeo, Górgon, Retornado, Sombrio… (se houver)">
          <Campo rot="Maldição" style={{ marginBottom: 8 }}>
            <select aria-label="Maldição (origem)" value={f.maldicao || ""} onChange={(e) => muda({ maldicao: e.target.value })} style={campo}>
              <option value="">—</option>{MALDICOES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Campo>
          {MALDICOES_DO_CATALOGO.includes(f.maldicao) && <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, fontStyle: "italic", marginBottom: 6 }}>Livro Básico p. {PAGINA_DO_LEGADO[f.maldicao]} · os traços entram abaixo e em Habilidades; os talentos da maldição aparecem na escolha de talentos.</div>}
          <Texto f={f} muda={muda} k="maldicaoDetalhe" rot="Detalhes da maldição" linhas={MALDICOES_DO_CATALOGO.includes(f.maldicao) ? 6 : 4} placeholder="escolha a maldição acima (se houver)" />
        </Bloco>
      </div>
    </div>
  );
}

// O que a classe e a trilha puseram sozinhas na ficha, com botão para refazer.
function HabilidadesAutomaticas({ f, muda }) {
  const r = resumoAutomatico(f);
  const nomes = [...r.legado, ...r.bencao, ...r.classe, ...r.inicial, ...r.avancada];
  const naFicha = new Set((f.habilidades || []).map((h) => h.nome));
  const faltam = nomes.filter((x) => !naFicha.has(x));
  const refazer = () => {
    const semRecusa = { ...f, autoRemovidas: [] };
    const habilidades = sincronizarHabilidades(semRecusa, novoId);
    muda({ autoRemovidas: [], ...(habilidades ? { habilidades } : {}) });
  };
  if (!f.classe && !f.trilha && !f.legado && !f.maldicao && !f.deusa && !f.antecedente) return null;
  return (
    <Bloco titulo="Habilidades automáticas" extra="legado, herança, maldição e bênçãos · classe até o nível · trilha no 2º e no 7º">
      <div data-habilidades-auto style={{ display: "grid", gap: 6 }}>
        <div style={{ fontFamily: fX, fontSize: 13.5, color: C.osso, lineHeight: 1.5 }}>
          {nomes.length ? nomes.map((x) => <span key={x} style={{ display: "inline-block", margin: "0 6px 4px 0", padding: "1px 7px", borderRadius: 6, border: `1px solid ${naFicha.has(x) ? C.vela : C.linha}`, color: naFicha.has(x) ? C.osso : C.ossoSuave }}>{naFicha.has(x) ? "✓ " : ""}{x}</span>)
            : <span style={{ fontStyle: "italic", color: C.ossoSuave }}>Escolha legado, classe e trilha para preencher as habilidades.</span>}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>
            Já estão em Habilidades & Magias. As escolhas do livro estão logo abaixo: clique para ver as opções.
          </span>
          {faltam.length > 0 && <Botao onClick={refazer} title="Põe de novo as que faltam na ficha"><Plus size={12} /> Pôr as que faltam ({faltam.length})</Botao>}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          <span data-pdf-rotulo style={{ fontFamily: fM, fontSize: 10.5, letterSpacing: 1, color: C.ossoSuave }}>ESCOLHAS DO LIVRO</span>
          <EscolhasDoLivro f={f} muda={muda} vazio={<span data-pdf-vazio style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>nenhuma por enquanto</span>} />
        </div>
      </div>
    </Bloco>
  );
}

// 09/12: a trilha da ficha mostra o que o livro dá — iniciais (2º nível),
// listas de escolha (com o botão de escolher), Trilha Avançada (7º) e os
// talentos —, com custo, página e descrição de cada habilidade.
function ItemDaTrilha({ h, tem, aberto, trava }) {
  const exec = h.passiva ? "passiva" : `${h.custo} PE${h.execucao ? ` · ${(EXECUCOES.find((e) => e[0] === h.execucao) || [])[1]}` : ""}`;
  const cab = (
    <span style={{ fontFamily: fT, fontSize: 13, color: tem ? C.osso : C.ossoSuave }}>
      {tem ? <Check size={11} color={C.vela} style={{ marginRight: 3 }} /> : trava ? "🔒 " : null}{h.nome}{" "}
      <span style={{ fontFamily: fM, fontSize: 10.5, color: C.vela }}>{exec} · p. {h.pagina}</span>
    </span>
  );
  const corpo = (
    <div style={{ fontFamily: fX, fontSize: 12.5, color: C.ossoSuave, lineHeight: 1.45, margin: "2px 0 0 2px" }}>
      {h.ataqueTexto && <div style={{ fontFamily: fM, fontSize: 11, color: C.osso }}>{h.ataqueTexto}{h.ataque?.dano ? ` · ${h.ataque.dano}${h.ataque.tipoDano ? ` ${h.ataque.tipoDano}` : ""}` : ""}</div>}
      {(h.alcance || h.alvo || h.duracao) && <div style={{ fontFamily: fM, fontSize: 10.5 }}>{[h.alcance && `alcance ${h.alcance}`, h.alvo && `alvo ${h.alvo}`, h.duracao && `duração ${h.duracao}`].filter(Boolean).join(" · ")}</div>}
      <div>{h.efeito || h.acerto}</div>
      {h.especial && <div style={{ fontStyle: "italic" }}>{h.especial}</div>}
      {h.prereq && !trava && <div>✓ Pré-requisito: {CLASSES_DO_CATALOGO.find((c) => c.id === h.prereq)?.nome || h.prereq}.</div>}
      {trava && <div data-motivo-trava style={{ color: C.sangue }}>🔒 {trava}</div>}
    </div>
  );
  const borda = { padding: "5px 8px", borderRadius: 8, border: `1px solid ${tem ? C.vela : C.linha}`, background: tem ? `${C.vela}14` : "transparent", opacity: trava && !tem ? 0.6 : 1 };
  if (aberto) return <div data-item-trilha={h.id} data-tem={tem ? "sim" : "nao"} style={borda}>{cab}{corpo}</div>;
  return (
    <details data-item-trilha={h.id} data-tem={tem ? "sim" : "nao"} style={borda}>
      <summary style={{ cursor: "pointer", listStyle: "revert" }}>{cab}</summary>
      {corpo}
    </details>
  );
}
function TrilhaDoLivro({ f, muda }) {
  const t = f.trilha;
  if (!t) return null;
  const n = nivelDaFicha(f);
  const naFicha = new Set((f.habilidades || []).map((x) => x.catalogo).filter(Boolean));
  const categoria = Object.entries(CATEGORIAS_DE_TRILHA).find(([, l]) => l.includes(t))?.[0];
  const titulo = (txt, quando, ok) => (
    <div style={{ display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap", margin: "8px 0 4px" }}>
      <span style={{ ...rotulo, marginBottom: 0, color: ok ? C.vela : C.ossoSuave }}>{txt}</span>
      {quando && <span style={{ fontFamily: fX, fontSize: 12, fontStyle: "italic", color: C.ossoSuave }}>{quando}</span>}
    </div>
  );
  return (
    <div data-trilha-livro={t} style={{ marginBottom: 10 }}>
      <div style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>{categoria || "Trilha"} · Livro Básico p. {PAGINA_DA_TRILHA[t]}</div>
      {gruposDaTrilha(t).map((g) => {
        const itens = HABILIDADES_DE_TRILHA.filter((h) => h.trilha === t && h.grupo === g);
        if (g === "Inicial" || g === "Avançada") {
          const nv = g === "Inicial" ? 2 : 7;
          return (
            <div key={g} data-grupo-trilha={g}>
              {titulo(g === "Inicial" ? "Habilidades iniciais (2º nível)" : "Trilha Avançada (7º nível)", n >= nv ? "na ficha, em Habilidades & Magias" : `chegam sozinhas no ${nv}º nível`, n >= nv)}
              <div style={{ display: "grid", gap: 4 }}>{itens.map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} aberto />)}</div>
            </div>
          );
        }
        if (g === "Talento") {
          const esc = itens.filter((h) => naFicha.has(h.id)).length;
          return (
            <details key={g} data-grupo-trilha={g} style={{ marginTop: 8 }}>
              <summary style={{ cursor: "pointer", ...rotulo, marginBottom: 0 }}>Talentos da trilha ({itens.length}{esc ? ` · ${esc} na ficha` : ""}) — escolha em Talentos adquiridos</summary>
              <div style={{ display: "grid", gap: 4, marginTop: 4 }}>{itens.map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} trava={travaDaOpcao(f, h)} />)}</div>
            </details>
          );
        }
        const avancado = /avançad/i.test(g);
        const nv = avancado ? 7 : 2;
        const esc = itens.filter((h) => naFicha.has(h.id));
        return (
          <div key={g} data-grupo-trilha={g}>
            {titulo(`${g} — à escolha`, n >= nv ? (esc.length ? `${esc.length} escolhida${esc.length > 1 ? "s" : ""}` : "clique para escolher") : `a partir do ${nv}º nível`, n >= nv)}
            {n >= nv && <div style={{ marginBottom: 4 }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => v.id === `trilha-${g}`} /></div>}
            <div style={{ display: "grid", gap: 4 }}>{[...esc, ...itens.filter((h) => !naFicha.has(h.id))].map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} trava={travaDaOpcao(f, h)} />)}</div>
          </div>
        );
      })}
    </div>
  );
}

// 09/12: o mesmo para a classe — habilidades por nível (até o nível da
// ficha abertas, as próximas recolhidas), escolhas com botão e talentos.
function ClasseDoLivro({ f, muda }) {
  const c = f.classe;
  const nomeDaClasse = CLASSES_DO_CATALOGO.find((x) => x.id === c)?.nome;
  if (!nomeDaClasse) return null;
  const n = nivelDaFicha(f);
  const naFicha = new Set((f.habilidades || []).map((x) => x.catalogo).filter(Boolean));
  const vagas = escolhasDaFicha(f).filter((v) => v.origem === "classe");
  const grupos = gruposDaClasse(c);
  const itensDe = (g) => HABILIDADES_DE_CLASSE.filter((h) => h.classe === c && h.grupo === g);
  const nivelDe = (g) => { const m = /^Nível (\d+)/.exec(g); return m ? Number(m[1]) : null; };
  const titulo = (txt, quando, ok) => (
    <div style={{ display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap", margin: "8px 0 4px" }}>
      <span style={{ ...rotulo, marginBottom: 0, color: ok ? C.vela : C.ossoSuave }}>{txt}</span>
      {quando && <span style={{ fontFamily: fX, fontSize: 12, fontStyle: "italic", color: C.ossoSuave }}>{quando}</span>}
    </div>
  );
  const porNivel = grupos.filter((g) => nivelDe(g) != null);
  const ja = porNivel.filter((g) => nivelDe(g) <= n);
  const proximos = porNivel.filter((g) => nivelDe(g) > n);
  return (
    <div data-classe-livro={c} style={{ marginBottom: 10 }}>
      {ja.map((g) => (
        <div key={g} data-grupo-classe={g}>
          {titulo(`${nivelDe(g)}º nível`, "na ficha, em Habilidades & Magias", true)}
          <div style={{ display: "grid", gap: 4 }}>{itensDe(g).map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} aberto />)}</div>
        </div>
      ))}
      {grupos.filter((g) => nivelDe(g) == null && !/^Talento de /.test(g)).map((g) => {
        const itens = itensDe(g);
        const vaga = vagas.find((v) => v.opcoes.some((o) => o.h.grupo === g && o.h.classe === c));
        const esc = itens.filter((h) => naFicha.has(h.id));
        const quando = vaga ? (esc.length ? `${esc.length}${vaga.quantos ? ` de ${vaga.quantos}` : ""} escolhida${esc.length > 1 ? "s" : ""}` : "clique para escolher") : ({ "Estilo de combate avançado": "a partir do 9º nível" }[g] || "ainda não neste nível");
        return (
          <div key={g} data-grupo-classe={g}>
            {titulo(`${g} — à escolha`, quando, !!vaga)}
            {vaga && <div style={{ marginBottom: 4 }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => v.id === vaga.id} /></div>}
            <div style={{ display: "grid", gap: 4 }}>{[...esc, ...itens.filter((h) => !naFicha.has(h.id) && !travaDaOpcao(f, h)), ...itens.filter((h) => !naFicha.has(h.id) && travaDaOpcao(f, h))]
              .map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} trava={travaDaOpcao(f, h)} />)}</div>
          </div>
        );
      })}
      {grupos.filter((g) => /^Talento de /.test(g)).map((g) => {
        const itens = itensDe(g);
        const esc = itens.filter((h) => naFicha.has(h.id)).length;
        return (
          <details key={g} data-grupo-classe={g} style={{ marginTop: 8 }}>
            <summary style={{ cursor: "pointer", ...rotulo, marginBottom: 0 }}>{g} ({itens.length}{esc ? ` · ${esc} na ficha` : ""}) — escolha em Talentos adquiridos</summary>
            <div style={{ display: "grid", gap: 4, marginTop: 4 }}>{itens.map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} trava={travaDaOpcao(f, h)} />)}</div>
          </details>
        );
      })}
      {proximos.length > 0 && (
        <details data-grupo-classe="proximos" style={{ marginTop: 8 }}>
          <summary style={{ cursor: "pointer", ...rotulo, marginBottom: 0 }}>Próximos níveis ({proximos.map((g) => `${nivelDe(g)}º`).join(", ")})</summary>
          {proximos.map((g) => (
            <div key={g}>
              {titulo(`${nivelDe(g)}º nível`, `chega sozinha no ${nivelDe(g)}º nível`, false)}
              <div style={{ display: "grid", gap: 4 }}>{itensDe(g).map((h) => <ItemDaTrilha key={h.id} h={h} tem={false} aberto />)}</div>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

// 09/12: antecedente do livro — escolher na lista preenche a característica
// (e as habilidades) na ficha; perícia/Proteção à escolha em botões.
function CampoAntecedente({ f, muda, aria }) {
  const v = f.antecedente || "";
  const livre = v && !antecedentePorNome(v);
  return (
    <select aria-label={aria} value={livre ? v : antecedentePorNome(v)?.nome || ""} onChange={(e) => muda({ antecedente: e.target.value })} style={campo}>
      <option value="">—</option>
      {livre && <option value={v}>{v} (fora do livro)</option>}
      {NOMES_DOS_ANTECEDENTES.map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );
}
function AntecedenteDoLivro({ f, muda }) {
  const a = antecedentePorNome(f.antecedente);
  if (!a) return null;
  const lista = f.habilidades || [];
  const naFicha = new Set(lista.map((x) => x.catalogo).filter(Boolean));
  const car = lista.find((x) => x.catalogo === a.id);
  const linha = (rot, txt) => (
    <div style={{ fontFamily: fX, fontSize: 13, color: C.osso, lineHeight: 1.45 }}><span style={{ ...rotulo, display: "inline", marginRight: 6 }}>{rot}</span>{txt}</div>
  );
  return (
    <div data-antecedente-livro={a.id} style={{ display: "grid", gap: 6, marginBottom: 8 }}>
      <div style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>Livro Básico p. {a.pagina}</div>
      {car ? <EscolhasDeProficiencia f={f} muda={muda} h={car} />
        : <div style={{ fontFamily: fX, fontSize: 12.5, color: C.sangue }}>A característica do antecedente foi tirada da ficha: ponha de volta em "Habilidades automáticas" para escolher a perícia.</div>}
      {linha("Idiomas", a.idiomas)}
      {linha("Equipamento inicial", a.equipamento)}
      {linha("Evento marcante", a.evento)}
      <div style={{ display: "grid", gap: 4 }}>
        {habilidadesDoAntecedente(a.nome).map((h) => <ItemDaTrilha key={h.id} h={h} tem={naFicha.has(h.id)} aberto />)}
      </div>
    </div>
  );
}

// 09/12: equipamento inicial da classe e do antecedente vai para o
// Inventário num clique; os trocados (T$) são rolados no chat e somados.
function EquipamentoInicial({ f, muda, rolarNoChat, gm, fonte }) {
  const pacote = pacoteInicial(f, fonte);
  const [escolhas, setEscolhas] = useState({});
  const [trocas, setTrocas] = useState({});
  const [rolando, setRolando] = useState(false);
  if (!pacote) return null;
  const aEscolher = nomesDoPacote(pacote, escolhas).map((n, k) => [n, k, escolhaDoItem(n)]).filter(([, , e]) => e);
  const faltam = aEscolher.filter(([, k]) => !trocas[k]).length;
  const posto = f.equipamentoInicial?.[fonte] === pacote.nome;
  async function por() {
    if (posto && !confirm("Esse equipamento inicial já foi posto no inventário. Pôr de novo (e rolar os trocados outra vez)?")) return;
    setRolando(true);
    const r = pacote.dinheiro && rolarNoChat ? await rolarNoChat(f, pacote.dinheiro, `Trocados iniciais — ${pacote.rotulo}`, { gm }) : null;
    setRolando(false);
    muda(porPacoteNaFicha(f, pacote, escolhas, r ? r.total : null, novoId, trocas));
  }
  const chip = (on) => ({ padding: "2px 7px", borderRadius: 6, fontFamily: fM, fontSize: 11, cursor: "pointer", border: `1px solid ${on ? C.vela : C.linha}`, background: on ? C.vela : "transparent", color: on ? C.noite : C.osso, textAlign: "left" });
  return (
    <div data-equip-inicial={fonte} style={{ display: "grid", gap: 5, padding: "6px 8px", borderRadius: 8, border: `1px dashed ${posto ? C.linha : C.vela}` }}>
      <div style={{ display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
        <span style={{ ...rotulo, marginBottom: 0 }}>Equipamento inicial — {pacote.rotulo}</span>
        <span style={{ fontFamily: fX, fontSize: 12, fontStyle: "italic", color: C.ossoSuave }}>p. {pacote.pagina}</span>
      </div>
      {pacote.linhas.map((op, i) => (
        <div key={i} style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", fontFamily: fX, fontSize: 13, color: C.osso }}>
          {op.length === 1 ? <span>• {op[0].join(", ")}</span> : op.map((itens, k) => (
            <button key={k} type="button" aria-pressed={(escolhas[i] || 0) === k} aria-label={`Opção ${"ab"[k]}: ${itens.join(", ")}`} onClick={() => { setEscolhas({ ...escolhas, [i]: k }); setTrocas({}); }} style={chip((escolhas[i] || 0) === k)}>({"ab"[k]}) {itens.join(", ")}</button>
          ))}
        </div>
      ))}
      {aEscolher.length > 0 && (
        <div data-escolhas-equip style={{ display: "grid", gap: 4 }}>
          <span style={{ fontFamily: fM, fontSize: 10.5, color: faltam ? C.vela : C.ossoSuave }}>{faltam ? `Escolha no compêndio (${faltam} falta${faltam > 1 ? "m" : ""}) — armas viram ataques na Face:` : "✓ Escolhas feitas — armas viram ataques na Face:"}</span>
          {aEscolher.map(([n, k, e], j) => (
            <select key={k} aria-label={`Escolher ${n} (${j + 1})`} value={trocas[k] || ""} onChange={(ev) => setTrocas({ ...trocas, [k]: ev.target.value })} style={{ ...pequeno, padding: "3px 6px", borderColor: trocas[k] ? C.linha : C.vela }}>
              <option value="">{n} — escolher…</option>
              {e.opcoes.map((g) => <optgroup key={g.grupo} label={g.grupo}>{g.itens.map((x) => <option key={x} value={x}>{rotuloDaOpcao(x)}</option>)}</optgroup>)}
            </select>
          ))}
        </div>
      )}
      {pacote.dinheiro && <div style={{ fontFamily: fX, fontSize: 13, color: C.osso }}>• T$ {pacote.dinheiro}{NOTA_DO_DINHEIRO[pacote.nome] ? ` (${NOTA_DO_DINHEIRO[pacote.nome]})` : ""} — rolado no chat e somado aos trocados</div>}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Botao cheio={!posto} disabled={rolando} onClick={por} title={faltam ? "Ainda há itens à escolha sem arma escolhida: entram com o nome genérico" : "Põe os itens no Equipamento do Inventário, cria os ataques e rola os trocados no chat"}><Plus size={12} /> {posto ? "Pôr de novo" : "Pôr no inventário"}</Botao>
        {posto && <span style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>✓ já está no Inventário</span>}
      </div>
    </div>
  );
}

function FolhaClasse({ f, muda, rolarNoChat, gm }) {
  const classe = classeDaFicha(f);
  const n = nivelDaFicha(f);
  const recursos = Array.isArray(f.recursosClasse) ? f.recursosClasse : [];
  const prog = f.progressaoTexto || {};
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Bloco titulo="Classe">
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(120px, 100%), 1fr))" }}>
          <Campo rot="Classe"><div style={campo}>{classe?.nome || "—"}</div></Campo>
          <Campo rot="Dado de vida"><div style={campo}>{dadoDeVida(f)}</div></Campo>
          <Campo rot="PV no 1º nível"><div style={campo}>{classe ? `${classe.pv1} + CON` : "—"}</div></Campo>
          <Campo rot="PV por nível"><div style={campo}>{classe ? `${classe.dado} (ou ${classe.pvNivel}) + CON` : "—"}</div></Campo>
          <Campo rot="PE por nível"><div style={campo}>3</div></Campo>
          <Campo rot="Multiclasse"><Linha f={f} muda={muda} k="multiclasse" rot="Multiclasse" /></Campo>
        </div>
        {profDaClasse(f) && <div style={{ marginTop: 8 }}><div style={{ ...rotulo, marginBottom: 4 }}>Proficiências da classe</div><EscolhasDaClasse f={f} muda={muda} /></div>}
        {f.classe && <div style={{ marginTop: 8 }}><EquipamentoInicial f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} fonte="classe" /></div>}
      </Bloco>
      <Bloco titulo="Recursos de classe" extra="ex.: Ataque Especializado · Artimanhas · Façanhas · Truques conhecidos">
        {recursosDaClasse(f).length > 0 && (
          <div data-recursos-auto style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {recursosDaClasse(f).map(([nome, valor]) => (
              <span key={nome} style={{ fontFamily: fM, fontSize: 11.5, padding: "3px 8px", borderRadius: 6, border: `1px solid ${C.vela}66`, color: C.osso }}>{nome}: <strong style={{ color: C.vela }}>{valor}</strong></span>
            ))}
            <span style={{ fontFamily: fX, fontSize: 12, fontStyle: "italic", color: C.ossoSuave, alignSelf: "center" }}>pela tabela da classe, nível {n}</span>
          </div>
        )}
        <TabelaEditavel rot="Recursos de classe" linhas={recursos} onMudar={(l) => muda({ recursosClasse: l })} novo={{ nome: "", valor: "", usos: "" }}
          colunas={[{ k: "nome", rotulo: "Recurso" }, { k: "valor", rotulo: "Valor", largura: 90 }, { k: "usos", rotulo: "Usos", largura: 80 }]} />
      </Bloco>
      <HabilidadesAutomaticas f={f} muda={muda} />
      <div style={grade(320)}>
        <Bloco titulo="Progressão" extra="2º nível — Trilha · 7º nível — Trilha Avançada">
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr>{["Nv", "Prof", "PE", "Característica ganha"].map((t) => <th key={t} style={{ ...rotulo, display: "table-cell", textAlign: "left", padding: "0 4px 3px" }}>{t}</th>)}</tr></thead>
              <tbody>
                {progressao().map((p) => (
                  <tr key={p.nivel} data-nivel-futuro={p.nivel > n ? "" : undefined} style={{ background: p.nivel === n ? `${C.vela}22` : "transparent", borderTop: `1px solid ${C.linha}55` }}>
                    <td style={{ padding: "2px 4px", fontFamily: fM, color: p.nivel <= n ? C.vela : C.ossoSuave }}>{p.nivel}º</td>
                    <td style={{ padding: "2px 4px", fontFamily: fM, color: C.ossoSuave }}>{sinal(p.prof)}</td>
                    <td style={{ padding: "2px 4px", fontFamily: fM, color: C.ossoSuave }}>{p.pe}</td>
                    <td style={{ padding: 2 }}><input aria-label={`Característica do ${p.nivel}º nível`} value={prog[p.nivel] || ganhoDoNivel(f, p.nivel)} onChange={(e) => muda({ progressaoTexto: { ...prog, [p.nivel]: e.target.value } })} style={{ ...pequeno, padding: "3px 6px", color: prog[p.nivel] ? C.osso : p.nivel <= n ? C.osso : C.ossoSuave }} />
                      {p.nivel <= n && <div style={{ margin: "2px 0 3px" }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => v.origem !== "legado" && v.niveis.includes(p.nivel)} /></div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Bloco>
        <Bloco titulo="Características de classe" extra="estilo, tradição, especialidade…">
          <ClasseDoLivro f={f} muda={muda} />
          {classe && <div data-pdf-rotulo style={{ ...rotulo, marginTop: 10 }}>Anotações da classe</div>}
          <Texto f={f} muda={muda} k="caracteristicasClasse" rot="Características de classe" linhas={classe ? 3 : 16} placeholder={classe ? "anotações livres" : resumoAutomatico(f).classe.join(", ")} />
        </Bloco>
      </div>
      <div style={grade(320)}>
        <Bloco titulo="Trilha" extra="a partir do 2º nível">
          <Campo rot="Nome da trilha" style={{ marginBottom: 8 }}>
            <select aria-label="Trilha (folha de classe)" value={f.trilha || ""} onChange={(e) => muda({ trilha: e.target.value })} style={campo}>
              <option value="">—</option>{TRILHAS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Campo>
          <TrilhaDoLivro f={f} muda={muda} />
          <div style={{ ...rotulo, marginTop: 10 }}>Anotações da trilha</div>
          <Texto f={f} muda={muda} k="trilhaDetalhe" rot="Características da trilha" linhas={f.trilha ? 3 : 6} placeholder={f.trilha ? "anotações livres" : resumoAutomatico(f).inicial.join(", ")} />
          <div style={{ ...rotulo, marginTop: 10 }}>Anotações da Trilha Avançada (7º nível)</div>
          <Texto f={f} muda={muda} k="trilhaAvancada" rot="Trilha avançada" linhas={2} placeholder={f.trilha ? "anotações livres" : resumoAutomatico(f).avancada.join(", ")} />
        </Bloco>
        <Bloco titulo="Talentos adquiridos" extra="4º, 6º, 8º, 10º, 12º + especializados">
          <div style={{ marginBottom: 6 }}><EscolhasDoLivro f={f} muda={muda} filtro={(v) => /talento/.test(v.id)} vazio={<span style={{ fontFamily: fX, fontSize: 12.5, fontStyle: "italic", color: C.ossoSuave }}>Os talentos chegam no 4º nível (o de legado, já no 1º).</span>} /></div>
          <TabelaEditavel rot="Talentos" linhas={f.talentos} onMudar={(l) => muda({ talentos: l })} novo={{ nivel: "", nome: "", efeito: "" }}
            colunas={[{ k: "nivel", rotulo: "Nv", largura: 50 }, { k: "nome", rotulo: "Talento" }, { k: "efeito", rotulo: "Efeito resumido" }]} />
        </Bloco>
      </div>
    </div>
  );
}

function FolhaHabilidades({ f, muda, habilidades }) {
  const chave = f.atributoConjuracao || "";
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Bloco titulo="Conjuração" cor={C.espectro} extra="para Ocultistas e quem conjura por legado, trilha ou bênção">
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(130px, 100%), 1fr))", alignItems: "end" }}>
          <Campo rot="Atributo-chave">
            <div role="group" aria-label="Atributo de conjuração" style={{ display: "flex", gap: 4 }}>
              {ATRIBUTOS_DE_CONJURACAO.map((id) => {
                const on = chave === id;
                return <button key={id} type="button" aria-pressed={on} onClick={() => muda({ atributoConjuracao: on ? "" : id })}
                  style={{ flex: 1, padding: "6px 0", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 12, border: `1px solid ${on ? C.espectro : C.linha}`, background: on ? `${C.espectro}33` : "transparent", color: on ? C.espectro : C.ossoSuave }}>{ATRIBUTOS.find((a) => a.id === id).sigla}</button>;
              })}
            </div>
          </Campo>
          <Campo rot="Ataque mágico"><div style={{ ...campo, fontFamily: fT, fontSize: 16 }}>{chave ? sinal(valorDoAtributo(f, chave) + prof) : "—"}</div></Campo>
          <Campo rot="Tradição"><Linha f={f} muda={muda} k="tradicao" rot="Tradição" /></Campo>
          <Campo rot="Camada máxima">
            <select aria-label="Camada máxima" value={f.camadaMaxima || ""} onChange={(e) => muda({ camadaMaxima: e.target.value })} style={campo}>
              <option value="">—</option>{CAMADAS.filter((c) => c !== "Truque").map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Campo>
          <Campo rot="Truques"><Linha f={f} muda={muda} k="truquesConhecidos" rot="Truques conhecidos" /></Campo>
          <Campo rot="Magias"><Linha f={f} muda={muda} k="magiasConhecidas" rot="Magias conhecidas" /></Campo>
        </div>
      </Bloco>
      {habilidades}
    </div>
  );
}

function FolhaInventario({ f, muda, rolarNoChat, gm }) {
  const moedas = f.moedas || {};
  const car = valorDoAtributo(f, "car");
  const prof = bonusDeProficiencia(nivelDaFicha(f));
  const lim = limiteDeVolume(f);
  const limiteVol = lim.total;
  const vol = volumeDosItens(f);
  const arm = armaduraEquipada(f);
  const corEstado = (x) => ({ equipado: { color: C.vela, fontWeight: 700 }, guardado: { color: C.ossoSuave, fontStyle: "italic" } })[estadoDoItem(x)] || {};
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={grade(240)}>
        <Bloco titulo="Moedas">
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {[["t", "T$ trocados"], ["p", "P$ pilares"], ["k", "K$"]].map(([k, t]) => (
              <Campo key={k} rot={t}><input aria-label={t} type="number" value={moedas[k] ?? ""} onChange={(e) => muda({ moedas: { ...moedas, [k]: e.target.value } })} style={{ ...campo, textAlign: "center" }} /></Campo>
            ))}
          </div>
        </Bloco>
        <Bloco titulo="Volume" extra={`limite pela FOR (tab. 3-1): ${lim.tabela}${lim.manual != null ? " · editado" : ""}`}>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            <Campo rot="Atual"><div data-volume-atual style={{ ...campo, textAlign: "center", color: limiteVol && vol.total > limiteVol ? C.sangue : C.osso }}>{vol.total}</div></Campo>
            <Campo rot="Limite"><input aria-label="Limite de volume" type="number" value={f.volumeLimite ?? ""} placeholder={String(lim.tabela)} title={`pela FOR: ${lim.tabela} (vazio = usa a tabela)`} onChange={(e) => muda({ volumeLimite: e.target.value })} style={{ ...campo, textAlign: "center" }} />
              {lim.bonus ? <div data-volume-limite-total title={lim.fontes.join(", ")} style={{ fontFamily: fM, fontSize: 10, color: C.espectro, marginTop: 3, textAlign: "center" }}>com habilidades: {lim.total}</div> : null}</Campo>
            <Campo rot="Máx. (2×)"><div style={{ ...campo, textAlign: "center" }}>{limiteVol ? limiteVol * 2 : "—"}</div></Campo>
          </div>
          <div style={{ fontFamily: fM, fontSize: 10, color: C.ossoSuave, marginTop: 6 }}>equipado {vol.equipado} + carregado {vol.carregado}{vol.guardado ? ` · guardado ${vol.guardado} (não conta)` : ""}</div>
          <div style={{ fontFamily: fM, fontSize: 9.5, color: limiteVol && vol.total > limiteVol ? C.sangue : C.ossoSuave, marginTop: 3 }}>acima do limite: desloc. ½, desvantagem em testes físicos, Desprotegido (físico)</div>
        </Bloco>
        <Bloco titulo="Fragmentação" extra="CAR + (prof. × 2)">
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <Campo rot="Sintonizados"><input aria-label="Sintonizados" type="number" value={f.sintonizados ?? ""} onChange={(e) => muda({ sintonizados: e.target.value })} style={{ ...campo, textAlign: "center" }} /></Campo>
            <Campo rot="Limite"><div style={{ ...campo, textAlign: "center" }}>{car + prof * 2}</div></Campo>
          </div>
        </Bloco>
      </div>
      <Bloco titulo="Armadura & escudo" extra={arm.armadura || arm.escudo ? "do que está equipado no Equipamento" : "marque no Equipamento o que está equipado"}>
        {(arm.armadura || arm.escudo) ? (
          <div data-armadura-equipada style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(140px, 100%), 1fr))" }}>
            <Campo rot="Armadura"><div style={campo}>{arm.armadura?.nome || "—"}</div></Campo>
            <Campo rot="RD"><div style={{ ...campo, color: arm.armadura && !arm.armadura.proficiente ? C.sangue : C.osso }}>{arm.armadura ? (arm.armadura.proficiente ? arm.armadura.rd : `0 (sem proficiência em ${arm.armadura.tipo.toLowerCase()})`) : "—"}</div></Campo>
            <Campo rot="Descritores"><div style={campo}>{arm.armadura?.descritores || "—"}</div></Campo>
            <Campo rot="Escudo"><div style={campo}>{arm.escudo?.nome || "—"}</div></Campo>
            <Campo rot="Bônus"><div style={{ ...campo, color: arm.escudo && !arm.escudo.proficiente ? C.sangue : C.osso }}>{arm.escudo ? (arm.escudo.proficiente ? arm.escudo.rd : "0 (sem proficiência)") : "—"}</div></Campo>
          </div>
        ) : <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(140px, 100%), 1fr))" }}>
          <Campo rot="Armadura"><Linha f={f} muda={muda} k="armadura" rot="Armadura" /></Campo>
          <Campo rot="RD"><Linha f={f} muda={muda} k="armaduraRd" rot="RD da armadura" /></Campo>
          <Campo rot="Descritores"><Linha f={f} muda={muda} k="armaduraDescritores" rot="Descritores da armadura" /></Campo>
          <Campo rot="Escudo"><Linha f={f} muda={muda} k="escudo" rot="Escudo" /></Campo>
          <Campo rot="Bônus"><Linha f={f} muda={muda} k="escudoBonus" rot="Bônus do escudo" /></Campo>
        </div>}
      </Bloco>
      <Bloco titulo="Equipamento">
        {(pacoteInicial(f, "classe") || pacoteInicial(f, "antecedente")) && !(f.equipamentoInicial?.classe === f.classe && f.equipamentoInicial?.antecedente === antecedentePorNome(f.antecedente)?.nome) && (
          <div style={{ display: "grid", gap: 6, marginBottom: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))" }}>
            <EquipamentoInicial f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} fonte="classe" />
            <EquipamentoInicial f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} fonte="antecedente" />
          </div>
        )}
        <TabelaEditavel rot="Equipamento" linhas={f.itens} onMudar={(l) => muda({ itens: l })} novo={{ nome: "", qtd: "1", vol: "", frag: "", descritores: "" }} rotuloNovo="Item customizado"
          rodape={<ItemDoCompendio aoEscolher={(nome) => muda(porItemDoCompendio(f, nome, novoId))} />}
          colunas={[{ k: "estado", rotulo: "Estado", largura: 104, opcoes: ESTADOS_DO_ITEM, valor: estadoDoItem, estilo: corEstado, aoMudar: (x, v) => muda(mudarEstadoDoItem(f, x.id, v, novoId)) }, { k: "nome", rotulo: "Item" }, { k: "qtd", rotulo: "Qtd", largura: 50 }, { k: "vol", rotulo: "Vol", largura: 50 }, { k: "frag", rotulo: "Frag", largura: 50 }, { k: "descritores", rotulo: "Descritores" }]} />
        {f.equipamento ? <div style={{ marginTop: 8 }}><span style={rotulo}>Notas de equipamento</span><Texto f={f} muda={muda} k="equipamento" rot="Notas de equipamento" linhas={3} /></div> : null}
      </Bloco>
      <ItensMagicos f={f} muda={muda} />
      <Bloco titulo="Sigilos & itens encantados" extra="até 2 prefixos + 2 sufixos por item">
        <TabelaEditavel rot="Sigilos" linhas={f.sigilos} onMudar={(l) => muda({ sigilos: l })} novo={{ item: "", efeito: "", cargas: "", frag: "" }}
          colunas={[{ k: "item", rotulo: "Item" }, { k: "efeito", rotulo: "Sigilo(s) e efeito" }, { k: "cargas", rotulo: "Cargas", largura: 60 }, { k: "frag", rotulo: "Frag", largura: 50 }]} />
      </Bloco>
      <div style={grade(300)}>
        <div style={{ display: "grid", gap: 10 }}>
          <Bloco titulo="Apresentação" extra="quem é, o que perdeu, de onde vem"><Texto f={f} muda={muda} k="notas" rot="Apresentação" linhas={7} /></Bloco>
          <div style={grade(180)}>
            <Bloco titulo="Motivação"><Texto f={f} muda={muda} k="motivacao" rot="Motivação" linhas={3} /></Bloco>
            <Bloco titulo="Medos"><Texto f={f} muda={muda} k="medos" rot="Medos" linhas={3} /></Bloco>
          </div>
          <Bloco titulo="Aliados, laços & guilda"><Texto f={f} muda={muda} k="aliados" rot="Aliados, laços e guilda" linhas={4} /></Bloco>
        </div>
        <Bloco titulo="Corredor da morte" cor={C.sangue} extra="revelados nas falhas em testes de morte">
          <Campo rot="Nome verdadeiro (abissal)" style={{ marginBottom: 8 }}><Linha f={f} muda={muda} k="nomeVerdadeiro" rot="Nome verdadeiro" /></Campo>
          <span style={rotulo}>Grilhões — um por linha</span>
          <Texto f={f} muda={muda} k="grilhoes" rot="Grilhões" linhas={6} />
        </Bloco>
      </div>
    </div>
  );
}

export function Ficha({ f, salvar, rolarNoChat, falarNoChat, onVoltar, gm, rotuloVoltar = "Todas as fichas", fichas = [], onApagar = null }) {
  const [folha, setFolha] = useState("face");
  const [teste, setTeste] = useState({ atributo: "des", vantagem: "" });
  // 09/12: PDF contínuo — todas as folhas, uma embaixo da outra, numa página só.
  const [pdf, setPdf] = useState(false); // false | "escuro" | "claro"
  const noDaFicha = useRef(null);
  // PDF claro: tema "papel" forçado só enquanto o PDF existe (antes de
  // desenhar os filhos, que leem a paleta); depois volta o tema do site.
  const papel = useRef(false);
  if (pdf === "claro" && !papel.current) { papel.current = true; forcarTema("papel"); }
  if (pdf !== "claro" && papel.current) { papel.current = false; forcarTema(null); }
  useEffect(() => () => { if (papel.current) { papel.current = false; forcarTema(null); } }, []);
  const [erroPdf, setErroPdf] = useState("");
  const [resumido, setResumido] = useState(false); // PDF resumido: descrições fechadas
  useEffect(() => {
    if (!pdf || !noDaFicha.current) return undefined;
    let fim = false;
    const t = setTimeout(async () => {
      try { await document.fonts?.ready; } catch (e) { /* segue sem esperar as fontes */ }
      if (fim || !noDaFicha.current) return;
      try {
        await baixarPdfContinuo(noDaFicha.current, { nome: f.nome || "Ficha", fundo: C.noite, resumido });
        setErroPdf("");
      } catch (e) {
        setErroPdf("Não deu para gerar o PDF. Tente de novo.");
      }
      if (!fim) setPdf(false);
    }, 200);
    return () => { fim = true; clearTimeout(t); };
  }, [pdf]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ultimo, setUltimo] = useState(null);
  // Trocar classe, trilha ou nível põe (ou tira) as habilidades fixas sozinho.
  const muda = (p) => {
    const nova = { ...f, ...p };
    // 09/12: legado, herança e maldição do livro preenchem a folha Origem
    // (tipo, tamanho, deslocamento, características, melancolia); trocar de
    // legado tira a herança que não é dele.
    if (["legado", "heranca", "maldicao"].some((k) => k in p && p[k] !== f[k])) {
      if ("legado" in p && p.legado !== f.legado && nova.heranca && !herancasDoLegado(p.legado).includes(nova.heranca)) nova.heranca = "";
      Object.assign(nova, preencherOrigem(f, nova));
    }
    if ("antecedente" in p && p.antecedente !== f.antecedente) nova.eventoMarcante = eventoAoTrocarAntecedente(nova.eventoMarcante, f.antecedente, p.antecedente);
    if (["classe", "trilha", "nivel", "legado", "heranca", "maldicao", "deusa", "bencaos", "antecedente"].some((k) => k in p && p[k] !== f[k])) {
      const habilidades = sincronizarHabilidades(nova, novoId);
      if (habilidades) nova.habilidades = habilidades;
    }
    // 12/12: magias que os talentos/habilidades da ficha ensinam.
    if (nova.habilidades !== f.habilidades) {
      const comMagias = sincronizarMagiasDeTalentos(nova, novoId);
      if (comMagias) nova.habilidades = comMagias;
      const comNaturais = sincronizarArmasNaturais(nova, novoId);
      if (comNaturais) nova.ataques = comNaturais;
    }
    // 09/12: idiomas que o legado dá entram sozinhos no campo Idiomas.
    if ("habilidades" in p || nova.habilidades !== f.habilidades) {
      const atual = String(nova.idiomas || "");
      const faltam = idiomasAutomaticos(nova).filter((x) => !atual.toLowerCase().includes(x.toLowerCase()));
      if (faltam.length) nova.idiomas = [atual.trim(), ...faltam].filter(Boolean).join(", ");
    }
    // 11/12: "Aptidão" escolhida (antecedente, legado, classe) marca uma linha de Aptidão.
    const apt = sincronizarAptidoes(nova);
    if (apt) nova.aptidoesLista = apt;
    salvar(nova);
  };
  // 12/12: ficha que já tinha o talento antes desta versão ganha as magias ao abrir.
  useEffect(() => {
    const l = sincronizarMagiasDeTalentos(f, novoId);
    if (l) muda({ habilidades: l });
    else { const a = sincronizarArmasNaturais(f, novoId); if (a) muda({ ataques: a }); }
  }, [f.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Próximo turno" (09/12): o seu turno acabou e o próximo começa — desliga
  // os efeitos curtos desta ficha e os Comandos Táticos que ela deu a outras.
  const passarTurno = () => {
    const minhas = expirarEfeitos(f, { sai: f.id, entra: f.id });
    const usosG = usosAposTurno(f);
    if (minhas || usosG) muda({ ...(minhas ? { situacoes: minhas } : {}), ...(usosG ? { usosGastos: usosG } : {}) });
    for (const o of fichas) {
      if (o.id === f.id) continue;
      const situacoes = expirarEfeitos(o, { entra: f.id });
      if (situacoes) salvar({ ...o, situacoes });
    }
  };
  // Rola no chat da Mesa: teste (atributo + perícia), iniciativa ou expressão pronta.
  async function rolar({ atributo, pericia = null, bonus = null, expressao: exprPedida = null, rotuloExtra: rotPedido = null, depois = null, dadosExtras = [], comVantagem = false }) {
    // 14/12: ataque do companheiro (1d20+N) segue a vantagem/desvantagem marcada.
    const vant = comVantagem && /^1d20/.test(exprPedida || "") ? teste.vantagem : "";
    const expressao = vant ? exprPedida.replace(/^1d20/, vant === "vantagem" ? "2d20kh1" : "2d20kl1") : exprPedida;
    const rotuloExtra = vant && rotPedido ? `${rotPedido} · com ${vant}` : rotPedido;
    const expr = expressao || [expressaoDoTeste(f, { atributo, pericia, vantagem: teste.vantagem, bonus }), ...dadosExtras].join("+");
    const rot = rotuloExtra && !atributo ? rotuloExtra : `${rotuloExtra ? `${rotuloExtra}: ` : ""}${rotuloDoTeste({ atributo, pericia, vantagem: teste.vantagem })}`;
    const r = await rolarNoChat(f, expr, rot, { gm, detalhe: expressao ? null : partesDoTeste(f, { atributo, pericia, vantagem: teste.vantagem, bonus, dadosExtras }) });
    if (r) { setUltimo({ rot, total: r.total, expr, natural: r.natural, detalhes: r.detalheTexto ? [`${r.detalheTexto} = ${r.total}`] : [] }); if (depois) depois(); }
  }
  const resultado = (r) => setUltimo({ rot: r.nome, total: r.acerto ?? (r.dano != null ? r.dano : "usado"), expr: r.acerto == null ? (r.dano != null ? "rolagem" : "enviado ao chat") : r.nat === "critico" ? "crítico!" : r.nat === "erro" ? "erro crítico" : `dano ${r.dano ?? "—"}`, natural: r.nat === "critico" ? 20 : r.nat === "erro" ? 1 : null,
    detalhes: [r.detAcerto && `acerto: ${r.detAcerto} = ${r.acerto}`, r.detDano && `${r.acerto != null ? "dano" : "rolagem"}: ${r.detDano} = ${r.dano}`].filter(Boolean) });
  const ataques = <Ataques f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} vantagem={teste.vantagem} onResultado={resultado} />;
  const habilidades = <Habilidades f={f} muda={muda} rolarNoChat={rolarNoChat} falarNoChat={falarNoChat} gm={gm} vantagem={teste.vantagem} onResultado={resultado} />;
  const classe = classeDaFicha(f);
  return (
    // key: ao entrar/sair do PDF claro a ficha remonta, senão os campos com
    // style={campo} (mesmo objeto) não releem a paleta.
    <div key={pdf === "claro" ? "papel" : "tema"} ref={noDaFicha} data-ficha-aberta={f.nome} data-ficha-pdf={pdf ? "sim" : undefined} style={{ display: "grid", gap: 12, ...(pdf ? { background: C.noite, padding: 16, width: LARGURA_DO_PDF, maxWidth: "none", boxSizing: "border-box" } : {}) }}>
      <RolagensNaFicha />
      {pdf && (
        <div data-so-na-tela role="status" style={{ position: "fixed", left: 16, bottom: 16, zIndex: 50, display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: C.painel, border: `1px solid ${C.vela}`, color: C.osso, fontFamily: fX, fontSize: 14, boxShadow: "0 6px 20px #0006" }}>
          <FileDown size={16} color={C.vela} /> Gerando o PDF…
          <Botao onClick={() => setPdf(false)} cor={C.ossoSuave}><X size={13} /> Cancelar</Botao>
        </div>
      )}
      {!pdf && <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Botao onClick={onVoltar} cor={C.ossoSuave}><ArrowLeft size={14} /> {rotuloVoltar}</Botao>
        <span style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{[classe?.nome, `nível ${nivelDaFicha(f)}`, f.jogador].filter(Boolean).join(" · ")}</span>
        {erroPdf && <span role="alert" style={{ fontFamily: fM, fontSize: 11, color: C.vermelho }}>{erroPdf}</span>}
        {<span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
              {gm && onApagar && <Botao cor={C.vermelho} onClick={() => { if (window.confirm(`Apagar a ficha de ${f.nome || "Sem nome"}? Não dá para desfazer.`)) onApagar(f.id); }} title="Apagar esta ficha (só o Mestre)"><Trash2 size={14} /> Apagar ficha</Botao>}
              <Botao onClick={() => setPdf("escuro")} cor={C.vela} title="Baixar a ficha inteira em PDF, numa página contínua, nas cores do app"><FileDown size={14} /> PDF</Botao>
              <Botao onClick={() => setPdf("claro")} cor={C.ossoSuave} title="PDF em versão clara: fundo branco e texto escuro, para imprimir em papel sem gastar tinta"><FileDown size={14} /> PDF claro</Botao>
              <label title="PDF resumido: talentos, façanhas e características ficam fechados, só com o nome (sem marcar, saem com a descrição completa)" style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: fM, fontSize: 11, color: C.ossoSuave, cursor: "pointer" }}>
                <input type="checkbox" checked={resumido} onChange={(e) => setResumido(e.target.checked)} aria-label="PDF resumido" /> resumido
              </label>
            </span>}
      </div>}
      {pdf && <div style={{ fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>{[classe?.nome, `nível ${nivelDaFicha(f)}`, f.jogador].filter(Boolean).join(" · ")}</div>}
      <Cabecalho f={f} muda={muda} />
      {pdf ? (
        FOLHAS.map((x) => (
          <section key={x.id} data-folha-pdf={x.id} style={{ display: "grid", gap: 12 }}>
            <h2 style={{ margin: "8px 0 0", fontFamily: fT, fontSize: 16, letterSpacing: 1.5, color: C.vela, borderBottom: `1px solid ${C.linha}`, paddingBottom: 4 }}>{x.nome}</h2>
            {x.id === "face" && <><Atributos f={f} muda={muda} rolar={rolar} /><FolhaFace f={f} fichas={fichas} muda={muda} rolar={rolar} passarTurno={passarTurno} ataques={ataques} irPara={() => {}} atributoTeste={teste.atributo} /></>}
            {x.id === "origem" && <FolhaOrigem f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} />}
            {x.id === "classe" && <FolhaClasse f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} />}
            {x.id === "habilidades" && <FolhaHabilidades f={f} muda={muda} habilidades={habilidades} />}
            {x.id === "inventario" && <FolhaInventario f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} />}
          </section>
        ))
      ) : (<>
      <nav aria-label="Folhas da ficha" style={{ display: "flex", flexWrap: "wrap", gap: 4, borderBottom: `1px solid ${C.linha}` }}>
        {FOLHAS.map((x) => {
          const on = x.id === folha;
          return (
            <button key={x.id} type="button" aria-pressed={on} onClick={() => setFolha(x.id)}
              style={{ padding: "7px 14px", cursor: "pointer", fontFamily: fT, fontSize: 13, letterSpacing: 1, borderRadius: "8px 8px 0 0", border: `1px solid ${on ? C.vela : C.linha}`, borderBottom: "none", background: on ? C.vela : C.painel, color: on ? C.noite : C.osso }}>
              {x.nome}
            </button>
          );
        })}
      </nav>
      {/* Barra de rolagem: atributo do teste, vantagem e último resultado */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", background: C.noite2, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "6px 10px" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: fM, fontSize: 11, color: C.ossoSuave }}>
          Atributo do teste
          <select aria-label="Atributo do teste" value={teste.atributo} onChange={(e) => setTeste({ ...teste, atributo: e.target.value })} style={{ ...campo, width: "auto", padding: "3px 6px" }}>
            {ATRIBUTOS.map((a) => <option key={a.id} value={a.id}>{a.sigla} {sinal(valorDoAtributo(f, a.id))}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Vantagem" style={{ display: "flex", gap: 4 }}>
          {[["", "Normal"], ["vantagem", "Vantagem"], ["desvantagem", "Desvantagem"]].map(([id, nome]) => (
            <button key={id || "normal"} type="button" aria-pressed={teste.vantagem === id} onClick={() => setTeste({ ...teste, vantagem: id })}
              style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fM, fontSize: 11, border: `1px solid ${teste.vantagem === id ? C.vela : C.linha}`, background: teste.vantagem === id ? `${C.vela}22` : "transparent", color: teste.vantagem === id ? C.vela : C.ossoSuave }}>{nome}</button>
          ))}
        </div>
        {ultimo && (
          <span data-ultimo-teste={ultimo.total} style={{ marginLeft: "auto", fontFamily: fX, fontSize: 13.5, color: C.osso }}>
            {ultimo.rot}: <strong style={{ fontFamily: fT, fontSize: 18, color: ultimo.natural === 20 ? C.espectro : ultimo.natural === 1 ? C.vermelho : C.vela }}>{ultimo.total}</strong> <span style={{ fontFamily: fM, fontSize: 10.5, color: C.ossoSuave }}>({ultimo.expr}) · no chat da Mesa</span>
          </span>
        )}
        {ultimo?.detalhes?.length > 0 && (
          <div data-detalhe-da-rolagem style={{ flexBasis: "100%", display: "grid", gap: 2, fontFamily: fM, fontSize: 11.5, color: C.osso, borderTop: `1px dashed ${C.linha}`, paddingTop: 4 }}>
            {ultimo.detalhes.map((d, i) => <div key={i}>{d}</div>)}
          </div>
        )}
      </div>
      {folha === "face" && (
        <>
          <Atributos f={f} muda={muda} rolar={rolar} />
          <FolhaFace f={f} fichas={fichas} muda={muda} rolar={rolar} passarTurno={passarTurno} ataques={ataques} irPara={() => setFolha("habilidades")} atributoTeste={teste.atributo} />
        </>
      )}
      {folha === "origem" && <FolhaOrigem f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} />}
      {folha === "classe" && <FolhaClasse f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} />}
      {folha === "habilidades" && <FolhaHabilidades f={f} muda={muda} habilidades={habilidades} />}
      {folha === "inventario" && <FolhaInventario f={f} muda={muda} rolarNoChat={rolarNoChat} gm={gm} />}
      </>)}
    </div>
  );
}

export default function FichasDod({ dados, gm, abertaId: abertaExterna, setAbertaId: setAbertaExterna }) {
  const { fichas, campanhas = [], salvarCampanhas, salvar, apagar, rolarNoChat, falarNoChat, erro } = dados;
  const [abertaLocal, setAbertaLocal] = useState(null);
  const controlada = typeof setAbertaExterna === "function";
  const abertaId = controlada ? abertaExterna : abertaLocal;
  const setAbertaId = controlada ? setAbertaExterna : setAbertaLocal;
  const aberta = fichas.find((f) => f.id === abertaId) || null;
  return (
    <div>
      {erro && <div role="alert" style={{ marginBottom: 10, color: C.vermelho, fontFamily: fX }}>{erro}</div>}
      {aberta
        ? <Ficha f={aberta} fichas={fichas} gm={gm} salvar={salvar} rolarNoChat={rolarNoChat} falarNoChat={falarNoChat} onVoltar={() => setAbertaId(null)} onApagar={(id) => { setAbertaId(null); apagar(id); }} />
        : <Lista fichas={fichas} gm={gm} onAbrir={setAbertaId} onApagar={apagar}
            campanhas={campanhas} onCampanhas={salvarCampanhas}
            onMover={(id, campanha) => { const f = fichas.find((x) => x.id === id); if (f && (f.campanha || null) !== campanha) salvar({ ...f, campanha }); }}
            onNova={() => { const f = fichaNova(`ficha:${novoId("f")}`); salvar(f); setAbertaId(f.id); }} />}
    </div>
  );
}
