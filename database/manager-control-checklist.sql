CREATE OR REPLACE FUNCTION public.club_staff_areas()
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
select array['roster','statistics','training','matches','lineup','penalties','reports','messages','notifications','history','archives','settings','backup','leaves','contacts','visits','preview','links','free_jerseys','analytics','live_match','tactics','visual_center','visual_match','visual_player','visual_monthly','visual_leaders','visual_roster','visual_transfer','visual_export','rule_team_edit','rule_admin_view','rule_admin_edit','defense_send','defense_read','join_window','report_selection','purge_records','control_list']::text[]
$function$;

create or replace function public.club_control_list(p_action text default 'list', p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
 uid uuid:=auth.uid(); owner boolean:=public.is_club_owner(); t public.club_staff_tasks; target uuid; targets uuid[]; title_text text; description_text text; note_text text;
begin
 if uid is null or not public.is_admin() or not public.club_staff_allowed('control_list') then
   raise exception 'Yönetici kontrol listesi yetkin yok' using errcode='42501';
 end if;
 if p_action='list' then
   return jsonb_build_object('owner',owner,'user_id',uid,
    'admins',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(pl.full_name,'Yönetici')) order by pl.full_name)
      from profiles p left join players pl on pl.id=p.player_id
      where p.role='admin' and pl.archived_at is null and (public.club_has_full_admin(p.id) or exists
       (select 1 from club_staff_permissions sp where sp.user_id=p.id and sp.enabled and sp.areas->>'control_list'='true'))),'[]'::jsonb),
    'tasks',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('assignee_name',coalesce(pl.full_name,'Yönetici')) order by q.updated_at desc)
      from (select * from club_staff_tasks where area='control_list' and (owner or assignee=uid or created_by=uid) order by updated_at desc limit 300) q
      left join profiles p on p.id=q.assignee left join players pl on pl.id=p.player_id),'[]'::jsonb));
 end if;
 if p_action='create' then
   title_text:=trim(coalesce(p_data->>'title',''));description_text:=coalesce(p_data->>'description','');
   if length(title_text) not between 1 and 200 or length(description_text)>4000 then raise exception 'Görev başlığını ve açıklamayı kontrol et';end if;
   if jsonb_typeof(p_data->'assignees') is distinct from 'array' then raise exception 'Yönetici seç';end if;
   select array_agg(distinct v::uuid) into targets from jsonb_array_elements_text(p_data->'assignees') v;
   if coalesce(cardinality(targets),0)=0 or cardinality(targets)>100 then raise exception 'Yönetici seç';end if;
   foreach target in array targets loop
     if not exists(select 1 from profiles p left join players pl on pl.id=p.player_id where p.id=target and p.role='admin' and pl.archived_at is null
       and (public.club_has_full_admin(p.id) or exists(select 1 from club_staff_permissions sp where sp.user_id=p.id and sp.enabled and sp.areas->>'control_list'='true'))) then
       raise exception 'Seçilen yöneticinin kontrol listesi yetkisi yok';
     end if;
   end loop;
   foreach target in array targets loop
     insert into club_staff_tasks(assignee,area,title,description,due_on,created_by)
       values(target,'control_list',title_text,description_text,nullif(p_data->>'due_on','')::date,uid) returning * into t;
     insert into club_staff_audit(actor,kind,target,after_data) values(uid,'control_create',t.id,to_jsonb(t));
   end loop;
   return jsonb_build_object('ok',true);
 end if;
 if p_action not in ('complete','cancel') then raise exception 'Bilinmeyen işlem';end if;
 select * into t from club_staff_tasks where id=(p_data->>'id')::uuid and area='control_list' for update;
 if not found or t.version is distinct from (p_data->>'version')::integer then raise exception 'Görev değişti. Listeyi yenile.';end if;
 if p_action='complete' then
   if t.assignee<>uid or t.status not in ('pending','working','returned') then raise exception 'Bu görevi tamamlayamazsın' using errcode='42501';end if;
   note_text:=coalesce(nullif(trim(p_data->>'note'),''),'Tamamlandı');
   if length(note_text)>4000 then raise exception 'Not çok uzun';end if;
   update club_staff_tasks set status='submitted',completion_note=note_text,version=version+1,updated_at=now() where id=t.id;
   if t.created_by<>uid and not exists(select 1 from public.club_access_owner o where o.user_id=t.created_by) then
     insert into club_admin_notifications(recipient,kind,title,detail) values(t.created_by,'task','Görev tamamlandı',left(t.title,240));
   end if;
 else
   if not owner and t.created_by<>uid then raise exception 'Bu görevi iptal edemezsin' using errcode='42501';end if;
   if t.status='cancelled' then raise exception 'Görev zaten iptal edildi';end if;
   update club_staff_tasks set status='cancelled',version=version+1,updated_at=now() where id=t.id;
 end if;
 insert into club_staff_audit(actor,kind,target,before_data) values(uid,'control_'||p_action,t.id,to_jsonb(t));
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.club_control_list(text,jsonb) from public,anon;
grant execute on function public.club_control_list(text,jsonb) to authenticated;