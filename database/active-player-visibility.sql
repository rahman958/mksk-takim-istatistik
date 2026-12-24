CREATE OR REPLACE FUNCTION public.club_read_season_awards(p_player uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_admin boolean;v_player uuid;v_rows jsonb;v_seasons jsonb;
begin
if auth.uid() is null then raise exception 'Giriş gerekiyor.' using errcode='42501';end if;
v_admin:=coalesce(public.is_admin(),false);
if v_admin then v_player:=p_player;else
select player_id into v_player from public.profiles where id=auth.uid();
if v_player is null or not coalesce(public.player_access_allowed(),false) or (p_player is not null and p_player<>v_player) then raise exception 'Oyuncu erişimi kapalı veya yetki yok.' using errcode='42501';end if;end if;
select coalesce(jsonb_agg(jsonb_build_object('season',a.season,'category_key',a.category_key,'category',a.category,'winner_name',a.winner_name,'value',a.metric_value,'unit',a.unit,'group',a.award_group,'award_rank',a.award_rank,'source',a.source_note,'mine',coalesce(a.player_id=v_player,false)) order by a.season desc,a.display_order,a.winner_name),'[]'::jsonb) into v_rows from public.club_season_awards a where a.published and a.deleted_at is null and not exists(select 1 from public.players p where (p.archived_at is not null or p.team_left_on is not null) and (p.id=a.player_id or (a.player_id is null and lower(trim(p.full_name))=lower(trim(a.winner_name)))));
select coalesce(jsonb_agg(s order by s desc),'[]'::jsonb) into v_seasons from(select season s from public.club_season_summary union select season from public.club_season_awards where published and deleted_at is null)t;
return jsonb_build_object('seasons',v_seasons,'awards',v_rows);end $function$
;
create or replace function public.club_defense_requests_api(p_action text, p_id uuid default null,p_penalty uuid default null,p_body text default null,p_due timestamptz default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); me uuid; r public.club_defense_requests; pen public.player_penalties;
 can_send boolean; can_read boolean; result jsonb; target uuid;
begin
 if u is null then raise exception 'Oturum gerekli' using errcode='42501';end if;
 can_send:=public.club_staff_allowed('defense_send');can_read:=public.club_staff_allowed('defense_read');
 select player_id into me from public.profiles where id=u and role='player';
 if me is not null and not public.player_access_allowed() then me:=null;end if;
 if p_action='players' then
  if not coalesce(can_send,false) then raise exception 'Yetki yok' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',full_name,'number',jersey_number) order by full_name),'[]') into result
  from public.players where archived_at is null and team_left_on is null and not coalesce(access_disabled,false);
  return result;
 end if;
 if p_action='eligible' then
  if not coalesce(can_send,false) then raise exception 'Yetki yok' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',pl.full_name,'reason',p.reason,'given_on',p.given_on,'total_matches',p.total_matches) order by p.given_on desc),'[]')
  into result from public.player_penalties p join public.players pl on pl.id=p.player_id
  where not p.cancelled and pl.archived_at is null and pl.team_left_on is null and not exists(select 1 from public.club_defense_requests d where d.penalty_id=p.id);
  return result;
 end if;
 if p_action in ('request','request_player') then
  if not coalesce(can_send,false) then raise exception 'Yetki yok' using errcode='42501';end if;
  if p_action='request' then
   select * into pen from public.player_penalties where id=p_penalty and not cancelled;
   if not found then raise exception 'Aktif ceza bulunamadı';end if;
   target:=pen.player_id;
  else
   select id into target from public.players where id=p_id and archived_at is null and team_left_on is null and not coalesce(access_disabled,false);
   if not found then raise exception 'Aktif oyuncu bulunamadı';end if;
  end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 4000 or p_due is null or p_due<=now() then raise exception 'Talep metnini ve son tarihi kontrol et';end if;
  insert into public.club_defense_requests(penalty_id,player_id,requested_by,request_text,due_at)
   values(case when p_action='request' then p_penalty else null end,target,u,trim(p_body),p_due) returning * into r;
  insert into public.club_player_notifications(player_id,kind,title,detail,source_id)
  values(target,'discipline_defense','Savunman isteniyor','Savunmanı yazıp gönderebilirsin.',r.id);
  return jsonb_build_object('ok',true,'id',r.id);
 end if;
 if p_action='submit' then
  select * into r from public.club_defense_requests where id=p_id for update;
  if not found or me is null or r.player_id<>me or exists(select 1 from public.player_penalties where id=r.penalty_id and cancelled) then raise exception 'Bu savunmaya erişim yok' using errcode='42501';end if;
  if r.submitted_at is not null then raise exception 'Savunma zaten gönderildi';end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 8000 then raise exception 'Savunmanı yaz';end if;
  update public.club_defense_requests set defense_text=trim(p_body),submitted_at=now() where id=r.id;
  insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key)
  select p.id,'discipline_defense','Savunma geldi','Gelen Savunmalar bölümünden inceleyebilirsin.','club_defense_requests',r.id::text
  from public.profiles p where p.role='admin' and (public.club_has_full_admin(p.id) or exists(select 1 from public.club_staff_permissions s where s.user_id=p.id and s.enabled and coalesce(s.areas->>'defense_read','false')='true'));
  return jsonb_build_object('ok',true);
 end if;
 if p_action='review' then
  if not coalesce(can_read,false) then raise exception 'Savunma okuma yetkin yok' using errcode='42501';end if;
  update public.club_defense_requests set reviewed_at=coalesce(reviewed_at,now()),reviewed_by=coalesce(reviewed_by,u) where id=p_id and submitted_at is not null;
  if not found then raise exception 'Gönderilmiş savunma bulunamadı';end if;
  return jsonb_build_object('ok',true);
 end if;
 if p_action='delete' then
  if not public.is_club_owner() then raise exception 'Ana yönetici yetkisi gerekli' using errcode='42501';end if;
  delete from public.club_defense_requests where id=p_id;
  if not found then raise exception 'Savunma bulunamadı';end if;
  return jsonb_build_object('ok',true);
 end if;
 if p_action<>'list' then raise exception 'Bilinmeyen işlem';end if;
 if not coalesce(can_read,false) and not coalesce(can_send,false) and me is null then raise exception 'Erişim yok' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object(
 'id',d.id,'penalty_id',d.penalty_id,'player_id',d.player_id,'name',pl.full_name,
 'reason',coalesce(p.reason,'Doğrudan savunma talebi'),'total_matches',coalesce(p.total_matches,0),'given_on',p.given_on,
 'request_text',d.request_text,'requested_at',d.requested_at,'due_at',d.due_at,'submitted_at',d.submitted_at,'reviewed_at',d.reviewed_at,
 'cancelled',coalesce(p.cancelled,false),'defense_text',case when coalesce(can_read,false) or d.player_id=me then d.defense_text else null end
 ) order by d.requested_at desc),'[]') into result
 from public.club_defense_requests d join public.players pl on pl.id=d.player_id left join public.player_penalties p on p.id=d.penalty_id
 where pl.archived_at is null and pl.team_left_on is null and (p_penalty is null or d.penalty_id=p_penalty) and (coalesce(can_read,false) or coalesce(can_send,false) or d.player_id=me);
 return result;
end $$;
