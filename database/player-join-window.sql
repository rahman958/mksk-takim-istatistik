create table if not exists public.club_player_join_windows(
 player_id uuid not null references public.players(id),season text not null,
 first_match_number integer not null check(first_match_number between 1 and 999),
 updated_at timestamptz not null default now(), primary key(player_id,season));
alter table public.club_player_join_windows enable row level security;
revoke all on public.club_player_join_windows from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.club_eligible_team_matches(p_player uuid, p_season text)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
 when p.team_left_on is null and exists(select 1 from public.club_player_join_windows w where w.player_id=p_player and w.season=p_season)
 then greatest(0,s.matches-(select first_match_number from public.club_player_join_windows where player_id=p_player and season=p_season)+1)
 when p.joined_at is null and p.join_year is null then null
 when p.joined_at>b.end_on or (p.joined_at is null and p.join_year>extract(year from b.end_on)) then 0
 when p.team_left_on is not null and p.team_left_on<b.start_on then 0
 when (p.joined_at<=b.start_on or (p.joined_at is null and p.join_year<extract(year from b.start_on)))
  and (p.team_left_on is null or p.team_left_on>=b.end_on) then s.matches
 when p.joined_at is null then null
 when f.total=s.matches then f.eligible
 else null end
from p cross join s cross join bounds b cross join fixtures f
$function$
;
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
for v_item in select id from public.players where archived_at is null and (v_admin or id=v_player)
 and not (v_rates ? id::text) loop
 v_eligible:=public.club_eligible_team_matches(v_item.id,p_season);
 v_rates:=v_rates||jsonb_build_object(v_item.id::text,jsonb_build_object(
 'eligible_matches',v_eligible,'missed_matches',v_eligible,'participation_percent',case when v_eligible>0 then 0 else null end,
 'participation_warning',case when v_eligible is null then 'Giriş tarihi veya geçmiş maç kayıtları eksik' else null end,
 'percent',null,'automatic_success',null,'manager_percent',null,'rated_matches',0,'rated_points',0));
end loop;
for v_item in select key,value from jsonb_each(v_rates) loop
 v_eligible:=public.club_eligible_team_matches(v_item.key::uuid,p_season);
 v_rates:=jsonb_set(v_rates,array[v_item.key],v_item.value||jsonb_build_object(
 'join_first_match',coalesce((select w.first_match_number from public.club_player_join_windows w join public.players p on p.id=w.player_id where w.player_id=v_item.key::uuid and w.season=p_season and p.team_left_on is null),
 case when v_eligible>0 and not exists(select 1 from public.players p where p.id=v_item.key::uuid and p.team_left_on is not null) then v_summary.matches-v_eligible+1 else null end),
 'join_window_source',case when exists(select 1 from public.club_player_join_windows w join public.players p on p.id=w.player_id where w.player_id=v_item.key::uuid and w.season=p_season and p.team_left_on is null) then 'manual' else 'date' end));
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

v_rates:=v_rates-coalesce((select array_agg(id::text) from public.players where archived_at is not null or team_left_on is not null),array[]::text[]);
return jsonb_build_object('matches',coalesce(v_summary.matches,0),'wins',v_w,'draws',v_d,'losses',v_l,'unknown_results',greatest(0,coalesce(v_summary.matches,0)-v_w-v_d-v_l),'results_complete',v_w+v_d+v_l=coalesce(v_summary.matches,0),'goals',v_g,'conceded',v_c,'success',case when coalesce(v_summary.matches,0)>0 and v_w+v_d+v_l=v_summary.matches then round(v_w::numeric*100/v_summary.matches,1) else null end,'players',v_rates)||v_streak;
end;$function$
;
create or replace function public.club_join_window(p_action text,p_player uuid,p_season text,p_first integer default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_first integer;v_total integer;v_eligible integer;v_left date;v_editor boolean;
begin
 if auth.uid() is null then raise exception 'Oturum gerekli' using errcode='42501';end if;
 v_editor:=coalesce(public.club_staff_allowed('roster'),false);
 if not v_editor and not exists(select 1 from public.profiles where id=auth.uid() and role='player' and player_id=p_player and public.player_access_allowed()) then
  raise exception 'Yetki yok' using errcode='42501';end if;
 if p_season !~ '^[0-9]{4}-[0-9]{4}$' then raise exception 'Sezon geçersiz';end if;
 select team_left_on into v_left from public.players where id=p_player;
 if not found then raise exception 'Oyuncu bulunamadı';end if;
 select matches into v_total from public.club_season_summary where season=p_season;
 if p_action='set' then
  if not v_editor then raise exception 'Yetki yok' using errcode='42501';end if;
  if p_first is null then delete from public.club_player_join_windows where player_id=p_player and season=p_season;
  else
   if v_left is not null then raise exception 'Ayrılmış oyuncuda giriş ve ayrılış tarihlerini kullanın';end if;
   if p_first not between 1 and 999 or v_total is null or p_first>v_total+1 then raise exception 'İlk maç 1 ile takımın sonraki maç numarası arasında olmalı';end if;
   insert into public.club_player_join_windows(player_id,season,first_match_number) values(p_player,p_season,p_first)
   on conflict(player_id,season) do update set first_match_number=excluded.first_match_number,updated_at=now();
  end if;
 elsif p_action<>'get' then raise exception 'Bilinmeyen işlem';end if;
 select first_match_number into v_first from public.club_player_join_windows where player_id=p_player and season=p_season;
 v_eligible:=public.club_eligible_team_matches(p_player,p_season);
 return jsonb_build_object('manual_first',v_first,'first_match',coalesce(v_first,case when v_eligible>0 and v_left is null then v_total-v_eligible+1 end),
 'eligible',v_eligible,'team_matches',v_total);
end $$;
revoke all on function public.club_join_window(text,uuid,text,integer) from public,anon;
grant execute on function public.club_join_window(text,uuid,text,integer) to authenticated;
