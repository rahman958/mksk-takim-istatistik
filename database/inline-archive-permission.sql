create or replace function public.club_monthly_archive_set_recipient(p_user_id uuid,p_enabled boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.is_admin() is not true or not exists(select 1 from public.club_access_owner o where o.user_id=auth.uid()) then raise exception 'Yetki yok' using errcode='42501'; end if;
 if p_user_id is null or p_enabled is null then raise exception 'Geçersiz seçim'; end if;
 if not exists(select 1 from public.profiles pr left join public.players p on p.id=pr.player_id where pr.id=p_user_id and pr.role='admin' and (pr.player_id is null or (p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false)))) then raise exception 'Aktif yönetici bulunamadı'; end if;
 if exists(select 1 from public.club_access_owner o where o.user_id=p_user_id) then raise exception 'Ana yöneticinin erişimi otomatik'; end if;
 if p_enabled then
   insert into mksk_monthly_private.recipients(user_id,added_by) values(p_user_id,auth.uid()) on conflict(user_id) do nothing;
 else
   delete from mksk_monthly_private.recipients where user_id=p_user_id;
 end if;
 return true;
end $$;
revoke all on function public.club_monthly_archive_set_recipient(uuid,boolean) from public,anon;
grant execute on function public.club_monthly_archive_set_recipient(uuid,boolean) to authenticated;