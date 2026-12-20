create schema if not exists auth;
do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if; end $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create type public.base_role as enum ('owner','moderator','member');
create table public.rooms (id uuid primary key, owner_id uuid, kind text, name text, is_public boolean,
 description text, category text, color text, icon_url text, vaquinha_goal_cents integer);
create table public.room_roles (
 id uuid primary key default gen_random_uuid(), room_id uuid not null references public.rooms,
 name text not null, color text not null, can_kick boolean not null default false,
 can_ban boolean not null default false, can_manage_roles boolean not null default false,
 can_delete_messages boolean not null default false, can_manage_channels boolean not null default false
);
create table public.room_members (
 room_id uuid not null references public.rooms, user_id uuid not null,
 base_role public.base_role not null, role_id uuid references public.room_roles on delete set null,
 primary key(room_id,user_id)
);
create table public.room_channels (id uuid primary key, room_id uuid references public.rooms,
 is_private boolean not null default false, role_ids uuid[] not null default '{}');
