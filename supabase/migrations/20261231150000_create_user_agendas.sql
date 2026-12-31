-- Snoopy Agenda: per-user cloud agenda table with strict RLS & Realtime sync
create table if not exists public.user_agendas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  data jsonb not null default '{}'::jsonb,
  updated_at_ms bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_agendas_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint user_agendas_data_size_limit check (octet_length(data::text) <= 2000000),
  constraint user_agendas_updated_at_ms_nonneg check (updated_at_ms >= 0)
);

create or replace function public.set_user_agendas_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_agendas_updated_at on public.user_agendas;
create trigger trg_user_agendas_updated_at
  before update on public.user_agendas
  for each row
  execute function public.set_user_agendas_updated_at();

alter table public.user_agendas enable row level security;

revoke all on table public.user_agendas from public, anon;
grant select, insert, update, delete on table public.user_agendas to authenticated;

drop policy if exists "user_agendas_select_own" on public.user_agendas;
create policy "user_agendas_select_own"
  on public.user_agendas
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_agendas_insert_own" on public.user_agendas;
create policy "user_agendas_insert_own"
  on public.user_agendas
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_agendas_update_own" on public.user_agendas;
create policy "user_agendas_update_own"
  on public.user_agendas
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_agendas_delete_own" on public.user_agendas;
create policy "user_agendas_delete_own"
  on public.user_agendas
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_agendas'
  ) then
    alter publication supabase_realtime add table public.user_agendas;
  end if;
end $$;
