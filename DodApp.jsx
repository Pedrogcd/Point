// Dance of the Dead (DoD) — site à parte do Point (07/12, pedido do Pedro).
// Segue o sistema Skyfall RPG (d20). Não carrega nada do Point: nem fichas,
// nem mundo, nem banco. Por enquanto é a casa da mesa: a ficha ainda vai ser
// criada (aba Fichas mostra o esqueleto), a aba Sistema resume as regras com
// as nossas palavras (o livro é comercial: nada de texto copiado dele aqui,
// o site é público) e a aba Plano lista o que falta decidir e construir.
import { useHistoricoDeNavegacao } from "./historicoNavegacao.js";
import React, { useEffect, useMemo, useState } from "react";
import { Music, Images, Sun, Moon, Skull, ScrollText, BookOpen, ListChecks, Swords, Heart, Sparkles, Flame, Shield, Users, Feather, ArrowLeftRight, Eye, EyeOff, Lock, Map as MapIcon, X as XIcon } from "lucide-react";
import MesaView, { CampoConta } from "./MesaView.jsx";
import { SISTEMA_DOD, resumirDescricao } from "./mesa.js";
import { supabase } from "./supabaseClient.js";
import { senhaGmConfere, gmLiberadoNoNavegador, liberarGmComSenha, bloquearGmNoNavegador } from "./gmSenha.js";
import FichasDod, { useFichasDod, Ficha as FichaDod, EVENTO_POR_COMPANHEIRO, usarHabilidade, motivoDoUso } from "./dod/FichasDod.jsx";
import { companheirosParaMesa, feraPorId, cargasAtuais, cargasDoCompanheiro, feraAjustada, ajustesDoCompanheiro } from "./dod/companheiros.js";
import { invocacoesParaMesa, cargasDaInvocacao, cargasMaxDaInvocacao } from "./dod/invocacoes.js";
import { FichaDaFera, CargasDoCompanheiro, FichaDaInvocacao } from "./dod/Companheiro.jsx";
import { RolagemDod, RolagensNaMiniFicha } from "./dod/MiniFichaRolagens.jsx";
import CompendioDod from "./dod/CompendioDod.jsx";
import { C, aplicarTema, lerTemaDod, salvarTemaDod } from "./dod/tema.js";
import { ATRIBUTOS as ATR_SKY, valorDoAtributo, protecao, pvAtual, pvMaximo, peAtual, peMaximo, CLASSES as CLASSES_SKY, CATARSE_MAX, iniciativaDaFicha, expressaoDoTeste } from "./dod/skyfall.js";
import { expirarEfeitos, fimDaCena } from "./dod/efeitos.js";
import { usosAposTurno } from "./dod/progressao.js";
import GestaoDeMusica, { coresGestaoDod } from "./GestaoDeMusica.jsx";
import GestaoDeBiblioteca from "./GestaoDeBiblioteca.jsx";
import { useBiblioteca, npcsParaMesa } from "./biblioteca.js";
import AmeacasDod, { useAmeacas, FichaDaAmeaca, EVENTO_POR_AMEACA } from "./dod/AmeacasDod.jsx";
import { EVENTO_AREA_NA_MESA } from "./areaNaMesa.js";
import { pedidoParaMesa, marcarRecarga } from "./dod/ameacas.js";
import { EVENTO_ABRIR_ABA } from "./trilhaLista.js";

// Paleta: noite, osso, vela e sangue — "fantasia trágica".
const DOD = C; // paleta do tema ativo (dod/tema.js)
const fonteTitulo = "'Cinzel', serif";
const fonteTexto = "'Spectral', serif";
const fonteMono = "'IBM Plex Mono', monospace";

// 09/12: cartão do "mostrar a todos" da Mesa (Ctrl + clique): legado,
// classe, trilha e a Apresentação da ficha (todas as fichas do DoD são
// visíveis aos jogadores).
function cartaoPublicoDod(p) {
  const f = p?.original;
  if (!f) return null;
  const classe = CLASSES_SKY.find((c) => c.id === f.classe)?.nome;
  const linha = [f.legado, classe, f.trilha].filter(Boolean).join(" · ");
  const descricao = resumirDescricao(f.notas);
  return linha || descricao ? { nome: f.nome || "", linha, descricao } : null;
}

const ABAS = [
  { id: "inicio", label: "Início", icon: Moon },
  { id: "mesa", label: "Mesa", icon: MapIcon },
  { id: "fichas", label: "Fichas", icon: ScrollText },
  { id: "sistema", label: "Sistema", icon: BookOpen },
  { id: "compendio", label: "Compêndio", icon: Swords },
  { id: "plano", label: "Plano", icon: ListChecks },
];

