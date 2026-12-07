-- 07/12: Mesa do Dance of the Dead (site DoD, Skyfall RPG). Mesmas colunas e
-- o mesmo acesso das tabelas da Mesa do Point, mas separadas: uma mesa não
-- vê a outra. Ver mesa.js (ESPACO_DOD).
create table if not exists public.dod_mesa_mensagens (
  id text primary key,
  criado_em timestamptz not null default now(),
  tipo text not null default 'fala',
  autor jsonb,
  texto text,
  rolagem jsonb,
  gm boolean not null default false,
  para text
);
create index if not exists dod_mesa_mensagens_criado_em on public.dod_mesa_mensagens (criado_em desc);

create table if not exists public.dod_mesa_objetos (
  id text primary key,
  tipo text not null,
  data jsonb not null default '{}'::jsonb,
  ordem double precision not null default 0,
  atualizado_em timestamptz not null default now()
);

alter table public.dod_mesa_mensagens enable row level security;
alter table public.dod_mesa_objetos enable row level security;

drop policy if exists "dod_mesa_mensagens select" on public.dod_mesa_mensagens;
create policy "dod_mesa_mensagens select" on public.dod_mesa_mensagens for select to anon, authenticated using (true);
drop policy if exists "dod_mesa_mensagens insert" on public.dod_mesa_mensagens;
create policy "dod_mesa_mensagens insert" on public.dod_mesa_mensagens for insert to anon, authenticated with check (true);
drop policy if exists "dod_mesa_mensagens delete" on public.dod_mesa_mensagens;
create policy "dod_mesa_mensagens delete" on public.dod_mesa_mensagens for delete to anon, authenticated using (true);

drop policy if exists "dod_mesa_objetos select" on public.dod_mesa_objetos;
create policy "dod_mesa_objetos select" on public.dod_mesa_objetos for select to anon, authenticated using (true);
drop policy if exists "dod_mesa_objetos insert" on public.dod_mesa_objetos;
create policy "dod_mesa_objetos insert" on public.dod_mesa_objetos for insert to anon, authenticated with check (true);
drop policy if exists "dod_mesa_objetos update" on public.dod_mesa_objetos;
create policy "dod_mesa_objetos update" on public.dod_mesa_objetos for update to anon, authenticated using (true) with check (true);
drop policy if exists "dod_mesa_objetos delete" on public.dod_mesa_objetos;
create policy "dod_mesa_objetos delete" on public.dod_mesa_objetos for delete to anon, authenticated using (true);

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'dod_mesa_mensagens') then
    alter publication supabase_realtime add table public.dod_mesa_mensagens;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'dod_mesa_objetos') then
    alter publication supabase_realtime add table public.dod_mesa_objetos;
  end if;
end;
$$;
