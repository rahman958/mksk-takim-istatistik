create or replace function public.club_monthly_archive_roster()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if mksk_monthly_private.allowed() is not true then raise exception 'Yetki yok' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'full_name',full_name,'position',position,'jersey_number',jersey_number) order by full_name)
 from public.players where archived_at is null and team_left_on is null and not coalesce(access_disabled,false)),'[]'::jsonb);
end $$;
revoke all on function public.club_monthly_archive_roster() from public,anon;
grant execute on function public.club_monthly_archive_roster() to authenticated;