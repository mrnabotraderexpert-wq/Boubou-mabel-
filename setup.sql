-- BOUBOU MABEL — schéma initial à appliquer uniquement lors de l'intégration Supabase.
-- Ce fichier est un plan SQL : il n'a pas été exécuté sur un projet distant.
-- Sécurité : aucune donnée n'est accessible à anon ; chaque utilisateur ne voit que ses données.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'auto',
  timezone text,
  memory_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Nouvelle conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 24000),
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('preference', 'project', 'goal', 'context', 'other')),
  content text not null check (char_length(content) between 1 and 4000),
  source text not null default 'conversation',
  importance smallint not null default 3 check (importance between 1 and 5),
  confidence numeric(3,2) not null default 0.80 check (confidence between 0 and 1),
  is_active boolean not null default true,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations (user_id, updated_at desc);
create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at asc);
create index if not exists messages_user_created_idx
  on public.messages (user_id, created_at desc);
create index if not exists memories_user_active_idx
  on public.memories (user_id, is_active, importance desc, updated_at desc);

 drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at before update on public.conversations
for each row execute function public.set_updated_at();

drop trigger if exists memories_set_updated_at on public.memories;
create trigger memories_set_updated_at before update on public.memories
for each row execute function public.set_updated_at();

-- RLS : activé sur toutes les tables exposées.
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.memories enable row level security;

-- Retirer les droits par défaut ; accorder uniquement les opérations nécessaires.
revoke all on table public.profiles, public.conversations, public.messages, public.memories from anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.conversations to authenticated;
grant select, insert, delete on table public.messages to authenticated;
grant select, insert, update, delete on table public.memories to authenticated;

-- Profils : chaque utilisateur accède uniquement à sa propre fiche.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated
using ((select auth.uid()) = id);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated
with check ((select auth.uid()) = id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_delete_own on public.profiles for delete to authenticated
using ((select auth.uid()) = id);

-- Conversations : propriétaire uniquement.
drop policy if exists conversations_select_own on public.conversations;
create policy conversations_select_own on public.conversations for select to authenticated
using ((select auth.uid()) = user_id);
drop policy if exists conversations_insert_own on public.conversations;
create policy conversations_insert_own on public.conversations for insert to authenticated
with check ((select auth.uid()) = user_id);
drop policy if exists conversations_update_own on public.conversations;
create policy conversations_update_own on public.conversations for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists conversations_delete_own on public.conversations;
create policy conversations_delete_own on public.conversations for delete to authenticated
using ((select auth.uid()) = user_id);

-- Messages : lecture/suppression via conversation propriétaire ; insertion réservée aux messages utilisateur.
drop policy if exists messages_select_own on public.messages;
create policy messages_select_own on public.messages for select to authenticated
using (
  (select auth.uid()) = user_id
  and exists (select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = (select auth.uid()))
);
drop policy if exists messages_insert_user_own on public.messages;
create policy messages_insert_user_own on public.messages for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and role = 'user'
  and exists (select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = (select auth.uid()))
);
drop policy if exists messages_delete_own on public.messages;
create policy messages_delete_own on public.messages for delete to authenticated
using (
  (select auth.uid()) = user_id
  and exists (select 1 from public.conversations c
    where c.id = conversation_id and c.user_id = (select auth.uid()))
);

-- Mémoire : désactivée par défaut au niveau du profil ; la logique applicative devra vérifier le consentement.
drop policy if exists memories_select_own on public.memories;
create policy memories_select_own on public.memories for select to authenticated
using ((select auth.uid()) = user_id);
drop policy if exists memories_insert_own on public.memories;
create policy memories_insert_own on public.memories for insert to authenticated
with check ((select auth.uid()) = user_id);
drop policy if exists memories_update_own on public.memories;
create policy memories_update_own on public.memories for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists memories_delete_own on public.memories;
create policy memories_delete_own on public.memories for delete to authenticated
using ((select auth.uid()) = user_id);

-- ===== Limiteur de requêtes partagé (déjà appliqué sur le projet « Boubou mabel ») =====
-- Table + fonction hit_rate_limit(key, limite, fenêtre_en_secondes) : renvoie 0 si autorisé, sinon les secondes d'attente.
-- Réservée au rôle service_role (utilisée par les fonctions Edge chat et speech).
-- Voir la migration « boubou_mabel_rate_limits » dans Supabase > Database > Migrations.
