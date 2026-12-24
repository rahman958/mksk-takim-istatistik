CREATE OR REPLACE FUNCTION public.club_purge_bin(p_action text, p_kind text DEFAULT NULL::text, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t text; cond text; label_expr text; result jsonb:='[]'; part jsonb; fk record; used boolean; k text;
begin
 if auth.uid() is null or not coalesce(public.is_club_owner(),false) then raise exception 'Ana yönetici yetkisi gerekli' using errcode='42501'; end if;
 for k,t,cond,label_expr in
 select * from (values
 ('players','players','archived_at is not null','full_name'),
 ('matches','club_match_entries','cancelled_at is not null','opponent'),
 ('penalties','player_penalties','cancelled','reason'),
 ('match_history','player_match_history','cancelled','opponent'),
 ('reports','player_report_history','deleted_at is not null','author_name'),
 ('player_messages','player_messages','deleted_at is not null','created_at::text'),
 ('admin_messages','club_admin_messages','deleted_at is not null','created_at::text'),
 ('awards','club_season_awards','deleted_at is not null','category'),
 ('team_history','club_team_history','deleted_at is not null','season')
 ) as x(kind,tab,condition,label)
 loop
  if p_action='list' then
   execute format('select coalesce(jsonb_agg(jsonb_build_object(''kind'',%L,''id'',id,''label'',coalesce(%s::text,''Kayıt''))),''[]''::jsonb) from public.%I where %s',k,label_expr,t,cond) into part;
   result:=result||part;
  elsif p_action='delete' and k=p_kind then
   if p_id is null then raise exception 'Kayıt gerekli';end if;
   execute format('select exists(select 1 from public.%I where id=$1 and %s)',t,cond) into used using p_id;
   if not used then raise exception 'Silinmiş kayıt bulunamadı';end if;
   -- Retained discipline referrals affect season totals on deletion.
   if k='penalties' and exists(select 1 from public.player_penalties where id=p_id and referral_retained) then
    raise exception 'Sevk sayısına bağlı ceza silinemez; geçmiş toplam korunuyor.';
   end if;
   if exists(select 1 from public.club_player_notifications where source_id=p_id)
      or exists(select 1 from public.club_admin_notifications where source_key=p_id::text) then
    raise exception 'Bu kayda bağlı bildirim geçmişi var; kalıcı silme durduruldu.';
   end if;
   if k='players' and (
      exists(select 1 from public.club_match_entries where position(p_id::text in coalesce(match_roster,'[]'::jsonb)::text)>0)
      or exists(select 1 from public.match_lineups where position(p_id::text in coalesce(positions,'[]'::jsonb)::text)>0 or position(p_id::text in coalesce(bench,'[]'::jsonb)::text)>0 or position(p_id::text in coalesce(player_tasks,'{}'::jsonb)::text)>0)
      or exists(select 1 from public.club_lineup_publications where position(p_id::text in snapshot::text)>0)
      or exists(select 1 from public.club_live_match_notes where position(p_id::text in state::text)>0)
   ) then raise exception 'Oyuncunun kadro veya maç geçmişi var; kalıcı silme durduruldu.';end if;
   -- Never silently cascade into other records.
   for fk in select c.conrelid::regclass as child, a.attname as col
    from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
    where c.contype='f' and c.confrelid=format('public.%I',t)::regclass
      and cardinality(c.conkey)=1 and cardinality(c.confkey)=1
      and c.confkey[1]=(select attnum from pg_attribute where attrelid=c.confrelid and attname='id')
   loop
    execute format('select exists(select 1 from %s where %I=$1)',fk.child,fk.col) into used using p_id;
    if used then raise exception 'Bu kayda bağlı kayıtlar var (%). Önce bağlı kayıtları kontrol edin.',fk.child::text;end if;
   end loop;
   if k='players' and exists(select 1 from public.club_match_entries m cross join lateral jsonb_array_elements(coalesce(m.player_entries,'[]')) e where e->>'player_id'=p_id::text) then
    raise exception 'Oyuncunun maç kartlarında geçmişi var. Geçmişi korumak için kalıcı silme durduruldu.';
   end if;
   execute format('delete from public.%I where id=$1 and %s',t,cond) using p_id;
   return jsonb_build_object('ok',true);
  end if;
 end loop;
 if p_action='list' then return result;end if;
 raise exception 'Bilinmeyen işlem';
end $function$
;