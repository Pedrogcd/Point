// Aba "Mesa" (07/11) — região pra jogar: tabuleiro com grade, imagens e
// desenho (todos veem), e um chat à direita com "falar como" (retratinho do
// personagem na mensagem) e rolagem de dados que todos veem.
//
// Referências de interação: Roll20 (chat com seletor "falar como" no pé e
// cartões de rolagem), Owlbear Rodeo (barra de ferramentas enxuta flutuando
// sobre o mapa) e Foundry VTT (retrato do falante na mensagem). A lógica
// (comandos, rolagem, mensagens, objetos) e a conexão em tempo real ficam
// em mesa.js; aqui é só a tela.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MousePointer2, Hand, Pencil, Eraser, ImagePlus, Map as MapIcon, Grid3x3, ZoomIn, ZoomOut, Maximize,
  Trash2, Send, Dices, Plus, Minus, Wifi, WifiOff, Crown,
  CloudFog, Cloud, CloudOff, Eye, Square, Circle, Pentagon, Magnet, Undo2, Check, X as XIcon, Users, Layers,
  UserPlus, UserRound, ExternalLink, Lock, Reply, ScrollText, Flag, PencilLine,
  Copy, EyeOff, Focus, ChevronLeft, ChevronRight, Ruler, Swords, SkipForward, SkipBack, Tag,
  Type, Triangle, BookOpen, ListOrdered, MapPin, Images, History, BrickWall, Castle, DoorOpen, DoorClosed, Sparkles,
} from "lucide-react";
import CamadaDeEfeitos from "./FxMesa.jsx";
import { areaComTamanho } from "./areaNaMesa.js";
import { ELEMENTOS_FX, ELEMENTOS_FX_POR_ID, FORMAS_FX, FORMAS_FX_POR_ID, TIPO_EFEITO, normalizarEfeitoFx, duracaoDoEfeito, objetoDeEfeito, auraDoToken, efeitosFixosDoPlano } from "./fxMesa.js";
import { paredesDaCena, segmentosQueBloqueiam, movimentoBloqueado, encaixarNoCanto, paredeNoPonto, meioDaPorta, novaParede, TIPO_PAREDE, poligonoDeVisao, centroDoToken, gradeDaMesa, celulasNaVisao, codificarCelulas, decodificarCelulas, caminhoDasCelulas, idDoExplorado } from "./paredes.js";
import { objetosDaMansao, PREFIXO_MANSAO, planosDaMansao } from "./mapasMansao.js";

const CHAVES_MANSAO = planosDaMansao().map((p) => p.chave);
import {
  tamanhoEmQuadrados, CORES_DESENHO, ALVO_PADRAO, MAX_DADOS, AUTOR_MESTRE, ALVOS_DE_ROLAGEM,
  novoId, parseComandoRolagem, rolarComModificadores, modificadoresDoTexto, planoDaRolagem, identidadesDaMesa, identidadesDaBiblioteca, comTokensNaFrente, identidadesDosNpcsDoJogador, ehTokenDeNpcDoJogador, slugJogador, mensagemDeFala, mensagemDeRolagem,
  juntarMensagem, juntarObjeto, tirarObjeto, configDaMesa, encaixarNaGrade, simplificarPontos,
  caminhoDoTraco, cortarTracoNoRetangulo, criarConexaoMesa, gruposDeIdentidades, retanguloDeArraste, camadasDeNevoa,
  formaDaNevoa, encaixarPonto, circuloDeArraste, pontosPerto, fecharPoligono,
  CAMADAS_IMAGEM, camadaDaImagem, imagensDaCamada, tracoTocaRetangulo,
  idDoJogador, jogadoresDaMesa, fichasDoJogador, tokenDePersonagem, podeMoverImagem, tokenDeCompanheiro,
  mensagemVisivel, destinosDeSussurro, parseSussurro, rotuloDoDestino, dadosDaFicha, escolhaDaFicha, guardarEscolhaDaFicha,
  CENA_PRINCIPAL, cenasDaMesa, objetosDaCena, idDaCena, idDaConfig, comCena, estadoDaMesa, normalizarGiro, tokenNoPonto, moverPorSeta, moverPelaRegua, barrasDoToken, avaliarValor,
  cenaDoJogador, jogadoresNaCena, moverJogadorDeCena, levarTodosParaCena, apagarCena,
  reordenarCenas, duplicarCena, idDaCamera, cameraDaCena, camParaTela,
  centroDoQuadrado, medirDistancia, textoDistancia, iniciativaDaCena, adicionarNaIniciativa, valorNaIniciativa,
  tirarDaIniciativa, passarVez, limparIniciativa, pontosDeVida, podeVerVida, deveAnimarRolagem,
  velozNaIniciativa, rolarIniciativa, textoDaIniciativa, INICIATIVA_PADRAO,
  ferimentoNoHp, textoDoFerimento, CONDICOES, condicoesDoToken, alternarCondicao,
  macrosDaFicha, adicionarMacro, tirarMacro, podeEditarMacros, podeRerrolar, mensagemDeRerrolagem,
  partesDaMensagem, textoDoDescritorNoChat, adicionarDescritorAoTexto, marcadorDeDescritor,
  rolarExpressao, textoDaExpressao, rolagensNoTexto, parseComandoChat, SISTEMA_POINT,
  TAMANHOS_DE_TOKEN, modelosDeToken, nomeNumerado, tokenPersonalizado, modeloEditado,
  objetoDeTexto, objetoDeArea, caminhoDaArea, FORMAS_DE_AREA, handoutsVisiveis, podeEditarHandout, itensDaTabelaDeTexto, sortearTabela,
  fracaoDePv, rolarIniciativaD20, textoDaIniciativaD20, iniciativaDaFichaNaOrdem, CORES_DE_DADO, lerCorDoDado, salvarCorDoDado, corDoTextoNoDado, pingsVivos, DURACAO_PING, medirDistancia as medirDistanciaArea,
  normalizarMostrar, cartaoPublicoPoint, resumirDescricao, tokenDerrotado, caiuAgora, idsDerrotados, tirarDerrotadosDaIniciativa, tokensNoRetangulo, moverGrupo, marcacaoDoTexto, pedacosComImagens, podeApagarMensagem, identidadeTemporaria, lerNomesTemporarios, CHAVE_NOMES_TEMPORARIOS } from "./mesa.js";
import { useBiblioteca, registrarImagem, tirarImagem, podeApagarDoSite, npcsComImagem, cartaoDoNpc, naPasta, TIPO_ARRASTO_BIBLIOTECA, lerArrastoBiblioteca, PREFIXO_NPC, idDaBiblioteca, comPvDoNpc, salvarNpc, pegarPedidoDeMostrar, temPedidoDeMostrar, EVENTO_MOSTRAR_NA_MESA, recarregarBiblioteca } from "./biblioteca.js";
import { abrirAba } from "./trilhaLista.js";
import { DESCRITORES, DESCRITORES_POR_ID, TIPOS_DESCRITOR } from "./data/descritores.js";
import { ATRIBUTOS_GERAIS_LIST, PROFICIENCIAS_LIST, grauNumero } from "./engine.js";
import { comGrausEfetivos } from "./racasCatalogo.js";

// Uma forma de névoa (retângulo, círculo ou polígono) como elemento SVG.
function FormaNevoa({ n, ...props }) {
  const forma = formaDaNevoa(n);
  if (forma === "circulo") return <circle cx={n.cx} cy={n.cy} r={n.r} {...props} />;
  if (forma === "poligono") return <polygon points={(n.pontos || []).map((p) => p.join(",")).join(" ")} {...props} />;
  return <rect x={n.x} y={n.y} width={n.w} height={n.h} {...props} />;
}
import { uploadImagemMesa, removerImagemMesa, uploadImagemChat } from "./imageUpload.js";

// Mesma paleta do app (point-amaranth-app.jsx).
const PANEL = "#F3E9D2";
const PANEL_2 = "#EADFC0";
const LINE = "#C9B78E";
const PARCHMENT = "#2B2116";
const MUTED = "#6B5D45";
const BRASS = "#A9762C";
const EMBER = "#A83A2E";
const PURPLE = "#4B3B6B";
const MESA_FUNDO = "#E4D7B5";
// 07/12: as chaves do navegador (autor, cena, jogador, rolagem da ficha)
// ficam dentro da MesaView, com o prefixo do sistema (point-mesa / dod-mesa).

function iniciais(nome) {
  return String(nome || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

function Avatar({ autor, tamanho = 34 }) {
  const cor = autor?.tipo === "mestre" ? PURPLE : autor?.tipo === "npc" ? BRASS : autor?.tipo === "jogador" ? "#2F8577" : LINE;
  const [falhou, setFalhou] = useState(false);
  const base = {
    width: tamanho, height: tamanho, borderRadius: "50%", flexShrink: 0, border: `2px solid ${cor}`,
    background: autor?.tipo === "mestre" ? PURPLE : PANEL_2, display: "flex", alignItems: "center", justifyContent: "center",
    overflow: "hidden", color: autor?.tipo === "mestre" ? PANEL : MUTED, fontFamily: "'Cinzel', serif", fontSize: tamanho * 0.36, fontWeight: 700,
  };
  if (autor?.tipo === "mestre") return <div style={base} title="Mestre"><Crown size={tamanho * 0.5} /></div>;
  if (autor?.img && !falhou) {
    return <div style={base}><img src={autor.img} alt="" onError={() => setFalhou(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>;
  }
  return <div style={base}>{iniciais(autor?.nome)}</div>;
}

// 08/12: campo de número que aceita conta — "27-8" vira 19; "-8" tira 8 do
// valor atual, "+5" soma 5. Vale ao apertar Enter ou sair do campo; Esc
// desiste. Texto que não é conta volta ao valor de antes.
export function CampoConta({ valor, onConfirmar, style, ...resto }) {
  const [rascunho, setRascunho] = useState(null);
  const desistiuRef = useRef(false);
  const confirmar = () => {
    if (desistiuRef.current) { desistiuRef.current = false; setRascunho(null); return; }
    if (rascunho == null) return;
    const r = avaliarValor(rascunho, valor);
    setRascunho(null);
    if (r != null && r !== valor) onConfirmar(r);
  };
  return (
    <input type="text" inputMode="text" autoComplete="off" spellCheck={false} {...resto}
      value={rascunho ?? (valor ?? "")}
      title={resto.title || "Aceita conta: 27-8, ou -8 / +5 para tirar ou somar"}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setRascunho(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") { e.preventDefault(); confirmar(); e.currentTarget.blur(); }
        else if (e.key === "Escape") { e.stopPropagation(); desistiuRef.current = true; setRascunho(null); e.currentTarget.blur(); }
      }}
      onBlur={confirmar}
      style={style} />
  );
}

// 08/12: HUD maior (botões 46 px, ícones 22 px).
function BotaoFerramenta({ ativo, titulo, onClick, children, perigo }) {
  return (
    <button
      type="button" title={titulo} aria-label={titulo} aria-pressed={!!ativo} onClick={onClick} className="mesa-botao"
      style={{
        width: "var(--mesa-botao, 46px)", height: "var(--mesa-botao, 46px)", flexShrink: 0, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        border: `1px solid ${ativo ? PURPLE : "transparent"}`, background: ativo ? PURPLE : "transparent",
        color: ativo ? PANEL : perigo ? EMBER : PARCHMENT, transition: "background 0.12s",
      }}
    >
      {children}
    </button>
  );
}

function girarToken(o) { return normalizarGiro(o?.rot); }

const barraFlutuante = {
  position: "absolute", background: `${PANEL}F2`, border: `1px solid ${LINE}`, borderRadius: 10,
  boxShadow: "0 4px 14px #00000026", padding: 6, display: "flex", gap: 3, zIndex: 2,
};

function hora(iso) {
  try { return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; }
}

// Animação de dados (09/11): rolagem nova "chacoalha" ~0,8 s mostrando
// faces aleatórias antes do resultado. Quem pede menos movimento no
// sistema vê o resultado direto.
function semMovimento() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; }
}
function CartaoRolagem({ r, animar = false, onRerrolar }) {
  const [rolando, setRolando] = useState(() => animar && !semMovimento());
  const [sorteio, setSorteio] = useState(() => (r.faces || []).map(() => 1 + Math.floor(Math.random() * 10)));
  useEffect(() => {
    if (!rolando) return undefined;
    const giro = setInterval(() => setSorteio((r.faces || []).map(() => 1 + Math.floor(Math.random() * 10))), 70);
    const fim = setTimeout(() => setRolando(false), 800);
    return () => { clearInterval(giro); clearTimeout(fim); };
  }, [rolando]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div data-rolando={rolando ? "sim" : "nao"} style={{ marginTop: 4, padding: "8px 10px", borderRadius: 8, background: PANEL, border: `1px solid ${LINE}` }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {(r.faces || []).map((dReal, i) => {
          if (rolando) {
            return (
              <span key={i} style={{
                width: 26, height: 26, borderRadius: 5, display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, fontWeight: 700, color: MUTED, border: `1px solid ${LINE}`,
                animation: `mesaDado 0.32s ${(i % 4) * 0.05}s ease-in-out infinite`,
              }}>{sorteio[i]}</span>
            );
          }
          const d = dReal;
          const sucesso = d === 10 || d >= r.alvo;
          // 09/11: o dado que acabou de ser re-rolado ganha contorno
          // tracejado; com permissão, cada dado é um botão de re-rolar.
          const troca = (r.trocas || []).find((t) => t.indice === i);
          const rerrolado = r.rerrolagem?.indice === i || !!troca;
          const estilo = {
            width: 26, height: 26, borderRadius: 5, display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, fontWeight: 700, padding: 0,
            background: r.cor ? (sucesso ? r.cor : `${r.cor}40`) : d === 10 ? PURPLE : sucesso ? BRASS : "transparent", color: r.cor ? (sucesso ? corDoTextoNoDado(r.cor) : PARCHMENT) : sucesso ? PANEL : MUTED,
            border: `1px solid ${r.cor ? r.cor : sucesso ? "transparent" : LINE}`,
            outline: rerrolado ? `2px dashed ${PURPLE}` : r.cor && d === 10 ? `2px solid ${PURPLE}` : "none", outlineOffset: rerrolado ? 2 : 1,
            animation: animar ? "mesaDadoPouso 0.3s ease-out" : undefined,
          };
          const dica = r.rerrolagem?.indice === i ? `Re-rolado (era ${r.rerrolagem.de})` : troca ? `${troca.por}: era ${troca.de}` : undefined;
          if (onRerrolar) {
            return (
              <button key={i} type="button" className="mesa-dado" onClick={() => onRerrolar(i)} aria-label={`Re-rolar o dado ${i + 1} (${d})`}
                title={`${dica ? `${dica}. ` : ""}Clique para re-rolar este dado`} data-rerrolado={rerrolado ? "sim" : undefined}
                style={{ ...estilo, cursor: "pointer" }}>{d}</button>
            );
          }
          return <span key={i} title={dica} data-rerrolado={rerrolado ? "sim" : undefined} style={estilo}>{d}</span>;
        })}
      </div>
      <div style={{ marginTop: 6, display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 17, fontWeight: 700, color: rolando ? MUTED : r.sucessos ? BRASS : MUTED }}>
          {rolando ? "rolando…" : `${r.sucessos} ${r.sucessos === 1 ? "sucesso" : "sucessos"}`}
        </span>
        <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{(r.faces || []).length}d10 · {r.alvo}+{r.garantidos ? ` · +${r.garantidos} garantido${r.garantidos > 1 ? "s" : ""}` : ""}{r.bonus ? ` · +${r.bonus}` : ""}</span>
      </div>
      {!rolando && (r.mods?.length > 0 || r.trocas?.length > 0) && (
        <div data-mods-cartao style={{ marginTop: 4, fontSize: 10.5, color: PURPLE, fontFamily: "'IBM Plex Mono', monospace" }}>
          {r.mods?.length > 0 && <span>{r.mods.join(" · ")}{r.dadosBase != null && r.dadosBase !== (r.faces || []).length ? ` (${r.dadosBase}→${(r.faces || []).length} dados)` : ""}</span>}
          {(r.trocas || []).map((t, k) => <span key={k}> · {t.por}: {t.de}→{t.para}</span>)}
        </div>
      )}
    </div>
  );
}

// 08/12: animação da rolagem por cima da Mesa — os dados entram girando,
// mostram faces aleatórias, pousam no resultado e o total aparece. Todos
// que veem a rolagem no chat veem a animação; some sozinha em ~3 s.
function formaDoDado(lados, r) {
  const pol = (n, gira = -90) => Array.from({ length: n }, (_, i) => {
    const a = ((gira + (360 / n) * i) * Math.PI) / 180;
    return `${r + Math.cos(a) * r},${r + Math.sin(a) * r}`;
  }).join(" ");
  if (lados === 4) return pol(3);
  if (lados === 6) return `${r * 0.15},${r * 0.15} ${r * 1.85},${r * 0.15} ${r * 1.85},${r * 1.85} ${r * 0.15},${r * 1.85}`;
  if (lados === 8) return pol(4);
  if (lados === 10 || lados === 100) return `${r},0 ${r * 1.95},${r * 0.85} ${r},${r * 2} ${r * 0.05},${r * 0.85}`;
  if (lados === 12) return pol(5);
  return pol(6, -90); // d20 e o resto
}
export function dadosDaRolagem(rol) {
  if (!rol) return [];
  if (rol.tipo === "soma") {
    const lista = [];
    (rol.grupos || []).forEach((g) => (g.faces || []).forEach((v, i) => lista.push({
      lados: g.lados, valor: v, apagado: !(g.mantidos || []).includes(i), max: v >= g.lados, um: v === 1,
    })));
    return lista;
  }
  return (rol.faces || []).map((v) => ({ lados: 10, valor: v, apagado: false, max: v === 10, um: v === 1, sucesso: v === 10 || v >= rol.alvo }));
}
export function RolagemNaMesa({ m }) {
  const dados = dadosDaRolagem(m.rolagem).slice(0, 12);
  const pouso = 900 + dados.length * 80;
  const [rolando, setRolando] = useState(true);
  const [faces, setFaces] = useState(() => dados.map((d) => 1 + Math.floor(Math.random() * d.lados)));
  useEffect(() => {
    const giro = setInterval(() => setFaces(dados.map((d) => 1 + Math.floor(Math.random() * d.lados))), 70);
    const fim = setTimeout(() => { clearInterval(giro); setRolando(false); }, pouso);
    return () => { clearInterval(giro); clearTimeout(fim); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rol = m.rolagem;
  const total = rol.tipo === "soma" ? rol.total : `${rol.sucessos} ${rol.sucessos === 1 ? "sucesso" : "sucessos"}`;
  const corTotal = rol.critico ? "#2F8577" : rol.falhaCritica ? EMBER : rol.tipo === "soma" || rol.sucessos ? BRASS : MUTED;
  const R = 36;
  return (
    <div data-rolagem-na-mesa={m.id} data-rolando={rolando ? "sim" : "nao"}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "12px 18px", borderRadius: 14, background: `${PANEL}E6`, border: `1px solid ${LINE}`, boxShadow: "0 10px 30px #0004", animation: "mesaRolaSai 0.5s ease-in 2.6s forwards" }}>
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, color: PURPLE, fontWeight: 700 }}>{m.autor?.nome || "Alguém"}{m.texto ? <span style={{ color: MUTED, fontWeight: 400 }}> · {m.texto}</span> : null}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", maxWidth: 520 }}>
        {dados.map((d, i) => {
          const cor = rolando ? PARCHMENT : d.max ? PURPLE : d.um ? EMBER : d.sucesso ? BRASS : PARCHMENT;
          // 09/12: dado na cor de quem rolou; máximo e 1 natural ganham contorno.
          if (rol.cor) {
            const fraco = !rolando && rol.tipo !== "soma" && !d.sucesso;
            const borda = rolando ? rol.cor : d.max ? "#E8C14A" : d.um ? EMBER : rol.cor;
            return (
              <span key={i} data-dado-descartado={d.apagado ? "sim" : undefined} data-cor-dado={rol.cor} style={{ display: "inline-flex", opacity: (d.apagado || fraco) && !rolando ? 0.4 : 1, transition: "opacity 0.3s" }}>
              <svg width={R * 2} height={R * 2} viewBox={`-4 -4 ${R * 2 + 8} ${R * 2 + 8}`} aria-hidden="true"
                style={{ animation: `mesaRolaEntra 0.9s ${i * 0.08}s cubic-bezier(.2,.7,.3,1) both`, overflow: "visible", filter: "drop-shadow(0 3px 4px #0005)" }}>
                <polygon points={formaDoDado(d.lados, R)} fill={rol.cor} stroke={borda} strokeWidth={!rolando && (d.max || d.um) ? 5 : 2.5} strokeLinejoin="round" />
                {d.lados === 20 && (
                  <polygon points={`${R},${R * 0.38} ${R * 1.55},${R * 1.32} ${R * 0.45},${R * 1.32}`} fill="none" stroke={corDoTextoNoDado(rol.cor)} strokeWidth={1.2} opacity={0.25} strokeLinejoin="round" />
                )}
                <text x={R} y={d.lados === 4 ? R * 1.2 : R} textAnchor="middle" dominantBaseline="central" fontFamily="'IBM Plex Mono', monospace" fontWeight={700}
                  fontSize={R * 0.72} fill={corDoTextoNoDado(rol.cor)} textDecoration={d.apagado && !rolando ? "line-through" : undefined}>
                  {rolando ? faces[i] : d.valor}
                </text>
              </svg>
              </span>
            );
          }
          return (
            <span key={i} data-dado-descartado={d.apagado ? "sim" : undefined} style={{ display: "inline-flex", opacity: d.apagado && !rolando ? 0.35 : 1, transition: "opacity 0.3s" }}>
            <svg width={R * 2} height={R * 2} viewBox={`-2 -2 ${R * 2 + 4} ${R * 2 + 4}`} aria-hidden="true"
              style={{ animation: `mesaRolaEntra 0.9s ${i * 0.08}s cubic-bezier(.2,.7,.3,1) both`, overflow: "visible" }}>
              <polygon points={formaDoDado(d.lados, R)} fill={rolando ? "#fff" : d.max || d.um || d.sucesso ? cor : "#fff"} stroke={cor} strokeWidth={2.5} strokeLinejoin="round" />
              {d.lados === 20 && (
                <polygon points={`${R},${R * 0.38} ${R * 1.55},${R * 1.32} ${R * 0.45},${R * 1.32}`} fill="none" stroke={cor} strokeWidth={1.2} opacity={0.22} strokeLinejoin="round" />
              )}
              <text x={R} y={d.lados === 4 ? R * 1.2 : R} textAnchor="middle" dominantBaseline="central" fontFamily="'IBM Plex Mono', monospace" fontWeight={700}
                fontSize={R * 0.72} fill={!rolando && (d.max || d.um || d.sucesso) ? "#fff" : cor} textDecoration={d.apagado && !rolando ? "line-through" : undefined}>
                {rolando ? faces[i] : d.valor}
              </text>
            </svg>
            </span>
          );
        })}
      </div>
      {!rolando && (
        <div data-rolagem-total={String(total)} style={{ fontFamily: "'Cinzel', serif", fontSize: 40, fontWeight: 700, color: corTotal, animation: "mesaRolaTotal 0.35s ease-out both" }}>
          {total}{rol.critico ? " · 20 natural!" : rol.falhaCritica ? " · 1 natural" : ""}
        </div>
      )}
    </div>
  );
}

// Sussurro (08/11): borda roxa tracejada, cadeado e "de quem pra quem";
// "responder" já escolhe o destino de volta.
// 02/12: texto de mensagem com descritores — "[Preciso 2]" vira o selo com
// a explicação (o componente Descritor vem do app, via `ui`), e os nomes de
// descritor soltos no texto também viram selo (TextoComDescritores).
function TextoDaMensagem({ texto, ui, inline = [], semMarcacao = false, semImagens = false }) {
  // 16/12: imagens e GIFs no chat (link de imagem no texto vira a imagem).
  if (!semImagens && typeof texto === "string" && /https:\/\/|data:image\//i.test(texto)) {
    const pedacos = pedacosComImagens(texto);
    if (pedacos.some((p) => p.imagem)) {
      return (
        <>
          {pedacos.map((p, i) => p.imagem
            ? <ImagemNoChat key={i} url={p.imagem} />
            : <TextoDaMensagem key={i} texto={p.texto} ui={ui} inline={inline} semMarcacao={semMarcacao} semImagens />)}
        </>
      );
    }
  }
  // 16/12: **negrito** e *itálico* (marcacaoDoTexto, mesa.js).
  if (!semMarcacao && typeof texto === "string" && texto.includes("*")) {
    const pedacos = marcacaoDoTexto(texto);
    if (pedacos.length > 1 || pedacos[0].negrito || pedacos[0].italico) {
      return (
        <>
          {pedacos.map((p, i) => {
            const dentro = <TextoDaMensagem texto={p.texto} ui={ui} inline={inline} semMarcacao semImagens />;
            if (!p.negrito && !p.italico) return <React.Fragment key={i}>{dentro}</React.Fragment>;
            return <span key={i} data-marcacao={p.negrito && p.italico ? "ambos" : p.negrito ? "negrito" : "italico"} style={{ fontWeight: p.negrito ? 700 : undefined, fontStyle: p.italico ? "italic" : undefined }}>{dentro}</span>;
          })}
        </>
      );
    }
  }
  // 07/12: ⟦n⟧ é uma rolagem [[ ]] feita no envio (m.rolagem.inline).
  if (inline.length && /⟦\d+⟧/.test(texto || "")) {
    const pedacos = String(texto).split(/(⟦\d+⟧)/);
    return (
      <>
        {pedacos.map((p, i) => {
          const m = /^⟦(\d+)⟧$/.exec(p);
          return m ? <RolagemInline key={i} r={inline[Number(m[1])]} /> : <TextoDaMensagem key={i} texto={p} ui={ui} semMarcacao semImagens />;
        })}
      </>
    );
  }
  const partes = ui?.semDescritores ? [texto] : partesDaMensagem(texto);
  return (
    <>
      {partes.map((p, i) => {
        if (typeof p !== "string") return ui?.Descritor ? <ui.Descritor key={i} id={p.descritorId} n={p.n} /> : <span key={i}>{DESCRITORES_POR_ID[p.descritorId]?.nome}</span>;
        return ui?.TextoComDescritores ? <ui.TextoComDescritores key={i} texto={p} /> : <React.Fragment key={i}>{p}</React.Fragment>;
      })}
    </>
  );
}

// 16/12: imagem/GIF dentro da mensagem; clique abre em tamanho cheio.
function ImagemNoChat({ url }) {
  const [quebrou, setQuebrou] = useState(false);
  if (quebrou) return <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: PURPLE, wordBreak: "break-all" }}>{url.startsWith("data:") ? "imagem" : url}</a>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" data-imagem-chat style={{ display: "block", margin: "4px 0" }} onClick={(e) => { if (url.startsWith("data:")) e.preventDefault(); }}>
      <img src={url} alt="Imagem no chat" loading="lazy" referrerPolicy="no-referrer" onError={() => setQuebrou(true)}
        style={{ display: "block", maxWidth: "100%", maxHeight: 260, borderRadius: 8, border: `1px solid ${LINE}`, objectFit: "contain", background: "#0001" }} />
    </a>
  );
}

// Lista de descritores pra escolher (chat e mesa), com busca e N.
function SeletorDeDescritor({ titulo, onEscolher, onFechar }) {
  const [busca, setBusca] = useState("");
  const [n, setN] = useState(1);
  const termo = busca.trim().toLowerCase();
  const lista = DESCRITORES.filter((d) => !termo || [d.nome, d.resumo].some((t) => String(t || "").toLowerCase().includes(termo)));
  return (
    <div role="dialog" aria-label={titulo} onPointerDown={(e) => e.stopPropagation()}
      style={{ background: PANEL, border: `1px solid ${LINE}`, borderRadius: 10, boxShadow: "0 8px 24px #2B211633", padding: 10, width: 300, maxHeight: 360, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, color: PURPLE, fontWeight: 700, flex: 1 }}>{titulo}</span>
        <button type="button" aria-label="Fechar" onClick={onFechar} style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED, padding: 2 }}><XIcon size={15} /></button>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar descritor..." aria-label="Buscar descritor"
          style={{ flex: 1, minWidth: 0, padding: "5px 8px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12.5 }} />
        <label title="N, para descritores com número (Preciso N, Queimadura N...)" style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, color: MUTED }}>
          N <input type="number" min={1} max={9} value={n} onChange={(e) => setN(Math.max(1, Math.min(9, Number(e.target.value) || 1)))} aria-label="N do descritor"
            style={{ width: 40, padding: "4px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12 }} />
        </label>
      </div>
      <div style={{ overflowY: "auto", minHeight: 0 }}>
        {TIPOS_DESCRITOR.map((tipo) => {
          const doTipo = lista.filter((d) => d.tipo === tipo);
          if (!doTipo.length) return null;
          return (
            <div key={tipo} style={{ marginBottom: 6 }}>
              <div style={{ fontSize: 10, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase", margin: "2px 0" }}>{tipo}</div>
              {doTipo.map((d) => (
                <button key={d.id} type="button" onClick={() => onEscolher(d, d.temN ? n : null)} data-descritor-opcao={d.id}
                  style={{ display: "block", width: "100%", textAlign: "left", border: "none", borderRadius: 6, background: "transparent", padding: "4px 6px", cursor: "pointer", color: PARCHMENT }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = `${PURPLE}12`; }} onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{d.nome}{d.temN ? ` ${n}` : ""}</span>
                  <span style={{ display: "block", fontSize: 11, color: MUTED, lineHeight: 1.35 }}>{d.resumo}</span>
                </button>
              ))}
            </div>
          );
        })}
        {!lista.length && <div style={{ fontSize: 12, color: MUTED, padding: 6 }}>Nenhum descritor.</div>}
      </div>
    </div>
  );
}

// 07/12 (Mesa estilo Roll20): rolagem por expressão ("2d20kh1+3"). Dados
// mantidos em destaque, descartados riscados; 20 natural e 1 natural
// marcados quando é um d20 só.
function CartaoSoma({ r }) {
  const cor = r.critico ? "#2F8577" : r.falhaCritica ? EMBER : BRASS;
  return (
    <div data-rolagem-soma={r.total} style={{ marginTop: 4, padding: "8px 10px", borderRadius: 8, background: PANEL, border: `1px solid ${r.critico || r.falhaCritica ? cor : LINE}` }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
        {r.grupos.map((g, gi) => (
          <React.Fragment key={gi}>
            {gi > 0 && <span style={{ color: MUTED, fontSize: 12 }}>{g.sinal < 0 ? "−" : "+"}</span>}
            {g.faces.map((v, i) => {
              const mantido = g.mantidos.includes(i);
              const max = v >= g.lados;
              return (
                <span key={i} title={`d${g.lados}`} style={{
                  minWidth: 26, height: 26, padding: "0 4px", borderRadius: 5, display: "inline-flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, fontWeight: 700,
                  background: mantido ? (r.cor || (max ? PURPLE : BRASS)) : "transparent", color: mantido ? (r.cor ? corDoTextoNoDado(r.cor) : PANEL) : MUTED,
                  border: `1px solid ${mantido ? (r.cor ? r.cor : "transparent") : LINE}`, textDecoration: mantido ? "none" : "line-through",
                  outline: r.cor && mantido && max ? `2px solid ${PURPLE}` : "none", outlineOffset: 1,
                }}>{v}</span>
              );
            })}
          </React.Fragment>
        ))}
        {r.mod !== 0 && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, color: PARCHMENT }}>{r.mod > 0 ? `+ ${r.mod}` : `− ${Math.abs(r.mod)}`}</span>}
      </div>
      <div style={{ marginTop: 6, display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 19, fontWeight: 700, color: cor }}>{r.total}</span>
        {r.critico && <span style={{ fontSize: 11, color: cor, fontWeight: 700 }}>20 natural!</span>}
        {r.falhaCritica && <span style={{ fontSize: 11, color: cor, fontWeight: 700 }}>1 natural</span>}
        <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{r.expressao}</span>
        {typeof r.parcelas === "string" && r.parcelas && <span data-parcelas-do-dano style={{ fontSize: 11.5, color: PARCHMENT, fontFamily: "'IBM Plex Mono', monospace" }}>= {r.parcelas}</span>}
      </div>
    </div>
  );
}
// Rolagem [[ ]] no meio do texto: o total num selo; o detalhe ao passar o mouse.
function RolagemInline({ r }) {
  if (!r) return null;
  const cor = r.critico ? "#2F8577" : r.falhaCritica ? EMBER : BRASS;
  return (
    <span data-rolagem-inline={r.total} title={textoDaExpressao(r).replace(/~~(\d+)~~/g, "[$1 descartado]")}
      style={{ display: "inline-block", padding: "0 6px", margin: "0 1px", borderRadius: 5, border: `1px solid ${cor}`, background: `${cor}1A`, color: PARCHMENT, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 12, cursor: "help" }}>
      {r.total}
    </span>
  );
}

