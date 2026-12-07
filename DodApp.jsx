// Dance of the Dead (DoD) — site à parte do Point (07/12, pedido do Pedro).
// Segue o sistema Skyfall RPG (d20). Não carrega nada do Point: nem fichas,
// nem mundo, nem banco. Por enquanto é a casa da mesa: a ficha ainda vai ser
// criada (aba Fichas mostra o esqueleto), a aba Sistema resume as regras com
// as nossas palavras (o livro é comercial: nada de texto copiado dele aqui,
// o site é público) e a aba Plano lista o que falta decidir e construir.
import React, { useState } from "react";
import { Moon, Skull, ScrollText, BookOpen, ListChecks, Swords, Heart, Sparkles, Flame, Shield, Users, Feather, ArrowLeftRight } from "lucide-react";

// Paleta: noite, osso, vela e sangue — "fantasia trágica".
const DOD = {
  noite: "#15121C",
  noite2: "#1E1A28",
  painel: "#241F31",
  linha: "#3A3348",
  osso: "#ECE4D3",
  ossoSuave: "#B9AF9C",
  vela: "#D9A441",
  sangue: "#9E2F3C",
  espectro: "#7FB8AE",
};
const fonteTitulo = "'Cinzel', serif";
const fonteTexto = "'Spectral', serif";
const fonteMono = "'IBM Plex Mono', monospace";

const ABAS = [
  { id: "inicio", label: "Início", icon: Moon },
  { id: "fichas", label: "Fichas", icon: ScrollText },
  { id: "sistema", label: "Sistema", icon: BookOpen },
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
      <div style={{ position: "relative", overflow: "hidden", borderRadius: 14, padding: "34px 28px", background: `radial-gradient(120% 140% at 85% 0%, #3B2E52 0%, ${DOD.noite2} 55%, ${DOD.noite} 100%)`, border: `1px solid ${DOD.linha}` }}>
        <Lua />
        <div style={{ fontFamily: fonteMono, fontSize: 11, letterSpacing: 4, color: DOD.espectro }}>MESA · SKYFALL RPG</div>
        <h1 style={{ margin: "8px 0 6px", fontFamily: fonteTitulo, fontSize: "clamp(28px, 5vw, 46px)", letterSpacing: 6, color: DOD.osso }}>DANCE OF THE DEAD</h1>
        <p style={{ margin: 0, maxWidth: 560, fontFamily: fonteTexto, fontStyle: "italic", fontSize: 16, color: DOD.ossoSuave }}>
          Uma mesa de fantasia trágica. As fichas ainda vão nascer aqui; por enquanto este é o salão vazio antes do baile.
        </p>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {[
          { id: "fichas", t: "Fichas", d: "Nenhuma ficha ainda. Veja como a ficha Skyfall vai ficar.", icon: ScrollText, cor: DOD.vela },
          { id: "sistema", t: "Sistema", d: "Resumo das regras do Skyfall que a ficha vai calcular.", icon: BookOpen, cor: DOD.espectro },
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

// Esqueleto da ficha: os blocos que a ficha Skyfall vai ter.
const ATRIBUTOS = [["FOR", "Força"], ["DES", "Destreza"], ["CON", "Constituição"], ["INT", "Inteligência"], ["SAB", "Sabedoria"], ["CAR", "Carisma"]];
function Fichas() {
  const bloco = (t, itens, icon, cor) => (
    <Cartao titulo={t} icon={icon} cor={cor}>
      <ul style={{ margin: 0, paddingLeft: 18, color: DOD.ossoSuave, fontSize: 13.5 }}>{itens.map((i) => <li key={i}>{i}</li>)}</ul>
    </Cartao>
  );
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Cartao titulo="Fichas" icon={ScrollText}>
        <p style={{ margin: 0 }}>Ainda não há fichas no Dance of the Dead. Abaixo está o esqueleto da ficha Skyfall que vamos construir. Os números são calculados pelo site; o jogador só escolhe.</p>
      </Cartao>
      <div data-dod-esqueleto style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}>
        <Cartao titulo="Atributos e Proteções" icon={Shield} cor={DOD.espectro} style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }}>
            {ATRIBUTOS.map(([sig, nome]) => (
              <div key={sig} style={{ border: `1px solid ${DOD.linha}`, borderRadius: 10, padding: "10px 8px", textAlign: "center", background: DOD.noite2 }}>
                <div style={{ fontFamily: fonteMono, fontSize: 11, color: DOD.espectro, letterSpacing: 2 }}>{sig}</div>
                <div style={{ fontFamily: fonteTitulo, fontSize: 24, color: DOD.osso }}>+0</div>
                <div style={{ fontSize: 11, color: DOD.ossoSuave }}>{nome}</div>
                <div style={{ fontFamily: fonteMono, fontSize: 10.5, color: DOD.vela, marginTop: 4 }}>Proteção 10</div>
              </div>
            ))}
          </div>
        </Cartao>
        {bloco("Quem é", ["Nome, retrato e jogador", "Legado (e Maldição, se houver)", "Antecedente e evento marcante", "Classe e Trilha (multiclasse)", "Nível e bônus de proficiência", "Deslocamento, idiomas, atributo de conjuração"], Feather, DOD.vela)}
        {bloco("Recursos", ["Pontos de vida (dado de vida + CON)", "Pontos de ênfase (pelo nível)", "Catarse (até 5, dado d6)", "Pontos de sombra (começa com 5)", "Testes de morte e grilhão"], Heart, DOD.sangue)}
        {bloco("Perícias e testes", ["Lista de perícias com proficiência", "Rolagem d20 + atributo + proficiência", "Vantagem e desvantagem", "Catarse somando ou tirando 1d6"], Sparkles, DOD.espectro)}
        {bloco("Combate e magia", ["Ataques contra a Proteção do alvo", "Habilidades com custo em ênfase e modificações", "Magias por camada (truques, superficial, rasa, profunda)", "Descritores"], Swords, DOD.sangue)}
        {bloco("Equipamento", ["Armas, armaduras e escudos", "Volume e riqueza", "Itens mágicos e sintonização (CAR)", "Consumíveis"], Flame, DOD.vela)}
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
        Resumo nosso, para a ficha. A regra completa está no Livro Básico do Skyfall RPG; o texto dele não é copiado para cá porque o site é público.
      </div>
    </div>
  );
}

