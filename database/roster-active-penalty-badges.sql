CREATE OR REPLACE FUNCTION mksk_notification_private.roster_penalty_service(p_season text DEFAULT NULL::text, p_player uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  person uuid; m record; p record; chosen uuid;
  counts jsonb := '{}'::jsonb; result jsonb := '[]'::jsonb;
begin
  for p in select id, cardinality(coalesce(served_matches,'{}'::text[])) as n
    from public.player_penalties
    where not coalesce(cancelled,false) and (p_season is null or season=p_season)
      and (p_player is null or player_id=p_player)
  loop
    counts := counts || jsonb_build_object(p.id::text,p.n);
  end loop;
  for m in select id,season,match_date,opponent,created_at,player_entries
    from public.club_match_entries
    where cancelled_at is null and count_team_match and (p_season is null or season=p_season)
    order by match_date, coalesce(match_time,''),created_at,id
  loop
    for person in select distinct player_id from public.player_penalties
      where season=m.season and not coalesce(cancelled,false)
        and (p_player is null or player_id=p_player)
        and given_on < m.match_date and auto_serve_from <= m.created_at
    loop
      -- Playing cannot count as serving a suspension.
      if exists(select 1 from jsonb_array_elements(m.player_entries) e
        where e->>'player_id'=person::text) then continue; end if;
      -- A manually recorded fixture must never be counted twice.
      if exists(select 1 from public.player_penalties x
        cross join lateral unnest(coalesce(x.served_matches,'{}'::text[])) t(label)
        where x.player_id=person and x.season=m.season and not coalesce(x.cancelled,false)
          and (strpos(t.label,to_char(m.match_date,'YYYY-MM-DD'))>0
            or strpos(t.label,to_char(m.match_date,'DD.MM.YYYY'))>0)
      ) then continue; end if;
      chosen := null;
      select x.id into chosen from public.player_penalties x
      where x.player_id=person and x.season=m.season and not coalesce(x.cancelled,false)
        and x.given_on < m.match_date and x.auto_serve_from <= m.created_at
        and coalesce((counts->>x.id::text)::integer,0)<x.total_matches
      order by x.given_on,x.created_at,x.id limit 1;
      if chosen is null then continue; end if;
      counts := jsonb_set(counts,array[chosen::text],to_jsonb(coalesce((counts->>chosen::text)::integer,0)+1),true);
      result := result || jsonb_build_array(jsonb_build_object(
        'penalty_id',chosen,'match_id',m.id,'date',m.match_date,'opponent',m.opponent
      ));
    end loop;
  end loop;
  return result;
end $function$
;
revoke all on function mksk_notification_private.roster_penalty_service(text,uuid) from public, anon, authenticated;
create or replace function public.club_roster_active_penalties(p_season text)
returns table(player_id uuid, remaining integer)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not ((public.is_admin() and public.club_staff_allowed('roster')) or public.player_access_allowed()) then
  raise exception 'Takım listesine erişim iznin yok' using errcode='42501';
 end if;
 return query
 with served as (
   select x.penalty_id,count(*)::integer as n
   from jsonb_to_recordset(mksk_notification_private.roster_penalty_service(p_season,null)) as x(penalty_id uuid)
   group by x.penalty_id
 ), remaining_rows as (
   select p.player_id, greatest(0,coalesce(p.total_matches,0)-cardinality(coalesce(p.served_matches,'{}'::text[]))-coalesce(s.n,0)) as n
   from public.player_penalties p left join served s on s.penalty_id=p.id
   join public.players pl on pl.id=p.player_id and pl.archived_at is null
   where not coalesce(p.cancelled,false) and p.season=p_season
 )
 select r.player_id,sum(r.n)::integer from remaining_rows r where r.n>0 group by r.player_id;
end $$;
revoke all on function public.club_roster_active_penalties(text) from public,anon;
grant execute on function public.club_roster_active_penalties(text) to authenticated;