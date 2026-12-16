// Aba Compêndio do site do DoD: o Livro Básico do Skyfall organizado por
// seção, com busca e a página do livro em cada item. Dados em compendio.js.
import React, { useState } from "react";
import { Search, Plus, Check } from "lucide-react";
import {
  SECOES, REGRAS, CRIACAO, LEGADOS, MALDICOES, NOTA_LEGADOS, ANTECEDENTES, NOTA_ANTECEDENTES, CLASSES, NOTA_CLASSES,
  TRILHAS, PERICIAS, CONDICOES, ARMAS, ARMADURAS, DESCRITORES_DE_EQUIPAMENTO, OUTROS_EQUIPAMENTOS, OUTROS_ITENS, MAGIA, MUNDO, buscarNoCompendio,
} from "./compendio.js";
import { magiasPrincipais, magiaPorNome, paraFicha, CAMADAS_DE_MAGIA, TIPOS_DE_MAGIA } from "./magias.js";
import { novoId } from "../mesa.js";
import { porItemDoCompendio } from "./equipamento.js";
import { HABILIDADES_DE_CLASSE, CLASSES_DO_CATALOGO, gruposDaClasse, habilidadeParaFicha } from "./habilidades.js";
import { HABILIDADES_DE_TRILHA, PAGINA_DA_TRILHA, gruposDaTrilha, trilhaParaFicha } from "./trilhas.js";
import { HABILIDADES_DE_BENCAO, DEUSAS as DEUSAS_DO_CATALOGO, bencaoParaFicha } from "./bencaos.js";
import { HABILIDADES_DE_LEGADO, PAGINA_DO_LEGADO, gruposDoLegado, legadoParaFicha } from "./legados.js";

import { C } from "./tema.js";
const fTitulo = "'Cinzel', serif";
const fTexto = "'Spectral', serif";
const fMono = "'IBM Plex Mono', monospace";

