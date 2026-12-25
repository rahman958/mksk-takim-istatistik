create table if not exists public.club_control_permissions (
 user_id uuid primary key references public.profiles(id),
 view_all boolean not null default false,
 can_assign boolean not null default false,
 version integer not null default 1,
 updated_by uuid,
 updated_at timestamptz not null default now()
);
alter table public.club_control_permissions enable row level security;
revoke all on public.club_control_permissions from public,anon,authenticated;
insert into public.club_control_permissions(user_id,view_all,can_assign,updated_by)
select p.user_id,coalesce(p.enabled and p.areas->>'control_list'='true',false),coalesce(p.enabled and p.areas->>'control_assign'='true',false),p.updated_by
from public.club_staff_permissions p join public.profiles u on u.id=p.user_id
where u.role='admin' and (p.areas ? 'control_list' or p.areas ? 'control_assign')
on conflict(user_id) do nothing;
create or replace function public.club_control_allowed(p_area text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select public.is_admin() and (public.is_club_owner() or coalesce((select case p_area when 'view_all' then view_all when 'assign' then can_assign else false end from public.club_control_permissions where user_id=auth.uid()),false))
$$;
revoke all on function public.club_control_allowed(text) from public,anon;
grant execute on function public.club_control_allowed(text) to authenticated;
create or replace function public.club_control_permissions_manage(p_action text default 'list',p_user uuid default null,p_view boolean default false,p_assign boolean default false,p_version integer default 0)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid(); oldrow public.club_control_permissions; result jsonb;
begin
 if uid is null or not public.is_club_owner() then raise exception 'Yetkilendirme yetkin yok' using errcode='42501';end if;
 if p_action='list' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(pl.full_name,'Yönetici'),'view_all',coalesce(c.view_all,false),'can_assign',coalesce(c.can_assign,false),'version',coalesce(c.version,0)) order by pl.full_name)
   from profiles p left join players pl on pl.id=p.player_id left join club_control_permissions c on c.user_id=p.id
   where p.role='admin' and not public.club_has_full_admin(p.id) and pl.archived_at is null and pl.team_left_on is null and not coalesce(pl.access_disabled,false)),'[]'::jsonb);
 end if;
 if p_action<>'save' then raise exception 'Bilinmeyen işlem';end if;
 if not exists(select 1 from profiles p left join players pl on pl.id=p.player_id where p.id=p_user and p.role='admin' and not public.club_has_full_admin(p.id) and pl.archived_at is null and pl.team_left_on is null and not coalesce(pl.access_disabled,false)) then raise exception 'Düzenlenebilir yönetici bulunamadı';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,42));
 select * into oldrow from club_control_permissions where user_id=p_user for update;
 if coalesce(oldrow.version,0)<>p_version then raise exception 'Yetkiler değişti. Listeyi yenile.';end if;
 insert into club_control_permissions(user_id,view_all,can_assign,updated_by) values(p_user,coalesce(p_view,false),coalesce(p_assign,false),uid)
 on conflict(user_id) do update set view_all=excluded.view_all,can_assign=excluded.can_assign,version=club_control_permissions.version+1,updated_by=uid,updated_at=now();
 insert into club_staff_audit(actor,kind,target,before_data,after_data) values(uid,'control_permissions',p_user,to_jsonb(oldrow),jsonb_build_object('view_all',p_view,'can_assign',p_assign));
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.club_control_permissions_manage(text,uuid,boolean,boolean,integer) from public,anon;
grant execute on function public.club_control_permissions_manage(text,uuid,boolean,boolean,integer) to authenticated;
CREATE OR REPLACE FUNCTION public.club_control_list(p_action text DEFAULT 'list'::text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 uid uuid:=auth.uid(); owner boolean:=public.is_club_owner(); can_manage boolean:=public.club_control_allowed('assign'); can_view_all boolean:=public.club_control_allowed('view_all'); t public.club_staff_tasks; target uuid; targets uuid[]; title_text text; description_text text; note_text text;
begin
 if uid is null or not public.is_admin() then
   raise exception 'Yönetici kontrol listesi yetkin yok' using errcode='42501';
 end if;
 if p_action='list' then
   return jsonb_build_object('owner',owner,'can_manage',can_manage,'can_view_all',can_view_all,'user_id',uid,
    'admins',case when can_manage then coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(pl.full_name,'Yönetici')) order by pl.full_name)
      from profiles p left join players pl on pl.id=p.player_id
      where p.role='admin' and pl.archived_at is null and pl.team_left_on is null and not coalesce(pl.access_disabled,false)),'[]'::jsonb) else '[]'::jsonb end,
    'tasks',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('assignee_name',coalesce(pl.full_name,'Yönetici')) order by q.updated_at desc)
      from (select * from club_staff_tasks where area='control_list' and (can_view_all or assignee=uid or (can_manage and created_by=uid)) order by updated_at desc limit 300) q
      left join profiles p on p.id=q.assignee left join players pl on pl.id=p.player_id),'[]'::jsonb));
 end if;
 if p_action='create' then
   if not can_manage then raise exception 'Görev verme yetkin yok' using errcode='42501';end if;
   title_text:=trim(coalesce(p_data->>'title',''));description_text:=coalesce(p_data->>'description','');
   if length(title_text) not between 1 and 200 or length(description_text)>4000 then raise exception 'Görev başlığını ve açıklamayı kontrol et';end if;
   if jsonb_typeof(p_data->'assignees') is distinct from 'array' then raise exception 'Yönetici seç';end if;
   select array_agg(distinct v::uuid) into targets from jsonb_array_elements_text(p_data->'assignees') v;
   if coalesce(cardinality(targets),0)=0 or cardinality(targets)>100 then raise exception 'Yönetici seç';end if;
   foreach target in array targets loop
     if not exists(select 1 from profiles p left join players pl on pl.id=p.player_id where p.id=target and p.role='admin' and pl.archived_at is null and pl.team_left_on is null and not coalesce(pl.access_disabled,false)) then
       raise exception 'Aktif yönetici bulunamadı';
     end if;
   end loop;
   foreach target in array targets loop
     insert into club_staff_tasks(assignee,area,title,description,due_on,created_by)
       values(target,'control_list',title_text,description_text,nullif(p_data->>'due_on','')::date,uid) returning * into t;
     insert into club_staff_audit(actor,kind,target,after_data) values(uid,'control_create',t.id,to_jsonb(t));
   end loop;
   return jsonb_build_object('ok',true);
 end if;
 if p_action not in ('read','complete','cancel') then raise exception 'Bilinmeyen işlem';end if;
 select * into t from club_staff_tasks where id=(p_data->>'id')::uuid and area='control_list' for update;
 if not found or t.version is distinct from (p_data->>'version')::integer then raise exception 'Görev değişti. Listeyi yenile.';end if;
 if p_action='read' then
   if t.assignee<>uid then raise exception 'Bu görevi okuyamazsın' using errcode='42501';end if;
   if t.control_read_at is null then
 update club_staff_tasks set control_read_at=now(),version=version+1 where id=t.id;
 if t.created_by<>uid then insert into club_admin_notifications(recipient,kind,title,detail) values(t.created_by,'task','Görev okundu',left(t.title,240));end if;
 end if;
 elsif p_action='complete' then
   if t.assignee<>uid or t.status not in ('pending','working','returned') then raise exception 'Bu görevi tamamlayamazsın' using errcode='42501';end if;
   note_text:=coalesce(nullif(trim(p_data->>'note'),''),'Tamamlandı');
   if length(note_text)>4000 then raise exception 'Not çok uzun';end if;
   update club_staff_tasks set status='submitted',control_read_at=coalesce(control_read_at,now()),completion_note=note_text,version=version+1,updated_at=now() where id=t.id;
   if t.created_by<>uid and not exists(select 1 from public.club_access_owner o where o.user_id=t.created_by) then
     insert into club_admin_notifications(recipient,kind,title,detail) values(t.created_by,'task','Görev tamamlandı',left(t.title,240));
   end if;
 else
   if not owner and (not can_manage or t.created_by<>uid) then raise exception 'Bu görevi iptal edemezsin' using errcode='42501';end if;
   if t.status='cancelled' then raise exception 'Görev zaten iptal edildi';end if;
   update club_staff_tasks set status='cancelled',version=version+1,updated_at=now() where id=t.id;
 end if;
 insert into club_staff_audit(actor,kind,target,before_data) values(uid,'control_'||p_action,t.id,to_jsonb(t));
 return jsonb_build_object('ok',true);
end $function$
;
