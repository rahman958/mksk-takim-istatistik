create or replace function public.club_notify_celebration_admin(p_key text,p_title text,p_detail text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key,event_tx)
 select a.uid,'celebration_admin',p_title,p_detail,'club_player_celebrations',p_key,txid_current()
 from (
  select pr.id as uid from public.profiles pr left join public.players p on p.id=pr.player_id
   where pr.role='admin' and (pr.player_id is null or (p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false)))
  union select user_id from public.club_access_owner
 ) a
 where not exists(select 1 from public.club_admin_notifications n where n.recipient=a.uid and n.source_table='club_player_celebrations' and n.source_key=p_key);
end $$;
revoke all on function public.club_notify_celebration_admin(text,text,text) from public,anon,authenticated;

create or replace function public.club_celebration_admin_event()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare person_name text;
begin
 if new.kind in ('birthday','anniversary') then
  select full_name into person_name from public.players where id=new.player_id;
  perform public.club_notify_celebration_admin(new.kind||':'||new.id::text,
   case when new.kind='birthday' then 'Doğum günü kutlaması' else 'Kulüp yıl dönümü' end,
   coalesce(person_name,'Oyuncu')||' · '||new.title||' kutlaması oyuncunun ekranına iletildi.');
 end if;
 return new;
end $$;
revoke all on function public.club_celebration_admin_event() from public,anon,authenticated;
drop trigger if exists club_celebration_admin_event on public.club_player_celebrations;
create trigger club_celebration_admin_event after insert on public.club_player_celebrations for each row execute function public.club_celebration_admin_event();

create or replace function public.club_send_celebration(p_players uuid[],p_title text,p_body text,p_request uuid)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare p record; cid uuid; n integer:=0; requested integer;
 y integer:=extract(year from (now() at time zone 'Europe/Istanbul'))::integer;
 t text; b text;
begin
 if auth.uid() is null or not (public.is_club_owner() or public.club_staff_allowed('messages')) then raise exception 'Mesaj yetkisi gerekli' using errcode='42501'; end if;
 if p_request is null or coalesce(cardinality(p_players),0)=0 or cardinality(p_players)>500 then raise exception 'Alıcı seçimi geçersiz'; end if;
 if length(btrim(coalesce(p_title,''))) not between 1 and 120 or length(btrim(coalesce(p_body,''))) not between 1 and 4000 then raise exception 'Başlık veya yazı uzunluğu geçersiz'; end if;
 select count(distinct x) into requested from unnest(p_players) x;
 if requested<>cardinality(p_players) then raise exception 'Tekrarlanan alıcı var'; end if;
 if requested<>(select count(*) from public.players p where p.id=any(p_players) and p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false)
  and exists(select 1 from public.profiles pr where pr.player_id=p.id and pr.role in ('player','admin'))) then raise exception 'Bazı alıcılar artık aktif değil; listeyi yenileyin'; end if;
 for p in select id,full_name from public.players where id=any(p_players) loop
  t:=replace(replace(btrim(p_title),'{ad}',p.full_name),'{kulup}','Mecidiye Karahisar Spor Kulübü');
  b:=replace(replace(btrim(p_body),'{ad}',p.full_name),'{kulup}','Mecidiye Karahisar Spor Kulübü');
  cid:=null;
  insert into public.club_player_celebrations(player_id,kind,celebration_year,title,body,batch_id)
   values(p.id,'custom',y,t,b,p_request) on conflict do nothing returning id into cid;
  if cid is not null then
   insert into public.club_player_notifications(player_id,kind,title,detail,source_id) values(p.id,'celebration',t,b,cid);
   n:=n+1;
  end if;
 end loop;
 if n>0 then perform public.club_notify_celebration_admin('custom:'||p_request::text,'Özel kutlama gönderildi',btrim(p_title)||' · '||n||' kişiye iletildi.'); end if;
 return n;
end $$;

-- Include automatic cards created today before administrator notifications were enabled.
do $$
declare c record;
begin
 for c in select q.id,q.kind,q.title,p.full_name from public.club_player_celebrations q join public.players p on p.id=q.player_id
  where q.kind in ('birthday','anniversary') and (q.created_at at time zone 'Europe/Istanbul')::date=(now() at time zone 'Europe/Istanbul')::date
 loop
  perform public.club_notify_celebration_admin(c.kind||':'||c.id::text,
   case when c.kind='birthday' then 'Doğum günü kutlaması' else 'Kulüp yıl dönümü' end,
   c.full_name||' · '||c.title||' kutlaması oyuncunun ekranına iletildi.');
 end loop;
end $$;