// 09/12: bandeja de dados, no canto ao lado da música. Cada um escolhe a
// cor dos seus dados (vale para todas as suas rolagens) e rola qualquer
// dado; todos veem no chat e na animação por cima da Mesa.
const DADOS_DA_BANDEJA = [4, 6, 8, 10, 12, 20, 100];
function BandejaDeDados({ cor, aoMudarCor, aoRolar }) {
  const [aberta, setAberta] = useState(false);
  const [qtd, setQtd] = useState(1);
  const [mod, setMod] = useState(0);
  const base = cor || BRASS;
  const textoBase = corDoTextoNoDado(base);
  const DadoIcone = ({ lados, tam = 34 }) => {
    const r = tam / 2;
    return (
      <svg width={tam} height={tam} viewBox={`-2 -2 ${tam + 4} ${tam + 4}`} aria-hidden="true" style={{ overflow: "visible" }}>
        <polygon points={formaDoDado(lados, r)} fill={base} stroke={textoBase} strokeOpacity={0.35} strokeWidth={1.5} strokeLinejoin="round" />
        <text x={r} y={lados === 4 ? r * 1.22 : r} textAnchor="middle" dominantBaseline="central" fontFamily="'IBM Plex Mono', monospace" fontWeight={700} fontSize={lados === 100 ? r * 0.55 : r * 0.7} fill={textoBase}>{lados === 100 ? "%" : lados}</text>
      </svg>
    );
  };
  const rolar = (lados) => {
    const expr = `${qtd}d${lados}${mod ? (mod > 0 ? `+${mod}` : `${mod}`) : ""}`;
    aoRolar(expr);
  };
  const bt = { border: `1px solid ${LINE}`, background: "#fff", borderRadius: 6, cursor: "pointer", fontSize: 12, padding: "2px 8px", color: PARCHMENT };
  return (
    <>
      <button type="button" onClick={() => setAberta((v) => !v)} aria-label="Bandeja de dados" aria-expanded={aberta} title="Dados: escolher a cor e rolar"
        style={{ position: "fixed", left: 70, bottom: 14, zIndex: 900, width: 46, height: 46, borderRadius: "50%", border: `1px solid ${LINE}`, background: PANEL, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 8px 22px #00000066", padding: 0 }}>
        <DadoIcone lados={20} tam={28} />
      </button>
      {aberta && (
        <div role="dialog" aria-label="Dados" data-bandeja-dados
          style={{ position: "fixed", left: 14, bottom: 70, zIndex: 901, width: "min(320px, calc(100vw - 28px))", boxSizing: "border-box", background: PANEL, border: `1px solid ${LINE}`, borderRadius: 14, boxShadow: "0 16px 40px #000000aa", padding: 12, display: "flex", flexDirection: "column", gap: 10, color: PARCHMENT }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Dices size={15} color={PURPLE} />
            <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: PURPLE, flex: 1 }}>Dados</strong>
            <button type="button" aria-label="Fechar a bandeja de dados" onClick={() => setAberta(false)} style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED, padding: 2 }}><XIcon size={15} /></button>
          </div>
          <div>
            <div style={{ fontSize: 11, color: MUTED, marginBottom: 5 }}>Cor dos seus dados (todos veem):</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              {CORES_DE_DADO.map((c) => (
                <button key={c.cor} type="button" onClick={() => aoMudarCor(c.cor)} aria-label={`Dado ${c.nome}`} aria-pressed={cor === c.cor} title={c.nome}
                  style={{ width: 24, height: 24, borderRadius: "50%", background: c.cor, border: cor === c.cor ? `3px solid ${PURPLE}` : `1px solid ${LINE}`, cursor: "pointer", padding: 0, boxSizing: "border-box" }} />
              ))}
              <label title="Outra cor" style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, color: MUTED, cursor: "pointer" }}>
                <input type="color" value={cor || "#c9a227"} onChange={(e) => aoMudarCor(e.target.value)} aria-label="Outra cor de dado" style={{ width: 26, height: 24, padding: 0, border: "none", background: "transparent", cursor: "pointer" }} />
              </label>
              {cor && <button type="button" onClick={() => aoMudarCor(null)} style={{ ...bt, fontSize: 10.5 }}>padrão</button>}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
            <span style={{ color: MUTED, fontSize: 11 }}>Quantos</span>
            <button type="button" aria-label="Menos um dado" onClick={() => setQtd((q) => Math.max(1, q - 1))} style={bt}>−</button>
            <strong data-qtd-dados={qtd} style={{ fontFamily: "'IBM Plex Mono', monospace", minWidth: 18, textAlign: "center" }}>{qtd}</strong>
            <button type="button" aria-label="Mais um dado" onClick={() => setQtd((q) => Math.min(10, q + 1))} style={bt}>+</button>
            <span style={{ color: MUTED, fontSize: 11, marginLeft: "auto" }}>mod</span>
            <input type="number" value={mod} onChange={(e) => setMod(Math.max(-30, Math.min(30, Number(e.target.value) || 0)))} aria-label="Modificador da bandeja"
              style={{ width: 46, padding: "3px 4px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12 }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
            {DADOS_DA_BANDEJA.map((n) => (
              <button key={n} type="button" onClick={() => rolar(n)} aria-label={`Rolar ${qtd}d${n}`} title={`Rolar ${qtd}d${n}${mod ? (mod > 0 ? `+${mod}` : mod) : ""}`}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "6px 2px", borderRadius: 10, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>
                <DadoIcone lados={n} />
                {qtd > 1 ? `${qtd}d${n}` : `d${n}`}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

// Barra de dados do d20 (DoD): expressão livre, dados rápidos, vantagem,
// desvantagem e catarse (1d6).
function BarraD20({ onRolar }) {
  const [expr, setExpr] = useState("1d20");
  const [mod, setMod] = useState(0);
  const comMod = (base) => `${base}${mod ? (mod > 0 ? `+${mod}` : `${mod}`) : ""}`;
  const valida = !!rolarExpressao(expr);
  const bt = { padding: "4px 7px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontSize: 11.5, color: PARCHMENT, fontFamily: "'IBM Plex Mono', monospace" };
  return (
    <div aria-label="Dados" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <Dices size={16} color={BRASS} />
        <input value={expr} onChange={(e) => setExpr(e.target.value)} aria-label="Expressão de dados" placeholder="1d20+5"
          onKeyDown={(e) => { if (e.key === "Enter" && valida) onRolar(expr); }}
          style={{ flex: 1, minWidth: 0, padding: "5px 8px", borderRadius: 6, border: `1px solid ${valida ? LINE : EMBER}`, background: "#fff", fontSize: 13, fontFamily: "'IBM Plex Mono', monospace" }} />
        <label title="Modificador para d20, vantagem e desvantagem" style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, color: MUTED }}>
          mod <input type="number" value={mod} onChange={(e) => setMod(Math.max(-30, Math.min(30, Number(e.target.value) || 0)))} aria-label="Modificador"
            style={{ width: 44, padding: "4px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
        </label>
        <button type="button" disabled={!valida} onClick={() => onRolar(expr)}
          style={{ padding: "6px 14px", borderRadius: 8, border: "none", cursor: valida ? "pointer" : "not-allowed", background: `linear-gradient(180deg, #8B6914, ${BRASS})`, color: "#fff", fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: 12.5 }}>
          Rolar
        </button>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
        <button type="button" onClick={() => onRolar(comMod("1d20"))} style={{ ...bt, borderColor: BRASS }}>d20{mod ? comMod("").replace(/^/, " ") : ""}</button>
        <button type="button" onClick={() => onRolar(comMod("2d20kh1"), "vantagem")} style={{ ...bt, borderColor: "#2F8577", color: "#2F8577" }}>Vantagem</button>
        <button type="button" onClick={() => onRolar(comMod("2d20kl1"), "desvantagem")} style={{ ...bt, borderColor: EMBER, color: EMBER }}>Desvantagem</button>
        <button type="button" onClick={() => onRolar("1d6", "catarse")} title="Dado de catarse: soma ou tira do resultado" style={{ ...bt, borderColor: PURPLE, color: PURPLE }}>Catarse d6</button>
        {[4, 6, 8, 10, 12, 100].map((n) => <button key={n} type="button" onClick={() => onRolar(`1d${n}`)} style={bt}>d{n}</button>)}
      </div>
    </div>
  );
}

// Diário (handouts, estilo Roll20): o Mestre escreve; os jogadores leem os
// marcados como visíveis.
function PainelDiario({ objetos, gm, eu = "", aoSalvar, aoApagar, aoFechar, aoMostrarNoChat }) {
  const lista = handoutsVisiveis(objetos, gm, eu);
  const podeCriar = gm || !!eu;
  const podeEditar = (h) => podeEditarHandout(h, { gm, eu });
  const [abertoId, setAbertoId] = useState(null);
  const [editando, setEditando] = useState(null);
  const aberto = lista.find((h) => h.id === abertoId) || null;
  const campo = { width: "100%", boxSizing: "border-box", padding: "5px 7px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12.5, fontFamily: "'Spectral', serif" };
  return (
    <section aria-label="Diário" style={{ borderBottom: `1px solid ${LINE}`, padding: "8px 10px", background: `${PANEL_2}AA`, maxHeight: "46%", overflowY: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <BookOpen size={13} color={PURPLE} />
        <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: PURPLE }}>Diário</strong>
        {podeCriar && <button type="button" onClick={() => setEditando({ id: `handout:${novoId("h")}`, tipo: "handout", titulo: "", texto: "", img: "", visivel: !gm, ordem: -9000, ...(gm ? {} : { dono: eu }) })}
          style={{ marginLeft: "auto", fontSize: 11, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}><Plus size={11} /> Novo</button>}
        <button type="button" aria-label="Fechar o Diário" onClick={aoFechar} style={{ marginLeft: podeCriar ? 0 : "auto", border: "none", background: "transparent", cursor: "pointer", color: MUTED }}><XIcon size={13} /></button>
      </div>
      {editando ? (
        <form onSubmit={(e) => { e.preventDefault(); if (!editando.titulo.trim()) return; aoSalvar({ ...editando, titulo: editando.titulo.trim().slice(0, 80), texto: editando.texto.slice(0, 5000) }); setEditando(null); setAbertoId(editando.id); }}
          style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <input value={editando.titulo} onChange={(e) => setEditando({ ...editando, titulo: e.target.value })} placeholder="Título" aria-label="Título do handout" style={campo} />
          <input value={editando.img} onChange={(e) => setEditando({ ...editando, img: e.target.value })} placeholder="Link de imagem (opcional)" aria-label="Imagem do handout" style={campo} />
          <textarea value={editando.texto} onChange={(e) => setEditando({ ...editando, texto: e.target.value })} rows={5} placeholder="Texto" aria-label="Texto do handout" style={{ ...campo, resize: "vertical" }} />
          <label style={{ fontSize: 11.5, color: MUTED, display: "flex", alignItems: "center", gap: 5 }}>
            <input type="checkbox" checked={!!editando.visivel} onChange={(e) => setEditando({ ...editando, visivel: e.target.checked })} /> {gm ? "Jogadores veem" : "Todos veem (desmarcado: só você e o Mestre)"}
          </label>
          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
            <button type="button" onClick={() => setEditando(null)} style={{ fontSize: 11.5, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "3px 10px", cursor: "pointer" }}>Cancelar</button>
            <button type="submit" style={{ fontSize: 11.5, border: "none", background: PURPLE, color: PANEL, borderRadius: 6, padding: "3px 10px", cursor: "pointer" }}>Salvar</button>
          </div>
        </form>
      ) : aberto ? (
        <div>
          <button type="button" onClick={() => setAbertoId(null)} style={{ fontSize: 11, border: "none", background: "transparent", color: PURPLE, cursor: "pointer", padding: 0, marginBottom: 4 }}>← todos</button>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT, fontWeight: 700 }}>{aberto.titulo}{!aberto.visivel && <span style={{ fontSize: 10, color: EMBER, marginLeft: 6 }}>{aberto.dono ? "privado" : "só GM"}</span>}</div>
          {aberto.dono && <div style={{ fontSize: 10.5, color: MUTED, fontStyle: "italic" }}>por {aberto.dono}</div>}
          {aberto.img && <img src={aberto.img} alt="" style={{ maxWidth: "100%", borderRadius: 8, margin: "6px 0" }} />}
          <div style={{ fontSize: 12.5, color: PARCHMENT, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{aberto.texto}</div>
          {podeEditar(aberto) && (
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
              <button type="button" onClick={() => setEditando({ img: "", texto: "", ...aberto })} style={{ fontSize: 11, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}>Editar</button>
              <button type="button" onClick={() => aoSalvar({ ...aberto, visivel: !aberto.visivel })} style={{ fontSize: 11, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}>{aberto.visivel ? (aberto.dono ? "Deixar privado" : "Esconder dos jogadores") : (aberto.dono ? "Mostrar a todos" : "Mostrar aos jogadores")}</button>
              <button type="button" onClick={() => aoMostrarNoChat(aberto)} style={{ fontSize: 11, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}>Avisar no chat</button>
              <button type="button" onClick={() => { if (window.confirm(`Apagar "${aberto.titulo}"?`)) { aoApagar(aberto.id); setAbertoId(null); } }} style={{ fontSize: 11, border: `1px solid ${EMBER}`, color: EMBER, background: "transparent", borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}>Apagar</button>
            </div>
          )}
        </div>
      ) : (
        <>
          {lista.length === 0 && <p style={{ fontSize: 11.5, color: MUTED, margin: 0, fontStyle: "italic" }}>{podeCriar ? "Nada no Diário ainda. Use Novo." : "Nada no Diário ainda."}</p>}
          {lista.map((h) => (
            <button key={h.id} type="button" onClick={() => setAbertoId(h.id)} style={{ display: "block", width: "100%", textAlign: "left", border: "none", background: "transparent", padding: "4px 2px", cursor: "pointer", fontSize: 12.5, color: PARCHMENT, borderBottom: `1px dotted ${LINE}` }}>
              {h.titulo}{h.dono && <span style={{ fontSize: 10, color: MUTED, marginLeft: 6, fontStyle: "italic" }}>· {h.dono}</span>}{!h.visivel && <span style={{ fontSize: 10, color: EMBER, marginLeft: 6 }}>{h.dono ? "privado" : "só GM"}</span>}
            </button>
          ))}
        </>
      )}
    </section>
  );
}

// Tabelas sorteáveis (estilo Roll20): o Mestre cria; todos sorteiam no chat.
function PainelTabelas({ objetos, gm, aoSalvar, aoApagar, aoFechar, aoSortear }) {
  const tabelas = (objetos || []).filter((o) => o.tipo === "tabela").sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  const [editando, setEditando] = useState(null);
  const campo = { width: "100%", boxSizing: "border-box", padding: "5px 7px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12.5 };
  return (
    <section aria-label="Tabelas sorteáveis" style={{ borderBottom: `1px solid ${LINE}`, padding: "8px 10px", background: `${PANEL_2}AA`, maxHeight: "46%", overflowY: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <ListOrdered size={13} color={PURPLE} />
        <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: PURPLE }}>Tabelas</strong>
        {gm && <button type="button" onClick={() => setEditando({ id: `tabela:${novoId("t")}`, tipo: "tabela", nome: "", itensTexto: "", ordem: -8000 })}
          style={{ marginLeft: "auto", fontSize: 11, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}><Plus size={11} /> Nova</button>}
        <button type="button" aria-label="Fechar as tabelas" onClick={aoFechar} style={{ marginLeft: gm ? 0 : "auto", border: "none", background: "transparent", cursor: "pointer", color: MUTED }}><XIcon size={13} /></button>
      </div>
      {editando ? (
        <form onSubmit={(e) => { e.preventDefault(); const itens = itensDaTabelaDeTexto(editando.itensTexto); if (!editando.nome.trim() || !itens.length) return; const { itensTexto, ...resto } = editando; aoSalvar({ ...resto, nome: editando.nome.trim().slice(0, 60), itens }); setEditando(null); }}
          style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <input value={editando.nome} onChange={(e) => setEditando({ ...editando, nome: e.target.value })} placeholder="Nome da tabela" aria-label="Nome da tabela" style={campo} />
          <textarea value={editando.itensTexto} onChange={(e) => setEditando({ ...editando, itensTexto: e.target.value })} rows={6} aria-label="Itens da tabela"
            placeholder={"Um item por linha.\nPeso: 3x Item  ou  Item | 3"} style={{ ...campo, resize: "vertical", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }} />
          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
            <button type="button" onClick={() => setEditando(null)} style={{ fontSize: 11.5, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "3px 10px", cursor: "pointer" }}>Cancelar</button>
            <button type="submit" style={{ fontSize: 11.5, border: "none", background: PURPLE, color: PANEL, borderRadius: 6, padding: "3px 10px", cursor: "pointer" }}>Salvar</button>
          </div>
        </form>
      ) : (
        <>
          {tabelas.length === 0 && <p style={{ fontSize: 11.5, color: MUTED, margin: 0, fontStyle: "italic" }}>{gm ? "Nenhuma tabela ainda. Use Nova." : "Nenhuma tabela ainda."}</p>}
          {tabelas.map((t) => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 0", borderBottom: `1px dotted ${LINE}` }}>
              <span style={{ flex: 1, fontSize: 12.5, color: PARCHMENT }}>{t.nome} <span style={{ fontSize: 10, color: MUTED }}>({t.itens?.length || 0})</span></span>
              <button type="button" onClick={() => aoSortear(t)} style={{ fontSize: 11, border: "none", background: BRASS, color: PANEL, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}><Dices size={11} /> Sortear</button>
              {gm && <button type="button" onClick={() => setEditando({ ...t, itensTexto: (t.itens || []).map((i) => (i.peso > 1 ? `${i.peso}x ${i.texto}` : i.texto)).join("\n") })} style={{ fontSize: 11, border: `1px solid ${LINE}`, background: PANEL, borderRadius: 6, padding: "2px 6px", cursor: "pointer" }}>Editar</button>}
              {gm && <button type="button" aria-label={`Apagar ${t.nome}`} onClick={() => { if (window.confirm(`Apagar a tabela "${t.nome}"?`)) aoApagar(t.id); }} style={{ border: "none", background: "transparent", color: MUTED, cursor: "pointer" }}><XIcon size={12} /></button>}
            </div>
          ))}
        </>
      )}
    </section>
  );
}

function Mensagem({ m, rotuloPara, onResponder, animar, onRerrolar, ui, onApagar, onAcao = null }) {
  const [acaoFeita, setAcaoFeita] = useState(false);
  const sussurro = !!m.para;
  return (
    <div data-mensagem={m.id} className="mesa-msg" style={{ position: "relative",
      display: "flex", gap: 8, padding: "7px 10px", animation: "mesaEntrada 0.25s ease",
      ...(sussurro ? { margin: "3px 8px", borderRadius: 10, border: `1.5px dashed ${PURPLE}88`, background: `${PURPLE}0D` } : {}),
    }}>
      <Avatar autor={m.autor} />
      <div style={{ minWidth: 0, flex: 1 }}>
        {sussurro && (
          <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10.5, color: PURPLE, fontWeight: 700, marginBottom: 2 }}>
            <Lock size={11} /> Sussurro{m.autor?.jogador ? ` de ${m.autor.jogador}` : ""} para {rotuloPara}
            {onResponder && (
              <button type="button" onClick={onResponder} style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 3, border: "none", background: "transparent", color: PURPLE, cursor: "pointer", fontSize: 10.5 }}>
                <Reply size={11} /> responder
              </button>
            )}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, fontWeight: 700, color: m.autor?.tipo === "mestre" ? PURPLE : PARCHMENT }}>{m.autor?.nome || "?"}</span>
          <span style={{ fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{hora(m.criado_em)}</span>
          {onApagar && (
            <button type="button" className="mesa-msg-apagar" onClick={onApagar} title="Apagar esta mensagem (para todos)" aria-label="Apagar mensagem"
              style={{ marginLeft: "auto", border: "none", background: "transparent", color: MUTED, cursor: "pointer", padding: 2, display: "inline-flex", alignItems: "center" }}>
              <Trash2 size={13} />
            </button>
          )}
        </div>
        {m.tipo === "rolagem" ? (
          <>
            {m.texto && <div style={{ fontSize: 12, color: PARCHMENT, fontStyle: "italic" }}><TextoDaMensagem texto={m.texto} ui={ui} /></div>}
            {m.rolagem?.tipo === "soma" ? <CartaoSoma r={m.rolagem} /> : m.rolagem && <CartaoRolagem r={m.rolagem} animar={animar} onRerrolar={onRerrolar} />}
          </>
        ) : (
          <div data-tipo-mensagem={m.tipo} style={{
            fontSize: 13, color: m.tipo === "ooc" ? MUTED : PARCHMENT, lineHeight: 1.45, whiteSpace: "pre-wrap", overflowWrap: "anywhere",
            ...(m.tipo === "emote" ? { fontStyle: "italic", color: PURPLE } : {}),
            ...(m.tipo === "desc" ? { fontStyle: "italic", fontFamily: "'Spectral', serif", borderLeft: `3px solid ${BRASS}`, paddingLeft: 8, color: PARCHMENT } : {}),
          }}>
            {m.tipo === "emote" && <strong>{m.autor?.nome} </strong>}
            {m.tipo === "ooc" && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5 }}>(OOC) </span>}
            <TextoDaMensagem texto={m.texto} ui={ui} inline={m.rolagem?.inline || []} />
          </div>
        )}
        {/* 22/12: habilidade posta na Mesa — rola pela ficha, daqui do chat. */}
        {onAcao && m.rolagem?.acao === "habilidade" && (
          <div data-acao-habilidade={m.rolagem.habilidadeId} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 5 }}>
            <button type="button" disabled={acaoFeita} onClick={async () => { setAcaoFeita(true); const ok = await onAcao("usar"); if (ok === false) setAcaoFeita(false); }}
              title="Gasta os PE na ficha e rola acerto e dano, como o botão Usar da ficha"
              style={{ padding: "3px 10px", borderRadius: 6, cursor: acaoFeita ? "default" : "pointer", fontSize: 11.5, fontWeight: 700, border: `1px solid ${BRASS}`, background: acaoFeita ? "transparent" : BRASS, color: acaoFeita ? MUTED : "#fff", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Dices size={13} /> {acaoFeita ? "Usada" : `Usar (${m.rolagem.custo ?? 0} PE)`}
            </button>
            {m.rolagem.temDados !== false && (
              <button type="button" onClick={() => onAcao("rolar")} title="Rola os dados sem gastar PE (se já pagou pela ficha)"
                style={{ padding: "3px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11.5, border: `1px solid ${BRASS}`, background: "transparent", color: BRASS, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Dices size={13} /> Só rolar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Pop-up do token (07/11): duplo clique num token de personagem mostra a
// ficha resumida (retrato, recursos, atributos e proficiências de combate,
// com os bônus já aplicados) e um botão pra abrir a ficha completa. NPC:
// só o que é público. Ficha "só GM" de outra pessoa: jogador vê só o nome.
// Altura/largura da imagem (1 se não der para ler em 3 s).
function proporcaoDaImagem(url) {
  return new Promise((resolve) => {
    const img = new Image();
    const fim = (v) => { clearTimeout(t); resolve(v); };
    const t = setTimeout(() => resolve(1), 3000);
    img.onload = () => fim(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1);
    img.onerror = () => fim(1);
    img.src = url;
  });
}

// 09/12: histórico das imagens mostradas, só para o Mestre. Um clique mostra
// de novo para todos; as coladas podem ser apagadas do site.
function PainelImagens({ imagens, npcs = [], pastas = [], aoMostrar, aoMostrarNpc, aoTirar, aoApagar, aoFechar, aoGerenciar }) {
  // 10/12: pastas, NPCs da biblioteca e arrastar para o tabuleiro.
  const [filtro, setFiltro] = useState("todas");
  const [pasta, setPasta] = useState("__todas");
  const naP = (l) => naPasta(l, pasta === "__todas" ? null : pasta);
  const lista = filtro === "coladas" ? naP(imagens).filter(podeApagarDoSite) : naP(imagens);
  const listaNpcs = naP(npcs).filter((n) => n.img);
  const arrastar = (e, dados) => { e.dataTransfer.effectAllowed = "copy"; e.dataTransfer.setData(TIPO_ARRASTO_BIBLIOTECA, JSON.stringify(dados)); };
  const aba = (id, rotulo) => (
    <button type="button" onClick={() => setFiltro(id)} aria-pressed={filtro === id}
      style={{ fontSize: 11, border: `1px solid ${filtro === id ? PURPLE : LINE}`, background: filtro === id ? `${PURPLE}22` : "transparent", color: PARCHMENT, borderRadius: 6, padding: "2px 8px", cursor: "pointer" }}>{rotulo}</button>
  );
  const miniatura = (chave, url, rotulo, titulo, onClick, dadosArrasto, canto) => (
    <div key={chave} style={{ position: "relative", borderRadius: 8, overflow: "hidden", border: `1px solid ${LINE}`, background: PANEL }}>
      <button type="button" onClick={onClick} title={titulo} aria-label={titulo} draggable onDragStart={(e) => arrastar(e, dadosArrasto)}
        style={{ display: "block", width: "100%", padding: 0, border: "none", cursor: "grab", background: "transparent" }}>
        <img src={url} alt="" loading="lazy" draggable={false} style={{ width: "100%", height: 64, objectFit: "cover", display: "block" }} />
        <div style={{ fontSize: 10.5, color: PARCHMENT, padding: "2px 4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textAlign: "left" }}>{rotulo}</div>
      </button>
      {canto}
    </div>
  );
  return (
    <div data-painel-imagens style={{ borderBottom: `1px solid ${LINE}`, padding: "8px 10px", maxHeight: 320, overflowY: "auto", background: PANEL_2 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: PURPLE, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}><History size={13} /> Imagens</span>
        {aba("todas", `Todas (${naP(imagens).length})`)}
        {aba("coladas", `Coladas (${naP(imagens).filter(podeApagarDoSite).length})`)}
        {aba("npcs", `NPCs (${listaNpcs.length})`)}
        {pastas.length > 0 && (
          <select value={pasta} onChange={(e) => setPasta(e.target.value)} aria-label="Pasta" style={{ fontSize: 11, maxWidth: 120, border: `1px solid ${LINE}`, borderRadius: 6, background: PANEL, color: PARCHMENT, padding: "1px 4px" }}>
            <option value="__todas">Todas as pastas</option>
            <option value="">Sem pasta</option>
            {pastas.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        )}
        <button type="button" onClick={aoGerenciar} style={{ fontSize: 11, color: PURPLE, background: "transparent", border: "none", cursor: "pointer", marginLeft: "auto" }}>Gerenciar…</button>
        <button type="button" onClick={aoFechar} aria-label="Fechar imagens" style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED, padding: 0, display: "inline-flex" }}><XIcon size={14} /></button>
      </div>
      <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 6 }}>Clique: mostra para todos · arraste até o tabuleiro para colocar.</div>
      {filtro === "npcs" ? (listaNpcs.length === 0 ? (
        <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic" }}>Nenhum NPC com retrato{pasta !== "__todas" ? " nesta pasta" : ""}. Crie na aba "NPCs e imagens".</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: 6 }}>
          {listaNpcs.map((n) => miniatura(n.id, n.img, n.nome, `Mostrar ${n.nome} para todos`, () => aoMostrarNpc(n), { url: n.img, nome: n.nome, npcId: `${PREFIXO_NPC}${n.id}` }))}
        </div>
      )) : lista.length === 0 ? (
        <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic" }}>
          {filtro === "coladas" ? "Nenhuma imagem colada." : pasta !== "__todas" ? "Nenhuma imagem nesta pasta." : "Nada ainda. Ctrl + clique numa imagem ou Ctrl + V com a Mesa aberta mostra para todos e guarda aqui."}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: 6 }}>
          {lista.map((i) => (
            <div key={i.id} data-imagem-historico={i.id}>
              {miniatura(i.id, i.url, `${i.nome || (i.origem === "colada" ? "Colada" : "Imagem")}${i.vezes > 1 ? ` · ${i.vezes}×` : ""}`, `Mostrar ${i.nome || "imagem"} para todos`, () => aoMostrar(i), { url: i.url, nome: i.nome, npcId: i.npcId },
                podeApagarDoSite(i) ? (
                  <button type="button" onClick={() => aoApagar(i)} title="Apagar do site" aria-label={`Apagar ${i.nome || "imagem colada"} do site`}
                    style={{ position: "absolute", top: 3, right: 3, border: "none", borderRadius: 6, background: "#000000AA", color: "#F3B4A8", cursor: "pointer", padding: 3, display: "inline-flex" }}><Trash2 size={12} /></button>
                ) : (
                  <button type="button" onClick={() => aoTirar(i)} title="Tirar do histórico" aria-label={`Tirar ${i.nome || "imagem"} do histórico`}
                    style={{ position: "absolute", top: 3, right: 3, border: "none", borderRadius: 6, background: "#000000AA", color: "#FFF", cursor: "pointer", padding: 3, display: "inline-flex" }}><XIcon size={12} /></button>
                ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 09/12 (estilo Roll20): imagem mostrada a todos com Ctrl + clique. Cada um
// fecha a sua clicando fora da imagem (ou Esc).
function ImagemMostrada({ m, onFechar }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onFechar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFechar]);
  return (
    <div role="dialog" aria-label={`Imagem mostrada: ${m.nome || "imagem"}`} data-imagem-mostrada onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onFechar(); }}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#0B0810D9", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, boxSizing: "border-box", cursor: "zoom-out" }}>
      <div onPointerDown={(e) => { if (e.target === e.currentTarget) onFechar(); }} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 18, maxWidth: "100%" }}>
        <img src={m.url} alt={m.nome || "Imagem mostrada"} onPointerDown={(e) => e.stopPropagation()} draggable={false}
          style={{ maxWidth: m.cartao ? "min(92vw, 700px)" : "min(92vw, 1100px)", maxHeight: m.cartao ? "70vh" : "80vh", objectFit: "contain", borderRadius: 10, boxShadow: "0 18px 60px #000000AA", background: "#00000033", cursor: "default" }} />
        {m.cartao && (
          <div data-cartao-mostrado onPointerDown={(e) => e.stopPropagation()}
            style={{ width: "min(92vw, 340px)", background: "#F3E9D2", color: "#2B2116", borderRadius: 12, padding: "16px 18px", boxShadow: "0 18px 60px #000000AA", border: "1px solid #C9B78E", cursor: "default", boxSizing: "border-box" }}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 20, fontWeight: 700, lineHeight: 1.2 }}>{m.cartao.nome || m.nome}</div>
            {m.cartao.linha && <div style={{ fontFamily: "'Spectral', serif", fontStyle: "italic", fontSize: 13.5, color: "#6B5D45", marginTop: 4 }}>{m.cartao.linha}</div>}
            {m.cartao.descricao && <p style={{ fontFamily: "'Spectral', serif", fontSize: 14, lineHeight: 1.55, margin: "10px 0 0", borderTop: "1px solid #C9B78E", paddingTop: 10 }}>{m.cartao.descricao}</p>}
          </div>
        )}
      </div>
      <div onPointerDown={(e) => e.stopPropagation()} style={{ color: "#F3E9D2", fontFamily: "'Cinzel', serif", fontSize: 16, textAlign: "center", cursor: "default" }}>
        {m.nome && !m.cartao && <div style={{ fontSize: 20, fontWeight: 700 }}>{m.nome}</div>}
        <div style={{ fontFamily: "'Spectral', serif", fontSize: 13, opacity: 0.8 }}>{m.autor ? `Mostrado por ${m.autor}` : "Mostrado para todos"} · clique fora da imagem para fechar</div>
      </div>
    </div>
  );
}

// 18/12: no celular a ficha do token (com o quadro de ataque) abre em tela
// cheia, fora do tabuleiro: dentro dele ficava espremida e o ataque sumia.
const CONSULTA_TELA_ESTREITA = "(max-width: 640px)";
function useTelaEstreita() {
  const ler = () => { try { return window.matchMedia(CONSULTA_TELA_ESTREITA).matches; } catch (e) { return false; } };
  const [estreita, setEstreita] = useState(ler);
  useEffect(() => {
    let mq;
    try { mq = window.matchMedia(CONSULTA_TELA_ESTREITA); } catch (e) { return undefined; }
    const aoMudar = () => setEstreita(mq.matches);
    mq.addEventListener?.("change", aoMudar);
    return () => mq.removeEventListener?.("change", aoMudar);
  }, []);
  return estreita;
}

function PopupToken({ token, personagens, npcs, gm, minhas, resolverImagem, onAbrirFicha, onFechar, PainelAtaque, onPublicarAtaque, ResumoFicha = null, controles = null, onAtualizarFicha = null, onMostrar = null, DetalheDoToken = null, acoesExtras = null }) {
  const ficha = token.fichaId ? (personagens || []).find((p) => p.id === token.fichaId) : null;
  const npc = token.npcId ? (npcs || []).find((n) => n.id === token.npcId) : null;
  const podeVerFicha = !!ficha && (gm || ficha.visivelJogador || (minhas || []).includes(ficha.id));
  // 07/12: no DoD a ficha é Skyfall — o resumo vem de fora (ResumoFicha) e
  // o motor do Point não roda nela.
  const efetivo = useMemo(() => (podeVerFicha && !ResumoFicha ? comGrausEfetivos(ficha).character : null), [podeVerFicha, ficha, ResumoFicha]);
  const podeAtacar = !!PainelAtaque && !!ficha && (gm || (minhas || []).includes(ficha.id));
  const telaCheia = useTelaEstreita();
  const nome = ficha?.name || npc?.nome || token.nome || "Token";
  const img = ficha?.imageUrl ? resolverImagem(ficha.imageUrl) : npc?.img ? resolverImagem(npc.img) : token.url;
  const recurso = (rotulo, r, cor) => (r ? (
    <div style={{ flex: 1, padding: "6px 8px", borderRadius: 8, background: PANEL_2, textAlign: "center" }}>
      <div style={{ fontSize: 10, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{rotulo}</div>
      <div style={{ fontFamily: "'Cinzel', serif", fontWeight: 700, color: cor, fontSize: 16 }}>{r.current ?? "?"}/{r.max ?? "?"}</div>
    </div>
  ) : null);
  const grade = (lista, valores) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "3px 10px", fontSize: 12 }}>
      {lista.map((a) => (
        <div key={a.key} style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px dotted ${LINE}` }}>
          <span style={{ color: MUTED }}>{a.label}</span>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: PARCHMENT, fontWeight: 700 }}>{grauNumero(valores?.[a.key])}</span>
        </div>
      ))}
    </div>
  );
  const dialogo = (
    <div role="dialog" aria-label={`Ficha de ${nome}`} data-popup-token={telaCheia ? "tela-cheia" : "mesa"} onPointerDown={(e) => e.stopPropagation()} onClick={onFechar}
      style={telaCheia
        ? { position: "fixed", inset: 0, background: "#000000A6", zIndex: 950, overflowY: "auto", overscrollBehavior: "contain", padding: "12px 10px 90px", boxSizing: "border-box" }
        : { position: "absolute", inset: 0, background: "#00000040", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 5 }}>
      <div onClick={(e) => e.stopPropagation()} style={telaCheia
        ? { display: "flex", flexDirection: "column", gap: 10, alignItems: "center", maxWidth: 520, margin: "0 auto" }
        : { display: "flex", gap: 12, alignItems: "flex-start", justifyContent: "center", flexWrap: "wrap", maxWidth: "96%", maxHeight: "92%", overflowY: "auto", padding: 4 }}>
      <div style={{ width: "min(520px, 100%)", background: PANEL, borderRadius: 12, border: `1px solid ${LINE}`, boxShadow: "0 12px 40px #00000055", padding: 16, boxSizing: "border-box" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span title={onMostrar && img ? "Ctrl + clique: mostrar para todos" : undefined} data-avatar-popup
            onClick={(e) => { if (onMostrar && img && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onMostrar(img, nome, ficha?.id || null, { npcId: npc?.id || null }); } }}>
            <Avatar autor={{ nome, img, tipo: npc ? "npc" : "ficha" }} tamanho={64} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 19, fontWeight: 700, color: PARCHMENT }}>{nome}</div>
            <div style={{ fontSize: 12, color: MUTED, fontStyle: "italic" }}>
              {podeVerFicha ? [ficha.epithet, ficha.race || ficha.raca, ficha.faction].filter((x) => x && x !== "—").join(" · ")
                : npc ? [npc.papel, npc.local].filter(Boolean).join(" · ") : token.dono ? `Avatar de ${token.dono}` : ""}
            </div>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED }}><XIcon size={20} /></button>
        </div>
        {podeVerFicha && ResumoFicha && (
          <div style={{ marginTop: 12 }}>
            {/* 08/12: Mestre e o dono da ficha editam PV/PE/Catarse aqui mesmo. */}
            <ResumoFicha ficha={ficha} onMudar={onAtualizarFicha && (gm || (minhas || []).includes(ficha.id)) ? (patch) => onAtualizarFicha(ficha.id, patch) : null} />
            {onAbrirFicha && (
              <button type="button" onClick={() => { onFechar(); onAbrirFicha(ficha.id); }}
                style={{ marginTop: 14, width: "100%", padding: "8px 12px", borderRadius: 8, border: "none", background: PURPLE, color: PANEL, cursor: "pointer", fontFamily: "'Cinzel', serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <ExternalLink size={15} /> Abrir ficha
              </button>
            )}
          </div>
        )}
        {podeVerFicha && !ResumoFicha && (
          <>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              {recurso("HP", ficha.hp, EMBER)}{recurso("MP", ficha.mp, "#4A6B96")}{recurso("SP", ficha.sp, "#2F8577")}
            </div>
            <div style={{ fontSize: 10.5, color: PURPLE, fontWeight: 700, margin: "12px 0 4px", letterSpacing: 0.6 }}>ATRIBUTOS</div>
            {grade(ATRIBUTOS_GERAIS_LIST, efetivo?.atributosGerais)}
            <div style={{ fontSize: 10.5, color: PURPLE, fontWeight: 700, margin: "12px 0 4px", letterSpacing: 0.6 }}>PROFICIÊNCIAS DE COMBATE</div>
            {grade(PROFICIENCIAS_LIST.filter((p) => p.categoria === "combate"), efetivo?.proficiencias)}
            {onAbrirFicha && (
              <button type="button" onClick={() => { onFechar(); onAbrirFicha(ficha.id); }}
                style={{ marginTop: 14, width: "100%", padding: "8px 12px", borderRadius: 8, border: "none", background: PURPLE, color: PANEL, cursor: "pointer", fontFamily: "'Cinzel', serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <ExternalLink size={15} /> Abrir ficha completa
              </button>
            )}
          </>
        )}
        {npc && !ficha && npc.texto && <p style={{ fontSize: 13, color: PARCHMENT, lineHeight: 1.5, marginTop: 12 }}>{npc.texto}</p>}
        {ficha && !podeVerFicha && <p style={{ fontSize: 12, color: MUTED, fontStyle: "italic", marginTop: 12 }}>Ficha guardada pelo Mestre.</p>}
        {/* 14/12: detalhe vindo do sistema (ex.: companheiro animal no DoD) e
            ações extras (pôr o companheiro ao lado do token do dono). */}
        {DetalheDoToken && <DetalheDoToken token={token} gm={gm} minhas={minhas} />}
        {acoesExtras}
        {/* 08/12: os controles do token (vida, condições, tamanho, camada,
            turno, excluir) moraram aqui: o clique simples não abre mais nada. */}
        {controles && (
          <div data-controles-token style={{ marginTop: 14, paddingTop: 10, borderTop: `1px solid ${LINE}`, display: "grid", gap: 8 }}>
            <div style={{ fontSize: 10.5, color: PURPLE, fontWeight: 700, letterSpacing: 0.6 }}>TOKEN</div>
            {controles}
          </div>
        )}
      </div>
      {/* 02/12: quadro de ataque ao lado (Mestre, ou o jogador dono da ficha). */}
      {podeAtacar && (
        <div aria-label={`Ataque de ${nome}`} style={{ width: "min(330px, 100%)", background: PANEL, borderRadius: 12, border: `1px solid ${LINE}`, boxShadow: "0 12px 40px #00000055", padding: 14, boxSizing: "border-box" }}>
          <PainelAtaque character={ficha} onPublicar={(r, rotulo) => onPublicarAtaque?.(ficha, r, rotulo)} onAtualizar={onAtualizarFicha ? (patch) => onAtualizarFicha(ficha.id, patch) : null} />
        </div>
      )}
      </div>
    </div>
  );
  return telaCheia && typeof document !== "undefined" ? createPortal(dialogo, document.body) : dialogo;
}

// Ordem de turno (09/11): sem regra de rolagem (iniciativa ainda pendente
// no vault) — o Mestre digita o valor e a lista se ordena; todos veem de
// quem é a vez e a rodada.
function PainelTurnos({ ini, gm, aoSalvar, aoFechar, aoLimpar = null, aoComecar = null, derrotados = new Set(), aoTirarDerrotados = null, tokensLivres, aoAdicionarToken, aoRolar, aoProximaVez = null, d20 = false, minhas = [], aoMinhaIniciativa = null }) {
  const [nomeLivre, setNomeLivre] = useState("");
  const [digitado, setDigitado] = useState({});
  const [atrib, setAtrib] = useState(INICIATIVA_PADRAO.atributo);
  const [prof, setProf] = useState(INICIATIVA_PADRAO.proficiencia);
  const temFicha = ini.entradas.some((e) => e.fichaId);
  const seletor = { minWidth: 0, flex: "1 1 90px", padding: "3px 4px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11.5 };
  const botao = { border: `1px solid ${LINE}`, background: PANEL, color: PARCHMENT, borderRadius: 7, padding: "3px 8px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5 };
  return (
    <section aria-label="Ordem de turno" style={{ borderBottom: `1px solid ${LINE}`, padding: "8px 10px", background: `${PANEL_2}AA`, maxHeight: "42%", overflowY: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <Swords size={13} color={PURPLE} />
        <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: PURPLE, whiteSpace: "nowrap" }}>Turnos</strong>
        <span style={{ fontSize: 11, color: MUTED, whiteSpace: "nowrap" }} data-rodada={ini.rodada || 1}>· rodada {ini.rodada || 1}</span>
        {gm && (
          <span style={{ marginLeft: "auto", display: "inline-flex", gap: 4 }}>
            <button type="button" title="Vez anterior" aria-label="Vez anterior" disabled={!ini.entradas.length} onClick={() => aoSalvar(passarVez(ini, -1))} style={botao}><SkipBack size={12} /></button>
            <button type="button" title="Próxima vez" disabled={!ini.entradas.length} onClick={() => { const novo = passarVez(ini, 1); aoSalvar(novo); if (!ini.vez && aoComecar) aoComecar(); if (aoProximaVez) aoProximaVez(ini, novo); }} style={{ ...botao, background: PURPLE, color: PANEL, border: "none" }}>
              {ini.vez ? "Próximo" : "Começar"} <SkipForward size={12} />
            </button>
            <button type="button" title="Limpar a ordem de turno" aria-label="Limpar a ordem de turno" onClick={() => { if (!ini.entradas.length || window.confirm("Limpar a ordem de turno?")) { if (aoLimpar) aoLimpar(); else aoSalvar(limparIniciativa(ini)); aoFechar(); } }} style={{ ...botao, color: EMBER }}><Trash2 size={12} /></button>
          </span>
        )}
      </div>
      {gm && aoTirarDerrotados && ini.entradas.some((e) => derrotados.has(e.tokenId)) && (
        <button type="button" onClick={aoTirarDerrotados} data-tirar-derrotados
          title="Tira da ordem de turno todos os tokens com PV 0"
          style={{ ...botao, color: EMBER, borderColor: EMBER, marginBottom: 6 }}>
          <XIcon size={12} /> Tirar derrotados ({ini.entradas.filter((e) => derrotados.has(e.tokenId)).length})
        </button>
      )}
      {ini.entradas.length === 0 && <p style={{ fontSize: 11.5, color: MUTED, margin: "0 0 6px", fontStyle: "italic" }}>{gm ? "Selecione um token e use o botão de espadas, ou adicione abaixo." : "Role ou digite a iniciativa da sua ficha abaixo."}</p>}
      {gm && d20 && ini.entradas.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: MUTED }}>Fichas rolam a iniciativa delas; os outros, 1d20 + bônus (campo +).</span>
          <button type="button" onClick={() => aoRolar()} title="Rola 1d20 + bônus para todos da ordem"
            style={{ ...botao, background: BRASS, color: PANEL, border: "none", marginLeft: "auto" }}><Dices size={12} /> Rolar d20</button>
        </div>
      )}
      {gm && !d20 && temFicha && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 6, flexWrap: "wrap" }}>
          <select value={atrib} onChange={(e) => setAtrib(e.target.value)} aria-label="Atributo da iniciativa" style={seletor}>
            {ATRIBUTOS_GERAIS_LIST.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
          </select>
          <span style={{ fontSize: 11, color: MUTED }}>+</span>
          <select value={prof} onChange={(e) => setProf(e.target.value)} aria-label="Proficiência da iniciativa" style={seletor}>
            {PROFICIENCIAS_LIST.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
          <button type="button" onClick={() => aoRolar(atrib, prof)} title="Rola a iniciativa das fichas (sucessos 6+, Veloz +1; empate por Destreza)"
            style={{ ...botao, background: BRASS, color: PANEL, border: "none" }}><Dices size={12} /> Rolar</button>
        </div>
      )}
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 3 }}>
        {ini.entradas.map((e) => {
          const vez = e.id === ini.vez;
          const caido = derrotados.has(e.tokenId);
          return (
            <li key={e.id} data-vez={vez ? "sim" : "nao"} data-derrotado={caido ? "sim" : undefined} title={caido ? "Derrotado (PV 0)" : undefined} style={{
              opacity: caido ? 0.6 : 1,
              display: "flex", alignItems: "center", gap: 6, padding: "3px 6px", borderRadius: 7,
              background: vez ? `${BRASS}33` : "transparent", border: `1px solid ${vez ? BRASS : "transparent"}`,
            }}>
              <Avatar autor={{ nome: e.nome, img: e.img }} tamanho={20} />
              <span style={{ flex: 1, fontSize: 12.5, fontWeight: vez ? 700 : 400, color: PARCHMENT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: caido ? "line-through" : "none" }}>{e.nome}</span>
              {gm && d20 && (
                <input type="number" value={e.bonus ?? 0} aria-label={`Bônus de iniciativa de ${e.nome}`} title="Bônus de iniciativa"
                  onChange={(ev) => aoSalvar({ ...ini, entradas: ini.entradas.map((x) => (x.id === e.id ? { ...x, bonus: Number(ev.target.value) || 0 } : x)) })}
                  style={{ width: 38, padding: "2px 3px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace" }} />
              )}
              {d20 ? null : gm ? (
                <button type="button" aria-pressed={!!e.veloz} aria-label={`Veloz: ${e.nome}`} title="Veloz (+1 na iniciativa)" onClick={() => aoSalvar(velozNaIniciativa(ini, e.id, !e.veloz))}
                  style={{ border: `1px solid ${e.veloz ? BRASS : LINE}`, background: e.veloz ? BRASS : "transparent", color: e.veloz ? PANEL : MUTED, borderRadius: 5, fontSize: 9.5, padding: "1px 4px", cursor: "pointer", fontFamily: "'Cinzel', serif" }}>Veloz</button>
              ) : e.veloz ? <span style={{ fontSize: 9.5, color: BRASS, fontFamily: "'Cinzel', serif" }}>Veloz</span> : null}
              {gm ? (
                <input type="number" value={e.valor} aria-label={`Iniciativa de ${e.nome}`} onChange={(ev) => aoSalvar(valorNaIniciativa(ini, e.id, ev.target.value))}
                  style={{ width: 46, padding: "2px 4px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }} />
              ) : (
                <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>{e.valor}</span>
              )}
              {gm && <button type="button" aria-label={`Tirar ${e.nome} da ordem`} onClick={() => aoSalvar(tirarDaIniciativa(ini, e.id))} style={{ border: "none", background: "transparent", color: MUTED, cursor: "pointer", padding: 0 }}><XIcon size={13} /></button>}
            </li>
          );
        })}
      </ol>
      {aoMinhaIniciativa && minhas.length > 0 && (
        <div data-minha-iniciativa style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6, paddingTop: 6, borderTop: `1px dashed ${LINE}` }}>
          <span style={{ fontSize: 11, color: MUTED }}>Sua iniciativa (rola a da ficha ou digite o valor):</span>
          {minhas.map((m) => {
            const v = digitado[m.id] ?? "";
            const enviar = () => { if (v === "" || !Number.isFinite(Number(v))) return; aoMinhaIniciativa(m.id, Number(v)); setDigitado((d) => ({ ...d, [m.id]: "" })); };
            return (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: PARCHMENT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.nome}</span>
                {m.podeRolar && (
                  <button type="button" onClick={() => aoMinhaIniciativa(m.id, null)} title={m.expressao ? `Rolar ${m.expressao}` : "Rolar iniciativa"} aria-label={`Rolar iniciativa de ${m.nome}`}
                    style={{ ...botao, background: BRASS, color: PANEL, border: "none" }}><Dices size={12} /> Rolar</button>
                )}
                <input type="number" value={v} placeholder="valor" aria-label={`Valor da iniciativa de ${m.nome}`} onChange={(ev) => setDigitado((d) => ({ ...d, [m.id]: ev.target.value }))}
                  onKeyDown={(ev) => { if (ev.key === "Enter") enviar(); }}
                  style={{ width: 52, padding: "2px 4px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }} />
                <button type="button" onClick={enviar} disabled={v === ""} aria-label={`Pôr ${m.nome} na ordem`} title="Pôr na ordem com esse valor" style={botao}><Plus size={12} /></button>
              </div>
            );
          })}
        </div>
      )}
      {gm && (
        <div style={{ display: "flex", gap: 4, marginTop: 6, flexWrap: "wrap" }}>
          {tokensLivres.length > 0 && (
            <select value="" aria-label="Adicionar token do plano" onChange={(ev) => { const o = tokensLivres.find((t) => t.id === ev.target.value); if (o) aoAdicionarToken(o); }}
              style={{ flex: "1 1 120px", minWidth: 0, padding: "3px 4px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11.5 }}>
              <option value="">+ token do plano…</option>
              {tokensLivres.map((t) => <option key={t.id} value={t.id}>{t.nome || "Token"}</option>)}
            </select>
          )}
          <form onSubmit={(ev) => { ev.preventDefault(); const n = nomeLivre.trim(); if (!n) return; aoSalvar(adicionarNaIniciativa(ini, { id: novoId("e"), nome: n.slice(0, 40), valor: 0 })); setNomeLivre(""); }}
            style={{ display: "flex", gap: 4, flex: "1 1 140px", minWidth: 0 }}>
            <input value={nomeLivre} onChange={(ev) => setNomeLivre(ev.target.value)} placeholder="+ nome livre" aria-label="Adicionar nome na ordem"
              style={{ flex: 1, minWidth: 0, padding: "3px 6px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11.5 }} />
            <button type="submit" style={botao} aria-label="Adicionar"><Plus size={12} /></button>
          </form>
        </div>
      )}
    </section>
  );
}

// Planos (09/11): abas acima do tabuleiro. O Mestre troca de plano, cria,
// renomeia, apaga e diz onde cada jogador está; o jogador só vê o nome do
// plano em que está (quando há mais de um).
function BarraDePlanos({ gm, cenas, cenaAtual, cenaJogadores, objetos, jogadores, aoVer, aoNova, aoMontarMansao, aoRenomear, aoExcluir, aoMoverJogador, aoLevarTodos, aoReordenar, aoDuplicar, aoOcultar, aoPuxarCamera }) {
  const [aberto, setAberto] = useState(false);
  const [arrastando, setArrastando] = useState(null);
  const [sobre, setSobre] = useState(null);
  const atual = cenas.find((c) => c.id === cenaAtual) || cenas[0];
  if (!gm) {
    if (cenas.length < 2) return null;
    return (
      <div aria-label="Plano atual" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: MUTED, padding: "0 4px" }}>
        <Layers size={13} /> Plano: <strong style={{ color: PARCHMENT }}>{atual?.nome}</strong>
      </div>
    );
  }
  const aqui = jogadoresNaCena(objetos, cenaAtual);
  const outras = cenas.filter((c) => !c.principal);
  const posicao = outras.findIndex((c) => c.id === cenaAtual);
  const aba = (ativa, c) => ({
    display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 8, whiteSpace: "nowrap",
    border: `1px ${c?.oculto ? "dashed" : "solid"} ${sobre === c?.id && arrastando && arrastando !== c?.id ? BRASS : ativa ? PURPLE : LINE}`,
    boxShadow: sobre === c?.id && arrastando && arrastando !== c?.id ? `inset 3px 0 0 ${BRASS}` : "none",
    opacity: arrastando === c?.id ? 0.5 : 1,
    background: ativa ? PURPLE : PANEL, color: ativa ? PANEL : PARCHMENT,
    fontFamily: "'Spectral', serif", fontSize: 12.5, cursor: "pointer",
  });
  const mini = { border: `1px solid ${LINE}`, background: PANEL, color: PARCHMENT, borderRadius: 8, padding: "5px 8px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12 };
  return (
    <div style={{ position: "relative" }}>
      <div role="tablist" aria-label="Planos da mesa" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", paddingBottom: 2 }}>
        {cenas.map((c) => {
          const n = jogadoresNaCena(objetos, c.id).length;
          return (
            <button key={c.id} type="button" role="tab" aria-selected={c.id === cenaAtual} onClick={() => aoVer(c.id)} onDoubleClick={() => aoRenomear(c)}
              draggable={!c.principal}
              onDragStart={(ev) => { setArrastando(c.id); try { ev.dataTransfer.setData("text/plain", c.id); ev.dataTransfer.effectAllowed = "move"; } catch (e) { /* ignora */ } }}
              onDragOver={(ev) => { if (arrastando && !c.principal) { ev.preventDefault(); setSobre(c.id); } }}
              onDragLeave={() => setSobre((x) => (x === c.id ? null : x))}
              onDrop={(ev) => { ev.preventDefault(); if (arrastando && !c.principal) aoReordenar(arrastando, c.id); setArrastando(null); setSobre(null); }}
              onDragEnd={() => { setArrastando(null); setSobre(null); }}
              title={`${c.nome}${c.id === cenaJogadores ? " — plano dos jogadores" : ""}${c.oculto ? " — oculto dos jogadores" : ""} (duplo clique renomeia${c.principal ? "" : ", arraste para reordenar"})`}
              style={aba(c.id === cenaAtual, c)}>
              {c.id === cenaJogadores && <Flag size={12} aria-label="plano dos jogadores" />}
              {c.oculto && <EyeOff size={12} aria-label="oculto" />}
              {c.nome}
              {n > 0 && <span style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 11, opacity: 0.85 }}><Users size={11} />{n}</span>}
            </button>
          );
        })}
        <button type="button" onClick={aoNova} title="Novo plano" aria-label="Novo plano" style={mini}><Plus size={14} /></button>
        {/* 16/12: o botão fica sempre visível pro GM; com os planos já
            montados ele refaz (ex.: trocar os mapas antigos pelas imagens). */}
        {gm && aoMontarMansao && (() => {
          const ja = cenas.some((c) => String(c.id).startsWith("mansao-"));
          const completa = CHAVES_MANSAO.every((k) => cenas.some((c) => c.id === k));
          const rotulo = !ja ? "Mansão" : completa ? "Refazer mansão" : "Atualizar mansão";
          return (
            <button type="button" onClick={aoMontarMansao} data-montar-mansao
              title={`${rotulo}: ${CHAVES_MANSAO.length} planos com mapas, paredes e portas`}
              style={{ ...mini, ...(ja && !completa ? { borderColor: "#c9a227", fontWeight: 700 } : {}) }}>
              <Castle size={14} /> {rotulo}
            </button>
          );
        })()}
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} title="Onde estão os jogadores" style={mini}>
          <Users size={14} /> Neste plano: {aqui.length}
        </button>
        <button type="button" onClick={aoPuxarCamera} title="Puxar a visão dos jogadores deste plano para onde você está olhando" aria-label="Puxar a visão dos jogadores" style={mini}><Focus size={14} /></button>
        {!atual?.principal && (
          <>
            <button type="button" disabled={posicao <= 0} onClick={() => aoReordenar(atual.id, outras[posicao - 1].id)} title="Mover aba para a esquerda" aria-label="Mover aba para a esquerda" style={{ ...mini, opacity: posicao <= 0 ? 0.4 : 1 }}><ChevronLeft size={14} /></button>
            <button type="button" disabled={posicao >= outras.length - 1} onClick={() => aoReordenar(atual.id, outras[posicao + 1].id)} title="Mover aba para a direita" aria-label="Mover aba para a direita" style={{ ...mini, opacity: posicao >= outras.length - 1 ? 0.4 : 1 }}><ChevronRight size={14} /></button>
            <button type="button" onClick={() => aoOcultar(atual)} title={atual.oculto ? "Liberar este plano para os jogadores" : "Esconder este plano dos jogadores"} aria-label={atual.oculto ? "Liberar este plano" : "Esconder este plano"} style={{ ...mini, color: atual.oculto ? BRASS : PARCHMENT }}>
              {atual.oculto ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </>
        )}
        <button type="button" onClick={() => aoDuplicar(atual)} title="Duplicar este plano" aria-label="Duplicar este plano" style={mini}><Copy size={14} /></button>
        <button type="button" onClick={() => aoRenomear(atual)} title="Renomear este plano" aria-label="Renomear este plano" style={mini}><PencilLine size={14} /></button>
        {!atual?.principal && (
          <button type="button" onClick={() => aoExcluir(atual)} title="Apagar este plano" aria-label="Apagar este plano" style={{ ...mini, color: EMBER }}><Trash2 size={14} /></button>
        )}
      </div>
      {aberto && (
        <div role="dialog" aria-label="Jogadores por plano" style={{ position: "absolute", right: 0, top: "100%", marginTop: 4, zIndex: 20, width: 300, maxWidth: "calc(100vw - 32px)", background: PANEL, border: `1px solid ${LINE}`, borderRadius: 10, boxShadow: "0 8px 24px #2B211633", padding: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 13 }}>Jogadores por plano</strong>
            <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED }}><XIcon size={14} /></button>
          </div>
          <button type="button" disabled={!!atual?.oculto} onClick={() => aoLevarTodos(cenaAtual)} style={{ ...mini, width: "100%", justifyContent: "center", background: PURPLE, color: PANEL, border: "none", marginBottom: 8, opacity: atual?.oculto ? 0.5 : 1 }}>
            <Flag size={13} /> Levar todos para “{atual?.nome}”
          </button>
          {atual?.oculto && <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 8px" }}>Plano oculto: libere (ícone do olho) para levar jogadores.</p>}
          {jogadores.length === 0 && <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Nenhum jogador entrou na mesa ainda.</p>}
          {jogadores.map((j) => (
            <label key={j.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12.5, padding: "3px 0" }}>
              <span>{j.nome}</span>
              <select aria-label={`Plano de ${j.nome}`} value={cenaDoJogador(objetos, j.nome)} onChange={(e) => aoMoverJogador(j, e.target.value)}
                style={{ border: `1px solid ${LINE}`, borderRadius: 6, background: "#FFF8E8", fontSize: 12, padding: "2px 4px", maxWidth: 160 }}>
                {cenas.map((c) => <option key={c.id} value={c.id} disabled={c.oculto}>{c.nome}{c.oculto ? " (oculto)" : ""}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MesaView({ gm, personagens, npcs, resolverImagem, supabase, onAbrirFicha, onAtualizarFicha, aoPassarTurno = null, aoFimDoCombate = null, iniciativaDe = null, Descritor = null, TextoComDescritores = null, PainelAtaque = null, sistema = SISTEMA_POINT, ResumoFicha = null, cartaoPublico = cartaoPublicoPoint, companheirosDe = null, DetalheDoToken = null, pedidoDeToken = null, aoAtenderPedido = null, pedidoDeArea = null, aoAtenderPedidoDeArea = null, aoAcaoDaMensagem = null }) {
  // 07/12: a mesma Mesa serve ao Point (3d10 por sucessos) e ao Dance of the
  // Dead (Skyfall, d20) — `sistema` (mesa.js) escolhe o banco, os dados, as
  // condições e se há descritores do Point.
  const d20 = sistema.dados === "d20";
  const CHAVE_AUTOR = `${sistema.prefixo}-autor`;
  const CHAVE_ROLAGEM_FICHA = `${sistema.prefixo}-rolagem-ficha`;
  const CHAVE_CENA = `${sistema.prefixo}-cena`;
  const CHAVE_JOGADOR = `${sistema.prefixo}-jogador`;
  const CONDICOES_DA_MESA = sistema.condicoes;
  const ui = useMemo(() => ({ Descritor: sistema.descritores ? Descritor : null, TextoComDescritores: sistema.descritores ? TextoComDescritores : null, semDescritores: !sistema.descritores }), [Descritor, TextoComDescritores, sistema.descritores]);
  const conexao = useMemo(() => criarConexaoMesa(supabase, sistema.espaco), [supabase, sistema.espaco]);
  // 07/12: pings (Alt + clique, ou a ferramenta de ping) — efêmeros.
  const [pings, setPings] = useState([]);
  // 22/12: efeitos animados que passam (explosão, projétil) — efêmeros.
  const [efeitosVoo, setEfeitosVoo] = useState([]);
  const receberEfeitoRef = useRef(null);
  // 09/12 (estilo Roll20): Ctrl + clique num token ou imagem mostra ela
  // grande para todos; cada um fecha a sua clicando fora.
  const [mostrando, setMostrando] = useState(null);
  const meusMostrarRef = useRef(new Set()); // ids que esta aba mostrou
  const [relogio, setRelogio] = useState(0);
  useEffect(() => {
    if (!pings.length) return undefined;
    const t = setInterval(() => { setRelogio((n) => n + 1); setPings((l) => pingsVivos(l)); }, 120);
    return () => clearInterval(t);
  }, [pings.length]);
  const [mensagens, setMensagens] = useState([]);
  const [objetos, setObjetos] = useState([]);
  const [status, setStatus] = useState(conexao.modo === "local" ? "LOCAL" : "CONECTANDO");
  const [erro, setErro] = useState(null);
  const [carregado, setCarregado] = useState(false);

  // ---- carga + tempo real
  useEffect(() => {
    let vivo = true;
    async function recarregar() {
      try {
        const s = await conexao.carregar();
        if (!vivo) return;
        setCarregado(true);
        setMensagens((atual) => s.mensagens.reduce(juntarMensagem, atual.filter((m) => s.mensagens.some((x) => x.id === m.id) || m._pendente)));
        setObjetos(s.objetos);
      } catch (e) {
        if (vivo) setErro("Não deu pra carregar a mesa. Confira a conexão.");
      }
    }
    recarregar();
    const parar = conexao.assinar({
      aoMensagem: (msg) => setMensagens((l) => juntarMensagem(l, msg)),
      aoApagarMensagem: (id) => setMensagens((l) => l.filter((m) => m.id !== id)),
      aoObjeto: (obj) => setObjetos((l) => juntarObjeto(l, obj)),
      aoApagarObjeto: (id) => setObjetos((l) => tirarObjeto(l, id)),
      aoStatus: (s) => setStatus(s),
      aoReconectar: () => recarregar(),
      aoPing: (p) => setPings((l) => (l.some((x) => x.id && x.id === p.id) ? l : [...pingsVivos(l), { ...p, t: Date.now() }])),
      aoEfeito: (p) => receberEfeitoRef.current?.(p),
      // (no modo local o canal devolve o que esta aba mesma enviou: não conta duas vezes)
      aoMostrar: (m) => { setMostrando(m); if (gmRef.current && !meusMostrarRef.current.has(m.id)) registrarRef.current?.(m); },
    });
    return () => { vivo = false; parar(); };
  }, [conexao]);

  async function tentar(promessa) {
    try { await promessa; setErro(null); } catch (e) { setErro("Falhou ao enviar pra mesa — tente de novo."); }
  }

  // ---- quem é você (jogador, sem login — 07/11)
  const [eu, setEu] = useState(() => { try { return localStorage.getItem(CHAVE_JOGADOR) || ""; } catch (e) { return ""; } });
  const [nomeDigitado, setNomeDigitado] = useState("");
  const jogadores = jogadoresDaMesa(objetos);
  // Se o Mestre excluiu este jogador (aba Jogadores), o nome salvo aqui
  // deixa de valer e a Mesa pergunta de novo quem é.
  const euValido = !!eu && (!carregado || jogadores.some((j) => j.id === idDoJogador(eu)));
  const minhas = gm || !euValido ? [] : fichasDoJogador(objetos, eu);
  function entrarComo(nome) {
    const limpo = String(nome || "").trim().slice(0, 40);
    const id = idDoJogador(limpo);
    if (!id) return;
    setEu(limpo);
    try { localStorage.setItem(CHAVE_JOGADOR, limpo); } catch (e) { /* ignora */ }
    if (!objetos.some((o) => o.id === id)) salvar({ id, tipo: "jogador", ordem: -5000, nome: limpo, fichas: [] });
  }

  // ---- planos (09/11): abas da Mesa. O Mestre olha qualquer plano; cada
  // jogador vê só o plano em que o Mestre o colocou.
  const cenas = cenasDaMesa(objetos);
  const [cenaVista, setCenaVista] = useState(() => { try { return localStorage.getItem(CHAVE_CENA) || CENA_PRINCIPAL; } catch (e) { return CENA_PRINCIPAL; } });
  const cenaAtual = gm
    ? (cenas.some((c) => c.id === cenaVista) ? cenaVista : CENA_PRINCIPAL)
    : cenaDoJogador(objetos, euValido ? eu : "");
  const objetosCena = useMemo(() => objetosDaCena(objetos, cenaAtual), [objetos, cenaAtual]);
  function verCena(id) {
    setCenaVista(id);
    try { localStorage.setItem(CHAVE_CENA, id); } catch (e) { /* ignora */ }
  }
  function novaCena() {
    const nome = (window.prompt("Nome do novo plano:", `Plano ${cenas.length + 1}`) || "").trim().slice(0, 40);
    if (!nome) return;
    const chave = novoId("c");
    salvar({ id: idDaCena(chave), tipo: "cena", nome, ordem: Math.max(0, ...cenas.map((c) => c.ordem ?? 0)) + 1 });
    verCena(chave);
  }
  // 15/12 (Pedro): monta os planos da mansão (pátio, arredores e andares)
  // 16/12: agora 12, com as imagens do Pedro de fundo.
  // com mapa, paredes e portas. Ids fixos: montar de novo refaz o desenho.
  function montarMansao() {
    if (!gm) return;
    const ja = objetos.some((o) => typeof o.id === "string" && o.id.startsWith(`cena:${PREFIXO_MANSAO}`));
    const pergunta = ja
      ? "Os planos da mansão já existem. Refazer mapas, paredes e portas com as imagens novas? (Tokens e desenhos ficam; portas voltam a ficar fechadas.)"
      : "Criar os 12 planos da mansão (pátio, labirinto, jardim, floresta, térreo, 3 andares, telhado, 2 subsolos e câmaras de pedra) com mapas, paredes e portas?";
    if (!window.confirm(pergunta)) return;
    const maior = Math.max(0, ...cenas.map((c) => c.ordem ?? 0));
    const novos = objetosDaMansao({ g: 70, ordemInicial: maior + 1 }).map((o) => {
      const salvo = o.tipo === "cena" ? objetos.find((x) => x.id === o.id) : null;
      return salvo ? { ...o, ordem: salvo.ordem, oculto: salvo.oculto } : o;
    });
    const ids = new Set(novos.map((o) => o.id));
    const velhos = objetos.filter((o) => o.tipo === TIPO_PAREDE && typeof o.id === "string" && o.id.startsWith(PREFIXO_MANSAO) && !ids.has(o.id));
    velhos.forEach((o) => apagar(o.id));
    setObjetos((l) => novos.reduce((acc, o) => juntarObjeto(acc, o), l));
    tentar(conexao.salvarObjetos ? conexao.salvarObjetos(novos) : Promise.all(novos.map((o) => conexao.salvarObjeto(o))));
    verCena(novos[0].id.slice(5));
  }
  function renomearCena(c) {
    const nome = (window.prompt("Novo nome do plano:", c.nome) || "").trim().slice(0, 40);
    if (!nome || nome === c.nome) return;
    const salvo = objetos.find((o) => o.id === idDaCena(c.id));
    salvar({ ...(salvo || { id: idDaCena(c.id), tipo: "cena", ordem: c.principal ? -1 : c.ordem }), nome });
  }
  function excluirCena(c) {
    if (c.principal) return;
    if (!window.confirm(`Apagar o plano "${c.nome}" com tudo o que está nele (mapa, tokens, desenhos, névoa)? Quem estiver lá volta pro principal.`)) return;
    const r = apagarCena(objetos, c.id);
    r.salvar.forEach(salvar);
    r.apagar.forEach(apagar);
    verCena(CENA_PRINCIPAL);
  }
  function moverJogador(j, cena) { salvar(moverJogadorDeCena(objetos, j, cena)); }
  function levarTodos(cena) { levarTodosParaCena(objetos, cena).forEach(salvar); }
  // 09/11: reordenar, duplicar, esconder e puxar a câmera dos jogadores.
  function reordenarCena(de, para) { reordenarCenas(objetos, de, para).forEach(salvar); }
  function duplicarPlano(c) {
    const r = duplicarCena(objetos, c.id);
    if (!r.chave) return;
    r.salvar.forEach(salvar);
    verCena(r.chave);
  }
  function alternarOculto(c) {
    if (c.principal) return;
    const salvo = objetos.find((o) => o.id === idDaCena(c.id)) || { id: idDaCena(c.id), tipo: "cena", nome: c.nome, ordem: c.ordem };
    if (!c.oculto) {
      const la = jogadoresNaCena(objetos, c.id);
      if (la.length && !window.confirm(`Esconder "${c.nome}"? ${la.map((j) => j.nome).join(", ")} ${la.length > 1 ? "voltam" : "volta"} pro plano dos jogadores até você liberar.`)) return;
    }
    salvar({ ...salvo, oculto: !c.oculto });
  }
  function puxarCamera() {
    salvar({ id: idDaCamera(cenaAtual), tipo: "camera", ordem: -9997, centro: centroDaTela(), zoom: cam.zoom, t: Date.now() });
  }
  const cenaJogadores = cenaDoJogador(objetos.filter((o) => o.tipo !== "jogador"), "");

  // ---- identidades ("falar como")
  // 17/12: nomes temporários do Mestre (só neste navegador).
  const [nomesTemp, setNomesTemp] = useState(() => lerNomesTemporarios());
  const gravarNomesTemp = (l) => { setNomesTemp(l); try { localStorage.setItem(CHAVE_NOMES_TEMPORARIOS, JSON.stringify(l)); } catch (e) { /* ignora */ } };
  const { dados: biblioteca, mudar: mudarBiblioteca } = useBiblioteca();
  // 29/12 (Pedro): NPCs da biblioteca também falam (só o Mestre) e quem
  // tem token neste plano vem primeiro (grupo "Na mesa").
  // Lista de "pôr token" usa só fichas e NPCs do mundo, sem reordenar.
  const identidadesDoMundo = useMemo(
    () => identidadesDaMesa({ personagens, npcs, gm, resolverImagem, minhas, eu: euValido ? eu : "" }),
    [personagens, npcs, gm, resolverImagem, minhas.join(","), euValido, eu], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const identidades = useMemo(() => {
    let base = identidadesDoMundo;
    if (gm) base = [...base, ...identidadesDaBiblioteca({ npcs: biblioteca?.npcs, modelos: modelosDeToken(objetos), resolverImagem, jaTem: base })];
    // 29/12 (Pedro): tokens de NPC atribuídos ao jogador também falam.
    else if (euValido) base = [...base, ...identidadesDosNpcsDoJogador(objetos, eu, resolverImagem)];
    if (gm && nomesTemp.length) {
      const temp = nomesTemp.map(identidadeTemporaria).filter(Boolean);
      base = [base[0], ...temp, ...base.slice(1)];
    }
    return comTokensNaFrente(base, objetosCena);
  }, [identidadesDoMundo, gm, resolverImagem, nomesTemp, biblioteca, objetos, objetosCena, euValido, eu]); // eslint-disable-line react-hooks/exhaustive-deps
  const [autorId, setAutorId] = useState(() => { try { return localStorage.getItem(CHAVE_AUTOR) || ""; } catch (e) { return ""; } });
  // Jogador nunca cai em "Mestre" (08/11): sem identidade nenhuma, fala
  // como "Jogador".
  const autor = identidades.find((i) => i.id === autorId) || identidades[0]
    || (gm ? AUTOR_MESTRE : { id: "jogador", nome: "Jogador", img: null, tipo: "jogador" });
  function escolherAutor(id) {
    setAutorId(id);
    try { localStorage.setItem(CHAVE_AUTOR, id); } catch (e) { /* ignora */ }
  }
  function criarNomeTemporario() {
    const nome = window.prompt("Nome temporário para falar no chat (ex.: Guarda, Taverneiro):");
    const i = identidadeTemporaria(nome);
    if (!i) return;
    if (!nomesTemp.some((n) => identidadeTemporaria(n)?.id === i.id)) gravarNomesTemp([...nomesTemp, i.nome]);
    escolherAutor(i.id);
  }
  function tirarNomeTemporario(id) {
    gravarNomesTemp(nomesTemp.filter((n) => identidadeTemporaria(n)?.id !== id));
    escolherAutor(AUTOR_MESTRE.id);
  }

  // ---- chat
  const [texto, setTexto] = useState("");
  const [qtdDados, setQtdDados] = useState(3);
  const [alvo, setAlvo] = useState(ALVO_PADRAO);
  const listaRef = useRef(null);
  useEffect(() => {
    const el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensagens.length]);

  // Sussurro (08/11): "Para:" (Todos, Mestre/"Só eu", cada jogador) ou o
  // comando "/w Nome mensagem". Jogador sem nome válido não sussurra.
  const [paraId, setParaId] = useState("");
  const destinos = destinosDeSussurro(jogadores, { gm, eu: euValido ? eu : "" });
  const paraAtual = destinos.some((d) => d.id === paraId) ? paraId : "";
  const opcoesMsg = (para) => ({ gm, para: para || null, jogador: gm ? null : (euValido ? eu : null) });
  // 09/12: cor do dado deste navegador (bandeja de dados, ao lado da música).
  const [corDado, setCorDado] = useState(() => lerCorDoDado());
  function publicar(msg0) {
    const msg = msg0 && msg0.rolagem && typeof msg0.rolagem === "object" && corDado && !msg0.rolagem.cor ? { ...msg0, rolagem: { ...msg0.rolagem, cor: corDado } } : msg0;
    if (!msg) return;
    setMensagens((l) => juntarMensagem(l, msg));
    tentar(conexao.enviarMensagem(msg));
  }
  // 02/12: resultado do quadro de ataque da mini ficha vai pro chat, falando
  // como a ficha (dados do ataque no cartão; o resumo no rótulo).
  function publicarAtaque(ficha, r, rotulo) {
    const autorFicha = { id: `ficha:${ficha.id}`, nome: ficha.name, img: ficha.imageUrl ? resolverImagem(ficha.imageUrl) : null, tipo: "ficha" };
    const ra = r.rolagemAtaque || {};
    const faces = ra.dice || [];
    publicar(mensagemDeRolagem(autorFicha, { faces, alvo: (r.limiar ?? 5) + 1, sucessos: ra.successes ?? 0, criticos: faces.filter((d) => d === 10).length }, { rotulo, ...opcoesMsg("") }));
  }
  // 16/12: imagem/GIF no chat — sobe o arquivo e manda o link como fala
  // (TextoDaMensagem mostra a imagem). Vale pro botão, colar e arrastar.
  const arquivoChatRef = useRef(null);
  const [enviandoChat, setEnviandoChat] = useState(false);
  async function enviarImagemNoChat(arquivo) {
    if (!arquivo || !/^image\//.test(arquivo.type || "")) return;
    if (!gm && !euValido) return;
    setEnviandoChat(true);
    try {
      const { url } = await uploadImagemChat(arquivo);
      const legenda = texto.trim() && !texto.trim().startsWith("/") ? texto.trim() : "";
      publicar(mensagemDeFala(autor, legenda ? `${legenda}\n${url}` : url, opcoesMsg(paraAtual)));
      if (legenda) setTexto("");
    } catch (e) {
      setErro(e?.message && /GIF|imagem/.test(e.message) ? e.message : "Não deu pra enviar a imagem.");
    } finally {
      setEnviandoChat(false);
    }
  }
  // 17/12: apaga uma mensagem (e a imagem que subiu com ela, se for do chat).
  function apagarMensagemDoChat(m) {
    if (!window.confirm("Apagar esta mensagem do chat para todos?")) return;
    setMensagens((l) => l.filter((x) => x.id !== m.id));
    tentar(conexao.apagarMensagem(m.id));
    for (const p of pedacosComImagens(m.texto)) {
      if (p.imagem && /\/mesa\/chat-/.test(p.imagem)) removerImagemMesa(p.imagem).catch(() => {});
    }
  }
  function enviarTexto() {
    let t = texto.trim();
    if (!t) return;
    let para = paraAtual;
    if (/^\/(?:w|s|sussurro)\s/i.test(t)) {
      const sus = parseSussurro(t, jogadores);
      if (!sus || !sus.texto) { setErro("Sussurro: use /w Nome mensagem (nome de um jogador da lista, ou mestre)."); return; }
      if (!gm && sus.para !== "mestre" && !euValido) return;
      para = sus.para;
      t = sus.texto;
    }
    // 07/12: comandos estilo Roll20 — /r 2d20kh1+3, /gr (só o Mestre vê),
    // /em, /ooc, /desc — e [[expressão]] no meio do texto.
    const chat = parseComandoChat(t);
    if (chat?.tipo === "soma") {
      publicar(mensagemDeRolagem(autor, rolarExpressao(chat.expressao), { rotulo: chat.rotulo, ...opcoesMsg(chat.secreta ? "mestre" : para) }));
      setTexto("");
      return;
    }
    const cmd = !chat && !d20 ? parseComandoRolagem(t) : null;
    if (cmd) publicar(mensagemDeRolagem(autor, rolarComModificadores(cmd.dados, cmd.alvo, modificadoresDoTexto(cmd.rotulo)), { rotulo: cmd.rotulo, ...opcoesMsg(para) }));
    else if (!chat && /^\/(?:r|roll|rolar|gr)\b/i.test(t)) { setErro(d20 ? "Rolagem: use /r 1d20+5 (ou 2d20kh1, 4d6dl1, 1d6!)." : "Rolagem: use /r 5 (5d10) ou /r 2d6+1."); return; }
    else {
      const inl = rolagensNoTexto(chat ? chat.texto : t);
      publicar(mensagemDeFala(autor, inl.texto, { ...opcoesMsg(para), tipo: chat ? chat.tipo : "fala", rolagem: inl.inline.length ? { inline: inl.inline } : null }));
    }
    setTexto("");
  }
  // Rolar da ficha (08/11): quando quem fala é uma ficha, escolhe Atributo
  // + Proficiência dela (com os bônus) e rola no chat com o rótulo.
  const fichaQueFala = autor?.tipo === "ficha" ? (personagens || []).find((p) => `ficha:${p.id}` === autor.id) : null;
  const fichaEfetiva = useMemo(() => (fichaQueFala ? comGrausEfetivos(fichaQueFala).character : null), [fichaQueFala]);
  // Lembrar por ficha (09/11): cada ficha volta com a última combinação.
  const [escolhasFicha, setEscolhasFicha] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CHAVE_ROLAGEM_FICHA) || "{}") || {}; } catch (e) { return {}; }
  });
  const escolhaAtual = escolhaDaFicha(escolhasFicha, fichaQueFala?.id, {
    atributos: ATRIBUTOS_GERAIS_LIST.map((a) => a.key),
    proficiencias: PROFICIENCIAS_LIST.map((p) => p.key),
  });
  const atribFicha = escolhaAtual.atributo;
  const profFicha = escolhaAtual.proficiencia;
  const extraFicha = escolhaAtual.extra;
  function mudarEscolhaFicha(parcial) {
    if (!fichaQueFala) return;
    setEscolhasFicha((m) => {
      const novo = guardarEscolhaDaFicha(m, fichaQueFala.id, { ...escolhaDaFicha(m, fichaQueFala.id), ...parcial });
      try { localStorage.setItem(CHAVE_ROLAGEM_FICHA, JSON.stringify(novo)); } catch (e) { /* ignora */ }
      return novo;
    });
  }
  const setAtribFicha = (v) => mudarEscolhaFicha({ atributo: v });
  const setProfFicha = (v) => mudarEscolhaFicha({ proficiencia: v });
  const setExtraFicha = (v) => mudarEscolhaFicha({ extra: v });
  const contaFicha = fichaEfetiva ? dadosDaFicha(fichaEfetiva, atribFicha, profFicha, extraFicha) : null;
  const rotuloDaConta = (a, p, extra) => `${ATRIBUTOS_GERAIS_LIST.find((x) => x.key === a)?.label} + ${PROFICIENCIAS_LIST.find((x) => x.key === p)?.label}${extra ? ` + ${extra} extra` : ""}`;
  // 15/12 (Pedro): descritores escritos na caixa de mensagem ([Sortudo],
  // [Lento 1]...) modificam a rolagem de d10 e vão no rótulo; a caixa limpa.
  const modsDoTexto = d20 ? [] : modificadoresDoTexto(texto);
  const comMods = (rotulo) => [rotulo, modsDoTexto.length ? texto.trim() : ""].filter(Boolean).join(" · ");
  const rolarComTexto = (dados, rotulo) => {
    publicar(mensagemDeRolagem(autor, rolarComModificadores(dados, alvo, modsDoTexto), { rotulo: comMods(rotulo), ...opcoesMsg(paraAtual) }));
    if (modsDoTexto.length) setTexto("");
  };
  function rolarDaFicha() {
    if (!contaFicha) return;
    rolarComTexto(contaFicha.total, rotuloDaConta(atribFicha, profFicha, extraFicha));
  }
  // Macros por ficha (09/11): combinações salvas (compartilhadas entre
  // aparelhos) que rolam com um clique.
  const macrosObj = fichaQueFala ? macrosDaFicha(objetos, fichaQueFala.id) : null;
  const podeMacros = fichaQueFala ? podeEditarMacros(fichaQueFala.id, { gm, minhas }) : false;
  function rolarMacro(mac) {
    if (!fichaEfetiva) return;
    const conta = dadosDaFicha(fichaEfetiva, mac.atributo, mac.proficiencia, mac.extra);
    rolarComTexto(conta.total, `${mac.nome} (${rotuloDaConta(mac.atributo, mac.proficiencia, mac.extra)})`);
  }
  function salvarMacro() {
    if (!macrosObj || !podeMacros) return;
    const nome = window.prompt("Nome da macro:", rotuloDaConta(atribFicha, profFicha, extraFicha));
    if (!nome || !nome.trim()) return;
    salvar(adicionarMacro(macrosObj, { id: novoId("mc"), nome, atributo: atribFicha, proficiencia: profFicha, extra: extraFicha }));
  }
  function apagarMacro(mac) {
    if (!macrosObj || !podeMacros) return;
    if (window.confirm(`Apagar a macro "${mac.nome}"?`)) salvar(tirarMacro(macrosObj, mac.id));
  }
  function rolar() {
    rolarComTexto(qtdDados, "");
  }
  function responderA(m) {
    if (gm) setParaId(m.autor?.jogador ? idDoJogador(m.autor.jogador) : "");
    else setParaId(m.autor?.jogador && idDoJogador(m.autor.jogador) !== idDoJogador(eu) ? idDoJogador(m.autor.jogador) : "mestre");
  }
  const mensagensVisiveis = mensagens.filter((m) => mensagemVisivel(m, { gm, eu: euValido ? eu : "" }));

  // ---- tabuleiro: câmera
  const areaRef = useRef(null);
  const [tamanho, setTamanho] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState({ x: 0, y: 0, zoom: 0.5 });
  useEffect(() => {
    const el = areaRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([e]) => setTamanho({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  function paraMundo(ev) {
    const r = areaRef.current.getBoundingClientRect();
    return [cam.x + (ev.clientX - r.left) / cam.zoom, cam.y + (ev.clientY - r.top) / cam.zoom];
  }
  function zoomEm(fator, centro) {
    setCam((c) => {
      const zoom = Math.min(3, Math.max(0.05, c.zoom * fator));
      const [cx, cy] = centro || [c.x + tamanho.w / 2 / c.zoom, c.y + tamanho.h / 2 / c.zoom];
      return { zoom, x: cx - (cx - c.x) * (c.zoom / zoom), y: cy - (cy - c.y) * (c.zoom / zoom) };
    });
  }
  function enquadrar() {
    const zoom = Math.min(3, Math.max(0.05, Math.min(tamanho.w / config.largura, tamanho.h / config.altura)));
    setCam({ zoom, x: -(tamanho.w / zoom - config.largura) / 2, y: -(tamanho.h / zoom - config.altura) / 2 });
  }
  const enquadrouRef = useRef(false);
  useEffect(() => {
    if (!enquadrouRef.current && tamanho.w > 100) { enquadrouRef.current = true; enquadrar(); }
  }, [tamanho.w]); // eslint-disable-line react-hooks/exhaustive-deps
  // 09/11: quando o Mestre puxa a visão, a tela do jogador vai pro mesmo
  // centro e zoom (uma vez por puxada; depois o jogador mexe à vontade).
  const cameraMestre = cameraDaCena(objetos, cenaAtual);
  const camAplicadaRef = useRef(null);
  const abertaEmRef = useRef(Date.now());
  // 08/12: a Mesa ocupa a tela até embaixo — mede onde ela começa (o
  // cabeçalho do Point e o do DoD têm alturas diferentes) e desconta só as
  // margens de baixo dos blocos em volta, pra não sobrar espaço nem rolar.
  const layoutRef = useRef(null);
  // 08/12: a barra de ferramentas da esquerda encolhe os botões (46 → 30 px)
  // até caber na altura da Mesa, sem rolar; se nem assim couber, vira duas
  // colunas (38 → 26 px). A largura dela vai pra --mesa-barra-larg, que a
  // paleta do lápis usa pra ficar ao lado.
  const barraEsqRef = useRef(null);
  function ajustarBarraEsq() {
    const el = barraEsqRef.current;
    if (!el) return;
    const cabe = () => el.scrollHeight <= el.clientHeight + 1;
    const por = (v) => { el.style.setProperty("--mesa-botao", `${v}px`); el.style.setProperty("--mesa-icone", `${Math.round(v * 0.48)}px`); };
    el.removeAttribute("data-duas");
    let t = 46;
    por(t);
    while (!cabe() && t > 30) { t -= 2; por(t); }
    if (!cabe()) {
      el.setAttribute("data-duas", "sim");
      t = 38; por(t);
      while (!cabe() && t > 26) { t -= 2; por(t); }
    }
    el.parentElement?.style.setProperty("--mesa-barra-larg", `${el.offsetWidth}px`);
  }
  const [alturaMesa, setAlturaMesa] = useState(null);
  useEffect(() => { ajustarBarraEsq(); }, [gm, tamanho.h, tamanho.w, alturaMesa]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    function medir() {
      const el = layoutRef.current;
      if (!el) return;
      let abaixo = 0;
      for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
        const cs = getComputedStyle(p);
        abaixo += (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0) + (parseFloat(cs.marginBottom) || 0);
      }
      const topo = el.getBoundingClientRect().top + window.scrollY;
      setAlturaMesa(Math.max(420, Math.floor(window.innerHeight - topo - abaixo - 2)));
    }
    medir();
    const raf = requestAnimationFrame(medir);
    window.addEventListener("resize", medir);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", medir); };
  }, []);
  // 08/12: rolagens novas também aparecem animadas por cima da Mesa (até 3
  // de uma vez; cada uma some em ~3 s).
  const [dadosNaTela, setDadosNaTela] = useState([]);
  const dadosVistosRef = useRef(new Set());
  const ultimaMsgId = mensagensVisiveis.length ? mensagensVisiveis[mensagensVisiveis.length - 1].id : "";
  useEffect(() => {
    const vistos = dadosVistosRef.current;
    const novos = mensagensVisiveis.filter((m) => m.rolagem && !m.rolagem.acao && !vistos.has(m.id));
    novos.forEach((m) => vistos.add(m.id));
    if (semMovimento()) return undefined;
    const animar = novos.filter((m) => deveAnimarRolagem(m, { abertaEm: abertaEmRef.current }));
    if (!animar.length) return undefined;
    setDadosNaTela((l) => [...l, ...animar].slice(-3));
    const ids = new Set(animar.map((m) => m.id));
    // Sem limpar na volta do efeito: outra rolagem chegando não pode
    // cancelar o sumiço desta.
    setTimeout(() => setDadosNaTela((l) => l.filter((m) => !ids.has(m.id))), 3300);
    return undefined;
  }, [mensagensVisiveis.length, ultimaMsgId]); // eslint-disable-line react-hooks/exhaustive-deps
  const montadaEmRef = useRef(Date.now());
  const [avisoCamera, setAvisoCamera] = useState(false);
  // 15/12: aviso curto quando uma parede barra o token do jogador.
  const [avisoParede, setAvisoParede] = useState(false);
  const avisoParedeRef = useRef(null);
  function barradoPelaParede() {
    setAvisoParede(true);
    clearTimeout(avisoParedeRef.current);
    avisoParedeRef.current = setTimeout(() => setAvisoParede(false), 1800);
  }
  useEffect(() => {
    if (gm || !cameraMestre || tamanho.w < 100) return undefined;
    const chave = `${cenaAtual}:${cameraMestre.t}`;
    if (camAplicadaRef.current === chave) return undefined;
    camAplicadaRef.current = chave;
    const c = camParaTela(cameraMestre, tamanho);
    if (c) setCam(c);
    if (!(cameraMestre.t > montadaEmRef.current)) return undefined;
    setAvisoCamera(true);
    const t = setTimeout(() => setAvisoCamera(false), 2500);
    return () => clearTimeout(t);
  }, [gm, cenaAtual, cameraMestre?.t, tamanho.w, tamanho.h]); // eslint-disable-line react-hooks/exhaustive-deps
  const rodaNoTokenRef = useRef(() => false);
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    function roda(ev) {
      // 02/12: a rodinha em cima da barra de ferramentas rola a barra.
      if (ev.target?.closest?.(".mesa-barra-ferramentas")) return;
      ev.preventDefault();
      if (rodaNoTokenRef.current(ev)) return; // 08/12: girar token
      const r = el.getBoundingClientRect();
      setCam((c) => {
        const zoom = Math.min(3, Math.max(0.05, c.zoom * (ev.deltaY < 0 ? 1.12 : 1 / 1.12)));
        const cx = c.x + (ev.clientX - r.left) / c.zoom;
        const cy = c.y + (ev.clientY - r.top) / c.zoom;
        return { zoom, x: cx - (ev.clientX - r.left) / zoom, y: cy - (ev.clientY - r.top) / zoom };
      });
    }
    el.addEventListener("wheel", roda, { passive: false });
    return () => el.removeEventListener("wheel", roda);
  }, []);
  // 08/12: pinça no celular/tablet. Dois dedos aproximam/afastam (e
  // arrastam) a câmera em volta do ponto entre os dedos. Escuta na fase de
  // captura para pegar o segundo dedo mesmo em cima de um token, e não deixa
  // esses toques chegarem às ferramentas (React) enquanto a pinça durar.
  const camRef = useRef(cam);
  camRef.current = cam;
  const cancelarGestoRef = useRef(() => {});
  cancelarGestoRef.current = () => {
    const g = gestoRef.current;
    gestoRef.current = null;
    if (!g) return;
    const original = g.original;
    if (original && (g.tipo === "arrastar" || g.tipo === "redimensionar" || g.tipo === "moverArea")) {
      setObjetos((l) => l.map((o) => (o.id === original.id ? original : o)));
    }
    setTracoAtual(null); setAreaAtual(null); setRegua(null); setAreaApagar(null); setRetanguloAtual(null);
  };
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    const toques = new Map();
    let pinca = null; // { d0, m0, cam0 }
    let bloqueando = false; // até todos os dedos saírem depois de uma pinça
    const dois = () => [...toques.values()].slice(0, 2);
    const distancia = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const meio = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    function inicio(ev) {
      if (ev.pointerType !== "touch") return;
      toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (toques.size >= 2) {
        ev.stopPropagation();
        if (!pinca) {
          cancelarGestoRef.current();
          bloqueando = true;
          const ds = dois();
          pinca = { d0: distancia(ds), m0: meio(ds), cam0: camRef.current };
        }
      } else if (bloqueando) ev.stopPropagation();
    }
    function mover(ev) {
      if (ev.pointerType !== "touch" || !toques.has(ev.pointerId)) return;
      toques.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (!bloqueando) return;
      ev.stopPropagation();
      if (!pinca || toques.size < 2) return;
      const c0 = pinca.cam0;
      const ds = dois();
      const r = el.getBoundingClientRect();
      const zoom = Math.min(3, Math.max(0.05, c0.zoom * (distancia(ds) / pinca.d0)));
      const m = meio(ds);
      const wx = c0.x + (pinca.m0.x - r.left) / c0.zoom;
      const wy = c0.y + (pinca.m0.y - r.top) / c0.zoom;
      setCam({ zoom, x: wx - (m.x - r.left) / zoom, y: wy - (m.y - r.top) / zoom });
    }
    function fim(ev) {
      if (ev.pointerType !== "touch") return;
      toques.delete(ev.pointerId);
      if (bloqueando) ev.stopPropagation();
      if (toques.size < 2) pinca = null;
      if (toques.size === 0) bloqueando = false;
    }
    const op = { capture: true };
    el.addEventListener("pointerdown", inicio, op);
    el.addEventListener("pointermove", mover, op);
    el.addEventListener("pointerup", fim, op);
    el.addEventListener("pointercancel", fim, op);
    return () => {
      el.removeEventListener("pointerdown", inicio, op);
      el.removeEventListener("pointermove", mover, op);
      el.removeEventListener("pointerup", fim, op);
      el.removeEventListener("pointercancel", fim, op);
    };
  }, []);

  // ---- tabuleiro: ferramentas
  const config = configDaMesa(objetosCena);
  const [ferramenta, setFerramenta] = useState("mover");
  const [cor, setCor] = useState(CORES_DESENHO[1]);
  const [largura, setLargura] = useState(5);
  const [selecionadoId, setSelecionadoId] = useState(null);
  // 16/12: Ctrl + arrastar no fundo seleciona vários tokens; arrastar um
  // deles leva o grupo todo.
  const [grupoIds, setGrupoIds] = useState([]);
  const [caixaSel, setCaixaSel] = useState(null);
  const [tracoAtual, setTracoAtual] = useState(null);
  // Névoa (07/11): retângulo sendo arrastado com a ferramenta "nevoa"
  // (cobrir) ou "revelar" (abrir buraco) — só o Mestre.
  const [retanguloAtual, setRetanguloAtual] = useState(null);
  // 07/11: forma da névoa (retângulo, círculo ou polígono clicado ponto a
  // ponto), ímã na grade e o polígono em construção.
  const [formaNevoa, setFormaNevoa] = useState("retangulo");
  const [imaNevoa, setImaNevoa] = useState(true);
  const [poligonoAtual, setPoligonoAtual] = useState(null); // { modo, pontos }
  const [cursorMundo, setCursorMundo] = useState(null);
  // 15/12: paredes e portas (ver paredes.js). modoParede: parede | porta | apagar.
  const [modoParede, setModoParede] = useState("parede");
  const [paredeAtual, setParedeAtual] = useState(null); // [[x,y], ...]
  // 09/11: régua — arraste mostra a distância (só na sua tela).
  const [regua, setRegua] = useState(null); // { inicio, fim, tokenId?, pronta? }
  const [areaSelId, setAreaSelId] = useState(null);
  const [previaId, setPreviaId] = useState(null); // 08/12: token com o mouse em cima // 08/12: área selecionada (Delete apaga)
  const pontoDaRegua = (ev) => (config.grade ? centroDoQuadrado(paraMundo(ev), config.tamanhoGrade) : paraMundo(ev));
  // 07/11: borracha por área — retângulo arrastado com a borracha.
  const [areaApagar, setAreaApagar] = useState(null); // { inicio, fim }
  const gestoRef = useRef(null);
  const imagens = objetosCena.filter((o) => o.tipo === "imagem");
  // Camadas (07/11): Mapa, Jogadores ("token") e Mestre ("gm", só o Mestre
  // vê). O Mestre mexe só nas imagens da camada ativa, como no Roll20 —
  // assim não arrasta o mapa sem querer ao mover um token.
  const [camadaAtiva, setCamadaAtiva] = useState("token");
  const mapas = imagensDaCamada(objetosCena, "mapa", gm);
  const tokens = imagensDaCamada(objetosCena, "token", gm);
  const imagensMestre = imagensDaCamada(objetosCena, "gm", gm);
  const tracos = objetosCena.filter((o) => o.tipo === "traco");
  const marcadoresDescritor = objetosCena.filter((o) => o.tipo === "descritor" && DESCRITORES_POR_ID[o.descritorId]);
  const textosDoPlano = objetosCena.filter((o) => o.tipo === "texto");
  const areasDoPlano = objetosCena.filter((o) => o.tipo === "area");
  const nevoas = camadasDeNevoa(objetosCena);
  const paredes = paredesDaCena(objetosCena);
  const segsParede = segmentosQueBloqueiam(paredes);
  // 15/12 (Pedro): visão dinâmica. Em plano com paredes, o jogador só vê o
  // que os tokens dele enxergam (paredes e portas fechadas cortam a visão).
  // Sem token no plano, não vê nada. O Mestre vê tudo; com um token de
  // jogador selecionado, vê o contorno do que ele enxerga.
  const olhosDoJogador = !gm && paredes.length > 0
    ? imagens.filter((o) => camadaDaImagem(o) === "token" && podeMoverImagem(o, { gm: false, camadaAtiva: "token", eu, minhas }))
    : [];
  const chaveVisao = `${olhosDoJogador.map((o) => `${o.id}:${o.x},${o.y},${o.w},${o.h}`).join("|")}#${segsParede.map((g) => g.join(",")).join(";")}#${config.largura}x${config.altura}`;
  const poligonosVisao = useMemo(
    () => olhosDoJogador.map((o) => ({ id: o.id, pontos: poligonoDeVisao(centroDoToken(o), segsParede, config) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chaveVisao],
  );
  // 15/12 (Pedro): memória do explorado. O que o jogador já viu fica no
  // mapa em tom escuro, sem tokens. Um objeto por jogador e plano, com os
  // quadrados vistos em bits (gravado pelo próprio jogador).
  const gradeVisao = gradeDaMesa(config);
  const totalCelulas = gradeVisao.cols * gradeVisao.rows;
  const idExplorado = !gm && euValido && paredes.length > 0 ? idDoExplorado(cenaAtual, idDoJogador(eu)) : null;
  const objExplorado = idExplorado ? objetosCena.find((o) => o.id === idExplorado) : null;
  const exploradoValido = objExplorado && objExplorado.cols === gradeVisao.cols && objExplorado.rows === gradeVisao.rows ? objExplorado.celulas : "";
  const visiveisAgora = useMemo(() => celulasNaVisao(poligonosVisao.map((v) => v.pontos), config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [poligonosVisao, gradeVisao.g, gradeVisao.cols, gradeVisao.rows]);
  const explorado = useMemo(() => decodificarCelulas(exploradoValido, totalCelulas), [exploradoValido, totalCelulas]);
  const caminhoExplorado = useMemo(() => caminhoDasCelulas(explorado, config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [explorado, gradeVisao.g, gradeVisao.cols, gradeVisao.rows]);
  // Jogador não atravessa parede nem porta fechada; o Mestre passa por tudo.
  const barra = (antes, depois) => !gm && camadaDaImagem(antes) === "token" && movimentoBloqueado(antes, depois, segsParede);
  // 09/11: ordem de turno (iniciativa) do plano atual — o Mestre monta e
  // passa a vez; todos veem.
  const iniciativa = iniciativaDaCena(objetos, cenaAtual);
  const entradaDaVez = iniciativa.entradas.find((e) => e.id === iniciativa.vez) || null;
  const [mostrarTurnos, setMostrarTurnos] = useState(false);
  const minhasDaIniciativa = minhas.map((id) => (personagens || []).find((p) => p.id === id)).filter(Boolean).map((p) => {
    const ex = iniciativaDe ? iniciativaDe(p.id) : null;
    return { id: p.id, nome: p.name || "Ficha", podeRolar: !!ex, expressao: ex?.expressao || "" };
  });
  // 09/11: dano direto no token de ficha (grava na ficha) e condições.
  function ferirToken(o, acao) {
    const ficha = (personagens || []).find((p) => p.id === o.fichaId);
    if (!ficha || !onAtualizarFicha || !(Number(ficha.hp?.max) > 0)) return;
    const antes = { current: ficha.hp?.current ?? ficha.hp?.max, max: ficha.hp?.max, superficiais: ficha.hp?.superficiais || 0 };
    const depois = ferimentoNoHp(ficha.hp, acao);
    onAtualizarFicha(ficha.id, { hp: depois });
    publicar(mensagemDeFala(AUTOR_MESTRE, textoDoFerimento(ficha.name, acao, antes, depois), opcoesMsg("")));
  }
  function alternarCondicaoDoToken(o, id) { salvar(alternarCondicao(o, id)); }
  // 09/12: ao passar a vez para a frente, avisa quem saiu e quem entrou (ids
  // das fichas) — o DoD desliga os efeitos de duração curta das fichas.
  function proximaVez(antes, depois) {
    if (!aoPassarTurno) return;
    const fichaDaEntrada = (id) => {
      const e = (antes.entradas || []).find((x) => x.id === id);
      return e ? e.fichaId || objetos.find((o) => o.id === e.tokenId)?.fichaId || null : null;
    };
    aoPassarTurno({ sai: fichaDaEntrada(antes.vez), entra: fichaDaEntrada(depois.vez) });
  }
  // 09/12: cada um põe a iniciativa da sua ficha (rolada pela ficha ou
  // digitada); o Mestre vê e ajusta.
  function porIniciativaDaFicha(fichaId, valorDigitado) {
    const p = (personagens || []).find((x) => x.id === fichaId);
    if (!p) return;
    const tok = tokens.find((o) => o.fichaId === fichaId);
    let valor = valorDigitado;
    const nome = p.name || "Ficha";
    if (valor == null) {
      const ex = iniciativaDe ? iniciativaDe(fichaId) : null;
      const r = ex ? rolarExpressao(ex.expressao) : null;
      if (!r) return;
      valor = r.total;
      publicar(mensagemDeRolagem(identidades.find((i) => i.id === `ficha:${fichaId}`) || autor, r, { rotulo: ex.rotulo || "Iniciativa", ...opcoesMsg("") }));
    } else {
      publicar(mensagemDeFala(identidades.find((i) => i.id === `ficha:${fichaId}`) || autor, `Iniciativa: ${valor}`, opcoesMsg("")));
    }
    salvar(iniciativaDaFichaNaOrdem(iniciativa, { id: novoId("e"), fichaId, tokenId: tok?.id || null, nome, img: tok?.url || (p.imageUrl ? resolverImagem(p.imageUrl) : null), valor }));
  }
  // 09/12: limpar a ordem = fim do combate. O sistema (DoD) desliga os
  // efeitos de cena das fichas e a Mesa avisa no chat.
  // 09/12: avisa a trilha sonora (painel da página) do começo e do fim do
  // combate; ela toca a playlist de combate e depois volta à anterior.
  function avisarTrilha(ativo) {
    if (!gm) return;
    try { window.dispatchEvent(new CustomEvent("point-trilha-comando", { detail: { acao: "combate", ativo } })); } catch (e) { /* ok */ }
  }
  function fimDoCombate() {
    avisarTrilha(false);
    salvar(limparIniciativa(iniciativa));
    const desligados = aoFimDoCombate ? aoFimDoCombate() : [];
    if (desligados && desligados.length) {
      publicar(mensagemDeFala(AUTOR_MESTRE, `Fim do combate — efeitos desligados: ${desligados.map((d) => `${d.nome}: ${d.efeitos.join(", ")}`).join("; ")}.`, opcoesMsg("")));
    }
  }
  function colocarNaIniciativa(o) {
    salvar(adicionarNaIniciativa(iniciativa, { id: novoId("e"), nome: o.nome || "Token", img: o.url || null, tokenId: o.id, fichaId: o.fichaId || null, valor: 0 }));
    setMostrarTurnos(true);
  }
  // Rolar iniciativa (regra de 09/11): só fichas rolam; NPC/nome livre fica
  // com o valor digitado. O resultado vai pro chat, do Mestre, para todos.
  function rolarIniciativaDaMesa(atributo, proficiencia) {
    if (d20) {
      const fichaDaEntrada = (e) => e.fichaId || objetos.find((o) => o.id === e.tokenId)?.fichaId || null;
      const { ini, resumo } = rolarIniciativaD20(iniciativa, { expressaoDe: iniciativaDe ? (e) => { const fid = fichaDaEntrada(e); return fid ? iniciativaDe(fid)?.expressao || null : null; } : null });
      if (!resumo.length) return;
      salvar(ini);
      publicar(mensagemDeFala(AUTOR_MESTRE, textoDaIniciativaD20(resumo), opcoesMsg("")));
      return;
    }
    const fichaDe = (e) => {
      const fid = e.fichaId || objetos.find((o) => o.id === e.tokenId)?.fichaId;
      const f = fid ? (personagens || []).find((p) => p.id === fid) : null;
      return f ? comGrausEfetivos(f).character : null;
    };
    const { ini, resumo } = rolarIniciativa(iniciativa, { fichaDe, atributo, proficiencia });
    if (!resumo.length) { setErro("Nenhuma ficha na ordem de turno — NPC e nome livre têm o valor digitado."); return; }
    salvar(ini);
    const rotulo = `${ATRIBUTOS_GERAIS_LIST.find((a) => a.key === atributo)?.label} + ${PROFICIENCIAS_LIST.find((p) => p.key === proficiencia)?.label}`;
    publicar(mensagemDeFala(AUTOR_MESTRE, textoDaIniciativa(resumo, rotulo), opcoesMsg("")));
  }
  const selecionado = imagens.find((o) => o.id === selecionadoId) || null;
  const visaoDoSelecionado = useMemo(() => {
    if (!gm || !paredes.length || !selecionado || camadaDaImagem(selecionado) !== "token" || !(selecionado.dono || selecionado.fichaId)) return null;
    return poligonoDeVisao(centroDoToken(selecionado), segsParede, config);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gm, selecionado?.id, selecionado?.x, selecionado?.y, selecionado?.w, selecionado?.h, chaveVisao]);
  const proximaOrdem = () => (objetos.reduce((m, o) => Math.max(m, o.ordem ?? 0), 0) + 1);
  const podeMexer = (o) => podeMoverImagem(o, { gm, camadaAtiva, eu, minhas });
  // Tokens de personagem (07/11): painel pra colocar, pop-up no duplo
  // clique, painel do Mestre pra atribuir fichas aos jogadores.
  const [painel, setPainel] = useState(null); // null | "token" | "jogadores" | "descritor"
  // 02/12: descritores no chat e marcadores de descritor na mesa.
  const [seletorChat, setSeletorChat] = useState(false);
  const [descritorPendente, setDescritorPendente] = useState(null); // { descritorId, n }
  // 07/12 (estilo Roll20): texto, área de efeito, ping, Diário e Tabelas.
  const [formaArea, setFormaArea] = useState("circulo");
  const [areaAtual, setAreaAtual] = useState(null); // { x, y, x2, y2 }
  // 22/12: área pedida por uma habilidade da ficha — forma e tamanho fixos.
  const [areaFixa, setAreaFixa] = useState(null); // { forma, metros, rotulo, nome }
  useEffect(() => {
    if (!pedidoDeArea) return;
    setFormaArea(pedidoDeArea.forma);
    setAreaFixa(pedidoDeArea);
    setFerramenta("area");
    aoAtenderPedidoDeArea?.();
  }, [pedidoDeArea]); // eslint-disable-line react-hooks/exhaustive-deps
  // Trocar de ferramenta desiste da área pedida (não na montagem: o pedido
  // pode chegar junto com a Mesa abrindo).
  const ferramentaAntesRef = useRef(ferramenta);
  useEffect(() => {
    if (ferramentaAntesRef.current === "area" && ferramenta !== "area") setAreaFixa(null);
    ferramentaAntesRef.current = ferramenta;
  }, [ferramenta]);
  // 22/12: ferramenta de efeitos animados (só onde o sistema liga: DoD).
  const comEfeitos = !!sistema.efeitos;
  const [fxElemento, setFxElemento] = useState("fogo");
  const [fxFormaEscolhida, setFxForma] = useState("pontual");
  const fxForma = !gm && FORMAS_FX_POR_ID[fxFormaEscolhida]?.persistente ? "pontual" : fxFormaEscolhida;
  const [fxAtual, setFxAtual] = useState(null); // arraste: { x, y, x2, y2 }
  const [painelChat, setPainelChat] = useState(null); // null | "diario" | "tabelas"
  const [buscaToken, setBuscaToken] = useState("");
  // 08/12: token personalizado (NPC/monstro) do Mestre.
  const [novoToken, setNovoToken] = useState(null);
  const arquivoTokenRef = useRef(null);
  const modelos = modelosDeToken(objetos);
  function colocarModelo(modelo, { escondido = false } = {}) {
    const t = config.tamanhoGrade;
    const lado = t * Math.max(1, Math.min(4, Number(modelo.tamanho) || 1));
    const [cx, cy] = centroDaTela();
    const camada = escondido ? "gm" : "token";
    const obj = tokenPersonalizado({ id: novoId("i"), modelo, tamanhoGrade: t, camada, ordem: proximaOrdem(),
      x: encaixarNaGrade(cx - lado / 2, t), y: encaixarNaGrade(cy - lado / 2, t), nome: nomeNumerado(modelo.nome, objetos) });
    salvar(obj);
    setCamadaAtiva(camada);
    setFerramenta("mover");
    setPainel(null);
    setTimeout(() => setSelecionadoId(obj.id), 0);
  }
  async function criarTokenPersonalizado(ev) {
    ev.preventDefault();
    const d = novoToken;
    if (!d || !d.nome.trim()) return;
    // 29/12 (Pedro): editar um token já guardado na biblioteca.
    if (d.editandoId) {
      const orig = objetos.find((o) => o.id === d.editandoId);
      if (orig) { const novo = modeloEditado(orig, d); setObjetos((l) => juntarObjeto(l, novo)); tentar(conexao.salvarObjeto(novo)); }
      setNovoToken(null);
      return;
    }
    const modelo = { ...modeloEditado({ id: `modelo:${novoId("m")}`, tipo: "modelo-token", ordem: -8000 }, d), nome: d.nome.trim().slice(0, 40) };
    if (d.guardar) { setObjetos((l) => juntarObjeto(l, modelo)); tentar(conexao.salvarObjeto(modelo)); }
    setNovoToken(null);
    colocarModelo(modelo, { escondido: d.escondido });
  }
  async function escolherImagemDoToken(ev) {
    const arquivo = ev.target.files?.[0];
    ev.target.value = "";
    if (!arquivo) return;
    setNovoToken((d) => ({ ...d, enviando: true }));
    try {
      const { url } = await uploadImagemMesa(arquivo);
      setNovoToken((d) => (d ? { ...d, url, enviando: false } : d));
    } catch (e) {
      setErro(e.message || "Falhou ao enviar a imagem.");
      setNovoToken((d) => (d ? { ...d, enviando: false } : d));
    }
  }
  const [tokenAberto, setTokenAberto] = useState(null); // id do token
  const tokenAbertoObj = tokenAberto ? objetos.find((o) => o.id === tokenAberto) || null : null;
  function centroDaTela() {
    return [cam.x + tamanho.w / 2 / cam.zoom, cam.y + tamanho.h / 2 / cam.zoom];
  }
  function colocarToken({ ficha, npc, avatarUrl }) {
    const t = config.tamanhoGrade;
    const [cx, cy] = centroDaTela();
    const camada = gm && camadaAtiva !== "mapa" ? camadaAtiva : "token";
    const obj = tokenDePersonagem({
      id: novoId("i"), ficha, npc, avatarUrl, dono: gm ? null : eu, tamanho: t, camada, ordem: proximaOrdem(),
      x: encaixarNaGrade(cx - t / 2, t), y: encaixarNaGrade(cy - t / 2, t), resolverImagem,
    });
    // 10/12: NPC da biblioteca já entra com o PV e o tamanho guardados nele.
    salvar(npc && idDaBiblioteca(npc.id) ? { ...comPvDoNpc(obj, npc, t), nome: nomeNumerado(npc.nome, objetos) } : obj);
    if (gm) setCamadaAtiva(camada);
    setFerramenta("mover");
    setPainel(null);
    setTimeout(() => setSelecionadoId(obj.id), 0);
  }
  // 14/12: companheiro animal (Mestre das Feras) ao lado do token do dono.
  function porCompanheiro(c) {
    const obj = tokenDeCompanheiro(c, { objetosCena, tamanhoGrade: config.tamanhoGrade, centro: centroDaTela(), id: novoId("i"), ordem: proximaOrdem(), dono: gm ? null : eu });
    salvar(obj);
    if (gm) setCamadaAtiva(obj.camada);
    setFerramenta("mover");
    setTimeout(() => setSelecionadoId(obj.id), 0);
  }
  // 15/12: ameaças do DoD ("Pôr no mapa" da aba Ameaças): N tokens numerados
  // (Lobo, Lobo 2...), em fileiras no centro da tela, cada um com o PV
  // próprio (escondido dos jogadores) e o vínculo com a ficha (ameacaId).
  function porAmeacas(p) {
    const t = config.tamanhoGrade;
    const n = Math.max(1, Math.min(20, Number(p.quantidade) || 1));
    const lado = t * Math.max(1, Math.min(4, Number(p.tamanho) || 1));
    const porLinha = Math.min(n, 5);
    const [cx, cy] = centroDaTela();
    const x0 = cx - (porLinha * lado) / 2;
    const y0 = cy - (Math.ceil(n / porLinha) * lado) / 2;
    const ja = [...objetos];
    let ultimo = null;
    for (let i = 0; i < n; i++) {
      const obj = { ...tokenPersonalizado({ id: novoId("i"), modelo: { nome: p.nome, url: p.url, tamanho: p.tamanho, pvMax: p.pvMax, pvVisivel: false }, tamanhoGrade: t, camada: "token", ordem: proximaOrdem() + i,
        x: encaixarNaGrade(x0 + (i % porLinha) * lado, t), y: encaixarNaGrade(y0 + Math.floor(i / porLinha) * lado, t), nome: nomeNumerado(p.nome, ja) }), ameacaId: p.ameacaId };
      ja.push(obj);
      salvar(obj);
      ultimo = obj;
    }
    setCamadaAtiva("token");
    setFerramenta("mover");
    if (ultimo) setTimeout(() => setSelecionadoId(ultimo.id), 0);
  }
  // Pedido vindo de fora (botão "Pôr na Mesa" da ficha): espera a mesa carregar.
  // (e a tela ter tamanho e câmera, senão o centro cai no canto).
  const porCompanheiroRef = useRef(porCompanheiro);
  porCompanheiroRef.current = porCompanheiro;
  const porAmeacasRef = useRef(porAmeacas);
  porAmeacasRef.current = porAmeacas;
  useEffect(() => {
    if (!pedidoDeToken || !carregado || !tamanho.w) return undefined;
    const id = setTimeout(() => { if (pedidoDeToken.ameacaId) porAmeacasRef.current(pedidoDeToken); else porCompanheiroRef.current(pedidoDeToken); aoAtenderPedido?.(); }, 300);
    return () => clearTimeout(id);
  }, [pedidoDeToken, carregado, tamanho.w]); // eslint-disable-line react-hooks/exhaustive-deps
  // 10/12: imagem ou NPC arrastado da biblioteca (painel Imagens ou aba
  // "NPCs e imagens" em outra janela) cai no ponto onde foi solto. NPC vira
  // token redondo; imagem entra na camada aberta com 2 quadrados de largura.
  async function soltarDaBiblioteca(ev) {
    if (!gm) return;
    const d = lerArrastoBiblioteca(ev.dataTransfer?.getData(TIPO_ARRASTO_BIBLIOTECA) || "");
    if (!d) return;
    ev.preventDefault();
    const t = config.tamanhoGrade;
    const [mx, my] = paraMundo(ev);
    const npc = d.npcId ? (npcs || []).find((n) => n.id === d.npcId) : null;
    const camada = camadaAtiva || "token";
    // 10/12: NPC da biblioteca pergunta PV, se os jogadores veem e o tamanho
    // (já com o que está guardado nele).
    if (npc && idDaBiblioteca(npc.id)) {
      const r = areaRef.current.getBoundingClientRect();
      setSoltandoNpc({ npc, mx, my, camada: camada === "mapa" ? "token" : camada, sx: ev.clientX - r.left, sy: ev.clientY - r.top,
        pvMax: npc.pvMax ? String(npc.pvMax) : "", pvVisivel: !!npc.pvVisivel, tamanho: npc.tamanho || 1, guardar: true });
      return;
    }
    if (npc) {
      const obj = tokenDePersonagem({ id: novoId("i"), npc, dono: null, tamanho: t, camada: camada === "mapa" ? "token" : camada, ordem: proximaOrdem(),
        x: encaixarNaGrade(mx - t / 2, t), y: encaixarNaGrade(my - t / 2, t), resolverImagem });
      salvar(obj);
      setCamadaAtiva(obj.camada);
      setFerramenta("mover");
      setTimeout(() => setSelecionadoId(obj.id), 0);
      return;
    }
    const prop = await proporcaoDaImagem(d.url);
    const w = t * 2;
    const h = w * prop;
    const obj = { id: novoId("i"), tipo: "imagem", ordem: camada === "mapa" ? -1000 + mapas.length : proximaOrdem(), url: d.url, x: encaixarNaGrade(mx - w / 2, t), y: encaixarNaGrade(my - h / 2, t), w, h, camada, ...(d.nome ? { nome: d.nome } : {}) };
    salvar(obj);
    setFerramenta("mover");
    setTimeout(() => setSelecionadoId(obj.id), 0);
  }
  const [soltandoNpc, setSoltandoNpc] = useState(null);
  function colocarNpcSolto(ev) {
    ev?.preventDefault?.();
    const d = soltandoNpc;
    if (!d) return;
    setSoltandoNpc(null);
    const t = config.tamanhoGrade;
    const lado = t * (Number(d.tamanho) || 1);
    const base = tokenDePersonagem({ id: novoId("i"), npc: d.npc, dono: null, tamanho: t, camada: d.camada, ordem: proximaOrdem(),
      x: encaixarNaGrade(d.mx - lado / 2, t), y: encaixarNaGrade(d.my - lado / 2, t), resolverImagem });
    const obj = { ...comPvDoNpc(base, d, t), nome: nomeNumerado(d.npc.nome, objetos) };
    salvar(obj);
    if (d.guardar) {
      const id = idDaBiblioteca(d.npc.id);
      mudarBiblioteca((b) => { const orig = b.npcs.find((n) => n.id === id); return orig ? salvarNpc(b, { ...orig, pvMax: Number(d.pvMax) || 0, pvVisivel: d.pvVisivel, tamanho: Number(d.tamanho) || 1 }) : b; });
    }
    setCamadaAtiva(obj.camada);
    setFerramenta("mover");
    setTimeout(() => setSelecionadoId(obj.id), 0);
  }
  function atribuirFicha(jogador, fichaId, ligar) {
    const fichas = new Set(jogador.fichas || []);
    if (ligar) fichas.add(fichaId); else fichas.delete(fichaId);
    salvar({ ...jogador, fichas: [...fichas] });
  }
  useEffect(() => { setSelecionadoId(null); setAreaSelId(null); setRegua(null); }, [camadaAtiva, cenaAtual]);

  function salvar(objCru) {
    const obj = comCena(objCru, cenaAtual);
    // 10/12: NPC/monstro que chega a 0 PV vira "derrotado"; aviso só para o Mestre.
    const antes = objetos.find((o) => o.id === obj.id);
    if (antes && caiuAgora(antes, obj)) {
      publicar(mensagemDeFala(AUTOR_MESTRE, `${obj.nome || "Token"} chegou a 0 PV e está derrotado.`, { gm: true, para: "mestre", tipo: "desc" }));
    }
    setObjetos((l) => juntarObjeto(l, obj));
    tentar(conexao.salvarObjeto(obj));
  }
  function apagar(id) {
    // 22/12: a aura presa a um token apagado vai junto.
    objetos.filter((o) => o.tipo === TIPO_EFEITO && o.tokenId === id).forEach((o) => { setObjetos((l) => tirarObjeto(l, o.id)); tentar(conexao.apagarObjeto(o.id)); });
    setObjetos((l) => tirarObjeto(l, id));
    if (selecionadoId === id) setSelecionadoId(null);
    tentar(conexao.apagarObjeto(id));
  }

  // 02/12: marcador de descritor na mesa — o selo do app (clique ou passe o
  // mouse pra ver o que o descritor faz). Tamanho mínimo na tela, pra ler
  // mesmo com a mesa afastada. Mestre arrasta (ferramenta Selecionar) e
  // apaga no ×.
  function desenharMarcadorDescritor(o) {
    const d = DESCRITORES_POR_ID[o.descritorId];
    const fs = Math.max(config.tamanhoGrade * 0.4, 13 / cam.zoom);
    const rotulo = `${d.nome}${o.n ? ` ${o.n}` : ""}`;
    return (
      <foreignObject key={o.id} x={o.x} y={o.y - fs * 1.2} width={fs * (rotulo.length * 0.75 + 4)} height={fs * 2.4} style={{ overflow: "visible", pointerEvents: "none" }} data-marcador-descritor={o.descritorId}>
        <div
          onPointerDown={(ev) => {
            if (!gm || ferramenta !== "mover" || ev.button !== 0) return;
            ev.stopPropagation();
            const [x, y] = paraMundo(ev);
            gestoRef.current = { tipo: "arrastar", id: o.id, dx: x - o.x, dy: y - o.y, original: o };
            areaRef.current.setPointerCapture?.(ev.pointerId);
          }}
          style={{ display: "inline-flex", alignItems: "center", gap: fs * 0.25, pointerEvents: "auto", fontSize: fs, lineHeight: 1.2, background: `${PANEL}EE`, border: `${Math.max(1, fs * 0.06)}px solid ${LINE}`, borderRadius: fs * 0.4, padding: `${fs * 0.15}px ${fs * 0.3}px`, boxShadow: "0 2px 6px #2B211633", whiteSpace: "nowrap", cursor: gm && ferramenta === "mover" ? "move" : "default" }}>
          <Tag size={fs * 0.9} color={PURPLE} />
          {ui.Descritor ? <ui.Descritor id={o.descritorId} n={o.n} /> : <span title={d.resumo}>{rotulo}</span>}
          {gm && (
            <button type="button" aria-label={`Tirar ${rotulo} da mesa`} title="Tirar da mesa" onPointerDown={(e) => e.stopPropagation()} onClick={() => apagar(o.id)}
              style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED, padding: 0, display: "inline-flex", fontSize: fs * 0.8 }}>
              <XIcon size={fs * 0.8} />
            </button>
          )}
        </div>
      </foreignObject>
    );
  }

  // 09/12: histórico das imagens mostradas (só o Mestre grava: as dele e as
  // que os jogadores mostram). Fica na biblioteca, a mesma do Point e do DoD.
  // (29/12: o hook useBiblioteca subiu para junto do "Falar como".)
  const gmRef = useRef(gm);
  gmRef.current = gm;
  function registrarMostrada(m, extra = {}) {
    mudarBiblioteca((d) => registrarImagem(d, { url: m.url, nome: m.cartao?.nome || m.nome, origem: m.origem === "colada" ? "colada" : "mesa", ...extra }));
  }
  const registrarRef = useRef(null);
  registrarRef.current = registrarMostrada;
  useEffect(() => { if (gm) recarregarBiblioteca(); }, [gm]);
  // "Mostrar na Mesa" pedido pela aba "NPCs e imagens": mostra assim que a
  // Mesa estiver conectada.
  const [pedidoMostrar, setPedidoMostrar] = useState(() => temPedidoDeMostrar());
  useEffect(() => {
    const ouvir = () => setPedidoMostrar(temPedidoDeMostrar());
    window.addEventListener(EVENTO_MOSTRAR_NA_MESA, ouvir);
    return () => window.removeEventListener(EVENTO_MOSTRAR_NA_MESA, ouvir);
  }, []);
  useEffect(() => {
    if (!pedidoMostrar || !gm || !(status === "SUBSCRIBED" || status === "LOCAL")) return;
    setPedidoMostrar(false);
    const p = pegarPedidoDeMostrar();
    if (p?.url) mostrarParaTodos(p.url, p.nome || "", p.fichaId || null, { npcId: p.npcId || null, origem: p.origem === "colada" ? "colada" : null });
  }, [pedidoMostrar, gm, status]); // eslint-disable-line react-hooks/exhaustive-deps
  async function apagarImagemDoSite(img) {
    const noTabuleiro = objetos.filter((o) => o.url === img.url).length;
    const donos = npcsComImagem(biblioteca, img.url);
    if (donos.length) { window.alert(`Esta imagem é o retrato de ${donos.map((n) => n.nome).join(", ")}. Troque o retrato antes de apagar.`); return; }
    if (noTabuleiro) { window.alert(`Esta imagem está no tabuleiro (${noTabuleiro}×). Tire de lá antes de apagar do site.`); return; }
    if (!window.confirm(`Apagar "${img.nome || "imagem colada"}" do site? Não dá para desfazer.`)) return;
    try { await removerImagemMesa(img.url); } catch (e) { setErro("Não deu pra apagar a imagem do site."); return; }
    mudarBiblioteca((d) => tirarImagem(d, img.id));
  }

  // fichaId: cartão público da ficha; npcId: cartão do NPC (papel, local e
  // texto público); origem "colada" marca as imagens que podem ser apagadas.
  function mostrarParaTodos(url, nome, fichaId = null, { npcId = null, origem = null } = {}) {
    const p = fichaId ? personagens.find((x) => x.id === fichaId) : null;
    const n = !p && npcId ? (npcs || []).find((x) => x.id === npcId) : null;
    let cartao = null;
    try { cartao = p && cartaoPublico ? cartaoPublico(p) : n ? cartaoDoNpc(n, resumirDescricao) : null; } catch (e) { cartao = null; }
    const m = normalizarMostrar({ id: novoId("m"), url, nome: nome || n?.nome || "", autor: gm ? "Mestre" : (euValido ? eu : ""), cartao, origem });
    if (!m) return;
    setMostrando(m);
    meusMostrarRef.current.add(m.id);
    if (gm) registrarMostrada(m, { fichaId: p?.id || null, npcId: n?.id || null });
    tentar(conexao.enviarMostrar(m));
  }
  // 22/12: efeitos. Os que passam vão pelo broadcast; os que ficam são objetos.
  function mostrarEfeito(ef) {
    const g = config.tamanhoGrade;
    setEfeitosVoo((l) => (l.some((x) => x.id === ef.id) ? l : [...l, { ...ef, t0: Date.now() }]));
    setTimeout(() => setEfeitosVoo((l) => l.filter((x) => x.id !== ef.id)), duracaoDoEfeito(ef, g) + 200);
  }
  receberEfeitoRef.current = (p) => { const ef = normalizarEfeitoFx(p); if (ef) mostrarEfeito(ef); };
  function lancarEfeito(dados) {
    const ef = normalizarEfeitoFx({ id: novoId("fx"), elemento: fxElemento, cena: cenaAtual, autor: gm ? "Mestre" : (euValido ? eu : ""), ...dados });
    if (!ef) return;
    mostrarEfeito(ef);
    tentar(conexao.enviarEfeito ? conexao.enviarEfeito(ef) : Promise.resolve());
  }
  function tokenNoPonto([x, y]) {
    for (let i = tokens.length - 1; i >= 0; i--) {
      const t = tokens[i];
      if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) return t;
    }
    return null;
  }
  function centroOuPonto(p) {
    const t = tokenNoPonto(p);
    if (t) return [t.x + t.w / 2, t.y + t.h / 2];
    return config.grade ? centroDoQuadrado(p, config.tamanhoGrade) : p;
  }
  function apertarEfeito(ev) {
    const p = paraMundo(ev);
    if (fxForma === "aura") {
      if (!gm) return;
      const t = tokenNoPonto(p);
      if (!t) return;
      const ja = auraDoToken(objetos, t.id, fxElemento);
      if (ja) { apagar(ja.id); return; }
      const o = objetoDeEfeito({ id: novoId("fx"), forma: "aura", elemento: fxElemento, tokenId: t.id, ordem: proximaOrdem() });
      if (o) salvar(o);
      return;
    }
    const [x, y] = centroOuPonto(p);
    if (fxForma === "pontual") { lancarEfeito({ forma: "pontual", x, y }); return; }
    ev.currentTarget.setPointerCapture?.(ev.pointerId);
    setFxAtual({ x, y, x2: x, y2: y });
    gestoRef.current = { tipo: "efeito" };
  }
  function soltarEfeito() {
    const a = fxAtual;
    setFxAtual(null);
    if (!a) return;
    const g = config.tamanhoGrade;
    const dist = Math.hypot(a.x2 - a.x, a.y2 - a.y);
    if (fxForma === "projetil") {
      if (dist < g * 0.5) { lancarEfeito({ forma: "pontual", x: a.x, y: a.y }); return; }
      const [x2, y2] = centroOuPonto([a.x2, a.y2]);
      lancarEfeito({ forma: "projetil", x: a.x, y: a.y, x2, y2 });
      return;
    }
    if (fxForma === "area" && gm) {
      const o = objetoDeEfeito({ id: novoId("fx"), forma: "area", elemento: fxElemento, x: a.x, y: a.y, r: Math.max(g * 0.5, dist), ordem: proximaOrdem() });
      if (o) salvar(o);
    }
  }
  function mandarPing(x, y) {
    const p = { id: novoId("p"), x, y, cena: cenaAtual, cor: gm ? PURPLE : BRASS, autor: gm ? "Mestre" : (euValido ? eu : ""), t: Date.now() };
    setPings((l) => [...pingsVivos(l), p]);
    tentar(conexao.enviarPing({ ...p, t: undefined }));
  }
  function aoApertar(ev) {
    // 07/12: Alt + clique (ou a ferramenta de ping) marca um ponto pra todos.
    if (ev.button === 0 && (ev.altKey || ferramenta === "ping")) {
      const [x, y] = paraMundo(ev);
      mandarPing(x, y);
      return;
    }
    if (comEfeitos && ferramenta === "efeito" && ev.button === 0) { apertarEfeito(ev); return; }
    if (ferramenta === "texto" && ev.button === 0) {
      const [x, y] = paraMundo(ev);
      const t = window.prompt("Texto no tabuleiro:");
      const o = objetoDeTexto({ id: novoId("x"), x, y, texto: t, cor, tamanho: Math.round(config.tamanhoGrade * 0.4), ordem: proximaOrdem() });
      if (o) salvar(o);
      return;
    }
    if (ferramenta === "area" && ev.button === 0) {
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const [x, y] = areaFixa ? centroOuPonto(paraMundo(ev)) : config.grade ? centroDoQuadrado(paraMundo(ev), config.tamanhoGrade) : paraMundo(ev);
      setAreaAtual(areaFixa ? areaComTamanho(areaFixa, [x, y], [x + 1, y], config) : { x, y, x2: x, y2: y });
      gestoRef.current = { tipo: "area" };
      return;
    }
    if (gm && ferramenta === "descritor" && descritorPendente && ev.button === 0) {
      const [x, y] = paraMundo(ev);
      const m = marcadorDeDescritor({ id: novoId("d"), ...descritorPendente, x, y, ordem: proximaOrdem() });
      if (m) salvar(m);
      setDescritorPendente(null);
      setFerramenta("mover");
      return;
    }
    if (ev.button === 1 || ferramenta === "mao") {
      gestoRef.current = { tipo: "pan", inicio: [ev.clientX, ev.clientY], cam };
      ev.currentTarget.setPointerCapture(ev.pointerId);
      return;
    }
    if (gm && ferramenta === "parede") {
      if (ev.button !== 0) return;
      const cru = paraMundo(ev);
      if (modoParede === "apagar") {
        const alvo = paredeNoPonto(paredes, cru, 12 / cam.zoom);
        if (alvo) apagar(alvo.id);
        return;
      }
      const p = encaixarNoCanto(cru, config.tamanhoGrade, config.grade);
      if (modoParede === "porta") {
        if (paredeAtual?.length) { const nova = novaParede({ id: novoId("w"), pontos: [paredeAtual[0], p], porta: true, ordem: proximaOrdem() }); if (nova) salvar(nova); setParedeAtual(null); setCursorMundo(null); }
        else setParedeAtual([p]);
        return;
      }
      const ult = paredeAtual?.[paredeAtual.length - 1];
      if (ult && ult[0] === p[0] && ult[1] === p[1]) { concluirParede(); return; }
      setParedeAtual([...(paredeAtual || []), p]);
      return;
    }
    if (gm && (ferramenta === "nevoa" || ferramenta === "revelar")) {
      if (ev.button !== 0) return;
      const p = pontoDaNevoa(ev);
      if (formaNevoa === "poligono") {
        // Clique a clique: cada clique é um vértice; clicar no primeiro
        // ponto (ou duplo clique / Enter) fecha a forma.
        const atual = poligonoAtual && poligonoAtual.modo === ferramenta ? poligonoAtual : { modo: ferramenta, pontos: [] };
        if (atual.pontos.length >= 3 && pontosPerto(p, atual.pontos[0], 14 / cam.zoom)) { concluirPoligono(atual); return; }
        setPoligonoAtual({ ...atual, pontos: [...atual.pontos, p] });
        return;
      }
      ev.currentTarget.setPointerCapture(ev.pointerId);
      setRetanguloAtual({ inicio: p, fim: p, modo: ferramenta, forma: formaNevoa });
      gestoRef.current = { tipo: "retangulo" };
      return;
    }
    if (ferramenta === "borracha") {
      // Clique num traço apaga o traço inteiro (ver aoClicarTraco);
      // arrastar marca uma área e apaga só o que dos traços cai dentro dela.
      if (ev.button !== 0) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const p = paraMundo(ev);
      setAreaApagar({ inicio: p, fim: p });
      gestoRef.current = { tipo: "apagarArea" };
      return;
    }
    if (ferramenta === "regua") {
      if (ev.button !== 0) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      // 08/12: régua que começa num token (que eu posso mexer) mede a
      // partir do centro dele; soltando, Enter leva o token até a ponta.
      const tok = tokenNoPonto(imagens, paraMundo(ev), podeMexer);
      if (tok) {
        const c = [tok.x + tok.w / 2, tok.y + tok.h / 2];
        const ini = config.grade ? centroDoQuadrado(c, config.tamanhoGrade) : c;
        setRegua({ inicio: ini, fim: ini, tokenId: tok.id });
        gestoRef.current = { tipo: "regua" };
        return;
      }
      const p = pontoDaRegua(ev);
      setRegua({ inicio: p, fim: p });
      gestoRef.current = { tipo: "regua" };
      return;
    }
    if (ferramenta === "lapis") {
      ev.currentTarget.setPointerCapture(ev.pointerId);
      setTracoAtual([paraMundo(ev)]);
      gestoRef.current = { tipo: "desenho" };
      return;
    }
    if (ferramenta === "mover" && ev.button === 0 && (ev.ctrlKey || ev.metaKey)) {
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const p = paraMundo(ev);
      setSelecionadoId(null);
      setAreaSelId(null);
      setCaixaSel({ inicio: p, fim: p });
      gestoRef.current = { tipo: "caixa" };
      return;
    }
    if (ferramenta === "mover") {
      setSelecionadoId(null);
      setAreaSelId(null);
      setGrupoIds([]);
      gestoRef.current = { tipo: "pan", inicio: [ev.clientX, ev.clientY], cam };
      ev.currentTarget.setPointerCapture(ev.pointerId);
    }
  }
  // Duplo clique num token abre o pop-up. Detectado aqui (dois toques no
  // mesmo token em 350 ms) porque, num token que pode ser arrastado, o
  // primeiro toque captura o ponteiro e o navegador não entrega o
  // "dblclick" ao token.
  const ultimoToqueRef = useRef(null);
  function aoApertarImagem(ev, o) {
    // 16/12: Ctrl num mapa/imagem solta começa a zona de seleção; soltar sem
    // arrastar ainda mostra a imagem a todos.
    if (ev.button === 0 && (ev.ctrlKey || ev.metaKey) && !o.redondo && ferramenta === "mover") {
      ev.stopPropagation();
      ev.preventDefault();
      areaRef.current.setPointerCapture?.(ev.pointerId);
      const p = paraMundo(ev);
      setSelecionadoId(null);
      setAreaSelId(null);
      setCaixaSel({ inicio: p, fim: p });
      gestoRef.current = { tipo: "caixa", mostrar: o.url ? o : null };
      return;
    }
    if (ev.button === 0 && (ev.ctrlKey || ev.metaKey) && o.url) {
      ev.stopPropagation();
      ev.preventDefault();
      mostrarParaTodos(o.url, o.nome || (o.fichaId ? personagens.find((p) => p.id === o.fichaId)?.name : "") || "", o.fichaId || null, { npcId: o.npcId || null });
      return;
    }
    if (ferramenta !== "mover" || ev.button !== 0) return;
    // Imagem que você não pode mexer: o clique segue para o fundo (arrastar a tela).
    if (!o.redondo && !podeMexer(o)) return;
    ev.stopPropagation();
    if (o.redondo) {
      const agora = Date.now();
      const ultimo = ultimoToqueRef.current;
      ultimoToqueRef.current = { id: o.id, t: agora };
      if (ultimo && ultimo.id === o.id && agora - ultimo.t < 350) {
        ultimoToqueRef.current = null;
        gestoRef.current = null;
        setTokenAberto(o.id);
        return;
      }
    }
    if (!podeMexer(o)) return;
    if (grupoIds.length > 1 && grupoIds.includes(o.id)) {
      const originais = imagens.filter((it) => grupoIds.includes(it.id) && podeMexer(it));
      gestoRef.current = { tipo: "arrastarGrupo", inicio: paraMundo(ev), originais };
      areaRef.current.setPointerCapture?.(ev.pointerId);
      return;
    }
    setGrupoIds([]);
    setSelecionadoId(o.id);
    setAreaSelId(null);
    const [x, y] = paraMundo(ev);
    gestoRef.current = { tipo: "arrastar", id: o.id, dx: x - o.x, dy: y - o.y, original: o };
    areaRef.current.setPointerCapture?.(ev.pointerId);
  }
  function aoApertarAlca(ev, o) {
    ev.stopPropagation();
    gestoRef.current = { tipo: "redimensionar", id: o.id, original: o, proporcao: o.h / o.w };
    areaRef.current.setPointerCapture?.(ev.pointerId);
  }
  function aoMover(ev) {
    const g = gestoRef.current;
    if (poligonoAtual) setCursorMundo(pontoDaNevoa(ev));
    if (paredeAtual) setCursorMundo(encaixarNoCanto(paraMundo(ev), config.tamanhoGrade, config.grade));
    if (!g) return;
    if (g.tipo === "area") {
      const [x2, y2] = paraMundo(ev);
      setAreaAtual((a) => (!a ? a : areaFixa ? areaComTamanho(areaFixa, [a.x, a.y], [x2, y2], config) : { ...a, x2, y2 }));
      return;
    }
    if (g.tipo === "efeito") {
      const [x2, y2] = paraMundo(ev);
      setFxAtual((a) => (a ? { ...a, x2, y2 } : a));
      return;
    }
    if (g.tipo === "moverArea") {
      const [x, y] = paraMundo(ev);
      const dx = x - g.inicio[0];
      const dy = y - g.inicio[1];
      const o = g.original;
      setObjetos((l) => l.map((it) => (it.id === o.id ? { ...it, x: o.x + dx, y: o.y + dy, x2: o.x2 + dx, y2: o.y2 + dy } : it)));
      return;
    }
    if (g.tipo === "caixa") {
      const p = paraMundo(ev);
      setCaixaSel((c) => (c ? { ...c, fim: p } : c));
      return;
    }
    if (g.tipo === "arrastarGrupo") {
      const [x, y] = paraMundo(ev);
      const movidos = moverGrupo(g.originais, x - g.inicio[0], y - g.inicio[1]);
      const porId = new Map(movidos.map((o) => [o.id, o]));
      setObjetos((l) => l.map((o) => porId.get(o.id) || o));
      return;
    }
    if (g.tipo === "pan") {
      const [x0, y0] = g.inicio;
      setCam({ ...g.cam, x: g.cam.x - (ev.clientX - x0) / g.cam.zoom, y: g.cam.y - (ev.clientY - y0) / g.cam.zoom });
    } else if (g.tipo === "desenho") {
      const p = paraMundo(ev);
      setTracoAtual((t) => (t ? [...t, p] : [p]));
    } else if (g.tipo === "regua") {
      const p = pontoDaRegua(ev);
      setRegua((r) => (r ? { ...r, fim: p } : r));
    } else if (g.tipo === "apagarArea") {
      const p = paraMundo(ev);
      setAreaApagar((a) => (a ? { ...a, fim: p } : a));
    } else if (g.tipo === "retangulo") {
      const p = pontoDaNevoa(ev);
      setRetanguloAtual((r) => (r ? { ...r, fim: p } : r));
    } else if (g.tipo === "arrastar") {
      const [x, y] = paraMundo(ev);
      setObjetos((l) => l.map((o) => (o.id === g.id ? { ...o, x: x - g.dx, y: y - g.dy } : o)));
    } else if (g.tipo === "redimensionar") {
      const [x] = paraMundo(ev);
      const w = Math.max(20, x - g.original.x);
      setObjetos((l) => l.map((o) => (o.id === g.id ? { ...o, w, h: w * g.proporcao } : o)));
    }
  }
  function aoSoltar() {
    const g = gestoRef.current;
    gestoRef.current = null;
    if (!g) return;
    if (g.tipo === "efeito") { soltarEfeito(); return; }
    if (g.tipo === "area") {
      const a = areaAtual;
      setAreaAtual(null);
      if (a) { const o = objetoDeArea({ id: novoId("a"), forma: formaArea, ...a, cor, ordem: proximaOrdem() }); if (o) salvar(o); }
      // 22/12: a área pedida pela habilidade solta junto o efeito do elemento.
      if (a && areaFixa?.elemento && comEfeitos) lancarEfeito({ forma: "rajada", area: formaArea, elemento: areaFixa.elemento, x: a.x, y: a.y, x2: a.x2, y2: a.y2, g: config.tamanhoGrade });
      // 22/12: e a descrição da habilidade vai ao chat, com os botões de rolar.
      const acao = areaFixa?.acao;
      if (a && acao?.descricao) {
        const { autor: autorAcao, descricao, ...dados } = acao;
        publicar(mensagemDeFala(autorAcao, descricao, { ...opcoesMsg(""), tipo: "desc", rolagem: { acao: "habilidade", ...dados } }));
      }
      if (areaFixa) { setAreaFixa(null); setFerramenta("mover"); }
      return;
    }
    if (g.tipo === "caixa") {
      const c = caixaSel;
      setCaixaSel(null);
      const area = c ? retanguloDeArraste(c.inicio, c.fim, 4 / cam.zoom, config) : null;
      if (!area) {
        setGrupoIds([]);
        const o = g.mostrar;
        if (o) mostrarParaTodos(o.url, o.nome || "", o.fichaId || null, { npcId: o.npcId || null });
        return;
      }
      const ids = tokensNoRetangulo(imagens, area, podeMexer);
      setGrupoIds(ids);
      setSelecionadoId(ids.length === 1 ? ids[0] : null);
      return;
    }
    if (g.tipo === "arrastarGrupo") {
      let bloqueou = false;
      for (const orig of g.originais) {
        const o = objetos.find((x) => x.id === orig.id);
        if (!o) continue;
        const final = config.grade ? { ...o, x: encaixarNaGrade(o.x, config.tamanhoGrade), y: encaixarNaGrade(o.y, config.tamanhoGrade) } : o;
        if (barra(orig, final)) {
          bloqueou = true;
          setObjetos((l) => l.map((x) => (x.id === orig.id ? orig : x)));
          continue;
        }
        if (final.x !== orig.x || final.y !== orig.y) salvar(final);
      }
      if (bloqueou) barradoPelaParede();
      return;
    }
    if (g.tipo === "moverArea") {
      const o = objetos.find((x) => x.id === g.original.id);
      if (o && (o.x !== g.original.x || o.y !== g.original.y)) salvar(o);
      return;
    }
    if (g.tipo === "regua") {
      // Régua do token fica parada esperando Enter (ou o botão "Mover").
      setRegua((r) => (r && r.tokenId && (r.fim[0] !== r.inicio[0] || r.fim[1] !== r.inicio[1]) ? { ...r, pronta: true } : null));
      return;
    }
    if (g.tipo === "apagarArea") {
      const area = areaApagar ? retanguloDeArraste(areaApagar.inicio, areaApagar.fim, 4 / cam.zoom, config) : null;
      setAreaApagar(null);
      const clicado = tracoClicadoRef.current;
      tracoClicadoRef.current = null;
      if (!area && clicado) { apagar(clicado); return; }
      // 02/12: apaga só o pedaço de cada traço que fica dentro da área — o
      // resto do traço continua (em um ou mais traços novos).
      if (area) {
        for (const t of tracos.filter((tr) => tracoTocaRetangulo(tr.pontos, area))) {
          const { fora } = cortarTracoNoRetangulo(t.pontos, area);
          apagar(t.id);
          fora.forEach((pontos) => salvar({ ...t, id: novoId("t"), pontos }));
        }
      }
      return;
    }
    if (g.tipo === "retangulo") {
      const atual = retanguloAtual;
      setRetanguloAtual(null);
      if (!atual) return;
      const tipo = atual.modo === "revelar" ? "revelado" : "nevoa";
      if (atual.forma === "circulo") {
        const c = circuloDeArraste(atual.inicio, atual.fim);
        if (c) salvar({ id: novoId("n"), tipo, forma: "circulo", ordem: proximaOrdem(), ...c });
      } else {
        const r = retanguloDeArraste(atual.inicio, atual.fim, 8, config);
        if (r) salvar({ id: novoId("n"), tipo, forma: "retangulo", ordem: proximaOrdem(), ...r });
      }
      return;
    }
    if (g.tipo === "desenho" && tracoAtual) {
      const pontos = simplificarPontos(tracoAtual, 1.2 / cam.zoom);
      setTracoAtual(null);
      if (pontos.length) salvar({ id: novoId("t"), tipo: "traco", ordem: proximaOrdem(), pontos, cor, largura });
    } else if (g.tipo === "arrastar" || g.tipo === "redimensionar") {
      const o = objetos.find((x) => x.id === g.id);
      if (!o) return;
      let final = o;
      if (camadaDaImagem(o) !== "mapa" && config.grade && g.tipo === "arrastar") {
        final = { ...o, x: encaixarNaGrade(o.x, config.tamanhoGrade), y: encaixarNaGrade(o.y, config.tamanhoGrade) };
      }
      if (g.tipo === "arrastar" && barra(g.original, final)) {
        setObjetos((l) => l.map((x) => (x.id === g.original.id ? g.original : x)));
        barradoPelaParede();
        return;
      }
      if (final.x !== g.original.x || final.y !== g.original.y || final.w !== g.original.w) salvar(final);
    }
  }
  // 02/12: o clique no traço não apaga na hora — o gesto segue pro fundo
  // (área da borracha). Ao soltar sem ter arrastado, apaga o traço inteiro;
  // arrastando, vale a área (só o pedaço de dentro).
  const tracoClicadoRef = useRef(null);
  function aoClicarTraco(ev, t) {
    if (ferramenta !== "borracha") return;
    tracoClicadoRef.current = t.id;
  }

  // ---- imagens (Mestre)
  const arquivoRef = useRef(null);
  const camadaNovaRef = useRef("token");
  const [enviando, setEnviando] = useState(false);
  // 09/12: Ctrl + V com uma imagem copiada mostra ela para todos, sem pôr no
  // tabuleiro (a imagem é enviada como as outras da Mesa).
  const colarRef = useRef(null);
  colarRef.current = async (ev) => {
    const alvo = ev.target;
    if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable)) return;
    const item = [...(ev.clipboardData?.items || [])].find((i) => i.kind === "file" && /^image\//.test(i.type));
    const arquivo = item?.getAsFile();
    if (!arquivo) return;
    ev.preventDefault();
    setEnviando(true);
    try {
      const { url } = await uploadImagemMesa(arquivo);
      mostrarParaTodos(url, "", null, { origem: "colada" });
    } catch (e) {
      setErro("Não deu pra enviar a imagem colada.");
    } finally {
      setEnviando(false);
    }
  };
  useEffect(() => {
    const colar = (ev) => colarRef.current?.(ev);
    window.addEventListener("paste", colar);
    return () => window.removeEventListener("paste", colar);
  }, []);
  function pedirImagem(camada) {
    camadaNovaRef.current = camada;
    arquivoRef.current?.click();
  }
  async function aoEscolherArquivo(ev) {
    const arquivo = ev.target.files?.[0];
    ev.target.value = "";
    if (!arquivo) return;
    setEnviando(true);
    try {
      const { url, width, height } = await uploadImagemMesa(arquivo);
      const pedido = camadaNovaRef.current;
      if (pedido === "avatar") { colocarToken({ avatarUrl: url }); return; }
      // "mapa" = mapa de fundo inteiro; "mapa-peca" = imagem pequena na
      // camada do mapa (árvore, móvel...); "token"/"gm" = tamanho de token.
      const camada = pedido === "mapa-peca" ? "mapa" : pedido;
      let w;
      let x;
      let y;
      if (pedido === "mapa") {
        w = config.largura; x = 0; y = 0;
      } else {
        w = config.tamanhoGrade * 2;
        const cx = cam.x + tamanho.w / 2 / cam.zoom;
        const cy = cam.y + tamanho.h / 2 / cam.zoom;
        x = encaixarNaGrade(cx - w / 2, config.tamanhoGrade);
        y = encaixarNaGrade(cy - w / 2, config.tamanhoGrade);
      }
      const h = w * (height / width || 1);
      const ordem = camada === "mapa" ? -1000 + mapas.length : proximaOrdem();
      const obj = { id: novoId("i"), tipo: "imagem", ordem, url, x, y, w, h, camada };
      salvar(obj);
      setCamadaAtiva(camada);
      setFerramenta("mover");
      setTimeout(() => setSelecionadoId(obj.id), 0);
    } catch (e) {
      setErro(e.message || "Falhou ao enviar a imagem.");
    } finally {
      setEnviando(false);
    }
  }

  function pontoDaNevoa(ev) {
    return encaixarPonto(paraMundo(ev), config.tamanhoGrade, imaNevoa && config.grade);
  }
  function concluirPoligono(atual = poligonoAtual) {
    const pontos = atual ? fecharPoligono(atual.pontos, 2 / cam.zoom) : null;
    setPoligonoAtual(null);
    setCursorMundo(null);
    if (pontos) salvar({ id: novoId("n"), tipo: atual.modo === "revelar" ? "revelado" : "nevoa", forma: "poligono", ordem: proximaOrdem(), pontos });
  }
  function concluirParede(pontos = paredeAtual) {
    setParedeAtual(null);
    setCursorMundo(null);
    const nova = novaParede({ id: novoId("w"), pontos: pontos || [], ordem: proximaOrdem() });
    if (nova) salvar(nova);
  }
  function alternarPorta(p) {
    if (!gm) return;
    salvar({ ...p, aberta: !p.aberta });
  }
  function desfazerUltimaParede() {
    const ultima = [...paredes].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)).pop();
    if (ultima) apagar(ultima.id);
  }
  useEffect(() => { setParedeAtual(null); }, [ferramenta, modoParede, cenaAtual]);
  useEffect(() => {
    if (!paredeAtual) return undefined;
    function tecla(ev) {
      const alvoTag = ev.target?.tagName;
      if (alvoTag === "INPUT" || alvoTag === "TEXTAREA" || alvoTag === "SELECT") return;
      if (ev.key === "Enter") { ev.preventDefault(); concluirParede(); }
      else if (ev.key === "Escape") { setParedeAtual(null); setCursorMundo(null); }
      else if (ev.key === "Backspace") { ev.preventDefault(); setParedeAtual((pa) => (pa && pa.length > 1 ? pa.slice(0, -1) : null)); }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  function desfazerUltimaNevoa() {
    const ultima = nevoas[nevoas.length - 1];
    if (ultima) apagar(ultima.id);
  }
  // Trocar de ferramenta ou de forma cancela o polígono em construção.
  useEffect(() => { setPoligonoAtual(null); setCursorMundo(null); }, [ferramenta, formaNevoa]);
  // Polígono: Enter fecha, Esc cancela, Backspace tira o último ponto.
  useEffect(() => {
    if (!poligonoAtual) return undefined;
    function tecla(ev) {
      const alvoTag = ev.target?.tagName;
      if (alvoTag === "INPUT" || alvoTag === "TEXTAREA" || alvoTag === "SELECT") return;
      if (ev.key === "Enter") { ev.preventDefault(); concluirPoligono(); }
      else if (ev.key === "Escape") { setPoligonoAtual(null); setCursorMundo(null); }
      else if (ev.key === "Backspace") {
        ev.preventDefault();
        setPoligonoAtual((pa) => (pa && pa.pontos.length > 1 ? { ...pa, pontos: pa.pontos.slice(0, -1) } : null));
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  function cobrirTudo() {
    nevoas.forEach((n) => apagar(n.id));
    salvar({ id: novoId("n"), tipo: "nevoa", forma: "retangulo", ordem: proximaOrdem(), x: 0, y: 0, w: config.largura, h: config.altura });
  }
  function tirarTodaNevoa() {
    if (nevoas.length && window.confirm("Tirar toda a névoa do tabuleiro? Os jogadores vão ver tudo.")) nevoas.forEach((n) => apagar(n.id));
  }

  function mudarConfig(mudanca) {
    salvar({ id: idDaConfig(cenaAtual), tipo: "config", ordem: -9999, ...config, ...mudanca });
  }

  // Delete/Backspace apaga a imagem (ou, 08/12, a área) selecionada; setas
  // andam com ela um quadrado; Enter (ou Espaço)/Esc confirmam ou cancelam a
  // régua do token.
  useEffect(() => {
    function tecla(ev) {
      const alvoTag = ev.target?.tagName;
      if (alvoTag === "INPUT" || alvoTag === "TEXTAREA" || alvoTag === "SELECT" || ev.target?.isContentEditable) return;
      if (regua?.pronta && ev.key === "Enter") { ev.preventDefault(); moverTokenPelaRegua(); return; }
      // 16/12 (Pedro): Espaço também leva o token até a ponta — com a régua
      // pronta ou ainda no meio do arraste (aí encerra o arraste junto).
      if (regua?.tokenId && (ev.key === " " || ev.code === "Space")) {
        ev.preventDefault();
        if (ev.repeat) return;
        if (gestoRef.current?.tipo === "regua") gestoRef.current = null;
        if (regua.fim[0] !== regua.inicio[0] || regua.fim[1] !== regua.inicio[1]) moverTokenPelaRegua();
        return;
      }
      if (regua && ev.key === "Escape") { setRegua(null); return; }
      // 08/12: Esc fecha o pop-up do token e tira a seleção.
      if (ev.key === "Escape" && (tokenAberto || selecionadoId || areaSelId || grupoIds.length)) { setTokenAberto(null); setSelecionadoId(null); setAreaSelId(null); setGrupoIds([]); return; }
      // 16/12: setas andam com o grupo selecionado (Ctrl + zona).
      if (grupoIds.length > 1) {
        const membros = imagens.filter((o) => grupoIds.includes(o.id) && podeMexer(o));
        const passo = config.grade ? config.tamanhoGrade : 10;
        const destinos = membros.map((o) => ({ o, p: moverPorSeta(o, ev.key, passo) }));
        if (destinos.length && destinos[0].p) {
          ev.preventDefault();
          if (destinos.some(({ o, p }) => barra(o, { ...o, ...p }))) { barradoPelaParede(); return; }
          destinos.forEach(({ o, p }) => salvarDepois({ ...o, ...p }));
          return;
        }
      }
      const area = areaSelId ? areasDoPlano.find((a) => a.id === areaSelId) : null;
      if (area && ferramenta === "mover") {
        if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); apagar(area.id); setAreaSelId(null); return; }
        const p = moverPorSeta(area, ev.key, config.grade ? config.tamanhoGrade : 10);
        if (p) { ev.preventDefault(); const dx = p.x - area.x; const dy = p.y - area.y; salvarDepois({ ...area, x: p.x, y: p.y, x2: area.x2 + dx, y2: area.y2 + dy }); }
        return;
      }
      if (!selecionado || !podeMexer(selecionado)) return;
      if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); apagar(selecionado.id); return; }
      const p = moverPorSeta(selecionado, ev.key, config.grade ? config.tamanhoGrade : 10);
      if (p && barra(selecionado, p)) { ev.preventDefault(); barradoPelaParede(); return; }
      if (p) { ev.preventDefault(); salvarDepois({ ...selecionado, ...p }); }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // 08/12: muda na tela na hora e grava no banco 300 ms depois do último
  // toque (setas seguidas viram uma gravação só).
  const depoisRef = useRef({});
  function salvarDepois(objCru) {
    const obj = comCena(objCru, cenaAtual);
    setObjetos((l) => juntarObjeto(l, obj));
    const t = depoisRef.current;
    clearTimeout(t[obj.id]?.timer);
    t[obj.id] = { obj, timer: setTimeout(() => { const ult = t[obj.id]?.obj; delete t[obj.id]; if (ult) tentar(conexao.salvarObjeto(ult)); }, 300) };
  }
  useEffect(() => {
    if (!idExplorado || !visiveisAgora.size) return;
    let novo = false;
    for (const i of visiveisAgora) if (!explorado.has(i)) { novo = true; break; }
    if (!novo) return;
    const junto = new Set([...explorado, ...visiveisAgora]);
    salvarDepois({ id: idExplorado, tipo: "explorado", cena: cenaAtual, ordem: -9000, jogador: idDoJogador(eu), cols: gradeVisao.cols, rows: gradeVisao.rows, celulas: codificarCelulas(junto, totalCelulas) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idExplorado, visiveisAgora, explorado]);
  function moverTokenPelaRegua() {
    const r = regua;
    const o = r?.tokenId ? objetos.find((x) => x.id === r.tokenId) : null;
    setRegua(null);
    if (!o || !podeMexer(o)) return;
    const destino = moverPelaRegua(o, r.inicio, r.fim);
    if (barra(o, destino)) { barradoPelaParede(); return; }
    salvar(destino);
  }

  // 08/12: rodinha do mouse em cima do token selecionado gira o token
  // (15° por "clique" da rodinha; touchpad acumula até dar um passo).
  // Gira na hora na tela e grava no banco 300 ms depois do último giro.
  const giroRef = useRef({ acumulado: 0, timer: null, pendente: null });
  rodaNoTokenRef.current = (ev) => {
    const alvo = ev.target?.closest?.("[data-token-id]");
    if (!alvo || ferramenta !== "mover") return false;
    const o = objetos.find((x) => x.id === alvo.getAttribute("data-token-id"));
    if (!o || o.id !== selecionadoId || !podeMexer(o)) return false;
    const g = giroRef.current;
    const delta = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY;
    // Rodinha de mouse (passo grande): 1 clique = 15°. Touchpad (passos
    // pequenos): acumula; trocar de sentido zera o acumulado.
    let passos = 0;
    if (Math.abs(delta) >= 50) { passos = Math.sign(delta); g.acumulado = 0; }
    else {
      if (Math.sign(delta) !== Math.sign(g.acumulado)) g.acumulado = 0;
      g.acumulado += delta;
      if (Math.abs(g.acumulado) >= 90) { passos = Math.sign(g.acumulado); g.acumulado = 0; }
    }
    if (!passos) return true;
    const base = g.pendente && g.pendente.id === o.id ? g.pendente : o;
    const novo = comCena({ ...base, rot: normalizarGiro((Number(base.rot) || 0) + passos * 15) }, cenaAtual);
    g.pendente = novo;
    setObjetos((l) => juntarObjeto(l, novo));
    clearTimeout(g.timer);
    g.timer = setTimeout(() => { const ult = g.pendente; g.pendente = null; if (ult) tentar(conexao.salvarObjeto(ult)); }, 300);
    return true;
  };

  // Vida e condições do token (Mestre), dentro do pop-up do duplo clique.
  function painelVidaDoToken(t) {
          const ficha = t.fichaId ? (personagens || []).find((p) => p.id === t.fichaId) : null;
          const temVida = !!ficha && Number(ficha.hp?.max) > 0 && !!onAtualizarFicha;
          const ativas = new Set(t.condicoes || []);
          const bt = { padding: "4px 8px", borderRadius: 7, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontSize: 11.5, color: PARCHMENT, fontFamily: "'Spectral', serif", whiteSpace: "nowrap" };
          return (
            <div aria-label="Vida e condições do token" style={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: 6 }}>
              {temVida && (
                <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 10.5, color: MUTED, padding: "0 4px" }}>Vida {ficha.hp.current ?? ficha.hp.max}/{ficha.hp.max}{ficha.hp.superficiais ? ` · ${ficha.hp.superficiais} quebr.` : ""}:</span>
                  <button type="button" onClick={() => ferirToken(t, "superficial")} style={{ ...bt, borderColor: "#D9A441" }}>+ Superficial</button>
                  <button type="button" onClick={() => ferirToken(t, "agravante")} style={{ ...bt, borderColor: EMBER, color: EMBER }}>+ Agravante</button>
                  <button type="button" onClick={() => ferirToken(t, "tirarQuebrado")} title="Desfaz 1 ponto quebrado (correção)" style={bt}>− Quebrado</button>
                  <button type="button" onClick={() => ferirToken(t, "recuperarPonto")} title="Devolve 1 ponto de vida (correção)" style={bt}>+ Ponto</button>
                </div>
              )}
              {gm && !t.fichaId && (
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED }}>
                  <span style={{ padding: "0 4px" }} title="O jogador move este token e fala como ele no chat">Controlado por</span>
                  <select value={t.dono || ""} aria-label="Jogador que controla o token"
                    onChange={(e) => salvar({ ...t, dono: e.target.value || null, ...(e.target.value && camadaDaImagem(t) !== "token" ? { camada: "token" } : {}) })}
                    style={{ flex: 1, minWidth: 80, padding: "3px 6px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12, background: "#fff" }}>
                    <option value="">Ninguém (só o Mestre)</option>
                    {jogadores.map((j) => <option key={j.id} value={j.nome}>{j.nome}</option>)}
                    {t.dono && !jogadores.some((j) => slugJogador(j.nome) === slugJogador(t.dono)) && <option value={t.dono}>{t.dono}</option>}
                  </select>
                </label>
              )}
              {!t.fichaId && (
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED }}>
                  <span style={{ padding: "0 4px" }}>Nome</span>
                  <input value={t.nome || ""} onChange={(e) => salvar({ ...t, nome: e.target.value.slice(0, 40) })} aria-label="Nome do token"
                    style={{ flex: 1, minWidth: 80, padding: "3px 6px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
                </label>
              )}
              {(d20 || t.pv || t.mp || t.sp || t.modeloId || idDaBiblioteca(t.npcId) || !t.dono) && !t.fichaId && (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {/* 29/12 (Pedro): no Point, token sem ficha tem HP, MP e SP. */}
                  {(d20 ? [["pv", "PV"]] : [["pv", "HP"], ["mp", "MP"], ["sp", "SP"]]).map(([k, rot], idx) => {
                    const r = t[k];
                    const mudar = (atual, max) => salvar({ ...t, [k]: { atual, max } });
                    return (
                      <div key={k} aria-label={k === "pv" ? "Pontos de vida do token" : `${rot} do token`} style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", fontSize: 11.5, color: MUTED }}>
                        <span style={{ padding: "0 4px", width: 22 }}>{rot}</span>
                        <button type="button" aria-label={`Tirar 1 ${rot}`} onClick={() => mudar((Number(r?.atual) || 0) - 1, Number(r?.max) || 0)} style={bt}>−1</button>
                        <CampoConta aria-label={`${rot} atual`} valor={r?.atual ?? null} placeholder="atual"
                          onConfirmar={(v) => mudar(v, Number(r?.max) || 0)}
                          style={{ width: 54, padding: "3px 4px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
                        /
                        <input type="number" aria-label={`${rot} máximo`} value={r?.max ?? ""} placeholder="máx"
                          onChange={(e) => { const max = Number(e.target.value) || 0; mudar(r?.atual ?? max, max); }}
                          style={{ width: 54, padding: "3px 4px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
                        <button type="button" aria-label={`Somar 1 ${rot}`} onClick={() => mudar((Number(r?.atual) || 0) + 1, Number(r?.max) || 0)} style={bt}>+1</button>
                        {idx === 0 && (
                          <label style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                            <input type="checkbox" checked={!!t.pvVisivel} onChange={(e) => salvar({ ...t, pvVisivel: e.target.checked })} /> jogadores veem
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div role="group" aria-label="Condições" style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                <span style={{ fontSize: 10.5, color: MUTED, padding: "0 4px" }}>Condições:</span>
                {CONDICOES_DA_MESA.map((c) => (
                  <button key={c.id} type="button" aria-pressed={ativas.has(c.id)} onClick={() => alternarCondicaoDoToken(t, c.id)}
                    style={{ ...bt, padding: "3px 7px", fontSize: 11, background: ativas.has(c.id) ? c.cor : "#fff", color: ativas.has(c.id) ? "#fff" : PARCHMENT, borderColor: c.cor }}>{c.nome}</button>
                ))}
              </div>
            </div>
          );
          }
  // Tamanho, camada, turno e excluir de uma imagem/token.
  function botoesDaImagem(t) {
    return (
      <>
            <BotaoFerramenta titulo="Diminuir" onClick={() => salvar({ ...t, w: Math.max(20, t.w - config.tamanhoGrade), h: Math.max(20, t.w - config.tamanhoGrade) * (t.h / t.w) })}><Minus size={16} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Aumentar" onClick={() => salvar({ ...t, w: t.w + config.tamanhoGrade, h: (t.w + config.tamanhoGrade) * (t.h / t.w) })}><Plus size={16} /></BotaoFerramenta>
            {gm && (
              <>
                <div style={{ width: 1, alignSelf: "stretch", background: LINE, margin: "0 2px" }} />
                <span style={{ fontSize: 10.5, color: MUTED, padding: "0 4px" }}>Mover pra:</span>
                {CAMADAS_IMAGEM.filter((c) => c.id !== camadaDaImagem(t)).map((c) => (
                  <button
                    key={c.id} type="button" title={`Mover pra camada ${c.nome}`}
                    onClick={() => {
                      const id = t.id;
                      salvar({ ...t, camada: c.id, ordem: c.id === "mapa" ? -1000 + mapas.length : proximaOrdem() });
                      setCamadaAtiva(c.id);
                      setTimeout(() => setSelecionadoId(id), 0);
                    }}
                    style={{ padding: "5px 9px", borderRadius: 7, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontSize: 11.5, color: PARCHMENT, fontFamily: "'Spectral', serif" }}
                  >{c.nome}</button>
                ))}
                <div style={{ width: 1, alignSelf: "stretch", background: LINE, margin: "0 2px" }} />
              </>
            )}
            {gm && t.redondo && !iniciativa.entradas.some((e) => e.tokenId === t.id) && (
              <BotaoFerramenta titulo="Pôr na ordem de turno" onClick={() => colocarNaIniciativa(t)}><Swords size={16} /></BotaoFerramenta>
            )}
            <BotaoFerramenta titulo="Excluir (Delete)" perigo onClick={() => apagar(t.id)}><Trash2 size={16} /></BotaoFerramenta>
      </>
    );
  }

  const viewBox = `${cam.x} ${cam.y} ${Math.max(1, tamanho.w) / cam.zoom} ${Math.max(1, tamanho.h) / cam.zoom}`;
  const cursor = ferramenta === "texto" ? "text" : ferramenta === "area" || ferramenta === "ping" || ferramenta === "efeito" ? "crosshair" : ferramenta === "regua" || ferramenta === "lapis" || ferramenta === "nevoa" || ferramenta === "revelar" || ferramenta === "parede" ? "crosshair" : ferramenta === "mao" ? (gestoRef.current ? "grabbing" : "grab") : ferramenta === "borracha" ? "crosshair" : "default";
  const online = status === "SUBSCRIBED";

  function desenharImagem(o) {
    const sel = o.id === selecionadoId || grupoIds.includes(o.id);
    if (o.redondo) {
      const r = Math.min(o.w, o.h) / 2;
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      const mexe = ferramenta === "mover" && podeMexer(o);
      const clipId = `clip-${o.id}`;
      const borda = camadaDaImagem(o) === "gm" ? PURPLE : o.npcId ? BRASS : o.dono ? "#2F8577" : PANEL;
      const morto = tokenDerrotado(o);
      return (
        <g key={o.id} opacity={camadaDaImagem(o) === "gm" ? 0.85 : 1}
          pointerEvents="visiblePainted"
          style={{ cursor: ferramenta !== "mover" ? "inherit" : mexe ? "move" : "pointer" }}
          onPointerDown={(ev) => aoApertarImagem(ev, o)}
          onPointerEnter={(ev) => { if (ev.pointerType === "mouse") setPreviaId(o.id); }}
          onPointerLeave={() => setPreviaId((id) => (id === o.id ? null : id))}
          data-token-id={o.id} data-derrotado={morto ? "sim" : undefined}
        >
          <defs><clipPath id={clipId}><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
          <circle cx={cx} cy={cy} r={r} fill={PANEL_2} />
          {/* 08/12: rotação (rodinha do mouse no token selecionado) gira só o retrato. */}
          <g transform={girarToken(o) ? `rotate(${girarToken(o)} ${cx} ${cy})` : undefined} data-rot={girarToken(o)} style={morto ? { filter: "grayscale(1) brightness(0.8)", opacity: 0.75 } : undefined}>
            {o.url
              ? <image href={o.url} x={cx - r} y={cy - r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
              : <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={r * 0.8} fontFamily="'Cinzel', serif" fontWeight={700} fill={MUTED}>{iniciais(o.nome)}</text>}
          </g>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={sel ? PURPLE : morto ? "#6B6B6B" : borda} strokeWidth={Math.max(3, r * 0.09)} />
          {morto && (
            <g pointerEvents="none" data-x-derrotado>
              <title>Derrotado (PV 0)</title>
              {[[-1, -1, 1, 1], [-1, 1, 1, -1]].map(([a, b, c2, d], k) => (
                <line key={k} x1={cx + a * r * 0.62} y1={cy + b * r * 0.62} x2={cx + c2 * r * 0.62} y2={cy + d * r * 0.62} stroke={EMBER} strokeWidth={Math.max(4, r * 0.16)} strokeLinecap="round" opacity={0.9} />
              ))}
            </g>
          )}
          {entradaDaVez?.tokenId === o.id && (
            <circle cx={cx} cy={cy} r={r + Math.max(4, r * 0.14)} fill="none" stroke={BRASS} strokeWidth={Math.max(3, r * 0.1)}
              strokeDasharray={`${r * 0.35} ${r * 0.18}`} pointerEvents="none" data-vez="sim" style={{ animation: "mesaVez 1.4s ease-in-out infinite" }} />
          )}
          {condicoesDoToken(o, CONDICOES_DA_MESA).map((c, i) => {
            const ang = (-50 + i * 28) * (Math.PI / 180);
            const rc = Math.max(7, r * 0.2);
            const px = cx + Math.cos(ang) * (r + rc * 0.2);
            const py = cy + Math.sin(ang) * (r + rc * 0.2);
            return (
              <g key={c.id} pointerEvents="none" data-condicao={c.id}>
                <title>{c.nome}</title>
                <circle cx={px} cy={py} r={rc} fill={c.cor} stroke={PANEL} strokeWidth={Math.max(1.5, rc * 0.18)} />
                <text x={px} y={py} textAnchor="middle" dominantBaseline="central" fontSize={rc * 1.1} fontFamily="'Cinzel', serif" fontWeight={700} fill="#fff">{c.letra}</text>
              </g>
            );
          })}
          {/* 08/12: barras de recurso em cima do token (DoD: PV, PE, Catarse;
              Point: HP, MP, SP). Ficha do DoD: todos veem; ficha do Point: o
              Mestre e o dono; token sem ficha: o Mestre, ou todos se marcado. */}
          {(() => {
            const ficha = o.fichaId ? (personagens || []).find((p) => p.id === o.fichaId) : null;
            const ve = ficha ? (d20 || podeVerVida(o, { gm, minhas })) : (gm || o.pvVisivel || ehTokenDeNpcDoJogador(o, euValido ? eu : ""));
            if (!ve) return null;
            const barras = barrasDoToken(o, ficha, { d20 });
            if (!barras.length) return null;
            const larg = r * 2;
            const alt = Math.max(5, r * 0.17);
            const vao = Math.max(2, r * 0.05);
            const x0 = cx - larg / 2;
            const base = cy - r - Math.max(4, r * 0.1);
            const coresPontos = { quebrado: "#D9A441", perdido: "#FFFFFF2E" };
            return (
              <g pointerEvents="none" data-barras={barras.map((x) => `${x.id}:${x.atual}/${x.max}`).join(" ")}>
                <rect x={x0 - 2} y={base - barras.length * (alt + vao) - 2 + vao} width={larg + 4} height={barras.length * (alt + vao) - vao + 4} rx={3} fill="#2B2116AA" />
                {barras.map((bx, i) => {
                  const y0 = base - (barras.length - i) * (alt + vao) + vao;
                  const segs = bx.pontos || (bx.max <= 12 ? Array.from({ length: bx.max }, (_, k) => (k < bx.atual ? "cheio" : "vazio")) : null);
                  if (segs) {
                    const gap = Math.min(1.5, larg / segs.length / 5);
                    const seg = (larg - gap * (segs.length - 1)) / segs.length;
                    return (
                      <g key={bx.id} data-barra={bx.id}>
                        <title>{`${bx.rotulo} ${bx.atual}/${bx.max}`}</title>
                        {segs.map((t, k) => <rect key={k} x={x0 + k * (seg + gap)} y={y0} width={seg} height={alt} rx={1} fill={t === "cheio" || t === "inteiro" ? bx.cor : t === "vazio" ? "#FFFFFF2E" : coresPontos[t]} />)}
                      </g>
                    );
                  }
                  const f = bx.max ? bx.atual / bx.max : 0;
                  const cor = bx.id === "pv" ? (f > 0.5 ? "#3F8F4E" : f > 0.25 ? "#D9A441" : EMBER) : bx.cor;
                  return (
                    <g key={bx.id} data-barra={bx.id}>
                      <title>{`${bx.rotulo} ${bx.atual}/${bx.max}`}</title>
                      <rect x={x0} y={y0} width={larg} height={alt} rx={1} fill="#FFFFFF2E" />
                      <rect x={x0} y={y0} width={larg * f} height={alt} rx={1} fill={cor} />
                    </g>
                  );
                })}
              </g>
            );
          })()}
          {o.nome && (
            <g pointerEvents="none">
              <rect x={cx - Math.max(r, o.nome.length * r * 0.17)} y={cy + r + 2} width={Math.max(r, o.nome.length * r * 0.17) * 2} height={r * 0.5} rx={r * 0.12} fill="#2B2116CC" />
              <text x={cx} y={cy + r + 2 + r * 0.25} textAnchor="middle" dominantBaseline="central" fontSize={r * 0.3} fontFamily="'Spectral', serif" fill={PANEL}>{o.nome}</text>
            </g>
          )}
          {sel && (
            <rect
              x={o.x + o.w - 7 / cam.zoom} y={o.y + o.h - 7 / cam.zoom} width={14 / cam.zoom} height={14 / cam.zoom}
              fill={PANEL} stroke={PURPLE} strokeWidth={2 / cam.zoom} style={{ cursor: "nwse-resize" }}
              onPointerDown={(ev) => aoApertarAlca(ev, o)}
            />
          )}
        </g>
      );
    }
    return (
      <g key={o.id}>
        <image
          href={o.url} x={o.x} y={o.y} width={o.w} height={o.h} preserveAspectRatio="none"
          opacity={camadaDaImagem(o) === "gm" ? 0.8 : 1}
          pointerEvents={ferramenta === "mover" ? "visiblePainted" : "none"}
          style={{ cursor: ferramenta === "mover" && podeMexer(o) ? "move" : "inherit" }}
          onPointerDown={(ev) => aoApertarImagem(ev, o)}
        />
        {camadaDaImagem(o) === "gm" && !sel && (
          <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="none" stroke={PURPLE} strokeWidth={1.5 / cam.zoom} strokeDasharray={`${3 / cam.zoom} ${3 / cam.zoom}`} pointerEvents="none" />
        )}
        {sel && (
          <>
            <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="none" stroke={PURPLE} strokeWidth={2 / cam.zoom} strokeDasharray={`${6 / cam.zoom} ${4 / cam.zoom}`} pointerEvents="none" />
            <rect
              x={o.x + o.w - 7 / cam.zoom} y={o.y + o.h - 7 / cam.zoom} width={14 / cam.zoom} height={14 / cam.zoom}
              fill={PANEL} stroke={PURPLE} strokeWidth={2 / cam.zoom} style={{ cursor: "nwse-resize" }}
              onPointerDown={(ev) => aoApertarAlca(ev, o)}
            />
          </>
        )}
      </g>
    );
  }

  return (
    <div ref={layoutRef} className="mesa-layout" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 340px", gap: 12, height: alturaMesa ? `${alturaMesa}px` : "calc(100vh - 210px)", minHeight: 420 }}>
      <BandejaDeDados cor={corDado} aoMudarCor={(c) => setCorDado(salvarCorDoDado(c))}
        aoRolar={(expr) => { const r = rolarExpressao(expr); if (r) publicar(mensagemDeRolagem(autor, r, { rotulo: "", ...opcoesMsg("") })); }} />
      <style>{`
        @keyframes mesaEntrada { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
        .mesa-msg-apagar { opacity: 0; transition: opacity 0.15s; } .mesa-msg:hover .mesa-msg-apagar, .mesa-msg-apagar:focus-visible { opacity: 1; } @media (hover: none) { .mesa-msg-apagar { opacity: 0.55; } }
        @keyframes mesaDado { 0% { transform: rotate(0deg) translateY(0); } 30% { transform: rotate(-14deg) translateY(-3px); } 70% { transform: rotate(12deg) translateY(1px); } 100% { transform: rotate(0deg) translateY(0); } }
        .mesa-dado:hover { transform: translateY(-1px); box-shadow: 0 2px 6px #2B211633; }
        @keyframes mesaDadoPouso { from { transform: scale(1.25); } to { transform: scale(1); } }
        .mesa-botao svg { width: var(--mesa-icone, 22px); height: var(--mesa-icone, 22px); }
        .mesa-barra-ferramentas[data-duas="sim"] { display: grid !important; grid-template-columns: repeat(2, var(--mesa-botao, 46px)); align-content: start; }
        .mesa-barra-ferramentas[data-duas="sim"] > div { grid-column: 1 / -1; }
        .mesa-hud span, .mesa-hud label, .mesa-hud input, .mesa-hud select, .mesa-hud button:not(.mesa-botao) { font-size: 13px !important; }
        .mesa-hud input { min-height: 26px; }
        @keyframes mesaRolaEntra { 0% { transform: translate(-160px, -60px) rotate(-620deg) scale(0.5); opacity: 0; } 55% { opacity: 1; } 75% { transform: translate(8px, 4px) rotate(18deg) scale(1.08); } 100% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; } }
        @keyframes mesaRolaTotal { 0% { transform: scale(0.4); opacity: 0; } 70% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes mesaRolaSai { from { opacity: 1; } to { opacity: 0; } }
        @keyframes mesaVez { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
        @media (max-width: 900px) { .mesa-layout { grid-template-columns: 1fr !important; height: auto !important; padding-bottom: 72px; } .mesa-tabuleiro { height: 70vh; height: 70svh; flex: none !important; } .mesa-chat { height: auto !important; min-width: 0; } .mesa-chat-lista { flex: none !important; height: 42vh; height: 42svh; min-height: 200px; } }
        @media (max-width: 640px) {
          .mesa-camadas .mesa-rotulo, .mesa-status .mesa-rotulo { display: none; }
          .mesa-camadas { padding: 4px !important; } .mesa-camadas button { padding: 6px 8px !important; }
          .mesa-status { padding: 6px !important; left: auto !important; right: 10px; bottom: 64px !important; }
          [data-popup-token="tela-cheia"] > div > div { width: 100% !important; }
          .mesa-zoom-config { display: none !important; }
          .mesa-barra-zoom { max-width: none !important; min-width: 0 !important; flex-wrap: nowrap !important; }
          .mesa-painel-lateral { width: auto !important; right: 10px; max-height: calc(100% - 20px) !important; }
          .mesa-chat textarea { min-width: 0; }
        }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", gap: 6, minHeight: 0, minWidth: 0 }}>
      <BarraDePlanos
        gm={gm} cenas={cenas} cenaAtual={cenaAtual} cenaJogadores={cenaJogadores} objetos={objetos} jogadores={jogadores}
        aoVer={verCena} aoNova={novaCena} aoMontarMansao={montarMansao} aoRenomear={renomearCena} aoExcluir={excluirCena}
        aoMoverJogador={moverJogador} aoLevarTodos={levarTodos}
        aoReordenar={reordenarCena} aoDuplicar={duplicarPlano} aoOcultar={alternarOculto} aoPuxarCamera={puxarCamera}
      />
      {/* Tabuleiro */}
      <div
        ref={areaRef} className="mesa-tabuleiro"
        onPointerDown={aoApertar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}
        onDoubleClick={() => { if (poligonoAtual) concluirPoligono(); if (paredeAtual) concluirParede(); }}
        onDragOver={(ev) => { if (gm && [...(ev.dataTransfer?.types || [])].includes(TIPO_ARRASTO_BIBLIOTECA)) { ev.preventDefault(); ev.dataTransfer.dropEffect = "copy"; } }}
        onDrop={soltarDaBiblioteca}
        style={{ position: "relative", flex: 1, minHeight: 0, borderRadius: 10, overflow: "hidden", border: `1px solid ${LINE}`, background: "#CDBF9C", cursor, touchAction: "none", userSelect: "none" }}
      >
        <svg width="100%" height="100%" viewBox={viewBox} style={{ display: "block" }}>
          <defs>
            {/* 08/12: a grade fica por cima do mapa e precisa aparecer em foto:
                em cima das imagens da camada Mapa usa traço duplo (claro +
                escuro); no resto da Mesa continua discreta. Cada quadrado
                desenha as quatro bordas (metade de cada linha), pra linha
                grossa não sair cortada. */}
            {(() => {
              const g = config.tamanhoGrade;
              const d = `M 0 0 H ${g} M 0 ${g} H ${g} M 0 0 V ${g} M ${g} 0 V ${g}`;
              return (
                <>
                  <pattern id="mesa-grade" width={g} height={g} patternUnits="userSpaceOnUse">
                    <path d={d} fill="none" stroke="#1E160C" strokeOpacity={0.22} strokeWidth={1.4} />
                  </pattern>
                  <pattern id="mesa-grade-forte" width={g} height={g} patternUnits="userSpaceOnUse">
                    <path d={d} fill="none" stroke="#FFF6E0" strokeOpacity={0.45} strokeWidth={3.2} />
                    <path d={d} fill="none" stroke="#1E160C" strokeOpacity={0.6} strokeWidth={1.6} />
                  </pattern>
                  <clipPath id="mesa-grade-mapas">
                    {mapas.map((m) => <rect key={m.id} x={m.x} y={m.y} width={m.w} height={m.h} />)}
                  </clipPath>
                </>
              );
            })()}
          </defs>
          <rect x={0} y={0} width={config.largura} height={config.altura} fill={MESA_FUNDO} />
          {mapas.map(desenharImagem)}
          {config.grade && <rect x={0} y={0} width={config.largura} height={config.altura} fill="url(#mesa-grade)" pointerEvents="none" />}
          {config.grade && mapas.length > 0 && <rect x={0} y={0} width={config.largura} height={config.altura} fill="url(#mesa-grade-forte)" clipPath="url(#mesa-grade-mapas)" pointerEvents="none" data-grade-forte />}
          <rect x={0} y={0} width={config.largura} height={config.altura} fill="none" stroke="#2B211655" strokeWidth={3} pointerEvents="none" />
          {tracos.map((t) => (
            <path
              key={t.id} d={caminhoDoTraco(t.pontos)} fill="none" stroke={t.cor} strokeWidth={t.largura} strokeLinecap="round" strokeLinejoin="round"
              style={{ cursor: ferramenta === "borracha" ? "pointer" : "inherit" }}
              pointerEvents={ferramenta === "borracha" ? "stroke" : "none"}
              onPointerDown={(ev) => aoClicarTraco(ev, t)}
            />
          ))}
          {/* 15/12: paredes (só o Mestre vê) e portas (todos veem; o Mestre abre e fecha). */}
          {(() => {
            const g = config.tamanhoGrade;
            const fina = Math.max(3 / cam.zoom, g * 0.05);
            const pts = (l) => l.map((q) => q.join(",")).join(" ");
            const clicavel = gm && (ferramenta === "mover" || (ferramenta === "parede" && modoParede !== "apagar"));
            return (
              <g data-paredes>
                {gm && paredes.filter((p) => !p.porta).map((p) => (
                  <polyline key={p.id} data-parede={p.id} points={pts(p.pontos)} fill="none" stroke="#C0392B" strokeOpacity={0.85} strokeWidth={fina * 1.4} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
                ))}
                {paredes.filter((p) => p.porta).map((p) => {
                  const [mx, my] = meioDaPorta(p);
                  const [[ax, ay], [bx, by]] = p.pontos;
                  return (
                    <g key={p.id} data-porta={p.aberta ? "aberta" : "fechada"}>
                      <line x1={ax} y1={ay} x2={bx} y2={by} stroke={p.aberta ? "#8B5E34" : "#5A3A1A"} strokeOpacity={p.aberta ? 0.55 : 1}
                        strokeWidth={p.aberta ? fina * 0.8 : g * 0.16} strokeDasharray={p.aberta ? `${g * 0.12} ${g * 0.1}` : undefined} strokeLinecap="butt" pointerEvents="none" />
                      {gm && (
                        <circle cx={mx} cy={my} r={g * 0.17} fill={p.aberta ? "#F3E7CC" : "#8B5E34"} stroke="#3A2410" strokeWidth={fina * 0.6}
                          style={{ cursor: clicavel ? "pointer" : "inherit" }} pointerEvents={clicavel ? "all" : "none"}
                          onPointerDown={(ev) => { if (!clicavel || ev.button !== 0) return; ev.stopPropagation(); alternarPorta(p); }}>
                          <title>{p.aberta ? "Porta aberta — clique para fechar" : "Porta fechada — clique para abrir"}</title>
                        </circle>
                      )}
                    </g>
                  );
                })}
                {gm && paredeAtual && (
                  <g pointerEvents="none">
                    <polyline points={pts(cursorMundo ? [...paredeAtual, cursorMundo] : paredeAtual)} fill="none" stroke={modoParede === "porta" ? "#8B5E34" : "#C0392B"} strokeWidth={fina * 1.4} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />
                    {paredeAtual.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={5 / cam.zoom} fill="#C0392B" />)}
                  </g>
                )}
              </g>
            );
          })()}
          {regua && (() => {
            const { inicio: a, fim: b } = regua;
            const d = medirDistancia(a, b, config);
            const texto = textoDistancia(d);
            const fs = 14 / cam.zoom;
            const mx = (a[0] + b[0]) / 2;
            const my = (a[1] + b[1]) / 2 - 18 / cam.zoom;
            const larg = texto.length * fs * 0.56 + 14 / cam.zoom;
            return (
              <g pointerEvents="none" aria-label={`Distância: ${texto}`}>
                {regua.tokenId && (() => {
                  const o = objetos.find((x) => x.id === regua.tokenId);
                  if (!o) return null;
                  const rr = Math.min(o.w, o.h) / 2;
                  const d0 = [o.x + o.w / 2 - a[0], o.y + o.h / 2 - a[1]];
                  return <circle data-regua-destino cx={b[0] + d0[0]} cy={b[1] + d0[1]} r={rr} fill={`${PURPLE}22`} stroke={PURPLE} strokeWidth={2 / cam.zoom} strokeDasharray={`${6 / cam.zoom} ${4 / cam.zoom}`} />;
                })()}
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={PURPLE} strokeWidth={3 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} strokeLinecap="round" />
                <circle cx={a[0]} cy={a[1]} r={5 / cam.zoom} fill={PURPLE} />
                <circle cx={b[0]} cy={b[1]} r={5 / cam.zoom} fill={PANEL} stroke={PURPLE} strokeWidth={2 / cam.zoom} />
                <rect x={mx - larg / 2} y={my - fs * 0.8} width={larg} height={fs * 1.6} rx={6 / cam.zoom} fill={PARCHMENT} opacity={0.9} />
                <text x={mx} y={my} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontFamily="'IBM Plex Mono', monospace" fill={PANEL} data-regua="texto">{texto}</text>
              </g>
            );
          })()}
          {caixaSel && (() => {
            const area = retanguloDeArraste(caixaSel.inicio, caixaSel.fim, 0, config);
            if (!area) return null;
            return <rect pointerEvents="none" data-caixa-selecao x={area.x} y={area.y} width={area.w} height={area.h} fill={`${PURPLE}18`} stroke={PURPLE} strokeWidth={2 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />;
          })()}
          {areaApagar && (() => {
            const area = retanguloDeArraste(areaApagar.inicio, areaApagar.fim, 0, config);
            if (!area) return null;
            const alvos = tracos.filter((t) => tracoTocaRetangulo(t.pontos, area));
            return (
              <g pointerEvents="none">
                {alvos.flatMap((t) => cortarTracoNoRetangulo(t.pontos, area).dentro.map((pontos, i) => (
                  <path key={`x-${t.id}-${i}`} d={caminhoDoTraco(pontos)} fill="none" stroke={EMBER} strokeOpacity={0.55} strokeWidth={(t.largura || 5) + 6 / cam.zoom} strokeLinecap="round" strokeLinejoin="round" data-borracha="trecho" />
                )))}
                <rect x={area.x} y={area.y} width={area.w} height={area.h} fill={`${EMBER}18`} stroke={EMBER} strokeWidth={2 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />
              </g>
            );
          })()}
          {/* 07/12: áreas de efeito (abaixo dos tokens) */}
          {areasDoPlano.map((a) => {
            const r = medirDistanciaArea([a.x, a.y], [a.x2, a.y2], { tamanhoGrade: config.tamanhoGrade, metrosPorQuadrado: config.metrosPorQuadrado });
            const apaga = ferramenta === "borracha";
            return (
              <g key={a.id} data-area={a.forma} data-area-selecionada={a.id === areaSelId ? "sim" : undefined}>
                <path d={caminhoDaArea(a, config.tamanhoGrade)} fill={`${a.cor}33`} stroke={a.cor} strokeWidth={(a.id === areaSelId ? 4 : 2) / cam.zoom}
                  strokeDasharray={a.id === areaSelId ? `${10 / cam.zoom} ${6 / cam.zoom}` : undefined}
                  style={{ cursor: apaga ? "pointer" : ferramenta === "mover" ? "move" : "inherit" }}
                  pointerEvents={apaga || ferramenta === "mover" ? "all" : "none"}
                  onPointerDown={(ev) => {
                    if (apaga) { ev.stopPropagation(); apagar(a.id); return; }
                    if (ferramenta !== "mover" || ev.button !== 0) return;
                    ev.stopPropagation();
                    setAreaSelId(a.id); setSelecionadoId(null);
                    gestoRef.current = { tipo: "moverArea", inicio: paraMundo(ev), original: a };
                    areaRef.current.setPointerCapture?.(ev.pointerId);
                  }} />
                <text x={a.x2} y={a.y2} dy={-8 / cam.zoom} textAnchor="middle" fontSize={Math.max(12 / cam.zoom, 14)} fontFamily="'IBM Plex Mono', monospace" fill={a.cor} pointerEvents="none"
                  stroke="#fff" strokeWidth={3 / cam.zoom} paintOrder="stroke">{`${String(r.metros).replace(".", ",")} m`}</text>
              </g>
            );
          })}
          {areaAtual && (() => {
            const prev = { ...areaAtual, forma: formaArea, cor };
            const r = medirDistanciaArea([prev.x, prev.y], [prev.x2, prev.y2], { tamanhoGrade: config.tamanhoGrade, metrosPorQuadrado: config.metrosPorQuadrado });
            return (
              <g pointerEvents="none">
                <path d={caminhoDaArea(prev, config.tamanhoGrade)} fill={`${cor}2A`} stroke={cor} strokeWidth={2 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />
                <text x={prev.x2} y={prev.y2} dy={-8 / cam.zoom} textAnchor="middle" fontSize={Math.max(12 / cam.zoom, 14)} fontFamily="'IBM Plex Mono', monospace" fill={cor} stroke="#fff" strokeWidth={3 / cam.zoom} paintOrder="stroke">{`${String(r.metros).replace(".", ",")} m`}</text>
              </g>
            );
          })()}
          {tracoAtual && <path d={caminhoDoTraco(tracoAtual)} fill="none" stroke={cor} strokeWidth={largura} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} pointerEvents="none" />}
          {tokens.map(desenharImagem)}
          {marcadoresDescritor.map(desenharMarcadorDescritor)}
          {/* 07/12: texto no tabuleiro */}
          {textosDoPlano.map((t) => (
            <text key={t.id} x={t.x} y={t.y} fontSize={t.tamanho} fill={t.cor} fontFamily="'Spectral', serif" fontWeight={600} dominantBaseline="middle"
              stroke="#F3E9D2" strokeWidth={Math.max(2, t.tamanho * 0.12)} paintOrder="stroke" data-texto-mesa={t.texto}
              style={{ cursor: ferramenta === "borracha" ? "pointer" : ferramenta === "mover" ? "move" : "inherit", userSelect: "none" }}
              pointerEvents={ferramenta === "borracha" || ferramenta === "mover" ? "all" : "none"}
              onPointerDown={(ev) => {
                if (ferramenta === "borracha") { ev.stopPropagation(); apagar(t.id); return; }
                if (ferramenta !== "mover" || ev.button !== 0) return;
                ev.stopPropagation();
                const [x, y] = paraMundo(ev);
                gestoRef.current = { tipo: "arrastar", id: t.id, dx: x - t.x, dy: y - t.y, original: t };
                areaRef.current.setPointerCapture?.(ev.pointerId);
              }}>{t.texto}</text>
          ))}
          {/* 22/12: efeitos animados (abaixo da visão e da névoa: o jogador não vê o que está escondido) */}
          {comEfeitos && (
            <CamadaDeEfeitos
              efeitos={[...efeitosFixosDoPlano(objetosCena), ...efeitosVoo.filter((e) => (e.cena || CENA_PRINCIPAL) === cenaAtual)]}
              g={config.tamanhoGrade} apagavel={gm && (ferramenta === "borracha" || (ferramenta === "efeito" && fxForma === "area"))} onApagar={apagar} />
          )}
          {comEfeitos && fxAtual && (() => {
            const el = ELEMENTOS_FX_POR_ID[fxElemento];
            const r = Math.hypot(fxAtual.x2 - fxAtual.x, fxAtual.y2 - fxAtual.y);
            return (
              <g pointerEvents="none" data-fx-previa={fxForma}>
                {fxForma === "area"
                  ? <circle cx={fxAtual.x} cy={fxAtual.y} r={Math.max(config.tamanhoGrade * 0.5, r)} fill={`${el.cores[2]}22`} stroke={el.cores[2]} strokeWidth={2 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />
                  : <line x1={fxAtual.x} y1={fxAtual.y} x2={fxAtual.x2} y2={fxAtual.y2} stroke={el.cores[2]} strokeWidth={3 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />}
              </g>
            );
          })()}
          {/* 15/12: visão dinâmica do jogador (plano com paredes) */}
          {!gm && paredes.length > 0 && (
            <>
              <mask id="mesa-visao" maskUnits="userSpaceOnUse" x={-30} y={-30} width={config.largura + 60} height={config.altura + 60}>
                <rect x={-30} y={-30} width={config.largura + 60} height={config.altura + 60} fill="white" />
                {caminhoExplorado && <path d={caminhoExplorado} fill="black" />}
                {poligonosVisao.map((v) => <polygon key={v.id} points={v.pontos.map((p) => p.join(",")).join(" ")} fill="black" />)}
              </mask>
              {caminhoExplorado && (
                <>
                  <mask id="mesa-memoria" maskUnits="userSpaceOnUse" x={-30} y={-30} width={config.largura + 60} height={config.altura + 60}>
                    <path d={caminhoExplorado} fill="white" />
                    {poligonosVisao.map((v) => <polygon key={v.id} points={v.pontos.map((p) => p.join(",")).join(" ")} fill="black" />)}
                  </mask>
                  <g mask="url(#mesa-memoria)" pointerEvents="none" data-memoria={explorado.size}>
                    <rect x={0} y={0} width={config.largura} height={config.altura} fill="#2A241D" />
                    {mapas.map((o) => <image key={o.id} href={o.url} x={o.x} y={o.y} width={o.w} height={o.h} preserveAspectRatio="none" />)}
                    <rect x={0} y={0} width={config.largura} height={config.altura} fill="#0E0C0A" opacity={0.58} />
                  </g>
                </>
              )}
              <rect x={-30} y={-30} width={config.largura + 60} height={config.altura + 60} mask="url(#mesa-visao)" pointerEvents="none" fill="#0E0C0A" data-visao={poligonosVisao.length} />
            </>
          )}
          {gm && paredes.length > 0 && visaoDoSelecionado && (
            <polygon points={visaoDoSelecionado.map((p) => p.join(",")).join(" ")} fill="#F3E9D214" stroke={BRASS} strokeWidth={2 / cam.zoom}
              strokeDasharray={`${8 / cam.zoom} ${6 / cam.zoom}`} pointerEvents="none" data-visao-gm="1" />
          )}
          {/* 07/12: pings */}
          {pings.filter((p) => (p.cena || CENA_PRINCIPAL) === cenaAtual).map((p, i) => {
            const idade = Math.min(1, (Date.now() - (p.t || 0)) / DURACAO_PING);
            const base = 18 / cam.zoom;
            return (
              <g key={`${p.t}-${i}`} pointerEvents="none" data-ping="sim" opacity={1 - idade}>
                <circle cx={p.x} cy={p.y} r={base * (1 + idade * 3)} fill="none" stroke={p.cor || BRASS} strokeWidth={4 / cam.zoom} />
                <circle cx={p.x} cy={p.y} r={base * 0.45} fill={p.cor || BRASS} />
                {p.autor && <text x={p.x} y={p.y - base * 1.6} textAnchor="middle" fontSize={13 / cam.zoom} fill={p.cor || BRASS} stroke="#fff" strokeWidth={3 / cam.zoom} paintOrder="stroke">{p.autor}</text>}
              </g>
            );
          })}
          {/* Névoa: máscara com os retângulos na ordem (cobrir = branco,
              revelar = preto). Jogador: opaca, esconde tudo embaixo; Mestre:
              semitransparente, pra ver o que está coberto. */}
          {nevoas.length > 0 && (
            <>
              <mask id="mesa-nevoa" maskUnits="userSpaceOnUse" x={0} y={0} width={config.largura} height={config.altura}>
                <rect x={0} y={0} width={config.largura} height={config.altura} fill="black" />
                {nevoas.map((n) => <FormaNevoa key={n.id} n={n} fill={n.tipo === "revelado" ? "black" : "white"} />)}
              </mask>
              <rect
                x={0} y={0} width={config.largura} height={config.altura} mask="url(#mesa-nevoa)" pointerEvents="none"
                fill={gm ? "#2B2116" : "#1E1A14"} opacity={gm ? 0.42 : 1} data-nevoa="1"
              />
            </>
          )}
          {retanguloAtual && (() => {
            const revelar = retanguloAtual.modo === "revelar";
            const estilo = {
              pointerEvents: "none", fill: revelar ? "#F3E9D255" : "#2B211655", stroke: revelar ? BRASS : PARCHMENT,
              strokeWidth: 2 / cam.zoom, strokeDasharray: `${8 / cam.zoom} ${5 / cam.zoom}`,
            };
            if (retanguloAtual.forma === "circulo") {
              const c = circuloDeArraste(retanguloAtual.inicio, retanguloAtual.fim, 0);
              return c ? <circle cx={c.cx} cy={c.cy} r={c.r} style={estilo} /> : null;
            }
            const r = retanguloDeArraste(retanguloAtual.inicio, retanguloAtual.fim, 0, config);
            return r ? <rect x={r.x} y={r.y} width={r.w} height={r.h} style={estilo} /> : null;
          })()}
          {poligonoAtual && poligonoAtual.pontos.length > 0 && (() => {
            const revelar = poligonoAtual.modo === "revelar";
            const corLinha = revelar ? BRASS : PARCHMENT;
            const pts = cursorMundo ? [...poligonoAtual.pontos, cursorMundo] : poligonoAtual.pontos;
            const perto = cursorMundo && poligonoAtual.pontos.length >= 3 && pontosPerto(cursorMundo, poligonoAtual.pontos[0], 14 / cam.zoom);
            return (
              <g pointerEvents="none">
                {pts.length >= 3 && <polygon points={pts.map((p) => p.join(",")).join(" ")} fill={revelar ? "#F3E9D244" : "#2B211644"} stroke="none" />}
                <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={corLinha} strokeWidth={2.5 / cam.zoom} strokeDasharray={`${8 / cam.zoom} ${5 / cam.zoom}`} />
                {poligonoAtual.pontos.map((p, i) => (
                  <circle key={i} cx={p[0]} cy={p[1]} r={(i === 0 ? (perto ? 11 : 8) : 5) / cam.zoom}
                    fill={i === 0 ? (perto ? PURPLE : PANEL) : corLinha} stroke={PURPLE} strokeWidth={2 / cam.zoom} />
                ))}
              </g>
            );
          })()}
          {/* Camada do Mestre: por cima da névoa, só na tela do Mestre. */}
          {imagensMestre.map(desenharImagem)}
        </svg>

        {/* Ferramentas (vertical, à esquerda) */}
        {/* 02/12: em tela baixa a barra não passa do tabuleiro — fica acima
            do aviso "Ao vivo" e rola (todos os botões continuam alcançáveis). */}
        <div ref={barraEsqRef} className="mesa-barra-ferramentas mesa-hud" style={{ ...barraFlutuante, top: 10, left: 10, flexDirection: "column", maxHeight: "calc(100% - 64px)", overflowY: "auto", overflowX: "hidden", scrollbarWidth: "thin", overscrollBehavior: "contain" }} onPointerDown={(e) => e.stopPropagation()}>
          <BotaoFerramenta titulo="Selecionar e mover (arraste o fundo pra mover a tela). Ctrl + clique num token ou imagem mostra ela para todos; Ctrl + V mostra uma imagem copiada" ativo={ferramenta === "mover"} onClick={() => setFerramenta("mover")}><MousePointer2 size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Mover a tela" ativo={ferramenta === "mao"} onClick={() => setFerramenta("mao")}><Hand size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Régua: arraste para medir a distância" ativo={ferramenta === "regua"} onClick={() => setFerramenta("regua")}><Ruler size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Desenhar" ativo={ferramenta === "lapis"} onClick={() => setFerramenta("lapis")}><Pencil size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Borracha: clique num traço pra apagar ele inteiro, ou arraste pra apagar só o pedaço dentro da área" ativo={ferramenta === "borracha"} onClick={() => setFerramenta("borracha")}><Eraser size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Texto: clique no tabuleiro pra escrever (a borracha apaga)" ativo={ferramenta === "texto"} onClick={() => setFerramenta("texto")}><Type size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Área de efeito: arraste do centro/origem (círculo, cone, linha, quadrado)" ativo={ferramenta === "area"} onClick={() => setFerramenta("area")}><Triangle size={18} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Ping: clique pra marcar um ponto pra todos (ou Alt + clique em qualquer ferramenta)" ativo={ferramenta === "ping"} onClick={() => setFerramenta("ping")}><MapPin size={18} /></BotaoFerramenta>
          {comEfeitos && <BotaoFerramenta titulo="Efeitos animados: fogo, gelo, raio… (explosão, projétil; o Mestre também põe áreas e auras)" ativo={ferramenta === "efeito"} onClick={() => setFerramenta("efeito")}><Sparkles size={18} /></BotaoFerramenta>}
          <div style={{ height: 1, flexShrink: 0, background: LINE, margin: "3px 4px" }} />
          <BotaoFerramenta titulo={gm ? "Colocar token de personagem" : "Colocar meu token (ficha ou avatar)"} ativo={painel === "token"} onClick={() => setPainel(painel === "token" ? null : "token")}><UserPlus size={18} /></BotaoFerramenta>
          {gm && sistema.descritores && <BotaoFerramenta titulo="Pôr um descritor na mesa (os jogadores clicam pra ver o que ele faz)" ativo={painel === "descritor" || ferramenta === "descritor"} onClick={() => setPainel(painel === "descritor" ? null : "descritor")}><Tag size={18} /></BotaoFerramenta>}
          {gm && <BotaoFerramenta titulo="Jogadores e fichas atribuídas" ativo={painel === "jogadores"} onClick={() => setPainel(painel === "jogadores" ? null : "jogadores")}><Users size={18} /></BotaoFerramenta>}
          {gm && (
            <>
              <div style={{ height: 1, flexShrink: 0, background: LINE, margin: "3px 4px" }} />
              <BotaoFerramenta titulo={`Adicionar imagem na camada ${CAMADAS_IMAGEM.find((c) => c.id === camadaAtiva)?.nome}`} onClick={() => pedirImagem(camadaAtiva === "mapa" ? "mapa-peca" : camadaAtiva)}><ImagePlus size={18} /></BotaoFerramenta>
              <BotaoFerramenta titulo="Adicionar mapa de fundo" onClick={() => pedirImagem("mapa")}><MapIcon size={18} /></BotaoFerramenta>
              <BotaoFerramenta titulo="Paredes e portas: os tokens dos jogadores não passam (só você vê as paredes)" ativo={ferramenta === "parede"} onClick={() => setFerramenta("parede")}><BrickWall size={18} /></BotaoFerramenta>
              <BotaoFerramenta titulo="Névoa: cobrir uma área" ativo={ferramenta === "nevoa"} onClick={() => setFerramenta("nevoa")}><CloudFog size={18} /></BotaoFerramenta>
              <BotaoFerramenta titulo="Névoa: revelar uma área (o que os personagens veem)" ativo={ferramenta === "revelar"} onClick={() => setFerramenta("revelar")}><Eye size={18} /></BotaoFerramenta>
              <BotaoFerramenta titulo={config.grade ? "Esconder grade" : "Mostrar grade"} ativo={config.grade} onClick={() => mudarConfig({ grade: !config.grade })}><Grid3x3 size={18} /></BotaoFerramenta>
              <BotaoFerramenta
                titulo="Limpar todos os desenhos" perigo
                onClick={() => { if (tracos.length && window.confirm(`Apagar os ${tracos.length} desenhos do tabuleiro pra todos?`)) tracos.forEach((t) => apagar(t.id)); }}
              ><Trash2 size={18} /></BotaoFerramenta>
            </>
          )}
          <input ref={arquivoRef} type="file" accept="image/*" style={{ display: "none" }} onChange={aoEscolherArquivo} />
        </div>

        {/* 22/12: paleta dos efeitos */}
        {comEfeitos && ferramenta === "efeito" && (() => {
          const fixos = objetosCena.filter((o) => o.tipo === TIPO_EFEITO);
          const botao = (ativo) => ({ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontSize: 11.5, border: `1px solid ${ativo ? PURPLE : LINE}`, background: ativo ? `${PURPLE}1A` : "transparent", color: PARCHMENT, display: "inline-flex", alignItems: "center", gap: 5 });
          return (
            <div data-fx-paleta="1" style={{ ...barraFlutuante, zIndex: 3, top: 10, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", alignItems: "center", padding: "6px 8px", gap: 6, flexWrap: "wrap", maxWidth: "calc(100% - var(--mesa-barra-larg, 58px) - 36px)" }} onPointerDown={(e) => e.stopPropagation()}>
              {FORMAS_FX.filter((f) => !f.oculta && (gm || !f.persistente)).map((f) => (
                <button key={f.id} type="button" title={f.dica} aria-pressed={fxForma === f.id} onClick={() => setFxForma(f.id)} style={botao(fxForma === f.id)}>{f.nome}</button>
              ))}
              <div style={{ width: 1, alignSelf: "stretch", background: LINE }} />
              {ELEMENTOS_FX.map((e) => (
                <button key={e.id} type="button" title={e.nome} aria-label={e.nome} aria-pressed={fxElemento === e.id} onClick={() => setFxElemento(e.id)}
                  style={{ width: 24, height: 24, padding: 0, borderRadius: "50%", cursor: "pointer", background: `radial-gradient(circle at 40% 35%, ${e.cores[0]}, ${e.cores[1]} 45%, ${e.cores[2]} 75%, ${e.cores[3]})`, border: fxElemento === e.id ? `3px solid ${PURPLE}` : `1px solid ${LINE}` }} />
              ))}
              <span style={{ fontSize: 11.5, color: PARCHMENT, fontWeight: 600 }}>{ELEMENTOS_FX_POR_ID[fxElemento]?.nome}</span>
              <span style={{ fontSize: 11, color: MUTED }}>{FORMAS_FX_POR_ID[fxForma]?.dica}{gm && fxForma === "area" ? " · clique numa área para apagar" : ""}</span>
              {gm && fixos.length > 0 && (
                <button type="button" onClick={() => { if (window.confirm(`Apagar os ${fixos.length} efeitos fixos deste plano (áreas e auras)?`)) fixos.forEach((o) => apagar(o.id)); }}
                  style={{ ...botao(false), color: EMBER, borderColor: EMBER }}>Apagar efeitos fixos ({fixos.length})</button>
              )}
            </div>
          );
        })()}

        {/* Paleta do lápis */}
        {(ferramenta === "lapis" || ferramenta === "texto" || ferramenta === "area") && (
          <div style={{ ...barraFlutuante, top: 10, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", alignItems: "center", padding: "6px 8px", gap: 6, flexWrap: "wrap", maxWidth: "calc(100% - var(--mesa-barra-larg, 58px) - 36px)" }} onPointerDown={(e) => e.stopPropagation()}>
            {ferramenta === "area" && (
              <>
                {FORMAS_DE_AREA.map((f) => (
                  <button key={f.id} type="button" aria-pressed={formaArea === f.id} onClick={() => { setFormaArea(f.id); setAreaFixa(null); }}
                    style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontSize: 11.5, border: `1px solid ${formaArea === f.id ? PURPLE : LINE}`, background: formaArea === f.id ? `${PURPLE}1A` : "transparent", color: PARCHMENT }}>{f.nome}</button>
                ))}
                <div style={{ width: 1, alignSelf: "stretch", background: LINE }} />
              </>
            )}
            {CORES_DESENHO.map((c) => (
              <button
                key={c} type="button" title="Cor" aria-label={`Cor ${c}`} aria-pressed={c === cor} onClick={() => setCor(c)}
                style={{ width: 22, height: 22, borderRadius: "50%", background: c, cursor: "pointer", border: c === cor ? `3px solid ${PURPLE}` : `1px solid ${LINE}` }}
              />
            ))}
            {ferramenta === "lapis" && <div style={{ width: 1, alignSelf: "stretch", background: LINE }} />}
            {ferramenta === "lapis" && [3, 5, 10].map((l) => (
              <button key={l} type="button" title={`Espessura ${l}`} aria-pressed={l === largura} onClick={() => setLargura(l)}
                style={{ width: 26, height: 26, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", background: l === largura ? PANEL_2 : "transparent", border: `1px solid ${l === largura ? LINE : "transparent"}` }}>
                <span style={{ width: l + 2, height: l + 2, borderRadius: "50%", background: cor }} />
              </button>
            ))}
          </div>
        )}

        {/* Ações de névoa (Mestre) */}
        {gm && ferramenta === "parede" && (
          <div data-barra-paredes style={{ ...barraFlutuante, top: 64, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", alignItems: "center", padding: "4px 6px", gap: 4, maxWidth: "calc(100% - 120px)", flexWrap: "wrap" }} onPointerDown={(e) => e.stopPropagation()}>
            <BotaoFerramenta titulo="Parede: clique ponto a ponto nos cantos da grade; duplo clique, Enter ou clicar de novo no último ponto termina" ativo={modoParede === "parede"} onClick={() => setModoParede("parede")}><BrickWall size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Porta: clique nas duas pontas; depois clique no círculo do meio para abrir e fechar" ativo={modoParede === "porta"} onClick={() => setModoParede("porta")}><DoorClosed size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Apagar: clique numa parede ou porta" ativo={modoParede === "apagar"} onClick={() => setModoParede("apagar")}><Eraser size={17} /></BotaoFerramenta>
            <span style={{ fontSize: 11.5, color: MUTED, padding: "0 6px", maxWidth: 300 }}>
              {modoParede === "apagar" ? "Clique numa parede ou porta para apagar" : modoParede === "porta" ? (paredeAtual ? "Clique na outra ponta da porta" : "Clique na primeira ponta da porta") : paredeAtual ? "Continue clicando · duplo clique ou Enter termina · Esc cancela" : "Clique nos cantos da grade para traçar a parede"}
              {` · ${paredes.filter((p) => !p.porta).length} paredes, ${paredes.filter((p) => p.porta).length} portas`}
            </span>
            {paredeAtual && modoParede === "parede" && (
              <>
                <BotaoFerramenta titulo="Terminar a parede (Enter)" onClick={() => concluirParede()}><Check size={17} /></BotaoFerramenta>
                <BotaoFerramenta titulo="Cancelar (Esc)" onClick={() => { setParedeAtual(null); setCursorMundo(null); }}><XIcon size={17} /></BotaoFerramenta>
              </>
            )}
            <BotaoFerramenta titulo="Desfazer a última parede/porta" onClick={desfazerUltimaParede}><Undo2 size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Abrir todas as portas deste plano" onClick={() => paredes.filter((p) => p.porta && !p.aberta).forEach((p) => salvar({ ...p, aberta: true }))}><DoorOpen size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Esquecer o que os jogadores já exploraram neste plano" onClick={() => {
              const lista = objetosCena.filter((o) => o.tipo === "explorado");
              if (lista.length && window.confirm("Apagar a memória do explorado deste plano para todos os jogadores?")) lista.forEach((o) => apagar(o.id));
            }}><History size={17} /></BotaoFerramenta>
          </div>
        )}
        {gm && (ferramenta === "nevoa" || ferramenta === "revelar") && (
          <div style={{ ...barraFlutuante, top: 10, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", alignItems: "center", padding: "4px 6px", gap: 4 }} onPointerDown={(e) => e.stopPropagation()}>
            <BotaoFerramenta titulo="Forma: retângulo (arraste)" ativo={formaNevoa === "retangulo"} onClick={() => setFormaNevoa("retangulo")}><Square size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Forma: círculo (arraste do centro pra fora)" ativo={formaNevoa === "circulo"} onClick={() => setFormaNevoa("circulo")}><Circle size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Forma: polígono (clique ponto a ponto; clique no primeiro ponto, duplo clique ou Enter fecha)" ativo={formaNevoa === "poligono"} onClick={() => setFormaNevoa("poligono")}><Pentagon size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo={imaNevoa ? "Encaixar na grade: ligado" : "Encaixar na grade: desligado"} ativo={imaNevoa && config.grade} onClick={() => setImaNevoa((v) => !v)}><Magnet size={17} /></BotaoFerramenta>
            <div style={{ width: 1, alignSelf: "stretch", background: LINE, margin: "0 2px" }} />
            <span style={{ fontSize: 11, color: MUTED, padding: "0 6px", maxWidth: 280, lineHeight: 1.3 }}>
              {poligonoAtual
                ? `${poligonoAtual.pontos.length} ponto${poligonoAtual.pontos.length === 1 ? "" : "s"} · clique no 1º ponto, duplo clique ou Enter fecha · Backspace volta · Esc cancela`
                : `${formaNevoa === "poligono" ? "Clique ponto a ponto" : "Arraste"} pra ${ferramenta === "nevoa" ? "cobrir" : "revelar"} · jogadores não veem o que está coberto`}
            </span>
            {poligonoAtual && (
              <>
                <BotaoFerramenta titulo="Fechar a forma (Enter)" onClick={() => concluirPoligono()}><Check size={17} /></BotaoFerramenta>
                <BotaoFerramenta titulo="Cancelar (Esc)" onClick={() => { setPoligonoAtual(null); setCursorMundo(null); }}><XIcon size={17} /></BotaoFerramenta>
              </>
            )}
            <div style={{ width: 1, alignSelf: "stretch", background: LINE, margin: "0 2px" }} />
            <BotaoFerramenta titulo="Desfazer a última névoa" onClick={desfazerUltimaNevoa}><Undo2 size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Cobrir a mesa toda" onClick={cobrirTudo}><Cloud size={17} /></BotaoFerramenta>
            <BotaoFerramenta titulo="Tirar toda a névoa" perigo onClick={tirarTodaNevoa}><CloudOff size={17} /></BotaoFerramenta>
          </div>
        )}

        {/* Camada ativa (Mestre) — como no Roll20: as imagens novas entram
            nela e só as dela podem ser movidas. */}
        {gm && (
          <div className="mesa-hud mesa-camadas" style={{ ...barraFlutuante, top: 10, right: 10, alignItems: "center" }} onPointerDown={(e) => e.stopPropagation()} role="group" aria-label="Camada ativa">
            <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, color: MUTED, padding: "0 6px" }}><Layers size={14} /> <span className="mesa-rotulo">Camada</span></span>
            {CAMADAS_IMAGEM.map((c) => {
              const ativa = camadaAtiva === c.id;
              const Icone = c.id === "mapa" ? MapIcon : c.id === "gm" ? Crown : Users;
              return (
                <button
                  key={c.id} type="button" aria-pressed={ativa} aria-label={`Camada ${c.nome}`} onClick={() => setCamadaAtiva(c.id)}
                  title={c.id === "gm" ? "Camada do Mestre: só você vê" : c.id === "mapa" ? "Camada do mapa (fundo)" : "Camada dos jogadores (todos veem)"}
                  style={{
                    display: "flex", alignItems: "center", gap: 5, padding: "6px 10px", borderRadius: 7, cursor: "pointer",
                    border: `1px solid ${ativa ? PURPLE : "transparent"}`, background: ativa ? PURPLE : "transparent",
                    color: ativa ? PANEL : PARCHMENT, fontSize: 12, fontFamily: "'Spectral', serif",
                  }}
                >
                  <Icone size={14} /> <span className="mesa-rotulo">{c.nome}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 08/12: régua do token pronta — Enter, Espaço (16/12) ou Mover leva o token até a ponta. */}
        {regua?.pronta && (() => {
          const o = objetos.find((x) => x.id === regua.tokenId);
          return (
            <div className="mesa-hud" data-regua-pronta style={{ ...barraFlutuante, bottom: 76, left: "50%", transform: "translateX(-50%)", alignItems: "center", padding: "6px 10px", gap: 8, maxWidth: "calc(100% - 24px)", flexWrap: "wrap", justifyContent: "center" }} onPointerDown={(e) => e.stopPropagation()}>
              <span style={{ color: PARCHMENT }}>{textoDistancia(medirDistancia(regua.inicio, regua.fim, config))} · <strong>Enter</strong> ou <strong>Espaço</strong> leva {o?.nome || "o token"} até a ponta · <strong>Esc</strong> cancela</span>
              <button type="button" onClick={moverTokenPelaRegua} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: PURPLE, color: PANEL, cursor: "pointer" }}>Mover</button>
              <button type="button" onClick={() => setRegua(null)} style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${LINE}`, background: "#fff", color: PARCHMENT, cursor: "pointer" }}>Cancelar</button>
            </div>
          );
        })()}

        {/* Imagem selecionada (mapas e imagens soltas; token redondo usa o pop-up) */}
        {selecionado && !selecionado.redondo && ferramenta === "mover" && podeMexer(selecionado) && (
          <div className="mesa-hud" style={{ ...barraFlutuante, bottom: 76, left: "50%", transform: "translateX(-50%)", alignItems: "center" }} onPointerDown={(e) => e.stopPropagation()}>
            {botoesDaImagem(selecionado)}
          </div>
        )}

        {/* Zoom e grade */}
        <div className="mesa-barra-zoom mesa-hud" style={{ ...barraFlutuante, bottom: 10, right: 10, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end", maxWidth: "calc(100% - 250px)", minWidth: 180 }} onPointerDown={(e) => e.stopPropagation()}>
          {gm && config.grade && (
            <span className="mesa-zoom-config" style={{ display: "contents" }}>
              <BotaoFerramenta titulo="Grade menor" onClick={() => mudarConfig({ tamanhoGrade: Math.max(30, config.tamanhoGrade - 10) })}><Minus size={14} /></BotaoFerramenta>
              <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", minWidth: 40, textAlign: "center" }} title="Tamanho do quadrado da grade">▦ {config.tamanhoGrade}</span>
              <BotaoFerramenta titulo="Grade maior" onClick={() => mudarConfig({ tamanhoGrade: Math.min(200, config.tamanhoGrade + 10) })}><Plus size={14} /></BotaoFerramenta>
              <label title="Quantos metros vale um quadrado (régua)" style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", padding: "0 4px" }}>
                <input type="number" min={0.5} max={30} step={0.5} value={config.metrosPorQuadrado} aria-label="Metros por quadrado"
                  onChange={(e) => { const v = Number(e.target.value); if (v > 0) mudarConfig({ metrosPorQuadrado: v }); }}
                  style={{ width: 44, padding: "2px 4px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11 }} />m
              </label>
              <div style={{ width: 1, alignSelf: "stretch", background: LINE, margin: "0 2px" }} />
            </span>
          )}
          {gm && (
            <span className="mesa-zoom-config" style={{ display: "contents" }}>
              <span title="Tamanho da mesa, em quadrados da grade (largura × altura)" style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", padding: "0 4px" }}>
                Mesa
                <input type="number" min={5} max={400} step={1} aria-label="Largura da mesa (quadrados)" key={`l-${config.largura}-${config.tamanhoGrade}`}
                  defaultValue={Math.round(config.largura / config.tamanhoGrade)}
                  onBlur={(e) => { const v = tamanhoEmQuadrados(e.target.value, config.tamanhoGrade); if (v !== config.largura) mudarConfig({ largura: v }); }}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  style={{ width: 46, padding: "2px 4px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11 }} />
                ×
                <input type="number" min={5} max={400} step={1} aria-label="Altura da mesa (quadrados)" key={`a-${config.altura}-${config.tamanhoGrade}`}
                  defaultValue={Math.round(config.altura / config.tamanhoGrade)}
                  onBlur={(e) => { const v = tamanhoEmQuadrados(e.target.value, config.tamanhoGrade); if (v !== config.altura) mudarConfig({ altura: v }); }}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  style={{ width: 46, padding: "2px 4px", borderRadius: 5, border: `1px solid ${LINE}`, background: "#fff", fontSize: 11 }} />
              </span>
              <div style={{ width: 1, alignSelf: "stretch", background: LINE, margin: "0 2px" }} />
            </span>
          )}
          <BotaoFerramenta titulo="Afastar" onClick={() => zoomEm(1 / 1.2)}><ZoomOut size={16} /></BotaoFerramenta>
          <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", minWidth: 38, textAlign: "center" }}>{Math.round(cam.zoom * 100)}%</span>
          <BotaoFerramenta titulo="Aproximar" onClick={() => zoomEm(1.2)}><ZoomIn size={16} /></BotaoFerramenta>
          <BotaoFerramenta titulo="Ver a mesa inteira" onClick={enquadrar}><Maximize size={16} /></BotaoFerramenta>
        </div>

        {/* Painel: descritor na mesa (02/12) */}
        {painel === "descritor" && gm && (
          <div style={{ position: "absolute", top: 10, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", zIndex: 20 }} onPointerDown={(e) => e.stopPropagation()}>
            <SeletorDeDescritor titulo="Descritor na mesa: escolha e clique no lugar" onFechar={() => setPainel(null)}
              onEscolher={(d, n) => { setDescritorPendente({ descritorId: d.id, n }); setFerramenta("descritor"); setPainel(null); }} />
          </div>
        )}
        {ferramenta === "area" && areaFixa && (
          <div data-area-fixa={areaFixa.rotulo} style={{ position: "absolute", top: 56, left: "50%", transform: "translateX(-50%)", zIndex: 20, background: PANEL, border: `1px solid ${PURPLE}`, borderRadius: 8, padding: "5px 10px", fontSize: 12, color: PURPLE, display: "flex", alignItems: "center", gap: 8, maxWidth: "calc(100% - 24px)" }} onPointerDown={(e) => e.stopPropagation()}>
            <span>{areaFixa.nome ? <strong>{areaFixa.nome}: </strong> : null}{areaFixa.rotulo.toLowerCase()}{areaFixa.elemento && comEfeitos ? ` com efeito de ${(ELEMENTOS_FX_POR_ID[areaFixa.elemento]?.nome || "").toLowerCase()}` : ""}. Clique na origem (no seu token, para sair dele) e arraste para apontar.</span>
            <button type="button" onClick={() => { setAreaFixa(null); setFerramenta("mover"); }} style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED }} aria-label="Cancelar área"><XIcon size={14} /></button>
          </div>
        )}
        {ferramenta === "descritor" && descritorPendente && (
          <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", zIndex: 20, background: PANEL, border: `1px solid ${PURPLE}`, borderRadius: 8, padding: "5px 10px", fontSize: 12, color: PURPLE, display: "flex", alignItems: "center", gap: 8 }} onPointerDown={(e) => e.stopPropagation()}>
            Clique na mesa pra pôr {DESCRITORES_POR_ID[descritorPendente.descritorId]?.nome}{descritorPendente.n ? ` ${descritorPendente.n}` : ""}
            <button type="button" onClick={() => { setDescritorPendente(null); setFerramenta("mover"); }} style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED }} aria-label="Cancelar descritor"><XIcon size={14} /></button>
          </div>
        )}

        {/* Painel: colocar token */}
        {painel === "token" && (
          <div className="mesa-painel-lateral" style={{ ...barraFlutuante, top: 10, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", flexDirection: "column", alignItems: "stretch", padding: 10, gap: 6, width: 280, maxHeight: "75%", overflowY: "auto" }} onPointerDown={(e) => e.stopPropagation()}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, color: PURPLE, fontWeight: 700 }}>{gm ? "Colocar token de personagem" : "Colocar meu token"}</div>
            {gm ? (
              <>
                <input value={buscaToken} onChange={(e) => setBuscaToken(e.target.value)} placeholder="Buscar ficha, NPC ou monstro…" aria-label="Buscar personagem"
                  style={{ padding: "6px 8px", borderRadius: 7, border: `1px solid ${LINE}`, background: "#fff", fontSize: 13 }} />
                {/* 08/12: NPCs e monstros personalizados */}
                {novoToken ? (
                  <form onSubmit={criarTokenPersonalizado} aria-label={novoToken.editandoId ? "Editar token da biblioteca" : "Novo token personalizado"} style={{ display: "grid", gap: 6, border: `1px solid ${LINE}`, borderRadius: 8, padding: 8, background: "#fff" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button type="button" onClick={() => arquivoTokenRef.current?.click()} title="Imagem do computador" aria-label="Escolher imagem do token"
                        style={{ width: 44, height: 44, flexShrink: 0, borderRadius: "50%", border: `2px dashed ${PURPLE}`, cursor: "pointer", background: novoToken.url ? `center/cover url("${novoToken.url}")` : PANEL_2, color: PURPLE, fontSize: 10 }}>
                        {novoToken.enviando ? "…" : novoToken.url ? "" : <ImagePlus size={18} />}
                      </button>
                      <input autoFocus value={novoToken.nome} onChange={(e) => setNovoToken({ ...novoToken, nome: e.target.value })} placeholder="Nome (ex.: Goblin)" aria-label="Nome do token"
                        style={{ flex: 1, minWidth: 0, padding: "6px 8px", borderRadius: 7, border: `1px solid ${LINE}`, fontSize: 13 }} />
                    </div>
                    <input ref={arquivoTokenRef} type="file" accept="image/*" onChange={escolherImagemDoToken} style={{ display: "none" }} aria-label="Arquivo da imagem do token" />
                    <select value={novoToken.tamanho} onChange={(e) => setNovoToken({ ...novoToken, tamanho: e.target.value })} aria-label="Tamanho do token" style={{ padding: "5px 6px", borderRadius: 7, border: `1px solid ${LINE}`, fontSize: 12.5 }}>
                      {TAMANHOS_DE_TOKEN.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                    </select>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: MUTED, flexWrap: "wrap" }}>
                      {(d20 ? [["pvMax", "PV"]] : [["pvMax", "HP"], ["mpMax", "MP"], ["spMax", "SP"]]).map(([k, rot]) => (
                        <label key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          {rot} máx. <input type="number" min={0} value={novoToken[k] ?? ""} onChange={(e) => setNovoToken({ ...novoToken, [k]: e.target.value })} aria-label={`${rot} máximo do token`} style={{ width: 48, padding: "4px 6px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
                        </label>
                      ))}
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <input type="checkbox" checked={!!novoToken.pvVisivel} onChange={(e) => setNovoToken({ ...novoToken, pvVisivel: e.target.checked })} /> jogadores veem
                      </label>
                    </div>
                    {!novoToken.editandoId && (
                      <>
                        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: MUTED }}>
                          <input type="checkbox" checked={novoToken.escondido} onChange={(e) => setNovoToken({ ...novoToken, escondido: e.target.checked })} /> escondido (camada do Mestre)
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: MUTED }}>
                          <input type="checkbox" checked={novoToken.guardar} onChange={(e) => setNovoToken({ ...novoToken, guardar: e.target.checked })} /> guardar na biblioteca
                        </label>
                      </>
                    )}
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <button type="button" onClick={() => setNovoToken(null)} style={{ ...itemLista, width: "auto", justifyContent: "center" }}>Cancelar</button>
                      <button type="submit" disabled={!novoToken.nome.trim() || novoToken.enviando} style={{ ...itemLista, width: "auto", justifyContent: "center", background: PURPLE, color: "#fff" }}>{novoToken.editandoId ? "Salvar" : "Pôr na mesa"}</button>
                    </div>
                  </form>
                ) : (
                  <button type="button" onClick={() => setNovoToken({ nome: "", url: "", tamanho: 1, pvMax: "", mpMax: "", spMax: "", pvVisivel: false, escondido: false, guardar: true, enviando: false })}
                    style={{ ...itemLista, justifyContent: "center", background: PANEL_2 }}><Plus size={15} /> Token personalizado (NPC, monstro)</button>
                )}
                {modelos.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10, color: MUTED, margin: "4px 0 2px", letterSpacing: 0.5 }}>BIBLIOTECA</div>
                    {modelos.filter((m) => m.nome.toLowerCase().includes(buscaToken.trim().toLowerCase())).map((m) => (
                      <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <button type="button" onClick={() => colocarModelo(m)} title="Pôr na mesa (número automático)" style={{ ...itemLista, flex: 1 }}>
                          <Avatar autor={{ nome: m.nome, img: m.url }} tamanho={24} /> {m.nome}
                          <span style={{ marginLeft: "auto", fontSize: 10.5, color: MUTED }}>{m.tamanho > 1 ? `${m.tamanho}×${m.tamanho}` : ""}{m.pvMax ? ` · ${m.pvMax} PV` : ""}</span>
                        </button>
                        <button type="button" onClick={() => setNovoToken({ editandoId: m.id, nome: m.nome || "", url: m.url || "", tamanho: m.tamanho || 1, pvMax: m.pvMax || "", mpMax: m.mpMax || "", spMax: m.spMax || "", pvVisivel: !!m.pvVisivel, enviando: false })}
                          title="Editar este token da biblioteca" aria-label={`Editar ${m.nome}`} style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED }}><Pencil size={13} /></button>
                        <button type="button" onClick={() => colocarModelo(m, { escondido: true })} title="Pôr escondido (camada do Mestre)" aria-label={`Pôr ${m.nome} escondido`} style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTED }}><EyeOff size={14} /></button>
                        <button type="button" onClick={() => { if (window.confirm(`Tirar ${m.nome} da biblioteca? (os tokens na mesa ficam)`)) apagar(m.id); }} aria-label={`Tirar ${m.nome} da biblioteca`} style={{ border: "none", background: "transparent", cursor: "pointer", color: EMBER }}><Trash2 size={13} /></button>
                      </div>
                    ))}
                  </div>
                )}
                {gruposDeIdentidades(identidadesDoMundo.filter((i) => i.tipo !== "mestre" && !i.id.startsWith("temp:") && i.nome.toLowerCase().includes(buscaToken.trim().toLowerCase()))).map((g) => (
                  <div key={g.rotulo}>
                    <div style={{ fontSize: 10, color: MUTED, margin: "4px 0 2px", letterSpacing: 0.5 }}>{g.rotulo.toUpperCase()}</div>
                    {g.itens.map((i) => (
                      <button key={i.id} type="button"
                        onClick={() => colocarToken(i.tipo === "npc" ? { npc: (npcs || []).find((n) => `npc:${n.id}` === i.id) } : { ficha: (personagens || []).find((p) => `ficha:${p.id}` === i.id) })}
                        style={itemLista}><Avatar autor={i} tamanho={24} /> {i.nome}</button>
                    ))}
                  </div>
                ))}
              </>
            ) : (
              <>
                {identidadesDoMundo.filter((i) => i.grupo === "Minhas fichas").length === 0 && (
                  <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic" }}>O Mestre ainda não te deu uma ficha. Você pode usar um avatar.</div>
                )}
                {identidadesDoMundo.filter((i) => i.grupo === "Minhas fichas").map((i) => (
                  <button key={i.id} type="button" onClick={() => colocarToken({ ficha: (personagens || []).find((p) => `ficha:${p.id}` === i.id) })} style={itemLista}>
                    <Avatar autor={i} tamanho={24} /> {i.nome}
                  </button>
                ))}
                <button type="button" onClick={() => pedirImagem("avatar")} style={{ ...itemLista, justifyContent: "center", background: PANEL_2 }}>
                  <UserRound size={16} /> Usar uma imagem como avatar
                </button>
              </>
            )}
          </div>
        )}

        {/* Painel do Mestre: jogadores e fichas atribuídas */}
        {gm && painel === "jogadores" && (
          <div className="mesa-painel-lateral" style={{ ...barraFlutuante, top: 10, left: "calc(var(--mesa-barra-larg, 58px) + 18px)", flexDirection: "column", alignItems: "stretch", padding: 10, gap: 8, width: 320, maxHeight: "75%", overflowY: "auto" }} onPointerDown={(e) => e.stopPropagation()}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, color: PURPLE, fontWeight: 700 }}>Jogadores</div>
            <div style={{ fontSize: 11, color: MUTED }}>Cada jogador entra na Mesa com o nome. Dê a ele as fichas que ele controla: ele pode colocar o token, mover e abrir a ficha.</div>
            {jogadores.length === 0 && <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic" }}>Ninguém entrou ainda.</div>}
            {jogadores.map((j) => (
              <div key={j.id} style={{ border: `1px solid ${LINE}`, borderRadius: 8, padding: 8, background: "#fff" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <strong style={{ fontSize: 13 }}>{j.nome}</strong>
                  <button type="button" title={`Remover ${j.nome}`} onClick={() => { if (window.confirm(`Remover ${j.nome} da lista de jogadores?`)) apagar(j.id); }}
                    style={{ border: "none", background: "transparent", color: EMBER, cursor: "pointer" }}><Trash2 size={14} /></button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "6px 0" }}>
                  {(j.fichas || []).map((fid) => {
                    const f = (personagens || []).find((p) => p.id === fid);
                    return (
                      <span key={fid} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 12, background: PANEL_2, fontSize: 11.5 }}>
                        {f?.name || fid}
                        <button type="button" aria-label={`Tirar ${f?.name || fid} de ${j.nome}`} onClick={() => atribuirFicha(j, fid, false)} style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, color: MUTED }}><XIcon size={12} /></button>
                      </span>
                    );
                  })}
                </div>
                <select value="" aria-label={`Dar ficha a ${j.nome}`} onChange={(e) => { if (e.target.value) atribuirFicha(j, e.target.value, true); }}
                  style={{ width: "100%", padding: "4px 6px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }}>
                  <option value="">+ dar uma ficha…</option>
                  {[...(personagens || [])].filter((p) => p?.id && p.name && !(j.fichas || []).includes(p.id)).sort((a, b) => a.name.localeCompare(b.name, "pt-BR")).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            ))}
            <div style={{ display: "flex", gap: 6 }}>
              <input value={nomeDigitado} onChange={(e) => setNomeDigitado(e.target.value)} placeholder="Adicionar jogador pelo nome" aria-label="Novo jogador"
                style={{ flex: 1, padding: "5px 8px", borderRadius: 7, border: `1px solid ${LINE}`, fontSize: 12.5 }} />
              <button type="button" onClick={() => { const id = idDoJogador(nomeDigitado); if (id && !objetos.some((o) => o.id === id)) salvar({ id, tipo: "jogador", ordem: -5000, nome: nomeDigitado.trim(), fichas: [] }); setNomeDigitado(""); }}
                style={{ padding: "5px 10px", borderRadius: 7, border: "none", background: PURPLE, color: PANEL, cursor: "pointer", fontSize: 12 }}>Adicionar</button>
            </div>
          </div>
        )}

        {/* 08/12: prévia do retrato do token com o mouse em cima (canto de baixo, à esquerda). */}
        {(() => {
          const o = previaId ? objetos.find((x) => x.id === previaId) : null;
          if (!o || gestoRef.current) return null;
          const ficha = o.fichaId ? (personagens || []).find((p) => p.id === o.fichaId) : null;
          const npc = o.npcId ? (npcs || []).find((n) => n.id === o.npcId) : null;
          const verFicha = !!ficha && (gm || ficha.visivelJogador || (minhas || []).includes(ficha.id));
          const img = (verFicha && ficha.imageUrl ? resolverImagem(ficha.imageUrl) : null) || (npc?.img ? resolverImagem(npc.img) : null) || o.url;
          if (!img) return null;
          const nome = (verFicha && ficha.name) || npc?.nome || o.nome || "";
          return (
            <div data-previa-token={o.id} aria-hidden="true"
              style={{ position: "absolute", left: 92, bottom: 14, width: 160, height: 240, zIndex: 3, pointerEvents: "none", borderRadius: 12, overflow: "hidden", border: `2px solid ${PANEL}`, boxShadow: "0 10px 30px #0006", background: PANEL_2, animation: "mesaEntrada 0.15s ease-out" }}>
              <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              {nome && (
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "18px 8px 6px", background: "linear-gradient(transparent, #000B)", color: "#fff", fontFamily: "'Cinzel', serif", fontSize: 12.5, fontWeight: 700, textAlign: "center" }}>{nome}</div>
              )}
            </div>
          );
        })()}

        {dadosNaTela.length > 0 && (
          <div aria-hidden="true" style={{ position: "absolute", top: 70, left: "50%", transform: "translateX(-50%)", zIndex: 4, pointerEvents: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            {dadosNaTela.map((m) => <RolagemNaMesa key={m.id} m={m} />)}
          </div>
        )}

        {tokenAbertoObj && (
          <PopupToken
            token={tokenAbertoObj} personagens={personagens} npcs={npcs} gm={gm} minhas={minhas} resolverImagem={resolverImagem}
            onAbrirFicha={onAbrirFicha} onFechar={() => setTokenAberto(null)}
            PainelAtaque={PainelAtaque} onPublicarAtaque={publicarAtaque} ResumoFicha={ResumoFicha} onAtualizarFicha={onAtualizarFicha}
            onMostrar={mostrarParaTodos} DetalheDoToken={DetalheDoToken}
            acoesExtras={(() => {
              const fid = tokenAbertoObj.fichaId;
              const lista = fid && companheirosDe && (gm || minhas.includes(fid)) ? companheirosDe(fid) : [];
              if (!lista.length) return null;
              return (
                <div data-companheiros-do-token style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {lista.map((c) => {
                    const ja = objetosCena.some((o) => o.tipo === "imagem" && o.companheiroId === c.id);
                    return (
                      <button key={c.id} type="button" onClick={() => { porCompanheiro(c); setTokenAberto(null); }} title={`${c.nome} (${c.fera}) ao lado deste token`}
                        style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${LINE}`, background: PANEL_2, cursor: "pointer", fontSize: 12.5, color: PARCHMENT }}>
                        🐾 {ja ? `Trazer ${c.nome} para o lado` : `Pôr ${c.nome} ao lado`}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
            controles={podeMexer(tokenAbertoObj) ? (
              <>
                {(gm || ehTokenDeNpcDoJogador(tokenAbertoObj, euValido ? eu : "")) && painelVidaDoToken(tokenAbertoObj)}
                <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>{botoesDaImagem(tokenAbertoObj)}</div>
              </>
            ) : null}
          />
        )}

        {soltandoNpc && (
          <form onSubmit={colocarNpcSolto} aria-label={`Pôr ${soltandoNpc.npc.nome} na mesa`} data-soltar-npc onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === "Escape") setSoltandoNpc(null); }}
            style={{ position: "absolute", zIndex: 6, left: Math.max(8, Math.min(soltandoNpc.sx, tamanho.w - 250)), top: Math.max(8, Math.min(soltandoNpc.sy, tamanho.h - 210)), width: 240,
              display: "grid", gap: 6, padding: 10, borderRadius: 10, border: `1px solid ${LINE}`, background: PANEL, boxShadow: "0 12px 40px #00000055", fontSize: 12, color: PARCHMENT }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Avatar autor={{ nome: soltandoNpc.npc.nome, img: soltandoNpc.npc.img ? resolverImagem(soltandoNpc.npc.img) : null, tipo: "npc" }} tamanho={34} />
              <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nomeNumerado(soltandoNpc.npc.nome, objetos)}</strong>
            </div>
            <select value={soltandoNpc.tamanho} onChange={(e) => setSoltandoNpc({ ...soltandoNpc, tamanho: Number(e.target.value) })} aria-label="Tamanho do token" style={{ padding: "5px 6px", borderRadius: 7, border: `1px solid ${LINE}`, fontSize: 12.5 }}>
              {TAMANHOS_DE_TOKEN.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
            <label style={{ display: "flex", alignItems: "center", gap: 6, color: MUTED }}>
              PV máx. <input type="number" min={0} autoFocus value={soltandoNpc.pvMax} onChange={(e) => setSoltandoNpc({ ...soltandoNpc, pvMax: e.target.value })} aria-label="PV máximo do NPC" placeholder="sem PV"
                style={{ width: 70, padding: "4px 6px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, color: MUTED }}>
              <input type="checkbox" checked={soltandoNpc.pvVisivel} onChange={(e) => setSoltandoNpc({ ...soltandoNpc, pvVisivel: e.target.checked })} /> jogadores veem o PV
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, color: MUTED }}>
              <input type="checkbox" checked={soltandoNpc.guardar} onChange={(e) => setSoltandoNpc({ ...soltandoNpc, guardar: e.target.checked })} /> guardar no NPC (próximos tokens)
            </label>
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setSoltandoNpc(null)} style={{ padding: "5px 10px", borderRadius: 7, border: `1px solid ${LINE}`, background: "transparent", cursor: "pointer", fontSize: 12, color: PARCHMENT }}>Cancelar</button>
              <button type="submit" style={{ padding: "5px 10px", borderRadius: 7, border: "none", background: PURPLE, color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Pôr na mesa</button>
            </div>
          </form>
        )}
        {mostrando && <ImagemMostrada m={mostrando} onFechar={() => setMostrando(null)} />}

        {/* Quem é você (jogador, primeira vez) */}
        {!gm && !euValido && (
          <div onPointerDown={(e) => e.stopPropagation()} style={{ position: "absolute", inset: 0, background: "#2B2116AA", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6 }}>
            <form onSubmit={(e) => { e.preventDefault(); entrarComo(nomeDigitado); }}
              style={{ width: "min(380px, 92%)", background: PANEL, borderRadius: 12, padding: 18, border: `1px solid ${LINE}`, boxShadow: "0 12px 40px #00000066" }}>
              <div style={{ fontFamily: "'Cinzel', serif", fontSize: 18, color: PURPLE, fontWeight: 700 }}>Quem é você?</div>
              <p style={{ fontSize: 12.5, color: MUTED, margin: "6px 0 12px" }}>Seu nome de jogador, pra o Mestre te dar suas fichas. Fica salvo neste navegador.</p>
              {jogadores.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                  {jogadores.map((j) => (
                    <button key={j.id} type="button" onClick={() => entrarComo(j.nome)} style={{ padding: "5px 12px", borderRadius: 16, border: `1px solid ${LINE}`, background: "#fff", cursor: "pointer", fontSize: 13 }}>{j.nome}</button>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", gap: 6 }}>
                <input autoFocus value={nomeDigitado} onChange={(e) => setNomeDigitado(e.target.value)} placeholder="Seu nome" aria-label="Seu nome"
                  style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: `1px solid ${LINE}`, fontSize: 14 }} />
                <button type="submit" style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: PURPLE, color: PANEL, cursor: "pointer", fontFamily: "'Cinzel', serif" }}>Entrar</button>
              </div>
            </form>
          </div>
        )}

        {/* Status */}
        <div className="mesa-status" title={online ? "Ao vivo — todos veem" : status === "LOCAL" ? "Modo local (só este navegador)" : "Conectando…"} style={{ ...barraFlutuante, bottom: 10, left: 10, alignItems: "center", gap: 6, padding: "4px 10px", fontSize: 11, color: online ? "#2F8577" : MUTED }}>
          {online ? <Wifi size={13} /> : <WifiOff size={13} />}
          <span className="mesa-rotulo">{online ? "Ao vivo — todos veem" : status === "LOCAL" ? "Modo local (só este navegador)" : "Conectando…"}</span>
          {enviando && <span style={{ color: BRASS }}>· enviando imagem…</span>}
        </div>
        {avisoParede && (
          <div role="status" data-aviso-parede style={{ ...barraFlutuante, top: 10, left: "50%", transform: "translateX(-50%)", padding: "6px 12px", fontSize: 12, color: EMBER }}>
            <BrickWall size={13} style={{ verticalAlign: -2, marginRight: 4 }} />Tem uma parede ou porta fechada no caminho
          </div>
        )}
        {avisoCamera && (
          <div role="status" style={{ ...barraFlutuante, top: 10, left: "50%", transform: "translateX(-50%)", padding: "6px 12px", fontSize: 12, color: PURPLE }}>
            <Focus size={13} style={{ verticalAlign: -2, marginRight: 4 }} />O Mestre trouxe sua visão pra cá
          </div>
        )}
        {erro && (
          <div role="alert" style={{ ...barraFlutuante, bottom: 54, left: 10, padding: "6px 10px", fontSize: 11.5, color: EMBER }}>{erro}</div>
        )}
      </div>
      </div>

      {/* Chat */}
      <div className="mesa-chat" style={{ display: "flex", flexDirection: "column", borderRadius: 10, border: `1px solid ${LINE}`, background: `${PANEL}CC`, overflow: "hidden", minHeight: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6, padding: "10px 12px", borderBottom: `1px solid ${LINE}` }}>
          <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1, color: PURPLE, fontWeight: 700, whiteSpace: "nowrap" }}>CHAT</span>
          {!gm && eu && (
            <button type="button" title="Trocar de jogador" onClick={() => { setEu(""); try { localStorage.removeItem(CHAVE_JOGADOR); } catch (e) { /* ignora */ } }}
              style={{ fontSize: 11, color: MUTED, background: "transparent", border: "none", cursor: "pointer" }}>
              Você: <strong style={{ color: PARCHMENT }}>{eu}</strong> (trocar)
            </button>
          )}
          <span style={{ display: "inline-flex", gap: 8, marginLeft: "auto", marginRight: 8 }}>
            <button type="button" onClick={() => setPainelChat((v) => (v === "diario" ? null : "diario"))} title="Diário (handouts)" aria-label="Diário" aria-pressed={painelChat === "diario"}
              style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: PURPLE, background: "transparent", border: "none", cursor: "pointer", fontFamily: "'Cinzel', serif", fontWeight: painelChat === "diario" ? 700 : 400 }}>
              <BookOpen size={12} /> Diário
            </button>
            <button type="button" onClick={() => setPainelChat((v) => (v === "tabelas" ? null : "tabelas"))} title="Tabelas sorteáveis" aria-label="Tabelas" aria-pressed={painelChat === "tabelas"}
              style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: PURPLE, background: "transparent", border: "none", cursor: "pointer", fontFamily: "'Cinzel', serif", fontWeight: painelChat === "tabelas" ? 700 : 400 }}>
              <ListOrdered size={12} /> Tabelas
            </button>
            {gm && (
              <button type="button" onClick={() => setPainelChat((v) => (v === "imagens" ? null : "imagens"))} title="Imagens mostradas (histórico)" aria-label="Imagens mostradas" aria-pressed={painelChat === "imagens"}
                style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: PURPLE, background: "transparent", border: "none", cursor: "pointer", fontFamily: "'Cinzel', serif", fontWeight: painelChat === "imagens" ? 700 : 400 }}>
                <Images size={12} /> Imagens
              </button>
            )}
          </span>
          {(gm || minhasDaIniciativa.length > 0) && (
            <button type="button" onClick={() => setMostrarTurnos((v) => !v)} title="Ordem de turno (iniciativa)" aria-label="Ordem de turno"
              style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10.5, color: PURPLE, background: "transparent", border: "none", cursor: "pointer", fontFamily: "'Cinzel', serif" }}>
              <Swords size={12} /> Turnos
            </button>
          )}
          {gm && mensagens.length > 0 && (
            <button type="button" onClick={() => { if (window.confirm("Apagar todo o chat pra todos?")) { setMensagens([]); tentar(conexao.limparMensagens()); } }}
              style={{ fontSize: 10.5, color: EMBER, background: "transparent", border: "none", cursor: "pointer", fontFamily: "'Cinzel', serif" }}>
              Limpar
            </button>
          )}
        </div>

        {(iniciativa.entradas.length > 0 || (mostrarTurnos && (gm || minhasDaIniciativa.length > 0))) && (
          <PainelTurnos
            ini={iniciativa} gm={gm} aoSalvar={salvar} aoFechar={() => setMostrarTurnos(false)}
            derrotados={idsDerrotados(objetosCena)} aoTirarDerrotados={() => salvar(tirarDerrotadosDaIniciativa(iniciativa, objetosCena))} aoLimpar={fimDoCombate} aoComecar={() => avisarTrilha(true)}
            minhas={minhasDaIniciativa} aoMinhaIniciativa={porIniciativaDaFicha}
            tokensLivres={tokens.concat(imagensMestre).filter((o) => o.redondo && !iniciativa.entradas.some((e) => e.tokenId === o.id))}
            aoAdicionarToken={colocarNaIniciativa} aoRolar={rolarIniciativaDaMesa} aoProximaVez={proximaVez} d20={d20}
          />
        )}
        {painelChat === "diario" && (
          <PainelDiario objetos={objetos} gm={gm} eu={euValido ? eu : ""} aoSalvar={salvar} aoApagar={apagar} aoFechar={() => setPainelChat(null)}
            aoMostrarNoChat={(h) => publicar(mensagemDeFala(gm ? AUTOR_MESTRE : autor, `Novo no Diário: ${h.titulo}`, { ...opcoesMsg(""), tipo: "desc" }))} />
        )}
        {painelChat === "imagens" && gm && (
          <PainelImagens imagens={biblioteca.imagens} npcs={biblioteca.npcs} pastas={biblioteca.pastas || []} aoFechar={() => setPainelChat(null)}
            aoMostrarNpc={(n) => mostrarParaTodos(n.img, n.nome, null, { npcId: `${PREFIXO_NPC}${n.id}` })}
            aoMostrar={(i) => mostrarParaTodos(i.url, i.nome, i.fichaId, { npcId: i.npcId, origem: i.origem === "colada" ? "colada" : null })}
            aoTirar={(i) => mudarBiblioteca((d) => tirarImagem(d, i.id))} aoApagar={apagarImagemDoSite} aoGerenciar={() => abrirAba("biblioteca")} />
        )}
        {painelChat === "tabelas" && (
          <PainelTabelas objetos={objetos} gm={gm} aoSalvar={salvar} aoApagar={apagar} aoFechar={() => setPainelChat(null)}
            aoSortear={(t) => { const item = sortearTabela(t); if (item) publicar(mensagemDeFala(autor, `Tabela "${t.nome}": ${item.texto}`, opcoesMsg(paraAtual))); }} />
        )}
        <div ref={listaRef} className="mesa-chat-lista" style={{ flex: 1, overflowY: "auto", padding: "4px 0" }} aria-live="polite">
          {mensagensVisiveis.length === 0 ? (
            <div style={{ padding: 20, fontSize: 12, color: MUTED, fontStyle: "italic", textAlign: "center" }}>
              Nada por aqui ainda. Escolha quem fala no pé do chat e mande a primeira mensagem — ou role os dados.
            </div>
          ) : mensagensVisiveis.map((m) => (
            <Mensagem key={m.id} m={m} ui={ui} animar={deveAnimarRolagem(m, { abertaEm: abertaEmRef.current })} rotuloPara={m.para ? (m.para === "mestre" && !m.autor?.jogador ? "o Mestre (só ele)" : rotuloDoDestino(m.para, jogadores)) : ""}
              onResponder={m.para ? () => responderA(m) : undefined}
              onApagar={podeApagarMensagem(m, { gm, eu: euValido ? eu : "" }) ? () => apagarMensagemDoChat(m) : undefined}
              onAcao={aoAcaoDaMensagem && m.rolagem?.acao === "habilidade" && (gm || minhas.includes(m.rolagem.fichaId)) ? (botao) => aoAcaoDaMensagem(m.rolagem, botao) : null}
              onRerrolar={podeRerrolar(m, { gm, eu: euValido ? eu : "" }) ? (i) => publicar(mensagemDeRerrolagem(m, i, { gm, porMestre: gm && m.autor?.tipo !== "mestre" })) : undefined} />
          ))}
        </div>

        <div style={{ borderTop: `1px solid ${LINE}`, padding: 10, display: "flex", flexDirection: "column", gap: 8, background: PANEL }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: MUTED }}>
            <Avatar autor={autor} tamanho={28} />
            <span style={{ whiteSpace: "nowrap" }}>Falar como</span>
            <select
              value={autor.id} onChange={(e) => escolherAutor(e.target.value)} aria-label="Falar como"
              style={{ flex: 1, minWidth: 0, padding: "5px 6px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", color: PARCHMENT, fontFamily: "'Spectral', serif", fontSize: 13 }}
            >
              {gruposDeIdentidades(identidades).map((g) => (
                <optgroup key={g.rotulo} label={g.rotulo}>
                  {g.itens.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
                </optgroup>
              ))}
            </select>
            {gm && autor.id.startsWith("temp:") && (
              <button type="button" onClick={(e) => { e.preventDefault(); tirarNomeTemporario(autor.id); }} title={`Tirar o nome temporário "${autor.nome}"`} aria-label="Tirar nome temporário"
                style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", color: MUTED, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                <XIcon size={14} />
              </button>
            )}
            {gm && (
              <button type="button" onClick={(e) => { e.preventDefault(); criarNomeTemporario(); }} title="Criar um nome temporário para falar (só o Mestre)" aria-label="Nome temporário"
                style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", color: PURPLE, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                <UserPlus size={14} />
              </button>
            )}
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: paraAtual ? PURPLE : MUTED }}>
            <span style={{ width: 28, display: "flex", justifyContent: "center" }}>{paraAtual ? <Lock size={15} /> : <Users size={15} />}</span>
            <span style={{ whiteSpace: "nowrap" }}>Para</span>
            <select
              value={paraAtual} onChange={(e) => setParaId(e.target.value)} aria-label="Para"
              style={{ flex: 1, minWidth: 0, padding: "5px 6px", borderRadius: 6, border: `1px solid ${paraAtual ? PURPLE : LINE}`, background: paraAtual ? `${PURPLE}0D` : "#fff", color: PARCHMENT, fontFamily: "'Spectral', serif", fontSize: 13 }}
            >
              {destinos.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
            </select>
          </label>
          <div style={{ display: "flex", gap: 6, alignItems: "flex-end", position: "relative" }}>
            {seletorChat && (
              <div style={{ position: "absolute", bottom: "calc(100% + 6px)", right: 0, zIndex: 30 }}>
                <SeletorDeDescritor titulo="Descritor no chat" onFechar={() => setSeletorChat(false)}
                  onEscolher={(d, n) => { setTexto((t) => adicionarDescritorAoTexto(t, d, n)); setSeletorChat(false); }} />
              </div>
            )}
            <textarea
              value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} aria-label="Mensagem"
              placeholder={paraAtual
                ? `Sussurrar para ${destinos.find((d) => d.id === paraAtual)?.nome.replace(/ \((sussurro|secreto)\)$/, "")}… (só vocês veem)`
                : `Falar como ${autor.nome}… (Enter envia, /r 5 rola, /w Nome sussurra)`}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarTexto(); } }}
              onPaste={(e) => {
                const item = [...(e.clipboardData?.items || [])].find((i) => i.kind === "file" && /^image\//.test(i.type));
                const arq = item?.getAsFile();
                if (arq) { e.preventDefault(); e.stopPropagation(); enviarImagemNoChat(arq); }
              }}
              onDragOver={(e) => { if ([...(e.dataTransfer?.items || [])].some((i) => i.kind === "file")) e.preventDefault(); }}
              onDrop={(e) => {
                const arq = [...(e.dataTransfer?.files || [])].find((f) => /^image\//.test(f.type));
                if (arq) { e.preventDefault(); enviarImagemNoChat(arq); }
              }}
              style={{ flex: 1, resize: "none", padding: "7px 9px", borderRadius: 8, border: `1px solid ${paraAtual ? PURPLE : LINE}`, background: "#fff", color: PARCHMENT, fontFamily: "'Spectral', serif", fontSize: 13.5 }}
            />
            {sistema.descritores && <button type="button" onClick={() => setSeletorChat((v) => !v)} title="Pôr um descritor na mensagem (todos veem o que ele faz)" aria-label="Descritor" aria-pressed={seletorChat}
              style={{ width: 34, height: 40, borderRadius: 8, border: `1px solid ${seletorChat ? PURPLE : LINE}`, background: seletorChat ? `${PURPLE}14` : "#fff", color: PURPLE, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <Tag size={16} />
            </button>}
            <input ref={arquivoChatRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; enviarImagemNoChat(f); }} />
            <button type="button" onClick={() => arquivoChatRef.current?.click()} disabled={enviandoChat} title="Enviar imagem ou GIF no chat (também dá pra colar ou arrastar no campo)" aria-label="Imagem no chat"
              style={{ width: 34, height: 40, borderRadius: 8, border: `1px solid ${LINE}`, background: "#fff", color: PURPLE, display: "flex", alignItems: "center", justifyContent: "center", cursor: enviandoChat ? "wait" : "pointer", opacity: enviandoChat ? 0.6 : 1 }}>
              {enviandoChat ? "…" : <ImagePlus size={16} />}
            </button>
            <button type="button" onClick={enviarTexto} title="Enviar" aria-label="Enviar"
              style={{ width: 40, height: 40, borderRadius: 8, border: "none", background: PURPLE, color: PANEL, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <Send size={17} />
            </button>
          </div>
          {d20 ? <BarraD20 onRolar={(expr, rotulo) => { const r = rolarExpressao(expr); if (r) publicar(mensagemDeRolagem(autor, r, { rotulo: rotulo || "", ...opcoesMsg(paraAtual) })); }} /> : (
          <div className="mesa-linha-rolar" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED, flexWrap: "wrap" }}>
            <Dices size={16} color={BRASS} />
            <button type="button" aria-label="Menos dados" onClick={() => setQtdDados((n) => Math.max(1, n - 1))} style={passo}>−</button>
            <span style={{ minWidth: 42, textAlign: "center", fontFamily: "'IBM Plex Mono', monospace", color: PARCHMENT, fontSize: 13 }}>{qtdDados}d10</span>
            <button type="button" aria-label="Mais dados" onClick={() => setQtdDados((n) => Math.min(MAX_DADOS, n + 1))} style={passo}>+</button>
            <select value={alvo} onChange={(e) => setAlvo(Number(e.target.value))} aria-label="Sucesso a partir de" title="Sucesso a partir de"
              style={{ padding: "4px 4px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12, color: PARCHMENT }}>
              {ALVOS_DE_ROLAGEM.map((a) => <option key={a} value={a}>{a}+</option>)}
            </select>
            <button type="button" onClick={rolar}
              style={{ marginLeft: "auto", padding: "6px 14px", borderRadius: 8, border: "none", cursor: "pointer", background: `linear-gradient(180deg, #8B6914, ${BRASS})`, color: "#fff", fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: 12.5 }}>
              Rolar
            </button>
          </div>
          )}
          {!d20 && modsDoTexto.length > 0 && (() => {
            const pl = planoDaRolagem(qtdDados, alvo, modsDoTexto);
            return (
              <div data-mods-rolagem style={{ fontSize: 11.5, color: PURPLE, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", padding: "4px 8px", borderRadius: 6, background: `${PURPLE}0D`, border: `1px dashed ${PURPLE}55` }}>
                <Tag size={12} />
                <span>Na rolagem: <b>{pl.notas.join(" · ")}</b></span>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>
                  → {pl.dados}d10{pl.dados !== qtdDados ? ` (de ${qtdDados})` : ""} · {pl.alvo}+{pl.garantidos ? ` · +${pl.garantidos} garantido${pl.garantidos > 1 ? "s" : ""}` : ""}{pl.bonus ? " · +1 no resultado" : ""}
                </span>
              </div>
            );
          })()}
          {contaFicha && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED, flexWrap: "wrap", paddingTop: 6, borderTop: `1px dashed ${LINE}` }}>
              <ScrollText size={15} color={PURPLE} />
              <span style={{ whiteSpace: "nowrap" }}>Da ficha</span>
              <select value={atribFicha} onChange={(e) => setAtribFicha(e.target.value)} aria-label="Atributo da ficha" style={seletorFicha}>
                {ATRIBUTOS_GERAIS_LIST.map((a) => <option key={a.key} value={a.key}>{a.label} ({grauNumero(fichaEfetiva.atributosGerais?.[a.key])})</option>)}
              </select>
              <span>+</span>
              <select value={profFicha} onChange={(e) => setProfFicha(e.target.value)} aria-label="Proficiência da ficha" style={seletorFicha}>
                {[["combate", "Combate"], ["fisica", "Física"], ["social", "Social"], ["mental", "Mental"]].map(([cat, nome]) => (
                  <optgroup key={cat} label={nome}>
                    {PROFICIENCIAS_LIST.filter((p) => p.categoria === cat).map((p) => <option key={p.key} value={p.key}>{p.label} ({grauNumero(fichaEfetiva.proficiencias?.[p.key])})</option>)}
                  </optgroup>
                ))}
              </select>
              <span title="Dados extras">+</span>
              <input type="number" min={0} max={10} value={extraFicha} onChange={(e) => setExtraFicha(Math.max(0, Math.min(10, Number(e.target.value) || 0)))} aria-label="Dados extras da ficha"
                style={{ width: 42, padding: "4px 4px", borderRadius: 6, border: `1px solid ${LINE}`, fontSize: 12 }} />
              <button type="button" onClick={rolarDaFicha} title={`Rolar ${contaFicha.total}d10 (${alvo}+)`}
                style={{ marginLeft: "auto", padding: "6px 12px", borderRadius: 8, border: "none", cursor: "pointer", background: PURPLE, color: PANEL, fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: 12 }}>
                Rolar {contaFicha.total}d10
              </button>
              {podeMacros && (
                <button type="button" onClick={salvarMacro} title="Salvar esta combinação como macro da ficha" aria-label="Salvar como macro"
                  style={{ padding: "5px 7px", borderRadius: 8, border: `1px solid ${LINE}`, cursor: "pointer", background: PANEL, color: PURPLE, display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11 }}>
                  <Plus size={12} /> Macro
                </button>
              )}
            </div>
          )}
          {contaFicha && macrosObj?.macros?.length > 0 && (
            <div aria-label="Macros da ficha" style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {macrosObj.macros.map((mac) => {
                const n = dadosDaFicha(fichaEfetiva, mac.atributo, mac.proficiencia, mac.extra).total;
                return (
                  <span key={mac.id} style={{ display: "inline-flex", alignItems: "center", borderRadius: 999, border: `1px solid ${PURPLE}55`, background: `${PURPLE}12`, overflow: "hidden" }}>
                    <button type="button" onClick={() => rolarMacro(mac)} title={`${rotuloDaConta(mac.atributo, mac.proficiencia, mac.extra)} — ${n}d10`}
                      style={{ border: "none", background: "transparent", cursor: "pointer", padding: "3px 8px", fontSize: 11.5, color: PURPLE, fontFamily: "'Spectral', serif" }}>
                      <Dices size={11} style={{ verticalAlign: -1, marginRight: 3 }} />{mac.nome} <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: MUTED }}>{n}d10</span>
                    </button>
                    {podeMacros && (
                      <button type="button" onClick={() => apagarMacro(mac)} aria-label={`Apagar macro ${mac.nome}`}
                        style={{ border: "none", borderLeft: `1px solid ${PURPLE}33`, background: "transparent", cursor: "pointer", padding: "3px 5px", color: MUTED }}><XIcon size={10} /></button>
                    )}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const passo = {
  width: 24, height: 24, borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", color: PARCHMENT, cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0,
};

const itemLista = {
  display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "5px 6px", borderRadius: 7, border: "1px solid transparent",
  background: "transparent", cursor: "pointer", fontSize: 13, color: PARCHMENT, textAlign: "left", fontFamily: "'Spectral', serif",
};

const seletorFicha = {
  padding: "4px 4px", borderRadius: 6, border: `1px solid ${LINE}`, background: "#fff", fontSize: 12, color: PARCHMENT, maxWidth: 130,
};
