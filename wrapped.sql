-- wrapped_content : textes privés lus par wrapped.js (un document par personne et par année). Aucune donnée ici (dépôt public).
-- Lecture : seulement son propriétaire connecté. Écriture : aucune depuis l'app (pas de règle insert/update/delete) → SQL d'administration.
-- Idempotent.
create table if not exists public.wrapped_content (
  user_id    uuid not null references auth.users(id) on delete cascade,
  year       int  not null,
  content    jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);
alter table public.wrapped_content enable row level security;
revoke all on public.wrapped_content from anon, authenticated;
grant select on public.wrapped_content to authenticated;
do $$ begin
  create policy "own read" on public.wrapped_content
    for select to authenticated using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

-- Contrôles : rls = true, une seule règle (SELECT)
-- select relrowsecurity from pg_class where oid = 'public.wrapped_content'::regclass;
-- select policyname, cmd, roles from pg_policies where tablename = 'wrapped_content';
