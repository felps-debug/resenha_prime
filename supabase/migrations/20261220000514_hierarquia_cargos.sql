-- Cargos de servidor: dados aditivos e autorização conferida no banco.
alter table public.room_roles add column if not exists position integer not null default 0;
alter table public.room_roles add column if not exists icon text;
alter table public.room_roles add column if not exists can_admin boolean not null default false;

create or replace function public.role_is_admin(p_room uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.base_role = 'owner' or coalesce(r.can_admin, false)
    from public.room_members m left join public.room_roles r on r.id = m.role_id and r.room_id = m.room_id
    where m.room_id = p_room and m.user_id = p_user), false);
$$;

-- As funções antigas de música e convites usam este nível; 3 continua reservado ao dono real.
create or replace function public.member_rank(p_room uuid,p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select case when m.base_role='owner' then 3
    when m.base_role='moderator' or coalesce(r.can_admin,false) then 2 else 1 end
    from public.room_members m left join public.room_roles r on r.id=m.role_id and r.room_id=m.room_id
    where m.room_id=p_room and m.user_id=p_user),0);
$$;

create or replace function public.user_has_perm(p_room uuid, p_user uuid, p_perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select case
    when m.base_role in ('owner', 'moderator') or r.can_admin then true
    when p_perm = 'kick' then r.can_kick
    when p_perm = 'ban' then r.can_ban
    when p_perm = 'manage_roles' then r.can_manage_roles
    when p_perm = 'delete_messages' then r.can_delete_messages
    when p_perm = 'manage_channels' then r.can_manage_channels
    else false end
    from public.room_members m left join public.room_roles r on r.id = m.role_id and r.room_id = m.room_id
    where m.room_id = p_room and m.user_id = p_user), false);
$$;

create or replace function public.can_manage_role(p_room uuid, p_role uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.user_has_perm(p_room, (select auth.uid()), 'manage_roles') and exists (
    select 1 from public.room_roles target
    join public.room_members actor on actor.room_id = target.room_id and actor.user_id = (select auth.uid())
    left join public.room_roles mine on mine.id = actor.role_id and mine.room_id = actor.room_id
    where target.id = p_role and target.room_id = p_room
      and (public.role_is_admin(p_room, actor.user_id)
        or (not target.can_admin and target.id is distinct from actor.role_id
          and target.position < coalesce(mine.position, case when actor.base_role = 'moderator' then 2147483647 else 0 end)))
  );
$$;

create or replace function public.can_act_on(p_room uuid, p_target uuid, p_perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select actor.user_id <> target.user_id and target.base_role <> 'owner'
    and public.user_has_perm(p_room, actor.user_id, p_perm)
    and (public.role_is_admin(p_room, actor.user_id) or (
      not public.role_is_admin(p_room, target.user_id)
      and (target.base_role <> 'moderator' or actor.base_role = 'owner')
      and coalesce(ar.position, case when actor.base_role = 'moderator' then 2147483647 else 0 end)
        > coalesce(tr.position, -2147483648)))
    from public.room_members actor join public.room_members target on target.room_id = actor.room_id
    left join public.room_roles ar on ar.id = actor.role_id and ar.room_id = actor.room_id
    left join public.room_roles tr on tr.id = target.role_id and tr.room_id = target.room_id
    where actor.room_id = p_room and actor.user_id = (select auth.uid()) and target.user_id = p_target), false);
$$;

