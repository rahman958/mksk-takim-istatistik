create or replace function public.club_special_season_comparison(p_season text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare previous text; summary jsonb; roster jsonb;
begin
 if auth.uid() is null or public.club_staff_allowed('analytics') is not true then
  raise exception 'Analiz yetkisi gerekli' using errcode='42501';
 end if;
 if p_season is null or p_season !~ '^[0-9]{4}-[0-9]{4}$' then raise exception 'Sezon geçersiz'; end if;
 select max(s.season) into previous from (
  select season from public.club_season_archives union select season from public.club_season_summary
  union select season from public.player_season_stats
 ) s where s.season<p_season and s.season ~ '^[0-9]{4}-[0-9]{4}$';
 if previous is null then return jsonb_build_object('season',null,'summary',null,'players','[]'::jsonb); end if;
 select a.summary into summary from public.club_season_archives a where a.season=previous;
 if summary is null then
  select jsonb_build_object('matches',s.matches,'wins',s.historical_wins+s.wins_adjustment,
   'draws',s.historical_draws+s.draws_adjustment,'losses',s.historical_losses+s.losses_adjustment)
  into summary from public.club_season_summary s where s.season=previous;
 end if;
 if exists(select 1 from public.club_season_archive_players a where a.season=previous) then
  select coalesce(jsonb_agg(jsonb_build_object('id',a.player_id,'name',a.source_name,
   'matches',a.data->'matches','goals',a.data->'goals','assists',a.data->'assists') order by a.source_name),'[]'::jsonb)
  into roster from public.club_season_archive_players a where a.season=previous;
 else
  select coalesce(jsonb_agg(jsonb_build_object('id',s.player_id,'name',p.full_name,
   'matches',s.matches,'goals',s.goals,'assists',s.assists) order by p.full_name),'[]'::jsonb)
  into roster from public.player_season_stats s join public.players p on p.id=s.player_id where s.season=previous;
 end if;
 return jsonb_build_object('season',previous,'summary',summary,'players',roster);
end $$;
revoke all on function public.club_special_season_comparison(text) from public,anon;
grant execute on function public.club_special_season_comparison(text) to authenticated;