create or replace function public.club_transfer_join_preview(p_date date,p_season text)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare total integer; recorded integer; before_count integer; eligible integer; undated integer; season_end date;
begin
 if auth.uid() is null or not public.club_staff_allowed('roster') then raise exception 'Yetki yok' using errcode='42501';end if;
 if p_date is null or p_season !~ '^[0-9]{4}-[0-9]{4}$' then return jsonb_build_object('ready',false);end if;
 season_end:=make_date(substring(p_season,6,4)::integer,6,30);
 select matches into total from public.club_season_summary where season=p_season;
 select count(*)::integer,count(*) filter(where match_date<p_date)::integer,count(*) filter(where match_date>=p_date)::integer,count(*) filter(where match_date is null)::integer
 into recorded,before_count,eligible,undated from public.club_match_entries where season=p_season and cancelled_at is null;
 if total is null or recorded<>total or undated>0 then return jsonb_build_object('ready',false,'team_matches',total,'recorded',recorded);end if;
 return jsonb_build_object('ready',true,'team_matches',total,'first_match',case when p_date>season_end then null else before_count+1 end,'eligible',case when p_date>season_end then 0 else eligible end);
end $$;
revoke all on function public.club_transfer_join_preview(date,text) from public,anon;
grant execute on function public.club_transfer_join_preview(date,text) to authenticated;