const PLANO = [
  { t: "Ficha Skyfall", itens: ["Identidade: nome, retrato, jogador, legado, maldição, antecedente, classe e trilha, nível", "Atributos com Proteções calculadas", "PV, PE, catarse e sombra com botões de gastar e recuperar", "Perícias com proficiência e rolagem d20", "Ataques, habilidades e magias com custo em ênfase", "Equipamento, volume e riqueza"] },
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

export default function DodApp({ onTrocarSite }) {
  const [aba, setAba] = useState("inicio");
  return (
    <div data-site="dod" style={{ minHeight: "100vh", background: `linear-gradient(180deg, ${DOD.noite} 0%, ${DOD.noite2} 100%)`, color: DOD.osso }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Spectral:ital,wght@0,400;0,500;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap'); body { margin: 0; background: ${DOD.noite}; }`}</style>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, padding: "16px 24px", borderBottom: `1px solid ${DOD.linha}`, background: "#0F0D15" }}>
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
        <nav aria-label="Seções do DoD" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {ABAS.map((a) => {
            const ativa = aba === a.id;
            return (
              <button key={a.id} type="button" onClick={() => setAba(a.id)} aria-pressed={ativa}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, cursor: "pointer", border: `1px solid ${ativa ? DOD.vela : "transparent"}`, background: ativa ? "#ffffff0d" : "transparent", color: ativa ? DOD.vela : DOD.ossoSuave, fontFamily: fonteTitulo, fontSize: 12, letterSpacing: 1 }}>
                <a.icon size={14} /> {a.label}
              </button>
            );
          })}
        </nav>
      </header>
      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "22px 16px 40px" }}>
        {aba === "inicio" && <Inicio irPara={setAba} />}
        {aba === "fichas" && <Fichas />}
        {aba === "sistema" && <Sistema />}
        {aba === "plano" && <Plano />}
      </main>
    </div>
  );
}
