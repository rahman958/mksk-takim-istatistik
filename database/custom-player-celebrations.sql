alter table public.club_player_celebrations add column if not exists batch_id uuid;
alter table public.club_player_celebrations drop constraint if exists club_player_celebrations_kind_check;
alter table public.club_player_celebrations drop constraint if exists club_player_celebrations_player_id_kind_celebration_year_key;
alter table public.club_player_celebrations add constraint club_player_celebrations_kind_check check(kind in ('birthday','anniversary','custom'));
create unique index if not exists club_celebrations_annual_uidx on public.club_player_celebrations(player_id,kind,celebration_year) where kind in ('birthday','anniversary');
create unique index if not exists club_celebrations_batch_uidx on public.club_player_celebrations(player_id,batch_id) where batch_id is not null;
create or replace function public.club_generate_celebrations(p_player uuid default null)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare
 today date:=(now() at time zone 'Europe/Istanbul')::date;
 yr integer:=extract(year from today)::integer;
 md text:=to_char(today,'MM-DD');
 p record; k text; msg_title text; msg_body text; cid uuid; years integer; total integer:=0;
begin
 for p in select id,full_name,birth_date,joined_at from public.players
  where archived_at is null and team_left_on is null and not coalesce(access_disabled,false)
   and (p_player is null or id=p_player)
   and exists(select 1 from public.profiles pr where pr.player_id=players.id and pr.role in ('player','admin'))
 loop
  foreach k in array array['birthday','anniversary'] loop
   msg_title:=null; msg_body:=null;
   if k='birthday' and p.birth_date is not null and extract(year from p.birth_date)<yr and
      (to_char(p.birth_date,'MM-DD')=md or (to_char(p.birth_date,'MM-DD')='02-29' and md='02-28' and extract(day from (make_date(yr,3,1)-1))=28)) then
    msg_title:='İYİ Kİ DOĞDUN!';
    msg_body:='Sevgili '||p.full_name||','||E'\n\n'||
      'MKSK ailesi olarak doğum gününü kutlarız. Yeni yaşının sağlık, mutluluk, başarı ve unutulmaz galibiyetlerle dolu olmasını dileriz.'||E'\n\n'||
      'Sahada verdiğin emek, takımımıza kattığın değer ve aramızdaki dostluk için teşekkür ederiz.'||E'\n\n'||
      'Nice mutlu, başarılı ve şampiyonluklarla dolu yaşlara!'||E'\n\n'||'MKSK Genel Başkanlığı';
   elsif k='anniversary' and p.joined_at is not null and extract(year from p.joined_at)<yr and
      (to_char(p.joined_at,'MM-DD')=md or (to_char(p.joined_at,'MM-DD')='02-29' and md='02-28' and extract(day from (make_date(yr,3,1)-1))=28)) then
    years:=yr-extract(year from p.joined_at)::integer;
    msg_title:='MKSK’DE '||years||'. YILIN!';
    msg_body:='Sevgili '||p.full_name||','||E'\n\n'||
      'Mecidiye Karahisar Spor Kulübü ailesinde '||years||'. yılını kutluyoruz. Kulübümüze kattığın değer, sahada verdiğin emek ve takım arkadaşlığın için teşekkür ederiz.'||E'\n\n'||
      'Birlikte nice başarılı sezonlara ve galibiyetlere!'||E'\n\n'||'MKSK Genel Başkanlığı';
   end if;
   if msg_title is not null then
    cid:=null;
    insert into public.club_player_celebrations(player_id,kind,celebration_year,title,body)
     values(p.id,k,yr,msg_title,msg_body) on conflict do nothing returning id into cid;
    if cid is not null then
     insert into public.club_player_notifications(player_id,kind,title,detail,source_id)
      values(p.id,'celebration',msg_title,msg_body,cid);
     total:=total+1;
    end if;
   end if;
  end loop;
 end loop;
 return total;
end $$;

create or replace function public.club_celebration_recipients()
returns table(id uuid,full_name text) language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not (public.is_club_owner() or public.club_staff_allowed('messages')) then raise exception 'Mesaj yetkisi gerekli' using errcode='42501'; end if;
 return query select p.id,p.full_name from public.players p where p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false)
 and exists(select 1 from public.profiles pr where pr.player_id=p.id and pr.role in ('player','admin')) order by p.full_name;
end $$;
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
 return n;
end $$;
revoke all on function public.club_celebration_recipients() from public,anon;
revoke all on function public.club_send_celebration(uuid[],text,text,uuid) from public,anon;
grant execute on function public.club_celebration_recipients() to authenticated;
grant execute on function public.club_send_celebration(uuid[],text,text,uuid) to authenticated;
