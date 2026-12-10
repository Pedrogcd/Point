-- Lores do DoD ("A Dança da Morte"), 10/12/2026.
-- Rode no SQL Editor do Supabase (idempotente). Só a ESTRUTURA vai aqui: os
-- dados (mapas, séries, almas, notas) são segredo de mestre e ficam no
-- vault (Point-Vault), nunca neste repositório.
--
-- Segurança: todas as tabelas têm RLS ligado e NENHUMA política, e os papéis
-- anon/authenticated perdem acesso direto. Ninguém lê as tabelas pelo site.
-- O acesso é só por funções SECURITY DEFINER:
--   lore_gm_*  exigem a "chave dos lores" do mestre (derivada da senha de GM
--              no navegador; o banco guarda só o sha256 dela em lore_config);
--   lore_abrir exige o token secreto do link (o banco guarda só o sha256).

create extension if not exists pgcrypto;

create table if not exists public.lore_config (
  id int primary key default 1 check (id = 1),
  chave_hash text not null check (chave_hash ~ '^[0-9a-f]{64}$')
);

create table if not exists public.lore_mapas (
  id uuid primary key default gen_random_uuid(),
  campanha text not null default 'dod',
  ordem int not null default 0,
  nome text not null default '',
  subtitulo text,
  modo_distribuicao text not null default 'mesa' check (modo_distribuicao in ('mesa', 'por_jogador')),
  a_confirmar boolean not null default false,
  nota_mestre text,
  criado_em timestamptz not null default now()
);

create table if not exists public.lore_series (
  id uuid primary key default gen_random_uuid(),
  mapa uuid not null references public.lore_mapas (id) on delete cascade,
  ordem int not null default 0,
  codigo text not null default '',
  nome text not null default '',
  alma text,
  cor_hex text check (cor_hex is null or cor_hex ~ '^#[0-9A-Fa-f]{6}$'),
  formato text,
  quantidade_prevista int check (quantidade_prevista is null or quantidade_prevista >= 0),
  prefixo_dos_lores text,
  nota_mestre text,
  confirmado boolean not null default true,
  -- mapa "por_jogador": a quem este conjunto se destina (opcional)
  jogador uuid
);

create table if not exists public.lore_jogadores (
  id uuid primary key default gen_random_uuid(),
  campanha text not null default 'dod',
  ordem int not null default 0,
  nome text not null,
  ativo boolean not null default true
);

do $$ begin
  alter table public.lore_series add constraint lore_series_jogador_fk foreign key (jogador) references public.lore_jogadores (id) on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists public.lore_lores (
  id uuid primary key default gen_random_uuid(),
  serie uuid not null references public.lore_series (id) on delete cascade,
  posicao int not null default 1,
  -- rótulo editável (ex.: "A1"); se repete entre mapas, nunca é chave
  codigo_exibido text not null default '',
  titulo_interno text,
  rotulo_jogador text not null default 'Fragmento de memória',
  nota_mestre text,
  gatilho text,
  segunda_pagina_prevista boolean not null default false,
  -- o que o mestre escolhe mostrar ao jogador (tudo desligado por padrão)
  revelar_codigo boolean not null default false,
  revelar_serie boolean not null default false,
  revelar_alma boolean not null default false,
  revelar_gatilho boolean not null default false
);

create table if not exists public.lore_anexos (
  id uuid primary key default gen_random_uuid(),
  lore uuid not null references public.lore_lores (id) on delete cascade,
  tipo text not null check (tipo in ('principal', 'mecanica')),
  nome_arquivo text not null default '',
  mime text not null default '',
  tamanho int not null default 0,
  arquivo_b64 text not null default '',
  html_convertido text,
  enviado_em timestamptz not null default now(),
  unique (lore, tipo)
);

