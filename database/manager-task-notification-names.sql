CREATE OR REPLACE FUNCTION mksk_notification_private.task_person_name(p_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$ SELECT coalesce((SELECT nullif(btrim(pl.full_name),'') FROM public.profiles p LEFT JOIN public.players pl ON pl.id=p.player_id WHERE p.id=p_id),'Yönetici') $fn$;
REVOKE ALL ON FUNCTION mksk_notification_private.task_person_name(uuid) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION mksk_notification_private.capture_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare old_row jsonb; category text; subject text; required_area text;
begin
 if tg_op='UPDATE' then old_row:=to_jsonb(old); end if;
 case tg_table_name
 when 'club_staff_tasks' then
   if old_row is not null and (old_row->>'assignee',old_row->>'title',old_row->>'description',old_row->>'due_on',old_row->>'status')
      is not distinct from (new.assignee::text,new.title,new.description,new.due_on::text,new.status::text) then return null; end if;
   if old_row is null or (old_row->>'assignee') is distinct from new.assignee::text then
     insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key)
     select user_id,'task','Yönetici görevi verildi',
       mksk_notification_private.task_person_name(coalesce(auth.uid(),new.created_by))||' → '||mksk_notification_private.task_person_name(new.assignee)||' · '||new.title,
       'club_staff_tasks',new.id::text from public.club_access_owner;
   end if;
   if old_row is not null and (old_row->>'status') is distinct from new.status::text and new.status='submitted' then
     insert into public.club_admin_notifications(recipient,kind,title,detail)
     select user_id,'task',case when new.area='control_list' then 'Görev tamamlandı' else 'Onay bekleyen yönetici görevi' end,
       mksk_notification_private.task_person_name(new.assignee)||' · '||new.title from public.club_access_owner;
   elsif old_row is null or (old_row->>'assignee') is distinct from new.assignee::text then
     subject:='Yeni yönetici görevin var';
   elsif new.status='cancelled' then subject:='Görevin iptal edildi';
   elsif new.status='approved' then subject:='Görevin onaylandı';
   elsif new.status='returned' then subject:='Görevin için düzeltme istendi';
   elsif (old_row->>'title',old_row->>'description',old_row->>'due_on') is distinct from (new.title,new.description,new.due_on::text) then
     subject:='Yönetici görevin güncellendi';
   end if;
   if subject is not null then
     insert into public.club_admin_notifications(recipient,kind,title,detail)
     values(new.assignee,'task',subject,left(new.title,240));
   end if;
   return null;
 when 'player_messages' then
   category:='message';subject:='Oyuncudan yeni mesaj var';required_area:='messages';
 when 'player_stat_correction_requests' then
   category:='correction';subject:='Yeni düzeltme talebi var';required_area:='statistics';
 else return null;
 end case;
 insert into public.club_admin_notifications(recipient,kind,title)
 select id,category,subject from (
   select user_id id from public.club_access_owner
   union select user_id from public.club_primary_admins where enabled
   union select sp.user_id from public.club_staff_permissions sp join public.profiles p on p.id=sp.user_id
   where p.role='admin' and sp.enabled and sp.areas->>required_area='true'
 ) recipients;
 return null;
end;
$function$
;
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
 if t.created_by<>uid and not exists(select 1 from public.club_access_owner o where o.user_id=t.created_by) then
   insert into club_admin_notifications(recipient,kind,title,detail) values(t.created_by,'task','Görev okundu',mksk_notification_private.task_person_name(uid)||' · '||t.title);
 end if;
 insert into club_admin_notifications(recipient,kind,title,detail)
 select user_id,'task','Görev okundu',mksk_notification_private.task_person_name(uid)||' · '||t.title from public.club_access_owner;
 end if;
 elsif p_action='complete' then
   if t.assignee<>uid or t.status not in ('pending','working','returned') then raise exception 'Bu görevi tamamlayamazsın' using errcode='42501';end if;
   note_text:=coalesce(nullif(trim(p_data->>'note'),''),'Tamamlandı');
   if length(note_text)>4000 then raise exception 'Not çok uzun';end if;
   update club_staff_tasks set status='submitted',control_read_at=coalesce(control_read_at,now()),completion_note=note_text,version=version+1,updated_at=now() where id=t.id;
   if t.created_by<>uid and not exists(select 1 from public.club_access_owner o where o.user_id=t.created_by) then
     insert into club_admin_notifications(recipient,kind,title,detail) values(t.created_by,'task','Görev tamamlandı',mksk_notification_private.task_person_name(uid)||' · '||t.title);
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