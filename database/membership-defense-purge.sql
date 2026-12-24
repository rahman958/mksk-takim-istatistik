-- Eligible fixtures use the player's actual membership dates.
create or replace function public.club_eligible_team_matches(p_player uuid,p_season text)
returns integer language sql stable set search_path=public,pg_temp as $$
with p as (
 select joined_at,join_year,team_left_on from public.players where id=p_player
), s as (
 select matches from public.club_season_summary where season=p_season
), bounds as (
 select case when p_season ~ '^[0-9]{4}-[0-9]{4}$' then make_date(substring(p_season,1,4)::int,7,1) end as start_on,
 case when p_season ~ '^[0-9]{4}-[0-9]{4}$' then make_date(substring(p_season,6,4)::int,6,30) end as end_on
), fixtures as (
 select count(*)::int total, count(*) filter(where (p.joined_at is null or m.match_date>=p.joined_at)
 and (p.team_left_on is null or m.match_date<=p.team_left_on))::int eligible
 from public.club_match_entries m cross join p where m.season=p_season and m.cancelled_at is null
)
select case
 when b.start_on is null or s.matches is null then null
 when p.joined_at is null and p.join_year is null then null
 when p.joined_at>b.end_on or (p.joined_at is null and p.join_year>extract(year from b.end_on)) then 0
 when p.team_left_on is not null and p.team_left_on<b.start_on then 0
 when (p.joined_at<=b.start_on or (p.joined_at is null and p.join_year<extract(year from b.start_on)))
  and (p.team_left_on is null or p.team_left_on>=b.end_on) then s.matches
 when p.joined_at is null then null
 when f.total=s.matches then f.eligible
 else null end
