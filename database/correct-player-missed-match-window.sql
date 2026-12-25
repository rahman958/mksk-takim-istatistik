CREATE OR REPLACE FUNCTION public.club_dashboard_totals(p_season text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_card_total integer;v_card_played integer;v_card_in_window integer;v_played_eligible integer;v_outside integer;v_joined date;v_left date;v_manual boolean;v_item record;v_eligible integer;v_played integer;v_auto numeric;v_admin boolean;v_player uuid;v_summary public.club_season_summary%rowtype;v_w integer;v_d integer;v_l integer;v_g bigint;v_c bigint;v_rates jsonb;v_streak jsonb;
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
  v_played_eligible:=coalesce(v_played,0);v_outside:=0;
  select joined_at,team_left_on into v_joined,v_left from public.players where id=v_item.key::uuid;
  select exists(select 1 from public.club_player_join_windows where player_id=v_item.key::uuid and season=p_season) into v_manual;
  select count(*)::int,
    count(*) filter(where exists(select 1 from jsonb_array_elements(m.player_entries) e where e->>'player_id'=v_item.key and (e->>'played') is distinct from 'false'))::int,
    count(*) filter(where (v_joined is null or m.match_date>=v_joined) and (v_left is null or m.match_date<=v_left)
      and exists(select 1 from jsonb_array_elements(m.player_entries) e where e->>'player_id'=v_item.key and (e->>'played') is distinct from 'false'))::int
  into v_card_total,v_card_played,v_card_in_window
  from public.club_match_entries m where m.season=p_season and m.cancelled_at is null;
  if not v_manual and v_joined is not null and v_card_total=coalesce(v_summary.matches,-1) and v_card_played=coalesce(v_played,0) then
    v_played_eligible:=v_card_in_window;v_outside:=v_card_played-v_card_in_window;
  end if;
  v_auto:=case when v_eligible>0 and v_played_eligible<=v_eligible and coalesce((v_item.value->>'rated_matches')::int,0)>0
    then round(0.7*(v_item.value->>'rated_points')::numeric*10/(v_item.value->>'rated_matches')::numeric
      +0.3*least(100,v_played_eligible::numeric*100/v_eligible),1) else null end;
  v_rates:=jsonb_set(v_rates,array[v_item.key],v_item.value||jsonb_build_object(
   'eligible_matches',v_eligible,'missed_matches',case when v_eligible is not null and v_played_eligible<=v_eligible then greatest(0,v_eligible-v_played_eligible) else null end,
   'participation_percent',case when v_eligible>0 and v_played_eligible<=v_eligible then round(v_played_eligible::numeric*100/v_eligible,1) else null end,
   'outside_membership_matches',v_outside,
   'participation_warning',case when v_outside>0 then 'Takıma giriş/çıkış tarihi dışında maç kaydı var; tarihleri kontrol edin.' when v_eligible is null then 'Giriş tarihi veya geçmiş maç kayıtları eksik' when v_played_eligible>v_eligible then 'Maç sayısı giriş sonrası takım maçından fazla; kayıtları kontrol edin' else null end,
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