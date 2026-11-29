CREATE OR REPLACE FUNCTION public.club_dashboard_totals(p_season text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_admin boolean;v_player uuid;v_summary public.club_season_summary%rowtype;v_w integer;v_d integer;v_l integer;v_g bigint;v_c bigint;v_rates jsonb;v_streak jsonb;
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
CREATE OR REPLACE FUNCTION public.club_season_overview(p_season text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 if auth.uid() is null or not (public.is_admin() or (public.player_access_allowed() and exists(select 1 from public.profiles where id=auth.uid() and player_id is not null))) then raise exception 'Oyuncu erişimi gerekli' using errcode='42501'; end if;
 if p_season is null or p_season !~ '^[0-9]{4}-[0-9]{4}$' then raise exception 'Sezon geçersiz'; end if;
 with records as (
 select e->>'player_id' as pid,m.match_date,m.created_at,m.id,coalesce((e->>'goals')::integer,0) as goals,coalesce((e->>'assists')::integer,0) as assists,coalesce((e->>'goals_conceded')::integer,0) as goals_conceded,coalesce((e->>'man_of_match')::integer,0) as man_of_match,
 case when (e->>'points')::numeric between 0 and 10 then (e->>'points')::numeric else null end as points
 from public.club_match_entries m cross join lateral jsonb_array_elements(m.player_entries) e
 where m.season=p_season and m.cancelled_at is null
 ), ranked as(select *,row_number() over(partition by pid order by match_date desc,created_at desc,id desc) rn from records),
 forms as(select pid,jsonb_agg(jsonb_build_object('date',match_date,'points',points) order by match_date,created_at,id) as form from ranked where rn<=5 group by pid),
 rows as (
 select p.id,p.full_name,p.jersey_number,p.position,
 coalesce(s.matches,0) matches,coalesce(s.goals,0) goals,coalesce(s.assists,0) assists,coalesce(s.goals_conceded,0) goals_conceded,
 coalesce(s.man_of_match,0) man_of_match,coalesce(s.discipline_referrals,0) discipline_referrals,coalesce(s.attendance_matches,0) attendance_matches,
 (select round(avg(points),2) from records where pid=p.id::text) as average_rating,(select points from ranked where pid=p.id::text and rn=1) as last_match_rating,(select jsonb_agg(jsonb_build_object('date',match_date,'points',points,'goals',goals,'assists',assists,'goals_conceded',goals_conceded,'man_of_match',man_of_match) order by match_date,created_at,id) from records where pid=p.id::text) as performance_history,s.manager_rating,coalesce(f.form,'[]'::jsonb) as form
 from public.players p left join public.player_season_stats s on s.player_id=p.id and s.season=p_season
 left join forms f on f.pid=p.id::text where p.archived_at is null
 )
 select jsonb_build_object('season',p_season,'team_matches',coalesce((select matches from public.club_season_summary where season=p_season),0),'rows',coalesce((select jsonb_agg(to_jsonb(r) order by r.full_name,r.id) from rows r),'[]'::jsonb)) into result;
 return result;
end $function$
;