function Pag({ n }) {
  return <span title="Página do Livro Básico" style={{ fontFamily: fMono, fontSize: 11, color: C.espectro, whiteSpace: "nowrap" }}>p. {n}</span>;
}
function Bloco({ titulo, pagina, children, cor = C.vela }) {
  return (
    <section style={{ background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 12, padding: "14px 16px", minWidth: 0 }}>
      {titulo && (
        <h3 style={{ margin: "0 0 8px", display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline", fontFamily: fTitulo, fontSize: 14, letterSpacing: 1, color: cor }}>
          <span>{titulo}</span>{pagina && <Pag n={pagina} />}
        </h3>
      )}
      <div style={{ fontFamily: fTexto, fontSize: 14, color: C.osso, lineHeight: 1.6 }}>{children}</div>
    </section>
  );
}
const grade = (min = 260) => ({ display: "grid", gap: 12, gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))` });
function Lista({ itens }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {itens.map((i) => (
        <span key={i.nome} style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderRadius: 8, padding: "6px 10px", display: "inline-flex", gap: 8, alignItems: "baseline" }}>
          {i.nome} <Pag n={i.pagina} />
        </span>
      ))}
    </div>
  );
}
// 16/12: com `acao`, cada linha ganha uma célula de ação no começo (ex.:
// pôr o item na ficha) e clicar na linha faz o mesmo que o botão.
function Tabela({ colunas, linhas, acao = null, aoClicar = null }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr>{acao && <th style={{ width: 1, borderBottom: `1px solid ${C.linha}` }} />}{colunas.map((c) => <th key={c} style={{ textAlign: "left", padding: "6px 8px", borderBottom: `1px solid ${C.linha}`, fontFamily: fMono, fontSize: 11, color: C.ossoSuave, fontWeight: 500, whiteSpace: "nowrap" }}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i} onClick={aoClicar ? () => aoClicar(i) : undefined} style={aoClicar ? { cursor: "pointer" } : undefined}>{acao && <td style={{ padding: "4px 4px 4px 0", borderBottom: `1px solid ${C.linha}55` }} onClick={(e) => e.stopPropagation()}>{acao(i)}</td>}{l.map((v, j) => <td key={j} style={{ padding: "6px 8px", borderBottom: `1px solid ${C.linha}55`, whiteSpace: j === l.length - 1 ? "normal" : "nowrap", color: j === 0 ? C.osso : C.ossoSuave }}>{v}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const Nota = ({ children }) => <p style={{ margin: "0 0 12px", fontFamily: fTexto, fontStyle: "italic", fontSize: 13.5, color: C.ossoSuave }}>{children}</p>;

// ---- Magias com "pôr na ficha" (08/12) ----------------------------------
const EXEC = { A: "ação", B: "ação bônus", R: "reação", L: "livre", N: "mais tempo" };
function PorNaFicha({ fichas, alvoId, setAlvoId, oque = "magias" }) {
  if (!fichas.length) return <Nota>Crie uma ficha na aba Fichas para poder pôr {oque} nela daqui.</Nota>;
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontFamily: fMono, fontSize: 12, color: C.ossoSuave }}>
      Pôr {oque} na ficha de
      <select aria-label={`Ficha que recebe as ${oque}`} value={alvoId} onChange={(e) => setAlvoId(e.target.value)}
        style={{ padding: "5px 8px", borderRadius: 8, border: `1px solid ${C.linha}`, background: C.noite2, color: C.osso, fontFamily: fTexto, fontSize: 14 }}>
        <option value="">— escolha —</option>
        {fichas.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
      </select>
    </label>
  );
}
// 16/12: pôr equipamento do compêndio na ficha (dod/equipamento.js).
const porItem = (ficha, salvar, nome) => salvar({ ...ficha, ...porItemDoCompendio(ficha, nome, novoId) });
function BotaoPorItem({ ficha, salvar, nome }) {
  const linha = (ficha.itens || []).find((x) => String(x.nome || "").trim().toLowerCase() === nome.toLowerCase());
  const qtd = linha ? String(linha.qtd ?? "1").trim() || "1" : "";
  return (
    <button type="button" aria-label={`Pôr ${nome} na ficha de ${ficha.nome}`} title={linha ? `Já tem ${qtd} na ficha de ${ficha.nome}; clique para somar 1` : `Pôr na ficha de ${ficha.nome}`}
      onClick={() => porItem(ficha, salvar, nome)}
      style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 6, cursor: "pointer", fontFamily: fMono, fontSize: 11, whiteSpace: "nowrap",
        border: `1px solid ${linha ? C.espectro : C.vela}`, background: linha ? `${C.espectro}22` : "transparent", color: linha ? C.espectro : C.vela }}>
      {linha ? <><Check size={11} /> {qtd}</> : <Plus size={11} />}
    </button>
  );
}
function Linha({ t, v }) {
  return v ? <div><strong style={{ fontFamily: fMono, fontSize: 10.5, color: C.ossoSuave, letterSpacing: 0.5 }}>{t.toUpperCase()}:</strong> {v}</div> : null;
}
function CartaoMagia({ m, ficha, salvar, cor = C.espectro, paraFichaFn = (x) => paraFicha(x, novoId) }) {
  const tem = !!ficha && (ficha.habilidades || []).some((h) => h.catalogo === m.id);
  const subs = (m.subs || []).map(magiaPorNome).filter(Boolean);
  return (
    <details data-magia={m.id} style={{ background: C.noite2, border: `1px solid ${C.linha}`, borderLeft: `3px solid ${cor}`, borderRadius: 8, padding: "6px 10px" }}>
      <summary style={{ cursor: "pointer", display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", listStyle: "revert" }}>
        <span style={{ fontFamily: fTitulo, fontSize: 13.5, color: C.osso }}>{m.nome}</span>
        <span style={{ fontFamily: fMono, fontSize: 10.5, color: cor }}>{m.passiva ? "passiva" : `${m.custo} PE${m.execucao ? ` · ${EXEC[m.execucao]}` : ""}`}{m.ataque?.dano ? ` · ${m.ataque.dano}${m.ataque.tipoDano ? ` ${m.ataque.tipoDano.toLowerCase()}` : ""}` : ""}</span>
        <span style={{ marginLeft: "auto" }}><Pag n={m.pagina} /></span>
      </summary>
      <div style={{ display: "grid", gap: 3, marginTop: 6, fontSize: 13.5 }}>
        <div style={{ fontFamily: fMono, fontSize: 10.5, color: C.ossoSuave, letterSpacing: 1 }}>{m.descritores}</div>
        <div style={{ display: "grid", gap: "2px 12px", gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))" }}>
          <Linha t="Execução" v={m.execucaoTexto || EXEC[m.execucao] || ""} /><Linha t="Alcance" v={m.alcance} /><Linha t="Alvo" v={m.alvo} />
          <Linha t="Duração" v={m.duracao} /><Linha t="Componentes" v={m.componentes} /><Linha t="Ataque" v={m.ataqueTexto} /><Linha t="Gatilho" v={m.gatilho} />
        </div>
        <Linha t="Acerto" v={m.acerto} /><Linha t="Erro" v={m.erro} /><Linha t="Efeito" v={m.efeito} /><Linha t="Especial" v={m.especial} />
        {m.prereq && <Linha t="Pré-requisito" v={m.prereq.charAt(0).toUpperCase() + m.prereq.slice(1)} />}
        {m.modificacoes.length > 0 && (
          <ul style={{ margin: "2px 0 0", paddingLeft: 18 }}>
            {m.modificacoes.map((x) => <li key={x.id}><strong style={{ fontFamily: fMono, fontSize: 11.5, color: cor }}>{x.nome}{x.tipo && !x.nome.includes(x.tipo) ? ` [${x.tipo}]` : ""}</strong> {x.efeito}{x.repetivel ? " (repetível)" : ""}</li>)}
          </ul>
        )}
        {subs.map((x) => <div key={x.id} style={{ marginTop: 4, paddingLeft: 10, borderLeft: `2px solid ${C.linha}` }}><strong style={{ fontFamily: fTitulo, fontSize: 12.5 }}>{x.nome}</strong> <span style={{ fontFamily: fMono, fontSize: 10.5, color: C.espectro }}>{EXEC[x.execucao]}{x.ataqueTexto ? ` · ${x.ataqueTexto}` : ""}</span> {x.acerto || x.efeito}</div>)}
        {ficha && (
          <div style={{ marginTop: 4 }}>
            <button type="button" disabled={tem} onClick={() => salvar({ ...ficha, habilidades: [...(ficha.habilidades || []), ...[].concat(paraFichaFn(m))] })}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 8, cursor: tem ? "default" : "pointer", border: `1px solid ${cor}`, background: tem ? "transparent" : cor, color: tem ? cor : C.noite, fontFamily: fTitulo, fontSize: 12 }}>
              {tem ? <><Check size={12} /> Na ficha de {ficha.nome}</> : <><Plus size={12} /> Pôr na ficha de {ficha.nome}</>}
            </button>
          </div>
        )}
      </div>
    </details>
  );
}

function Secao({ id, fichas = [], salvar, alvoId, setAlvoId }) {
  if (id === "regras") return (
    <div style={grade(300)}>{REGRAS.map((r) => <Bloco key={r.titulo} titulo={r.titulo} pagina={r.pagina}>{r.texto}</Bloco>)}</div>
  );
  if (id === "criacao") return (
    <div style={{ display: "grid", gap: 12 }}>
      <Bloco titulo="Passo a passo" pagina={CRIACAO.pagina}><ol style={{ margin: 0, paddingLeft: 20 }}>{CRIACAO.passos.map((p) => <li key={p}>{p}</li>)}</ol></Bloco>
      <div style={grade(260)}>{CRIACAO.atributos.map((a) => <Bloco key={a.nome} titulo={a.nome} pagina={CRIACAO.paginaAtributos} cor={C.espectro}>{a.texto}</Bloco>)}</div>
    </div>
  );
  if (id === "legados") return (
    <div style={{ display: "grid", gap: 12 }}>
      <Nota>{NOTA_LEGADOS}</Nota>
      <Bloco titulo={`Legados (${LEGADOS.length})`} pagina={66}><Lista itens={LEGADOS} /></Bloco>
      <Bloco titulo={`Maldições (${MALDICOES.length})`} pagina={112} cor={C.sangue}><Lista itens={MALDICOES} /></Bloco>
      <Nota>Na ficha, escolher legado, herança e maldição no cabeçalho já põe as características em Habilidades & Magias. Aqui dá para pôr as escolhas (talentos, habilidades de herança) à mão.</Nota>
      <PorNaFicha fichas={fichas} alvoId={alvoId} setAlvoId={setAlvoId} oque="habilidades" />
      <LegadosDoCatalogo fichas={fichas} alvoId={alvoId} salvar={salvar} />
    </div>
  );
  if (id === "antecedentes") return (
    <div style={{ display: "grid", gap: 12 }}>
      <Nota>{NOTA_ANTECEDENTES}</Nota>
      <Bloco titulo={`Antecedentes (${ANTECEDENTES.length})`} pagina={122}><Lista itens={ANTECEDENTES} /></Bloco>
    </div>
  );
  if (id === "classes") return (
    <div style={{ display: "grid", gap: 12 }}>
      <Nota>{NOTA_CLASSES}</Nota>
      <div style={grade(280)}>
        {CLASSES.map((c) => (
          <Bloco key={c.nome} titulo={c.nome} pagina={c.pagina}>
            <Tabela colunas={["", ""]} linhas={[
              ["Dado de vida", c.dado], ["PV no 1º nível", c.pv1], ["PV por nível", c.pvNivel], ["Ênfase", c.pe],
              ["Armaduras", c.armaduras], ["Armas", c.armas], ["Proteções", c.protecoes], ["Perícias", c.pericias], ["Extras", c.extras], ["Dinheiro inicial", c.dinheiro],
            ]} />
          </Bloco>
        ))}
      </div>
      <PorNaFicha fichas={fichas} alvoId={alvoId} setAlvoId={setAlvoId} oque="habilidades" />
      {CLASSES_DO_CATALOGO.map((c) => (
        <Bloco key={c.id} titulo={`Habilidades de ${c.nome}`} pagina={c.pagina}>
          {gruposDaClasse(c.id).map((g) => (
            <div key={g} style={{ marginBottom: 10 }}>
              <div style={{ fontFamily: fMono, fontSize: 11, letterSpacing: 2, color: C.ossoSuave, marginBottom: 4 }}>{g.toUpperCase()}</div>
              <div style={{ display: "grid", gap: 6 }}>
                {HABILIDADES_DE_CLASSE.filter((h) => h.classe === c.id && h.grupo === g).map((h) => <CartaoMagia key={h.id} m={h} cor={C.vela} paraFichaFn={(x) => habilidadeParaFicha(x, novoId)} ficha={fichas.find((f) => f.id === alvoId)} salvar={salvar} />)}
              </div>
            </div>
          ))}
        </Bloco>
      ))}
    </div>
  );
  if (id === "trilhas") return (
    <div style={{ display: "grid", gap: 12 }}>
      <Nota>A trilha entra no 2º nível (características iniciais) e se aprofunda no 7º (Trilha Avançada); talentos de trilha nos níveis de Talento Adquirido. Multitrilha na p. 153. Na ficha, escolher a trilha já põe as iniciais e as avançadas sozinho.</Nota>
      <Bloco titulo={`Trilhas (${TRILHAS.length})`} pagina={156}><Lista itens={TRILHAS} /></Bloco>
      <PorNaFicha fichas={fichas} alvoId={alvoId} setAlvoId={setAlvoId} oque="habilidades" />
      <TrilhasDoCatalogo fichas={fichas} alvoId={alvoId} salvar={salvar} />
      <Nota>Deusas e bênçãos (p. 209–216): na ficha, escolha a Deusa no cabeçalho e marque as bênçãos; elas entram sozinhas em Habilidades & Magias (com a magia que ensinam). Com a trilha Devoto, entra também o Canalizar Divindade da Deusa.</Nota>
      <BencaosDoCatalogo fichas={fichas} alvoId={alvoId} salvar={salvar} />
    </div>
  );
  if (id === "pericias") return (
    <Bloco titulo={`Perícias (${PERICIAS.length})`} pagina={27}><Tabela colunas={["Perícia", "Para quê"]} linhas={PERICIAS.map((p) => [p.nome, p.texto])} /></Bloco>
  );
  if (id === "condicoes") return (
    <Bloco titulo={`Condições (${CONDICOES.length})`} pagina={495}><Tabela colunas={["Condição", "Efeito"]} linhas={CONDICOES.map((p) => [p.nome, p.texto])} /></Bloco>
  );
  if (id === "equipamento") {
    const ficha = fichas.find((f) => f.id === alvoId);
    // Clicar num item (ou no botão) põe uma unidade no Equipamento da ficha escolhida.
    const doItem = (lista) => (ficha ? { acao: (i) => <BotaoPorItem ficha={ficha} salvar={salvar} nome={lista[i].nome} />, aoClicar: (i) => porItem(ficha, salvar, lista[i].nome) } : {});
    const armaduras = ARMADURAS.itens;
    return (
    <div style={{ display: "grid", gap: 12 }}>
      <PorNaFicha fichas={fichas} alvoId={alvoId} setAlvoId={setAlvoId} oque="equipamentos" />
      {ficha && <Nota>Clique num item (ou no +) para pô-lo no Equipamento de {ficha.nome}, como Carregado. Clicar de novo soma 1 na quantidade.</Nota>}
      {ARMAS.map((g) => (
        <Bloco key={g.grupo} titulo={g.grupo} pagina={g.pagina}>
          <Tabela colunas={["Arma", "Mãos", "Preço", "Dano", "Alcance", "Volume", "Descritores"]} linhas={g.itens.map((a) => [a.nome, a.maos, a.preco, a.dano, a.alcance, a.volume, a.descritores])} {...doItem(g.itens)} />
        </Bloco>
      ))}
      <Bloco titulo="Armaduras e escudos" pagina={ARMADURAS.pagina} cor={C.espectro}>
        <Nota>{ARMADURAS.nota}</Nota>
        <Tabela colunas={["Item", "Tipo", "Preço", "Redução", "Volume", "Descritores"]} linhas={armaduras.map((a) => [a.nome, a.tipo, a.preco, a.reducao, a.volume, a.descritores])} {...doItem(armaduras)} />
      </Bloco>
      {OUTROS_ITENS.map((g) => (
        <Bloco key={g.grupo} titulo={g.grupo} pagina={g.pagina} cor={C.espectro}>
          <Tabela colunas={["Item", "Preço", "Volume", "Efeito (resumo)"]} linhas={g.itens.map((a) => [a.nome, a.preco, a.volume, a.efeito || "—"])} {...doItem(g.itens)} />
        </Bloco>
      ))}
      <Bloco titulo="Descritores de equipamento" pagina={229}><Tabela colunas={["Descritor", "Efeito (resumo)"]} linhas={DESCRITORES_DE_EQUIPAMENTO.map((d) => [d.nome, d.texto])} /></Bloco>
      <Bloco titulo="Outros equipamentos" cor={C.espectro}><Lista itens={OUTROS_EQUIPAMENTOS} /></Bloco>
    </div>
    );
  }
  if (id === "magia") return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={grade(280)}>{MAGIA.regras.map((r) => <Bloco key={r.titulo} titulo={r.titulo} pagina={r.pagina} cor={C.espectro}>{r.texto}</Bloco>)}</div>
      <PorNaFicha fichas={fichas} alvoId={alvoId} setAlvoId={setAlvoId} />
      {CAMADAS_DE_MAGIA.map((camada) => (
        <Bloco key={camada} titulo={camada === "Truque" ? "Truques" : `Camada ${camada}`} pagina={magiasPrincipais().find((m) => m.camada === camada)?.pagina}>
          {TIPOS_DE_MAGIA.map((tipo) => (
            <div key={tipo} style={{ marginBottom: 10 }}>
              <div style={{ fontFamily: fMono, fontSize: 11, letterSpacing: 2, color: C.ossoSuave, marginBottom: 4 }}>{tipo.toUpperCase()}</div>
              <div style={{ display: "grid", gap: 6 }}>
                {magiasPrincipais().filter((m) => m.camada === camada && m.tipoMagia === tipo).map((m) => <CartaoMagia key={m.id} m={m} ficha={fichas.find((f) => f.id === alvoId)} salvar={salvar} />)}
              </div>
            </div>
          ))}
        </Bloco>
      ))}
    </div>
  );
  if (id === "mundo") return (
    <div style={{ display: "grid", gap: 12 }}>
      <Bloco titulo="Regiões de Opath" pagina={337}><Lista itens={MUNDO.regioes} /></Bloco>
      <Bloco titulo="Mundo, guildas e Mestre" cor={C.espectro}><Lista itens={MUNDO.outros} /></Bloco>
    </div>
  );
  return null;
}

function TrilhasDoCatalogo({ fichas, alvoId, salvar }) {
  const [trilha, setTrilha] = useState(TRILHAS[0].nome);
  return (
    <Bloco titulo={`Habilidades de ${trilha}`} pagina={PAGINA_DA_TRILHA[trilha]}>
      <div role="group" aria-label="Trilha do compêndio" style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
        {TRILHAS.map((t) => (
          <button key={t.nome} type="button" aria-pressed={t.nome === trilha} onClick={() => setTrilha(t.nome)}
            style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fMono, fontSize: 11, border: `1px solid ${t.nome === trilha ? C.vela : C.linha}`, background: t.nome === trilha ? `${C.vela}33` : "transparent", color: t.nome === trilha ? C.vela : C.ossoSuave }}>{t.nome}</button>
        ))}
      </div>
      {gruposDaTrilha(trilha).map((g) => (
        <div key={g} style={{ marginBottom: 10 }}>
          <div style={{ fontFamily: fMono, fontSize: 11, letterSpacing: 2, color: C.ossoSuave, marginBottom: 4 }}>{g.toUpperCase()}{g === "Inicial" ? " · 2º NÍVEL" : g === "Avançada" ? " · 7º NÍVEL" : ""}</div>
          <div style={{ display: "grid", gap: 6 }}>
            {HABILIDADES_DE_TRILHA.filter((h) => h.trilha === trilha && h.grupo === g).map((h) => <CartaoMagia key={h.id} m={h} cor={C.vela} paraFichaFn={(x) => trilhaParaFicha(x, novoId)} ficha={fichas.find((f) => f.id === alvoId)} salvar={salvar} />)}
          </div>
        </div>
      ))}
    </Bloco>
  );
}

function BencaosDoCatalogo({ fichas, alvoId, salvar }) {
  const [deusa, setDeusa] = useState(DEUSAS_DO_CATALOGO[0].nome);
  const d = DEUSAS_DO_CATALOGO.find((x) => x.nome === deusa);
  return (
    <Bloco titulo={`Bênçãos d${deusa.startsWith("O ") ? "o" : "a"} ${deusa.slice(2)}`} pagina={d.pagina} cor={C.espectro}>
      <div role="group" aria-label="Deusa do compêndio" style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
        {DEUSAS_DO_CATALOGO.map(({ nome: t }) => (
          <button key={t} type="button" aria-pressed={t === deusa} onClick={() => setDeusa(t)}
            style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fMono, fontSize: 11, border: `1px solid ${t === deusa ? C.espectro : C.linha}`, background: t === deusa ? `${C.espectro}33` : "transparent", color: t === deusa ? C.espectro : C.ossoSuave }}>{t}</button>
        ))}
      </div>
      <div style={{ fontFamily: fTexto, fontSize: 13.5, color: C.ossoSuave, marginBottom: 10 }}>
        <b>Símbolo sagrado:</b> {d.simbolo}. <b>Expiação</b> (devolve as bênçãos perdidas; elas também voltam ao amanhecer): {d.expiacao}
      </div>
      {["Bênçãos", "Canalizar Divindade"].map((g) => (
        <div key={g} style={{ marginBottom: 10 }}>
          <div style={{ fontFamily: fMono, fontSize: 11, letterSpacing: 2, color: C.ossoSuave, marginBottom: 4 }}>{g.toUpperCase()}{g === "Canalizar Divindade" ? " · AURA DIVINA DO DEVOTO" : ""}</div>
          <div style={{ display: "grid", gap: 6 }}>
            {HABILIDADES_DE_BENCAO.filter((h) => h.deusa === deusa && h.grupo === g).map((h) => <CartaoMagia key={h.id} m={h} cor={C.espectro} paraFichaFn={(x) => bencaoParaFicha(x, novoId)} ficha={fichas.find((f) => f.id === alvoId)} salvar={salvar} />)}
          </div>
        </div>
      ))}
    </Bloco>
  );
}

function LegadosDoCatalogo({ fichas, alvoId, salvar }) {
  const [legado, setLegado] = useState(LEGADOS[0].nome);
  const maldicao = MALDICOES.some((m) => m.nome === legado);
  const botao = (t, cor) => (
    <button key={t} type="button" aria-pressed={t === legado} onClick={() => setLegado(t)}
      style={{ padding: "3px 8px", borderRadius: 6, cursor: "pointer", fontFamily: fMono, fontSize: 11, border: `1px solid ${t === legado ? cor : C.linha}`, background: t === legado ? `${cor}33` : "transparent", color: t === legado ? cor : C.ossoSuave }}>{t}</button>
  );
  return (
    <Bloco titulo={`${maldicao ? "Maldição" : "Legado"}: ${legado}`} pagina={PAGINA_DO_LEGADO[legado]} cor={maldicao ? C.sangue : undefined}>
      <div role="group" aria-label="Legado do compêndio" style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
        {LEGADOS.map((t) => botao(t.nome, C.vela))}
        {MALDICOES.map((t) => botao(t.nome, C.sangue))}
      </div>
      {gruposDoLegado(legado).map((g) => (
        <div key={g} style={{ marginBottom: 10 }}>
          <div style={{ fontFamily: fMono, fontSize: 11, letterSpacing: 2, color: C.ossoSuave, marginBottom: 4 }}>{g.toUpperCase()}{g === "Legado" || g === "Maldição" ? " · AUTOMÁTICAS" : g.startsWith("Herança: ") ? " · AUTOMÁTICAS COM A HERANÇA" : ""}</div>
          <div style={{ display: "grid", gap: 6 }}>
            {HABILIDADES_DE_LEGADO.filter((h) => h.legado === legado && h.grupo === g).map((h) => <CartaoMagia key={h.id} m={h} cor={maldicao ? C.sangue : C.vela} paraFichaFn={(x) => legadoParaFicha(x, novoId)} ficha={fichas.find((f) => f.id === alvoId)} salvar={salvar} />)}
          </div>
        </div>
      ))}
    </Bloco>
  );
}

export default function CompendioDod({ fichas = [], salvar }) {
  const [secao, setSecao] = useState("regras");
  const [alvoId, setAlvoId] = useState("");
  const [busca, setBusca] = useState("");
  const resultados = buscarNoCompendio(busca);
  const nomeDaSecao = (id) => SECOES.find((s) => s.id === id)?.nome || id;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div>
        <h2 style={{ margin: "0 0 4px", fontFamily: fTitulo, letterSpacing: 3, color: C.osso, fontSize: 22 }}>COMPÊNDIO SKYFALL</h2>
        <div style={{ fontFamily: fTexto, fontSize: 13.5, color: C.ossoSuave, fontStyle: "italic" }}>Livro Básico do Skyfall RPG organizado por assunto. Cada item mostra a página do livro.</div>
      </div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "8px 12px" }}>
        <Search size={16} color={C.ossoSuave} />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar regra, arma, magia, condição…" aria-label="Buscar no compêndio"
          style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none", color: C.osso, fontFamily: fTexto, fontSize: 15 }} />
      </label>
      {busca.trim().length >= 2 ? (
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ fontFamily: fMono, fontSize: 11, color: C.ossoSuave }}>{resultados.length} resultado(s)</div>
          {resultados.slice(0, 80).map((r, i) => (
            <button key={i} type="button" onClick={() => { setSecao(r.secao); setBusca(""); }}
              style={{ textAlign: "left", cursor: "pointer", background: C.painel, border: `1px solid ${C.linha}`, borderRadius: 10, padding: "10px 12px", color: C.osso }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontFamily: fTitulo, color: C.vela }}>{r.titulo}</span>
                <span style={{ fontFamily: fMono, fontSize: 11, color: C.ossoSuave }}>{nomeDaSecao(r.secao)} · p. {r.pagina}</span>
              </div>
              {r.texto && <div style={{ fontFamily: fTexto, fontSize: 13, color: C.ossoSuave, marginTop: 4 }}>{r.texto}</div>}
            </button>
          ))}
        </div>
      ) : (
        <>
          <nav aria-label="Seções do compêndio" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {SECOES.map((s) => {
              const ativa = s.id === secao;
              return (
                <button key={s.id} type="button" onClick={() => setSecao(s.id)} aria-pressed={ativa}
                  style={{ cursor: "pointer", borderRadius: 999, padding: "6px 12px", fontFamily: fTitulo, fontSize: 12, letterSpacing: 0.8,
                    background: ativa ? C.vela : "transparent", color: ativa ? C.noite : C.osso, border: `1px solid ${ativa ? C.vela : C.linha}` }}>
                  {s.nome}
                </button>
              );
            })}
          </nav>
          <Secao id={secao} fichas={salvar ? fichas : []} salvar={salvar} alvoId={alvoId} setAlvoId={setAlvoId} />
        </>
      )}
      <div style={{ fontFamily: fTexto, fontSize: 12, color: C.ossoSuave, fontStyle: "italic" }}>
        Fonte: Skyfall RPG — Livro Básico. Resumos e tabelas para consulta na mesa; a regra completa está no livro, na página indicada.
      </div>
    </div>
  );
}