create table if not exists public.lore_entregas (
  id uuid primary key default gen_random_uuid(),
  lore uuid not null references public.lore_lores (id) on delete cascade,
  jogador uuid not null references public.lore_jogadores (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  criada_em timestamptz not null default now(),
  expira_em timestamptz,
  uso_unico boolean not null default false,
  aberta_em timestamptz,
  revogada_em timestamptz,
  avisar_ao_abrir boolean not null default false,
  ultimo_acesso timestamptz
);

create index if not exists lore_series_mapa_idx on public.lore_series (mapa);
create index if not exists lore_lores_serie_idx on public.lore_lores (serie);
create index if not exists lore_entregas_jogador_idx on public.lore_entregas (jogador);
create index if not exists lore_entregas_lore_idx on public.lore_entregas (lore);

do $$
declare t text;
begin
  foreach t in array array['lore_config', 'lore_mapas', 'lore_series', 'lore_jogadores', 'lore_lores', 'lore_anexos', 'lore_entregas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke all on table public.%I from anon', t); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('revoke all on table public.%I from authenticated', t); end if;
  end loop;
end $$;

-- Uso único: depois de romper o selo, o link ainda vale por esta janela
-- (para ler as duas páginas e voltar aos fragmentos); depois morre.
create or replace function public.lore_janela_uso_unico() returns interval
language sql immutable as $$ select interval '30 minutes' $$;

create or replace function public.lore_sha256(p text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(digest(coalesce(p, ''), 'sha256'), 'hex')
$$;

-- ---------------------------------------------------------------- mestre
create or replace function public.lore_gm_exigir(p_chave text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_chave is null or length(p_chave) < 32
     or not exists (select 1 from public.lore_config where id = 1 and chave_hash = public.lore_sha256(p_chave)) then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
end $$;
revoke all on function public.lore_gm_exigir(text) from public;

-- Tudo o que a visão do mestre precisa (sem o conteúdo dos anexos nem os
-- hashes dos tokens).
create or replace function public.lore_gm_estado(p_chave text, p_campanha text default 'dod') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  return jsonb_build_object(
    'mapas', coalesce((select jsonb_agg(to_jsonb(m) order by m.ordem, m.criado_em) from public.lore_mapas m where m.campanha = p_campanha), '[]'),
    'series', coalesce((select jsonb_agg(to_jsonb(s) order by s.ordem) from public.lore_series s join public.lore_mapas m on m.id = s.mapa where m.campanha = p_campanha), '[]'),
    'lores', coalesce((select jsonb_agg(to_jsonb(l) order by l.posicao) from public.lore_lores l join public.lore_series s on s.id = l.serie join public.lore_mapas m on m.id = s.mapa where m.campanha = p_campanha), '[]'),
    'anexos', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'lore', a.lore, 'tipo', a.tipo, 'nome_arquivo', a.nome_arquivo, 'mime', a.mime, 'tamanho', a.tamanho, 'tem_html', a.html_convertido is not null, 'enviado_em', a.enviado_em))
      from public.lore_anexos a join public.lore_lores l on l.id = a.lore join public.lore_series s on s.id = l.serie join public.lore_mapas m on m.id = s.mapa where m.campanha = p_campanha), '[]'),
    'jogadores', coalesce((select jsonb_agg(to_jsonb(j) order by j.ordem, j.nome) from public.lore_jogadores j where j.campanha = p_campanha), '[]'),
    'entregas', coalesce((select jsonb_agg(to_jsonb(e) - 'token_hash' order by e.criada_em) from public.lore_entregas e join public.lore_jogadores j on j.id = e.jogador where j.campanha = p_campanha), '[]')
  );
end $$;

