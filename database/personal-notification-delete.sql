create or replace function public.club_delete_notifications(p_scope text, p_id uuid default null, p_all boolean default false)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer:=0; m integer:=0; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Oturum gerekli'; end if;
 if not coalesce(p_all,false) and p_id is null then raise exception 'Bildirim seçilmedi'; end if;
 if p_scope not in ('admin','player','both') or p_scope is null then raise exception 'Geçersiz kutu'; end if;
 if p_scope in ('admin','both') then
   if not public.is_admin() then raise exception 'Yetki yok'; end if;
   delete from public.club_admin_notifications where recipient=uid and (p_all or id=p_id);
   get diagnostics n = row_count;
 end if;
 if p_scope in ('player','both') then
   if not public.player_access_allowed() then
     if p_scope='player' then raise exception 'Yetki yok'; end if;
   else
     delete from public.club_player_notifications where player_id in
       (select player_id from public.profiles where id=uid and player_id is not null)
       and (p_all or id=p_id);
     get diagnostics m = row_count;
   end if;
 end if;
 return n+m;
end $$;
revoke all on function public.club_delete_notifications(text,uuid,boolean) from public, anon;
grant execute on function public.club_delete_notifications(text,uuid,boolean) to authenticated;