create or replace function public.save_role_v2(p_room uuid, p_role uuid, p_name text, p_color text,
  p_icon text, p_position integer, p_admin boolean, p_kick boolean, p_ban boolean,
  p_manage boolean, p_delete boolean, p_channels boolean) returns public.room_roles
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_role public.room_roles; v_position integer; v_admin boolean;
begin
  if v_uid is null or not public.user_has_perm(p_room, v_uid, 'manage_roles') then raise exception 'Você não pode gerenciar cargos.'; end if;
  select public.role_is_admin(p_room, v_uid), coalesce(r.position, case when m.base_role = 'moderator' then 2147483647 else 0 end)
    into v_admin, v_position from public.room_members m left join public.room_roles r on r.id = m.role_id and r.room_id = m.room_id
    where m.room_id = p_room and m.user_id = v_uid;
  if p_position is null or p_position < 0 or p_position > 1000000 then raise exception 'Posição inválida.'; end if;
  if not v_admin and (p_position >= v_position or coalesce(p_admin, false)) then raise exception 'Você só pode gerenciar cargos abaixo do seu.'; end if;
  if (p_kick and not public.user_has_perm(p_room,v_uid,'kick')) or (p_ban and not public.user_has_perm(p_room,v_uid,'ban'))
    or (p_delete and not public.user_has_perm(p_room,v_uid,'delete_messages'))
    or (p_channels and not public.user_has_perm(p_room,v_uid,'manage_channels')) then
    raise exception 'Você não pode conceder permissões que não possui.';
  end if;
  if char_length(trim(coalesce(p_name,''))) not between 1 and 32 or coalesce(p_color,'') !~ '^#[0-9a-fA-F]{6}$'
    or char_length(coalesce(p_icon,'')) > 16 then raise exception 'Nome, cor ou ícone inválido.'; end if;
  if p_role is null then
    if (select count(*) from public.room_roles where room_id = p_room) >= 30 then raise exception 'Limite de 30 cargos por sala.'; end if;
    insert into public.room_roles(room_id,name,color,icon,position,can_admin,can_kick,can_ban,can_manage_roles,can_delete_messages,can_manage_channels)
    values(p_room,trim(p_name),lower(p_color),nullif(trim(p_icon),''),p_position,coalesce(p_admin,false),coalesce(p_kick,false),coalesce(p_ban,false),coalesce(p_manage,false),coalesce(p_delete,false),coalesce(p_channels,false)) returning * into v_role;
  else
    if not public.can_manage_role(p_room,p_role) then raise exception 'Você não pode editar este cargo.'; end if;
    update public.room_roles set name=trim(p_name),color=lower(p_color),icon=nullif(trim(p_icon),''),position=p_position,
      can_admin=coalesce(p_admin,false),can_kick=coalesce(p_kick,false),can_ban=coalesce(p_ban,false),
      can_manage_roles=coalesce(p_manage,false),can_delete_messages=coalesce(p_delete,false),can_manage_channels=coalesce(p_channels,false)
      where id=p_role and room_id=p_room returning * into v_role;
  end if;
  return v_role;
end;
$$;

