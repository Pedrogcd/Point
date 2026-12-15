-- Ameaças do DoD (fichas de monstros e NPCs do mestre), 15/12/2026.
-- Rode no SQL Editor do Supabase (idempotente). Precisa do lores.sql já
-- rodado: usa a mesma "chave do mestre" (lore_gm_exigir / lore_config).
--
-- Segurança: RLS ligado e NENHUMA política; anon/authenticated sem acesso
-- direto à tabela. Ler e gravar só pelas funções ameaca_gm_*, que exigem a
-- chave do mestre. Os jogadores não leem as fichas pelo site.

create table if not exists public.dod_ameacas (
  id uuid primary key default gen_random_uuid(),
  campanha text not null default 'dod',
  dados jsonb not null default '{}',
  atualizado_em timestamptz not null default now()
);

alter table public.dod_ameacas enable row level security;
revoke all on table public.dod_ameacas from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on table public.dod_ameacas from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on table public.dod_ameacas from authenticated; end if;
end $$;

create or replace function public.ameaca_gm_listar(p_chave text, p_campanha text default 'dod') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  return coalesce((select jsonb_agg(a.dados || jsonb_build_object('id', a.id, 'atualizado_em', a.atualizado_em) order by a.atualizado_em desc)
                   from public.dod_ameacas a where a.campanha = coalesce(p_campanha, 'dod')), '[]'::jsonb);
end $$;

create or replace function public.ameaca_gm_salvar(p_chave text, p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  d jsonb := coalesce(p_dados, '{}');
  v_id uuid := coalesce(nullif(d->>'id', '')::uuid, gen_random_uuid());
  r public.dod_ameacas;
begin
  perform public.lore_gm_exigir(p_chave);
  if octet_length(d::text) > 2000000 then raise exception 'ficha grande demais'; end if;
  insert into public.dod_ameacas as t (id, campanha, dados, atualizado_em)
  values (v_id, coalesce(d->>'campanha', 'dod'), d - 'id' - 'atualizado_em', now())
  on conflict (id) do update set dados = excluded.dados, atualizado_em = now()
  returning * into r;
  return r.dados || jsonb_build_object('id', r.id, 'atualizado_em', r.atualizado_em);
end $$;

create or replace function public.ameaca_gm_apagar(p_chave text, p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.lore_gm_exigir(p_chave);
  delete from public.dod_ameacas where id = p_id;
end $$;

do $$
declare f text;
begin
  foreach f in array array['ameaca_gm_listar(text, text)', 'ameaca_gm_salvar(text, jsonb)', 'ameaca_gm_apagar(text, uuid)'] loop
    execute format('revoke all on function public.%s from public', f);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('grant execute on function public.%s to anon', f); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('grant execute on function public.%s to authenticated', f); end if;
  end loop;
end $$;