function Cartao({ titulo, icon: Icon, children, cor = DOD.vela, style }) {
  return (
    <section style={{ background: DOD.painel, border: `1px solid ${DOD.linha}`, borderRadius: 12, padding: "16px 18px", ...style }}>
      {titulo && (
        <h3 style={{ margin: "0 0 10px", fontFamily: fonteTitulo, fontSize: 14, letterSpacing: 1.2, color: cor, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8 }}>
          {Icon && <Icon size={15} />} {titulo}
        </h3>
      )}
      <div style={{ fontFamily: fonteTexto, fontSize: 14, color: DOD.osso, lineHeight: 1.6 }}>{children}</div>
    </section>
  );
}

function Lua() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true" style={{ position: "absolute", right: 28, top: 18, opacity: 0.85 }}>
      <defs>
        <radialGradient id="dod-lua" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#F4EBD6" />
          <stop offset="100%" stopColor="#C9B98F" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="38" fill="url(#dod-lua)" />
      <circle cx="76" cy="50" r="34" fill={DOD.noite2} />
    </svg>
  );
}

function Inicio({ irPara }) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ position: "relative", overflow: "hidden", borderRadius: 14, padding: "34px 28px", background: `radial-gradient(120% 140% at 85% 0%, ${DOD.heroi} 0%, ${DOD.noite2} 55%, ${DOD.noite} 100%)`, border: `1px solid ${DOD.linha}` }}>
        <Lua />
        <div style={{ fontFamily: fonteMono, fontSize: 11, letterSpacing: 4, color: DOD.espectro }}>MESA · SKYFALL RPG</div>
        <h1 style={{ margin: "8px 0 6px", fontFamily: fonteTitulo, fontSize: "clamp(28px, 5vw, 46px)", letterSpacing: 6, color: DOD.osso }}>DANCE OF THE DEAD</h1>
        <p style={{ margin: 0, maxWidth: 560, fontFamily: fonteTexto, fontStyle: "italic", fontSize: 16, color: DOD.ossoSuave }}>
          Uma mesa de fantasia trágica, no sistema Skyfall RPG.
        </p>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {[
          { id: "mesa", t: "Mesa", d: "Tabuleiro, chat e dados d20 ao vivo, no estilo Roll20.", icon: MapIcon, cor: DOD.espectro },
          { id: "fichas", t: "Fichas", d: "Fichas Skyfall: atributos, Proteções, PV, PE, catarse, sombra e testes d20.", icon: ScrollText, cor: DOD.vela },
          { id: "sistema", t: "Sistema", d: "Resumo das regras do Skyfall que a ficha vai calcular.", icon: BookOpen, cor: DOD.espectro },
          { id: "compendio", t: "Compêndio", d: "O Livro Básico organizado: regras, classes, trilhas, equipamento, magias e condições, com busca.", icon: Swords, cor: DOD.vela },
          { id: "plano", t: "Plano", d: "O que falta decidir e construir para jogar.", icon: ListChecks, cor: DOD.sangue },
        ].map((c) => (
          <button key={c.id} type="button" onClick={() => irPara(c.id)}
            style={{ textAlign: "left", cursor: "pointer", background: DOD.painel, border: `1px solid ${DOD.linha}`, borderTop: `3px solid ${c.cor}`, borderRadius: 12, padding: 16, color: DOD.osso }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: fonteTitulo, fontSize: 16, letterSpacing: 1, color: c.cor }}><c.icon size={16} /> {c.t}</div>
            <div style={{ fontFamily: fonteTexto, fontSize: 13.5, color: DOD.ossoSuave, marginTop: 6 }}>{c.d}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function Sistema() {
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
      <Cartao titulo="Testes" icon={Sparkles} cor={DOD.espectro}>
        Rola-se 1d20 e soma o atributo e, se a personagem for proficiente, o bônus de proficiência. Precisa igualar ou passar a dificuldade (CD) ou a Proteção do alvo.
      </Cartao>
      <Cartao titulo="Atributos" icon={Shield} cor={DOD.espectro}>
        Seis atributos: Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma, como modificadores (de −4 a +4). Na criação com valores fixos: +3, +2, +1, +1, +0 e −1, mais +1 em um deles, sem passar de +3.
        Proteção de um atributo = 10 + atributo + bônus de proficiência (se proficiente).
      </Cartao>
      <Cartao titulo="Proficiência" icon={Feather}>
        O bônus de proficiência sobe com o nível: +2 nos níveis 1 a 4, +3 de 5 a 8 e +4 de 9 a 12. Vale para perícias, ataques, Proteções e habilidades em que a personagem é treinada.
      </Cartao>
      <Cartao titulo="Ênfase, catarse e sombra" icon={Flame} cor={DOD.sangue}>
        Ênfase (PE) paga habilidades e magias, e as modificações delas, até o bônus de proficiência a mais. Catarse: até 5 pontos; cada um rola 1d6 para somar ou tirar de uma jogada, ou vira ênfase temporária. Toda personagem começa com 5 pontos de sombra.
      </Cartao>
      <Cartao titulo="Quem a personagem é" icon={Users}>
        Legado (a ancestralidade), às vezes uma Maldição, um Antecedente, uma das três Classes (Combatente, Especialista, Ocultista) e as Trilhas, que especializam o caminho.
      </Cartao>
      <Cartao titulo="Cenas" icon={Skull} cor={DOD.sangue}>
        O jogo se organiza em cenas: combate, desafio, interação social, exploração e descanso. O descanso recupera ênfase e pontos de vida.
      </Cartao>
      <div style={{ gridColumn: "1 / -1", fontFamily: fonteTexto, fontSize: 12.5, color: DOD.ossoSuave, fontStyle: "italic" }}>
        Resumo nosso, para a ficha. O conteúdo organizado do livro está na aba Compêndio.
      </div>
    </div>
  );
}

const PLANO = [
  { t: "Ficha Skyfall (feita em 07/12)", itens: ["Identidade, atributos com Proteções, PV e PE calculados pela classe e nível", "Catarse, sombra e perícias (proficiente/expert) com testes d20 no chat da Mesa", "Falta: multiclasse, ataques com dano, habilidades e magias com custo em ênfase, equipamento estruturado"] },
  { t: "Dados do sistema", itens: ["Catálogos de legados, classes, trilhas, perícias, magias e equipamentos", "Decidir onde moram: só os nomes e números no site, e os textos num banco privado (o livro é comercial)"] },
  { t: "Mesa e banco", itens: ["Banco próprio do DoD, separado do Point (tabelas novas no Supabase)", "Usar a Mesa do Point (tabuleiro e chat) com rolagem d20, ou uma mesa própria", "Área de GM do DoD com senha"] },
  { t: "Mundo", itens: ["Cenário: Opath do livro ou um mundo próprio do DoD", "Jogadores e personagens iniciais"] },
];
function Plano() {
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
      {PLANO.map((p) => (
        <Cartao key={p.t} titulo={p.t} icon={ListChecks}>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{p.itens.map((i) => <li key={i} style={{ color: DOD.ossoSuave, marginBottom: 4 }}>{i}</li>)}</ul>
        </Cartao>
      ))}
    </div>
  );
}

