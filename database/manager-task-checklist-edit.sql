CREATE OR REPLACE FUNCTION public.club_control_list(p_action text DEFAULT 'list'::text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 uid uuid:=auth.uid(); owner boolean:=public.is_club_owner(); can_manage boolean:=public.club_control_allowed('assign'); can_view_all boolean:=public.club_control_allowed('view_all'); t public.club_staff_tasks; target uuid; targets uuid[]; title_text text; description_text text; note_text text; items_json jsonb; item_index integer; item_done boolean;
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
   if p_data ? 'items' and jsonb_typeof(p_data->'items') is distinct from 'array' then raise exception 'Kontrol maddelerini kontrol et';end if;
   if jsonb_array_length(coalesce(p_data->'items','[]'::jsonb))>30 then raise exception 'En fazla 30 kontrol maddesi eklenebilir';end if;
   if exists(select 1 from jsonb_array_elements(coalesce(p_data->'items','[]'::jsonb)) v where jsonb_typeof(v) is distinct from 'string' or length(trim(v#>>'{}')) not between 1 and 200) then raise exception 'Kontrol maddeleri 1–200 karakter olmalı';end if;
   select coalesce(jsonb_agg(jsonb_build_object('label',trim(value),'done',false) order by ord),'[]'::jsonb)
     into items_json from jsonb_array_elements_text(coalesce(p_data->'items','[]'::jsonb)) with ordinality as x(value,ord);
   foreach target in array targets loop
     insert into club_staff_tasks(assignee,area,title,description,due_on,created_by,check_items)
       values(target,'control_list',title_text,description_text,nullif(p_data->>'due_on','')::date,uid,items_json) returning * into t;
     insert into club_staff_audit(actor,kind,target,after_data) values(uid,'control_create',t.id,to_jsonb(t));
   end loop;
   return jsonb_build_object('ok',true);
 end if;
 if p_action not in ('read','check','edit_items','complete','cancel') then raise exception 'Bilinmeyen işlem';end if;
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
 elsif p_action='edit_items' then
   if not can_manage or (not owner and t.created_by is distinct from uid) or t.status not in ('pending','working','returned') then raise exception 'Bu maddeleri düzenleyemezsin' using errcode='42501';end if;
   if jsonb_typeof(p_data->'items') is distinct from 'array' or jsonb_array_length(p_data->'items')>30 then raise exception 'Kontrol maddelerini kontrol et';end if;
   if exists(select 1 from jsonb_array_elements(p_data->'items') v where jsonb_typeof(v) is distinct from 'string' or length(trim(v#>>'{}')) not between 1 and 200) then raise exception 'Kontrol maddeleri 1–200 karakter olmalı';end if;
   select coalesce(jsonb_agg(jsonb_build_object('label',trim(x.value),'done',coalesce((select (old_item->>'done')::boolean from jsonb_array_elements(t.check_items) old_item where old_item->>'label'=trim(x.value) limit 1),false)) order by x.ord),'[]'::jsonb)
    into items_json from jsonb_array_elements_text(p_data->'items') with ordinality x(value,ord);
   update club_staff_tasks set check_items=items_json,version=version+1,updated_at=now() where id=t.id;
 elsif p_action='check' then
   if t.assignee<>uid or t.status not in ('pending','working','returned') then raise exception 'Bu görevi değiştiremezsin' using errcode='42501';end if;
   if jsonb_typeof(p_data->'index') is distinct from 'number' or jsonb_typeof(p_data->'done') is distinct from 'boolean' then raise exception 'Kontrol maddesini seç';end if;
   item_index:=(p_data->>'index')::integer;item_done:=(p_data->>'done')::boolean;
   if item_index<0 or item_index>=jsonb_array_length(t.check_items) then raise exception 'Kontrol maddesi bulunamadı';end if;
   update club_staff_tasks set check_items=jsonb_set(t.check_items,array[item_index::text,'done'],to_jsonb(item_done),false),version=version+1,updated_at=now() where id=t.id;
 elsif p_action='complete' then
   if t.assignee<>uid or t.status not in ('pending','working','returned') then raise exception 'Bu görevi tamamlayamazsın' using errcode='42501';end if;
   if exists(select 1 from jsonb_array_elements(t.check_items) item where not coalesce((item->>'done')::boolean,false)) then raise exception 'Önce tüm kontrol maddelerini işaretle';end if;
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
;;