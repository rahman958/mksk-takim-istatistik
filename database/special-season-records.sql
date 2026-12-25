create or replace function public.club_special_report_data(p_season text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or public.club_staff_allowed('analytics') is not true then
  raise exception 'Analiz yetkisi gerekli' using errcode='42501';
 end if;
 if p_season is null or p_season !~ '^[0-9]{4}-[0-9]{4}$' then
  raise exception 'Sezon geçersiz';
 end if;
 with candidates as (
  select v.metric,s.season,p.full_name as name,v.value,'sezon istatistiği'::text as source
  from public.player_season_stats s join public.players p on p.id=s.player_id
  cross join lateral (values ('goals',s.goals),('assists',s.assists),('matches',s.matches),('man_of_match',s.man_of_match)) v(metric,value)
  where s.season<p_season and s.season ~ '^[0-9]{4}-[0-9]{4}$' and v.value>0
  union all
  select v.metric,a.season,a.source_name,v.value,'sezon arşivi'::text
  from public.club_season_archive_players a
  cross join lateral (values ('goals'),('assists'),('matches'),('man_of_match')) k(metric)
  cross join lateral (select k.metric,case when (a.data->>k.metric) ~ '^[0-9]+$' then (a.data->>k.metric)::numeric else null end as value) v
  where a.season<p_season and a.season ~ '^[0-9]{4}-[0-9]{4}$' and v.value>0
  union all
  select case a.category_key when 'goals' then 'goals' when 'assists' then 'assists'
    when 'appearances_1' then 'matches' when 'mom' then 'man_of_match' end,
   a.season,coalesce(nullif(a.winner_name,''),p.full_name),a.metric_value,'sezon ödülü'
  from public.club_season_awards a left join public.players p on p.id=a.player_id
  where a.published and a.deleted_at is null and a.season<p_season
   and a.season ~ '^[0-9]{4}-[0-9]{4}$' and a.category_key in ('goals','assists','appearances_1','mom')
   and a.metric_value>0 and upper(a.category) not like '%GENEL%'
 ), ranked as (
  select *,dense_rank() over(partition by metric order by value desc) as rank from candidates where name is not null
 ), best as (
  select distinct metric,season,name,value from ranked where rank=1
 )
 select jsonb_build_object('records',coalesce((select jsonb_agg(jsonb_build_object('metric',metric,'season',season,'name',name,'value',value) order by metric,season desc,name) from best),'[]'::jsonb),
  'team_matches',coalesce((select matches from public.club_season_summary where season=p_season),0))
 into result;
 return result;
end $$;
revoke all on function public.club_special_report_data(text) from public,anon;
grant execute on function public.club_special_report_data(text) to authenticated;