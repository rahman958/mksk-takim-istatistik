create or replace function public.club_live_match_lineups(p_season text)
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
begin
 if auth.uid() is null or not coalesce(public.club_staff_allowed('live_match'),false) then raise exception 'Canlı maç takibi yetkisi gerekiyor' using errcode='42501';end if;
 if length(coalesce(p_season,'')) not between 1 and 30 then raise exception 'Sezon seç';end if;
 return (select coalesce(jsonb_agg(to_jsonb(q) order by q.match_date>=timezone('Europe/Istanbul',now())::date desc nulls last,case when q.match_date>=timezone('Europe/Istanbul',now())::date then q.match_date end asc,q.match_date desc,q.updated_at desc),'[]'::jsonb)
 from (select id,season,title,match_date,match_time,venue,opponent,positions,bench,updated_at from public.match_lineups where season=p_season order by updated_at desc limit 200)q);
end $fn$;
revoke all on function public.club_live_match_lineups(text) from public,anon;
grant execute on function public.club_live_match_lineups(text) to authenticated;