-- Cria ou atualiza uma linha. p_dados é a linha inteira (o app sempre manda
-- todos os campos). p_tipo: mapa | serie | lore | jogador.
create or replace function public.lore_gm_salvar(p_chave text, p_tipo text, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  d jsonb := coalesce(p_dados, '{}');
  v_id uuid := coalesce(nullif(d->>'id', '')::uuid, gen_random_uuid());
  r jsonb;
begin
  perform public.lore_gm_exigir(p_chave);
  if p_tipo = 'mapa' then
    insert into public.lore_mapas as t (id, campanha, ordem, nome, subtitulo, modo_distribuicao, a_confirmar, nota_mestre)
    values (v_id, coalesce(d->>'campanha', 'dod'), coalesce((d->>'ordem')::int, 0), coalesce(d->>'nome', ''), d->>'subtitulo',
            coalesce(d->>'modo_distribuicao', 'mesa'), coalesce((d->>'a_confirmar')::boolean, false), d->>'nota_mestre')
    on conflict (id) do update set campanha = excluded.campanha, ordem = excluded.ordem, nome = excluded.nome, subtitulo = excluded.subtitulo,
      modo_distribuicao = excluded.modo_distribuicao, a_confirmar = excluded.a_confirmar, nota_mestre = excluded.nota_mestre
    returning to_jsonb(t) into r;
  elsif p_tipo = 'serie' then
    insert into public.lore_series as t (id, mapa, ordem, codigo, nome, alma, cor_hex, formato, quantidade_prevista, prefixo_dos_lores, nota_mestre, confirmado, jogador)
    values (v_id, (d->>'mapa')::uuid, coalesce((d->>'ordem')::int, 0), coalesce(d->>'codigo', ''), coalesce(d->>'nome', ''), d->>'alma',
            nullif(d->>'cor_hex', ''), d->>'formato', (d->>'quantidade_prevista')::int, d->>'prefixo_dos_lores', d->>'nota_mestre',
            coalesce((d->>'confirmado')::boolean, true), nullif(d->>'jogador', '')::uuid)
    on conflict (id) do update set mapa = excluded.mapa, ordem = excluded.ordem, codigo = excluded.codigo, nome = excluded.nome, alma = excluded.alma,
      cor_hex = excluded.cor_hex, formato = excluded.formato, quantidade_prevista = excluded.quantidade_prevista, prefixo_dos_lores = excluded.prefixo_dos_lores,
      nota_mestre = excluded.nota_mestre, confirmado = excluded.confirmado, jogador = excluded.jogador
    returning to_jsonb(t) into r;
  elsif p_tipo = 'lore' then
    insert into public.lore_lores as t (id, serie, posicao, codigo_exibido, titulo_interno, rotulo_jogador, nota_mestre, gatilho, segunda_pagina_prevista,
                                        revelar_codigo, revelar_serie, revelar_alma, revelar_gatilho)
    values (v_id, (d->>'serie')::uuid, coalesce((d->>'posicao')::int, 1), coalesce(d->>'codigo_exibido', ''), d->>'titulo_interno',
            coalesce(nullif(d->>'rotulo_jogador', ''), 'Fragmento de memória'), d->>'nota_mestre', d->>'gatilho',
            coalesce((d->>'segunda_pagina_prevista')::boolean, false), coalesce((d->>'revelar_codigo')::boolean, false),
            coalesce((d->>'revelar_serie')::boolean, false), coalesce((d->>'revelar_alma')::boolean, false), coalesce((d->>'revelar_gatilho')::boolean, false))
    on conflict (id) do update set serie = excluded.serie, posicao = excluded.posicao, codigo_exibido = excluded.codigo_exibido, titulo_interno = excluded.titulo_interno,
      rotulo_jogador = excluded.rotulo_jogador, nota_mestre = excluded.nota_mestre, gatilho = excluded.gatilho, segunda_pagina_prevista = excluded.segunda_pagina_prevista,
      revelar_codigo = excluded.revelar_codigo, revelar_serie = excluded.revelar_serie, revelar_alma = excluded.revelar_alma, revelar_gatilho = excluded.revelar_gatilho
    returning to_jsonb(t) into r;
  elsif p_tipo = 'jogador' then
    insert into public.lore_jogadores as t (id, campanha, ordem, nome, ativo)
    values (v_id, coalesce(d->>'campanha', 'dod'), coalesce((d->>'ordem')::int, 0), coalesce(nullif(trim(d->>'nome'), ''), 'Jogador'), coalesce((d->>'ativo')::boolean, true))
    on conflict (id) do update set campanha = excluded.campanha, ordem = excluded.ordem, nome = excluded.nome, ativo = excluded.ativo
    returning to_jsonb(t) into r;
  else
    raise exception 'tipo inválido: %', p_tipo;
  end if;
  return r;
end $$;

create or replace function public.lore_gm_apagar(p_chave text, p_tipo text, p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  if p_tipo = 'mapa' then delete from public.lore_mapas where id = p_id;
  elsif p_tipo = 'serie' then delete from public.lore_series where id = p_id;
  elsif p_tipo = 'lore' then delete from public.lore_lores where id = p_id;
  elsif p_tipo = 'jogador' then
    update public.lore_lores set classificacoes = array_remove(classificacoes, p_id) where p_id = any(classificacoes);
    update public.lore_arquivos set recebido_por = array_remove(recebido_por, p_id) where p_id = any(recebido_por);
    delete from public.lore_jogadores where id = p_id;
  elsif p_tipo = 'entrega' then delete from public.lore_entregas where id = p_id;
  else raise exception 'tipo inválido: %', p_tipo; end if;
end $$;

-- Reordena: a posição de cada id na lista vira a ordem (lores: posicao 1..N).
create or replace function public.lore_gm_reordenar(p_chave text, p_tipo text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare i int;
begin
  perform public.lore_gm_exigir(p_chave);
  for i in 1 .. coalesce(array_length(p_ids, 1), 0) loop
    if p_tipo = 'mapa' then update public.lore_mapas set ordem = i where id = p_ids[i];
    elsif p_tipo = 'serie' then update public.lore_series set ordem = i where id = p_ids[i];
    elsif p_tipo = 'lore' then update public.lore_lores set posicao = i where id = p_ids[i];
    elsif p_tipo = 'jogador' then update public.lore_jogadores set ordem = i where id = p_ids[i];
    else raise exception 'tipo inválido: %', p_tipo; end if;
  end loop;
end $$;

-- Anexo (principal ou página mecânica). Limite: ~12 MB em base64.
create or replace function public.lore_gm_anexar(p_chave text, p_lore uuid, p_tipo text, p_nome text, p_mime text, p_b64 text, p_html text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r jsonb;
begin
  perform public.lore_gm_exigir(p_chave);
  if length(coalesce(p_b64, '')) > 16000000 then raise exception 'arquivo grande demais'; end if;
  insert into public.lore_anexos as t (lore, tipo, nome_arquivo, mime, tamanho, arquivo_b64, html_convertido, enviado_em)
  values (p_lore, p_tipo, coalesce(p_nome, ''), coalesce(p_mime, ''), (length(coalesce(p_b64, '')) * 3 / 4), coalesce(p_b64, ''), p_html, now())
  on conflict (lore, tipo) do update set nome_arquivo = excluded.nome_arquivo, mime = excluded.mime, tamanho = excluded.tamanho,
    arquivo_b64 = excluded.arquivo_b64, html_convertido = excluded.html_convertido, enviado_em = now()
  returning jsonb_build_object('id', t.id, 'lore', t.lore, 'tipo', t.tipo, 'nome_arquivo', t.nome_arquivo, 'mime', t.mime, 'tamanho', t.tamanho, 'tem_html', t.html_convertido is not null, 'enviado_em', t.enviado_em) into r;
  return r;
end $$;

create or replace function public.lore_gm_anexo(p_chave text, p_lore uuid, p_tipo text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  return (select to_jsonb(a) from public.lore_anexos a where a.lore = p_lore and a.tipo = p_tipo);
end $$;

create or replace function public.lore_gm_remover_anexo(p_chave text, p_lore uuid, p_tipo text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  delete from public.lore_anexos where lore = p_lore and tipo = p_tipo;
end $$;

-- Cria entregas (uma ou várias: envio da série inteira). O token é gerado no
-- navegador do mestre; aqui chega só o sha256 dele.
-- p_itens: [{ lore, jogador, token_hash, expira_em?, uso_unico?, avisar_ao_abrir? }]
create or replace function public.lore_gm_entregar(p_chave text, p_itens jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  it jsonb;
  ids jsonb := '[]';
  v_id uuid;
begin
  perform public.lore_gm_exigir(p_chave);
  for it in select * from jsonb_array_elements(coalesce(p_itens, '[]')) loop
    if not exists (select 1 from public.lore_anexos where lore = (it->>'lore')::uuid and tipo = 'principal') then
      raise exception 'lore sem anexo principal';
    end if;
    insert into public.lore_entregas (lore, jogador, token_hash, expira_em, uso_unico, avisar_ao_abrir)
    values ((it->>'lore')::uuid, (it->>'jogador')::uuid, lower(it->>'token_hash'), nullif(it->>'expira_em', '')::timestamptz,
            coalesce((it->>'uso_unico')::boolean, false), coalesce((it->>'avisar_ao_abrir')::boolean, false))
    returning id into v_id;
    ids := ids || to_jsonb(v_id);
  end loop;
  return ids;
end $$;

create or replace function public.lore_gm_revogar(p_chave text, p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  update public.lore_entregas set revogada_em = coalesce(revogada_em, now()) where id = p_id;
end $$;

-- --------------------------------------------------------------- jogador
-- A entrega ainda vale? (não revogada, não expirada, uso único dentro da janela)
create or replace function public.lore_entrega_valida(e public.lore_entregas) returns boolean
language sql stable as $$
  select e.id is not null
     and e.revogada_em is null
     and (e.expira_em is null or e.expira_em > now())
     and (not e.uso_unico or e.aberta_em is null or now() < e.aberta_em + public.lore_janela_uso_unico())
$$;

-- Abre um lore pelo token do link. Token inválido, revogado ou expirado:
-- devolve null (a página mostra só uma tela neutra).
--   p_entrega: outro fragmento do MESMO jogador ("Meus fragmentos");
--   p_romper:  rompe o selo (registra aberta_em) e devolve o conteúdo.
create or replace function public.lore_abrir(p_token text, p_entrega uuid default null, p_romper boolean default false) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  e public.lore_entregas;
  alvo public.lore_entregas;
  l public.lore_lores;
  s public.lore_series;
  paginas jsonb;
  fragmentos jsonb;
begin
  if p_token is null or length(p_token) < 20 then return null; end if;
  select * into e from public.lore_entregas where token_hash = public.lore_sha256(p_token);
  if not found or not public.lore_entrega_valida(e) then return null; end if;
  update public.lore_entregas set ultimo_acesso = now() where id = e.id;

  if p_entrega is null or p_entrega = e.id then
    alvo := e;
  else
    select * into alvo from public.lore_entregas where id = p_entrega and jogador = e.jogador;
    if not found or not public.lore_entrega_valida(alvo) then return null; end if;
  end if;

  select * into l from public.lore_lores where id = alvo.lore;
  select * into s from public.lore_series where id = l.serie;

  select coalesce(jsonb_agg(jsonb_build_object('entrega', x.id, 'rotulo', xl.rotulo_jogador, 'recebido_em', x.criada_em, 'aberto', x.aberta_em is not null,
           'codigo', case when xl.revelar_codigo then xl.codigo_exibido end) order by x.criada_em), '[]')
    into fragmentos
    from public.lore_entregas x join public.lore_lores xl on xl.id = x.lore
   where x.jogador = e.jogador and public.lore_entrega_valida(x);

  if alvo.aberta_em is null and not p_romper then
    return jsonb_build_object('entrega', alvo.id, 'selado', true, 'rotulo', l.rotulo_jogador, 'fragmentos', fragmentos);
  end if;
  if alvo.aberta_em is null then
    update public.lore_entregas set aberta_em = now() where id = alvo.id returning * into alvo;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('tipo', a.tipo, 'mime', a.mime, 'nome', a.nome_arquivo, 'html', a.html_convertido,
           'b64', case when a.html_convertido is null then a.arquivo_b64 end) order by a.tipo desc), '[]')
    into paginas
    from public.lore_anexos a where a.lore = l.id;

  return jsonb_build_object(
    'entrega', alvo.id, 'selado', false, 'rotulo', l.rotulo_jogador, 'aberta_em', alvo.aberta_em,
    'codigo', case when l.revelar_codigo then l.codigo_exibido end,
    'serie', case when l.revelar_serie then s.nome end,
    'alma', case when l.revelar_alma then s.alma end,
    'gatilho', case when l.revelar_gatilho then l.gatilho end,
    'cor', s.cor_hex,
    'paginas', paginas, 'fragmentos', fragmentos);
end $$;

-- 10/12 (Pedro): "classificações" dizem de quem é cada lore (um lore pode
-- ser de mais de uma). As classificações são as linhas de lore_jogadores.
alter table public.lore_lores add column if not exists classificacoes uuid[] not null default '{}';

create or replace function public.lore_gm_classificar(p_chave text, p_lore uuid, p_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r jsonb;
begin
  perform public.lore_gm_exigir(p_chave);
  update public.lore_lores l set classificacoes = coalesce(array(select distinct x from unnest(coalesce(p_ids, '{}')) x where exists (select 1 from public.lore_jogadores j where j.id = x)), '{}')
   where l.id = p_lore returning to_jsonb(l) into r;
  return r;
end $$;

-- 10/12 (Pedro, versão simples): cada lore é um ARQUIVO que o mestre sobe,
-- com mapa, dono e quem já recebeu. O mestre baixa e manda por fora.
create table if not exists public.lore_arquivos (
  id uuid primary key default gen_random_uuid(),
  campanha text not null default 'dod',
  mapa uuid references public.lore_mapas (id) on delete set null,
  dono uuid references public.lore_jogadores (id) on delete set null,
  recebido_por uuid[] not null default '{}',
  titulo text not null default '',
  nome_arquivo text not null default '',
  mime text not null default '',
  tamanho int not null default 0,
  arquivo_b64 text not null default '',
  origem uuid unique, -- anexo antigo (lore_anexos) de onde veio, se veio
  criado_em timestamptz not null default now()
);
create index if not exists lore_arquivos_mapa_idx on public.lore_arquivos (mapa);
-- 10/12: miniatura da 1ª página (JPEG em data URL, gerada no navegador).
alter table public.lore_arquivos add column if not exists previa text not null default '';
-- 10/12: dono do lore = nome livre (quem escreveu), não um jogador.
alter table public.lore_arquivos add column if not exists dono_nome text not null default '';
update public.lore_arquivos a set dono_nome = j.nome from public.lore_jogadores j where a.dono = j.id and a.dono_nome = '';
alter table public.lore_arquivos enable row level security;
revoke all on table public.lore_arquivos from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on table public.lore_arquivos from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on table public.lore_arquivos from authenticated; end if;
end $$;

-- Arquivos já enviados na versão anterior da aba entram como lores soltos.
insert into public.lore_arquivos (mapa, titulo, nome_arquivo, mime, tamanho, arquivo_b64, origem, criado_em)
select s.mapa, coalesce(nullif(l.codigo_exibido, ''), a.nome_arquivo) || case when a.tipo = 'mecanica' then ' (2ª página)' else '' end, a.nome_arquivo, a.mime, a.tamanho, a.arquivo_b64, a.id, a.enviado_em
  from public.lore_anexos a join public.lore_lores l on l.id = a.lore join public.lore_series s on s.id = l.serie
 where not exists (select 1 from public.lore_arquivos x where x.origem = a.id);

create or replace function public.lore_validos(p_ids uuid[]) returns uuid[]
language sql stable set search_path = public as $$
  select coalesce(array(select distinct x from unnest(coalesce(p_ids, '{}')) x where exists (select 1 from public.lore_jogadores j where j.id = x)), '{}')
$$;
revoke all on function public.lore_validos(uuid[]) from public;

create or replace function public.lore_gm_arquivos(p_chave text, p_campanha text default 'dod') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  return jsonb_build_object(
    'mapas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome, 'subtitulo', m.subtitulo, 'ordem', m.ordem) order by m.ordem, m.criado_em) from public.lore_mapas m where m.campanha = p_campanha), '[]'),
    'jogadores', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'nome', j.nome, 'ordem', j.ordem) order by j.ordem, j.nome) from public.lore_jogadores j where j.campanha = p_campanha), '[]'),
    'arquivos', coalesce((select jsonb_agg(to_jsonb(a) - 'arquivo_b64' - 'origem' order by a.titulo, a.criado_em) from public.lore_arquivos a where a.campanha = p_campanha), '[]')
  );
end $$;

-- Sobe um lore (arquivo inteiro em base64; ~12 MB no máximo).
create or replace function public.lore_gm_arquivo_enviar(p_chave text, p_dados jsonb, p_b64 text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare d jsonb := coalesce(p_dados, '{}'); r jsonb;
begin
  perform public.lore_gm_exigir(p_chave);
  if length(coalesce(p_b64, '')) > 16000000 then raise exception 'arquivo grande demais'; end if;
  insert into public.lore_arquivos as t (campanha, mapa, dono, titulo, nome_arquivo, mime, tamanho, arquivo_b64, previa, dono_nome)
  values (coalesce(d->>'campanha', 'dod'), nullif(d->>'mapa', '')::uuid, nullif(d->>'dono', '')::uuid, coalesce(d->>'titulo', ''),
          coalesce(d->>'nome_arquivo', ''), coalesce(d->>'mime', ''), length(coalesce(p_b64, '')) * 3 / 4, coalesce(p_b64, ''), left(coalesce(d->>'previa', ''), 400000), left(coalesce(d->>'dono_nome', ''), 120))
  returning to_jsonb(t) - 'arquivo_b64' - 'origem' into r;
  return r;
end $$;

-- Muda título, mapa, dono e quem já recebeu (não mexe no arquivo).
create or replace function public.lore_gm_arquivo_salvar(p_chave text, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare d jsonb := coalesce(p_dados, '{}'); r jsonb;
begin
  perform public.lore_gm_exigir(p_chave);
  update public.lore_arquivos t set
    titulo = coalesce(d->>'titulo', t.titulo),
    mapa = case when d ? 'mapa' then nullif(d->>'mapa', '')::uuid else t.mapa end,
    dono = case when d ? 'dono' then nullif(d->>'dono', '')::uuid else t.dono end,
    recebido_por = case when d ? 'recebido_por' then public.lore_validos(array(select jsonb_array_elements_text(d->'recebido_por'))::uuid[]) else t.recebido_por end,
    previa = case when d ? 'previa' then left(coalesce(d->>'previa', ''), 400000) else t.previa end,
    dono_nome = case when d ? 'dono_nome' then left(btrim(coalesce(d->>'dono_nome', '')), 120) else t.dono_nome end
  where t.id = (d->>'id')::uuid
  returning to_jsonb(t) - 'arquivo_b64' - 'origem' into r;
  return r;
end $$;

create or replace function public.lore_gm_arquivo_baixar(p_chave text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  return (select jsonb_build_object('nome_arquivo', a.nome_arquivo, 'mime', a.mime, 'arquivo_b64', a.arquivo_b64) from public.lore_arquivos a where a.id = p_id);
end $$;

create or replace function public.lore_gm_arquivo_apagar(p_chave text, p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  delete from public.lore_arquivos where id = p_id;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'lore_gm_estado(text, text)', 'lore_gm_salvar(text, text, jsonb)', 'lore_gm_apagar(text, text, uuid)', 'lore_gm_reordenar(text, text, uuid[])',
    'lore_gm_anexar(text, uuid, text, text, text, text, text)', 'lore_gm_anexo(text, uuid, text)', 'lore_gm_remover_anexo(text, uuid, text)',
    'lore_gm_entregar(text, jsonb)', 'lore_gm_revogar(text, uuid)', 'lore_gm_classificar(text, uuid, uuid[])',
    'lore_gm_arquivos(text, text)', 'lore_gm_arquivo_enviar(text, jsonb, text)', 'lore_gm_arquivo_salvar(text, jsonb)', 'lore_gm_arquivo_baixar(text, uuid)', 'lore_gm_arquivo_apagar(text, uuid)', 'lore_abrir(text, uuid, boolean)'] loop
    execute format('revoke all on function public.%s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('grant execute on function public.%s to anon', f); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('grant execute on function public.%s to authenticated', f); end if;
  end loop;
end $$;
