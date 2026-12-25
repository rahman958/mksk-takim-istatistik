alter table public.club_staff_tasks add column if not exists control_read_at timestamptz;
do $m$ declare f text; begin
 select pg_get_functiondef('public.club_staff_areas()'::regprocedure) into f;
 if position('''control_assign''' in f)=0 then
  if position('''control_list'']' in f)=0 then raise exception 'Yetki listesi bulunamadı';end if;
  f:=replace(f,'''control_list'']','''control_list'',''control_assign'']');execute f;
 end if;
end $m$;
update public.club_staff_permissions set areas=jsonb_set(areas,'{control_assign}','true'::jsonb,true),version=version+1,updated_at=now()
 where enabled and areas->>'control_list'='true' and not (areas ? 'control_assign');
CREATE OR REPLACE FUNCTION public.club_control_list(p_action text DEFAULT 'list'::text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 uid uuid:=auth.uid(); owner boolean:=public.is_club_owner(); can_manage boolean:=public.club_staff_allowed('control_assign'); can_view_all boolean:=public.club_staff_allowed('control_list'); t public.club_staff_tasks; target uuid; targets uuid[]; title_text text; description_text text; note_text text;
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
   if t.control_read_at is null then update club_staff_tasks set control_read_at=now(),version=version+1 where id=t.id;end if;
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
revoke all on function public.club_control_list(text,jsonb) from public,anon;
grant execute on function public.club_control_list(text,jsonb) to authenticated;