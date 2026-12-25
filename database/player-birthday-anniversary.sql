create table if not exists public.club_player_celebrations(
 id uuid primary key default gen_random_uuid(),
 player_id uuid not null references public.players(id) on delete cascade,
 kind text not null check(kind in ('birthday','anniversary')),
 celebration_year integer not null,
 title text not null, body text not null,
 created_at timestamptz not null default now(), acknowledged_at timestamptz,
 unique(player_id,kind,celebration_year)
);
alter table public.club_player_celebrations enable row level security;
revoke all on public.club_player_celebrations from public,anon,authenticated;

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
     values(p.id,k,yr,msg_title,msg_body) on conflict(player_id,kind,celebration_year) do nothing returning id into cid;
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
revoke all on function public.club_generate_celebrations(uuid) from public,anon,authenticated;

create or replace function public.club_celebrations(p_action text,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare pid uuid; result jsonb;
begin
 if auth.uid() is null then raise exception 'Oturum gerekli' using errcode='42501'; end if;
 select p.id into pid from public.profiles pr join public.players p on p.id=pr.player_id
  where pr.id=auth.uid() and pr.role in ('player','admin') and p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false);
 if pid is null then return '[]'::jsonb; end if;
 if p_action='ack' then
  update public.club_player_celebrations set acknowledged_at=coalesce(acknowledged_at,now()) where id=p_id and player_id=pid;
  if not found then raise exception 'Kutlama bulunamadı' using errcode='42501'; end if;
  update public.club_player_notifications set read_at=coalesce(read_at,now()) where player_id=pid and kind='celebration' and source_id=p_id;
  return '{"ok":true}'::jsonb;
 elsif p_action in ('pending','history') then
  if p_action='pending' then perform public.club_generate_celebrations(pid); end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb) into result from
   (select id,kind,celebration_year,title,body,created_at,acknowledged_at from public.club_player_celebrations
    where player_id=pid and (p_action='history' or acknowledged_at is null) order by created_at desc limit 30) q;
  return result;
 end if;
 raise exception 'Geçersiz işlem';
end $$;
revoke all on function public.club_celebrations(text,uuid) from public,anon;
grant execute on function public.club_celebrations(text,uuid) to authenticated;
select cron.schedule('mksk-player-celebrations','*/15 * * * *','select public.club_generate_celebrations(null);');