create or replace function public.assign_role(p_room uuid, p_user uuid, p_role uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role public.room_roles;
begin
  if not public.can_act_on(p_room,p_user,'manage_roles') then raise exception 'Você não pode mudar o cargo dessa pessoa.'; end if;
  if p_role is not null then
    select * into v_role from public.room_roles where id=p_role and room_id=p_room;
    if v_role.id is null or not public.can_manage_role(p_room,p_role) then raise exception 'Você não pode atribuir este cargo.'; end if;
    if not public.role_is_admin(p_room,(select auth.uid())) and
      ((v_role.can_kick and not public.user_has_perm(p_room,(select auth.uid()),'kick'))
      or (v_role.can_ban and not public.user_has_perm(p_room,(select auth.uid()),'ban'))
      or (v_role.can_delete_messages and not public.user_has_perm(p_room,(select auth.uid()),'delete_messages'))
      or (v_role.can_manage_channels and not public.user_has_perm(p_room,(select auth.uid()),'manage_channels'))) then
      raise exception 'Você não pode atribuir permissões que não possui.';
    end if;
  end if;
  update public.room_members set role_id=p_role where room_id=p_room and user_id=p_user;
end;
$$;

create or replace function public.delete_role(p_role uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_room uuid;
begin
  select room_id into v_room from public.room_roles where id=p_role;
  if v_room is null or not public.can_manage_role(v_room,p_role) then raise exception 'Você não pode apagar este cargo.'; end if;
  delete from public.room_roles where id=p_role;
end;
$$;

-- A API antiga não pode contornar as regras novas.
create or replace function public.update_role(p_role uuid,p_name text,p_color text,p_kick boolean,p_ban boolean,p_manage boolean,p_delete boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.room_roles;
begin
  select * into r from public.room_roles where id=p_role;
  if r.id is null then raise exception 'Cargo não encontrado.'; end if;
  perform public.save_role_v2(r.room_id,r.id,p_name,p_color,r.icon,r.position,r.can_admin,p_kick,p_ban,p_manage,p_delete,r.can_manage_channels);
end;
$$;
create or replace function public.create_role(p_room uuid,p_name text,p_color text,p_kick boolean default false,p_ban boolean default false,p_manage boolean default false,p_delete boolean default false) returns public.room_roles
language plpgsql security definer set search_path = '' as $$
begin
  return public.save_role_v2(p_room,null,p_name,p_color,null,0,false,p_kick,p_ban,p_manage,p_delete,false);
end;
$$;
create or replace function public.set_role_channels(p_role uuid,p_value boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.room_roles;
begin
  select * into r from public.room_roles where id=p_role;
  if r.id is null then raise exception 'Cargo não encontrado.'; end if;
  perform public.save_role_v2(r.room_id,r.id,r.name,r.color,r.icon,r.position,r.can_admin,r.can_kick,r.can_ban,r.can_manage_roles,r.can_delete_messages,p_value);
end;
$$;
create or replace function public.can_manage_channels(p_room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.user_has_perm(p_room,(select auth.uid()),'manage_channels');
$$;

create or replace function public.can_see_channel(p_channel uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_channels c join public.room_members m on m.room_id=c.room_id and m.user_id=(select auth.uid())
    where c.id=p_channel and (not c.is_private or m.base_role in ('owner','moderator')
      or public.role_is_admin(c.room_id,m.user_id) or m.role_id=any(c.role_ids)));
$$;

create or replace function public.update_room(p_room uuid,p_name text,p_public boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.role_is_admin(p_room,(select auth.uid())) then raise exception 'Você não pode alterar a sala.'; end if;
  update public.rooms set name=trim(p_name),is_public=coalesce(p_public,is_public) where id=p_room;
end;
$$;
create or replace function public.delete_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.role_is_admin(p_room,(select auth.uid())) then raise exception 'Você não pode excluir a sala.'; end if;
  delete from public.rooms where id=p_room;
end;
$$;
create or replace function public.set_moderator(p_room uuid,p_user uuid,p_value boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.role_is_admin(p_room,(select auth.uid())) then raise exception 'Você não pode alterar moderadores.'; end if;
  if p_user=(select auth.uid()) or not exists(select 1 from public.room_members where room_id=p_room and user_id=p_user and base_role in ('member','moderator')) then raise exception 'Membro inválido.'; end if;
  update public.room_members set base_role=case when p_value then 'moderator'::public.base_role else 'member'::public.base_role end where room_id=p_room and user_id=p_user;
end;
$$;
create or replace function public.transfer_ownership(p_room uuid,p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.role_is_admin(p_room,(select auth.uid())) then raise exception 'Você não pode transferir a posse.'; end if;
  if not exists(select 1 from public.room_members where room_id=p_room and user_id=p_user and base_role <> 'owner') then raise exception 'Escolha outro membro da sala.'; end if;
  update public.room_members set base_role='moderator' where room_id=p_room and base_role='owner';
  update public.room_members set base_role='owner' where room_id=p_room and user_id=p_user;
  update public.rooms set owner_id=p_user where id=p_room;
end;
$$;
create or replace function public.set_room_profile(p_room uuid,p_description text,p_category text,p_color text default null,p_icon text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.role_is_admin(p_room,(select auth.uid())) then raise exception 'Você não pode alterar a sala.'; end if;
  if p_category is not null and p_category not in ('jogos','estudo','musica','papo') then raise exception 'Categoria inválida.'; end if;
  update public.rooms set description=nullif(left(trim(coalesce(p_description,'')),140),''), category=p_category,
    color=case when p_color ~ '^#[0-9a-fA-F]{6}$' then lower(p_color) else null end,
    icon_url=case when p_icon ~ '^https://' then left(p_icon,500) else null end where id=p_room;
end;
$$;
create or replace function public.set_vaquinha_goal(p_room uuid,p_goal integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.role_is_admin(p_room,(select auth.uid())) then raise exception 'Você não pode mudar a meta.'; end if;
  update public.rooms set vaquinha_goal_cents=p_goal where id=p_room and kind='room';
end;
$$;

revoke all on function public.role_is_admin(uuid,uuid),public.can_manage_role(uuid,uuid) from public,anon,authenticated;
revoke all on function public.save_role_v2(uuid,uuid,text,text,text,integer,boolean,boolean,boolean,boolean,boolean,boolean) from public,anon;
grant execute on function public.save_role_v2(uuid,uuid,text,text,text,integer,boolean,boolean,boolean,boolean,boolean,boolean) to authenticated;