from p cross join s cross join bounds b cross join fixtures f
$$;
revoke all on function public.club_eligible_team_matches(uuid,text) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.club_dashboard_totals(p_season text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_item record;v_eligible integer;v_played integer;v_auto numeric;v_admin boolean;v_player uuid;v_summary public.club_season_summary%rowtype;v_w integer;v_d integer;v_l integer;v_g bigint;v_c bigint;v_rates jsonb;v_streak jsonb;
begin
if auth.uid() is null then raise exception 'Oturum gerekli';end if;
v_admin:=public.is_admin();
if not v_admin then
 if not public.player_access_allowed() then raise exception 'Erişim kapalı';end if;
 select player_id into v_player from public.profiles where id=auth.uid();
 if v_player is null then raise exception 'Oyuncu hesabı gerekli';end if;
end if;
select * into v_summary from public.club_season_summary where season=p_season;
select coalesce(sum((our_score>opponent_score)::int),0),coalesce(sum((our_score=opponent_score)::int),0),coalesce(sum((our_score<opponent_score)::int),0) into v_w,v_d,v_l from public.club_match_entries where season=p_season and cancelled_at is null and count_team_match;
v_w:=greatest(0,v_w+coalesce(v_summary.historical_wins,0)+coalesce(v_summary.wins_adjustment,0));v_d:=greatest(0,v_d+coalesce(v_summary.historical_draws,0)+coalesce(v_summary.draws_adjustment,0));v_l:=greatest(0,v_l+coalesce(v_summary.historical_losses,0)+coalesce(v_summary.losses_adjustment,0));
select coalesce(sum(goals),0),coalesce(sum(goals_conceded),0) into v_g,v_c from public.player_season_stats where season=p_season;
select coalesce(jsonb_object_agg(s.player_id::text,jsonb_build_object('percent',coalesce(s.general_success_override,case when p.rated>0 and coalesce(v_summary.matches,0)>0 then round(0.7*p.grade_sum*10/p.rated+0.3*least(100,coalesce(s.matches,0)::numeric*100/v_summary.matches),1) else null end),'automatic_success',case when p.rated>0 and coalesce(v_summary.matches,0)>0 then round(0.7*p.grade_sum*10/p.rated+0.3*least(100,coalesce(s.matches,0)::numeric*100/v_summary.matches),1) else null end,'general_success_override',s.general_success_override,'performance_percent',case when p.rated>0 then round(p.grade_sum*10/p.rated,1) else null end,'rated_points',p.grade_sum,'rated_matches',p.rated,'pending_matches',p.pending,'legacy_matches',greatest(0,s.matches-p.rated-p.pending),'average_rating',case when p.rated>0 then round(p.grade_sum/p.rated,2) else null end,'last_match_rating',(select case when (entry->>'points')::numeric between 0 and 10 then (entry->>'points')::numeric else null end from public.club_match_entries game cross join lateral jsonb_array_elements(game.player_entries) entry where game.season=s.season and game.cancelled_at is null and entry->>'player_id'=s.player_id::text order by game.match_date desc,game.created_at desc,game.id desc limit 1),'manager_rating',s.manager_rating,'manager_percent',coalesce(s.general_success_override,case when p.rated>0 and coalesce(v_summary.matches,0)>0 then round(0.7*p.grade_sum*10/p.rated+0.3*least(100,coalesce(s.matches,0)::numeric*100/v_summary.matches),1) else null end))),'{}'::jsonb) into v_rates
from public.player_season_stats s left join lateral (
select count(*) filter(where (e->>'points') is not null)::int as rated,count(*) filter(where (e->>'points') is null)::int as pending,coalesce(sum((e->>'points')::numeric) filter(where (e->>'points') is not null),0) as grade_sum
from public.club_match_entries m cross join lateral jsonb_array_elements(m.player_entries) e where m.season=s.season and m.cancelled_at is null and e->>'player_id'=s.player_id::text
) p on true where s.season=p_season and (v_admin or s.player_id=v_player);
for v_item in select key,value from jsonb_each(v_rates) loop
  v_eligible:=public.club_eligible_team_matches(v_item.key::uuid,p_season);
  select matches into v_played from public.player_season_stats where player_id=v_item.key::uuid and season=p_season;
  v_auto:=case when v_eligible>0 and coalesce(v_played,0)<=v_eligible and coalesce((v_item.value->>'rated_matches')::int,0)>0
    then round(0.7*(v_item.value->>'rated_points')::numeric*10/(v_item.value->>'rated_matches')::numeric
      +0.3*least(100,coalesce(v_played,0)::numeric*100/v_eligible),1) else null end;
  v_rates:=jsonb_set(v_rates,array[v_item.key],v_item.value||jsonb_build_object(
   'eligible_matches',v_eligible,'missed_matches',case when v_eligible is not null and coalesce(v_played,0)<=v_eligible then greatest(0,v_eligible-coalesce(v_played,0)) else null end,
   'participation_percent',case when v_eligible>0 and coalesce(v_played,0)<=v_eligible then round(coalesce(v_played,0)::numeric*100/v_eligible,1) else null end,
   'participation_warning',case when v_eligible is null then 'Giriş tarihi veya geçmiş maç kayıtları eksik' when coalesce(v_played,0)>v_eligible then 'Maç sayısı giriş sonrası takım maçından fazla; kayıtları kontrol edin' else null end,
   'automatic_success',v_auto,'percent',coalesce((v_item.value->>'general_success_override')::numeric,v_auto),
   'manager_percent',coalesce((v_item.value->>'general_success_override')::numeric,v_auto)));
end loop;
with ordered as (
 select match_date,match_time,our_score,opponent_score,row_number() over(order by match_date desc,coalesce(match_time,'00:00') desc,created_at desc,id desc) n
 from public.club_match_entries where season=p_season and cancelled_at is null
), aggregate_data as (
 select count(*)::integer total,coalesce(min(n) filter(where our_score<=opponent_score),count(*)+1) stop,coalesce(min(n) filter(where our_score>=opponent_score),count(*)+1) loss_stop from ordered
), calculation as (
 select (a.loss_stop-1)::integer loss_streak,(a.stop-1)::integer streak, (select min(match_date) from ordered where n<a.stop) started,
 a.total=coalesce(v_summary.matches,0) and not exists(select 1 from ordered where match_date is null or our_score is null or opponent_score is null) and not exists(select 1 from ordered group by match_date,match_time having count(*)>1) complete
 from aggregate_data a
)
select jsonb_build_object('loss_streak',case when complete then loss_streak else null end,'win_streak',case when complete then streak else null end,'win_streak_complete',complete,'win_streak_started',case when complete and streak>0 then started else null end) into v_streak from calculation;

return jsonb_build_object('matches',coalesce(v_summary.matches,0),'wins',v_w,'draws',v_d,'losses',v_l,'unknown_results',greatest(0,coalesce(v_summary.matches,0)-v_w-v_d-v_l),'results_complete',v_w+v_d+v_l=coalesce(v_summary.matches,0),'goals',v_g,'conceded',v_c,'success',case when coalesce(v_summary.matches,0)>0 and v_w+v_d+v_l=v_summary.matches then round(v_w::numeric*100/v_summary.matches,1) else null end,'players',v_rates)||v_streak;
end;$function$
;

-- Allow a request to be sent directly to a selected player without creating a penalty.
alter table public.club_defense_requests add column if not exists player_id uuid references public.players(id);
update public.club_defense_requests d set player_id=p.player_id from public.player_penalties p where d.penalty_id=p.id and d.player_id is null;
alter table public.club_defense_requests alter column player_id set not null;
alter table public.club_defense_requests alter column penalty_id drop not null;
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
  where not p.cancelled and not exists(select 1 from public.club_defense_requests d where d.penalty_id=p.id);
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
 where (p_penalty is null or d.penalty_id=p_penalty) and (coalesce(can_read,false) or coalesce(can_send,false) or d.player_id=me);
 return result;
end $$;

-- Owner-only recycle bin. Only already removed records can be purged.
create or replace function public.club_purge_bin(p_action text,p_kind text default null,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare t text; cond text; label_expr text; result jsonb:='[]'; part jsonb; fk record; used boolean; k text;
begin
 if auth.uid() is null or not coalesce(public.is_club_owner(),false) then raise exception 'Ana yönetici yetkisi gerekli' using errcode='42501'; end if;
 for k,t,cond,label_expr in
 select * from (values
 ('players','players','archived_at is not null','full_name'),
 ('matches','club_match_entries','cancelled_at is not null','opponent'),
 ('penalties','player_penalties','cancelled','reason'),
 ('match_history','player_match_history','cancelled','opponent'),
 ('reports','player_report_history','deleted_at is not null','author_name'),
 ('player_messages','player_messages','deleted_at is not null','created_at::text'),
 ('admin_messages','club_admin_messages','deleted_at is not null','created_at::text'),
 ('awards','club_season_awards','deleted_at is not null','category'),
 ('team_history','club_team_history','deleted_at is not null','season')
 ) as x(kind,tab,condition,label)
 loop
  if p_action='list' then
   execute format('select coalesce(jsonb_agg(jsonb_build_object(''kind'',%L,''id'',id,''label'',coalesce(%s::text,''Kayıt''))),''[]''::jsonb) from public.%I where %s',k,label_expr,t,cond) into part;
   result:=result||part;
  elsif p_action='delete' and k=p_kind then
   if p_id is null then raise exception 'Kayıt gerekli';end if;
   execute format('select exists(select 1 from public.%I where id=$1 and %s)',t,cond) into used using p_id;
   if not used then raise exception 'Silinmiş kayıt bulunamadı';end if;
   -- Never silently cascade into other records.
   for fk in select c.conrelid::regclass as child, a.attname as col
    from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
    where c.contype='f' and c.confrelid=format('public.%I',t)::regclass
      and cardinality(c.conkey)=1 and cardinality(c.confkey)=1
      and c.confkey[1]=(select attnum from pg_attribute where attrelid=c.confrelid and attname='id')
   loop
    execute format('select exists(select 1 from %s where %I=$1)',fk.child,fk.col) into used using p_id;
    if used then raise exception 'Bu kayda bağlı kayıtlar var (%). Önce bağlı kayıtları kontrol edin.',fk.child::text;end if;
   end loop;
   if k='players' and exists(select 1 from public.club_match_entries m cross join lateral jsonb_array_elements(coalesce(m.player_entries,'[]')) e where e->>'player_id'=p_id::text) then
    raise exception 'Oyuncunun maç kartlarında geçmişi var. Geçmişi korumak için kalıcı silme durduruldu.';
   end if;
   execute format('delete from public.%I where id=$1 and %s',t,cond) using p_id;
   return jsonb_build_object('ok',true);
  end if;
 end loop;
 if p_action='list' then return result;end if;
 raise exception 'Bilinmeyen işlem';
end $$;
revoke all on function public.club_purge_bin(text,text,uuid) from public,anon;
grant execute on function public.club_purge_bin(text,text,uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.club_dashboard_totals(p_season text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_item record;v_eligible integer;v_played integer;v_auto numeric;v_admin boolean;v_player uuid;v_summary public.club_season_summary%rowtype;v_w integer;v_d integer;v_l integer;v_g bigint;v_c bigint;v_rates jsonb;v_streak jsonb;
begin
if auth.uid() is null then raise exception 'Oturum gerekli';end if;
v_admin:=public.is_admin();
if not v_admin then
 if not public.player_access_allowed() then raise exception 'Erişim kapalı';end if;
 select player_id into v_player from public.profiles where id=auth.uid();
 if v_player is null then raise exception 'Oyuncu hesabı gerekli';end if;
end if;
select * into v_summary from public.club_season_summary where season=p_season;
select coalesce(sum((our_score>opponent_score)::int),0),coalesce(sum((our_score=opponent_score)::int),0),coalesce(sum((our_score<opponent_score)::int),0) into v_w,v_d,v_l from public.club_match_entries where season=p_season and cancelled_at is null and count_team_match;
v_w:=greatest(0,v_w+coalesce(v_summary.historical_wins,0)+coalesce(v_summary.wins_adjustment,0));v_d:=greatest(0,v_d+coalesce(v_summary.historical_draws,0)+coalesce(v_summary.draws_adjustment,0));v_l:=greatest(0,v_l+coalesce(v_summary.historical_losses,0)+coalesce(v_summary.losses_adjustment,0));
select coalesce(sum(goals),0),coalesce(sum(goals_conceded),0) into v_g,v_c from public.player_season_stats where season=p_season;
select coalesce(jsonb_object_agg(s.player_id::text,jsonb_build_object('percent',coalesce(s.general_success_override,case when p.rated>0 and coalesce(v_summary.matches,0)>0 then round(0.7*p.grade_sum*10/p.rated+0.3*least(100,coalesce(s.matches,0)::numeric*100/v_summary.matches),1) else null end),'automatic_success',case when p.rated>0 and coalesce(v_summary.matches,0)>0 then round(0.7*p.grade_sum*10/p.rated+0.3*least(100,coalesce(s.matches,0)::numeric*100/v_summary.matches),1) else null end,'general_success_override',s.general_success_override,'performance_percent',case when p.rated>0 then round(p.grade_sum*10/p.rated,1) else null end,'rated_points',p.grade_sum,'rated_matches',p.rated,'pending_matches',p.pending,'legacy_matches',greatest(0,s.matches-p.rated-p.pending),'average_rating',case when p.rated>0 then round(p.grade_sum/p.rated,2) else null end,'last_match_rating',(select case when (entry->>'points')::numeric between 0 and 10 then (entry->>'points')::numeric else null end from public.club_match_entries game cross join lateral jsonb_array_elements(game.player_entries) entry where game.season=s.season and game.cancelled_at is null and entry->>'player_id'=s.player_id::text order by game.match_date desc,game.created_at desc,game.id desc limit 1),'manager_rating',s.manager_rating,'manager_percent',coalesce(s.general_success_override,case when p.rated>0 and coalesce(v_summary.matches,0)>0 then round(0.7*p.grade_sum*10/p.rated+0.3*least(100,coalesce(s.matches,0)::numeric*100/v_summary.matches),1) else null end))),'{}'::jsonb) into v_rates
from public.player_season_stats s left join lateral (
select count(*) filter(where (e->>'points') is not null)::int as rated,count(*) filter(where (e->>'points') is null)::int as pending,coalesce(sum((e->>'points')::numeric) filter(where (e->>'points') is not null),0) as grade_sum
from public.club_match_entries m cross join lateral jsonb_array_elements(m.player_entries) e where m.season=s.season and m.cancelled_at is null and e->>'player_id'=s.player_id::text
) p on true where s.season=p_season and (v_admin or s.player_id=v_player);
for v_item in select key,value from jsonb_each(v_rates) loop
  v_eligible:=public.club_eligible_team_matches(v_item.key::uuid,p_season);
  select matches into v_played from public.player_season_stats where player_id=v_item.key::uuid and season=p_season;
  v_auto:=case when v_eligible>0 and coalesce(v_played,0)<=v_eligible and coalesce((v_item.value->>'rated_matches')::int,0)>0
    then round(0.7*(v_item.value->>'rated_points')::numeric*10/(v_item.value->>'rated_matches')::numeric
      +0.3*least(100,coalesce(v_played,0)::numeric*100/v_eligible),1) else null end;
  v_rates:=jsonb_set(v_rates,array[v_item.key],v_item.value||jsonb_build_object(
   'eligible_matches',v_eligible,'missed_matches',case when v_eligible is not null and coalesce(v_played,0)<=v_eligible then greatest(0,v_eligible-coalesce(v_played,0)) else null end,
   'participation_percent',case when v_eligible>0 and coalesce(v_played,0)<=v_eligible then round(coalesce(v_played,0)::numeric*100/v_eligible,1) else null end,
   'participation_warning',case when v_eligible is null then 'Giriş tarihi veya geçmiş maç kayıtları eksik' when coalesce(v_played,0)>v_eligible then 'Maç sayısı giriş sonrası takım maçından fazla; kayıtları kontrol edin' else null end,
   'automatic_success',v_auto,'percent',coalesce((v_item.value->>'general_success_override')::numeric,v_auto),
   'manager_percent',coalesce((v_item.value->>'general_success_override')::numeric,v_auto)));
end loop;
for v_item in select id from public.players where archived_at is null and (v_admin or id=v_player)
 and not (v_rates ? id::text) loop
 v_eligible:=public.club_eligible_team_matches(v_item.id,p_season);
 v_rates:=v_rates||jsonb_build_object(v_item.id::text,jsonb_build_object(
 'eligible_matches',v_eligible,'missed_matches',v_eligible,'participation_percent',case when v_eligible>0 then 0 else null end,
 'participation_warning',case when v_eligible is null then 'Giriş tarihi veya geçmiş maç kayıtları eksik' else null end,
 'percent',null,'automatic_success',null,'manager_percent',null,'rated_matches',0,'rated_points',0));
end loop;
with ordered as (
 select match_date,match_time,our_score,opponent_score,row_number() over(order by match_date desc,coalesce(match_time,'00:00') desc,created_at desc,id desc) n
 from public.club_match_entries where season=p_season and cancelled_at is null
), aggregate_data as (
 select count(*)::integer total,coalesce(min(n) filter(where our_score<=opponent_score),count(*)+1) stop,coalesce(min(n) filter(where our_score>=opponent_score),count(*)+1) loss_stop from ordered
), calculation as (
 select (a.loss_stop-1)::integer loss_streak,(a.stop-1)::integer streak, (select min(match_date) from ordered where n<a.stop) started,
 a.total=coalesce(v_summary.matches,0) and not exists(select 1 from ordered where match_date is null or our_score is null or opponent_score is null) and not exists(select 1 from ordered group by match_date,match_time having count(*)>1) complete
 from aggregate_data a
)
select jsonb_build_object('loss_streak',case when complete then loss_streak else null end,'win_streak',case when complete then streak else null end,'win_streak_complete',complete,'win_streak_started',case when complete and streak>0 then started else null end) into v_streak from calculation;

return jsonb_build_object('matches',coalesce(v_summary.matches,0),'wins',v_w,'draws',v_d,'losses',v_l,'unknown_results',greatest(0,coalesce(v_summary.matches,0)-v_w-v_d-v_l),'results_complete',v_w+v_d+v_l=coalesce(v_summary.matches,0),'goals',v_g,'conceded',v_c,'success',case when coalesce(v_summary.matches,0)>0 and v_w+v_d+v_l=v_summary.matches then round(v_w::numeric*100/v_summary.matches,1) else null end,'players',v_rates)||v_streak;
end;$function$
;