import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useId } from "react";
import { createPortal } from "react-dom";
import {
  Users, UserCog, Swords, Map as MapIcon, Sparkles, Plus, X, Dices, ChevronLeft,
  Pencil, Trash2, Save, ShieldHalf, Shield, Flame, Droplet, BookOpen, Landmark,
  ChevronDown, ChevronRight, Star, Crown, Home, ScrollText, Target, Check,
  Upload, Download, ExternalLink, Eye, EyeOff, Route, RefreshCw,
  ChevronUp, UserPlus, Skull, Play, StopCircle, Network, Tags, Search,
  Lock,
  Music as MusicIcon,
  Images as ImagesIcon,
} from "lucide-react";
import GestaoDeMusica, { CORES_GESTAO_POINT } from "./GestaoDeMusica.jsx";
import GestaoDeBiblioteca from "./GestaoDeBiblioteca.jsx";
import { useBiblioteca, npcsParaMesa } from "./biblioteca.js";
import { EVENTO_ABRIR_ABA } from "./trilhaLista.js";
import {
  GRADE_VALUE, GRADE_ORDER, grauNumero, LETRAS_GRAU,
  ATTR_LIST, ATRIBUTOS_GERAIS_LIST, ATRIBUTOS_GERAIS_DEFAULT, ATRIBUTOS_GERAIS_KEYS, getAttrGrade,
  PROFICIENCIAS_LIST, PROFICIENCIAS_DEFAULT,
  STAT_LIST, DEFAULT_STAT_LINKS, STAT_BASE_DEFAULTS, STAT_PROF_LINK, STAT_USA_GRAU_CHEIO,
  ACERTOS_POR_TIPO, computeAcertoTipo,
  PROC_ABILITIES, categoriaDaHabilidade, CATEGORIA_ORDEM, PROC_ABILITIES_AGRUPADAS, MAX_PROCS,
  TIPOS_ATAQUE, BASE_ATTACK_TYPES,
  attrBonus, computeMaxHP, computeMaxSP, computeMaxMana, MANA_MIN, MANA_MAX, parseFlatBonus, quebrarMana, repararMana,
  quebrarSP, repararSP,
  limiarDaHabilidade, attrLabelDaHabilidade, findTriggeredProc, computeStat, rollSuccessDice,
  defaultAttacksForCharacter, temDescritor, rolarComSortudo, resolveAtaque, resolveRolagemDefesa,
  diceAtaqueFisico, diceAtaqueMagico, diceBaseMagica, extraDeManaMagica, aplicarFerimentos,
  contagemOficiosMagicos, diceRecuperacaoMana,
  descritoresEfetivosDoAtaque, LIMIAR_SUCESSO, LIMIAR_BLINDADO, resolveAtaqueEmArea,
} from "./engine.js";
import {
  MAGIAS, getMagiaPorId, DISCIPLINAS, getDisciplinaPorId, nomeDaDisciplina, MAX_DISCIPLINAS, BONUS_GRAU_POR_OFICIO, ENCANTAMENTOS, getEncantamentoPorId,
  ALQUIMIA, getItemAlquimicoPorId, CONDUITE_MAGICO, INVOCACAO, getInvocacaoPorId,
  PROFICIENCIAS_DE_OFICIO, getHabilidadeDeOficioPorId, PASSIVA_POR_OFICIO, textoDaPassivaDoOficio,
  quantidadeDeFrascos, frascosDaFicha, encherFrasco, FRASCOS_EXTRAS_ALQUIMIA, periciaDeOficioCobreArma, periciaDeOficioCobreArmadura, treinoDeOficioNaProficiencia,
} from "./data/magias.js";
import { ARMAS, getArmaPorId, descritoresEfetivosArma, normalizarDescritoresArma, profKeyDaArma, ALCANCE_LABEL } from "./data/armas.js";
import {
  DESCRITORES, DESCRITORES_POR_ID, TIPOS_DESCRITOR, DESCRITORES_INTERNOS,
  resolverDescritorToken, nomeDoToken, textoComN, marcarDescritoresNoTexto,
} from "./data/descritores.js";
import {
  ARMADURAS, getArmaduraPorId, armadurasDoSlot,
} from "./data/armaduras.js";
import { grupoDoPersonagem, reporSidepoint } from "./sidepoint.js";
import {
  criarEncontro, criarCombatentePersonagem, criarCombatenteAvulso,
  adicionarCombatente, removerCombatente, atualizarCombatente, reordenar,
  alternarEstado, alternarAcaoGasta, proximoTurno, registrarRolagemManutencao,
  registrarAcao, normalizarEncontro, ESTADOS_COMBATE, LADOS,
} from "./encontro.js";
import { reporCidadesSemente, idsCidadesSemente } from "./cidades.js";
import { aplicarFichaSuthDoFate, preencherReinoSuth } from "./suth.js";
import {
  TIPOS_RELACAO, infoTipoRelacao, reporPessoasDoReino, mesclarPessoasComOverride,
  gruposDoReino, relacoesDoPersonagem, itensVisiveis,
} from "./pessoasReino.js";
import { layoutGenealogia, ligacoesVisiveis as ligacoesVisiveisNaArvore, CARTAO_LARGURA, CARTAO_ALTURA } from "./arvoreLayout.js";
import {
  slugificar, paraPercentual, bboxPoligono, calcularRecorte,
  cidadesPosicionadas, personagemDaPessoa,
} from "./mapaMundo.js";
import { textoVisivel, entradasVisiveis, npcVisivel, npcsPorReinoECidade, normalizarModo, CHAVE_MODO, MAPA_MUNDO } from "./mundo.js";
import {
  montarArvoreMundo, ehPendencia, filtrarArvore, resumoArvore,
  todosOsIds, idsSecoesApenas, idsAbertosPadrao,
} from "./arvoreMundo.js";
import { KATALAO_INFO, FRONTIER, NPC_GRUPOS, NPCS } from "./mundoDados.js";
import { iconePara, ICONES } from "./icones-racas.jsx";
import {
  listaRacas, encontrarRaca, encontrarPrincipal, encontrarSecundaria, descritoresDeSelecao,
  comGrausEfetivos, BONUS_GRAU_ESCOLHA_POR_HABILIDADE, DESCRITOR_ESCOLHA_POR_HABILIDADE, disciplinasDoPersonagem,
} from "./racasCatalogo.js";
import { TIPO_DISCIPLINA_ARQUETIPO, getVariacaoPorId, habilidadesDeArquetipoDoPersonagem, tagDaHabilidade, custoDaHabilidade, idDaHabilidade, BONUS_GRAU_POR_ARQUETIPO, habilidadesIniciaisDaVariacao } from "./data/arquetipos.js";
import { senhaGmConfere, gmLiberadoNoNavegador, liberarGmComSenha, bloquearGmNoNavegador } from "./gmSenha.js";
import { POSTURAS, maestriaDoPersonagem, estiloDaFicha, posturaAtiva, modificadoresDisponiveis, custoDoUso, trocaGratisRestante, trocarPostura, escolherModificador, alternarSegundo, aplicarEstiloNoAtaque, consumirModificadores, repeteNaFicha, CUSTO_TROCA_POSTURA, CUSTO_SEGUNDO_MODIFICADOR } from "./data/estilo.js";
import { RUNAS, GRUPOS_RUNA, grupoDaRuna, custoDaRuna, textoDoCusto, runasEquipadasDaFicha, equiparRuna, desequiparRuna, motivoParaNaoAtivar, ativarRuna, repararRuna, resumoDasRunas, maxRunasEquipadas } from "./data/runas.js";
import { CHAVE_EDICOES_HABILIDADES, aplicarEdicoes, normalizarEdicoes, catalogoDeHabilidadesEditaveis, camposDaChave, definicaoDoCampo, valorOriginal, editarCampo, restaurarChave } from "./data/edicoesHabilidades.js";
import { storage, checkSeedOpportunity, commitSeedFromLocal } from "./storage.js";
import { supabase } from "./supabaseClient.js";
import MesaView from "./MesaView.jsx";
import JogadoresView from "./JogadoresView.jsx";
import { fichaDoHash, fichaVisivelPara } from "./linkFicha.js";
import { criarConexaoMesa, fichasDoJogador } from "./mesa.js";
import {
  carregarPersonagensRemotos, enviarPatchPersonagem, apagarPersonagemRemoto, assinarMudancas,
  diffPersonagens, aplicarLinhaRemota, removerLinhaRemota, aplicarRecarga,
} from "./sincronizacao.js";
import { buildBackup, parseBackup } from "./backup.js";
import { normalizarEstado } from "./normalizar.js";
import { migrarPersonagens } from "./personagens.js";
import { mesclarCidadeComOverride, normalizarItemLista, paraItemLista } from "./cidadeOverrides.js";
import { mesclarNpcComOverride } from "./npcOverrides.js";
import { uploadPortrait, removePortrait } from "./imageUpload.js";
import { duracaoRolagem, faceDoDado } from "./rolagemAnimada.js";
import {
  TIPOS_ROTA, TIPO_ROTA_PADRAO, ESTILO_ROTA,
  caminhoSuave, simplificarTraco, grudarNaCidade,
  normalizarRota, migrarRotas, rotasVisiveis, rotuloRota,
} from "./rotasMapa.js";

/* ---------------------------------------------------------------
   TOKENS — paleta inspirada em Fire Emblem: Three Houses (fundo
   pergaminho creme, cabeçalhos em roxo profundo, dourado para
   números e destaques, texto em tinta escura sobre o papel).
----------------------------------------------------------------*/
const INK = "#2B2116";
const PANEL = "#F3E9D2";
const PANEL_2 = "#EADFC0";
const LINE = "#C9B78E";
const PARCHMENT = "#2B2116";
const MUTED = "#6B5D45";
const BRASS = "#A9762C";
const BRASS_BRIGHT = "#8B6914";
const EMBER = "#A83A2E";
const PURPLE = "#4B3B6B";
const PURPLE_LIGHT = "#6B5590";
const PURPLE_TEXT = "#F3E9D2";
// MP (Mana Points) é sempre azul; SP (Soul Points) é sempre verde, em qualquer
// referência visual no app (bolinhas, textos, ícones).
const MP_COLOR = "#4A6B96";
const SP_COLOR = "#4A7A4E";


// 24/10: atributos e proficiências usam número (0..5); Singularidade e
// grau de habilidade antiga continuam em letra — as duas chaves apontam pra
// mesma cor (0=F ... 5=A).
const GRADE_COLOR = {
  0: "#7A3B3B", 1: "#5A6B69", 2: "#78725A", 3: "#9C7A3E", 4: "#B8862A", 5: "#8B6914",
  F: "#7A3B3B",
  E: "#5A6B69",
  D: "#78725A",
  C: "#9C7A3E",
  B: "#B8862A",
  A: "#8B6914",
  S: "#B8622A",
  SS: "#C24A1E",
  EX: "#A8341E",
  "Divino": "#B8850F",
};

// Cor fixa pro "bônus de habilidade de raça" nas barrinhas de Atributo/Proficiência
// (AttrBar) — azul, sem relação com GRADE_COLOR/a cor da habilidade, pra sempre
// significar a mesma coisa em qualquer raça/habilidade: "esse pedaço do grau
// veio de uma escolha, não é o grau base salvo na ficha".
const BONUS_RACIAL_COR = "#2F6FDE";

function tierColor(level) {
  if (!level) return MUTED;
  const l = level.toUpperCase();
  if (l.includes("DIVINO")) return GRADE_COLOR.Divino;
  if (l.includes("EX")) return GRADE_COLOR.EX;
  if (l.includes("SS")) return GRADE_COLOR.SS;
  if (l.startsWith("S")) return GRADE_COLOR.S;
  for (const g of LETRAS_GRAU) if (l.startsWith(g)) return GRADE_COLOR[g];
  return BRASS;
}


const CATEGORIA_GERAL_INFO = {
  combate: { label: "Combate", color: BRASS_BRIGHT },
  fisica: { label: "Física", color: EMBER },
  social: { label: "Social", color: "#5C86B0" },
  mental: { label: "Mental", color: PURPLE },
};

const FACTIONS = ["Hetalion", "Katalão", "Maxis Power", "Suth", "Goethia", "Amaranth/Omem", "Aurora (Sidepoint)", "Outra"];

const FACTION_SEAL = {
  "Hetalion": "#8AA6A3",
  "Katalão": "#B0784F",
  "Maxis Power": "#8E7FB0",
  "Suth": "#C7994F",
  "Goethia": "#6E8F6B",
  "Amaranth/Omem": "#C7994F",
  "Aurora (Sidepoint)": "#B5654A",
  "Outra": "#9C8F78",
};

/* ---------------------------------------------------------------
   SISTEMA — regras, status, equipamentos e catálogo de habilidades
   (extraído de Ficha_Base_N_Point.docx e HABILIDADES_CONHECIDAS.docx)
----------------------------------------------------------------*/
const ABILITIES_CATALOG = [{"id": "tecnica_de_defesa_bloqueio", "name": "Técnica de defesa : (bloqueio)", "category": "ativa", "subtype": "Defensivas", "reviewed": true, "intro": "Técnica defensiva com arma ou corpo, dominando uma região.", "cost": "Resposta +2mp ou 1sp", "tiers": ["E- Se um inimigo entrar na sua zona, pode gastar a reação para um ataque de oportunidade.", "D- Pode gastar a reação para tentar bloquear um golpe recebido (efeito situacional, sem bônus fixo).", "C- +1 na Defesa.", "B- +1 na Defesa adicional se não mudar de zona (total +2).", "A- Gasta a reação para cancelar 1 sucesso do acerto inimigo (não crítico)."], "revisado_v2": true}, {"id": "giro_defensivo_b_bloqueio", "name": "Giro defensivo B: (bloqueio)", "category": "ativa", "subtype": "Defensivas", "reviewed": true, "intro": "Movimento circular com arma ou corpo, criando uma zona de defesa maior contra projéteis.", "cost": "Resposta +2mp ou 1sp", "tiers": ["E- Ataques à distância contra você têm desvantagem nesta rodada.", "D- Se o inimigo mudou de zona antes de atacar, pode reagir com um ataque de oportunidade.", "C- +1 na Defesa.", "B- +1 na Defesa adicional contra ataques à distância (total +2).", "A- Reduz em 1 a Confirmação de dano de um ataque recebido (não crítico), uma vez por turno."], "revisado_v2": true}, {"id": "borrao_esquiva", "name": "Borrão: (esquiva)", "category": "ativa", "subtype": "Defensivas", "reviewed": true, "intro": "Usa mana para se mover como um borrão, melhorando a esquiva.", "cost": null, "tiers": ["E- Ataques à distância contra você têm desvantagem.", "D- Se você se moveu uma zona, o inimigo tem -1 no Acerto contra você por movimento realizado.", "C- +1 na Defesa.", "B- +1 na Defesa adicional (total +2).", "A- Gasta a reação para cancelar 1 sucesso do acerto inimigo (não crítico)."], "revisado_v2": true}, {"id": "manobra_evasiva_b_esquiva", "name": "Manobra Evasiva B: (esquiva)", "category": "ativa", "subtype": "Defensivas", "reviewed": true, "intro": "Movimento acrobático que evita golpes e escapa de áreas de efeito.", "cost": null, "tiers": ["E- Cancela um ataque de oportunidade contra você.", "D- Usando a reação, pode se mover após receber um ataque.", "C- +1 na Defesa.", "B- +1 na Defesa adicional (total +2).", "A- Gasta a reação para cancelar 1 sucesso do acerto inimigo (não crítico)."], "revisado_v2": true}, {"id": "escudo_de_mana_b_bloqueio", "name": "Escudo de mana B: (bloqueio)", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Cria um escudo de energia que bloqueia ataques.", "cost": null, "tiers": ["E- Cria um escudo que bloqueia um ataque (efeito situacional, sem bônus fixo ainda).", "D- Pode gastar 1mp a mais para reduzir em 1 a Confirmação de dano recebida enquanto o escudo durar.", "C- +2 na Defesa enquanto o escudo estiver ativo.", "B- Estende o escudo (+2 na Defesa) para todos os aliados na sua zona.", "A- +1 na Resistência Natural enquanto o escudo estiver ativo."], "revisado_v2": true}, {"id": "golpe_poderoso_b", "name": "Golpe poderoso B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Concentra poder em um ataque poderoso.", "cost": "+2mp ou 1sp", "tiers": ["E- Se o ataque só causar CONTATO, ainda assim causa 1 de Confirmação de dano.", "D- Causa ARREMESSO no CONTATO com o alvo.", "C- +1 na Confirmação de dano.", "B- +1 na Confirmação de dano adicional (total +2).", "A- A Confirmação de dano ignora até 2 pontos de Resistência do alvo."], "revisado_v2": true}, {"id": "golpe_penetrante_b", "name": "Golpe penetrante B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Concentra poder em um ataque que perfura defesas.", "cost": "+2mp ou 1sp", "tiers": ["E- O ataque ignora a armadura inimiga, confirmando contra a Resistência Natural.", "D- No CONTATO, ainda assim causa 1 de Confirmação de dano.", "C- +1 na Confirmação de dano.", "B- +1 na Confirmação de dano adicional (total +2).", "A- +1 no Acerto deste ataque."], "revisado_v2": true}, {"id": "golpe_veloz_b", "name": "Golpe Veloz B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Concentra poder em um ataque veloz.", "cost": "+2mp ou1sp", "tiers": ["E- Ganha prioridade +1 neste turno.", "D- Se possuir prioridade acima do inimigo, ganha +1 na Confirmação de dano.", "C- +1 no Acerto.", "B- +1 no Acerto adicional (total +2).", "A- +1 na Confirmação de dano."], "revisado_v2": true}, {"id": "golpe_preciso_b", "name": "Golpe Preciso B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Concentra poder em um ataque preciso.", "cost": "+2mp ou1sp", "tiers": ["E- Se você não se moveu neste turno, o inimigo tem -1 na Defesa contra este ataque.", "D- Uma habilidade de esquiva do inimigo não reduz o seu Acerto neste ataque.", "C- +1 no Acerto.", "B- +2 no Acerto (em vez de +1).", "A- +1 na Confirmação de dano."], "revisado_v2": true}, {"id": "lamina_de_energia_b_mana_alma", "name": "Lâmina de energia B (Mana)(Alma)", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Cria uma lâmina de Mana/Alma capaz de cortar matéria.", "cost": "+1mp/ quebra mp", "tiers": ["E- Quebra 1mp para criar e manter uma arma de mana/alma: curto alcance, Zona local, Acerto 0, dano +2, ferida S.", "D- Com +1mp, pode atacar a 1 zona de distância usando a arma criada.", "C- +1 na Confirmação de dano com a arma criada.", "B- Causa CHAMAS no CONTATO.", "A- +1 no Acerto com a arma criada."], "revisado_v2": true}, {"id": "golpe_duplo_b", "name": "Golpe duplo B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Golpe duplo rápido.", "cost": "+2mp ou 1sp", "tiers": ["E- Pode atacar dois alvos diferentes a curta distância.", "D- Pode realizar dois ataques de curta distância como um único ataque, com -1 na Confirmação de dano.", "C- +1 no Acerto ao usar o ataque duplo.", "B- Efeitos de status do ataque duplo são dobrados.", "A- Remove o -1 na Confirmação de dano do ataque duplo."], "revisado_v2": true}, {"id": "corte_do_vento_b", "name": "Corte do vento B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Ataque cortante à distância.", "cost": "+2mp ou 1sp", "tiers": ["E- Seu golpe cortante de curta distância ganha +1 de alcance.", "D- Pode atacar um alvo a curta e um a longa distância na mesma ação.", "C- +1 no Acerto.", "B- +1 na Confirmação de dano.", "A- Um crítico no Acerto soma +1 na Confirmação de dano (uma vez por teste)."], "revisado_v2": true}, {"id": "impacto_de_pressao_b", "name": "Impacto de pressão B", "category": "ativa", "subtype": "Ofensivas", "reviewed": true, "intro": "Ataque contundente à distância.", "cost": "+2mp ou 1sp", "tiers": ["E- Seu ataque contundente ganha alcance de longa distância (+1 zona).", "D- Se o ataque acertar, causa ARREMESSO no alvo (ferida limitada a 1 no total).", "C- +1 no Acerto.", "B- +1 na Confirmação de dano.", "A- Causa ARREMESSO também no CONTATO."], "revisado_v2": true}, {"id": "golpe_de_fluxo_b", "name": "Golpe de fluxo B", "category": "ativa", "subtype": "Magia", "reviewed": true, "intro": "Ataque que interfere no fluxo do inimigo.", "cost": "+2mp ou 1sp", "tiers": ["E- Reduz a ferida causada em 1 (troca por outro efeito da habilidade).", "D- No CONTATO, o alvo tem -1d10 na recuperação de MP e perde a reação até o fim de uma manutenção.", "C- +2 no Acerto.", "B- No CONTATO, causa 1 nível de ENVENENAMENTO por mana.", "A- +1 no Acerto e +1 na Confirmação de dano."], "revisado_v2": true}, {"id": "magia_mana_pura_b", "name": "Magia (mana pura) B", "category": "ativa", "subtype": "Magia", "reviewed": true, "intro": "Usa mana para criar magias de mana pura — solidificando-a em constructos ou efeitos básicos. Cada opção abaixo funciona como um Ataque próprio; cadastre o que for aprendido na tabela de Ataques da ficha.", "cost": "Ação", "tiers": ["E- 1MP — Shin: área, Zona local, Acerto +3, dano +1, ferida 1. / 1MP — Tiro mágico: distância, Zona 3, Acerto +2, dano +1+S, ferida 1.", "D- 2MP — Torrente mágica: distância ou curta, Zona 3, Acerto +1, dano +1+S, ferida S. / 1MP — Tiro vazio: distância ou curta, Zona 2, Acerto +2, dano S+2, ferida 0. / 1MP B.Ação — limpa superfícies ou cria luz com mana pura.", "C- 2MP — Bombardeio de mana: área, Zona 4, Acerto 2S, dano 1+S, ferida S. / 1MP — Bombardeio vazio: mesma área, ferida 0.", "B- 2MP — Tiro duplo: dois tiros mágicos, ou um tiro mágico e um Shin. / 3MP+1SP — realiza o bombardeio de mana duas vezes."], "revisado_v2": true}, {"id": "encantamento_b", "name": "Encantamento B", "category": "ativa", "subtype": "Magia", "reviewed": true, "intro": "Usa mana para criar encantamentos em si mesmo (um por vez). Gasta 2mp na manutenção para trocar de encantamento.", "cost": "manutenção + quebra 1MP por encantamento", "tiers": ["E- Elemento (se possuir um Sistema elemental): Pyro adiciona CHAMAS, Cyro adiciona DESACELERAÇÃO por congelamento, Hydro adiciona ENVENENAR necrótico, Anemo adiciona EMPURRAR ao que for encantado.", "D- Pode aplicar um dos encantamentos em um aliado em vez de si mesmo.", "C- Escolha um enquanto ativo: +1 na Confirmação de dano (Força), +1 no Acerto (Mira), +1 de prioridade (Velocidade), +1 na Defesa (Esquiva), ou +1 na Resistência Natural (Resistência).", "B- Probabilidade: pode re-rolar um dado do encantado, uma vez por rodada.", "A- Geo: o encantamento de Confirmação de dano sobe para +2."], "revisado_v2": true}, {"id": "sensor_b", "name": "Sensor B", "category": "ativa", "subtype": "Magia", "reviewed": true, "intro": "Usa mana para criar um sensor mágico.", "cost": "situacional", "tiers": ["E- 1MP: quebra 1MP e marca até 4 pessoas (C-5, B-6), compartilhando visão e comunicação entre elas.", "D- 1MP, como ação: transfere 1 de MP para alguém marcado (custo total 2 de MP).", "C- 1MP, como ação: prepara um efeito em um alvo marcado — ao ser atacado, ele declara e rola a defesa antes do ataque. Enquanto não ativado, não recupera o MP gasto.", "B- 1MP, como ação: um alvo marcado ganha 1 re-roll até o próximo turno, ou pode realizar um movimento."], "revisado_v2": true}, {"id": "sopro_de_dragao_tipo", "name": "Sopro de dragão (tipo)", "category": "ativa", "subtype": "Técnicas de luta", "reviewed": true, "intro": "Sopro de energia usável de formas variadas. Cada opção funciona como um Ataque próprio; cadastre na tabela de Ataques.", "cost": "situacional", "tiers": ["1MP — Sopro preciso: distância, Zona 2, Acerto +2, dano +1, ferida 1.", "2MP — Sopro destruidor: área, Zona 3 (afeta a zona adjacente), Acerto 2S, dano 2+S, ferida S.", "B.Ação, 1MP — Sopro de reforço: encanta a arma/garras por um turno, +1 na Confirmação de dano.", "Variações elementais: Pyro adiciona CHAMAS aos sopros. Geo soma +1 nas Confirmações de dano. Toxic permite ENVENENAMENTO biológico no acerto."], "revisado_v2": true}, {"id": "olho_da_mente_c", "name": "Olho da mente C", "category": "ativa", "subtype": "Técnicas de luta", "reviewed": true, "intro": "Usa instinto e treino para achar vulnerabilidades e prever movimentos inimigos.", "cost": "Resposta 2MP ou 1SP", "tiers": ["E- Antecipa o próximo golpe contra você (efeito situacional, sem bônus fixo ainda).", "D- Um 9 natural no Acerto conta como crítico, uma vez por teste.", "C- +1 na Defesa.", "B- +1 na Defesa adicional (total +2).", "A- Se rolar 1+ crítico no Acerto neste turno, sua próxima Confirmação de dano ganha +1."], "revisado_v2": true}, {"id": "stances_n_stances", "name": "Stances: N+ (Stances)", "category": "ativa", "subtype": "Técnicas de luta", "reviewed": true, "intro": "Adepto de várias artes marciais — pode adotar uma stance por vez.", "cost": "Manutenção 1sp", "tiers": ["E- Troca de stance com B.Ação+1mp (sem gastar SP) ou B.Ação+movimento. Stances situacionais disponíveis: Cobra (reação: ataca um alvo na mesma zona que atacar um aliado) e Área de controle (reação: ataca um alvo na mesma zona que lhe atacar).", "D- Pode gastar 1 SP para ativar um efeito de stance não usado na rodada.", "C- Stances numéricas disponíveis: Águia (+1 no Acerto), Jaguar (+1 na Defesa), Leão (+1 na Confirmação de dano), Tatu (-1 na Confirmação de dano recebida). Escorpião permanece situacional: se superar os sucessos do inimigo ao defender, reação de ataque de oportunidade.", "B- Pode gastar 1 SP e quebrar +1mp para manter duas stances ativas ao mesmo tempo.", "A- Ao entrar em stance, pode gastar +1 SP para dobrar o efeito numérico da stance ativa. Leopardo desbloqueada: +1 de prioridade."], "revisado_v2": true}, {"id": "tecnicas_de_foco_b", "name": "Técnicas de foco B", "category": "ativa", "subtype": "Utilidade", "reviewed": true, "intro": "Grande foco inicial usado como recurso para ganhar bônus.", "cost": "Ação+ 1MP", "tiers": ["E- Usa Ação para ficar Focado até sofrer uma ferida; enquanto focado, vantagem em testes mentais (sem bônus fixo ainda). Não recupera o MP gasto enquanto estiver focado.", "D- Pode gastar o foco (perdendo o efeito) para ganhar 1 sucesso automático em um teste.", "C- Enquanto focado, +1 no Acerto.", "B- Enquanto focado, +1 na Defesa (total: +1 Acerto e +1 Defesa).", "A- Enquanto focado, +1 na Resistência Natural (+2 se estiver com apenas 1 de HP)."], "revisado_v2": true}, {"id": "bombas_b", "name": "Bombas B", "category": "passiva", "subtype": "Utilidade", "reviewed": true, "intro": "Possui uma variedade de bombas ocultas no corpo. Você às recupera em descanso longo. Você possui uma quantidade de bombas igual ao nível.", "cost": "Ação e 1 bomba", "tiers": ["Para cada nível desta habilidade, você tem um slot de bomba a mais e um tipo de bomba a mais para produzir. E- 1, D-2, C-3, B-4.", "As bombas desta habilidade não contam para itens usáveis em batalha. Se possuir uma oficina também é capaz de produzir suas próprias bombas.", "Os tipos de bomba pode incluir:", "Bomba de fumaça: Cria uma zona visão obscurecida.", "Bomba explosiva: Explode uma zona em até 1 de distância=>Tipo de ataque: area=> Zona 2=> Acerto: 2S=> dano: S+1 => ferida: S", "Bomba de gosma: Cria uma explosão de gosma que restringe em uma zona, a zona com gosma se torna especial. Tipo de ataque: Área => Zona 2=> Acerto: ENRAIZAMENTO.", "Bomba de interferência: Cria partículas em uma zona que dificultam a recuperação de mana durante um turno. Distância de até 2 zona: Todos na zona rolam com desvantagem a recuperação de mana.", "Bomba pyro: Tipo de ataque: Área => Zona 2=> Acerto: 2S => dano: CHAMAS", "Bomba eletro: Tipo de ataque: Área => Zona 2=> Acerto: 2S => dano: CARGA: 1- nada. 2- CHAMAS. 3- Vantagem no CHAMAS.", "Bomba de veneno: Tipo de ataque: Área => Zona 2=> ENVENENAMENTO biológico.", "Bomba de gelo: Tipo de ataque: Área => Zona 2=> DESACELERAÇÃO por gelo."]}, {"id": "forte_b", "name": "Forte B", "category": "passiva", "subtype": "Atributos", "reviewed": true, "intro": "Possui uma força acima do padrão**.", "cost": null, "tiers": ["E- Com B.Ação, pode adicionar ARREMESSO a um ataque de Força.", "D- +1d10 em testes genéricos de Força.", "C- +1 na Confirmação de dano em ataques de Força.", "B- +1 na Confirmação de dano adicional em ataques de Força (total +2).", "A- Sucesso automático em testes de Força fora de combate."], "revisado_v2": true}, {"id": "percepcao_b", "name": "Percepção B", "category": "passiva", "subtype": "Atributos", "reviewed": true, "intro": "Possui uma percepção acima do padrão", "cost": null, "tiers": ["E- +1 zona de alcance em ataques a longa distância.", "D- +1d10 em testes genéricos de Percepção.", "C- +1 no Acerto em ataques de mira ou precisão.", "B- +1 no Acerto adicional em ataques de mira ou precisão (total +2).", "A- Com B.Ação, soma +1 na Confirmação de dano de um ataque (uso único por turno)."], "revisado_v2": true}, {"id": "agilidade_b", "name": "Agilidade B", "category": "passiva", "subtype": "Atributos", "reviewed": true, "intro": "Possui uma agilidade acima do padrão", "cost": null, "tiers": ["E- Prioridade +1 na iniciativa.", "D- +1d10 em testes genéricos de Agilidade.", "C- +1 na Defesa.", "B- +1 na Defesa adicional (total +2).", "A- +5 na iniciativa."], "revisado_v2": true}, {"id": "resistente_b", "name": "Resistente B", "category": "passiva", "subtype": "Atributos", "reviewed": true, "intro": "Possui uma resistência além do padrão.", "cost": null, "tiers": ["E- Com B.Ação, fica imune a um efeito de ENRAIZAMENTO ou que interrompa seu movimento até o próximo turno.", "D- +1d10 em testes genéricos de Resistência.", "C- +1 HP e +1 na Resistência Natural.", "B- +1 na Resistência Natural adicional e +1 na Resistência Armadura.", "A- Sucesso automático em testes de Resistência fora de combate."], "revisado_v2": true}, {"id": "inteligencia_b", "name": "Inteligência B", "category": "passiva", "subtype": "Atributos", "reviewed": true, "intro": "Possui uma capacidade de raciocínio e compreensão além do padrão.", "cost": null, "tiers": ["E- Uma vez por turno, pode aumentar em 1 a rolagem de um dado do Acerto.", "D- +1d10 em testes genéricos de dedução ou compreensão.", "C- +1 no dado de recuperação de MP na manutenção.", "B- Ganha uma propriedade de nível E ou D de uma habilidade passiva de Técnica ou Magia que não possua.", "A- Escolha uma habilidade ativa para ganhar um \"+\" extra, podendo alternar uma linha por outra do mesmo nível."], "revisado_v2": true}, {"id": "persistente_b", "name": "Persistente B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "Você possui uma força de vontade poderosa, o mantendo na luta a menos que sofra um dano fatal.", "cost": null, "tiers": ["E- +1d10 (ou retira 1d10) em testes que envolvam Determinação, à sua escolha.", "D- Como B.Ação, pode fazer o teste de um efeito que esteja sofrendo sem esperar o fim do turno.", "C- +1 HP e +1 SP.", "B- +1 SP adicional (total +2).", "A- Se seu HP chegar a zero, continua até -1, a menos que sofra um crítico."], "revisado_v2": true}, {"id": "mestre_de_arma_de_haste_b", "name": "Mestre de arma de haste B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista no uso da arma de escolha.", "cost": null, "tiers": ["E- Usando a arma de haste, pode re-rolar um dado do Acerto.", "D- Se um inimigo sair da sua zona, pode reagir com um ataque de oportunidade com vantagem.", "C- +1 na Confirmação de dano com a arma de haste.", "B- +1 na Confirmação de dano adicional com a arma de haste (total +2).", "A- Ataques de oportunidade com a arma de haste têm vantagem automaticamente."], "revisado_v2": true}, {"id": "mestre_de_longo_alcance_b", "name": "Mestre de longo alcance B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista no uso desta arma ou técnicas de longa distância.", "cost": null, "tiers": ["E- Usando armas, técnicas ou magias de longa distância, pode re-rolar um dado do Acerto.", "D- Ataques de longa distância ganham +1 zona de alcance.", "C- +1 no Acerto em ataques de longa distância.", "B- +1 na Confirmação de dano contra armaduras em ataques de longa distância.", "A- +1 no Acerto adicional em ataques de longa distância (total +2)."], "revisado_v2": true}, {"id": "mestre_de_arma_pessoal_b", "name": "Mestre de arma pessoal B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista no uso da arma de escolha.", "cost": null, "tiers": ["E- Pode aumentar em 1 um dado do Acerto com a arma de escolha.", "D- Usando a arma de escolha, pode re-rolar um dado do Acerto.", "C- +1 na Confirmação de dano com a arma de escolha.", "B- +1 na Defesa enquanto empunhar a arma de escolha.", "A- +1 na Confirmação de dano adicional com a arma de escolha (total +2)."], "revisado_v2": true}, {"id": "mestre_de_arma_dupla_b", "name": "Mestre de arma dupla B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista em usar duas armas ao mesmo tempo. Precisando usar uma arma em cada mão para usar as seguintes habilidades. (Pode ser usada com punhos)", "cost": null, "tiers": ["E- Com B.Ação, realiza dois ataques no turno com -1 de ferida; contam como um único efeito de ataque.", "D- Os dois ataques passam a causar efeitos individualmente.", "C- +1 na Defesa no turno em que usar os dois ataques.", "B- +1 na Confirmação de dano no segundo ataque do turno.", "A- +1 na Confirmação de dano adicional no segundo ataque do turno (total +2)."], "revisado_v2": true}, {"id": "mestre_de_arma_pesada_b", "name": "Mestre de arma pesada B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista em usar as duas mãos ao manipular sua arma.", "cost": null, "tiers": ["E- Pode re-rolar um dado do Acerto ao usar a arma com as duas mãos.", "D- Armas pesadas causam ARREMESSO sem dano adicional; sem desvantagem ao usar nas duas mãos.", "C- +1 na Confirmação de dano com armas pesadas.", "B- +1 na Confirmação de dano adicional com armas pesadas (total +2).", "A- No CONTATO com arma pesada, ainda assim causa 1 de Confirmação de dano."], "revisado_v2": true}, {"id": "mestre_de_arma_precisa_b", "name": "Mestre de arma precisa B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista em usar uma arma enquanto a outra está livre.", "cost": null, "tiers": ["E- Pode re-rolar um dado do Acerto ao usar uma arma com a outra mão livre.", "D- Ao rolar 1+ crítico no Acerto, pode rolar +1d10 adicional no Acerto.", "C- +1 no Acerto com uma arma e a outra mão livre.", "B- +1 no Acerto adicional (total +2).", "A- +1 na Confirmação de dano com uma arma e a outra mão livre."], "revisado_v2": true}, {"id": "mestre_de_defesa_b", "name": "Mestre de defesa B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista em usar uma arma enquanto a outra está livre.", "cost": null, "tiers": ["E- Pode usar a habilidade de escudo em um aliado na sua zona.", "D- Reduz em 1 a Confirmação de dano recebida (não crítico), uma vez por turno.", "C- +1 na Defesa.", "B- +1 na Resistência Natural.", "A- +1 na Defesa adicional (total +2)."], "revisado_v2": true}, {"id": "mestre_desarmado_b", "name": "Mestre desarmado B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista em usar as mãos como arma.", "cost": null, "tiers": ["E- Ao rolar crítico em ataque desarmado, causa ARREMESSO.", "D- Se obtiver mais sucessos do que o necessário ao ser atacado a curta distância, pode reagir com ataque de oportunidade sem gastar a reação de Giro Defensivo, se usada.", "C- +1 na Confirmação de dano em ataques desarmados.", "B- +1 na Confirmação de dano adicional em ataques desarmados (total +2).", "A- Uma vez por turno, pode re-rolar um dado do Acerto em um ataque desarmado."], "revisado_v2": true}, {"id": "mestre_em_arte_marcial_b", "name": "Mestre em arte marcial B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "É um especialista em um estilo de luta.", "cost": null, "tiers": ["E- Uma vez por turno, pode re-rolar um dado de valor 1 no Acerto.", "D- Ao rolar crítico em ataque, +1 na Confirmação de dano de todos os ataques no turno.", "C- Pode usar a habilidade ativa Stances sem consumir um slot de habilidade ativa.", "B- Não gasta SP ao entrar em stance.", "A- +1 na Defesa enquanto estiver em uma stance."], "revisado_v2": true}, {"id": "mestre_do_critico_b", "name": "Mestre do crítico B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "Você tem como aproveitar as oportunidades a seu favor.", "cost": null, "tiers": ["D- Um crítico natural no Acerto soma +1 na Confirmação de dano (uma vez por teste).", "C- Ao rolar um crítico, pode re-rolar um sucesso não crítico — esse novo resultado conta como sucesso automático.", "B- Pode transformar um 9 natural em crítico, uma vez por rodada.", "A- O bônus de +1 na Confirmação de dano por crítico deixa de ser limitado a uma vez por teste."], "revisado_v2": true}, {"id": "mestre_em_armadura_b", "name": "Mestre em armadura B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "Você sabe tirar o melhor proveito de sua armadura.", "cost": null, "tiers": ["E- Armaduras pesadas deixam de dar desvantagem em ataques de oportunidade.", "D- Pode trocar de armadura como B.Ação em vez de Ação.", "C- +1 na Resistência Armadura.", "B- +1 na Resistência Armadura adicional (total +2).", "A- +1 na Defesa enquanto estiver com armadura equipada."], "revisado_v2": true}, {"id": "mestre_em_movimentacao_b", "name": "Mestre em movimentação B", "category": "passiva", "subtype": "Técnicas", "reviewed": true, "intro": "Possui uma forma de se mover com facilidade", "cost": null, "tiers": ["E- Pode mudar de zona com até 1 nível de diferença de altura.", "D- Com 1MP e B.Ação, realiza um movimento extra (2MP para dois movimentos extras, se já tiver essa melhoria).", "C- +10 na iniciativa.", "B- Pode usar desengajamento como B.Ação.", "A- +1 na Defesa ao se mover pelo menos uma zona no turno."], "revisado_v2": true}, {"id": "oficio_magico_b", "name": "Ofício Mágico B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui aprendizado de Magia, sendo capaz de abrir tela mágica e ter um reservatório maior de mana. Também é capaz de usar magias de nível C com maior eficiência.", "cost": null, "tiers": ["E-Pode abrir a tela de mana, capaz de analisar efeitos mágicos já existentes e criar magias ou itens mágicos gastando tempo livre.", "D- Ganha +1 MP.", "C-Pode criar e obter itens mágicos. Pode usar a habilidade de magia pura sem gastar slot de habilidade, mas ela possui +1mp para seus efeitos. Se usar a habilidade de magia pura usando slot de habilidade, poderá aumentar em +1 em um dado de magias conjuradas.", "B- Possui um slot extra para itens mágicos. Pode aumentar em +1 em um dado de magia."]}, {"id": "potencial_magico_ofensivo_b", "name": "Potencial mágico ofensivo B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Suas magias carregam maior potencial ofensivo.", "cost": null, "tiers": ["E- Pode transformar uma habilidade ativa não mágica, em mágica. Habilidades mágicas não podem usar SP para contornar o custo.", "D- Suas magias possuem +1 na confirmação de dano.", "C- Pode gastar +1mp para aumentar em 2 zonas uma magia. Permite também ao realizar uma magia em área, escolher um alvo para não sofrer seu efeito.", "B- Com B.Ação, pode adicionar um elemento que possua em uma magia sem gastar mp extra.", "A- Tiro mágico agora causa S de ferida em vez de 1."]}, {"id": "circulos_magicos_b", "name": "Círculos mágicos B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "É capaz de criar círculos mágicos, preparando suas magias para o futuro.", "cost": null, "tiers": ["E- Pode com +1MP+MP da magia que pretende criar em um círculo mágico em uma zona. Pode criar uma condição para o círculo ser ativado ou pode ativar como B.Ação o círculo em turnos subsequentes. Uma vez que o círculo é ativado, ele usa a magia ligada a ele. Limite de 1 círculo.", "D- A magia ao ser criada pelo círculo, possui +1 no acerto ou +1 no dano, definido na hora de criar o círculo. Pode criar 1 círculo mágico.", "C- Pode criar +1 círculo mágico e círculos mágicos aumentam o alcance da magia em 1.", "B- Pode usar Ação+B.Ação+2MP+MP da magia para criar um círculo mágico em uma zona adicionando a magia um efeito elemental. Ele segue as mesmas regras dos outros círculos mágicos. (não precisa ter o sistema para adicionar o elemento na magia)", "A- Círculos mágicos custam um a menos de MP."]}, {"id": "mutacao_de_magia_b", "name": "Mutação de magia B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui a capacidade de alterar a magia.", "cost": null, "tiers": ["E- Pode usar 1SP para pagar o custo de magias.", "D- Pode com 1SP usar magias de 1MP como B.Ação sem gastar mana.", "C-Pode usar 1SP para garantir 1S no acerto de uma magia. Se usado em magias que possuem S no acerto, ele adiciona +1.", "B- Ao usar uma magia, pode adicionar 1 em uma rolagem. Uma vez por teste."]}, {"id": "grimorio_magico_b", "name": "Grimório mágico B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui efeitos mágicos preparados de forma que não precisa ter sistemas para ter alguns beneficios.", "cost": null, "tiers": ["E- Pode escolher um benefício de um sistema elemental e adicionar a uma magia, criando uma nova magia que agora faz parte da sua lista de opções. Limite de 1 magia criada. (D: 2 magias criadas) (C: 3 magias criadas)", "B- Pode escolher um benefício ativo de um sistema principal e adicionar a uma magia, criando uma nova magia que agora faz parte de sua lista de opções. Limite de 1 magia criada.", "Você pode alterar as magias criadas gastando 1 tempo."]}, {"id": "magia_arma_explosiva_a", "name": "Magia(arma) explosiva A", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Pode usar as magias ou habilidades de área com melhor proficiência.", "cost": null, "tiers": ["E- magias e armas explosivas possuem +1 de alcance.", "D- alvos possuem -1 na defesa contra seus ataques em área (A-2)", "C- aliados na área do ataque possuem 1 sucesso garantido na defesa", "B-bombardeio mágico e afins agora são 3 sucessos garantidos no acerto usando B.Ação+1mp. Condicionais:"]}, {"id": "acesso_a_armas_b", "name": "Acesso a armas B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite começar com um arsenal que pode ser acessado por um portal ou alguma forma secreta do corpo.", "cost": null, "tiers": ["E- Você pode ter mais um item usável. (B- +2 itens)", "D- Permite recarregar armas ou trocar de armas como B.Ação.", "C- Permite trocar arma uma vez por turno como ação livre e tem +1 item equipável.", "B-Permite usar bombas e itens como B.Ação."]}, {"id": "campo_de_forca_b", "name": "Campo de força B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "O usuário possui um campo de força, o defendendo de golpes de longa distância.", "cost": null, "tiers": ["E- -1 em um dado de ataque de longa distância em você.", "D- Você possui re-roll contra uma \"propriedade única\" de ataque.", "C- -1 em um dado de ataque inimigo em você.", "B- A primeira resistência do turno possui +1."]}, {"id": "sniper_b", "name": "Sniper B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui uma forma de aumentar o alcance de suas armas de longa distância ou habilidades.", "cost": null, "tiers": ["E- Armas de longa distância podem alcançar duas zona a mais. (C: 3 zonas a mais, com desvantagem)", "D- Armas de longa distância possuem +1 no acerto em alvos em até 2 zonas de distância.", "C- Armas de longa distância possuem +1 na confirmação em alvos em até 2 zonas de distância.", "B- Ataques de longa distância podem gastar movimento para atacar com vantagem."]}, {"id": "ocultacao_de_presenca_b", "name": "Ocultação de presença B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "É capaz de ocultar sua presença e realizar ataques surpresa.", "cost": null, "tiers": ["E-Como ação pode ocultar sua presença em regiões de visão obstruída ou de dificuldade. É necessários dois sucessos>5 (C- 3 sucessos) acumulados para localizar o usuário. Enquanto oculto, ele pode se mover sem aparecer para o inimigo, porém sempre que ele terminar um turno em uma região imprópria para se ocultar, ele perde 1 dos sucessos que precisam para encontrá-lo. (caso chegue a zero sucessos, ele é revelado automaticamente)", "D- Ao atacar um alvo de sua forma oculta, rola +1d10 (B=2d10) de dados de acerto."]}, {"id": "voar_tipo_flutuacao_tengou", "name": "Voar tipo: Flutuação Tengou", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Enquanto possuírem suas penas secas, podem flutuar em até cem metros de distância do solo com as asas fechadas, ou dois quilômetros com ela aberta.", "cost": null, "tiers": ["Pode-se ignorar diferença de altura entre zonas.", "Ataques de oportunidades feitos contra você tem desvantagem.", "Armadura pesada não causa -1 na prioridade."]}, {"id": "voar_tipo_asas", "name": "Voar tipo: asas", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Enquanto não possuir seu movimento restrito, pode voar.", "cost": null, "tiers": ["Pode-se ignorar diferença de altura entre zonas.", "Ataques de oportunidades feitos contra você tem desvantagem.", "Quando usa a ação para se movimentar em uma zona aérea, se move com 2 de movimento."]}, {"id": "sistema_psiquico", "name": "Sistema Psíquico", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar poderes psíquicos a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Ganha +1 acerto e ENVENENAMENTO por psicose.", "Defensivo- ganha re-roll em um dado de defesa, prevendo o golpe.", "Especial- causa DESACELERAMENTO por fraqueza em todos os inimigos na zona.", "B.Ação- Pode levitar objetos pequenos com o poder da mente. Sistemas elemental: Um sistema elemental precisa ser usado em conjunto de uma habilidade, ele pode adicionar uma das propriedades que possui de acordo com a habilidade que é usada junto."]}, {"id": "sistema_pyro", "name": "Sistema pyro", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar fogo a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Adiciona +1 na confirmação de dano e efeito CHAMAS a uma habilidade ofensiva.", "Defensivo- Ao usar uma habilidade defensiva, se defender, realiza uma confirmação para CHAMAS.", "Especial- Seu próximo ataque ou habilidade, causa CHAMAS em todos na zona de efeito.", "B.Ação- Pode apagar ou acender fogo de forma que não cause ferida."]}, {"id": "pyromancer", "name": "Pyromancer", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui grande afinidade com o sistema pyro.", "cost": null, "tiers": ["D- Confirma chamas com +1.", "C-Se possuir, pode usar o sistema pyro em ações normais. Se não possuir, escolhe uma propriedade do sistema para ter.", "B- Pode adicionar o efeito CHAMAS às habilidades e golpes sem consumir MP.", "A- Ao confirmar um ou mais CHAMAS, role CHAMAS sem ativar essa habilidade."]}, {"id": "sistema_electro", "name": "Sistema electro", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar eletricidade a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Role CARGA, onde 1:+1 acerto. 2: CHAMAS. 3: vantagem na confirmação de CHAMAS.", "Defensivo- Se o inimigo teve todas as confirmações de dano falhas, role CARGA, 1:nada. 2: role CHAMAS no agressor. 3: vantagem na confirmação de CHAMAS.", "Especial- Role CARGA, 1: prioridade +1. 2: Seu próximo ataque ou habilidade, causa CHAMAS em um outro alvo na mesma zona. 3: Seu próximo ataque causa, CHAMAS em um alvo na mesma zona..", "B.Ação- Pode gerar corrente elétrica ou absorver eletricidade de forma que não cria feridas."]}, {"id": "electromancer_b", "name": "Electromancer B", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui grande afinidade com o sistema electro.", "cost": null, "tiers": ["D- Ao usar o sistema electro, sempre começa com CARGA 1. Fora do sistema electro, ganha um re-roll em um teste de CARGA.", "C- Se possuir, pode usar o sistema electro em ações normais. Se não possuir, escolhe uma propriedade do sistema para ter.", "B- Pode adicionar CARGA, 1: nada. 2: CHAMAS, 3: vantagem na confirmação de chamas em habilidades normais e golpes sem consumir MP.", "A- CARGAS do sistema electro ganham um re-roll e: 4: CHAMAS."]}, {"id": "sistema_cryo", "name": "Sistema cryo", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar gelo a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Adiciona +1 no acerto e o efeito DESACELERAÇÃO por congelamento a uma habilidade ofensiva.", "Defensivo- Ao usar uma habilidade defensiva, a maior confirmação de dano recebida é comparada a um 10. Se o dano for interrompido, o alvo sofre DESACELERAÇÃO, rolando com vantagem.", "Especial- Ao acertar um alvo, o causa -1d10 na regeneração de MP.", "B.Ação- Pode congelar superfícies ou descongelar objetos, esta habilidade não causa feridas ou status."]}, {"id": "cryomancer", "name": "Cryomancer", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui grande afinidade com o sistema cryo.", "cost": null, "tiers": ["D- Os testes contra sua DESACELERAÇÃO por congelamento, possuem -1 na confirmação inicial.", "C-Se possuir, pode usar o sistema cryo em ações normais. Se não possuir, escolhe uma propriedade do sistema para ter.", "B- Não gasta MP extra para adicionar DESACELERAÇÃO por congelamento em suas habilidades ou golpes.", "A- Ao causar DESACELERAÇÃO em alguém sem desaceleração, causa 2 níveis de desaceleração em vez de 1."]}, {"id": "sistema_geo", "name": "Sistema Geo", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar terra a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Ganha +1 na confirmação de dano e DESACELERAÇÃO por peso a uma habilidade ofensiva.", "Defensivo- Ao usar uma habilidade defensiva, a maior confirmação de dano recebida é comparada a um 10. Se o dano for interrompido, o alvo sofre ENRAIZADO, rolando com vantagem.", "Especial- Uma habilidade ganha a propriedade de causar ENRAIZADO.", "B.Ação- Pode moldar a terra na sua zona, de forma simples."]}, {"id": "geomancer", "name": "Geomancer", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui grande afinidade com o sistema Geo.", "cost": null, "tiers": ["D- Testes contra ENRAIZADO possuem -1 na confirmação.", "C-Se possuir, pode usar o sistema geo se em ações normais. Se não possuir, escolhe uma propriedade do sistema para ter.", "B- Não gasta MP extra para adicionar DESACELERAÇÃO por peso em suas habilidades.", "A- Ao causar DESACELERAÇÃO por peso ou ENRAIZAMENTO, causa o outro efeito também."]}, {"id": "sistema_hydro", "name": "Sistema hydro", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar água a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Ganha +1 confirmação de dano e uma habilidade ofensiva ganha ENVENENAMENTO de forma necrótica.", "Defensivo- A defesa ganha +1 na resistência e previne um dano de CHAMAS.", "Especial- Como B.ação após usar uma habilidade, diminui um nível de ENVENENAMENTO ou DESACELERAÇÃO de você ou um alvo na mesma zona.", "B.Ação- Pode criar água ou secar áreas, a água gerada não mata a sede."]}, {"id": "hydromancer", "name": "Hydromancer", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui grande afinidade com o sistema hydro.", "cost": null, "tiers": ["D- Testes contra seus ENVENENAMENTO necrótico possuem -1 na confirmação.", "C-Se possuir, pode usar o sistema hydro em ações normais. Se não possuir, escolhe uma propriedade do sistema para ter.", "B- Não gasta MP extra para adicionar ENVENENAMENTO necrótico em suas habilidades.", "A- Ao causar ENVENENAMENTO ou usar suas habilidades para reduzir um nível de ENVENENAMENTO ou DESACELERAÇÃO, recupere 1MP."]}, {"id": "sistema_anemo", "name": "Sistema anemo", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Permite adicionar vento a habilidades usando +1MP**.", "cost": null, "tiers": ["Ofensivo - Ganha +1 no acerto e adiciona ARREMESSO a uma habilidade ofensiva.", "Defensivo- role CARGA. 1: defesa +1. 2: causa ARREMESSO se defender todo o ataque. 3: o ARREMESSO é ativado mesmo sem defender o ataque.", "Especial- Adiciona a uma habilidade, a capacidade de usar movimento como reação após ela ser realizada.", "B.Ação- Pode gerar ventos simples."]}, {"id": "anemomancer", "name": "Anemomancer", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Possui grande afinidade com o sistema anemo.", "cost": null, "tiers": ["D- Testes contra seu ARREMESSO, possuem -1 na confirmação.", "C-Se possuir, pode usar o sistema anemo em ações normais. Se não possuir, escolhe uma propriedade do sistema para ter.", "B- Não gasta MP extra ao aumentar o alcance de suas habilidades em 1.", "A- Ganha a habilidade de voar tipo tengou sem consumir slot e sem asas. Possui vantagem contra ENRAIZAMENTO e aumenta o alcance de seus ataques físicos normais em 1. Sistemas principal: Apenas um sistema pode estar ativo por vez."]}, {"id": "sistema_gigas", "name": "Sistema Gigas", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em alteração de magia**. Mantendo quebrado 1HP, ganha:", "cost": null, "tiers": ["Possui +1 na recuperação de MP.", "Com +1MP, um ataque ganha +2 zonas de distância.", "Com +1MP, aumenta o acerto de uma magia em 1."]}, {"id": "sistema_uniao", "name": "Sistema União", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em suporte**. Mantendo quebrado 1HP, ganha:", "cost": null, "tiers": ["Na manutenção, pode rolar a recuperação de MP de um aliado na mesma zona em vez da sua.", "Com +1MP, faz com que um aliado na mesma zona realize movimento.", "Com +1MP, realiza o movimento do turno novamente."]}, {"id": "sistema_kronos", "name": "Sistema Kronos", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em velocidade**. Mantendo quebrado 1HP, ganha:", "cost": null, "tiers": ["Possui prioridade +1.", "Com +1MP, pode usar o movimento do turno novamente.", "Com +1MP, refazer um teste inteiro (você e o inimigo re-rolam os dados)."]}, {"id": "sistema_alma", "name": "Sistema Alma", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em energia de Alma**. Mantendo quebrado 1HP ganha:", "cost": null, "tiers": ["Com B.Ação, cria uma aura de influência que preenche sua zona o garantindo +1 no acerto dentro da zona. Nos turnos seguintes, pode gastar 1MP para aumentar a área em uma zona.", "Com +1SP, consome a aura, evitando um golpe em área ou ganhando vantagem em um teste, se teleportando dentro da zona. Não pode se teleportar no mesmo turno que cria a aura.", "Com +1MP, infunde sua área de influência na arma ou magia, perdendo o efeito dela no turno para dar a propriedade de CHAMAS astrais. A aura retorna ao tamanho normal após usar."]}, {"id": "sistema_arcanis", "name": "Sistema Arcanis", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em armazenamento**. Mantendo quebrado 1HP ganha:", "cost": null, "tiers": ["Possui +1MP.", "Ação +1MP, ganha 2MP.", "Uma vez por turno, pode dar 1MP seu para um aliado na mesma zona."]}, {"id": "sistema_thalia", "name": "Sistema Thalia", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em mudança de probabilidade**. Mantendo quebrado 1HP, ganha:", "cost": null, "tiers": ["Ações de rolagem vs rolagem na sua zona são feitas com 4d10 em vez de 3 como base. (aliados e inimigos também)", "Com +1MP, refaz um teste inteiro (você e o inimigo re-rolam os dados).", "Com +1MP, transforma uma falha crítica em um sucesso."]}, {"id": "sistema_necron", "name": "Sistema Necron", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado em vitalidade**. Gasta 1SP, ganha:", "cost": null, "tiers": ["Ganha +1HP.", "Com B.Ação, gasta 1HP para recuperar 1HP de um aliado. Isso recobra a consciência de aliados caídos.", "Com B.Ação, gasta 1SP para recuperar 1HP."]}, {"id": "sistema_dulahan", "name": "Sistema Dulahan", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado no ataque**. Mantendo quebrado 1HP, ganha:", "cost": null, "tiers": ["Pode ganhar +1d10 nos ataques, mas sofre -1d10 quando é atacado.", "Com +1MP, ganha +1 no acerto e confirmação de dano, em troca de -1 na defesa até o próximo turno.", "Com +1MP, seu rolou um crítico no acerto, +1 na Confirmação de dano."]}, {"id": "sistema_umbra", "name": "Sistema Umbra", "category": "passiva", "subtype": "Magia", "reviewed": true, "intro": "Usa um sistema de mana focado na defesa**. Mantendo quebrado 1HP, ganha:", "cost": null, "tiers": ["Pode ganhar +1 na Defesa, mas sofre -1d10 ao atacar.", "Com +1MP, ganha +1 na defesa e na resistência, mas perde 1 no ataque.", "Com +1MP, não sofre o -1d10 em um ataque neste turno. Extra:", "**Chefão A:** habilidade única de inimigos muito fortes.", "E- +1 HP, MP. SP", "D- Possui um turno extra na iniciativa, porém não pode repetir as mesmas ações e só pode usar movimento em uma delas.", "D+- Pode usar movimento nas duas ações, ou repetir a ação.", "C- Ganha um efeito na manutenção referente a seu poder. Ganha uma reação extra e regenera 1MP na manutenção após rolar a regeneração.", "C+ - Rola com vantagem nos testes de resistência.", "B- Ganha ação lendária, que são 3 opções de ações fixas para usar no fim do turno de um inimigo.", "A- +1HP, MP, SP. +1 nas resistencias. +1 nos acertos, defesas e confirmações de dano. No início do turno regenera +1MP. ```{=html} <!-- --> ```", "**Regra de ouro B (civilização):** Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "Possui +1d10 em rolagens envolvendo relações políticas e de interações sociais.", "É capaz de fazer uma rolagem para obter ou achar formas de obter recursos dentro de uma civilização.", "Possui uma base secreta de fácil acesso dificultando inimigos de atacá-la em seu domínio.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```", "**Regra de ouro B (Magos):** Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "Possui +1d10 em rolagens envolvendo relações entre magos e de interações acadêmicas.", "É capaz de fazer uma rolagem para obter ou achar formas de obter informação académica ou pontos de mana.", "Possui uma oficina mágica de fácil acesso que lhe garante ingredientes e ferramentas para o ofício.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```", "**Regra de ouro B (Arte marcial):** Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "Possui +1d10 em rolagens envolvendo relações entre guerreiros e de interações do mundo das artes marciais.", "É capaz de fazer uma rolagem para obter ou achar formas de obter informação de mestres ou guerreiros poderosos.", "Consegue facilmente identificar pessoas poderosas e saber a diferença de nivel e seus estilos de luta.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```", "**Regra de ouro B (submundo):** Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "Possui +1d10 em rolagens envolvendo relações ao submundo, organizações criminosas e de interações ilícitas.", "É capaz de fazer uma rolagem para obter ou achar informações de criminosos ou do submundo.", "Possui acesso a caminhos que outros não possuem.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```", "**Rastreadora B (área) :** Você é perito em achar rastros dos outros, capaz de investigar e obter informantes que o levarão a seu alvo.", "Possui +1d10 em rolagens envolvendo localizar indivíduos ou pontos de interesse.", "É capaz de fazer uma rolagem para obter ou achar formas de encontrar indivíduos famosos ou pontos de interesse.", "É capaz de localizar bases secretas ou regiões que possuem defesas para se ocultar.", "Pessoas de Ascensão menor não podem ter sua presença oculta de você. ```{=html} <!-- --> ```", "**Adaptabilidade A:** Você carrega consigo instrumentos para uma grande variedade de situações. Você consegue se adaptar bem a novos ambientes.", "Pode considerar que possui instrumentos para situações inesperadas.", "Possui equipamentos escondidos no corpo, cada um preparado para situações inesperadas. Você também é perito em usar tais equipamentos.", "Considera que possui 3 pontos de preparo por descanso longo, cada um deles pode ser usado para \"gerar\" uma ferramenta ou instrumento necessário para uma situação. ```{=html} <!-- --> ```", "Possui uma de cada bomba por descanso longo a seguir:", "Bomba de fumaça: Cria uma zona de 10m de raio de visão obscurecida.", "Bomba de fogo: Explode em chamas, causando um ataque de=> Acerto área: 2 sucessos => Dano de fogo em esfera 30m: 5/10 R.N => 1+S. (Especial)", "Bomba de óleo: Cria uma superfície oleosa e de pouco atrito, ela é escorregadia e precisa de ao menos um sucesso para se manter firme sobre ela.", "Bomba de gelatina: Cria uma explosão de gosma que restringe o movimento de quem acerta, causando -1d10 em testes relacionados a se mover e reduzindo pela metade o movimento. Termos: Quando a habilidade diz que causa o efeito, o alvo ainda precisa rolar o teste descrito no termo. Termos do mesmo tipo, ficam mais fortes, enquanto termos diferentes se aculam separadamente. ( ENVENENAMENTO necrótico aumenta apenas pelo mesmo tipo. Alguem pode sofrer de ENVENENAMENTO necrótico nivel 1 e ENVENENAMENTO biológico nivel 1 ao mesmo tempo."]}, {"id": "chefao_a", "name": "Chefão A", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "habilidade única de inimigos muito fortes.", "cost": null, "tiers": ["E- +1 HP, MP. SP", "D- Possui um turno extra na iniciativa, porém não pode repetir as mesmas ações e só pode usar movimento em uma delas.", "D+- Pode usar movimento nas duas ações, ou repetir a ação.", "C- Ganha um efeito na manutenção referente a seu poder. Ganha uma reação extra e regenera 1MP na manutenção após rolar a regeneração.", "C+ - Rola com vantagem nos testes de resistência.", "B- Ganha ação lendária, que são 3 opções de ações fixas para usar no fim do turno de um inimigo.", "A- +1HP, MP, SP. +1 nas resistencias. +1 nos acertos, defesas e confirmações de dano. No início do turno regenera +1MP. ```{=html} <!-- --> ```"]}, {"id": "regra_de_ouro_b_civilizacao", "name": "Regra de ouro B (civilização)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "cost": null, "tiers": ["Possui +1d10 em rolagens envolvendo relações políticas e de interações sociais.", "É capaz de fazer uma rolagem para obter ou achar formas de obter recursos dentro de uma civilização.", "Possui uma base secreta de fácil acesso dificultando inimigos de atacá-la em seu domínio.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```"]}, {"id": "regra_de_ouro_b_magos", "name": "Regra de ouro B (Magos)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "cost": null, "tiers": ["Possui +1d10 em rolagens envolvendo relações entre magos e de interações acadêmicas.", "É capaz de fazer uma rolagem para obter ou achar formas de obter informação académica ou pontos de mana.", "Possui uma oficina mágica de fácil acesso que lhe garante ingredientes e ferramentas para o ofício.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```"]}, {"id": "regra_de_ouro_b_arte_marcial", "name": "Regra de ouro B (Arte marcial)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "cost": null, "tiers": ["Possui +1d10 em rolagens envolvendo relações entre guerreiros e de interações do mundo das artes marciais.", "É capaz de fazer uma rolagem para obter ou achar formas de obter informação de mestres ou guerreiros poderosos.", "Consegue facilmente identificar pessoas poderosas e saber a diferença de nivel e seus estilos de luta.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```"]}, {"id": "regra_de_ouro_b_submundo", "name": "Regra de ouro B (submundo)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "cost": null, "tiers": ["Possui +1d10 em rolagens envolvendo relações ao submundo, organizações criminosas e de interações ilícitas.", "É capaz de fazer uma rolagem para obter ou achar informações de criminosos ou do submundo.", "Possui acesso a caminhos que outros não possuem.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```"]}, {"id": "rastreadora_b_area", "name": "Rastreadora B (área)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "Você é perito em achar rastros dos outros, capaz de investigar e obter informantes que o levarão a seu alvo.", "cost": null, "tiers": ["Possui +1d10 em rolagens envolvendo localizar indivíduos ou pontos de interesse.", "É capaz de fazer uma rolagem para obter ou achar formas de encontrar indivíduos famosos ou pontos de interesse.", "É capaz de localizar bases secretas ou regiões que possuem defesas para se ocultar.", "Pessoas de Ascensão menor não podem ter sua presença oculta de você. ```{=html} <!-- --> ```"]}, {"id": "adaptabilidade_a", "name": "Adaptabilidade A", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": true, "intro": "Você carrega consigo instrumentos para uma grande variedade de situações. Você consegue se adaptar bem a novos ambientes.", "cost": null, "tiers": ["Pode considerar que possui instrumentos para situações inesperadas.", "Possui equipamentos escondidos no corpo, cada um preparado para situações inesperadas. Você também é perito em usar tais equipamentos.", "Considera que possui 3 pontos de preparo por descanso longo, cada um deles pode ser usado para \"gerar\" uma ferramenta ou instrumento necessário para uma situação. ```{=html} <!-- --> ```", "Possui uma de cada bomba por descanso longo a seguir:", "Bomba de fumaça: Cria uma zona de 10m de raio de visão obscurecida.", "Bomba de fogo: Explode em chamas, causando um ataque de=> Acerto área: 2 sucessos => Dano de fogo em esfera 30m: 5/10 R.N => 1+S. (Especial)", "Bomba de óleo: Cria uma superfície oleosa e de pouco atrito, ela é escorregadia e precisa de ao menos um sucesso para se manter firme sobre ela.", "Bomba de gelatina: Cria uma explosão de gosma que restringe o movimento de quem acerta, causando -1d10 em testes relacionados a se mover e reduzindo pela metade o movimento. Termos: Quando a habilidade diz que causa o efeito, o alvo ainda precisa rolar o teste descrito no termo. Termos do mesmo tipo, ficam mais fortes, enquanto termos diferentes se aculam separadamente. ( ENVENENAMENTO necrótico aumenta apenas pelo mesmo tipo. Alguem pode sofrer de ENVENENAMENTO necrótico nivel 1 e ENVENENAMENTO biológico nivel 1 ao mesmo tempo."]}, {"id": "oficio_metalico_area", "name": "Ofício metalico (área)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": false, "intro": "Você sabe mexer com metal??? -", "cost": null, "tiers": []}, {"id": "imparavel", "name": "Imparável", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": false, "intro": "Seu corpo dificilmente é forçado a ficar imóvel e uma vez em movimento, dificilmente é parado.", "cost": null, "tiers": ["Ganha 1d10 para qualquer teste que envolva movimentação ou para resistir efeitos que o prejudicam de alguma forma a mover seu corpo.", "Habilidades que impedem seu ataque de acertar, a menos que sejam ESQUIVAS, para cancelar um sucesso do usuário precisam usar dois sucessos ou um crítico. ```{=html} <!-- --> ```"]}, {"id": "forca_do_medo", "name": "Força do medo", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": false, "intro": "Sua aura emana uma força intimidadora, que faz com que os outros fiquem mais fracos só por sua presença.", "cost": null, "tiers": ["Ao acertar dois críticos em um teste de acerto, faz uma rolagem (3d10) para intimidar, para cada sucesso ganha os efeitos acumulados: -1- Garante ao ataque um de dano extra garantido; -2- Impede o inimigo de se mover -3- O alvo é considerado um nível de Ascenção menor para você até seu próximo turno.", "Ao matar um inimigo, todos que viram a execução, sofrem a rolagem de intimidação também. ```{=html} <!-- --> ```"]}, {"id": "regra_de_ouro_b_civilizacao_2", "name": "Regra de ouro B (civilização)", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": false, "intro": "Possui a capacidade de adquirir recursos com facilidade e possui um carisma elevada natural", "cost": null, "tiers": ["Possui +1d10 em rolagens envolvendo relações políticas e de interações sociais.", "É capaz de fazer uma rolagem para obter ou achar formas de obter recursos dentro de uma civilização.", "Possui uma base secreta de fácil acesso dificultando inimigos de ataca-la em seu domínio.", "Pessoas de Ascensão menor que a sua te respeitam, admiram ou temem. ```{=html} <!-- --> ```"]}, {"id": "aquele_que_se_esconde", "name": "Aquele que se esconde", "category": "passiva", "subtype": "Únicas/Especiais", "reviewed": false, "intro": "Possui uma entidade desconhecida no fundo de sua mente.", "cost": null, "tiers": ["Possui sucesso automático em testes envolvendo resistência de sua mente.", "Possui conhecimento de tecnologias acima do nível tecnológico do mundo.", "Possui acesso a uma voz desconhecida que possui bastante sabedoria consigo ganhando +2d10 em qualquer rolagem para determinar algum conhecimento histórico ou tecnológico do mundo."]}];

// Categoriza cada Habilidade Passiva de Combate pela área que ela afeta, direto
// a partir do gatilho: acerto_proprio -> Ataque, confirmacao_propria -> Confirmação
// de Dano, acerto_recebido -> Defesa, confirmacao_recebida/passivo_armadura -> Resistência.
// Cada categoria tem um ícone e uma cor próprios, mostrados perto da prioridade.
const HABILIDADE_CATEGORIA_INFO = {
  ataque: { label: "Ataque", icon: Swords, color: EMBER },
  confirmacao: { label: "Confirmação de Dano", icon: Flame, color: BRASS_BRIGHT },
  defesa: { label: "Defesa", icon: ShieldHalf, color: "#5C86B0" },
  resistencia: { label: "Resistência", icon: Shield, color: PURPLE },
};

// Texto de exibição dos descritores (character.descritores) — os 6 ids que o
// catalogo-racas.json usa hoje. O catálogo só guarda o id (ex.: "blindado"),
// sem rótulo/descrição pronta pra mostrar; esse mapa existe só pra isso, não
// pra regra nenhuma (a regra mora em engine.js — temDescritor/limiarAtaque).
// Limiar de Blindado atualizado pra 7+ em 13/10 (docs/SISTEMA_MAGIA.md —
// LIMIAR_BLINDADO) e unificado em 14/10 (docs/MUDANCAS_RACAS_E_MAGIA.md):
// Blindado Mágico deixou de existir separado — Blindado agora vale contra
// qualquer ataque, físico ou mágico. Entradas de descritor de ATAQUE/magia
// (magia, em_area, saturante, perfurante, letal) adicionadas em 13/10, pra
// exibição nas fichas de ataque/magia — ver data/magias.js e
// BASE_ATTACK_TYPES (engine.js). "resiste_a_magia" (14/10) é a nova
// habilidade de Descendentes de Arcani: ao defender de ataque com descritor
// Magia, rola 1 dado a menos e tem 1 sucesso sempre garantido.
// Valor sentinela da opção "Base mágica" no seletor de Atributo Geral do
// Teste (docs/SISTEMA_MAGIA.md item 4) — nunca colide com uma key real de
// ATRIBUTOS_GERAIS_LIST (todas vêm de engine.js, sem "__" no nome).
const BASE_MAGICA_KEY = "__base_magica__";

// DESCRITOR_INFO (21/10, migrado pra data/descritores.json): era um objeto
// literal com label/cor/descricao hardcoded pra cada descritor — virou um
// Proxy que resolve ao vivo a partir da fonte única (data/descritores.js),
// pra todo DESCRITOR_INFO[token] que já existia no código continuar
// funcionando sem precisar tocar em cada chamada. Tokens do glossário usam
// resolverDescritorToken (label já com o N, cor por tipo, descricao =
// regra com o N substituído); tokens que são só marcadores internos (não
// aparecem na tabela, ver DESCRITORES_INTERNOS em data/descritores.js)
// caem no segundo caso. Qualquer outro token devolve undefined, igual um
// objeto comum devolveria pra uma chave que não existe.
function corPorTipoDescritor(tipo) {
  switch (tipo) {
    case "Ataque": return EMBER;
    case "Efeito extra": return "#8B5A2B";
    case "Defesa": return "#5C86B0";
    case "Teste": return "#E0A800";
    case "Mana": return MP_COLOR;
    case "Prioridade": return "#4A9A6E";
    case "Condição": return BRASS_BRIGHT;
    case "Duração": return PURPLE;
    default: return MUTED;
  }
}
const DESCRITOR_INFO = new Proxy({}, {
  get(_alvo, token) {
    if (typeof token !== "string") return undefined;
    const resolvido = resolverDescritorToken(token);
    if (resolvido) {
      const { descritor, n } = resolvido;
      return {
        label: n != null ? `${descritor.nome} ${n}` : descritor.nome,
        cor: corPorTipoDescritor(descritor.tipo),
        descricao: textoComN(descritor.regra, n),
      };
    }
    const interno = DESCRITORES_INTERNOS[token];
    if (interno) return { label: interno.label, cor: MUTED, descricao: interno.descricao };
    return undefined;
  },
  has(_alvo, token) {
    return typeof token === "string" && (!!resolverDescritorToken(token) || !!DESCRITORES_INTERNOS[token]);
  },
});

// Listas curadas pro modo Ataque livre do painel Teste (14/10, mais tarde,
// pedido do Pedro: escolher Atributo + Proficiência + característica em vez
// de um ataque catalogado, e escolher a característica do ALVO em vez de
// atributo de defesa + Resistência Física) — ver CharacterSheet, `rollAtaque`/
// `ataqueAlvoSintetico`. Reaproveitam os labels/cores de DESCRITOR_INFO.
// 21/10: ganhou os descritores novos do glossário — todos aqui entram como
// grau 1 fixo (sem campo pra digitar N nessa UI simplificada; pra N maior,
// use um ataque catalogado ou a aba Magia).
// 07/11 (Pedro): "Em área" saiu desta lista — não muda a rolagem de um
// ataque contra um alvo só.
const CARACTERISTICAS_ATAQUE = [
  "letal", "preciso", "esmagador", "perfurante", "sortudo",
  "queimadura", "pesado", "arma_de_fogo", "envenenamento", "sangramento", "carga", "drenante",
];
// Texto do resultado de ferimentos (29/10): com Arma de fogo pode vir
// misto — 1 agravante + 1 superficial.
function textoFerimentos(r) {
  if (!r?.tipoFerimento) return "Sem ferimento";
  const ag = r.agravantes ?? (r.tipoFerimento === "agravante" ? r.feridas : 0);
  const sup = r.superficiais ?? (r.tipoFerimento === "superficial" ? r.feridas : 0);
  if (ag && sup) return `Ferimento ${ag} AGRAVANTE + ${sup} SUPERFICIAL`;
  return `Ferimento ${ag ? "AGRAVANTE" : "SUPERFICIAL"} ×${ag || sup}`;
}
const CARACTERISTICAS_ALVO = ["blindado", "resiste_a_magia", "resistente", "azarado", "imune_envenenamento"];



const HABILIDADE_CATEGORIAS = [
  { key: "ativas", label: "Ativas" },
  { key: "especial", label: "Especial" },
  { key: "racial", label: "Racial" },
  { key: "passivas", label: "Passivas" },
  { key: "extras", label: "Extras" },
];

const STATUS_EFFECTS = [
  {
    name: "IMPACTO",
    teste: "1d10 (tabela)",
    texto: "Quando o ataque faz contato (acerta), rola 1d10: 1-4 nada acontece; 5-7 soma +1 na Confirmação de dano (se houver); 8-9 soma +2; 10 soma +3. Havendo mais de uma instância de Impacto no mesmo ataque, soma +1 no dado antes de checar a tabela pra cada instância extra.",
  },
  {
    name: "ENVENENAMENTO",
    teste: "1d10 por instância",
    texto: "Igual a CHAMAS (rolagem de confirmação independente, sem bônus, 1 de Ferida extra por instância que confirmar, sem interagir com Armadura ou Escudo de Mana) — mas vai direto na Resistência Natural MÁGICA do alvo, independente do tipo do próprio ataque (Chamas vai na Natural do tipo do ataque: Física pra Marcial/Arma de fogo, Mágica pra Mágico).",
  },
  {
    name: "DESACELERAÇÃO",
    teste: "1d10 (tabela)",
    texto: "Antes de rolar o Acerto, rola 1d10: 1-4 nada; 5-7 reduz em 1 a Defesa do alvo só para essa rolagem de Acerto (todos os 3 dados); 8-9 reduz em 2; 10 reduz em 3. Mais de uma instância soma +1 no dado antes de checar a tabela, igual Impacto.",
  },
  {
    name: "ENRAIZAMENTO",
    teste: "sem rolagem de tabela",
    texto: "Sem tabela de dado — o número de instâncias acumuladas (até 3) define quantos dos 3 dados do Acerto, começando do primeiro, enfrentam a Defesa do alvo com -2. Enraizamento 1 = só o 1º dado; Enraizamento 2 = 1º e 2º; Enraizamento 3 = os 3 dados.",
  },
  {
    name: "ACELERAÇÃO",
    teste: "sem rolagem de tabela",
    texto: "Sem tabela de dado — dispara em sequência nos 3 dados do Acerto. O 1º dado não tem bônus. Cada dado seguinte só ganha bônus (o bônus do anterior +1) SE o dado anterior confirmou sucesso; se o anterior falhou, o bônus volta a 0. Ex: sucesso-sucesso-sucesso dá bônus 0/+1/+2; falha-sucesso dá bônus 0/0/+1 no terceiro.",
  },
  {
    name: "CHAMAS",
    teste: "1d10 por instância",
    texto: "Quando o ataque faz contato (acerta), rola separadamente 1d10 de confirmação de dano (sem nenhum bônus) contra a Resistência do alvo — se confirmar, causa 1 de Ferida extra. Havendo mais de uma instância de Chamas no mesmo ataque, rola mais um 1d10 independente (também sem bônus, também 1 de Ferida) pra cada instância extra.",
  },
  {
    name: "CARGA",
    teste: "3d10 (sucesso >5)",
    texto: "Antes do acerto ou do efeito da habilidade, role 3d10 com sucesso >5. Cada sucesso define o nível de carga; o efeito é cumulativo com os níveis anteriores descritos na habilidade.",
  },
];

const EQUIPMENT_REFERENCE = {
  armas: [
    { nome: "Arma branca", perfil: "Zona 0 · Acerto 0 · Dano +1 · Ferida S" },
    { nome: "Arma branca pesada", perfil: "Zona 0 · Acerto -1 · Dano +2 · Ferida S" },
    { nome: "Mosquete", perfil: "Distância, carga 1 · Acerto -1 · Dano +4 · Ferida 2" },
    { nome: "Morteiro pesado", perfil: "Distância, carga 1 · Zona 4 · Acerto S · Dano 6+S · Ferida 1 · Prioridade -1" },
    { nome: "Revólver", perfil: "Distância 6, carga · Acerto 0 · Dano +2 · Ferida 2" },
    { nome: "Granada", perfil: "Área · Zona 2 · Acerto 2S · Dano 1+S · Ferida 1" },
    { nome: "Escudo", perfil: "+1 na defesa, -1 no acerto (patch: -1 em um dado do ataque inimigo; gasta slot de equipamento)" },
  ],
  armaduras: [
    { nome: "Armadura leve", perfil: "7 de resistência" },
    { nome: "Armadura média", perfil: "8 de resistência, -1 nos dois maiores dados de defesa" },
    { nome: "Armadura pesada", perfil: "9 de resistência (patch: fixa em 9), -2 no maior dado de defesa, -1 prioridade, desvantagem em ataques de oportunidade" },
    { nome: "Power armor", perfil: "8 de resistência, +1 confirmação de dano, -1 MP (sem MP: 8 de resistência, -1 em defesa)" },
    { nome: "Armadura mágica", perfil: "5 de resistência + 1hp extra; recupera o HP da armadura gastando 3 de MP" },
  ],
  patchNotes: [
    "Armaduras agora defendem apenas a primeira confirmação de dano da rodada e não têm vida própria — exceto a armadura mágica.",
    "Armaduras físicas normalmente possuem +1 de resistência natural.",
    "CONTATO: um ataque que acerta (1+ sucesso no Acerto) mas não confirma dano (não bate a Resistência do alvo, e não é Super Sucesso) é CONTATO — não causa dano normal, mas ativa habilidades ligadas a CONTATO. Ataques que confirmam dano ativam essas habilidades automaticamente também.",
  ],
  limites: [
    "Só pode ter 3 itens usáveis equipados.",
    "Só pode ter 3 itens principais equipados.",
    "Só pode ter 1 armadura equipada.",
  ],
};

const CORE_RULES = {
  testeBasico: "A menos que algo especifique o contrário, todo teste usa 3d10, onde >5 é sucesso. Ganha +1d10 extra por diferença de nível de Ascensão.",
  ajusteEmUso: "Versão em uso neste app: atributos no estilo Fire Emblem — Força (confirma dano físico), Magia (confirma dano mágico), Destreza (Acerto), Técnica (prioridade/iniciativa), Sorte (governa as Habilidades Passivas de Combate — quanto mais alta, mais fácil disparar), Defesa (stat Defesa) e Resistência Física/Mágica (Resistência Natural por tipo de ataque). Defesa do alvo não gera mais uma rolagem própria — ela é o próprio limiar de sucesso do atacante (Defesa = 5 + bônus de Defesa). Resolução em 2 rolagens: 1) Acerto — 3d10; crítico é sempre um 10 natural (Sorte não afeta mais isso) — um dado crítico soma +1 a si mesmo (não é sucesso automático) e também soma +1 na confirmação que aquele sucesso gerar. Sucesso = (dado + bônus + bônus de crítico) > Defesa do alvo. 2) Confirmação — para CADA sucesso do Acerto, rola-se 1d10 + bônus (definido pelo Tipo do ataque: Marcial soma Força, Mágico soma Magia, Arma de fogo não soma atributo). A Armadura funciona como um escudo de uso único: as confirmações são checadas em ordem contra o valor da Armadura até uma delas igualar/superar esse valor — essa rompe a armadura e causa dano; as seguintes (e todas, se não houver armadura) checam a Resistência Natural Física (Marcial/Arma de fogo) ou Mágica (Mágico). Um 10 natural na confirmação sempre confirma. A Ferida final depende do Tipo: em ataques Marciais (desarmado e arma branca) escala com a quantidade de confirmações que passaram; em Arma de fogo e Mágico é um valor fixo, aplicado uma vez. Cada ataque tem um Tipo (Marcial/Arma de fogo/Mágico) que já define os atributos usados. O texto original abaixo é a versão bruta dos documentos, mantida como referência histórica — o sistema mudou bastante desde então.",
  recursos: [
    { nome: "Ação", desc: "Permite realizar ações." },
    { nome: "B.Ação", desc: "Permite complementar ações com efeitos de habilidades." },
    { nome: "Movimento", desc: "Permite se mover uma zona (de uma interseção só para uma região, e vice-versa, salvo zonas especiais)." },
    { nome: "Reação", desc: "Permite realizar certas ações fora do turno." },
  ],
  rodada: [
    { fase: "Manutenção", passos: ["Para cada MP vazio, rola 1d10 — sucesso recupera 1 MP.", "Pode usar habilidades de manutenção.", "Define ataque a curta ou longa distância (longa tem prioridade +1, mas o movimento segue a ordem normal do turno)."] },
    { fase: "Turno", passos: ["Usa o recurso Movimento.", "Usa o recurso Ação.", "Usa o recurso B.Ação."] },
  ],
  acao: [
    "Texto original (docx): Acerto rola 3d10, >Acerto é sucesso; confronta a Defesa do inimigo (3d10, >Defesa). Cada sucesso na defesa cancela um sucesso no acerto. Com pelo menos 1 sucesso restante, a ação prossegue para confirmação.",
    "Crítico: 10 natural no d10 do acerto.",
    "Super sucesso: 3 ou mais sucessos no acerto garantem um sucesso automático na confirmação.",
    "Texto original (docx): rola confirmação de dano contra a Resistência do oponente — igual ou maior causa o efeito do ataque. Em ação genérica, confirma contra o parâmetro pedido pela ação.",
  ],
  extras: [
    "Reação de Agilidade para bloquear um golpe dirigido a um alvo: 2+ sucessos = você sofre o ataque; 1 sucesso = defende pelo alvo em desvantagem; 0 sucessos = o alvo recebe o dano direto.",
    "Reação de Agilidade para se ocultar de um golpe em área: 2+ sucessos = o alvo escolhido sofre o ataque; 1-0 sucessos = você falha a defesa.",
    "Ação de Força vs Agilidade/Força: sucesso causa ARREMESSO com no mínimo 1 movimento.",
  ],
  termosGerais: [
    "Quando uma habilidade diz que causa um efeito, o alvo ainda precisa rolar o teste descrito no termo.",
    "Termos do mesmo tipo se acumulam e ficam mais fortes; termos diferentes acumulam separadamente (ex.: ENVENENAMENTO necrótico só aumenta por outro necrótico — pode coexistir com ENVENENAMENTO biológico nível 1 ao mesmo tempo).",
  ],
};

// Definida aqui (em vez de perto do resto das views) porque os dados semente
// mais abaixo (Suth) já precisam montar imageUrl a partir de um caminho
// relativo antes do app renderizar qualquer coisa.
// Caminho relativo da pasta public/ ("retratos-suth/x.jpg") ganha o BASE_URL
// do site (/Point/). URL completa (imagem enviada pro Supabase, link externo,
// data:/blob:) e caminho já absoluto passam intactos — antes ganhavam o
// prefixo também e viravam "/Point/https://...", imagem quebrada (04/11).
const assetUrl = (p) => (!p || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(p) ? p : `${import.meta.env?.BASE_URL || "/"}${p}`);

/* ---------------------------------------------------------------
   DADOS SEMENTE — os 13 dossiês já existentes do Grupo C e aliados.
   Isso já deixa o app populado de cara.
----------------------------------------------------------------*/
const SEED_CHARACTERS_RAW = [
  {
    id: "almah", name: "Almah Mason", epithet: "Líder do Grupo C · Maga Bateria",
    race: "Ningen Roedor (Coelho)", faction: "Amaranth/Omem",
    affiliation: "Família Mason · Associação de Magia · Líder do Grupo C",
    height: "1,72m", deity: "Gigas", weapon: "Revólver e Rifle Herança de Giovana",
    attacks: (() => {
      const pick = (id) => BASE_ATTACK_TYPES.find((t) => t.id === id);
      return [pick("arma_branca"), pick("revolver"), pick("shin")].filter(Boolean).map((t) => ({
        nome: t.nome, tipo: t.tipo, acerto: t.acerto, dano: t.dano, ferida: t.ferida,
        efeito: t.modificadores ? t.modificadores.join(", ") : "", profKey: t.profKey,
      }));
    })(),
    singularity: { name: "Mana Consciente", level: "EX", description: "Manifesta mana como um ser consciente com memória própria — deu origem a Minerva. Pode vincular e transferir mana a longa distância." },
    attributes: {},
    atributosGerais: { forca: 1, destreza: 4, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Ofício mágico", grade: "A", description: "Domínio avançado de ofício mágico; cria magias e itens mágicos. Regra de Ouro." },
      { name: "Combatente à Distância", grade: "D", description: "Revólver, rifle, bombas e torres de mana com funções variadas." },
      { name: "Bombas, Torres e Constructos", grade: "B", description: "Bombas ocultas no corpo; cria torres e constructos mágicos independentes." },
      { name: "Ocultar presença", grade: "D", description: "É capaz de ocultar sua presença." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Nascida ningen em Novolar, quarta filha de Cher, foi entregue para adoção e criada pela família Mason, industriais de armas de Maxis, que a tratava mais como ativo do que como filha. Para não ser descartada, tornou-se a maior promessa da Associação de Magia, desenvolvendo em segredo o Constructo de Mana Consciente que deu origem a Minerva. Na Academia de Omem, transformou inteligência e sentimentos em pilares de liderança, tornando-se comandante tática e, para Minerva, uma verdadeira mãe.",
  },
  {
    id: "kiryu", name: "Kiryu Ayamato Edward Lian", epithet: "Rex Gold · Sub-líder do Grupo C",
    race: "Dragonato Texoni", faction: "Amaranth/Omem",
    affiliation: "Família Ayamato · Grupo C", height: "1,90m",
    deity: "Thalia (Freya) e Gigas", weapon: "Punhos + manipulação de metal",
    singularity: { name: "Metal Craft", level: "EX", description: "Manipulação e criação de habilidades ligadas ao magnetismo — mãos de ferro à distância, estilhaços, barreiras de metal." },
    attributes: {},
    atributosGerais: { forca: 4, destreza: 3, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Força e Resistência Acima do Padrão", grade: "B", description: "Escamas metálicas e campo de força magnético constante." },
      { name: "Artista Marcial", grade: "D", description: "Especialista em combate desarmado e estilo único de combate." },
      { name: "Aurummancer", grade: "A", description: "Grande afinidade com o Sistema Aurum, usos avançados de magnetismo." },
      { name: "Socialite", grade: "B", description: "Adquire recursos com facilidade; carisma elevado e vasta rede de contatos." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Nasceu de um ovo de dragão perdido há mais de mil anos, redescoberto e dado de presente à família Ayamato, que o criou como bichinho de estimação ao lado do filho biológico do casal — também chamado Kiryu. Quando o Kiryu humano foi assassinado por uma família rival, o dragão foi treinado para assumir sua identidade por completo, raspando os chifres e escondendo as escamas todos os dias desde então. Vive hoje como aristocrata de Maxis, enviado à Academia de Omem, onde vive um relacionamento com Leona.",
  },
  {
    id: "leona", name: "Leona", epithet: "A Juba de Ouro",
    race: "Ningen Leonino", faction: "Hetalion",
    affiliation: "Grupo principal · Novolar · Ex-Exército Vermelho", height: "1,78m–2,08m",
    deity: "União", weapon: "Garras",
    singularity: { name: "Juba de Chamas", level: "B — Superior", description: "Manifestação de fogo dourado ligada à sua forma bestial, ampliando força e agressividade em combate." },
    attributes: {},
    atributosGerais: { forca: 3, destreza: 2, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Militar (Hetalion)", grade: "D", description: "Cargo militar elevado e condecorações de mérito." },
      { name: "Artista Marcial", grade: "D", description: "Especialista em combate desarmado e estilo único de combate." },
      { name: "Pyromancer", grade: "C", description: "Grande afinidade com o uso e controle de fogo." },
      { name: "Instinto de Sobrevivência", grade: "C", description: "Usa instintos para incrementar habilidades e localizações." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Chegou a Hetalion criança, imigrante ningen acolhida em Novolar. Recrutada pelo Exército Vermelho como espiã enquanto sua irmã Puman liderava a revolta ningen pelo Exército Preto, Leona ajudou secretamente a conter a revolução e foi condecorada heroína de guerra. Convocada para a Academia de Omem, superou um período de vício em bebida e hoje vive um relacionamento com Kiryu.",
  },
  {
    id: "ookami", name: "Ookami Serin", epithet: "A Dançarina Elemental",
    race: "Ningen Kitsune", faction: "Hetalion",
    affiliation: "Grupo principal · Novolar · Black Shield (honorária)", height: "1,54m",
    deity: "União", weapon: "Magia elemental de suporte",
    singularity: { name: "Imbuição Elemental", level: "C — Intermediário", description: "Fortalece aliados em combate através da imbuição de elementos em armas e habilidades." },
    attributes: {},
    atributosGerais: { forca: 1, destreza: 5, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Diplomata e Estrategista", grade: "A", description: "Mente estratégica refinada; rede de contatos (Black Shield)." },
      { name: "Artista Marcial", grade: "E", description: "Uso de armas escondidas e leque." },
      { name: "Maga Versátil", grade: "B", description: "Domina magias elementares de suporte e combate leve." },
      { name: "Ocultar presença", grade: "D", description: "É capaz de ocultar sua presença." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Nasceu ningen, imigrante pobre em Novolar, acolhida por Saito, figura política neutra de Hetalion, que a treinou na diplomacia e a levou a viajar por todos os reinos. Durante a revolta de Novolar ajudou a redigir as novas regras da comunidade ningen, o que a levou à Academia de Omem. Hoje se aceita cada vez mais em seu lado feminino e desenvolveu sentimentos reais por Almah.",
  },
  {
    id: "boda", name: "Chaeskele Boda", epithet: "A Guerreira de Kronos",
    race: "Niosh (Descendente de Sharkan)", faction: "Katalão",
    affiliation: "Templo de Kronos · Katalão · Amaranth", height: "2,08m",
    deity: "Kronos", weapon: "Espada de Kronos",
    singularity: { name: "Domínio Temporal Local", level: "A", description: "Acelera ou desacelera o tempo em pequenas zonas ao seu redor." },
    attributes: {},
    atributosGerais: { forca: 2, destreza: 3, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Lutadora de Alta Velocidade", grade: "B", description: "Combos com a Espada de Kronos que confundem os inimigos." },
      { name: "Bênção de Kronos", grade: "B", description: "Manipula o fluxo do tempo em zonas pequenas." },
      { name: "Sistema Kronos", grade: "C", description: "Prioridade e movimento melhorados ao custo de HP." },
      { name: "Esquivas e Manobras Evasivas", grade: "C", description: "Especialista em evitar golpes através de manobras precisas." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Identificada ainda criança como portadora de singularidade, foi entregue ao Templo de Kronos em Katalão. Serviu como militar sob os Pendragons até ser dispensada por desafiar ordens superiores, retornando ao templo como sacerdotisa combatente. Convocada por Amaranth para a Academia de Omem, segue em busca do título de Cavaleira de Omem.",
  },
  {
    id: "erin", name: "Erin Genova", epithet: "A Santa de Goethia",
    race: "Humana (Goethiana)", faction: "Goethia",
    affiliation: "Goethia · Irmandade da Tempestade · aliada via Kiryu", height: "3,2m",
    deity: "Presente de Umbra, moldada por Gigas", weapon: "Duas espadas",
    singularity: { name: "A Voz de Goethia", level: "EX — Divino", description: "Conexão emocional em massa com toda a nação goethiana; usada para inspirar, proteger e orientar seu povo." },
    attributes: {},
    atributosGerais: { forca: 5, destreza: 4, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Guerreira Poderosa", grade: "EX", description: "Temida até pelos generais goethianos; força e combate excepcionais." },
      { name: "Magia de Gravidade", grade: "EX", description: "Capaz de erguer estruturas colossais, como um castelo montanha acima." },
      { name: "Redistribuição de Mana", grade: "B", description: "Equilibra recursos mágicos entre si e aliados através de marcas voluntárias." },
      { name: "Combate com Espadas Duplas", grade: "B", description: "Luta empunhando duas espadas, complementando sua força colossal." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Ao nascer, sua singularidade ativou instantaneamente, fazendo todo o povo goethiano sentir seu nascimento. Treinada para ser a Santa que Goethia esperava, quase perdeu a própria vontade ao sentir e ouvir a mente de cada goethiano, sofrendo colapsos mentais. O Tzar desenvolveu secretamente uma coroa capaz de abafar essas vozes, devolvendo-lhe controle sobre a própria mente.",
  },
  {
    id: "fate", name: "Fate, A Indomável", epithet: "Próxima Santa de Suth",
    race: "Homúnculo de Elite", faction: "Suth",
    affiliation: "Pilar da Santa de Suth", height: "1,80m",
    deity: "—", weapon: "Naginata e lâminas múltiplas",
    singularity: { name: "Deusa da Guerra", level: "EX — Divino", description: "Poder de combate elevado a um patamar quase divino, base de seu título e de sua ascensão como próxima Santa." },
    attributes: {},
    atributosGerais: { forca: 5, destreza: 4, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Guerreira e Artista Marcial", grade: "EX", description: "Mestre no uso de naginatas, espadas e facas." },
      { name: "Golden Rule", grade: "A", description: "Elite do Pilar da Santa; influência crescente dentro do exército." },
      { name: "Homúnculo", grade: "B", description: "Corpo geneticamente modificado para combate extremo." },
      { name: "Corpo de Combate Extremo", grade: "B", description: "Suporta danos intensos por períodos prolongados." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Criada em laboratório por Kino Kuni como experimento proibido, nasceu quase perfeita, mas com vontade própria que a tornou livre. Acolhida pelo Pilar da Santa, tornou-se guerreira lendária e invicta — até enfrentar Kirilia, Emphes Alpha e um grupo formidável. Sofreu uma intoxicação de mana irreversível, sua primeira e única derrota, e hoje vive em cadeira de rodas, recusando-se a aceitar essa derrota como definitiva.",
  },
  {
    id: "kutrefas", name: "Lady Kutrefas", epithet: "A que Tudo Produz",
    race: "Dragonata (Clã Kutrefas)", faction: "Outra",
    affiliation: "Clã Kutrefas, Cinco Picos · aliança com Amaranth", height: "—",
    deity: "—", weapon: "Facas de osso de dragão imbuídas de toxina",
    singularity: { name: "Sopro Alquímico", level: "A", description: "Cura aliados ou envenena/corrói inimigos conforme a necessidade do combate." },
    attributes: {},
    atributosGerais: { forca: 3, destreza: 4, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Suporte Versátil (Sopro Alquímico)", grade: "A", description: "Cura ou corrói, adaptando-se à situação de combate." },
      { name: "Combatente Furtiva e Ágil", grade: "B", description: "Luta com facas envenenadas, ocultando-se nas sombras." },
      { name: "Resistência Dracônica", grade: "B", description: "Herança natural de resistência a venenos e toxinas." },
      { name: "Traços Dracônicos Latentes", grade: "D", description: "Asas e cauda que só se manifestam plenamente em momentos especiais." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Filha direta da líder do clã Kutrefas, dragões venenosos dos Cinco Picos temidos por outras espécies, foi treinada desde cedo para eventualmente liderar. Representa os Kutrefas na Academia de Omem. Recentemente sua mãe garantiu apoio a ela independentemente de sua escolha sobre a liderança, deixando-a livre — mas em conflito interno sobre o que realmente deseja para si.",
  },
  {
    id: "mercurio", name: "Mercúrio Auriom", epithet: "A Paladina de Omem · Professora do Grupo C",
    race: "Niosh (Oni/Elfo)", faction: "Amaranth/Omem",
    affiliation: "Amaranth — professora na Academia de Omem", height: "—",
    deity: "Umbra", weapon: "Varia conforme o estilo ativo (Modal de Alma)",
    singularity: { name: "Modal de Alma", level: "S — Superior", description: "Domina completamente os três arquétipos de combate (guerreira, ladina, maga), trocando arma e abordagem em tempo real." },
    attributes: {},
    atributosGerais: { forca: 5, destreza: 5, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Guerreira Veterana", grade: "S", description: "Treinada por heróis lendários; incontáveis missões de altíssimo risco." },
      { name: "Paladina de Umbra", grade: "S", description: "Poderes sagrados de proteção contra ameaças dimensionais." },
      { name: "Liderança e Ensino", grade: "A", description: "Professora na Academia de Omem, forma a próxima geração de cavaleiros." },
      { name: "Rede de Contatos Lendária", grade: "A", description: "Décadas de convivência com heróis, deuses e figuras de poder." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Criada em laboratório como experimento de Krovskin e Kino Kuni, foi resgatada aos 13 anos pelo herói Haifrid e adotada por ele. Ajudou a estabelecer os Cavaleiros de Omem e cumpriu incontáveis missões como paladina de Umbra. Hoje professora do grupo principal, está pronta para deixar o cargo em busca do pai desaparecido, Haifrid.",
  },
  {
    id: "minerva", name: "Minerva", epithet: "A Guardiã de Mana · Constructo de Almah",
    race: "Constructo de Mana Consciente", faction: "Amaranth/Omem",
    affiliation: "Grupo principal — vinculada a Almah Mason", height: "1,60m",
    deity: "—", weapon: "Nenhuma (combate desarmado, quatro braços)",
    singularity: { name: "Assimilação Adaptativa", level: "Indefinido (em desenvolvimento)", description: "Potencial de absorver e replicar poderes alheios — ainda instável, sem tier fixo definido." },
    attributes: {},
    atributosGerais: { forca: 4, destreza: 3, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Combatente Desarmada", grade: "C", description: "Luta com as próprias mãos, aproveitando quatro braços em sincronia." },
      { name: "Suporte e Proteção", grade: "C", description: "Atua como protetora pessoal de Almah, priorizando defesa." },
      { name: "Controle Remoto", grade: "D", description: "Pode ser comandada através da habilidade 'Torres' de Almah." },
      { name: "Assimilação em Desenvolvimento", grade: "E", description: "Potencial de absorver poderes alheios, ainda instável." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Criada por Almah Mason como projeto secreto da Associação de Magia, Minerva vem aprendendo continuamente desde que chegou à Academia de Omem. Aprendeu sobre sentimentos com Vientra e conheceu outros Guardiões como ela. Para Almah, já não é mais um projeto ou ferramenta, mas uma verdadeira filha.",
  },
  {
    id: "rena", name: "Rena, A Imortal", epithet: "A Imortal",
    race: "Elfa Radiante", faction: "Outra",
    affiliation: "Corte Radiante Élfica · Grupo principal", height: "1,81m",
    deity: "Dulahand", weapon: "Katana criada do próprio sangue",
    singularity: { name: "Sangue Eterno", level: "S — Superior", description: "Regeneração extrema e criação de constructos de sangue, usada tanto ofensivamente quanto para sobrevivência." },
    attributes: {},
    atributosGerais: { forca: 4, destreza: 5, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Regeneração e Constructos de Sangue", grade: "S", description: "Sua singularidade, usada para ataque e sobrevivência extrema." },
      { name: "Combatente com Katana de Sangue", grade: "A", description: "Luta com a katana que também serve de reserva mágica de emergência." },
      { name: "Estrategista e Manipuladora", grade: "A", description: "Mente afiada para tramar e manipular pessoas sem escrúpulos." },
      { name: "Musicista (Heavy Metal Élfico)", grade: "A", description: "Canta e toca com talento genuíno, reconhecida em Suth e Maxis Power." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Abandonada nas florestas próximas a Amaranth ainda criança, seguindo o costume élfico, aprendeu magias antigas de sangue e música clássica élfica. Ingressou na Associação de Magia de Hetalion para provar a capacidade real de seu povo. Convocada para a Academia de Omem, busca se tornar Cavaleira de Omem.",
  },
  {
    id: "sombra", name: "Sombra", epithet: "A Demônio Selada",
    race: "Demônio (Tengou)", faction: "Outra",
    affiliation: "Tengou · sob supervisão de Amaranth", height: "1,55m",
    deity: "Necron (atual)", weapon: "Par de facas",
    singularity: { name: "Véu da Não-Existência", level: "Selada: D | Potencial: S — Transcendente", description: "Poder de ocultação e não-existência, atualmente limitado por um selo — seu potencial real é muito maior." },
    attributes: {},
    atributosGerais: { forca: 3, destreza: 4, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Ladra e Prestidigitadora Profissional", grade: "A", description: "Séculos de prática em roubos e truques de mão." },
      { name: "Pregadora de Peças Profissional", grade: "A", description: "Especialista em confundir e enganar sem causar dano real." },
      { name: "Furtividade e Ocultamento", grade: "B", description: "Mesmo selada, uma das melhores em passar despercebida." },
      { name: "Combatente com Facas Gêmeas", grade: "B", description: "Luta priorizando tecnica e discrição sobre força bruta." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Criada como anja por Eikido, fugiu para Beyond quando sua criadora foi derrotada por Omem. Vivendo entre demônios, foi se transformando em uma demônio de pequenas inconveniências, cobrando pedágios e pregando peças, nunca causando mal de verdade. Capturada pelos Cavaleiros de Omem, hoje atua como oficial de Tengou sob supervisão de Amaranth.",
  },
  {
    id: "vientra", name: "Vientra", epithet: "A Encantadora",
    race: "Elfa Corvus", faction: "Hetalion",
    affiliation: "Associação de Magia de Hetalion · Grupo principal", height: "1,70m",
    deity: "União", weapon: "Encantamentos aplicados ao próprio corpo",
    singularity: { name: "Compilação Emocional", level: "S — Superior", description: "Acessa, estuda e altera emoções, personalidade e memórias de outros seres através da mana." },
    attributes: {},
    atributosGerais: { forca: 3, destreza: 5, vigor: 1, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    abilities: [
      { name: "Encantadora e Pesquisadora", grade: "S", description: "Domina magias de manipulação emocional/mental reconhecidas até por divindades." },
      { name: "Auto-Encantamento Marcial", grade: "A", description: "Torna-se temporariamente uma artista marcial experiente." },
      { name: "Observadora Analítica", grade: "B", description: "Compreensão quase científica de comportamento e emoção." },
      { name: "Manipulação de Telas de Mana", grade: "B", description: "Interage com interfaces mágicas para cálculo e análise em tempo real." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Abandonada ainda criança em uma floresta de Katalão, começou a 'digitalizar' personalidades e emoções através da mana, especializando-se em encantamentos. Convocada para a Academia de Omem, apaixonou-se por Minerva como seu objeto de estudo perfeito: uma alma artificial ainda em formação.",
  },
];

// Aplica os campos da Ficha Base nova (Acerto/Defesa/Ataques/Itens/traços/XP)
// como padrão a cada dossiê semente já existente, sem sobrescrever o que já
// estava preenchido (singularidade, história, atributos, habilidades antigas).
function withFichaDefaults(c) {
  return {
    traits: "",
    xp: 0,
    raca: null,
    habilidadePrincipal: null,
    habilidadeSecundaria: null,
    disciplinaHumano: null,
    disciplinaExtraHumano: null,
    descritores: [],
    bonusGrauEscolha: {},
    bonusGrauEscolhaRaca: null,
    disciplinas: [null, null, null],
    visivelJogador: false,
    imageUrl: "",
    imagemPos: { y: 50, zoom: 1 },
    statBase: { ...STAT_BASE_DEFAULTS },
    statTemp: { acerto: 0, defesa: 0, resistArmadura: 0, geral: 0 },
    statLinks: JSON.parse(JSON.stringify(DEFAULT_STAT_LINKS)),
    attacks: defaultAttacksForCharacter(),
    itens: { usaveis: [], principais: [], armadura: ["Armadura física"] },
    habilidadesFicha: { ativas: [], especial: [], racial: [], passivas: [], extras: [] },
    abilities: [],
    procs: [],
    atributosGerais: { ...ATRIBUTOS_GERAIS_DEFAULT },
    proficiencias: { ...PROFICIENCIAS_DEFAULT },
    racialAbility: { name: "", description: "" },
    classes: [{ name: "", description: "" }, { name: "", description: "" }],
    grupo: "c",
    ...c,
  };
}

// ---------------------------------------------------------------
// SIDEPOINT — Grupo Aurora (mesa paralela ao Point)
// Fichas adaptadas das fichas antigas (steampoint) para o sistema atual:
// graus E–A, 3 procs, Singularidade, Raça + 2 Classes.
// As habilidades da ficha antiga ficam arquivadas em habilidadesFicha
// (só descritivas), para não se perder nada da mesa.
// ---------------------------------------------------------------
const SIDEPOINT_FACTION = "Aurora (Sidepoint)";

const spAtk = (nome, tipo, acerto, dano, ferida, profKey, efeito = "") => ({
  nome, tipo, acerto, dano, ferida, efeito, profKey,
});

const SIDEPOINT_CHARACTERS_RAW = [
  // ----------------------------------------------------------- LEON
  {
    id: "sp_leon", name: "Leon Winters", epithet: "A Alma Ímpar · Irmão mais velho",
    race: "Humano", faction: SIDEPOINT_FACTION,
    affiliation: "Aurora (mercenários de Beltezu) · Irmãos Winters · ex-Black Shield",
    height: "1,78m", deity: "Dulahand (vínculo de alma)", weapon: "Estoc",
    traits: "Cabelos muito finos e brancos (a cor da mãe), olhos muito azuis, pele clara. Instintivo, implicante com o irmão, sente as almas ao redor.",
    xp: 2,
    singularity: {
      name: "Alma Ímpar", level: "C",
      description: "Nasceu com uma alma diferente das dos outros seres. Tem breves premonições, sente e lê a alma dos outros, cria uma aura de alma na zona onde está, se teleporta dentro dela e infunde a arma com CHAMAS astrais. Consegue concentrar a própria alma num ponto e inseri-la num objeto.",
    },
    racialAbility: { name: "Humano — Mana Concentrada", description: "Poder espiritual mais elevado que o comum; usa essa energia para melhorar o próprio desempenho em momentos decisivos." },
    classes: [
      { name: "Duelista de Estoc", description: "Esgrimista de uma mão livre, rápido e preciso. Luta colado no alvo e aproveita o teleporte da Alma Ímpar para atacar pontos cegos." },
      { name: "Mercador Ocultista (Regra de Cobre)", description: "Ex-ajudante da Madame Satã e leitor de tarô. Tem trânsito natural entre mercadores e ocultistas e sabe conseguir recursos e informação." },
    ],
    attributes: {},
    atributosGerais: { forca: 1, destreza: 3, vigor: 1, carisma: 2, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 3, resolucao: 1 },
    proficiencias: {
      combateCorpoACorpo: 3, armasDeFogo: 1, magiasOfensivas: 1, defesaProf: 2, resistMagicaProf: 1, manipulacaoManaProf: 3,
      intuicao: 3, percepcao: 3, ocultismo: 2, financas: 2, persuasao: 2,
    },
    procs: ["golpe_certeiro", "reflexo_agil", "persistente"],
    attacks: [
      spAtk("Ataque desarmado", "marcial", "+1", "0", "1", "combateCorpoACorpo"),
      spAtk("Estoc", "marcial", "0", "+1", "1", "combateCorpoACorpo", "Duelo rápido e preciso"),
      // Variante gastando 1MP. Separada porque o motor lê a palavra CHAMAS no texto
      // do efeito e aplica sempre - deixar "pode receber CHAMAS" no ataque base
      // fazia o Estoc pegar fogo de graca em toda rolagem.
      spAtk("Estoc — Chamas astrais (1MP)", "marcial", "0", "+1", "1", "combateCorpoACorpo", "CHAMAS astrais da Alma Ímpar · gasta 1MP"),
    ],
    itens: { principais: ["Estoc", "Lanterna analógica"], usaveis: ["Caixa de primeiros socorros"], armadura: ["Armadura leve de Katalão"] },
    habilidadesFicha: {
      ativas: [
        { name: "Borrão D (ficha antiga)", custo: "Resposta, 2MP ou 1SP", description: "Rola defesa com +1d10; ou defesa com -1d10 para cancelar um acerto inimigo que não seja crítico." },
        { name: "Golpe Preciso D (ficha antiga)", custo: "2MP ou 1SP", description: "Inimigo com -1 na defesa se Leon não se moveu; +1 no acerto." },
      ],
      especial: [
        { name: "Sistema de Alma Ímpar", description: "Aura de influência na zona (+1 acerto) · consome a aura para se teleportar ou evitar golpe em área (1SP) · infunde a aura na arma: CHAMAS astrais (1MP) · manifesta a alma num objeto (1SP)." },
      ],
      racial: [], passivas: [
        { name: "Premonição D (ficha antiga)", description: "-1 em um dado de ataque à distância contra ele; re-roll de defesa contra quem tem alma." },
        { name: "Soulmancer D (ficha antiga)", description: "Confirma CHAMAS do sistema de Alma com +1." },
      ], extras: [],
    },
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Irmão mais velho dos Winters, criado em Midhab. Filho de Lisa (Clara), desertora de Hetalion. Vendia mercadorias e lia tarô para a Madame Satã em Maxis, onde foi recrutado por Lid e trabalhou para a Black Shield ao lado do Phantom, e hoje está desligado. Sentiu o Pendragon a quilômetros antes do ataque a Midhab. Testemunhou a queda dos deuses na montanha, morreu e foi ressuscitado pelo Dulahand, ao qual está preso junto dos outros três. Depois de 5 anos escondido, virou mercenário com Aurora. Duelou e se envolveu com Kirilia, de Suth. Pintou o cabelo para se disfarçar e depois pediu ao Ishran que o devolvesse ao branco da mãe: 'é nossa identidade'.",
  },

  // ----------------------------------------------------------- MERKEL
  {
    id: "sp_merkel", name: "Merkel Winters", epithet: "O Sacerdote Vendado de Umbra",
    race: "Humano", faction: SIDEPOINT_FACTION,
    affiliation: "Aurora · Irmãos Winters · Templo de Umbra (Kuro) · Dojo do Hill",
    height: "1,90m", deity: "Umbra", weapon: "Artes marciais (stances) · faca da Trish",
    traits: "Lindos olhos azuis quase sempre vendados. Fuma. Provocador, sem tato social, protetor à sua maneira. Implica com a Trish.",
    xp: 5,
    singularity: {
      name: "Olhos Espelhados", level: "B",
      description: "Vê e sente as emoções de quem está ao redor, enxerga através de camadas finas de matéria e copia técnicas e habilidades que vê. Anda vendado para não se afogar no que sente dos outros. Consegue espelhar a tela de mana de outro sensor.",
    },
    racialAbility: { name: "Humano — Mana Concentrada", description: "Poder espiritual mais elevado que o comum; usa essa energia para melhorar o próprio desempenho em momentos decisivos." },
    classes: [
      { name: "Monge de Umbra", description: "Treinado pelo Hill (ex-capitão de Hetalion) e pelo templo de Umbra. Luta desarmado alternando stances animais (Águia, Jaguar, Leão, Tatu, Cobra)." },
      { name: "Encantador", description: "Aplica encantamentos de mana em si e em aliados (Força, Mira, Velocidade, Esquiva), com trocas feitas na manutenção." },
    ],
    attributes: {},
    atributosGerais: { forca: 3, destreza: 2, vigor: 2, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    proficiencias: {
      combateCorpoACorpo: 3, armasDeFogo: 1, magiasOfensivas: 1, defesaProf: 2, resistMagicaProf: 1, manipulacaoManaProf: 2,
      atletismo: 2, intuicao: 2, ocultismo: 2, intimidacao: 2, percepcao: 2,
    },
    procs: ["persistente", "instinto_selvagem", "furia_crescente"],
    attacks: [
      spAtk("Ataque desarmado", "marcial", "+1", "0", "1", "combateCorpoACorpo", "Stances (Águia/Leão somam na confirmação)"),
      spAtk("Faca da Trish", "marcial", "0", "+1", "1", "combateCorpoACorpo", "Não corta muito bem"),
    ],
    itens: { principais: ["Faca da Trish", "Estoque", "Máscara de gás"], usaveis: ["Poção de rápido metabolismo", "Cigarros"], armadura: [] },
    habilidadesFicha: {
      ativas: [
        { name: "Encantamento D (ficha antiga)", custo: "Manutenção, quebra 1MP por encantamento", description: "Força (+1 confirmação), Mira (+1 acerto), Velocidade (+1 prioridade), Esquiva (+1 defesa)." },
        { name: "Olho da Mente D (ficha antiga)", custo: "Resposta, 2MP ou 1SP", description: "+1d10 na defesa; com crítico no acerto, rola +1d10 na confirmação até o fim do próximo turno." },
        { name: "Stances (ficha antiga)", custo: "Manutenção 1SP", description: "Águia, Jaguar, Leão, Tatu, Cobra, Escorpião, Área de Controle, Leopardo." },
      ],
      especial: [], racial: [],
      passivas: [
        { name: "Olhos Mágicos (ficha antiga)", description: "Abre tela de mana. Com os olhos abertos, ganha efeitos pela emoção do oponente: raiva +1 confirmação, medo +1 defesa, desprezo +1 acerto e +1 confirmação com -1 defesa, etc." },
      ],
      extras: [],
    },
    hp: { current: 4, max: 4 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Caçula dos Winters. Cresceu entre a vila de Midhab e a favela ningen, onde treinou no dojo do Hill e se tornou sacerdote de Umbra a convite da Kuro. Amigo de infância da K e rival eterno da Trish. Ao ver a queda dos deuses, um véu caiu dos seus olhos e ele passou a enxergar a alma e as emoções de todos, por isso a venda. Morreu e foi ressuscitado pelo Dulahand. Carrega a Umbra (em forma de raposa) no ombro. Quase morreu por destruir o orbe de Ishran e foi reconstruído com a biomassa doada pelas tropas de Katalão. Passou a noite na tenda da Laian.",
  },

  // ----------------------------------------------------------- RAIKO
  {
    id: "sp_raiko", name: "Raiko (雷鼓)", epithet: "A Grande Demônio da Montanha",
    race: "Niosh (Oni, descendente de Arcani)", faction: SIDEPOINT_FACTION,
    affiliation: "Aurora · antiga guardiã do templo da montanha de Midhab",
    height: "1,44m (encolheu após a transfusão) · 1,75m antes", deity: "Nenhuma (ligada a Ishran e Nekron pela mãe)", weapon: "Kanabo (porrete) e instrumentos",
    traits: "Um único chifre na lateral da cabeça, marcas vermelhas em forma de onda sob o olho. Barulhenta, bebe demais, fala pomposo quando quer e palavrão sempre. Musicista talentosa.",
    xp: 0,
    singularity: {
      name: "Eco", level: "C",
      description: "Controla e distorce ondas sonoras: gritos que quebram vidro e empurram inimigos, impacto sonoro encantando a arma, vibração que rasga criaturas grandes por dentro, abafar som e sentir todos numa área pelo eco.",
    },
    racialAbility: { name: "Niosh — Agressividade Oni · Descendente de Arcani", description: "Nioshes são naturalmente fortes e resistentes. Como descendente de Arcani, tem poderes psiônicos que simulam magia (mana pura e eletricidade) e resistência extra contra magia. Acumuladora e avarenta por natureza." },
    classes: [
      { name: "Bárbara do Kanabo", description: "Luta de perto com o porrete e muita força bruta. Aproveita críticos e perfura defesas." },
      { name: "Bardo do Eco", description: "Toca baixo, bongos e o que aparecer. Usa a música para motivar tropas, distrair e amplificar o próprio poder sonoro." },
    ],
    attributes: {},
    atributosGerais: { forca: 3, destreza: 1, vigor: 2, carisma: 1, manipulacao: 1, compostura: 1, inteligencia: 1, perspicacia: 1, resolucao: 1 },
    proficiencias: {
      combateCorpoACorpo: 2, armasDeFogo: 1, magiasOfensivas: 2, defesaProf: 1, resistMagicaProf: 2, manipulacaoManaProf: 2,
      atuacao: 3, sobrevivencia: 2, intimidacao: 2,
    },
    procs: ["golpe_penetrante", "furia_crescente", "instinto_selvagem"],
    attacks: [
      spAtk("Ataque desarmado", "marcial", "+1", "0", "1", "combateCorpoACorpo"),
      spAtk("Kanabo", "marcial", "-1", "+2", "1", "combateCorpoACorpo", "Porrete pesado"),
      // Mesma correcao do Estoc. ARREMESSO tambem era o nome ANTIGO do IMPACTO:
      // o status so disparava por causa da palavra "impacto sonoro" na prosa.
      spAtk("Kanabo — Impacto sonoro (1MP)", "marcial", "-1", "+2", "1", "combateCorpoACorpo", "IMPACTO pelo Eco · gasta 1MP"),
      spAtk("Shin", "magico", "+3", "+1", "1", "magiasOfensivas", "1MP · área"),
      spAtk("Tiro mágico", "magico", "+2", "+1", "1", "magiasOfensivas", "1MP · distância"),
    ],
    itens: { principais: ["Kanabo (porrete de madeira)", "Baixo", "Bongos"], usaveis: [], armadura: [] },
    habilidadesFicha: {
      ativas: [
        { name: "Magia (mana pura) D — racial (ficha antiga)", custo: "Ação", description: "Shin, Tiro mágico, Torrente mágica, Tiro vazio." },
        { name: "Golpe Penetrante C (ficha antiga)", custo: "2MP ou 1SP", description: "Ignora armadura; +1 na confirmação; +1d10 no acerto contra bloqueio." },
        { name: "Giro Defensivo D (ficha antiga)", custo: "Resposta, 2MP ou 1SP", description: "+1d10 na defesa ou reduz 1 de dano recebido." },
      ],
      especial: [
        { name: "Sistema Eco", description: "+1MP: ofensivo (ARREMESSO), defensivo (re-roll de defesa), especial (campo que soma 1d10 nas defesas da área). B.Ação: sente todos na área." },
      ],
      racial: [],
      passivas: [
        { name: "Sistema Electro (ficha antiga)", description: "+1MP adiciona eletricidade (CARGA → acerto / CHAMAS). Gera ou absorve corrente sem ferir." },
      ],
      extras: [{ name: "Copper Rule — Talento Musical", description: "Música de verdade. Senhor Rosa e Laian a elogiaram." }],
    },
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Oni de um chifre que morou sozinha por anos no templo da montanha de Midhab, dormindo ao lado do corpo da mãe, preservado num baú por Nekron a pedido de Ishran. Adotada informalmente pelo Jack, enterrou a mãe e desceu para o mundo. Morreu na queda dos deuses e foi ressuscitada pelo Dulahand. Consolou o Vinland quando ele matou o pai sem querer. Busca a origem do símbolo nas roupas da mãe, e Nekron indicou o niosh Mao. Encolheu depois de doar biomassa para salvar o Merkel. Fez amizade com a Lilazian e os filhotes Kutrefas.",
  },

  // ----------------------------------------------------------- AKIRA
  {
    id: "sp_akira", name: "Akira Cagliostro", epithet: "A Raposa Ilusionista · Líder (de fachada) de Aurora",
    race: "Ningen Raposa", faction: SIDEPOINT_FACTION,
    affiliation: "Aurora · filha adotiva de Klaus (Pendragon) · provável bastarda Gotis · broche da Parteira de Suth",
    height: "1,55m", deity: "???", weapon: "Bombas alquímicas",
    traits: "Orelhas e cauda de raposa, que costuma esconder com ilusão. Quimono de mangas longas cheio de compartimentos. Esperta, sarcástica, a 'irmã menos caótica' do grupo.",
    xp: 0,
    singularity: {
      name: "Ilusão", level: "C",
      description: "Cria ilusões visuais intangíveis em si e em aliados, inclusive clones de si mesma e disfarces, e as projeta em outros através do sensor. Quanto mais mana, mais real. Com a ajuda do Leon, conseguiu envolver uma alma com ilusão (Alira).",
    },
    racialAbility: { name: "Ningen Raposa", description: "Faro e instinto apurados (detecta inimigos em zonas vizinhas), deslocamento ágil entre zonas e transformação entre forma humanoide e bestial." },
    classes: [
      { name: "Alquimista (Alqui Bomb)", description: "Carrega bombas ocultas no corpo (fumaça, explosiva, gosma, pyro, eletro, veneno, gelo...) e fabrica poções e itens mágicos numa oficina." },
      { name: "Sensora", description: "Marca até 5 pessoas numa rede de visão e comunicação compartilhada, transfere mana e prepara defesas nos marcados." },
    ],
    attributes: {},
    atributosGerais: { forca: 1, destreza: 3, vigor: 1, carisma: 1, manipulacao: 2, compostura: 1, inteligencia: 3, perspicacia: 1, resolucao: 1 },
    proficiencias: {
      combateCorpoACorpo: 1, armasDeFogo: 1, magiasOfensivas: 1, defesaProf: 2, resistMagicaProf: 1, manipulacaoManaProf: 2,
      ciencia: 3, magiasGerais: 3, furtividade: 2, subterfugio: 2, medicina: 2, etiqueta: 2,
    },
    procs: ["reflexo_agil", "golpe_certeiro", "persistente"],
    attacks: [
      spAtk("Ataque desarmado", "marcial", "+1", "0", "1", "combateCorpoACorpo"),
      spAtk("Bomba explosiva", "arma_de_fogo", "2S", "+1", "1", "armasDeFogo", "Alqui Bomb · área, zona 2"),
      spAtk("Bomba pyro", "arma_de_fogo", "2S", "0", "1", "armasDeFogo", "Alqui Bomb · área · CHAMAS"),
    ],
    itens: { principais: ["Mosquete (sem munição)", "Máscara de gás", "Dispositivo de ilusão"], usaveis: ["Bomba banana (dinamite goetiana)", "Bomba de água", "Bomba de gelo"], armadura: ["Armadura leve de Katalão"] },
    habilidadesFicha: {
      ativas: [
        { name: "Sensor C (ficha antiga)", custo: "1MP", description: "Marca até 5 pessoas (visão e comunicação compartilhadas); transfere MP; prepara defesa antecipada num marcado." },
        { name: "Alqui Bomb D (ficha antiga)", custo: "Ação + 1 bomba", description: "Bombas ocultas no corpo, recuperadas em descanso longo." },
        { name: "Borrão E (ficha antiga)", custo: "Resposta, 2MP ou 1SP", description: "Rola defesa com +1d10." },
      ],
      especial: [], racial: [],
      passivas: [
        { name: "Ofício Mágico C (ficha antiga)", description: "Tela de mana, +1 MP, cria e obtém itens mágicos." },
        { name: "Ocultação de Presença E (ficha antiga)", description: "Esconde a presença em regiões de visão obstruída." },
      ],
      extras: [],
    },
    hp: { current: 3, max: 3 }, mp: { current: 4, max: 4 }, sp: { current: 3, max: 3 },
    history: "Ningen raposa encontrada e criada pelo alquimista Klaus, ex-servo dos Pendragons, cuidando da loja dele em Midhab e se passando por humana. Klaus partiu para ajudar os Pendragons com a pesquisa das flores de Umbra e morreu anos depois como Klaus Pendragon, procurando a filha. Morreu na queda dos deuses e foi ressuscitada pelo Dulahand. Recusou sacrificar o Mevil para salvar a Terest, sua amiga, e enfrentou o Ishran por isso. Krusland e Laian indicam que ela é bastarda da casa Gotis de Katalão. Tratada como 'líder' de Aurora por ser a mais educada do grupo.",
  },

  // ----------------------------------------------------------- K
  {
    id: "sp_k", name: "K (Kanny)", epithet: "A Loba Silenciosa",
    race: "Ningen Lobo", faction: SIDEPOINT_FACTION,
    affiliation: "Aurora · filha do Hill · ex-prisioneira da fábrica de Midhab · abençoada por Isha",
    height: "1,62m", deity: "Umbra? / abençoada por Isha", weapon: "Facas de arremesso e arma de fogo",
    traits: "Quieta, sempre com armas por perto, fuma. Olhar calmo que esconde muita raiva do passado.",
    xp: 12.6,
    singularity: {
      name: "Bênção de Isha", level: "D",
      description: "Recebeu uma fagulha do poder da deusa da vida: faz sementes e plantas brotarem na hora e sente as flores ao redor. Ainda está aprendendo o quão útil isso é.",
    },
    racialAbility: { name: "Ningen Lobo", description: "Orelhas e cauda de lobo. Faro e instinto poderosos (detecta inimigos nas zonas vizinhas) e deslocamento ágil entre zonas." },
    classes: [
      { name: "Arsenal Oculto", description: "Esconde armas pelo corpo e troca ou recarrega rápido; sempre tem uma faca a mais do que parece." },
      { name: "Batedora Furtiva", description: "Oculta a presença e ataca de surpresa. Boa atiradora de longa distância." },
    ],
    attributes: {},
    atributosGerais: { forca: 1, destreza: 3, vigor: 1, carisma: 1, manipulacao: 1, compostura: 2, inteligencia: 1, perspicacia: 2, resolucao: 1 },
    proficiencias: {
      combateCorpoACorpo: 2, armasDeFogo: 2, magiasOfensivas: 1, defesaProf: 1, resistMagicaProf: 1, manipulacaoManaProf: 2,
      furtividade: 3, percepcao: 2, sobrevivencia: 2,
    },
    procs: ["reflexo_agil", "golpe_certeiro", "furia_crescente"],
    attacks: [
      spAtk("Ataque desarmado", "marcial", "+1", "0", "1", "combateCorpoACorpo"),
      spAtk("Faca de arremesso", "marcial", "0", "+1", "1", "combateCorpoACorpo", "Pode arremessar (curta distância)"),
      spAtk("Mosquete", "arma_de_fogo", "-1", "+4", "2", "armasDeFogo", "Carga 1"),
    ],
    itens: { principais: ["Mosquete (6 balas)", "Facas de arremesso x3", "Rádio"], usaveis: ["Facas de arremesso x4", "Lanterna", "Máscara de gás"], armadura: [] },
    habilidadesFicha: {
      ativas: [
        { name: "Golpe Veloz E (ficha antiga)", custo: "2MP ou 1SP", description: "Prioridade +1." },
        { name: "Borrão D (ficha antiga)", custo: "Resposta, 2MP ou 1SP", description: "+1d10 na defesa ou cancelar um acerto não crítico." },
      ],
      especial: [{ name: "Acesso a Armas C (ficha antiga)", description: "Arsenal acessado de forma secreta; +1 item; troca e recarrega armas como B.Ação ou ação livre." }],
      racial: [],
      passivas: [
        { name: "Mestre de Longo Alcance E (ficha antiga)", description: "Re-rola um dado de acerto à distância." },
        { name: "Ocultação de Presença E (ficha antiga)", description: "Se oculta em regiões de visão obstruída." },
      ],
      extras: [],
    },
    hp: { current: 2, max: 2 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Filha do Hill, cresceu na favela ningen ao lado da Trish e do Merkel. Quando a Kuro fugiu para Hetalion, ficou para lutar pela cidade, brigou com a Trish e acabou presa e escravizada na fábrica erguida sobre Midhab pelos Fangs/Garras do Vaars. Foi resgatada pelo grupo após 5 anos. Fez as pazes com a Trish no jogo de União e recebeu uma bênção da Isha depois da queda da árvore. Enfim conseguiu uma arma de verdade em Katalão.",
  },

  // ----------------------------------------------------------- ISHRAN
  {
    id: "sp_ishran", name: "Mevil Ishran", epithet: "O Deus da Vida Aposentado",
    race: "Humano (corpo-boneco criado por Nekron)", faction: SIDEPOINT_FACTION,
    affiliation: "Aurora · antigo Deus da Vida (sucedido por Isha) · Mevil e Ishran fundidos",
    height: "—", deity: "Ele mesmo / Isha", weapon: "Espada e escudo",
    traits: "Pálido, veste terno sujo ou armadura velha, tosse sangue. Oscila entre a arrogância teatral do Mevil e a serenidade cansada do Ishran. Tem cerca de 2 meses de vida... ou é mais velho que a realidade.",
    xp: 0,
    singularity: {
      name: "Necromancia", level: "Divino (enfraquecido)",
      description: "Antigo poder de um Deus da Vida: cria e sustenta vida, cura e recompõe corpos com biomassa, e ergue exércitos de mortos que digitam telas de mana e trazem outros mortos de volta. Foi lenhador, soldado e depois deus. Hoje é uma sobra do que foi, num corpo que não vai durar.",
    },
    racialAbility: { name: "Humano — Mana Estática", description: "Resistência natural acima do comum e sorte nos críticos." },
    classes: [
      { name: "Guardião de Escudo", description: "Soldado de linha de frente com armadura pesada; protege aliados na mesma zona e reduz o golpe mais forte que recebe." },
      { name: "Sistema Nekron (Vitalidade)", description: "Troca vida própria e alma por cura: transfere HP para aliados, levanta aliados caídos e se recupera com SP." },
    ],
    attributes: {},
    atributosGerais: { forca: 2, destreza: 1, vigor: 2, carisma: 3, manipulacao: 1, compostura: 1, inteligencia: 3, perspicacia: 1, resolucao: 2 },
    proficiencias: {
      combateCorpoACorpo: 2, armasDeFogo: 1, magiasOfensivas: 1, defesaProf: 2, resistMagicaProf: 1, manipulacaoManaProf: 1,
      lideranca: 4, medicina: 3, magiasGerais: 3, ocultismo: 3, persuasao: 2,
    },
    procs: ["persistente", "blindagem_reativa", "fortaleza_viva"],
    attacks: [
      spAtk("Ataque desarmado", "marcial", "+1", "0", "1", "combateCorpoACorpo"),
      spAtk("Espada", "marcial", "0", "+1", "1", "combateCorpoACorpo", "Com escudo"),
    ],
    itens: { principais: ["Espada", "Escudo"], usaveis: [], armadura: ["Armadura pesada (velha)"] },
    habilidadesFicha: {
      ativas: [
        { name: "Golpe Poderoso E (ficha antiga)", custo: "2MP ou 1SP", description: "Se o ataque só causar contato, causa 1d10 de confirmação." },
        { name: "Técnica de Defesa D (ficha antiga)", custo: "Resposta, 2MP ou 1SP", description: "+1d10 na defesa ou cancela uma confirmação não crítica." },
        { name: "Stances E (ficha antiga)", custo: "Manutenção 1SP", description: "Águia e Jaguar." },
      ],
      especial: [{ name: "Sistema Necron", description: "Gasta 1SP: +1HP; B.Ação: 1HP próprio → 1HP de aliado (acorda caídos); B.Ação: 1SP → 1HP." }],
      racial: [],
      passivas: [
        { name: "Resistente D / Persistente C / Mestre em Armadura D / Mestre de Defesa D (ficha antiga)", description: "Muito resistente, difícil de derrubar, usa bem armadura pesada e protege aliados com o escudo." },
      ],
      extras: [],
    },
    hp: { current: 4, max: 4 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Mevil era um boneco criado por Nekron como contenção para caso os deuses caíssem; acreditava ser um arquimago e contratou Aurora como escolta. Dentro dele despertou Ishran, o lenhador que virou soldado e depois Deus da Vida ao receber o poder de três arcanjos. Ishran quis se aposentar e criar uma sucessora digna, e isso aconteceu: sentou no trono, ressuscitou os mortos da batalha da árvore e deu lugar a Isha, a Deusa da Vida. O que sobrou foi Mevil Ishran, os dois fundidos num corpo frágil, abençoado por Isha e amaldiçoado por Nekron. Ainda faz discursos revolucionários capazes de incendiar multidões.",
  },
];

const SIDEPOINT_CHARACTERS = SIDEPOINT_CHARACTERS_RAW.map((c) => withFichaDefaults({ ...c, fichaFechada: true, grupo: "aurora" }));

// Grupo Suth — 14 fichas novas (tudo exceto o Fate, que já existe no Grupo C
// e só recebe uma ATUALIZAÇÃO de conteúdo, ver FICHA_NOVA_FATE/suth.js). Vêm
// com fichaFechada e grupo "suth" já no próprio JSON de origem.
const SUTH_CHARACTERS_RAW = [
  {
    "id": "suth_emphes",
    "name": "Emphes Alpha",
    "epithet": "A Sombra Escarlate · X Imperadora de Suth",
    "race": "Suthence (criada em laboratório)",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth · X Imperadora",
    "height": "1,75m",
    "deity": "—",
    "weapon": "Machado imperial",
    "traits": "Pele pálida, olhos azuis cortantes, cabelos prateados longos e dois chifres dourados enrolados com joias; vestido vermelho escarlate e capa azul-marinho. Preocupada, estratégica, orgulhosa apesar da baixa autoestima. Não tolera fraqueza em Suth. Gosta: ?. Não gosta: ?.",
    "xp": 0,
    "singularity": {
      "name": "All-Breaker",
      "level": "EX · Divino",
      "description": "Enfraquece a conexão molecular de objetos, tornando-os quebradiços. Gastando muita mana, evolui e passa a afetar mana e alma: quebra magias de nível inferior ao seu e chega a atingir almas. Uso excessivo esgota a mana e a deixa vulnerável."
    },
    "racialAbility": {
      "name": "Criação do Pilar da Parteira — Herdeira do Trono Genético",
      "description": "Gerada em laboratório a partir do DNA da IX Imperadora e de guerreiras suthences; desenvolvimento acelerado (27 anos)."
    },
    "classes": [
      {
        "name": "Guerreira B — usuária de machado (ficha antiga)",
        "description": "Combatente treinada pelo Pilar da Santa em combate e liderança militar; espadas, machado e magia defensiva."
      },
      {
        "name": "Golden Rule EX — líder de estado",
        "description": "Vértice do poder em Suth: controla os Três Pilares em administração e diplomacia. Magecraft C (ficha antiga)."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 3,
      "destreza": 2,
      "vigor": 3,
      "carisma": 4,
      "manipulacao": 4,
      "compostura": 5,
      "inteligencia": 4,
      "perspicacia": 4,
      "resolucao": 5
    },
    "proficiencias": {
      "combateCorpoACorpo": 3,
      "armasDeFogo": 1,
      "magiasOfensivas": 2,
      "defesaProf": 3,
      "resistMagicaProf": 3,
      "manipulacaoManaProf": 3,
      "lideranca": 5,
      "politica": 5,
      "persuasao": 4
    },
    "procs": [
      "golpe_penetrante",
      "escudo_de_mana",
      "persistente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Machado imperial",
        "tipo": "marcial",
        "acerto": "-1",
        "dano": "+2",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Machado — All-Breaker (1MP)",
        "tipo": "marcial",
        "acerto": "-1",
        "dano": "+2",
        "ferida": "1",
        "efeito": "Singularidade All-Breaker: fragiliza o alvo ou o objeto atingido (efeito narrativo, a critério do mestre) · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Machado imperial",
        "Coroa metálica com pedra vermelha"
      ],
      "usaveis": [],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "All-Breaker",
          "description": "Fragilizar materiais; dissolver feitiços de nível inferior ao seu; afetar almas. Desvantagem: mana alta consumida."
        },
        {
          "name": "Autoridade imperial",
          "description": "Nenhuma decisão acontece sem sua palavra; Presença A+ (ficha antiga)."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 5,
      "max": 5
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Décima governante de Suth, criada em laboratório a partir do DNA de Velmira Alpha e de várias guerreiras suthences, considerada geneticamente perfeita. Treinada para governar pelo Pilar da Imperadora e em combate pelo Pilar da Santa. Assumiu o trono sob tensão, após a rebelião da antiga Parteira, e consolidou a ordem entre os Três Pilares. Teme ser vista como criação artificial sem mérito próprio e ser contestada pela Santa; sua frieza afasta aliados. Prefere decisões seguras e testadas.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_velmira",
    "name": "Velmira Alpha",
    "epithet": "A Guardiã da Mudança · IX Imperadora de Suth (aposentada)",
    "race": "Suthence (criada pelo Pilar da Parteira)",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth · Conselheira Imperial",
    "height": "—",
    "deity": "—",
    "weapon": "—",
    "traits": "107 anos, cabelos grisalhos longos, olhos dourados afiados; manto de veludo escarlate com broches dourados. Pragmática, paciente e calculista, distante emocionalmente. Gosta: ?. Não gosta: ?.",
    "xp": 0,
    "singularity": {
      "name": "A definir",
      "level": "—",
      "description": "Singularidade não definida nos documentos. Preencher quando o mestre decidir."
    },
    "racialAbility": {
      "name": "Linhagem das Imperadoras",
      "description": "Criada pelo Pilar da Parteira a partir da linhagem imperial. Longevidade notável (107 anos)."
    },
    "classes": [
      {
        "name": "A definir",
        "description": "Estilo de combate não definido nos documentos."
      },
      {
        "name": "Golden Rule — Imperadora aposentada / Conselheira Imperial",
        "description": "Única Imperadora a implementar reformas e abrir Suth politicamente. Sem grau definido na fonte."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 1,
      "destreza": 1,
      "vigor": 1,
      "carisma": 1,
      "manipulacao": 1,
      "compostura": 1,
      "inteligencia": 1,
      "perspicacia": 1,
      "resolucao": 1
    },
    "proficiencias": {
      "combateCorpoACorpo": 1,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 1,
      "resistMagicaProf": 1,
      "manipulacaoManaProf": 1
    },
    "procs": [],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Manto de veludo escarlate"
      ],
      "usaveis": [],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Ficha em aberto",
          "description": "Os dossiês não trazem graus, singularidade nem combate de Velmira. Todos os graus ficaram em E até o mestre definir."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 2,
      "max": 2
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "IX Imperadora de Suth, reformista em um reino dogmático: buscou relações menos hostis com Amaranth e flexibilizou a administração. Foi culpada por parte da população e da cúpula militar pela rebelião da antiga Parteira, ocorrida em seu reinado. Passou o trono à filha Emphes Alpha sem ruptura e hoje atua como Conselheira Imperial, observando sem interferir diretamente. A relação com Emphes sempre foi de treinamento e disciplina, não de afeto.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_victoria",
    "name": "Victoria Bunis",
    "epithet": "A Azaleia Escarlate · General do Exército Imperial",
    "race": "Suthence",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth · Exército Imperial",
    "height": "1,45m",
    "deity": "—",
    "weapon": "Espada curta e Machado Dragonslayer",
    "traits": "Baixa e compacta, mais de uma tonelada de peso; cabelos curtos brancos, olhos escarlates; manto vermelho com detalhes dourados. Estrita, pragmática, de bom coração; prefere a política à guerra, mas gosta quando a diplomacia falha. Parceiro: Hujimo Bunis. Gosta: doces, seu trabalho. Não gosta: ser chamada de pequena.",
    "xp": 0,
    "singularity": {
      "name": "Mass Power Body",
      "level": "A · Natural (Artificial)",
      "description": "Corpo com 20 vezes a massa normal (mais de uma tonelada; só a mão pesa 150 kg), sem perder velocidade. Muito mais forte e resistente que o normal; exige muita caloria e mana para o corpo não colapsar. Com magia de anjo, flutua e ignora o peso para locomoção. Rachaduras no chão por onde pisa."
    },
    "racialAbility": {
      "name": "Suthence de corpo reforçado",
      "description": "Corpo adaptado à própria densidade; armadura de liga especial para suportar o peso."
    },
    "classes": [
      {
        "name": "Guerreira B — espada e Dragonslayer axe (ficha antiga)",
        "description": "Combate curto e devastador; Magecraft D (flutuação) na ficha antiga."
      },
      {
        "name": "Golden Rule A — General do Exército Imperial",
        "description": "Principal defensora da Imperadora; une força e diplomacia, ensinada por Velmira."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 4,
      "destreza": 1,
      "vigor": 5,
      "carisma": 2,
      "manipulacao": 3,
      "compostura": 4,
      "inteligencia": 2,
      "perspicacia": 2,
      "resolucao": 3
    },
    "proficiencias": {
      "combateCorpoACorpo": 3,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 1,
      "resistMagicaProf": 1,
      "manipulacaoManaProf": 3,
      "lideranca": 4,
      "politica": 3,
      "persuasao": 2
    },
    "procs": [
      "instinto_selvagem",
      "blindagem_reativa",
      "furia_crescente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Espada curta",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Machado Dragonslayer",
        "tipo": "marcial",
        "acerto": "-1",
        "dano": "+2",
        "ferida": "1",
        "efeito": "Troféu de um rival goethiano",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Golpe de massa (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "IMPACTO · peso do Mass Power Body · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Espada curta",
        "Machado Dragonslayer"
      ],
      "usaveis": [],
      "armadura": [
        "Armadura de placas imperial (reforçada para o próprio peso)"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Mass Power Body",
          "description": "Densidade 20x; peso não afeta a velocidade; consome calorias e mana; flutuação por magia de anjo."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 6,
      "max": 6
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "General do Exército Imperial e principal defensora de Emphes. Aprendeu com Velmira a unir paciência e estratégia à força bruta; reformou o Exército Imperial, deixando de ser só auxiliar para ser tão temido quanto o Pilar da Santa. Liderou defesas bem-sucedidas contra Goethia e Katalão. Carrega o Dragonslayer, deixado por um general goethiano que ela respeitava e que traiu a própria pátria. Mãe adotiva de Valéria; seu parceiro Hujimo é o único cuja opinião a faz hesitar. Os graus numéricos desta ficha foram estimados: o dossiê não traz atributos.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_valeria",
    "name": "Valéria Bunis",
    "epithet": "A Coluna de Ferro de Suth · Comandante do Exército Imperial",
    "race": "Suthence (filha adotiva)",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth · Exército Imperial",
    "height": "1,80m",
    "deity": "—",
    "weapon": "Maça Imperial de Guerra",
    "traits": "Atlética e musculosa, cabelos longos negros, olhos dourados incandescentes; armadura dourada com gemas azuis e manto azul. Responsável e profissional, severa mas justa; folga para beber, fazer compras, ler, tomar café e ver arte. Gosta: arte, café, ler, a Imperadora. Não gosta: quem desrespeita a Imperadora.",
    "xp": 0,
    "singularity": {
      "name": "Earth Army of Self",
      "level": "B · Divino",
      "description": "Molda com facilidade a superfície não biológica que toca em uma estátua de si. Com mana alta, as estátuas viram golens remotos. Pode transformar armaduras de inimigos em pequenas estatuetas dela, quebrando-as e travando o alvo."
    },
    "racialAbility": {
      "name": "Suthence adotada pelos Bunis",
      "description": "Filha adotiva de Victoria e Hujimo; formação militar de Victoria, tática de Hujimo."
    },
    "classes": [
      {
        "name": "Guerreira B — usuária de maça (ficha antiga)",
        "description": "Combate corpo a corpo e domínio de terreno; Magecraft C, Litomancia (ficha antiga)."
      },
      {
        "name": "Golden Rule A — Comandante / Guarda Imperial",
        "description": "Maior autoridade militar do Pilar da Imperadora; lidera na linha de frente."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 4,
      "destreza": 3,
      "vigor": 4,
      "carisma": 3,
      "manipulacao": 3,
      "compostura": 5,
      "inteligencia": 3,
      "perspicacia": 3,
      "resolucao": 4
    },
    "proficiencias": {
      "combateCorpoACorpo": 3,
      "armasDeFogo": 1,
      "magiasOfensivas": 2,
      "defesaProf": 3,
      "resistMagicaProf": 4,
      "manipulacaoManaProf": 3,
      "lideranca": 4,
      "intimidacao": 3
    },
    "procs": [
      "instinto_selvagem",
      "golpe_penetrante",
      "blindagem_reativa"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Maça Imperial de Guerra",
        "tipo": "marcial",
        "acerto": "-1",
        "dano": "+2",
        "ferida": "1",
        "efeito": "IMPACTO · feita para esmagar armaduras",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Maça Imperial de Guerra"
      ],
      "usaveis": [],
      "armadura": [
        "Armadura dourada imperial com gemas azuis"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Earth Army of Self",
          "description": "Estátuas de si; golens remotos (mana alta); armadura inimiga vira estatueta. Litomancia (Magecraft C)."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 5,
      "max": 5
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Adotada jovem por Victoria e Hujimo Bunis; do primeiro herdou a disciplina, do segundo a mente tática. Comandante do Exército Imperial, considerada a mais poderosa dele. Lealdade absoluta à Imperadora, de quem exige que enfrente as próprias inseguranças. Quer, sem admitir, superar Victoria como maior comandante de Suth. Acredita que a força precisa ser provada para nunca ser contestada.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_mars",
    "name": "Mars",
    "epithet": "A Guerra Encarnada · Coronel do Exército Imperial",
    "race": "Suthence",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth · Exército Imperial (sob Valéria)",
    "height": "—",
    "deity": "—",
    "weapon": "Lança de alta performance",
    "traits": "29 anos; cabelos prateados curtos e desalinhados, olhos dourados incandescentes; armadura híbrida com ornamentos dracônicos, manto branco queimado e coroa negra de espinhos flamejantes. Impulsiva mas responsável; odeia guerra e burocracia, mas é sempre enviada para guerras de fronteira. Gosta: action-figures, fofoca, pessoas famosas. Não gosta: guerra, injustiça, goethianos.",
    "xp": 0,
    "singularity": {
      "name": "Motor de Ignição: Berserker",
      "level": "D · Natural",
      "description": "Com a adrenalina subindo, o corpo esquenta e fica mais eficiente, ágil e forte; o poder cresce quanto mais ela luta. Não há limite conhecido para a adrenalina, mas quanto mais produz, mais instável mentalmente fica, podendo virar risco até para aliados."
    },
    "racialAbility": {
      "name": "Suthence de metabolismo explosivo",
      "description": "Resistência e estamina fora do comum (ficha antiga: Resistência A+, Estamina S)."
    },
    "classes": [
      {
        "name": "Guerreira B — usuária de lanças (ficha antiga)",
        "description": "Golpes longos, ágeis e de alto impacto. Magecraft C, pyromancia (ficha antiga)."
      },
      {
        "name": "Golden Rule A — Coronel do Exército Imperial (Guarda Imperial)",
        "description": "Visada para a próxima General; treinada por Victoria para liderar, mas prefere lutar na linha de frente."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 4,
      "destreza": 3,
      "vigor": 5,
      "carisma": 2,
      "manipulacao": 1,
      "compostura": 4,
      "inteligencia": 1,
      "perspicacia": 2,
      "resolucao": 4
    },
    "proficiencias": {
      "combateCorpoACorpo": 3,
      "armasDeFogo": 1,
      "magiasOfensivas": 2,
      "defesaProf": 4,
      "resistMagicaProf": 3,
      "manipulacaoManaProf": 3,
      "atletismo": 3
    },
    "procs": [
      "instinto_selvagem",
      "toque_flamejante",
      "furia_crescente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lança de alta performance",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lança incandescente (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "CHAMAS · pyromancia · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Pyromancia (1MP)",
        "tipo": "magico",
        "acerto": "+1",
        "dano": "+1",
        "ferida": "1",
        "efeito": "CHAMAS · gasta 1MP",
        "profKey": "magiasOfensivas"
      }
    ],
    "itens": {
      "principais": [
        "Lança de alta performance"
      ],
      "usaveis": [],
      "armadura": [
        "Armadura híbrida com ornamentos dracônicos"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Motor de Ignição: Berserker",
          "description": "Poder e calor crescem enquanto luta; instabilidade mental cresce junto."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 6,
      "max": 6
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Nasceu para a guerra sem gostar dela: é a coronel que mais lutou em território nacional. Respeitada pelas tropas, admirada e temida, mas sem talento natural para comandar. Victoria a treina para ser General; Mars teme nunca preencher o posto e, no fundo, que sem a guerra não seja nada. Respeita Victoria como mentora e teme Valéria, que pode derrotá-la em combate direto. Ficha construída a partir do bloco detalhado de atributos do dossiê (o resumo do topo traz valores um pouco diferentes).",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_zero",
    "name": "ZERO",
    "epithet": "A Arquiteta da Vida · Líder do Pilar da Parteira",
    "race": "Biotecnológica (única)",
    "faction": "Suth",
    "affiliation": "Pilar da Parteira de Suth",
    "height": "3 m+",
    "deity": "Reconhece Ishan e Nekron (mas vê o poder de criar como superior)",
    "weapon": "Apêndices mecânicos",
    "traits": "Mais de 3 metros: tronco humanoide androgino sobre base mecânica de aranha, manto branco estéril com símbolos dourados, vários braços metálicos, sensores no lugar dos olhos, voz de múltiplas máquinas. Mente de três facetas: a Calculadora, a Criadora e a Humanista. Trata os outros como animaizinhos. Gosta: a vida de todos, suas pesquisas, conhecimento. Não gosta: Thalia, interrupções, incompetência.",
    "xp": 0,
    "singularity": {
      "name": "Golden Rule EX — Biotecnologia, Magia e Ciência",
      "level": "EX",
      "description": "Modifica qualquer matéria viva ou sintética com precisão; cria vida, homúnculos, próteses vivas e híbridos tecnobiológicos; reconfigura o próprio corpo. Mente de três camadas que não pode ser lida por telepatia."
    },
    "racialAbility": {
      "name": "Corpo biomecânico de aranha",
      "description": "Base mecânica aranhoide, múltiplos apêndices independentes com ferramentas cirúrgicas, manipuladores de mana e interfaces neurais."
    },
    "classes": [
      {
        "name": "Necromante S+ (Magecraft S+, necromancia — ficha antiga)",
        "description": "Domínio máximo da magia da morte; liga o poder de criar ao de desfazer."
      },
      {
        "name": "Golden Rule EX — Líder do Pilar da Parteira",
        "description": "Governa a biotecnologia de Suth, assumiu o Pilar após a rebelião da antiga Parteira."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 3,
      "destreza": 1,
      "vigor": 3,
      "carisma": 1,
      "manipulacao": 3,
      "compostura": 5,
      "inteligencia": 5,
      "perspicacia": 4,
      "resolucao": 5
    },
    "proficiencias": {
      "combateCorpoACorpo": 1,
      "armasDeFogo": 1,
      "magiasOfensivas": 5,
      "defesaProf": 2,
      "resistMagicaProf": 4,
      "manipulacaoManaProf": 3,
      "ciencia": 5,
      "medicina": 5,
      "magiasGerais": 4,
      "ocultismo": 3
    },
    "procs": [
      "escudo_de_mana",
      "surto_arcano",
      "persistente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Apêndices cirúrgicos",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Necromancia (1MP)",
        "tipo": "magico",
        "acerto": "+2",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Magia da morte · gasta 1MP (efeito narrativo)",
        "profKey": "magiasOfensivas"
      }
    ],
    "itens": {
      "principais": [
        "Manto branco estéril"
      ],
      "usaveis": [],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Mente de Três Camadas",
          "description": "Calculadora, Criadora e Humanista decidem de formas distintas; o atrito entre elas pode atrasar decisões."
        },
        {
          "name": "Aura de Presença Divina",
          "description": "Quem está diante dela se sente um experimento."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 5,
      "max": 5
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Líder suprema da biotecnologia de Suth, projetada e lapidada ao longo de séculos; assumiu o Pilar da Parteira após a execução da antiga líder na rebelião. Cria homúnculos, soldados e aprimoramentos para o reino. Considera o universo um laboratório e cada ser vivo uma tese em andamento, mas sua faceta Humanista hesita em descartar criações que sobrevivem. Draguna é sua obra-prima. Os graus numéricos desta ficha foram estimados: o dossiê é narrativo e não traz atributos.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_kirilia",
    "name": "Kirilia",
    "epithet": "A Lâmina Exilada · Força Auxiliar do Pilar da Parteira",
    "race": "Suthence",
    "faction": "Suth",
    "affiliation": "Pilar da Parteira de Suth (antes: Pilar da Santa)",
    "height": "—",
    "deity": "—",
    "weapon": "Espada longa",
    "traits": "27 anos; cabelos loiros longos presos com fitas vermelhas, olhar afiado e melancólico, traje prático e sem adornos. Obcecada por lutas, armas e aprimoramento; respeita as soldadas de baixo escalão. Filha da Santa e de Maria Celis. Gosta: espadas, estilos de luta diferentes, combate. Não gosta: Fate Sabato, pessoas fracas, a família Gotis de Katalão.",
    "xp": 0,
    "singularity": {
      "name": "Ponto Fixo",
      "level": "D · Artificial",
      "description": "Fixa no espaço um ponto que toca com as mãos (considera a rotação da Terra) e aprendeu a estender isso à espada. O ponto não passa de 3 cm; nenhuma força menor que Força A ou Potência A vence o ponto fixo."
    },
    "racialAbility": {
      "name": "Suthence treinada por heroína",
      "description": "Criada e treinada por Maria Celis, heroína de 1000 PO; lutou ao lado de vários batalhões entre 1015 PO e 1020 PO."
    },
    "classes": [
      {
        "name": "Artista Marcial A — Estilo dos Cinco Elementos (ficha antiga)",
        "description": "Estilo secreto herdado do herói Gotis de Katalão; Guerreira C, usuária de espada longa (ficha antiga)."
      },
      {
        "name": "Golden Rule B — Soldada da Santa e da Parteira",
        "description": "Transferida da Santa para a Parteira após perder a honra; respeitada pelas tropas de Suth."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 3,
      "destreza": 4,
      "vigor": 3,
      "carisma": 1,
      "manipulacao": 1,
      "compostura": 4,
      "inteligencia": 3,
      "perspicacia": 4,
      "resolucao": 5
    },
    "proficiencias": {
      "combateCorpoACorpo": 4,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 4,
      "resistMagicaProf": 1,
      "manipulacaoManaProf": 4,
      "sobrevivencia": 2
    },
    "procs": [
      "golpe_certeiro",
      "reflexo_agil",
      "furia_crescente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Espada longa",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Espada — Fogo (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "CHAMAS · Cinco Elementos (Fogo) · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Espada — Terra (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "IMPACTO · Cinco Elementos (Terra), espada muito pesada · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Espada longa"
      ],
      "usaveis": [],
      "armadura": [
        "Armadura leve sem adornos"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Estilo dos Cinco Elementos (singularidade E · Artificial)",
          "description": "Madeira (eletricidade): paralisa o alvo; Fogo: lâmina flamejante; Terra: espada pesada; Metal: fio aprimorado que corta materiais reforçados; Água: cortes fluidos que ignoram defesas físicas. Sincroniza com a mana local."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 4,
      "max": 4
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Seria uma das mais renomadas guerreiras do Pilar da Santa, até ser derrotada por Fate Sabato e expulsa. No exílio viveu com as tropas de baixo escalão e aprendeu que toda vida tem valor. Hoje busca a perfeição na arte da espada, sem querer voltar à Santa nem se vingar. Responde à ZERO, a única líder que não tenta controlá-la. Mais tarde ela também derrotou Fate Sabato, mas com estratégia e aliados, não em duelo. Níveis: o documento de Suth (Guerreira C, Artista Marcial A) foi preferido ao dossiê (B e A+).",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_galantia",
    "name": "Galantia",
    "epithet": "Ex-General da Estagnação · agente da Imperadora",
    "race": "Homúnculo (corpo aprimorado)",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth (antes: Pilar da Parteira)",
    "height": "—",
    "deity": "—",
    "weapon": "Espada longa",
    "traits": "49 anos; cabelos loiros retos e sem brilho, olhos verdes vazios, postura rígida; manto branco forrado de pele escura e armadura azul e preta simples. Conformista, lenta e tranquila; segue ordens sem questionar, sem bússola moral. Gosta: comer, dormir, evitar trabalho. Não gosta: deixar trabalho por fazer, lutar.",
    "xp": 0,
    "singularity": {
      "name": "Ponto Fixo",
      "level": "A · Natural (Artificial)",
      "description": "Fixa pontos no espaço dentro do campo de visão (considera a rotação da Terra); o ponto não passa de 3 cm e nenhuma força menor que Força A ou Potência A o move. Tem um olho escondido com cinco pequenos olhos presos por tentáculos que expandem a singularidade até seis pontos; mantê-los ativos consome muita mana."
    },
    "racialAbility": {
      "name": "Homúnculo A+ — corpo aprimorado (ficha antiga)",
      "description": "Geneticamente melhorada pelo Pilar da Parteira: muito resistente e ágil. Modificações divinas Krovskin."
    },
    "classes": [
      {
        "name": "Guerreira C — usuária de espada (ficha antiga)",
        "description": "Golpes precisos e sem excessos; usa a singularidade para abrir brechas."
      },
      {
        "name": "Golden Rule A — Ex-General da Parteira",
        "description": "Sem título, ainda respeitada por muitas guerreiras; hoje agente especial de Emphes."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 4,
      "destreza": 3,
      "vigor": 4,
      "carisma": 2,
      "manipulacao": 2,
      "compostura": 4,
      "inteligencia": 3,
      "perspicacia": 3,
      "resolucao": 1
    },
    "proficiencias": {
      "combateCorpoACorpo": 2,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 3,
      "resistMagicaProf": 2,
      "manipulacaoManaProf": 4,
      "lideranca": 3
    },
    "procs": [
      "golpe_certeiro",
      "blindagem_reativa",
      "fortaleza_viva"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Espada longa",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Espada longa",
        "Manto branco forrado de pele"
      ],
      "usaveis": [],
      "armadura": [
        "Armadura azul e preta simples"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Ponto Fixo — âncoras",
          "description": "Até 6 pontos fixos ao mesmo tempo com os olhos ocultos; custo de mana extremo."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 5,
      "max": 5
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Seguiu sem hesitar a antiga Parteira na rebelião; aceitou o julgamento calada e passou anos presa em Amaranth. Poupada por ter uma singularidade valiosa e reputação de general, foi libertada por Emphes, sem devolver o cargo. Sente pela primeira vez uma semente de dúvida sobre seguir ordens cegamente. ZERO, a nova Parteira, nunca confiou nela. Respeita Victoria e a força de Draguna, que ocupou seu posto.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_kyubei",
    "name": "Kyubei",
    "epithet": "O Olho Direito do Dragão · Cavaleira de Omen",
    "race": "Homúnculo suthence (modificada)",
    "faction": "Suth",
    "affiliation": "Cavaleiros de Omen (antes: Pilar da Parteira)",
    "height": "1,83m",
    "deity": "—",
    "weapon": "Katana forjada pela Irmandade da Forja de Goethia",
    "traits": "38 anos; cabelos negros longos e bem presos, olho direito verde-esmeralda e tapa-olho no esquerdo. Direta, honrada, com forte bússola moral, esforçada em tudo; bebe chá amargo. Gosta: chá, pessoas fortes e determinadas. Não gosta: pessoas indecisas, comida salgada, homens em geral.",
    "xp": 0,
    "singularity": {
      "name": "Olho de Kronos",
      "level": "A · Divino (Artificial)",
      "description": "Vê até 3 segundos no futuro (apesar do nome, é o olho esquerdo). O futuro visto é a soma de todas as possibilidades e pode ser alterado. Manter o olho ativo consome muita mana e energia."
    },
    "racialAbility": {
      "name": "Homúnculo C — corpo modificado (ficha antiga)",
      "description": "Corpo inteiro modificado de forma superior; Kyubei Goethis Suth."
    },
    "classes": [
      {
        "name": "Artista Marcial B — usuária de espada (ficha antiga)",
        "description": "Mestre do Iaijutsu (saque rápido); infiltradora e espadachim de elite."
      },
      {
        "name": "Golden Rule EX — Coronel da Parteira e Cavaleira de Omen",
        "description": "Fiel a Suth na rebelião, depois recrutada pelos Cavaleiros de Omen (1020 PO); atua em missões de sigilo."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 2,
      "destreza": 5,
      "vigor": 3,
      "carisma": 1,
      "manipulacao": 1,
      "compostura": 3,
      "inteligencia": 3,
      "perspicacia": 3,
      "resolucao": 4
    },
    "proficiencias": {
      "combateCorpoACorpo": 3,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 5,
      "resistMagicaProf": 3,
      "manipulacaoManaProf": 5,
      "furtividade": 4,
      "sobrevivencia": 3,
      "percepcao": 3
    },
    "procs": [
      "reflexo_agil",
      "golpe_certeiro",
      "fortaleza_viva"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Katana (Iaijutsu)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Saque rápido",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Katana da Forja de Goethia",
        "Tapa-olho"
      ],
      "usaveis": [
        "Chá amargo"
      ],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Olho de Kronos",
          "description": "3 segundos de futuro; custo alto de mana e energia."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 4,
      "max": 4
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Recusou trair Suth quando a comandante Galantia aderiu à rebelião da antiga Parteira e foi essencial em sua supressão (1000 a 1002 PO). Promovida a Coronel, ficou com reputação ambígua: heroína para umas, traidora de suas irmãs para outras. Em 1020 PO deixou Suth para os Cavaleiros de Omen. Não confia em Draguna, vê em Victoria alguém digno de absoluto respeito e em Valéria uma comandante emocional demais. Conflito de fontes: o dossiê dá Destreza A+ e Reflexos S, o documento de Suth dá Artista Marcial B. Foram combinados.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_draguna",
    "name": "Draguna",
    "epithet": "A Quimera Perfeita · General do Exército da Parteira",
    "race": "Homúnculo Perfeito",
    "faction": "Suth",
    "affiliation": "Pilar da Parteira de Suth",
    "height": "1,85m",
    "deity": "—",
    "weapon": "Garras biológicas e lâminas ósseas",
    "traits": "Corpo de fusão de várias criaturas, composição genética conhecida só por ZERO. Preguiçosa e gulosa fora de combate, brutal e incansável em combate; segue ordens sem questionar e só poupa vidas por ordem de ZERO. Gosta: donuts, doces, dormir. Não gosta: trabalhar demais, poupar inimigos, ordens demoradas, pessoas muito ativas.",
    "xp": 0,
    "singularity": {
      "name": "Selfmancia",
      "level": "EX · Divino (Artificial)",
      "description": "Controle absoluto da estrutura do corpo: regeneração quase instantânea, morfose, peso e densidade variáveis. Analisa singularidades naturais e as replica temporariamente, podendo combiná-las, com consumo de energia proporcional ao poder."
    },
    "racialAbility": {
      "name": "Homúnculo EX — modificações supremas (ficha antiga)",
      "description": "Corpo de combate perfeito, limitado pela preguiça e pelo gasto de energia."
    },
    "classes": [
      {
        "name": "Guerreira D — espadas e garras (ficha antiga)",
        "description": "Estilo caótico e imprevisível."
      },
      {
        "name": "Golden Rule A — General da Parteira",
        "description": "Ponta da lança do exército biotecnológico: captura, supressão e testes de campo."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 4,
      "destreza": 3,
      "vigor": 5,
      "carisma": 1,
      "manipulacao": 2,
      "compostura": 3,
      "inteligencia": 1,
      "perspicacia": 1,
      "resolucao": 3
    },
    "proficiencias": {
      "combateCorpoACorpo": 1,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 3,
      "resistMagicaProf": 3,
      "manipulacaoManaProf": 4
    },
    "procs": [
      "instinto_selvagem",
      "golpe_penetrante",
      "furia_crescente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Garras biológicas",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lâminas ósseas",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [],
      "usaveis": [
        "Donuts"
      ],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Selfmancia",
          "description": "Regeneração, morfose, peso variável; replica singularidades naturais temporariamente (custo alto)."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 6,
      "max": 6
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Projetada por ZERO no auge da revolução biotecnológica de Suth como guerreira definitiva; substituiu Galantia como General da Parteira. Vê-se como ferramenta e só quer seguir ordens e continuar existindo. Não sente remorso nem empatia; sua única conexão com o mundo são a fome e o descanso. Preferir capturar a matar é só obediência a ZERO. Sua preguiça limita o potencial.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_athena",
    "name": "Athena",
    "epithet": "A Ex-General do Amanhã · Unidade Especial da Imperadora",
    "race": "Homúnculo (corpo modificado)",
    "faction": "Suth",
    "affiliation": "Pilar da Imperadora de Suth (antes: Pilar da Santa)",
    "height": "—",
    "deity": "—",
    "weapon": "Lança",
    "traits": "Cabelo dourado trançado, olhos verde-esmeralda desafiadores; manto branco de pele e armadura reforçada. Intensa, possessiva, dominadora; resolve tudo ela mesma e age ignorando normas sociais e como as pessoas se sentem. Mãe de Athermis; tia de Farron. Gosta: vencer, duelos, disciplina, liderança, respeito. Não gosta: perder, ser subestimada, aceitar ordens sem questionar.",
    "xp": 0,
    "singularity": {
      "name": "Corpo de Luz",
      "level": "A · Divino (Artificial)",
      "description": "Transforma partes do corpo ou o corpo todo em partículas de luz, que viajam a velocidades superiores até à Velocidade A, não têm massa e queimam. Escolhe livremente quais partes viram luz. Intangibilidade parcial e ataques de luz que cortam barreiras mágicas. Gasta muita mana."
    },
    "racialAbility": {
      "name": "Homúnculo B — corpo modificado (ficha antiga)",
      "description": "Modificada geneticamente para maximizar resistência e força."
    },
    "classes": [
      {
        "name": "Guerreira A — usuária de lança (ficha antiga)",
        "description": "Mestre em lanças, golpes comparados a um relâmpago."
      },
      {
        "name": "Golden Rule A — Ex-General da Santa",
        "description": "Lutou ao lado de Galantia na rebelião da Parteira; capturada, presa em Amaranth e libertada por Emphes como 'arma sem exército'."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 2,
      "destreza": 4,
      "vigor": 3,
      "carisma": 3,
      "manipulacao": 3,
      "compostura": 5,
      "inteligencia": 3,
      "perspicacia": 3,
      "resolucao": 4
    },
    "proficiencias": {
      "combateCorpoACorpo": 4,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 4,
      "resistMagicaProf": 3,
      "manipulacaoManaProf": 4,
      "lideranca": 4,
      "intimidacao": 3
    },
    "procs": [
      "golpe_certeiro",
      "reflexo_agil",
      "furia_crescente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lança",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lança de luz (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Ataque de luz: queima e corta barreiras mágicas (efeito narrativo) · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Lança",
        "Manto branco de pele"
      ],
      "usaveis": [],
      "armadura": [
        "Armadura reforçada"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Corpo de Luz",
          "description": "Luz parcial ou total; movimento de luz; intangibilidade parcial; ataques de luz."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 4,
      "max": 4
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Já foi a maior general do Pilar da Santa, nunca derrotada em combate direto. Aliou-se à rebelião da Parteira, foi capturada e passou anos presa em Amaranth. Libertada por ordem de Emphes, atua em missões sob ordens diretas da Imperadora: uma 'coleira disfarçada'. Despreza a aceitação resignada de Galantia e alimenta o desejo de restaurar a própria glória.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_azula",
    "name": "Azula",
    "epithet": "A Faísca Divina · General da Santa",
    "race": "Homúnculo de Alta Performance",
    "faction": "Suth",
    "affiliation": "Pilar da Santa de Suth",
    "height": "—",
    "deity": "—",
    "weapon": "Decretos divinos (magia de luz)",
    "traits": "Pele pálida, olhos azuis brilhantes, cabelos loiros longos e ondulados cobertos por um véu negro; trajes cerimoniais negros e azuis e coroa de espinhos. Direta, disciplinada e insegura por baixo da frieza; leal ao cargo, não às pessoas. Gosta: batalhas bem planejadas, ordem, disciplina. Não gosta: sentir-se perdida, desorganização, bajulação vazia.",
    "xp": 0,
    "singularity": {
      "name": "Decretos Divinos (Faísca Divina)",
      "level": "A · Divino (Artificial)",
      "description": "Absorve a mana do ambiente e a converte, recuperando rapidamente a mana gasta. Tem encantamentos variados no corpo, sustentados pela regeneração da singularidade. Cria encantamentos com os ataques: esferas de mana que ativam com o tempo ou sob condições e produzem vários efeitos, chamadas Decretos. Pode soltar descargas de luz que queimam corpo e alma. Risco de sobrecarga e colapso energético."
    },
    "racialAbility": {
      "name": "Homúnculo B — corpo aprimorado (ficha antiga)",
      "description": "Homúnculo de infantaria cuja singularidade despertou por erro ou milagre; seu caso é único e irrepetível."
    },
    "classes": [
      {
        "name": "Maga de encantamentos — Magecraft A (ficha antiga)",
        "description": "Encantamentos variados; magia divina B+ na ficha antiga."
      },
      {
        "name": "Golden Rule A — General da Santa",
        "description": "Ascendeu de soldada comum a General da Santa, sem preparo para comandar."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 2,
      "destreza": 2,
      "vigor": 2,
      "carisma": 2,
      "manipulacao": 1,
      "compostura": 4,
      "inteligencia": 4,
      "perspicacia": 2,
      "resolucao": 4
    },
    "proficiencias": {
      "combateCorpoACorpo": 1,
      "armasDeFogo": 1,
      "magiasOfensivas": 4,
      "defesaProf": 3,
      "resistMagicaProf": 5,
      "manipulacaoManaProf": 3,
      "lideranca": 2,
      "magiasGerais": 3
    },
    "procs": [
      "surto_arcano",
      "escudo_de_mana",
      "persistente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Descarga de luz (1MP)",
        "tipo": "magico",
        "acerto": "+2",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Rajada de luz que queima corpos e almas (efeito narrativo) · gasta 1MP",
        "profKey": "magiasOfensivas"
      }
    ],
    "itens": {
      "principais": [
        "Coroa de espinhos do Pilar da Santa"
      ],
      "usaveis": [],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Decretos",
          "description": "Esferas de mana encantadas que ativam por tempo ou condição (efeito narrativo)."
        },
        {
          "name": "Absorção de mana ambiente",
          "description": "Recupera mana gasta rapidamente; MP 5 por esse motivo."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 4,
      "max": 4
    },
    "mp": {
      "current": 5,
      "max": 5
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Criada por ZERO como experimento para forçar o despertar de singularidades em soldados comuns; o caso de Azula foi único. Numa batalha, a Faísca Divina aniquilou o exército inimigo e a tornou lenda de um dia para o outro: de soldada sem nome a General da Santa. Não foi preparada para comandar, é brilhante em combate e insegura fora dele. O que mais teme é o vazio de não saber quem realmente é.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_farron",
    "name": "Farron",
    "epithet": "A Arma Divina · Coronel da Santa",
    "race": "Suthence (nascida de parto natural)",
    "faction": "Suth",
    "affiliation": "Pilar da Santa de Suth (antes: Pilar da Imperadora)",
    "height": "—",
    "deity": "—",
    "weapon": "Espada e escudo",
    "traits": "Cabelo rosa-claro longo e desgrenhado, olhos azul-acinzentados cortantes; traje de combate reforçado. Silenciosa, disciplinada e pragmática; isolada emocionalmente, não acredita em glória nem destino. Sobrenome apagado após a traição da família. Gosta: duelos justos, disciplina, treinamento extremo. Não gosta: covardia, sentimentalismo, traição, hesitação.",
    "xp": 0,
    "singularity": {
      "name": "Constructo de Luz",
      "level": "B · Divino (Artificial)",
      "description": "Cria construtos e armas de partículas de luz. Conforme o dossiê, forja espadas, lanças e adagas de luz sólida, dispara raios cortantes de alta perfuração que atravessam armaduras e escudos mágicos, e manipula a ausência de luz para criar escuridão. Mais forte em locais iluminados. Manipulações complexas desgastam o corpo e a mana."
    },
    "racialAbility": {
      "name": "Linhagem de guerreiras de elite",
      "description": "Sangue de uma família nobre de tradição militar e biotecnológica; a singularidade veio desde o nascimento."
    },
    "classes": [
      {
        "name": "Guerreira A — espada e escudo (ficha antiga)",
        "description": "Uma das melhores duelistas de Suth; Magecraft B, Luminocraft (ficha antiga)."
      },
      {
        "name": "Golden Rule A — Coronel da Santa",
        "description": "Recusou o posto de General por não se achar forte o bastante."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 3,
      "destreza": 4,
      "vigor": 3,
      "carisma": 1,
      "manipulacao": 2,
      "compostura": 4,
      "inteligencia": 3,
      "perspicacia": 3,
      "resolucao": 3
    },
    "proficiencias": {
      "combateCorpoACorpo": 4,
      "armasDeFogo": 1,
      "magiasOfensivas": 3,
      "defesaProf": 3,
      "resistMagicaProf": 2,
      "manipulacaoManaProf": 4,
      "lideranca": 2
    },
    "procs": [
      "golpe_certeiro",
      "golpe_penetrante",
      "reflexo_agil"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Espada",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lâmina de luz (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Forja Luminosa: arma de luz sólida · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Raios cortantes (1MP)",
        "tipo": "magico",
        "acerto": "+2",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Feixe de luz de alta perfuração (efeito narrativo) · gasta 1MP",
        "profKey": "magiasOfensivas"
      }
    ],
    "itens": {
      "principais": [
        "Espada",
        "Escudo"
      ],
      "usaveis": [],
      "armadura": [
        "Traje de combate reforçado"
      ]
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Constructo de Luz",
          "description": "Forja Luminosa, Raios Cortantes, Domínio de Sombras, Ritmo Solar (força e velocidade maiores à luz)."
        },
        {
          "name": "Conflito de fontes",
          "description": "Dossiê: singularidade nível S hereditária. Documento de Suth: nível B. Foi usado o documento de Suth."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 4,
      "max": 4
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Nasceu de parto natural numa família nobre de guerreiras; criada no Pilar da Imperadora, transferiu-se para a Santa por admirar a tia Athena. Quando a família aderiu à rebelião da Parteira, lutou contra ela para proteger o império; o nome da família foi apagado. Mandou a prima Athermis para Maxis, longe da influência de Athena. Recusou o posto de General: Azula assumiu o cargo.",
    "fichaFechada": true,
    "grupo": "suth"
  },
  {
    "id": "suth_athermis",
    "name": "Athermis",
    "epithet": "A Herdeira da Luz · Representante da Santa",
    "race": "Homúnculo (corpo modificado)",
    "faction": "Suth",
    "affiliation": "Pilar da Santa de Suth",
    "height": "—",
    "deity": "—",
    "weapon": "Lança",
    "traits": "Cabelos dourados trançados com fitas vermelhas, olhos azul-claros; casaco azul com insígnias do Pilar da Santa; próteses especiais nos dois braços e nas duas pernas. Inteligente, pragmática, ambiciosa, amorosa e possessiva. Filha de Athena. Gosta: estruturas eficientes, progresso, desafios intelectuais, duelos de alto nível. Não gosta: tradições ultrapassadas, desconfiança injustificada, a sombra do passado.",
    "xp": 0,
    "singularity": {
      "name": "Corpo de Luz",
      "level": "C+ · Divino (Artificial)",
      "description": "Transforma partes do corpo ou o corpo todo em partículas de luz, que viajam a altas velocidades e queimam. Precisa gastar mana para reconectar as partículas, ou pode perder o membro transformado. Pode usar a singularidade nas próteses. Ainda não domina todas as aplicações."
    },
    "racialAbility": {
      "name": "Homúnculo C — corpo modificado (ficha antiga)",
      "description": "Aprimorada por biotecnologia; próteses nos quatro membros."
    },
    "classes": [
      {
        "name": "Guerreira C — usuária de lança (ficha antiga)",
        "description": "Investidas rápidas como relâmpago."
      },
      {
        "name": "Golden Rule B — Representante do Exército da Santa",
        "description": "Criada em Maxis Power; tenta redefinir o que é ser guerreira de Suth."
      }
    ],
    "attributes": {},
    "atributosGerais": {
      "forca": 1,
      "destreza": 4,
      "vigor": 2,
      "carisma": 2,
      "manipulacao": 3,
      "compostura": 2,
      "inteligencia": 2,
      "perspicacia": 3,
      "resolucao": 4
    },
    "proficiencias": {
      "combateCorpoACorpo": 2,
      "armasDeFogo": 1,
      "magiasOfensivas": 1,
      "defesaProf": 4,
      "resistMagicaProf": 3,
      "manipulacaoManaProf": 3,
      "persuasao": 3,
      "politica": 2,
      "financas": 2,
      "tecnologia": 2
    },
    "procs": [
      "reflexo_agil",
      "golpe_certeiro",
      "persistente"
    ],
    "attacks": [
      {
        "nome": "Ataque desarmado",
        "tipo": "marcial",
        "acerto": "+1",
        "dano": "0",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lança",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "",
        "profKey": "combateCorpoACorpo"
      },
      {
        "nome": "Lança de luz (1MP)",
        "tipo": "marcial",
        "acerto": "0",
        "dano": "+1",
        "ferida": "1",
        "efeito": "Partículas de luz queimam o alvo (efeito narrativo) · gasta 1MP",
        "profKey": "combateCorpoACorpo"
      }
    ],
    "itens": {
      "principais": [
        "Lança",
        "Próteses especiais (2 braços, 2 pernas)"
      ],
      "usaveis": [],
      "armadura": []
    },
    "habilidadesFicha": {
      "ativas": [],
      "especial": [
        {
          "name": "Corpo de Luz",
          "description": "Luz parcial ou total; reconectar custa mana; funciona nas próteses."
        },
        {
          "name": "Conflito de fontes",
          "description": "Dossiê: singularidade A, Guerreira A, Golden Rule C+. Documento de Suth: singularidade C+, Guerreira C, Golden Rule B. Foi usado o documento de Suth."
        }
      ],
      "racial": [],
      "passivas": [],
      "extras": []
    },
    "hp": {
      "current": 4,
      "max": 4
    },
    "mp": {
      "current": 3,
      "max": 3
    },
    "sp": {
      "current": 3,
      "max": 3
    },
    "history": "Filha de Athena, nasceu com o nome queimado depois da traição da mãe na rebelião da Parteira. A tia Farron a enviou para Maxis Power, onde aprendeu economia, política, tecnologia e diplomacia, e voltou a Suth com ideias que a maioria das suthences não tem. Ainda carrega a desconfiança por ser filha de Athena e precisa provar seu valor.",
    "fichaFechada": true,
    "grupo": "suth"
  }
];

// Qual arquivo em public/retratos-suth/ é o retrato de cada id (ver pasta
// "Retratos" do pedido) — Galantia não tem imagem ainda, fica sem imageUrl até
// alguém subir uma (checagem "somente se estiver vazio" não se aplica aqui
// porque a ficha nunca teve imageUrl antes: withFichaDefaults parte de "").
const SUTH_RETRATOS = {
  suth_emphes: "suth_emphes.jpg",
  suth_velmira: "suth_velmira.jpg",
  suth_victoria: "suth_victoria.jpg",
  suth_valeria: "suth_valeria.jpg",
  suth_mars: "suth_mars.jpg",
  suth_zero: "suth_zero.jpg",
  suth_kirilia: "suth_kirilia.jpg",
  suth_kyubei: "suth_kyubei.jpg",
  suth_draguna: "suth_draguna.jpg",
  suth_athena: "suth_athena.jpg",
  suth_azula: "suth_azula.jpg",
  suth_farron: "suth_farron.jpg",
  suth_athermis: "suth_athermis.jpg",
};
const SUTH_CHARACTERS = SUTH_CHARACTERS_RAW.map((c) => withFichaDefaults({
  ...c, fichaFechada: true, grupo: "suth",
  imageUrl: SUTH_RETRATOS[c.id] ? assetUrl(`retratos-suth/${SUTH_RETRATOS[c.id]}`) : "",
}));

// Ficha nova do Fate vinda do documento de Suth — NÃO é um personagem novo
// (ela já existe em SEED_CHARACTERS_RAW, no Grupo C): aplicarFichaSuthDoFate
// (suth.js) atualiza o conteúdo preservando id/grupo/imageUrl/xp existentes.
const FICHA_NOVA_FATE = {
  "id": "fate",
  "name": "Fate, A Indomável",
  "epithet": "A Indomável · Próxima Santa de Suth",
  "race": "Homúnculo de Elite (experimento biotecnológico)",
  "faction": "Suth",
  "affiliation": "Pilar da Santa de Suth",
  "height": "1,80m",
  "deity": "—",
  "weapon": "Naginata e lâminas múltiplas",
  "traits": "Idade aparente 25 a 30; cabelos brancos lisos com marcas negras verticais, olhos dourados predatórios; armadura leve preta, dourada e vermelha. Fria, reservada, ameaçadora e solitária; protetora seletiva de quem demonstra valor. Gosta: batalhas desafiadoras, aperfeiçoar-se, testar estratégias. Não gosta: perder, perder tempo, fraqueza, depender dos outros.",
  "xp": 0,
  "singularity": {
    "name": "Deusa da Guerra",
    "level": "EX · Divino",
    "description": "Analisa qualquer técnica ou singularidade artificial voltada ao combate, achando pontos fortes e fracos, e cria técnicas para contra-atacá-las, até contra singularidades divinas ou naturais. Perdeu a capacidade de assimilar e replicar técnicas devido à intoxicação de mana."
  },
  "racialAbility": {
    "name": "Homúnculo B — experimento de Primordial (ficha antiga)",
    "description": "Criada por Kino Kuni a partir da alma capturada de um Primordial; corpo modificado para combate extremo."
  },
  "classes": [
    {
      "name": "Guerreira e Artista Marcial EX — naginata, espada e facas (ficha antiga)",
      "description": "Mestre em lâminas; jamais perdera uma batalha antes da derrota que a feriu."
    },
    {
      "name": "Golden Rule A — Elite do Pilar da Santa",
      "description": "Escolhida pela Santa Encarnada como sucessora; questionada por parte do Pilar ('Santa Fraca')."
    }
  ],
  "attributes": {},
  "atributosGerais": {
    "forca": 2,
    "destreza": 5,
    "vigor": 2,
    "carisma": 2,
    "manipulacao": 1,
    "compostura": 4,
    "inteligencia": 3,
    "perspicacia": 4,
    "resolucao": 5
  },
  "proficiencias": {
    "combateCorpoACorpo": 5,
    "armasDeFogo": 1,
    "magiasOfensivas": 1,
    "defesaProf": 5,
    "resistMagicaProf": 2,
    "manipulacaoManaProf": 5,
    "intimidacao": 4,
    "percepcao": 3
  },
  "procs": [
    "reflexo_agil",
    "fortaleza_viva",
    "golpe_certeiro"
  ],
  "attacks": [
    {
      "nome": "Ataque desarmado",
      "tipo": "marcial",
      "acerto": "+1",
      "dano": "0",
      "ferida": "1",
      "efeito": "",
      "profKey": "combateCorpoACorpo"
    },
    {
      "nome": "Naginata",
      "tipo": "marcial",
      "acerto": "0",
      "dano": "+1",
      "ferida": "1",
      "efeito": "",
      "profKey": "combateCorpoACorpo"
    },
    {
      "nome": "Lâminas múltiplas",
      "tipo": "marcial",
      "acerto": "0",
      "dano": "+1",
      "ferida": "1",
      "efeito": "",
      "profKey": "combateCorpoACorpo"
    }
  ],
  "itens": {
    "principais": [
      "Naginata",
      "Lâminas múltiplas"
    ],
    "usaveis": [
      "Cadeira de rodas (intoxicação de mana)"
    ],
    "armadura": [
      "Armadura leve preta, dourada e vermelha"
    ]
  },
  "habilidadesFicha": {
    "ativas": [],
    "especial": [
      {
        "name": "Deusa da Guerra",
        "description": "Contra-estratégia absoluta: após ver uma técnica uma vez, cria um estilo para neutralizá-la."
      },
      {
        "name": "Intoxicação de mana (irreversível)",
        "description": "Lutar causa dores avassaladoras; hoje usa cadeira de rodas."
      }
    ],
    "racial": [],
    "passivas": [],
    "extras": []
  },
  "hp": {
    "current": 3,
    "max": 3
  },
  "mp": {
    "current": 3,
    "max": 3
  },
  "sp": {
    "current": 3,
    "max": 3
  },
  "history": "Criada em laboratório por Kino Kuni, segunda em comando da antiga Parteira, como réplica da essência de um Primordial; fugiu num banho de sangue e foi acolhida pelo Pilar da Santa. Invicta até o embate contra Kirilia, Emphes Alpha e outros combatentes, que causou a intoxicação de mana irreversível. Começa a perceber o valor da estratégia e da colaboração, mas o instinto solitário resiste. Esta ficha atualiza a que já existia no Grupo C. Não confundir com FATE, a Guardiã (Santa Encarnada), que é outra pessoa.",
  "fichaFechada": true,
  "grupo": "suth"
};

// Grupo Goethia — 10 fichas novas (a Erin Genova, 11ª pessoa do material,
// NÃO entra aqui: ela já existe em SEED_CHARACTERS_RAW, no Grupo C — ver
// nota abaixo). Diferente do Suth, o material de origem (dossiês em prosa,
// sem nenhum número) não trouxe estatísticas prontas — por decisão do Pedro,
// essas 10 fichas entram como RASCUNHO, grau E em tudo (mesmo padrão dos 13
// personagens originais do Grupo C): sem fichaFechada, sem atributosGerais/
// proficiencias/procs/attacks/itens definidos aqui, pra herdar os defaults
// de withFichaDefaults (grau E, sem procs, ataques e armadura padrão) —
// prontas pra alguém preencher os números depois pela própria interface.
const GOETHIA_CHARACTERS_RAW = [
  {
    id: "goethia_giovana", name: "Giovana Brunhild Goetus II", epithet: "Tzar de Goethia · Guardião da Fortaleza dos Extremos",
    race: "Goethiano puro (Dinastia Goetus)", faction: "Goethia",
    affiliation: "Tzar de Goethia · Dinastia Goetus", height: "2,05m",
    deity: "—", weapon: "Rifle sniper personalizado (forjado por Zed)",
    traits: "Magro, mas com presença marcante; sempre em uniforme militar formal cinza-escuro e vermelho-vinho, luvas, capa com pelugem e quepe militar. Cabelos brancos lisos, olhos dourados penetrantes e frios, anel de platina com o brasão de Goethia. Frio, calculista, diplomata estratégico — prefere converter inimigos a enfrentá-los. Despreza a tradição em segredo, mas finge respeitá-la pra não desestabilizar o reino. Gosta: estratégia, xadrez político. Não gosta: incompetência, perder o controle da situação.",
    xp: 0,
    singularity: { name: "O Olho do Tzar", level: "A · Natural", description: "Visão sempre ativa com percepção de 360°; com foco, vê a quilômetros de distância com clareza absoluta. Usando mana, enxerga através de paredes e barreiras físicas. Permite estudar um campo de batalha inteiro sem estar presente." },
    racialAbility: { name: "Goethiano puro — linhagem Goetus", description: "Herdeiro da dinastia que governa Goethia há gerações; tomou o trono do próprio pai por golpe." },
    classes: [
      { name: "Atirador de precisão", description: "Evita combate corpo a corpo; prefere uma sniper personalizada e abater o inimigo de longe, antes que perceba sua presença." },
      { name: "Tzar de Goethia — governante supremo", description: "Comanda o reino com pragmatismo; planeja unir Goethia e Suth por meio de um casamento político com a Imperadora Emphes Alpha." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Tomou o trono de seu pai, Brunhild, através de um golpe de estado, prendendo-o nos calabouços de Goethia (Skuld, que o protegia, foi enganado e forçado a jurar lealdade ao novo Tzar pra salvar a vida de Brunhild). Hoje governa com pragmatismo, odiando em segredo boa parte das tradições goethianas, mas mantendo a fachada de respeito a elas pra não colapsar o reino. Sua jogada política mais ambiciosa é o plano de casamento com Emphes Alpha, Imperadora de Suth, pra unir os dois reinos numa só superpotência — um movimento calculado, sem apego sentimental. Atua secretamente contra outros reinos, quebrando acordos e acolhendo criminosos políticos em troca de informação estratégica. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_krish", name: "Krish Rostnamov", epithet: "Voz da Tempestade · Coordenadora da Irmandade da Tempestade",
    race: "Goethiana (nobre de Lavkhekh)", faction: "Goethia",
    affiliation: "Irmandade da Tempestade · Coordenadora", height: "2,20m",
    deity: "—", weapon: "Dois machados encantados (herdados da mãe e do irmão)",
    traits: "Olhos frios e focados, pele marcada por tatuagens cerimoniais da tempestade (fogo, gelo e eletricidade), cabelos brancos trançados e adornados. Intensa, contraditória, maternal e fria ao mesmo tempo — impulsiva mas astuta. Vê a magia como liberdade, a via que a libertou do destino de casamentos políticos imposto às nobres goethianas. Gosta: liberdade, outras mulheres escolhendo seu próprio caminho. Não gosta: Hetalion (desprezo herdado das invasões a Lavkhekh), generais tradicionalistas que veem mulheres como frágeis.",
    xp: 0,
    singularity: { name: "—", level: "—", description: "Não possui singularidade nata. Seu poder vem do domínio pessoal da magia combinado a dois machados encantados com almas familiares: o da mãe controla chamas vivas, o do irmão manifesta e molda gelo absoluto. Dependente de mana; sem as armas, torna-se vulnerável." },
    racialAbility: { name: "Goethiana", description: "Filha do lorde de Lavkhekh; recusou a vida de casamentos e alianças políticas da nobreza e buscou na magia a única via de poder aberta a mulheres em Goethia." },
    classes: [
      { name: "Maga elemental (fogo e gelo)", description: "Combina os elementos dos dois machados encantados com sua própria versatilidade arcana." },
      { name: "Coordenadora da Irmandade da Tempestade", description: "Organiza, comanda e representa a Irmandade nas decisões estratégicas — a Santa Erin é a líder espiritual, mas é Krish quem administra de fato." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Cresceu entre o luxo e as tradições rígidas da nobreza de Lavkhekh; recusou o destino de casamentos políticos e ingressou na Irmandade da Tempestade como noviça, subindo até se tornar sua voz mais potente. Desconfia profundamente do Tzar Giovana, mas segue sua autoridade por respeito a Erin. É mãe de Victor Elena Rostnamov, de quem viveu afastada — abandono que pesa na relação das duas, ainda que o vínculo de sangue nunca tenha sido negado. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_victor", name: "Victor Elena Rostnamov", epithet: "A Tempestade Viva",
    race: "Goethiana", faction: "Goethia",
    affiliation: "Irmandade da Tempestade · Sacerdotisa de Batalha · Comandante da Tropa Pessoal do Tzar", height: "2,1m",
    deity: "Gigas", weapon: "—",
    traits: "Baixa pros padrões goethianos, mas com presença maior que a estatura. Cabelos platinados longos e soltos, olhos vermelho-carmesim penetrantes, veste-se com roupas formais masculinas elegantes; em campo usa armadura leve roxo-clara com capa de pelos branca. Leveza encantadora, carismática, odeia estagnação. Fascinada (em segredo) pela estética e cultura de Suth. Gosta: ideias sendo questionadas, vento, mudança. Não gosta: hierarquia pela hierarquia, estagnação.",
    xp: 0,
    singularity: { name: "Bênção de Gigas — Domínio dos Ventos Elementais", level: "B · Divino (herdado)", description: "Não cria o vento — encontra, direciona e intensifica correntes existentes, podendo resfriar ou aquecer o clima do campo de batalha. Mais estratégica que destrutiva. Depende de ambiente aberto e de mana; não conjura vento onde não há." },
    racialAbility: { name: "Goethiana", description: "Filha de Krish Rostnamov; cresceu afastada da mãe, criada por uma comunidade em Lavkhekh. Subiu por mérito, não por apadrinhamento." },
    classes: [
      { name: "Sacerdotisa de Batalha da Irmandade da Tempestade", description: "Combina fé, magia dos ventos e combate — respeitada, mas subestimada por sua idade dentro da Irmandade." },
      { name: "Comandante da Tropa Pessoal do Tzar", description: "Lidera uma tropa que responde exclusivamente a Giovana; confidente e instrumento de ação do Tzar, numa relação de pacto, não de subordinação." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Herdou o sangue da tempestade da mãe, Krish Rostnamov, mas não o abrigo familiar — cresceu longe dela, criada por uma comunidade de criadoras em Lavkhekh. Giovana a reconheceu por sua força e lealdade inabalável à ideia de uma nova Goethia, e hoje os dois compartilham segredos, visões e estratégias numa relação de confiança mútua. Deseja o posto da mãe, não por rancor, mas por desejo de superação e renovação. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_skuld", name: "Skuld", epithet: "O Punho Imortal · General Supremo de Goethia",
    race: "Goethiano (Imortal, geração antiga)", faction: "Goethia",
    affiliation: "General Supremo de Goethia (em guerra total) · General de Grande Goethia", height: "2,60m",
    deity: "—", weapon: "Punhos (desarmado, estado berserker)",
    traits: "Titã musculoso, cabelos longos verdes e selvagens, manto preto e branco com braceletes dourados e um colar com uma pedra verde — onde reside a alma de sua esposa falecida. Relaxado, confiante, sempre com um sorriso provocador. Extremamente carismático, caloroso e festeiro; trata soldados como irmãos. Aceitou os ningens de braços abertos, treinando-os como guerreiros de verdade. Gosta: festas, combate, camaradagem. Não gosta: morrer de velhice (seu maior medo — quer uma morte gloriosa em batalha).",
    xp: 0,
    singularity: { name: "Ira da Santa", level: "A · Passiva/Involuntária", description: "A alma de sua esposa falecida, guardada num colar, desperta em combates intensos e se funde a ele, tornando-o sobre-humano: reflexos ao extremo, força triplicada, movimentos imprevisíveis como se guiado pelo destino. Não pode ser ativada por vontade própria — só desperta em momentos de combate intenso — e se perde se o colar for removido ou destruído." },
    racialAbility: { name: "Goethiano Imortal", description: "432 anos; um dos últimos sobreviventes da era em que os goethianos eram imortais, antes da libertação de Sharkan encerrar essa condição." },
    classes: [
      { name: "Guerreiro berserker (combate corpo a corpo)", description: "Luta sempre na linha de frente, ao lado dos soldados, nunca de um gabinete." },
      { name: "General Supremo de Goethia", description: "O general mais popular do exército; não deseja governar, mas poderia dividir as tropas numa rebelião se quisesse — prefere observar até onde Giovana levará Goethia." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Protegeu Brunhild, pai de Giovana, durante o golpe de estado, mas foi enganado pelo novo Tzar, que capturou Brunhild sem precisar derrotá-lo em combate — pra salvar a vida do antigo Tzar, Skuld foi forçado a jurar lealdade a Giovana. Hoje vê o jovem Tzar como um pirralho arrogante, mas reconhece (sem conseguir entender completamente) sua visão e inteligência estratégica. Não é leal a Giovana, mas tem lealdade absoluta à Santa e forte senso de dever com o reino. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_zed", name: "Zed", epithet: "O Espírito do Fogo · Guardião de Goethia",
    race: "Guardião (raça primordial)", faction: "Goethia",
    affiliation: "Irmandade da Forja · Espírito da Forja (cargo simbólico mais alto)", height: "1,80m",
    deity: "—", weapon: "—",
    traits: "Forma de homem alto e musculoso, coberto por uma armadura negra que parece estar derretendo lentamente — só a boca, sempre num sorriso largo e inquietante, fica visível. Carrega sempre um relógio de bolso ornamentado pra cronometrar jogos e apostas. Energético, sorridente, bem-humorado, viciado em jogos e apostas; não acredita em moralidade universal, só em contratos e regras. Gosta: jogos, apostas, desafios interessantes. Não gosta: tédio (sua única inimiga de verdade).",
    xp: 0,
    singularity: { name: "Agitação Molecular", level: "EX · Guardião", description: "Agita moléculas à vontade, gerando calor, combustão ou derretimento absoluto — compreende a base vibracional da matéria. Forja com o toque, incendeia com o olhar, funde mundos com um sopro. Por ser Guardião, seu poder se conecta diretamente à mana do mundo (quase ilimitado), mas está preso a contratos antigos e à própria compulsão por criar jogos onde pode perder." },
    racialAbility: { name: "Guardião — raça primordial", description: "Raça secreta criada na origem do mundo como contrapeso ao poder dos deuses. Entregue a Goethia por Lord Omem como parte de um pacto de equilíbrio entre as nações — cada reino recebeu um Guardião, exceto Amaranth, que recebeu dois." },
    classes: [
      { name: "Ferreiro primordial", description: "Forjador original da Irmandade da Forja, de onde vem seu título simbólico — anterior à própria instituição." },
      { name: "Guardião de Goethia", description: "Obedece ao Tzar não por respeito, mas por contrato; vê todos os líderes de Goethia como 'jogadores temporários' num jogo maior." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Ligado ao trono goethiano por contrato primordial desde que foi entregue ao reino por Lord Omem. Instrui Paulão Ivanovich na arte da forja, considerando-o um jogo que vale a pena acompanhar, e reforjou a armadura e a arma de Suzane Bruth, oferecendo paz às almas ali contidas — que optaram por continuar ao lado de Suzane. Não se impressiona com o próprio poder; usa-o como ferramenta pra brincar com as regras do mundo, contanto que o jogo permaneça interessante. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_hildr", name: "Hildr", epithet: "O Guardião da Fronteira · General de Lavkhekh",
    race: "Goethiano (primeira geração de generais)", faction: "Goethia",
    affiliation: "General de Lavkhekh", height: "2,35m",
    deity: "—", weapon: "Espada com alma de um antigo amigo de combate + escudo com a alma da filha",
    traits: "Alto, robusto, marcado por cicatrizes; cabelos loiros curtos e bagunçados, grisalhos nas laterais. Rosto de feições duras, sobrancelhas grossas, olhos azuis intensos. Sarcástico e direto, não gosta de rodeios; respeita força e inteligência, despreza fraqueza e indecisão. Cansado, mas determinado a lutar enquanto for necessário. Gosta: veteranos competentes, silêncio. Não gosta: rodeios, ser tratado como monumento vivo.",
    xp: 0,
    singularity: { name: "—", level: "—", description: "Não possui Singularidade, mas compensa com um controle absoluto de alma, mana e corpo — talvez o melhor combatente puro de todos os reinos, capaz de enfrentar até as Singularidades mais poderosas com técnica e estratégia pura." },
    racialAbility: { name: "Goethiano", description: "Um dos primeiros grandes generais do reino, com 346 anos de idade; viveu guerras e viu o exército e a cultura goethiana evoluírem." },
    classes: [
      { name: "Veterano de combate corpo a corpo", description: "Cada golpe calculado pra ser decisivo; evita desperdício de recursos humanos em batalha." },
      { name: "General de Lavkhekh (ex-General Supremo)", description: "Aposentou-se do cargo mais alto pra formar novas gerações, mas retornou à ativa após a traição do antigo general de Lavkhekh." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Parte da primeira geração de generais de Goethia, foi essencial pra manter o reino unido por mais de um século. Aposentou-se do posto de General Supremo pra se tornar tutor de novas gerações, suavizando seu temperamento, mas retomou um cargo militar recentemente, após a traição do antigo general de Lavkhekh — e se interessou pela liderança de Giovana, a quem reconhece como um jovem astuto, apesar de vê-lo como um revolucionário perigoso. Carrega a alma de um antigo amigo de combate na espada e a alma de sua própria filha no escudo. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_mustafar", name: "Mustafar", epithet: "O Guardião dos Exilados · General de Krakovsk",
    race: "Ningen Raposa", faction: "Goethia",
    affiliation: "General de Krakovsk · Protetor dos Exilados", height: "—",
    deity: "União", weapon: "Garras / espada cerimonial",
    traits: "Alto, robusto e imponente; pelagem predominantemente cinza e branca. Olhos perspicazes, sempre analisando a situação com calma. Veste kimono preto e branco de corte militar com detalhes dourados. Racional e prático, com forte senso de justiça; não busca conflito desnecessário, mas nunca recua de uma luta necessária. Vê os ningens como parte essencial do futuro de Goethia. Gosta: justiça, integração. Não gosta: preconceito contra ningens, conflito desnecessário.",
    xp: 0,
    singularity: { name: "Pele Adaptável", level: "B · Divino", description: "Pode alterar a propriedade de sua pelagem, tornando-a extremamente fria, extremamente quente ou rígida como aço — uma bênção do deus União, que o vê como um abridor de caminhos e um símbolo de que será preciso flexibilidade pra integrar os ningens em Goethia." },
    racialAbility: { name: "Ningen Raposa", description: "Raça frequentemente menosprezada nos outros reinos; chegou como refugiado de Novolar. Lutou na guerra de cerca de 5 anos atrás entre Goethia e Suth, destacando-se e entrando pro exército goethiano." },
    classes: [
      { name: "Guerreiro de guerrilha", description: "Luta de forma fluida e adaptativa, misturando velocidade e precisão; foca em emboscadas e uso do terreno." },
      { name: "General de Krakovsk", description: "Ascendeu por mérito e lealdade, não por tradição; governa com equilíbrio entre disciplina e empatia, tratando soldados como irmãos." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Veio como refugiado de Novolar e se destacou na guerra entre Goethia e Suth de cerca de 5 anos atrás; em 3 anos se tornou general, pela liderança que exerceu sobre outros ningens e pelo respeito que conquistou dos goethianos. Sua competência convenceu o pai de Giovana a nomeá-lo General de Krakovsk; hoje tem ótima relação com o próprio Giovana. É o maior defensor dos ningens dentro do exército goethiano, lutando por oportunidades iguais, mas também exigindo que eles se provem. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_suzane", name: "Suzane Bruth", epithet: "O Ferreiro Silencioso · General de Libish",
    race: "Goethiano", faction: "Goethia",
    affiliation: "General de Libish · Supervisor da Irmandade da Forja", height: "2,15m",
    deity: "—", weapon: "Porrete de aço (alma da filha) + escudo-espírito (alma da esposa)",
    traits: "Corpo largo e denso, movimentos contidos; cabelos e barba ruivo-escuros, longos e desgrenhados. Rosto marcado por tatuagens cerimoniais ligadas à alma da esposa e da filha falecidas. Silencioso e atento, carrega mais do que deixa transparecer. Antes extremamente tradicionalista, hoje adaptável e prático. Gosta: honrar a memória da família, forja. Não gosta: ostentação, ser lembrado por ter falhado em proteger Libish.",
    xp: 0,
    singularity: { name: "—", level: "—", description: "Não possui singularidade natural — todo o poder vem da simbiose com armadura e arma encantadas pelas almas da esposa e da filha falecidas. A armadura gera escudos de mana autônomos e tem 'mente' própria; a arma pode se duplicar, permitindo lutar com quatro bastões simultâneos através de braços astrais." },
    racialAbility: { name: "Goethiano", description: "Filho de uma boa família, cresceu em meio às forjas de Libish; foi mão direita do antigo lorde da cidade." },
    classes: [
      { name: "Guerreiro de porrete (armas de alma)", description: "Mestre em combate corpo a corpo com um porrete de aço; gera braços astrais e duplica a própria arma em combate." },
      { name: "General de Libish e Supervisor da Irmandade da Forja", description: "Supervisiona a qualidade das armas fornecidas às tropas, aprimorando pessoalmente os equipamentos de outros generais." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Foi mão direita do antigo lorde de Libish e, mesmo após a morte dele numa invasão de Hetalion e Amaranth, conquistou o respeito da população — até ser derrotado pela guerreira lendária Maria, perdendo o título, que recuperou depois através de trabalho duro. A derrota o mudou: de extremamente tradicionalista pra um líder adaptável e prático, hoje apoiado por Giovana, a quem se sente em dívida por ter restaurado seu cargo. Zed reforjou sua armadura e sua arma, oferecendo paz às almas da esposa e da filha ali contidas — que optaram por permanecer ao lado dele. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_paulao", name: "Paulão Ivanovich Dragunov", epithet: "O Coração de Ferro · Alto-Artificer da Irmandade da Forja",
    race: "Goethiano", faction: "Goethia",
    affiliation: "Comandante Especial do Exército do Tzar · Irmandade da Forja · Discípulo de Zed", height: "—",
    deity: "Deus da Alma", weapon: "Armadura viva (voo, garras, cauda, fogo)",
    traits: "Alto e musculoso, ombros largos, postura imponente; cabelos longos loiros bem cuidados, barba loira aparada, olhos azuis intensos com brilho de provocação. Rosto delicado com maquiagem sutil contrastando com o corpo robusto. Acolhedor e festivo fora de combate, brutal dentro dele; odeia política, mas respeita profundamente Giovana. Abertamente homossexual num reino tradicionalista — figura polêmica e símbolo de mudança. Gosta: criar livremente, ser quem é com orgulho. Não gosta: esconder quem é, política.",
    xp: 0,
    singularity: { name: "Forja da Alma", level: "A · Divino (Deus da Alma)", description: "Capacidade de criar almas artificiais pra armas e equipamentos — cada arma ganha uma 'vontade' única, aumentando a sinergia com o portador. Sua própria armadura tem alma própria: voo, garras metálicas, cauda como extensão de ataque, cuspir fogo e aura de intimidação contra dragões e criaturas mágicas. Sem a armadura, seu combate é significativamente menos eficaz." },
    racialAbility: { name: "Goethiano", description: "Filho de um ferreiro da Irmandade da Forja; reconhecido desde jovem por um talento anormal pra forja e criação de armamentos." },
    classes: [
      { name: "Artífice de almas (combate com armadura viva)", description: "Luta vestindo sua própria criação: uma armadura com alma própria, capaz de voo, garras, cauda e fogo." },
      { name: "Alto-Artificer da Irmandade da Forja", description: "Discípulo e sucessor natural de Zed; recentemente indicado para se tornar Cavaleiro de Omem." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Amigo de infância de Giovana, a quem deve sua ascensão — foi o Tzar quem lhe abriu as portas após sofrer forte rejeição social por ser abertamente homossexual desde criança. Tornou-se discípulo de Zed e rapidamente se destacou como seu sucessor natural. Mantém rivalidade acirrada (mas com respeito técnico mútuo) com Suzane Bruth. Idolatrado por grupos progressistas e criticado por conservadores, sua popularidade cresce entre os jovens da Irmandade da Forja. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
  {
    id: "goethia_mistake", name: "Mistake", epithet: "O Erro Leal · Comandante das Forças Especiais do Tzar",
    race: "Meio-orc goethiano", faction: "Goethia",
    affiliation: "Comandante das Forças Especiais do Tzar", height: "—",
    deity: "—", weapon: "Armamento variado (armas de fogo, facas, explosivos)",
    traits: "Alto, pele verde muito clara (quase branca), dentes proeminentes, olhos cansados e profundos, cabelos longos lisos escuros. Uniforme militar leve à prova de balas, luvas negras constantes. Presença fria, metódica, controlada — impessoal e quase misericordiosa ao mesmo tempo. Calado, metódico, extremamente prático e profissional; capaz de atos extremos sem hesitação, mas nunca sem necessidade. Gosta: cumprir a missão. Não gosta: ser inútil.",
    xp: 0,
    singularity: { name: "Sangue Corrompido (Meio-Orc)", level: "B · Natural (herança divina corrompida)", description: "Resultado do sangue corrompido de uma deusa consumido pela mãe durante a gestação — não se tornou orc completo, nem permaneceu humano. Dá força e resistência física muito acima do normal, regeneração acelerada, imunidade a venenos e toxinas e estamina quase inesgotável." },
    racialAbility: { name: "Meio-orc goethiano", description: "Nascido de uma goethiana que consumiu sangue de uma deusa corrompida; rejeitado pela mãe, criado pelo pai apenas por dever legal, sem amor — nomeado 'Mistake' em registro." },
    classes: [
      { name: "Especialista em CQC e infiltração", description: "Combate corpo a corpo de curta distância, infiltração, execução rápida, resgate, assassinato e extração." },
      { name: "Comandante das Forças Especiais do Tzar", description: "Subordinado apenas a Giovana; opera fora da cadeia de comando tradicional, temido e respeitado pelos generais." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Dedicou-se desde jovem a servir Goethia, o único lugar que, mesmo friamente, lhe ofereceu estrutura e sobrevivência depois de ser rejeitado pela própria mãe. Giovana o descobriu e o acolheu como soldado fiel — hoje tem lealdade total ao Tzar, vendo-o como sua razão de existir. Visto pelo povo goethiano como um espectro: crianças contam histórias sobre ele, adultos evitam dizer seu nome. Sua filosofia pessoal resume quem ele é: 'Um erro pode ser corrigido se for útil o suficiente.' [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "goethia",
  },
];

const GOETHIA_CHARACTERS = GOETHIA_CHARACTERS_RAW.map((c) => withFichaDefaults(c));

// Grupo Hetalion — 6 fichas em rascunho (grau E em tudo, mesma convenção do
// Grupo Goethia), vindas de dossiês em prosa pura, sem estatísticas de
// combate. Os quatro Generais das Federações + dois subcomandantes
// (Executor-Chefe da Azul, Comandante das Forças Especiais da Negra).
// Hetalion Prime e Seguintes (a cargo/sucessora) não têm dossiê — entram só
// como nomeLivre na aba Pessoas do reino, sem ficha.
const HETALION_CHARACTERS_RAW = [
  {
    id: "hetalion_crikon", name: "Crikon", epithet: "A Lâmina Invisível · Executor-Chefe da Federação Azul",
    race: "Hetaliano (nascido em Katalão)", faction: "Hetalion",
    affiliation: "Federação Azul · Executor-Chefe das Forças Policiais", height: "—",
    deity: "—", weapon: "Espada",
    traits: "32 anos (aparenta menos, graças a magia de preservação). Olhos azul-acinzentados, imóveis e clínicos; uniforme azul-escuro cerimonial sem adornos, cada botão alinhado como um ritual pessoal de autocontrole. Frio, lógico e implacável — raramente mostra emoção real. Determinação inabalável, autocontrole absoluto, foco total em resultados. Totalmente inflexível, incapaz de se conectar genuinamente com qualquer pessoa, ignora o sofrimento alheio justificando tudo como 'parte do equilíbrio necessário'.",
    xp: 0,
    singularity: { name: "Corte Fantasma", level: "—", description: "Torna partes do corpo ou da arma intangíveis em relação a objetos e pessoas específicos: a lâmina atravessa blindagens, armaduras e escudos, atingindo só o alvo desejado, e ele pode atravessar paredes e obstáculos sólidos ao perseguir fugitivos. Precisa de concentração total pra manter a intangibilidade; usar o poder por períodos longos desgasta sua energia vital." },
    racialAbility: { name: "Filho sem pátria", description: "Nascido em Katalão, filho de uma nobre hetaliense exilada e de um aristocrata katalanês; repatriado ainda criança após a execução da mãe por traição." },
    classes: [
      { name: "Executor-Chefe das Forças Policiais da Federação Azul", description: "Autoridade máxima operacional em investigações, repressão e execução de sentenças; subiu de investigador a Executor-Chefe em tempo recorde por competência absoluta e resultados inquestionáveis." },
      { name: "Agente infiltrado de Seguintes", description: "Finge lealdade absoluta a Hetalion Prime; na realidade é um dos principais agentes de Seguintes, trabalhando por dentro pra livrar Hetalion da influência de Amaranth." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Subiu ao topo da Federação Azul por competência absoluta. Na Guerra Civil, 5 anos atrás, ganhou notoriedade como o caçador infalível de rebeldes, responsável pelo 'extermínio' de várias células insurgentes — o que ninguém sabe é que seus maiores feitos foram, na verdade, operações cuidadosamente conduzidas para permitir que os principais líderes rebeldes escapassem em segredo. Prega a justiça absoluta como se fosse uma força da natureza, mas essa crença é uma máscara: uma penitência autoimposta pela execução da própria mãe. Despreza Hetalion Prime e Amaranth em silêncio. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  {
    id: "hetalion_emeaver", name: "Emeaver Valcron", epithet: "Estrela Negra Ascendente · Comandante das Forças Especiais",
    race: "Hetaliana (linhagem tradicional da Federação Negra)", faction: "Hetalion",
    affiliation: "Federação Negra · Comandante das Forças Especiais", height: "—",
    deity: "—", weapon: "Combate marcial — o próprio corpo como arma",
    traits: "25 anos aparentes. Extremamente pragmática, direta, presa aos protocolos sociais de Hetalion; tem dificuldade em interpretar nuances emocionais, o que a faz parecer fria e arrogante. Falta de empatia e expressividade; dificuldade com relações políticas e emocionais. É respeitada, mas vista como distante ou inalcançável — só os subordinados mais próximos entendem sua forma de demonstrar cuidado. Apelido não oficial entre os soldados: 'A que nunca erra'.",
    xp: 0,
    singularity: { name: "Corpo Ideal", level: "—", description: "Nasceu com um corpo fisicamente perfeito — força, agilidade, destreza, raciocínio e imunidade avançadas. Desde jovem entendeu que isso não bastava, e aprimorou técnicas marciais e táticas pra maximizar esse dom. Estilo de combate rápido, preciso, sem desperdício de movimento, treinado pra infiltração e execução com máxima eficiência." },
    racialAbility: { name: "Programa secreto da Negra", description: "Recrutada ainda criança por um programa secreto da Federação Negra; moldada com disciplina absoluta, seus méritos e desempenho tático a elevaram rapidamente — vista internamente como 'senhorita perfeitinha', imponente e aparentemente sem falhas." },
    classes: [
      { name: "Comandante das Forças Especiais da Federação Negra", description: "Lidera missões de infiltração e execução de máxima eficiência." },
      { name: "Analista política neutra", description: "Avalia federações e reinos externos com pragmatismo frio, sem envolvimento emocional ou preconceito — tenta manter neutralidade política, mas nutre admiração secreta por Hetalion Seguinte." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Vê seu corpo como um dom e sente que deve usá-lo para propósitos maiores. Leal declaradamente à Federação Negra, mantém amizade distante e respeito mútuo com Crikon (Azul), relação funcional e de respeito como superior com Jingen (seu comandante direto na Negra), e uma amizade inesperada — construída em respeito tático — com Kiryu, de Maxis Power. Nutre admiração interna e um conflito emocional em relação a Hetalion Seguinte. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  {
    id: "hetalion_asana", name: "Asana Desroar", epithet: "A Heroína de Hetalion · General da Federação Vermelha",
    race: "Hetaliana (origem estrangeira desconhecida)", faction: "Hetalion",
    affiliation: "Federação Vermelha · Comandante das Forças de Justiça Histórica e Tribunais Militares", height: "—",
    deity: "—", weapon: "Lança modular eletrificada (fragmentável em chicote laminado)",
    traits: "40 anos (aparência de vinte e poucos, graças a magia de preservação contínua). Olhos vermelhos vibrantes, cabelos longos roxo-escuros com reflexos magenta; postura sempre de avanço, ataque e liderança pessoal. Impetuosa, apaixonada e emocionalmente intensa. Inspiradora no campo de batalha, carismática com as tropas, incansável quando o tema é proteger civis ou soldados sob seu comando. Imprudente, orgulhosa, extremamente impaciente com burocracia e longas discussões políticas.",
    xp: 0,
    singularity: { name: "Lança da Tempestade", level: "—", description: "Manipula eletricidade e corrente elétrica com maestria através de sua lança modular, que se fragmenta em um chicote laminado e eletrificado capaz de atacar à distância com extrema violência. Mistura combate de médio e curto alcance, com foco em mobilidade e ataques de área; famosa por criar zonas de negação de terreno, espalhando eletricidade em campo aberto." },
    racialAbility: { name: "Ascensão por mérito puro", description: "Estrangeira de origem desconhecida, sem registros oficiais de sua terra natal; ascendeu inteiramente por mérito militar e fidelidade ao Código do Exército Vermelho." },
    classes: [
      { name: "General da Federação Vermelha de Hetalion", description: "Comanda as Forças de Justiça Histórica e os Tribunais Militares; quase uma lenda viva dentro da Vermelha, capaz de liderar batalhões inteiros com um grito de comando." },
      { name: "Veterana de guerra", description: "Destacou-se há 20 anos na guerra contra Goethia e na operação antiterrorista que salvou Amaranth de um ataque devastador, trabalhando ao lado de agentes como Jingen." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Chegou ao cargo de General da Vermelha pelo suor, sangue e mérito puro, liderando dezenas de campanhas militares à frente das próprias tropas. Na Guerra Civil, 5 anos atrás, lutou ao lado da Prime — não por lealdade pessoal, mas por ver na defesa do governo a única forma de proteger a estrutura militar da Vermelha e a honra de Hetalion. Não é leal nem à Prime nem à Seguintes: é leal exclusivamente ao Código da Vermelha e à ideia de ser o escudo e a espada do povo de Hetalion. Vista como 'a Heroína de Hetalion' pelo povo. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  {
    id: "hetalion_jingen", name: "Jingen Baladar", epithet: "O Veneno Adormecido · General da Federação Negra",
    race: "Hetaliano (nascido em Tauros, cidade militar da Negra)", faction: "Hetalion",
    affiliation: "Federação Negra · Líder das Forças de Defesa Nacional", height: "1,65m",
    deity: "—", weapon: "Armas discretas e de rápido saque (facas, punhais, espada curta)",
    traits: "38 anos (aparência jovem por uso contínuo de mana). Pele extremamente pálida, quase alva, rosto arredondado de traços delicados quase infantis; olhos vermelho-sangue intensos, cabelos louro-claros bagunçados. Sorriso debochado e comportamento teatral escondem um homem letal, imprevisível e profundamente danificado por anos de espionagem e infiltração. Extremamente adaptável, inteligente em campo, capaz de improvisar sob pressão como poucos. Impulsivo, incapaz de manter uma personalidade estável, desrespeita hierarquias administrativas, tendência autodestrutiva.",
    xp: 0,
    singularity: { name: "Névoa de Veneno e Gelo", level: "—", description: "Singularidade híbrida: gera, manipula e espalha névoas geladas carregadas de veneno e miasma. Envenena ambientes fechados, cria armadilhas geladas e imobiliza alvos com névoas densas — arma de contenção e de assassinato silencioso ao mesmo tempo." },
    racialAbility: { name: "Agente duplo de carreira", description: "Durante duas décadas atuou como espião, sabotador e agente duplo, infiltrando-se em grupos terroristas, milícias rebeldes e células dissidentes dentro da própria Hetalion." },
    classes: [
      { name: "General da Federação Negra de Hetalion", description: "Líder das Forças de Defesa Nacional; respeitado por resultados, malquisto pela administração — uma lenda e um problema dentro da própria Negra." },
      { name: "Infiltrado e agente duplo", description: "Foi o principal agente infiltrado na maior célula terrorista da história de Hetalion (20 anos atrás) e, na Guerra Civil, fingiu apoiar os rebeldes para depois traí-los na hora decisiva, garantindo a vitória de Prime." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Construiu sua reputação como o agente mais eficiente e perigoso da história recente da Federação Negra. Sua 'lealdade' na Guerra Civil lhe rendeu promoção direta a General, mas ele nunca escondeu que a escolha foi por oportunismo e autopreservação, não por lealdade a Prime — a quem respeita a posição, mas considera submissa demais à influência de Amaranth. Está alinhado com Seguintes, em quem enxerga a chance de mudar o rumo de Hetalion. Acredita que 'os fins sempre justificam os meios'. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  {
    id: "hetalion_shoebil", name: "Shoebil Valadar", epithet: "A Engrenagem Impecável · General da Federação Azul",
    race: "Hetaliana (nascida em Cancer, coração administrativo da Azul)", faction: "Hetalion",
    affiliation: "Federação Azul · General", height: "1,85m",
    deity: "—", weapon: "Espada longa funcional (raramente usada)",
    traits: "49 anos (aparência mais jovem por magia estabilizadora). Cabelos longos dourado-platinados sempre alinhados, olhos lilás-claro com brilho cortante e sempre atentos a detalhes técnicos; uniforme azul-escuro com bordas douradas, luvas brancas, capa com insígnia da justiça. Fria, metódica, obcecada por procedimentos, rigidez quase caricatural com regras e formulários. Um pouco incompetente fora do papel administrativo, desatenta a nuances políticas e estratégias militares; inflexibilidade que a torna lenta em crises que exigem improviso.",
    xp: 0,
    singularity: { name: "Dissolução Progressiva", level: "—", description: "Derrete lentamente o que toca, podendo afetar materiais orgânicos e inorgânicos. Útil para interrogatórios, contenção de prisioneiros ou destruição controlada de barreiras — mas pouco útil em combate direto contra inimigos de nível general." },
    racialAbility: { name: "Carreira burocrática exemplar", description: "Não é guerreira nem estrategista militar brilhante; subiu ao cargo de General por uma carreira exemplar como burocrata e lealdade inabalável à Hetalion Prime." },
    classes: [
      { name: "General da Federação Azul de Hetalion", description: "Faz a máquina estatal Azul funcionar sem travar; indicada por Prime após a Guerra Civil como parte de uma estratégia para cercar o governo de figuras de confiança." },
      { name: "Coordenadora logística", description: "Na Guerra Civil, coordenou a logística, a mobilização das tropas legais e a comunicação entre departamentos na defesa de Cancer, contra a rebelião promovida pelo antigo General Azul." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "O epítome da burocracia viva: 'a lei é um procedimento, execute-o e siga para o próximo'. Leal de forma absoluta à Hetalion Prime, evita pensar no assunto de Seguintes. Boa relação com a Vermelha (trabalham juntas em prisões de base histórica), relação tensa com a Negra (por operações na linha da ilegalidade), indiferente com a Branca a menos que envolva burocracia. Vinte anos atrás, auxiliou heróis de Amaranth a derrotar uma célula terrorista em Cancer, fortalecendo os laços diplomáticos entre Hetalion e Amaranth. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  {
    id: "hetalion_hoshon", name: "Hoshon Val Genkai", epithet: "O Sumo Mediador · General da Federação Branca",
    race: "Hetaliano (natural de um distrito monástico da Federação Branca)", faction: "Hetalion",
    affiliation: "Federação Branca · Sumo Mediador dos Rituais Nacionais de Hetalion", height: "—",
    deity: "Os 9 deuses universais do continente", weapon: "Leque preto com detalhes dourados (símbolo de autoridade e catalisador mágico)",
    traits: "61 anos (aparência de cerca de 30, graças a rituais de preservação da Branca). Cabelos longos prateados, pele alva, olhos prateado-esverdeados; manto cerimonial branco com ornamentos dourados e azuis. Voz suave que carrega o peso de uma sentença divina ou de uma armadilha política cuidadosamente tecida. Manipulador, teatral e politicamente venenoso — cada gesto parece ensaiado, cada sorriso carrega uma segunda intenção. Extremamente inteligente, persuasivo, mestre em leitura emocional e manipulação de massas. Arrogância espiritual extrema, trata vidas humanas como peças de um grande jogo filosófico, incapaz de criar laços genuínos de afeto.",
    xp: 0,
    singularity: { name: "Véu da Verdade", level: "—", description: "Enxerga o fluxo emocional e espiritual de todos ao redor: detecta emoções ocultas, dúvidas, mentiras e intenções homicidas mesmo quando camufladas por treinamento mental, e pode manipular o estado emocional coletivo de uma multidão, induzindo pânico, fé, arrependimento ou coragem. Pessoas extremamente disciplinadas, com autocontrole excepcional (como veteranos da Negra ou alguns guerreiros de Goethia), podem resistir." },
    racialAbility: { name: "Arquiteto dos ritos de Hetalion", description: "Subiu pelas fileiras da Federação Branca não por feitos de combate, mas por habilidade inigualável em manipulação social, jogos de influência e domínio cultural." },
    classes: [
      { name: "General da Federação Branca — Sumo Mediador", description: "Conduziu os rituais fúnebres de dezenas de figuras importantes de Hetalion, consolidando-se como figura central nas cerimônias de transição de poder." },
      { name: "Arquiteto político", description: "Foi o arquiteto dos Tratados de Paz Internos pós-Guerra Civil, e dizem ter sido o mentor por trás das atuais leis que limitam o poder espiritual da própria Federação Branca — usando o paradoxo para fortalecer a própria influência." },
    ],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Para Hoshon, Hetalion é uma entidade espiritual viva, e ele se vê como o guardião moral e cultural desse espírito nacional. Trata Prime com respeito teatral, mas age nos bastidores para garantir que a Branca nunca perca relevância política. Observa Seguintes com interesse e desconfiança — vê nela um símbolo de mudança que pode ser moldado se for bem administrado. Respeita a Deusa Karphel, mas considera Amaranth um tabuleiro perigoso. [Ficha rascunho — estatísticas de combate ainda não definidas, ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  // Valefor e Yurity vieram num dossiê separado (07/10), já com graus e procs
  // propostos (conferidos contra as fórmulas do engine.js — bate certinho).
  // Os dois são do "Grupo A" (torneio da Academia de Omem, liderado por
  // Hetalion Seguintes) — por decisão do Pedro, entram dentro do Grupo
  // Hetalion mesmo, com "Grupo A" registrado como texto na affiliation.
  {
    id: "hetalion_valefor", name: "Valefor", epithet: "Mago do Tempo · Sacerdote de Kronos · Partido Branco",
    race: "Humano", faction: "Hetalion",
    affiliation: "Grupo A — torneio da Academia de Omem, liderado por Hetalion Seguintes · Partido/Federação Branca · Sacerdote de Kronos e mago da Associação de Magia", height: "1,67m",
    deity: "Kronos, o Deus do Trono das Cordas (Tempo, Destino, História)", weapon: "Nenhuma — luta só com magia (o cachimbo é estilo)",
    traits: "25 anos aparentes, 1,67m, corpo baixo e esguio, postura relaxada de quem não tem pressa nenhuma. Cabelo preto ondulado e volumoso preso num rabo alto com fita vermelha, com um tufo de penas laranja-rosado; mechas soltas pelo rosto. Olhos âmbar com brilho de ironia, pele morena, barba rala só no queixo e maxilar, meio sorriso de quem sabe uma piada que você ainda não entendeu. Luvas pretas com punho vermelho; segura sempre um cachimbo longo (kiseru) de metal como quem segura uma batuta. Amargo, ríspido e sarcástico — era racista e extremamente tradicional, seguindo cegamente o que a família mandava; hoje tenta se afastar disso, ainda carregando os preconceitos antigos e confrontando-os aos poucos (trabalho em andamento, não conversão). Pensa por si pela primeira vez. Leal e dedicado a Seguintes, dá suporte ao grupo sem alarde. Gosta (sugestão do dossiê): o cachimbo, a calma, ordem e ritual, Seguintes, momentos de silêncio, ser levado a sério. Não gosta (sugestão): pressa, ser tratado como peça da família, ser comparado a Hoshon, conversa fiada, os próprios preconceitos antigos quando se lembra deles.",
    xp: 0,
    singularity: { name: "Hora Suspensa", level: "—", description: "Para o tempo por cerca de 1 minuto e se move livremente nele — só ele se move, o resto fica parado. Com o 'poder de alma', move outras coisas e carrega pessoas, mas não interfere a fundo: não fere ninguém nesse estado. Serve pra reposicionar, resgatar, fugir e preparar o terreno, não pra causar dano diretamente. Custa muita mana e exige muito dele, porque precisa romper a resistência do ar. Nível e regras de mesa (duração em turnos, custo exato) ainda não definidos — ver notas do mestre." },
    racialAbility: { name: "Família tradicional de Kronos", description: "Cresceu numa família que segue Kronos há gerações, cumprindo o que se esperava dele — virou sacerdote do deus e mago da Associação de Magia por obrigação, não por escolha." },
    classes: [
      { name: "Sacerdote de Kronos", description: "Ritos e conhecimento sacerdotal de Kronos, como Chaeskele Boda, de Katalão." },
      { name: "Mago da Associação de Magia", description: "Magias de combate e utilidade de um mago habilidoso; estilo de suporte à distância, sem entrar em combate corpo a corpo." },
    ],
    atributosGerais: { forca: 1, destreza: 3, vigor: 2, carisma: 3, manipulacao: 4, compostura: 4, inteligencia: 5, perspicacia: 4, resolucao: 4 },
    proficiencias: { armasDeFogo: 1, combateCorpoACorpo: 1, magiasOfensivas: 5, defesaProf: 2, resistMagicaProf: 4, manipulacaoManaProf: 5 },
    procs: ["reflexo_agil", "surto_arcano", "escudo_de_mana"],
    hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "A família de Valefor segue Kronos há gerações; ele cresceu cumprindo o que se esperava dele, virando sacerdote de Kronos e mago da Associação de Magia porque era o esperado, não por escolha. Para ele, a Prime e a tradição eram tudo — foi zeloso e fiel, cegamente, por boa parte do tempo, e via Hoshon como seu superior e como tudo o que precisava ser. Foi ao conhecer Hetalion Seguintes que passou a pensar fora do molde que lhe deram; hoje se dedica a ela e procura decidir o próprio destino. Recentemente soube do plano secreto de Yurity e Crikon (ampliar a influência de Seguintes para derrubar o governo atual de Hetalion). Não sabe o que pensar, mas está disposto a ver aonde vai e quer decidir por conta própria. [Estatísticas estimadas a partir do dossiê enviado pelo mestre — conferidas contra as fórmulas do engine.js, mas o nível da singularidade, o 'poder de alma' e as magias de combate específicas ainda não foram definidos; ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
  {
    id: "hetalion_yurity", name: "Yurity", epithet: "Comandante do Exército Vermelho · Partido Vermelho",
    race: "Humana", faction: "Hetalion",
    affiliation: "Grupo A — torneio da Academia de Omem, liderado por Hetalion Seguintes · Partido/Federação Vermelha · Comandante do Exército Vermelho", height: "1,78m",
    deity: "Gigas e Thalia", weapon: "Escopeta ligada à singularidade (rajadas de fogo); sabre no combate próximo",
    traits: "25 anos aparentes, 1,78m, alta e esguia, postura reta de oficial, corpo magro e treinado sem exagero de músculo. Cabelo longo, liso, vermelho escuro (carmesim profundo), franja reta e pesada que esconde parte de um olho. Olhos vermelhos intensos, pele pálida com sombras frias no rosto, lábios finos num meio sorriso de quem já calculou o resultado. Luvas pretas sempre; leva a mão enluvada perto da boca ou do queixo quando pensa ou ameaça. Mistura emoção e frieza, e sabe usar as duas — a emoção (sobretudo o ódio) decide para onde ela vai, a frieza decide como chegar lá. Vingativa, mas sem pressa; vê quase todos como peças do objetivo final, exceto Crikon e Hetalion Seguintes, o mais perto de amigos que ela consegue admitir. Leal ao código do Pilar Vermelho, mas no fim leal aos próprios sentimentos e ao próprio ódio. Comanda com autoridade natural, sem gritar. Gosta (sugestão do dossiê): planos bem executados, vingança que chega na hora certa, a lealdade de Seguintes e Crikon, memória e justiça (valores do Pilar Vermelho), a mãe como lembrança. Não gosta (sugestão): Amaranth e Karphel, o status quo, negligência, pressa que estraga um plano, heroísmo que termina em morte inútil.",
    xp: 0,
    singularity: { name: "Elo de Brasa", level: "—", description: "Se conecta a outras pessoas; combinado à magia de Sensor, percebe quem está ligado a ela. Quem está conectado pode ser encantado com fogo, e ela oferece a todos os conectados magias de fogo capazes de bombardear uma região inteira. A escopeta dela é ligada à singularidade e dispara rajadas de fogo. Nível, custo, limite de conectados e alcance ainda não definidos — ver notas do mestre." },
    racialAbility: { name: "Filha da general caída", description: "Filha da antiga general do Partido Vermelho, morta em serviço na guerra em Amaranth há cerca de 20 anos (Yurity tinha uns 5 anos). Recebeu treinamento pesado desde jovem; o sobrenome e os contatos da mãe abriram portas até o posto de comandante do Exército Vermelho." },
    classes: [
      { name: "Comandante do Exército Vermelho", description: "Lidera o braço armado do Partido Vermelho de Hetalion; estilo de suporte e bombardeio à longa distância." },
      { name: "Conspiradora política", description: "Usa a posição para ampliar influência junto de Hetalion Seguintes, com o objetivo de derrubar o governo atual de Hetalion e enfrentar Amaranth." },
    ],
    atributosGerais: { forca: 2, destreza: 4, vigor: 3, carisma: 4, manipulacao: 5, compostura: 3, inteligencia: 4, perspicacia: 5, resolucao: 5 },
    proficiencias: { armasDeFogo: 4, combateCorpoACorpo: 2, magiasOfensivas: 5, defesaProf: 3, resistMagicaProf: 4, manipulacaoManaProf: 4 },
    procs: ["toque_flamejante", "surto_arcano", "escudo_de_mana"],
    hp: { current: 4, max: 4 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
    history: "Yurity é filha da antiga general do Partido Vermelho, que morreu em serviço durante a guerra em Amaranth, há cerca de 20 anos. Para o povo, a mãe morreu como heroína; para Yurity, a morte foi desnecessária, causada pela negligência de Amaranth. O ódio por Amaranth mudou a forma como ela vê o mundo — pra ela, o continente inteiro está preso nas garras de Karphel e de um status quo que ninguém questiona. Seu plano é crescer no Exército Vermelho, ampliar a influência junto de Hetalion Seguintes e ter poder pra derrubar o governo atual de Hetalion, enfrentar Amaranth e se libertar desses grilhões. No início usava Seguintes como degrau; hoje a vê como aliada próxima — foi Yurity quem acendeu a centelha revolucionária de Seguintes, e Seguintes disse que não sacrificaria Yurity nem Crikon. [Estatísticas estimadas a partir do dossiê enviado pelo mestre — conferidas contra as fórmulas do engine.js, mas o nível da singularidade e as regras do Elo (limite de conectados, alcance, custo) ainda não foram definidos; ver notas do mestre do reino.]",
    grupo: "hetalion",
  },
];

// Qual arquivo em public/retratos-hetalion/ é o retrato de cada id — Crikon,
// Emeaver, Valefor e Yurity não têm imagem nos dossiês recebidos, ficam sem
// imageUrl até alguém subir uma pela ficha.
const HETALION_RETRATOS = {
  hetalion_asana: "hetalion_asana.jpg",
  hetalion_jingen: "hetalion_jingen.jpg",
  hetalion_shoebil: "hetalion_shoebil.jpg",
  hetalion_hoshon: "hetalion_hoshon.jpg",
};
const HETALION_CHARACTERS = HETALION_CHARACTERS_RAW.map((c) => withFichaDefaults({
  ...c,
  imageUrl: HETALION_RETRATOS[c.id] ? assetUrl(`retratos-hetalion/${HETALION_RETRATOS[c.id]}`) : "",
}));

// Exportado (além do default App) só pro teste de smoke de render
// (characterForm.render.test.js) — garante que os personagens semente (Grupo
// C + Aurora + Suth + Goethia + Hetalion) renderizam sem lançar exceção.
//
// migrarPersonagens (22/10, diagnóstico do site publicado "mostrando texto
// antigo de raça" e painel "Descritores ativos" vazio): o estado inicial do
// app (`useState(SEED_CHARACTERS)`, antes de qualquer storage.get resolver)
// usava os personagens semente CRUS, sem passar por migrarPersonagem — só
// quem já tinha algo salvo em storage via normalizarEstado (abertura
// seguinte, ou depois de qualquer edição) via essa migração. Resultado:
// a primeira renderização de qualquer sessão nova (ou de um banco Supabase
// vazio) mostrava raça/habilidade/descritores sem a inferência por texto
// livre (ver racasCatalogo.js:inferirRacaEHabilidadesDeTextoLivre). Envolver
// aqui faz a semente nascer já migrada, igual ao que volta de storage.
export const SEED_CHARACTERS = migrarPersonagens(aplicarFichaSuthDoFate(
  [...SEED_CHARACTERS_RAW.map(withFichaDefaults), ...SIDEPOINT_CHARACTERS, ...SUTH_CHARACTERS, ...GOETHIA_CHARACTERS, ...HETALION_CHARACTERS],
  FICHA_NOVA_FATE
));

const SEED_KINGDOMS_RAW = [
  { id: "hetalion", name: "Hetalion",
    description: "República federativa de ordem, mérito e pragmatismo, dividida em quatro federações coloridas — Vermelha, Azul, Branca e Negra — cada uma com doutrina militar e política próprias, unidas sob a figura cerimonial da Hetalion e um Conselho Executivo compartilhado.",
    visaoGeral: "Hetalion é uma república federativa baseada em ordem, mérito e pragmatismo. O povo hetaliano é unido por um senso coletivo de dever, ética e respeito às instituições — honestidade, disciplina e lealdade ao Estado são virtudes celebradas. Aos olhos estrangeiros, porém, os hetalianos são vistos como literalistas, socialmente rígidos e com pouco senso de humor; sarcasmo, ironia e gírias são quase incompreensíveis para eles. O culto à separação entre funções é tamanho que cada cidadão mantém trajes específicos para cada ocasião da vida: trabalho, lazer, rituais, sono e até negociações diplomáticas.\n\nO governo é dividido entre a Hetalion (título cerimonial do chefe de Estado, figura pública, mediadora entre as federações, líder espiritual e última instância judicial) e os Generais das Quatro Federações, numa estrutura híbrida entre república parlamentarista e conselho militar. O Conselho Legislativo e Judiciário tem 52 membros, com cadeiras proporcionais ao apoio popular de cada federação, e atua também como suprema corte. O Conselho Executivo reúne os 4 Generais (um de cada cor) mais a Hetalion. Cargos menores vêm de concurso público, cargos médios por acúmulo de mérito, e o cargo de General é eleito dentro da própria federação, com indicação prévia obrigatória da Hetalion.\n\nCada federação governa suas áreas com autonomia relativa: a Vermelha cuida de Justiça e Memória (nenhuma injustiça deve ser esquecida); a Azul, de Lei e Ordem (a lei é absoluta até ser reformada); a Branca, de Cultura e Fé (defende tradições, cultura nacional e religião, supervisionando todos os ritos oficiais); e a Negra, de Defesa e Militarismo (segurança interna e externa, controle do braço armado e da Força Unificada). Hetalion segue os 9 deuses universais do continente, os mesmos cultuados em Goethia e outros reinos; a Branca supervisiona todas as práticas religiosas através de uma Igreja Nacional centralizada na capital, mas sua influência direta não alcança as demais federações.\n\nCada federação mantém seu próprio exército — Vermelho, Azul, Branco e Negro — que em tempos de guerra se unem na Força Unificada de Hetalion. As tropas são pequenas em número, mas de altíssima qualidade tática, espionagem e magia estratégica; Singularidades aparecem nas patentes mais altas, mas não são obrigatórias para ascensão política ou militar.\n\nA sociedade tem alta liberdade teórica, mas rigidez social extrema na prática: quem quebra protocolos sociais é punido socialmente, mesmo sem infringir a lei. Estrangeiros são tolerados, mas geralmente confinados a zonas específicas, e poucos conseguem cidadania plena. Casamentos inter-federativos existem, mas são mal vistos. Entre os eventos nacionais estão jogos internos entre federações, festivais de batalha e mérito, e competições de estratégia e oratória.",
    rebeliao: {
      titulo: "A Guerra Civil de Hetalion (5 anos atrás)",
      texto: "Uma guerra civil interna, ligada à cidade ningen de Novolar — que recebia apoio de Goethia —, colocou a estrutura do Estado à prova. Hetalion chegou a ajudar Suth militarmente durante a guerra Suth x Goethia da mesma época, como forma de retaliar Goethia. Internamente, tropas legais enfrentaram uma rebelião promovida pelo então General da Federação Azul, que se voltara contra o Estado; a vitória do governo (da atual Hetalion, Prime) redesenhou o Conselho Executivo e elevou vários dos nomes hoje no poder. Durante o Golpe de Giovana em Goethia, Hetalion apoiou ativamente a ascensão do novo Tzar — exércitos das Federações Vermelha e Negra intervieram diretamente ao lado dele. Hoje, a tensão interna cresce entre a atual Hetalion (Prime) e sua sucessora designada (Seguintes, sua filha), enquanto a ameaça de invasão por Katalão ronda as fronteiras.",
    },
    economia: [
      "Baseada em tecnologia administrativa, engenharia de precisão, serviços estratégicos e consultoria mágica — não possui grande indústria ou força de produção, mas é referência em eficiência, gestão e soluções complexas.",
      "Moeda oficial: Karphel, a mesma dos outros reinos.",
      "A Federação Branca é a mais rica; a Vermelha é a mais pobre, mas tem o maior efetivo militar.",
      "Há regulação econômica interna, com tarifas e ajustes para equilibrar o desenvolvimento entre as federações.",
    ],
    relacoes: [
      { reino: "Suth", tipo: "Aliança pontual e assimétrica", texto: "Hetalion ajudou Suth militarmente contra Goethia há 5 anos, como forma de retaliação; Suth, porém, vê Hetalion como alvo militar fraco e constante alvo de invasões — a aliança é mais útil a Hetalion do que recíproca." },
      { reino: "Goethia", tipo: "Intervenção calculada no golpe", texto: "Apesar do histórico de invasões passadas contra Lavkhekh e Libish, Hetalion apoiou ativamente o golpe de Giovana — tropas das Federações Vermelha e Negra intervieram diretamente ao lado do novo Tzar, numa aposta política de longo prazo." },
      { reino: "Katalão", tipo: "Ameaça crescente", texto: "Relação de desconfiança e hostilidade histórica; a ameaça de invasão por Katalão ronda as fronteiras de Hetalion e é motivo de preocupação nacional crescente." },
      { reino: "Maxis Power", tipo: "Desconfiança cultural", texto: "Visto por boa parte da liderança hetaliana como um reino de mercado inovador, porém degenerado — uma potência econômica a ser tolerada, não admirada." },
      { reino: "Amaranth/Omem", tipo: "Respeito cauteloso", texto: "Hetalion respeita a Deusa Karphel e mantém laços diplomáticos reais com Amaranth, mas parte da liderança vê a influência do reino sobre a Hetalion Prime como um risco à soberania — um tabuleiro perigoso de se jogar." },
    ],
    glossario: [
      { termo: "Hetalion (cargo)", texto: "Título cerimonial do chefe de Estado — dá nome ao próprio reino. Atual: Prime. Sucessora oficial: Seguintes (sua filha)." },
      { termo: "Federação Vermelha", texto: "Justiça e Memória — tribunais militares e justiça histórica; preza que nenhuma injustiça seja esquecida." },
      { termo: "Federação Azul", texto: "Lei e Ordem — aplicação da lei, investigação e repressão; \"a lei é absoluta até que seja reformada\"." },
      { termo: "Federação Branca", texto: "Cultura e Fé — tradições, cultura nacional e supervisão de todos os ritos religiosos oficiais." },
      { termo: "Federação Negra", texto: "Defesa e Militarismo — segurança interna e externa, braço armado e Força Unificada." },
      { termo: "Força Unificada", texto: "União dos quatro exércitos federativos (Vermelho, Azul, Branco e Negro) em tempos de guerra." },
      { termo: "Conselho Executivo", texto: "Os 4 Generais das Federações mais a Hetalion; principal instância de decisão política e militar do reino." },
    ],
    notasDoMestre: [
      "Os 6 personagens do Grupo Hetalion (4 Generais + 2 subcomandantes) entram em rascunho, grau E em tudo — mesma convenção do Grupo Goethia, só com estatísticas reais quando o mestre definir.",
      "Hetalion Prime e Seguintes são cargo/título que também funciona como nome próprio; não há dossiê de nenhuma das duas ainda. Aparecem na aba Pessoas como nomes livres, sem ficha.",
      "Crikon nasceu em Katalão, filho de aristocrata katalanês — bate com a descrição já existente do reino Katalão ('revelação de Crikon como herdeiro ilegítimo do trono'). As duas fontes são consistentes, não conflitam; vale linkar quando o dossiê de Katalão chegar.",
      "Leona, Ookami Serin e Vientra já existiam como personagens do Grupo C com faction \"Hetalion\" antes deste material chegar — nenhuma delas tem ficha tocada aqui; o dossiê novo só adicionou o elenco de Generais e o conteúdo do reino/aba Pessoas.",
      "O General Azul anterior, que se voltou contra o Estado na Guerra Civil, não tem nome nos dossiês recebidos — citado só como figura histórica no texto da rebelião.",
      "Nenhum dossiê nomeia uma capital nacional nem cidades-sede da Federação Vermelha ou Branca; só Cancer (Azul) e Tauros (Negra) são citadas por nome, além de Novolar (comunidade ningen, já existente no reino antes deste material).",
      "Valefor e Yurity (07/10) vieram num dossiê separado, já com fichas 3d10 estimadas — graus, procs e HP/Defesa/Resistências calculados e conferidos contra o engine.js. Por decisão do Pedro, entram com esses números (não em rascunho grau E) e dentro do Grupo Hetalion, com \"Grupo A — torneio da Academia de Omem, liderado por Hetalion Seguintes\" registrado como texto na affiliation de cada um, não como mesa própria.",
      "O dossiê de Valefor/Yurity usa \"Partido Vermelho/Branco\"; o documento original do reino usa \"Federação Vermelha/Branca\". Tratado aqui como a mesma estrutura (sinônimo), mas sem confirmação explícita — vale perguntar.",
      "Relação entre Yurity e Asana Desroar ainda não definida: a mãe de Yurity foi general do Partido/Federação Vermelha antes de Asana, morta em serviço há ~20 anos — não ficou claro se Asana é sucessora direta dela, nem se as duas são aliadas, rivais ou nem se conhecem. Ver `relacoes` em DADOS_PESSOAS_HETALION.",
      "O dossiê de Valefor/Yurity pede ficha \"fechada para jogadores\" (contém o plano secreto de Yurity e Crikon de levar Seguintes ao poder). O app hoje não tem nenhum mecanismo de ficha oculta por personagem — por decisão do Pedro, as duas fichas entram visíveis como qualquer outra, e o sigilo fica por conta da mesa (não abrir essas fichas com os jogadores olhando).",
      "Thalia, citada no dossiê de Yurity como deidade sem entrada no Guia do Mundo, já existia em SEED_GODS (\"Thalia (Freya)\", domínio Beleza/Vínculo, cultuada por Kiryu) — não é uma lacuna.",
      "\"Dragoalma\", citado de passagem no dossiê de Yurity (\"Dragoalma não gosta dela\"), não tem nenhuma referência em nenhum outro material do app — não criei personagem nem entrada pra ele(a), fica como nome solto até aparecer em outro dossiê.",
    ],
    cities: [
      { id: "hetalion_cancer", name: "Cancer", resumo: "Coração administrativo da Federação Azul. Sede da burocracia estatal e das forças policiais azuis; vinte anos atrás foi palco de uma operação conjunta com heróis de Amaranth contra uma célula terrorista, e cinco anos atrás resistiu a uma rebelião interna liderada por um General Azul dissidente.", x: null, y: null, capital: false, documentada: true },
      { id: "hetalion_tauros", name: "Tauros", resumo: "Cidade militar da Federação Negra. Centro de formação e operações das forças de defesa nacional e de inteligência da Negra.", x: null, y: null, capital: false, documentada: true },
      { id: "hetalion_novolar", name: "Novolar", resumo: "Comunidade de imigrantes ningen dentro de Hetalion; palco de uma revolta interna liderada por Puman, contida com ajuda de agentes infiltrados da Federação Vermelha. Hoje administra suas próprias regras comunitárias.", x: null, y: null, capital: false, documentada: true },
    ],
  },
  { id: "katalao", name: "Katalão", description: "Reino de arquitetura medieval europeia, feudal e steampunk, onde linhagem e sangue valem acima de tudo. A coroa Thulin governa com um rei jovem e sem herdeiro; seis grandes casas dividem o reino por função e dom de sangue, com casas vassalas abaixo delas. Inimigo histórico de Suth.",
    // Lido pela cor dos nomes no mapa (amarelo parece ser Katalão) — o Pedro
    // confirma e corrige pelo editor (botão "Editar mapa" na aba Mundo).
    // Sem coordenadas de propósito: elas são posicionadas ali, não aqui.
    mapa: { cor: "#C9A227", poligono: [] },
    cities: [
      { id: "kingsyard", name: "Kingsyard", resumo: "A capital de Katalão, onde vive a família real Thulin. A Casa Sehen, chefiada por Baltazar Sehen, guarda a cidade e a coroa.", x: null, y: null, capital: true },
      { id: "mundis", name: "Mundis", resumo: "Cidade dos Duran, ao norte, perto da fronteira com Maxis. A casa de cavaleiros e protetores do reino, de grande força militar, hoje chefiada por Yama Duran.", x: null, y: null, capital: false },
      { id: "frontier", name: "Frontier", resumo: "Cidade grande na fronteira nordeste, colada em Hoshon (Maxis). Regida pela Casa Brennard, vassala dos Pendragons. Ningens do Cadastro Brennard na Vila Nova, dentro da muralha nova; o Barro dos sem-etiqueta do lado de fora.", link: "sidepoint/frontier.html", x: null, y: null, capital: false },
      { id: "riviera", name: "Riviéra", resumo: "Fica no meio do mapa, ao lado da capital.", x: null, y: null, capital: false, documentada: false },
      { id: "atlarin", name: "Atlarin", resumo: "Fica no sudeste, perto da borda do mapa. Uma estrategista de uma casa de alfaiates espera ali.", x: null, y: null, capital: false, documentada: false },
      { id: "atlas", name: "Atlas", resumo: "Cidade dos Pendragons, no sul. A casa, chefiada por Wyver Pendragon, equilibra impulso e ordem e domina a tecnologia de mana.", x: null, y: null, capital: false },
      { id: "promet", name: "Promet", resumo: "Cidade dos Ace, a oeste, casa das experiências com os mortos e da tecnologia de alma. A chefia da casa está vaga.", x: null, y: null, capital: false },
      { id: "kil", name: "Kil", resumo: "Fica no sul. Nada além do nome, por enquanto.", x: null, y: null, capital: false, documentada: false },
      { id: "pompeia", name: "Pompeia", resumo: "Cidade dos Gotis, no sul. A casa cuida da gestão interna da nobreza, da diplomacia e da pesquisa de relíquias, e é chefiada por Iris Gotis.", x: null, y: null, capital: false },
      { id: "tengov", name: "Tengou", resumo: "Fica no sudoeste. Nada além do nome, por enquanto.", x: null, y: null, capital: false, documentada: false },
    ],
    notasDoMestre: [
      "Segredo do mestre (vale pra toda a aba Reino): a nobreza foi fraturada pela revelação de Crikon, Executor-Chefe de Hetalion, como filho ilegítimo do ex-rei de Katalão com uma nobre hetaliana. Ele tem pretensão ao trono e isso escala a guerra Hetalion × Katalão. A ficha dele é fechada pra jogadores — não existe nenhuma menção pública a ele em lugar nenhum do site; o nó dele na árvore genealógica dos Thulin (aba Pessoas) só aparece no modo GM.",
      "Qual Thulin é o pai do Crikon? O ex-rei é o Nefarius ou outro? E qual nobre de Hetalion é a mãe?",
      "Quem é o rei atual? O registro diz jovem e recém-casado. Kranos Thulin é casado com Karphel: é ele, ou há outro Thulin?",
      "O nome \"Serren\" vindo de um áudio é a casa Sehen? Usei Sehen em todo o conteúdo; se for outro nome, é só trocar.",
      "Qual casa rege Riviera, Kil, Atlarin e Tengou? Quatro cidades sem casa regente — Atlarin é a próxima parada da rota do Sidepoint.",
      "\"Tengou\" ou \"Tengov\"? O registro mais recente escreve Tengou — padronizei por aqui, mas o app ainda guarda o id antigo \"tengov\" (só o nome exibido mudou, pra não precisar migrar nada salvo).",
      "A cidade \"Katalão\" duplicava a Kingsyard na lista de cidades — removida; Kingsyard já é a capital.",
      "Valefor Ace (arquimaga da alma, falecida em Steampoint) e Valefor, o Mago do Tempo de Hetalion, são a mesma pessoa ou duas diferentes? O registro de Suth e esta tabela tratam os dois de forma diferente.",
      "Quem é Omega Magnum, o reaper citado na pasta Amaranth? Existe relação com a casa Magnum?",
      "Por que a casa Magnum mudou de cabelo vermelho pra loiro ao longo das gerações? Pode ser mistura de sangue, maldição ou decisão política.",
      "Como é o desenho do brasão de cada casa? As cores vêm do cabelo e dos olhos (escudo partido); falta o desenho, e as cores da coroa Thulin e das casas vassalas (Brennard, Vinland, Ishran, Flumifogo) ainda não foram definidas.",
      "Sir Flynn Mason tem etiqueta de prata pelo decreto de guerra? Marcado como \"a confirmar\" no registro.",
      "De que cidade vêm os Corredores de Trevas? Kingsyard ou Riviera.",
      "Cabelo e olhos da família real Thulin ainda não têm definição.",
    ],
  },
  { id: "maxis", name: "Maxis Power", description: "Potência industrial e militar, lar de famílias como Mason e Ayamato. [Rascunho — refine comigo quando quiser.]", cities: [] },
  { id: "suth", name: "Suth",
    description: "Império matriarcal de castas e dogmas religiosos, comandado pela Imperadora e sustentado por três Pilares: a Imperadora (lei e administração), a Santa (guerra e doutrina) e a Parteira (ciência e criação de vida). Nacionalismo intenso, supremacia da mulher e da raça suthence, e um poder biotecnológico guardado a sete chaves, capaz de criar homúnculos e raças em laboratório.",
    imagem: "retratos-suth/reino_suth_banner.jpg",
    visaoGeral: "Suth é um reino matriarcal com uma sociedade rigidamente organizada em castas e dogmas religiosos. A mulher tem supremacia sobre o homem, a raça suthence tem direitos sobre as outras e o nacionalismo é intenso. O Estado define o propósito de cada indivíduo desde o nascimento, conforme sua utilidade para o Império, e a maioria das suthences tem o destino definido ao nascer.\n\nA grandeza do reino é reforçada pelo domínio absoluto da biotecnologia, que Suth guarda a sete chaves: o reino cria homúnculos e raças em laboratório e gera um exército de guerreiras geneticamente aprimoradas. Homens são cidadãos de segunda classe, proibidos de ocupar cargos políticos ou militares, e os estrangeiros são vistos com desconfiança e hostilidade, sobretudo pelo Pilar da Santa. A mobilidade social existe só para mulheres.\n\nSuth se divide em três Pilares, cada um com função própria, e é comandada pela Imperadora, que tem poder absoluto sobre os outros Pilares apenas em assuntos administrativos e diplomáticos. A unidade do reino é frágil: qualquer fraqueza pode ser explorada para um golpe interno ou externo. Para evitar revoltas, Suth direciona sua necessidade de guerra para alvos externos; se passar tempo demais sem guerra, a população poderia voltar sua fúria contra Amaranth e Karphel.",
    pilares: [
      {
        id: "imperadora", nome: "Pilar da Imperadora", lema: "Lei, administração e tradição suthence",
        imagem: "retratos-suth/pilar_imperadora.jpg",
        resumo: "Administra as leis e a gestão de recursos do reino, é encarregado da diplomacia e das relações internas e externas, e é comandado pela Imperadora. Todos os cargos civis não tecnológicos pertencem a este pilar.",
        exercito: "Exército Imperial: de natureza defensiva e de controle; age como polícia, força de controle civil e guarda das cidades.",
        relacoes: [
          "Não pode interferir em como o Pilar da Parteira conduz suas criações biotecnológicas.",
          "Não pode influenciar as decisões militares do Pilar da Santa; só define direções estratégicas e a alocação de recursos.",
          "Pode restringir pesquisas e operações dos outros Pilares limitando o acesso aos recursos estatais.",
        ],
        sucessao: [
          "A sucessão ao título de Imperadora é hereditária, mas todas as filhas da Imperadora têm direitos iguais ao trono e precisam disputar entre si.",
          "A Imperadora pode adotar filhas, que terão os mesmos direitos sucessórios.",
          "A sucessora é treinada pela Santa até ser considerada digna.",
          "A Santa Encarnada pode contestar a sucessão, forçando um desafio físico e mental.",
        ],
        familiaImperial: "Descende da primeira Imperadora, que unificou os pilares e as cidades de Suth (inicialmente apenas Holly, Tenebris e Orion). A IX Imperadora, Velmira Alpha, hoje é Conselheira Imperial; sua filha Emphes Alpha é a X Imperadora.",
        lideres: [
          { nome: "Emphes Alpha", cargo: "X Imperadora de Suth", personagem: "suth_emphes" },
          { nome: "Velmira Alpha", cargo: "IX Imperadora, Conselheira Imperial", personagem: "suth_velmira" },
          { nome: "Victoria Bunis", cargo: "General do Exército Imperial", personagem: "suth_victoria" },
          { nome: "Hujimo Bunis", cargo: "Parceiro de Victoria; especialista em portais (sem ficha)", personagem: null },
          { nome: "Valéria Bunis", cargo: "Comandante do Exército Imperial", personagem: "suth_valeria" },
          { nome: "Mars", cargo: "Coronel do Exército Imperial", personagem: "suth_mars" },
          { nome: "Galantia", cargo: "Ex-General da Parteira, agente especial da Imperadora", personagem: "suth_galantia" },
          { nome: "Athena", cargo: "Ex-General da Santa, unidade especial da Imperadora", personagem: "suth_athena" },
        ],
      },
      {
        id: "parteira", nome: "Pilar da Parteira", lema: "Ciência, biotecnologia, genética e biocriação",
        imagem: "retratos-suth/pilar_parteira.jpg",
        resumo: "Controla as criações artificiais do reino: cria homúnculos e gera guerreiras geneticamente melhoradas para servir ao Estado e aos outros pilares. É a força científica e médica do Império, tem conhecimento muito além dos outros reinos em biotecnologia e é sancionado até pelos deuses da vida.",
        exercito: "Exército da Parteira: pequeno, mas altamente especializado; usado em testes biotecnológicos e na proteção das pesquisas. Pode agir de forma independente dos outros pilares.",
        relacoes: [
          "A maior parte da população militar de Suth é criada em laboratório.",
          "A maioria das cidadãs de elite passa por aprimoramentos biotecnológicos para aumentar força, longevidade e eficiência.",
          "O Pilar da Santa recebe como base criações de baixa qualidade do Pilar da Parteira.",
        ],
        lideres: [
          { nome: "ZERO", cargo: "Líder do Pilar da Parteira, a Arquiteta da Vida", personagem: "suth_zero" },
          { nome: "Draguna", cargo: "General do Exército da Parteira", personagem: "suth_draguna" },
          { nome: "Kirilia", cargo: "Força auxiliar", personagem: "suth_kirilia" },
          { nome: "Kyubei", cargo: "Ex-Coronel da Parteira, Cavaleira de Omen", personagem: "suth_kyubei" },
        ],
      },
      {
        id: "santa", nome: "Pilar da Santa", lema: "Militarismo, conquista e doutrina; o exército de Suth e da fronteira",
        imagem: "retratos-suth/pilar_santa.jpg",
        resumo: "Segue os ensinamentos da Santa Encarnada, que é vista como descendente direta de Dulahand e herdeira do mundo, e acredita ter direito divino sobre todo o mundo. É o exército de Suth, responsável pela expansão territorial e pela defesa do Império. Qualquer uma pode pertencer a ele, mas a base é composta por criações de baixa qualidade do Pilar da Parteira, enquanto os cargos mais altos variam entre suthences de grande destaque e homúnculos de alta qualidade.",
        exercito: "Exército da Santa: o maior e mais poderoso de Suth, composto quase inteiramente por homúnculos criados para a guerra.",
        doutrina: [
          "A Santa é vista como herdeira do mundo.",
          "Fraqueza é considerada heresia, e quem não busca aprimoramento é rejeitado.",
          "Aceitar as modificações biotecnológicas do Pilar da Parteira como meio de fortalecimento é parte fundamental da doutrina.",
        ],
        hierarquia: [
          "FATE (a Guardiã, a Santa Encarnada) é incontestável e venerada como um ser divino.",
          "A sucessora da Santa atual é Fate, a Indomável, escolhida diretamente por FATE, mas sua autoridade ainda pode ser desafiada.",
        ],
        lideres: [
          { nome: "FATE (a Santa Encarnada)", cargo: "Guardiã do Pilar da Santa (sem ficha)", personagem: null },
          { nome: "Fate, a Indomável", cargo: "Próxima Santa", personagem: "fate" },
          { nome: "Azula", cargo: "General da Santa", personagem: "suth_azula" },
          { nome: "Farron", cargo: "Coronel da Santa", personagem: "suth_farron" },
          { nome: "Athermis", cargo: "Representante do Exército da Santa", personagem: "suth_athermis" },
        ],
      },
    ],
    rebeliao: {
      titulo: "A Rebelião da Parteira",
      texto: "A antiga líder do Pilar da Parteira, uma Krovskin (um monstro cientista), buscava a divindade e liderou uma revolta contra o Império, na época do reinado de Velmira Alpha. Queria dominar Suth e conquistar Amaranth, governada então pelo Lorde Omem, antecessor de Karphel. A Krovskin acabou se tornando parte do novo deus do Caos: a Besta. A revolta foi suprimida e a Parteira, executada; ZERO assumiu o Pilar, inaugurando uma nova era de controle biotecnológico. Galantia e Athena, que lutaram na rebelião por seguirem ordens cegamente, foram poupadas por suas singularidades úteis e presas em Amaranth; hoje atuam sob ordens diretas da Imperadora. A rebelião é datada de 1000 a 1002 PO e é atribuída injustamente à suposta complacência de Velmira.",
    },
    economia: [
      "Sistema de Estado: os cidadãos trocam serviço militar ou civil por recursos básicos.",
      "Karphel (a moeda) é restrito às elites e à administração; pouco usado pela população comum.",
      "Algumas cidades implementam um sistema de mérito: quem desempenha melhor sua função recebe mais benefícios do Estado.",
      "Mobilidade social só para mulheres; homens são cidadãos de segunda classe.",
    ],
    relacoes: [
      { reino: "Goethia", tipo: "Rivalidade", texto: "Disputa constante por fronteiras." },
      { reino: "Katalão", tipo: "Ódio histórico", texto: "Diferenças culturais levaram a um ciclo sem fim de guerras." },
      { reino: "Maxis Power", tipo: "Abominação", texto: "Maxis tenta influenciar Suth com sua economia de mercado; é visto como reino depravado." },
      { reino: "Hetalion", tipo: "Alvo militar", texto: "Visto como fraco e alvo constante de invasões." },
      { reino: "Amaranth/Omem", tipo: "Respeito relutante", texto: "Suth respeita Karphel, mas a vê como governante estrangeira; a rejeição popular é forte." },
    ],
    glossario: [
      { termo: "Guerreira/o", texto: "Lutadora de alta força e constituição." },
      { termo: "Artista marcial", texto: "Lutadora de alta agilidade e precisão." },
      { termo: "Magecraft", texto: "Domínio sobre magia." },
      { termo: "Golden Rule", texto: "Área de domínio e atuação." },
      { termo: "Homunculus", texto: "Corpo modificado/criado pelo Pilar da Parteira; o grau mede a qualidade." },
    ],
    notasDoMestre: [
      "A Santa: decidido pelo Mestre, ela descende diretamente de Dulahand. A menção a 'avatar da deusa Gigas' no documento de Suth foi descartada.",
      "O seed antigo chama a líder de 'Imperatriz'; os documentos usam 'Imperadora'. Usar Imperadora.",
      "Fate: são duas pessoas distintas. FATE (a Guardiã, Santa Encarnada, incontestável, sem dossiê) e Fate Sabato, a Indomável (sucessora, com ficha). Kirilia perdeu para Fate Sabato e depois a derrotou com estratégia e aliados.",
      "Dossiês pendentes: FATE (Guardiã) e Hujimo Bunis têm só dados parciais no documento de Suth. Velmira não tem graus nem singularidade.",
    ],
    cities: [
      { id: "suth_holly", name: "Holly Suth", resumo: "Cidade-sede no mapa de Suth. Uma das três cidades originais unificadas pela primeira Imperadora (o documento a chama de Holly).", x: null, y: null, capital: true, documentada: true },
      { id: "suth_tenebris", name: "Tenebris", resumo: "Uma das três cidades originais unificadas pela primeira Imperadora.", x: null, y: null, capital: false, documentada: true },
      { id: "suth_orion", name: "Orion", resumo: "Uma das três cidades originais unificadas pela primeira Imperadora.", x: null, y: null, capital: false, documentada: true },
      { id: "suth_astra", name: "Astra", resumo: "Cidade de Suth marcada no mapa; ainda sem descrição.", x: null, y: null, capital: false, documentada: false },
      { id: "suth_becelgeuse", name: "Becelgeuse", resumo: "Cidade de Suth marcada no mapa (grafia a confirmar: no mapa lê-se Becelgeuse ou Becelkeuse); ainda sem descrição.", x: null, y: null, capital: false, documentada: false },
      { id: "suth_virsa", name: "Virsa", resumo: "Cidade de Suth marcada no mapa (grafia a confirmar); ainda sem descrição.", x: null, y: null, capital: false, documentada: false },
      { id: "suth_risel", name: "Risel", resumo: "Cidade de Suth marcada no mapa (grafia a confirmar); ainda sem descrição.", x: null, y: null, capital: false, documentada: false },
    ],
  },
  { id: "goethia", name: "Goethia",
    description: "Reino de guerreiros moldado pelo sangue e pelo ferro, unido pela conexão emocional coletiva com sua Santa, Erin Genova, e governado pelo Tzar Giovana Brunhild Goetus II — o primeiro, em mais de mil anos, a desafiar abertamente o status quo goethiano.",
    visaoGeral: "Goethia é marcado por climas extremos — frio intenso no centro, rios de lava no leste — e por cidades gigantescas com biomas distintos dentro de uma mesma muralha. Os goethianos têm estatura imponente (média de 2 metros) e uma tradição peculiar: homens recebem nomes considerados femininos em outras culturas, e mulheres, nomes tidos como masculinos.\n\nA sociedade prioriza o bem coletivo sobre o indivíduo — não há fome, pobreza ou miséria dentro das muralhas, pois os recursos são distribuídos igualmente a quem serve ao Estado. Quem desrespeita as leis é declarado \"morto\" e exilado pras favelas que se formam fora das muralhas, sem direito de reentrar. Apesar da rigidez, o povo aprecia festivais e música, oscilando entre frieza e impulsividade.\n\nO reino foi fundado por Lady Ulher, esposa de Lord Omem, que encontrou seguidores na região após deixar Amaranth e ajudou tribos locais contra dragões. Ferida pela entidade primordial Sharkan, foi forçada a partir — mas Sharkan foi derrotada, seu corpo esquartejado e selado em quatro fontes, que deram origem às grandes cidades de Goethia. Por séculos essas águas concederam juventude eterna aos goethianos, sustentando uma sociedade sem dinheiro, baseada na contribuição obrigatória ao Estado. Há 20 anos, porém, Sharkan foi libertada, encerrando a imortalidade — e o povo de Goethia hoje enfrenta a própria mortalidade pela primeira vez na história.",
    rebeliao: {
      titulo: "A Libertação de Sharkan",
      texto: "Sharkan, entidade primordial que feriu a fundadora Lady Ulher, foi derrotada havia séculos e teve seu corpo esquartejado e selado em quatro fontes — as mesmas que deram origem às grandes cidades de Goethia e concediam juventude eterna aos goethianos. Há 20 anos, Sharkan foi libertada, encerrando de uma vez a imortalidade dos goethianos modernos. O primeiro Tzar havia governado 1.200 anos estabilizando o reino sob essa promessa de eternidade; hoje, pela primeira vez na história, o povo goethiano precisa lidar com a própria mortalidade — um dos pano de fundo da tensão entre tradição e mudança que marca o reinado de Giovana.",
    },
    economia: [
      "Sistema sem moeda: cidadãos têm acesso a tudo que precisam, desde que sirvam ao Estado.",
      "Perda da cidadania: quem falha em contribuir é declarado \"morto\" e exilado das cidades.",
      "Favelas de exilados se formam nas áreas externas das cidades; os \"mortos\" são proibidos de reentrar nas muralhas.",
      "Armas que incorporam almas são uma tecnologia única de Goethia — algumas famílias de guerreiros lutam lado a lado com seus ancestrais através delas.",
    ],
    relacoes: [
      { reino: "Suth", tipo: "Guerra recente e aliança em formação", texto: "Guerra de cerca de 5 anos atrás entre os dois reinos; hoje o Tzar Giovana planeja um casamento político com a Imperadora Emphes Alpha, de Suth, para uni-los numa só superpotência." },
      { reino: "Hetalion", tipo: "Desprezo histórico", texto: "Invasões passadas contra Lavkhekh e Libish alimentam um desprezo profundo, sobretudo dentro da Irmandade da Tempestade." },
      { reino: "Amaranth/Omem", tipo: "Pacto dos Guardiões", texto: "Lord Omem entregou um Guardião a cada reino (Zed, em Goethia) como parte de um pacto de equilíbrio entre as nações — Amaranth, sede dos Cavaleiros de Omem, recebeu dois." },
    ],
    glossario: [
      { termo: "Tzar", texto: "Governante supremo de Goethia; título hereditário da Dinastia Goetus." },
      { termo: "Arquiduque", texto: "Governador de uma cidade goethiana; autonomia local, mas presta tributo ao Tzar." },
      { termo: "Irmandade da Tempestade", texto: "Facção espiritual e mágica ligada à Santa; neutra politicamente, mas de forte influência espiritual." },
      { termo: "Irmandade da Forja", texto: "Controla a produção de armas do reino; pode favorecer aliados." },
      { termo: "Irmandade dos Contos", texto: "Influencia a cultura e a educação de Goethia." },
      { termo: "Guardião", texto: "Raça secreta criada na origem do mundo como contrapeso ao poder dos deuses; cada reino recebeu um — Amaranth recebeu dois." },
      { termo: "\"Morto\" (status civil)", texto: "Quem desrespeita as leis de Goethia ou falha em contribuir ao Estado é declarado \"morto\" e exilado das cidades, sem direito de retorno." },
    ],
    notasDoMestre: [
      "A cidade grafada \"Lavkhehk\" no dossiê pessoal de Hildr foi padronizada para \"Lavkhekh\" (grafia do relatório oficial do reino).",
      "Erin Genova já existia como personagem do Grupo C, com ficha fechada e estatísticas completas, antes deste material chegar. O dossiê novo só enriqueceu a aba Pessoas/relações do reino — a ficha mecânica dela não foi tocada.",
      "As outras 10 fichas de Goethia entraram em rascunho (grau E em tudo), por decisão do Pedro — o material de origem é só prosa, sem nenhum número de combate.",
      "Nomes citados nos dossiês sem ficha própria neste material: Aisha Zeke (diplomata da Irmandade dos Contos), a mãe e o irmão de Krish, a esposa de Skuld, a esposa e a filha de Suzane, o amigo de combate e a filha de Hildr, Brunhild (pai de Giovana, preso nos calabouços), a guerreira Maria (derrotou Suzane) e FATE/Hetalion Seguintes (citadas só como rivalidade simbólica de Erin).",
    ],
    cities: [
      { id: "goethia_grande", name: "Grande Goethia", resumo: "Capital do reino (Leste). Centro administrativo e político; sede do Tzar e do Sangue do Tzar, responsável pela ordem e segurança. Maior cidade de Goethia, onde se concentram as decisões estratégicas.", x: null, y: null, capital: true, documentada: true },
      { id: "goethia_krakovsk", name: "Krakovsk", resumo: "Norte, gélida e brutal. Região congelada de temperaturas extremamente baixas; seus habitantes são guerreiros endurecidos pelo frio, conhecida por suas arenas de combate e treinos brutais.", x: null, y: null, capital: false, documentada: true },
      { id: "goethia_changhek", name: "Changhek", resumo: "Sul, cidade espiritual. Cidade sagrada e sede da Irmandade da Tempestade; centro de conhecimento sobre reencarnação e rituais, local de formação dos monges e magas de Goethia.", x: null, y: null, capital: false, documentada: true },
      { id: "goethia_libish", name: "Libish", resumo: "Oeste, comércio e defesa. Principal centro comercial e militar de defesa do reino; controla as rotas de transporte e é ponto-chave para negociações, com grandes fortalezas protegendo as fronteiras ocidentais.", x: null, y: null, capital: false, documentada: true },
      { id: "goethia_vantohrk", name: "Vantohrk", resumo: "Noroeste, agricultura e recursos. Responsável pela produção de alimentos e distribuição de recursos básicos; terra fértil que garante abastecimento estável para o resto do reino.", x: null, y: null, capital: false, documentada: true },
      { id: "goethia_lavkhekh", name: "Lavkhekh", resumo: "Sudoeste, cidade de guerreiros. Treinamentos militares e berço de guerreiros excepcionais; forte influência da Irmandade da Tempestade, combinando fé e combate, também contribui com recursos estratégicos.", x: null, y: null, capital: false, documentada: true },
      { id: "goethia_santorum", name: "Goethia Santorum", resumo: "Sudeste, região arruinada. Antiga cidade tomada por uma maldição desconhecida; evitada pela maioria dos goethianos, mas ainda guarda segredos ocultos.", x: null, y: null, capital: false, documentada: true },
    ],
  },
  { id: "amaranth", name: "Amaranth/Omem", description: "Sede da Academia de Omem e dos Cavaleiros de Omem, centro do grupo principal da campanha. [Rascunho — refine comigo quando quiser.]", cities: [] },
];

// Conteúdo rico do reino Suth, usado por preencherReinoSuth (suth.js) pra
// repor quem já tinha um point-kingdoms salvo com o rascunho antigo — a
// própria entrada "suth" acima em SEED_KINGDOMS já tem esse conteúdo
// definitivo pra quem abre o app sem nada salvo ainda.
const DADOS_SUTH = SEED_KINGDOMS_RAW.find((k) => k.id === "suth");

// Mesmo raciocínio, agora pro reino de Goethia (preencherReinoSuth é
// genérica — já olhava só pro id do reino, não precisou de função nova).
const DADOS_GOETHIA = SEED_KINGDOMS_RAW.find((k) => k.id === "goethia");

// Mesmo raciocínio, agora pro reino de Hetalion.
const DADOS_HETALION = SEED_KINGDOMS_RAW.find((k) => k.id === "hetalion");

// Pessoas do reino Suth (Pilares, relações, genealogias) — ver pessoasReino.js
// pra como isso é semeado (reporPessoasDoReino) e exibido (aba "Pessoas" em
// WorldView). Todo personagemId aqui existe em SUTH_CHARACTERS_RAW ou é
// "fate" — conferido em pessoasReino.test.js (varredura de ids).
export const DADOS_PESSOAS_SUTH = {
  "estrutura": {
    "titulo": "Pilares do Império",
    "grupos": [
      {
        "id": "imperadora",
        "nome": "Pilar da Imperadora",
        "funcao": "Lei, administração, recursos e diplomacia",
        "membros": [
          {
            "personagemId": "suth_emphes",
            "cargo": "X Imperadora (líder do pilar)",
            "ordem": 1
          },
          {
            "personagemId": "suth_velmira",
            "cargo": "Conselheira Imperial (IX Imperadora, aposentada)",
            "ordem": 2
          },
          {
            "personagemId": "suth_victoria",
            "cargo": "General do Exército Imperial",
            "ordem": 3
          },
          {
            "personagemId": "suth_valeria",
            "cargo": "Comandante do Exército Imperial",
            "ordem": 4
          },
          {
            "personagemId": "suth_mars",
            "cargo": "Coronel do Exército Imperial",
            "ordem": 5
          },
          {
            "nomeLivre": "Hujimo Bunis",
            "cargo": "Parceiro de Victoria; especialista em portais",
            "ordem": 6,
            "nota": "Dossiê pendente"
          },
          {
            "personagemId": "suth_galantia",
            "cargo": "Agente da Imperadora (ex-General da Parteira)",
            "ordem": 7
          },
          {
            "personagemId": "suth_athena",
            "cargo": "Unidade Especial da Imperadora (ex-General da Santa)",
            "ordem": 8
          }
        ]
      },
      {
        "id": "parteira",
        "nome": "Pilar da Parteira",
        "funcao": "Ciência, biotecnologia e biocriação",
        "membros": [
          {
            "personagemId": "suth_zero",
            "cargo": "Líder do pilar",
            "ordem": 1
          },
          {
            "personagemId": "suth_draguna",
            "cargo": "General do Exército da Parteira",
            "ordem": 2
          },
          {
            "personagemId": "suth_kirilia",
            "cargo": "Força auxiliar (veio do Pilar da Santa)",
            "ordem": 3
          }
        ]
      },
      {
        "id": "santa",
        "nome": "Pilar da Santa",
        "funcao": "Militarismo, conquista e doutrina",
        "membros": [
          {
            "nomeLivre": "FATE, a Guardiã",
            "cargo": "Santa Encarnada (líder do pilar)",
            "ordem": 1,
            "nota": "Dossiê pendente"
          },
          {
            "personagemId": "fate",
            "cargo": "Próxima Santa (sucessora)",
            "ordem": 2
          },
          {
            "personagemId": "suth_azula",
            "cargo": "General da Santa",
            "ordem": 3
          },
          {
            "personagemId": "suth_farron",
            "cargo": "Coronel da Santa",
            "ordem": 4
          },
          {
            "personagemId": "suth_athermis",
            "cargo": "Representante da Santa",
            "ordem": 5
          }
        ]
      },
      {
        "id": "fora",
        "nome": "Fora dos pilares",
        "funcao": "Ligações externas",
        "membros": [
          {
            "personagemId": "suth_kyubei",
            "cargo": "Cavaleira de Omen (ex-Parteira)",
            "ordem": 1
          }
        ]
      }
    ]
  },
  "relacoes": [
    {
      "de": "suth_velmira",
      "para": "suth_emphes",
      "tipo": "hierarquia",
      "rotulo": "antecessora no trono"
    },
    {
      "de": "suth_victoria",
      "para": "suth_valeria",
      "tipo": "hierarquia",
      "rotulo": "General → Comandante"
    },
    {
      "de": "suth_valeria",
      "para": "suth_mars",
      "tipo": "hierarquia",
      "rotulo": "Comandante → Coronel"
    },
    {
      "de": "suth_victoria",
      "para": "suth_mars",
      "tipo": "mentoria",
      "rotulo": "mentora"
    },
    {
      "de": "suth_zero",
      "para": "suth_draguna",
      "tipo": "hierarquia",
      "rotulo": "Líder → General; criadora"
    },
    {
      "de": "suth_zero",
      "para": "suth_kirilia",
      "tipo": "hierarquia",
      "rotulo": "Kirilia responde à ZERO"
    },
    {
      "de": "suth_azula",
      "para": "suth_farron",
      "tipo": "hierarquia",
      "rotulo": "General → Coronel"
    },
    {
      "de": "suth_farron",
      "para": "suth_athermis",
      "tipo": "hierarquia",
      "rotulo": "Coronel → Representante"
    },
    {
      "de": "suth_zero",
      "para": "suth_azula",
      "tipo": "criacao",
      "rotulo": "criou Azula como experimento"
    },
    {
      "de": "suth_kyubei",
      "para": "suth_galantia",
      "tipo": "hierarquia",
      "rotulo": "foi subordinada de Galantia"
    },
    {
      "de": "suth_athena",
      "para": "suth_galantia",
      "tipo": "aliança",
      "rotulo": "lutaram ao lado da antiga Parteira na rebelião"
    },
    {
      "de": "suth_emphes",
      "para": "suth_galantia",
      "tipo": "aliança",
      "rotulo": "libertou Galantia e Athena de Amaranth"
    },
    {
      "de": "suth_emphes",
      "para": "suth_athena",
      "tipo": "aliança",
      "rotulo": "libertou Galantia e Athena de Amaranth"
    },
    {
      "de": "suth_kirilia",
      "para": "fate",
      "tipo": "rivalidade",
      "rotulo": "perdeu para Fate Sabato; depois a derrotou com estratégia e aliados"
    },
    {
      "de": "suth_farron",
      "para": "suth_athena",
      "tipo": "familia",
      "rotulo": "lutou contra a própria família na rebelião"
    }
  ],
  "genealogias": [
    {
      "id": "imperial",
      "titulo": "Linhagem imperial",
      "nos": [
        {
          "id": "velmira",
          "personagemId": "suth_velmira"
        },
        {
          "id": "emphes",
          "personagemId": "suth_emphes"
        }
      ],
      "ligacoes": [
        {
          "pais": [
            "velmira"
          ],
          "filho": "emphes",
          "tipo": "mãe e filha (Emphes criada em laboratório)"
        }
      ]
    },
    {
      "id": "bunis",
      "titulo": "Família Bunis",
      "nos": [
        {
          "id": "victoria",
          "personagemId": "suth_victoria"
        },
        {
          "id": "hujimo",
          "nome": "Hujimo Bunis",
          "nota": "Dossiê pendente"
        },
        {
          "id": "valeria",
          "personagemId": "suth_valeria"
        },
        {
          "id": "mars",
          "personagemId": "suth_mars"
        }
      ],
      "ligacoes": [
        {
          "pais": [
            "victoria",
            "hujimo"
          ],
          "filho": "valeria",
          "tipo": "filha adotiva"
        },
        {
          "pais": [
            "victoria"
          ],
          "filho": "mars",
          "tipo": "mentora (não é parentesco de sangue)",
          "tracejado": true
        }
      ]
    },
    {
      "id": "luz",
      "titulo": "Família da Luz",
      "nos": [
        {
          "id": "athena",
          "personagemId": "suth_athena"
        },
        {
          "id": "athermis",
          "personagemId": "suth_athermis"
        },
        {
          "id": "farron",
          "personagemId": "suth_farron"
        }
      ],
      "ligacoes": [
        {
          "pais": [
            "athena"
          ],
          "filho": "athermis",
          "tipo": "mãe e filha"
        },
        {
          "pais": [
            "athena"
          ],
          "filho": "farron",
          "tipo": "tia e sobrinha",
          "tracejado": true
        }
      ],
      "notas": [
        "Farron e Athermis são primas."
      ]
    },
    {
      "id": "criacoes",
      "titulo": "Criações e filiações",
      "nos": [
        {
          "id": "santa",
          "nome": "A Santa",
          "nota": "A confirmar se é a mesma pessoa que FATE, a Guardiã"
        },
        {
          "id": "mariacelis",
          "nome": "Maria Celis"
        },
        {
          "id": "kirilia",
          "personagemId": "suth_kirilia"
        },
        {
          "id": "galantia",
          "personagemId": "suth_galantia"
        },
        {
          "id": "kyubei",
          "personagemId": "suth_kyubei"
        },
        {
          "id": "draguna",
          "personagemId": "suth_draguna"
        },
        {
          "id": "zero",
          "personagemId": "suth_zero"
        },
        {
          "id": "kino",
          "nome": "Kino Kuni",
          "nota": "Antiga segunda em comando da Parteira"
        },
        {
          "id": "fate",
          "personagemId": "fate"
        },
        {
          "id": "azula",
          "personagemId": "suth_azula"
        }
      ],
      "ligacoes": [
        {
          "pais": [
            "santa",
            "mariacelis"
          ],
          "filho": "kirilia",
          "tipo": "filha"
        },
        {
          "pais": [
            "santa"
          ],
          "filho": "galantia",
          "tipo": "filha (segundo o documento de Suth)"
        },
        {
          "pais": [
            "kyubei"
          ],
          "filho": "draguna",
          "tipo": "mãe (segundo o documento de Suth)"
        },
        {
          "pais": [
            "zero"
          ],
          "filho": "draguna",
          "tipo": "criadora",
          "tracejado": true
        },
        {
          "pais": [
            "kino"
          ],
          "filho": "fate",
          "tipo": "criadora (laboratório)",
          "tracejado": true
        },
        {
          "pais": [
            "zero"
          ],
          "filho": "azula",
          "tipo": "criadora (experimento)",
          "tracejado": true
        }
      ]
    }
  ]
};

// Pessoas do reino Goethia (Tzar/Irmandades/generais, relações e as duas
// genealogias — família Rostnamov e as almas vinculadas a armas/armaduras).
// A Erin Genova aparece aqui pelo id já existente "erin" (Grupo C) — não tem
// ficha nova sendo criada pra ela, só o vínculo na estrutura/relações.
export const DADOS_PESSOAS_GOETHIA = {
  estrutura: {
    titulo: "Tzar, Irmandades e Generais de Goethia",
    grupos: [
      {
        id: "tzar", nome: "Tzar e Comando Direto", funcao: "Governo supremo de Goethia e as forças que respondem só a ele",
        membros: [
          { personagemId: "goethia_giovana", cargo: "Tzar de Goethia", ordem: 1 },
          { personagemId: "goethia_victor", cargo: "Comandante da Tropa Pessoal do Tzar", ordem: 2 },
          { personagemId: "goethia_mistake", cargo: "Comandante das Forças Especiais do Tzar", ordem: 3 },
        ],
      },
      {
        id: "tempestade", nome: "Irmandade da Tempestade", funcao: "Facção espiritual e mágica; forte influência espiritual, neutra politicamente",
        membros: [
          { personagemId: "erin", cargo: "A Santa de Goethia (figura espiritual suprema)", ordem: 1 },
          { personagemId: "goethia_krish", cargo: "Coordenadora — organiza e comanda a Irmandade na prática", ordem: 2 },
        ],
      },
      {
        id: "forja", nome: "Irmandade da Forja", funcao: "Controla a produção de armas de Goethia",
        membros: [
          { personagemId: "goethia_zed", cargo: "Espírito da Forja (cargo simbólico mais alto, anterior à própria Irmandade)", ordem: 1 },
          { personagemId: "goethia_suzane", cargo: "Supervisor da Irmandade da Forja · General de Libish", ordem: 2 },
          { personagemId: "goethia_paulao", cargo: "Alto-Artificer · discípulo de Zed", ordem: 3 },
        ],
      },
      {
        id: "generais", nome: "Generais Regionais", funcao: "Comandam o exército goethiano nas cidades-chave do reino",
        membros: [
          { personagemId: "goethia_skuld", cargo: "General Supremo de Goethia · General de Grande Goethia", ordem: 1 },
          { personagemId: "goethia_hildr", cargo: "General de Lavkhekh", ordem: 2 },
          { personagemId: "goethia_mustafar", cargo: "General de Krakovsk", ordem: 3 },
          { nomeLivre: "Aisha Zeke", cargo: "Diplomata da Irmandade dos Contos", ordem: 4, nota: "Dossiê pendente" },
        ],
      },
    ],
  },
  relacoes: [
    { de: "goethia_giovana", para: "goethia_skuld", tipo: "hierarquia", rotulo: "respeito tenso — Skuld não é leal a Giovana, mas tem senso de dever com o reino" },
    { de: "goethia_giovana", para: "goethia_zed", tipo: "alianca", rotulo: "vínculo por contrato, não por afeto" },
    { de: "goethia_giovana", para: "goethia_krish", tipo: "alianca", rotulo: "aliados políticos — compartilham a visão de um reino mais aberto" },
    { de: "goethia_giovana", para: "goethia_victor", tipo: "alianca", rotulo: "pacto de confiança mútua, não de subordinação" },
    { de: "goethia_giovana", para: "goethia_mistake", tipo: "hierarquia", rotulo: "lealdade total — Mistake o vê como sua razão de existir" },
    { de: "goethia_giovana", para: "goethia_paulao", tipo: "alianca", rotulo: "amigos de infância; protegido político do Tzar" },
    { de: "goethia_giovana", para: "goethia_mustafar", tipo: "alianca", rotulo: "ótima relação — Mustafar deve o posto de general a Giovana" },
    { de: "goethia_giovana", para: "suth_emphes", tipo: "alianca", rotulo: "plano de casamento político pra unir Goethia e Suth numa só superpotência" },
    { de: "goethia_krish", para: "goethia_victor", tipo: "familia", rotulo: "mãe e filha — cresceram afastadas, mas o vínculo de sangue nunca foi negado" },
    { de: "goethia_krish", para: "goethia_giovana", tipo: "rivalidade", rotulo: "desconfiança mútua, mas seguem juntas por respeito à Santa Erin" },
    { de: "goethia_zed", para: "goethia_suzane", tipo: "alianca", rotulo: "reforjou armadura e arma de Suzane, oferecendo paz às almas ali contidas" },
    { de: "goethia_zed", para: "goethia_paulao", tipo: "mentoria", rotulo: "mestre e mentor na arte da forja" },
    { de: "goethia_paulao", para: "goethia_suzane", tipo: "rivalidade", rotulo: "rivalidade acirrada, com respeito técnico mútuo" },
    { de: "goethia_hildr", para: "goethia_skuld", tipo: "alianca", rotulo: "respeito mútuo; divergem sobre a necessidade do conflito" },
    { de: "goethia_hildr", para: "goethia_mustafar", tipo: "alianca", rotulo: "respeita Mustafar, mas ainda vê ningens como \"outsiders\"" },
    { de: "goethia_mustafar", para: "goethia_skuld", tipo: "alianca", rotulo: "admira a força de Skuld, mas considera sua obsessão pela guerra perigosa" },
    { de: "erin", para: "goethia_giovana", tipo: "alianca", rotulo: "aliados diretos — hoje ela confia nele plenamente" },
    { de: "erin", para: "goethia_victor", tipo: "alianca", rotulo: "aliadas diretas" },
    { de: "erin", para: "goethia_paulao", tipo: "alianca", rotulo: "aliados diretos" },
    { de: "erin", para: "goethia_mistake", tipo: "alianca", rotulo: "aliados diretos" },
    { de: "erin", para: "kiryu", tipo: "alianca", rotulo: "aliada direta de Kiryu, do Grupo C" },
    { de: "erin", para: "fate", tipo: "rivalidade", rotulo: "rivalidade simbólica entre as Santas de Goethia e de Suth, criada pela população dos dois reinos" },
  ],
  genealogias: [
    {
      id: "rostnamov", titulo: "Família Rostnamov",
      nos: [
        { id: "mae_krish", nome: "Mãe de Krish (falecida)", nota: "Deu origem ao machado de fogo que Krish carrega até hoje." },
        { id: "krish", personagemId: "goethia_krish" },
        { id: "victor", personagemId: "goethia_victor" },
      ],
      ligacoes: [
        { pais: ["mae_krish"], filho: "krish", tipo: "mãe e filha" },
        { pais: ["krish"], filho: "victor", tipo: "mãe e filha" },
      ],
      notas: [
        "O irmão de Krish (fonte do machado de gelo) também é mencionado no dossiê, mas sem nome — não entra na árvore por falta de dado (é irmão de Krish, não ascendente nem descendente).",
        "Victor Elena cresceu afastada de Krish, criada por uma comunidade em Lavkhekh — mas o vínculo de sangue entre as duas nunca foi negado.",
      ],
    },
    {
      id: "almas_vinculadas", titulo: "Almas Vinculadas a Armas e Armaduras",
      nos: [
        { id: "esposa_suzane", nome: "Esposa de Suzane (falecida)", nota: "Sua alma habita a armadura de Suzane, reforjada por Zed." },
        { id: "filha_suzane", nome: "Filha de Suzane (falecida)", nota: "Sua alma habita o porrete de aço de Suzane." },
        { id: "suzane", personagemId: "goethia_suzane" },
        { id: "esposa_skuld", nome: "Esposa de Skuld (falecida)", nota: "Sua alma habita o colar de Skuld — a fonte da singularidade Ira da Santa." },
        { id: "skuld", personagemId: "goethia_skuld" },
        { id: "amigo_hildr", nome: "Antigo amigo de combate de Hildr (falecido)", nota: "Sua alma habita a espada de Hildr." },
        { id: "filha_hildr", nome: "Filha de Hildr (falecida)", nota: "Sua alma habita o escudo de Hildr." },
        { id: "hildr", personagemId: "goethia_hildr" },
      ],
      ligacoes: [
        { pais: ["esposa_suzane"], filho: "suzane", tipo: "alma vinculada à armadura", tracejado: true },
        { pais: ["filha_suzane"], filho: "suzane", tipo: "alma vinculada à arma", tracejado: true },
        { pais: ["esposa_skuld"], filho: "skuld", tipo: "alma vinculada ao colar (singularidade)", tracejado: true },
        { pais: ["amigo_hildr"], filho: "hildr", tipo: "alma vinculada à espada", tracejado: true },
        { pais: ["filha_hildr"], filho: "hildr", tipo: "alma vinculada ao escudo", tracejado: true },
      ],
      notas: [
        "Goethia tem uma tecnologia única de armas que incorporam almas — não é parentesco de sangue, por isso toda ligação aqui é tracejada.",
      ],
    },
  ],
};

// Pessoas do reino Hetalion (Conselho, Federações, relações) — ver
// pessoasReino.js pra como isso é semeado (reporPessoasDoReino) e exibido
// (aba "Pessoas" em WorldView). Todo personagemId aqui existe em
// HETALION_CHARACTERS_RAW ou é "kiryu" (Grupo C) — conferido em
// pessoasReino.render.test.js (varredura de ids). Sem genealogias: os
// dossiês recebidos não trazem dados de família suficientes pra montar uma
// árvore sem inventar parentesco.
export const DADOS_PESSOAS_HETALION = {
  estrutura: {
    titulo: "Conselho Executivo e as Quatro Federações de Hetalion",
    grupos: [
      {
        id: "coroa", nome: "Hetalion e a Sucessão", funcao: "Chefia de Estado cerimonial, mediação entre federações e última instância judicial",
        membros: [
          { nomeLivre: "Hetalion Prime", cargo: "Hetalion atual — chefe de Estado", ordem: 1, nota: "Dossiê pendente" },
          { nomeLivre: "Seguintes", cargo: "Sucessora oficial (filha de Prime)", ordem: 2, nota: "Dossiê pendente" },
        ],
      },
      {
        id: "federacao_vermelha", nome: "Federação Vermelha — Justiça e Memória", funcao: "Justiça histórica e tribunais militares",
        membros: [
          { personagemId: "hetalion_asana", cargo: "General da Federação Vermelha", ordem: 1 },
        ],
      },
      {
        id: "federacao_azul", nome: "Federação Azul — Lei e Ordem", funcao: "Aplicação da lei, investigação e repressão",
        membros: [
          { personagemId: "hetalion_shoebil", cargo: "General da Federação Azul", ordem: 1 },
          { personagemId: "hetalion_crikon", cargo: "Executor-Chefe das Forças Policiais", ordem: 2 },
        ],
      },
      {
        id: "federacao_branca", nome: "Federação Branca — Cultura e Fé", funcao: "Tradições, cultura nacional e supervisão dos ritos religiosos",
        membros: [
          { personagemId: "hetalion_hoshon", cargo: "General da Federação Branca · Sumo Mediador dos Rituais Nacionais", ordem: 1 },
        ],
      },
      {
        id: "federacao_negra", nome: "Federação Negra — Defesa e Militarismo", funcao: "Segurança interna e externa, braço armado e Força Unificada",
        membros: [
          { personagemId: "hetalion_jingen", cargo: "General da Federação Negra", ordem: 1 },
          { personagemId: "hetalion_emeaver", cargo: "Comandante das Forças Especiais", ordem: 2 },
        ],
      },
      {
        id: "grupo_a", nome: "Grupo A — Torneio da Academia de Omem", funcao: "Equipe reunida por Hetalion Seguintes para o torneio; por trás, o núcleo do plano político dela com Yurity e Crikon",
        membros: [
          { personagemId: "hetalion_yurity", cargo: "Comandante do Exército Vermelho · aliada próxima de Seguintes", ordem: 1 },
          { personagemId: "hetalion_valefor", cargo: "Sacerdote de Kronos · suporte discreto a Seguintes", ordem: 2 },
        ],
      },
    ],
  },
  relacoes: [
    { de: "hetalion_crikon", para: "hetalion_shoebil", tipo: "rivalidade velada", rotulo: "vê Shoebil como incompetente funcional, útil só por ser previsível e obediente" },
    { de: "hetalion_crikon", para: "hetalion_asana", tipo: "respeito", rotulo: "respeita sua coragem e pureza de propósito, ainda que ache sua impulsividade perigosa" },
    { de: "hetalion_crikon", para: "hetalion_jingen", tipo: "desconfiança", rotulo: "desconfia profundamente — sabe que Jingen pode perceber suas intenções se prestar atenção" },
    { de: "hetalion_crikon", para: "hetalion_hoshon", tipo: "desprezo", rotulo: "considera Hoshon um parasita político, manipulador incapaz de sujar as próprias mãos" },
    { de: "hetalion_emeaver", para: "hetalion_crikon", tipo: "amizade distante", rotulo: "amizade distante e respeito mútuo" },
    { de: "hetalion_emeaver", para: "hetalion_jingen", tipo: "hierarquia", rotulo: "relação funcional e de respeito como superior direto, sem envolvimento pessoal" },
    { de: "hetalion_emeaver", para: "kiryu", tipo: "amizade", rotulo: "amizade inesperada com Kiryu, de Maxis Power, construída em respeito tático" },
    { de: "hetalion_asana", para: "hetalion_shoebil", tipo: "tolerância impaciente", rotulo: "respeita a importância da Azul, mas não tem paciência com Shoebil — \"funcionária do mês em modo eterno\"" },
    { de: "hetalion_asana", para: "hetalion_jingen", tipo: "desconfiança", rotulo: "não entende nem confia — considera Jingen perigoso, instável e teatral demais" },
    { de: "hetalion_asana", para: "hetalion_hoshon", tipo: "distanciamento", rotulo: "evita contato sempre que possível; não se dá bem com a influência religiosa da Branca" },
    { de: "hetalion_jingen", para: "hetalion_shoebil", tipo: "desprezo", rotulo: "desprezo absoluto — vê Shoebil como \"um cão obediente da Prime\", sem autonomia ou pensamento crítico" },
    { de: "hetalion_jingen", para: "hetalion_asana", tipo: "respeito tático", rotulo: "reconhece a importância militar da Vermelha, trabalha com eles por necessidade, mas sem afeto" },
    { de: "hetalion_jingen", para: "hetalion_hoshon", tipo: "desinteresse", rotulo: "acha os religiosos da Branca pretensiosos e inúteis em campo de batalha" },
    { de: "hetalion_shoebil", para: "hetalion_asana", tipo: "parceria", rotulo: "boa relação — trabalham juntas em prisões de base histórica" },
    { de: "hetalion_shoebil", para: "hetalion_jingen", tipo: "tensão", rotulo: "tensa, por conta de operações da Negra na linha da ilegalidade" },
    { de: "hetalion_shoebil", para: "hetalion_hoshon", tipo: "indiferença", rotulo: "indiferente, a menos que algum processo burocrático a envolva" },
    { de: "hetalion_yurity", para: "hetalion_crikon", tipo: "aliança", rotulo: "o mais perto de amigo que ela consegue admitir — parceiro no plano de levar Seguintes ao poder" },
    { de: "hetalion_valefor", para: "hetalion_yurity", tipo: "colegas de Grupo A", rotulo: "sabe do plano secreto dela com Crikon; ainda não decidiu o que pensar, mas quer ver aonde vai" },
    { de: "hetalion_valefor", para: "hetalion_crikon", tipo: "aliança cautelosa", rotulo: "sabe do plano secreto dos dois; avalia por conta própria, pela primeira vez na vida" },
    { de: "hetalion_valefor", para: "hetalion_hoshon", tipo: "distanciamento", rotulo: "via Hoshon como seu superior e como tudo que precisava ser; hoje se afasta dessa visão" },
    { de: "hetalion_yurity", para: "hetalion_asana", tipo: "relação indefinida", rotulo: "Asana é General da Vermelha hoje; a relação com Yurity (filha da general anterior) ainda não foi definida — ver notas do mestre" },
  ],
  genealogias: [],
};

// Pessoas do reino Katalão (ver mundoDados.js pro conteúdo narrativo de cada
// casa — isto aqui é só a estrutura/árvores). Pessoas ligadas à Frontier
// (Otto, Isolde, Oruvel etc.) já têm dossiê completo no guia da cidade
// (FRONTIER/NPCS, mundoDados.js) e não são duplicadas aqui, só citadas.
// Nenhum membro usa `personagemId` — são todos nomes livres (lore, sem
// ficha de personagem jogável) — EXCETO o nó do Crikon na árvore dos
// Thulin, que referencia "hetalion_crikon" (a ficha dele já existe no
// Grupo Hetalion) e fica marcado `soMestre: true`: aparece no organograma
// só no modo GM, porque o que é segredo aqui não é a existência dele (a
// ficha já é pública no grupo Hetalion), é o vínculo de sangue com os
// Thulin — ver notasDoMestre do reino.
export const DADOS_PESSOAS_KATALAO = {
  estrutura: {
    titulo: "A coroa e as seis grandes casas de Katalão",
    grupos: [
      {
        id: "thulin", nome: "Família real Thulin", funcao: "A coroa — os Descendentes de MERC",
        membros: [
          { nomeLivre: "Nefarius Mercos Thulin", cargo: "Rei antigo, falecido", ordem: 1 },
          { nomeLivre: "Kranos Thulin", cargo: "Filho de Nefarius, casado com a Imperadora Deusa Karphel", ordem: 2 },
          { nomeLivre: "O rei atual", cargo: "Jovem, recém-casado, sem herdeiro", ordem: 3, nota: "Nome e parentesco com Nefarius ainda não definidos — ver notas do mestre." },
        ],
      },
      {
        id: "sehen", nome: "Casa Sehen", funcao: "Guardiões da capital e da família real, devotos de Dulahand",
        membros: [{ nomeLivre: "Baltazar Sehen", cargo: "Cabeça da casa", ordem: 1 }],
      },
      {
        id: "pendragon", nome: "Casa Pendragon", funcao: "Tecnologia de mana, devotos de Gigas",
        membros: [
          { nomeLivre: "Wyver Pendragon", cargo: "Cabeça da casa", ordem: 1 },
          { nomeLivre: "Lenvi Pendragon", cargo: "Filha de Wyver", ordem: 2 },
          { nomeLivre: "Van Pendragon", cargo: "Filho de Wyver", ordem: 3 },
          { nomeLivre: "Volaria Pendragon", cargo: "Filha de Lenvi, neta de Wyver", ordem: 4 },
          { nomeLivre: "Sir Flynn Mason", cargo: "Cavaleiro da Guarda Pendragon", ordem: 5, nota: "Dossiê completo no guia de Frontier (NPC)." },
        ],
      },
      {
        id: "duran", nome: "Casa Duran", funcao: "Cavaleiros nobres, a grande força militar de Katalão",
        membros: [
          { nomeLivre: "Yama Duran", cargo: "Cabeça da casa, filha de Vreston", ordem: 1 },
          { nomeLivre: "Vreston Duran", cargo: "Cavaleiro de Omem", ordem: 2 },
          { nomeLivre: "Darius Duran", cargo: "Coronel, desaparecido", ordem: 3, nota: "Possuído por Belzebu, desapareceu na árvore. Laço com Vreston a confirmar." },
        ],
      },
      {
        id: "ace", nome: "Casa Ace", funcao: "Experiências com os mortos e tecnologia de alma, devotos de Nekron",
        membros: [
          { nomeLivre: "Valefor Ace", cargo: "Arquimaga da alma, falecida", ordem: 1, nota: "Morreu em Steampoint." },
          { nomeLivre: "Vashi Spades Ace", cargo: "Filha de Valefor", ordem: 2, nota: "Herdeira possível de uma casa sem cabeça." },
        ],
      },
      {
        id: "magnum", nome: "Casa Magnum", funcao: "Inquisidores fora do reino, caçadores e batedores",
        membros: [{ nomeLivre: "Mozan Magnum", cargo: "Cabeça da casa, a Caçadora Escarlate", ordem: 1 }],
      },
      {
        id: "gotis", nome: "Casa Gotis", funcao: "Gestão interna da nobreza, diplomacia e pesquisa de relíquias",
        membros: [
          { nomeLivre: "Iris Gotis", cargo: "Cabeça da casa", ordem: 1 },
          { nomeLivre: "Krusland", cargo: "Nobre de casa menor", ordem: 2, nota: "Ligado a Pompeia; casa de origem a confirmar." },
        ],
      },
      {
        id: "brennard", nome: "Casa Brennard", funcao: "Vassala dos Pendragons — rege Frontier",
        membros: [
          { nomeLivre: "Lorde Otto Brennard", cargo: "Senhor de Frontier", ordem: 1, nota: "Dossiê completo no guia de Frontier (NPC)." },
          { nomeLivre: "Lady Isolde Brennard", cargo: "Herdeira", ordem: 2, nota: "Dossiê completo no guia de Frontier (NPC)." },
        ],
      },
      {
        id: "vinland", nome: "Casa Vinland", funcao: "Vassala dos Brennard",
        membros: [{ nomeLivre: "Chefia a definir", cargo: "—", ordem: 1, nota: "Casa nova no registro." }],
      },
      {
        id: "ishran", nome: "Casa Ishran", funcao: "Vassala dos Vinland",
        membros: [{ nomeLivre: "Chefia a definir", cargo: "—", ordem: 1, nota: "Casa nova no registro." }],
      },
      {
        id: "flumifogo", nome: "Casa Flumifogo", funcao: "Vassala dos Magnum — patrulha as estradas do norte",
        membros: [{ nomeLivre: "Sir Vasco Flumifogo", cargo: "Patrulheiro do norte", ordem: 1, nota: "Dossiê completo no guia de Frontier (NPC)." }],
      },
    ],
  },
  relacoes: [],
  genealogias: [
    {
      id: "thulin", titulo: "Família real Thulin",
      nos: [
        { id: "nefarius", nome: "Nefarius Mercos Thulin", nota: "Rei antigo, falecido." },
        { id: "kranos", nome: "Kranos Thulin", nota: "Casado com a Imperadora Deusa Karphel, de Amaranth." },
        { id: "rei_atual", nome: "O rei atual", nota: "Jovem, recém-casado, sem herdeiro. Parentesco com Nefarius a confirmar." },
        { id: "crikon_thulin", personagemId: "hetalion_crikon", soMestre: true },
      ],
      ligacoes: [
        { pais: ["nefarius"], filho: "kranos", tipo: "pai e filho" },
        { pais: ["nefarius"], filho: "rei_atual", tipo: "parentesco a confirmar", tracejado: true },
        { pais: ["nefarius"], filho: "crikon_thulin", tipo: "filho ilegítimo (segredo)", tracejado: true, soMestre: true },
      ],
    },
    {
      id: "pendragon", titulo: "Casa Pendragon",
      nos: [
        { id: "wyver", nome: "Wyver Pendragon", nota: "Cabeça da casa." },
        { id: "lenvi", nome: "Lenvi Pendragon", nota: "Filha de Wyver." },
        { id: "van", nome: "Van Pendragon", nota: "Filho de Wyver." },
        { id: "volaria", nome: "Volaria Pendragon", nota: "Filha de Lenvi, neta de Wyver." },
      ],
      ligacoes: [
        { pais: ["wyver"], filho: "lenvi", tipo: "pai e filha" },
        { pais: ["wyver"], filho: "van", tipo: "pai e filho" },
        { pais: ["lenvi"], filho: "volaria", tipo: "mãe e filha" },
      ],
    },
    {
      id: "duran", titulo: "Casa Duran",
      nos: [
        { id: "vreston", nome: "Vreston Duran", nota: "Cavaleiro de Omem." },
        { id: "yama", nome: "Yama Duran", nota: "Cabeça da casa, filha de Vreston." },
        { id: "darius", nome: "Darius Duran", nota: "Coronel desaparecido (possuído por Belzebu). Citou Yama como neta — laço com Vreston a confirmar." },
      ],
      ligacoes: [{ pais: ["vreston"], filho: "yama", tipo: "pai e filha" }],
    },
    {
      id: "ace", titulo: "Casa Ace",
      nos: [
        { id: "valefor_ace", nome: "Valefor Ace", nota: "Arquimaga da alma, morta em Steampoint." },
        { id: "vashi", nome: "Vashi Spades Ace", nota: "Filha de Valefor; herdeira possível de uma casa sem cabeça." },
      ],
      ligacoes: [{ pais: ["valefor_ace"], filho: "vashi", tipo: "mãe e filha" }],
    },
    {
      id: "vassalagem", titulo: "Cadeia de vassalagem das casas menores",
      nos: [
        { id: "h_pendragon", nome: "Casa Pendragon" },
        { id: "h_brennard", nome: "Casa Brennard" },
        { id: "h_vinland", nome: "Casa Vinland" },
        { id: "h_ishran", nome: "Casa Ishran" },
        { id: "h_magnum", nome: "Casa Magnum" },
        { id: "h_flumifogo", nome: "Casa Flumifogo" },
      ],
      ligacoes: [
        { pais: ["h_pendragon"], filho: "h_brennard", tipo: "suserano de", tracejado: true },
        { pais: ["h_brennard"], filho: "h_vinland", tipo: "suserano de", tracejado: true },
        { pais: ["h_vinland"], filho: "h_ishran", tipo: "suserano de", tracejado: true },
        { pais: ["h_magnum"], filho: "h_flumifogo", tipo: "suserano de", tracejado: true },
      ],
      notas: ["Vinland e Ishran ainda não têm chefia definida — por isso aparecem só como nó da casa, sem gente."],
    },
  ],
};

// Sementes de "pessoas do reino" (ver reporPessoasDoReino em pessoasReino.js)
// — Suth, Goethia, Hetalion e Katalão por agora; outro reino que ganhar esse
// formato entra aqui.
const SEMENTES_PESSOAS_REINO = [
  { reinoId: "suth", pessoas: DADOS_PESSOAS_SUTH },
  { reinoId: "goethia", pessoas: DADOS_PESSOAS_GOETHIA },
  { reinoId: "hetalion", pessoas: DADOS_PESSOAS_HETALION },
  { reinoId: "katalao", pessoas: DADOS_PESSOAS_KATALAO },
];

// Aplicado aqui (e não só na reposição do useEffect de carregamento) pelo
// mesmo motivo do Grupo Aurora/Suth em SEED_CHARACTERS: num app sem nada
// salvo ainda, `kingdoms` nasce direto de SEED_KINGDOMS (useState inicial) —
// sem isso, a aba "Pessoas" só apareceria depois de já existir um
// point-kingdoms salvo. reporPessoasDoReino é idempotente, então chamar aqui
// não duplica nada quando a reposição do useEffect rodar de novo depois.
export const SEED_KINGDOMS = reporPessoasDoReino(SEED_KINGDOMS_RAW, SEMENTES_PESSOAS_REINO);

export const SEED_GODS = [
  { id: "kronos", name: "Kronos", domain: "Tempo", description: "Divindade ligada à manipulação e ao domínio do tempo; seu templo em Katalão forma sacerdotisas-guerreiras como Boda. [Rascunho — refine comigo.]" },
  { id: "umbra", name: "Umbra", domain: "Proteção / Sombra", description: "Divindade das sombras e da proteção contra ameaças dimensionais; seus paladinos, como Mercúrio, defendem os reinos de incursões de outros planos. [Rascunho — refine comigo.]" },
  { id: "gigas", name: "Gigas", domain: "Força / Criação", description: "Divindade associada à força bruta e à criação material — ligada tanto a Almah quanto, em parte, à formação de Erin. [Rascunho — refine comigo.]" },
  { id: "uniao", name: "União", domain: "Vínculo / Comunhão", description: "Divindade dos laços emocionais e sociais entre os povos; abençoou pesquisas incomuns, como as de Vientra, por reconhecer boas intenções. [Rascunho — refine comigo.]" },
  { id: "dulahand", name: "Dulahand", domain: "Morte / Imortalidade", description: "Divindade ligada ao limiar entre vida e morte; padroeira de Rena e de sua regeneração extrema pelo sangue. [Rascunho — refine comigo.]" },
  { id: "thalia", name: "Thalia (Freya)", domain: "Beleza / Vínculo", description: "Divindade dupla de beleza e afeto, cultuada junto de Gigas por Kiryu. [Rascunho — refine comigo.]" },
  { id: "hetalion-deus", name: "Hetalion", domain: "Nação / República", description: "A própria divindade-nação, padroeira do povo e das quatro federações de Hetalion. [Rascunho — refine comigo.]" },
];

// Ordem de destaque do Grupo C na vitrine da capa: líder e sub-líder primeiro.
const GRUPO_C_ROLE = {
  almah: "Líder do Grupo C",
  kiryu: "Sub-líder do Grupo C",
};
const GRUPO_C_ORDER = ["almah", "kiryu", "fate", "boda", "leona", "ookami", "kutrefas", "vientra", "sombra", "rena", "erin", "minerva", "mercurio"];

// Conceito de GRUPO (mesa): cada personagem pertence a uma campanha. "c" é o
// Grupo C (a campanha principal), "aurora" é o Sidepoint, "suth" é a mesa do
// Império de Suth, "goethia" é a mesa do reino de Goethia, "hetalion" é a
// mesa da república federativa de Hetalion.
export const GRUPOS = [
  { id: "c", label: "Grupo C", subtitulo: "Cavaleiros de Omem · campanha principal", cor: BRASS },
  { id: "aurora", label: "Grupo Aurora", subtitulo: "Mercenários de Beltezu · mesa Sidepoint", cor: "#B5654A" },
  { id: "suth", label: "Grupo Suth", subtitulo: "Três Pilares do Império de Suth", cor: EMBER },
  { id: "goethia", label: "Grupo Goethia", subtitulo: "Tzar, Irmandades e generais de Goethia", cor: FACTION_SEAL["Goethia"] },
  { id: "hetalion", label: "Grupo Hetalion", subtitulo: "Generais e Executores das Quatro Federações", cor: FACTION_SEAL["Hetalion"] },
];

export const SEED_SAGAS = [
  {
    id: "saga_casamento",
    title: "O Casamento em Suth",
    status: "Concluída",
    summary: "O grupo viaja a Suth para um casamento real, mas a cerimônia é interrompida por um ataque conjunto de sete príncipes demoníacos (os Biocários) agindo ao lado da figura misteriosa Nafiras. No caos, o grupo enfrenta Leviathan em um domínio abissal. É revelado que cinco heróis do passado foram enviados para planos dimensionais chamados Horizontes, parte de um pacto firmado há quinze anos. O arco se encerra com desdobramentos políticos envolvendo a Deusa Imperatriz Karphel e a rival Hetalion Seguintes.",
  },
];

const SEED_OBJECTIVES = [
  {
    id: "obj_kante",
    title: "Chegar a Kante, em Maxis",
    status: "Ativo",
    description: "Kiryu e Almah viajam a Kante para visitar os pais de Kiryu e conhecer Jubei, sua tia biológica.",
  },
  {
    id: "obj_trem",
    title: "Buscar Erin e Fate em Belteguse",
    status: "Concluído",
    description: "O grupo atravessou Beltezu de trem até Belteguse para reunir Erin e Fate A Indomável antes de seguir viagem.",
  },
];

const emptyCharacter = () => ({
  id: `char_${Date.now()}`, name: "", epithet: "", race: "", faction: FACTIONS[0],
  affiliation: "", height: "", deity: "", weapon: "", traits: "", xp: 0, imageUrl: "", imagemPos: { y: 50, zoom: 1 },
  singularity: { name: "", level: "E", description: "" },
  attributes: {},
  statBase: { ...STAT_BASE_DEFAULTS },
  statTemp: { acerto: 0, defesa: 0, resistArmadura: 0, geral: 0 },
  statLinks: JSON.parse(JSON.stringify(DEFAULT_STAT_LINKS)),
  attacks: defaultAttacksForCharacter(),
  itens: { usaveis: [], principais: [], armadura: ["Armadura física"] },
  abilities: [],
  habilidadesFicha: { ativas: [], especial: [], racial: [], passivas: [], extras: [] },
  procs: [],
  raca: null,
  habilidadePrincipal: null,
  habilidadeSecundaria: null,
  disciplinaHumano: null,
  disciplinaExtraHumano: null,
  descritores: [],
  bonusGrauEscolha: {},
  bonusGrauEscolhaRaca: null,
  disciplinas: [null, null, null],
  visivelJogador: false,
  racialAbility: { name: "", description: "" },
  classes: [{ name: "", description: "" }, { name: "", description: "" }],
  grupo: "c",
  atributosGerais: { ...ATRIBUTOS_GERAIS_DEFAULT },
  proficiencias: { ...PROFICIENCIAS_DEFAULT },
  hp: { current: 3, max: 3 }, mp: { current: 3, max: 3 }, sp: { current: 3, max: 3 },
  history: "",
});

/* ---------------------------------------------------------------
   PEQUENOS COMPONENTES DE APOIO
----------------------------------------------------------------*/
// Retrato de personagem — componente único usado em todo lugar que desenha
// `character.imageUrl` (ficha aberta, cards da lista, Confronto, vitrine da
// capa), pra o enquadramento (`imagemPos: { y, zoom }`, ver withFichaDefaults)
// se comportar igual em todos eles. `y` (0 a 100) move objectPosition
// verticalmente; `zoom` > 1 amplia a imagem com transform scale, ancorado no
// mesmo ponto vertical — o contêiner precisa de overflow:hidden pra isso não
// vazar por fora da moldura. Sem imageUrl, ou se a imagem falhar ao carregar
// (onError), cai pro ícone de escudo com a cor da facção — nunca tela branca.
export function Retrato({ character, size, iconSize, borderRadius = 8, style, iconColor }) {
  const [erro, setErro] = useState(false);
  const imageUrl = character?.imageUrl;
  // Reseta o erro ao trocar de personagem/URL (ex: navegar pra ficha
  // adjacente) — sem isso, uma imagem quebrada anterior "contaminaria" a
  // próxima ficha mesmo com imageUrl válida, porque o componente não remonta.
  useEffect(() => { setErro(false); }, [imageUrl]);
  const mostrarImagem = !!imageUrl && !erro;
  const y = character?.imagemPos?.y ?? 50;
  const zoom = character?.imagemPos?.zoom ?? 1;
  const tamanho = size ? { width: size, height: size } : { width: "100%", height: "100%" };
  return (
    <div
      style={{
        ...tamanho, borderRadius, overflow: "hidden", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "#00000030", ...style,
      }}
    >
      {mostrarImagem ? (
        <img
          src={imageUrl}
          alt={character?.name || ""}
          onError={() => setErro(true)}
          style={{
            width: "100%", height: "100%", objectFit: "cover",
            objectPosition: `50% ${y}%`,
            transform: zoom > 1 ? `scale(${zoom})` : undefined,
            transformOrigin: `50% ${y}%`,
          }}
        />
      ) : (
        <ShieldHalf size={iconSize || (size ? Math.round(size * 0.55) : 24)} color={iconColor || FACTION_SEAL[character?.faction] || BRASS} />
      )}
    </div>
  );
}

// Dialog de confirmação genérico — por padrão é o de exclusão (ícone/cor de
// perigo, botão "Excluir"), mas aceita title/confirmLabel/icon/tone pra outras
// ações destrutivas ou importantes (ex: importar um backup, que substitui tudo).
function ConfirmDialog({ message, onConfirm, onCancel, title = "Confirmar exclusão", confirmLabel = "Excluir", icon: Icon = Trash2, tone = EMBER }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "#00000090", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20,
    }}>
      <div style={{
        background: PANEL_2, border: `1px solid ${tone}`, borderRadius: 8, padding: 22,
        maxWidth: 340, boxShadow: `0 0 30px #00000080`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <Icon size={16} color={tone} />
          <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1, color: tone, textTransform: "uppercase" }}>{title}</span>
        </div>
        <p style={{ fontSize: 13, color: PARCHMENT, lineHeight: 1.5, margin: "0 0 18px" }}>{message}</p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <Btn variant="ghost" onClick={onCancel}>Cancelar</Btn>
          <Btn onClick={onConfirm} style={{ background: tone, color: PARCHMENT, border: "none", fontWeight: 700 }}>
            <Icon size={13} /> {confirmLabel}
          </Btn>
        </div>
      </div>
    </div>
  );
}

// Selo pequeno com ícone + cor indicando se a habilidade afeta Ataque, Confirmação
// de Dano, Defesa ou Resistência — usado sempre perto da prioridade da habilidade.
function HabilidadeCategoriaBadge({ p }) {
  const cat = HABILIDADE_CATEGORIA_INFO[categoriaDaHabilidade(p)];
  const Icon = cat.icon;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: cat.color, fontWeight: 700 }}>
      <Icon size={11} color={cat.color} /> {cat.label}
    </span>
  );
}

function Seal({ grade, size = 34 }) {
  const color = GRADE_COLOR[grade] || tierColor(grade) || BRASS;
  return (
    <div
      style={{
        width: size, height: size, borderRadius: "50%",
        border: `2px solid ${color}`, color, background: "#FFFFFF",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: size * 0.4,
        boxShadow: `0 1px 4px #00000022`,
        flexShrink: 0,
      }}
    >
      {grade}
    </div>
  );
}

// `bonus`: quantos dos segmentos (de 6, F..A) vieram de uma habilidade de raça
// (já calculado — ver racasCatalogo.js: bonusAplicado, pós-teto). `grade` já
// vem como o grau EFETIVO (base + bônus) — a barra desenha a base em cinza/cor
// normal e só o pedaço do bônus em azul (BONUS_RACIAL_COR), pra mostrar de
// onde veio o crescimento sem esconder o grau final.
//
// `onChangeGrade` (14/10, mesmo dia — pedido do Pedro: "ajustar rápido
// arrastando a barrinha"): clicar ou arrastar na barra ajusta o grau BASE
// (o que fica salvo na ficha) direto, sem abrir o formulário. A interação
// mira sempre a barra INTEIRA como se fosse F..A (0 a 5 passos, igual a
// largura visual de 100%) e DESCONTA o `bonus` do ponto clicado antes de
// devolver — ou seja, o jogador arrasta pensando no grau TOTAL que quer ver
// (a barra mostra o total, igual sempre mostrou), e a função já calcula qual
// BASE produz esse total dado o bônus racial atual (que não muda ao
// arrastar). Com bonus=0 (o caso comum, sem bônus de raça) isso vira
// simplesmente "o grau onde cliquei", sem nenhuma sutileza. O <select> do
// formulário continua existindo do lado — arrasto é só um atalho, não troca
// a forma de guardar o dado.
function AttrBar({ label, grade, highlight, bonus = 0, onChangeGrade }) {
  const value = grauNumero(grade);
  const color = GRADE_COLOR[value] || BRASS;
  const baseValue = Math.max(0, value - bonus);
  const trackRef = useRef(null);
  const editavel = typeof onChangeGrade === "function";

  function aplicarNaPosicao(clientX) {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const alvoIdx = Math.round(ratio * (GRADE_ORDER.length - 1));
    const baseIdx = Math.max(0, Math.min(GRADE_ORDER.length - 1, alvoIdx - bonus));
    onChangeGrade(GRADE_ORDER[baseIdx]);
  }
  function handlePointerDown(e) {
    if (!editavel) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    aplicarNaPosicao(e.clientX);
  }
  function handlePointerMove(e) {
    if (!editavel || e.buttons !== 1) return;
    aplicarNaPosicao(e.clientX);
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}>
      {label && <span style={{ width: 100, fontSize: 12.5, color: PARCHMENT, letterSpacing: 0.3, fontFamily: "'Spectral', serif" }}>{label}</span>}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        title={editavel ? "Clique ou arraste pra ajustar o grau" : undefined}
        style={{
          flex: 1, height: 8, background: "#00000015", borderRadius: 4, border: `1px solid ${LINE}`, overflow: "hidden",
          position: "relative", cursor: editavel ? "ew-resize" : "default", touchAction: editavel ? "none" : undefined,
        }}
      >
        <div style={{ width: `${baseValue * 20}%`, height: "100%", background: `linear-gradient(90deg, ${color}99, ${color})`, transition: "width 0.4s ease" }} />
        {bonus > 0 && (
          <div
            title="Bônus de habilidade de raça"
            style={{
              position: "absolute", left: `${baseValue * 20}%`, top: 0, bottom: 0, width: `${bonus * 20}%`,
              background: `linear-gradient(90deg, ${BONUS_RACIAL_COR}99, ${BONUS_RACIAL_COR})`, transition: "width 0.4s ease, left 0.4s ease",
              pointerEvents: "none",
            }}
          />
        )}
      </div>
      <span style={{ width: 20, textAlign: "center", fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: highlight ? BRASS_BRIGHT : (bonus > 0 ? BONUS_RACIAL_COR : color), fontWeight: highlight || bonus > 0 ? 700 : 500 }}>{value}</span>
    </div>
  );
}

// HP, MP e SP são todos mostrados como bolinhas: preenchidas na cor do
// recurso até o "atual", cinzas dali até o "máximo" (o que já foi gasto).
// Clicável quando `onToggle` é passado (sempre que a ficha não é só-leitura):
// clicar numa bolinha VAZIA restaura na hora até ali (um clique só, igual
// MP/SP sempre funcionaram). Clicar numa bolinha CHEIA depende de `rachavel`:
// - MP/SP (rachavel ausente): esvazia/evapora na hora, um clique.
// - HP (rachavel: true): o primeiro clique só racha (aviso visual, nada
//   salvo ainda); o segundo clique na MESMA bolinha quebra de verdade (HP
//   cai até ali). Um clique na bolinha vazia de novo restaura — "pra
//   questões práticas", não é uma simulação de cura.
// `rachadas`/`pulso` são estado só deste componente (não vão pro character):
// cada chamada recebe `key={character.id + algo}` do painel de Recursos
// pra resetar sozinha ao trocar de personagem (sem isso, uma bolinha
// rachada "vazaria" de uma ficha pra outra ao navegar com Anterior/Próximo).
function dotsQuebradasPadrao(current, max) {
  // Convenção: sem informação de qual bolinha exata está vazia, assume as
  // últimas (max - current) — mesmo visual de sempre (cheias à esquerda).
  return new Set(Array.from({ length: Math.max(0, max - current) }, (_, k) => current + k));
}

// ---- visuais animados de HP/MP/SP (coração/líquido/gás) ------------------
// Paths/posições compartilhados pelos 3 visuais novos de ResourceDots
// (visual="coracao"|"liquido"|"gas"). Os clipPaths que esses paths usam
// (pt-clipL/pt-clipR/pt-clipOrb) são renderizados uma vez só pelo painel
// Recursos via <ResourceDotsDefs />.
const PT_HEART_PATH = "M24 42 C8 30 2 22 2 13 C2 6 7.5 2 13 2 C18 2 22 5 24 9 C26 5 30 2 35 2 C40.5 2 46 6 46 13 C46 22 40 30 24 42 Z";
const PT_CRACK_PATH = "M24 7 L20 16 L27 22 L21 30 L24 42";
const PT_WAVE_PATH = "M0 6 Q12 0 24 6 T48 6 T72 6 T96 6 V70 H0 Z";
const PT_SP_BLOB_SPOTS = [[10, 8], [26, 6], [4, 22], [24, 24], [14, 16], [18, 28]];
const PT_HP_ARIA = { full: "inteiro", crack: "rachado", broken: "quebrado" };
function ptRand(a, b) { return a + Math.random() * (b - a); }

// Definições SVG compartilhadas pelos 3 ResourceDots do painel Recursos
// (coração/líquido/gás) — um <svg> só, renderizado uma vez pelo painel.
export function ResourceDotsDefs() {
  return (
    <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <clipPath id="pt-clipL"><polygon points="-5,-5 24,-5 24,7 20,16 27,22 21,30 24,46 -5,46" /></clipPath>
        <clipPath id="pt-clipR"><polygon points="53,-5 24,-5 24,7 20,16 27,22 21,30 24,46 53,46" /></clipPath>
        <clipPath id="pt-clipOrb"><circle cx={24} cy={24} r={21} /></clipPath>
      </defs>
    </svg>
  );
}

export function ResourceDots({ label, resource, color, icon: Icon, onToggle, rachavel, verboEsvaziar = "esvaziar", visual }) {
  const max = Math.max(0, resource.max || 0);
  const current = Math.max(0, Math.min(resource.current ?? 0, max));
  const [quebradas, setQuebradas] = useState(() => dotsQuebradasPadrao(current, max));
  const [rachadas, setRachadas] = useState(() => new Set());
  const [pulso, setPulso] = useState(null);
  const ultimoCurrentRef = useRef(current);

  // Se o valor mudar por fora (ex.: botão "Restaurar MP e SP"), não por um
  // clique daqui, reseta pra convenção padrão — não dá pra saber qual
  // bolinha exata voltou.
  useEffect(() => {
    if (current !== ultimoCurrentRef.current) {
      setQuebradas(dotsQuebradasPadrao(current, max));
      setRachadas(new Set());
      ultimoCurrentRef.current = current;
    }
  }, [current, max]);

  function clicarBolinha(i) {
    if (!onToggle) return;
    setPulso(i);
    setTimeout(() => setPulso((p) => (p === i ? null : p)), 320);

    if (quebradas.has(i)) {
      // vazia -> restaura na hora (clique de novo)
      const novo = current + 1;
      setQuebradas((prev) => { const n = new Set(prev); n.delete(i); return n; });
      ultimoCurrentRef.current = novo;
      onToggle(novo);
      return;
    }
    if (!rachavel) {
      // MP/SP: um clique já esvazia/evapora essa bolinha
      const novo = current - 1;
      setQuebradas((prev) => new Set(prev).add(i));
      ultimoCurrentRef.current = novo;
      onToggle(novo);
      return;
    }
    if (rachadas.has(i)) {
      // já rachada -> esse clique quebra ESSA bolinha (não qualquer outra)
      const novo = current - 1;
      setRachadas((prev) => { const n = new Set(prev); n.delete(i); return n; });
      setQuebradas((prev) => new Set(prev).add(i));
      ultimoCurrentRef.current = novo;
      onToggle(novo);
      return;
    }
    // cheia e ainda não rachada -> 1º clique só racha (visual, não muda o valor)
    setRachadas((prev) => new Set(prev).add(i));
  }

  // ---- só usado pelos visuais novos (visual="coracao"|"liquido"|"gas") ----
  // reducedMotionRef só é lido dentro de efeitos/handlers (nunca no render),
  // porque este componente também é renderizado via react-dom/server em
  // teste, onde `window` não existe.
  const reducedMotionRef = useRef(false);
  useEffect(() => {
    try { reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* sem matchMedia — assume sem redução */ }
  }, []);

  const burstIdRef = useRef(0);
  const [bursts, setBursts] = useState([]); // [{ id, i, kind, pieces }] — estilhaços/gotas/fiapos temporários
  const [efeitoClasse, setEfeitoClasse] = useState({}); // { [i]: "pt-shake" | "pt-heal" | "pt-slosh" }
  const timeoutsRef = useRef([]);
  useEffect(() => () => { timeoutsRef.current.forEach(clearTimeout); timeoutsRef.current = []; }, []);

  function agendar(fn, ms) {
    timeoutsRef.current.push(setTimeout(fn, ms));
  }

  function marcarEfeito(i, cls, ms) {
    setEfeitoClasse((prev) => ({ ...prev, [i]: cls }));
    agendar(() => setEfeitoClasse((prev) => {
      if (prev[i] !== cls) return prev;
      const { [i]: _removido, ...resto } = prev;
      return resto;
    }), ms);
  }

  function estourarPecas(i, kind) {
    if (reducedMotionRef.current) return;
    const id = ++burstIdRef.current;
    let pieces, ms;
    if (kind === "shard") {
      pieces = Array.from({ length: 8 }, () => ({ dx: ptRand(-34, 34), dy: ptRand(20, 62), rot: ptRand(-260, 260) }));
      ms = 1000;
    } else if (kind === "drip") {
      pieces = Array.from({ length: 3 }, (_, k) => ({ ml: ptRand(-8, 8), delay: 0.05 + k * 0.1 }));
      ms = 600;
    } else {
      pieces = Array.from({ length: 4 }, (_, k) => ({ wx: ptRand(-22, 22), delay: k * 0.18 }));
      ms = 2000;
    }
    setBursts((prev) => [...prev, { id, i, kind, pieces }]);
    agendar(() => setBursts((prev) => prev.filter((b) => b.id !== id)), ms);
  }

  // Dispara as animações por TRANSIÇÃO do estado (crack/broken/vazio) —
  // tanto quando vem de um clique quanto quando o valor muda por fora
  // (ex.: dano resolvido em outro painel): compara contra o estado anterior
  // guardado neste ref, não contra a origem da mudança.
  const prevDotsRef = useRef({ quebradas, rachadas });
  useEffect(() => {
    if (!visual) { prevDotsRef.current = { quebradas, rachadas }; return; }
    const { quebradas: prevQ, rachadas: prevR } = prevDotsRef.current;
    for (let i = 0; i < max; i++) {
      const eraQuebrada = prevQ.has(i);
      const eraRachada = !eraQuebrada && prevR.has(i);
      const estaQuebrada = quebradas.has(i);
      const estaRachada = !estaQuebrada && rachadas.has(i);
      if (visual === "coracao") {
        if (!eraRachada && !eraQuebrada && estaRachada) marcarEfeito(i, "pt-shake", 400);
        else if (!eraQuebrada && estaQuebrada) estourarPecas(i, "shard");
        else if (eraQuebrada && !estaQuebrada) marcarEfeito(i, "pt-heal", 750);
        else if (eraRachada && !estaRachada && !estaQuebrada) marcarEfeito(i, "pt-heal", 750);
      } else if (visual === "liquido") {
        if (!eraQuebrada && estaQuebrada) { marcarEfeito(i, "pt-slosh", 700); estourarPecas(i, "drip"); }
      } else if (visual === "gas") {
        if (!eraQuebrada && estaQuebrada) estourarPecas(i, "wisp");
      }
    }
    prevDotsRef.current = { quebradas, rachadas };
  }, [quebradas, rachadas, max, visual]);

  const spEx = useMemo(() => Array.from({ length: max }, () => PT_SP_BLOB_SPOTS.map(() => ptRand(-18, 18))), [max]);

  function renderDot(i) {
    const Tag = onToggle ? "button" : "div";
    const extra = efeitoClasse[i] || "";

    if (!visual) {
      const cheia = !quebradas.has(i);
      const rachada = cheia && rachadas.has(i);
      return (
        <Tag
          key={i}
          type={onToggle ? "button" : undefined}
          onClick={onToggle ? () => clicarBolinha(i) : undefined}
          title={onToggle ? (cheia ? (rachavel ? (rachada ? "Clique pra quebrar" : "Clique pra rachar") : `Clique pra ${verboEsvaziar}`) : "Clique pra restaurar") : undefined}
          className={pulso === i ? "dot-pop" : ""}
          style={{
            width: 14, height: 14, borderRadius: "50%", padding: 0, position: "relative",
            background: cheia ? color : "#00000020",
            border: `1px solid ${cheia ? color : LINE}`,
            opacity: rachada ? 0.55 : 1,
            cursor: onToggle ? "pointer" : "default",
            transition: "background 0.22s ease, opacity 0.22s ease",
          }}
        >
          {rachada && (
            <svg viewBox="0 0 14 14" width={14} height={14} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              <polyline points="4,1 7,6 5,7 10,13" fill="none" stroke="#2B2116" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </Tag>
      );
    }

    if (visual === "coracao") {
      const estado = quebradas.has(i) ? "broken" : rachadas.has(i) ? "crack" : "full";
      return (
        <Tag
          key={i}
          type={onToggle ? "button" : undefined}
          className={`pt-orb pt-hp ${extra}`}
          data-s={estado}
          onClick={onToggle ? () => clicarBolinha(i) : undefined}
          title={onToggle ? (estado === "broken" ? "Clique pra restaurar" : estado === "crack" ? "Clique pra quebrar" : "Clique pra rachar") : undefined}
          aria-label={`${label} ${i + 1}: ${PT_HP_ARIA[estado]}`}
          style={{ cursor: onToggle ? "pointer" : "default" }}
        >
          <svg viewBox="0 0 48 46" className="pt-heart-svg" aria-hidden="true">
            <path className="pt-h-whole" d={PT_HEART_PATH} />
            <path className="pt-h-shine" d="M9 10 C7.5 12 7 15 8 18" />
            <g className="pt-h-half pt-L"><path d={PT_HEART_PATH} clipPath="url(#pt-clipL)" /></g>
            <g className="pt-h-half pt-R"><path d={PT_HEART_PATH} clipPath="url(#pt-clipR)" /></g>
            <path className="pt-h-crack" d={PT_CRACK_PATH} pathLength={100} />
          </svg>
          {bursts.filter((b) => b.i === i && b.kind === "shard").flatMap((b) =>
            b.pieces.map((p, k) => (
              <span key={`${b.id}-${k}`} className="pt-shard" style={{ "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--rot": `${p.rot}deg` }} />
            ))
          )}
        </Tag>
      );
    }

    if (visual === "liquido") {
      const cheia = !quebradas.has(i);
      return (
        <Tag
          key={i}
          type={onToggle ? "button" : undefined}
          className={`pt-orb pt-mp ${extra}`}
          data-full={String(cheia)}
          onClick={onToggle ? () => clicarBolinha(i) : undefined}
          title={onToggle ? (cheia ? `Clique pra ${verboEsvaziar}` : "Clique pra restaurar") : undefined}
          aria-label={`${label} ${i + 1}: ${cheia ? "cheio" : "vazio"}`}
          style={{ cursor: onToggle ? "pointer" : "default" }}
        >
          <svg viewBox="0 0 48 48" className="pt-orb-svg" aria-hidden="true">
            <circle className="pt-glass-bg" cx={24} cy={24} r={22} />
            <g clipPath="url(#pt-clipOrb)">
              <g className="pt-liquid" style={{ "--lv": cheia ? 1 : 0 }}>
                <g className="pt-wv pt-wv2"><path d={PT_WAVE_PATH} /></g>
                <g className="pt-wv"><path d={PT_WAVE_PATH} /></g>
              </g>
            </g>
            <circle className="pt-glass" cx={24} cy={24} r={22} />
            <path className="pt-glint" d="M11 16 A14 14 0 0 1 20 9" />
          </svg>
          {bursts.filter((b) => b.i === i && b.kind === "drip").flatMap((b) =>
            b.pieces.map((p, k) => (
              <span key={`${b.id}-${k}`} className="pt-drip" style={{ marginLeft: p.ml, animationDelay: `${p.delay}s` }} />
            ))
          )}
        </Tag>
      );
    }

    // visual === "gas"
    const cheia = !quebradas.has(i);
    const evaporando = bursts.some((b) => b.i === i && b.kind === "wisp");
    return (
      <Tag
        key={i}
        type={onToggle ? "button" : undefined}
        className={`pt-orb pt-sp ${evaporando ? "pt-evap" : ""} ${extra}`}
        data-full={String(cheia)}
        onClick={onToggle ? () => clicarBolinha(i) : undefined}
        title={onToggle ? (cheia ? `Clique pra ${verboEsvaziar}` : "Clique pra restaurar") : undefined}
        aria-label={`${label} ${i + 1}: ${cheia ? "cheio" : "vazio"}`}
        style={{ cursor: onToggle ? "pointer" : "default" }}
      >
        <svg viewBox="0 0 48 48" className="pt-orb-svg" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          <circle className="pt-ring" cx={24} cy={24} r={22} />
        </svg>
        <div className="pt-gas">
          {PT_SP_BLOB_SPOTS.map(([x, y], bi) => (
            <span key={bi} className="pt-blob" style={{ "--x": `${x}%`, "--y": `${y}%`, "--d": `${(2 + bi * 0.45).toFixed(2)}s`, "--i": bi, "--ex": `${(spEx[i]?.[bi] ?? 0).toFixed(0)}px` }} />
          ))}
        </div>
        {bursts.filter((b) => b.i === i && b.kind === "wisp").flatMap((b) =>
          b.pieces.map((p, k) => (
            <span key={`${b.id}-${k}`} className="pt-wisp" style={{ "--wx": `${p.wx}px`, animationDelay: `${p.delay}s` }} />
          ))
        )}
      </Tag>
    );
  }

  return (
    <div style={{ marginBottom: 8, "--hp": EMBER, "--mp": MP_COLOR, "--sp": SP_COLOR, "--bg": PANEL, "--muted": MUTED, "--ink": INK }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: MUTED, marginBottom: 4, fontFamily: "'IBM Plex Mono', monospace" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Icon size={12} color={color} /> {label}</span>
        <span>{current}/{max}</span>
      </div>
      <div style={{ display: "flex", gap: visual ? 6 : 4, flexWrap: "wrap", alignItems: "center" }}>
        {Array.from({ length: max }, (_, i) => renderDot(i))}
        {max === 0 && <span style={{ fontSize: 10, color: MUTED, fontStyle: "italic" }}>sem pontos</span>}
      </div>
    </div>
  );
}

function SectionTitle({ children, icon: Icon }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8, margin: "18px 0 10px",
      padding: "6px 12px", borderRadius: 4,
      background: `linear-gradient(100deg, ${PURPLE} 0%, ${PURPLE_LIGHT} 100%)`,
    }}>
      {Icon && <Icon size={14} color="#F0D98C" />}
      <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, letterSpacing: 1.5, textTransform: "uppercase", color: PURPLE_TEXT, margin: 0 }}>{children}</h3>
    </div>
  );
}

function Btn({ children, onClick, variant = "default", style, href, ...props }) {
  const base = {
    fontFamily: "'Cinzel', serif", fontSize: 12.5, letterSpacing: 0.6, padding: "8px 16px",
    borderRadius: 4, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6,
    border: `1px solid ${LINE}`, transition: "all 0.15s ease",
  };
  const variants = {
    default: { background: PANEL_2, color: PARCHMENT },
    primary: { background: `linear-gradient(180deg, ${BRASS_BRIGHT}, ${BRASS})`, color: INK, border: "none", fontWeight: 700 },
    danger: { background: "transparent", color: EMBER, border: `1px solid ${EMBER}66` },
    ghost: { background: "transparent", color: MUTED, border: "1px solid transparent" },
  };
  // Com `href`, vira um link com a mesma cara de botão (ex: abrir guia em nova aba).
  if (href) {
    return (
      <a href={href} onClick={onClick} style={{ ...base, textDecoration: "none", ...variants[variant], ...style }} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button onClick={onClick} style={{ ...base, ...variants[variant], ...style }} {...props}>
      {children}
    </button>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 11, color: MUTED, marginBottom: 4, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5 }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle = {
  width: "100%", background: "#FFFFFF", border: `1px solid ${LINE}`, borderRadius: 4,
  color: PARCHMENT, padding: "8px 10px", fontSize: 13.5, fontFamily: "'Spectral', serif",
  outline: "none",
};

/* ---------------------------------------------------------------
   DESCRITOR — selo + pop-up reutilizável (21/10, docs/descritores.json).
   Onde quer que um descritor apareça (habilidade de raça, magia, arma,
   armadura, item, ficha, texto de regra), passa por aqui em vez de um chip
   avulso. Abre no hover, no foco por teclado e no toque (obrigatório — o
   app é PWA); fecha com Esc, toque/clique fora ou perda de foco. Nunca sai
   da tela: mede o próprio tamanho depois de montado e clampa contra a
   viewport, preferindo abrir abaixo do selo e invertendo pra cima quando
   não cabe.
----------------------------------------------------------------*/
const STATUS_BADGE_INFO = {
  Etiqueta: { label: "Etiqueta", cor: MUTED },
  "Em espera": { label: "Em espera", cor: BRASS_BRIGHT },
  Futuro: { label: "Futuro", cor: PURPLE },
};

// Abre a aba "Descritores" focando um id — ver App (listener do evento) e
// DescritoresView (quem rola até o cartão e aplica o destaque).
function abrirNaAbaDescritores(id) {
  window.dispatchEvent(new CustomEvent("point:abrir-descritor", { detail: { id } }));
}

function DescritorPopup({ id, descritor, n, interno, anchorRef, popupRef, onFechar, idPopup }) {
  const [coords, setCoords] = useState(null);

  useLayoutEffect(() => {
    const trigger = anchorRef.current;
    const popup = popupRef.current;
    if (!trigger || !popup) return;
    const margem = 8;
    const tRect = trigger.getBoundingClientRect();
    const pRect = popup.getBoundingClientRect();
    let top = tRect.bottom + margem;
    if (top + pRect.height > window.innerHeight - margem) {
      const topCima = tRect.top - pRect.height - margem;
      top = topCima >= margem ? topCima : Math.max(margem, window.innerHeight - pRect.height - margem);
    }
    let left = tRect.left;
    if (left + pRect.width > window.innerWidth - margem) left = window.innerWidth - pRect.width - margem;
    if (left < margem) left = margem;
    setCoords({ top, left });
  }, [anchorRef]);

  const status = descritor ? STATUS_BADGE_INFO[descritor.status] : null;
  return createPortal(
    <div
      ref={popupRef}
      id={idPopup}
      role="tooltip"
      style={{
        position: "fixed", top: coords?.top ?? -9999, left: coords?.left ?? -9999,
        visibility: coords ? "visible" : "hidden", zIndex: 4000, maxWidth: 300,
        background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8,
        boxShadow: "0 6px 18px #00000040", padding: "10px 12px", fontFamily: "'Spectral', serif",
      }}
      onMouseEnter={() => onFechar.cancelar()}
      onMouseLeave={() => onFechar.agendar()}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: BRASS_BRIGHT, fontWeight: 700 }}>
          {descritor ? (n != null ? `${descritor.nome} ${n}` : descritor.nome) : interno.label}
        </span>
        {status && (
          <span style={{ fontSize: 9, fontFamily: "'IBM Plex Mono', monospace", color: status.cor, border: `1px solid ${status.cor}88`, borderRadius: 10, padding: "1px 6px", whiteSpace: "nowrap" }}>
            {status.label}
          </span>
        )}
      </div>
      {descritor && (
        <div style={{ fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.4, marginBottom: 4, textTransform: "uppercase" }}>
          {descritor.tipo}
        </div>
      )}
      <div style={{ fontSize: 12, color: INK, lineHeight: 1.4, marginBottom: descritor ? 4 : 0 }}>
        {descritor ? textoComN(descritor.resumo, n) : interno.descricao}
      </div>
      {descritor && (
        <div style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.4, marginBottom: 6 }}>
          {textoComN(descritor.regra, n)}
        </div>
      )}
      {descritor && (
        <button
          type="button"
          onClick={() => { onFechar.imediato(); abrirNaAbaDescritores(descritor.id); }}
          style={{ background: "none", border: "none", padding: 0, font: "inherit", fontSize: 11, color: "#2F6D61", borderBottom: "1px dotted #2F6D61", cursor: "pointer" }}
        >
          Ver na aba Descritores
        </button>
      )}
    </div>,
    document.body,
  );
}

function Descritor({ token, id, n: nProp }) {
  const reactId = useId();
  const idPopup = `descritor-popup-${reactId}`;
  const [aberto, setAberto] = useState(false);
  const anchorRef = useRef(null);
  const popupRef = useRef(null);
  const fecharTimeoutRef = useRef(null);

  let descritor = null;
  let n = nProp ?? null;
  let interno = null;
  if (token) {
    const resolvido = resolverDescritorToken(token);
    if (resolvido) { descritor = resolvido.descritor; n = resolvido.n; }
    else interno = DESCRITORES_INTERNOS[token] || null;
  } else if (id) {
    descritor = DESCRITORES_POR_ID[id] || null;
  }

  const agendar = () => {
    clearTimeout(fecharTimeoutRef.current);
    fecharTimeoutRef.current = setTimeout(() => setAberto(false), 150);
  };
  const cancelar = () => clearTimeout(fecharTimeoutRef.current);
  const abrir = () => { cancelar(); setAberto(true); };
  const fecharImediato = () => { cancelar(); setAberto(false); };

  useEffect(() => {
    if (!aberto) return;
    function onKeyDown(e) { if (e.key === "Escape") fecharImediato(); }
    function onPointerDown(e) {
      if (anchorRef.current?.contains(e.target) || popupRef.current?.contains(e.target)) return;
      fecharImediato();
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  if (!descritor && !interno) return <span>{token || id}</span>;

  const corSelo = descritor ? corPorTipoDescritor(descritor.tipo) : MUTED;
  const rotulo = descritor ? (n != null ? `${descritor.nome} ${n}` : descritor.nome) : interno.label;

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-describedby={aberto ? idPopup : undefined}
        onMouseEnter={abrir}
        onMouseLeave={agendar}
        onFocus={abrir}
        onBlur={agendar}
        onClick={(e) => { e.stopPropagation(); setAberto((v) => !v); }}
        style={{
          display: "inline", border: "none", background: `${corSelo}14`, color: corSelo,
          font: "inherit", fontWeight: 600, borderRadius: 4, padding: "0 4px", margin: "0 1px",
          borderBottom: `1px dotted ${corSelo}`, boxShadow: `0 1px 2px #00000022`, cursor: "help",
        }}
      >
        {rotulo}
      </button>
      {aberto && (
        <DescritorPopup
          id={id} descritor={descritor} n={n} interno={interno} anchorRef={anchorRef} popupRef={popupRef} idPopup={idPopup}
          onFechar={{ agendar, cancelar, imediato: fecharImediato }}
        />
      )}
    </>
  );
}

// Aplica marcarDescritoresNoTexto num texto corrido e devolve JSX — strings
// continuam strings, os trechos reconhecidos (linkEmTextoLivre, inicial
// maiúscula como no glossário) viram <Descritor>. Usado nos textos de
// habilidade/magia/regra em vez do texto puro, sem mudar o texto em si.
function TextoComDescritores({ texto, style }) {
  if (!texto) return null;
  const partes = marcarDescritoresNoTexto(texto);
  return (
    <span style={style}>
      {partes.map((parte, i) =>
        typeof parte === "string"
          ? <React.Fragment key={i}>{parte}</React.Fragment>
          : <Descritor key={i} id={parte.descritorId} n={parte.n} />
      )}
    </span>
  );
}

/* ---------------------------------------------------------------
   FICHA — visualização completa + rolador de dados
----------------------------------------------------------------*/
function StatBlock({ character }) {
  const caixa = { background: "#00000030", border: `1px solid ${LINE}`, borderRadius: 6, padding: "8px 10px", textAlign: "center" };
  const rotulo = { fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, textTransform: "uppercase" };
  const numero = { fontFamily: "'Cinzel', serif", fontSize: 20, color: BRASS_BRIGHT, fontWeight: 700 };
  const detalhe = { fontSize: 9, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" };
  const sinal = (n) => (n >= 0 ? `+${n}` : `${n}`);

  return (
    <div>
      <div style={{ fontSize: 10, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>Acerto (por tipo de ataque)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 12 }}>
        {ACERTOS_POR_TIPO.map((e) => {
          const { total, doAtributo, daProficiencia } = computeAcertoTipo(character, e);
          const grauAttr = e.attr ? getAttrGrade(character, e.attr) ?? 1 : null;
          const grauProf = character?.proficiencias?.[e.prof] ?? 1;
          const nomeProf = PROFICIENCIAS_LIST.find((p) => p.key === e.prof)?.label || e.prof;
          return (
            <div key={e.key} style={caixa}>
              <div style={rotulo}>{e.label}</div>
              <div style={numero}>{sinal(total)}</div>
              <div style={detalhe}>
                {e.attr
                  ? `Destreza ${grauAttr} ${sinal(doAtributo)} · ${nomeProf} ${grauProf} ${sinal(daProficiencia)}`
                  : `${nomeProf} ${grauProf} ${sinal(daProficiencia)} · sem atributo`}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ fontSize: 10, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>Defesa e Resistências</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {STAT_LIST.map((st) => {
          const usaGrau = STAT_USA_GRAU_CHEIO.has(st.key);
          const profKey = STAT_PROF_LINK[st.key];
          const nomeProf = profKey ? PROFICIENCIAS_LIST.find((p) => p.key === profKey)?.label : null;
          return (
            <div key={st.key} style={caixa}>
              <div style={rotulo}>{st.label}</div>
              <div style={numero}>{computeStat(character, st.key)}</div>
              {usaGrau && (
                <div style={detalhe}>
                  2 + Vigor {character?.atributosGerais?.vigor ?? 1} + {nomeProf} {character?.proficiencias?.[profKey] ?? 1}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AbilityCategoryList({ title, items }) {
  if (!items || items.length === 0) return null;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, marginBottom: 6, textTransform: "uppercase" }}>{title}</div>
      {items.map((ab, i) => (
        <div key={i} style={{ marginBottom: 8, paddingLeft: 10, borderLeft: `2px solid ${LINE}` }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: PARCHMENT }}>
            {ab.name} {ab.custo && <span style={{ color: MUTED, fontWeight: 400, fontSize: 11 }}>({ab.custo})</span>}
          </div>
          {ab.description && <div style={{ fontSize: 12, color: MUTED, lineHeight: 1.4 }}>{ab.description}</div>}
          {ab.tecnica && <div style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.4, fontStyle: "italic" }}>{ab.tecnica}</div>}
        </div>
      ))}
    </div>
  );
}

// Card retangular de um ataque — usado na ficha (só exibição) e no Confronto (clicável,
// dispara a rolagem quando onClick é passado).
// Mostra um ataque físico do catálogo/ficha (docs/SISTEMA_MAGIA.md): dados do
// pool (Atributo + Proficiência + ajuste da arma), feridas e descritores.
//
// 14/10 (mais tarde, pedido do Pedro: "quando uma habilidade de disciplina
// for um ataque ou habilidade, que ela apareça nos ataques"): também aceita
// uma magia OFENSIVA equipada numa disciplina, marcada com `atk.magiaId` —
// nesse caso os dados vêm de diceAtaqueMagico (Base mágica + Ofícios
// Mágicos, a mesma fonte padrão da aba "Magia") em vez de diceAtaqueFisico,
// e mostra o custo em MP no lugar do Atributo/Proficiência. Esses cards só
// aparecem no painel "Ataques" pra CONFERÊNCIA/visão geral (sem onClick,
// igual os físicos ali) — a conjuração de verdade (com escolha de fonte do
// pool e mana extra) continua acontecendo só na aba "Magia" do painel Teste.
function AttackCard({ atk, onClick, selected, character }) {
  const ehMagia = !!atk.magiaId;
  const tipoInfo = TIPOS_ATAQUE[atk.tipo] || TIPOS_ATAQUE.marcial;
  const profInfo = atk.profKey ? PROFICIENCIAS_LIST.find((p) => p.key === atk.profKey) : null;
  const atributoKey = atk.atributoKey || tipoInfo.atributoKey || "destreza";
  const atributoInfo = ATRIBUTOS_GERAIS_LIST.find((a) => a.key === atributoKey);
  const Wrapper = onClick ? "button" : "div";

  const atributoGrade = character ? getAttrGrade(character, atributoKey) : null;
  const profGrade = character && atk.profKey ? character.proficiencias?.[atk.profKey] : null;
  const totalDice = ehMagia
    ? (character ? diceAtaqueMagico(character, atk.custoMp || 0, atk.custoMp || 0, "inteligencia", atk.ajusteDados || 0) : null)
    : (character
        ? diceAtaqueFisico(character, atributoKey, atk.profKey, atk.ajusteDados || 0)
        : grauNumero(atributoGrade) + grauNumero(profGrade) + (atk.ajusteDados || 0));
  const descritoresEfetivos = character ? descritoresEfetivosDoAtaque(character, atk) : (atk.descritores || []);

  function MiniStat({ label, value, sub }) {
    return (
      <div style={{ textAlign: "center", minWidth: 44 }}>
        <div style={{ fontSize: 8, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{label}</div>
        <div style={{ fontSize: 14, color: BRASS_BRIGHT, fontFamily: "'Cinzel', serif" }}>{value}</div>
        {sub && <div style={{ fontSize: 7.5, color: MUTED }}>{sub}</div>}
      </div>
    );
  }

  return (
    <Wrapper
      onClick={onClick}
      style={{
        display: "block", width: "100%", textAlign: "left", cursor: onClick ? "pointer" : "default",
        background: selected ? `${BRASS}22` : PANEL_2, border: `1px solid ${selected ? BRASS_BRIGHT : LINE}`,
        borderRadius: 8, padding: 12, fontFamily: "inherit",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT }}>{atk.nome || "—"}</span>
        <span style={{ fontSize: 9.5, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase" }}>{ehMagia ? "Mágico (disciplina)" : tipoInfo.label}</span>
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <MiniStat
          label="DADOS"
          value={totalDice != null ? `${totalDice}d10` : "—"}
          sub={ehMagia ? "Base + Int + MO" : (character ? `${atributoInfo?.label[0] || ""}${grauNumero(atributoGrade)}${profInfo ? ` + ${profInfo.label[0]}${grauNumero(profGrade)}` : ""}${atk.ajusteDados ? ` ${atk.ajusteDados > 0 ? "+" : ""}${atk.ajusteDados}` : ""}` : null)}
        />
        <MiniStat label="FERIDAS" value={atk.feridas ?? 1} />
        {ehMagia && <MiniStat label="CUSTO" value={`${atk.custoMp ?? 0} MP`} />}
      </div>

      <div style={{ fontSize: 10.5, color: MUTED, lineHeight: 1.4, marginTop: 8, paddingTop: 8, borderTop: `1px solid ${LINE}` }}>
        {ehMagia
          ? "Base mágica (2d10 + mana extra) + atributo à escolha (na aba Magia; aqui, Inteligência) + Magia Ofensiva, sucesso 6+ (7+ contra Blindado, exceto Perfurante)"
          : `${atributoInfo?.label || "Destreza"}${profInfo ? ` + ${profInfo.label}` : ""}, sucesso 6+ (7+ contra Blindado, exceto Perfurante)`}
      </div>
      {descritoresEfetivos.length > 0 && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6, fontSize: 11 }}>
          {descritoresEfetivos.map((id) => <Descritor key={id} token={id} />)}
        </div>
      )}
      {atk.descricao && <div style={{ fontSize: 10.5, color: MUTED, marginTop: 4, fontStyle: "italic" }}>{atk.descricao}</div>}
    </Wrapper>
  );
}

// Caixa genérica usada nas duas tabelas de 3 colunas da ficha (Raça/Classes e
// Habilidades Passivas de Combate) — mostra vazio/preenchido de forma consistente.
// Com `Icon`, o símbolo vem grande (56px) do lado direito, ocupando o espaço
// vazio que sobrava ao lado do texto — card sem Icon (Classes, Habilidades
// Passivas) continua só com a coluna de texto, sem buraco. `efeito` é sempre
// em INK (preto), nunca na cor da habilidade — a cor do texto em cima de um
// fundo já tingido com a mesma cor ficava difícil de ler.
// Cartão de habilidade de arquétipo (04/11, docs/revisao/ATUALIZACAO_04-11.md
// tarefa 4): nome, tipo, custo, descritores, texto e a tag geral/única/
// compartilhada — tudo vindo de data/arquetipos.json. Com `onUsar`, mostra o
// botão que desconta o custo (MP/SP) ou marca "usada na cena" (1x por cena).
// Nenhum efeito de combate é aplicado: só custo e uso.
const TAG_HABILIDADE_ARQUETIPO = {
  geral: { label: "Geral", cor: PURPLE },
  unica: { label: "Única", cor: BRASS },
  compartilhada: { label: "Compartilhada", cor: "#2F8577" },
};
function CartaoHabilidadeArquetipo({ h, usada, gratis, podeUsar, onUsar }) {
  const tag = TAG_HABILIDADE_ARQUETIPO[h.tag || tagDaHabilidade(h)];
  const custo = h.custoInfo || custoDaHabilidade(h.custo);
  const temDescritores = h.descritores && h.descritores !== "—";
  return (
    <div style={{ padding: 10, borderRadius: 8, background: usada ? "#00000018" : "#00000008", border: `1px solid ${LINE}`, opacity: usada ? 0.7 : 1 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: PARCHMENT }}>{h.nome}</span>
        <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>{h.tipo} · {h.custo}</span>
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", margin: "4px 0", fontSize: 10 }}>
        {tag && <span title={h.origem} style={{ padding: "1px 7px", borderRadius: 10, border: `1px solid ${tag.cor}`, color: tag.cor }}>{tag.label}</span>}
        {h.tag === "compartilhada" && <span style={{ color: MUTED }}>{h.origem}</span>}
        {temDescritores && <span style={{ color: MUTED }}>Descritores: {h.descritores}</span>}
      </div>
      <div style={{ fontSize: 11, color: PARCHMENT, lineHeight: 1.45 }}><TextoComDescritores texto={h.texto} /></div>
      {onUsar && (
        <div style={{ marginTop: 6 }}>
          <Btn onClick={onUsar} disabled={!podeUsar} style={{ fontSize: 10.5, padding: "3px 10px" }}>
            {gratis ? `Usar (grátis — 1ª vez ${custo.primeiraGratis === "turno" ? "do turno" : "da cena"})` : custo.porCena && (custo.mp || custo.sp) ? (usada ? "Usada na cena" : `Usar (−${custo.mp || custo.sp} ${custo.mp ? "MP" : "SP"}, 1x por cena)`) : custo.porCena ? (usada ? "Usada na cena (desmarcar)" : "Usar (1x por cena)") : custo.mp ? `Usar (−${custo.mp} MP)` : custo.sp ? `Usar (−${custo.sp} SP)` : "Usar"}
          </Btn>
        </div>
      )}
    </div>
  );
}

// 02/12 (Pedro): no cartão da disciplina na ficha, a PASSIVA em destaque
// (todas as disciplinas: ofícios, Magia Inata e arquétipos) e, abaixo, em
// menos destaque, os ganhos de proficiência (+ recurso dos arquétipos).
function partesDaDisciplina(def, slot) {
  if (!def) return null;
  const rotulo = (k) => PROFICIENCIAS_LIST.find((p) => p.key === k)?.label || k;
  const escolha = slot?.escolhaCombate
    ? `+1 grau em ${rotulo(slot.escolhaCombate)} (escolha de Combate)`
    : "escolha de Combate ainda não feita";
  if (def.tipo === "oficio-magico") {
    const passiva = def.id === "oficio-magias-de-guerra" && slot?.passivaAnterior
      ? `Passiva (anterior): ${PASSIVA_POR_OFICIO["oficio-magias-de-guerra"].alternativa.texto}`
      : textoDaPassivaDoOficio(def.id);
    const fixas = (BONUS_GRAU_POR_OFICIO[def.id] || []).map((b) => rotulo(b.chave)).join(", ");
    return { passiva, ganhos: `Proficiências: ${fixas} (+1 grau cada, teto 3) · ${escolha}.` };
  }
  if (def.tipo === TIPO_DISCIPLINA_ARQUETIPO) {
    const v = getVariacaoPorId(def.id);
    const fixas = (BONUS_GRAU_POR_ARQUETIPO[def.id] || []).map((b) => rotulo(b.chave)).join(", ");
    return { passiva: v?.passiva ? `Passiva: ${v.passiva}` : null, ganhos: `Proficiências: ${fixas} (+1 grau cada, teto 3) · ${escolha}.${v?.recurso ? ` Recurso: ${v.recurso}.` : ""}` };
  }
  if (def.id === "magia-inata") {
    return { passiva: "Passiva: +1 MP máximo e +1d10 extra em todas as rolagens de magia (não conta como ofício mágico, não dá proficiências fixas nem passiva de ofício).", ganhos: `Proficiências: ${escolha} (teto 3).` };
  }
  return { passiva: null, ganhos: `${escolha}. ${def.bonusTexto || ""}` };
}
function CorpoDaDisciplina({ def, slot, extra }) {
  const partes = partesDaDisciplina(def, slot);
  if (!partes) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {partes.passiva && (
        <div data-disciplina-passiva style={{ fontSize: 12.5, color: PARCHMENT, lineHeight: 1.5, fontWeight: 500, padding: "6px 8px", borderRadius: 6, background: `${PURPLE}10`, borderLeft: `3px solid ${PURPLE}` }}>
          <TextoComDescritores texto={partes.passiva} />
        </div>
      )}
      <div data-disciplina-ganhos style={{ fontSize: 10, color: MUTED, lineHeight: 1.4 }}>{partes.ganhos}{extra ? ` ${extra}` : ""}</div>
    </div>
  );
}

// 02/12: cartão de habilidade passiva de ofício (Alquimia): nome, "Passiva ·
// natureza", descritores, ferimentos, custo de preparo, descritivo e o
// controle (equipar / preparar).
function CartaoHabilidadePassivaOficio({ nome, natureza, descritoresTexto, chips = [], ferimentos, custo, texto, controle, apagado = false }) {
  return (
    <div style={{ padding: 10, borderRadius: 8, background: "#00000008", border: `1px solid ${LINE}`, opacity: apagado ? 0.6 : 1 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, fontWeight: 700, color: PARCHMENT }}>{nome}</span>
        <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>Passiva{natureza ? ` · ${natureza}` : ""}</span>
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center", margin: "4px 0", fontSize: 10 }}>
        {chips.length > 0
          ? chips.map((id) => <Descritor key={id} token={id} />)
          : (descritoresTexto && descritoresTexto !== "—" ? <span style={{ fontSize: 10.5, color: MUTED }}>{descritoresTexto}</span> : null)}
        {ferimentos && ferimentos !== "—" && <span style={{ fontSize: 10, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>· ferimentos: {ferimentos}</span>}
      </div>
      <div style={{ fontSize: 11, color: PARCHMENT, lineHeight: 1.45 }}><TextoComDescritores texto={texto} /></div>
      {custo && <div style={{ fontSize: 9.5, color: MUTED, marginTop: 4, fontStyle: "italic" }}>Preparo: {custo}</div>}
      {controle && <div style={{ marginTop: 6 }}>{controle}</div>}
    </div>
  );
}

function SlotBox({ etiqueta, cor, Icon, titulo, subtitulo, corpo, corpoNode, efeito, vazio, onClick, acao }) {
  const clicavel = !!onClick;
  const corIcone = vazio ? MUTED : cor;
  return (
    <div
      onClick={onClick}
      style={{
        background: vazio ? "#00000012" : `${cor}12`,
        border: `1px solid ${vazio ? LINE : `${cor}88`}`,
        borderLeft: vazio ? undefined : `4px solid ${cor}`,
        borderRadius: 8, padding: 12, minHeight: 104,
        cursor: clicavel ? "pointer" : "default",
        display: "flex", alignItems: "stretch", gap: 10,
        transition: "border-color .15s",
      }}
      title={clicavel ? (vazio ? "Clique pra escolher uma habilidade" : "Clique pra trocar ou remover") : undefined}
    >
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
          <span style={{ fontSize: 9, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.8, textTransform: "uppercase", color: vazio ? MUTED : cor }}>
            {etiqueta}
          </span>
          {acao}
        </div>
        {vazio ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: MUTED, fontSize: 11.5, fontStyle: "italic", textAlign: "center", lineHeight: 1.4 }}>
            {corpo}
          </div>
        ) : (
          <>
            <div style={{ fontSize: 13, fontWeight: 700, color: PARCHMENT, lineHeight: 1.25 }}>{titulo}</div>
            {subtitulo && <div style={{ fontSize: 9.5, fontFamily: "'IBM Plex Mono', monospace", color: cor }}>{subtitulo}</div>}
            {corpoNode || <div style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.45 }}><TextoComDescritores texto={corpo} /></div>}
            {efeito && <div style={{ fontSize: 11, color: INK, marginTop: 2, fontStyle: "italic" }}>Efeito: <TextoComDescritores texto={efeito} /></div>}
          </>
        )}
      </div>
      {Icon && (
        <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", width: 60 }}>
          <Icon width={56} height={56} style={{ color: corIcone, opacity: vazio ? 0.35 : 0.9 }} />
        </div>
      )}
    </div>
  );
}

// Lista de botões navegável (raça/habilidade principal/secundária do
// catálogo, ver CharacterForm). Cada opção é um <button> com aria-pressed —
// focável e ativável por teclado sem lógica extra, e com role="group" +
// aria-label pro grupo todo pra leitor de tela. `corForcada` sobrescreve a
// cor de cada opção (usada pelas secundárias, que no catálogo já nascem com
// `cor: null` — mas blindamos o visual mesmo assim).
function SeletorCards({ titulo, opcoes, selecionadoId, onEscolher, corForcada }) {
  return (
    <div role="group" aria-label={titulo}>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, textTransform: "uppercase" }}>{titulo}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {opcoes.map((o) => {
          const ativo = o.id === selecionadoId;
          const cor = corForcada || o.cor || MUTED;
          const Icon = iconePara(o.icone);
          return (
            <button
              key={o.id} type="button" aria-pressed={ativo} onClick={() => onEscolher(o.id)}
              style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6,
                border: `1px solid ${ativo ? cor : LINE}`, background: ativo ? `${cor}1F` : "transparent",
                color: cor, cursor: "pointer", fontSize: 12.5, fontFamily: "'Cinzel', serif",
              }}
            >
              <Icon width={15} height={15} /> {o.nome}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Modal que abre ao clicar num espaço de habilidade da ficha. Lista as mesmas
// habilidades já criadas (PROC_ABILITIES), agrupadas por categoria e com filtro,
// desabilitando as que já estão em outro espaço.
function ProcSlotPicker({ character, slotIndex, onPick, onClear, onClose }) {
  const [filtro, setFiltro] = useState("todas");
  const procs = character.procs || [];
  const atual = procs[slotIndex];
  const visiveis = PROC_ABILITIES_AGRUPADAS.filter((p) => filtro === "todas" || categoriaDaHabilidade(p) === filtro);

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "#00000090", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 20 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: PANEL_2, border: `1px solid ${PURPLE}`, borderRadius: 10, width: "min(860px, 100%)", maxHeight: "85vh", display: "flex", flexDirection: "column", boxShadow: "0 0 40px #00000090" }}
      >
        <div style={{ padding: "16px 20px 10px", borderBottom: `1px solid ${LINE}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, letterSpacing: 1, color: BRASS_BRIGHT, textTransform: "uppercase" }}>
              Espaço de habilidade {slotIndex + 1}
            </span>
            <Btn variant="ghost" onClick={onClose}>Fechar</Btn>
          </div>
          <p style={{ fontSize: 11, color: MUTED, margin: "6px 0 10px" }}>
            {character.name} · {procs.filter(Boolean).length} de {MAX_PROCS} espaços preenchidos. A Singularidade não ocupa espaço.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {["todas", ...CATEGORIA_ORDEM].map((catKey) => {
              const info = catKey === "todas" ? { label: "Todas", color: BRASS } : HABILIDADE_CATEGORIA_INFO[catKey];
              const ativo = filtro === catKey;
              return (
                <button
                  key={catKey}
                  onClick={() => setFiltro(catKey)}
                  style={{
                    background: ativo ? `${info.color}25` : "transparent", border: `1px solid ${ativo ? info.color : LINE}`,
                    color: ativo ? info.color : MUTED, borderRadius: 20, padding: "4px 12px", fontSize: 11, cursor: "pointer",
                    fontFamily: "'IBM Plex Mono', monospace",
                  }}
                >{info.label}</button>
              );
            })}
          </div>
        </div>

        <div style={{ overflowY: "auto", padding: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {visiveis.map((p) => {
              const emOutroSlot = procs.some((id, i) => id === p.id && i !== slotIndex);
              const selecionada = atual === p.id;
              const cor = HABILIDADE_CATEGORIA_INFO[categoriaDaHabilidade(p)].color;
              const limiar = limiarDaHabilidade(character, p);
              const attrLabel = attrLabelDaHabilidade(p);
              return (
                <div
                  key={p.id}
                  onClick={() => { if (!emOutroSlot) onPick(p.id); }}
                  style={{
                    padding: 11, borderRadius: 8, cursor: emOutroSlot ? "not-allowed" : "pointer", opacity: emOutroSlot ? 0.4 : 1,
                    background: selecionada ? `${cor}20` : "#00000012", border: `1px solid ${selecionada ? cor : LINE}`,
                  }}
                  title={emOutroSlot ? "Já está em outro espaço desta ficha" : undefined}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: PARCHMENT }}>{p.nome}</span>
                    <span style={{ fontSize: 9.5, fontFamily: "'IBM Plex Mono', monospace" }}><HabilidadeCategoriaBadge p={p} /></span>
                  </div>
                  <div style={{ fontSize: 10, color: PURPLE, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 3 }}>
                    {p.reduzCriticoEm
                      ? `Reduz o crítico em ${p.reduzCriticoEm}`
                      : p.gatilho?.startsWith("passivo_")
                      ? "Sempre ativa"
                      : p.gatilho === "contato_proprio"
                      ? "Dispara ao fazer contato"
                      : `Dispara com dado ≥${limiar} (${attrLabel})`}
                    {p.restricaoTipo ? ` · só ${TIPOS_ATAQUE[p.restricaoTipo]?.label}` : ""}
                  </div>
                  <div style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.45 }}><TextoComDescritores texto={p.efeito} /></div>
                </div>
              );
            })}
          </div>
        </div>

        {atual && (
          <div style={{ padding: "10px 20px 16px", borderTop: `1px solid ${LINE}` }}>
            <Btn variant="danger" onClick={onClear}><Trash2 size={13} /> Esvaziar este espaço</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

// Seletor do espaço de Disciplina (docs/DISCIPLINAS_MAGIA.md, 14/10) — troca
// o antigo painel "Classes" (texto livre) por até MAX_DISCIPLINAS slots
// escolhidos do catálogo (DISCIPLINAS, data/magias.js). Cada disciplina do
// tipo "oficio-magico"/"magia-inata" que `temMagias` deixa equipar até
// `magiasAtivasMax` magias PRÓPRIAS (não é mais um pool só compartilhado
// entre todas as disciplinas, como era o antigo `disciplinaMagica.
// magiasAtivas`); trocar uma equipada por uma da reserva custa 1 MP, ou é de
// graça (gastando uma ação — o app não modela ações, então só não desconta
// MP) só pra disciplinas com `trocaGratisComAcao` (hoje: Magias de guerra).
// Generalizado (14/10, mesmo dia) pra servir tanto os 3 slots normais de
// character.disciplinas quanto o 4º encaixe extra da secundária "Vaga de
// Disciplina" do Humano (character.disciplinaExtraHumano) — quem chama lê e
// grava onde for certo (gravarSlotDisciplina em CharacterSheet) e passa só
// o valor atual + callbacks; este componente não sabe mais onde o dado mora.
function DisciplinaSlotPicker({
  titulo, legenda, atual, excluirIds, mpAtual, spAtual, onEscolher, onEsvaziar, onToggleMagia, onConfirmarTroca, onClose,
  encantamentosAtivos, onToggleEncantamento, conduiteAtivo, onToggleConduite, itensAlquimicosAtivos, onToggleItemAlquimico,
  invocacoesAtivas, onToggleInvocacao, sensorAtivo, onToggleSensor,
  outraFonteArmas, onTogglePassivaAnterior, onEscolherCombate,
}) {
  const def = atual ? getDisciplinaPorId(atual.disciplinaId) : null;
  const habilidadesAtivas = atual?.habilidadesAtivas || [];
  const [trocaRemover, setTrocaRemover] = useState("");
  const [trocaAdicionar, setTrocaAdicionar] = useState("");

  function toggleMagia(magiaId) {
    if (!atual) return;
    const max = def?.magiasAtivasMax || 3;
    if (habilidadesAtivas.length >= max && !habilidadesAtivas.includes(magiaId)) return; // trava — precisa usar a Troca
    onToggleMagia(magiaId);
  }
  function esvaziar() {
    onEsvaziar();
    setTrocaRemover("");
    setTrocaAdicionar("");
  }
  function confirmarTroca(gratis) {
    if (!atual || !trocaRemover || !trocaAdicionar) return;
    if (!gratis && (mpAtual || 0) <= 0) return;
    onConfirmarTroca(gratis, trocaRemover, trocaAdicionar);
    setTrocaRemover("");
    setTrocaAdicionar("");
  }

  const disciplinasDisponiveis = DISCIPLINAS.filter((d) => !excluirIds.includes(d.id));
  // 04/11 (pedido do Pedro): grupos de arquétipo em sanfona ("Recolher
  // todos" / "Expandir todos") e o detalhe da escolha logo abaixo do grupo
  // dela, com "Minimizar".
  const [gruposFechados, setGruposFechados] = useState([]);
  const [detalheAberto, setDetalheAberto] = useState(true);
  const fixasDaEscolha = def
    ? (BONUS_GRAU_POR_OFICIO[def.id] || BONUS_GRAU_POR_ARQUETIPO[def.id] || []).map((b) => PROFICIENCIAS_LIST.find((p) => p.key === b.chave)?.label || b.chave)
    : [];

  // 02/12 (Pedro / spec "Sistema Point", seção Ofícios): nos ofícios
  // mágicos a passiva da disciplina vem PRIMEIRO e em destaque; as
  // proficiências aparecem abaixo, menores e neutras.
  // 02/12 (Pedro): vale pra TODAS as disciplinas (ofícios, Magia Inata e
  // arquétipos): passiva em destaque, proficiências com menos foco.
  const ehOficio = !!def;
  const textoPassivaOficio = !def ? null
    : def.tipo === "oficio-magico"
      ? (def.id === "oficio-magias-de-guerra" && atual?.passivaAnterior && outraFonteArmas
        ? `Passiva: ${PASSIVA_POR_OFICIO["oficio-magias-de-guerra"].alternativa.texto.replace(/^./, (c) => c.toLowerCase())}`
        : textoDaPassivaDoOficio(def.id))
      : partesDaDisciplina(def, atual)?.passiva || null;
  function renderDetalhe() {
    return (
      <>
        {ehOficio && textoPassivaOficio && (
          <div aria-label="Passiva do ofício" style={{ marginTop: 8, padding: "12px 14px", borderRadius: 10, background: `${PURPLE}14`, border: `1.5px solid ${PURPLE}`, borderLeft: `5px solid ${PURPLE}` }}>
            <div style={{ fontSize: 10.5, color: PURPLE, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.6 }}>{def?.tipo === "oficio-magico" ? "Passiva do ofício" : "Passiva da disciplina"}</div>
            <div style={{ fontSize: 14, color: PARCHMENT, lineHeight: 1.5, fontWeight: 500 }}><TextoComDescritores texto={textoPassivaOficio} /></div>
          </div>
        )}
        {/* Proficiências da escolha (04/11): as 3 fixas e a escolha livre
            de Combate, já mostrando o que foi escolhido. 02/12: nos ofícios
            mágicos ficam menores e neutras (o foco é a passiva, acima). */}
        <div style={ehOficio
          ? { marginTop: 8, padding: "6px 10px", borderRadius: 8, background: "transparent", border: `1px dashed ${LINE}`, fontSize: 10.5 }
          : { marginTop: 8, padding: 10, borderRadius: 8, background: "#00000010", border: `1px solid ${LINE}` }}>
          <div style={ehOficio
            ? { fontSize: 9.5, color: MUTED, fontWeight: 600, marginBottom: 4, letterSpacing: 0.3 }
            : { fontSize: 10.5, color: PURPLE, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>
            {def?.tipo === "oficio-magico" ? "Proficiências do ofício (+1 grau cada, teto 3)" : "Proficiências (+1 grau cada, teto 3)"}
          </div>
          {fixasDaEscolha.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: ehOficio ? 4 : 8 }}>
              <span style={{ fontSize: ehOficio ? 9.5 : 10.5, color: MUTED }}>{ehOficio ? "Fixa de combate e fixas:" : "Fixas:"}</span>
              {fixasDaEscolha.map((label) => (
                <span key={label} style={ehOficio
                  ? { fontSize: 10, padding: "1px 6px", borderRadius: 8, border: `1px solid ${LINE}`, color: MUTED }
                  : { fontSize: 11, padding: "2px 8px", borderRadius: 10, border: `1px solid ${PURPLE}66`, color: PARCHMENT }}>{label}</span>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: ehOficio ? 9.5 : 10.5, color: MUTED }}>{ehOficio ? "+1 grau em uma proficiência de combate à escolha:" : "Escolha livre de Combate:"}</span>
            <select
              style={{ ...inputStyle, width: ehOficio ? 170 : 200, ...(ehOficio ? { fontSize: 11, padding: "3px 6px" } : {}), borderColor: atual?.escolhaCombate ? PURPLE : undefined }} value={atual?.escolhaCombate || ""}
              onChange={(e) => onEscolherCombate(e.target.value || null)}
            >
              <option value="">— escolher —</option>
              {PROFICIENCIAS_LIST.filter((p) => p.categoria === "combate").map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
            {!atual?.escolhaCombate && <span style={{ fontSize: 10.5, color: EMBER }}>falta escolher</span>}
          </div>
        </div>
        {def && def.tipo !== TIPO_DISCIPLINA_ARQUETIPO && (
          <div style={{ marginTop: 10, fontSize: 11, color: PARCHMENT, lineHeight: 1.5 }}>
            <div style={{ color: MUTED }}>{def.descricao}</div>
            {!ehOficio && <div style={{ color: PURPLE, marginTop: 4 }}>{def.bonusTexto}</div>}
          </div>
        )}
          {atual && def?.tipo === TIPO_DISCIPLINA_ARQUETIPO && (() => {
            const v = getVariacaoPorId(def.id);
            if (!v) return null;
            return (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 11, color: PARCHMENT, lineHeight: 1.5 }}>
                  <div><b>Recurso:</b> {v.recurso}</div>
                  <div><b>Descritores do estilo:</b> {(v.descritores || []).join(", ")}</div>
                  <div style={{ color: MUTED }}><b>Fraqueza:</b> {v.fraqueza}</div>
                </div>
                {/* 04/11: o arquétipo não vem com todas as habilidades — marque
                    as que o personagem já tem; dá pra desbloquear mais depois.
                    Fica em slot.habilidadesAtivas (sem limite de 3). */}
                <div style={{ fontSize: 10.5, color: PURPLE, fontWeight: 600, margin: "12px 0 6px" }}>
                  Habilidades desbloqueadas ({habilidadesAtivas.filter((id) => (v.habilidades || []).some((h) => idDaHabilidade(h) === id)).length} de {(v.habilidades || []).length}) — clique nas que o personagem já tem
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {(v.habilidades || []).map((h) => {
                    const id = idDaHabilidade(h);
                    const tem = habilidadesAtivas.includes(id);
                    return (
                      <div
                        key={h.nome} role="button" tabIndex={0} aria-pressed={tem}
                        title={tem ? "Clique pra bloquear de novo" : "Clique pra desbloquear"}
                        onClick={() => onToggleMagia(id)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggleMagia(id); } }}
                        style={{ position: "relative", cursor: "pointer", borderRadius: 9, outline: "none", boxShadow: tem ? `0 0 0 2px ${PURPLE}` : "none" }}
                      >
                        <span style={{ position: "absolute", top: -7, right: 8, zIndex: 1, fontSize: 9.5, fontWeight: 700, padding: "1px 7px", borderRadius: 10, background: tem ? PURPLE : PANEL_2, color: tem ? "#fff" : MUTED, border: `1px solid ${tem ? PURPLE : LINE}` }}>
                          {tem ? "✓ Tem" : "Bloqueada"}
                        </span>
                        <CartaoHabilidadeArquetipo h={h} usada={!tem} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {atual && def?.temMagias && (() => {
            // 23/10: filtra pela própria disciplina (Sensor, sem disciplinaId,
            // continua aparecendo em qualquer uma — ver data/magias.js:MAGIAS).
            // 23/10 (segunda parte): a habilidade de proficiência do ofício
            // (Proficiência em Armaduras, em Magias de guerra) entra na mesma
            // lista — ocupa 1 dos 3 espaços, igual uma magia.
            const magiasDoOficio = [
              ...MAGIAS.filter((m) => !m.placeholder && (!m.disciplinaId || m.disciplinaId === def.id)),
              ...PROFICIENCIAS_DE_OFICIO.filter((p) => p.disciplinaId === def.id),
            ];
            return (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 6px", fontWeight: 600 }}>
                Magias equipadas (até {def.magiasAtivasMax} — o resto fica na reserva)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
                {magiasDoOficio.map((m) => {
                  const ativa = habilidadesAtivas.includes(m.id);
                  const travada = !ativa && habilidadesAtivas.length >= def.magiasAtivasMax;
                  return (
                    <label key={m.id} title={m.efeito} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: travada ? MUTED : PARCHMENT, opacity: travada ? 0.5 : 1, flexWrap: "wrap" }}>
                      <input type="checkbox" checked={ativa} disabled={travada} onChange={() => toggleMagia(m.id)} /> {m.nome}
                      {m.descritores?.map((id) => <Descritor key={id} token={id} />)}
                    </label>
                  );
                })}
              </div>
              {habilidadesAtivas.length >= def.magiasAtivasMax && (
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <select value={trocaRemover} onChange={(e) => setTrocaRemover(e.target.value)} style={{ ...inputStyle, flex: 1 }}>
                    <option value="">Remover...</option>
                    {habilidadesAtivas.map((id) => <option key={id} value={id}>{getHabilidadeDeOficioPorId(id)?.nome}</option>)}
                  </select>
                  <select value={trocaAdicionar} onChange={(e) => setTrocaAdicionar(e.target.value)} style={{ ...inputStyle, flex: 1 }}>
                    <option value="">Adicionar...</option>
                    {magiasDoOficio.filter((m) => !habilidadesAtivas.includes(m.id)).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                  </select>
                  <Btn onClick={() => confirmarTroca(false)} disabled={!trocaRemover || !trocaAdicionar || (mpAtual || 0) <= 0}>
                    Trocar (1 MP)
                  </Btn>
                  {def.trocaGratisComAcao && (
                    <Btn onClick={() => confirmarTroca(true)} disabled={!trocaRemover || !trocaAdicionar} title="Gastando uma ação (o app não modela ações/turnos — só não desconta MP).">
                      Trocar grátis (ação)
                    </Btn>
                  )}
                </div>
              )}
              {def.temTelaDeMana && (
                <div style={{ fontSize: 10, color: MUTED, marginTop: 8, fontStyle: "italic" }}>
                  Tela de mana: acesso extra que permite analisar magias (docs/DISCIPLINAS_MAGIA.md — sem mecânica numérica definida no guia ainda).
                </div>
              )}
            </div>
            );
          })()}

          {/* Passiva de Magias de guerra (23/10, segunda parte): proficiência
              em todas as armas; quem já tem proficiência em armas por outra
              habilidade (Proficiência em Armas de Invocação, ou a de Armas
              de Fogo de Alquimia — basta, decisão de 24/10) pode trocar pela
              passiva anterior. Sem a outra fonte a escolha fica
              travada (e, se já estava salva, não vale — data/magias.js:
              periciasDeOficio). */}
          {atual && def?.id === "oficio-magias-de-guerra" && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 6px", fontWeight: 600 }}>Trocar a passiva (a escolhida aparece no destaque, acima)</div>
              <label
                title={outraFonteArmas ? undefined : "Só pra quem já tem Treino em armas por outra habilidade (Treino em Armas, de Invocação, ou Proficiência em Armas de Fogo, de Alquimia)."}
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: outraFonteArmas ? PARCHMENT : MUTED, opacity: outraFonteArmas ? 1 : 0.5, marginTop: 6 }}
              >
                <input type="checkbox" checked={!!atual.passivaAnterior && !!outraFonteArmas} disabled={!outraFonteArmas} onChange={onTogglePassivaAnterior} />
                Usar a passiva anterior: a primeira magia do combate custa 1 MP a menos (mínimo 0)
              </label>
              <div style={{ fontSize: 9.5, color: MUTED, marginTop: 4, fontStyle: "italic" }}>
                A passiva anterior não é mecanizada (o app não acompanha início de combate) — desconte o MP à mão.
              </div>
            </div>
          )}

          {/* Habilidade de proficiência dos ofícios sem lista de magias
              (23/10, segunda parte): Alquimia → Proficiência em Armas de
              Fogo, Invocação → Proficiência em Armas. Ocupa 1 dos 3 espaços
              do ofício (não validado nesses ofícios, mesma simplificação dos
              itens/invocações). Fica em slot.habilidadesAtivas. */}
          {atual && def && !def.temMagias && def.id !== "oficio-alquimia" && PROFICIENCIAS_DE_OFICIO.some((p) => p.disciplinaId === def.id) && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 6px", fontWeight: 600 }}>Habilidade de treino (ocupa 1 dos 3 espaços)</div>
              {PROFICIENCIAS_DE_OFICIO.filter((p) => p.disciplinaId === def.id).map((p) => (
                <label key={p.id} title={p.efeito} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: PARCHMENT, flexWrap: "wrap" }}>
                  <input type="checkbox" checked={habilidadesAtivas.includes(p.id)} onChange={() => onToggleMagia(p.id)} /> {p.nome}
                  <span style={{ color: MUTED }}>— {p.efeito}</span>
                </label>
              ))}
            </div>
          )}

          {/* Encantamentos (Pedro, 19/10, economia de mana quebrada de
              verdade desde 21/10 — docs/ATUALIZACAO_21-10.md item 3):
              "quebra 1 de mana; enquanto estiver quebrada, os ataques do
              usuário ganham o descritor". Ativar QUEBRA a mana de verdade
              (desconta de mp.current, soma em mp.quebrada — ver
              engine.js:quebrarMana); desativar REPARA (devolve, de graça —
              "fora de combate" é confiança de mesa, o app não modela
              combate/turnos como estado pra travar isso). */}
          {/* 02/12: os encantamentos viraram runas, no painel abaixo da
              disciplina na ficha (PainelRunas). */}
          {atual && def?.id === "oficio-encantamentos" && (
            <div style={{ marginTop: 16, fontSize: 10.5, color: PURPLE }}>
              Encantamentos: equipe e ative as runas no painel "Runas de encantamento", abaixo da disciplina na ficha.
            </div>
          )}

          {/* Itens de Alquimia (21/10, docs/ATUALIZACAO_21-10.md item 4 +
              seção 4.1): mesmo mecanismo de mana quebrada dos Encantamentos
              (quebrarMana/repararMana) — "preparar" um item quebra 1 mana,
              "despreparar" repara. Diferente de Encantamentos, um item
              preparado NÃO concede descritor nenhum ao dono automaticamente
              (ele é usável por QUALQUER pessoa depois, com os parâmetros de
              quem criou) — por isso não entra em `character.descritores`,
              só fica registrado em `character.itensAlquimicosAtivos`. TODO:
              "1 item grátis por ofício mágico" e o fluxo de "usar o item
              num alvo" não existem ainda — ver data/magias.js:ALQUIMIA. */}
          {atual && def?.id === "oficio-alquimia" && (
            <div style={{ marginTop: 16 }}>
              {/* 02/12 (docs/revisao/alquimia.json): Proficiência em Armas de
                  Fogo e todas as poções, tônicos e bombas como habilidades
                  do tipo Passiva, com descritores, ferimentos e descritivo.
                  A Proficiência ocupa 1 dos 3 espaços (slot.habilidadesAtivas,
                  +1 grau em Armas de Fogo de verdade); preparar um item fora
                  da cota quebra 1 mana (mesmo mecanismo de antes). */}
              <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 6px", fontWeight: 600 }}>Habilidades passivas da Alquimia</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 4 }}>
                {PROFICIENCIAS_DE_OFICIO.filter((p) => p.disciplinaId === "oficio-alquimia").map((p) => (
                  <CartaoHabilidadePassivaOficio
                    key={p.id} nome={p.nome} natureza={p.natureza} descritoresTexto={p.descritoresTexto} custo={p.custoPreparo} texto={p.efeito}
                    controle={(
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10.5, color: PARCHMENT, cursor: "pointer" }}>
                        <input type="checkbox" checked={habilidadesAtivas.includes(p.id)} onChange={() => onToggleMagia(p.id)} aria-label={`Equipar ${p.nome}`} />
                        Equipada (ocupa 1 dos 3 espaços)
                      </label>
                    )}
                  />
                ))}
                {ALQUIMIA.map((item) => {
                  const ativo = (itensAlquimicosAtivos || []).includes(item.id);
                  const semManaPraPreparar = !ativo && (mpAtual || 0) < item.custoManaQuebrada;
                  return (
                    <CartaoHabilidadePassivaOficio
                      key={item.id} nome={item.nome} natureza={item.natureza || item.tipo} descritoresTexto={item.descritoresTexto}
                      chips={item.descritores || item.descritoresConcedidos || []} ferimentos={item.ferimentosTexto} custo={item.custoPreparo} texto={item.efeito}
                      apagado={semManaPraPreparar}
                      controle={(
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10.5, color: semManaPraPreparar ? MUTED : PARCHMENT, cursor: semManaPraPreparar ? "not-allowed" : "pointer" }}>
                          <input type="checkbox" checked={ativo} disabled={semManaPraPreparar} onChange={() => onToggleItemAlquimico(item.id)} aria-label={`Preparar ${item.nome}`} />
                          Preparado (quebra 1 mana)
                        </label>
                      )}
                    />
                  );
                })}
              </div>
              <div style={{ fontSize: 9.5, color: MUTED, marginTop: 6, fontStyle: "italic" }}>
                Preparar fora da cota desconta 1 mana de verdade (fica quebrada, não volta sozinha); despreparar repara de graça. A cota da passiva (Inteligência + 2, sem quebrar mana) fica nos frascos abaixo da disciplina, na ficha.
              </div>
            </div>
          )}

          {/* Invocação (23/10, docs/ATUALIZACAO_23-10.md seção 7, ofício novo):
              mesmo mecanismo de mana quebrada de Encantamentos/Alquimia —
              "invocar" quebra 1 mana, dura enquanto ela estiver quebrada.
              Invocar Arma não concede descritor (não mecanizado — escolha do
              tipo de arma fica a cargo da mesa); Escudo Invocado/Arma de
              Brasa concedem Firme 1/Queimadura 1 de verdade. */}
          {atual && def?.id === "oficio-invocacao" && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 6px", fontWeight: 600 }}>
                Invocações ativas (mana quebrada)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {INVOCACAO.map((inv) => {
                  const ativo = (invocacoesAtivas || []).includes(inv.id);
                  const semManaPraAtivar = !ativo && (mpAtual || 0) < inv.custoManaQuebrada;
                  return (
                    <label
                      key={inv.id} title={inv.efeito}
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10.5, color: semManaPraAtivar ? MUTED : PARCHMENT, opacity: semManaPraAtivar ? 0.5 : 1, flexWrap: "wrap" }}
                    >
                      <input type="checkbox" checked={ativo} disabled={semManaPraAtivar} onChange={() => onToggleInvocacao(inv.id)} />
                      {inv.nome} ({inv.custoManaQuebrada} mana quebrada)
                      {inv.descritoresConcedidos?.map((id) => <Descritor key={id} token={id} />)}
                    </label>
                  );
                })}
              </div>
              <div style={{ fontSize: 9.5, color: MUTED, marginTop: 6, fontStyle: "italic" }}>
                Ativar desconta a mana de verdade (fica quebrada, não volta sozinha); desativar repara de graça. Invocar Arma não gera uma linha de ataque derivada — use o slot Arma do painel Equipamento pra isso.
              </div>
            </div>
          )}

          {/* Conduíte mágico (21/10, docs/ATUALIZACAO_21-10.md item 4):
              "existe em todo ofício, ocupa 1 dos 3 espaços, conta +1
              ofício. Só um funciona por vez" — flag ÚNICO e GLOBAL do
              personagem (não por disciplina), por isso aparece em
              QUALQUER disciplina de ofício mágico, não só Encantamentos.
              "Só um por vez" é automático: desmarcar aqui ou marcar em
              outra disciplina sempre mexe no MESMO character.conduiteAtivo. */}
          {atual && def?.tipo === "oficio-magico" && (
            <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 6 }}>
              <label title={CONDUITE_MAGICO.descricao} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, color: PARCHMENT }}>
                <input type="checkbox" checked={!!conduiteAtivo} onChange={onToggleConduite} />
                {CONDUITE_MAGICO.nome} (+1 grau em Magia Ofensiva, só um por vez)
              </label>
              {/* Sensor (23/10, docs/ATUALIZACAO_23-10.md seção 1): "qualquer
                  ofício pode pegar Sensor" — flag simples, igual Conduíte
                  (sem checagem de slot/custo em MP automática, mesma
                  simplificação já aceita pro Conduíte). Também aparece como
                  magia equipável dentro de Magias de guerra (ver bloco
                  temMagias acima), pra quem preferir conjurar por lá. */}
              <label title={getMagiaPorId("sensor")?.efeito} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, color: PARCHMENT }}>
                <input type="checkbox" checked={!!sensorAtivo} onChange={onToggleSensor} />
                Sensor (1 MP ao marcar, disponível em qualquer ofício)
              </label>
            </div>
          )}
      </>
    );
  }

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "#00000090", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 20 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: PANEL_2, border: `1px solid ${PURPLE}`, borderRadius: 10, width: "min(720px, 100%)", maxHeight: "85vh", display: "flex", flexDirection: "column", boxShadow: "0 0 40px #00000090" }}
      >
        <div style={{ padding: "16px 20px 10px", borderBottom: `1px solid ${LINE}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, letterSpacing: 1, color: BRASS_BRIGHT, textTransform: "uppercase" }}>
              {titulo}
            </span>
            <Btn variant="ghost" onClick={onClose}>Fechar</Btn>
          </div>
          <p style={{ fontSize: 11, color: MUTED, margin: "6px 0 0" }}>{legenda}</p>
        </div>

        <div style={{ overflowY: "auto", padding: 16 }}>
          {/* Arquétipos (04/11, docs/revisao/ATUALIZACAO_04-11.md): todas
              as disciplinas agrupadas por arquétipo — primeiro "Mago" (os
              ofícios mágicos e a Magia Inata, ver data/magias.js:
              ARQUETIPO_MAGO), depois os 8 arquétipos de data/arquetipos.json.
              Cada variação ocupa 1 slot; o detalhe aparece embaixo. */}
          {(() => {
            const grupos = [...new Set(disciplinasDisponiveis.map((d) => d.arquetipo))];
            const todosAbertos = grupos.every((g) => !gruposFechados.includes(g));
            return (
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "0 0 8px" }}>
                  <span style={{ fontSize: 11, color: PURPLE, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>Arquétipos</span>
                  <Btn variant="ghost" onClick={() => setGruposFechados(todosAbertos ? grupos : [])} style={{ fontSize: 10.5, padding: "2px 8px" }}>
                    {todosAbertos ? <><ChevronUp size={12} /> Recolher todos</> : <><ChevronDown size={12} /> Expandir todos</>}
                  </Btn>
                </div>
                {grupos.map((g) => {
                  const aberto = !gruposFechados.includes(g);
                  const variacoes = disciplinasDisponiveis.filter((d) => d.arquetipo === g);
                  const escolhidaAqui = def && def.arquetipo === g ? def : null;
                  return (
                    <div key={g} style={{ marginBottom: 8, border: `1px solid ${escolhidaAqui ? PURPLE : LINE}`, borderRadius: 9, background: escolhidaAqui ? `${PURPLE}0D` : "transparent" }}>
                      <button
                        type="button" aria-expanded={aberto}
                        onClick={() => setGruposFechados((prev) => (aberto ? [...prev, g] : prev.filter((x) => x !== g)))}
                        style={{ width: "100%", display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", background: "transparent", border: "none", cursor: "pointer", color: PARCHMENT, textAlign: "left" }}
                      >
                        {aberto ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        <span style={{ fontSize: 12.5, fontWeight: 700 }}>{g}</span>
                        <span style={{ fontSize: 10.5, color: MUTED }}>· {variacoes.length} variações</span>
                        {escolhidaAqui && (
                          <span style={{ marginLeft: "auto", fontSize: 10, fontWeight: 700, padding: "1px 8px", borderRadius: 10, background: PURPLE, color: "#fff" }}>
                            ✓ {escolhidaAqui.variacao}
                          </span>
                        )}
                      </button>
                      {aberto && (
                        <div style={{ padding: "0 10px 10px" }}>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                            {variacoes.map((d) => {
                              const selecionada = atual?.disciplinaId === d.id;
                              return (
                                <div
                                  key={d.id} role="button" tabIndex={0} aria-pressed={selecionada}
                                  onClick={() => { onEscolher(d.id); setDetalheAberto(true); }}
                                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEscolher(d.id); setDetalheAberto(true); } }}
                                  style={{ padding: 9, borderRadius: 8, cursor: "pointer", background: selecionada ? `${PURPLE}20` : "#00000012", border: `1px solid ${selecionada ? PURPLE : LINE}`, outline: "none" }}
                                >
                                  <div style={{ fontSize: 12, fontWeight: 700, color: PARCHMENT, marginBottom: 2 }}>{selecionada ? "✓ " : ""}{d.variacao}</div>
                                  <div style={{ fontSize: 10.5, color: MUTED, lineHeight: 1.35 }}>{d.foco || d.descricao}</div>
                                </div>
                              );
                            })}
                          </div>
                          {/* Detalhe da escolha, logo abaixo do grupo dela
                              (04/11): proficiências primeiro, depois o resto. */}
                          {escolhidaAqui && atual && (
                            <div style={{ marginTop: 10, borderTop: `1px dashed ${PURPLE}66`, paddingTop: 8 }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                                <span style={{ fontSize: 12, fontWeight: 700, color: PURPLE }}>{nomeDaDisciplina(def)}</span>
                                <Btn variant="ghost" onClick={() => setDetalheAberto((x) => !x)} style={{ fontSize: 10.5, padding: "2px 8px" }}>
                                  {detalheAberto ? <><ChevronUp size={12} /> Minimizar</> : <><ChevronDown size={12} /> Ver detalhes</>}
                                </Btn>
                              </div>
                              {detalheAberto && renderDetalhe()}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}

        </div>

        {atual && (
          <div style={{ padding: "10px 20px 16px", borderTop: `1px solid ${LINE}` }}>
            <Btn variant="danger" onClick={esvaziar}><Trash2 size={13} /> Esvaziar este espaço</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

// Seletor de Habilidade de Raça — principal OU secundária — clicando direto
// na ficha, mesmo padrão do DisciplinaSlotPicker (14/10, mais tarde, pedido
// do Pedro: "escolher a raça habilidade principal e raça habilidade
// secundaria da mesma forma que as disciplinas, só clicando"). Componente
// puro (não sabe se é principal ou secundária, nem onde o dado mora — quem
// chama em CharacterSheet decide e grava). Reaproveita SeletorCards (mesmo
// componente do CharacterForm) pra lista de opções, e mostra a descrição/
// efeito da selecionada + o seletor de bônus de grau à escolha (Mana
// Concentrada, Homúnculo), se a habilidade tiver um.
function HabilidadeRacaPicker({ titulo, legenda, opcoes, selecionadoId, selecionada, corForcada, onEscolher, onEsvaziar, bonusEscolha, valorBonus, onEscolherBonus, descritorEscolha, valorDescritorEscolha, onEscolherDescritor, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "#00000090", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 20 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: PANEL_2, border: `1px solid ${PURPLE}`, borderRadius: 10, width: "min(640px, 100%)", maxHeight: "85vh", display: "flex", flexDirection: "column", boxShadow: "0 0 40px #00000090" }}
      >
        <div style={{ padding: "16px 20px 10px", borderBottom: `1px solid ${LINE}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, letterSpacing: 1, color: BRASS_BRIGHT, textTransform: "uppercase" }}>
              {titulo}
            </span>
            <Btn variant="ghost" onClick={onClose}>Fechar</Btn>
          </div>
          <p style={{ fontSize: 11, color: MUTED, margin: "6px 0 0" }}>{legenda}</p>
        </div>

        <div style={{ overflowY: "auto", padding: 16 }}>
          <SeletorCards titulo={titulo} opcoes={opcoes} selecionadoId={selecionadoId} onEscolher={onEscolher} corForcada={corForcada} />
          {selecionada && (
            <p style={{ fontSize: 11.5, color: MUTED, marginTop: 10, lineHeight: 1.45 }}>
              <TextoComDescritores texto={selecionada.descricao} /> <em>Efeito: <TextoComDescritores texto={selecionada.efeito} /></em>
            </p>
          )}
          {bonusEscolha && bonusEscolha.map((escolha, i) => {
            const listaBonus = escolha.tipo === "atributo" ? ATRIBUTOS_GERAIS_LIST : PROFICIENCIAS_LIST;
            return (
              <div key={i} style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <label style={{ fontSize: 11, color: MUTED }}>
                  Bônus{bonusEscolha.length > 1 ? ` ${i + 1}` : ""} de +1 grau ({escolha.tipo === "atributo" ? "atributo" : "proficiência"} à escolha, não-combate):
                </label>
                <select style={{ ...inputStyle, width: 200 }} value={(valorBonus && valorBonus[i]) || ""} onChange={(e) => onEscolherBonus(i, e.target.value)}>
                  <option value="">— escolher —</option>
                  {escolha.opcoes.map((chave) => (
                    <option key={chave} value={chave}>{listaBonus.find((x) => x.key === chave)?.label || chave}</option>
                  ))}
                </select>
              </div>
            );
          })}
          {descritorEscolha && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <label style={{ fontSize: 11, color: MUTED }}>Descritor à escolha:</label>
              <select style={{ ...inputStyle, width: 220 }} value={valorDescritorEscolha || ""} onChange={(e) => onEscolherDescritor(e.target.value)}>
                <option value="">— escolher —</option>
                {descritorEscolha.opcoes.map((id) => (
                  <option key={id} value={id}>{nomeDoToken(id)}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {onEsvaziar && (
          <div style={{ padding: "10px 20px 16px", borderTop: `1px solid ${LINE}` }}>
            <Btn variant="danger" onClick={onEsvaziar}><Trash2 size={13} /> Esvaziar este espaço</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

// Chips empilhados das magias equipadas de uma disciplina — usado abaixo de
// cada Disciplina (3 normais) e ao lado do encaixe extra da secundária, em
// vez do texto corrido "· Equipadas: X, Y" de antes (14/10, mesmo dia).
//
// 14/10 (mais tarde, pedido do Pedro): "ao passar o mouse por cima das
// habilidades das disciplinas, já apareça a descrição dela" — monta um
// resumo (custo em MP, feridas, área, descritores, ou o `efeito` pronto pra
// magias sem rolagem) pro atributo `title` nativo do navegador, sem precisar
// de um tooltip customizado. E "clicar na parte de baixo da disciplina e já
// aparecer as habilidades... que possa equipar": o bloco de chips aceita o
// mesmo `onClick` do SlotBox pai (abre o mesmo DisciplinaSlotPicker, que já
// mostra a lista de magias pra equipar assim que uma disciplina está
// escolhida — não precisa de uma tela separada).
function descricaoCurtaMagia(m) {
  if (!m) return "";
  if (m.efeito) return m.efeito; // Escudo de Mana/Sensor já têm texto pronto
  const partes = [];
  if (m.custoMp != null) partes.push(`${m.custoMp} MP`);
  if (m.feridas) partes.push(`${m.feridas} ferida${m.feridas > 1 ? "s" : ""}`);
  if (m.superficial) partes.push("superficial");
  if (m.emArea) partes.push("em área");
  const descs = (m.descritores || []).filter((d) => d !== "magia").map((d) => nomeDoToken(d));
  if (descs.length) partes.push(descs.join(", "));
  return partes.join(" · ") || "Magia do catálogo.";
}

// 02/12 (Pedro): frascos da passiva da Alquimia — Inteligência + 2, abaixo
// da disciplina. Clicar num frasco abre a lista de itens; o escolhido fica
// "preparado" sem quebrar mana. "Esvaziar" quando o item for usado.
function FrascoSvg({ cheio, cor }) {
  return (
    <svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
      <path d="M9 2h8v3h-1v7l7 13a3 3 0 0 1-2.6 4.5H5.6A3 3 0 0 1 3 25l7-13V5H9z" fill={cheio ? `${cor}33` : "none"} stroke={cheio ? cor : MUTED} strokeWidth="1.6" strokeLinejoin="round" />
      {cheio && <path d="M6 22h14l2.4 4.4a1.6 1.6 0 0 1-1.4 2.4H5a1.6 1.6 0 0 1-1.4-2.4z" fill={cor} opacity="0.85" />}
    </svg>
  );
}
function FrascosAlquimia({ lista, inteligencia, onMudar }) {
  const n = quantidadeDeFrascos(inteligencia);
  const frascos = frascosDaFicha(lista, n);
  const [aberto, setAberto] = useState(null);
  const [emFoco, setEmFoco] = useState(null);
  const corDe = (item) => (item?.natureza === "Ataque" ? EMBER : item?.natureza === "Suporte" ? "#2F8577" : PURPLE);
  const cheios = frascos.filter(Boolean).length;
  return (
    <div aria-label="Frascos da Alquimia" style={{ marginTop: 6, padding: 8, borderRadius: 8, border: `1px solid ${PURPLE}55`, background: `${PURPLE}0D` }}>
      <div style={{ fontSize: 9.5, color: PURPLE, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 6 }}>
        Frascos da passiva · {cheios}/{n} <span style={{ color: MUTED, fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(Inteligência {Math.max(0, inteligencia || 0)} + {FRASCOS_EXTRAS_ALQUIMIA}, sem quebrar mana)</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {frascos.map((id, i) => {
          const item = id ? getItemAlquimicoPorId(id) : null;
          return (
            <div key={i} style={{ position: "relative" }}
              onMouseEnter={() => setEmFoco(i)} onMouseLeave={() => setEmFoco((x) => (x === i ? null : x))}
              onFocus={() => setEmFoco(i)} onBlur={() => setEmFoco((x) => (x === i ? null : x))}>
            {/* 02/12 (Pedro): passar o mouse mostra a descrição do item. */}
            {emFoco === i && aberto !== i && (
              <div role="tooltip" data-frasco-dica={i} style={{ position: "absolute", bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)", zIndex: 40, width: 250, padding: "8px 10px", borderRadius: 8, background: PANEL, border: `1px solid ${item ? corDe(item) : LINE}`, boxShadow: "0 6px 18px #2B211633", pointerEvents: "none", textAlign: "left" }}>
                {item ? (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
                      <strong style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: PARCHMENT }}>{item.nome}</strong>
                      <span style={{ fontSize: 9, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>Passiva · {item.natureza || item.tipo}</span>
                    </div>
                    {(item.descritores || item.descritoresConcedidos || []).length > 0 && (
                      <div style={{ display: "flex", gap: 3, flexWrap: "wrap", margin: "4px 0", fontSize: 9 }}>{(item.descritores || item.descritoresConcedidos).map((d) => <Descritor key={d} token={d} />)}</div>
                    )}
                    {item.ferimentosTexto && item.ferimentosTexto !== "—" && <div style={{ fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>Ferimentos: {item.ferimentosTexto}</div>}
                    <div style={{ fontSize: 11, color: PARCHMENT, lineHeight: 1.45, marginTop: 4 }}>{item.efeito}</div>
                  </>
                ) : (
                  <div style={{ fontSize: 11, color: MUTED, fontStyle: "italic" }}>Frasco vazio — clique pra escolher o item.</div>
                )}
              </div>
            )}
            <button type="button" onClick={onMudar ? () => setAberto(aberto === i ? null : i) : undefined} disabled={!onMudar}
              aria-label={item ? `Frasco ${i + 1}: ${item.nome}` : `Frasco ${i + 1}: vazio`}
              style={{ width: 62, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "4px 2px", borderRadius: 8, cursor: onMudar ? "pointer" : "default",
                border: `1px ${item ? "solid" : "dashed"} ${aberto === i ? PURPLE : item ? `${corDe(item)}88` : LINE}`, background: aberto === i ? `${PURPLE}18` : "transparent" }}>
              <FrascoSvg cheio={!!item} cor={corDe(item)} />
              <span style={{ fontSize: 8.5, lineHeight: 1.15, color: item ? PARCHMENT : MUTED, textAlign: "center", fontStyle: item ? "normal" : "italic", wordBreak: "break-word" }}>{item ? item.nome : "vazio"}</span>
            </button>
            </div>
          );
        })}
      </div>
      {aberto !== null && onMudar && (
        <div role="dialog" aria-label={`Escolher item do frasco ${aberto + 1}`} style={{ marginTop: 6, padding: 8, borderRadius: 8, background: PANEL, border: `1px solid ${LINE}`, maxHeight: 260, overflowY: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 6 }}>
            <strong style={{ fontSize: 10.5, color: PURPLE }}>Frasco {aberto + 1}: qual item?</strong>
            <span style={{ display: "flex", gap: 6 }}>
              {frascos[aberto] && <button type="button" onClick={() => { onMudar(encherFrasco(lista, n, aberto, null)); setAberto(null); }} style={{ fontSize: 10, border: `1px solid ${EMBER}`, color: EMBER, background: "transparent", borderRadius: 6, padding: "2px 6px", cursor: "pointer" }}>Esvaziar (usado)</button>}
              <button type="button" onClick={() => setAberto(null)} style={{ fontSize: 10, border: `1px solid ${LINE}`, background: "transparent", borderRadius: 6, padding: "2px 6px", cursor: "pointer", color: MUTED }}>Fechar</button>
            </span>
          </div>
          {["Ataque", "Suporte"].map((nat) => (
            <div key={nat} style={{ marginBottom: 4 }}>
              <div style={{ fontSize: 9, color: MUTED, letterSpacing: 0.5, textTransform: "uppercase", margin: "4px 0 2px" }}>{nat}</div>
              {ALQUIMIA.filter((it) => (it.natureza || it.tipo) === nat).map((it) => (
                <button key={it.id} type="button" onClick={() => { onMudar(encherFrasco(lista, n, aberto, it.id)); setAberto(null); }} title={it.efeito}
                  style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", textAlign: "left", padding: "3px 6px", borderRadius: 6, cursor: "pointer", fontSize: 10.5, color: PARCHMENT,
                    border: `1px solid ${frascos[aberto] === it.id ? PURPLE : "transparent"}`, background: frascos[aberto] === it.id ? `${PURPLE}14` : "transparent" }}>
                  {it.nome}
                  <span style={{ display: "inline-flex", gap: 3, fontSize: 9, pointerEvents: "none" }}>{(it.descritores || it.descritoresConcedidos || []).map((d) => <Descritor key={d} token={d} />)}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 02/12 (Pedro): Encantamentos como runas, no padrão dos Frascos da
// Alquimia (data/runas.js). Passiva em chips no topo (proficiência à
// escolha, +1 grau, teto 3), contadores de mana/SP quebrados, runas por
// grupo (clique equipa), engastes (clique ativa mostrando o custo antes;
// Reparar só fora de combate), resumo ao vivo com avisos de redundância e
// Dreno de Mana/Sensor como botões à parte.
function RunaSvg({ cor, ativa, tamanho = 26 }) {
  return (
    <svg width={tamanho} height={tamanho * 1.15} viewBox="0 0 26 30" aria-hidden="true">
      <path d="M13 1.5 23.5 8v14L13 28.5 2.5 22V8z" fill={ativa ? cor : `${cor}1F`} stroke={cor} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M13 7v16M8.5 11l9 8M17.5 11l-9 8" stroke={ativa ? PANEL : cor} strokeWidth="1.5" strokeLinecap="round" opacity={ativa ? 0.95 : 0.8} />
    </svg>
  );
}
function PainelRunas({ character, habilidadesDoSlot = [], onAtualizar }) {
  const [armada, setArmada] = useState(null); // engaste com o custo à mostra
  const [dica, setDica] = useState(null);
  const efetivo = useMemo(() => comGrausEfetivos(character).character, [character]);
  // Outras fontes dos descritores (raça, arma, equipamento) — sem as runas.
  const outrasFontes = useMemo(() => {
    const semRunas = comGrausEfetivos({ ...character, encantamentosAtivos: [] }).character;
    const arma = getArmaPorId(character.equipamento?.armaId);
    const daArma = arma ? descritoresEfetivosArma(arma, normalizarDescritoresArma(character.equipamento?.descritoresArma ?? character.equipamento?.descritorArmaEscolhido, arma)) : [];
    return [...(semRunas.descritores || []), ...daArma];
  }, [character]);
  const equipadas = runasEquipadasDaFicha(character);
  const maxEquip = maxRunasEquipadas(character);
  const ativas = character.encantamentosAtivos || [];
  const emCombate = !!character.emCombate;
  const maxMp = computeMaxMana(character);
  const maxSp = computeMaxSP(character);
  const mpQuebrada = character.mp?.quebrada || 0;
  const spQuebrado = character.sp?.quebrada || 0;
  const resumo = resumoDasRunas(character, outrasFontes);
  const editar = onAtualizar ? (patch) => { if (patch) onAtualizar(patch); } : null;
  const passiva = character.passivaEncantamentos || null;
  const chip = (ativo, cor = PURPLE) => ({ fontSize: 10.5, padding: "2px 8px", borderRadius: 12, cursor: editar ? "pointer" : "default", border: `1px solid ${ativo ? cor : LINE}`, background: ativo ? `${cor}1F` : "transparent", color: ativo ? cor : PARCHMENT, fontWeight: ativo ? 700 : 400 });
  const contador = (rotulo, x, max, cor) => (
    <span data-contador={rotulo} style={{ fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", color: cor, border: `1px solid ${cor}55`, borderRadius: 6, padding: "2px 7px", background: `${cor}0F` }}>
      {rotulo} {x}/{max}
    </span>
  );
  const usarHabilidade = (m) => {
    const mp = character.mp || { current: 0, max: 3 };
    if (!editar || (mp.current || 0) < (m.custoMp || 0)) return;
    editar({ mp: { ...mp, current: mp.current - (m.custoMp || 0) } });
  };
  const aParte = ["dreno_de_mana", "sensor"].map((id) => getMagiaPorId(id)).filter((m) => m && habilidadesDoSlot.includes(m.id));
  return (
    <div aria-label="Runas de encantamento" style={{ marginTop: 6, padding: 8, borderRadius: 8, border: `1px solid ${PURPLE}55`, background: `${PURPLE}0D` }}>
      <div style={{ fontSize: 9.5, color: PURPLE, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 6 }}>Passiva · +1 grau em (teto 3)</div>
      <div role="group" aria-label="Proficiência da passiva" style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
        {PROFICIENCIAS_LIST.map((p) => (
          <button key={p.key} type="button" aria-pressed={passiva === p.key} disabled={!editar} onClick={() => editar?.({ passivaEncantamentos: passiva === p.key ? null : p.key })} style={chip(passiva === p.key)}>
            {p.label}{passiva === p.key ? ` ${efetivo.proficiencias?.[p.key] ?? 0}` : ""}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
        <span style={{ fontSize: 9.5, color: PURPLE, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase" }}>Runas de encantamento</span>
        {contador("Mana quebrada", mpQuebrada, maxMp, MP_COLOR)}
        {contador("SP quebrado", spQuebrado, maxSp, SP_COLOR)}
        <label style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, color: emCombate ? EMBER : MUTED }}>
          <input type="checkbox" checked={emCombate} disabled={!editar} onChange={() => editar?.({ emCombate: !emCombate })} /> Em combate
        </label>
      </div>

      {/* Engastes */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {Array.from({ length: Math.max(maxEquip, equipadas.length) }, (_, i) => {
          const id = equipadas[i];
          const runa = id ? RUNAS.find((r) => r.id === id) : null;
          const cor = runa ? grupoDaRuna(id).cor : LINE;
          const ativa = runa && ativas.includes(id);
          const motivo = runa && !ativa ? motivoParaNaoAtivar(character, id) : null;
          return (
            <div key={i} style={{ width: 118, minHeight: 86, borderRadius: 8, padding: 4, border: `1px ${runa ? "solid" : "dashed"} ${armada === i ? PURPLE : runa ? `${cor}99` : LINE}`, background: ativa ? `${cor}14` : "transparent", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <button type="button" aria-label={runa ? `Engaste ${i + 1}: ${runa.nome}${ativa ? " (ativa)" : ""}` : `Engaste ${i + 1}: vazio`} disabled={!runa || !editar}
                onClick={() => setArmada(armada === i ? null : i)} title={runa?.descricao}
                style={{ border: "none", background: "transparent", cursor: runa && editar ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: 0 }}>
                {runa ? <RunaSvg cor={cor} ativa={ativa} /> : <span style={{ width: 26, height: 30, display: "block" }} />}
                <span style={{ fontSize: 9, lineHeight: 1.15, color: runa ? PARCHMENT : MUTED, fontStyle: runa ? "normal" : "italic", textAlign: "center" }}>{runa ? runa.nome.replace(/^Encantamento:\s*/, "") : "engaste vazio"}</span>
                {ativa && <span style={{ fontSize: 8.5, color: cor, fontWeight: 700, letterSpacing: 0.4 }}>ATIVA</span>}
              </button>
              {armada === i && runa && !ativa && (
                <>
                  <button type="button" disabled={!!motivo} onClick={() => { editar(ativarRuna(character, id)); setArmada(null); }} title={motivo || ""}
                    style={{ fontSize: 9.5, borderRadius: 6, padding: "2px 6px", cursor: motivo ? "not-allowed" : "pointer", border: `1px solid ${cor}`, background: motivo ? "transparent" : `${cor}22`, color: motivo ? MUTED : cor }}>
                    Ativar ({textoDoCusto(id)})
                  </button>
                  {motivo && <span style={{ fontSize: 8.5, color: EMBER, textAlign: "center" }}>{motivo}</span>}
                  <button type="button" onClick={() => { editar(desequiparRuna(character, id)); setArmada(null); }} style={{ fontSize: 9, border: "none", background: "transparent", color: MUTED, cursor: "pointer", textDecoration: "underline" }}>tirar do engaste</button>
                </>
              )}
              {armada === i && ativa && (
                <>
                  <button type="button" disabled={emCombate} onClick={() => { editar(repararRuna(character, id, { emCombate })); setArmada(null); }}
                    title={emCombate ? "Só fora de combate" : "Apaga a runa e devolve a mana (o SP quebrado só volta no descanso longo)"}
                    style={{ fontSize: 9.5, borderRadius: 6, padding: "2px 6px", cursor: emCombate ? "not-allowed" : "pointer", border: `1px solid ${emCombate ? LINE : EMBER}`, background: "transparent", color: emCombate ? MUTED : EMBER }}>
                    Reparar (devolve {custoDaRuna(id).mana} mana)
                  </button>
                  {emCombate && <span style={{ fontSize: 8.5, color: MUTED, textAlign: "center" }}>só fora de combate</span>}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Runas por grupo: clique equipa */}
      {GRUPOS_RUNA.map((g) => (
        <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", marginBottom: 4 }}>
          <span style={{ fontSize: 9, color: g.cor, fontWeight: 700, width: 58, textTransform: "uppercase", letterSpacing: 0.4 }}>{g.nome}</span>
          {RUNAS.filter((r) => r.grupo === g.id).map((r) => {
            const ja = equipadas.includes(r.id);
            const cheio = equipadas.length >= maxEquip;
            return (
              <span key={r.id} style={{ position: "relative" }} onMouseEnter={() => setDica(r.id)} onMouseLeave={() => setDica((x) => (x === r.id ? null : x))}>
                {dica === r.id && (
                  <span role="tooltip" data-runa-dica={r.id} style={{ position: "absolute", bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)", zIndex: 40, width: 240, padding: "7px 9px", borderRadius: 8, background: PANEL, border: `1px solid ${g.cor}`, boxShadow: "0 6px 18px #2B211633", pointerEvents: "none", fontSize: 10.5, color: PARCHMENT, lineHeight: 1.4 }}>
                    <strong style={{ display: "block", fontSize: 11.5 }}>{r.nome}</strong>
                    <span style={{ display: "block", fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{g.nome} · {textoDoCusto(r.id)}</span>
                    {r.descricao}
                  </span>
                )}
                <button type="button" aria-label={`Runa ${r.nome}${ja ? " (equipada)" : ""}`} disabled={!editar || ja || cheio} onClick={() => editar(equiparRuna(character, r.id))}
                  style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10, padding: "1px 6px 1px 2px", borderRadius: 12, border: `1px solid ${ja ? g.cor : `${g.cor}66`}`, background: ja ? `${g.cor}1F` : "transparent", color: PARCHMENT, cursor: !editar || ja || cheio ? "default" : "pointer", opacity: !ja && cheio ? 0.5 : 1 }}>
                  <RunaSvg cor={g.cor} ativa={ativas.includes(r.id)} tamanho={14} />
                  {r.nome.replace(/^Encantamento:\s*/, "")}{r.custoSpQuebrado ? " ✦" : ""}
                </button>
              </span>
            );
          })}
        </div>
      ))}
      <div style={{ fontSize: 9, color: MUTED, margin: "2px 0 6px" }}>Clique numa runa para equipar (máx. {maxEquip}{character.conduiteAtivo ? ", o Conduíte ocupa 1 dos 3 espaços" : ""}); clique no engaste para ativar. ✦ = quebra também 1 SP.</div>

      {/* Resumo ao vivo */}
      <div data-resumo-runas style={{ fontSize: 10.5, color: PARCHMENT, lineHeight: 1.6, borderTop: `1px dashed ${LINE}`, paddingTop: 6 }}>
        <span style={{ color: MUTED }}>Seus ataques ganham:</span> {resumo.ataque.length ? resumo.ataque.map((d) => <Descritor key={d} token={d} />) : <em style={{ color: MUTED }}>nada</em>}
        <span style={{ color: MUTED }}> · Você ganha:</span> {resumo.voce.length ? resumo.voce.map((d) => <Descritor key={d} token={d} />) : <em style={{ color: MUTED }}>nada</em>}
        {resumo.especiais.length > 0 && <span style={{ color: MUTED }}> · Ativa: {resumo.especiais.join(", ")}</span>}
        {resumo.avisos.map((a) => (
          <div key={a} data-aviso-redundancia style={{ fontSize: 10, color: BRASS_BRIGHT }}>⚠ {a} (o descritor já vem de outra fonte).</div>
        ))}
      </div>

      {/* Dreno de Mana e Sensor: habilidades à parte */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
        <span style={{ fontSize: 9, color: MUTED, textTransform: "uppercase", letterSpacing: 0.4 }}>Habilidades à parte</span>
        {aParte.length === 0 && <span style={{ fontSize: 9.5, color: MUTED, fontStyle: "italic" }}>Dreno de Mana e Sensor entram pelas habilidades do ofício (clique na disciplina).</span>}
        {aParte.map((m) => {
          const semMp = (character.mp?.current || 0) < (m.custoMp || 0);
          return (
            <button key={m.id} type="button" title={m.efeito + (m.semRolagem ? "" : " A rolagem do ataque fica no painel Magia.")} disabled={!editar || semMp} onClick={() => usarHabilidade(m)}
              style={{ fontSize: 10.5, padding: "3px 9px", borderRadius: 6, border: `1px solid ${PURPLE}`, background: `${PURPLE}12`, color: semMp ? MUTED : PURPLE, cursor: !editar || semMp ? "not-allowed" : "pointer" }}>
              {m.nome} — Usar (−{m.custoMp} MP)
            </button>
          );
        })}
      </div>
    </div>
  );
}

// 02/12 (docs/revisao/ATUALIZACAO_02-12.md seção 5): mesa de estilo da
// Maestria de Estilo, no padrão dos Frascos/Runas (data/estilo.js).
function MesaDeEstilo({ character, maestria, arma, onAtualizar }) {
  const e = estiloDaFicha(character);
  const postura = posturaAtiva(character, maestria);
  const mods = modificadoresDisponiveis(character, maestria);
  const custo = custoDoUso(character, maestria);
  const mp = character.mp || { current: 0, max: 3 };
  const maxMp = computeMaxMana(character);
  const editar = onAtualizar ? (patch) => { if (patch) onAtualizar(patch); } : null;
  const descArma = arma?.descritores || [];
  const previa = aplicarEstiloNoAtaque(character, maestria, descArma);
  const trocaGratis = trocaGratisRestante(character);
  const caixa = { marginTop: 6, padding: 8, borderRadius: 8, border: `1px solid ${PURPLE}55`, background: `${PURPLE}0D` };
  const titulo = { fontSize: 9.5, color: PURPLE, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", margin: "2px 0 6px" };
  return (
    <div aria-label="Mesa de estilo" style={caixa}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, color: PARCHMENT, fontWeight: 700 }}>Maestria de Estilo</span>
        <span style={{ fontSize: 10, color: MUTED }}>{nomeDaDisciplina(getDisciplinaPorId(maestria.disciplinaId))}{arma ? ` · arma: ${arma.nome}` : ""}</span>
        <span data-estilo-contadores style={{ marginLeft: "auto", fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>
          {maestria.modal && <>Troca grátis {trocaGratis}/1 · </>}MP {mp.current ?? 0}/{maxMp}
        </span>
      </div>

      {maestria.modal && (
        <>
          <div style={titulo}>1. Postura (clique para trocar · 1ª troca da cena grátis, depois {CUSTO_TROCA_POSTURA} MP — o app não desconta, reduza o MP você mesmo)</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))", gap: 6, marginBottom: 8 }}>
            {POSTURAS.map((p) => {
              const ativa = (postura?.id || null) === p.id;
              const bloqueada = p.id && !maestria.posturasDesbloqueadas.includes(p.id);
              const semMp = false; // 02/12: a troca não desconta MP no app
              return (
                <button key={p.id || "nenhuma"} type="button" aria-pressed={ativa} aria-label={`Postura ${p.nome}${bloqueada ? " (bloqueada)" : ""}`}
                  disabled={!editar || ativa || bloqueada || semMp} onClick={() => editar(trocarPostura(character, maestria, p.id))}
                  title={bloqueada ? "Desbloqueie a postura na disciplina" : semMp ? `Precisa de ${CUSTO_TROCA_POSTURA} MP` : ""}
                  style={{ textAlign: "left", padding: "8px 9px", borderRadius: 8, cursor: !editar || ativa || bloqueada || semMp ? "default" : "pointer",
                    border: ativa ? `2px solid ${p.cor}` : `1px solid ${LINE}`, background: ativa ? `${p.cor}1F` : PANEL, opacity: bloqueada ? 0.45 : 1, color: p.cor }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>{p.nome}</div>
                  <div style={{ fontSize: 9.5, color: MUTED }}>{bloqueada ? "bloqueada" : ativa ? "ativa" : !trocaGratis ? `trocar: ${CUSTO_TROCA_POSTURA} MP (desconte)` : p.extras.length ? `+ ${p.extras.map((x) => DESCRITOR_INFO[x]?.label || x).join(" ou ")}` : p.id === "postura-ofensiva" ? "ataques + Letal" : "—"}</div>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div style={titulo}>{maestria.modal ? "2. " : ""}Modificador do próximo ataque</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
        {mods.map((m) => {
          const on = e.modificadores.includes(m);
          const repete = repeteNaFicha(m, character, maestria, descArma);
          const bloqueado = !e.modificadores.length && custo.mp > (mp.current || 0);
          return (
            <button key={m} type="button" aria-pressed={on} aria-label={`Modificador ${DESCRITOR_INFO[m]?.label || m}${repete ? " (repete)" : ""}`} disabled={!editar || on || bloqueado}
              onClick={() => editar(escolherModificador(character, maestria, m))}
              style={{ borderRadius: 999, padding: "4px 12px", fontSize: 11.5, cursor: !editar || on || bloqueado ? "default" : "pointer",
                border: on ? `2px solid ${PURPLE}` : `1px solid ${LINE}`, background: on ? `${PURPLE}1A` : "#fff", color: PARCHMENT, opacity: bloqueado && !on ? 0.5 : 1 }}>
              <span style={{ pointerEvents: "none" }}><Descritor token={m} /></span>
              {repete && <span style={{ fontSize: 9.5, color: BRASS_BRIGHT, marginLeft: 4 }}>repete</span>}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 10.5, color: MUTED, marginBottom: 6 }}>
        <span data-estilo-custo>
          {e.modificadores.length ? "Uso já pago — trocar a ficha não custa." : custo.gratis ? `Este uso: 0 MP (1º ${custo.gratis === "turno" ? "do turno" : "da cena"})` : `Este uso: ${custo.mp} MP`}
        </span>
        {maestria.modal && (
          <button type="button" aria-pressed={e.segundo} disabled={!editar || (!e.segundo && (mp.current || 0) < CUSTO_SEGUNDO_MODIFICADOR)} onClick={() => editar(alternarSegundo(character, maestria))}
            style={{ fontSize: 10.5, padding: "3px 10px", borderRadius: 6, cursor: "pointer", border: `1px solid ${e.segundo ? PURPLE : LINE}`, background: e.segundo ? `${PURPLE}1A` : "transparent", color: PURPLE }}>
            {e.segundo ? "Segundo modificador ligado (clique pra devolver os 2 MP)" : `Segundo modificador (${CUSTO_SEGUNDO_MODIFICADOR} MP)`}
          </button>
        )}
      </div>

      <div data-estilo-resumo style={{ borderRadius: 8, border: `1px solid ${LINE}`, background: PANEL, padding: "7px 9px", fontSize: 11, color: PARCHMENT, lineHeight: 1.5 }}>
        <div style={{ ...titulo, margin: "0 0 3px" }}>{maestria.modal ? "3. " : ""}Próximo ataque</div>
        {previa.linhas.length || arma ? (
          <>
            <div>{arma ? arma.nome : "Ataque"}{descArma.length ? <> ({descArma.map((d) => <Descritor key={d} token={d} />)})</> : null}</div>
            {previa.linhas.map((l) => <div key={l}>· {l}</div>)}
            {previa.dadosExtras > 0 && <div>· +{previa.dadosExtras}d10 no ataque</div>}
          </>
        ) : <em style={{ color: MUTED }}>Escolha um modificador acima.</em>}
        {postura?.id === "postura-veloz" && <div style={{ color: MUTED }}>Postura Veloz: você ganha Veloz (se já tem, Sortudo; se já tem Sortudo, Potente Destreza).</div>}
        <div style={{ fontSize: 9.5, color: MUTED, marginTop: 3 }}>O modificador entra no próximo ataque rolado na ficha (Ataque ou Magia) e é consumido nele; a postura continua.</div>
      </div>
    </div>
  );
}

function ChipsHabilidadesDisciplina({ ids, onClick }) {
  const magias = (ids || []).map((id) => getHabilidadeDeOficioPorId(id)).filter(Boolean);
  if (magias.length === 0) return null;
  return (
    <div
      onClick={onClick}
      style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6, cursor: onClick ? "pointer" : "default" }}
      title={onClick ? "Clique pra trocar as magias equipadas" : undefined}
    >
      {magias.map((m) => (
        <div key={m.id} title={descricaoCurtaMagia(m)} style={{ fontSize: 10, color: PARCHMENT, background: `${PURPLE}18`, border: `1px solid ${PURPLE}55`, borderRadius: 5, padding: "3px 7px", lineHeight: 1.3 }}>
          {m.nome}
        </div>
      ))}
    </div>
  );
}

// Exportado (além do default App) só pra teste de render — ver
// characterForm.render.test.js. `initialTestPanelMode` também é um seam de
// teste: a prop nunca é passada pelo App de verdade.
export function CharacterSheet({ character, onBack, onEdit, onRequestDelete, onRestoreAttacks, onPrev, onNext, onUpdateCharacter, initialTestPanelMode = "teste" }) {
  // Grau EFETIVO (base salvo na ficha + bônus de habilidade de raça, com teto
  // C) — usado em TODO lugar que mostra ou rola um atributo/proficiência
  // (barras, Acerto/Dano/Defesa, Teste, Ataque). `character` cru só continua
  // sendo usado pros campos que o bônus não toca (nome, imagem, hp/mp/sp,
  // raça texto livre etc.) e pra abrir o formulário de edição — editar sempre
  // mexe no grau BASE, nunca no efetivo. Ver racasCatalogo.js:comGrausEfetivos.
  const { character: characterEfetivo, bonusAplicado } = useMemo(() => comGrausEfetivos(character), [character]);
  // Tem Resistente de alguma fonte, ignorando a marca de 1º agravante da
  // cena (que tira o Resistente do characterEfetivo) — pra ficha saber se
  // mostra a marca.
  const temResistenteBase = useMemo(() => (
    character.agravanteNaCena
      ? (comGrausEfetivos({ ...character, agravanteNaCena: false }).character.descritores || []).includes("resistente")
      : (characterEfetivo.descritores || []).includes("resistente")
  ), [character, characterEfetivo]);
  const [rollAttr, setRollAttr] = useState(ATRIBUTOS_GERAIS_LIST[0].key);
  const [rollProf, setRollProf] = useState(PROFICIENCIAS_LIST[0].key);
  // Limiar de sucesso do Teste — Atributo + Perícia: ajustável pelo jogador,
  // padrão 5 ("dado > 5", ou seja, bate 6 = sucesso) — voltou a ser editável
  // em 08/10 (decisão do Pedro, revertendo a trava do mesmo dia).
  const [successThreshold, setSuccessThreshold] = useState(5);
  // Dados extra do Teste — pode ser negativo pra TIRAR dados do pool, não só
  // adicionar (pedido do Pedro, 14/10, mais tarde: "substitua dados extras
  // ascensão por apenas dados extras e me faça ter a opção de tirar dados
  // também"). Sem o Math.max(0, ...) de antes; rollSuccessDice já tem seu
  // próprio piso de 1 dado, então não precisa clampar aqui.
  const [dadosExtraTeste, setDadosExtraTeste] = useState(0);
  const [history, setHistory] = useState([]);
  // `rolling` = true enquanto a rolagem COMPLETA (botão Rolar) está animando
  // (todos os dados pousam em cascata — ver rolagemAnimada.js); desabilita o
  // botão Rolar e mantém o resumo escondido até o último dado pousar.
  const [rolling, setRolling] = useState(false);
  // Índice do dado que está no meio de um re-roll de MP (só ESSE dado
  // anima — spec "MP: só aquele dado faz o tumble"); null = nenhum.
  const [animatingIndex, setAnimatingIndex] = useState(null);
  // Índice do dado que acabou de ganhar +5 de SP (pulso de brilho, sem
  // tumble — o valor já troca na hora); null = nenhum.
  const [pulseIndex, setPulseIndex] = useState(null);
  const pulseTimeoutRef = useRef(null);
  useEffect(() => () => clearTimeout(pulseTimeoutRef.current), []);
  const reducedMotion = usePrefersReducedMotion();
  const [lastRoll, setLastRoll] = useState(null);
  // Painel "Teste — Atributo + Perícia / Ataque": dois modos escolhidos por um
  // seletor no topo. `initialTestPanelMode` só existe pra teste de render (o
  // app de verdade nunca passa essa prop — o modo real sempre começa em
  // "teste", preservando o comportamento de antes da feature).
  const [rollPanelMode, setRollPanelMode] = useState(initialTestPanelMode);
  // Base mágica (docs/SISTEMA_MAGIA.md item 4): opção no seletor de Atributo
  // Geral do Teste — 2d10 + mana gasta ACIMA do custo da magia, sem ler
  // atributo nenhum da ficha. BASE_MAGICA_KEY é um valor sentinela que nunca
  // colide com uma key de ATRIBUTOS_GERAIS_LIST de verdade.
  const [manaGastaTeste, setManaGastaTeste] = useState(1);
  const [custoMagiaTeste, setCustoMagiaTeste] = useState(1);
  // Modo Ataque (14/10, mais tarde, pedido do Pedro: "em vez de escolher que
  // tipo de ataque, me faça escolher o atributo para o ataque, a
  // proficiência, e a característica... e aplique a característica") — saiu
  // o seletor de ataque salvo/catalogado (`ataqueOptions`/`ataqueIdx`),
  // virou montagem livre: Atributo + Proficiência (igual diceAtaqueFisico) +
  // características (descritores do próprio ataque, ex.: Letal/Saturante/
  // Perfurante/Sortudo) aplicadas direto na rolagem via `descritoresAtaque`.
  const [ataqueAtributo, setAtaqueAtributo] = useState("destreza");
  const [ataqueProf, setAtaqueProf] = useState("combateCorpoACorpo");
  const [ataqueCaracteristicas, setAtaqueCaracteristicas] = useState([]);
  // Alvo sintético do modo Ataque (igual o Confronto, mas sem ficha de
  // verdade) — compartilhado com o modo Magia (`ataqueAlvoSintetico` abaixo).
  // Vigor continua pedido à parte (decide agravante x superficial, não é
  // dado de dados) — "Atributo de defesa"/"Resistência Física" saíram,
  // viraram um número direto de dados (pedido do Pedro: "em vez de
  // perguntar o vigor e atributo de defesa do alvo, apenas dê a opção de
  // quantos dados o jogador defensor rola e a opção de qual característica
  // possui... e aplique").
  const [ataqueVigorGrau, setAtaqueVigorGrau] = useState(1);
  const [ataqueDadosDefesa, setAtaqueDadosDefesa] = useState(2);
  // 07/11 (Pedro): dados extras no ataque (nd10 a mais) e o tipo de defesa
  // do alvo — esquiva (Preciso desconta), bloqueio (Esmagador desconta) ou
  // outra (nenhum dos dois).
  const [ataqueDadosExtras, setAtaqueDadosExtras] = useState(0);
  const [ataqueTipoDefesa, setAtaqueTipoDefesa] = useState("outra");
  const [ataqueCaracteristicasAlvo, setAtaqueCaracteristicasAlvo] = useState([]);
  const [ataqueResult, setAtaqueResult] = useState(null);
  const [ataqueHistory, setAtaqueHistory] = useState([]);
  // Modo Magia (docs/SISTEMA_MAGIA.md itens 4/6/7/9): conjura uma magia do
  // catálogo (data/magias.js) contra o mesmo alvo sintético do modo Ataque.
  const [magiaId, setMagiaId] = useState(MAGIAS[0]?.id);
  const [manaGastaMagia, setManaGastaMagia] = useState(MAGIAS[0]?.custoMp ?? 1);
  // Limiar de sucesso e dados extra do modo Magia (14/10, mais tarde, pedido
  // do Pedro: "nas magias, faça eu poder botar também as opções de Limiar
  // de sucesso (dado >) e Dados extra") — mesmo par de campos que já existia
  // na aba Teste, agora editável aqui também. `limiarMagia` pula o cálculo
  // automático de limiarAtaque (Blindado/Perfurante) — ver resolveAtaque
  // (limiarOverride); `dadosExtraMagia` soma direto no pool (pode ser
  // negativo, tira dados).
  const [limiarMagia, setLimiarMagia] = useState(5);
  const [dadosExtraMagia, setDadosExtraMagia] = useState(0);
  const [magiaResult, setMagiaResult] = useState(null);
  const [magiaHistory, setMagiaHistory] = useState([]);
  // Disciplinas (docs/DISCIPLINAS_MAGIA.md, 14/10): até 3 slots na ficha
  // (character.disciplinas — substitui o painel "Classes" e o antigo
  // checkbox solto "Ofícios Mágicos"/"Magia Inata" de 14/10 anterior), cada
  // um com até 3 magias próprias equipadas (ver DisciplinaSlotPicker, aberto
  // pelo clique na SlotBox "Disciplina N" no painel Raça e Disciplinas).
  // `disciplinaMagica` (oficiosMagicos/oficiosExtras/magiaInata/magiasAtivas)
  // é DERIVADO de character.disciplinas por racasCatalogo.js:comGrausEfetivos
  // — só leitura aqui, nunca editado direto.
  const disciplinasPersonagem = character.disciplinas || [];
  const disciplinaMagica = characterEfetivo.disciplinaMagica || { oficiosMagicos: [], oficiosExtras: 0, magiaInata: false, magiasAtivas: [] };
  const temDisciplina = disciplinaMagica.oficiosMagicos.length > 0 || !!disciplinaMagica.magiaInata;
  // 23/10 (docs/ATUALIZACAO_23-10.md): magias de OUTROS ofícios (Dreno de
  // Mana em Encantamentos; Lança Longínqua/Chuva de Lâminas/Chama Mágica em
  // Invocação) ficam disponíveis pra conjurar automaticamente assim que o
  // ofício dono está equipado, sem precisar "equipar" (os 3 slots só
  // existem de verdade pra Magias de guerra/Magia Inata — ver nota em
  // data/magias.js:DISCIPLINAS). Sensor, sem disciplinaId, fica disponível
  // com qualquer ofício mágico equipado ("qualquer ofício pode pegar").
  const magiasEquipadasDeGuerra = (temDisciplina && disciplinaMagica.magiasAtivas.length > 0)
    ? MAGIAS.filter((m) => disciplinaMagica.magiasAtivas.includes(m.id))
    : MAGIAS;
  const magiasAutomaticasDeOutrosOficios = MAGIAS.filter((m) => {
    if (magiasEquipadasDeGuerra.some((x) => x.id === m.id)) return false;
    if (m.id === "sensor") return disciplinaMagica.oficiosMagicos.length > 0;
    return m.disciplinaId && m.disciplinaId !== "oficio-magias-de-guerra" && disciplinaMagica.oficiosMagicos.includes(m.disciplinaId);
  });
  const magiasDisponiveis = [...magiasEquipadasDeGuerra, ...magiasAutomaticasDeOutrosOficios];
  // Atributo do pool de ataque mágico (24/10, docs/ATUALIZACAO_24-10.md
  // seção 1): o jogador escolhe, a cada conjuração, qualquer Atributo Geral
  // ("conforme a magia e a cena") — soma com Magia Ofensiva, ver
  // diceAtaqueMagico(..., atributoKey, ...). A contagem de ofícios não
  // entra mais.
  const [fonteMagia, setFonteMagia] = useState("inteligencia");
  // Índice do espaço de Disciplina aberto: 0-2 (um dos 3 normais), "extra"
  // (o 4º encaixe da secundária "Vaga de Disciplina" do Humano) ou null
  // (fechado) — abre o DisciplinaSlotPicker (distinto de slotAberto, que é
  // das Habilidades Passivas de Combate, abaixo).
  const [disciplinaSlotAberto, setDisciplinaSlotAberto] = useState(null);
  // "principal" | "secundaria" | null (fechado) — abre o HabilidadeRacaPicker
  // (14/10, mais tarde, pedido do Pedro: escolher clicando na ficha, mesmo
  // padrão do disciplinaSlotAberto acima). Só usado quando a secundária NÃO
  // é a "Vaga de Disciplina" do Humano (nesse caso o clique na caixa da
  // secundária já abre o disciplinaSlotAberto="extra" de cima).
  const [habilidadeRacaAberta, setHabilidadeRacaAberta] = useState(null);
  // Índice do espaço de habilidade aberto na tabela de 3 caixas (null = fechado).
  const [slotAberto, setSlotAberto] = useState(null);
  const habilidadesFicha = character.habilidadesFicha || { ativas: [], especial: [], racial: [], passivas: [], extras: [] };
  const itens = character.itens || { usaveis: [], principais: [], armadura: [] };
  const attacks = character.attacks || [];
  const attackNames = new Set(attacks.map((a) => (a.nome || "").trim().toLowerCase()));
  const missingDefaultAttacks = defaultAttacksForCharacter().filter((a) => !attackNames.has(a.nome.trim().toLowerCase()));
  // Magias OFENSIVAS equipadas em alguma disciplina (exclui Escudo de Mana —
  // semRolagem — e Sensor — placeholder) — 14/10, mais tarde, pedido do
  // Pedro: "quando uma habilidade de disciplina for um ataque ou habilidade,
  // que ela apareça nos ataques". Vira uma entrada "pseudo-ataque" (marcada
  // com `magiaId`) só pro painel "Ataques" listar junto dos físicos — ver
  // AttackCard acima. Não entra em `character.attacks` (nada é persistido,
  // recalculado toda renderização a partir das disciplinas equipadas) nem no
  // seletor da aba "Ataque" do painel Teste — conjurar de verdade (com
  // escolha de mana extra/fonte do pool) continua só na aba "Magia".
  const ataquesDasDisciplinas = disciplinaMagica.magiasAtivas
    .map((id) => getMagiaPorId(id))
    .filter((m) => m && !m.semRolagem && !m.placeholder)
    .map((m) => ({
      nome: m.nome, tipo: "magico", magiaId: m.id,
      descritores: m.descritores, feridas: m.feridas, superficial: m.superficial, emArea: m.emArea,
      ajusteDados: m.ajusteDados, custoMp: m.custoMp,
    }));
  // Arma equipada (21/10, docs/ATUALIZACAO_21-10.md item 6, catálogo em
  // data/armas.js): mesmo padrão dos ataques de magia acima — derivada toda
  // renderização a partir de character.equipamento.armaId/nomeArma/
  // temPericiaArma, não persistida em character.attacks.
  const armaEquipadaCatalogo = getArmaPorId(character.equipamento?.armaId);
  const armaEquipadaAtaque = armaEquipadaCatalogo ? {
    nome: character.equipamento?.nomeArma?.trim() || armaEquipadaCatalogo.nome,
    tipo: armaEquipadaCatalogo.familia === "Arma de fogo" ? "arma_de_fogo" : "marcial",
    profKey: profKeyDaArma(armaEquipadaCatalogo),
    atributoKey: "destreza",
    feridas: armaEquipadaCatalogo.feridas,
    superficial: armaEquipadaCatalogo.superficial,
    // 28/10: os descritores marcados no slot Arma (um ou os dois), ver
    // data/armas.js:normalizarDescritoresArma.
    descritores: descritoresEfetivosArma(armaEquipadaCatalogo, normalizarDescritoresArma(character.equipamento?.descritoresArma ?? character.equipamento?.descritorArmaEscolhido, armaEquipadaCatalogo)),
  } : null;
  const hasHabilidades = ["ativas", "especial", "racial", "passivas", "extras"].some((k) => (habilidadesFicha[k] || []).length);

  const usandoBaseMagicaNoTeste = rollAttr === BASE_MAGICA_KEY;
  const rollAttrGrade = characterEfetivo.atributosGerais?.[rollAttr] ?? 1;
  const rollProfGrade = characterEfetivo.proficiencias?.[rollProf] ?? 1;
  const diceDoAtributoTeste = usandoBaseMagicaNoTeste
    ? diceBaseMagica(manaGastaTeste, custoMagiaTeste)
    : grauNumero(rollAttrGrade);
  const totalDice = diceDoAtributoTeste + grauNumero(rollProfGrade) + dadosExtraTeste;

  // O resultado (os 3d10) é calculado AQUI, antes de qualquer animação — a
  // animação só revela o que já foi decidido, nunca o contrário. `lastRoll`
  // fica disponível na hora pros <Die> saberem o valor final de cada dado
  // (cada um esconde isso sozinho piscando números aleatórios enquanto
  // `rolling`), mas o RESUMO (sucessos/crítico/super sucesso) e o histórico
  // só aparecem quando o último dado pousa — ver JSX abaixo (`{!rolling &&
  // lastRoll && (...)}`) e duracaoRolagem (rolagemAnimada.js).
  function roll() {
    if (rolling || animatingIndex !== null) return;
    const result = rollSuccessDice(totalDice, successThreshold);
    setLastRoll(result);
    if (reducedMotion) {
      setHistory((h) => [{ ...result, attr: rollAttr, prof: rollProf, id: Date.now() }, ...h].slice(0, 6));
      return;
    }
    setRolling(true);
    const duracao = duracaoRolagem(Math.max(0, result.dice.length - 1), false);
    setTimeout(() => {
      setRolling(false);
      setHistory((h) => [{ ...result, attr: rollAttr, prof: rollProf, id: Date.now() }, ...h].slice(0, 6));
    }, duracao);
  }

  // Modo Ataque do mesmo painel: montagem livre (Atributo + Proficiência +
  // características, ver estados acima) contra um alvo SINTÉTICO (sem ficha
  // de verdade). Alvo sintético (mesma ideia do Confronto, mas sem ficha de
  // verdade) — Vigor à parte (ferimento) + dados de defesa diretos +
  // características escolhidas (ex.: Blindado, Resiste a Magia) viram
  // `descritores` — compartilhado com o modo Magia logo abaixo.
  const ataqueAlvoSintetico = {
    atributosGerais: { vigor: ataqueVigorGrau },
    descritores: ataqueCaracteristicasAlvo,
  };

  // 02/12 (Maestria de Estilo): postura + modificador escolhido na mesa de
  // estilo entram no próximo ataque rolado aqui e o modificador é consumido.
  const maestriaDaFicha = maestriaDoPersonagem(disciplinasDoPersonagem(character));
  function consumirEstilo(patchExtra = null) {
    const c = consumirModificadores(character);
    if (onUpdateCharacter && (c || patchExtra)) onUpdateCharacter(character.id, { ...(patchExtra || {}), ...(c || {}) });
  }
  function rollAtaque() {
    const estilo = aplicarEstiloNoAtaque(character, maestriaDaFicha, ataqueCaracteristicas);
    const totalDiceAtaque = diceAtaqueFisico(characterEfetivo, ataqueAtributo, ataqueProf, 0) + (ataqueDadosExtras || 0) + estilo.dadosExtras;
    // descritoresEfetivosDoAtaque soma a Queimadura concedida pelo PERSONAGEM
    // (Encantamento Flamejante, 19/10) às características escolhidas aqui.
    consumirEstilo();
    const r = resolveAtaque({
      attacker: characterEfetivo, defender: ataqueAlvoSintetico,
      totalDiceAtaque, descritoresAtaque: descritoresEfetivosDoAtaque(characterEfetivo, { descritores: estilo.descritores }),
      feridas: 1, superficial: false,
      totalDiceDefesaManual: ataqueDadosDefesa,
      defesaAtributo: ataqueTipoDefesa === "esquiva" ? "destreza" : ataqueTipoDefesa === "bloqueio" ? "forca" : undefined,
    });
    setAtaqueResult(r);
    const atkNome = `${ATRIBUTOS_GERAIS_LIST.find((a) => a.key === ataqueAtributo)?.label || ataqueAtributo} + ${PROFICIENCIAS_LIST.find((p) => p.key === ataqueProf)?.label || ataqueProf}`;
    setAtaqueHistory((h) => [{ ...r, atkNome, id: Date.now() }, ...h].slice(0, 6));
  }

  // Modo Magia: conjura uma magia do catálogo (data/magias.js) contra o MESMO
  // alvo sintético do modo Ataque — desconta o custo da mana da ficha (item
  // 7) e, se a magia não for "sem rolagem" (Escudo de Mana), rola Base mágica
  // + atributo à escolha (fonteMagia) + Magia Ofensiva via
  // resolveAtaque. Depois de conjurar, rola a recuperação de mana na cena
  // (item 6, fórmula atualizada em 14/10: Ofícios + mana gasta) e guarda em
  // mp.recuperarPendente — ver botões "Início de turno"/"Fim de cena" no
  // painel de Recursos.
  const magiaSelecionada = getMagiaPorId(magiaId) || MAGIAS[0];
  const manaAtual = character.mp?.current ?? 0;
  const manaInsuficiente = manaGastaMagia > manaAtual;

  function castMagia() {
    if (!onUpdateCharacter || manaInsuficiente) return;
    const manaGasta = manaGastaMagia;
    let resultadoAtaque = null;
    let estiloConsumido = null;
    if (!magiaSelecionada.semRolagem) {
      // 02/12: postura + modificador da Maestria de Estilo também valem na magia.
      const estilo = aplicarEstiloNoAtaque(character, maestriaDaFicha, magiaSelecionada.descritores || []);
      estiloConsumido = consumirModificadores(character);
      const totalDiceAtaque = diceAtaqueMagico(characterEfetivo, manaGasta, magiaSelecionada.custoMp || 0, fonteMagia, magiaSelecionada.ajusteDados || 0) + dadosExtraMagia + estilo.dadosExtras;
      // descritoresEfetivosDoAtaque soma a Queimadura concedida pelo
      // PERSONAGEM (Encantamento Flamejante, 19/10) aos descritores da magia
      // — "os ataques do usuário (físicos e mágicos) ganham Queimadura 1".
      resultadoAtaque = resolveAtaque({
        attacker: characterEfetivo, defender: ataqueAlvoSintetico,
        totalDiceAtaque, descritoresAtaque: descritoresEfetivosDoAtaque(characterEfetivo, { ...magiaSelecionada, descritores: estilo.descritores }),
        feridas: magiaSelecionada.feridas || 1, superficial: !!magiaSelecionada.superficial,
        limiarOverride: limiarMagia, totalDiceDefesaManual: ataqueDadosDefesa,
      });
    }
    const rolagemRecuperacao = rollSuccessDice(diceRecuperacaoMana(characterEfetivo, manaGasta), LIMIAR_SUCESSO);
    const manaRecuperada = Math.min(rolagemRecuperacao.successes, manaGasta);
    const r = { magia: magiaSelecionada, manaGasta, resultadoAtaque, rolagemRecuperacao, manaRecuperada };
    setMagiaResult(r);
    setMagiaHistory((h) => [{ ...r, id: Date.now() }, ...h].slice(0, 6));
    const mpAtual = character.mp || { current: 0, max: 3 };
    onUpdateCharacter(character.id, {
      ...(estiloConsumido || {}),
      mp: {
        ...mpAtual,
        current: Math.max(0, mpAtual.current - manaGasta),
        recuperarPendente: (mpAtual.recuperarPendente || 0) + manaRecuperada,
      },
    });
  }

  function inicioDeTurno() {
    if (!onUpdateCharacter) return;
    const mpAtual = character.mp || { current: 0, max: 3 };
    const max = computeMaxMana(character);
    // Mana quebrada (21/10): o teto que a mana recupera é max - quebrada,
    // nunca max sozinho — mana quebrada só volta reparando (fora de
    // combate), não no início de turno.
    const teto = Math.max(0, max - (mpAtual.quebrada || 0));
    onUpdateCharacter(character.id, {
      mp: { ...mpAtual, current: Math.min(teto, mpAtual.current + (mpAtual.recuperarPendente || 0)), recuperarPendente: 0 },
      // 06/11: libera os usos "1ª vez do turno grátis" (Maestria de Estilo no Modal).
      usosTurno: {},
    });
  }

  function fimDeCena() {
    if (!onUpdateCharacter) return;
    const mpAtual = character.mp || { current: 0, max: 3 };
    const max = computeMaxMana(character);
    // Mana quebrada (21/10): mesmo no fim de cena, só a mana GASTA normal
    // volta ao máximo — a quebrada continua quebrada até reparar.
    const teto = Math.max(0, max - (mpAtual.quebrada || 0));
    // 04/11 (docs/revisao/ATUALIZACAO_04-11.md, regra 3): SP gasto volta
    // no fim da cena (o quebrado continua quebrado) e os usos "1x por
    // cena" das habilidades de arquétipo são liberados.
    const spAtual = character.sp || { current: 0, max: computeMaxSP(character) };
    const tetoSp = Math.max(0, computeMaxSP(character) - (spAtual.quebrada || 0));
    onUpdateCharacter(character.id, {
      mp: { ...mpAtual, current: teto, recuperarPendente: 0 },
      sp: { ...spAtual, current: Math.max(spAtual.current ?? 0, tetoSp) },
      usosCena: {},
      usosTurno: {},
      // 05/11: a marca "já sofreu o 1º agravante da cena" (que desliga o
      // Resistente, ver racasCatalogo.js:comGrausEfetivos) volta a zero.
      agravanteNaCena: false,
    });
  }

  // Grava a habilidade escolhida num dos espaços da tabela. A lista `procs`
  // fica densa (sem buracos): esvaziar um espaço puxa os seguintes pra trás.
  function setProcNoSlot(indice, procId) {
    if (!onUpdateCharacter) return;
    const atuais = (character.procs || []).filter(Boolean).slice(0, MAX_PROCS);
    let novos;
    if (procId === null) {
      novos = atuais.filter((_, i) => i !== indice);
    } else if (indice < atuais.length) {
      novos = atuais.map((id, i) => (i === indice ? procId : id));
    } else {
      novos = [...atuais, procId];
    }
    novos = novos.filter((id, i) => novos.indexOf(id) === i).slice(0, MAX_PROCS);
    onUpdateCharacter(character.id, { procs: novos });
  }

  // Ajuste rápido de grau arrastando a AttrBar (14/10, pedido do Pedro) —
  // grava direto no BASE salvo (atributosGerais/proficiencias), sem passar
  // pelo formulário. undefined quando não há onUpdateCharacter (ex: Confronto
  // mostrando um personagem só-leitura) pra AttrBar nem tentar ficar editável.
  const setAtributoGeral = onUpdateCharacter
    ? (chave, grau) => onUpdateCharacter(character.id, { atributosGerais: { ...character.atributosGerais, [chave]: grau } })
    : undefined;
  const setProficiencia = onUpdateCharacter
    ? (chave, grau) => onUpdateCharacter(character.id, { proficiencias: { ...character.proficiencias, [chave]: grau } })
    : undefined;

  function recomputeRoll(dice) {
    const successes = dice.filter((d) => d === 10 || d > successThreshold).length;
    const criticos = dice.filter((d) => d === 10).length;
    const superSucesso = successes >= 3;
    return { dice, successes, criticos, superSucesso };
  }

  // MP: gasta 1 pra re-rolar um dado. O valor novo já vem pronto (igual
  // sempre foi) — só ESSE dado anima (tumble ~1s, sem atraso de posição:
  // duracaoRolagem(0, ...)), e o recálculo (recomputeRoll) só é aplicado
  // quando ele pousa, pro resumo não mudar antes da hora.
  function gastarMpRerolar(index) {
    if (!lastRoll || !onUpdateCharacter || (character.mp?.current || 0) <= 0 || rolling || animatingIndex !== null) return;
    const novoDado = Math.floor(Math.random() * 10) + 1;
    const novosDados = [...lastRoll.dice];
    novosDados[index] = novoDado;
    const recomputado = recomputeRoll(novosDados);
    onUpdateCharacter(character.id, { mp: { ...character.mp, current: character.mp.current - 1 } });
    if (reducedMotion) {
      setLastRoll(recomputado);
      return;
    }
    setAnimatingIndex(index);
    setTimeout(() => {
      setLastRoll(recomputado);
      setAnimatingIndex(null);
    }, duracaoRolagem(0, false));
  }
  // SP: gasta 1 pra somar +5 num dado (limitado a 10) — sem tumble, só um
  // pulso de brilho no dado (a troca de valor é instantânea, como sempre foi).
  function gastarSpMais5(index) {
    if (!lastRoll || !onUpdateCharacter || (character.sp?.current || 0) <= 0 || rolling || animatingIndex !== null) return;
    const novosDados = [...lastRoll.dice];
    novosDados[index] = Math.min(10, novosDados[index] + 5);
    setLastRoll(recomputeRoll(novosDados));
    onUpdateCharacter(character.id, { sp: { ...character.sp, current: character.sp.current - 1 } });
    if (!reducedMotion) {
      setPulseIndex(index);
      clearTimeout(pulseTimeoutRef.current);
      pulseTimeoutRef.current = setTimeout(() => setPulseIndex(null), 500);
    }
  }

  const attrLabel = ATRIBUTOS_GERAIS_LIST.find((a) => a.key === rollAttr)?.label;
  const profLabel = PROFICIENCIAS_LIST.find((p) => p.key === rollProf)?.label;
  const panelStyle = { background: "#FFFFFFAA", border: `1px solid ${LINE}`, borderRadius: 8, padding: 14, marginBottom: 14 };
  const panelHeadStyle = { fontFamily: "'Cinzel', serif", fontSize: 11.5, color: PURPLE, letterSpacing: 0.8, textTransform: "uppercase", margin: "0 0 10px", paddingBottom: 6, borderBottom: `1px solid ${LINE}` };

  return (
    <div>
      {/* Barra roxa com navegação entre personagens */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderRadius: 8,
        background: `linear-gradient(100deg, ${PURPLE} 0%, ${PURPLE_LIGHT} 100%)`, marginBottom: 16,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={onBack} title="Voltar" style={{ background: "transparent", border: "none", cursor: "pointer", color: PURPLE_TEXT, display: "flex" }}>
            <ChevronLeft size={18} />
          </button>
          {onPrev && (
            <button onClick={onPrev} title="Personagem anterior" style={{ background: "transparent", border: "none", cursor: "pointer", color: `${PURPLE_TEXT}CC`, display: "flex" }}>
              <ChevronLeft size={16} />
            </button>
          )}
        </div>
        <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 18, color: "#F0D98C", margin: 0, letterSpacing: 1 }}>{character.name}</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {onNext && (
            <button onClick={onNext} title="Próximo personagem" style={{ background: "transparent", border: "none", cursor: "pointer", color: `${PURPLE_TEXT}CC`, display: "flex" }}>
              <ChevronRight size={16} />
            </button>
          )}
          {onEdit && (
            <button onClick={() => onEdit(character)} title="Editar" style={{ background: "transparent", border: "none", cursor: "pointer", color: PURPLE_TEXT, display: "flex" }}>
              <Pencil size={16} />
            </button>
          )}
          {onRequestDelete && (
            <button onClick={() => onRequestDelete(character)} title="Excluir" style={{ background: "transparent", border: "none", cursor: "pointer", color: "#E8A090", display: "flex" }}>
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,0.85fr) minmax(0,1fr) minmax(0,1fr)", gap: 16 }}>
        {/* Coluna 1: retrato + informações pessoais + recursos + atributos */}
        <div>
          <div style={panelStyle}>
            <div style={{ width: "100%", aspectRatio: "1", marginBottom: 10 }}>
              <Retrato character={character} borderRadius={8} iconSize={40} style={{ border: `1px solid ${LINE}` }} />
            </div>
            <p style={{ color: BRASS, fontSize: 12.5, margin: "0 0 6px", fontStyle: "italic", textAlign: "center" }}>{character.epithet}</p>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <span style={{
                fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 8px", borderRadius: 20,
                border: `1px solid ${FACTION_SEAL[character.faction] || BRASS}`, color: FACTION_SEAL[character.faction] || BRASS,
              }}>{character.faction}</span>
            </div>
          </div>

          <div style={panelStyle}>
            <div style={panelHeadStyle}>Informações Pessoais</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 5, fontSize: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: MUTED }}>Raça</span><span style={{ color: PARCHMENT }}>{character.race || "—"}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: MUTED }}>Altura</span><span style={{ color: PARCHMENT }}>{character.height || "—"}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: MUTED }}>Deidade</span><span style={{ color: PARCHMENT }}>{character.deity || "—"}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: MUTED }}>Afiliação</span><span style={{ color: PARCHMENT, textAlign: "right" }}>{character.affiliation || "—"}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: MUTED }}>Arma principal</span><span style={{ color: PARCHMENT, textAlign: "right" }}>{character.weapon || "—"}</span></div>
              {character.xp > 0 && <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: MUTED }}>XP</span><span style={{ color: PARCHMENT }}>{character.xp}</span></div>}
              {character.traits && <div style={{ marginTop: 4, paddingTop: 6, borderTop: `1px solid ${LINE}` }}><span style={{ color: MUTED }}>Traços marcantes: </span><span style={{ color: PARCHMENT }}>{character.traits}</span></div>}
            </div>
          </div>

          <div style={panelStyle}>
            <div style={panelHeadStyle}>Recursos</div>
            <ResourceDotsDefs />
            <ResourceDots
              key={`hp-${character.id}`} label="HP" rachavel visual="coracao"
              resource={{ current: Math.min(character.hp?.current ?? computeMaxHP(character), computeMaxHP(character)), max: computeMaxHP(character) }}
              color={EMBER} icon={Droplet}
              onToggle={onUpdateCharacter ? (novo) => onUpdateCharacter(character.id, { hp: { ...character.hp, current: novo } }) : undefined}
            />
            <ResourceDots
              key={`mp-${character.id}`} label="MP (Mana Points)" visual="liquido"
              resource={{ current: Math.min(character.mp?.current ?? computeMaxMana(character), computeMaxMana(character)), max: computeMaxMana(character) }}
              color={MP_COLOR} icon={Sparkles}
              onToggle={onUpdateCharacter ? (novo) => onUpdateCharacter(character.id, { mp: { ...character.mp, current: novo } }) : undefined}
            />
            <ResourceDots
              key={`sp-${character.id}`} label="SP (Soul Points)" verboEsvaziar="evaporar" visual="gas"
              resource={{ current: Math.min(character.sp?.current ?? computeMaxSP(character), computeMaxSP(character)), max: computeMaxSP(character) }}
              color={SP_COLOR} icon={Flame}
              onToggle={onUpdateCharacter ? (novo) => onUpdateCharacter(character.id, { sp: { ...character.sp, current: novo } }) : undefined}
            />
            <div style={{ fontSize: 10, color: MUTED, marginTop: 6, fontStyle: "italic" }}>HP máximo = 2 + bônus de Vigor (E=2, D=3, C=4, B=5, A=6). MP de {MANA_MIN} a {MANA_MAX} (docs/SISTEMA_MAGIA.md).</div>
            {(character.mp?.recuperarPendente || 0) > 0 && (
              <div style={{ fontSize: 10.5, color: MP_COLOR, marginTop: 6, fontFamily: "'IBM Plex Mono', monospace" }}>
                +{character.mp.recuperarPendente} mana a recuperar (aplica no "Início de turno")
              </div>
            )}
            {/* Mana quebrada (21/10): não volta no fim de cena/início de
                turno — só reparando, de graça, fora de combate (botão na
                disciplina Encantamentos, ver "Raça e Disciplinas"). */}
            {(character.mp?.quebrada || 0) > 0 && (
              <div style={{ fontSize: 10.5, color: EMBER, marginTop: 4, fontFamily: "'IBM Plex Mono', monospace" }}>
                {character.mp.quebrada} mana quebrada (não volta sozinha — repare fora de combate)
              </div>
            )}
            {/* SP quebrado (21/10, armaduras, docs/ATUALIZACAO_21-10.md
                seção 7.1): diferente da mana quebrada, NÃO existe um
                "reparar fora de combate" de graça — só volta no descanso
                longo. O app não modela descanso longo como mecânica própria
                (decisão provisória, ver CONTEXTO.md): tratamos o botão
                "Restaurar MP e SP" abaixo como o equivalente disso. */}
            {(character.sp?.quebrada || 0) > 0 && (
              <div style={{ fontSize: 10.5, color: EMBER, marginTop: 4, fontFamily: "'IBM Plex Mono', monospace" }}>
                {character.sp.quebrada} SP quebrado (só volta no descanso longo)
              </div>
            )}
            {onUpdateCharacter && (
              <>
                <Btn
                  onClick={() => onUpdateCharacter(character.id, {
                    // Reset manual completo — também zera mana quebrada (21/10)
                    // e SP quebrado (21/10, tratado como "descanso longo" pra
                    // esse fim), diferente de Início de turno/Fim de cena (que
                    // preservam os dois até o jogador reparar de propósito).
                    mp: { ...character.mp, current: computeMaxMana(character), recuperarPendente: 0, quebrada: 0 },
                    sp: { ...character.sp, current: computeMaxSP(character), quebrada: 0 },
                  })}
                  style={{ width: "100%", justifyContent: "center", marginTop: 10 }}
                >
                  <Sparkles size={13} color={MP_COLOR} /> Restaurar MP e SP
                </Btn>
                <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                  <Btn onClick={inicioDeTurno} disabled={!(character.mp?.recuperarPendente > 0) && Object.keys(character.usosTurno || {}).length === 0} style={{ flex: 1, justifyContent: "center" }}>
                    <Sparkles size={13} color={MP_COLOR} /> Início de turno
                  </Btn>
                  <Btn onClick={fimDeCena} style={{ flex: 1, justifyContent: "center" }}>
                    <Sparkles size={13} color={MP_COLOR} /> Fim de cena
                  </Btn>
                </div>
                {/* 05/11: Resistente só vale até o 1º agravante da cena. A
                    marca fica na ficha (o site não aplica ferimentos sozinho),
                    tira o Resistente dos cálculos (Confronto/Teste) e volta a
                    zero no Fim de cena. Só aparece pra quem tem Resistente. */}
                {temResistenteBase && (
                  <label
                    title="Resistente: o Vigor conta +1 para o agravante só até o primeiro ferimento agravante da cena. Marque quando ele acontecer; o Fim de cena desmarca."
                    style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 11.5, color: character.agravanteNaCena ? EMBER : PARCHMENT, cursor: "pointer" }}
                  >
                    <input
                      type="checkbox" checked={!!character.agravanteNaCena}
                      onChange={(e) => onUpdateCharacter(character.id, { agravanteNaCena: e.target.checked })}
                    />
                    {character.agravanteNaCena
                      ? "Já sofreu o 1º agravante da cena — Resistente desligado até o Fim de cena"
                      : "Resistente ativo — marcar ao sofrer o 1º ferimento agravante da cena"}
                  </label>
                )}
              </>
            )}
            {onUpdateCharacter && character.habilidadePrincipal === "cla-corvus" && (() => {
              const hpAtual = character.hp?.current ?? computeMaxHP(character);
              const mpAtual = character.mp?.current ?? 0;
              const mpMax = character.mp?.max ?? 3;
              const podeConverter = hpAtual > 0 && mpAtual < mpMax;
              return (
                <Btn
                  onClick={() => podeConverter && onUpdateCharacter(character.id, {
                    hp: { ...character.hp, current: hpAtual - 1 },
                    mp: { ...character.mp, current: mpAtual + 1 },
                  })}
                  disabled={!podeConverter}
                  style={{ width: "100%", justifyContent: "center", marginTop: 6 }}
                  title="Clã Corvus: causa dano não letal em si para usar como MP, 1 para 1."
                >
                  <Droplet size={13} color={EMBER} /> Causar 1 dano em si (+1 MP)
                </Btn>
              );
            })()}
            {/* Transformação (Ningen, 21/10, docs/ATUALIZACAO_21-10.md seção
                8.5): "gasta 1 SP; na forma bestial ganha Potente Força e
                Potente Destreza ... dura até destransformar" — só o custo
                de ativar e o toggle (persistido em character.
                transformadoAtivo, lido por racasCatalogo.js:
                descritoresDeTransformacaoAtiva) são mecânicos aqui; o -1
                dado em testes mentais na forma bestial NÃO está mecanizado
                (não há um "tipo de teste mental" marcado em engine.js pra
                aplicar o descritor — ver relatório). */}
            {onUpdateCharacter && character.habilidadeSecundaria === "transformacao" && (() => {
              const spAtual = character.sp?.current ?? 0;
              const ativo = !!character.transformadoAtivo;
              return (
                <Btn
                  onClick={() => {
                    if (ativo) { onUpdateCharacter(character.id, { transformadoAtivo: false }); return; }
                    if (spAtual <= 0) return;
                    onUpdateCharacter(character.id, { transformadoAtivo: true, sp: { ...character.sp, current: spAtual - 1 } });
                  }}
                  disabled={!ativo && spAtual <= 0}
                  style={{ width: "100%", justifyContent: "center", marginTop: 6 }}
                  title={ativo ? "Volta à forma normal, de graça." : "Transformação: gasta 1 SP, ganha Potente Força e Potente Destreza até destransformar."}
                >
                  <Flame size={13} color={SP_COLOR} /> {ativo ? "Destransformar" : "Transformar (-1 SP)"}
                </Btn>
              );
            })()}
          </div>

        </div>

        {/* Coluna 2: ataques (equipamento) + itens + estatísticas de combate */}
        <div>
          {/* Equipamento (21/10, docs/ATUALIZACAO_21-10.md itens 6-7): 1 arma
              + 1 armadura + 1 escudo + 1 acessório (Regra 5, estendida pra
              arma a pedido do Pedro). Equipar uma peça defensiva com
              custoSpEquipar>0 quebra o SP na hora (Regra 6, "equipar já
              consome o SP, mesmo que o item não seja ativado"). temPericia
              <Slot>/temPericiaArma é campo manual provisório (a disciplina
              de perícia ainda não existe) — sem ele, armaduras tiram 1 dado
              da Defesa (racasCatalogo.js:comGrausEfetivos/engine.js:
              resolveRolagemDefesa) e a arma só concede o Descritor 1 (ver
              data/armas.js:descritoresEfetivosArma). manaAtiva<Slot> só
              existe nas 3 peças "mágicas" com custoManaAtivar>0 (Armadura de
              mana, Escudo de mana, Chifre de Mana) — liga/desliga o
              descritor delas (Campo de Mana/Firme 2) quebrando/reparando
              mana de verdade, mesmo padrão dos Encantamentos. A arma
              equipada não quebra SP/MP (o catálogo de armas não tem custo
              de equipar) e vira um "ataque" derivado no painel Ataques
              (armaEquipadaAtaque, acima) — nome livre, tipo escolhido no
              catálogo (data/armas.js). */}
          <div style={panelStyle}>
            <div style={panelHeadStyle}>Equipamento</div>
            {(() => {
              const eq = character.equipamento || {};
              const armaCatalogo = getArmaPorId(eq.armaId);
              return (
                <div style={{ marginBottom: 10 }}>
                  <Field label="Arma">
                    <select
                      style={inputStyle} value={eq.armaId || ""} disabled={!onUpdateCharacter}
                      onChange={(e) => onUpdateCharacter(character.id, { equipamento: { ...eq, armaId: e.target.value || null, temPericiaArma: false, descritorArmaEscolhido: 1, descritoresArma: [1] } })}
                    >
                      <option value="">(nenhuma)</option>
                      {ARMAS.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                    </select>
                  </Field>
                  {armaCatalogo && (
                    <>
                      <Field label="Nome da arma">
                        <input
                          style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }} value={eq.nomeArma || ""} disabled={!onUpdateCharacter}
                          placeholder={armaCatalogo.exemplos}
                          onChange={(e) => onUpdateCharacter(character.id, { equipamento: { ...eq, nomeArma: e.target.value } })}
                        />
                      </Field>
                      {(() => {
                        // 28/10: marca os descritores da arma
                        // (equipamento.descritoresArma). 29/10: sem trava
                        // nenhuma — cada caixa liga/desliga livremente.
                        const profKey = profKeyDaArma(armaCatalogo);
                        const profLabel = PROFICIENCIAS_LIST.find((p) => p.key === profKey)?.label;
                        const grau = characterEfetivo.proficiencias?.[profKey] ?? 0;
                        const marcados = normalizarDescritoresArma(eq.descritoresArma ?? eq.descritorArmaEscolhido, armaCatalogo);
                        function alternar(n) {
                          const novo = marcados.includes(n) ? marcados.filter((x) => x !== n) : [...marcados, n].sort();
                          onUpdateCharacter(character.id, { equipamento: { ...eq, descritoresArma: novo } });
                        }
                        return (
                          <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>
                            {profLabel} {grau} — descritores em uso:
                            <div style={{ display: "flex", gap: 12, marginTop: 4, flexWrap: "wrap" }}>
                              {[1, 2].filter((n) => n === 1 || armaCatalogo.descritor2).map((n) => (
                                <label key={n} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                  <input
                                    type="checkbox" checked={marcados.includes(n)} disabled={!onUpdateCharacter}
                                    onChange={() => alternar(n)}
                                  />
                                  <Descritor token={n === 1 ? armaCatalogo.descritor1 : armaCatalogo.descritor2} />
                                </label>
                              ))}
                              {armaCatalogo.extra && <span style={{ display: "flex", alignItems: "center", gap: 4 }}>+ <Descritor token={armaCatalogo.extra} /></span>}
                              {armaCatalogo.leve && <span style={{ display: "flex", alignItems: "center", gap: 4 }}>+ <Descritor token="leve" /></span>}
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              );
            })()}
            {(() => {
              const eq = character.equipamento || {};
              function equiparPeca(slotKey, idKey, periciaKey, manaKey, novoId) {
                if (!onUpdateCharacter) return;
                const novaPeca = getArmaduraPorId(novoId);
                const custoSp = novaPeca?.custoSpEquipar || 0;
                const spAtual = character.sp || { current: computeMaxSP(character), max: computeMaxSP(character), quebrada: 0 };
                const novoSp = custoSp > 0 ? quebrarSP(spAtual, custoSp) : spAtual;
                onUpdateCharacter(character.id, {
                  equipamento: { ...eq, [idKey]: novoId || null, [periciaKey]: false, [manaKey]: false },
                  sp: novoSp,
                });
              }
              function alternarMana(manaKey, peca, ativoAgora) {
                if (!onUpdateCharacter) return;
                const mpAtual = character.mp || { current: 0, max: 3, quebrada: 0 };
                const custo = peca?.custoManaAtivar || 1;
                onUpdateCharacter(character.id, {
                  equipamento: { ...eq, [manaKey]: !ativoAgora },
                  mp: ativoAgora ? repararMana(mpAtual, custo) : quebrarMana(mpAtual, custo),
                });
              }
              const slots = [
                { label: "Armadura", slot: "armadura", idKey: "armaduraId", periciaKey: "temPericiaArmadura", manaKey: "manaAtivaArmadura" },
                { label: "Escudo", slot: "escudo", idKey: "escudoId", periciaKey: "temPericiaEscudo", manaKey: "manaAtivaEscudo" },
                { label: "Acessório", slot: "acessorio", idKey: "acessorioId", periciaKey: null, manaKey: "manaAtivaAcessorio" },
              ];
              return slots.map(({ label, slot, idKey, periciaKey, manaKey }) => {
                const peca = getArmaduraPorId(eq[idKey]);
                return (
                  <div key={slot} style={{ marginBottom: 10 }}>
                    <Field label={label}>
                      <select
                        style={inputStyle} value={eq[idKey] || ""} disabled={!onUpdateCharacter}
                        onChange={(e) => equiparPeca(slot, idKey, periciaKey, manaKey, e.target.value || null)}
                      >
                        <option value="">(nenhuma)</option>
                        {armadurasDoSlot(slot).map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                      </select>
                    </Field>
                    {/* 28/10: descritores (e bônus/extra) da peça logo abaixo
                        dela, assim que escolhida. Nas peças com mana, valem
                        só com a mana ativa (caixa "Ativa" abaixo). */}
                    {peca && ((peca.descritoresConcedidos || []).length > 0 || peca.bonusDefesa > 0 || peca.extra) && (
                      <div style={{ fontSize: 11, color: MUTED, marginTop: 4, display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
                        {(peca.descritoresConcedidos || []).map((id) => <Descritor key={id} token={id} />)}
                        {peca.bonusDefesa > 0 && <span>+{peca.bonusDefesa} dado na Defesa</span>}
                        {peca.custoManaAtivar > 0 && <span>(com a mana ativa)</span>}
                        {peca.extra && <span style={{ flexBasis: "100%", fontStyle: "italic" }}>{peca.extra}</span>}
                      </div>
                    )}
                    {peca && periciaKey && peca.periciaFamilia && periciaDeOficioCobreArmadura(characterEfetivo.periciasOficio, peca) && (
                      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: MUTED, marginTop: 4 }}>
                        <input type="checkbox" checked disabled />
                        Tem perícia em {peca.periciaFamilia} (Treino em Armaduras, Magias de guerra)
                      </label>
                    )}
                    {peca && periciaKey && peca.periciaFamilia && !periciaDeOficioCobreArmadura(characterEfetivo.periciasOficio, peca) && (
                      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: MUTED, marginTop: 4 }}>
                        <input
                          type="checkbox" checked={!!eq[periciaKey]} disabled={!onUpdateCharacter}
                          onChange={() => onUpdateCharacter(character.id, { equipamento: { ...eq, [periciaKey]: !eq[periciaKey] } })}
                        />
                        Tem perícia em {peca.periciaFamilia} (sem isso, -1 dado na Defesa)
                      </label>
                    )}
                    {peca && peca.custoManaAtivar > 0 && (
                      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: MUTED, marginTop: 4 }}>
                        <input
                          type="checkbox" checked={!!eq[manaKey]} disabled={!onUpdateCharacter}
                          onChange={() => alternarMana(manaKey, peca, !!eq[manaKey])}
                        />
                        Ativa ({peca.custoManaAtivar} mana quebrada) — concede {(peca.descritoresConcedidos || []).map((id, i) => (
                          <React.Fragment key={id}>{i > 0 && ", "}<Descritor token={id} /></React.Fragment>
                        ))}
                      </label>
                    )}
                  </div>
                );
              });
            })()}
            <div style={{ fontSize: 10, color: MUTED, marginTop: 2, fontStyle: "italic" }}>Ver "Catálogo de Armaduras" na aba Sistema pros detalhes de cada tipo.</div>
            {/* 02/12 (Pedro): a tabela de Ataques saiu; no lugar fica o
                Equipamento, e a arma escolhida gera o ataque embaixo, só pra
                referência (armaEquipadaAtaque). */}
            {armaEquipadaAtaque && (
              <div data-ataque-da-arma style={{ marginTop: 10 }}>
                <div style={{ fontSize: 10.5, color: PURPLE, fontWeight: 600, margin: "0 0 6px" }}>Ataque da arma (referência)</div>
                <AttackCard key="arma-equipada" atk={armaEquipadaAtaque} character={characterEfetivo} />
              </div>
            )}
          </div>

          <div style={panelStyle}>
            <div style={panelHeadStyle}>Itens</div>
            {(itens.usaveis.length + itens.principais.length + itens.armadura.length) === 0 ? (
              <p style={{ color: MUTED, fontSize: 12.5 }}>Nenhum item cadastrado.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5 }}>
                {itens.principais.map((it, i) => (
                  <div key={`p${i}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", borderBottom: `1px solid ${LINE}` }}>
                    <Swords size={13} color={BRASS} /><span style={{ color: PARCHMENT }}>{it}</span>
                  </div>
                ))}
                {itens.usaveis.map((it, i) => (
                  <div key={`u${i}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", borderBottom: `1px solid ${LINE}` }}>
                    <Sparkles size={13} color="#5C86B0" /><span style={{ color: PARCHMENT }}>{it}</span>
                  </div>
                ))}
                {itens.armadura.map((it, i) => (
                  <div key={`a${i}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0" }}>
                    <ShieldHalf size={13} color={MUTED} /><span style={{ color: PARCHMENT }}>{it}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={panelStyle}>
            <div style={panelHeadStyle}>Descritores</div>
            {(character.descritores || []).length === 0 ? (
              <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic", textAlign: "center", padding: "16px 0" }}>
                Nenhum descritor ativo — vêm da habilidade de raça principal/secundária escolhida.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {character.descritores.map((id) => {
                  const info = DESCRITOR_INFO[id] || { label: id, cor: MUTED, descricao: null };
                  return (
                    <div key={id} style={{ background: `${info.cor}12`, border: `1px solid ${info.cor}88`, borderLeft: `4px solid ${info.cor}`, borderRadius: 8, padding: "8px 12px" }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700 }}><Descritor token={id} /></div>
                      {info.descricao && <div style={{ fontSize: 11, color: INK, marginTop: 2 }}>{info.descricao}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Coluna 3: habilidades antigas + história + teste.
            A Singularidade e as duas tabelas de 3 caixas (Raça/Classes e
            Habilidades) ficam logo abaixo, em largura total, acima dos atributos. */}
        <div>
          {hasHabilidades && (
            <details style={{ ...panelStyle, cursor: "pointer" }}>
              <summary style={{ ...panelHeadStyle, marginBottom: 0, borderBottom: "none", cursor: "pointer" }}>Habilidades antigas (arquivadas)</summary>
              <div style={{ marginTop: 10 }}>
                <p style={{ fontSize: 10.5, color: MUTED, marginTop: -4, marginBottom: 8, fontStyle: "italic" }}>
                  Sistema anterior, desativado — mantido só como referência/histórico desta ficha.
                </p>
                <AbilityCategoryList title="Ativas" items={habilidadesFicha.ativas} />
                <AbilityCategoryList title="Especial" items={habilidadesFicha.especial} />
                <AbilityCategoryList title="Racial" items={habilidadesFicha.racial} />
                <AbilityCategoryList title="Passivas" items={habilidadesFicha.passivas} />
                <AbilityCategoryList title="Extras" items={habilidadesFicha.extras} />
                {character.abilities && character.abilities.length > 0 && (
                  <>
                    <div style={{ fontSize: 10.5, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "10px 0 6px", textTransform: "uppercase" }}>Resumo de Poder (legado)</div>
                    {character.abilities.map((ab, i) => (
                      <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
                        <Seal grade={ab.grade} size={22} />
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: PARCHMENT }}>{ab.name}</div>
                          <div style={{ fontSize: 11, color: MUTED, lineHeight: 1.4 }}>{ab.description}</div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </details>
          )}

          <div style={panelStyle}>
            <div style={panelHeadStyle}>História e Criação</div>
            <p style={{ fontSize: 12, color: MUTED, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 }}>{character.history || "—"}</p>
          </div>

          <div style={panelStyle}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <Dices size={14} color={PURPLE} />
              <h3 style={panelHeadStyle}>Teste — Atributo + Perícia</h3>
            </div>

            <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
              <button
                onClick={() => setRollPanelMode("teste")}
                style={{
                  flex: 1, padding: "6px 10px", borderRadius: 20, cursor: "pointer", fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace",
                  border: `1px solid ${PURPLE}`, background: rollPanelMode === "teste" ? PURPLE : "transparent", color: rollPanelMode === "teste" ? "#fff" : PURPLE,
                  fontWeight: rollPanelMode === "teste" ? 700 : 400,
                }}
              >Teste</button>
              <button
                onClick={() => setRollPanelMode("ataque")}
                style={{
                  flex: 1, padding: "6px 10px", borderRadius: 20, cursor: "pointer", fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace",
                  border: `1px solid ${PURPLE}`, background: rollPanelMode === "ataque" ? PURPLE : "transparent", color: rollPanelMode === "ataque" ? "#fff" : PURPLE,
                  fontWeight: rollPanelMode === "ataque" ? 700 : 400,
                }}
              >Ataque</button>
              <button
                onClick={() => setRollPanelMode("magia")}
                style={{
                  flex: 1, padding: "6px 10px", borderRadius: 20, cursor: "pointer", fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace",
                  border: `1px solid ${PURPLE}`, background: rollPanelMode === "magia" ? PURPLE : "transparent", color: rollPanelMode === "magia" ? "#fff" : PURPLE,
                  fontWeight: rollPanelMode === "magia" ? 700 : 400,
                }}
              >Magia</button>
            </div>

            {rollPanelMode === "teste" && (
              <>
                <Field label="Atributo Geral">
                  <select value={rollAttr} onChange={(e) => setRollAttr(e.target.value)} style={inputStyle}>
                    {ATRIBUTOS_GERAIS_LIST.map((a) => <option key={a.key} value={a.key}>{a.label} ({characterEfetivo.atributosGerais?.[a.key] ?? 1})</option>)}
                    <option value={BASE_MAGICA_KEY}>Base mágica (2d10 + mana extra)</option>
                  </select>
                </Field>
                {usandoBaseMagicaNoTeste && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <Field label="Mana gasta">
                      <input type="number" min={0} style={inputStyle} value={manaGastaTeste} onChange={(e) => setManaGastaTeste(Math.max(0, Number(e.target.value)))} />
                    </Field>
                    <Field label="Custo da magia">
                      <input type="number" min={0} style={inputStyle} value={custoMagiaTeste} onChange={(e) => setCustoMagiaTeste(Math.max(0, Number(e.target.value)))} />
                    </Field>
                  </div>
                )}
                <Field label="Perícia (Proficiência)">
                  <select value={rollProf} onChange={(e) => setRollProf(e.target.value)} style={inputStyle}>
                    {PROFICIENCIAS_LIST.map((p) => <option key={p.key} value={p.key}>{p.label} ({characterEfetivo.proficiencias?.[p.key] ?? 1})</option>)}
                  </select>
                </Field>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Field label="Limiar de sucesso (dado >)">
                    <input type="number" min={0} max={9} style={inputStyle} value={successThreshold} onChange={(e) => setSuccessThreshold(Math.max(0, Math.min(9, Number(e.target.value))))} />
                  </Field>
                  <Field label="Dados extra">
                    <input type="number" style={inputStyle} value={dadosExtraTeste} onChange={(e) => setDadosExtraTeste(Number(e.target.value))} />
                  </Field>
                </div>
                <div style={{ fontSize: 10, color: MUTED, margin: "-2px 0 10px", fontStyle: "italic" }}>
                  {usandoBaseMagicaNoTeste
                    ? `Dados = Base mágica (${diceDoAtributoTeste}, 2d10 + extra de mana) + grau da Perícia (${grauNumero(rollProfGrade)}) + dados extra (${dadosExtraTeste}) = ${totalDice}d10.`
                    : `Dados = grau do Atributo (${grauNumero(rollAttrGrade)}) + grau da Perícia (${grauNumero(rollProfGrade)}) + dados extra (${dadosExtraTeste}) = ${totalDice}d10.`}
                  {" "}Sucesso se dado &gt; {successThreshold} (padrão: bate 6 = sucesso; um 10 natural sempre conta).
                </div>

                <Btn
                  variant="primary" onClick={roll} disabled={rolling || animatingIndex !== null}
                  style={{ width: "100%", justifyContent: "center", padding: "10px 16px", fontSize: 13.5 }}
                >
                  <Dices size={15} className={rolling ? "spin" : ""} /> Rolar {totalDice}d10
                </Btn>

                {lastRoll && (
                  <div style={{ marginTop: 14, textAlign: "center" }}>
                    <div className="pt-dice-stage" style={{ ...PT_DICE_VARS, padding: "18px 8px", gap: 10 }}>
                      {lastRoll.dice.map((d, i) => {
                        const diceDesabilitados = rolling || animatingIndex !== null;
                        return (
                          <div key={i} style={{ textAlign: "center" }}>
                            <Die
                              value={d} indice={i} limiar={successThreshold}
                              rolling={rolling || animatingIndex === i}
                              reduced={reducedMotion}
                              revealed={!rolling && animatingIndex !== i}
                              selected={animatingIndex === i || pulseIndex === i}
                              pulse={pulseIndex === i}
                            />
                            <div style={{ display: "flex", gap: 3, justifyContent: "center", marginTop: 3 }}>
                              {onUpdateCharacter && (
                                <>
                                  <button
                                    onClick={() => gastarMpRerolar(i)} disabled={diceDesabilitados || (character.mp?.current || 0) <= 0}
                                    title="Gastar 1 MP pra re-rolar este dado"
                                    style={{
                                      width: 18, height: 18, borderRadius: "50%", border: `1px solid ${MP_COLOR}`, background: "transparent",
                                      color: MP_COLOR, fontSize: 9, cursor: (!diceDesabilitados && (character.mp?.current || 0) > 0) ? "pointer" : "not-allowed",
                                      opacity: (!diceDesabilitados && (character.mp?.current || 0) > 0) ? 1 : 0.35, display: "flex", alignItems: "center", justifyContent: "center", padding: 0,
                                    }}
                                  >↻</button>
                                  <button
                                    onClick={() => gastarSpMais5(i)} disabled={diceDesabilitados || (character.sp?.current || 0) <= 0}
                                    title="Gastar 1 SP pra somar +5 neste dado"
                                    style={{
                                      width: 18, height: 18, borderRadius: "50%", border: `1px solid ${SP_COLOR}`, background: "transparent",
                                      color: SP_COLOR, fontSize: 8, fontWeight: 700, cursor: (!diceDesabilitados && (character.sp?.current || 0) > 0) ? "pointer" : "not-allowed",
                                      opacity: (!diceDesabilitados && (character.sp?.current || 0) > 0) ? 1 : 0.35, display: "flex", alignItems: "center", justifyContent: "center", padding: 0,
                                    }}
                                  >+5</button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {!rolling && (
                      <>
                        <div style={{ fontSize: 12, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>
                          {lastRoll.successes} sucesso{lastRoll.successes === 1 ? "" : "s"} · {attrLabel} + {profLabel}
                          {lastRoll.criticos > 0 && ` · ${lastRoll.criticos} crítico${lastRoll.criticos > 1 ? "s" : ""}`}
                          {lastRoll.superSucesso && " · SUPER SUCESSO"}
                        </div>
                        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 28, color: BRASS_BRIGHT, fontWeight: 700 }}>{lastRoll.successes}</div>
                        <div style={{ fontSize: 9.5, color: MUTED, fontStyle: "italic", marginTop: 2 }}>
                          <span style={{ color: MP_COLOR }}>↻</span> re-rola (1 MP) · <span style={{ color: SP_COLOR }}>+5</span> soma no dado (1 SP)
                        </div>
                      </>
                    )}
                  </div>
                )}

                {history.length > 0 && (
                  <div style={{ marginTop: 16, borderTop: `1px solid ${LINE}`, paddingTop: 10 }}>
                    <div style={{ fontSize: 10, color: MUTED, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace" }}>HISTÓRICO</div>
                    {history.map((h) => (
                      <div key={h.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: MUTED, padding: "3px 0", fontFamily: "'IBM Plex Mono', monospace" }}>
                        <span>[{h.dice.join(",")}]</span>
                        <span style={{ color: BRASS }}>{h.successes} suc.{h.superSucesso ? " ★" : ""}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {rollPanelMode === "ataque" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Field label="Atributo">
                    <select value={ataqueAtributo} onChange={(e) => setAtaqueAtributo(e.target.value)} style={inputStyle}>
                      {ATRIBUTOS_GERAIS_LIST.map((a) => <option key={a.key} value={a.key}>{a.label} ({characterEfetivo.atributosGerais?.[a.key] ?? 1})</option>)}
                    </select>
                  </Field>
                  <Field label="Proficiência">
                    <select value={ataqueProf} onChange={(e) => setAtaqueProf(e.target.value)} style={inputStyle}>
                      {PROFICIENCIAS_LIST.map((p) => <option key={p.key} value={p.key}>{p.label} ({characterEfetivo.proficiencias?.[p.key] ?? 1})</option>)}
                    </select>
                  </Field>
                </div>
                <Field label="Dados extras no ataque (+d10)">
                  <input type="number" min={0} style={inputStyle} value={ataqueDadosExtras} onChange={(e) => setAtaqueDadosExtras(Math.max(0, Number(e.target.value) || 0))} />
                </Field>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, textTransform: "uppercase" }}>
                    Característica do ataque
                  </div>
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {CARACTERISTICAS_ATAQUE.map((id) => {
                      const info = DESCRITOR_INFO[id];
                      const ativo = ataqueCaracteristicas.includes(id);
                      return (
                        <label key={id} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: ativo ? info.cor : PARCHMENT }}>
                          <input
                            type="checkbox" checked={ativo}
                            onChange={() => setAtaqueCaracteristicas((prev) => (ativo ? prev.filter((x) => x !== id) : [...prev, id]))}
                          /> <Descritor token={id} />
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div style={{ fontSize: 10.5, color: PURPLE, margin: "2px 0 8px", fontWeight: 600 }}>Alvo sintético (sem ficha — só pra testar o ataque)</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Field label="Vigor do alvo (grau)">
                    <select value={ataqueVigorGrau} onChange={(e) => setAtaqueVigorGrau(Number(e.target.value))} style={inputStyle}>
                      {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </Field>
                  <Field label="Dados que o alvo rola na defesa">
                    <input type="number" min={0} style={inputStyle} value={ataqueDadosDefesa} onChange={(e) => setAtaqueDadosDefesa(Math.max(0, Number(e.target.value)))} />
                  </Field>
                </div>
                <Field label="Tipo de defesa do alvo">
                  <select value={ataqueTipoDefesa} onChange={(e) => setAtaqueTipoDefesa(e.target.value)} style={inputStyle}>
                    <option value="esquiva">Esquiva (Preciso tira dados)</option>
                    <option value="bloqueio">Bloqueio (Esmagador tira dados)</option>
                    <option value="outra">Outra (sem Preciso nem Esmagador)</option>
                  </select>
                </Field>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, textTransform: "uppercase" }}>
                    Característica do alvo
                  </div>
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {CARACTERISTICAS_ALVO.map((id) => {
                      const info = DESCRITOR_INFO[id];
                      const ativo = ataqueCaracteristicasAlvo.includes(id);
                      return (
                        <label key={id} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: ativo ? info.cor : PARCHMENT }}>
                          <input
                            type="checkbox" checked={ativo}
                            onChange={() => setAtaqueCaracteristicasAlvo((prev) => (ativo ? prev.filter((x) => x !== id) : [...prev, id]))}
                          /> <Descritor token={id} />
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div style={{ fontSize: 10, color: MUTED, margin: "-2px 0 10px", fontStyle: "italic" }}>
                  Sucessos líquidos = sucessos do ataque − sucessos da defesa (mínimo 0). Preciso N tira N dados de quem esquiva; Esmagador N, de quem bloqueia. Agravante se sucessos líquidos ≥ Vigor do alvo (grau cheio, Letal reduz em 1); senão, superficial.
                </div>

                <Btn variant="primary" onClick={rollAtaque} style={{ width: "100%", justifyContent: "center", padding: "10px 16px", fontSize: 13.5 }}>
                  <Swords size={15} /> Rolar ataque
                </Btn>

                <div style={{ marginTop: 14 }}>
                  <AttackResultPanel result={ataqueResult} emptyMessage="Escolha um ataque e role pra ver o resultado aqui." reduced={reducedMotion} />
                </div>

                {ataqueHistory.length > 0 && (
                  <div style={{ marginTop: 16, borderTop: `1px solid ${LINE}`, paddingTop: 10 }}>
                    <div style={{ fontSize: 10, color: MUTED, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace" }}>HISTÓRICO</div>
                    {ataqueHistory.map((h) => (
                      <div key={h.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: MUTED, padding: "3px 0", fontFamily: "'IBM Plex Mono', monospace" }}>
                        <span>{h.atkNome}</span>
                        <span style={{ color: BRASS }}>{textoFerimentos(h)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {rollPanelMode === "magia" && (
              <>
                <div style={{ background: "#00000012", border: `1px solid ${LINE}`, borderRadius: 6, padding: 10, marginBottom: 12 }}>
                  <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 4px", fontWeight: 600 }}>Disciplinas (editar no painel "Raça e Disciplinas", acima)</div>
                  {disciplinasPersonagem.filter(Boolean).length === 0 ? (
                    <div style={{ fontSize: 11, color: MUTED, fontStyle: "italic" }}>Nenhuma disciplina escolhida ainda.</div>
                  ) : (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                      {disciplinasPersonagem.filter(Boolean).map((d, i) => {
                        const def = getDisciplinaPorId(d.disciplinaId);
                        if (!def) return null;
                        return (
                          <span key={i} style={{ fontSize: 10.5, padding: "2px 8px", borderRadius: 20, border: `1px solid ${PURPLE}`, color: PURPLE }}>
                            {nomeDaDisciplina(def)}{def.temTelaDeMana ? " · Tela de mana" : ""}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <div style={{ fontSize: 10, color: MUTED }}>
                    Magia Ofensiva: {characterEfetivo.proficiencias?.magiaOfensiva ?? 0}. Ofícios Mágicos: {disciplinaMagica.oficiosMagicos.length} (só contam na recuperação de mana{characterEfetivo.conduiteAtivo ? ", com +1 do Conduíte" : ""}). Magia Inata: {disciplinaMagica.magiaInata ? "sim (+1d10 fixo, +1 MP)" : "não"}.
                  </div>
                </div>
                <Field label="Magia">
                  <select
                    value={magiaId}
                    onChange={(e) => { setMagiaId(e.target.value); setManaGastaMagia(getMagiaPorId(e.target.value)?.custoMp ?? 1); setMagiaResult(null); }}
                    style={inputStyle}
                  >
                    {magiasDisponiveis.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.placeholder ? " (placeholder)" : ""}</option>)}
                  </select>
                </Field>
                {magiaSelecionada?.descritores?.length > 0 && (
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", margin: "0 0 10px", fontSize: 10.5 }}>
                    {magiaSelecionada.descritores.map((id) => <Descritor key={id} token={id} />)}
                  </div>
                )}
                {magiaSelecionada?.placeholder ? (
                  <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic", margin: "0 0 10px" }}>
                    <TextoComDescritores texto={magiaSelecionada.efeito} /> — pool e custo ainda não definidos no guia (TODO: docs/SISTEMA_MAGIA.md).
                  </div>
                ) : magiaSelecionada?.semRolagem ? (
                  <div style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic", margin: "0 0 10px" }}><TextoComDescritores texto={magiaSelecionada.efeito} /></div>
                ) : null}
                {!magiaSelecionada?.semRolagem && !magiaSelecionada?.placeholder && (
                  <Field label={`Pool: Base mágica + atributo à escolha + Magia Ofensiva (${characterEfetivo.proficiencias?.magiaOfensiva ?? 0})`}>
                    <select value={fonteMagia} onChange={(e) => setFonteMagia(e.target.value)} style={inputStyle}>
                      {ATRIBUTOS_GERAIS_LIST.map((a) => (
                        <option key={a.key} value={a.key}>{a.label} (grau {characterEfetivo.atributosGerais?.[a.key] ?? 1})</option>
                      ))}
                    </select>
                  </Field>
                )}
                <Field label={`Mana gasta (custo da magia: ${magiaSelecionada?.custoMp ?? "—"})`}>
                  <input type="number" min={0} style={inputStyle} value={manaGastaMagia} onChange={(e) => setManaGastaMagia(Math.max(0, Number(e.target.value)))} />
                </Field>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <Field label="Limiar de sucesso (dado >)">
                    <input type="number" min={0} max={9} style={inputStyle} value={limiarMagia} onChange={(e) => setLimiarMagia(Math.max(0, Math.min(9, Number(e.target.value))))} />
                  </Field>
                  <Field label="Dados extra">
                    <input type="number" style={inputStyle} value={dadosExtraMagia} onChange={(e) => setDadosExtraMagia(Number(e.target.value))} />
                  </Field>
                </div>
                <div style={{ fontSize: 10, color: manaInsuficiente ? EMBER : MUTED, margin: "-2px 0 10px", fontStyle: "italic" }}>
                  Mana atual: {manaAtual}/{computeMaxMana(character)}{manaInsuficiente ? " — mana insuficiente pra conjurar" : ""}. Usa o mesmo alvo sintético da aba Ataque.
                </div>

                <Btn variant="primary" onClick={castMagia} disabled={manaInsuficiente || magiaSelecionada?.placeholder} style={{ width: "100%", justifyContent: "center", padding: "10px 16px", fontSize: 13.5 }}>
                  <Sparkles size={15} /> Conjurar
                </Btn>

                {magiaResult && (
                  <div style={{ marginTop: 14 }}>
                    {magiaResult.resultadoAtaque ? (
                      <AttackResultPanel result={magiaResult.resultadoAtaque} emptyMessage="" reduced={reducedMotion} />
                    ) : (
                      <div style={{ fontSize: 12, color: PARCHMENT, textAlign: "center", padding: "10px 0" }}><TextoComDescritores texto={magiaResult.magia.efeito} /></div>
                    )}
                    <div style={{ fontSize: 11, color: MUTED, textAlign: "center", marginTop: 8, fontFamily: "'IBM Plex Mono', monospace" }}>
                      Recuperação de mana: [{magiaResult.rolagemRecuperacao.dice.join(",")}] · {magiaResult.rolagemRecuperacao.successes} sucesso{magiaResult.rolagemRecuperacao.successes === 1 ? "" : "s"} · recupera {magiaResult.manaRecuperada} mana (aplica no "Início de turno")
                    </div>
                  </div>
                )}

                {magiaHistory.length > 0 && (
                  <div style={{ marginTop: 16, borderTop: `1px solid ${LINE}`, paddingTop: 10 }}>
                    <div style={{ fontSize: 10, color: MUTED, marginBottom: 6, fontFamily: "'IBM Plex Mono', monospace" }}>HISTÓRICO</div>
                    {magiaHistory.map((h) => (
                      <div key={h.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: MUTED, padding: "3px 0", fontFamily: "'IBM Plex Mono', monospace" }}>
                        <span>{h.magia.nome} (−{h.manaGasta} mana)</span>
                        <span style={{ color: BRASS }}>{h.resultadoAtaque ? (h.resultadoAtaque.tipoFerimento || "sem ferimento") : "sem rolagem"} · +{h.manaRecuperada} mana</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* SINGULARIDADE — acima das duas tabelas, em largura total. Não ocupa
          espaço de habilidade: tem lugar próprio na ficha. */}
      <div style={{ ...panelStyle, borderColor: `${BRASS}66` }}>
        <div style={panelHeadStyle}>Singularidade</div>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          <Seal grade={character.singularity?.level?.split(" ")[0]?.replace(/[^A-Za-z]/g, "") || "E"} size={38} />
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'Cinzel', serif", fontWeight: 700, color: BRASS_BRIGHT, fontSize: 16 }}>{character.singularity?.name || "—"}</span>
              <span style={{ fontSize: 11, color: tierColor(character.singularity?.level), fontFamily: "'IBM Plex Mono', monospace" }}>{character.singularity?.level}</span>
            </div>
            <p style={{ fontSize: 12.5, color: MUTED, margin: "5px 0 0", lineHeight: 1.55 }}>{character.singularity?.description || "—"}</p>
          </div>
        </div>
      </div>

      {/* TABELA 1 — Habilidade de Raça (principal + secundária) + Disciplinas.
          `racialAbility`/`race` continuam texto livre; quando vazios, o
          cartão principal cai pro nome do catálogo (`habilidadePrincipal`) —
          dá pra usar só os seletores, sem escrever nada. A secundária nunca
          tem cor própria: no catálogo, toda habilidade secundária já nasce
          com `cor: null` — não precisa forçar neutro no código.

          14/10 (mesmo dia): quando a secundária ESCOLHIDA tem o flag
          `disciplina` (hoje só a "Vaga de Disciplina" do Humano), o espaço da
          secundária vira um 4º encaixe de Disciplina de verdade —
          `character.disciplinaExtraHumano`, INDEPENDENTE dos 3 normais (não
          compete por espaço com eles, pedido do Pedro) — clicável igual os
          outros 3, abre o mesmo DisciplinaSlotPicker. Substitui o antigo
          texto livre nome+grau (`character.disciplinaHumano`, dado antigo
          preservado mas não lido mais aqui). A checagem é pela habilidade
          ESCOLHIDA, não pela raça, já que o Humano tem outras secundárias
          normais também. */}
      {(() => {
        const racaInfo = encontrarRaca(character.raca);
        const habPrincipal = encontrarPrincipal(racaInfo, character.habilidadePrincipal);
        const habSecundaria = encontrarSecundaria(racaInfo, character.habilidadeSecundaria);
        const ehDisciplinaHumano = habSecundaria?.disciplina === true;
        const extraSlot = character.disciplinaExtraHumano || null;
        const extraDef = extraSlot ? getDisciplinaPorId(extraSlot.disciplinaId) : null;
        const principalVazio = !character.racialAbility?.name && !habPrincipal;
        const corPrincipal = habPrincipal ? habPrincipal.cor : MUTED;
        const iconPrincipal = habPrincipal ? iconePara(habPrincipal.icone) : (racaInfo ? iconePara(racaInfo.icone) : null);
        const IconRaca = racaInfo ? iconePara(racaInfo.icone) : null;
        const secundariaVazia = ehDisciplinaHumano ? !extraDef : !habSecundaria;
        return (
      <div style={panelStyle}>
        <div style={{ ...panelHeadStyle, color: racaInfo?.cor || PURPLE, display: "flex", alignItems: "center", gap: 6 }}>
          {IconRaca && <IconRaca width={13} height={13} />}
          Raça e Disciplinas
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, marginBottom: 10 }}>
          <SlotBox
            etiqueta="Habilidade de Raça — principal"
            cor={corPrincipal}
            Icon={iconPrincipal}
            vazio={principalVazio}
            titulo={character.racialAbility?.name || habPrincipal?.nome}
            subtitulo={character.race || racaInfo?.nome || null}
            corpo={principalVazio
              ? `Ainda não definida${character.race ? ` (raça: ${character.race})` : ""} — a criar.`
              : (character.racialAbility?.description || habPrincipal?.descricao || "Sem descrição.")}
            efeito={!principalVazio ? habPrincipal?.efeito : undefined}
            onClick={racaInfo && onUpdateCharacter ? () => setHabilidadeRacaAberta("principal") : undefined}
          />
          <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <SlotBox
                etiqueta={ehDisciplinaHumano ? (racaInfo?.secundariaNome || "Vaga de Disciplina") : "Habilidade de Raça — secundária"}
                cor={MUTED}
                Icon={IconRaca}
                vazio={secundariaVazia}
                titulo={ehDisciplinaHumano ? nomeDaDisciplina(extraDef) : habSecundaria?.nome}
                subtitulo={ehDisciplinaHumano ? (extraDef?.temTelaDeMana ? "Tela de mana" : null) : (racaInfo?.nome || null)}
                corpo={ehDisciplinaHumano
                  ? (extraDef ? "" : "Nenhuma disciplina escolhida ainda — clique pra escolher.")
                  : (secundariaVazia ? "Nenhuma secundária escolhida ainda." : (habSecundaria?.descricao || "Sem descrição."))}
                efeito={!ehDisciplinaHumano && !secundariaVazia ? habSecundaria?.efeito : undefined}
                corpoNode={ehDisciplinaHumano && extraDef ? <CorpoDaDisciplina def={extraDef} slot={character.disciplinaExtraHumano} /> : null}
                onClick={ehDisciplinaHumano
                  ? (onUpdateCharacter ? () => setDisciplinaSlotAberto("extra") : undefined)
                  : (racaInfo && onUpdateCharacter ? () => setHabilidadeRacaAberta("secundaria") : undefined)}
              />
            </div>
            {ehDisciplinaHumano && extraDef?.temMagias && (
              <div style={{ width: 98, flexShrink: 0 }}>
                <ChipsHabilidadesDisciplina ids={extraSlot?.habilidadesAtivas} onClick={onUpdateCharacter ? () => setDisciplinaSlotAberto("extra") : undefined} />
              </div>
            )}
          </div>
        </div>
        {ehDisciplinaHumano && extraDef?.id === "oficio-encantamentos" && (
          <div style={{ marginBottom: 10 }}>
            <PainelRunas character={character} habilidadesDoSlot={character.disciplinaExtraHumano?.habilidadesAtivas || []}
              onAtualizar={onUpdateCharacter ? (patch) => onUpdateCharacter(character.id, patch) : undefined} />
          </div>
        )}
        {ehDisciplinaHumano && extraDef?.id === "oficio-alquimia" && (
          <div style={{ marginBottom: 10 }}>
            <FrascosAlquimia lista={character.frascosAlquimia} inteligencia={grauNumero(characterEfetivo.atributosGerais?.inteligencia)}
              onMudar={onUpdateCharacter ? (novos) => onUpdateCharacter(character.id, { frascosAlquimia: novos }) : undefined} />
          </div>
        )}
        <div style={{ fontSize: 10.5, color: PURPLE, margin: "2px 0 8px", fontWeight: 600 }}>
          Disciplinas (até 3 — docs/DISCIPLINAS_MAGIA.md). Clique numa caixa (ou nas magias embaixo) pra escolher, trocar magias ou esvaziar.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
          {[0, 1, 2].map((i) => {
            const slot = disciplinasPersonagem[i];
            const def = slot ? getDisciplinaPorId(slot.disciplinaId) : null;
            return (
              <div key={i}>
                <SlotBox
                  etiqueta={`Disciplina ${i + 1}`}
                  cor={PURPLE}
                  vazio={!def}
                  titulo={nomeDaDisciplina(def)}
                  subtitulo={def?.temTelaDeMana ? "Tela de mana" : null}
                  corpo={def
                    ? ""
                    : "Vazia — clique pra escolher."}
                  corpoNode={def ? <CorpoDaDisciplina def={def} slot={slot} extra={(slot?.habilidadesAtivas || []).length === 0 && def.temMagias ? "Nenhuma magia equipada ainda." : ""} /> : null}
                  onClick={onUpdateCharacter ? () => setDisciplinaSlotAberto(i) : undefined}
                />
                <ChipsHabilidadesDisciplina ids={slot?.habilidadesAtivas} onClick={onUpdateCharacter ? () => setDisciplinaSlotAberto(i) : undefined} />
                {def?.id === "oficio-alquimia" && (
                  <FrascosAlquimia lista={character.frascosAlquimia} inteligencia={grauNumero(characterEfetivo.atributosGerais?.inteligencia)}
                    onMudar={onUpdateCharacter ? (novos) => onUpdateCharacter(character.id, { frascosAlquimia: novos }) : undefined} />
                )}
                {def?.id === "oficio-encantamentos" && (
                  <PainelRunas character={character} habilidadesDoSlot={slot?.habilidadesAtivas || []}
                    onAtualizar={onUpdateCharacter ? (patch) => onUpdateCharacter(character.id, patch) : undefined} />
                )}
              </div>
            );
          })}
        </div>
        {/* Habilidades de arquétipo (04/11, docs/revisao/ATUALIZACAO_04-11.md
            tarefa 4): cartões das 6 habilidades de cada variação escolhida
            (gerais do mesmo arquétipo uma vez só). "Usar" desconta MP/SP ou
            marca "usada na cena" (character.usosCena, zerado no "Fim de
            cena"). Nenhum efeito de combate é automatizado. */}
        {(() => {
          const slotsArquetipo = disciplinasDoPersonagem(character).filter((sl) => getVariacaoPorId(sl.disciplinaId));
          if (slotsArquetipo.length === 0) return null;
          const habilidades = habilidadesDeArquetipoDoPersonagem(slotsArquetipo);
          const totalPossivel = habilidadesDeArquetipoDoPersonagem(slotsArquetipo, { todas: true }).length;
          const usos = character.usosCena || {};
          const usosTurno = character.usosTurno || {};
          const mpAtual = character.mp?.current ?? 0;
          const spAtual = character.sp?.current ?? 0;
          // 06/11 (Maestria de Estilo): 1º uso da cena (usosCena) ou do
          // turno (usosTurno, zerado no "Início de turno") sai de graça.
          const gratisAgora = (h) => {
            const g = h.custoInfo.primeiraGratis;
            return g === "cena" ? !usos[h.chave] : g === "turno" ? !usosTurno[h.chave] : false;
          };
          function usar(h) {
            if (!onUpdateCharacter) return;
            const c = h.custoInfo;
            if (c.primeiraGratis && gratisAgora(h)) {
              if (c.primeiraGratis === "cena") onUpdateCharacter(character.id, { usosCena: { ...usos, [h.chave]: true } });
              else onUpdateCharacter(character.id, { usosTurno: { ...usosTurno, [h.chave]: true } });
            } else if (c.porCena && (c.mp || c.sp)) {
              // 09/11 (Resistir à Dor: "1 SP (1x por cena)"): paga e marca
              // o uso da cena de uma vez; volta no "Fim de cena".
              if (usos[h.chave]) return;
              const atual = c.mp ? mpAtual : spAtual;
              const custo = c.mp || c.sp;
              if (atual < custo) return;
              const recurso = c.mp ? "mp" : "sp";
              onUpdateCharacter(character.id, { [recurso]: { ...character[recurso], current: atual - custo }, usosCena: { ...usos, [h.chave]: true } });
            } else if (c.porCena) {
              onUpdateCharacter(character.id, { usosCena: { ...usos, [h.chave]: !usos[h.chave] } });
            } else if (c.mp) {
              if (mpAtual < c.mp) return;
              onUpdateCharacter(character.id, { mp: { ...character.mp, current: mpAtual - c.mp } });
            } else if (c.sp) {
              if (spAtual < c.sp) return;
              onUpdateCharacter(character.id, { sp: { ...character.sp, current: spAtual - c.sp } });
            }
          }
          const maestriaFicha = maestriaDoPersonagem(slotsArquetipo);
          return (
            <div style={{ marginTop: 14 }}>
              {maestriaFicha && (
                <div style={{ marginBottom: 10 }}>
                  <MesaDeEstilo character={character} maestria={maestriaFicha} arma={armaEquipadaAtaque}
                    onAtualizar={onUpdateCharacter ? (patch) => onUpdateCharacter(character.id, patch) : undefined} />
                </div>
              )}
              <div style={{ fontSize: 10.5, color: PURPLE, margin: "0 0 6px", fontWeight: 600 }}>
                Habilidades de arquétipo — "Usar" só desconta o custo (MP/SP) ou marca o uso na cena; o efeito é aplicado na mesa. SP gasto e usos "1x por cena" voltam no "Fim de cena".
              </div>
              <div style={{ fontSize: 10.5, color: MUTED, margin: "0 0 6px" }}>
                {habilidades.length} de {totalPossivel} desbloqueadas — pra desbloquear mais, clique na disciplina e marque as habilidades que o personagem já tem.
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                {habilidades.map((h) => {
                  const c = h.custoInfo;
                  const gratis = gratisAgora(h);
                  const comCusto = !!(c.mp || c.sp);
                  const podeUsar = !!onUpdateCharacter && (c.porCena && comCusto
                    ? !usos[h.chave] && (c.mp ? mpAtual >= c.mp : spAtual >= c.sp)
                    : (c.porCena || gratis || (c.mp ? mpAtual >= c.mp : c.sp ? spAtual >= c.sp : true)));
                  return <CartaoHabilidadeArquetipo key={h.chave} h={h} usada={!!c.porCena && !!usos[h.chave]} gratis={gratis} podeUsar={podeUsar} onUsar={c.porCena || c.mp || c.sp ? () => usar(h) : undefined} />;
                })}
              </div>
            </div>
          );
        })()}
      </div>
        );
      })()}

      {habilidadeRacaAberta && onUpdateCharacter && (() => {
        const racaInfoPicker = encontrarRaca(character.raca);
        if (!racaInfoPicker) return null;
        const ehPrincipal = habilidadeRacaAberta === "principal";
        const lista = ehPrincipal ? racaInfoPicker.principais : racaInfoPicker.secundarias;
        const selecionadoId = ehPrincipal ? character.habilidadePrincipal : character.habilidadeSecundaria;
        const selecionada = ehPrincipal
          ? encontrarPrincipal(racaInfoPicker, selecionadoId)
          : encontrarSecundaria(racaInfoPicker, selecionadoId);
        const bonusEscolha = selecionada ? BONUS_GRAU_ESCOLHA_POR_HABILIDADE[selecionada.id] : null;
        const descritorEscolha = selecionada ? DESCRITOR_ESCOLHA_POR_HABILIDADE[selecionada.id] : null;
        function escolher(id) {
          const novaSelecionada = ehPrincipal ? encontrarPrincipal(racaInfoPicker, id) : encontrarSecundaria(racaInfoPicker, id);
          const outro = ehPrincipal
            ? encontrarSecundaria(racaInfoPicker, character.habilidadeSecundaria)
            : encontrarPrincipal(racaInfoPicker, character.habilidadePrincipal);
          const descritores = ehPrincipal ? descritoresDeSelecao(novaSelecionada, outro) : descritoresDeSelecao(outro, novaSelecionada);
          onUpdateCharacter(character.id, ehPrincipal ? { habilidadePrincipal: id, descritores } : { habilidadeSecundaria: id, descritores });
        }
        function esvaziar() {
          const outro = ehPrincipal
            ? encontrarSecundaria(racaInfoPicker, character.habilidadeSecundaria)
            : encontrarPrincipal(racaInfoPicker, character.habilidadePrincipal);
          const descritores = ehPrincipal ? descritoresDeSelecao(null, outro) : descritoresDeSelecao(outro, null);
          onUpdateCharacter(character.id, ehPrincipal ? { habilidadePrincipal: null, descritores } : { habilidadeSecundaria: null, descritores });
        }
        return (
          <HabilidadeRacaPicker
            titulo={ehPrincipal ? (racaInfoPicker.principalNome || "Habilidade principal") : (racaInfoPicker.secundariaNome || "Habilidade secundária")}
            legenda={`${character.name} · ${racaInfoPicker.nome}`}
            opcoes={lista.map((o) => ({ id: o.id, nome: o.nome, icone: o.icone, cor: o.cor }))}
            selecionadoId={selecionadoId}
            selecionada={selecionada}
            corForcada={ehPrincipal ? undefined : MUTED}
            onEscolher={escolher}
            onEsvaziar={selecionadoId ? esvaziar : null}
            bonusEscolha={bonusEscolha}
            valorBonus={selecionada ? character.bonusGrauEscolha?.[selecionada.id] : null}
            onEscolherBonus={(indice, chave) => {
              const atual = Array.isArray(character.bonusGrauEscolha?.[selecionada.id]) ? [...character.bonusGrauEscolha[selecionada.id]] : [];
              atual[indice] = chave;
              onUpdateCharacter(character.id, { bonusGrauEscolha: { ...(character.bonusGrauEscolha || {}), [selecionada.id]: atual } });
            }}
            descritorEscolha={descritorEscolha}
            valorDescritorEscolha={selecionada ? character.descritorEscolha?.[selecionada.id] : null}
            onEscolherDescritor={(chave) => onUpdateCharacter(character.id, { descritorEscolha: { ...(character.descritorEscolha || {}), [selecionada.id]: chave } })}
            onClose={() => setHabilidadeRacaAberta(null)}
          />
        );
      })()}

      {disciplinaSlotAberto !== null && onUpdateCharacter && (() => {
        const racaInfoPicker = encontrarRaca(character.raca);
        const ehExtra = disciplinaSlotAberto === "extra";
        const atual = ehExtra ? (character.disciplinaExtraHumano || null) : ((character.disciplinas || [])[disciplinaSlotAberto] || null);
        const idsNormais = (character.disciplinas || []).map((s, idx) => (ehExtra || idx !== disciplinaSlotAberto ? s?.disciplinaId : null)).filter(Boolean);
        const idExtra = !ehExtra ? character.disciplinaExtraHumano?.disciplinaId : null;
        const excluirIds = [...idsNormais, idExtra].filter(Boolean);
        function gravar(novoValor, patchExtra = {}) {
          if (ehExtra) { onUpdateCharacter(character.id, { disciplinaExtraHumano: novoValor, ...patchExtra }); return; }
          const novo = [...(character.disciplinas || [])];
          while (novo.length < MAX_DISCIPLINAS) novo.push(null);
          novo[disciplinaSlotAberto] = novoValor;
          onUpdateCharacter(character.id, { disciplinas: novo, ...patchExtra });
        }
        return (
          <DisciplinaSlotPicker
            titulo={ehExtra ? (racaInfoPicker?.secundariaNome || "Vaga de Disciplina") : `Disciplina ${disciplinaSlotAberto + 1}`}
            legenda={`${character.name} · ${ehExtra ? "encaixe extra da secundária, independente das outras 3 disciplinas" : `até ${MAX_DISCIPLINAS} disciplinas no total`}.`}
            atual={atual}
            excluirIds={excluirIds}
            mpAtual={character.mp?.current}
            spAtual={character.sp?.current}
            onEscolher={(id) => gravar({ disciplinaId: id, habilidadesAtivas: habilidadesIniciaisDaVariacao(id) })}
            onEsvaziar={() => gravar(null)}
            outraFonteArmas={characterEfetivo.periciasOficio?.outraFonteArmas}
            onTogglePassivaAnterior={() => gravar({ ...atual, passivaAnterior: !atual?.passivaAnterior })}
            onEscolherCombate={(chave) => gravar({ ...atual, escolhaCombate: chave })}
            onToggleMagia={(magiaId) => {
              const habilidadesAtivas = atual?.habilidadesAtivas || [];
              const novas = habilidadesAtivas.includes(magiaId) ? habilidadesAtivas.filter((m) => m !== magiaId) : [...habilidadesAtivas, magiaId];
              gravar({ ...atual, habilidadesAtivas: novas });
            }}
            onConfirmarTroca={(gratis, remover, adicionar) => {
              const habilidadesAtivas = (atual?.habilidadesAtivas || []).filter((m) => m !== remover).concat(adicionar);
              gravar({ ...atual, habilidadesAtivas }, gratis ? {} : { mp: { ...character.mp, current: (character.mp?.current || 0) - 1 } });
            }}
            encantamentosAtivos={character.encantamentosAtivos}
            // 21/10 (docs/ATUALIZACAO_21-10.md item 3): ativar um encantamento
            // QUEBRA de verdade a mana dele (quebrarMana); desativar REPARA
            // (repararMana) — antes (19/10) isso só ligava/desligava o efeito
            // sem mexer no MP. A mana quebrada fica indisponível até reparar
            // de novo aqui (ou até o botão "Restaurar MP e SP", reset manual
            // completo). 23/10 (docs/ATUALIZACAO_23-10.md seção 1): os 6
            // encantamentos "fortes" (custoSpQuebrado:true — Resistente,
            // Potente Força, Potente Destreza, Selado, Sortudo, Drenante)
            // TAMBÉM quebram/reparam 1 SP junto (mesmo mecanismo da mana,
            // via quebrarSP/repararSP) — SP só volta de verdade no botão
            // "Restaurar MP e SP" (equivalente provisório do descanso longo).
            onToggleEncantamento={(encantamentoId) => {
              const ativos = character.encantamentosAtivos || [];
              const jaAtivo = ativos.includes(encantamentoId);
              const encantamento = getEncantamentoPorId(encantamentoId);
              const custo = encantamento?.custoManaQuebrada || 1;
              const custoSp = encantamento?.custoSpQuebrado ? 1 : 0;
              const mpAtual = character.mp || { current: 0, max: 3, quebrada: 0 };
              const spAtual = character.sp || { current: 0, max: 3, quebrada: 0 };
              if (jaAtivo) {
                const novos = ativos.filter((e) => e !== encantamentoId);
                const patch = { encantamentosAtivos: novos, mp: repararMana(mpAtual, custo) };
                if (custoSp) patch.sp = repararSP(spAtual, custoSp);
                onUpdateCharacter(character.id, patch);
              } else {
                const novos = [...ativos, encantamentoId];
                const patch = { encantamentosAtivos: novos, mp: quebrarMana(mpAtual, custo) };
                if (custoSp) patch.sp = quebrarSP(spAtual, custoSp);
                onUpdateCharacter(character.id, patch);
              }
            }}
            // 21/10 (item 4): Conduíte mágico é um flag booleano único por
            // personagem (não é magia, não custa mana) — liga/desliga +1 ofício.
            conduiteAtivo={character.conduiteAtivo}
            onToggleConduite={() => onUpdateCharacter(character.id, { conduiteAtivo: !character.conduiteAtivo })}
            // Itens alquímicos preparados seguem o mesmo padrão de mana
            // quebrada dos encantamentos (quebra ao preparar, repara ao desfazer).
            itensAlquimicosAtivos={character.itensAlquimicosAtivos}
            onToggleItemAlquimico={(itemId) => {
              const ativos = character.itensAlquimicosAtivos || [];
              const jaAtivo = ativos.includes(itemId);
              const item = getItemAlquimicoPorId(itemId);
              const custo = item?.custoManaQuebrada || 1;
              const mpAtual = character.mp || { current: 0, max: 3, quebrada: 0 };
              if (jaAtivo) {
                const novos = ativos.filter((i) => i !== itemId);
                onUpdateCharacter(character.id, { itensAlquimicosAtivos: novos, mp: repararMana(mpAtual, custo) });
              } else {
                const novos = [...ativos, itemId];
                onUpdateCharacter(character.id, { itensAlquimicosAtivos: novos, mp: quebrarMana(mpAtual, custo) });
              }
            }}
            // Invocações (23/10, docs/ATUALIZACAO_23-10.md seção 7): mesmo
            // padrão de mana quebrada de Encantamentos/Alquimia.
            invocacoesAtivas={character.invocacoesAtivas}
            onToggleInvocacao={(invocacaoId) => {
              const ativos = character.invocacoesAtivas || [];
              const jaAtivo = ativos.includes(invocacaoId);
              const inv = getInvocacaoPorId(invocacaoId);
              const custo = inv?.custoManaQuebrada || 1;
              const mpAtual = character.mp || { current: 0, max: 3, quebrada: 0 };
              if (jaAtivo) {
                const novos = ativos.filter((i) => i !== invocacaoId);
                onUpdateCharacter(character.id, { invocacoesAtivas: novos, mp: repararMana(mpAtual, custo) });
              } else {
                const novos = [...ativos, invocacaoId];
                onUpdateCharacter(character.id, { invocacoesAtivas: novos, mp: quebrarMana(mpAtual, custo) });
              }
            }}
            // Sensor (23/10, seção 1): flag booleano único, igual Conduíte —
            // "qualquer ofício pode pegar", sem desconto automático de MP.
            sensorAtivo={character.sensorAtivo}
            onToggleSensor={() => onUpdateCharacter(character.id, { sensorAtivo: !character.sensorAtivo })}
            onClose={() => setDisciplinaSlotAberto(null)}
          />
        );
      })()}


      <div style={panelStyle}>
        <div style={panelHeadStyle}>Atributos Gerais e Proficiências (estilo Vampiro: A Máscara)</div>
        <p style={{ fontSize: 10.5, color: MUTED, marginTop: -4, marginBottom: 12 }}>
          Força e Destreza migraram pra cá (saíram dos Atributos de Combate). Vigor determina o HP máximo (2 + bônus de Vigor). Os demais — Carisma, Manipulação, Compostura, Inteligência, Perspicácia, Resolução — não têm função de combate: servem pra testes interpretativos fora de combate. São 30 proficiências: as 8 de Combate (Armas, Desarmado, Armas de Fogo, Magia Ofensiva, Esquiva, Bloqueio, Fortitude, Vontade) entram nos cálculos de ataque e defesa; as outras 22 são só de referência. Graus de 0 a 5; “(treino)” = treinado por habilidade de ofício mesmo com grau 0.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 10, color: CATEGORIA_GERAL_INFO.fisica.color, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>Físicos</div>
            {ATRIBUTOS_GERAIS_LIST.filter((a) => a.categoria === "fisica").map((a) => (
              <AttrBar key={a.key} label={a.label} grade={characterEfetivo.atributosGerais?.[a.key] ?? 1} highlight={a.key === rollAttr} bonus={bonusAplicado.atributos[a.key] || 0} onChangeGrade={setAtributoGeral ? (g) => setAtributoGeral(a.key, g) : undefined} />
            ))}
          </div>
          <div>
            <div style={{ fontSize: 10, color: CATEGORIA_GERAL_INFO.social.color, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>Sociais</div>
            {ATRIBUTOS_GERAIS_LIST.filter((a) => a.categoria === "social").map((a) => (
              <AttrBar key={a.key} label={a.label} grade={characterEfetivo.atributosGerais?.[a.key] ?? 1} highlight={a.key === rollAttr} bonus={bonusAplicado.atributos[a.key] || 0} onChangeGrade={setAtributoGeral ? (g) => setAtributoGeral(a.key, g) : undefined} />
            ))}
          </div>
          <div>
            <div style={{ fontSize: 10, color: CATEGORIA_GERAL_INFO.mental.color, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>Mentais</div>
            {ATRIBUTOS_GERAIS_LIST.filter((a) => a.categoria === "mental").map((a) => (
              <AttrBar key={a.key} label={a.label} grade={characterEfetivo.atributosGerais?.[a.key] ?? 1} highlight={a.key === rollAttr} bonus={bonusAplicado.atributos[a.key] || 0} onChangeGrade={setAtributoGeral ? (g) => setAtributoGeral(a.key, g) : undefined} />
            ))}
          </div>
        </div>

        <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, margin: "14px 0 8px", textTransform: "uppercase" }}>Proficiências</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 16 }}>
          {["combate", "fisica", "social", "mental"].map((cat) => (
            <div key={cat}>
              <div style={{ fontSize: 10, color: CATEGORIA_GERAL_INFO[cat].color, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>{CATEGORIA_GERAL_INFO[cat].label}</div>
              {PROFICIENCIAS_LIST.filter((p) => p.categoria === cat).map((p) => (
                <AttrBar key={p.key} label={treinoDeOficioNaProficiencia(characterEfetivo.periciasOficio, p.key) ? `${p.label} (treino)` : p.label} grade={characterEfetivo.proficiencias?.[p.key] ?? 1} bonus={bonusAplicado.proficiencias[p.key] || 0} onChangeGrade={setProficiencia ? (g) => setProficiencia(p.key, g) : undefined} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   FORMULÁRIO — criar / editar ficha
----------------------------------------------------------------*/
function AbilityPicker({ onPick }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return ABILITIES_CATALOG.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 8);
  }, [query]);

  return (
    <div style={{ position: "relative", marginBottom: 10 }}>
      <input
        style={inputStyle}
        placeholder="Buscar no catálogo de habilidades conhecidas para adicionar..."
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
      />
      {open && results.length > 0 && (
        <div style={{
          position: "absolute", zIndex: 5, top: "100%", left: 0, right: 0, background: PANEL_2,
          border: `1px solid ${LINE}`, borderRadius: 6, marginTop: 4, maxHeight: 220, overflowY: "auto",
        }}>
          {results.map((a) => (
            <button
              key={a.id}
              onClick={() => { onPick(a); setQuery(""); setOpen(false); }}
              style={{
                display: "block", width: "100%", textAlign: "left", background: "transparent", border: "none",
                borderBottom: `1px solid ${LINE}`, color: PARCHMENT, padding: "8px 10px", cursor: "pointer", fontSize: 12.5,
              }}
            >
              <b>{a.name}</b> <span style={{ color: MUTED, fontSize: 10.5 }}>({a.category} · {a.subtype})</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CharacterForm({ initial, onSave, onCancel }) {
  // Garante a estrutura de Raça/Classes mesmo em fichas salvas antes dela existir.
  const [c, setC] = useState(() => ({
    ...initial,
    grupo: initial.grupo || grupoDoPersonagem(initial),
    racialAbility: initial.racialAbility || { name: "", description: "" },
    classes: [0, 1].map((i) => (Array.isArray(initial.classes) ? initial.classes[i] : null) || { name: "", description: "" }),
  }));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  async function handlePickImage(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo depois, se precisar
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadPortrait(file, c.id);
      set(["imageUrl"], url);
    } catch (err) {
      setUploadError(err.message || "Falha ao enviar a imagem.");
    } finally {
      setUploading(false);
    }
  }
  function handleRemoveImage() {
    removePortrait(c.imageUrl); // best-effort, não bloqueia a UI
    set(["imageUrl"], "");
  }

  function set(path, value) {
    setC((prev) => {
      // Clona preservando o tipo: array continua array (senão `classes` viraria
      // um objeto {0:…,1:…} e quebraria o .map da ficha).
      const clone = (v) => (Array.isArray(v) ? [...v] : { ...(v || {}) });
      const next = clone(prev);
      let cur = next;
      for (let i = 0; i < path.length - 1; i++) {
        cur[path[i]] = clone(cur[path[i]]);
        cur = cur[path[i]];
      }
      cur[path[path.length - 1]] = value;
      return next;
    });
  }

  // Seleção de raça/habilidade pelo catálogo (catalogo-racas.json via
  // racasCatalogo.js). Trocar a raça limpa principal/secundária/disciplina e
  // os descritores (o conceito muda por completo); trocar a principal NÃO
  // limpa a secundária, só recalcula os descritores ativos. `race`/`racialAbility`
  // (texto livre) nunca são tocados aqui — ficam só como legado de exibição.
  function escolherRaca(racaId) {
    setC((prev) => ({
      ...prev,
      raca: racaId,
      habilidadePrincipal: null,
      habilidadeSecundaria: null,
      disciplinaHumano: null,
      disciplinaExtraHumano: null,
      descritores: [],
      bonusGrauEscolha: {},
      bonusGrauEscolhaRaca: null,
      // 22/10: escolher raça pela UI é sempre uma decisão explícita — zera
      // qualquer supressão herdada de uma migração antiga por texto livre
      // (ver racasCatalogo.js:bonusGrauFixoSuprimido). O bônus fixo da nova
      // raça (ex.: +1 Força de toda Niosh) passa a valer de verdade.
      bonusGrauFixoSuprimido: [],
    }));
  }
  function escolherPrincipal(principalId) {
    setC((prev) => {
      const raca = encontrarRaca(prev.raca);
      const descritores = descritoresDeSelecao(encontrarPrincipal(raca, principalId), encontrarSecundaria(raca, prev.habilidadeSecundaria));
      return { ...prev, habilidadePrincipal: principalId, descritores };
    });
  }
  function escolherSecundaria(secundariaId) {
    setC((prev) => {
      const raca = encontrarRaca(prev.raca);
      const secundaria = encontrarSecundaria(raca, secundariaId);
      const descritores = descritoresDeSelecao(encontrarPrincipal(raca, prev.habilidadePrincipal), secundaria);
      return {
        ...prev,
        habilidadeSecundaria: secundariaId,
        disciplinaHumano: secundaria?.disciplina ? (prev.disciplinaHumano || { nome: "", grau: "E" }) : null,
        descritores,
      };
    });
  }
  // Bônus de grau à escolha do jogador (Mana Concentrada/Fluida/Estática —
  // ver BONUS_GRAU_ESCOLHA_POR_HABILIDADE em racasCatalogo.js). 21/10: cada
  // habilidade pode ter MAIS de uma escolha independente (Mana Concentrada
  // tem 2, "podem ser a mesma") — guardado como um ARRAY por habilidade
  // (não por raça/personagem, pra não se perder se o jogador trocar de
  // principal/secundária e voltar).
  function escolherBonusGrau(habilidadeId, indice, chave) {
    setC((prev) => {
      const atual = Array.isArray(prev.bonusGrauEscolha?.[habilidadeId]) ? [...prev.bonusGrauEscolha[habilidadeId]] : [];
      atual[indice] = chave;
      return { ...prev, bonusGrauEscolha: { ...(prev.bonusGrauEscolha || {}), [habilidadeId]: atual } };
    });
  }
  // Seletor extra pro bônus de grau à escolha (ver escolherBonusGrau acima) —
  // só aparece sob a habilidade que de fato tem entrada em
  // BONUS_GRAU_ESCOLHA_POR_HABILIDADE (hoje: Mana Concentrada/Fluida/Estática).
  function renderEscolhaBonusGrau(habilidadeId) {
    const escolhas = BONUS_GRAU_ESCOLHA_POR_HABILIDADE[habilidadeId];
    if (!escolhas) return null;
    const valores = c.bonusGrauEscolha?.[habilidadeId] || [];
    return escolhas.map((escolha, i) => {
      const lista = escolha.tipo === "atributo" ? ATRIBUTOS_GERAIS_LIST : PROFICIENCIAS_LIST;
      return (
        <div key={i} style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <label style={{ fontSize: 11, color: MUTED }}>
            Bônus{escolhas.length > 1 ? ` ${i + 1}` : ""} de +1 grau ({escolha.tipo === "atributo" ? "atributo" : "proficiência"} à escolha, não-combate):
          </label>
          <select
            style={{ ...inputStyle, width: 200 }}
            value={valores[i] || ""}
            onChange={(e) => escolherBonusGrau(habilidadeId, i, e.target.value)}
          >
            <option value="">— escolher —</option>
            {escolha.opcoes.map((chave) => (
              <option key={chave} value={chave}>{lista.find((x) => x.key === chave)?.label || chave}</option>
            ))}
          </select>
        </div>
      );
    });
  }
  // Descritor à escolha do jogador (21/10, novo — hoje só Homúnculo: "um
  // Potente à escolha". Ver DESCRITOR_ESCOLHA_POR_HABILIDADE em
  // racasCatalogo.js). Mesmo padrão posicional de escolherBonusGrau, mas
  // guarda um valor único por habilidade (não um array).
  function escolherDescritor(habilidadeId, chave) {
    setC((prev) => ({ ...prev, descritorEscolha: { ...(prev.descritorEscolha || {}), [habilidadeId]: chave } }));
  }
  function renderEscolhaDescritor(habilidadeId) {
    const escolha = DESCRITOR_ESCOLHA_POR_HABILIDADE[habilidadeId];
    if (!escolha) return null;
    return (
      <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <label style={{ fontSize: 11, color: MUTED }}>Descritor à escolha:</label>
        <select
          style={{ ...inputStyle, width: 220 }}
          value={c.descritorEscolha?.[habilidadeId] || ""}
          onChange={(e) => escolherDescritor(habilidadeId, e.target.value)}
        >
          <option value="">— escolher —</option>
          {escolha.opcoes.map((id) => (
            <option key={id} value={id}>{nomeDoToken(id)}</option>
          ))}
        </select>
      </div>
    );
  }

  function addAbility() {
    setC((prev) => ({ ...prev, abilities: [...(prev.abilities || []), { name: "", grade: "E", description: "" }] }));
  }
  function updateAbility(i, key, value) {
    setC((prev) => {
      const abilities = [...(prev.abilities || [])];
      abilities[i] = { ...abilities[i], [key]: value };
      return { ...prev, abilities };
    });
  }
  function removeAbility(i) {
    setC((prev) => ({ ...prev, abilities: (prev.abilities || []).filter((_, idx) => idx !== i) }));
  }

  const habilidadesFicha = c.habilidadesFicha || { ativas: [], especial: [], racial: [], passivas: [], extras: [] };
  function addFichaAbility(catKey, entry) {
    setC((prev) => {
      const hf = { ...(prev.habilidadesFicha || { ativas: [], especial: [], racial: [], passivas: [], extras: [] }) };
      hf[catKey] = [...(hf[catKey] || []), entry];
      return { ...prev, habilidadesFicha: hf };
    });
  }
  function updateFichaAbility(catKey, i, key, value) {
    setC((prev) => {
      const hf = { ...prev.habilidadesFicha };
      const list = [...hf[catKey]];
      list[i] = { ...list[i], [key]: value };
      hf[catKey] = list;
      return { ...prev, habilidadesFicha: hf };
    });
  }
  function removeFichaAbility(catKey, i) {
    setC((prev) => {
      const hf = { ...prev.habilidadesFicha };
      hf[catKey] = hf[catKey].filter((_, idx) => idx !== i);
      return { ...prev, habilidadesFicha: hf };
    });
  }
  function pickFromCatalog(catKey, catalogEntry) {
    addFichaAbility(catKey, {
      name: catalogEntry.name,
      description: catalogEntry.intro || "",
      custo: catalogEntry.cost || "",
      tecnica: (catalogEntry.tiers || []).join(" | "),
    });
  }

  const attacks = c.attacks || [];
  function addAttack() {
    setC((prev) => ({ ...prev, attacks: [...(prev.attacks || []), { nome: "", tipo: "marcial", acerto: "0", dano: "0", ferida: "S", efeito: "" }] }));
  }
  function updateAttack(i, key, value) {
    setC((prev) => {
      const list = [...(prev.attacks || [])];
      list[i] = { ...list[i], [key]: value };
      return { ...prev, attacks: list };
    });
  }
  function removeAttack(i) {
    setC((prev) => ({ ...prev, attacks: (prev.attacks || []).filter((_, idx) => idx !== i) }));
  }

  const itens = c.itens || { usaveis: [], principais: [], armadura: [] };
  function updateItensText(slotKey, text) {
    const list = text.split(",").map((s) => s.trim()).filter(Boolean);
    setC((prev) => ({ ...prev, itens: { ...(prev.itens || { usaveis: [], principais: [], armadura: [] }), [slotKey]: list } }));
  }

  const statBase = c.statBase || { ...STAT_BASE_DEFAULTS };
  const statLinks = c.statLinks || JSON.parse(JSON.stringify(DEFAULT_STAT_LINKS));
  function toggleStatLink(statKey, attrKey) {
    setC((prev) => {
      const links = { ...(prev.statLinks || JSON.parse(JSON.stringify(DEFAULT_STAT_LINKS))) };
      const cur = links[statKey] || [];
      links[statKey] = cur.includes(attrKey) ? cur.filter((k) => k !== attrKey) : [...cur, attrKey];
      return { ...prev, statLinks: links };
    });
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 18, color: PARCHMENT, margin: 0 }}>
          {initial.name ? `Editando: ${initial.name}` : "Nova Ficha"}
        </h2>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="ghost" onClick={onCancel}><X size={14} /> Cancelar</Btn>
          <Btn variant="primary" onClick={() => onSave(c)}><Save size={14} /> Salvar</Btn>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Nome"><input style={inputStyle} value={c.name} onChange={(e) => set(["name"], e.target.value)} /></Field>
        <Field label="Epíteto"><input style={inputStyle} value={c.epithet} onChange={(e) => set(["epithet"], e.target.value)} /></Field>
        <Field label="Raça (texto livre — legado)"><input style={inputStyle} value={c.race} onChange={(e) => set(["race"], e.target.value)} /></Field>
        <Field label="Grupo (mesa)">
          <select style={inputStyle} value={c.grupo || grupoDoPersonagem(c)} onChange={(e) => set(["grupo"], e.target.value)}>
            {GRUPOS.map((g) => <option key={g.id} value={g.id}>{g.label} — {g.subtitulo}</option>)}
          </select>
        </Field>
        <Field label="Facção">
          <select style={inputStyle} value={c.faction} onChange={(e) => set(["faction"], e.target.value)}>
            {FACTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </Field>
        <Field label="Afiliação"><input style={inputStyle} value={c.affiliation} onChange={(e) => set(["affiliation"], e.target.value)} /></Field>
        <Field label="Altura"><input style={inputStyle} value={c.height} onChange={(e) => set(["height"], e.target.value)} /></Field>
        <Field label="Deidade"><input style={inputStyle} value={c.deity} onChange={(e) => set(["deity"], e.target.value)} /></Field>
        <Field label="Arma principal"><input style={inputStyle} value={c.weapon} onChange={(e) => set(["weapon"], e.target.value)} /></Field>
        <Field label="Traços marcantes"><input style={inputStyle} value={c.traits || ""} onChange={(e) => set(["traits"], e.target.value)} /></Field>
        <Field label="XP"><input type="number" style={inputStyle} value={c.xp || 0} onChange={(e) => set(["xp"], Number(e.target.value))} /></Field>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "start", marginTop: 4 }}>
        <Field label="Imagem (URL, ou envie um arquivo abaixo)">
          <input style={inputStyle} placeholder="https://..." value={c.imageUrl || ""} onChange={(e) => set(["imageUrl"], e.target.value)} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePickImage} />
            <Btn type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Upload size={13} /> {uploading ? "Enviando..." : "Enviar imagem do computador"}
            </Btn>
            {c.imageUrl && (
              <Btn type="button" variant="ghost" onClick={handleRemoveImage}><X size={13} /> Remover</Btn>
            )}
          </div>
          {uploadError && <p style={{ color: EMBER, fontSize: 11.5, margin: "6px 0 0" }}>{uploadError}</p>}
        </Field>
      </div>

      {c.imageUrl && (() => {
        const rotuloCampo = { fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 4, marginTop: 10 };
        return (
          <div style={{ display: "flex", gap: 20, alignItems: "flex-start", marginTop: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ ...rotuloCampo, marginTop: 0 }}>Altura do recorte</div>
              <input
                type="range" min={0} max={100} value={c.imagemPos?.y ?? 50}
                onChange={(e) => set(["imagemPos", "y"], Number(e.target.value))}
                style={{ width: 180 }}
              />
              <div style={rotuloCampo}>Zoom</div>
              <input
                type="range" min={1} max={3} step={0.1} value={c.imagemPos?.zoom ?? 1}
                onChange={(e) => set(["imagemPos", "zoom"], Number(e.target.value))}
                style={{ width: 180 }}
              />
              <div>
                <Btn type="button" variant="ghost" onClick={() => set(["imagemPos"], { y: 50, zoom: 1 })} style={{ marginTop: 6 }}>
                  Centralizar
                </Btn>
              </div>
            </div>
            <div>
              <div style={{ ...rotuloCampo, marginTop: 0 }}>Prévia (ficha)</div>
              <div style={{ width: 90, aspectRatio: "1" }}>
                <Retrato character={c} borderRadius={8} style={{ border: `1px solid ${LINE}` }} />
              </div>
            </div>
            <div>
              <div style={{ ...rotuloCampo, marginTop: 0 }}>Prévia (card da lista)</div>
              <Retrato character={c} size={40} borderRadius={8} />
            </div>
          </div>
        );
      })()}

      <SectionTitle icon={Sparkles}>Singularidade</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Nome"><input style={inputStyle} value={c.singularity.name} onChange={(e) => set(["singularity", "name"], e.target.value)} /></Field>
        <Field label="Nível (ex: E, C, A, S, EX, Divino)"><input style={inputStyle} value={c.singularity.level} onChange={(e) => set(["singularity", "level"], e.target.value)} /></Field>
      </div>
      <Field label="Descrição">
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={c.singularity.description} onChange={(e) => set(["singularity", "description"], e.target.value)} />
      </Field>

      <SectionTitle icon={ShieldHalf}>Raça</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>
        Escolha a raça e as habilidades (ou a Disciplina, no caso do Humano) a partir do catálogo abaixo. O campo "Raça" (texto livre, acima) não é alterado por essa escolha — fica só como legado de exibição pra fichas antigas.
      </p>
      {(() => {
        const racaAtual = encontrarRaca(c.raca);
        return (
          <div style={{ marginBottom: 20 }}>
            {!c.raca && c.race && (
              <p style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic", margin: "0 0 10px" }}>
                Raça atual (texto livre): <strong style={{ color: PARCHMENT, fontStyle: "normal" }}>{c.race}</strong> — não precisa bater com o catálogo. Escolher abaixo não apaga esse texto, só adiciona ícone/cor.
              </p>
            )}
            <SeletorCards
              titulo="Raça"
              opcoes={listaRacas().map((r) => ({ id: r.id, nome: r.nome, icone: r.icone, cor: r.cor }))}
              selecionadoId={c.raca}
              onEscolher={escolherRaca}
            />
            {racaAtual && (() => {
              const principalAtual = encontrarPrincipal(racaAtual, c.habilidadePrincipal);
              return (
                <div style={{ marginTop: 14 }}>
                  <SeletorCards
                    titulo={racaAtual.principalNome || "Habilidade principal"}
                    opcoes={racaAtual.principais.map((p) => ({ id: p.id, nome: p.nome, icone: p.icone, cor: p.cor }))}
                    selecionadoId={c.habilidadePrincipal}
                    onEscolher={escolherPrincipal}
                  />
                  {principalAtual && (
                    <>
                      <p style={{ fontSize: 11.5, color: MUTED, marginTop: 6, lineHeight: 1.45 }}>
                        <TextoComDescritores texto={principalAtual.descricao} /> <em>Efeito: <TextoComDescritores texto={principalAtual.efeito} /></em>
                      </p>
                      {renderEscolhaBonusGrau(principalAtual.id)}
                      {renderEscolhaDescritor(principalAtual.id)}
                    </>
                  )}
                </div>
              );
            })()}
            {racaAtual && (() => {
              const secundariaAtual = encontrarSecundaria(racaAtual, c.habilidadeSecundaria);
              const ehDisciplina = secundariaAtual?.disciplina === true;
              return (
                <div style={{ marginTop: 14 }}>
                  <SeletorCards
                    titulo={racaAtual.secundariaNome || "Habilidade secundária"}
                    opcoes={racaAtual.secundarias.map((s) => ({ id: s.id, nome: s.nome, icone: s.icone, cor: s.cor }))}
                    selecionadoId={c.habilidadeSecundaria}
                    onEscolher={escolherSecundaria}
                    corForcada={MUTED}
                  />
                  {ehDisciplina ? (
                    <p style={{ fontSize: 11.5, color: MUTED, marginTop: 6, lineHeight: 1.45, fontStyle: "italic" }}>
                      {racaAtual.secundariaNome || "Vaga de Disciplina"} — essa secundária dá um 4º encaixe de Disciplina
                      independente dos outros 3, escolhido na própria ficha (não aqui): veja o painel "Raça e Disciplinas",
                      clique na caixa da secundária. (Texto livre antigo saiu em 14/10; o que já estava escrito continua
                      salvo, mas não aparece mais em lugar nenhum da tela.)
                    </p>
                  ) : secundariaAtual && (
                    <>
                      <p style={{ fontSize: 11.5, color: MUTED, marginTop: 6, lineHeight: 1.45 }}>
                        <TextoComDescritores texto={secundariaAtual.descricao} /> <em>Efeito: <TextoComDescritores texto={secundariaAtual.efeito} /></em>
                      </p>
                      {renderEscolhaBonusGrau(secundariaAtual.id)}
                      {renderEscolhaDescritor(secundariaAtual.id)}
                    </>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })()}
      <div style={{ marginBottom: 20 }}>
        <Field label="Habilidade de Raça — nome (texto livre, opcional)">
          <input style={inputStyle} value={c.racialAbility?.name || ""} onChange={(e) => set(["racialAbility", "name"], e.target.value)} />
        </Field>
        <Field label="Descrição">
          <textarea style={{ ...inputStyle, minHeight: 56, resize: "vertical" }} value={c.racialAbility?.description || ""} onChange={(e) => set(["racialAbility", "description"], e.target.value)} />
        </Field>
      </div>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -14, marginBottom: 20, fontStyle: "italic" }}>
        As Disciplinas (até 3, docs/DISCIPLINAS_MAGIA.md — Ofício Mágico: Magias de guerra/Encantamentos/Alquimia/Constructo, Magia Inata) são escolhidas na própria ficha, não aqui — veja o painel "Raça e Disciplinas", clique numa caixa de Disciplina. O antigo painel de "Classes" (texto livre) saiu da ficha em 14/10; o que já estava escrito continua salvo, mas não aparece mais em lugar nenhum da tela.
      </p>

      <SectionTitle icon={Swords}>Proficiências de Combate</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>
        Essas entram nos cálculos de combate (somando com o atributo correspondente, 24/10). Ataque: Armas (corpo a corpo e distância), Desarmado e Armas de Fogo (com o atributo da arma, em geral Destreza) e Magia Ofensiva (com o atributo à escolha). Defesa: Esquiva (Destreza) ou Bloqueio (Força). Fortitude (Vigor) e Vontade (Resolução) resistem a status físicos e mentais (rolagem ainda a definir). Grau 0 = sem treino. Graus vão de 0 a 5.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 }}>
        {PROFICIENCIAS_LIST.filter((p) => p.categoria === "combate").map((p) => (
          <Field key={p.key} label={p.label}>
            <AttrBar label="" grade={c.proficiencias?.[p.key] ?? 1} onChangeGrade={(g) => set(["proficiencias", p.key], g)} />
            <select style={inputStyle} value={c.proficiencias?.[p.key] ?? 1} onChange={(e) => set(["proficiencias", p.key], Number(e.target.value))}>
              {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
        ))}
      </div>

      <SectionTitle icon={Users}>Atributos Gerais e Proficiências (estilo Vampiro: A Máscara)</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>
        Força e Destreza migraram pra cá (saíram dos Atributos de Combate). Vigor determina o HP máximo (2 + bônus de Vigor, ajustável logo acima em Recursos). Os demais atributos gerais não têm função de combate — servem pra testes interpretativos. Mais as Proficiências não-combate, também só de referência por enquanto.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 14 }}>
        {ATRIBUTOS_GERAIS_LIST.map((a) => (
          <Field key={a.key} label={`${a.label} (${CATEGORIA_GERAL_INFO[a.categoria].label})`}>
            <AttrBar label="" grade={c.atributosGerais?.[a.key] ?? 1} onChangeGrade={(g) => set(["atributosGerais", a.key], g)} />
            <select style={inputStyle} value={c.atributosGerais?.[a.key] ?? 1} onChange={(e) => set(["atributosGerais", a.key], Number(e.target.value))}>
              {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
        ))}
      </div>
      <details style={{ marginBottom: 20 }}>
        <summary style={{ cursor: "pointer", fontSize: 12, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, textTransform: "uppercase", padding: "6px 0" }}>
          Proficiências não-combate (Física / Social / Mental)
        </summary>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginTop: 10 }}>
          {PROFICIENCIAS_LIST.filter((p) => p.categoria !== "combate").map((p) => (
            <Field key={p.key} label={p.label}>
              <AttrBar label="" grade={c.proficiencias?.[p.key] ?? 1} onChangeGrade={(g) => set(["proficiencias", p.key], g)} />
              <select style={inputStyle} value={c.proficiencias?.[p.key] ?? 1} onChange={(e) => set(["proficiencias", p.key], Number(e.target.value))}>
                {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
          ))}
        </div>
      </details>

      <SectionTitle icon={ShieldHalf}>Estatísticas de Combate</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>
        Defesa = base + bônus da Proficiência de Defesa. Resistências Naturais = base 2 + Vigor + Resistência (Física/Mágica), contando o grau cheio (0 a 5): com tudo em 1 dá 4. Resistência Armadura é manual (não tem proficiência ligada a ela). A estatística Acerto foi removida — o Acerto real é por tipo de ataque e aparece na ficha.
      </p>
      {STAT_LIST.map((s) => (
        <div key={s.key} style={{ display: "grid", gridTemplateColumns: "180px 90px 1fr 70px", gap: 10, alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 12.5, color: PARCHMENT }}>{s.label}</span>
          <input type="number" style={inputStyle} value={statBase[s.key] ?? 0} onChange={(e) => set(["statBase", s.key], Number(e.target.value))} />
          <span style={{ fontSize: 10.5, color: MUTED, fontStyle: "italic" }}>
            {STAT_PROF_LINK[s.key] ? `+ Proficiência de ${PROFICIENCIAS_LIST.find((p) => p.key === STAT_PROF_LINK[s.key])?.label}` : "—"}
          </span>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: BRASS_BRIGHT, textAlign: "right" }}>= {computeStat(c, s.key)}</span>
        </div>
      ))}

      <SectionTitle icon={Target}>Ataques</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>
        Cada ataque tem um Tipo, que já define o que entra na conta: Marcial (Acerto: Destreza + Proficiência, Dano: Força + Proficiência, ferida escala), Arma de fogo (Acerto: Destreza + Proficiência, Dano: só Proficiência + valor da arma, ferida fixa). Ataques mágicos não entram mais aqui — ver a aba "Magia" no painel Teste (catálogo em data/magias.js, pool por atributo à escolha + Magia Ofensiva).
      </p>
      {attacks.map((atk, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 0.5fr 0.7fr 0.5fr 1.3fr auto", gap: 6, marginBottom: 8 }}>
          <input style={inputStyle} placeholder="Nome" value={atk.nome} onChange={(e) => updateAttack(i, "nome", e.target.value)} />
          <select style={inputStyle} value={atk.tipo || "marcial"} onChange={(e) => updateAttack(i, "tipo", e.target.value)}>
            {Object.entries(TIPOS_ATAQUE).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
          </select>
          <input style={inputStyle} placeholder="Acerto" value={atk.acerto} onChange={(e) => updateAttack(i, "acerto", e.target.value)} />
          <input style={inputStyle} placeholder="Dano (bônus na confirmação, ex: +1)" value={atk.dano} onChange={(e) => updateAttack(i, "dano", e.target.value)} />
          <input style={inputStyle} placeholder="Ferida (por confirmação, padrão 1)" value={atk.ferida} onChange={(e) => updateAttack(i, "ferida", e.target.value)} />
          <input style={inputStyle} placeholder="Efeito" value={atk.efeito} onChange={(e) => updateAttack(i, "efeito", e.target.value)} />
          <Btn variant="danger" onClick={() => removeAttack(i)} style={{ padding: "8px 10px" }}><Trash2 size={13} /></Btn>
        </div>
      ))}
      <Btn onClick={addAttack}><Plus size={13} /> Adicionar ataque</Btn>

      <details style={{ marginBottom: 20, background: "#00000010", border: `1px solid ${LINE}`, borderRadius: 8, padding: 12 }}>
        <summary style={{ fontSize: 12, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, cursor: "pointer", textTransform: "uppercase" }}>
          Habilidades antigas (arquivadas — sistema anterior, desativado)
        </summary>
        <div style={{ marginTop: 12 }}>
          {HABILIDADE_CATEGORIAS.map((cat) => (
            <div key={cat.key} style={{ marginBottom: 20, background: "#00000020", border: `1px solid ${LINE}`, borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>{cat.label}</div>
              <AbilityPicker onPick={(entry) => pickFromCatalog(cat.key, entry)} />
              {(habilidadesFicha[cat.key] || []).map((ab, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1.2fr 0.9fr 2fr auto", gap: 8, marginBottom: 6, alignItems: "start" }}>
                  <input style={inputStyle} placeholder="Nome" value={ab.name} onChange={(e) => updateFichaAbility(cat.key, i, "name", e.target.value)} />
                  <input style={inputStyle} placeholder="Custo (ex: 2mp ou 1sp)" value={ab.custo || ""} onChange={(e) => updateFichaAbility(cat.key, i, "custo", e.target.value)} />
                  <input style={inputStyle} placeholder="Descrição" value={ab.description || ""} onChange={(e) => updateFichaAbility(cat.key, i, "description", e.target.value)} />
                  <Btn variant="danger" onClick={() => removeFichaAbility(cat.key, i)} style={{ padding: "8px 10px" }}><Trash2 size={13} /></Btn>
                </div>
              ))}
              <Btn onClick={() => addFichaAbility(cat.key, { name: "", description: "", custo: "", tecnica: "" })} style={{ marginTop: 4 }}>
                <Plus size={13} /> Adicionar manualmente
              </Btn>
            </div>
          ))}
        </div>
      </details>

      <SectionTitle icon={ShieldHalf}>Itens</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>Máximo: 3 usáveis, 3 principais, 1 armadura. Separe os nomes por vírgula.</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        <Field label="Principais (até 3)"><input style={inputStyle} value={(itens.principais || []).join(", ")} onChange={(e) => updateItensText("principais", e.target.value)} /></Field>
        <Field label="Usáveis (até 3)"><input style={inputStyle} value={(itens.usaveis || []).join(", ")} onChange={(e) => updateItensText("usaveis", e.target.value)} /></Field>
        <Field label="Armadura (até 1)"><input style={inputStyle} value={(itens.armadura || []).join(", ")} onChange={(e) => updateItensText("armadura", e.target.value)} /></Field>
      </div>

      <SectionTitle icon={Star}>Resumo de Poder (legado narrativo)</SectionTitle>
      <p style={{ fontSize: 11, color: MUTED, marginTop: -6, marginBottom: 10 }}>Campo antigo, mantido para os dossiês narrativos já existentes (grau E–Divino + descrição curta).</p>
      {(c.abilities || []).map((ab, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "1.2fr 0.5fr 2fr auto", gap: 8, marginBottom: 8, alignItems: "start" }}>
          <input style={inputStyle} placeholder="Nome" value={ab.name} onChange={(e) => updateAbility(i, "name", e.target.value)} />
          <select style={inputStyle} value={ab.grade} onChange={(e) => updateAbility(i, "grade", e.target.value)}>
            {[...LETRAS_GRAU, "S", "SS", "EX", "Divino"].map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <input style={inputStyle} placeholder="Descrição" value={ab.description} onChange={(e) => updateAbility(i, "description", e.target.value)} />
          <Btn variant="danger" onClick={() => removeAbility(i)} style={{ padding: "8px 10px" }}><Trash2 size={13} /></Btn>
        </div>
      ))}
      <Btn onClick={addAbility}><Plus size={13} /> Adicionar habilidade</Btn>

      <SectionTitle>Recursos</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        {["hp", "mp", "sp"].map((res) => {
          const maxHP = res === "hp" ? computeMaxHP(c) : null;
          return (
            <div key={res}>
              <span style={{ display: "block", fontSize: 11, color: MUTED, marginBottom: 4, fontFamily: "'IBM Plex Mono', monospace" }}>{res.toUpperCase()} (atual / máximo)</span>
              <div style={{ display: "flex", gap: 6 }}>
                <input type="number" style={inputStyle} value={c[res].current} onChange={(e) => set([res, "current"], Number(e.target.value))} />
                {res === "hp" ? (
                  <input type="number" style={{ ...inputStyle, opacity: 0.6 }} value={maxHP} disabled title="Calculado pelo Vigor — ajuste o Vigor nos Atributos Gerais" />
                ) : (
                  <input type="number" style={inputStyle} value={c[res].max} onChange={(e) => set([res, "max"], Number(e.target.value))} />
                )}
              </div>
              {res === "hp" && <div style={{ fontSize: 9.5, color: MUTED, marginTop: 3, fontStyle: "italic" }}>Máximo = 2 + bônus de Vigor (ajuste o Vigor lá embaixo, em Atributos Gerais)</div>}
            </div>
          );
        })}
      </div>

      <SectionTitle icon={BookOpen}>História e Criação</SectionTitle>
      <textarea style={{ ...inputStyle, minHeight: 110, resize: "vertical" }} value={c.history} onChange={(e) => set(["history"], e.target.value)} />
    </div>
  );
}

// Exibição de um resultado de resolveAtaque()/resolveAtaqueEmArea() (docs/
// SISTEMA_MAGIA.md, 14/10): rolagem de ataque, rolagem de defesa, sucessos
// líquidos e o ferimento final. Substitui o display antigo (Acerto/
// Confirmação em duas fases, camadas de Armadura/Escudo de Mana) — esse
// modelo não existe mais no motor. Usado pelo Confronto (DuelRoller) e pelo
// modo Ataque/Magia do painel de Teste da ficha. Extraído daqui pra não
// existir uma segunda versão divergente desse display.
// Lê prefers-reduced-motion e reage a mudanças — SÓ dentro de useEffect
// (nunca no corpo do render: este componente também é renderizado via
// react-dom/server em teste, onde `window` não existe).
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mq;
    try {
      mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    } catch {
      return undefined;
    }
    setReduced(mq.matches);
    const handler = (e) => setReduced(e.matches);
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else if (mq.addListener) mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
      else if (mq.removeListener) mq.removeListener(handler);
    };
  }, []);
  return reduced;
}

// Um dado d10 animado (coração da rolagem animada — ver rolagemAnimada.js
// pra duracaoRolagem/faceDoDado). O VALOR final já vem pronto (calculado
// antes, pelo motor) — este componente só decide COMO revelar: enquanto
// `rolling`, pisca números aleatórios (~65ms) até a duração de
// duracaoRolagem(indice, reduced) passar, aí trava no valor de verdade.
// A COR (crítico/sucesso/"1") só aparece quando `revealed` — quem chama
// decide quando isso vira true (ex.: só depois que o ÚLTIMO dado do grupo
// pousa), pra não entregar o resultado antes da hora.
function Die({ value, rolling, indice = 0, reduced, limiar, revealed = true, selected, pulse }) {
  const [displayValue, setDisplayValue] = useState(value);
  const [tumbling, setTumbling] = useState(false);
  const [landing, setLanding] = useState(false);
  const blinkRef = useRef(null);
  const landTimeoutRef = useRef(null);
  const landingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!rolling) {
      setDisplayValue(value);
      setTumbling(false);
      return undefined;
    }
    const dur = duracaoRolagem(indice, reduced);
    if (dur <= 0) {
      setDisplayValue(value);
      setTumbling(false);
      return undefined;
    }
    setTumbling(true);
    blinkRef.current = setInterval(() => {
      setDisplayValue(1 + Math.floor(Math.random() * 10));
    }, 65);
    landTimeoutRef.current = setTimeout(() => {
      clearInterval(blinkRef.current);
      setDisplayValue(value);
      setTumbling(false);
      setLanding(true);
      landingTimeoutRef.current = setTimeout(() => setLanding(false), 350);
    }, dur);
    return () => {
      clearInterval(blinkRef.current);
      clearTimeout(landTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolling, value, indice, reduced]);

  useEffect(() => () => {
    clearInterval(blinkRef.current);
    clearTimeout(landTimeoutRef.current);
    clearTimeout(landingTimeoutRef.current);
  }, []);

  const face = (!tumbling && revealed) ? faceDoDado(displayValue, limiar) : "normal";
  const delaySeconds = (Math.max(0, indice) * 140) / 1000;

  const classNames = ["pt-die"];
  if (face === "crit") classNames.push("pt-crit");
  if (face === "win") classNames.push("pt-win");
  if (face === "one") classNames.push("pt-one");
  if (tumbling) classNames.push("pt-tumble");
  if (landing) classNames.push("pt-land");
  if (selected) classNames.push("pt-sel");
  if (pulse) classNames.push("pt-pulse");

  return (
    <div className={classNames.join(" ")} style={{ "--d": `${delaySeconds}s` }}>
      <span className="pt-die-shadow" />
      <div className="pt-die-body">
        <svg viewBox="0 0 100 108" className="pt-die-svg" aria-hidden="true">
          <polygon className="pt-d-face" points="50,4 92,42 50,100 8,42" />
          <polyline className="pt-d-line" points="8,42 50,62 92,42" />
          <line className="pt-d-line" x1={50} y1={62} x2={50} y2={100} />
          <text className="pt-d-num" x={50} y={40}>{displayValue}</text>
        </svg>
      </div>
    </div>
  );
}

// Variáveis CSS (cores) que todo .pt-die precisa — definidas uma vez no
// wrapper de cada "mesa de dados" a partir das constantes do app.
const PT_DICE_VARS = {
  "--pt-panel": PANEL, "--pt-panel2": PANEL_2, "--pt-ink": INK, "--pt-line": LINE,
  "--pt-brass": BRASS, "--pt-brass-hi": BRASS_BRIGHT, "--pt-ember": EMBER, "--pt-purple2": PURPLE_LIGHT,
};

// Fileira de dados que revela em grupo — usada por AttackResultPanel
// (Ataque/Defesa, tanto na aba "Ataque"/"Magia" da ficha quanto no
// DuelRoller do Confronto). Dispara uma rolagem nova sempre que o array
// `dice` muda de IDENTIDADE (cada chamada de resolveAtaque devolve um
// objeto novo) — não cada vez que o componente re-renderiza por outro
// motivo. `onRevealed` avisa o pai quando o ÚLTIMO dado deste grupo pousa,
// pra ele poder esconder o resumo (sucessos/ferimento) até lá.
function AnimatedDiceRow({ dice, limiar, sortudoAplicado, reduced, onRevealed }) {
  const [rolling, setRolling] = useState(false);
  const prevDiceRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (prevDiceRef.current === dice) return;
    prevDiceRef.current = dice;
    clearTimeout(timeoutRef.current);
    if (reduced) {
      setRolling(false);
      onRevealed && onRevealed();
      return;
    }
    setRolling(true);
    const dur = duracaoRolagem(dice.length - 1, false);
    timeoutRef.current = setTimeout(() => {
      setRolling(false);
      onRevealed && onRevealed();
    }, dur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dice, reduced]);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  return (
    <div className="pt-dice-stage" style={{ ...PT_DICE_VARS, padding: "18px 8px", gap: 10 }}>
      {dice.map((d, i) => {
        const foiSortudo = sortudoAplicado && sortudoAplicado.indice === i;
        return (
          <div key={i} style={{ textAlign: "center" }}>
            <Die value={d} indice={i} rolling={rolling} reduced={reduced} limiar={limiar} revealed={!rolling} />
            {foiSortudo && !rolling && (
              <div style={{ fontSize: 7.5, color: "#E0A800", fontWeight: 700, marginTop: 2 }} title="Sortudo: dado original re-rolado">
                ★ {sortudoAplicado.original}→{d}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// `reduced` (prefers-reduced-motion) é passado pelo chamador — ele mesmo
// decide via usePrefersReducedMotion(), aqui só repassa pro AnimatedDiceRow.
// 02/12 (Pedro): na Mesa, a mini ficha do token ganha ao lado um quadro de
// ataque igual ao modo Ataque da ficha (Atributo + Proficiência + extras +
// características, contra um alvo sintético). Mesmo motor (resolveAtaque),
// com os graus efetivos. `onPublicar(r, rotulo)` manda o resultado pro chat.
export function PainelAtaqueRapido({ character, onPublicar }) {
  const efetivo = useMemo(() => comGrausEfetivos(character).character, [character]);
  const [atributo, setAtributo] = useState("destreza");
  const [prof, setProf] = useState("combateCorpoACorpo");
  const [extras, setExtras] = useState(0);
  const [caracs, setCaracs] = useState([]);
  const [vigor, setVigor] = useState(1);
  const [dadosDefesa, setDadosDefesa] = useState(2);
  const [tipoDefesa, setTipoDefesa] = useState("outra");
  const [caracsAlvo, setCaracsAlvo] = useState([]);
  const [resultado, setResultado] = useState(null);
  const alternar = (setter, id) => setter((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const campo = { ...inputStyle, width: "100%", boxSizing: "border-box", padding: "5px 8px", fontSize: 12.5 };
  const rotuloCampo = { display: "block", fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 2 };
  function rolar() {
    const totalDiceAtaque = diceAtaqueFisico(efetivo, atributo, prof, 0) + (extras || 0);
    const r = resolveAtaque({
      attacker: efetivo, defender: { atributosGerais: { vigor }, descritores: caracsAlvo },
      totalDiceAtaque, descritoresAtaque: descritoresEfetivosDoAtaque(efetivo, { descritores: caracs }),
      feridas: 1, superficial: false,
      totalDiceDefesaManual: dadosDefesa,
      defesaAtributo: tipoDefesa === "esquiva" ? "destreza" : tipoDefesa === "bloqueio" ? "forca" : undefined,
    });
    setResultado(r);
    const conta = `${ATRIBUTOS_GERAIS_LIST.find((a) => a.key === atributo)?.label} + ${PROFICIENCIAS_LIST.find((p) => p.key === prof)?.label}${extras ? ` + ${extras}d10` : ""}`;
    const nomesCaracs = caracs.map((id) => `[${DESCRITOR_INFO[id]?.label || id}]`).join(" ");
    const rotulo = `Ataque (${conta})${nomesCaracs ? ` ${nomesCaracs}` : ""}: ${r.sucessosLiquidos} líquido(s) contra ${r.rolagemDefesa?.successes ?? 0} da defesa — ${textoFerimentos(r)}`;
    onPublicar?.(r, rotulo);
  }
  return (
    <div data-painel-ataque-mesa style={{ fontSize: 12.5 }}>
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: PURPLE, fontWeight: 700, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><Swords size={15} /> Ataque</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <label><span style={rotuloCampo}>Atributo</span>
          <select aria-label="Atributo do ataque" value={atributo} onChange={(e) => setAtributo(e.target.value)} style={campo}>
            {ATRIBUTOS_GERAIS_LIST.map((a) => <option key={a.key} value={a.key}>{a.label} ({efetivo.atributosGerais?.[a.key] ?? 1})</option>)}
          </select>
        </label>
        <label><span style={rotuloCampo}>Proficiência</span>
          <select aria-label="Proficiência do ataque" value={prof} onChange={(e) => setProf(e.target.value)} style={campo}>
            {PROFICIENCIAS_LIST.map((p) => <option key={p.key} value={p.key}>{p.label} ({efetivo.proficiencias?.[p.key] ?? 1})</option>)}
          </select>
        </label>
      </div>
      <label style={{ display: "block", marginTop: 6 }}><span style={rotuloCampo}>Dados extras (+d10)</span>
        <input aria-label="Dados extras do ataque" type="number" min={0} value={extras} onChange={(e) => setExtras(Math.max(0, Number(e.target.value) || 0))} style={campo} />
      </label>
      <div style={{ ...rotuloCampo, marginTop: 8, textTransform: "uppercase" }}>Característica do ataque</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
        {CARACTERISTICAS_ATAQUE.map((id) => (
          <label key={id} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11.5 }}>
            <input type="checkbox" checked={caracs.includes(id)} onChange={() => alternar(setCaracs, id)} /> <Descritor token={id} />
          </label>
        ))}
      </div>
      <div style={{ fontSize: 10.5, color: PURPLE, margin: "10px 0 4px", fontWeight: 600 }}>Alvo</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <label><span style={rotuloCampo}>Vigor (grau)</span>
          <select aria-label="Vigor do alvo" value={vigor} onChange={(e) => setVigor(Number(e.target.value))} style={campo}>
            {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label><span style={rotuloCampo}>Dados da defesa</span>
          <input aria-label="Dados da defesa do alvo" type="number" min={0} value={dadosDefesa} onChange={(e) => setDadosDefesa(Math.max(0, Number(e.target.value) || 0))} style={campo} />
        </label>
      </div>
      <label style={{ display: "block", marginTop: 6 }}><span style={rotuloCampo}>Tipo de defesa</span>
        <select aria-label="Tipo de defesa do alvo" value={tipoDefesa} onChange={(e) => setTipoDefesa(e.target.value)} style={campo}>
          <option value="esquiva">Esquiva (Preciso tira dados)</option>
          <option value="bloqueio">Bloqueio (Esmagador tira dados)</option>
          <option value="outra">Outra (sem Preciso nem Esmagador)</option>
        </select>
      </label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px", marginTop: 6 }}>
        {CARACTERISTICAS_ALVO.map((id) => (
          <label key={id} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11.5 }}>
            <input type="checkbox" checked={caracsAlvo.includes(id)} onChange={() => alternar(setCaracsAlvo, id)} /> <Descritor token={id} />
          </label>
        ))}
      </div>
      <Btn variant="primary" onClick={rolar} style={{ width: "100%", justifyContent: "center", marginTop: 10, padding: "8px 12px", fontSize: 13 }}>
        <Swords size={14} /> Rolar ataque
      </Btn>
      <div style={{ fontSize: 10.5, color: MUTED, marginTop: 4 }}>O resultado também vai pro chat da mesa.</div>
      {resultado && <div style={{ marginTop: 10 }}><AttackResultPanel result={resultado} reduced /></div>}
    </div>
  );
}

function AttackResultPanel({ result, emptyMessage = "Escolha um ataque à esquerda pra ver o resultado aqui.", reduced }) {
  const [ataqueRevelado, setAtaqueRevelado] = useState(!!reduced);
  const [defesaRevelado, setDefesaRevelado] = useState(!!reduced);
  const prevResultRef = useRef(null);

  // Cada rolagem nova (resolveAtaque devolve um objeto novo) esconde o
  // resumo de novo até as duas fileiras (Ataque e Defesa) revelarem.
  useEffect(() => {
    if (prevResultRef.current === result) return;
    prevResultRef.current = result;
    setAtaqueRevelado(!!reduced);
    setDefesaRevelado(!!reduced);
  }, [result, reduced]);

  if (!result) {
    return (
      <div style={{ textAlign: "center", color: MUTED, fontSize: 12.5, padding: "20px 0" }}>
        {emptyMessage}
      </div>
    );
  }
  const { rolagemAtaque, rolagemDefesa, sucessosLiquidos, tipoFerimento, feridas, limiar, letal, queimadura, envenenamento, sangramento, carga, drenante } = result;
  const tudoRevelado = ataqueRevelado && defesaRevelado;
  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 4 }}>
          ATAQUE ({rolagemAtaque.dice.length}d10, sucesso {limiar + 1}+{limiar === LIMIAR_BLINDADO ? " — Blindado" : ""})
        </div>
        <AnimatedDiceRow dice={rolagemAtaque.dice} limiar={limiar} sortudoAplicado={rolagemAtaque.sortudoAplicado} reduced={reduced} onRevealed={() => setAtaqueRevelado(true)} />
        {tudoRevelado && (
          <div style={{ fontSize: 11.5, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", marginTop: 4 }}>
            {rolagemAtaque.successes} sucesso{rolagemAtaque.successes === 1 ? "" : "s"}{rolagemAtaque.criticos > 0 ? ` · ${rolagemAtaque.criticos} crítico${rolagemAtaque.criticos > 1 ? "s" : ""}` : ""}{letal ? " · Letal" : ""}
          </div>
        )}
      </div>

      <div style={{ textAlign: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 4 }}>
          DEFESA ({rolagemDefesa.totalDice}d10, {PROFICIENCIAS_LIST.find((p) => p.key === rolagemDefesa.profKey)?.label || "outra defesa"})
        </div>
        <AnimatedDiceRow dice={rolagemDefesa.dice} limiar={LIMIAR_SUCESSO} sortudoAplicado={rolagemDefesa.sortudoAplicado} reduced={reduced} onRevealed={() => setDefesaRevelado(true)} />
        {tudoRevelado && (
          <div style={{ fontSize: 11.5, color: MP_COLOR, fontFamily: "'IBM Plex Mono', monospace", marginTop: 4 }}>
            {rolagemDefesa.successes} sucesso{rolagemDefesa.successes === 1 ? "" : "s"}
          </div>
        )}
      </div>

      {tudoRevelado && (
        <div style={{ textAlign: "center", borderTop: `1px solid ${LINE}`, paddingTop: 10 }}>
          <div style={{ fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 4 }}>
            Sucessos líquidos: {rolagemAtaque.successes} − {rolagemDefesa.successes} = {sucessosLiquidos}
          </div>
          <span style={{
            fontFamily: "'Cinzel', serif", fontSize: 16,
            color: tipoFerimento === "agravante" ? EMBER : tipoFerimento === "superficial" ? BRASS_BRIGHT : MUTED,
          }}>
            {tipoFerimento
              ? textoFerimentos(result)
              : "Sem ferimento"}
          </span>
          {/* Queimadura (Pedro, 19/10): rolagem separada, nunca soma com os
              sucessos líquidos do ataque principal — ver engine.js:
              resolveQueimadura. Só aparece quando o ataque tem o descritor
              (ataque/magia OU Encantamento Flamejante do atacante). */}
          {queimadura && (
            <div style={{ marginTop: 6, fontSize: 11, color: EMBER, fontFamily: "'IBM Plex Mono', monospace" }}>
              Queimadura: {queimadura.dados}d10, {queimadura.sucessos} sucesso{queimadura.sucessos === 1 ? "" : "s"}, {queimadura.tipoFerimento
                ? `ferimento ${queimadura.tipoFerimento === "agravante" ? "AGRAVANTE" : "superficial"} ×${queimadura.feridas}`
                : "sem ferimento"}
            </div>
          )}
          {/* Envenenamento/Carga/Drenante (21/10, docs/ATUALIZACAO_21-10.md
              seção 5) — mesmo espírito da linha de Queimadura: rolagem/efeito
              à parte, só aparece quando o descritor dispara. */}
          {envenenamento && (
            <div style={{ marginTop: 6, fontSize: 11, color: "#4A9A2E", fontFamily: "'IBM Plex Mono', monospace" }}>
              Envenenamento: {envenenamento.dados}d10, {envenenamento.sucessos} sucesso{envenenamento.sucessos === 1 ? "" : "s"}, {envenenamento.aplicouFerimento
                ? `1 ferimento superficial (limite de veneno: ${envenenamento.feridasDepois}/${envenenamento.limiteDepois})`
                : (envenenamento.sucessos >= 1 ? `já no limite de veneno (${envenenamento.feridasDepois}/${envenenamento.limiteDepois}) — nada acontece` : "sem ferimento")}
            </div>
          )}
          {sangramento && (
            <div style={{ marginTop: 6, fontSize: 11, color: "#A0302A", fontFamily: "'IBM Plex Mono', monospace" }}>
              Sangramento: {sangramento.dados}d10, {sangramento.sucessos} sucesso{sangramento.sucessos === 1 ? "" : "s"}, {sangramento.aplicouFerimento
                ? `1 ferimento superficial (limite de sangramento: ${sangramento.feridasDepois}/${sangramento.limiteDepois})`
                : (sangramento.sucessos >= 1 ? `já no limite de sangramento (${sangramento.feridasDepois}/${sangramento.limiteDepois}) — nada acontece` : "sem ferimento")}
            </div>
          )}
          {carga && (
            <div style={{ marginTop: 6, fontSize: 11, color: "#5C86B0", fontFamily: "'IBM Plex Mono', monospace" }}>
              {carga.descarregou
                ? `Carga: descarregou! ${carga.descarga.dados}d10, ${carga.descarga.sucessos} sucesso${carga.descarga.sucessos === 1 ? "" : "s"}, ${carga.descarga.tipoFerimento ? `ferimento ${carga.descarga.tipoFerimento === "agravante" ? "AGRAVANTE" : "superficial"} ×${carga.descarga.feridas}` : "sem ferimento"}`
                : `Carga: ${carga.cargasAntes} → ${carga.cargasDepois} (precisa de ${carga.grauAtaque} pra descarregar)`}
            </div>
          )}
          {drenante && (
            <div style={{ marginTop: 6, fontSize: 11, color: PURPLE, fontFamily: "'IBM Plex Mono', monospace" }}>
              Drenante: alvo perde 1 mana disponível, atacante recupera 1 mana gasta (nunca quebrada)
            </div>
          )}
        </div>
      )}
    </>
  );
}

// Rolagem de Confronto 1v1 (docs/MUDANCAS_RACAS_E_MAGIA.md, 14/10): ataca com
// um dos ataques físicos de `a`, `b` defende sempre com a proficiência
// Defesa + Destreza (esquivar) ou Força (bloquear), escolhido abaixo (21/10,
// docs/ATUALIZACAO_21-10.md — substitui Resistência Física; Resistência
// Mágica não existe mais separada). Substitui o antigo modelo Acerto/
// Confirmação em duas fases (e a
// re-rolagem de dado a dado via MP/SP, que dependia dele) — ver nota
// "simplificação" no relatório final da PR.
function DuelRoller({ a, b, onUpdateCharacter }) {
  const attacksA = a.attacks && a.attacks.length > 0
    ? a.attacks
    : [{ nome: "(ataque genérico)", tipo: "marcial", atributoKey: "destreza", profKey: "combateCorpoACorpo", ajusteDados: 0, feridas: 1, descritores: [] }];
  // 24/10: a defesa usa Esquiva (com Destreza) ou Bloqueio (com Força).
  const [attackIdx, setAttackIdx] = useState(0);
  const [result, setResult] = useState(null);
  // 21/10 (docs/ATUALIZACAO_21-10.md item 1): Defesa = Destreza (esquivar) ou
  // Força (bloquear) + proficiência Defesa — só esses dois atributos valem
  // como base agora (um terceiro tipo, tipo "Resistir com Vigor sem
  // penalidade", está em aberto no documento, seção 7 item 3 — não
  // implementado).
  const [defesaAtributo, setDefesaAtributo] = useState("destreza");
  const attack = attacksA[attackIdx] || attacksA[0];
  const vigorGrauB = grauNumero(getAttrGrade(b, "vigor"));
  const reducedMotion = usePrefersReducedMotion();

  function chooseAndRoll(i) {
    setAttackIdx(i);
    const atk = attacksA[i];
    const descritoresAtaque = descritoresEfetivosDoAtaque(a, atk);
    const totalDiceAtaque = diceAtaqueFisico(a, atk.atributoKey || "destreza", atk.profKey, atk.ajusteDados || 0);
    const r = resolveAtaque({
      attacker: a, defender: b, totalDiceAtaque, descritoresAtaque,
      defesaAtributo, feridas: atk.feridas || 1, superficial: !!atk.superficial,
    });
    setResult(r);
  }

  return (
    <div style={{ marginTop: 24 }}>
      <SectionTitle icon={Dices}>Rolagem de Confronto — Ataque × Defesa</SectionTitle>
      <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 14px" }}>
        {a.name} ataca, {b.name} defende. Ataque: dados = Destreza + Proficiência de Combate (físico), sucesso 6+ (7+ se {b.name} tiver Blindado ou o ataque for Pesado, exceto ataque Perfurante). Defesa de {b.name}: Destreza + Esquiva (esquivar) ou Força + Bloqueio (bloquear), mesmo limiar — Preciso N penaliza quem esquiva, Esmagador N penaliza quem bloqueia — cada sucesso da defesa cancela 1 do ataque (mínimo 0). Sucessos líquidos ≥ Vigor de {b.name} (grau cheio {vigorGrauB}; Letal reduz em 1, Resistente soma 1 — se anulam) = ferimento agravante; senão, superficial.
      </p>

      <div style={{ maxWidth: 260, marginBottom: 14 }}>
        <Field label={`Defesa de ${b.name}`}>
          <select style={inputStyle} value={defesaAtributo} onChange={(e) => { setDefesaAtributo(e.target.value); setResult(null); }}>
            <option value="destreza">Esquivar — Destreza ({getAttrGrade(b, "destreza") ?? 1}) + Esquiva ({b.proficiencias?.esquiva ?? b.proficiencias?.defesaProf ?? 1})</option>
            <option value="forca">Bloquear — Força ({getAttrGrade(b, "forca") ?? 1}) + Bloqueio ({b.proficiencias?.bloqueio ?? b.proficiencias?.defesaProf ?? 1})</option>
          </select>
        </Field>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 20 }}>
        <div>
          <div style={{ fontSize: 11, color: MUTED, marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace" }}>
            Clique num ataque de {a.name} pra rolar:
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {attacksA.map((atk, i) => (
              <AttackCard key={i} atk={atk} character={a} selected={i === attackIdx && !!result} onClick={() => chooseAndRoll(i)} />
            ))}
          </div>
        </div>

        <div style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 16, alignSelf: "start" }}>
          <AttackResultPanel result={result} reduced={reducedMotion} />
        </div>
      </div>
    </div>
  );
}


/* ---------------------------------------------------------------
   COMPARATIVO — Confronto Direto (1v1)
----------------------------------------------------------------*/
const EDITABLE_OPPONENT_ID = "__editavel__";

const EDITABLE_ATTR_DEFAULTS = {};

function makeEditableOpponent(stats) {
  return {
    id: EDITABLE_OPPONENT_ID,
    name: "Editável",
    epithet: "Oponente customizado",
    faction: "—",
    singularity: { name: "—", level: "E", description: "Oponente genérico para testar Ataque/Defesa sem precisar de uma ficha completa." },
    attributes: { ...EDITABLE_ATTR_DEFAULTS, ...stats.attributes },
    atributosGerais: { ...ATRIBUTOS_GERAIS_DEFAULT, ...stats.atributosGerais },
    proficiencias: { ...PROFICIENCIAS_DEFAULT, ...stats.proficiencias },
    statBase: { ...STAT_BASE_DEFAULTS },
    statTemp: { acerto: 0, defesa: 0, resistArmadura: 0, geral: 0 },
    statLinks: JSON.parse(JSON.stringify(DEFAULT_STAT_LINKS)),
    itens: { usaveis: [], principais: [], armadura: [] },
    attacks: [],
    abilities: [],
    procs: stats.procs || [],
    // Blindado (docs/MUDANCAS_RACAS_E_MAGIA.md, 14/10: unificado, vale contra
    // físico e mágico) e Resiste a Magia são descritores de PERSONAGEM —
    // Resistência Armadura/Natural não têm mais função mecânica no
    // resolveAtaque novo, então saíram deste oponente sintético.
    descritores: [...(stats.blindado ? ["blindado"] : []), ...(stats.resisteAMagia ? ["resiste_a_magia"] : [])],
  };
}

// Monta o defensor sintético do modo Ataque/Magia do painel "Teste" da ficha
// (mesma peça que o Confronto usa pro oponente Editável — ver
// makeEditableOpponent) e resolve o ataque contra ele via resolveAtaque
// (docs/MUDANCAS_RACAS_E_MAGIA.md, 14/10). Extraído como função pura
// (exportada só pra teste) pra poder verificar, sem precisar de interação de
// UI, que os valores escolhidos viram exatamente o defensor que o motor
// recebe.
export function resolveFichaAtaque({
  character, attack,
  targetVigorGrau = 1, targetDefesaAtributo = "vigor", targetDefesaAtributoGrau = 1,
  targetDefesaProfGrau = 1,
  targetBlindado = false, targetResisteAMagia = false,
}) {
  const defender = {
    atributosGerais: { vigor: targetVigorGrau, [targetDefesaAtributo]: targetDefesaAtributo === "vigor" ? targetVigorGrau : targetDefesaAtributoGrau },
    // 24/10: o grau informado vale pra proficiência de defesa do atributo
    // escolhido (Esquiva ou Bloqueio — engine.js:profDeDefesa).
    proficiencias: { esquiva: targetDefesaProfGrau, bloqueio: targetDefesaProfGrau },
    descritores: [...(targetBlindado ? ["blindado"] : []), ...(targetResisteAMagia ? ["resiste_a_magia"] : [])],
  };
  const descritoresAtaque = descritoresEfetivosDoAtaque(character, attack);
  const totalDiceAtaque = diceAtaqueFisico(character, attack.atributoKey || "destreza", attack.profKey, attack.ajusteDados || 0);
  return resolveAtaque({
    attacker: character, defender, totalDiceAtaque, descritoresAtaque,
    defesaAtributo: targetDefesaAtributo, feridas: attack.feridas || 1, superficial: !!attack.superficial,
  });
}

export function CompareView({ characters, onUpdateCharacter, gm, askConfirm, encontro, setEncontro }) {
  // Sub-aba "Encontro" (painel de combate em grupo) é GM-only — se o modo
  // virar Jogador enquanto ela estiver aberta, cai de volta pro Duelo (a
  // sub-aba nunca fica selecionada sem o botão que leva a ela existir).
  const [subTab, setSubTab] = useState("duelo");
  useEffect(() => { if (!gm && subTab === "encontro") setSubTab("duelo"); }, [gm, subTab]);

  const [aId, setAId] = useState(characters[0]?.id || "");
  const [bId, setBId] = useState(EDITABLE_OPPONENT_ID);
  const [editableStats, setEditableStats] = useState({
    blindado: false, resisteAMagia: false,
    attributes: { ...EDITABLE_ATTR_DEFAULTS },
    atributosGerais: { ...ATRIBUTOS_GERAIS_DEFAULT },
    proficiencias: { ...PROFICIENCIAS_DEFAULT },
    procs: [],
  });
  // Atributo Geral que o defensor usa como base da defesa (docs/SISTEMA_MAGIA.md
  // — escolha do jogador; afeta inclusive Saturante, que reduz 2 dados só
  // quando a defesa usar Destreza).
  const [defesaAtributoDuelo, setDefesaAtributoDuelo] = useState("vigor");


  const selectOptions = [{ id: EDITABLE_OPPONENT_ID, name: "Editável (oponente customizado)" }, ...characters];
  const editableOpponent = makeEditableOpponent(editableStats);
  // Grau efetivo (base + bônus de raça) pros dois lados — mesma regra da ficha
  // (CharacterSheet), pro Confronto comparar/rolar com os números de verdade.
  const { character: a, bonusAplicado: bonusA } = comGrausEfetivos(aId === EDITABLE_OPPONENT_ID ? editableOpponent : characters.find((c) => c.id === aId));
  const { character: b, bonusAplicado: bonusB } = comGrausEfetivos(bId === EDITABLE_OPPONENT_ID ? editableOpponent : characters.find((c) => c.id === bId));

  function updateEditableAttr(key, grade) {
    setEditableStats((prev) => ({ ...prev, attributes: { ...prev.attributes, [key]: grade } }));
  }
  function updateEditableAtributoGeral(key, grade) {
    setEditableStats((prev) => ({ ...prev, atributosGerais: { ...prev.atributosGerais, [key]: grade } }));
  }
  function updateEditableProficiencia(key, grade) {
    setEditableStats((prev) => ({ ...prev, proficiencias: { ...prev.proficiencias, [key]: grade } }));
  }
  function toggleEditableProc(procId) {
    setEditableStats((prev) => {
      const cur = prev.procs || [];
      const next = cur.includes(procId) ? cur.filter((id) => id !== procId) : [...cur, procId].slice(0, MAX_PROCS);
      return { ...prev, procs: next };
    });
  }

  return (
    <div>
      <SectionTitle icon={Swords}>Confronto</SectionTitle>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <Btn variant={subTab === "duelo" ? "primary" : "ghost"} onClick={() => setSubTab("duelo")}>
          <Swords size={13} /> Duelo
        </Btn>
        {gm && (
          <Btn variant={subTab === "encontro" ? "primary" : "ghost"} onClick={() => setSubTab("encontro")}>
            <Users size={13} /> Encontro
          </Btn>
        )}
      </div>

      {subTab === "encontro" && gm && (
        <EncontroPainel characters={characters} onUpdateCharacter={onUpdateCharacter} askConfirm={askConfirm} encontro={encontro} setEncontro={setEncontro} />
      )}

      {subTab === "duelo" && (
      <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 16, marginBottom: 8, alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 4, fontFamily: "'IBM Plex Mono', monospace" }}>ATACANTE</div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {a && <Retrato character={a} size={44} borderRadius={8} iconSize={22} style={{ border: `1px solid ${LINE}` }} />}
            <select style={inputStyle} value={aId} onChange={(e) => setAId(e.target.value)}>
              {selectOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <Btn variant="ghost" onClick={() => { setAId(bId); setBId(aId); }} style={{ marginTop: 16 }} title="Trocar lados">⇄</Btn>
        <div>
          <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 4, fontFamily: "'IBM Plex Mono', monospace" }}>DEFENSOR</div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {b && <Retrato character={b} size={44} borderRadius={8} iconSize={22} style={{ border: `1px solid ${LINE}` }} />}
            <select style={inputStyle} value={bId} onChange={(e) => setBId(e.target.value)}>
              {selectOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {(aId === EDITABLE_OPPONENT_ID || bId === EDITABLE_OPPONENT_ID) && (
        <div style={{ background: `${BRASS}18`, border: `1px solid ${BRASS}`, borderRadius: 8, padding: 12, marginBottom: 16 }}>
          <div style={{ fontSize: 10.5, color: BRASS_BRIGHT, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>
            Valores do oponente Editável
          </div>
          <div style={{ fontSize: 10, color: MUTED, margin: "0 0 8px", fontStyle: "italic" }}>
            Vigor, Destreza, Força e Defesa já são editáveis abaixo, nos Atributos Gerais e Proficiências de Combate — a defesa contra qualquer ataque (físico ou mágico) é sempre a rolagem ativa de Defesa + Destreza (esquivar) ou Força (bloquear) (21/10, docs/ATUALIZACAO_21-10.md — substitui Resistência Física).
          </div>
          <div style={{ display: "flex", gap: 14 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: PARCHMENT }}>
              <input type="checkbox" checked={editableStats.blindado} onChange={(e) => setEditableStats((prev) => ({ ...prev, blindado: e.target.checked }))} /> Blindado (vale contra físico e mágico)
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: PARCHMENT }}>
              <input type="checkbox" checked={editableStats.resisteAMagia} onChange={(e) => setEditableStats((prev) => ({ ...prev, resisteAMagia: e.target.checked }))} /> Resiste a Magia
            </label>
          </div>

          <div style={{ fontSize: 10.5, color: BRASS_BRIGHT, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 8px", textTransform: "uppercase" }}>
            Atributos Gerais (Força/Destreza agora moram aqui)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 12 }}>
            {ATRIBUTOS_GERAIS_LIST.map((attr) => (
              <Field key={attr.key} label={attr.label}>
                <select style={inputStyle} value={editableStats.atributosGerais[attr.key]} onChange={(e) => updateEditableAtributoGeral(attr.key, Number(e.target.value))}>
                  {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
            ))}
          </div>

          <div style={{ fontSize: 10.5, color: BRASS_BRIGHT, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 8px", textTransform: "uppercase" }}>
            Proficiências de Combate
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 12 }}>
            {PROFICIENCIAS_LIST.filter((p) => p.categoria === "combate").map((p) => (
              <Field key={p.key} label={p.label}>
                <select style={inputStyle} value={editableStats.proficiencias[p.key]} onChange={(e) => updateEditableProficiencia(p.key, Number(e.target.value))}>
                  {GRADE_ORDER.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
            ))}
          </div>

        </div>
      )}

      {a && b && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 16 }}>
            {[a, b].map((ch, side) => (
              <div key={ch.id} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 16, order: side === 0 ? 0 : 2 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <Retrato character={ch} size={40} borderRadius={8} iconSize={22} style={{ border: `1px solid ${LINE}` }} />
                  <div>
                    <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, color: PARCHMENT }}>{ch.name}</div>
                    <div style={{ fontSize: 11, color: BRASS, fontStyle: "italic" }}>{ch.epithet}</div>
                  </div>
                </div>
                <div style={{ fontSize: 11.5, color: tierColor(ch.singularity.level), marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace" }}>
                  Singularidade: {ch.singularity.name} ({ch.singularity.level})
                </div>
                {ATRIBUTOS_GERAIS_LIST.filter((attr) => attr.categoria === "fisica").map((attr) => {
                  const outro = (side === 0 ? b : a);
                  const bonus = (side === 0 ? bonusA : bonusB);
                  const otherVal = grauNumero(outro.atributosGerais?.[attr.key]);
                  const thisVal = grauNumero(ch.atributosGerais?.[attr.key]);
                  return <AttrBar key={attr.key} label={attr.label} grade={ch.atributosGerais?.[attr.key] ?? 1} highlight={thisVal > otherVal} bonus={bonus.atributos[attr.key] || 0} />;
                })}
                {PROFICIENCIAS_LIST.filter((p) => p.categoria === "combate").map((p) => {
                  const outro = (side === 0 ? b : a);
                  const bonus = (side === 0 ? bonusA : bonusB);
                  const otherVal = grauNumero(outro.proficiencias?.[p.key]);
                  const thisVal = grauNumero(ch.proficiencias?.[p.key]);
                  return <AttrBar key={p.key} label={p.label} grade={ch.proficiencias?.[p.key] ?? 1} highlight={thisVal > otherVal} bonus={bonus.proficiencias[p.key] || 0} />;
                })}
                <div style={{ marginTop: 10 }}>
                  <StatBlock character={ch} />
                </div>
                <div style={{ marginTop: 10, fontSize: 11, color: MUTED }}>
                  {(ch.abilities || []).slice(0, 4).map((ab, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                      <span>{ab.name}</span><span style={{ color: GRADE_COLOR[ab.grade] || BRASS }}>{ab.grade}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", order: 1 }}>
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: 22, color: EMBER }}>VS</span>
            </div>
          </div>

          <DuelRoller key={`${a.id}-${b.id}`} a={a} b={b} onUpdateCharacter={onUpdateCharacter} />
        </>
      )}
      </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   ENCONTRO — painel de combate em grupo (sub-aba do Confronto, GM-only).
   Dados puros em encontro.js; aqui só desenho/wiring com `characters`
   (HP/MP/SP/Defesa/RN de combatentes-personagem são SEMPRE lidos/gravados
   por onUpdateCharacter, nunca duplicados — ver criarCombatentePersonagem).
----------------------------------------------------------------*/
const ALIADOS_COR = "#2F8577"; // verde-água, só deste painel — distinto do SP_COLOR (verde oliva) e do MP_COLOR (azul)

function iniciaisDoNomeEncontro(nome) {
  const partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function nomeDoCombatente(combatente, characters) {
  if (!combatente) return "?";
  if (combatente.tipo === "avulso") return combatente.nome;
  return (characters || []).find((c) => c.id === combatente.personagemId)?.name || "(ficha apagada)";
}

function personagemDoCombatente(combatente, characters) {
  return combatente?.tipo === "personagem" ? (characters || []).find((c) => c.id === combatente.personagemId) || null : null;
}

function recursoDoCombatente(combatente, characters, chave) {
  if (combatente.tipo === "avulso") return combatente[chave] || { current: 0, max: 0 };
  const p = personagemDoCombatente(combatente, characters);
  if (!p) return { current: 0, max: 0 };
  const max = chave === "hp" ? computeMaxHP(p) : chave === "mp" ? computeMaxMana(p) : computeMaxSP(p);
  const current = Math.max(0, Math.min(p[chave]?.current ?? max, max));
  return { current, max };
}

// 21/10 (docs/ATUALIZACAO_21-10.md item 1): a antiga estatística "Defesa"
// (computeStat(p,"defesa"), fórmula "8+bônus") foi removida de vez — pra
// combatente do tipo "personagem", mostra o grau de verdade da proficiência
// Defesa (defesaProf), que agora é a Defesa mecânica real (ver
// resolveRolagemDefesa). Pra "avulso" continua sendo o número livre que o
// GM digita na criação (campo "Defesa" do formulário, só referência — o
// painel Encontro não rola ataque nenhum, é tracker de HP/MP/SP/estados).
// 24/10: a Defesa virou Esquiva + Bloqueio — mostra os dois graus.
function defesaDoCombatente(combatente, characters) {
  if (combatente.tipo === "avulso") return combatente.defesa;
  const p = personagemDoCombatente(combatente, characters);
  if (!p) return null;
  const esq = p.proficiencias?.esquiva ?? p.proficiencias?.defesaProf;
  const blo = p.proficiencias?.bloqueio ?? p.proficiencias?.defesaProf;
  return esq || blo ? `Esq ${esq || "—"} / Blo ${blo || "—"}` : null;
}

function armaduraDoCombatente(combatente, characters) {
  if (combatente.tipo === "avulso") return null;
  const p = personagemDoCombatente(combatente, characters);
  return p ? computeStat(p, "resistArmadura") : null;
}

const ACOES_TURNO = [
  { key: "movimento", label: "Movimento" },
  { key: "acao", label: "Ação" },
  { key: "bAcao", label: "B.Ação" },
  { key: "reacao", label: "Reação" },
];

function RecursoMini({ label, resource, color, icon, visual, verboEsvaziar, onToggle }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <span style={{ fontSize: 8.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", width: 20 }}>{label}</span>
      <ResourceDots
        label={label} resource={resource} color={color} icon={icon} visual={visual}
        rachavel={visual === "coracao"} verboEsvaziar={verboEsvaziar} onToggle={onToggle}
      />
    </div>
  );
}

function CombatenteCard({ combatente, characters, ehAVez, selecionado, onSelecionar, onAlternarAcao }) {
  const nome = nomeDoCombatente(combatente, characters);
  const personagem = personagemDoCombatente(combatente, characters);
  const cor = combatente.lado === "aliados" ? ALIADOS_COR : EMBER;
  const hp = recursoDoCombatente(combatente, characters, "hp");
  const mp = recursoDoCombatente(combatente, characters, "mp");
  const sp = recursoDoCombatente(combatente, characters, "sp");
  const defesa = defesaDoCombatente(combatente, characters);
  return (
    <div
      role="button" tabIndex={0} aria-pressed={selecionado}
      onClick={() => onSelecionar(combatente.id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelecionar(combatente.id); } }}
      style={{
        ...cardBox, cursor: "pointer", outline: "none", position: "relative",
        border: ehAVez ? `2px solid ${BRASS_BRIGHT}` : selecionado ? `1.5px solid ${BRASS}` : `1px solid ${LINE}`,
        boxShadow: ehAVez ? `0 0 10px ${BRASS_BRIGHT}66` : "none",
      }}
    >
      {ehAVez && (
        <span style={{
          position: "absolute", top: -9, left: 10, fontSize: 8.5, fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: 0.5, color: INK, background: BRASS_BRIGHT, padding: "1px 7px", borderRadius: 3, textTransform: "uppercase",
        }}>
          Turno
        </span>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {personagem ? (
          <Retrato character={personagem} size={34} borderRadius={7} iconColor={cor} style={{ border: `1.5px solid ${cor}` }} />
        ) : (
          <div style={{
            width: 34, height: 34, borderRadius: "50%", flexShrink: 0, background: `${cor}33`, border: `1.5px solid ${cor}`,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Cinzel', serif", fontSize: 12, color: cor,
          }}>
            {iniciaisDoNomeEncontro(nome)}
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: PARCHMENT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nome}</div>
          <div style={{ fontSize: 9.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>
            Def {defesa ?? "—"}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 8 }}>
        <RecursoMini label="HP" resource={hp} color={EMBER} icon={Droplet} visual="coracao" />
        <RecursoMini label="MP" resource={mp} color={MP_COLOR} icon={Sparkles} visual="liquido" />
        <RecursoMini label="SP" resource={sp} color={SP_COLOR} icon={Flame} visual="gas" verboEsvaziar="evaporar" />
      </div>

      {combatente.estados.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
          {combatente.estados.map((id) => {
            const info = ESTADOS_COMBATE.find((e) => e.id === id);
            return (
              <span key={id} style={{ fontSize: 8.5, fontFamily: "'IBM Plex Mono', monospace", color: "#fff", background: info?.cor || MUTED, borderRadius: 3, padding: "1px 6px" }}>
                {info?.label || id}
              </span>
            );
          })}
        </div>
      )}

      {ehAVez && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {ACOES_TURNO.map((a) => {
            const gasta = combatente.acoesGastas?.[a.key];
            return (
              <button
                key={a.key}
                onClick={(e) => { e.stopPropagation(); onAlternarAcao(combatente.id, a.key); }}
                style={{
                  fontSize: 9.5, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 7px", borderRadius: 10,
                  border: `1px solid ${gasta ? MUTED : BRASS}`, background: gasta ? "#00000020" : "transparent",
                  color: gasta ? MUTED : BRASS, textDecoration: gasta ? "line-through" : "none", cursor: "pointer",
                }}
              >
                {a.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function GavetaCombatente({ combatente, characters, onUpdateCharacter, encontro, setEncontro, askConfirm }) {
  const nome = nomeDoCombatente(combatente, characters);
  const defesa = defesaDoCombatente(combatente, characters);
  const armadura = armaduraDoCombatente(combatente, characters);

  function aplicarRecurso(chave, novoCurrent) {
    if (combatente.tipo === "avulso") {
      const atual = combatente[chave];
      setEncontro((prev) => atualizarCombatente(prev, combatente.id, { [chave]: { ...atual, current: Math.max(0, Math.min(novoCurrent, atual.max)) } }));
    } else {
      const p = personagemDoCombatente(combatente, characters);
      if (!p || !onUpdateCharacter) return;
      const max = chave === "hp" ? computeMaxHP(p) : chave === "mp" ? computeMaxMana(p) : computeMaxSP(p);
      onUpdateCharacter(p.id, { [chave]: { ...p[chave], current: Math.max(0, Math.min(novoCurrent, max)) } });
    }
  }
  function ajustar(chave, delta) {
    const r = recursoDoCombatente(combatente, characters, chave);
    aplicarRecurso(chave, r.current + delta);
    setEncontro((prev) => registrarAcao(prev, `${nome}: ${chave.toUpperCase()} ${delta > 0 ? "+" : ""}${delta}.`));
  }

  return (
    <div style={{ ...cardBox, marginBottom: 12 }}>
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT, marginBottom: 8 }}>{nome}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 6, marginBottom: 10, fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>
        <div>Defesa<br /><span style={{ color: BRASS_BRIGHT, fontSize: 14 }}>{defesa ?? "—"}</span></div>
        <div>Armadura<br /><span style={{ color: BRASS_BRIGHT, fontSize: 14 }}>{armadura ?? "—"}</span></div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        <Btn variant="ghost" onClick={() => ajustar("hp", -1)}><Droplet size={12} /> Dano −1 HP</Btn>
        <Btn variant="ghost" onClick={() => ajustar("hp", 1)}><Droplet size={12} /> Cura +1 HP</Btn>
        <Btn variant="ghost" onClick={() => ajustar("mp", -1)}><Sparkles size={12} /> Gastar MP</Btn>
        <Btn variant="ghost" onClick={() => ajustar("sp", -1)}><Flame size={12} /> Gastar SP</Btn>
      </div>

      <div style={{ fontSize: 10, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase", marginBottom: 5 }}>Estados</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
        {ESTADOS_COMBATE.map((estado) => {
          const ligado = combatente.estados.includes(estado.id);
          return (
            <button
              key={estado.id}
              onClick={() => setEncontro((prev) => atualizarCombatente(prev, combatente.id, alternarEstado(combatente, estado.id)))}
              style={{
                fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", padding: "3px 9px", borderRadius: 12, cursor: "pointer",
                border: `1px solid ${estado.cor}`, background: ligado ? estado.cor : "transparent", color: ligado ? "#fff" : estado.cor,
              }}
            >
              {estado.label}
            </button>
          );
        })}
      </div>

      <Field label="Nota do mestre">
        <textarea
          style={{ ...inputStyle, minHeight: 50, resize: "vertical" }} value={combatente.nota}
          onChange={(e) => setEncontro((prev) => atualizarCombatente(prev, combatente.id, { nota: e.target.value }))}
        />
      </Field>

      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <Btn variant="ghost" onClick={() => setEncontro((prev) => ({ ...prev, ordem: reordenar(prev.ordem, combatente.id, "cima") }))}>
          <ChevronUp size={13} /> Subir
        </Btn>
        <Btn variant="ghost" onClick={() => setEncontro((prev) => ({ ...prev, ordem: reordenar(prev.ordem, combatente.id, "baixo") }))}>
          <ChevronDown size={13} /> Descer
        </Btn>
        <Btn variant="danger" onClick={() => setEncontro((prev) => removerCombatente(prev, combatente.id))}>
          <Trash2 size={13} /> Remover
        </Btn>
      </div>
    </div>
  );
}

export function AdicionarCombatente({ characters, jaAdicionados, onAdicionar, onFechar }) {
  const [personagemId, setPersonagemId] = useState("");
  const [lado, setLado] = useState("aliados");
  const porGrupo = useMemo(() => {
    const mapa = new Map();
    for (const c of characters) {
      if (jaAdicionados.has(c.id)) continue;
      const g = grupoDoPersonagem(c);
      if (!mapa.has(g)) mapa.set(g, []);
      mapa.get(g).push(c);
    }
    return mapa;
  }, [characters, jaAdicionados]);
  return (
    <div style={{ ...cardBox, marginBottom: 12 }} onClick={(e) => e.stopPropagation()}>
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: PARCHMENT, marginBottom: 8 }}>Adicionar combatente</div>
      <Field label="Personagem">
        <select style={inputStyle} value={personagemId} onChange={(e) => setPersonagemId(e.target.value)}>
          <option value="">— escolha —</option>
          {[...porGrupo.entries()].map(([grupoId, membros]) => (
            <optgroup key={grupoId} label={GRUPOS.find((g) => g.id === grupoId)?.label || grupoId}>
              {membros.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          ))}
        </select>
      </Field>
      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        {LADOS.map((l) => (
          <label key={l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: PARCHMENT, textTransform: "capitalize" }}>
            <input type="radio" name="lado-personagem" checked={lado === l} onChange={() => setLado(l)} /> {l}
          </label>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <Btn variant="primary" disabled={!personagemId} onClick={() => { if (personagemId) onAdicionar(criarCombatentePersonagem(personagemId, lado)); }}>
          <UserPlus size={13} /> Adicionar
        </Btn>
        <Btn variant="ghost" onClick={onFechar}><X size={13} /> Cancelar</Btn>
      </div>
    </div>
  );
}

export function AdicionarAvulso({ onAdicionar, onFechar }) {
  const [nome, setNome] = useState("");
  const [lado, setLado] = useState("inimigos");
  const [defesa, setDefesa] = useState(8);
  const [hp, setHp] = useState(3);
  const [mp, setMp] = useState(0);
  const [sp, setSp] = useState(0);
  return (
    <div style={{ ...cardBox, marginBottom: 12 }} onClick={(e) => e.stopPropagation()}>
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: PARCHMENT, marginBottom: 8 }}>Adicionar inimigo avulso</div>
      <Field label="Nome"><input style={inputStyle} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Bandido" /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 10 }}>
        <Field label="Defesa"><input type="number" style={inputStyle} value={defesa} onChange={(e) => setDefesa(Number(e.target.value))} /></Field>
        <Field label="HP"><input type="number" style={inputStyle} value={hp} onChange={(e) => setHp(Number(e.target.value))} /></Field>
        <Field label="MP"><input type="number" style={inputStyle} value={mp} onChange={(e) => setMp(Number(e.target.value))} /></Field>
        <Field label="SP"><input type="number" style={inputStyle} value={sp} onChange={(e) => setSp(Number(e.target.value))} /></Field>
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        {LADOS.map((l) => (
          <label key={l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: PARCHMENT, textTransform: "capitalize" }}>
            <input type="radio" name="lado-avulso" checked={lado === l} onChange={() => setLado(l)} /> {l}
          </label>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <Btn variant="primary" onClick={() => onAdicionar(criarCombatenteAvulso({ nome, lado, defesa, hp, mp, sp }))}>
          <Skull size={13} /> Adicionar
        </Btn>
        <Btn variant="ghost" onClick={onFechar}><X size={13} /> Cancelar</Btn>
      </div>
    </div>
  );
}

export function EncontroPainel({ characters, onUpdateCharacter, askConfirm, encontro, setEncontro }) {
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [mostrarAddPersonagem, setMostrarAddPersonagem] = useState(false);
  const [mostrarAddAvulso, setMostrarAddAvulso] = useState(false);
  const [ultimaManutencao, setUltimaManutencao] = useState(null); // { combatenteId, resultados, sucessos }
  const reducedMotion = usePrefersReducedMotion();
  const timeoutsRef = useRef([]);
  useEffect(() => () => { timeoutsRef.current.forEach(clearTimeout); }, []);

  const combatentesOrdenados = encontro.ordem.map((id) => encontro.combatentes[id]).filter(Boolean);
  const combatenteAtual = combatentesOrdenados[encontro.turnoIdx] || null;
  const selecionado = selecionadoId ? encontro.combatentes[selecionadoId] : null;
  const jaAdicionados = useMemo(() => new Set(Object.values(encontro.combatentes).filter((c) => c.tipo === "personagem").map((c) => c.personagemId)), [encontro.combatentes]);

  function alternarAcao(id, acaoKey) {
    setEncontro((prev) => atualizarCombatente(prev, id, alternarAcaoGasta(prev.combatentes[id], acaoKey)));
  }

  function iniciarOuEncerrarTurno() {
    if (!combatenteAtual) return;
    const nome = nomeDoCombatente(combatenteAtual, characters);
    if (encontro.fase === "turno") {
      setEncontro((prev) => registrarAcao(proximoTurno(prev), `Rodada ${prev.rodada} — ${nome} encerrou o turno.`));
    } else {
      setEncontro((prev) => registrarAcao(proximoTurno(prev), `Rodada ${prev.rodada} — ${nome} inicia o turno.`));
    }
  }

  function rolarManutencao() {
    if (!combatenteAtual) return;
    const recurso = recursoDoCombatente(combatenteAtual, characters, "mp");
    const vazios = recurso.max - recurso.current;
    if (vazios <= 0) {
      setEncontro((prev) => registrarAcao(prev, `Manutenção: ${nomeDoCombatente(combatenteAtual, characters)} não tem MP vazio pra rolar.`));
      return;
    }
    const vals = Array.from({ length: vazios }, () => 1 + Math.floor(Math.random() * 10));
    const { resultados, sucessos } = registrarRolagemManutencao(vals, encontro.limiarManutencao);
    setUltimaManutencao({ combatenteId: combatenteAtual.id, resultados, sucessos });

    function aplicarMP(novoCurrent) {
      if (combatenteAtual.tipo === "avulso") {
        setEncontro((prev) => atualizarCombatente(prev, combatenteAtual.id, { mp: { ...prev.combatentes[combatenteAtual.id].mp, current: novoCurrent } }));
      } else if (onUpdateCharacter) {
        onUpdateCharacter(combatenteAtual.personagemId, { mp: { ...personagemDoCombatente(combatenteAtual, characters)?.mp, current: novoCurrent } });
      }
    }
    // Cada sucesso enche uma bolinha de MP por vez (0,35s entre elas, pra
    // a animação de líquido enchendo do ResourceDots tocar uma de cada
    // vez) — prefers-reduced-motion aplica tudo de uma vez.
    const passo = reducedMotion ? 0 : 350;
    for (let i = 0; i < sucessos; i++) {
      const alvo = recurso.current + i + 1;
      timeoutsRef.current.push(setTimeout(() => aplicarMP(alvo), i * passo));
    }
    const nome = nomeDoCombatente(combatenteAtual, characters);
    setEncontro((prev) => registrarAcao(prev, `Manutenção: ${nome} rolou ${vals.join(", ")} (sucesso >${prev.limiarManutencao}) — ${sucessos} MP recuperado${sucessos === 1 ? "" : "s"}.`));
  }

  function adicionar(combatente) {
    setEncontro((prev) => registrarAcao(adicionarCombatente(prev, combatente), `${nomeDoCombatente(combatente, characters)} entrou no encontro (${combatente.lado}).`));
    setMostrarAddPersonagem(false);
    setMostrarAddAvulso(false);
  }

  function encerrarEncontro() {
    askConfirm("Encerrar o encontro? Isso limpa a rodada, os combatentes e o registro. Essa ação não pode ser desfeita.", () => {
      setEncontro(criarEncontro());
      setSelecionadoId(null);
      setUltimaManutencao(null);
    });
  }

  return (
    <div>
      {/* Barra de rodada */}
      <div style={{
        borderRadius: 6, padding: "10px 14px", marginBottom: 14,
        background: `linear-gradient(100deg, ${PURPLE} 0%, ${PURPLE_LIGHT} 100%)`,
        display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12,
      }}>
        <span style={{ fontFamily: "'Cinzel', serif", fontSize: 15, color: PURPLE_TEXT, letterSpacing: 1 }}>
          RODADA {encontro.rodada}
        </span>
        <div style={{ display: "flex", gap: 6, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, textTransform: "uppercase" }}>
          <span style={{ color: encontro.fase === "manutencao" ? "#F0D98C" : "#F3E9D299", fontWeight: encontro.fase === "manutencao" ? 700 : 400 }}>Manutenção</span>
          <span style={{ color: "#F3E9D266" }}>·</span>
          <span style={{ color: encontro.fase === "turno" ? "#F0D98C" : "#F3E9D299", fontWeight: encontro.fase === "turno" ? 700 : 400 }}>Turno</span>
        </div>
        <span style={{ color: PURPLE_TEXT, fontSize: 12, fontStyle: "italic" }}>
          {combatenteAtual ? `Vez de ${nomeDoCombatente(combatenteAtual, characters)}` : "Nenhum combatente no encontro"}
        </span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          {encontro.fase === "manutencao" && combatenteAtual && (
            <Btn variant="default" onClick={rolarManutencao}><Dices size={13} /> Rolar MP vazios</Btn>
          )}
          <Btn variant="primary" disabled={!combatenteAtual} onClick={iniciarOuEncerrarTurno}>
            {encontro.fase === "manutencao" ? <><Play size={13} /> Iniciar turno</> : <><StopCircle size={13} /> Encerrar turno</>}
          </Btn>
        </div>
      </div>

      {ultimaManutencao && ultimaManutencao.combatenteId === combatenteAtual?.id && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          <span style={{ fontSize: 10, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>Manutenção:</span>
          {ultimaManutencao.resultados.map((r, i) => (
            <span
              key={i}
              style={{
                width: 22, height: 22, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700,
                background: r.sucesso ? "#2F6D4D" : "#00000020", color: r.sucesso ? "#fff" : MUTED,
                border: `1px solid ${r.sucesso ? "#2F6D4D" : LINE}`,
              }}
            >
              {r.valor}
            </span>
          ))}
          <span style={{ fontSize: 10.5, color: BRASS, fontFamily: "'IBM Plex Mono', monospace" }}>{ultimaManutencao.sucessos} MP recuperado{ultimaManutencao.sucessos === 1 ? "" : "s"}</span>
        </div>
      )}

      <Field label={`Limiar de sucesso da Manutenção (dado > N — padrão ${LIMIAR_SUCESSO}, não especificado em CORE_RULES pra essa rolagem)`}>
        <input
          type="number" style={{ ...inputStyle, maxWidth: 100 }} value={encontro.limiarManutencao}
          onChange={(e) => setEncontro((prev) => ({ ...prev, limiarManutencao: Number(e.target.value) }))}
        />
      </Field>

      <div className="pt-encontro-grid" style={{ marginTop: 14 }}>
        <div>
          <div className="pt-encontro-cartoes">
            {combatentesOrdenados.map((c, i) => (
              <CombatenteCard
                key={c.id} combatente={c} characters={characters}
                ehAVez={i === encontro.turnoIdx} selecionado={selecionadoId === c.id}
                onSelecionar={(id) => setSelecionadoId((prev) => (prev === id ? null : id))}
                onAlternarAcao={alternarAcao}
              />
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            <Btn variant="default" onClick={() => { setMostrarAddPersonagem((v) => !v); setMostrarAddAvulso(false); }}>
              <UserPlus size={13} /> Adicionar combatente
            </Btn>
            <Btn variant="default" onClick={() => { setMostrarAddAvulso((v) => !v); setMostrarAddPersonagem(false); }}>
              <Skull size={13} /> Adicionar inimigo avulso
            </Btn>
            <Btn variant="danger" onClick={encerrarEncontro}><Trash2 size={13} /> Encerrar encontro</Btn>
          </div>
          {mostrarAddPersonagem && (
            <div style={{ marginTop: 10 }}>
              <AdicionarCombatente characters={characters} jaAdicionados={jaAdicionados} onAdicionar={adicionar} onFechar={() => setMostrarAddPersonagem(false)} />
            </div>
          )}
          {mostrarAddAvulso && (
            <div style={{ marginTop: 10 }}>
              <AdicionarAvulso onAdicionar={adicionar} onFechar={() => setMostrarAddAvulso(false)} />
            </div>
          )}
        </div>

        <div className="pt-encontro-gaveta">
          {selecionado && (
            <GavetaCombatente
              combatente={selecionado} characters={characters} onUpdateCharacter={onUpdateCharacter}
              encontro={encontro} setEncontro={setEncontro} askConfirm={askConfirm}
            />
          )}
          <div style={cardBox}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, color: PARCHMENT, marginBottom: 8 }}>Registro</div>
            {encontro.registro.length === 0 && <p style={{ fontSize: 11.5, color: MUTED, margin: 0 }}>Nada ainda.</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {encontro.registro.map((item, i) => (
                <div key={item.id} style={{ fontSize: 11.5, color: i === 0 ? PARCHMENT : MUTED, fontWeight: i === 0 ? 600 : 400 }}>
                  {item.texto}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Conteúdo fixo por reino e por cidade (ver mundoDados.js). Reinos/cidades que
// não estão aqui continuam só com a descrição editável de sempre.
const REINO_INFO = { katalao: KATALAO_INFO };
// Exportado só pra teste de render — ver mapaMundo.test.js (confere que
// nenhuma cidade semente vira dossiê por engano, e que as confidencialidade
// do modo mestre/jogador não vaza).
export const CIDADE_INFO = { frontier: FRONTIER };
// Mapeia o botão do modal do mapa (CidadePaginaView) pra aba equivalente do
// dossiê completo (CidadeView) — "pessoas" (lightweight) ~ "personagens" (NPCs).
const ABA_MODAL_PARA_DOSSIE = { geral: "geral", distritos: "distritos", pessoas: "personagens" };
// `import.meta.env` só existe sob o Vite — o `?.` evita quebrar quando este
// arquivo é importado direto num teste (sem bundler), igual supabaseClient.js.

// Paleta das variáveis CSS usadas pelo SVG do mapa de distritos de Frontier.
const MAPA_CSS_VARS = {
  "--bg": "#F3E9D2", "--paper": "#FBF5E6", "--ink": INK, "--muted": MUTED, "--line": LINE,
  "--brass": BRASS, "--brass-soft": "#EBD9AE", "--red": EMBER, "--red-soft": "#F0D5CC",
  "--verd": "#2F6D61", "--verd-soft": "#D2E6E0", "--field": "#DDD3A3", "--mud": "#B9A58A", "--water": "#9FB6B0",
};

const NPC_GRUPO_COR = { pend: EMBER, gov: BRASS, mil: EMBER, barro: "#2F6D61", fora: MUTED, crime: INK };

function GmBadge() {
  return (
    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9.5, letterSpacing: 0.8, color: EMBER, border: `1px dashed ${EMBER}`, borderRadius: 3, padding: "1px 5px", textTransform: "uppercase" }}>
      só GM
    </span>
  );
}

// 07/12 (Pedro): entrar no GM pede a senha (gmSenha.js). Acertando, este
// navegador fica liberado até alguém clicar em "Trancar".
function SenhaGmModal({ onLiberar, onCancelar }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [conferindo, setConferindo] = useState(false);
  async function entrar(ev) {
    ev?.preventDefault?.();
    if (conferindo) return;
    setConferindo(true);
    const ok = await senhaGmConfere(senha);
    setConferindo(false);
    if (ok) { await liberarGmComSenha(senha); onLiberar(); }
    else { setErro("Senha incorreta."); setSenha(""); }
  }
  return (
    <div role="dialog" aria-modal="true" aria-label="Senha de GM" onClick={onCancelar}
      style={{ position: "fixed", inset: 0, background: "#00000066", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <form onSubmit={entrar} onClick={(e) => e.stopPropagation()}
        style={{ width: "min(340px, 100%)", background: PANEL, border: `1px solid ${LINE}`, borderRadius: 12, padding: 18, boxShadow: "0 12px 40px #00000055" }}>
        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 16, color: PURPLE, fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
          <EyeOff size={16} /> Área de GM
        </div>
        <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 10 }}>Digite a senha para ver como GM.</div>
        <input type="password" autoFocus aria-label="Senha de GM" value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }}
          style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }} placeholder="Senha" />
        {erro && <div role="alert" style={{ color: EMBER, fontSize: 12, marginTop: 6 }}>{erro}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
          <Btn onClick={onCancelar}>Cancelar</Btn>
          <Btn variant="primary" onClick={entrar} disabled={conferindo || !senha}>{conferindo ? "Conferindo…" : "Entrar"}</Btn>
        </div>
      </form>
    </div>
  );
}

// Seletor Jogador / GM do canto superior direito.
function ModoVisaoToggle({ modo, setModo }) {
  const [pedindoSenha, setPedindoSenha] = useState(false);
  const escolher = (id) => {
    if (id === "gm" && modo !== "gm" && !gmLiberadoNoNavegador()) { setPedindoSenha(true); return; }
    setModo(id);
  };
  return (
    <>
    {pedindoSenha && <SenhaGmModal onLiberar={() => { setPedindoSenha(false); setModo("gm"); }} onCancelar={() => setPedindoSenha(false)} />}
    {modo === "gm" && (
      <button type="button" title="Trancar o GM neste navegador (volta a pedir a senha)" aria-label="Trancar GM"
        onClick={() => { bloquearGmNoNavegador(); setModo("jogador"); }}
        style={{ display: "flex", alignItems: "center", padding: "4px 6px", borderRadius: 4, cursor: "pointer", border: `1px solid ${PURPLE_TEXT}55`, background: "transparent", color: `${PURPLE_TEXT}CC` }}>
        <Lock size={12} />
      </button>
    )}
    {renderToggle()}
    </>
  );
  function renderToggle() {
  return (
    <div role="group" aria-label="Ver como" style={{ display: "flex", alignItems: "center", gap: 2, border: `1px solid ${PURPLE_TEXT}55`, borderRadius: 6, padding: 2 }}>
      <span style={{ fontSize: 9.5, color: `${PURPLE_TEXT}99`, fontFamily: "'IBM Plex Mono', monospace", padding: "0 6px" }}>VER COMO</span>
      {[["jogador", "Jogador", Eye], ["gm", "GM", EyeOff]].map(([id, label, Icon]) => {
        const ativo = modo === id;
        return (
          <button
            key={id} aria-pressed={ativo} onClick={() => escolher(id)}
            style={{
              display: "flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 4, cursor: "pointer",
              border: "none", background: ativo ? "#F0D98C" : "transparent", color: ativo ? INK : `${PURPLE_TEXT}CC`,
              fontFamily: "'Cinzel', serif", fontSize: 11, letterSpacing: 0.5,
            }}
          >
            <Icon size={12} /> {label}
          </button>
        );
      })}
    </div>
  );
  }
}

// HTML do conteúdo fixo, com botões internos (data-term / data-person /
// data-region) que abrem pop-ups pelo onAcao.
function RichText({ html, onAcao, style }) {
  if (!html) return null;
  return (
    <div
      className="mundo-rich"
      style={{ fontSize: 14, lineHeight: 1.6, color: PARCHMENT, ...style }}
      onClick={(e) => {
        const el = e.target.closest("[data-term],[data-person],[data-region]");
        if (!el || !onAcao) return;
        e.preventDefault();
        if (el.dataset.term) onAcao({ tipo: "termo", id: el.dataset.term });
        else if (el.dataset.person) onAcao({ tipo: "npc", id: el.dataset.person.startsWith("frontier_") ? el.dataset.person : `frontier_${el.dataset.person}` });
        else if (el.dataset.region) onAcao({ tipo: "distrito", id: el.dataset.region });
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function MundoModal({ onClose, children, largura = 560 }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: "fixed", inset: 0, background: "#00000090", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60, padding: 16 }}
    >
      <div role="dialog" aria-modal="true" style={{ background: PANEL, border: `1px solid ${LINE}`, borderRadius: 8, padding: 20, width: `min(100%, ${largura}px)`, maxHeight: "86vh", overflowY: "auto", boxShadow: "0 0 30px #00000080" }}>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
          <Btn variant="ghost" onClick={onClose} style={{ padding: "4px 10px" }}><X size={13} /> Fechar</Btn>
        </div>
        {children}
      </div>
    </div>
  );
}

function NpcCard({ npc, gm, onOpen }) {
  const v = npcVisivel(npc, gm);
  const cor = NPC_GRUPO_COR[v.grupo] || BRASS;
  return (
    <button
      onClick={() => onOpen(npc.id)}
      style={{ textAlign: "left", background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 12, cursor: "pointer", color: "inherit", display: "flex", gap: 10, alignItems: "center" }}
    >
      {v.img ? (
        <img src={assetUrl(v.img)} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: `1px solid ${LINE}` }} />
      ) : (
        <div style={{ width: 44, height: 44, borderRadius: 8, background: "#00000018", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Users size={18} color={cor} />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT }}>{v.nome}</div>
        <div style={{ fontSize: 11, color: BRASS, fontStyle: "italic" }}>{v.papel}</div>
        <div style={{ fontSize: 10, color: cor, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{textoVisivel(NPC_GRUPOS[v.grupo], gm) || ""}</div>
      </div>
    </button>
  );
}

// Exportado só pra teste de render — ver mapaMundo.test.js.
// Edição do GM (nome/papel/texto/retrato/segredo/ganchos) mescla com
// npcsOverrides antes de exibir (nunca reescreve mundoDados.js — ver
// npcOverrides.js), no mesmo padrão não-destrutivo de BlocoEditavel usado em
// CidadeView. onEditarCampoNpc/onRestaurarCampoNpc são opcionais: sem eles
// (ex: algum teste antigo que não os passa), o NPC só aparece em modo leitura.
export function NpcDetalhe({ npcId, gm, onAcao, npcsOverrides, onEditarCampoNpc, onRestaurarCampoNpc }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);
  const npcOriginal = NPCS.find((n) => n.id === npcId);
  if (!npcOriginal) return <p style={{ color: MUTED }}>Personagem não encontrado.</p>;
  const overrideAtivo = npcsOverrides?.[npcOriginal.id] || {};
  const npc = mesclarNpcComOverride(npcOriginal, overrideAtivo);
  const v = npcVisivel(npc, gm);
  const cidade = CIDADE_INFO[v.cidade];
  const podeEditar = gm && typeof onEditarCampoNpc === "function";

  async function handlePickImage(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadPortrait(file, npc.id);
      onEditarCampoNpc(npc.id, "img", url);
    } catch (err) {
      setUploadError(err.message || "Falha ao enviar a imagem.");
    } finally {
      setUploading(false);
    }
  }
  function handleRemoveImage() {
    removePortrait(npc.img); // best-effort, não bloqueia a UI
    onEditarCampoNpc(npc.id, "img", "");
  }
  // Segredo/ganchos vivem dentro do sub-objeto npc.gm, substituído inteiro
  // pelo override (ver CAMPOS_MESCLAVEIS_NPC) — por isso preserva aqui o
  // papel/kv/texto que esse sub-objeto já tivesse (seed ou edição anterior),
  // só trocando segredo/ganchos.
  function salvarSegredoGanchos(draft) {
    const gmAtual = npc.gm || {};
    onEditarCampoNpc(npc.id, "gm", {
      ...gmAtual, segredo: draft.segredo,
      ganchos: draft.ganchos.split("\n").map((s) => s.trim()).filter(Boolean),
    });
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        {(v.img || podeEditar) && (
          <div style={{ flexShrink: 0 }}>
            {v.img ? (
              <img src={assetUrl(v.img)} alt={`Retrato de ${v.nome}`} style={{ width: 120, height: 120, objectFit: "cover", borderRadius: 6, border: `1px solid ${LINE}` }} />
            ) : (
              <div style={{ width: 120, height: 120, borderRadius: 6, background: "#00000018", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Users size={28} color={MUTED} />
              </div>
            )}
            {podeEditar && (
              <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePickImage} />
                <Btn onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{ fontSize: 10.5, padding: "3px 8px" }}>
                  <Upload size={10} /> {uploading ? "Enviando..." : "Enviar imagem"}
                </Btn>
                {npc.img && <Btn variant="ghost" onClick={handleRemoveImage} style={{ fontSize: 10.5, padding: "3px 8px" }}><X size={10} /> Remover</Btn>}
                {uploadError && <p style={{ color: EMBER, fontSize: 10, margin: 0 }}>{uploadError}</p>}
              </div>
            )}
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>
            {(cidade?.nome || v.cidade)} · {textoVisivel(NPC_GRUPOS[v.grupo], gm)}
          </div>
          <BlocoEditavel
            gm={podeEditar} temOverride={"nome" in overrideAtivo} valorInicial={npc.nome || ""}
            onSalvar={(val) => onEditarCampoNpc(npc.id, "nome", val)} onRestaurar={() => onRestaurarCampoNpc(npc.id, "nome")}
            renderLeitura={() => <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 20, margin: "4px 0 2px", color: PARCHMENT }}>{v.nome}</h2>}
            renderEdicao={(draft, setDraft) => (
              <input style={{ ...inputStyle, fontFamily: "'Cinzel', serif", fontSize: 16, marginBottom: 6 }} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Nome" />
            )}
          />
          <BlocoEditavel
            gm={podeEditar} temOverride={"papel" in overrideAtivo} valorInicial={npc.papel || ""}
            onSalvar={(val) => onEditarCampoNpc(npc.id, "papel", val)} onRestaurar={() => onRestaurarCampoNpc(npc.id, "papel")}
            renderLeitura={() => <div style={{ fontSize: 12.5, color: BRASS, fontStyle: "italic", marginBottom: 12 }}>{v.papel}</div>}
            renderEdicao={(draft, setDraft) => (
              <input style={{ ...inputStyle, fontStyle: "italic", marginBottom: 6 }} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Papel" />
            )}
          />
        </div>
      </div>
      {Object.keys(v.kv).length > 0 && (
        <dl style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: "4px 12px", fontSize: 13, margin: "0 0 12px" }}>
          {Object.entries(v.kv).map(([k, val]) => (
            <React.Fragment key={k}>
              <dt style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: MUTED, textTransform: "uppercase", paddingTop: 2 }}>{k}</dt>
              <dd style={{ margin: 0 }}>{val}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
      <BlocoEditavel
        gm={podeEditar} temOverride={"texto" in overrideAtivo} valorInicial={npc.texto || ""}
        onSalvar={(val) => onEditarCampoNpc(npc.id, "texto", val)} onRestaurar={() => onRestaurarCampoNpc(npc.id, "texto")}
        renderLeitura={() => <RichText html={`<p>${v.texto}</p>`} onAcao={onAcao} />}
        renderEdicao={(draft, setDraft) => (
          <textarea style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Texto (aceita HTML simples, igual o original)" />
        )}
      />
      {gm && v.segredo && (
        <div style={{ clear: "both", border: `1px dashed ${EMBER}`, background: "#F0D5CC", borderRadius: 6, padding: "10px 12px", marginTop: 10 }}>
          <div style={{ marginBottom: 4 }}><GmBadge /> <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: EMBER }}>Segredo do mestre</span></div>
          <RichText html={`<p style="margin:0">${v.segredo}</p>`} onAcao={onAcao} style={{ fontSize: 13.5 }} />
        </div>
      )}
      {gm && v.ganchos.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ marginBottom: 4 }}><GmBadge /> <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12, color: EMBER }}>Ganchos</span></div>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, lineHeight: 1.5 }}>{v.ganchos.map((h, i) => <li key={i}>{h}</li>)}</ul>
        </div>
      )}
      {podeEditar && (
        <div style={{ marginTop: 10 }}>
          <BlocoEditavel
            gm temOverride={"gm" in overrideAtivo}
            valorInicial={{ segredo: v.segredo || "", ganchos: v.ganchos.length ? v.ganchos.join("\n") : "" }}
            onSalvar={salvarSegredoGanchos} onRestaurar={() => onRestaurarCampoNpc(npc.id, "gm")}
            renderLeitura={() => (!v.segredo && v.ganchos.length === 0 ? (
              <p style={{ fontSize: 11.5, color: MUTED, fontStyle: "italic", margin: 0 }}>Sem segredo ou ganchos ainda.</p>
            ) : null)}
            renderEdicao={(draft, setDraft) => (
              <div>
                <Field label="Segredo do mestre">
                  <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={draft.segredo} onChange={(e) => setDraft({ ...draft, segredo: e.target.value })} />
                </Field>
                <Field label="Ganchos (um por linha)">
                  <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={draft.ganchos} onChange={(e) => setDraft({ ...draft, ganchos: e.target.value })} />
                </Field>
              </div>
            )}
          />
        </div>
      )}
    </div>
  );
}

// Pop-up genérico do Mundo: termo, distrito, casa ou NPC.
// Exportado só pra teste de render — ver mapaMundo.test.js (é por aqui que o
// texto de distrito/termo de Frontier chega a aparecer — CidadeView só mostra
// o título do distrito, o corpo pub/gm vem deste popup).
export function MundoPopup({ acao, gm, onClose, onAcao, npcsOverrides, onEditarCampoNpc, onRestaurarCampoNpc }) {
  let corpo = null;
  if (acao.tipo === "npc") {
    corpo = (
      <NpcDetalhe
        npcId={acao.id} gm={gm} onAcao={onAcao}
        npcsOverrides={npcsOverrides} onEditarCampoNpc={onEditarCampoNpc} onRestaurarCampoNpc={onRestaurarCampoNpc}
      />
    );
  }
  else if (acao.tipo === "termo" || acao.tipo === "distrito") {
    const fonte = acao.tipo === "termo" ? FRONTIER.termos : FRONTIER.distritos;
    const t = fonte[acao.id];
    const html = t ? textoVisivel(t, gm) : null;
    corpo = (
      <div>
        <div style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{acao.tipo === "distrito" ? "Distrito de Frontier" : "Frontier"}</div>
        <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 19, margin: "4px 0 10px" }}>{t?.titulo || "Sem informação"}</h2>
        {html ? <RichText html={html} onAcao={onAcao} /> : <p style={{ color: MUTED }}>Nada que os jogadores saibam ainda.</p>}
        {gm && t?.gm && t?.pub && <div style={{ marginTop: 8 }}><GmBadge /> <span style={{ fontSize: 11.5, color: MUTED }}>Mostrando a versão do mestre.</span></div>}
      </div>
    );
  } else if (acao.tipo === "casa") {
    const c = KATALAO_INFO.casas.find((x) => x.id === acao.id);
    corpo = c && (
      <div>
        {c.img && <img src={assetUrl(c.img)} alt="" style={{ float: "right", width: "min(38%, 170px)", margin: "0 0 10px 14px", borderRadius: 6, border: `1px solid ${LINE}` }} />}
        <div style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{c.papel}</div>
        <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 19, margin: "4px 0 10px" }}>{c.nome}</h2>
        {c.singularity && (
          <div style={{ border: `1px solid ${LINE}`, borderRadius: 6, padding: "6px 10px", marginBottom: 10, display: "inline-block" }}>
            <div style={{ fontSize: 10, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase" }}>Singularidade da casa</div>
            <div style={{ fontSize: 13.5 }}><b>{c.singularity.type}:</b> {c.singularity.main}</div>
          </div>
        )}
        <RichText html={textoVisivel(c, gm)} onAcao={onAcao} />
      </div>
    );
  }
  return <MundoModal onClose={onClose}>{corpo}</MundoModal>;
}

function SubAbas({ abas, ativa, setAtiva }) {
  return (
    <div role="tablist" style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: `1px solid ${LINE}`, marginBottom: 14 }}>
      {abas.map((a) => {
        const on = a.id === ativa;
        return (
          <button
            key={a.id} role="tab" aria-selected={on} onClick={() => setAtiva(a.id)}
            style={{
              padding: "7px 12px", border: "none", borderBottom: `2px solid ${on ? BRASS : "transparent"}`, marginBottom: -1,
              background: "transparent", cursor: "pointer", fontFamily: "'Cinzel', serif", fontSize: 12, letterSpacing: 0.5,
              color: on ? BRASS_BRIGHT : MUTED, display: "flex", alignItems: "center", gap: 6,
            }}
          >
            {a.label}{a.gm && <GmBadge />}
          </button>
        );
      })}
    </div>
  );
}

const cardBox = { background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 14 };
const rotulo = { fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: MUTED, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 };

// Bloco de conteúdo do dossiê com edição pelo GM: sempre mostra o conteúdo
// (renderLeitura); só no modo mestre aparece "Editar" (troca pra Salvar/
// Cancelar) e, quando já existe um override nesse campo, "Restaurar
// original" (apaga só esse campo do override — nunca toca mundoDados.js).
// No modo Jogador nenhum controle aparece — é só renderLeitura().
function BlocoEditavel({ gm, temOverride, valorInicial, onSalvar, onRestaurar, renderLeitura, renderEdicao }) {
  const [editando, setEditando] = useState(false);
  const [draft, setDraft] = useState(valorInicial);
  if (!gm) return renderLeitura();
  if (!editando) {
    return (
      <div>
        {renderLeitura()}
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <Btn variant="ghost" onClick={() => { setDraft(valorInicial); setEditando(true); }} style={{ padding: "3px 8px", fontSize: 11 }}>
            <Pencil size={11} /> Editar
          </Btn>
          {temOverride && (
            <Btn variant="ghost" onClick={onRestaurar} style={{ padding: "3px 8px", fontSize: 11, color: MUTED }}>
              Restaurar original
            </Btn>
          )}
        </div>
      </div>
    );
  }
  return (
    <div>
      {renderEdicao(draft, setDraft)}
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <Btn variant="primary" onClick={() => { onSalvar(draft); setEditando(false); }} style={{ padding: "3px 10px", fontSize: 11 }}>
          <Save size={11} /> Salvar
        </Btn>
        <Btn variant="ghost" onClick={() => setEditando(false)} style={{ padding: "3px 10px", fontSize: 11 }}>
          <X size={11} /> Cancelar
        </Btn>
      </div>
    </div>
  );
}

// Editor de lista pro GM (ficha/chegada têm rótulo; estética/medos não):
// cada item tem texto + a caixa "Só o mestre vê" (padrão desmarcada — item
// novo nasce visível ao jogador), e dá pra adicionar/remover itens.
function EditorDeItensLista({ itens, setItens, comRotulo, placeholderRotulo }) {
  function atualizar(i, patch) {
    setItens((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function remover(i) {
    setItens((prev) => prev.filter((_, idx) => idx !== i));
  }
  function adicionar() {
    setItens((prev) => [...prev, { rotulo: "", texto: "", soMestre: false }]);
  }
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {itens.map((it, i) => (
        <div key={i} style={{ ...cardBox, padding: 10 }}>
          {comRotulo && (
            <input
              style={{ ...inputStyle, fontWeight: 700, marginBottom: 6 }} placeholder={placeholderRotulo || "Rótulo"}
              value={it.rotulo || ""} onChange={(e) => atualizar(i, { rotulo: e.target.value })}
            />
          )}
          <textarea
            style={{ ...inputStyle, minHeight: 50, resize: "vertical", marginBottom: 6 }} placeholder="Texto"
            value={it.texto || ""} onChange={(e) => atualizar(i, { texto: e.target.value })}
          />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED, cursor: "pointer" }}>
              <input type="checkbox" checked={!!it.soMestre} onChange={(e) => atualizar(i, { soMestre: e.target.checked })} />
              Só o mestre vê
            </label>
            <Btn variant="ghost" onClick={() => remover(i)} aria-label="Remover item" style={{ padding: "2px 6px" }}><X size={12} /></Btn>
          </div>
        </div>
      ))}
      <Btn onClick={adicionar} style={{ padding: "4px 10px", fontSize: 11 }}><Plus size={12} /> Adicionar</Btn>
    </div>
  );
}

/* --- Cidade (conteúdo fixo/dossiê, ex: Frontier — ver mundoDados.js).
   kingdom.cities[] cobre só a geografia (x/y, resumo curto pro mapa); este é
   o CONTEÚDO da cidade, ligado pelo id. Aberto tanto pelo botão "Abrir
   cidade" na aba Cidades quanto pelo clique no mapa (ver abrirCidade em
   WorldView) — os dois caminhos levam aqui, com a mesma trilha Mundo >
   Reino > Cidade da página leve (CidadePaginaView). */
// Exportado só pra teste de render — ver mapaMundo.test.js.
export function CidadeView({
  cidade, gm, onVoltar, onVoltarMundo, nomeReino, abaInicial, onAcao,
  overrideAtivo, onEditarCampo, onRestaurarCampo, kingdoms, setKingdoms, reinoId, cidadeId, npcsOverrides,
}) {
  const [aba, setAba] = useState(abaInicial || "geral");
  const [boato, setBoato] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);
  // Mescla com as edições do GM (npcsOverrides) antes de exibir nos cartões —
  // mesmo padrão não-destrutivo de cidadesOverrides (ver npcOverrides.js). O
  // detalhe completo (NpcDetalhe, aberto via onAcao) faz a própria mesclagem.
  const npcs = NPCS.filter((n) => n.cidade === cidade.id).map((n) => mesclarNpcComOverride(n, npcsOverrides?.[n.id]));
  const overrideSeguro = overrideAtivo || {};

  // Geografia da cidade (kingdom.cities[]: x/y, resumo curto, imagem) —
  // separada do conteúdo do dossiê, ligada só pelo id. Resolvida por id (não
  // guardada como objeto) pra sempre ler o dado mais recente de `kingdoms`.
  const reinoGeografia = kingdoms?.find((k) => k.id === reinoId) || null;
  const cidadeGeografia = reinoGeografia ? (reinoGeografia.cities || []).find((c) => c.id === cidadeId) || null : null;
  function atualizarGeografia(patch) {
    setKingdoms((prev) => prev.map((k) => (
      k.id !== reinoId ? k : { ...k, cities: (k.cities || []).map((c) => (c.id === cidadeId ? { ...c, ...patch } : c)) }
    )));
  }
  async function handlePickImage(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !cidadeGeografia) return;
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadPortrait(file, cidadeGeografia.id);
      atualizarGeografia({ imageUrl: url });
    } catch (err) {
      setUploadError(err.message || "Falha ao enviar a imagem.");
    } finally {
      setUploading(false);
    }
  }
  function handleRemoveImage() {
    removePortrait(cidadeGeografia.imageUrl); // best-effort, não bloqueia a UI
    atualizarGeografia({ imageUrl: "" });
  }

  // Ficha/chegada (rótulo + valor) <-> itens do editor ({rotulo, texto, soMestre}).
  function paraItensComRotulo(lista) {
    return (lista || []).map(([rotuloItem, valor]) => ({ rotulo: rotuloItem || "", ...normalizarItemLista(valor) }));
  }
  function deItensComRotulo(itens) {
    return (itens || []).map((it) => [it.rotulo || "", paraItemLista(it)]);
  }
  // Estética/medos (só valor) <-> itens do editor ({texto, soMestre}).
  function paraItensSemRotulo(lista) {
    return (lista || []).map((valor) => normalizarItemLista(valor));
  }
  function deItensSemRotulo(itens) {
    return (itens || []).map((it) => paraItemLista(it));
  }
  const abas = [
    { id: "geral", label: "Visão geral" },
    { id: "distritos", label: "Distritos" },
    { id: "personagens", label: `Personagens (${npcs.length})` },
    { id: "forcas", label: "Forças" },
    ...(gm ? [{ id: "mestre", label: "Mesa do mestre", gm: true }] : []),
  ];
  const abaAtual = abas.some((a) => a.id === aba) ? aba : "geral";

  return (
    <div>
      {/* Mundo > Katalão > Frontier — mesma trilha e mesmo comportamento da
          página leve (CidadePaginaView), pra quem chegou pelo mapa ou pela
          aba Cidades ter a mesma navegação. */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10, fontSize: 12, flexWrap: "wrap", fontFamily: "'IBM Plex Mono', monospace" }}>
        <button onClick={onVoltarMundo} style={{ background: "transparent", border: "none", color: BRASS, cursor: "pointer", padding: 0 }}>Mundo</button>
        <ChevronRight size={11} color={MUTED} />
        <button onClick={onVoltar} style={{ background: "transparent", border: "none", color: BRASS, cursor: "pointer", padding: 0 }}>{nomeReino}</button>
        <ChevronRight size={11} color={MUTED} />
        <span style={{ color: PARCHMENT }}>{cidade.nome}</span>
      </div>
      <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 24, margin: "0 0 2px", color: PARCHMENT }}>{cidade.nome}</h2>
      <BlocoEditavel
        gm={gm} temOverride={"subtitulo" in overrideSeguro} valorInicial={cidade.subtitulo || ""}
        onSalvar={(v) => onEditarCampo("subtitulo", v)} onRestaurar={() => onRestaurarCampo("subtitulo")}
        renderLeitura={() => <div style={{ fontStyle: "italic", color: EMBER, marginBottom: 14 }}>{cidade.subtitulo}</div>}
        renderEdicao={(draft, setDraft) => (
          <input
            style={{ ...inputStyle, fontStyle: "italic", marginBottom: 6 }} value={draft}
            onChange={(e) => setDraft(e.target.value)} placeholder="Epígrafe da cidade"
          />
        )}
      />
      <SubAbas abas={abas} ativa={abaAtual} setAtiva={setAba} />

      {abaAtual === "geral" && (
        <div className="mundo-grid2">
          <div style={cardBox}>
            <div style={rotulo}>O conceito</div>
            <BlocoEditavel
              gm={gm} temOverride={"conceito" in overrideSeguro} valorInicial={textoVisivel(cidade.conceito, true) || ""}
              onSalvar={(v) => onEditarCampo("conceito", { pub: v })} onRestaurar={() => onRestaurarCampo("conceito")}
              renderLeitura={() => <RichText html={textoVisivel(cidade.conceito, gm)} onAcao={onAcao} />}
              renderEdicao={(draft, setDraft) => (
                <textarea
                  style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} value={draft}
                  onChange={(e) => setDraft(e.target.value)} placeholder="Texto do conceito (aceita HTML simples, igual o original)"
                />
              )}
            />
          </div>
          <div style={cardBox}>
            <div style={rotulo}>Ficha rápida</div>
            <BlocoEditavel
              gm={gm} temOverride={"ficha" in overrideSeguro} valorInicial={paraItensComRotulo(cidade.ficha)}
              onSalvar={(itens) => onEditarCampo("ficha", deItensComRotulo(itens))} onRestaurar={() => onRestaurarCampo("ficha")}
              renderLeitura={() => (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <tbody>
                    {cidade.ficha.filter(([, val]) => textoVisivel(val, gm) != null).map(([k, val], i) => (
                      <tr key={`${k}-${i}`} style={{ borderBottom: `1px solid ${LINE}` }}>
                        <th style={{ textAlign: "left", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: MUTED, fontWeight: 400, padding: "6px 10px 6px 0", verticalAlign: "top", textTransform: "uppercase" }}>{k}</th>
                        <td style={{ padding: "6px 0" }}>{textoVisivel(val, gm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              renderEdicao={(draft, setDraft) => (
                <EditorDeItensLista itens={draft} setItens={setDraft} comRotulo placeholderRotulo="Rótulo (ex: Onde)" />
              )}
            />
          </div>
          <div style={{ ...cardBox, gridColumn: "1 / -1" }}>
            <div style={rotulo}>A chegada pela estrada de Maxis</div>
            <BlocoEditavel
              gm={gm} temOverride={"chegada" in overrideSeguro} valorInicial={paraItensComRotulo(cidade.chegada)}
              onSalvar={(itens) => onEditarCampo("chegada", deItensComRotulo(itens))} onRestaurar={() => onRestaurarCampo("chegada")}
              renderLeitura={() => (
                <ol style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 8, fontSize: 13.5, lineHeight: 1.5 }}>
                  {cidade.chegada.filter(([, d]) => textoVisivel(d, gm) != null).map(([t, d], i) => (
                    <li key={`${t}-${i}`}><b style={{ fontFamily: "'Cinzel', serif" }}>{t}.</b> {textoVisivel(d, gm)}</li>
                  ))}
                </ol>
              )}
              renderEdicao={(draft, setDraft) => (
                <EditorDeItensLista itens={draft} setItens={setDraft} comRotulo placeholderRotulo="Título do passo" />
              )}
            />
          </div>
          <div style={cardBox}>
            <div style={rotulo}>Estética</div>
            <BlocoEditavel
              gm={gm} temOverride={"estetica" in overrideSeguro} valorInicial={paraItensSemRotulo(cidade.estetica)}
              onSalvar={(itens) => onEditarCampo("estetica", deItensSemRotulo(itens))} onRestaurar={() => onRestaurarCampo("estetica")}
              renderLeitura={() => (
                <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 4, fontSize: 13.5, lineHeight: 1.5 }}>
                  {cidade.estetica.filter((e) => textoVisivel(e, gm) != null).map((e, i) => <li key={i}>{textoVisivel(e, gm)}</li>)}
                </ul>
              )}
              renderEdicao={(draft, setDraft) => <EditorDeItensLista itens={draft} setItens={setDraft} />}
            />
          </div>
          <div style={cardBox}>
            <div style={rotulo}>Os medos da cidade</div>
            <BlocoEditavel
              gm={gm} temOverride={"medos" in overrideSeguro} valorInicial={paraItensSemRotulo(cidade.medos)}
              onSalvar={(itens) => onEditarCampo("medos", deItensSemRotulo(itens))} onRestaurar={() => onRestaurarCampo("medos")}
              renderLeitura={() => (
                <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 4 }}>
                  {entradasVisiveis(cidade.medos, gm).map((m, i) => (
                    <li key={i}><RichText html={textoVisivel(m, gm)} onAcao={onAcao} style={{ fontSize: 13.5, lineHeight: 1.5 }} />{gm && !m.pub && <GmBadge />}</li>
                  ))}
                </ul>
              )}
              renderEdicao={(draft, setDraft) => <EditorDeItensLista itens={draft} setItens={setDraft} />}
            />
          </div>
          {cidade.guiaJogadores && (
            <div style={{ gridColumn: "1 / -1" }}>
              <Btn variant="ghost" href={assetUrl(cidade.guiaJogadores)} target="_blank" rel="noopener" style={{ padding: "4px 8px", fontSize: 11 }}>
                <ExternalLink size={12} /> Abrir o guia dos jogadores numa página separada
              </Btn>
            </div>
          )}
          {gm && (
            <div style={{ ...cardBox, gridColumn: "1 / -1" }}>
              <div style={rotulo}>Resumo curto (mapa/hover) e imagem — sincronizado com a página leve</div>
              {cidadeGeografia ? (
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 16, alignItems: "start" }}>
                  <textarea
                    style={{ ...inputStyle, minHeight: 50, resize: "vertical" }} value={cidadeGeografia.resumo || ""}
                    onChange={(e) => atualizarGeografia({ resumo: e.target.value })} placeholder="Resumo curto"
                  />
                  <div style={{ width: 120 }}>
                    <div style={{ width: 120, aspectRatio: "1", borderRadius: 8, background: PANEL_2, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 8 }}>
                      {cidadeGeografia.imageUrl ? (
                        <img src={cidadeGeografia.imageUrl} alt={cidade.nome} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { e.target.style.display = "none"; }} />
                      ) : (
                        <Landmark size={24} color={MUTED} />
                      )}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePickImage} />
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <Btn onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{ fontSize: 11 }}>
                        <Upload size={11} /> {uploading ? "Enviando..." : "Enviar imagem"}
                      </Btn>
                      {cidadeGeografia.imageUrl && <Btn variant="ghost" onClick={handleRemoveImage} style={{ fontSize: 11 }}><X size={11} /> Remover</Btn>}
                    </div>
                    {uploadError && <p style={{ color: EMBER, fontSize: 10.5, margin: "6px 0 0" }}>{uploadError}</p>}
                  </div>
                </div>
              ) : (
                <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Esta cidade ainda não foi posicionada no mapa — posicione-a primeiro ("Editar mapa" na aba Mundo) pra editar resumo/imagem aqui.</p>
              )}
            </div>
          )}
        </div>
      )}

      {abaAtual === "distritos" && (
        <div>
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 8 }}>Norte em cima. Quem chega vem pelo leste, dos entrepostos, e entra pelo portão leste no mercado. Toque num distrito.</div>
          <div className="mapa-distritos" style={{ ...MAPA_CSS_VARS, border: `1px solid ${LINE}`, borderRadius: 8, overflowX: "auto", background: "#FBF5E6" }}>
            <div style={{ minWidth: 620 }}>
              <RichText html={cidade.mapaSvg} onAcao={onAcao} style={{ lineHeight: 0 }} />
            </div>
          </div>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", marginTop: 12 }}>
            {Object.entries(cidade.distritos).filter(([, d]) => textoVisivel(d, gm)).map(([id, d]) => (
              <button key={id} onClick={() => onAcao({ tipo: "distrito", id })} style={{ ...cardBox, padding: 10, textAlign: "left", cursor: "pointer", color: "inherit", fontFamily: "'Cinzel', serif", fontSize: 13 }}>
                {d.titulo}
              </button>
            ))}
          </div>
        </div>
      )}

      {abaAtual === "personagens" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10 }}>
          {npcs.map((n) => <NpcCard key={n.id} npc={n} gm={gm} onOpen={(id) => onAcao({ tipo: "npc", id })} />)}
        </div>
      )}

      {abaAtual === "forcas" && (
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {cidade.forcas.map((f, i) => (
            <div key={i} style={{ ...cardBox, borderTop: `3px solid ${i % 2 ? BRASS : EMBER}` }}>
              <div style={rotulo}>{textoVisivel(f.rotulo, gm)}</div>
              <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, marginBottom: 6 }}>{textoVisivel(f.titulo, gm)}</div>
              <RichText html={`<p style="margin:0 0 8px">${textoVisivel(f, gm)}</p>`} onAcao={onAcao} style={{ fontSize: 13.5, lineHeight: 1.5 }} />
              {f.npc && <Btn variant="ghost" onClick={() => onAcao({ tipo: "npc", id: f.npc })} style={{ padding: "3px 8px", fontSize: 11 }}><Users size={12} /> Ver personagem</Btn>}
            </div>
          ))}
        </div>
      )}

      {abaAtual === "mestre" && gm && (
        <div className="mundo-grid2">
          <div style={cardBox}>
            <div style={rotulo}>Quem pode entregar as tarefas</div>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6, fontSize: 13.5, lineHeight: 1.5 }}>
              {cidade.gm.entregadores.map(([a, b]) => <li key={a}><b>{a}.</b> {b}</li>)}
            </ul>
          </div>
          <div style={cardBox}>
            <div style={rotulo}>Gatilhos para soltar quando a cena parar</div>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6, fontSize: 13.5, lineHeight: 1.5 }}>
              {cidade.gm.gatilhos.map((g) => <li key={g}>{g}</li>)}
            </ul>
          </div>
          <div style={{ ...cardBox, gridColumn: "1 / -1" }}>
            <div style={rotulo}>Boatos da taverna (d{cidade.gm.boatos.length})</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <Btn onClick={() => setBoato(Math.floor(Math.random() * cidade.gm.boatos.length))}><Dices size={14} /> Rolar boato</Btn>
              {boato != null && <span style={{ fontStyle: "italic", fontSize: 15 }}>{boato + 1}: “{cidade.gm.boatos[boato]}”</span>}
            </div>
            <ol style={{ margin: "12px 0 0", paddingLeft: 22, display: "grid", gap: 4, fontSize: 13, color: MUTED }}>
              {cidade.gm.boatos.map((b) => <li key={b}>{b}</li>)}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   MUNDO — mapa, reinos, cidades
----------------------------------------------------------------*/
// Mapa interativo dos reinos — overlay de SVG sobre a imagem do mapa do
// mundo. Cada reino com `mapa.poligono` (>=3 pontos) ganha um território
// clicável; clicar entra no "recorte" (zoom via transform/scale, nunca
// recortando a imagem — ver calcularRecorte em mapaMundo.js) e mostra as
// cidades posicionadas como botões. Reino sem `mapa` continua só com o pino
// de sempre, sem overlay nenhum — nada quebra pra quem ainda não foi mapeado.
//
// Modo de edição (prop `editando`): clicar num reino (pino ou território) o
// seleciona pra editar; "Traçar fronteira" acrescenta um ponto ao polígono
// por clique (com desfazer/fechar); "Posicionar cidade" cria ou reposiciona
// uma cidade pelo nome no ponto clicado; marcadores existentes arrastam
// (pointer events) e têm um botão de remover. Tudo passa por `setKingdoms`,
// que o App já persiste via storage.js — nenhuma escrita própria aqui.
//
// Tamanho do texto do balão de descrição (nome + resumo do reino/cidade ao
// passar o mouse): é só preferência de exibição deste navegador, não dado de
// campanha, então fica fora de `kingdoms`/storage.js — direto no
// localStorage, mesmo padrão do CHAVE_MODO (ver mundo.js). Default já entra
// no tamanho "M" (maior que o original) — os botões A-/A+ deixam ajustar.
const CHAVE_TAMANHO_TOOLTIP_MAPA = "point-mapa-tamanho-tooltip";
const TAMANHOS_TOOLTIP_MAPA = [
  { label: "P", titulo: 12.5, texto: 11, largura: 220 },
  { label: "M", titulo: 15.5, texto: 14, largura: 280 },
  { label: "G", titulo: 19, texto: 17, largura: 340 },
];

// Traço de uma rota do mapa (ver rotasMapa.js), com a animação de entrada
// ("desenhando a linha") quando `animando` é true — uma máscara SVG com um
// <path pathLength="1"> branco grosso, stroke-dashoffset 1 -> 0 por
// transição CSS. Pra transição disparar o path precisa nascer com
// dashoffset 1 e só passar pra 0 no frame SEGUINTE (daí o useEffect com
// requestAnimationFrame) — um toggle de classe só no mount, sem esse
// segundo frame, não anima (o navegador já pinta o estado final direto).
// Rotas já existentes ao abrir a aba chegam aqui com animando=false e
// aparecem reveladas desde o primeiro paint, sem transição nenhuma.
function RotaRevealPath({ rota, d, animando }) {
  const [revelado, setRevelado] = useState(!animando);
  useEffect(() => {
    if (!animando) { setRevelado(true); return; }
    setRevelado(false);
    const raf = requestAnimationFrame(() => setRevelado(true));
    return () => cancelAnimationFrame(raf);
  }, [animando, rota.id]);
  const maskId = `rota-mask-${rota.id}`;
  const estilo = ESTILO_ROTA[rota.tipo] || ESTILO_ROTA[TIPO_ROTA_PADRAO];
  return (
    <g>
      <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={MAPA_MUNDO.largura} height={MAPA_MUNDO.altura}>
        <path
          d={d} fill="none" stroke="#fff" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round"
          pathLength={1} strokeDasharray={1} strokeDashoffset={revelado ? 0 : 1}
          style={{ transition: animando ? "stroke-dashoffset 1.3s ease-in-out" : "none" }}
        />
      </mask>
      <g mask={`url(#${maskId})`}>
        {rota.tipo === "ferrovia" ? (
          <>
            <path d={d} fill="none" stroke={estilo.corBase} strokeWidth={estilo.larguraBase} strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} fill="none" stroke={estilo.corTopo} strokeWidth={estilo.larguraTopo} strokeDasharray={estilo.tracejadoTopo} strokeLinecap="round" />
          </>
        ) : (
          <path d={d} fill="none" stroke={estilo.cor} strokeWidth={estilo.largura} strokeDasharray={estilo.tracejado} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </g>
    </g>
  );
}

function MapaMundoInterativo({ kingdoms, setKingdoms, removeCity, reinoAbertoId, onAbrirReino, onAbrirCidade, editando, gm, rotas, setRotas, askConfirm }) {
  const containerRef = useRef(null);
  const [hover, setHover] = useState(null); // { nome, descricao, ponto }
  const [tamanhoTooltipIdx, setTamanhoTooltipIdx] = useState(() => {
    try {
      const v = parseInt(localStorage.getItem(CHAVE_TAMANHO_TOOLTIP_MAPA), 10);
      return Number.isInteger(v) && v >= 0 && v < TAMANHOS_TOOLTIP_MAPA.length ? v : 1;
    } catch (e) { return 1; }
  });
  function mudarTamanhoTooltip(delta) {
    setTamanhoTooltipIdx((prev) => {
      const next = Math.min(TAMANHOS_TOOLTIP_MAPA.length - 1, Math.max(0, prev + delta));
      try { localStorage.setItem(CHAVE_TAMANHO_TOOLTIP_MAPA, String(next)); } catch (e) {}
      return next;
    });
  }
  const tamanhoTooltip = TAMANHOS_TOOLTIP_MAPA[tamanhoTooltipIdx];
  const [recorteReinoId, setRecorteReinoId] = useState(null);
  const [reinoEditandoId, setReinoEditandoId] = useState(null);
  const [modoEdicao, setModoEdicao] = useState(null); // null | "tracando" | "posicionando" | "rota"
  const [draftPoligono, setDraftPoligono] = useState([]);
  const [pontoPendente, setPontoPendente] = useState(null);
  const [nomeCidadeInput, setNomeCidadeInput] = useState("");
  const [arrastando, setArrastando] = useState(null);

  // ---- Rotas (dado do MUNDO — cruzam reinos, não pertencem a um reino só;
  // ver rotasMapa.js) — estado da ferramenta "Traçar rota" (terceiro modo de
  // edição, não precisa de um reino selecionado primeiro).
  const [rotaEditandoId, setRotaEditandoId] = useState(null); // id da rota sendo editada, ou null (rota nova)
  const [rotaVisivelOriginal, setRotaVisivelOriginal] = useState(true); // preserva visivel/soMestre ao editar
  const [rotaSoMestreOriginal, setRotaSoMestreOriginal] = useState(false);
  const [rotaNomeInput, setRotaNomeInput] = useState("");
  const [rotaTipoInput, setRotaTipoInput] = useState(TIPO_ROTA_PADRAO);
  const [rotaModoDesenho, setRotaModoDesenho] = useState("pontos"); // "pontos" | "maolivre"
  const [rotaDraftPontos, setRotaDraftPontos] = useState([]); // [{x,y,cidadeId?}]
  const [arrastandoPontoRotaIdx, setArrastandoPontoRotaIdx] = useState(null);
  const [desenhandoLivre, setDesenhandoLivre] = useState(false);
  const [tracoLivre, setTracoLivre] = useState([]); // pontos crus capturados durante o arrasto "à mão livre"
  const [rotasAnimando, setRotasAnimando] = useState(() => new Set()); // ids tocando a animação de entrada agora
  const timeoutsAnimacaoRotaRef = useRef({});
  useEffect(() => () => { Object.values(timeoutsAnimacaoRotaRef.current).forEach(clearTimeout); }, []);
  const reducedMotion = usePrefersReducedMotion();

  // Todas as cidades já posicionadas, de TODOS os reinos — uma rota pode
  // cruzar vários, então a colagem em cidade (ferramenta de rota) não fica
  // restrita ao reino que estiver em edição no momento.
  const todasCidades = useMemo(
    () => kingdoms.flatMap((k) => cidadesPosicionadas(k.cities).map((c) => ({ id: c.id, name: c.name, x: c.x, y: c.y }))),
    [kingdoms]
  );
  const aspectoMapa = MAPA_MUNDO.altura / MAPA_MUNDO.largura;
  // Rotas visíveis no modo atual (gm/jogador do app inteiro — mesmo
  // mecanismo de normalizarModo/CHAVE_MODO, não um estado próprio daqui).
  const rotasParaExibir = useMemo(() => rotasVisiveis(rotas, gm), [rotas, gm]);

  function dispararAnimacaoRota(id) {
    if (reducedMotion) return;
    setRotasAnimando((prev) => new Set(prev).add(id));
    clearTimeout(timeoutsAnimacaoRotaRef.current[id]);
    timeoutsAnimacaoRotaRef.current[id] = setTimeout(() => {
      setRotasAnimando((prev) => { const n = new Set(prev); n.delete(id); return n; });
    }, 1300);
  }
  function iniciarFerramentaRota() {
    setModoEdicao((m) => (m === "rota" ? null : "rota"));
    setRotaEditandoId(null);
    setRotaVisivelOriginal(true);
    setRotaSoMestreOriginal(false);
    setRotaNomeInput("");
    setRotaTipoInput(TIPO_ROTA_PADRAO);
    setRotaModoDesenho("pontos");
    setRotaDraftPontos([]);
  }
  function iniciarEdicaoRota(r) {
    setReinoEditandoId(null);
    setModoEdicao("rota");
    setRotaEditandoId(r.id);
    setRotaVisivelOriginal(r.visivel);
    setRotaSoMestreOriginal(r.soMestre);
    setRotaNomeInput(r.nome || "");
    setRotaTipoInput(r.tipo);
    setRotaModoDesenho("pontos");
    setRotaDraftPontos(r.pontos.map((p) => ({ ...p })));
  }
  function cancelarRota() {
    setModoEdicao(null);
    setRotaEditandoId(null);
    setRotaDraftPontos([]);
    setDesenhandoLivre(false);
    setTracoLivre([]);
  }
  function desfazerPontoRota() {
    setRotaDraftPontos((prev) => prev.slice(0, -1));
  }
  function concluirRota() {
    if (rotaDraftPontos.length < 2) return;
    const idsExistentes = new Set(rotas.filter((r) => r.id !== rotaEditandoId).map((r) => r.id));
    const nova = normalizarRota({
      id: rotaEditandoId || undefined,
      nome: rotaNomeInput,
      tipo: rotaTipoInput,
      pontos: rotaDraftPontos,
      visivel: rotaVisivelOriginal,
      soMestre: rotaSoMestreOriginal,
    }, idsExistentes);
    if (!nova) return;
    setRotas((prev) => {
      const existe = prev.some((r) => r.id === nova.id);
      return existe ? prev.map((r) => (r.id === nova.id ? nova : r)) : [...prev, nova];
    });
    dispararAnimacaoRota(nova.id);
    cancelarRota();
  }
  function alternarVisibilidadeRota(r) {
    setRotas((prev) => prev.map((x) => (x.id === r.id ? { ...x, visivel: !x.visivel } : x)));
    if (!r.visivel) dispararAnimacaoRota(r.id); // estava oculta, vai mostrar agora — toca a animação de novo
  }
  function excluirRota(r) {
    askConfirm(`Excluir a rota "${r.nome || "sem nome"}"? Essa ação não pode ser desfeita.`, () => {
      setRotas((prev) => prev.filter((x) => x.id !== r.id));
      if (rotaEditandoId === r.id) cancelarRota();
    });
  }

  const reinoEditando = reinoEditandoId ? kingdoms.find((k) => k.id === reinoEditandoId) : null;
  const reinoRecorte = recorteReinoId ? kingdoms.find((k) => k.id === recorteReinoId) : null;
  // Com uma ferramenta ativa (traçando/posicionando/rota), um clique em cima
  // do próprio território (ou de um pino) precisa virar ponto/posição, não
  // re-selecionar o reino — por isso os dois cliques abaixo checam isso antes
  // de agir e deixam o evento borbulhar pro onContainerClick quando for o
  // caso. "rota" não exige reino selecionado (a rota pode cruzar vários).
  const ferramentaAtiva = editando && !!modoEdicao && (modoEdicao === "rota" || !!reinoEditandoId);
  const recorte = reinoRecorte ? calcularRecorte(reinoRecorte.mapa?.poligono) : null;

  function pontoDoEvento(e) {
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
  }
  // Mesma composição scale+translate(centro) do CSS do contêiner (ver
  // calcularRecorte), pra posicionar a tooltip num tamanho fixo mesmo com
  // zoom ativo — sem isso ela cresceria/encolheria junto com o mapa.
  function paraTela([x, y]) {
    if (!recorte) return [x, y];
    return [
      (x - 0.5 + recorte.translateX / 100) * recorte.scale + 0.5,
      (y - 0.5 + recorte.translateY / 100) * recorte.scale + 0.5,
    ];
  }

  function selecionarReino(k) {
    if (editando) {
      setReinoEditandoId(k.id);
      setModoEdicao(null);
      setDraftPoligono(k.mapa?.poligono || []);
      setRecorteReinoId(null);
      return;
    }
    setRecorteReinoId(k.id);
  }
  function onPinoClick(k) {
    if (editando) return selecionarReino(k);
    onAbrirReino(k.id);
  }

  function onContainerClick(e) {
    if (!editando || !modoEdicao) return;
    if (modoEdicao !== "rota" && !reinoEditandoId) return;
    // Em "à mão livre" o traço inteiro já vem do arrasto (ver
    // onContainerPointerDown/Move/Up) — um clique simples aqui não deve
    // acrescentar outro ponto (spec: "Nesse modo o clique simples NÃO
    // adiciona ponto").
    if (modoEdicao === "rota" && rotaModoDesenho !== "pontos") return;
    const p = pontoDoEvento(e);
    if (modoEdicao === "tracando") setDraftPoligono((prev) => [...prev, p]);
    else if (modoEdicao === "posicionando") setPontoPendente(p);
    else if (modoEdicao === "rota") {
      const grudado = grudarNaCidade({ x: p[0], y: p[1] }, todasCidades, 0.025, aspectoMapa);
      setRotaDraftPontos((prev) => [...prev, grudado]);
    }
  }
  // "À mão livre": captura o traço cru enquanto o ponteiro está pressionado
  // e se movendo (pointer events, não mouse events, pra funcionar igual com
  // caneta/touch); ao soltar, simplifica (RDP) e cola as pontas nas cidades
  // próximas — o resultado vira pontos editáveis iguais aos do modo "Pontos".
  function onContainerPointerDown(e) {
    if (!editando || modoEdicao !== "rota" || rotaModoDesenho !== "maolivre") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = pontoDoEvento(e);
    setTracoLivre([{ x, y }]);
    setDesenhandoLivre(true);
  }
  function onContainerPointerMove(e) {
    if (!desenhandoLivre) return;
    const [x, y] = pontoDoEvento(e);
    setTracoLivre((prev) => [...prev, { x, y }]);
  }
  function onContainerPointerUp() {
    if (!desenhandoLivre) return;
    setDesenhandoLivre(false);
    const simplificado = simplificarTraco(tracoLivre, 0.004, aspectoMapa);
    if (simplificado.length >= 2) {
      const comExtremosColados = simplificado.map((p, i, arr) => (
        (i === 0 || i === arr.length - 1) ? grudarNaCidade(p, todasCidades, 0.025, aspectoMapa) : p
      ));
      setRotaDraftPontos(comExtremosColados);
    }
    setTracoLivre([]);
  }
  function fecharTracado() {
    if (draftPoligono.length < 3) return;
    setKingdoms((prev) => prev.map((k) => (
      k.id === reinoEditandoId ? { ...k, mapa: { cor: k.mapa?.cor || BRASS, poligono: draftPoligono } } : k
    )));
    setModoEdicao(null);
  }
  function confirmarCidade() {
    const nome = nomeCidadeInput.trim();
    if (!nome || !pontoPendente) return;
    const [x, y] = pontoPendente;
    setKingdoms((prev) => prev.map((k) => {
      if (k.id !== reinoEditandoId) return k;
      const cidades = k.cities || [];
      const idx = cidades.findIndex((c) => (c.name || "").trim().toLowerCase() === nome.toLowerCase());
      if (idx >= 0) {
        const novas = [...cidades];
        novas[idx] = { ...novas[idx], x, y };
        return { ...k, cities: novas };
      }
      const idsExistentes = new Set(cidades.map((c) => c.id).filter(Boolean));
      const base = slugificar(nome);
      let id = base, i = 2;
      while (idsExistentes.has(id)) id = `${base}_${i++}`;
      return { ...k, cities: [...cidades, { id, name: nome, resumo: "", x, y, capital: false }] };
    }));
    setPontoPendente(null);
    setNomeCidadeInput("");
  }

  // Arrastar um marcador já posicionado: ouve o ponteiro na window enquanto
  // durar o gesto, independente de onde ele saiu do marcador.
  useEffect(() => {
    if (!arrastando) return;
    function onMove(e) {
      const [x, y] = pontoDoEvento(e);
      setKingdoms((prev) => prev.map((k) => (
        k.id !== reinoEditandoId ? k : { ...k, cities: k.cities.map((c) => (c.id === arrastando ? { ...c, x, y } : c)) }
      )));
    }
    function onUp() { setArrastando(null); }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrastando, reinoEditandoId]);

  // Arrastar um ponto já colocado na rota em construção — mesmo padrão do
  // arrasto de cidade acima; cola na cidade mais próxima ao soltar, se tiver
  // uma dentro do raio.
  useEffect(() => {
    if (arrastandoPontoRotaIdx === null) return;
    function onMove(e) {
      const [x, y] = pontoDoEvento(e);
      setRotaDraftPontos((prev) => prev.map((p, i) => (i === arrastandoPontoRotaIdx ? { x, y } : p)));
    }
    function onUp(e) {
      const [x, y] = pontoDoEvento(e);
      const grudado = grudarNaCidade({ x, y }, todasCidades, 0.025, aspectoMapa);
      setRotaDraftPontos((prev) => prev.map((p, i) => (i === arrastandoPontoRotaIdx ? grudado : p)));
      setArrastandoPontoRotaIdx(null);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrastandoPontoRotaIdx, todasCidades, aspectoMapa]);

  const aspect = `${MAPA_MUNDO.largura} / ${MAPA_MUNDO.altura}`;
  const transformEstilo = recorte
    ? { transform: `scale(${recorte.scale}) translate(${recorte.translateX}%, ${recorte.translateY}%)`, transition: "transform 0.4s ease" }
    : { transform: "none", transition: "transform 0.4s ease" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>Tamanho do texto no mapa:</span>
        <Btn variant="ghost" onClick={() => mudarTamanhoTooltip(-1)} disabled={tamanhoTooltipIdx === 0} style={{ padding: "3px 9px" }}>
          A-
        </Btn>
        <span style={{ fontSize: 11, color: PARCHMENT, fontFamily: "'IBM Plex Mono', monospace", minWidth: 14, textAlign: "center" }}>
          {tamanhoTooltip.label}
        </span>
        <Btn variant="ghost" onClick={() => mudarTamanhoTooltip(1)} disabled={tamanhoTooltipIdx === TAMANHOS_TOOLTIP_MAPA.length - 1} style={{ padding: "3px 9px" }}>
          A+
        </Btn>
      </div>
      <div
        ref={containerRef} onClick={onContainerClick}
        onPointerDown={onContainerPointerDown} onPointerMove={onContainerPointerMove} onPointerUp={onContainerPointerUp}
        style={{
          position: "relative", borderRadius: 8, overflow: "hidden", border: `1px solid ${LINE}`, marginBottom: 12,
          aspectRatio: aspect, background: "#00000010",
          cursor: editando && modoEdicao ? "crosshair" : "default",
          ...(editando && modoEdicao === "rota" && rotaModoDesenho === "maolivre" ? { touchAction: "none", userSelect: "none" } : {}),
        }}
      >
        <div style={{ position: "absolute", inset: 0, ...transformEstilo }}>
          <img
            src={assetUrl(MAPA_MUNDO.imagem)} alt="Mapa do continente com os seis reinos"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }}
          />
          {/* viewBox é um quadrado unitário (0 a 1), mas o contêiner não é quadrado
              (segue a proporção real da imagem via aspectRatio no CSS) — então
              precisa de preserveAspectRatio="none" pra esticar sem letterbox e
              coincidir com a conta de clique (fração simples de largura/altura). */}
          <svg viewBox="0 0 1 1" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
            {kingdoms.map((k) => {
              const poligono = k.mapa?.poligono;
              if (!poligono || poligono.length < 3) return null;
              const cor = k.mapa.cor || BRASS;
              const emFoco = hover?.reinoId === k.id || reinoEditandoId === k.id;
              return (
                <polygon
                  key={k.id}
                  points={poligono.map(([x, y]) => `${x},${y}`).join(" ")}
                  fill={cor} fillOpacity={emFoco ? 0.22 : 0.12} stroke={cor} strokeWidth={0.0035}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => {
                    const bbox = bboxPoligono(poligono);
                    setHover({ reinoId: k.id, nome: k.name, descricao: k.description, ponto: [(bbox.minX + bbox.maxX) / 2, (bbox.minY + bbox.maxY) / 2] });
                  }}
                  onMouseLeave={() => setHover((h) => (h?.reinoId === k.id ? null : h))}
                  onClick={(e) => { if (ferramentaAtiva) return; e.stopPropagation(); selecionarReino(k); }}
                />
              );
            })}
            {modoEdicao === "tracando" && draftPoligono.length > 0 && (
              <g pointerEvents="none">
                {draftPoligono.length > 1 && (
                  <polyline points={draftPoligono.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke={BRASS_BRIGHT} strokeWidth={0.003} />
                )}
                {draftPoligono.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={0.006} fill={BRASS_BRIGHT} />)}
              </g>
            )}
          </svg>

          {/* Esta <svg> fica POR CIMA da dos territórios e cobre o mapa todo:
              sem pointerEvents "none" ela engolia o clique nos reinos (o zoom
              não abria). Só os pontos editáveis da rota voltam a receber
              ponteiro (pointerEvents "auto" neles).
              Rotas do mapa (ver rotasMapa.js) — cruzam reinos, então ficam numa
              <svg> própria, com viewBox em PIXELS (MAPA_MUNDO.largura x altura) em
              vez do 0-a-1 do svg de cima: caminhoSuave devolve o "d" do <path> em
              pixels, pra não ficar com o traço fino/grosso desproporcional numa
              imagem não quadrada (ver nota no topo de rotasMapa.js). */}
          <svg
            viewBox={`0 0 ${MAPA_MUNDO.largura} ${MAPA_MUNDO.altura}`} preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <g pointerEvents="none">
              {rotasParaExibir.filter((r) => r.id !== rotaEditandoId).map((r) => (
                <RotaRevealPath key={r.id} rota={r} d={caminhoSuave(r.pontos)} animando={rotasAnimando.has(r.id)} />
              ))}
              {modoEdicao === "rota" && rotaDraftPontos.length > 1 && (() => {
                const estiloDraft = ESTILO_ROTA[rotaTipoInput] || ESTILO_ROTA[TIPO_ROTA_PADRAO];
                const dDraft = caminhoSuave(rotaDraftPontos);
                return rotaTipoInput === "ferrovia" ? (
                  <>
                    <path d={dDraft} fill="none" stroke={estiloDraft.corBase} strokeWidth={estiloDraft.larguraBase} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
                    <path d={dDraft} fill="none" stroke={estiloDraft.corTopo} strokeWidth={estiloDraft.larguraTopo} strokeDasharray={estiloDraft.tracejadoTopo} strokeLinecap="round" opacity={0.85} />
                  </>
                ) : (
                  <path d={dDraft} fill="none" stroke={estiloDraft.cor} strokeWidth={estiloDraft.largura} strokeDasharray={estiloDraft.tracejado} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
                );
              })()}
            </g>
            {/* Pontos editáveis da rota em construção — círculo numerado de raio 11
                (unidades do viewBox) sobre o traço; arrastar move (ver o useEffect
                de arrastandoPontoRotaIdx), duplo clique remove. onClick também
                precisa de stopPropagation: um pointerdown/dblclick aqui ainda
                deixa o evento "click" do navegador (que dispara em cada clique
                da sequência do duplo clique, e de novo ao soltar um arrasto)
                borbulhar pro onContainerClick do mapa e adicionar um ponto novo
                sem querer — sem isso, arrastar ou apagar um ponto cria outro. */}
            {modoEdicao === "rota" && rotaDraftPontos.map((p, i) => (
              <g
                key={i}
                transform={`translate(${p.x * MAPA_MUNDO.largura}, ${p.y * MAPA_MUNDO.altura})`}
                onPointerDown={(e) => { e.stopPropagation(); setArrastandoPontoRotaIdx(i); }}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => { e.stopPropagation(); setRotaDraftPontos((prev) => prev.filter((_, idx) => idx !== i)); }}
                style={{ cursor: "grab", pointerEvents: "auto" }}
              >
                <circle r={11} fill={p.cidadeId ? BRASS_BRIGHT : PURPLE} stroke="#F3E9D2" strokeWidth={2} />
                <text textAnchor="middle" dominantBaseline="central" fontSize={10.5} fontFamily="'IBM Plex Mono', monospace" fill="#F3E9D2">{i + 1}</text>
              </g>
            ))}
          </svg>

          {/* Nome do reino no centro do território — só na visão do mundo (sem recorte ativo pra outro reino). */}
          {!recorteReinoId && kingdoms.map((k) => {
            const bbox = bboxPoligono(k.mapa?.poligono);
            if (!bbox) return null;
            return (
              <div
                key={k.id} style={{
                  position: "absolute", ...paraPercentual([(bbox.minX + bbox.maxX) / 2, (bbox.minY + bbox.maxY) / 2]),
                  transform: "translate(-50%, -50%)", pointerEvents: "none", textAlign: "center",
                  fontFamily: "'Cinzel', serif", fontSize: "clamp(10px, 1.4vw, 14px)", color: PARCHMENT,
                  textShadow: "0 1px 3px #F3E9D2CC, 0 0 2px #F3E9D2", fontWeight: 700,
                }}
              >
                {k.name}
              </div>
            );
          })}

          {/* Pinos de sempre — somem durante o recorte pra não disputar espaço com as cidades. */}
          {!recorteReinoId && kingdoms.map((k) => {
            const pino = MAPA_MUNDO.pinos[k.id];
            if (!pino) return null;
            const ativo = k.id === reinoAbertoId || k.id === reinoEditandoId;
            return (
              <button
                key={k.id} onClick={(e) => { if (ferramentaAtiva) return; e.stopPropagation(); onPinoClick(k); }} aria-label={`Abrir ${k.name}`}
                style={{
                  position: "absolute", left: `${pino.x}%`, top: `${pino.y}%`, transform: "translate(-50%, -50%)",
                  padding: "3px 8px", borderRadius: 14, cursor: "pointer", whiteSpace: "nowrap",
                  border: `1.5px solid ${ativo ? "#F0D98C" : "#FFFFFFAA"}`, background: ativo ? PURPLE : "#2B2116CC",
                  color: "#F3E9D2", fontFamily: "'Cinzel', serif", fontSize: "clamp(9px, 1.3vw, 12.5px)", boxShadow: "0 1px 4px #00000080",
                }}
              >
                {k.name}
              </button>
            );
          })}

          {/* Cidades posicionadas do reino em recorte, ou do reino sendo editado (pra poder posicionar/arrastar vendo o resultado). */}
          {(reinoRecorte || reinoEditando) && cidadesPosicionadas((reinoRecorte || reinoEditando).cities).map((c) => {
            const reinoDaCidade = reinoRecorte || reinoEditando;
            return (
              <div key={c.id} style={{ position: "absolute", ...paraPercentual([c.x, c.y]), transform: "translate(-50%, -50%)" }}>
                <button
                  onPointerDown={(e) => { if (editando && reinoEditandoId === reinoDaCidade.id) { e.stopPropagation(); setArrastando(c.id); } }}
                  onClick={(e) => {
                    if (ferramentaAtiva && reinoEditandoId === reinoDaCidade.id) return; // deixa borbulhar pro traçar/posicionar
                    e.stopPropagation();
                    if (editando && reinoEditandoId === reinoDaCidade.id) return;
                    setHover(null);
                    setPontoPendente(null);
                    onAbrirCidade(reinoDaCidade, c);
                  }}
                  onMouseEnter={() => setHover({ reinoId: `cidade-${c.id}`, nome: c.name, descricao: c.resumo, ponto: [c.x, c.y] })}
                  onMouseLeave={() => setHover((h) => (h?.reinoId === `cidade-${c.id}` ? null : h))}
                  style={{
                    display: "flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 10, whiteSpace: "nowrap",
                    border: `1px solid ${c.capital ? "#F0D98C" : "#FFFFFFCC"}`, background: c.capital ? PURPLE : "#2B2116DD",
                    color: "#F3E9D2", fontFamily: "'Cinzel', serif", fontSize: "clamp(8px, 1.1vw, 11px)", cursor: editando ? "grab" : "pointer",
                    boxShadow: "0 1px 3px #00000080",
                  }}
                >
                  {c.capital && <Crown size={9} />}
                  {c.name}
                </button>
                {editando && reinoEditandoId === reinoDaCidade.id && (
                  <button
                    onClick={(e) => { e.stopPropagation(); removeCity(reinoDaCidade.id, reinoDaCidade.cities.findIndex((x) => x.id === c.id), c); }}
                    title={`Remover ${c.name} do mapa`}
                    style={{ position: "absolute", top: -6, right: -6, width: 15, height: 15, borderRadius: "50%", background: EMBER, border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}
                  >
                    <X size={9} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {hover && (() => {
          const [sx, sy] = paraTela(hover.ponto);
          return (
            <div style={{
              position: "absolute", left: `${sx * 100}%`, top: `${sy * 100}%`, transform: "translate(-50%, -130%)",
              pointerEvents: "none", zIndex: 20, background: PANEL, border: `1px solid ${LINE}`, borderRadius: 6,
              padding: "6px 10px", boxShadow: "0 2px 10px #00000060", maxWidth: tamanhoTooltip.largura,
            }}>
              <div style={{ fontFamily: "'Cinzel', serif", fontSize: tamanhoTooltip.titulo, color: BRASS_BRIGHT }}>{hover.nome}</div>
              {hover.descricao && <div style={{ fontSize: tamanhoTooltip.texto, color: MUTED, lineHeight: 1.4, marginTop: 2 }}>{hover.descricao}</div>}
            </div>
          );
        })()}

        {recorteReinoId && (
          <Btn variant="ghost" onClick={() => setRecorteReinoId(null)} style={{ position: "absolute", top: 8, left: 8, background: "#2B2116CC", color: "#F3E9D2", zIndex: 10 }}>
            <ChevronLeft size={13} /> Voltar ao mundo
          </Btn>
        )}

        {editando && pontoPendente && (
          <div style={{
            position: "absolute", ...paraPercentual(pontoPendente), transform: "translate(-50%, 8px)", zIndex: 30,
            background: PANEL, border: `1px solid ${LINE}`, borderRadius: 6, padding: 8, boxShadow: "0 2px 10px #00000060", width: 190,
          }} onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus value={nomeCidadeInput} onChange={(e) => setNomeCidadeInput(e.target.value)}
              placeholder="Nome da cidade" style={{ ...inputStyle, fontSize: 12, padding: "5px 8px", marginBottom: 6 }}
              onKeyDown={(e) => { if (e.key === "Enter") confirmarCidade(); if (e.key === "Escape") { setPontoPendente(null); setNomeCidadeInput(""); } }}
            />
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              <Btn variant="ghost" onClick={() => { setPontoPendente(null); setNomeCidadeInput(""); }}><X size={12} /></Btn>
              <Btn variant="primary" onClick={confirmarCidade}><Check size={12} /></Btn>
            </div>
          </div>
        )}
      </div>

      {editando && (
        <div style={{ ...cardBox, marginBottom: 14 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: BRASS, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 }}>
            Modo de edição do mapa
          </div>
          {!reinoEditando && modoEdicao !== "rota" && (
            <p style={{ fontSize: 12.5, color: MUTED, margin: "0 0 8px" }}>
              Clique num reino (pino ou território) pra editar o mapa dele, ou trace uma rota abaixo (rotas cruzam reinos — não precisa escolher um).
            </p>
          )}
          {reinoEditando && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT }}>{reinoEditando.name}</span>
              <Btn
                variant={modoEdicao === "tracando" ? "primary" : "default"}
                onClick={() => setModoEdicao(modoEdicao === "tracando" ? null : "tracando")}
              >
                <MapIcon size={13} /> Traçar fronteira
              </Btn>
              {modoEdicao === "tracando" && (
                <>
                  <Btn variant="ghost" onClick={() => setDraftPoligono((prev) => prev.slice(0, -1))} disabled={draftPoligono.length === 0}>
                    <ChevronLeft size={13} /> Desfazer último ponto
                  </Btn>
                  <Btn variant="primary" onClick={fecharTracado} disabled={draftPoligono.length < 3}>
                    <Check size={13} /> Fechar traçado ({draftPoligono.length} pontos)
                  </Btn>
                </>
              )}
              <Btn
                variant={modoEdicao === "posicionando" ? "primary" : "default"}
                onClick={() => setModoEdicao(modoEdicao === "posicionando" ? null : "posicionando")}
              >
                <Plus size={13} /> Posicionar cidade
              </Btn>
              <Btn variant="ghost" onClick={() => { setReinoEditandoId(null); setModoEdicao(null); setDraftPoligono([]); }}>
                <X size={13} /> Sair deste reino
              </Btn>
            </div>
          )}
          {reinoEditando && modoEdicao === "tracando" && (
            <p style={{ fontSize: 11, color: MUTED, margin: "8px 0 0" }}>Clique no mapa pra acrescentar um ponto à fronteira. Precisa de pelo menos 3 pontos pra fechar.</p>
          )}
          {reinoEditando && modoEdicao === "posicionando" && (
            <p style={{ fontSize: 11, color: MUTED, margin: "8px 0 0" }}>Clique no mapa onde fica a cidade e digite o nome (se já existir na lista, só reposiciona).</p>
          )}
          {reinoEditando && !modoEdicao && (
            <p style={{ fontSize: 11, color: MUTED, margin: "8px 0 0" }}>Arraste um marcador de cidade já posicionado pra mover, ou use o × pra remover.</p>
          )}

          {/* Rotas são dado do MUNDO (cruzam reinos — ver rotasMapa.js), então a
              ferramenta fica disponível sempre que `editando`, com ou sem um
              reino escolhido (diferente de Traçar fronteira/Posicionar cidade). */}
          <div style={{ marginTop: reinoEditando ? 10 : 0, paddingTop: reinoEditando ? 10 : 0, borderTop: reinoEditando ? `1px solid ${LINE}` : "none" }}>
            <Btn variant={modoEdicao === "rota" ? "primary" : "default"} onClick={iniciarFerramentaRota}>
              <Route size={13} /> Traçar rota
            </Btn>
          </div>

          {modoEdicao === "rota" && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${LINE}` }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <input
                  value={rotaNomeInput} onChange={(e) => setRotaNomeInput(e.target.value)}
                  placeholder="Nome da rota" style={{ ...inputStyle, fontSize: 12.5, padding: "5px 9px", width: 180 }}
                />
                {TIPOS_ROTA.map((t) => (
                  <Btn key={t} variant={rotaTipoInput === t ? "primary" : "default"} onClick={() => setRotaTipoInput(t)}>
                    {t === "terrestre" ? "Terrestre" : t === "ferrovia" ? "Ferrovia" : "Marítima"}
                  </Btn>
                ))}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <Btn variant={rotaModoDesenho === "pontos" ? "primary" : "default"} onClick={() => setRotaModoDesenho("pontos")}>
                  Pontos
                </Btn>
                <Btn variant={rotaModoDesenho === "maolivre" ? "primary" : "default"} onClick={() => setRotaModoDesenho("maolivre")}>
                  À mão livre
                </Btn>
                <span style={{ fontSize: 11.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>
                  {rotaDraftPontos.length} ponto{rotaDraftPontos.length === 1 ? "" : "s"}
                </span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <Btn variant="ghost" onClick={desfazerPontoRota} disabled={rotaDraftPontos.length === 0}>
                  <ChevronLeft size={13} /> Desfazer ponto
                </Btn>
                <Btn variant="primary" onClick={concluirRota} disabled={rotaDraftPontos.length < 2}>
                  <Check size={13} /> Concluir
                </Btn>
                <Btn variant="ghost" onClick={cancelarRota}>
                  <X size={13} /> Cancelar
                </Btn>
              </div>
              <p style={{ fontSize: 11, color: MUTED, margin: "8px 0 0" }}>
                {rotaModoDesenho === "pontos"
                  ? "Clique no mapa pra acrescentar um ponto; clicar numa cidade cola o ponto nela. Arraste um ponto pra mover, dois cliques pra remover."
                  : "Segure e arraste no mapa pra desenhar o traço; ao soltar ele vira pontos editáveis (arrastar move, dois cliques remove)."}
              </p>
            </div>
          )}

          <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${LINE}` }}>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: MUTED, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
              Rotas do mapa ({rotas.length})
            </div>
            {rotas.length === 0 && <p style={{ fontSize: 11.5, color: MUTED, margin: 0 }}>Nenhuma rota traçada ainda.</p>}
            {rotas.map((r) => (
              <div key={r.id} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", padding: "5px 0", borderBottom: `1px solid ${LINE}` }}>
                <span style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, color: PARCHMENT }}>{r.nome || "(sem nome)"}</span>
                <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase" }}>{r.tipo}</span>
                {rotuloRota(r, todasCidades) && <span style={{ fontSize: 11, color: MUTED }}>{rotuloRota(r, todasCidades)}</span>}
                {r.soMestre && <span style={{ fontSize: 10, color: EMBER, fontFamily: "'IBM Plex Mono', monospace" }}>só mestre</span>}
                <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
                  <Btn variant="ghost" onClick={() => alternarVisibilidadeRota(r)}>
                    {r.visivel ? <><EyeOff size={12} /> Ocultar</> : <><Eye size={12} /> Mostrar</>}
                  </Btn>
                  <Btn variant="ghost" onClick={() => iniciarEdicaoRota(r)}><Pencil size={12} /> Editar</Btn>
                  <Btn variant="ghost" onClick={() => excluirRota(r)}><Trash2 size={12} /> Excluir</Btn>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Exportado (além do default App) só pra teste de render — ver mapaMundo.test.js.
// Página de uma cidade (sub-tela da aba Mundo, mesmo espírito da ficha de
// personagem como sub-tela de Personagens). Três abas — Visão geral,
// Distritos, Pessoas de interesse — tudo editável direto (sem modo de
// edição separado, igual as "Anotações do reino"). `reinoId`/`cidadeId` (não
// os objetos em si) garantem que a página sempre lê o dado mais recente de
// `kingdoms`, mesmo depois de uma edição. Exportado só pra teste de render.
export function CidadePaginaView({ kingdoms, setKingdoms, reinoId, cidadeId, abaInicial, characters, askConfirm, onVoltarMundo, onVoltarReino, onAbrirFicha }) {
  const [aba, setAba] = useState(abaInicial || "geral");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  const reino = kingdoms.find((k) => k.id === reinoId) || null;
  const cidade = reino ? (reino.cities || []).find((c) => c.id === cidadeId) || null : null;

  function atualizarCidade(patch) {
    setKingdoms((prev) => prev.map((k) => (
      k.id !== reinoId ? k : { ...k, cities: (k.cities || []).map((c) => (c.id === cidadeId ? { ...c, ...patch } : c)) }
    )));
  }
  function addDistrito() {
    atualizarCidade({ distritos: [...(cidade.distritos || []), { id: `distrito_${Date.now()}`, nome: "", descricao: "", notas: "" }] });
  }
  function updateDistrito(id, key, value) {
    atualizarCidade({ distritos: (cidade.distritos || []).map((d) => (d.id === id ? { ...d, [key]: value } : d)) });
  }
  function removeDistrito(id, nome) {
    askConfirm(`Remover o distrito "${nome || "sem nome"}"? Essa ação não pode ser desfeita.`, () => {
      atualizarCidade({ distritos: (cidade.distritos || []).filter((d) => d.id !== id) });
    });
  }
  function addPessoa() {
    atualizarCidade({ pessoas: [...(cidade.pessoas || []), { id: `pessoa_${Date.now()}`, nome: "", papel: "", descricao: "", faccao: "", imageUrl: "", personagemId: "" }] });
  }
  function updatePessoa(id, key, value) {
    atualizarCidade({ pessoas: (cidade.pessoas || []).map((p) => (p.id === id ? { ...p, [key]: value } : p)) });
  }
  function removePessoa(id, nome) {
    askConfirm(`Remover "${nome || "essa pessoa"}" da lista? Essa ação não pode ser desfeita.`, () => {
      atualizarCidade({ pessoas: (cidade.pessoas || []).filter((p) => p.id !== id) });
    });
  }
  async function handlePickImage(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !cidade) return;
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadPortrait(file, cidade.id);
      atualizarCidade({ imageUrl: url });
    } catch (err) {
      setUploadError(err.message || "Falha ao enviar a imagem.");
    } finally {
      setUploading(false);
    }
  }
  function handleRemoveImage() {
    removePortrait(cidade.imageUrl); // best-effort, não bloqueia a UI
    atualizarCidade({ imageUrl: "" });
  }

  if (!reino || !cidade) {
    return (
      <div>
        <p style={{ color: MUTED, fontSize: 13 }}>Essa cidade não existe mais.</p>
        <Btn onClick={onVoltarMundo}><ChevronLeft size={14} /> Voltar ao Mundo</Btn>
      </div>
    );
  }

  const distritos = cidade.distritos || [];
  const pessoas = cidade.pessoas || [];
  const temResumo = !!(cidade.resumo && cidade.resumo.trim());
  const temVisaoGeral = !!(cidade.visaoGeral && cidade.visaoGeral.trim());
  const abas = [
    { id: "geral", label: "Visão geral" },
    { id: "distritos", label: `Distritos (${distritos.length})` },
    { id: "pessoas", label: `Pessoas de interesse (${pessoas.length})` },
  ];

  return (
    <div>
      {/* Mundo > Katalão > Frontier — cada nível clicável, menos o atual. */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10, fontSize: 12, flexWrap: "wrap", fontFamily: "'IBM Plex Mono', monospace" }}>
        <button onClick={onVoltarMundo} style={{ background: "transparent", border: "none", color: BRASS, cursor: "pointer", padding: 0 }}>Mundo</button>
        <ChevronRight size={11} color={MUTED} />
        <button onClick={onVoltarReino} style={{ background: "transparent", border: "none", color: BRASS, cursor: "pointer", padding: 0 }}>{reino.name}</button>
        <ChevronRight size={11} color={MUTED} />
        <span style={{ color: PARCHMENT }}>{cidade.name}</span>
      </div>

      {/* Barra roxa, mesmo estilo do cabeçalho da ficha de personagem. */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderRadius: 8,
        background: `linear-gradient(100deg, ${PURPLE} 0%, ${PURPLE_LIGHT} 100%)`, marginBottom: 16,
      }}>
        <button onClick={onVoltarReino} title="Voltar" style={{ background: "transparent", border: "none", cursor: "pointer", color: PURPLE_TEXT, display: "flex" }}>
          <ChevronLeft size={18} />
        </button>
        <div style={{ textAlign: "center" }}>
          <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 18, color: "#F0D98C", margin: 0, letterSpacing: 1 }}>{cidade.name}</h2>
          <div style={{ fontSize: 10.5, color: `${PURPLE_TEXT}AA`, fontFamily: "'IBM Plex Mono', monospace" }}>{reino.name}</div>
        </div>
        <div style={{ width: 18 }} />
      </div>

      {/* Nota informativa, não aviso de erro: essa cidade só ainda não ganhou
          um dossiê rico (texto longo, mapa de distritos, forças, NPCs) — o
          essencial abaixo já é editável normalmente, sem limitação nenhuma. */}
      {!CIDADE_INFO[cidade.id] && (
        <p style={{ fontSize: 11.5, color: MUTED, margin: "0 0 10px" }}>
          Ponto de partida desta cidade — edite o que quiser abaixo. (Um dossiê completo, com visão geral rica, distritos e NPCs, é opcional e pode ser adicionado depois.)
        </p>
      )}

      <SubAbas abas={abas} ativa={aba} setAtiva={setAba} />

      {aba === "geral" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 16, alignItems: "start" }}>
          <div>
            <Field label="Epígrafe (frase curta sob o nome da cidade)">
              <input style={inputStyle} value={cidade.subtitulo || ""} onChange={(e) => atualizarCidade({ subtitulo: e.target.value })} placeholder="ex: A cidade sem lugar para quem chega" />
            </Field>
            <Field label="Resumo curto (aparece no modal do mapa e no hover)">
              <textarea style={{ ...inputStyle, minHeight: 50, resize: "vertical" }} value={cidade.resumo || ""} onChange={(e) => atualizarCidade({ resumo: e.target.value })} />
            </Field>
            <Field label="Visão geral">
              {/* Nunca pode aparecer vazia quando a cidade tem algum texto: se
                  `visaoGeral` ainda não foi escrita, mostra o `resumo` como
                  corpo (deixa claro que é o resumo, não um texto "perdido");
                  se os dois existem, resumo vem como parágrafo de abertura. */}
              {(temResumo || temVisaoGeral) ? (
                <div style={{ ...cardBox, marginBottom: 10 }}>
                  {temResumo && (
                    <p style={{ margin: temVisaoGeral ? "0 0 10px" : 0, fontSize: 14, lineHeight: 1.6, color: PARCHMENT }}>{cidade.resumo}</p>
                  )}
                  {temVisaoGeral && (
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: PARCHMENT, whiteSpace: "pre-wrap" }}>{cidade.visaoGeral}</p>
                  )}
                  {temResumo && !temVisaoGeral && (
                    <p style={{ margin: "8px 0 0", fontSize: 11.5, color: MUTED, fontStyle: "italic" }}>
                      Mostrando o resumo curto enquanto a Visão geral não é preenchida — escreva abaixo pra ter um texto próprio.
                    </p>
                  )}
                </div>
              ) : (
                <div style={{ ...cardBox, marginBottom: 10 }}>
                  <p style={{ margin: 0, fontSize: 13, color: MUTED }}>Nenhum texto ainda — escreva um resumo curto acima ou uma visão geral completa abaixo.</p>
                </div>
              )}
              <textarea
                style={{ ...inputStyle, minHeight: 140, resize: "vertical" }} value={cidade.visaoGeral || ""}
                placeholder="Escreva aqui uma visão geral mais longa (enquanto isso, o resumo curto acima aparece sozinho)."
                onChange={(e) => atualizarCidade({ visaoGeral: e.target.value })}
              />
            </Field>
            {cidade.link && (
              <div style={{ marginTop: 10 }}>
                <Btn variant="ghost" href={assetUrl(cidade.link)} target="_blank" rel="noopener" style={{ padding: "4px 8px", fontSize: 11 }}>
                  <ExternalLink size={12} /> Abrir guia dos jogadores numa página separada
                </Btn>
              </div>
            )}
          </div>
          <div style={{ width: 160 }}>
            <div style={{ width: 160, aspectRatio: "1", borderRadius: 8, background: PANEL_2, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 8 }}>
              {cidade.imageUrl ? (
                <img src={cidade.imageUrl} alt={cidade.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { e.target.style.display = "none"; }} />
              ) : (
                <Landmark size={30} color={MUTED} />
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePickImage} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Btn onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                <Upload size={12} /> {uploading ? "Enviando..." : "Enviar imagem"}
              </Btn>
              {cidade.imageUrl && <Btn variant="ghost" onClick={handleRemoveImage}><X size={12} /> Remover</Btn>}
            </div>
            {uploadError && <p style={{ color: EMBER, fontSize: 11, margin: "6px 0 0" }}>{uploadError}</p>}
          </div>
        </div>
      )}

      {aba === "distritos" && (
        <div>
          {distritos.length === 0 && (
            <div style={{ ...cardBox, textAlign: "center", marginBottom: 12 }}>
              <p style={{ margin: "0 0 10px", fontSize: 13, color: MUTED }}>Nenhum distrito cadastrado ainda — distritos ajudam a organizar bairros, zonas ou pontos notáveis da cidade.</p>
              <Btn variant="primary" onClick={addDistrito}><Plus size={13} /> Adicionar distrito</Btn>
            </div>
          )}
          {distritos.length > 0 && (
            <>
              <div style={{ display: "grid", gap: 10, marginBottom: 12 }}>
                {distritos.map((d) => (
                  <div key={d.id} style={cardBox}>
                    <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                      <input style={{ ...inputStyle, fontWeight: 700 }} placeholder="Nome do distrito" value={d.nome || ""} onChange={(e) => updateDistrito(d.id, "nome", e.target.value)} />
                      <Btn variant="ghost" onClick={() => removeDistrito(d.id, d.nome)} aria-label={`Remover ${d.nome || "distrito"}`}><X size={13} /></Btn>
                    </div>
                    <textarea style={{ ...inputStyle, minHeight: 50, resize: "vertical", marginBottom: 8 }} placeholder="Descrição" value={d.descricao || ""} onChange={(e) => updateDistrito(d.id, "descricao", e.target.value)} />
                    <textarea style={{ ...inputStyle, minHeight: 40, resize: "vertical" }} placeholder="Notas (referência própria, ex: do mestre)" value={d.notas || ""} onChange={(e) => updateDistrito(d.id, "notas", e.target.value)} />
                  </div>
                ))}
              </div>
              <Btn onClick={addDistrito}><Plus size={13} /> Adicionar distrito</Btn>
            </>
          )}
        </div>
      )}

      {aba === "pessoas" && (
        <div>
          {pessoas.length === 0 && (
            <div style={{ ...cardBox, textAlign: "center", marginBottom: 12 }}>
              <p style={{ margin: "0 0 10px", fontSize: 13, color: MUTED }}>Nenhuma pessoa de interesse cadastrada ainda — não precisa de ficha completa, é só um registro leve (nome, papel, descrição).</p>
              <Btn variant="primary" onClick={addPessoa}><Plus size={13} /> Adicionar pessoa</Btn>
            </div>
          )}
          {pessoas.length > 0 && (
            <>
              <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", marginBottom: 12 }}>
                {pessoas.map((p) => {
                  const vinculado = personagemDaPessoa(p, characters);
                  return (
                    <div key={p.id} style={cardBox}>
                      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                        <input style={{ ...inputStyle, fontWeight: 700 }} placeholder="Nome" value={p.nome || ""} onChange={(e) => updatePessoa(p.id, "nome", e.target.value)} />
                        <Btn variant="ghost" onClick={() => removePessoa(p.id, p.nome)} aria-label={`Remover ${p.nome || "pessoa"}`}><X size={13} /></Btn>
                      </div>
                      <input style={{ ...inputStyle, marginBottom: 6 }} placeholder="Papel (ex: Chefe da Casa Brennard)" value={p.papel || ""} onChange={(e) => updatePessoa(p.id, "papel", e.target.value)} />
                      <input style={{ ...inputStyle, marginBottom: 6 }} placeholder="Facção" value={p.faccao || ""} onChange={(e) => updatePessoa(p.id, "faccao", e.target.value)} />
                      <textarea style={{ ...inputStyle, minHeight: 50, resize: "vertical", marginBottom: 6 }} placeholder="Descrição" value={p.descricao || ""} onChange={(e) => updatePessoa(p.id, "descricao", e.target.value)} />
                      <input style={{ ...inputStyle, marginBottom: 6 }} placeholder="URL da imagem (opcional)" value={p.imageUrl || ""} onChange={(e) => updatePessoa(p.id, "imageUrl", e.target.value)} />
                      <Field label="Vincular a um personagem (opcional)">
                        <select style={inputStyle} value={p.personagemId || ""} onChange={(e) => updatePessoa(p.id, "personagemId", e.target.value)}>
                          <option value="">— nenhum —</option>
                          {(characters || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </Field>
                      {vinculado && (
                        <Btn onClick={() => onAbrirFicha(vinculado.id)} style={{ marginTop: 8, width: "100%", justifyContent: "center" }}>
                          <Users size={13} /> Abrir ficha
                        </Btn>
                      )}
                    </div>
                  );
                })}
              </div>
              <Btn onClick={addPessoa}><Plus size={13} /> Adicionar pessoa</Btn>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function WorldView({ kingdoms, setKingdoms, askConfirm, gm, characters, cidadesOverrides, setCidadesOverrides, pessoasOverrides, setPessoasOverrides, npcsOverrides, onEditarCampoNpc, onRestaurarCampoNpc, onAbrirFicha, rotas, setRotas, gods, sagas, onAbrirDeuses, onAbrirSagas }) {
  // "Mapa" é a visão de sempre (mapa interativo + detalhe de reino/cidade);
  // "Árvore" é uma segunda visão, só leitura+navegação, com a hierarquia
  // inteira do mundo (ver ArvoreMundoView/arvoreMundo.js) — não duplica
  // nenhum dado, só lê kingdoms/gods/characters/sagas já carregados aqui.
  const [visaoMundo, setVisaoMundo] = useState("mapa");
  const [reinoId, setReinoId] = useState(null);
  const [abaReino, setAbaReino] = useState("geral");
  const [cidadeId, setCidadeId] = useState(null);
  const [popup, setPopup] = useState(null);
  const [newCity, setNewCity] = useState({});
  const [editandoMapa, setEditandoMapa] = useState(false);
  const [filtroRelacao, setFiltroRelacao] = useState("todos");
  const [genealogiasAbertas, setGenealogiasAbertas] = useState({});
  // Guardam só os ids (não os objetos) — assim sempre leem o dado mais
  // recente de `kingdoms`, mesmo depois de uma edição na própria página.
  const [cidadeMapaAberta, setCidadeMapaAberta] = useState(null); // { reinoId, cidadeId }
  const [cidadePaginaAberta, setCidadePaginaAberta] = useState(null); // { reinoId, cidadeId, abaInicial }
  // Aba inicial do dossiê completo (CidadeView) — kingdom.cities[] é só
  // geografia (x/y/resumo); o dossiê rico (CIDADE_INFO/FRONTIER) é um
  // conteúdo separado, ligado pelo id da cidade, não duplicado aqui.
  const [abaCidadeInicial, setAbaCidadeInicial] = useState("geral");

  // Botão "Visão geral"/"Distritos"/"Pessoas de interesse" do modal do mapa, e
  // o botão "Abrir cidade" da aba Cidades, chamam esta MESMA função — por
  // isso os dois caminhos sempre chegam na mesma tela pra uma mesma cidade.
  // Dossiê completo (CidadeView, com modo mestre/jogador, popups, mapa de
  // distritos, forças e NPCs) quando existir um pra esse id (CIDADE_INFO);
  // senão, a página leve (CidadePaginaView), só com o que kingdom.cities[] tem.
  function abrirCidade(rId, cId, abaModal) {
    setCidadeMapaAberta(null);
    if (CIDADE_INFO[cId]) {
      setCidadePaginaAberta(null);
      setReinoId(rId);
      setAbaReino("cidades");
      setCidadeId(cId);
      setAbaCidadeInicial(ABA_MODAL_PARA_DOSSIE[abaModal] || "geral");
    } else {
      setCidadePaginaAberta({ reinoId: rId, cidadeId: cId, abaInicial: abaModal });
    }
  }
  function voltarAoMundoDaPaginaCidade() {
    setCidadePaginaAberta(null);
    setReinoId(null);
  }
  function voltarAoReinoDaPaginaCidade() {
    if (cidadePaginaAberta) setReinoId(cidadePaginaAberta.reinoId);
    setAbaReino("cidades");
    setCidadePaginaAberta(null);
  }
  function voltarAoMundoDoDossie() {
    setCidadeId(null);
    setReinoId(null);
  }
  function voltarAoReinoDoDossie() {
    setCidadeId(null);
    setAbaReino("cidades");
  }

  const reino = kingdoms.find((k) => k.id === reinoId) || null;
  const info = reino ? REINO_INFO[reino.id] : null;

  function abrirReino(id) {
    setReinoId(id); setAbaReino("geral"); setCidadeId(null);
  }
  // Navegação a partir da Árvore (ver ArvoreMundoView mais abaixo): volta pra
  // visão Mapa (onde o detalhe de reino/cidade de fato aparece) e então
  // reaproveita a mesma navegação de sempre — reino/cidade nunca saem do
  // Mundo, só o alvo "ficha" (onAbrirFicha, prop do App) troca de aba.
  function abrirReinoDaArvore(id) {
    setVisaoMundo("mapa");
    abrirReino(id);
  }
  function abrirCidadeDaArvore(rId, cId) {
    setVisaoMundo("mapa");
    abrirCidade(rId, cId, "geral");
  }
  function abrirPessoasDoReinoDaArvore(id) {
    setVisaoMundo("mapa");
    abrirReino(id);
    setAbaReino("pessoas");
  }
  function addCity(kid) {
    const draft = newCity[kid];
    if (!draft?.name) return;
    setKingdoms((prev) => prev.map((k) => k.id === kid ? { ...k, cities: [...k.cities, { name: draft.name, resumo: draft.resumo || "" }] } : k));
    setNewCity((p) => ({ ...p, [kid]: { name: "", resumo: "" } }));
  }
  function removeCity(kid, idx, city) {
    askConfirm(`Remover a cidade "${city.name}"? Essa ação não pode ser desfeita.`, () => {
      setKingdoms((prev) => prev.map((k) => k.id === kid ? { ...k, cities: k.cities.filter((_, i) => i !== idx) } : k));
      // Cidade semente apagada de propósito entra numa lista de exclusões, pra
      // reposição automática (ver cidades.js) não trazer ela de volta.
      if (city.id && idsCidadesSemente(SEED_KINGDOMS).includes(city.id)) {
        (async () => {
          let lista = [];
          try {
            const rem = await storage.get("point-cidades-removidas");
            lista = rem?.value ? JSON.parse(rem.value) : [];
          } catch (e) { lista = []; }
          if (!Array.isArray(lista)) lista = [];
          if (!lista.includes(city.id)) lista.push(city.id);
          try { await storage.set("point-cidades-removidas", JSON.stringify(lista)); } catch (e) {}
        })();
      }
    });
  }
  function updateDescription(kid, value) {
    setKingdoms((prev) => prev.map((k) => k.id === kid ? { ...k, description: value } : k));
  }

  const cidadeInfo = cidadeId ? CIDADE_INFO[cidadeId] : null;
  // Edições do GM sobre o dossiê (mundoDados.js nunca é reescrito — ver
  // cidadeOverrides.js): overrideDaCidade é só os campos editados dessa
  // cidade; cidadeMesclada é o que a CidadeView de fato mostra (override
  // quando existir, senão o original).
  const overrideDaCidade = cidadeId ? (cidadesOverrides[cidadeId] || {}) : {};
  const cidadeMesclada = cidadeInfo ? mesclarCidadeComOverride(cidadeInfo, overrideDaCidade) : null;
  function editarCampoDossie(campo, valor) {
    setCidadesOverrides((prev) => ({ ...prev, [cidadeId]: { ...(prev[cidadeId] || {}), [campo]: valor } }));
  }
  function restaurarCampoDossie(campo) {
    setCidadesOverrides((prev) => {
      if (!prev[cidadeId]) return prev;
      const restante = { ...prev[cidadeId] };
      delete restante[campo];
      const novo = { ...prev };
      if (Object.keys(restante).length === 0) delete novo[cidadeId]; else novo[cidadeId] = restante;
      return novo;
    });
  }
  function editarCampoPessoas(reinoId, campo, valor) {
    setPessoasOverrides((prev) => ({ ...prev, [reinoId]: { ...(prev[reinoId] || {}), [campo]: valor } }));
  }
  function restaurarCampoPessoas(reinoId, campo) {
    setPessoasOverrides((prev) => {
      if (!prev[reinoId]) return prev;
      const restante = { ...prev[reinoId] };
      delete restante[campo];
      const novo = { ...prev };
      if (Object.keys(restante).length === 0) delete novo[reinoId]; else novo[reinoId] = restante;
      return novo;
    });
  }
  // "Pessoas do reino": mescla a semente (reino.pessoas) com a edição do GM
  // (pessoasOverrides, mesmo padrão não-destrutivo de cidadesOverrides — ver
  // pessoasReino.js) e resolve os grupos a mostrar (com estrutura, ou por
  // afiliação quando o reino não tem uma). A aba só aparece se houver algo
  // pra mostrar — reino sem nenhum personagem com essa faction continua OK.
  const overrideDePessoas = reino ? (pessoasOverrides?.[reino.id] || {}) : {};
  const pessoasMescladas = reino ? mesclarPessoasComOverride(reino.pessoas, overrideDePessoas) : null;
  const gruposPessoas = reino ? gruposDoReino(pessoasMescladas, characters, reino.name) : [];
  const abasReino = [
    { id: "geral", label: "Visão geral" },
    { id: "cidades", label: `Cidades (${reino?.cities?.length || 0})` },
    ...(info?.casas ? [{ id: "casas", label: "Casas" }] : []),
    ...(info?.etiquetas ? [{ id: "etiquetas", label: "Etiquetas" }] : []),
    ...(info?.mapa ? [{ id: "mapa", label: "Mapa do reino" }] : []),
    ...((reino?.pilares || []).length > 0 ? [{ id: "pilares", label: "Pilares" }] : []),
    ...(gruposPessoas.length > 0 ? [{ id: "pessoas", label: "Pessoas" }] : []),
    ...(gm && reino?.notasDoMestre ? [{ id: "notas", label: "Notas do mestre" }] : []),
  ];

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <Btn variant={visaoMundo === "mapa" ? "primary" : "ghost"} onClick={() => setVisaoMundo("mapa")}>
          <MapIcon size={13} /> Mapa
        </Btn>
        <Btn variant={visaoMundo === "arvore" ? "primary" : "ghost"} onClick={() => setVisaoMundo("arvore")}>
          <Network size={13} /> Árvore
        </Btn>
      </div>

      {visaoMundo === "arvore" && (
        <ArvoreMundoView
          kingdoms={kingdoms} gods={gods} characters={characters} sagas={sagas}
          pessoasOverrides={pessoasOverrides} gm={gm}
          onAbrirReino={abrirReinoDaArvore} onAbrirCidade={abrirCidadeDaArvore}
          onAbrirFicha={onAbrirFicha} onAbrirDeuses={onAbrirDeuses} onAbrirSagas={onAbrirSagas}
          onAbrirPessoasDoReino={abrirPessoasDoReinoDaArvore}
        />
      )}

      {visaoMundo === "mapa" && (
      <>
      {popup && (
        <MundoPopup
          acao={popup} gm={gm} onClose={() => setPopup(null)} onAcao={setPopup}
          npcsOverrides={npcsOverrides} onEditarCampoNpc={onEditarCampoNpc} onRestaurarCampoNpc={onRestaurarCampoNpc}
        />
      )}
      {cidadeMapaAberta && (() => {
        const reinoModal = kingdoms.find((k) => k.id === cidadeMapaAberta.reinoId);
        const cidadeModal = reinoModal ? (reinoModal.cities || []).find((c) => c.id === cidadeMapaAberta.cidadeId) : null;
        if (!reinoModal || !cidadeModal) return null; // cidade/reino removido nesse meio tempo — não quebra, só não mostra
        return (
          <MundoModal onClose={() => setCidadeMapaAberta(null)}>
            <div style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>{reinoModal.name}</div>
            <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 19, margin: "4px 0 10px" }}>{cidadeModal.name}</h2>
            <p style={{ fontSize: 13.5, color: cidadeModal.resumo ? PARCHMENT : MUTED, lineHeight: 1.6, margin: "0 0 14px" }}>
              {cidadeModal.resumo || "Sem descrição ainda."}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Btn variant="primary" onClick={() => abrirCidade(reinoModal.id, cidadeModal.id, "geral")}>Visão geral</Btn>
              <Btn variant="primary" onClick={() => abrirCidade(reinoModal.id, cidadeModal.id, "distritos")}>Distritos</Btn>
              <Btn variant="primary" onClick={() => abrirCidade(reinoModal.id, cidadeModal.id, "pessoas")}>Pessoas de interesse</Btn>
            </div>
          </MundoModal>
        );
      })()}

      {cidadePaginaAberta ? (
        <CidadePaginaView
          kingdoms={kingdoms} setKingdoms={setKingdoms} askConfirm={askConfirm} characters={characters}
          reinoId={cidadePaginaAberta.reinoId} cidadeId={cidadePaginaAberta.cidadeId} abaInicial={cidadePaginaAberta.abaInicial}
          onVoltarMundo={voltarAoMundoDaPaginaCidade} onVoltarReino={voltarAoReinoDaPaginaCidade} onAbrirFicha={onAbrirFicha}
        />
      ) : (
      <>
      {!cidadeInfo && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <SectionTitle icon={MapIcon}>Mapa do Mundo</SectionTitle>
            <Btn
              variant={editandoMapa ? "primary" : "ghost"}
              onClick={() => setEditandoMapa((v) => !v)}
              style={{ marginBottom: 10 }}
            >
              <Pencil size={13} /> {editandoMapa ? "Sair da edição" : "Editar mapa"}
            </Btn>
          </div>
          <MapaMundoInterativo
            kingdoms={kingdoms} setKingdoms={setKingdoms} removeCity={removeCity}
            reinoAbertoId={reinoId} onAbrirReino={abrirReino}
            onAbrirCidade={(reino, cidade) => setCidadeMapaAberta({ reinoId: reino.id, cidadeId: cidade.id })}
            editando={editandoMapa} gm={gm} rotas={rotas} setRotas={setRotas} askConfirm={askConfirm}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
            {kingdoms.map((k) => (
              <button
                key={k.id} onClick={() => abrirReino(k.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 20, cursor: "pointer",
                  border: `1px solid ${k.id === reinoId ? (FACTION_SEAL[k.name] || BRASS) : LINE}`,
                  background: k.id === reinoId ? `${FACTION_SEAL[k.name] || BRASS}22` : "transparent", color: PARCHMENT,
                  fontFamily: "'Cinzel', serif", fontSize: 12,
                }}
              >
                <Landmark size={13} color={FACTION_SEAL[k.name] || BRASS} /> {k.name}
              </button>
            ))}
          </div>
        </>
      )}

      {!reino && !cidadeInfo && <p style={{ color: MUTED, fontSize: 13 }}>Escolha um reino no mapa ou na lista.</p>}

      {reino && cidadeInfo && (
        <CidadeView
          cidade={cidadeMesclada} overrideAtivo={overrideDaCidade} onEditarCampo={editarCampoDossie} onRestaurarCampo={restaurarCampoDossie}
          kingdoms={kingdoms} setKingdoms={setKingdoms} reinoId={reino.id} cidadeId={cidadeId}
          gm={gm} nomeReino={reino.name} abaInicial={abaCidadeInicial} npcsOverrides={npcsOverrides}
          onVoltar={voltarAoReinoDoDossie} onVoltarMundo={voltarAoMundoDoDossie} onAcao={setPopup}
        />
      )}

      {reino && !cidadeInfo && (
        <div style={{ border: `1px solid ${LINE}`, borderRadius: 8, padding: 16, background: "#00000008" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <Landmark size={18} color={FACTION_SEAL[reino.name] || BRASS} />
            <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 20, margin: 0 }}>{reino.name}</h2>
          </div>
          <SubAbas abas={abasReino} ativa={abaReino} setAtiva={setAbaReino} />

          {abaReino === "geral" && (
            <div style={{ display: "grid", gap: 14 }}>
              {reino.imagem && (
                <img src={assetUrl(reino.imagem)} alt={`Suth`} style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 6, border: `1px solid ${LINE}` }} />
              )}
              {info && <RichText html={textoVisivel(info.visaoGeral, gm)} onAcao={setPopup} />}
              {!info && reino.visaoGeral && <RichText html={textoVisivel(reino.visaoGeral, gm)} onAcao={setPopup} />}
              <div>
                <div style={rotulo}>Anotações do reino (editável)</div>
                <textarea
                  style={{ ...inputStyle, minHeight: 70, resize: "vertical" }}
                  value={reino.description}
                  onChange={(e) => updateDescription(reino.id, e.target.value)}
                />
              </div>
              {reino.rebeliao && (
                <div style={cardBox}>
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, marginBottom: 6 }}>{reino.rebeliao.titulo}</div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>{reino.rebeliao.texto}</p>
                </div>
              )}
              {(reino.economia || []).length > 0 && (
                <div style={cardBox}>
                  <div style={rotulo}>Economia</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.6 }}>
                    {(reino.economia || []).map((linha, i) => <li key={i}>{linha}</li>)}
                  </ul>
                </div>
              )}
              {(reino.relacoes || []).length > 0 && (
                <div style={cardBox}>
                  <div style={rotulo}>Relações exteriores</div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {(reino.relacoes || []).map((r, i) => (
                      <div key={i}>
                        <b style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5 }}>{r.reino}</b>
                        <span style={{ color: BRASS, fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace", marginLeft: 6 }}>{r.tipo}</span>
                        <div style={{ fontSize: 13, color: MUTED }}>{r.texto}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(reino.glossario || []).length > 0 && (
                <div style={cardBox}>
                  <div style={rotulo}>Glossário</div>
                  <div style={{ display: "grid", gap: 6 }}>
                    {(reino.glossario || []).map((g, i) => (
                      <div key={i} style={{ fontSize: 13.5 }}><b style={{ fontFamily: "'Cinzel', serif" }}>{g.termo}:</b> {g.texto}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {abaReino === "cidades" && (
            <div>
              {reino.cities.length === 0 && <p style={{ color: MUTED, fontSize: 13 }}>Nenhuma cidade cadastrada ainda.</p>}
              <div style={{ display: "grid", gap: 10 }}>
                {reino.cities.map((city, idx) => {
                  const temGuia = city.id && CIDADE_INFO[city.id];
                  return (
                    <div key={idx} style={{ ...cardBox, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, color: PARCHMENT, display: "flex", alignItems: "center", gap: 6 }}>
                          {city.name}
                          {city.documentada === false && (
                            <span style={{ fontSize: 9.5, color: MUTED, border: `1px solid ${LINE}`, borderRadius: 10, padding: "1px 6px", fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase" }}>Esboço</span>
                          )}
                        </div>
                        <div style={{ fontSize: 12.5, color: MUTED }}>{city.resumo}</div>
                      </div>
                      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                        {temGuia && <Btn onClick={() => abrirCidade(reino.id, city.id, "geral")}><MapIcon size={13} /> Abrir cidade</Btn>}
                        <Btn variant="ghost" onClick={() => removeCity(reino.id, idx, city)} aria-label={`Remover ${city.name}`}><X size={13} /></Btn>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <input
                  style={inputStyle} placeholder="Nova cidade"
                  value={newCity[reino.id]?.name || ""}
                  onChange={(e) => setNewCity((p) => ({ ...p, [reino.id]: { ...p[reino.id], name: e.target.value } }))}
                />
                <input
                  style={inputStyle} placeholder="Descrição curta"
                  value={newCity[reino.id]?.resumo || ""}
                  onChange={(e) => setNewCity((p) => ({ ...p, [reino.id]: { ...p[reino.id], resumo: e.target.value } }))}
                />
                <Btn onClick={() => addCity(reino.id)}><Plus size={13} /></Btn>
              </div>
            </div>
          )}

          {abaReino === "casas" && info && (
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))" }}>
              {info.casas.map((c) => (
                <button key={c.id} onClick={() => setPopup({ tipo: "casa", id: c.id })} style={{ ...cardBox, textAlign: "left", cursor: "pointer", color: "inherit" }}>
                  <div style={{ fontSize: 10, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase" }}>{c.tag}</div>
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14.5, margin: "2px 0" }}>{c.nome}</div>
                  <div style={{ fontSize: 12, color: MUTED }}>{c.papel}</div>
                  {c.singularity && (
                    <div style={{ fontSize: 11.5, color: "#2F6D61", marginTop: 4 }}>
                      <b>{c.singularity.type}:</b> {c.singularity.main}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {abaReino === "etiquetas" && info && (
            <div>
              <p style={{ fontSize: 13.5, margin: "0 0 10px" }}>Todo morador usa no pescoço uma etiqueta de metal com <b>nome, sobrenome e brasão da casa</b>. O metal diz o lugar da casa no reino.</p>
              <div style={{ display: "grid", gap: 8 }}>
                {info.etiquetas.map((t) => (
                  <div key={t.metal} style={{ ...cardBox, display: "flex", gap: 12, alignItems: "center", padding: 10 }}>
                    <span aria-hidden="true" style={{ width: 44, height: 28, borderRadius: 14, background: t.cor, border: "1.5px solid #00000055", flexShrink: 0, boxShadow: "inset 0 1px 0 #FFFFFF70" }} />
                    <div><div style={{ fontFamily: "'Cinzel', serif", fontSize: 14 }}>{t.metal}</div><div style={{ fontSize: 12.5, color: MUTED }}>{t.texto}</div></div>
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginTop: 10 }}>
                {info.marcas.map(([t, d]) => (
                  <div key={t} style={{ border: `1px dashed ${BRASS}`, borderRadius: 6, padding: 10, fontSize: 13 }}><b style={{ fontFamily: "'Cinzel', serif" }}>{t}</b><br />{d}</div>
                ))}
              </div>
            </div>
          )}

          {abaReino === "mapa" && info && (
            <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
              <figure style={{ margin: 0 }}>
                <img src={assetUrl(info.mapa)} alt={`Mapa de ${reino.name}`} style={{ width: "100%", borderRadius: 6, border: `1px solid ${LINE}` }} />
                <figcaption style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>{info.mapaLegenda}</figcaption>
              </figure>
              {info.imagem && (
                <figure style={{ margin: 0 }}>
                  <img src={assetUrl(info.imagem)} alt={`Uma cidade de ${reino.name}`} style={{ width: "100%", borderRadius: 6, border: `1px solid ${LINE}` }} />
                  <figcaption style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>Referência visual de uma cidade de {reino.name}.</figcaption>
                </figure>
              )}
            </div>
          )}

          {abaReino === "pilares" && (
            <div style={{ display: "grid", gap: 14 }}>
              {(reino.pilares || []).map((pilar) => (
                <div key={pilar.id} style={cardBox}>
                  {pilar.imagem && (
                    <img src={assetUrl(pilar.imagem)} alt={pilar.nome} style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 6, marginBottom: 10, border: `1px solid ${LINE}` }} />
                  )}
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: 16, color: BRASS_BRIGHT }}>{pilar.nome}</div>
                  <div style={{ fontSize: 11.5, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>{pilar.lema}</div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: "0 0 8px" }}>{pilar.resumo}</p>
                  {pilar.exercito && <p style={{ fontSize: 13, color: MUTED, lineHeight: 1.5, margin: "0 0 10px" }}>{pilar.exercito}</p>}
                  {(pilar.relacoes || []).length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={rotulo}>Relações entre pilares</div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {(pilar.relacoes || []).map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {(pilar.sucessao || []).length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={rotulo}>Sucessão</div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {(pilar.sucessao || []).map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {(pilar.doutrina || []).length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={rotulo}>Doutrina</div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {(pilar.doutrina || []).map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {(pilar.hierarquia || []).length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={rotulo}>Hierarquia</div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
                        {(pilar.hierarquia || []).map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {pilar.familiaImperial && (
                    <p style={{ fontSize: 13, color: MUTED, lineHeight: 1.5, margin: "0 0 10px" }}>{pilar.familiaImperial}</p>
                  )}
                  {(pilar.lideres || []).length > 0 && (
                    <div>
                      <div style={rotulo}>Líderes</div>
                      <div style={{ display: "grid", gap: 6 }}>
                        {(pilar.lideres || []).map((lider, i) => {
                          const personagem = lider.personagem ? (characters || []).find((c) => c.id === lider.personagem) : null;
                          return (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <div>
                                <b style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5 }}>{lider.nome}</b>
                                <div style={{ fontSize: 12, color: MUTED }}>{lider.cargo}</div>
                              </div>
                              {personagem && onAbrirFicha && (
                                <Btn variant="ghost" onClick={() => onAbrirFicha(personagem.id)} style={{ padding: "3px 8px", fontSize: 11 }}><Users size={12} /> Ver ficha</Btn>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {abaReino === "pessoas" && (
            <div style={{ display: "grid", gap: 18 }}>
              <BlocoEditavel
                gm={gm} temOverride={"estrutura" in overrideDePessoas} valorInicial={pessoasMescladas?.estrutura || { titulo: "", grupos: [] }}
                onSalvar={(v) => editarCampoPessoas(reino.id, "estrutura", v)} onRestaurar={() => restaurarCampoPessoas(reino.id, "estrutura")}
                renderLeitura={() => (
                  <div style={{ display: "grid", gap: 14 }}>
                    {pessoasMescladas?.estrutura?.titulo && (
                      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 15, color: BRASS_BRIGHT }}>{pessoasMescladas.estrutura.titulo}</div>
                    )}
                    {gruposPessoas.map((grupo) => (
                      <div key={grupo.id}>
                        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, marginBottom: 2 }}>{grupo.nome}</div>
                        {grupo.funcao && <div style={{ fontSize: 11.5, color: MUTED, marginBottom: 8 }}>{grupo.funcao}</div>}
                        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
                          {itensVisiveis(grupo.membros, gm).map((m, i) => (
                            <CardMembroReino key={m.personagemId || m.nomeLivre || i} membro={m} onAbrirFicha={onAbrirFicha} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                renderEdicao={(draft, setDraft) => (
                  <EditorEstruturaPessoas estrutura={draft} setEstrutura={setDraft} characters={characters} />
                )}
              />

              {(pessoasMescladas?.relacoes || []).length > 0 && (
                <div>
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, marginBottom: 8 }}>Relações</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                    <button
                      onClick={() => setFiltroRelacao("todos")}
                      style={{
                        fontSize: 10.5, padding: "3px 9px", borderRadius: 20, cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace",
                        border: `1px solid ${LINE}`, background: filtroRelacao === "todos" ? `${BRASS}33` : "transparent", color: PARCHMENT,
                      }}
                    >
                      Todos
                    </button>
                    {TIPOS_RELACAO.map((t) => (
                      <button
                        key={t.id} onClick={() => setFiltroRelacao(t.id)}
                        style={{
                          fontSize: 10.5, padding: "3px 9px", borderRadius: 20, cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace",
                          border: `1px solid ${t.cor}`, background: filtroRelacao === t.id ? `${t.cor}33` : "transparent", color: t.cor,
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <BlocoEditavel
                    gm={gm} temOverride={"relacoes" in overrideDePessoas} valorInicial={pessoasMescladas?.relacoes || []}
                    onSalvar={(v) => editarCampoPessoas(reino.id, "relacoes", v)} onRestaurar={() => restaurarCampoPessoas(reino.id, "relacoes")}
                    renderLeitura={() => (
                      <div style={{ display: "grid", gap: 6 }}>
                        {itensVisiveis(pessoasMescladas?.relacoes, gm)
                          .filter((r) => filtroRelacao === "todos" || r.tipo === filtroRelacao)
                          .map((r, i) => (
                            <LinhaRelacao key={i} relacao={r} characters={characters} onAbrirFicha={onAbrirFicha} />
                          ))}
                      </div>
                    )}
                    renderEdicao={(draft, setDraft) => (
                      <EditorRelacoesPessoas relacoes={draft} setRelacoes={setDraft} characters={characters} />
                    )}
                  />
                </div>
              )}

              {(pessoasMescladas?.genealogias || []).length > 0 && (
                <div>
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, marginBottom: 8 }}>Árvores genealógicas</div>
                  <BlocoEditavel
                    gm={gm} temOverride={"genealogias" in overrideDePessoas} valorInicial={pessoasMescladas?.genealogias || []}
                    onSalvar={(v) => editarCampoPessoas(reino.id, "genealogias", v)} onRestaurar={() => restaurarCampoPessoas(reino.id, "genealogias")}
                    renderLeitura={() => (
                      <div style={{ display: "grid", gap: 10 }}>
                        {itensVisiveis(pessoasMescladas?.genealogias, gm).map((genealogia) => {
                          const aberta = genealogiasAbertas[genealogia.id] !== false; // começa aberta
                          return (
                            <div key={genealogia.id} style={cardBox}>
                              <button
                                onClick={() => setGenealogiasAbertas((prev) => ({ ...prev, [genealogia.id]: !aberta }))}
                                style={{
                                  display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer",
                                  color: "inherit", padding: 0, fontFamily: "'Cinzel', serif", fontSize: 13.5, width: "100%", textAlign: "left",
                                }}
                              >
                                {aberta ? <ChevronDown size={14} /> : <ChevronRight size={14} />} {genealogia.titulo}
                              </button>
                              {aberta && (
                                <div style={{ marginTop: 10 }}>
                                  <ArvoreGenealogica genealogia={genealogia} characters={characters} onAbrirFicha={onAbrirFicha} gm={gm} />
                                  {(genealogia.notas || []).length > 0 && (
                                    <div style={{ marginTop: 8 }}>
                                      {genealogia.notas.map((n, i) => (
                                        <p key={i} style={{ fontSize: 12, color: MUTED, fontStyle: "italic", margin: "2px 0" }}>{n}</p>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    renderEdicao={(draft, setDraft) => (
                      <EditorGenealogiasPessoas genealogias={draft} setGenealogias={setDraft} characters={characters} />
                    )}
                  />
                </div>
              )}
            </div>
          )}

          {abaReino === "notas" && gm && (
            <div style={{ display: "grid", gap: 8 }}>
              <p style={{ fontSize: 11.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase", margin: 0 }}>Visível só pro mestre</p>
              {(reino.notasDoMestre || []).map((nota, i) => (
                <div key={i} style={cardBox}>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>{nota}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </>
      )}
      </>
      )}
    </div>
  );
}

/* --- Árvore do mundo (aba Mundo > Árvore) — ver arvoreMundo.js pros dados
   puros. A UI segue de perto o artefato aprovado (ver PROMPT 6): CSS e
   estrutura escopados sob .arv-mundo, classes genéricas (.row/.btn/.tag/
   .tree/.stat…) definidas no <style> global junto com as outras (ver
   final do arquivo). --- */
const TIPOS_NO_ARVORE = {
  mundo: "Mundo", reino: "Reino", cidade: "Cidade", org: "Grupo interno",
  pessoa: "Pessoa", deus: "Divindade", mesa: "Mesa de jogo", saga: "Saga", gen: "Genealogia", grupo: "Seção",
};
const CHAVE_ARVORE_MUNDO_ABERTOS = "point-arvore-mundo-abertos";
const LEGENDA_ARVORE_TIPOS = ["mundo", "reino", "cidade", "org", "pessoa", "deus", "mesa", "saga", "gen"];

function lerAbertosArvoreMundo() {
  try {
    const raw = localStorage.getItem(CHAVE_ARVORE_MUNDO_ABERTOS);
    if (!raw) return null;
    const lista = JSON.parse(raw);
    return Array.isArray(lista) ? new Set(lista) : null;
  } catch (e) {
    return null;
  }
}

function TagsNoArvore({ n }) {
  const tags = [];
  if (n.status === "esboco") tags.push({ key: "esboco", cls: "tag warn", texto: "Esboço" });
  if (n.status === "vazio") tags.push({ key: "vazio", cls: "tag warn", texto: "Sem texto" });
  if (n.status === "ok") tags.push({ key: "ok", cls: "tag ok", texto: "Documentada" });
  if (n.sub === "Capital") tags.push({ key: "capital", cls: "tag ficha", texto: "Capital" });
  if (n.t === "pessoa") tags.push(n.ficha ? { key: "ficha", cls: "tag ficha", texto: "Ficha" } : { key: "semficha", cls: "tag", texto: "Sem ficha" });
  if (n.secret) tags.push({ key: "gm", cls: "tag gm", texto: "GM" });
  if (n.count != null && n.t !== "cidade") tags.push({ key: "count", cls: "tag count", texto: String(n.count) });
  if (tags.length === 0) return null;
  return (
    <span className="tags">
      {tags.map((t) => <span key={t.key} className={t.cls}>{t.texto}</span>)}
    </span>
  );
}

// Nó da árvore: clique no rótulo navega pro `alvo` (reino/cidade/ficha/
// deuses/sagas/pessoas-do-reino); a seta só abre/fecha. Nós sem `alvo`
// (seções, organizações, mesas) abrem/fecham no clique em qualquer lugar da
// linha — igual ao artefato original.
export function NoArvoreMundo({ n, profundidade, forced, abertos, onToggle, onNavegar, characters }) {
  const kids = n.children || [];
  const tem = kids.length > 0 || (n.empty && n.t === "grupo");
  const aberto = forced ? true : abertos.has(n.id) || profundidade === 0;
  const subTexto = n.sub && n.sub !== "Capital" ? <span className="sb">{n.sub}</span> : null;
  const personagem = n.t === "pessoa" && n.personagemId ? (characters || []).find((c) => c.id === n.personagemId) : null;
  const mostrarRetrato = n.t === "pessoa" && !!personagem?.imageUrl;

  const glifo = mostrarRetrato
    ? <Retrato character={personagem} size={26} borderRadius="50%" />
    : <i className={`glyph g-${n.t}`} aria-hidden="true" />;

  const miolo = (
    <>
      {glifo}
      <span className="lb">{n.label}</span>
      {subTexto}
      <TagsNoArvore n={n} />
    </>
  );

  let linha;
  if (tem && n.alvo) {
    linha = (
      <div className="row" style={{ padding: 0 }}>
        <button
          type="button" className="am-caret-btn" aria-expanded={aberto}
          aria-label={aberto ? `Recolher ${n.label}` : `Expandir ${n.label}`} onClick={() => onToggle(n.id)}
        >
          <span className="caret" aria-hidden="true">▶</span>
        </button>
        <button type="button" className="am-linha-alvo" onClick={() => onNavegar(n.alvo)}>
          {miolo}
        </button>
      </div>
    );
  } else if (tem) {
    linha = (
      <button type="button" className="row" aria-expanded={aberto} onClick={() => onToggle(n.id)}>
        <span className="caret" aria-hidden="true">▶</span>
        {miolo}
      </button>
    );
  } else if (n.alvo) {
    linha = (
      <button type="button" className="row" onClick={() => onNavegar(n.alvo)}>
        <span className="caret" aria-hidden="true" />
        {miolo}
      </button>
    );
  } else {
    linha = (
      <div className="row">
        <span className="caret" aria-hidden="true" />
        {miolo}
      </div>
    );
  }

  return (
    <li className={`n t-${n.t}${n.hit ? " hit" : ""}`} title={TIPOS_NO_ARVORE[n.t]}>
      {linha}
      {tem && aberto && (
        kids.length > 0 ? (
          <ul className="t">
            {kids.map((filho) => (
              <NoArvoreMundo
                key={filho.id} n={filho} profundidade={profundidade + 1} forced={forced}
                abertos={abertos} onToggle={onToggle} onNavegar={onNavegar} characters={characters}
              />
            ))}
          </ul>
        ) : (
          <div className="empty">{n.empty}</div>
        )
      )}
    </li>
  );
}

export function ArvoreMundoView({
  kingdoms, gods, characters, sagas, grupos, gm, pessoasOverrides,
  onAbrirReino, onAbrirCidade, onAbrirFicha, onAbrirDeuses, onAbrirSagas, onAbrirPessoasDoReino,
}) {
  const gruposMesas = grupos || GRUPOS;
  const kingdomsComPessoas = useMemo(
    () => (kingdoms || []).map((k) => ({ ...k, pessoas: mesclarPessoasComOverride(k.pessoas, pessoasOverrides?.[k.id] || {}) })),
    [kingdoms, pessoasOverrides]
  );
  const arvore = useMemo(
    () => montarArvoreMundo({ kingdoms: kingdomsComPessoas, gods, characters, sagas, grupos: gruposMesas, gm }),
    [kingdomsComPessoas, gods, characters, sagas, gruposMesas, gm]
  );

  const [busca, setBusca] = useState("");
  const [soPendencias, setSoPendencias] = useState(false);
  const [abertos, setAbertos] = useState(() => lerAbertosArvoreMundo() || idsAbertosPadrao(arvore));

  useEffect(() => {
    try { localStorage.setItem(CHAVE_ARVORE_MUNDO_ABERTOS, JSON.stringify([...abertos])); } catch (e) {}
  }, [abertos]);

  function alternarAberto(id) {
    setAbertos((prev) => {
      const novo = new Set(prev);
      if (novo.has(id)) novo.delete(id); else novo.add(id);
      return novo;
    });
  }
  function expandirTudo() { setAbertos(new Set(todosOsIds(arvore))); }
  function recolherTudo() { setAbertos(idsSecoesApenas(arvore)); }

  function navegarPara(alvo) {
    if (!alvo) return;
    if (alvo.tipo === "reino") onAbrirReino?.(alvo.reinoId);
    else if (alvo.tipo === "cidade") onAbrirCidade?.(alvo.reinoId, alvo.cidadeId);
    else if (alvo.tipo === "ficha") onAbrirFicha?.(alvo.personagemId);
    else if (alvo.tipo === "deuses") onAbrirDeuses?.();
    else if (alvo.tipo === "sagas") onAbrirSagas?.();
    else if (alvo.tipo === "pessoas") onAbrirPessoasDoReino?.(alvo.reinoId);
  }

  const termo = busca.trim();
  const raizFiltrada = filtrarArvore(arvore, termo, soPendencias);
  const forced = !!termo.trim() || soPendencias;
  const resumo = resumoArvore(arvore);
  const stats = [
    { label: "Reinos", valor: resumo.reino },
    { label: "Cidades", valor: resumo.cidade },
    { label: "Divindades", valor: resumo.deus },
    { label: "Personagens", valor: resumo.pessoaMesa },
    { label: "Grupos internos", valor: resumo.org },
  ];

  return (
    <div className="arv-mundo">
      <div className="wrap">
        <header>
          <h1>AMARANTH</h1>
          <div className="sub">Árvore hierárquica do mundo de Point · montada com os dados do app</div>
        </header>

        <div className="stats">
          {stats.map((s) => (
            <div key={s.label} className="stat">
              <b>{s.valor}</b>
              <span>{s.label}</span>
            </div>
          ))}
          <div className="stat warn">
            <b>{resumo.pendencias}</b>
            <span>Pendências</span>
          </div>
        </div>

        <div className="tools">
          <input
            type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar reino, cidade, pessoa, deus…" aria-label="Buscar na árvore"
          />
          <button type="button" className="btn" onClick={expandirTudo}>Expandir tudo</button>
          <button type="button" className="btn" onClick={recolherTudo}>Recolher</button>
          <button
            type="button" className="btn" aria-pressed={soPendencias}
            onClick={() => setSoPendencias((v) => !v)}
          >
            Só pendências
          </button>
        </div>

        <div className="tree">
          {raizFiltrada ? (
            <ul className="t">
              <NoArvoreMundo
                n={raizFiltrada} profundidade={0} forced={forced} abertos={abertos}
                onToggle={alternarAberto} onNavegar={navegarPara} characters={characters}
              />
            </ul>
          ) : (
            <p className="empty">Nada encontrado com esses filtros.</p>
          )}
        </div>

        <div className="legend">
          {LEGENDA_ARVORE_TIPOS.map((t) => (
            <span key={t}><i className={`glyph g-${t}`} aria-hidden="true" />{TIPOS_NO_ARVORE[t]}</span>
          ))}
        </div>
        <p className="note">Pendência: cidade em esboço ou sem texto, grupo sem itens, pessoa sem ficha. A visão Jogador oculta o que é segredo do mestre.</p>
      </div>
    </div>
  );
}

/* --- Aba "Pessoas" do reino: card de membro, linha de relação, árvore
   genealógica (ver pessoasReino.js pros dados puros). --- */
export function CardMembroReino({ membro, onAbrirFicha }) {
  const personagem = membro.personagem;
  if (!personagem) {
    return (
      <div style={{ ...cardBox, padding: 10, opacity: 0.65, display: "flex", gap: 8, alignItems: "center" }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: "#00000030", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Users size={16} color={MUTED} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{membro.nomeLivre || "?"}</div>
          <div style={{ fontSize: 10.5, color: MUTED, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{membro.cargo}</div>
          <div style={{ fontSize: 9.5, color: MUTED, fontStyle: "italic" }}>{membro.nota || "Dossiê pendente"}</div>
        </div>
      </div>
    );
  }
  return (
    <button
      onClick={() => onAbrirFicha && onAbrirFicha(personagem.id)}
      style={{ ...cardBox, padding: 10, textAlign: "left", cursor: "pointer", color: "inherit", display: "flex", gap: 8, alignItems: "center" }}
    >
      <Retrato character={personagem} size={36} borderRadius={8} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: "'Cinzel', serif", fontSize: 12.5, color: PARCHMENT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{personagem.name}</div>
        <div style={{ fontSize: 10.5, color: BRASS, fontStyle: "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{membro.cargo || personagem.epithet}</div>
      </div>
    </button>
  );
}

export function LinhaRelacao({ relacao, characters, onAbrirFicha }) {
  const info = infoTipoRelacao(relacao.tipo);
  const de = (characters || []).find((c) => c.id === relacao.de);
  const para = (characters || []).find((c) => c.id === relacao.para);
  const Chip = ({ personagem, id }) => (
    <button
      disabled={!personagem} onClick={() => personagem && onAbrirFicha && onAbrirFicha(personagem.id)}
      style={{
        fontSize: 11.5, padding: "2px 8px", borderRadius: 20, border: `1px solid ${LINE}`, background: "transparent",
        color: personagem ? PARCHMENT : MUTED, cursor: personagem ? "pointer" : "default", fontFamily: "'Cinzel', serif",
      }}
    >
      {personagem?.name || id}
    </button>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 12 }}>
      <Chip personagem={de} id={relacao.de} />
      <span style={{ color: info.cor, fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", display: "flex", alignItems: "center", gap: 3 }}>
        <ChevronRight size={11} /> {info.label}
      </span>
      <Chip personagem={para} id={relacao.para} />
      {relacao.rotulo && <span style={{ color: MUTED, fontSize: 11.5 }}>— {relacao.rotulo}</span>}
    </div>
  );
}

function iniciaisDoNome(nome) {
  const partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

// Traço de uma ligação (barra de união ou ramo até um filho) com a mesma
// animação de "se desenhando" das rotas do mapa (ver RotaRevealPath): traço
// contínuo usa stroke-dasharray/dashoffset com pathLength=1; tracejado
// (adoção/incerta) entra por opacidade — um traço tracejado "andando" fica
// estranho visualmente. `opacidadeSelecao` é aplicada por cima, com sua
// própria transição rápida, independente da entrada. O mount-then-flip
// (useState false -> useEffect/rAF true) só acontece quando o elemento
// MONTA — é o `key` do ArvoreGenealogica (gm + contador de "Redesenhar")
// que força o remount da árvore inteira pra repetir a animação.
function TracoGenealogico({ d, cor, tracejado, opacidadeSelecao, atraso, animando }) {
  const [revelado, setRevelado] = useState(!animando);
  useEffect(() => {
    if (!animando) { setRevelado(true); return; }
    setRevelado(false);
    const raf = requestAnimationFrame(() => setRevelado(true));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (tracejado) {
    return (
      <path
        d={d} fill="none" stroke={cor} strokeWidth={1.6} strokeDasharray="6 5" strokeLinecap="round"
        style={{ opacity: revelado ? opacidadeSelecao : 0, transition: animando ? `opacity 0.9s ease ${atraso}s` : "opacity 0.2s ease" }}
      />
    );
  }
  return (
    <path
      d={d} fill="none" stroke={cor} strokeWidth={1.6} pathLength={1} strokeDasharray={1}
      strokeDashoffset={revelado ? 0 : 1}
      style={{
        opacity: opacidadeSelecao,
        transition: animando ? `stroke-dashoffset 0.9s ease ${atraso}s, opacity 0.2s ease` : "opacity 0.2s ease",
      }}
    />
  );
}

// Cartão de uma pessoa na árvore. Clique/Enter/Espaço seleciona (destaca
// ancestrais/descendentes/cônjuges na árvore inteira — ver ArvoreGenealogica)
// em vez de abrir a ficha direto; "Abrir ficha" virou um botão no painel
// abaixo da árvore. A animação de entrada (fade + subida de 8px) anima o
// <g> INTERNO, nunca o <g transform=...> que posiciona o cartão — animar o
// de fora faria a transição de CSS brigar com o transform do SVG e quebrar
// a posição.
function NoGenealogia({ no, characters, x, y, atraso, animando, gm, selecionado, apagado, onSelecionar }) {
  const [revelado, setRevelado] = useState(!animando);
  useEffect(() => {
    if (!animando) { setRevelado(true); return; }
    setRevelado(false);
    const raf = requestAnimationFrame(() => setRevelado(true));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const personagem = no?.personagemId ? (characters || []).find((c) => c.id === no.personagemId) : null;
  const nome = personagem?.name || no?.nome || "?";
  const tituloCompleto = no?.nota ? `${nome} — ${no.nota}` : nome;
  const souSoMestre = gm && !!no?.soMestre;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g
        role="button" tabIndex={0} aria-label={`Selecionar ${nome}`} aria-pressed={selecionado}
        onClick={(e) => { e.stopPropagation(); onSelecionar(no.id); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onSelecionar(no.id); } }}
        style={{
          opacity: apagado ? 0.2 : (revelado ? 1 : 0),
          transform: revelado ? "translateY(0)" : "translateY(8px)",
          transition: animando ? "opacity 0.9s ease, transform 0.9s ease" : "opacity 0.2s ease",
          transitionDelay: animando ? `${atraso}s` : "0s",
          cursor: "pointer", outline: "none",
        }}
      >
        <foreignObject x={0} y={0} width={CARTAO_LARGURA} height={CARTAO_ALTURA}>
          <div
            title={tituloCompleto}
            style={{
              width: CARTAO_LARGURA - 2, height: CARTAO_ALTURA - 2, boxSizing: "border-box",
              display: "flex", alignItems: "center", gap: 8, padding: "6px 8px",
              background: PANEL_2, borderRadius: 8,
              border: souSoMestre ? `1.5px dashed ${PURPLE}` : `1px solid ${selecionado ? BRASS_BRIGHT : LINE}`,
              boxShadow: selecionado ? `0 0 0 2px ${BRASS_BRIGHT}55` : "none",
            }}
          >
            {personagem ? (
              <Retrato character={personagem} size={40} borderRadius={7} />
            ) : (
              <div style={{
                width: 40, height: 40, borderRadius: "50%", background: "#00000030", flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "'Cinzel', serif", fontSize: 13, color: MUTED,
              }}>
                {iniciaisDoNome(nome)}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, fontFamily: "'Cinzel', serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {nome}
              </div>
              {souSoMestre && (
                <div style={{ fontSize: 8.5, color: PURPLE, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase" }}>GM</div>
              )}
            </div>
          </div>
        </foreignObject>
      </g>
    </g>
  );
}

function PainelParentesco({ titulo, ids, nomeDe, onClick }) {
  if (!ids || ids.length === 0) return null;
  return (
    <div style={{ marginBottom: 6, display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
      <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase", marginRight: 2 }}>
        {titulo}:
      </span>
      {ids.map((id) => (
        <button
          key={id} onClick={() => onClick(id)}
          style={{ fontSize: 11.5, padding: "2px 8px", borderRadius: 20, border: `1px solid ${LINE}`, background: "transparent", color: PARCHMENT, cursor: "pointer", fontFamily: "'Cinzel', serif" }}
        >
          {nomeDe(id)}
        </button>
      ))}
    </div>
  );
}

function LegendaGenealogia({ gm }) {
  const Item = ({ children, label }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <svg width={22} height={10} style={{ flexShrink: 0 }}>{children}</svg>
      <span style={{ fontSize: 10, color: MUTED }}>{label}</span>
    </div>
  );
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 8, padding: "4px 2px" }}>
      <Item label="União"><line x1={1} y1={5} x2={21} y2={5} stroke={BRASS} strokeWidth={2} /></Item>
      <Item label="Filiação"><path d="M 2 1 V 6 H 20 V 9" fill="none" stroke={BRASS} strokeWidth={1.6} /></Item>
      <Item label="Adoção/incerta"><line x1={1} y1={5} x2={21} y2={5} stroke={BRASS} strokeWidth={1.6} strokeDasharray="6 5" /></Item>
      {gm && <Item label="Só GM"><rect x={1} y={1} width={20} height={8} rx={2} fill="none" stroke={PURPLE} strokeWidth={1.4} strokeDasharray="4 3" /></Item>}
    </div>
  );
}

// Desenha a árvore com o layout de arvoreLayout.js (pais acima, cônjuges
// lado a lado, filhos centrados abaixo — ver layoutGenealogia). Rolagem
// horizontal própria (svg responsivo com min-width) pra não quebrar o
// layout em tela pequena. Clique num cartão seleciona (destaca ancestrais/
// descendentes/cônjuges, painel com Pais/Cônjuge/Filhos abaixo); clique de
// novo ou no fundo limpa.
export function ArvoreGenealogica({ genealogia, characters, onAbrirFicha, gm }) {
  const reducedMotion = usePrefersReducedMotion();
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [redesenhoTick, setRedesenhoTick] = useState(0);
  useEffect(() => { setSelecionadoId(null); }, [genealogia?.id]);

  // `itensVisiveis` (mesma convenção de soMestre do resto do reino) filtra
  // nós e ligações individuais — não só a árvore inteira. Depois disso, uma
  // ligação cujo pai ficou oculto perde só esse pai (ou some de vez se não
  // sobrar nenhum) — ver ligacoesVisiveis em arvoreLayout.js.
  const nos = useMemo(() => itensVisiveis(genealogia?.nos, gm), [genealogia, gm]);
  const ligacoes = useMemo(() => ligacoesVisiveisNaArvore(nos, itensVisiveis(genealogia?.ligacoes, gm)), [genealogia, gm, nos]);
  const layout = useMemo(() => layoutGenealogia(nos, ligacoes), [nos, ligacoes]);
  const nosPorId = useMemo(() => new Map(layout.nos.map((n) => [n.id, n])), [layout]);
  const nosOriginaisPorId = useMemo(() => new Map(nos.map((n) => [n.id, n])), [nos]);

  // Grafo pai/filho/cônjuge sobre as ligações já visíveis — usado tanto pro
  // destaque de seleção quanto pro painel "Pais / Cônjuge / Filhos".
  const { paisDe, filhosDe, conjugesDe } = useMemo(() => {
    const paisDe = new Map(), filhosDe = new Map(), conjugesDe = new Map();
    for (const l of ligacoes) {
      if (!paisDe.has(l.filho)) paisDe.set(l.filho, []);
      paisDe.get(l.filho).push(...l.pais);
      for (const p of l.pais) {
        if (!filhosDe.has(p)) filhosDe.set(p, []);
        filhosDe.get(p).push(l.filho);
      }
      if (l.pais.length >= 2) {
        for (const p of l.pais) {
          if (!conjugesDe.has(p)) conjugesDe.set(p, new Set());
          for (const q of l.pais) if (q !== p) conjugesDe.get(p).add(q);
        }
      }
    }
    return { paisDe, filhosDe, conjugesDe };
  }, [ligacoes]);

  const destacados = useMemo(() => {
    if (!selecionadoId) return null;
    const set = new Set([selecionadoId]);
    function empilhar(mapa) {
      const pilha = [selecionadoId];
      while (pilha.length) {
        const atual = pilha.pop();
        for (const prox of mapa.get(atual) || []) {
          if (!set.has(prox)) { set.add(prox); pilha.push(prox); }
        }
      }
    }
    empilhar(paisDe);
    empilhar(filhosDe);
    for (const c of conjugesDe.get(selecionadoId) || []) set.add(c);
    return set;
  }, [selecionadoId, paisDe, filhosDe, conjugesDe]);

  function selecionar(id) {
    setSelecionadoId((prev) => (prev === id ? null : id));
  }
  function nomeDe(id) {
    const n = nosOriginaisPorId.get(id);
    if (!n) return "?";
    const p = n.personagemId ? (characters || []).find((c) => c.id === n.personagemId) : null;
    return p?.name || n.nome || "?";
  }

  const pessoaSelecionada = selecionadoId ? nosOriginaisPorId.get(selecionadoId) : null;
  const personagemSelecionado = pessoaSelecionada?.personagemId ? (characters || []).find((c) => c.id === pessoaSelecionada.personagemId) : null;
  const animando = !reducedMotion;

  return (
    <div>
      <div
        style={{ overflowX: "auto", border: `1px solid ${LINE}`, borderRadius: 8, padding: 8 }}
        onClick={() => selecionadoId && setSelecionadoId(null)}
      >
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 6 }}>
          <Btn variant="ghost" onClick={(e) => { e.stopPropagation(); setRedesenhoTick((t) => t + 1); }}>
            <RefreshCw size={12} /> Redesenhar
          </Btn>
        </div>
        <svg
          viewBox={`0 0 ${layout.largura} ${layout.altura}`}
          width={layout.largura} height={layout.altura}
          style={{ display: "block" }}
        >
          <g key={`${gm}-${redesenhoTick}`}>
            {layout.unioes.map((uniao, ui) => {
              const paisPos = uniao.pais.map((id) => nosPorId.get(id)).filter(Boolean);
              if (paisPos.length === 0) return null;
              const paisDestacados = !destacados || uniao.pais.every((id) => destacados.has(id));
              let troncoX, troncoY;
              let barra = null;
              if (paisPos.length >= 2) {
                const centros = paisPos.map((p) => p.x + CARTAO_LARGURA / 2);
                const barraY = Math.max(...paisPos.map((p) => p.y + CARTAO_ALTURA)) + 14;
                const minX = Math.min(...centros), maxX = Math.max(...centros);
                troncoX = (minX + maxX) / 2;
                troncoY = barraY;
                const delayUniao = Math.min(...uniao.filhos.map((f) => nosPorId.get(f.id)?.geracao ?? 0)) * 0.45;
                barra = (
                  <TracoGenealogico
                    d={`M ${minX} ${barraY} H ${maxX}`} cor={BRASS}
                    opacidadeSelecao={paisDestacados ? 1 : 0.2} atraso={delayUniao} animando={animando}
                  />
                );
              } else {
                troncoX = paisPos[0].x + CARTAO_LARGURA / 2;
                troncoY = paisPos[0].y + CARTAO_ALTURA;
              }
              return (
                <g key={ui}>
                  {barra}
                  {uniao.filhos.map((f, fi) => {
                    const filhoPos = nosPorId.get(f.id);
                    if (!filhoPos) return null;
                    const childCenterX = filhoPos.x + CARTAO_LARGURA / 2;
                    const childTopY = filhoPos.y;
                    const barramentoY = troncoY + 0.55 * (childTopY - troncoY);
                    const d = `M ${troncoX} ${troncoY} V ${barramentoY} H ${childCenterX} V ${childTopY}`;
                    const cor = f.soMestre && gm ? PURPLE : BRASS;
                    const destacado = !destacados || (paisDestacados && destacados.has(f.id));
                    return (
                      <g key={`${ui}-${fi}`}>
                        <TracoGenealogico d={d} cor={cor} tracejado={f.tracejado} opacidadeSelecao={destacado ? 1 : 0.2} atraso={filhoPos.geracao * 0.45} animando={animando} />
                        {f.tipo && (
                          <text x={childCenterX} y={childTopY - 4} fontSize={8} fill={MUTED} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" opacity={destacado ? 1 : 0.2}>
                            {f.tipo}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {layout.nos.map((pos) => {
              const no = nosOriginaisPorId.get(pos.id);
              if (!no) return null;
              return (
                <NoGenealogia
                  key={pos.id} no={no} characters={characters} x={pos.x} y={pos.y}
                  atraso={pos.geracao * 0.45} animando={animando} gm={gm}
                  selecionado={selecionadoId === pos.id}
                  apagado={!!destacados && !destacados.has(pos.id)}
                  onSelecionar={selecionar}
                />
              );
            })}
          </g>
        </svg>
      </div>

      <LegendaGenealogia gm={gm} />

      {pessoaSelecionada && (
        <div style={{ ...cardBox, marginTop: 8 }}>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT, marginBottom: 2 }}>
            {nomeDe(selecionadoId)}
          </div>
          {pessoaSelecionada.nota && <p style={{ fontSize: 12, color: MUTED, fontStyle: "italic", margin: "0 0 8px" }}>{pessoaSelecionada.nota}</p>}
          <PainelParentesco titulo="Pais" ids={paisDe.get(selecionadoId) || []} nomeDe={nomeDe} onClick={selecionar} />
          <PainelParentesco titulo="Cônjuge" ids={[...(conjugesDe.get(selecionadoId) || [])]} nomeDe={nomeDe} onClick={selecionar} />
          <PainelParentesco titulo="Filhos" ids={filhosDe.get(selecionadoId) || []} nomeDe={nomeDe} onClick={selecionar} />
          {personagemSelecionado && (
            <Btn variant="primary" onClick={() => onAbrirFicha && onAbrirFicha(personagemSelecionado.id)} style={{ marginTop: 4 }}>
              Abrir ficha
            </Btn>
          )}
        </div>
      )}
    </div>
  );
}

/* --- Edição GM de "Pessoas do reino": um editor por campo mesclável
   (estrutura/relacoes/genealogias — ver CAMPOS_MESCLAVEIS_PESSOAS em
   pessoasReino.js), usados dentro de BlocoEditavel. Mesmo estilo de forms do
   resto do app (EditorDeItensLista etc.): listas simples de adicionar/
   remover, nada de arrastar. */
function EditorEstruturaPessoas({ estrutura, setEstrutura, characters }) {
  const grupos = estrutura?.grupos || [];
  function atualizarGrupo(gi, patch) {
    setEstrutura((prev) => ({ ...prev, grupos: (prev.grupos || []).map((g, i) => (i === gi ? { ...g, ...patch } : g)) }));
  }
  function removerGrupo(gi) {
    setEstrutura((prev) => ({ ...prev, grupos: (prev.grupos || []).filter((_, i) => i !== gi) }));
  }
  function adicionarGrupo() {
    setEstrutura((prev) => ({ ...prev, grupos: [...(prev.grupos || []), { id: `grupo_${Date.now()}`, nome: "Novo grupo", funcao: "", membros: [] }] }));
  }
  function atualizarMembro(gi, mi, patch) {
    setEstrutura((prev) => ({
      ...prev,
      grupos: (prev.grupos || []).map((g, i) => (i !== gi ? g : { ...g, membros: (g.membros || []).map((m, j) => (j === mi ? { ...m, ...patch } : m)) })),
    }));
  }
  function removerMembro(gi, mi) {
    setEstrutura((prev) => ({
      ...prev,
      grupos: (prev.grupos || []).map((g, i) => (i !== gi ? g : { ...g, membros: (g.membros || []).filter((_, j) => j !== mi) })),
    }));
  }
  function adicionarMembro(gi) {
    setEstrutura((prev) => ({
      ...prev,
      grupos: (prev.grupos || []).map((g, i) => (i !== gi ? g : { ...g, membros: [...(g.membros || []), { nomeLivre: "Novo membro", cargo: "", ordem: (g.membros || []).length }] })),
    }));
  }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <input
        style={inputStyle} placeholder="Título da estrutura (ex: Pilares do Império)"
        value={estrutura?.titulo || ""} onChange={(e) => setEstrutura((prev) => ({ ...prev, titulo: e.target.value }))}
      />
      {grupos.map((g, gi) => (
        <div key={g.id || gi} style={cardBox}>
          <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
            <input style={{ ...inputStyle, fontWeight: 700 }} placeholder="Nome do grupo" value={g.nome || ""} onChange={(e) => atualizarGrupo(gi, { nome: e.target.value })} />
            <Btn variant="ghost" onClick={() => removerGrupo(gi)} aria-label="Remover grupo"><X size={12} /></Btn>
          </div>
          <input style={{ ...inputStyle, marginBottom: 10 }} placeholder="Função do grupo" value={g.funcao || ""} onChange={(e) => atualizarGrupo(gi, { funcao: e.target.value })} />
          <div style={{ display: "grid", gap: 8 }}>
            {(g.membros || []).map((m, mi) => (
              <div key={mi} style={{ ...cardBox, padding: 8, background: PANEL }}>
                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  <select
                    style={inputStyle} value={m.personagemId || ""}
                    onChange={(e) => atualizarMembro(gi, mi, e.target.value ? { personagemId: e.target.value, nomeLivre: undefined } : { personagemId: undefined, nomeLivre: m.nomeLivre || "" })}
                  >
                    <option value="">— nome livre (sem ficha) —</option>
                    {(characters || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <input
                    type="number" style={{ ...inputStyle, width: 64 }} placeholder="Ordem"
                    value={m.ordem ?? 0} onChange={(e) => atualizarMembro(gi, mi, { ordem: Number(e.target.value) })}
                  />
                  <Btn variant="ghost" onClick={() => removerMembro(gi, mi)} aria-label="Remover membro"><X size={11} /></Btn>
                </div>
                {!m.personagemId && (
                  <input style={{ ...inputStyle, marginBottom: 6 }} placeholder="Nome (sem ficha)" value={m.nomeLivre || ""} onChange={(e) => atualizarMembro(gi, mi, { nomeLivre: e.target.value })} />
                )}
                <input style={{ ...inputStyle, marginBottom: 6 }} placeholder="Cargo" value={m.cargo || ""} onChange={(e) => atualizarMembro(gi, mi, { cargo: e.target.value })} />
                {!m.personagemId && (
                  <input style={{ ...inputStyle, marginBottom: 6 }} placeholder="Nota (ex: Dossiê pendente)" value={m.nota || ""} onChange={(e) => atualizarMembro(gi, mi, { nota: e.target.value })} />
                )}
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: MUTED, cursor: "pointer" }}>
                  <input type="checkbox" checked={!!m.soMestre} onChange={(e) => atualizarMembro(gi, mi, { soMestre: e.target.checked })} /> Só o mestre vê
                </label>
              </div>
            ))}
          </div>
          <Btn onClick={() => adicionarMembro(gi)} style={{ marginTop: 8, padding: "4px 10px", fontSize: 11 }}><Plus size={12} /> Adicionar membro</Btn>
        </div>
      ))}
      <Btn onClick={adicionarGrupo}><Plus size={13} /> Adicionar grupo</Btn>
    </div>
  );
}

function EditorRelacoesPessoas({ relacoes, setRelacoes, characters }) {
  const lista = relacoes || [];
  function atualizar(i, patch) { setRelacoes((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r))); }
  function remover(i) { setRelacoes((prev) => prev.filter((_, idx) => idx !== i)); }
  function adicionar() { setRelacoes((prev) => [...(prev || []), { de: "", para: "", tipo: TIPOS_RELACAO[0].id, rotulo: "" }]); }
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {lista.map((r, i) => (
        <div key={i} style={{ ...cardBox, padding: 10, display: "grid", gap: 6 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <select style={inputStyle} value={r.de || ""} onChange={(e) => atualizar(i, { de: e.target.value })}>
              <option value="">De...</option>
              {(characters || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select style={inputStyle} value={r.tipo || ""} onChange={(e) => atualizar(i, { tipo: e.target.value })}>
              {TIPOS_RELACAO.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            <select style={inputStyle} value={r.para || ""} onChange={(e) => atualizar(i, { para: e.target.value })}>
              <option value="">Para...</option>
              {(characters || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <input style={inputStyle} placeholder="Rótulo (ex: mentora)" value={r.rotulo || ""} onChange={(e) => atualizar(i, { rotulo: e.target.value })} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: MUTED, cursor: "pointer" }}>
              <input type="checkbox" checked={!!r.soMestre} onChange={(e) => atualizar(i, { soMestre: e.target.checked })} /> Só o mestre vê
            </label>
            <Btn variant="ghost" onClick={() => remover(i)} aria-label="Remover relação"><X size={12} /></Btn>
          </div>
        </div>
      ))}
      <Btn onClick={adicionar}><Plus size={12} /> Adicionar relação</Btn>
    </div>
  );
}

function EditorGenealogiasPessoas({ genealogias, setGenealogias, characters }) {
  const lista = genealogias || [];
  function atualizarGenealogia(i, patch) { setGenealogias((prev) => prev.map((g, idx) => (idx === i ? { ...g, ...patch } : g))); }
  function removerGenealogia(i) { setGenealogias((prev) => prev.filter((_, idx) => idx !== i)); }
  function adicionarGenealogia() {
    setGenealogias((prev) => [...(prev || []), { id: `gen_${Date.now()}`, titulo: "Nova genealogia", nos: [], ligacoes: [], notas: [] }]);
  }
  function atualizarNo(gi, ni, patch) {
    setGenealogias((prev) => prev.map((g, i) => (i !== gi ? g : { ...g, nos: (g.nos || []).map((n, j) => (j === ni ? { ...n, ...patch } : n)) })));
  }
  function removerNo(gi, ni) {
    setGenealogias((prev) => prev.map((g, i) => (i !== gi ? g : { ...g, nos: (g.nos || []).filter((_, j) => j !== ni) })));
  }
  function adicionarNo(gi) {
    setGenealogias((prev) => prev.map((g, i) => (i !== gi ? g : { ...g, nos: [...(g.nos || []), { id: `no_${Date.now()}`, nome: "Novo nó" }] })));
  }
  function atualizarLigacao(gi, li, patch) {
    setGenealogias((prev) => prev.map((g, i) => (i !== gi ? g : { ...g, ligacoes: (g.ligacoes || []).map((l, j) => (j === li ? { ...l, ...patch } : l)) })));
  }
  function removerLigacao(gi, li) {
    setGenealogias((prev) => prev.map((g, i) => (i !== gi ? g : { ...g, ligacoes: (g.ligacoes || []).filter((_, j) => j !== li) })));
  }
  function adicionarLigacao(gi) {
    setGenealogias((prev) => prev.map((g, i) => (i !== gi ? g : { ...g, ligacoes: [...(g.ligacoes || []), { pais: [], filho: "", tipo: "" }] })));
  }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {lista.map((g, gi) => (
        <div key={g.id || gi} style={cardBox}>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input style={{ ...inputStyle, fontWeight: 700 }} placeholder="Título da genealogia" value={g.titulo || ""} onChange={(e) => atualizarGenealogia(gi, { titulo: e.target.value })} />
            <Btn variant="ghost" onClick={() => removerGenealogia(gi)} aria-label="Remover genealogia"><X size={12} /></Btn>
          </div>

          <div style={rotulo}>Nós</div>
          <div style={{ display: "grid", gap: 6, marginBottom: 8 }}>
            {(g.nos || []).map((n, ni) => (
              <div key={n.id || ni} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <input style={{ ...inputStyle, width: 90 }} placeholder="id do nó" value={n.id || ""} onChange={(e) => atualizarNo(gi, ni, { id: e.target.value })} />
                <select
                  style={inputStyle} value={n.personagemId || ""}
                  onChange={(e) => atualizarNo(gi, ni, e.target.value ? { personagemId: e.target.value, nome: undefined } : { personagemId: undefined, nome: n.nome || "" })}
                >
                  <option value="">— nome livre —</option>
                  {(characters || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {!n.personagemId && <input style={inputStyle} placeholder="Nome" value={n.nome || ""} onChange={(e) => atualizarNo(gi, ni, { nome: e.target.value })} />}
                <input style={inputStyle} placeholder="Nota (tooltip)" value={n.nota || ""} onChange={(e) => atualizarNo(gi, ni, { nota: e.target.value })} />
                <Btn variant="ghost" onClick={() => removerNo(gi, ni)} aria-label="Remover nó"><X size={11} /></Btn>
              </div>
            ))}
          </div>
          <Btn onClick={() => adicionarNo(gi)} style={{ fontSize: 11, marginBottom: 12 }}><Plus size={11} /> Adicionar nó</Btn>

          <div style={rotulo}>Ligações (filiação)</div>
          <div style={{ display: "grid", gap: 6, marginBottom: 8 }}>
            {(g.ligacoes || []).map((l, li) => (
              <div key={li} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  style={{ ...inputStyle, width: 140 }} placeholder="ids dos pais (vírgula)" value={(l.pais || []).join(",")}
                  onChange={(e) => atualizarLigacao(gi, li, { pais: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                />
                <select style={inputStyle} value={l.filho || ""} onChange={(e) => atualizarLigacao(gi, li, { filho: e.target.value })}>
                  <option value="">filho...</option>
                  {(g.nos || []).map((n) => <option key={n.id} value={n.id}>{n.id}</option>)}
                </select>
                <input style={inputStyle} placeholder="Tipo (ex: mãe e filha)" value={l.tipo || ""} onChange={(e) => atualizarLigacao(gi, li, { tipo: e.target.value })} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: MUTED, cursor: "pointer" }}>
                  <input type="checkbox" checked={!!l.tracejado} onChange={(e) => atualizarLigacao(gi, li, { tracejado: e.target.checked })} /> Tracejado
                </label>
                <Btn variant="ghost" onClick={() => removerLigacao(gi, li)} aria-label="Remover ligação"><X size={11} /></Btn>
              </div>
            ))}
          </div>
          <Btn onClick={() => adicionarLigacao(gi)} style={{ fontSize: 11 }}><Plus size={11} /> Adicionar ligação</Btn>
        </div>
      ))}
      <Btn onClick={adicionarGenealogia}><Plus size={13} /> Adicionar genealogia</Btn>
    </div>
  );
}

/* --- Aba Personagens: NPCs por reino e cidade --- */
function NpcsMundoView({ gm, factionFilter, npcsOverrides, onEditarCampoNpc, onRestaurarCampoNpc }) {
  const [popup, setPopup] = useState(null);
  const npcsMesclados = NPCS.map((n) => mesclarNpcComOverride(n, npcsOverrides?.[n.id]));
  const grupos = npcsPorReinoECidade(npcsMesclados);
  const nomeReino = (id) => (id === "katalao" ? "Katalão" : id);
  const visiveis = grupos.filter((r) => factionFilter === "Todos" || nomeReino(r.reino) === factionFilter);
  return (
    <div>
      {popup && (
        <MundoPopup
          acao={popup} gm={gm} onClose={() => setPopup(null)} onAcao={setPopup}
          npcsOverrides={npcsOverrides} onEditarCampoNpc={onEditarCampoNpc} onRestaurarCampoNpc={onRestaurarCampoNpc}
        />
      )}
      {visiveis.length === 0 && <p style={{ color: MUTED, fontSize: 13 }}>Nenhum NPC cadastrado para esse filtro.</p>}
      {visiveis.map((r) => (
        <div key={r.reino} style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Landmark size={15} color={FACTION_SEAL[nomeReino(r.reino)] || BRASS} />
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 16 }}>{nomeReino(r.reino)}</span>
          </div>
          {r.cidades.map((c) => (
            <div key={c.cidade} style={{ marginLeft: 6, paddingLeft: 12, borderLeft: `2px solid ${LINE}`, marginBottom: 12 }}>
              <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: BRASS_BRIGHT, marginBottom: 8 }}>{CIDADE_INFO[c.cidade]?.nome || c.cidade}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10 }}>
                {c.npcs.map((n) => <NpcCard key={n.id} npc={n} gm={gm} onOpen={(id) => setPopup({ tipo: "npc", id })} />)}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// Cartão de personagem da grade de Personagens — extraído pra reusar no modo
// Jogador (grade única) e no modo GM (PersonagensSplitGM, arrastável).
function CharacterCard({ c, onClick, draggable, onDragStart, dimmed }) {
  return (
    <button
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart}
      style={{
        textAlign: "left", background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 14,
        cursor: draggable ? "grab" : "pointer", color: "inherit", opacity: dimmed ? 0.6 : 1,
      }}
    >
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Retrato character={c} size={40} borderRadius={8} iconSize={20} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</div>
          <div style={{ fontSize: 11, color: BRASS, fontStyle: "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.epithet}</div>
        </div>
      </div>
      <div style={{ marginTop: 10, fontSize: 10.5, color: FACTION_SEAL[c.faction] || BRASS, fontFamily: "'IBM Plex Mono', monospace" }}>{c.faction}</div>
    </button>
  );
}

// Aba Personagens no modo GM: duas seções — "Jogadores veem" (character.
// visivelJogador true) e "Só GM" (false/ausente, o padrão pra ficha nova ou
// migrada — ver personagens.js) — arrastar um cartão de uma pra outra chama
// onSetVisivel pra virar visível/invisível pros jogadores (modo Jogador só
// mostra a seção "Jogadores veem", sem arrastar — ver o uso mais abaixo).
// Arrastar-e-soltar nativo (HTML5 draggable/dataTransfer), sem lib externa.
function PersonagensSplitGM({ characters, onOpen, onSetVisivel }) {
  const [arrastandoSobre, setArrastandoSobre] = useState(null); // "visivel" | "gm" | null — só pra destacar a seção
  const visiveis = characters.filter((c) => c.visivelJogador);
  const soGm = characters.filter((c) => !c.visivelJogador);

  function onDrop(e, destino) {
    e.preventDefault();
    setArrastandoSobre(null);
    const id = e.dataTransfer.getData("text/plain");
    if (!id) return;
    onSetVisivel(id, destino === "visivel");
  }

  function Secao({ titulo, lista, destino, icon: Icon, cor }) {
    const emDrag = arrastandoSobre === destino;
    return (
      <div
        onDragOver={(e) => { e.preventDefault(); setArrastandoSobre(destino); }}
        onDragLeave={() => setArrastandoSobre((v) => (v === destino ? null : v))}
        onDrop={(e) => onDrop(e, destino)}
        style={{ border: `1px dashed ${emDrag ? cor : "transparent"}`, borderRadius: 10, padding: emDrag ? 6 : 0, transition: "padding 0.1s" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
          <Icon size={14} color={cor} />
          <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: cor }}>{titulo}</span>
          <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>({lista.length})</span>
        </div>
        {lista.length === 0 ? (
          <div style={{ border: `1px dashed ${LINE}`, borderRadius: 8, padding: 18, textAlign: "center", color: MUTED, fontSize: 12 }}>
            Arraste um cartão pra cá.
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 14 }}>
            {lista.map((c) => (
              <CharacterCard
                key={c.id}
                c={c}
                onClick={() => onOpen(c.id)}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <p style={{ fontSize: 11, color: MUTED, margin: "-6px 0 16px", fontStyle: "italic" }}>
        Arraste um cartão entre as duas seções pra controlar o que os jogadores veem na aba Personagens.
      </p>
      <Secao titulo="Jogadores veem" lista={visiveis} destino="visivel" icon={Eye} cor="#4A9A6E" />
      <div style={{ height: 22 }} />
      <Secao titulo="Só GM" lista={soGm} destino="gm" icon={EyeOff} cor={EMBER} />
    </div>
  );
}

/* ---------------------------------------------------------------
   DEUSES
----------------------------------------------------------------*/
function GodsView({ gods, setGods, askConfirm }) {
  const [editing, setEditing] = useState(null);

  function addGod() {
    const g = { id: `god_${Date.now()}`, name: "Novo Deus", domain: "", description: "" };
    setGods((prev) => [...prev, g]);
    setEditing(g.id);
  }
  function update(id, key, value) {
    setGods((prev) => prev.map((g) => g.id === id ? { ...g, [key]: value } : g));
  }
  function remove(id, name) {
    askConfirm(`Remover o deus "${name}" do panteão? Essa ação não pode ser desfeita.`, () => {
      setGods((prev) => prev.filter((g) => g.id !== id));
    });
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionTitle icon={Sparkles}>Panteão</SectionTitle>
        <Btn variant="primary" onClick={addGod} style={{ marginBottom: 10 }}><Plus size={13} /> Novo Deus</Btn>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
        {gods.map((g) => (
          <div key={g.id} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 14 }}>
            {editing === g.id ? (
              <>
                <input style={{ ...inputStyle, marginBottom: 8, fontWeight: 700 }} value={g.name} onChange={(e) => update(g.id, "name", e.target.value)} />
                <input style={{ ...inputStyle, marginBottom: 8 }} placeholder="Domínio" value={g.domain} onChange={(e) => update(g.id, "domain", e.target.value)} />
                <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={g.description} onChange={(e) => update(g.id, "description", e.target.value)} />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 8 }}>
                  <Btn variant="primary" onClick={() => setEditing(null)}><Save size={12} /></Btn>
                </div>
              </>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: 16, color: BRASS_BRIGHT }}>{g.name}</div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <Btn variant="ghost" onClick={() => setEditing(g.id)}><Pencil size={13} /></Btn>
                    <Btn variant="ghost" onClick={() => remove(g.id, g.name)}><Trash2 size={13} /></Btn>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>{g.domain}</div>
                <p style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.5, margin: 0 }}>{g.description}</p>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   CAPA — hero + vitrine do Grupo C
----------------------------------------------------------------*/
// Frase da capa por grupo (mesa), já que cada mesa tem o seu elenco e sua história.
const GRUPO_CHAMADA = {
  c: "Dossiês táticos, singularidades e o destino dos Cavaleiros de Omem, reunidos num só lugar.",
  aurora: "Os mercenários de Beltezu e a mesa paralela do Sidepoint — mesmo mundo, outra história.",
  suth: "Os Três Pilares do Império de Suth — Imperadora, Parteira e Santa, e as guerreiras que os sustentam.",
};

// Reinos que aparecem como quadradinhos na capa (mesma grafia das facções).
const REINOS_CAPA = ["Hetalion", "Katalão", "Maxis Power", "Suth", "Goethia", "Amaranth/Omem"];
const REINO_ID_POR_NOME = { "Hetalion": "hetalion", "Katalão": "katalao", "Maxis Power": "maxis", "Suth": "suth", "Goethia": "goethia", "Amaranth/Omem": "amaranth" };

function CoverView({ characters, onOpenGrupo, onOpenReino }) {
  const doGrupo = (gid) => characters.filter((c) => grupoDoPersonagem(c) === gid);
  // O Grupo C segue a ordem manual (líder e sub-líder primeiro) também nas miniaturas.
  const rosterC = GRUPO_C_ORDER
    .map((id) => characters.find((c) => c.id === id))
    .filter(Boolean)
    .concat(doGrupo("c").filter((c) => !GRUPO_C_ORDER.includes(c.id)));
  const roster = { c: rosterC, aurora: doGrupo("aurora") };

  return (
    <div>
      <div style={{
        position: "relative", borderRadius: 10, overflow: "hidden", padding: "36px 28px",
        background: `radial-gradient(ellipse at 30% 20%, #00000018 0%, transparent 55%), linear-gradient(160deg, ${PURPLE} 0%, ${PURPLE_LIGHT} 100%)`,
        border: `1px solid ${LINE}`, marginBottom: 28, textAlign: "center",
      }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: `${PURPLE_TEXT}99`, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>UNIVERSO AMARANTH</div>
        <h1 style={{ fontFamily: "'Cinzel', serif", fontSize: 40, letterSpacing: 6, color: "#F0D98C", margin: "0 0 8px", textShadow: `0 2px 8px #00000040` }}>POINT</h1>
        <p style={{ color: PURPLE_TEXT, fontSize: 13.5, maxWidth: 480, margin: "0 auto", lineHeight: 1.6, fontStyle: "italic" }}>
          Escolha uma mesa ou um reino para ver os personagens.
        </p>
      </div>

      {/* Mesas: um quadrado por grupo, leva para Personagens daquele grupo */}
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.5, textTransform: "uppercase", color: MUTED, marginBottom: 10 }}>Mesas</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16, marginBottom: 28 }}>
        {GRUPOS.map((g) => {
          const membros = roster[g.id] || doGrupo(g.id);
          return (
            <button
              key={g.id}
              onClick={() => onOpenGrupo(g.id)}
              style={{
                textAlign: "left", cursor: "pointer", color: "inherit", borderRadius: 10, padding: 18,
                minHeight: 170, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14,
                background: `linear-gradient(160deg, ${g.cor}22 0%, ${PANEL_2} 70%)`, border: `1.5px solid ${g.cor}`,
                boxShadow: `0 2px 14px ${g.cor}22`,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {g.id === "c" ? <Crown size={18} color={g.cor} /> : <Swords size={18} color={g.cor} />}
                  <span style={{ fontFamily: "'Cinzel', serif", fontSize: 20, letterSpacing: 1, color: g.cor }}>{g.label}</span>
                </div>
                <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>{g.subtitulo}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ display: "flex" }}>
                  {membros.slice(0, 7).map((c, i) => (
                    <span key={c.id} title={c.name} style={{
                      width: 34, height: 34, borderRadius: "50%", marginLeft: i ? -8 : 0, overflow: "hidden",
                      border: `2px solid ${PANEL_2}`, display: "block",
                    }}>
                      <Retrato character={c} size={30} borderRadius="50%" iconSize={15} />
                    </span>
                  ))}
                </div>
                <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: MUTED, whiteSpace: "nowrap" }}>
                  {membros.length} personagens <ChevronRight size={12} style={{ verticalAlign: "middle" }} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Reinos: quadradinhos que levam para Personagens filtrado pelo reino */}
      <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.5, textTransform: "uppercase", color: MUTED, marginBottom: 10 }}>Reinos</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
        {REINOS_CAPA.map((nome) => {
          const cor = FACTION_SEAL[nome] || BRASS;
          const pcs = characters.filter((c) => c.faction === nome).length;
          const npcs = NPCS.filter((n) => n.reino === REINO_ID_POR_NOME[nome]).length;
          return (
            <button
              key={nome}
              onClick={() => onOpenReino(nome)}
              style={{
                aspectRatio: "1 / 1", cursor: "pointer", color: "inherit", borderRadius: 8, padding: 10,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, textAlign: "center",
                background: PANEL_2, border: `1px solid ${LINE}`, borderTop: `3px solid ${cor}`,
              }}
            >
              <Landmark size={22} color={cor} />
              <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT, lineHeight: 1.2 }}>{nome}</span>
              <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>
                {pcs} {pcs === 1 ? "ficha" : "fichas"}{npcs ? ` · ${npcs} NPCs` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------
   SAGAS — resumo dos acontecimentos de cada arco da campanha
----------------------------------------------------------------*/
const SAGA_STATUS_COLOR = { "Em andamento": BRASS_BRIGHT, "Concluída": "#7C8F7A", "Planejada": MUTED };

function SagasView({ sagas, setSagas, askConfirm }) {
  const [editing, setEditing] = useState(null);
  const [openId, setOpenId] = useState(sagas[0]?.id || null);

  function addSaga() {
    const s = { id: `saga_${Date.now()}`, title: "Nova Saga", status: "Planejada", summary: "" };
    setSagas((prev) => [...prev, s]);
    setEditing(s.id);
    setOpenId(s.id);
  }
  function update(id, key, value) {
    setSagas((prev) => prev.map((s) => s.id === id ? { ...s, [key]: value } : s));
  }
  function remove(id, title) {
    askConfirm(`Remover a saga "${title}"? Essa ação não pode ser desfeita.`, () => {
      setSagas((prev) => prev.filter((s) => s.id !== id));
    });
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionTitle icon={ScrollText}>Sagas</SectionTitle>
        <Btn variant="primary" onClick={addSaga} style={{ marginBottom: 10 }}><Plus size={13} /> Nova Saga</Btn>
      </div>

      {sagas.length === 0 && <p style={{ color: MUTED, fontSize: 12.5 }}>Nenhuma saga registrada ainda.</p>}

      {sagas.map((s) => {
        const open = openId === s.id;
        const isEditing = editing === s.id;
        return (
          <div key={s.id} style={{ border: `1px solid ${LINE}`, borderRadius: 8, marginBottom: 10, overflow: "hidden" }}>
            <button
              onClick={() => setOpenId(open ? null : s.id)}
              style={{
                width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "12px 16px", background: PANEL_2, border: "none", cursor: "pointer",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ScrollText size={16} color={BRASS} />
                <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT }}>{s.title}</span>
                <span style={{
                  fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 8px", borderRadius: 20,
                  border: `1px solid ${SAGA_STATUS_COLOR[s.status] || MUTED}`, color: SAGA_STATUS_COLOR[s.status] || MUTED,
                }}>{s.status}</span>
              </span>
              {open ? <ChevronDown size={16} color={MUTED} /> : <ChevronRight size={16} color={MUTED} />}
            </button>

            {open && (
              <div style={{ padding: 16, background: "#00000020" }}>
                {isEditing ? (
                  <>
                    <Field label="Título">
                      <input style={inputStyle} value={s.title} onChange={(e) => update(s.id, "title", e.target.value)} />
                    </Field>
                    <Field label="Status">
                      <select style={inputStyle} value={s.status} onChange={(e) => update(s.id, "status", e.target.value)}>
                        {Object.keys(SAGA_STATUS_COLOR).map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </Field>
                    <Field label="Resumo dos acontecimentos">
                      <textarea style={{ ...inputStyle, minHeight: 140, resize: "vertical" }} value={s.summary} onChange={(e) => update(s.id, "summary", e.target.value)} />
                    </Field>
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <Btn variant="primary" onClick={() => setEditing(null)}><Save size={12} /> Salvar</Btn>
                    </div>
                  </>
                ) : (
                  <>
                    <p style={{ fontSize: 13, color: MUTED, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: "0 0 14px" }}>
                      {s.summary || "Sem resumo ainda — clique em Editar para adicionar."}
                    </p>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                      <Btn variant="ghost" onClick={() => setEditing(s.id)}><Pencil size={13} /> Editar</Btn>
                      <Btn variant="danger" onClick={() => remove(s.id, s.title)}><Trash2 size={13} /> Excluir</Btn>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------
   OBJETIVOS — rastreador de metas ativas do grupo
----------------------------------------------------------------*/
const OBJ_STATUS = ["Ativo", "Pausado", "Concluído"];
const OBJ_STATUS_COLOR = { "Ativo": BRASS_BRIGHT, "Pausado": "#B0784F", "Concluído": "#7C8F7A" };

function ObjectivesView({ objectives, setObjectives, askConfirm }) {
  const [editing, setEditing] = useState(null);

  function addObjective() {
    const o = { id: `obj_${Date.now()}`, title: "Novo Objetivo", status: "Ativo", description: "" };
    setObjectives((prev) => [o, ...prev]);
    setEditing(o.id);
  }
  function update(id, key, value) {
    setObjectives((prev) => prev.map((o) => o.id === id ? { ...o, [key]: value } : o));
  }
  function remove(id, title) {
    askConfirm(`Remover o objetivo "${title}"? Essa ação não pode ser desfeita.`, () => {
      setObjectives((prev) => prev.filter((o) => o.id !== id));
    });
  }
  function cycleStatus(o) {
    const idx = OBJ_STATUS.indexOf(o.status);
    update(o.id, "status", OBJ_STATUS[(idx + 1) % OBJ_STATUS.length]);
  }

  const active = objectives.filter((o) => o.status === "Ativo");
  const others = objectives.filter((o) => o.status !== "Ativo");

  function renderCard(o) {
    const isEditing = editing === o.id;
    const color = OBJ_STATUS_COLOR[o.status];
    return (
      <div key={o.id} style={{
        background: PANEL_2, border: `1px solid ${o.status === "Ativo" ? BRASS : LINE}`, borderRadius: 8,
        padding: 14, marginBottom: 10, opacity: o.status === "Concluído" ? 0.7 : 1,
      }}>
        {isEditing ? (
          <>
            <input style={{ ...inputStyle, marginBottom: 8, fontWeight: 700 }} value={o.title} onChange={(e) => update(o.id, "title", e.target.value)} />
            <select style={{ ...inputStyle, marginBottom: 8 }} value={o.status} onChange={(e) => update(o.id, "status", e.target.value)}>
              {OBJ_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical" }} value={o.description} onChange={(e) => update(o.id, "description", e.target.value)} />
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
              <Btn variant="primary" onClick={() => setEditing(null)}><Save size={12} /> Salvar</Btn>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  onClick={() => cycleStatus(o)}
                  title="Clique para mudar o status"
                  style={{
                    width: 22, height: 22, borderRadius: "50%", border: `2px solid ${color}`, background: "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0,
                  }}
                >
                  {o.status === "Concluído" && <Check size={13} color={color} />}
                </button>
                <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT, textDecoration: o.status === "Concluído" ? "line-through" : "none" }}>{o.title}</span>
              </div>
              <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                <Btn variant="ghost" onClick={() => setEditing(o.id)}><Pencil size={12} /></Btn>
                <Btn variant="ghost" onClick={() => remove(o.id, o.title)}><Trash2 size={12} /></Btn>
              </div>
            </div>
            {o.description && <p style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.5, margin: "8px 0 0 30px" }}>{o.description}</p>}
            <div style={{ marginLeft: 30, marginTop: 6 }}>
              <span style={{
                fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 8px", borderRadius: 20,
                border: `1px solid ${color}`, color,
              }}>{o.status}</span>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionTitle icon={Target}>Objetivos do Grupo</SectionTitle>
        <Btn variant="primary" onClick={addObjective} style={{ marginBottom: 10 }}><Plus size={13} /> Novo Objetivo</Btn>
      </div>

      {active.length === 0 && others.length === 0 && <p style={{ color: MUTED, fontSize: 12.5 }}>Nenhum objetivo registrado ainda.</p>}

      {active.length > 0 && (
        <>
          <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>EM ANDAMENTO</div>
          {active.map(renderCard)}
        </>
      )}
      {others.length > 0 && (
        <>
          <div style={{ fontSize: 10.5, color: MUTED, margin: "18px 0 8px", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1 }}>PAUSADOS / CONCLUÍDOS</div>
          {others.map(renderCard)}
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   HABILIDADES — catálogo de referência (Habilidades Conhecidas)
----------------------------------------------------------------*/
function AbilityCatalogCard({ ability }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ background: "transparent", border: "none", cursor: "pointer", width: "100%", textAlign: "left", padding: 0, color: "inherit" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT }}>{ability.name}</span>
            {!ability.reviewed && <span style={{ marginLeft: 8, fontSize: 9.5, color: EMBER, fontFamily: "'IBM Plex Mono', monospace" }}>NÃO REVISADO</span>}
            {ability.revisado_v2 && <span style={{ marginLeft: 8, fontSize: 9.5, color: BRASS_BRIGHT, fontFamily: "'IBM Plex Mono', monospace" }}>ADAPTADA v2</span>}
          </div>
          {open ? <ChevronDown size={14} color={MUTED} /> : <ChevronRight size={14} color={MUTED} />}
        </div>
        <div style={{ fontSize: 10.5, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>
          {ability.category === "ativa" ? "Ativa" : "Passiva"} · {ability.subtype}{ability.cost ? ` · ${ability.cost}` : ""}
        </div>
      </button>
      {open && (
        <div style={{ marginTop: 8, borderTop: `1px solid ${LINE}`, paddingTop: 8 }}>
          {ability.intro && <p style={{ fontSize: 12.5, color: MUTED, margin: "0 0 8px", lineHeight: 1.5 }}>{ability.intro}</p>}
          {ability.tiers.map((t, i) => (
            <div key={i} style={{ fontSize: 12, color: PARCHMENT, marginBottom: 4, paddingLeft: 8, borderLeft: `2px solid ${LINE}` }}>{t}</div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   HABILIDADES — editor das disciplinas (02/12, pedido do Pedro): todas as
   disciplinas (arquétipos e Mago) com as habilidades, e o GM edita nome,
   custo e efeitos. As edições ficam em point_kv (data/edicoesHabilidades.js)
   e valem no app inteiro, inclusive na ficha.
----------------------------------------------------------------*/
function CampoDeHabilidade({ chave, campo, valor, gm, onSalvar }) {
  const def = definicaoDoCampo(campo);
  const [rascunho, setRascunho] = useState(valor ?? "");
  useEffect(() => { setRascunho(valor ?? ""); }, [valor]);
  const original = valorOriginal(chave, campo);
  const editado = (valor ?? "") !== (original ?? "");
  const salvar = () => {
    if (String(rascunho) === String(valor ?? "")) return;
    onSalvar(def.tipo === "numero" ? (rascunho === "" ? original : Number(rascunho)) : rascunho);
  };
  const estilo = { ...inputStyle, width: "100%", boxSizing: "border-box", fontSize: 12.5, padding: "5px 8px", borderColor: editado ? BRASS : LINE };
  return (
    <label style={{ display: "block", flex: def.tipo === "textoLongo" ? "1 1 100%" : def.tipo === "numero" ? "0 0 110px" : "1 1 160px", minWidth: 0 }}>
      <span style={{ display: "block", fontSize: 10.5, color: editado ? BRASS_BRIGHT : MUTED, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 2 }}>
        {def.rotulo}{editado ? " · editado" : ""}
      </span>
      {def.tipo === "textoLongo" ? (
        <textarea aria-label={`${def.rotulo} (${chave})`} disabled={!gm} rows={3} style={{ ...estilo, resize: "vertical", lineHeight: 1.45 }}
          value={rascunho} onChange={(e) => setRascunho(e.target.value)} onBlur={salvar} />
      ) : (
        <input aria-label={`${def.rotulo} (${chave})`} disabled={!gm} type={def.tipo === "numero" ? "number" : "text"} style={estilo}
          value={rascunho} onChange={(e) => setRascunho(e.target.value)} onBlur={salvar}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
      )}
      {editado && <span style={{ display: "block", fontSize: 10.5, color: MUTED, marginTop: 2 }}>Original: {String(original ?? "—")}</span>}
    </label>
  );
}

function CartaoDeHabilidadeEditavel({ chave, alvo, tag, gm, edicoes, onMudar, titulo }) {
  const campos = camposDaChave(chave);
  const editado = !!edicoes[chave];
  return (
    <div data-habilidade-editavel={chave} style={{ border: `1px solid ${editado ? BRASS : LINE}`, borderRadius: 8, padding: "10px 12px", background: PANEL, marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
        <strong style={{ fontSize: 13.5, color: PARCHMENT }}>{titulo || alvo.nome}</strong>
        {tag && <span style={{ fontSize: 10.5, color: MUTED, border: `1px solid ${LINE}`, borderRadius: 10, padding: "1px 8px" }}>{tag}</span>}
        {editado && gm && (
          <button type="button" onClick={() => onMudar(restaurarChave(edicoes, chave))}
            style={{ marginLeft: "auto", fontSize: 11, padding: "3px 10px", borderRadius: 6, border: `1px solid ${LINE}`, background: "transparent", color: MUTED, cursor: "pointer" }}>
            Restaurar original
          </button>
        )}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {campos.map((campo) => (
          <CampoDeHabilidade key={campo} chave={chave} campo={campo} valor={alvo[campo]} gm={gm}
            onSalvar={(v) => onMudar(editarCampo(edicoes, chave, campo, v))} />
        ))}
      </div>
    </div>
  );
}

function EditorDeHabilidades({ gm, edicoes, onMudar }) {
  const [busca, setBusca] = useState("");
  const catalogo = catalogoDeHabilidadesEditaveis();
  const termo = busca.trim().toLowerCase();
  const casa = (alvo) => !termo || Object.values(alvo).some((v) => typeof v === "string" && v.toLowerCase().includes(termo));
  const totalEditadas = Object.keys(edicoes).length;
  return (
    <div>
      <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: 18, color: PARCHMENT, margin: "4px 0 6px" }}>Disciplinas e habilidades</h2>
      <p style={{ fontSize: 12.5, color: MUTED, margin: "0 0 12px", lineHeight: 1.5 }}>
        {gm
          ? "Edite nome, custo e efeitos. A mudança vale no app inteiro (fichas, seletor de disciplinas e rolagens) assim que o campo perde o foco. Custos no formato \"2 MP\", \"1 SP\", \"1x por cena\" ou \"1 SP (1x por cena)\" continuam sendo descontados na ficha."
          : "Todas as disciplinas e as habilidades de cada uma. Só o GM edita."}
        {totalEditadas > 0 && ` ${totalEditadas} habilidade(s) com edição.`}
      </p>
      <input style={{ ...inputStyle, maxWidth: 360, marginBottom: 12 }} placeholder="Buscar habilidade, efeito ou descritor..." value={busca} onChange={(e) => setBusca(e.target.value)} />
      {catalogo.map((g) => {
        const gerais = g.gerais.filter((h) => casa(h.alvo));
        const variacoes = g.variacoes.map((v) => ({ ...v, habilidades: v.habilidades.filter((h) => casa(h.alvo)), mostraPassiva: v.alvoPassiva && casa(v.alvoPassiva) }))
          .filter((v) => v.habilidades.length || v.mostraPassiva || (!termo && v.alvoPassiva));
        if (!gerais.length && !variacoes.length) return null;
        const editadasNoGrupo = Object.keys(edicoes).filter((k) => [...g.gerais, ...g.variacoes.flatMap((v) => v.habilidades)].some((h) => h.chave === k) || g.variacoes.some((v) => v.chavePassiva === k)).length;
        return (
          <details key={g.grupo} open={!!termo} style={{ marginBottom: 10, border: `1px solid ${LINE}`, borderRadius: 10, padding: "6px 12px", background: `${PANEL}88` }}>
            <summary style={{ cursor: "pointer", fontFamily: "'Cinzel', serif", fontSize: 15, color: PARCHMENT, padding: "6px 0" }}>
              {g.grupo}
              <span style={{ fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", marginLeft: 8 }}>
                {g.variacoes.length} disciplina(s){editadasNoGrupo ? ` · ${editadasNoGrupo} editada(s)` : ""}
              </span>
            </summary>
            {gerais.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11.5, color: PURPLE, fontWeight: 600, margin: "4px 0 6px" }}>Gerais do arquétipo (valem em todas as variações)</div>
                {gerais.map((h) => <CartaoDeHabilidadeEditavel key={h.chave} {...h} gm={gm} edicoes={edicoes} onMudar={onMudar} />)}
              </div>
            )}
            {variacoes.map((v) => (
              <div key={v.id} style={{ marginTop: 12 }}>
                <div style={{ fontSize: 13, color: PURPLE, fontWeight: 700, margin: "4px 0 6px" }}>{g.grupo}: {v.nome}</div>
                {v.alvoPassiva && (v.mostraPassiva || !termo) && (
                  <CartaoDeHabilidadeEditavel chave={v.chavePassiva} alvo={v.alvoPassiva} titulo="Passiva" gm={gm} edicoes={edicoes} onMudar={onMudar} />
                )}
                {v.habilidades.map((h) => <CartaoDeHabilidadeEditavel key={h.chave} {...h} gm={gm} edicoes={edicoes} onMudar={onMudar} />)}
                {!v.habilidades.length && !termo && <p style={{ fontSize: 12, color: MUTED, margin: "0 0 6px" }}>Sem habilidades próprias.</p>}
              </div>
            ))}
          </details>
        );
      })}
    </div>
  );
}

function AbilitiesCatalogView({ gm = false, edicoes = {}, onMudarEdicoes = () => {} }) {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("Todas");
  const [revFilter, setRevFilter] = useState("Todas");

  const filtered = useMemo(() => {
    return ABILITIES_CATALOG.filter((a) => {
      const matchQuery = !query.trim() || a.name.toLowerCase().includes(query.toLowerCase());
      const matchCat = catFilter === "Todas" || a.category === catFilter;
      const matchRev = revFilter === "Todas" || (revFilter === "v2" ? !!a.revisado_v2 : !a.revisado_v2);
      return matchQuery && matchCat && matchRev;
    });
  }, [query, catFilter, revFilter]);

  const countV2 = ABILITIES_CATALOG.filter((a) => a.revisado_v2).length;

  return (
    <div>
      <EditorDeHabilidades gm={gm} edicoes={edicoes} onMudar={onMudarEdicoes} />

      <details style={{ marginTop: 20 }}>
        <summary style={{ cursor: "pointer", fontFamily: "'Cinzel', serif", fontSize: 12.5, color: MUTED, letterSpacing: 0.5, textTransform: "uppercase", padding: "8px 0" }}>
          Catálogo antigo arquivado ({ABILITIES_CATALOG.length} habilidades — desativado, só referência)
        </summary>
        <div style={{ marginTop: 10 }}>
      <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 14px" }}>
        Referência extraída de HABILIDADES_CONHECIDAS.docx. {countV2} de {ABILITIES_CATALOG.length} habilidades foram adaptadas ao sistema anterior (E/D viravam efeitos situacionais, sem número fixo; C/B/A carregavam os bônus diretos na ficha). Esse sistema não está mais em uso ativo — as fichas agora usam o catálogo de Procs acima.
      </p>
      <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <input style={{ ...inputStyle, maxWidth: 320 }} placeholder="Buscar habilidade..." value={query} onChange={(e) => setQuery(e.target.value)} />
        {["Todas", "ativa", "passiva"].map((cat) => (
          <button
            key={cat}
            onClick={() => setCatFilter(cat)}
            style={{
              fontSize: 11.5, padding: "5px 12px", borderRadius: 20, cursor: "pointer",
              border: `1px solid ${catFilter === cat ? BRASS : LINE}`,
              background: catFilter === cat ? `${BRASS}22` : "transparent",
              color: catFilter === cat ? BRASS_BRIGHT : MUTED, fontFamily: "'IBM Plex Mono', monospace",
            }}
          >{cat === "Todas" ? "Todas" : cat === "ativa" ? "Ativas" : "Passivas"}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {[["Todas", "Todas"], ["v2", "Adaptadas v2"], ["antiga", "Ainda no formato antigo"]].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setRevFilter(key)}
            style={{
              fontSize: 11.5, padding: "5px 12px", borderRadius: 20, cursor: "pointer",
              border: `1px solid ${revFilter === key ? BRASS_BRIGHT : LINE}`,
              background: revFilter === key ? `${BRASS}18` : "transparent",
              color: revFilter === key ? BRASS_BRIGHT : MUTED, fontFamily: "'IBM Plex Mono', monospace",
            }}
          >{label}</button>
        ))}
      </div>
      <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 10 }}>{filtered.length} habilidade(s)</div>
      {filtered.map((a) => <AbilityCatalogCard key={a.id} ability={a} />)}
      {filtered.length === 0 && <p style={{ color: MUTED, fontSize: 12.5 }}>Nenhuma habilidade encontrada.</p>}
        </div>
      </details>
    </div>
  );
}

/* ---------------------------------------------------------------
   DESCRITORES — aba com a tabela completa (data/descritores.json),
   agrupada por tipo, com busca/filtro e âncora por id (21/10).
----------------------------------------------------------------*/
function DescritoresView({ focoId }) {
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const cardRefs = useRef({});

  useEffect(() => {
    if (!focoId) return;
    const el = cardRefs.current[focoId];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focoId]);

  const buscaNormalizada = busca.trim().toLowerCase();
  const filtrados = DESCRITORES.filter((d) => {
    if (filtroTipo !== "todos" && d.tipo !== filtroTipo) return false;
    if (filtroStatus !== "todos" && d.status !== filtroStatus) return false;
    if (!buscaNormalizada) return true;
    return [d.nome, d.resumo, d.regra, d.usadoEm].some((campo) => campo.toLowerCase().includes(buscaNormalizada));
  });
  const agrupados = TIPOS_DESCRITOR
    .map((tipo) => ({ tipo, itens: filtrados.filter((d) => d.tipo === tipo) }))
    .filter((g) => g.itens.length > 0);
  const STATUS_LIST = ["Definido", "Etiqueta", "Em espera", "Futuro"];

  return (
    <div>
      <SectionTitle icon={Tags}>Descritores</SectionTitle>
      <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 12px" }}>
        Tabela completa dos descritores do Point. Passe o mouse, use Tab ou toque num descritor em qualquer lugar do app pra ver este mesmo pop-up — "Ver na aba Descritores" traz direto pro cartão correspondente aqui.
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <div style={{ flex: "1 1 220px", display: "flex", alignItems: "center", gap: 6, background: "#FFFFFF", border: `1px solid ${LINE}`, borderRadius: 4, padding: "6px 10px" }}>
          <Search size={14} color={MUTED} />
          <input
            value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, resumo, regra ou uso..."
            style={{ border: "none", outline: "none", flex: 1, fontSize: 13, fontFamily: "'Spectral', serif", background: "transparent", color: PARCHMENT }}
          />
        </div>
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} style={{ ...inputStyle, width: "auto" }}>
          <option value="todos">Todos os tipos</option>
          {TIPOS_DESCRITOR.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ ...inputStyle, width: "auto" }}>
          <option value="todos">Todos os status</option>
          {STATUS_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {agrupados.length === 0 && <p style={{ color: MUTED, fontSize: 13 }}>Nenhum descritor bate com a busca/filtro.</p>}

      {agrupados.map(({ tipo, itens }) => (
        <div key={tipo} style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "0 0 8px", textTransform: "uppercase" }}>{tipo}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
            {itens.map((d) => {
              const status = STATUS_BADGE_INFO[d.status];
              const destacado = focoId === d.id;
              return (
                <div
                  key={d.id} id={`descritor-${d.id}`}
                  ref={(el) => { cardRefs.current[d.id] = el; }}
                  style={{
                    background: destacado ? `${BRASS}22` : PANEL_2, border: `1px solid ${destacado ? BRASS_BRIGHT : LINE}`,
                    borderRadius: 8, padding: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14, color: PARCHMENT }}>{d.nome}{d.temN ? " N" : ""}</span>
                    {status && (
                      <span style={{ fontSize: 9, fontFamily: "'IBM Plex Mono', monospace", color: status.cor, border: `1px solid ${status.cor}88`, borderRadius: 10, padding: "1px 6px", whiteSpace: "nowrap" }}>
                        {status.label}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: BRASS, marginBottom: 6 }}>{d.resumo}</div>
                  <div style={{ fontSize: 11.5, color: MUTED, lineHeight: 1.45, marginBottom: 6 }}>{d.regra}</div>
                  <div style={{ fontSize: 10.5, color: MUTED, fontStyle: "italic" }}>Usado em: {d.usadoEm}</div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------
   REGRAS — sistema, status e equipamentos (Ficha_Base + patch notes)
----------------------------------------------------------------*/
function RulesView() {
  return (
    <div>
      <SectionTitle icon={BookOpen}>Regras do Sistema</SectionTitle>
      <p style={{ fontSize: 13, color: PARCHMENT, marginBottom: 10 }}>{CORE_RULES.testeBasico}</p>

      <div style={{ background: `${BRASS}18`, border: `1px solid ${BRASS}`, borderRadius: 8, padding: 12, marginBottom: 16 }}>
        <div style={{ fontSize: 10.5, color: BRASS_BRIGHT, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, marginBottom: 6, textTransform: "uppercase" }}>Ajuste em uso neste app</div>
        <p style={{ fontSize: 12.5, color: PARCHMENT, margin: 0, lineHeight: 1.5 }}>{CORE_RULES.ajusteEmUso}</p>
      </div>

      <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 6px", textTransform: "uppercase" }}>Recursos por rodada</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 14 }}>
        {CORE_RULES.recursos.map((r) => (
          <div key={r.nome} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 6, padding: 10 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: PARCHMENT }}>{r.nome}</div>
            <div style={{ fontSize: 11.5, color: MUTED }}>{r.desc}</div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 6px", textTransform: "uppercase" }}>Ordem da rodada</div>
      {CORE_RULES.rodada.map((f) => (
        <div key={f.fase} style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: BRASS_BRIGHT }}>{f.fase}</div>
          <ul style={{ margin: "4px 0", paddingLeft: 18 }}>
            {f.passos.map((p, i) => <li key={i} style={{ fontSize: 12, color: MUTED, marginBottom: 2 }}>{p}</li>)}
          </ul>
        </div>
      ))}

      <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 6px", textTransform: "uppercase" }}>Ação, acerto e confirmação</div>
      <ul style={{ margin: "0 0 14px", paddingLeft: 18 }}>
        {CORE_RULES.acao.map((p, i) => <li key={i} style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{p}</li>)}
      </ul>

      <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 6px", textTransform: "uppercase" }}>Ações extras (reações)</div>
      <ul style={{ margin: "0 0 14px", paddingLeft: 18 }}>
        {CORE_RULES.extras.map((p, i) => <li key={i} style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{p}</li>)}
      </ul>

      <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, margin: "14px 0 6px", textTransform: "uppercase" }}>Termos gerais</div>
      <ul style={{ margin: "0 0 14px", paddingLeft: 18 }}>
        {CORE_RULES.termosGerais.map((p, i) => <li key={i} style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{p}</li>)}
      </ul>

      <SectionTitle icon={Target}>Tipos de Ataque Base</SectionTitle>
      <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 10px" }}>
        Formas de atacar em sua forma genérica, sem personagem — cada um vira uma entrada na tabela de Ataques de quem aprender. "Acerto" é o bônus manual somado ao atributo escolhido; "Dano" é o bônus manual somado à Confirmação da ficha na rolagem de 1d10 por sucesso; "Ferida" é o valor causado por cada confirmação bem-sucedida.
      </p>
      {BASE_ATTACK_TYPES.map((t) => (
        <div key={t.id} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT }}>{t.nome}</span>
            <span style={{ fontSize: 10, color: BRASS, fontFamily: "'IBM Plex Mono', monospace" }}>{t.categoria}</span>
          </div>
          <div style={{ fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", margin: "4px 0" }}>
            Tipo: {TIPOS_ATAQUE[t.tipo]?.label} · {t.tipoAtaque || (t.custoMp ? `${t.custoMp}MP` : "Físico")} · Acerto {t.acerto} · Dano {t.dano} · Ferida {t.ferida}
            {t.modificadores && ` · ${t.modificadores.join(", ")}`}
          </div>
          <p style={{ fontSize: 12, color: MUTED, margin: "4px 0 0", lineHeight: 1.4 }}><TextoComDescritores texto={t.descricao} /></p>
          {t.cargaTest && (
            <p style={{ fontSize: 11, color: BRASS_BRIGHT, margin: "6px 0 0", fontStyle: "italic" }}>⚡ Carga: {t.cargaTest}</p>
          )}
        </div>
      ))}

      <SectionTitle icon={Swords}>Catálogo de Armas (tipos)</SectionTitle>
      <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 10px" }}>
        17 tipos genéricos de arma física (docs/ATUALIZACAO_21-10.md item 6). Na ficha, escolha o tipo e digite o nome da sua arma — os exemplos abaixo são só referência. Na ficha, marque qual descritor a arma usa (um ou os dois). "Pesado" é um extra: dados de ataque precisam de 7+ e a arma causa 2 feridas, nunca 2 agravantes (09/11: passando do Vigor, 1 agravante + 1 superficial; abaixo, 2 superficiais). "Leve" (09/11) é o oposto: acerta com 5+ (6+ contra Blindado) e causa no máximo 1 agravante; Leve e Pesado se anulam.
      </p>
      {ARMAS.map((a) => (
        <div key={a.id} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT }}>{a.nome}</span>
            <span style={{ fontSize: 10, color: BRASS, fontFamily: "'IBM Plex Mono', monospace" }}>{a.familia} · {ALCANCE_LABEL[a.alcance]}</span>
          </div>
          <div style={{ fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", margin: "4px 0" }}>
            Exemplos: {a.exemplos} · Feridas {a.feridas}{a.superficial ? " (superficial)" : ""}{a.extra ? ` · ${nomeDoToken(a.extra)}` : ""}{a.leve ? " · Leve" : ""}
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6, fontSize: 10 }}>
            <Descritor token={a.descritor1} />{a.descritor2 && <><span>ou</span><Descritor token={a.descritor2} /></>}
            {a.extra && <Descritor token={a.extra} />}
            {a.leve && <Descritor token="leve" />}
          </div>
          <div style={{ fontSize: 10, color: MUTED, marginTop: 4 }}>Proficiência: {PROFICIENCIAS_LIST.find((p) => p.key === profKeyDaArma(a))?.label}</div>
        </div>
      ))}

      <SectionTitle icon={ShieldHalf}>Catálogo de Armaduras (tipos)</SectionTitle>
      <p style={{ fontSize: 11.5, color: MUTED, margin: "-4px 0 10px" }}>
        12 tipos genéricos de armadura (docs/ATUALIZACAO_21-10.md item 7). Na ficha, escolha o tipo e digite o nome — os exemplos são só referência. Até 1 armadura + 1 escudo + 1 acessório ao mesmo tempo. Sem a perícia da família, a defesa rola com 1 dado a menos (campo manual provisório, igual às armas — a disciplina de perícia ainda não existe). Equipar uma peça marcada "SP ao equipar" quebra 1 SP na hora, mesmo sem usar — SP quebrado só volta no descanso longo (botão "Restaurar MP e SP").
      </p>
      {ARMADURAS.map((a) => (
        <div key={a.id} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: PARCHMENT }}>{a.nome}</span>
            <span style={{ fontSize: 10, color: BRASS, fontFamily: "'IBM Plex Mono', monospace" }}>{a.familia} · slot {a.slot}</span>
          </div>
          <div style={{ fontSize: 11, color: MUTED, fontFamily: "'IBM Plex Mono', monospace", margin: "4px 0" }}>
            Exemplos: {a.exemplos} · Defesa {a.bonusDefesa > 0 ? `+${a.bonusDefesa}` : "0"}
            {a.custoSpEquipar > 0 && ` · ${a.custoSpEquipar} SP ao equipar`}
            {a.custoManaAtivar > 0 && ` · ${a.custoManaAtivar} mana quebrada (ativa)`}
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6, fontSize: 10 }}>
            {a.descritoresConcedidos.map((id) => <Descritor key={id} token={id} />)}
          </div>
          {a.extra && <p style={{ fontSize: 10.5, color: MUTED, margin: "6px 0 0", fontStyle: "italic" }}><TextoComDescritores texto={a.extra} /></p>}
          <div style={{ fontSize: 10, color: MUTED, marginTop: 4 }}>Perícia: {a.periciaFamilia || "não exige"}</div>
        </div>
      ))}

      <SectionTitle icon={Flame}>Status e Efeitos</SectionTitle>
      {STATUS_EFFECTS.map((s) => (
        <div key={s.name} style={{ background: PANEL_2, border: `1px solid ${LINE}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, color: BRASS_BRIGHT }}>{s.name}</span>
            <span style={{ fontSize: 10.5, color: MUTED, fontFamily: "'IBM Plex Mono', monospace" }}>Teste: {s.teste}</span>
          </div>
          <p style={{ fontSize: 12, color: MUTED, margin: "6px 0 0", lineHeight: 1.5 }}><TextoComDescritores texto={s.texto} /></p>
        </div>
      ))}

      <SectionTitle icon={ShieldHalf}>Equipamentos</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, marginBottom: 6, textTransform: "uppercase" }}>Armas</div>
          {EQUIPMENT_REFERENCE.armas.map((w) => (
            <div key={w.nome} style={{ marginBottom: 6 }}>
              <div style={{ fontSize: 12.5, color: PARCHMENT, fontWeight: 600 }}>{w.nome}</div>
              <div style={{ fontSize: 11.5, color: MUTED }}>{w.perfil}</div>
            </div>
          ))}
        </div>
        <div>
          <div style={{ fontSize: 11, color: BRASS, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 0.5, marginBottom: 6, textTransform: "uppercase" }}>Armaduras</div>
          {EQUIPMENT_REFERENCE.armaduras.map((w) => (
            <div key={w.nome} style={{ marginBottom: 6 }}>
              <div style={{ fontSize: 12.5, color: PARCHMENT, fontWeight: 600 }}>{w.nome}</div>
              <div style={{ fontSize: 11.5, color: MUTED }}>{w.perfil}</div>
            </div>
          ))}
        </div>
      </div>
      <ul style={{ margin: "0 0 10px", paddingLeft: 18 }}>
        {EQUIPMENT_REFERENCE.patchNotes.map((p, i) => <li key={i} style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{p}</li>)}
      </ul>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {EQUIPMENT_REFERENCE.limites.map((p, i) => <li key={i} style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{p}</li>)}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------
   APP PRINCIPAL
----------------------------------------------------------------*/
// 08/12: ficha completa em pop-up por cima da Mesa (duplo clique no token >
// "Abrir ficha completa"), em vez de abrir outra aba. Esc, o X, a seta de
// voltar ou clicar fora fecham.
function PopupFichaMesa({ onFechar, children, nome }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onFechar(); };
    window.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", tecla); document.body.style.overflow = antes; };
  }, [onFechar]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Ficha de ${nome || "personagem"}`} data-ficha-popup onClick={onFechar}
      style={{ position: "fixed", inset: 0, zIndex: 60, background: "#2B211699", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "28px 18px", overflowY: "auto", boxSizing: "border-box" }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", width: "min(1180px, 100%)", background: PANEL, borderRadius: 14, boxShadow: "0 20px 60px #0007", padding: "16px 14px 22px", boxSizing: "border-box" }}>
        <button type="button" onClick={onFechar} aria-label="Fechar ficha" title="Fechar (Esc)"
          style={{ position: "absolute", top: -12, right: -12, zIndex: 2, border: `1px solid ${LINE}`, background: PANEL, color: PURPLE, borderRadius: 999, padding: 6, cursor: "pointer", display: "flex", boxShadow: "0 2px 8px #0004" }}>
          <X size={18} />
        </button>
        {children}
      </div>
    </div>
  );
}

export default function App({ onTrocarSite = null } = {}) {
  const [characters, setCharacters] = useState(SEED_CHARACTERS);
  const [kingdoms, setKingdoms] = useState(SEED_KINGDOMS);
  // Edições do GM sobre o dossiê de uma cidade (conteúdo fixo em
  // mundoDados.js) — nunca reescreve mundoDados.js, fica num objeto separado
  // { [cidadeId]: { campo: valor } }, mesclado na hora de exibir (ver
  // cidadeOverrides.js e CidadeView em WorldView).
  const [cidadesOverrides, setCidadesOverrides] = useState({});
  // Edições do GM sobre "Pessoas do reino" (estrutura/relações/genealogias) —
  // mesmo padrão de cidadesOverrides: nunca reescreve o que foi semeado, fica
  // num objeto separado { [reinoId]: { campo: valor } }, mesclado na hora de
  // exibir (ver pessoasReino.js e a aba "Pessoas" em WorldView).
  const [pessoasOverrides, setPessoasOverrides] = useState({});
  // Edições do GM sobre NPCs de mundo (nome/papel/texto/segredo/ganchos/retrato)
  // — mesmo padrão: nunca reescreve mundoDados.js, fica num objeto separado
  // { [npcId]: { campo: valor } }, mesclado na hora de exibir (ver
  // npcOverrides.js e NpcDetalhe em WorldView).
  const [npcsOverrides, setNpcsOverrides] = useState({});
  // 02/12: edições das habilidades das disciplinas (aba Habilidades). Aplicadas
  // nos dados em memória durante o render, antes de qualquer filho usar.
  const [edicoesHabilidades, setEdicoesHabilidades] = useState({});
  useMemo(() => aplicarEdicoes(edicoesHabilidades), [edicoesHabilidades]);
  // Rotas do mapa (ver rotasMapa.js) — dado do MUNDO, cruza reinos, por isso
  // é uma lista irmã de `kingdoms`, não um campo dentro de cada reino.
  const [rotas, setRotas] = useState([]);
  // Painel de Encontro (aba Confronto > Encontro, GM-only) — um único
  // encontro em andamento por vez (ver encontro.js); HP/MP/SP/Defesa/RN dos
  // combatentes-personagem continuam vivendo em `characters`, não aqui.
  const [encontro, setEncontro] = useState(() => criarEncontro());
  const [gods, setGods] = useState(SEED_GODS);
  const [sagas, setSagas] = useState(SEED_SAGAS);
  const [objectives, setObjectives] = useState(SEED_OBJECTIVES);
  const [tab, setTab] = useState("home");
  // Aba "Descritores" (21/10): o pop-up do componente <Descritor> dispara
  // este evento pro link "Ver na aba Descritores" funcionar de qualquer
  // profundidade da árvore, sem precisar passar setTab por prop em tudo.
  const [focoDescritorId, setFocoDescritorId] = useState(null);
  useEffect(() => {
    function onAbrirDescritor(e) {
      setTab("descritores");
      setFocoDescritorId(e.detail?.id || null);
    }
    window.addEventListener("point:abrir-descritor", onAbrirDescritor);
    return () => window.removeEventListener("point:abrir-descritor", onAbrirDescritor);
  }, []);
  const [subView, setSubView] = useState("list");
  const [selectedId, setSelectedId] = useState(null);
  const [fichaMesaId, setFichaMesaId] = useState(null); // 08/12: ficha em pop-up na Mesa
  useEffect(() => { if (tab !== "mesa") setFichaMesaId(null); }, [tab]);
  // 08/11: endereço direto pra ficha (#ficha=<id>, ver linkFicha.js) — a
  // Mesa abre "Abrir ficha completa" numa nova aba com esse link.
  useEffect(() => {
    function irPraFichaDoHash() {
      const id = fichaDoHash(window.location.hash);
      if (!id) return;
      setSelectedId(id);
      setTab("characters");
      setSubView("detail");
    }
    irPraFichaDoHash();
    window.addEventListener("hashchange", irPraFichaDoHash);
    return () => window.removeEventListener("hashchange", irPraFichaDoHash);
  }, []);
  // Saindo da ficha, tira o #ficha do endereço (senão recarregar a página
  // voltaria pra ela).
  useEffect(() => {
    if (tab === "characters" && subView === "detail") return;
    if (fichaDoHash(window.location.hash)) {
      try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) { /* ignora */ }
    }
  }, [tab, subView]);
  const [editingChar, setEditingChar] = useState(null);
  const [factionFilter, setFactionFilter] = useState("Todos");
  const [grupoFilter, setGrupoFilter] = useState("c"); // abre no Grupo C (campanha principal)
  // Ver como Jogador ou GM: esconde/mostra o conteúdo do mestre no Mundo e
  // nos NPCs. Sem login por enquanto: qualquer um pode trocar. Fica salvo só
  // neste navegador; começa em Jogador.
  const [modoVisao, setModoVisaoState] = useState(() => {
    // 07/12: GM salvo só vale se este navegador já passou pela senha.
    try {
      const m = normalizarModo(localStorage.getItem(CHAVE_MODO));
      return m === "gm" && !gmLiberadoNoNavegador() ? normalizarModo("jogador") : m;
    } catch (e) { return normalizarModo(null); }
  });
  const setModoVisao = (m) => {
    const v = normalizarModo(m);
    setModoVisaoState(v);
    try { localStorage.setItem(CHAVE_MODO, v); } catch (e) {}
  };
  const gm = modoVisao === "gm";
  // 08/11: na visão de Jogador, uma ficha só abre se estiver visível pra
  // jogadores ou se o Mestre deu ela a este jogador na Mesa (nome salvo no
  // navegador, ver MesaView/mesa.js). As fichas dadas são lidas da mesa
  // quando o jogador tenta abrir uma ficha "só GM".
  const [fichasDoJogadorMesa, setFichasDoJogadorMesa] = useState({ ids: [], carregado: false, chave: "" });
  const fichaAbertaId = fichaMesaId || (tab === "characters" && subView === "detail" ? selectedId : null);
  const fichaAberta = fichaAbertaId ? characters.find((c) => c.id === fichaAbertaId) : null;
  const precisaConferir = !gm && !!fichaAberta && !fichaAberta.visivelJogador;
  useEffect(() => {
    if (!precisaConferir) return undefined;
    let vivo = true;
    const chave = fichaAbertaId;
    setFichasDoJogadorMesa((f) => (f.chave === chave ? f : { ids: f.ids, carregado: false, chave }));
    let nome = "";
    try { nome = localStorage.getItem("point-mesa-jogador") || ""; } catch (e) { /* ignora */ }
    criarConexaoMesa(supabase).carregar()
      .then((st) => { if (vivo) setFichasDoJogadorMesa({ ids: nome ? fichasDoJogador(st.objetos, nome) : [], carregado: true, chave }); })
      .catch(() => { if (vivo) setFichasDoJogadorMesa({ ids: [], carregado: true, chave }); });
    return () => { vivo = false; };
  }, [precisaConferir, fichaAbertaId]);

  const [loaded, setLoaded] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const backupInputRef = useRef(null);
  const seedCheckedRef = useRef(false);
  // Sincronização em tempo real (29/10, ver sincronizacao.js):
  // snapshotRef = último estado de cada ficha confirmado no banco (Map
  // id -> ficha), ou null quando não há Supabase (modo offline, sem
  // sincronizar); ordensRef = posição de cada ficha na lista (coluna
  // `ordem`); chavesRef = último JSON de cada chave de point_kv lido ou
  // gravado (pra não regravar o que acabou de chegar de outra pessoa).
  const snapshotRef = useRef(null);
  const ordensRef = useRef(new Map());
  const charactersRef = useRef(characters);
  const envioRef = useRef({ timer: null, enviando: false, repetir: false });
  const chavesRef = useRef({});
  const [statusAoVivo, setStatusAoVivo] = useState(null);

  function askConfirm(message, action, options) {
    setConfirmState({ message, action, ...options });
  }

  // Blindagem contra repovoar o banco sem querer: se a tabela não tiver
  // point-characters (banco vazio — limpeza acidental, pausa longa do
  // projeto, migração) e o localStorage deste navegador tiver uma
  // quantidade plausível de personagens, pergunta antes de enviar — nunca
  // semeia silenciosamente (ver checkSeedOpportunity/commitSeedFromLocal em
  // storage.js, e a lógica de decisão em seedGuard.js). Recusar não semeia;
  // o ref garante que só pergunta uma vez por sessão (inclusive contra o
  // duplo-disparo do React.StrictMode em dev).
  useEffect(() => {
    if (seedCheckedRef.current) return;
    seedCheckedRef.current = true;
    (async () => {
      const opportunity = await checkSeedOpportunity();
      if (!opportunity) return;
      const { count } = opportunity;
      askConfirm(
        `O banco de dados do Supabase está vazio (sem personagens salvos). Este navegador tem ${count} personagem${count === 1 ? "" : "s"} salvo${count === 1 ? "" : "s"} localmente — enviar agora pra sincronizar com os outros aparelhos?`,
        () => { commitSeedFromLocal(); },
        { title: "Banco vazio — enviar dados locais?", confirmLabel: "Enviar", icon: Upload, tone: PURPLE }
      );
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        // 29/10: as fichas vêm da tabela point_personagens (uma linha por
        // ficha). Tabela vazia (primeiro acesso desta versão) = copia de
        // point_kv "point-characters" e sobe linha por linha (snapshot
        // vazio, o envio abaixo insere tudo). Sem Supabase/offline
        // (remotos === null) = modo antigo, sem sincronizar.
        const remotos = await carregarPersonagensRemotos(supabase);
        let loadedChars = null;
        if (remotos && remotos.length > 0) {
          loadedChars = remotos.map((r) => r.data);
          snapshotRef.current = new Map(remotos.map((r) => [r.id, r.data]));
          for (const r of remotos) ordensRef.current.set(r.id, r.ordem);
        } else {
          const c = await storage.get("point-characters");
          if (c?.value) loadedChars = JSON.parse(c.value);
          if (remotos) {
            snapshotRef.current = new Map();
            (loadedChars || []).forEach((ch, i) => { if (ch?.id) ordensRef.current.set(ch.id, i); });
          }
        }
        if (loadedChars) {
          // Migração de formato antigo -> novo (renomeia/remove ataques legados,
          // tipa ataques sem "tipo", repõe ataques padrão, corrige defaults de
          // Defesa/Resistência, atributos no formato antigo, Grupo/Raça+Classes,
          // `abilities` ausente, etc.) — extraída pra personagens.js, e chamada
          // via normalizarEstado tanto aqui quanto na importação de backup
          // (handleImportFile), pra um backup salvo num formato antigo não ficar
          // com campos em branco ou quebrar a UI quando restaurado.
          const migrated = normalizarEstado({ characters: loadedChars }).characters;
          // Reset de HP/MP/SP pedido nas sessões de revisão — roda só uma vez (marcado
          // por uma flag), pra não sobrescrever ajustes manuais feitos depois.
          // storage.get devolve undefined quando a chave não existe (ver storage.js),
          // então tratamos isso como "flag ainda não definida" = precisa resetar.
          let flagAlreadySet = false;
          try {
            const hpResetFlag = await storage.get("point-hp-reset-v1");
            flagAlreadySet = !!hpResetFlag?.value;
          } catch (e) {
            flagAlreadySet = false;
          }
          let finalChars = migrated;
          if (!flagAlreadySet) {
            finalChars = migrated.map((ch) => ({
              ...ch,
              hp: { current: 3, max: 3 },
              mp: { current: 3, max: 3 },
              sp: { current: 3, max: 3 },
            }));
            try { await storage.set("point-hp-reset-v1", "done"); } catch (e) {}
          }
          // Sidepoint: repõe o grupo Aurora em quem já tinha personagens salvos, de
          // forma idempotente e por personagem (ver rationale em sidepoint.js).
          let apagadosDeProposito = [];
          try {
            const rem = await storage.get("point-sidepoint-removidos");
            apagadosDeProposito = rem?.value ? JSON.parse(rem.value) : [];
          } catch (e) { apagadosDeProposito = []; }
          finalChars = reporSidepoint(finalChars, SIDEPOINT_CHARACTERS, apagadosDeProposito);
          // Suth: mesma reposição idempotente por personagem (ver suth.js), e a
          // ficha nova do Fate é aplicada uma única vez (marcador no próprio
          // objeto, não depende de storage).
          let apagadosSuth = [];
          try {
            const remSuth = await storage.get("point-suth-removidos");
            apagadosSuth = remSuth?.value ? JSON.parse(remSuth.value) : [];
          } catch (e) { apagadosSuth = []; }
          finalChars = reporSidepoint(finalChars, SUTH_CHARACTERS, apagadosSuth);
          finalChars = aplicarFichaSuthDoFate(finalChars, FICHA_NOVA_FATE);
          // Goethia: mesma reposição idempotente por personagem — a Erin Genova
          // não entra aqui, ela já é semente do Grupo C (id "erin") e não recebeu
          // ficha nova (só enriquecemos Pessoas/relações do reino pra ela).
          let apagadosGoethia = [];
          try {
            const remGoethia = await storage.get("point-goethia-removidos");
            apagadosGoethia = remGoethia?.value ? JSON.parse(remGoethia.value) : [];
          } catch (e) { apagadosGoethia = []; }
          finalChars = reporSidepoint(finalChars, GOETHIA_CHARACTERS, apagadosGoethia);
          // Hetalion: mesma reposição idempotente por personagem.
          let apagadosHetalion = [];
          try {
            const remHetalion = await storage.get("point-hetalion-removidos");
            apagadosHetalion = remHetalion?.value ? JSON.parse(remHetalion.value) : [];
          } catch (e) { apagadosHetalion = []; }
          finalChars = reporSidepoint(finalChars, HETALION_CHARACTERS, apagadosHetalion);
          setCharacters(finalChars);
        }
      } catch (e) {}
      try {
        const k = await storage.get("point-kingdoms");
        if (k?.value) {
          // Cidades semente novas (ex: Frontier) entram em quem já tinha reinos
          // salvos, de forma idempotente e por cidade (ver rationale em cidades.js).
          let reinos = JSON.parse(k.value);
          // Cidades no formato antigo ({name, description}) ganham id/x/y/capital/
          // resumo/visaoGeral/distritos/pessoas sem perder nada — mesma função
          // (normalizarEstado, que por sua vez chama migrarCidades em mapaMundo.js)
          // usada na importação de backup, ver handleImportFile. Roda antes da
          // reposição de sementes pra elas já chegarem no formato novo também.
          reinos = normalizarEstado({ kingdoms: reinos }).kingdoms;
          let cidadesRemovidas = [];
          try {
            const rem = await storage.get("point-cidades-removidas");
            cidadesRemovidas = rem?.value ? JSON.parse(rem.value) : [];
          } catch (e) { cidadesRemovidas = []; }
          reinos = reporCidadesSemente(reinos, SEED_KINGDOMS, cidadesRemovidas);
          // Reino Suth/Goethia: preenche visão geral/rebelião/economia/relações/
          // glossário/notas do mestre só enquanto a descrição ainda for o
          // rascunho antigo — não sobrescreve edição já feita (preencherReinoSuth
          // é genérica, reusada aqui pra Goethia também, ver suth.js).
          reinos = preencherReinoSuth(reinos, DADOS_SUTH);
          reinos = preencherReinoSuth(reinos, DADOS_GOETHIA);
          reinos = preencherReinoSuth(reinos, DADOS_HETALION);
          // Pessoas do reino (estrutura/relações/genealogias): semeia só quem
          // ainda não tem `pessoas` — idempotente, não sobrescreve edição do
          // GM nem um conteúdo semeado antes (ver pessoasReino.js).
          reinos = reporPessoasDoReino(reinos, SEMENTES_PESSOAS_REINO);
          setKingdoms(reinos);
        }
      } catch (e) {}
      try {
        const ov = await storage.get("point-cidades-overrides");
        if (ov?.value) setCidadesOverrides(normalizarEstado({ cidadesOverrides: JSON.parse(ov.value) }).cidadesOverrides);
      } catch (e) {}
      try {
        const pov = await storage.get("point-pessoas-overrides");
        if (pov?.value) setPessoasOverrides(normalizarEstado({ pessoasOverrides: JSON.parse(pov.value) }).pessoasOverrides);
      } catch (e) {}
      try {
        const nov = await storage.get("point-npcs-overrides");
        if (nov?.value) setNpcsOverrides(normalizarEstado({ npcsOverrides: JSON.parse(nov.value) }).npcsOverrides);
      } catch (e) {}
      try {
        const eh = await storage.get(CHAVE_EDICOES_HABILIDADES);
        if (eh?.value) setEdicoesHabilidades(normalizarEdicoes(JSON.parse(eh.value)));
      } catch (e) {}
      try {
        const g = await storage.get("point-gods");
        if (g?.value) setGods(JSON.parse(g.value));
      } catch (e) {}
      try {
        const s = await storage.get("point-sagas");
        if (s?.value) setSagas(JSON.parse(s.value));
      } catch (e) {}
      try {
        const o = await storage.get("point-objectives");
        if (o?.value) setObjectives(JSON.parse(o.value));
      } catch (e) {}
      try {
        const r = await storage.get("point-rotas");
        if (r?.value) setRotas(migrarRotas(JSON.parse(r.value)));
      } catch (e) {}
      try {
        const en = await storage.get("point-encontro");
        if (en?.value) setEncontro(normalizarEncontro(JSON.parse(en.value)));
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  // Fichas (29/10): cache local sempre; no banco, só o que mudou (campos de
  // topo de cada ficha alterada, ~250 ms depois da última mudança), via
  // point_personagem_patch, que mescla com o que já está lá.
  async function enviarFichasPendentes() {
    const envio = envioRef.current;
    const snap = snapshotRef.current;
    if (!snap || !supabase) return;
    if (envio.enviando) { envio.repetir = true; return; }
    envio.enviando = true;
    let falhou = false;
    try {
      const atuais = charactersRef.current;
      const { alterados, removidos } = diffPersonagens(snap, atuais);
      for (const { id, patch } of alterados) {
        const anterior = snap.get(id);
        snap.set(id, atuais.find((p) => p.id === id));
        let ordem = ordensRef.current.get(id);
        if (ordem == null) {
          ordem = Math.max(Date.now(), ...[...ordensRef.current.values()].map((v) => v + 1));
          ordensRef.current.set(id, ordem);
        }
        try { await enviarPatchPersonagem(supabase, id, patch, ordem); }
        catch (e) { if (anterior) snap.set(id, anterior); else snap.delete(id); falhou = true; }
      }
      for (const id of removidos) {
        const anterior = snap.get(id);
        snap.delete(id);
        try { await apagarPersonagemRemoto(supabase, id); }
        catch (e) { snap.set(id, anterior); falhou = true; }
      }
    } finally {
      envio.enviando = false;
    }
    if (envio.repetir || falhou) {
      envio.repetir = false;
      setTimeout(enviarFichasPendentes, falhou ? 3000 : 0);
    }
  }
  useEffect(() => {
    charactersRef.current = characters;
    if (!loaded) return;
    storage.setLocal("point-characters", JSON.stringify(characters));
    if (!snapshotRef.current || !supabase) return;
    clearTimeout(envioRef.current.timer);
    envioRef.current.timer = setTimeout(enviarFichasPendentes, 250);
  }, [characters, loaded]);

  // Demais chaves compartilhadas (point_kv): grava quando muda, menos
  // quando o valor acabou de chegar de outra pessoa (chavesRef).
  function salvarChave(chave, valor) {
    const json = JSON.stringify(valor);
    if (chavesRef.current[chave] === json) return;
    chavesRef.current[chave] = json;
    storage.set(chave, json).catch(() => {});
  }
  useEffect(() => { if (loaded) salvarChave("point-kingdoms", kingdoms); }, [kingdoms, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-cidades-overrides", cidadesOverrides); }, [cidadesOverrides, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-pessoas-overrides", pessoasOverrides); }, [pessoasOverrides, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-npcs-overrides", npcsOverrides); }, [npcsOverrides, loaded]);
  useEffect(() => { if (loaded) salvarChave(CHAVE_EDICOES_HABILIDADES, edicoesHabilidades); }, [edicoesHabilidades, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-gods", gods); }, [gods, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-sagas", sagas); }, [sagas, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-objectives", objectives); }, [objectives, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-rotas", rotas); }, [rotas, loaded]);
  useEffect(() => { if (loaded) salvarChave("point-encontro", encontro); }, [encontro, loaded]);

  // Tempo real (29/10): mudanças de outras pessoas chegam na hora — fichas
  // (point_personagens) e as demais chaves (point_kv). Ao (re)conectar,
  // recarrega tudo, pra cobrir o que passou enquanto a conexão estava fora.
  useEffect(() => {
    if (!loaded || !supabase || !snapshotRef.current) return undefined;
    function aplicarFichas(fn) {
      const atual = charactersRef.current;
      const novo = fn(atual);
      if (novo !== atual) { charactersRef.current = novo; setCharacters(novo); }
    }
    const setterDaChave = {
      "point-kingdoms": (v) => setKingdoms(v),
      "point-cidades-overrides": (v) => setCidadesOverrides(v),
      "point-pessoas-overrides": (v) => setPessoasOverrides(v),
      "point-npcs-overrides": (v) => setNpcsOverrides(v),
      [CHAVE_EDICOES_HABILIDADES]: (v) => setEdicoesHabilidades(normalizarEdicoes(v)),
      "point-gods": (v) => setGods(v),
      "point-sagas": (v) => setSagas(v),
      "point-objectives": (v) => setObjectives(v),
      "point-rotas": (v) => setRotas(migrarRotas(v)),
      "point-encontro": (v) => setEncontro(normalizarEncontro(v)),
    };
    return assinarMudancas(supabase, {
      aoMudarPersonagem: (linha) => aplicarFichas((atual) => aplicarLinhaRemota(atual, snapshotRef.current, ordensRef.current, linha)),
      aoApagarPersonagem: (id) => aplicarFichas((atual) => removerLinhaRemota(atual, snapshotRef.current, ordensRef.current, id)),
      aoMudarChave: (chave, valor) => {
        const setter = setterDaChave[chave];
        if (!setter) return;
        const json = JSON.stringify(valor);
        if (chavesRef.current[chave] === json) return;
        chavesRef.current[chave] = json;
        setter(valor);
      },
      aoReconectar: async () => {
        const linhas = await carregarPersonagensRemotos(supabase);
        if (linhas) aplicarFichas((atual) => aplicarRecarga(atual, snapshotRef.current, ordensRef.current, linhas));
      },
      aoMudarStatus: setStatusAoVivo,
    });
  }, [loaded]);

  const filtered = useMemo(() => {
    const porGrupo = grupoFilter === "todos" ? characters : characters.filter((c) => grupoDoPersonagem(c) === grupoFilter);
    return factionFilter === "Todos" ? porGrupo : porGrupo.filter((c) => c.faction === factionFilter);
  }, [characters, grupoFilter, factionFilter]);

  const selected = characters.find((c) => c.id === selectedId);

  function goToAdjacentCharacter(direction) {
    const list = filtered.length > 0 ? filtered : characters;
    const idx = list.findIndex((c) => c.id === selectedId);
    if (idx === -1) return;
    const nextIdx = (idx + direction + list.length) % list.length;
    setSelectedId(list[nextIdx].id);
  }

  function handleSave(c) {
    setCharacters((prev) => {
      const exists = prev.some((p) => p.id === c.id);
      return exists ? prev.map((p) => p.id === c.id ? c : p) : [...prev, c];
    });
    setSubView("detail");
    setSelectedId(c.id);
    setEditingChar(null);
  }
  function handleDelete(id) {
    setCharacters((prev) => prev.filter((c) => c.id !== id));
    setSubView("list");
    // Personagem semente do Sidepoint apagado de propósito entra numa lista de
    // exclusões, pra reposição automática do grupo Aurora não trazer ele de volta.
    if (SIDEPOINT_CHARACTERS.some((ch) => ch.id === id)) {
      (async () => {
        let lista = [];
        try {
          const rem = await storage.get("point-sidepoint-removidos");
          lista = rem?.value ? JSON.parse(rem.value) : [];
        } catch (e) { lista = []; }
        if (!Array.isArray(lista)) lista = [];
        if (!lista.includes(id)) lista.push(id);
        try { await storage.set("point-sidepoint-removidos", JSON.stringify(lista)); } catch (e) {}
      })();
    }
    // Mesma lógica pra uma ficha semente do grupo Suth (o Fate não entra aqui:
    // ele não é uma semente do SUTH_CHARACTERS, é uma ficha atualizada do
    // Grupo C que não deveria ser excluída por essa lista).
    if (SUTH_CHARACTERS.some((ch) => ch.id === id)) {
      (async () => {
        let lista = [];
        try {
          const rem = await storage.get("point-suth-removidos");
          lista = rem?.value ? JSON.parse(rem.value) : [];
        } catch (e) { lista = []; }
        if (!Array.isArray(lista)) lista = [];
        if (!lista.includes(id)) lista.push(id);
        try { await storage.set("point-suth-removidos", JSON.stringify(lista)); } catch (e) {}
      })();
    }
    // Mesma lógica pra uma ficha semente do grupo Goethia (a Erin não entra
    // aqui: ela é semente do Grupo C, não do GOETHIA_CHARACTERS).
    if (GOETHIA_CHARACTERS.some((ch) => ch.id === id)) {
      (async () => {
        let lista = [];
        try {
          const rem = await storage.get("point-goethia-removidos");
          lista = rem?.value ? JSON.parse(rem.value) : [];
        } catch (e) { lista = []; }
        if (!Array.isArray(lista)) lista = [];
        if (!lista.includes(id)) lista.push(id);
        try { await storage.set("point-goethia-removidos", JSON.stringify(lista)); } catch (e) {}
      })();
    }
    // Mesma lógica pra uma ficha semente do grupo Hetalion.
    if (HETALION_CHARACTERS.some((ch) => ch.id === id)) {
      (async () => {
        let lista = [];
        try {
          const rem = await storage.get("point-hetalion-removidos");
          lista = rem?.value ? JSON.parse(rem.value) : [];
        } catch (e) { lista = []; }
        if (!Array.isArray(lista)) lista = [];
        if (!lista.includes(id)) lista.push(id);
        try { await storage.set("point-hetalion-removidos", JSON.stringify(lista)); } catch (e) {}
      })();
    }
  }
  function handleRestoreDefaultAttacks(character) {
    const existingNames = new Set((character.attacks || []).map((a) => (a.nome || "").trim().toLowerCase()));
    const missing = defaultAttacksForCharacter().filter((a) => !existingNames.has(a.nome.trim().toLowerCase()));
    if (missing.length === 0) return;
    const updated = { ...character, attacks: [...(character.attacks || []), ...missing] };
    setCharacters((prev) => prev.map((p) => (p.id === character.id ? updated : p)));
  }
  function updateCharacterFields(characterId, patch) {
    setCharacters((prev) => prev.map((p) => (p.id === characterId ? { ...p, ...patch } : p)));
  }
  // Edição do GM num NPC de mundo (nome/papel/texto/retrato/segredo/ganchos) —
  // mesmo padrão não-destrutivo de editarCampoDossie/editarCampoPessoas (ver
  // npcOverrides.js). Fica aqui (não dentro de WorldView) porque NpcsMundoView
  // é chamada tanto de dentro de WorldView quanto direto da aba Personagens.
  function editarCampoNpc(npcId, campo, valor) {
    setNpcsOverrides((prev) => ({ ...prev, [npcId]: { ...(prev[npcId] || {}), [campo]: valor } }));
  }
  function restaurarCampoNpc(npcId, campo) {
    setNpcsOverrides((prev) => {
      if (!prev[npcId]) return prev;
      const restante = { ...prev[npcId] };
      delete restante[campo];
      const novo = { ...prev };
      if (Object.keys(restante).length === 0) delete novo[npcId]; else novo[npcId] = restante;
      return novo;
    });
  }
  function requestDeleteCharacter(c) {
    askConfirm(`Excluir a ficha de "${c.name}"? Essa ação não pode ser desfeita.`, () => handleDelete(c.id));
  }

  // Backup manual: agora que qualquer um com o link edita e apaga direto, sem
  // login, isso é a rede de segurança — baixa um .json com tudo (personagens +
  // reinos/deuses/sagas/objetivos) pra poder restaurar se algo for apagado.
  function handleExportBackup() {
    const backup = buildBackup({ characters, kingdoms, gods, sagas, objectives, cidadesOverrides, pessoasOverrides, npcsOverrides, rotas, encontro });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `point-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(file) {
    if (!file) return;
    let data;
    try {
      data = parseBackup(await file.text());
    } catch (e) {
      askConfirm(e.message || "Não foi possível ler esse arquivo.", () => {}, { title: "Falha ao importar", confirmLabel: "OK", icon: X, tone: EMBER });
      return;
    }
    askConfirm(
      "Importar esse arquivo substitui todos os personagens e o resto dos dados (reinos, deuses, sagas, objetivos) pelo conteúdo do backup. Essa ação não pode ser desfeita.",
      () => {
        // Um backup pode ter sido baixado antes de uma migração existir (ex:
        // cidade ainda com `description`, personagem sem `abilities`) — aplica
        // a mesma normalização do carregamento normal (normalizarEstado, usada
        // também no useEffect de carregamento acima) pra não restaurar dado
        // com campo em branco ou formato que quebra a UI.
        const normalizado = normalizarEstado(data);
        setCharacters(normalizado.characters);
        setKingdoms(normalizado.kingdoms);
        setGods(normalizado.gods);
        setSagas(normalizado.sagas);
        setObjectives(normalizado.objectives);
        setCidadesOverrides(normalizado.cidadesOverrides);
        setPessoasOverrides(normalizado.pessoasOverrides);
        setNpcsOverrides(normalizado.npcsOverrides);
        setRotas(normalizado.rotas);
        setEncontro(normalizado.encontro);
      },
      { title: "Importar backup", confirmLabel: "Importar", icon: Upload, tone: PURPLE }
    );
  }

  // A aba Jogadores só existe na visão de Mestre: trocando pra Jogador com
  // ela aberta, volta pra Mesa.
  useEffect(() => { if (!gm && (tab === "jogadores" || tab === "musica" || tab === "biblioteca")) setTab("mesa"); }, [gm, tab]);
  // O painel da trilha abre a aba "Música" (só para o Mestre).
  useEffect(() => {
    const abrir = (e) => { const a = e.detail?.aba; if (a === "mesa" || ((a === "musica" || a === "biblioteca") && gm)) { setTab(a); window.scrollTo(0, 0); } };
    window.addEventListener(EVENTO_ABRIR_ABA, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_ABA, abrir);
  }, [gm]);

  // Mesa (07/11): NPCs do mundo pro "falar como" do Mestre — só nome e
  // retrato (com as edições do Mestre por cima), nada de segredo.
  const { dados: biblioteca } = useBiblioteca();
  const npcsDaMesa = useMemo(
    () => NPCS.map((n) => {
      // Local do NPC pro separador do "Falar como": "Cidade (Reino)".
      const reino = kingdoms.find((k) => k.id === n.reino);
      const cidade = (reino?.cities || []).find((c) => c.id === n.cidade);
      const nomeCidade = cidade?.name || (n.cidade ? n.cidade.charAt(0).toUpperCase() + n.cidade.slice(1) : "");
      const local = nomeCidade ? (reino?.name ? `${nomeCidade} (${reino.name})` : nomeCidade) : (reino?.name || "Mundo");
      // Pop-up do token (07/11): só o que é público do NPC (papel e texto
      // da visão de jogador), nunca o segredo.
      const publico = npcVisivel({ ...n, ...(npcsOverrides?.[n.id] || {}) }, false) || {};
      return { id: n.id, nome: npcsOverrides?.[n.id]?.nome || n.nome, img: npcsOverrides?.[n.id]?.img ?? n.img, local, papel: publico.papel || "", texto: publico.texto || "" };
    }).concat(npcsParaMesa(biblioteca.npcs)), // 09/12: + NPCs da biblioteca (Point e DoD)
    [npcsOverrides, kingdoms, biblioteca.npcs],
  );

  const TABS = [
    { id: "home", label: "Início", icon: Home },
    { id: "objectives", label: "Objetivos", icon: Target },
    { id: "characters", label: "Personagens", icon: Users },
    { id: "compare", label: "Confronto", icon: Swords },
    { id: "mesa", label: "Mesa", icon: Dices },
    // 07/11: administração dos jogadores da Mesa — só na visão de Mestre.
    ...(gm ? [{ id: "jogadores", label: "Jogadores", icon: UserCog }] : []),
    // 09/12: gestão da trilha sonora — só na visão de Mestre.
    ...(gm ? [{ id: "musica", label: "Música", icon: MusicIcon }] : []),
    // 09/12: NPCs e imagens (a mesma biblioteca do DoD) — só na visão de Mestre.
    ...(gm ? [{ id: "biblioteca", label: "NPCs e imagens", icon: ImagesIcon }] : []),
    { id: "abilities", label: "Habilidades", icon: BookOpen },
    { id: "rules", label: "Regras", icon: ScrollText },
    { id: "descritores", label: "Descritores", icon: Tags },
    { id: "world", label: "Mundo", icon: MapIcon },
    { id: "gods", label: "Deuses", icon: Sparkles },
    { id: "sagas", label: "Sagas", icon: ScrollText },
  ];

  return (
    <div style={{
      fontFamily: "'Spectral', serif", background: `radial-gradient(ellipse at top, ${PANEL} 0%, ${PANEL_2} 100%)`,
      minHeight: 640, color: PARCHMENT, borderRadius: 10, overflow: "hidden", border: `1px solid ${LINE}`,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Spectral:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        .spin { animation: spin 0.4s linear; }
        @keyframes spin { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }
        .dot-pop { animation: dotPop 0.32s ease; }
        @keyframes dotPop { 0% { transform: scale(1); } 45% { transform: scale(1.45); } 100% { transform: scale(1); } }
        select, input, textarea { font-family: inherit; }
        ::selection { background: ${BRASS}55; }
        .point-nav { display: flex; gap: 4px; min-width: 0; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: thin; }
        .point-nav > button { flex-shrink: 0; white-space: nowrap; }
        @media (max-width: 1100px) {
          .point-header { padding: 12px 14px !important; }
          .point-nav { order: 3; flex: 1 1 100%; padding-bottom: 6px; }
        }
        @media (max-width: 600px) { .point-conteudo { padding: 14px !important; } }
        .mundo-rich p { margin: 0 0 8px; }
        .mundo-rich ul { margin: 0 0 8px; padding-left: 20px; }
        .mundo-rich button[data-term], .mundo-rich button[data-person] { border: none; background: none; padding: 0; font: inherit; color: #2F6D61; border-bottom: 1px dotted #2F6D61; cursor: pointer; }
        .mundo-grid2 { display: grid; gap: 14px; grid-template-columns: minmax(0,1fr) minmax(0,1fr); }
        @media (max-width: 760px) { .mundo-grid2 { grid-template-columns: minmax(0,1fr); } }
        .mapa-distritos svg { display: block; width: 100%; height: auto; }
        .mapa-distritos .region { cursor: pointer; }
        .mapa-distritos .region:hover .shape, .mapa-distritos .region:focus .shape { stroke: ${INK}; stroke-width: 2.5; }

        /* ---------- Painel de Encontro (Confronto > Encontro) ---------- */
        .pt-encontro-grid { display: grid; grid-template-columns: 1fr 330px; gap: 16px; align-items: start; }
        .pt-encontro-gaveta { position: sticky; top: 12px; }
        .pt-encontro-cartoes { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px; }
        @media (max-width: 900px) {
          .pt-encontro-grid { grid-template-columns: 1fr; }
          .pt-encontro-gaveta { position: static; }
        }

        /* ---------- Recursos animados: HP (coração) / MP (líquido) / SP (gás) ---------- */
        .pt-orb { position: relative; width: 28px; height: 28px; background: none; border: 0; padding: 0; overflow: visible; -webkit-tap-highlight-color: transparent; }
        @media (max-width: 480px) { .pt-orb { width: 24px; height: 24px; } }
        .pt-orb-svg, .pt-heart-svg { width: 100%; height: 100%; overflow: visible; display: block; }
        .pt-h-whole { fill: var(--hp); stroke: color-mix(in srgb, var(--hp) 60%, #000); stroke-width: 1.6; transition: opacity .15s; }
        .pt-h-shine { fill: none; stroke: #fff; stroke-opacity: .55; stroke-width: 2.2; stroke-linecap: round; transition: opacity .15s; }
        .pt-h-half { opacity: 0; transform-box: view-box; transform-origin: 24px 40px; transition: transform .7s cubic-bezier(.3,.7,.3,1), opacity .5s; }
        .pt-h-half path { fill: var(--hp); stroke: color-mix(in srgb, var(--hp) 60%, #000); stroke-width: 1.6; }
        .pt-h-crack { fill: none; stroke: var(--bg); stroke-width: 2.4; stroke-linejoin: round; stroke-linecap: round; stroke-dasharray: 100; stroke-dashoffset: 100; opacity: 0; transition: stroke-dashoffset .45s ease-out; }
        .pt-hp[data-s="crack"] .pt-h-crack { stroke-dashoffset: 0; opacity: 1; }
        .pt-hp[data-s="broken"] .pt-h-whole, .pt-hp[data-s="broken"] .pt-h-shine { opacity: 0; }
        .pt-hp[data-s="broken"] .pt-h-half { opacity: .5; }
        .pt-hp[data-s="broken"] .pt-h-half.pt-L { transform: translate(-4px,6px) rotate(-18deg); }
        .pt-hp[data-s="broken"] .pt-h-half.pt-R { transform: translate(4px,7px) rotate(20deg); }
        .pt-hp[data-s="broken"] .pt-h-half path { fill: var(--muted); stroke: var(--muted); }
        .pt-hp.pt-shake { animation: pt-shake .4s ease-out; }
        .pt-hp.pt-heal .pt-heart-svg { animation: pt-heal .7s ease-out; }
        @keyframes pt-shake { 0%, 100% { transform: none; } 20% { transform: translateX(-3px) rotate(-5deg); } 40% { transform: translateX(3px) rotate(5deg); } 60% { transform: translateX(-2px); } 80% { transform: translateX(2px); } }
        @keyframes pt-heal { 0% { transform: scale(.6); filter: brightness(2); } 60% { transform: scale(1.18); } 100% { transform: none; filter: none; } }
        .pt-shard { position: absolute; left: 50%; top: 45%; width: 7px; height: 9px; background: var(--hp); clip-path: polygon(0 0, 100% 30%, 40% 100%); pointer-events: none; animation: pt-shard .95s cubic-bezier(.2,.6,.4,1) forwards; }
        @keyframes pt-shard { 0% { transform: translate(0,0) rotate(0); opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) rotate(var(--rot)); opacity: 0; } }
        .pt-glass-bg { fill: color-mix(in srgb, var(--mp) 10%, transparent); }
        .pt-glass { fill: none; stroke: var(--mp); stroke-width: 2.2; }
        .pt-glint { fill: none; stroke: #fff; stroke-opacity: .6; stroke-width: 2.4; stroke-linecap: round; }
        .pt-liquid { fill: var(--mp); transform: translateY(calc((1 - var(--lv, 1)) * 50px - 6px)); transition: transform .5s cubic-bezier(.5,.05,.7,.4); }
        .pt-mp[data-full="true"] .pt-liquid { transition: transform .6s cubic-bezier(.2,.7,.3,1); }
        .pt-wv { animation: pt-wave 2.4s linear infinite; }
        .pt-wv2 { animation-duration: 3.4s; animation-direction: reverse; opacity: .55; transform: translateY(2px); }
        @keyframes pt-wave { from { transform: translateX(0); } to { transform: translateX(-48px); } }
        .pt-mp.pt-slosh .pt-orb-svg { animation: pt-slosh .6s ease-in-out; }
        @keyframes pt-slosh { 0%, 100% { transform: none; } 20% { transform: rotate(-10deg); } 45% { transform: rotate(8deg); } 70% { transform: rotate(-4deg); } }
        .pt-drip { position: absolute; left: 50%; bottom: 6%; width: 6px; height: 9px; margin-left: -3px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; background: var(--mp); opacity: 0; animation: pt-drip .5s ease-in forwards; }
        @keyframes pt-drip { 0% { transform: translateY(0) scale(.5); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(46px) scale(1); opacity: 0; } }
        .pt-sp .pt-ring { fill: none; stroke: var(--sp); stroke-width: 1.6; stroke-dasharray: 3 4; opacity: .8; }
        .pt-gas { position: absolute; inset: 3px; border-radius: 50%; clip-path: circle(50%); transition: opacity .8s, transform .8s; }
        .pt-sp[data-full="false"] .pt-gas { opacity: 0; transform: scale(.4); }
        .pt-sp.pt-evap .pt-gas { clip-path: none; }
        .pt-blob { position: absolute; left: var(--x); top: var(--y); width: 55%; height: 55%; border-radius: 50%; filter: blur(3px); background: radial-gradient(circle at 40% 40%, color-mix(in srgb, var(--sp) 70%, #fff), var(--sp) 55%, transparent 72%); animation: pt-drift var(--d) ease-in-out infinite alternate; }
        @keyframes pt-drift { from { transform: translate(-3px,2px) scale(.95); } to { transform: translate(4px,-3px) scale(1.12); } }
        .pt-sp.pt-evap .pt-blob { animation: pt-evap-blob 1.5s ease-in forwards; animation-delay: calc(var(--i) * .08s); }
        @keyframes pt-evap-blob { 0% { transform: translate(0,0) scale(1); opacity: 1; filter: blur(3px); } 100% { transform: translate(var(--ex), -70px) scale(2.2); opacity: 0; filter: blur(9px); } }
        .pt-wisp { position: absolute; left: 30%; top: 20%; width: 40%; height: 40%; border-radius: 50%; background: color-mix(in srgb, var(--sp) 55%, transparent); filter: blur(6px); pointer-events: none; animation: pt-wisp-kf 1.7s ease-out forwards; }
        @keyframes pt-wisp-kf { 0% { transform: translate(0,0) scale(.6); opacity: .8; } 100% { transform: translate(var(--wx), -80px) scale(2.4); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .pt-orb, .pt-orb *, .pt-shard, .pt-drip, .pt-wisp { animation-duration: .01ms !important; transition-duration: .01ms !important; } }

        /* ---------- rolagem animada: dados 3d10 (Teste/Ataque/Magia/Confronto) ---------- */
        .pt-dice-stage { display: flex; justify-content: center; flex-wrap: wrap; align-items: flex-end; gap: clamp(10px, 4vw, 34px); padding: 42px 8px 30px; border-radius: 8px;
          background: radial-gradient(ellipse at 50% 80%, color-mix(in srgb, var(--pt-brass) 18%, transparent), transparent 65%), var(--pt-panel2); border: 1px solid var(--pt-line); }
        .pt-die { position: relative; background: none; border: 0; padding: 0; width: 92px; height: 118px; }
        .pt-die-body { display: block; transform-origin: 50% 60%; }
        .pt-die-svg { width: 92px; height: 100px; overflow: visible; display: block; }
        .pt-d-face { fill: var(--pt-panel); stroke: var(--pt-ink); stroke-width: 3; stroke-linejoin: round; transition: fill .3s; }
        .pt-d-line { fill: none; stroke: var(--pt-line); stroke-width: 1.6; }
        .pt-d-num { font: 700 31px 'Cinzel', serif; fill: var(--pt-ink); text-anchor: middle; dominant-baseline: middle; paint-order: stroke; stroke: var(--pt-panel); stroke-width: 4px; }
        .pt-die-shadow { position: absolute; left: 14px; right: 14px; bottom: 4px; height: 10px; border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,.35), transparent); }
        .pt-die.pt-win .pt-d-face { fill: color-mix(in srgb, var(--pt-brass) 30%, var(--pt-panel)); stroke: var(--pt-brass-hi); }
        .pt-die.pt-crit .pt-d-face { fill: color-mix(in srgb, var(--pt-ember) 32%, var(--pt-panel)); stroke: var(--pt-ember); }
        .pt-die.pt-crit::after { content: ""; position: absolute; left: 50%; top: 44px; width: 30px; height: 30px; margin: -15px; border-radius: 50%; border: 3px solid var(--pt-ember); animation: pt-burst .8s ease-out both; }
        .pt-die.pt-one .pt-d-face { opacity: .5; }
        .pt-die.pt-sel .pt-die-svg { filter: drop-shadow(0 0 6px var(--pt-purple2)); }
        .pt-die.pt-sel::before { content: ""; position: absolute; inset: -6px -4px 8px; border: 2px dashed var(--pt-purple2); border-radius: 14px; }
        .pt-die.pt-tumble .pt-die-body { animation: pt-tumble 1s cubic-bezier(.3,.6,.4,1) var(--d, 0s) both; }
        .pt-die.pt-tumble .pt-die-shadow { animation: pt-shadow 1s ease-in var(--d, 0s) both; }
        .pt-die.pt-land .pt-die-body { animation: pt-landing .35s ease-out; }
        @keyframes pt-tumble { 0% { transform: translateY(-150px) rotate(-220deg) scale(.7); } 34% { transform: translateY(0) rotate(80deg) scale(1); } 50% { transform: translateY(-48px) rotate(210deg); } 68% { transform: translateY(0) rotate(320deg); } 82% { transform: translateY(-14px) rotate(350deg); } 100% { transform: translateY(0) rotate(360deg); } }
        @keyframes pt-shadow { 0% { opacity: .1; transform: scale(.4); } 34%, 68%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .4; transform: scale(.6); } 82% { opacity: .7; transform: scale(.85); } }
        @keyframes pt-landing { 0% { transform: scale(1.12, .88); } 60% { transform: scale(.97, 1.04); } 100% { transform: none; } }
        @keyframes pt-burst { from { transform: scale(.4); opacity: 1; } to { transform: scale(3.4); opacity: 0; } }
        .pt-die.pt-pulse .pt-d-face { animation: pt-pulseglow .5s ease-out; }
        @keyframes pt-pulseglow { 0% { filter: brightness(1); } 40% { filter: brightness(1.9); } 100% { filter: brightness(1); } }
        @media (prefers-reduced-motion: reduce) { .pt-die, .pt-die * { animation-duration: .01ms !important; transition-duration: .01ms !important; } }

        /* ---------- Árvore do mundo (Mundo > Árvore) — porte do artefato aprovado,
           CSS inteiro escopado sob .arv-mundo; variáveis de cor mapeadas pras
           constantes do app onde o PROMPT pediu, resto mantido literal. ---------- */
        .arv-mundo {
          --bg: ${PANEL_2}; --panel: ${PANEL}; --panel2: #EADFC0; --line: ${LINE}; --ink: ${INK}; --muted: ${MUTED};
          --brass: ${BRASS}; --brass-hi: ${BRASS_BRIGHT}; --ember: ${EMBER}; --purple: ${PURPLE}; --purple2: ${PURPLE_LIGHT}; --on-purple: ${PURPLE_TEXT};
          --t-mundo: #4B3B6B; --t-reino: #A9762C; --t-cidade: #2F6D61; --t-org: #6B5590; --t-pessoa: #6B5D45; --t-deus: #B5654A; --t-mesa: #4A6B96; --t-saga: #8C9A4E; --t-gen: #4A7A4E; --t-grupo: #6B5D45;
          --warn: #B5651D; --ok: #3F7A4A;
          --font-display: 'Cinzel', Georgia, serif; --font-body: 'Spectral', Georgia, serif; --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
          background: var(--bg); color: var(--ink); font-family: var(--font-body); font-size: 15px; line-height: 1.45;
        }
        .arv-mundo, .arv-mundo * { box-sizing: border-box; }
        .arv-mundo button, .arv-mundo input { font: inherit; color: inherit; }
        .arv-mundo button { cursor: pointer; }
        .arv-mundo *:focus-visible { outline: 2px solid var(--purple2); outline-offset: 2px; }
        .arv-mundo .wrap { max-width: 980px; margin: 0 auto; padding: 14px; }
        .arv-mundo h1 { font: 700 28px var(--font-display); letter-spacing: .14em; color: var(--brass-hi); margin: 0; }
        .arv-mundo .sub { font: 500 11px var(--font-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin-top: 4px; }
        .arv-mundo .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin: 18px 0 14px; }
        .arv-mundo .stat { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; }
        .arv-mundo .stat b { display: block; font: 700 24px var(--font-display); color: var(--brass-hi); line-height: 1.1; }
        .arv-mundo .stat span { font: 500 10px var(--font-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
        .arv-mundo .stat.warn b { color: var(--warn); }
        .arv-mundo .tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; }
        .arv-mundo .tools input[type=search] { flex: 1 1 220px; min-width: 0; background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; min-height: 38px; }
        .arv-mundo .btn { font: 600 11.5px var(--font-display); letter-spacing: .06em; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--line); background: var(--panel2); min-height: 38px; }
        .arv-mundo .btn[aria-pressed="true"] { background: var(--purple); color: var(--on-purple); border-color: transparent; }
        .arv-mundo .btn:hover { border-color: var(--brass); }
        .arv-mundo .tree { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 12px 10px 14px; }
        .arv-mundo ul.t { list-style: none; margin: 0; padding: 0; }
        .arv-mundo ul.t ul.t { margin-left: 15px; padding-left: 15px; border-left: 1.5px solid var(--line); }
        .arv-mundo li.n { position: relative; margin: 2px 0; }
        .arv-mundo ul.t ul.t > li.n::before { content: ""; position: absolute; left: -15px; top: 17px; width: 13px; border-top: 1.5px solid var(--line); }
        .arv-mundo .row { display: flex; align-items: center; gap: 8px; min-height: 34px; width: 100%; text-align: left; background: none; border: 0; border-radius: 6px; padding: 3px 8px; }
        .arv-mundo button.row:hover { background: var(--panel2); }
        .arv-mundo .am-caret-btn { background: none; border: 0; padding: 0; width: 14px; flex: none; display: flex; align-items: center; justify-content: center; }
        .arv-mundo .am-linha-alvo { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; background: none; border: 0; padding: 3px 8px 3px 0; text-align: left; border-radius: 6px; }
        .arv-mundo .am-linha-alvo:hover { background: var(--panel2); }
        .arv-mundo .caret { width: 14px; flex: none; color: var(--muted); transition: transform .18s; font-size: 11px; text-align: center; display: inline-block; }
        .arv-mundo [aria-expanded="true"] > .caret { transform: rotate(90deg); }
        .arv-mundo .glyph { width: 10px; height: 10px; flex: none; background: var(--c); display: inline-block; }
        .arv-mundo .g-mundo { --c: var(--t-mundo); border-radius: 50%; width: 14px; height: 14px; }
        .arv-mundo .g-reino { --c: var(--t-reino); clip-path: polygon(0 100%, 0 30%, 25% 55%, 50% 0, 75% 55%, 100% 30%, 100% 100%); width: 14px; height: 12px; }
        .arv-mundo .g-cidade { --c: var(--t-cidade); border-radius: 2px; }
        .arv-mundo .g-org { --c: var(--t-org); transform: rotate(45deg); width: 9px; height: 9px; }
        .arv-mundo .g-pessoa { --c: var(--t-pessoa); border-radius: 50%; width: 8px; height: 8px; }
        .arv-mundo .g-deus { --c: var(--t-deus); clip-path: polygon(50% 0, 100% 100%, 0 100%); width: 12px; height: 11px; }
        .arv-mundo .g-mesa { --c: var(--t-mesa); border-radius: 2px; clip-path: polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%); width: 11px; height: 12px; }
        .arv-mundo .g-saga { --c: var(--t-saga); border-radius: 1px; width: 9px; height: 12px; }
        .arv-mundo .g-gen { --c: var(--t-gen); clip-path: polygon(40% 0, 60% 0, 60% 40%, 100% 40%, 100% 60%, 60% 60%, 60% 100%, 40% 100%, 40% 60%, 0 60%, 0 40%, 40% 40%); }
        .arv-mundo .g-grupo { --c: var(--t-grupo); border-radius: 2px; height: 3px; width: 12px; }
        .arv-mundo .lb { font-family: var(--font-body); font-weight: 500; }
        .arv-mundo .t-mundo > .row .lb { font: 700 18px var(--font-display); letter-spacing: .1em; }
        .arv-mundo .t-reino > .row .lb, .arv-mundo .t-reino .am-linha-alvo .lb { font: 700 15px var(--font-display); letter-spacing: .07em; }
        .arv-mundo .t-grupo > .row .lb { font: 600 11px var(--font-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
        .arv-mundo .t-org > .row .lb, .arv-mundo .t-mesa > .row .lb { font-weight: 600; }
        .arv-mundo .sb { color: var(--muted); font-size: 13px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .arv-mundo .tags { margin-left: auto; display: flex; gap: 5px; flex: none; align-items: center; }
        .arv-mundo .tag { font: 600 10px var(--font-mono); border-radius: 99px; padding: 1px 8px; border: 1px solid var(--line); color: var(--muted); white-space: nowrap; }
        .arv-mundo .tag.count { background: var(--panel2); }
        .arv-mundo .tag.warn { color: var(--warn); border-color: var(--warn); }
        .arv-mundo .tag.ok { color: var(--ok); border-color: var(--ok); }
        .arv-mundo .tag.gm { background: var(--purple); color: var(--on-purple); border-color: transparent; }
        .arv-mundo .tag.ficha { color: var(--brass-hi); border-color: var(--brass); }
        .arv-mundo .empty { color: var(--muted); font: 400 12px var(--font-mono); padding: 4px 8px 4px 30px; }
        .arv-mundo li.n.hit > .row .lb { background: color-mix(in srgb, var(--brass) 30%, transparent); border-radius: 3px; padding: 0 3px; }
        .arv-mundo .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 14px; font: 400 12px var(--font-mono); color: var(--muted); }
        .arv-mundo .legend span { display: inline-flex; align-items: center; gap: 6px; }
        .arv-mundo .note { font: 400 12px var(--font-mono); color: var(--muted); margin-top: 12px; }
        @media (max-width: 560px) { .arv-mundo .sb { display: none; } .arv-mundo .tags { flex-wrap: wrap; justify-content: flex-end; } }
        @media (prefers-reduced-motion: reduce) { .arv-mundo, .arv-mundo * { transition-duration: .01ms !important; } }
      `}</style>

      <div className="point-header" style={{
        padding: "18px 24px", display: "flex", justifyContent: "space-between", alignItems: "center",
        background: `linear-gradient(100deg, ${PURPLE} 0%, ${PURPLE_LIGHT} 100%)`,
        boxShadow: `0 2px 10px #00000030`,
        flexWrap: "wrap", gap: 12,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 20, letterSpacing: 2, color: "#F0D98C" }}>POINT</div>
            {/* 07/12: vai para o site do Dance of the Dead (Skyfall). */}
            {onTrocarSite && (
              <button type="button" onClick={() => onTrocarSite("dod")} title="Ir para o Dance of the Dead (Skyfall RPG)" aria-label="Ir para o Dance of the Dead"
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 9px", borderRadius: 999, cursor: "pointer", border: `1px solid ${PURPLE_TEXT}66`, background: "#15121C", color: "#ECE4D3", fontFamily: "'Cinzel', serif", fontSize: 10.5, letterSpacing: 1 }}>
                <Skull size={11} color="#D9A441" /> DoD
              </button>
            )}
          </div>
          <div style={{ fontSize: 10.5, color: `${PURPLE_TEXT}AA`, letterSpacing: 1, fontFamily: "'IBM Plex Mono', monospace" }}>DOSSIÊS TÁTICOS · AMARANTH</div>
        </div>
        <nav className="point-nav" aria-label="Seções">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); setSubView("list"); }}
                style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 6,
                  border: `1px solid ${active ? "#F0D98C" : "transparent"}`, background: active ? "#00000025" : "transparent",
                  color: active ? "#F0D98C" : `${PURPLE_TEXT}CC`, cursor: "pointer", fontFamily: "'Cinzel', serif", fontSize: 12,
                  letterSpacing: 0.6,
                }}
              >
                <t.icon size={14} /> {t.label}
              </button>
            );
          })}
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <ModoVisaoToggle modo={modoVisao} setModo={setModoVisao} />
          <input
            ref={backupInputRef} type="file" accept="application/json" style={{ display: "none" }}
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; handleImportFile(file); }}
          />
          <button
            onClick={() => backupInputRef.current?.click()}
            title="Importar backup (.json) — substitui todos os dados atuais"
            style={{ background: "transparent", border: "none", cursor: "pointer", color: `${PURPLE_TEXT}88`, display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace" }}
          >
            <Upload size={12} /> Importar
          </button>
          <button
            onClick={handleExportBackup}
            title="Baixar um backup .json com todos os dados (personagens, reinos, deuses, sagas, objetivos)"
            style={{ background: "transparent", border: "none", cursor: "pointer", color: `${PURPLE_TEXT}88`, display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace" }}
          >
            <Download size={12} /> Backup
          </button>
          {/* 29/10: indicador da sincronização em tempo real. */}
          {supabase && (
            <span
              title={statusAoVivo === "SUBSCRIBED" ? "Ao vivo: as mudanças de todo mundo aparecem na hora." : "Sem conexão ao vivo — as mudanças são salvas e aparecem quando a conexão voltar."}
              style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", color: `${PURPLE_TEXT}88` }}
            >
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: statusAoVivo === "SUBSCRIBED" ? "#3FA34D" : "#B0A79A" }} />
              {statusAoVivo === "SUBSCRIBED" ? "Ao vivo" : "Conectando…"}
            </span>
          )}
        </div>
      </div>

      <div className="point-conteudo" style={{ padding: 24 }}>
        {tab === "home" && (
          <CoverView
            characters={characters}
            onOpenGrupo={(gid) => { setGrupoFilter(gid); setFactionFilter("Todos"); setTab("characters"); setSubView("list"); }}
            onOpenReino={(nome) => { setGrupoFilter("todos"); setFactionFilter(nome); setTab("characters"); setSubView("list"); }}
          />
        )}

        {tab === "objectives" && <ObjectivesView objectives={objectives} setObjectives={setObjectives} askConfirm={askConfirm} />}

        {tab === "characters" && subView === "list" && (
          <div>
            {/* Seletor de GRUPO (mesa) — separa o Grupo C do Grupo Aurora */}
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
              {[...GRUPOS, { id: "todos", label: "Todos", subtitulo: "As duas mesas juntas", cor: MUTED }, { id: "npcs", label: "NPCs do mundo", subtitulo: "Por reino e cidade", cor: "#2F6D61" }].map((g) => {
                const ativo = grupoFilter === g.id;
                const qtd = g.id === "todos" ? characters.length : g.id === "npcs" ? NPCS.length : characters.filter((c) => grupoDoPersonagem(c) === g.id).length;
                return (
                  <button
                    key={g.id}
                    onClick={() => { setGrupoFilter(g.id); setFactionFilter("Todos"); }}
                    style={{
                      textAlign: "left", cursor: "pointer", borderRadius: 8, padding: "9px 14px",
                      border: `1px solid ${ativo ? g.cor : LINE}`,
                      background: ativo ? `${g.cor}1E` : "transparent", color: "inherit",
                    }}
                  >
                    <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13.5, letterSpacing: 0.8, color: ativo ? g.cor : PARCHMENT }}>
                      {g.label} <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: MUTED }}>({qtd})</span>
                    </div>
                    <div style={{ fontSize: 10, color: MUTED }}>{g.subtitulo}</div>
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["Todos", ...FACTIONS].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFactionFilter(f)}
                    style={{
                      fontSize: 11.5, padding: "5px 12px", borderRadius: 20, cursor: "pointer",
                      border: `1px solid ${factionFilter === f ? BRASS : LINE}`,
                      background: factionFilter === f ? `${BRASS}22` : "transparent",
                      color: factionFilter === f ? BRASS_BRIGHT : MUTED, fontFamily: "'IBM Plex Mono', monospace",
                    }}
                  >{f}</button>
                ))}
              </div>
              {grupoFilter !== "npcs" && (
                <Btn variant="primary" onClick={() => { setEditingChar(emptyCharacter()); setSubView("form"); }}>
                  <Plus size={14} /> Nova Ficha
                </Btn>
              )}
            </div>

            {grupoFilter === "npcs" && (
              <NpcsMundoView
                gm={gm} factionFilter={factionFilter} npcsOverrides={npcsOverrides}
                onEditarCampoNpc={editarCampoNpc} onRestaurarCampoNpc={restaurarCampoNpc}
              />
            )}

            {/* Modo GM: duas seções (Jogadores veem / Só GM) com arrastar-e-soltar
                — ver PersonagensSplitGM. Modo Jogador: só os visíveis, grade única
                (ficha nova ou migrada nasce visivelJogador=false — "só-GM até
                liberar", ver personagens.js). */}
            {grupoFilter !== "npcs" && (gm ? (
              <PersonagensSplitGM
                characters={filtered}
                onOpen={(id) => { setSelectedId(id); setSubView("detail"); }}
                onSetVisivel={(id, visivel) => updateCharacterFields(id, { visivelJogador: visivel })}
              />
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 14 }}>
                {filtered.filter((c) => c.visivelJogador).map((c) => (
                  <CharacterCard key={c.id} c={c} onClick={() => { setSelectedId(c.id); setSubView("detail"); }} />
                ))}
              </div>
            ))}

            {/* Vindo de um reino (capa ou filtro): mostra também os NPCs daquele reino, por cidade */}
            {grupoFilter === "todos" && factionFilter !== "Todos" && NPCS.some((n) => n.reino === REINO_ID_POR_NOME[factionFilter]) && (
              <div style={{ marginTop: 22 }}>
                <div style={{ fontFamily: "'Cinzel', serif", fontSize: 13, letterSpacing: 1.5, textTransform: "uppercase", color: MUTED, marginBottom: 10 }}>NPCs de {factionFilter}</div>
                <NpcsMundoView
                  gm={gm} factionFilter={factionFilter} npcsOverrides={npcsOverrides}
                  onEditarCampoNpc={editarCampoNpc} onRestaurarCampoNpc={restaurarCampoNpc}
                />
              </div>
            )}
            {grupoFilter !== "npcs" && filtered.length === 0 && (
              <p style={{ color: MUTED, fontSize: 13, fontStyle: "italic" }}>Nenhuma ficha de personagem neste filtro.</p>
            )}
            {grupoFilter !== "npcs" && !gm && filtered.length > 0 && filtered.every((c) => !c.visivelJogador) && (
              <p style={{ color: MUTED, fontSize: 13, fontStyle: "italic" }}>Nenhuma ficha liberada pros jogadores neste filtro ainda.</p>
            )}
          </div>
        )}

        {tab === "characters" && subView === "detail" && selected && !fichaVisivelPara(selected, { gm, minhas: fichasDoJogadorMesa.ids }) && (
          <div style={{ maxWidth: 520, margin: "40px auto", padding: 24, textAlign: "center", border: `1px solid ${LINE}`, borderRadius: 10, background: `${PANEL}CC` }}>
            <Shield size={28} color={MUTED} />
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 18, color: PURPLE, margin: "8px 0" }}>
              {fichasDoJogadorMesa.carregado && fichasDoJogadorMesa.chave === selected.id ? "Ficha guardada pelo Mestre" : "Conferindo acesso…"}
            </div>
            {fichasDoJogadorMesa.carregado && fichasDoJogadorMesa.chave === selected.id && (
              <p style={{ fontSize: 13, color: MUTED, lineHeight: 1.5 }}>
                Esta ficha não está visível para jogadores. Se ela é sua, peça ao Mestre pra te dar a ficha na aba Mesa (e entre na Mesa com o seu nome).
              </p>
            )}
            <Btn onClick={() => setSubView("list")}><ChevronLeft size={14} /> Voltar pra lista</Btn>
          </div>
        )}
        {tab === "characters" && subView === "detail" && selected && fichaVisivelPara(selected, { gm, minhas: fichasDoJogadorMesa.ids }) && (
          <CharacterSheet
            character={selected}
            onBack={() => setSubView("list")}
            onEdit={(c) => { setEditingChar(c); setSubView("form"); }}
            onRequestDelete={requestDeleteCharacter}
            onRestoreAttacks={handleRestoreDefaultAttacks}
            onPrev={() => goToAdjacentCharacter(-1)}
            onNext={() => goToAdjacentCharacter(1)}
            onUpdateCharacter={updateCharacterFields}
          />
        )}

        {tab === "characters" && subView === "form" && (
          <CharacterForm
            initial={editingChar}
            onSave={handleSave}
            onCancel={() => setSubView(selectedId ? "detail" : "list")}
          />
        )}

        {tab === "compare" && (
          <CompareView
            characters={characters} onUpdateCharacter={updateCharacterFields}
            gm={gm} askConfirm={askConfirm} encontro={encontro} setEncontro={setEncontro}
          />
        )}
        {tab === "mesa" && (
          <MesaView
            gm={gm} personagens={characters} supabase={supabase} resolverImagem={assetUrl}
            npcs={npcsDaMesa}
            onAbrirFicha={(characterId) => setFichaMesaId(characterId)}
            onAtualizarFicha={updateCharacterFields}
            Descritor={Descritor} TextoComDescritores={TextoComDescritores} PainelAtaque={PainelAtaqueRapido}
          />
        )}
        {tab === "mesa" && fichaMesaId && (() => {
          const c = characters.find((x) => x.id === fichaMesaId);
          if (!c) return null;
          const fechar = () => setFichaMesaId(null);
          const visivel = fichaVisivelPara(c, { gm, minhas: fichasDoJogadorMesa.ids });
          const conferido = fichasDoJogadorMesa.carregado && fichasDoJogadorMesa.chave === c.id;
          return (
            <PopupFichaMesa onFechar={fechar} nome={c.name}>
              {visivel ? (
                <CharacterSheet
                  character={c}
                  onBack={fechar}
                  onEdit={(x) => { fechar(); setSelectedId(x.id); setEditingChar(x); setTab("characters"); setSubView("form"); }}
                  onRestoreAttacks={handleRestoreDefaultAttacks}
                  onUpdateCharacter={updateCharacterFields}
                />
              ) : (
                <div style={{ padding: 24, textAlign: "center", fontFamily: "'Cinzel', serif", color: PURPLE }}>
                  {conferido ? "Ficha guardada pelo Mestre" : "Conferindo acesso…"}
                </div>
              )}
            </PopupFichaMesa>
          );
        })()}
        {tab === "jogadores" && gm && <JogadoresView supabase={supabase} personagens={characters} />}
        {tab === "musica" && gm && <GestaoDeMusica site="point" cor={CORES_GESTAO_POINT} />}
        {tab === "biblioteca" && gm && <GestaoDeBiblioteca cor={CORES_GESTAO_POINT} />}
        {tab === "abilities" && <AbilitiesCatalogView gm={gm} edicoes={edicoesHabilidades} onMudarEdicoes={setEdicoesHabilidades} />}
        {tab === "rules" && <RulesView />}
        {tab === "descritores" && <DescritoresView focoId={focoDescritorId} />}
        {tab === "world" && (
          <WorldView
            kingdoms={kingdoms} setKingdoms={setKingdoms} askConfirm={askConfirm} gm={gm}
            characters={characters}
            cidadesOverrides={cidadesOverrides} setCidadesOverrides={setCidadesOverrides}
            pessoasOverrides={pessoasOverrides} setPessoasOverrides={setPessoasOverrides}
            npcsOverrides={npcsOverrides} onEditarCampoNpc={editarCampoNpc} onRestaurarCampoNpc={restaurarCampoNpc}
            onAbrirFicha={(characterId) => { setSelectedId(characterId); setTab("characters"); setSubView("detail"); }}
            rotas={rotas} setRotas={setRotas}
            gods={gods} sagas={sagas}
            onAbrirDeuses={() => setTab("gods")} onAbrirSagas={() => setTab("sagas")}
          />
        )}
        {tab === "gods" && <GodsView gods={gods} setGods={setGods} askConfirm={askConfirm} />}
        {tab === "sagas" && <SagasView sagas={sagas} setSagas={setSagas} askConfirm={askConfirm} />}
      </div>

      {confirmState && (
        <ConfirmDialog
          message={confirmState.message}
          title={confirmState.title}
          confirmLabel={confirmState.confirmLabel}
          icon={confirmState.icon}
          tone={confirmState.tone}
          onCancel={() => setConfirmState(null)}
          onConfirm={() => { confirmState.action(); setConfirmState(null); }}
        />
      )}
    </div>
  );
}