// GM do DoD: a mesma senha do Point (gmSenha.js); liberar num site libera
// o outro neste navegador. O modo (jogador/GM) do DoD é guardado à parte.
const CHAVE_MODO_DOD = "dod-modo-visao";
function lerModoDod() {
  try { return localStorage.getItem(CHAVE_MODO_DOD) === "gm" && gmLiberadoNoNavegador() ? "gm" : "jogador"; } catch (e) { return "jogador"; }
}
function GmDod({ modo, setModo }) {
  const [pedindo, setPedindo] = useState(false);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  async function entrar(ev) {
    ev.preventDefault();
    if (await senhaGmConfere(senha)) { await liberarGmComSenha(senha); setPedindo(false); setSenha(""); setModo("gm"); }
    else { setErro("Senha incorreta."); setSenha(""); }
  }
  const bt = (ativo) => ({ display: "flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 6, cursor: "pointer", border: "none", background: ativo ? DOD.vela : "transparent", color: ativo ? DOD.noite : DOD.ossoSuave, fontFamily: fonteTitulo, fontSize: 11, letterSpacing: 0.5 });
  return (
    <div role="group" aria-label="Ver como" style={{ display: "flex", alignItems: "center", gap: 2, border: `1px solid ${DOD.linha}`, borderRadius: 8, padding: 2 }}>
      <span style={{ fontFamily: fonteMono, fontSize: 9.5, letterSpacing: 1, color: DOD.ossoSuave, padding: "0 6px" }}>VER COMO</span>
      <button type="button" aria-pressed={modo === "jogador"} onClick={() => setModo("jogador")} style={bt(modo === "jogador")}><Eye size={12} /> Jogador</button>
      <button type="button" aria-pressed={modo === "gm"} onClick={() => (gmLiberadoNoNavegador() ? setModo("gm") : setPedindo(true))} style={bt(modo === "gm")}><EyeOff size={12} /> GM</button>
      {modo === "gm" && <button type="button" aria-label="Trancar GM" title="Trancar o GM neste navegador" onClick={() => { bloquearGmNoNavegador(); setModo("jogador"); }} style={bt(false)}><Lock size={12} /></button>}
      {pedindo && (
        <div role="dialog" aria-modal="true" aria-label="Senha de GM" onClick={() => setPedindo(false)} style={{ position: "fixed", inset: 0, background: "#000000aa", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <form onSubmit={entrar} onClick={(e) => e.stopPropagation()} style={{ width: "min(340px, 100%)", background: DOD.painel, border: `1px solid ${DOD.linha}`, borderRadius: 12, padding: 18 }}>
            <div style={{ fontFamily: fonteTitulo, color: DOD.vela, fontSize: 15, marginBottom: 8 }}>Área de GM</div>
            <input type="password" autoFocus aria-label="Senha de GM" value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }} placeholder="Senha"
              style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 8, border: `1px solid ${DOD.linha}`, background: DOD.noite2, color: DOD.osso, fontSize: 14 }} />
            {erro && <div role="alert" style={{ color: DOD.vermelho, fontSize: 12, marginTop: 6 }}>{erro}</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
              <button type="button" onClick={() => setPedindo(false)} style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${DOD.linha}`, background: "transparent", color: DOD.ossoSuave, cursor: "pointer" }}>Cancelar</button>
              <button type="submit" disabled={!senha} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: DOD.vela, color: DOD.noite, cursor: "pointer", fontWeight: 700 }}>Entrar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// Resumo da ficha Skyfall no pop-up do token da Mesa.
// 08/12: ficha completa em pop-up por cima da Mesa (duplo clique no token
// > "Abrir ficha"). Esc, o X ou clicar fora fecham.
function FichaPopup({ ficha, dados, gm, onFechar }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onFechar(); };
    window.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", tecla); document.body.style.overflow = antes; };
  }, [onFechar]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Ficha de ${ficha.nome || "personagem"}`} data-ficha-popup onClick={onFechar}
      style={{ position: "fixed", inset: 0, zIndex: 50, background: "#0008", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "24px 12px", overflowY: "auto", boxSizing: "border-box" }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", width: "min(1100px, 100%)", background: DOD.noite, color: DOD.osso, border: `1px solid ${DOD.linha}`, borderRadius: 14, boxShadow: "0 20px 60px #0009", padding: "18px 16px 22px", boxSizing: "border-box" }}>
        <button type="button" onClick={onFechar} aria-label="Fechar ficha" title="Fechar (Esc)"
          style={{ position: "absolute", top: 10, right: 10, border: `1px solid ${DOD.linha}`, background: DOD.painel || "transparent", color: DOD.osso, borderRadius: 8, padding: 6, cursor: "pointer", display: "flex", zIndex: 1 }}>
          <XIcon size={18} />
        </button>
        <FichaDod f={ficha} fichas={dados.fichas} gm={gm} salvar={dados.salvar} rolarNoChat={dados.rolarNoChat} falarNoChat={dados.falarNoChat} onVoltar={onFechar} rotuloVoltar="Voltar à mesa" />
      </div>
    </div>
  );
}

// 08/12: resumo da ficha no pop-up do token. Com `onMudar` (Mestre ou dono),
// PV, PE e Catarse viram editáveis (− / número / +) direto na Mesa.
function CaixaRecurso({ rotulo, atual, max, min = 0, onMudar }) {
  const caixa = { flex: "1 1 auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 3, padding: "6px 6px", borderRadius: 8, background: "#EADFC4", whiteSpace: "nowrap" };
  if (!onMudar) return <span style={caixa}>{rotulo} <strong>{atual ?? "—"}/{max ?? "—"}</strong></span>;
  const limitar = (v) => { let n = Math.round(Number(v)); if (!Number.isFinite(n)) n = 0; if (max != null) n = Math.min(max, n); return Math.max(min, n); };
  const bt = { width: 24, height: 24, borderRadius: 6, border: "1px solid #C9B78E", background: "#FBF7EE", cursor: "pointer", fontWeight: 700, color: "#2B2116", padding: 0, flexShrink: 0 };
  return (
    <span style={caixa} data-recurso={rotulo}>
      <span>{rotulo}</span>
      <button type="button" aria-label={`Tirar 1 de ${rotulo}`} onClick={() => onMudar(limitar((atual ?? 0) - 1))} style={bt}>−</button>
      <CampoConta aria-label={`${rotulo} atual`} valor={atual ?? null} onConfirmar={(v) => onMudar(limitar(v))}
        style={{ width: 36, padding: "2px 2px", borderRadius: 6, border: "1px solid #C9B78E", textAlign: "center", fontWeight: 700, fontSize: 14, background: "#FBF7EE", color: "#2B2116" }} />
      <span style={{ color: "#6B5D45" }}>/{max ?? "—"}</span>
      <button type="button" aria-label={`Somar 1 de ${rotulo}`} onClick={() => onMudar(limitar((atual ?? 0) + 1))} style={bt}>+</button>
    </span>
  );
}

function ResumoFichaDod({ ficha, onMudar = null }) {
  const f = ficha?.original;
  if (!f) return null;
  const sin = (v) => (v > 0 ? `+${v}` : `${v}`);
  const pvMax = pvMaximo(f);
  return (
    <div style={{ fontFamily: "'Spectral', serif", color: "#2B2116" }}>
      <div style={{ fontSize: 12.5, color: "#6B5D45", marginBottom: 8 }}>{[f.legado, CLASSES_SKY.find((c) => c.id === f.classe)?.nome, f.trilha].filter(Boolean).join(" · ")} · nível {f.nivel}</div>
      <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
        {/* PV pode ficar negativo (até −PV máx); PE de 0 ao máximo; Catarse de 0 a 5. */}
        <CaixaRecurso rotulo="PV" atual={pvAtual(f)} max={pvMax} min={pvMax ? -pvMax : -999} onMudar={onMudar && ((v) => onMudar({ pv: v }))} />
        <CaixaRecurso rotulo="PE" atual={peAtual(f)} max={peMaximo(f)} onMudar={onMudar && ((v) => onMudar({ pe: v }))} />
        <CaixaRecurso rotulo="Catarse" atual={f.catarse} max={CATARSE_MAX} onMudar={onMudar && ((v) => onMudar({ catarse: v }))} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px 12px", fontSize: 12.5 }}>
        {ATR_SKY.map((a) => (
          <div key={a.id} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dotted #C9B78E" }}>
            <span>{a.sigla} <strong>{sin(valorDoAtributo(f, a.id))}</strong></span><span style={{ color: "#6B5D45" }}>Prot. {protecao(f, a.id)}</span>
          </div>
        ))}
      </div>
      {onMudar && <RolagensNaMiniFicha f={f} />}
    </div>
  );
}

// 09/12: a iniciativa da ficha como expressão de dados para a Mesa
// (atributo + outro bônus + dados extras, ex.: Permanecer Vigilante +1d6).
function expressaoDaIniciativa(f) {
  const ini = iniciativaDaFicha(f);
  const expressao = expressaoDoTeste(f, { atributo: ini.atributo, bonus: ini.bonus }) + ini.dados.map((d) => `+${d}`).join("");
  return { expressao, rotulo: `Iniciativa${ini.dados.length ? ` (+${ini.dados.join("+")})` : ""}` };
}

// 14/12: pop-up do token de um companheiro animal na Mesa: cargas (editam
// a ficha do dono) e a ficha da fera.
const COR_FERA_MESA = { texto: "#2B2116", suave: "#6B5D45", linha: "#C9B78E", destaque: "#8A5A1F" };
function lerAmeacaEscondida() { try { return localStorage.getItem("dod-ameacas-escondido") === "1"; } catch (e) { return false; } }
function detalheDoCompanheiro(fichas, salvar, ameacas = null, rolarNoChat = null) {
  return function DetalheDoToken({ token, gm, minhas }) {
    // 15/12: token de ameaça (só o mestre vê a ficha, que mora no banco do mestre).
    if (token.ameacaId) {
      if (!gm) return null;
      const a = ameacas?.lista.find((x) => x.id === token.ameacaId);
      if (!a) return <p style={{ fontSize: 12, color: "#6B5D45", fontStyle: "italic", marginTop: 12 }}>{ameacas?.estado === "ok" ? "A ficha desta ameaça foi apagada." : "Ficha da ameaça: entre como GM com a senha (aba Ameaças)."}</p>;
      const rolar = rolarNoChat ? (expr, rot) => rolarNoChat({ id: `ameaca:${a.id}`, nome: token.nome || a.nome, retrato: a.retrato || null }, expr, rot.replace(a.nome, token.nome || a.nome), { gm: lerAmeacaEscondida() }) : null;
      return (
        <div data-ameaca-na-mesa style={{ marginTop: 10, padding: 10, borderRadius: 10, background: C.noite, border: `1px solid ${C.linha}` }}>
          <FichaDaAmeaca a={a} compacta rolar={rolar} tokenId={token.id} onRecarga={(habId, usada) => ameacas.salvar(marcarRecarga(a, token.id, habId, usada))} />
          {a.notas && <p style={{ fontSize: 12, color: C.ossoSuave, fontStyle: "italic", margin: "8px 0 0" }}>Notas: {a.notas}</p>}
        </div>
      );
    }
    if (!token.companheiroId) return null;
    const f = fichas.find((x) => x.id === token.companheiroDe);
    const c = f && (f.companheiros || []).find((x) => x.id === token.companheiroId);
    const inv = f && !c && (f.invocacoes || []).find((x) => x.id === token.companheiroId);
    if (inv) {
      const podeI = gm || (minhas || []).includes(f.id);
      const maxI = cargasMaxDaInvocacao(f, inv);
      return (
        <div data-invocacao-na-mesa style={{ marginTop: 10, display: "grid", gap: 8 }}>
          <div style={{ fontSize: 12.5, color: "#6B5D45" }}>invocação de {f.nome || "—"}</div>
          <CargasDoCompanheiro atual={cargasDaInvocacao(f, inv)} max={maxI} cor={COR_FERA_MESA}
            onMudar={podeI ? (n) => salvar({ ...f, invocacoes: f.invocacoes.map((x) => (x.id === inv.id ? { ...x, cargasPerdidas: maxI - n } : x)) }) : null} />
          <FichaDaInvocacao f={f} inv={inv} cor={COR_FERA_MESA} />
        </div>
      );
    }
    if (!c) return <p style={{ fontSize: 12, color: "#6B5D45", fontStyle: "italic", marginTop: 12 }}>Companheiro sem vínculo (a ficha do dono não o tem mais).</p>;
    const pode = gm || (minhas || []).includes(f.id);
    const max = cargasDoCompanheiro(f, c);
    return (
      <div data-companheiro-na-mesa style={{ marginTop: 10, display: "grid", gap: 8 }}>
        <div style={{ fontSize: 12.5, color: "#6B5D45" }}>{feraPorId(c.fera)?.nome} · companheiro de {f.nome || "—"}</div>
        <CargasDoCompanheiro atual={cargasAtuais(f, c)} max={max} cor={COR_FERA_MESA}
          onMudar={pode ? (n) => salvar({ ...f, companheiros: f.companheiros.map((x) => (x.id === c.id ? { ...x, cargasPerdidas: max - n } : x)) }) : null} />
        <FichaDaFera fera={feraAjustada(f, c)} cor={COR_FERA_MESA} mestre={pode} ajustes={ajustesDoCompanheiro(f, c)} />
      </div>
    );
  };
}

export default function DodApp({ onTrocarSite }) {
  const [aba, setAba] = useState("inicio");
  // 16/12: ficha aberta fica aqui (não dentro de FichasDod) para o "voltar"
  // do navegador lembrar dela junto com a aba.
  const [fichaAbertaId, setFichaAbertaId] = useState(null);
  useHistoricoDeNavegacao("navDod", { aba, ficha: aba === "fichas" ? fichaAbertaId : null }, (nav) => {
    setAba(nav.aba || "inicio");
    setFichaAbertaId(nav.ficha ?? null);
  });
  useEffect(() => { if (aba !== "fichas") setFichaAbertaId(null); }, [aba]);
  const dadosFichas = useFichasDod(supabase);
  // Fichas no formato que a Mesa espera (id, name, imageUrl), com o PV.
  const personagensMesa = dadosFichas.fichas.map((f) => ({
    id: f.id, name: f.nome || "Ficha", imageUrl: f.retrato || "", visivelJogador: true, grupo: "dod",
    pvMesa: pvMaximo(f) ? { atual: pvAtual(f), max: pvMaximo(f) } : null, original: f,
    // 08/12: barras no token — PV, PE e Catarse.
    barrasMesa: [
      { id: "pv", rotulo: "PV", atual: pvAtual(f), max: pvMaximo(f) },
      { id: "pe", rotulo: "PE", atual: peAtual(f), max: peMaximo(f) },
      { id: "catarse", rotulo: "Catarse", atual: f.catarse, max: CATARSE_MAX },
    ],
  }));
  const [modo, setModoState] = useState(lerModoDod);
  // 14/12: "Pôr na Mesa" do companheiro animal (vem da ficha).
  const [pedidoCompanheiro, setPedidoCompanheiro] = useState(null);
  // 22/12: "Criar na Mesa" da área de uma habilidade (vem da ficha).
  const [pedidoArea, setPedidoArea] = useState(null);
  useEffect(() => {
    const pedir = (e) => { if (e.detail) { setPedidoCompanheiro(e.detail); setAba("mesa"); window.scrollTo(0, 0); } };
    // 15/12: "Pôr no mapa" das ameaças (aba Ameaças): N tokens numerados.
    const pedirAmeaca = (e) => { if (e.detail?.ameaca) { setPedidoCompanheiro(pedidoParaMesa(e.detail.ameaca, e.detail.quantidade)); setAba("mesa"); window.scrollTo(0, 0); } };
    const pedirArea = (e) => { if (e.detail?.forma) { setPedidoArea({ ...e.detail, t: Date.now() }); setFichaPopupId(null); setAba("mesa"); window.scrollTo(0, 0); } };
    window.addEventListener(EVENTO_POR_COMPANHEIRO, pedir);
    window.addEventListener(EVENTO_POR_AMEACA, pedirAmeaca);
    window.addEventListener(EVENTO_AREA_NA_MESA, pedirArea);
    return () => { window.removeEventListener(EVENTO_POR_COMPANHEIRO, pedir); window.removeEventListener(EVENTO_POR_AMEACA, pedirAmeaca); window.removeEventListener(EVENTO_AREA_NA_MESA, pedirArea); };
  }, []);
  const ameacas = useAmeacas(supabase, modo === "gm");
  const DetalheDoToken = useMemo(() => detalheDoCompanheiro(dadosFichas.fichas, dadosFichas.salvar, ameacas, dadosFichas.rolarNoChat), [dadosFichas.fichas, dadosFichas.salvar, ameacas, dadosFichas.rolarNoChat]);
  const [fichaPopupId, setFichaPopupId] = useState(null);
  const fichaPopup = fichaPopupId ? dadosFichas.fichas.find((f) => f.id === fichaPopupId) || null : null;
  const [tema, setTemaState] = useState(lerTemaDod);
  aplicarTema(tema); // antes de desenhar os filhos, que leem a paleta
  const trocarTema = () => { const t = tema === "claro" ? "escuro" : "claro"; salvarTemaDod(t); setTemaState(t); };
  const setModo = (m) => { setModoState(m); try { localStorage.setItem(CHAVE_MODO_DOD, m); } catch (e) { /* ok */ } };
  // 09/12: NPCs da biblioteca (a mesma do Point) entram na Mesa do DoD.
  const { dados: biblioteca } = useBiblioteca();
  const npcsDaMesa = useMemo(() => npcsParaMesa(biblioteca.npcs), [biblioteca.npcs]);
  // 09/12: aba "Música" só para o GM; o painel da trilha pode abri-la.
  useEffect(() => { if (modo !== "gm" && (aba === "musica" || aba === "biblioteca" || aba === "ameacas")) setAba("inicio"); }, [modo, aba]);
  useEffect(() => {
    const abrir = (e) => { const a = e.detail?.aba; if (a === "mesa" || ((a === "musica" || a === "biblioteca") && modo === "gm")) { setAba(a); window.scrollTo(0, 0); } };
    window.addEventListener(EVENTO_ABRIR_ABA, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_ABA, abrir);
  }, [modo]);
  return (
    <div data-site="dod" data-tema={tema} style={{ minHeight: "100vh", background: `linear-gradient(180deg, ${DOD.noite} 0%, ${DOD.noite2} 100%)`, color: DOD.osso }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Spectral:ital,wght@0,400;0,500;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap'); body { margin: 0; background: ${DOD.noite}; }`}</style>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, padding: "16px 24px", borderBottom: `1px solid ${DOD.linha}`, background: DOD.cabecalho }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontFamily: fonteTitulo, fontSize: 20, letterSpacing: 3, color: DOD.osso, display: "flex", alignItems: "center", gap: 8 }}><Skull size={18} color={DOD.vela} /> DoD</div>
            <div style={{ fontFamily: fonteMono, fontSize: 10.5, letterSpacing: 1, color: DOD.ossoSuave }}>DANCE OF THE DEAD · SKYFALL RPG</div>
          </div>
          {onTrocarSite && (
            <button type="button" onClick={() => onTrocarSite("point")} title="Voltar ao Point" aria-label="Ir para o Point"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 999, cursor: "pointer", border: `1px solid ${DOD.linha}`, background: "transparent", color: DOD.ossoSuave, fontFamily: fonteTitulo, fontSize: 11, letterSpacing: 1 }}>
              <ArrowLeftRight size={12} /> POINT
            </button>
          )}
        </div>
          <GmDod modo={modo} setModo={setModo} />
        </div>
        <nav aria-label="Seções do DoD" style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
          {[...ABAS, ...(modo === "gm" ? [{ id: "musica", label: "Música", icon: Music }, { id: "biblioteca", label: "NPCs e imagens", icon: Images }, { id: "ameacas", label: "Ameaças", icon: Skull }] : [])].map((a) => {
            const ativa = aba === a.id;
            return (
              <button key={a.id} type="button" onClick={() => setAba(a.id)} aria-pressed={ativa}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, cursor: "pointer", border: `1px solid ${ativa ? DOD.vela : "transparent"}`, background: ativa ? DOD.realce : "transparent", color: ativa ? DOD.vela : DOD.ossoSuave, fontFamily: fonteTitulo, fontSize: 12, letterSpacing: 1 }}>
                <a.icon size={14} /> {a.label}
              </button>
            );
          })}
          <button type="button" onClick={trocarTema} aria-label={tema === "claro" ? "Usar tema escuro" : "Usar tema claro"} title={tema === "claro" ? "Tema escuro" : "Tema claro"}
            style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 10px", borderRadius: 8, cursor: "pointer", border: `1px solid ${DOD.linha}`, background: "transparent", color: DOD.ossoSuave, fontFamily: fonteTitulo, fontSize: 11, letterSpacing: 0.5 }}>
            {tema === "claro" ? <Moon size={13} /> : <Sun size={13} />} {tema === "claro" ? "Escuro" : "Claro"}
          </button>
        </nav>
      </header>
      {aba === "mesa" && (
        <main style={{ padding: "16px 16px 12px" }}>
          <RolagemDod.Provider value={{ rolarNoChat: dadosFichas.rolarNoChat, gm: modo === "gm" }}>
          <MesaView cartaoPublico={cartaoPublicoDod} gm={modo === "gm"} personagens={personagensMesa} npcs={npcsDaMesa} supabase={supabase} resolverImagem={(u) => u} sistema={SISTEMA_DOD}
            ResumoFicha={ResumoFichaDod} onAbrirFicha={(id) => setFichaPopupId(id)}
            companheirosDe={(id) => { const f = dadosFichas.fichas.find((x) => x.id === id); return f ? [...companheirosParaMesa(f), ...invocacoesParaMesa(f)] : []; }}
            DetalheDoToken={DetalheDoToken} pedidoDeToken={pedidoCompanheiro} aoAtenderPedido={() => setPedidoCompanheiro(null)}
            pedidoDeArea={pedidoArea} aoAtenderPedidoDeArea={() => setPedidoArea(null)}
            aoAcaoDaMensagem={async (dados, botao) => {
              // 22/12: "Usar" / "Só rolar" da habilidade posta na Mesa.
              const f = dadosFichas.fichas.find((x) => x.id === dados.fichaId);
              const h = f && (f.habilidades || []).find((x) => x.id === dados.habilidadeId);
              if (!h) { window.alert("Não achei essa habilidade na ficha (foi apagada?)."); return false; }
              const mods = Array.isArray(dados.mods) ? dados.mods.filter((id) => (h.modificacoes || []).some((m) => m.id === id)) : [];
              const cobrar = botao === "usar";
              const motivo = cobrar ? motivoDoUso(f, h, mods) : null;
              if (motivo) { window.alert(motivo); return false; }
              await usarHabilidade({ f, h, mods, rolarNoChat: dadosFichas.rolarNoChat, falarNoChat: dadosFichas.falarNoChat, gm: modo === "gm", muda: (p) => dadosFichas.salvar({ ...f, ...p }), cobrar });
              return true;
            }}
            onAtualizarFicha={(id, patch) => { const f = dadosFichas.fichas.find((x) => x.id === id); if (f) dadosFichas.salvar({ ...f, ...patch }); }}
            aoPassarTurno={({ sai, entra }) => dadosFichas.fichas.forEach((f) => { const situacoes = expirarEfeitos(f, { sai, entra }); const usosGastos = sai === f.id ? usosAposTurno(f) : null; if (situacoes || usosGastos) dadosFichas.salvar({ ...f, ...(situacoes ? { situacoes } : {}), ...(usosGastos ? { usosGastos } : {}) }); })}
            aoFimDoCombate={() => dadosFichas.fichas.map((f) => { const r = fimDaCena(f); if (!r) return null; dadosFichas.salvar({ ...f, situacoes: r.situacoes }); return { nome: f.nome || "Ficha", efeitos: r.nomes }; }).filter(Boolean)}
            iniciativaDe={(id) => { const f = dadosFichas.fichas.find((x) => x.id === id); return f ? expressaoDaIniciativa(f) : null; }} />
          </RolagemDod.Provider>
        </main>
      )}
      {aba === "mesa" && fichaPopup && <FichaPopup ficha={fichaPopup} dados={dadosFichas} gm={modo === "gm"} onFechar={() => setFichaPopupId(null)} />}
      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "22px 16px 40px", display: aba === "mesa" ? "none" : "block" }}>
        {aba === "inicio" && <Inicio irPara={setAba} />}
        {aba === "fichas" && <FichasDod dados={dadosFichas} gm={modo === "gm"} abertaId={fichaAbertaId} setAbertaId={setFichaAbertaId} />}
        {aba === "sistema" && <Sistema />}
        {aba === "compendio" && <CompendioDod fichas={dadosFichas.fichas} salvar={dadosFichas.salvar} />}
        {aba === "plano" && <Plano />}
        {aba === "musica" && modo === "gm" && <GestaoDeMusica site="dod" cor={coresGestaoDod(DOD)} />}
        {aba === "biblioteca" && modo === "gm" && <GestaoDeBiblioteca cor={coresGestaoDod(DOD)} />}
        {aba === "ameacas" && modo === "gm" && <AmeacasDod dados={ameacas} rolarNoChat={dadosFichas.rolarNoChat} />}
      </main>
    </div>
  );
}
