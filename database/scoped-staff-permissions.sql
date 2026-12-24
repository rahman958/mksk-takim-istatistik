CREATE OR REPLACE FUNCTION public.club_join_window(p_action text, p_player uuid, p_season text, p_first integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_first integer;v_total integer;v_eligible integer;v_left date;v_editor boolean;
begin
 if auth.uid() is null then raise exception 'Oturum gerekli' using errcode='42501';end if;
 v_editor:=coalesce(public.club_staff_allowed('roster'),false);
 if not v_editor and not exists(select 1 from public.profiles where id=auth.uid() and role='player' and player_id=p_player and public.player_access_allowed()) then
  raise exception 'Yetki yok' using errcode='42501';end if;
 if p_season !~ '^[0-9]{4}-[0-9]{4}$' then raise exception 'Sezon geçersiz';end if;
 select team_left_on into v_left from public.players where id=p_player;
 if not found then raise exception 'Oyuncu bulunamadı';end if;
 select matches into v_total from public.club_season_summary where season=p_season;
 if p_action='set' then
  if not v_editor or not coalesce(public.club_staff_allowed('join_window'),false) then raise exception 'Yetki yok' using errcode='42501';end if;
  if p_first is null then delete from public.club_player_join_windows where player_id=p_player and season=p_season;
  else
   if v_left is not null then raise exception 'Ayrılmış oyuncuda giriş ve ayrılış tarihlerini kullanın';end if;
   if p_first not between 1 and 999 or v_total is null or p_first>v_total+1 then raise exception 'İlk maç 1 ile takımın sonraki maç numarası arasında olmalı';end if;
   insert into public.club_player_join_windows(player_id,season,first_match_number) values(p_player,p_season,p_first)
   on conflict(player_id,season) do update set first_match_number=excluded.first_match_number,updated_at=now();
  end if;
 elsif p_action<>'get' then raise exception 'Bilinmeyen işlem';end if;
 select first_match_number into v_first from public.club_player_join_windows where player_id=p_player and season=p_season;
 v_eligible:=public.club_eligible_team_matches(p_player,p_season);
 return jsonb_build_object('manual_first',v_first,'first_match',coalesce(v_first,case when v_eligible>0 and v_left is null then v_total-v_eligible+1 end),
 'eligible',v_eligible,'team_matches',v_total);
end $function$
;
CREATE OR REPLACE FUNCTION public.club_purge_bin(p_action text, p_kind text DEFAULT NULL::text, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t text; cond text; label_expr text; result jsonb:='[]'; part jsonb; fk record; used boolean; k text;
begin
 if auth.uid() is null or not coalesce(public.club_staff_allowed('purge_records'),false) then raise exception 'Kalıcı silme yetkisi gerekli' using errcode='42501'; end if;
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
CREATE OR REPLACE FUNCTION public.club_purge_selected(p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare item jsonb; n integer:=0; seen text[]:=array[]::text[]; k text; ident uuid; token text; failed jsonb:='[]'::jsonb;
begin
 if auth.uid() is null or not coalesce(public.club_staff_allowed('purge_records'),false) then raise exception 'Kalıcı silme yetkisi gerekli' using errcode='42501';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 5000 then
  raise exception '1–5000 kayıt seçin';end if;
 for item in select value from jsonb_array_elements(p_items) loop
  k:=item->>'kind';ident:=(item->>'id')::uuid;
  if k is null or ident is null then raise exception 'Geçersiz kayıt';end if;
  token:=k||':'||ident::text;
  if token=any(seen) then continue;end if;
  seen:=array_append(seen,token);
  begin
   perform public.club_purge_bin('delete',k,ident);
   n:=n+1;
  exception when others then
   failed:=failed||jsonb_build_array(jsonb_build_object('kind',k,'id',ident,'reason',SQLERRM));
  end;
 end loop;
 return jsonb_build_object('ok',true,'deleted',n,'failed',failed);
end $function$
;
CREATE OR REPLACE FUNCTION public.club_staff_areas()
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
select array['roster','statistics','training','matches','lineup','penalties','reports','messages','notifications','history','archives','settings','backup','leaves','contacts','visits','preview','links','free_jerseys','analytics','live_match','tactics','visual_center','visual_match','visual_player','visual_monthly','visual_leaders','visual_roster','visual_transfer','visual_export','rule_team_edit','rule_admin_view','rule_admin_edit','defense_send','defense_read','join_window','report_selection','purge_records']::text[]
$function$
;