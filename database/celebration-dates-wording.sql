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
      'Doğum tarihi: '||to_char(p.birth_date,'DD.MM.YYYY')||E'\n\n'||
      'MKSK ailesi olarak doğum gününü kutlarız. Yeni yaşının sağlık, mutluluk, başarı ve unutulmaz galibiyetlerle dolu olmasını dileriz.'||E'\n\n'||
      'Sahada verdiğin emek, takımımıza kattığın değer ve aramızdaki dostluk için teşekkür ederiz.'||E'\n\n'||'MKSK Genel Başkanlığı';
   elsif k='anniversary' and p.joined_at is not null and extract(year from p.joined_at)<yr and
      (to_char(p.joined_at,'MM-DD')=md or (to_char(p.joined_at,'MM-DD')='02-29' and md='02-28' and extract(day from (make_date(yr,3,1)-1))=28)) then
    years:=yr-extract(year from p.joined_at)::integer;
    msg_title:='MKSK’DE '||years||'. YILIN!';
    msg_body:='Sevgili '||p.full_name||','||E'\n\n'||
      'Takıma giriş tarihi: '||to_char(p.joined_at,'DD.MM.YYYY')||E'\n\n'||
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


-- Refresh pending automatic cards only. Acknowledged cards remain as originally read.
update public.club_player_celebrations c set body=
 'Sevgili '||p.full_name||','||E'\n\n'||'Doğum tarihi: '||to_char(p.birth_date,'DD.MM.YYYY')||E'\n\n'||
 'MKSK ailesi olarak doğum gününü kutlarız. Yeni yaşının sağlık, mutluluk, başarı ve unutulmaz galibiyetlerle dolu olmasını dileriz.'||E'\n\n'||
 'Sahada verdiğin emek, takımımıza kattığın değer ve aramızdaki dostluk için teşekkür ederiz.'||E'\n\n'||'MKSK Genel Başkanlığı'
 from public.players p where c.player_id=p.id and c.kind='birthday' and c.acknowledged_at is null and p.birth_date is not null;
update public.club_player_celebrations c set body=
 'Sevgili '||p.full_name||','||E'\n\n'||'Takıma giriş tarihi: '||to_char(p.joined_at,'DD.MM.YYYY')||E'\n\n'||
 'Mecidiye Karahisar Spor Kulübü ailesinde '||(c.celebration_year-extract(year from p.joined_at)::integer)||'. yılını kutluyoruz. Kulübümüze kattığın değer, sahada verdiğin emek ve takım arkadaşlığın için teşekkür ederiz.'||E'\n\n'||
 'Birlikte nice başarılı sezonlara ve galibiyetlere!'||E'\n\n'||'MKSK Genel Başkanlığı'
 from public.players p where c.player_id=p.id and c.kind='anniversary' and c.acknowledged_at is null and p.joined_at is not null;
update public.club_player_notifications n set detail=c.body from public.club_player_celebrations c
 where n.source_id=c.id and n.kind='celebration' and c.acknowledged_at is null and c.kind in ('birthday','anniversary');
