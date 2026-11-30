begin;
create schema if not exists club_letters_private;
revoke all on schema club_letters_private from public,anon,authenticated;
create table if not exists club_letters_private.letters(
 id uuid primary key,creator uuid not null references auth.users(id),recipient_player uuid references public.players(id),recipient_user uuid references auth.users(id),recipient_name text not null,
 kind text not null,title text not null,body text not null,issued_on date not null,start_on date,version integer not null default 1,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),sent_at timestamptz,acknowledged_at timestamptz,
 check(num_nonnulls(recipient_player,recipient_user)=1),check(length(body) between 1 and 16000),check(length(title) between 1 and 200));
alter table club_letters_private.letters enable row level security;
create index if not exists letters_creator_date on club_letters_private.letters(creator,created_at desc);
create index if not exists letters_player_date on club_letters_private.letters(recipient_player,sent_at desc);
create index if not exists letters_user_date on club_letters_private.letters(recipient_user,sent_at desc);
create table if not exists club_letters_private.audit(id bigint generated always as identity primary key,letter_id uuid,actor uuid not null,action text not null,created_at timestamptz not null default now(),snapshot jsonb);
alter table club_letters_private.audit enable row level security;
revoke all on all tables in schema club_letters_private from public,anon,authenticated;
create or replace function club_letters_private.run(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid();manage boolean;own boolean;pid uuid;r club_letters_private.letters%rowtype;oldrow jsonb;rid uuid;target uuid;target_kind text;target_name text;rows jsonb;off integer;active boolean;
begin
 if u is null then raise exception 'Oturum gerekli' using errcode='42501';end if;
 own:=public.is_club_owner();manage:=public.club_staff_allowed('messages');select player_id into pid from public.profiles where id=u;
 active:=own or (public.is_admin() and exists(select 1 from public.club_staff_permissions where user_id=u and enabled)) or public.player_access_allowed();
 if not active then raise exception 'Erişim kapalı' using errcode='42501';end if;
 if p_action='context' then
  if manage then select coalesce(jsonb_agg(q order by q.name),'[]') into rows from (
   select 'player' as kind,id,full_name as name from public.players where archived_at is null and team_left_on is null and not access_disabled
   union all select 'user',p.id,'Yönetici hesabı' from public.profiles p where p.role='admin' and p.player_id is null and (p.id=u or exists(select 1 from public.club_staff_permissions s where s.user_id=p.id and s.enabled))
  )q;else rows:='[]';end if;
  return jsonb_build_object('can_manage',manage,'recipients',rows,'user_id',u);
 end if;
 if p_action='pending' then
  select jsonb_build_object('id',id) into rows from club_letters_private.letters l where l.sent_at is not null and l.acknowledged_at is null and (l.recipient_user=u or l.recipient_player=pid) order by l.sent_at,l.id limit 1;
  return coalesce(rows,'{}'::jsonb);
 end if;
 if p_action='list' then
  off:=greatest(0,least(100000,coalesce((p_data->>'offset')::int,0)));
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.id),'[]') into rows from (
   select id,creator,recipient_name,kind,title,issued_on,start_on,version,created_at,sent_at,acknowledged_at from club_letters_private.letters l
   where case when p_data->>'scope'='sent' then manage and (own or l.creator=u) else l.sent_at is not null and (l.recipient_user=u or l.recipient_player=pid) end
   order by l.created_at desc,l.id limit 50 offset off
  )q;return rows;
 end if;
 rid:=(p_data->>'id')::uuid;if rid is null then raise exception 'Belge kimliği gerekli';end if;
 if p_action='save' then
  if not manage then raise exception 'Mesajlar ve resmî yazı yetkin kapalı' using errcode='42501';end if;
  target:=(p_data->>'recipient_id')::uuid;target_kind:=p_data->>'recipient_kind';
  if target_kind='player' then select full_name into target_name from public.players where id=target and archived_at is null and team_left_on is null and not access_disabled;
  elsif target_kind='user' then select 'Yönetici hesabı' into target_name from public.profiles p where id=target and role='admin' and (id=u or exists(select 1 from public.club_staff_permissions where user_id=p.id and enabled));end if;
  if target_name is null then raise exception 'Aktif alıcı seç';end if;
  if coalesce(p_data->>'kind','') not in ('Göreve Başlama','Görev Değişikliği','Uyarı','Duyuru','Diğer') then raise exception 'Yazı türü geçersiz';end if;
  if length(trim(coalesce(p_data->>'body',''))) not between 1 and 16000 or length(trim(coalesce(p_data->>'title',''))) not between 1 and 200 or nullif(p_data->>'issued_on','') is null then raise exception 'Başlık, tarih ve yazı metnini tamamla';end if;
  select * into r from club_letters_private.letters where id=rid for update;
  if found then
   if not(own or r.creator=u) or r.sent_at is not null then raise exception 'Gönderilen belge değiştirilemez' using errcode='42501';end if;
   if r.version<>coalesce((p_data->>'version')::int,0) then raise exception 'Taslak başka yerde değişti. Yeniden aç.';end if;
   oldrow:=to_jsonb(r);
   update club_letters_private.letters set recipient_player=case when target_kind='player' then target end,recipient_user=case when target_kind='user' then target end,recipient_name=target_name,kind=p_data->>'kind',title=trim(p_data->>'title'),body=trim(p_data->>'body'),issued_on=(p_data->>'issued_on')::date,start_on=nullif(p_data->>'start_on','')::date,updated_at=now(),version=version+1 where id=rid returning * into r;
  else
   insert into club_letters_private.letters(id,creator,recipient_player,recipient_user,recipient_name,kind,title,body,issued_on,start_on)values(rid,u,case when target_kind='player' then target end,case when target_kind='user' then target end,target_name,p_data->>'kind',trim(p_data->>'title'),trim(p_data->>'body'),(p_data->>'issued_on')::date,nullif(p_data->>'start_on','')::date) returning * into r;
  end if;
  insert into club_letters_private.audit(letter_id,actor,action,snapshot)values(rid,u,'save',jsonb_build_object('before',oldrow,'after',to_jsonb(r)));return to_jsonb(r);
 end if;
 select * into r from club_letters_private.letters where id=rid for update;
 if not found then raise exception 'Belge bulunamadı';end if;
 if p_action='get' then
  if not((manage and (own or r.creator=u)) or (r.sent_at is not null and (coalesce(r.recipient_user=u,false) or coalesce(r.recipient_player=pid,false)))) then raise exception 'Bu belgeye erişemezsin' using errcode='42501';end if;return to_jsonb(r);
 elsif p_action='send' then
  if not manage or not(own or r.creator=u) then raise exception 'Tebliğ etme yetkin yok' using errcode='42501';end if;
  if r.sent_at is not null then return to_jsonb(r);end if;
  if r.version<>coalesce((p_data->>'version')::int,0) then raise exception 'Taslak değişti. Önizlemeyi yeniden aç.';end if;
  if r.body like '%[KARARI%' or r.body like '%[AD SOYAD]%' or r.body like '%[GÖREVE BAŞLAMA%' or (r.kind='Göreve Başlama' and r.start_on is null) then raise exception 'Örnek metindeki boşlukları ve göreve başlama tarihini tamamla';end if;
  if r.recipient_player is not null and not exists(select 1 from public.players where id=r.recipient_player and archived_at is null and team_left_on is null and not access_disabled) then raise exception 'Alıcı artık aktif değil';end if;
  if r.recipient_user is not null and not exists(select 1 from public.profiles p where p.id=r.recipient_user and p.role='admin' and coalesce((select enabled from public.club_staff_permissions where user_id=p.id),true)) then raise exception 'Alıcı artık aktif değil';end if;
  update club_letters_private.letters set sent_at=now(),updated_at=now(),version=version+1 where id=rid returning * into r;
  if r.recipient_player is not null then
   insert into public.club_player_notifications(player_id,kind,title,detail,source_id)values(r.recipient_player,'official_letter','YENİ TEBLİĞ · '||r.title,'Tebliğlerim bölümünden belgeyi açıp okuyabilirsin.',r.id);
   insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key) select p.id,'official_letter','YENİ TEBLİĞ · '||r.title,'Resmî Yazılar ve Tebliğler → Tebliğlerim bölümünü aç.','official_letters',r.id::text from public.profiles p join public.club_staff_permissions s on s.user_id=p.id where p.player_id=r.recipient_player and p.role='admin' and s.enabled;
  else insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key)values(r.recipient_user,'official_letter','YENİ TEBLİĞ · '||r.title,'Tebliğlerim bölümünden belgeyi aç.','official_letters',r.id::text);end if;
  insert into club_letters_private.audit(letter_id,actor,action,snapshot)values(rid,u,'send',to_jsonb(r));return to_jsonb(r);
 elsif p_action='read' then
  if r.sent_at is null or not(coalesce(r.recipient_user=u,false) or coalesce(r.recipient_player=pid,false)) then raise exception 'Yalnız alıcı okudum diyebilir' using errcode='42501';end if;
  if r.acknowledged_at is null then
   update club_letters_private.letters set acknowledged_at=now() where id=rid returning * into r;
   insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key)values(r.creator,'official_letter_read','TEBLİĞ OKUNDU',r.recipient_name||' · '||r.title,'official_letters',r.id::text);
   insert into club_letters_private.audit(letter_id,actor,action,snapshot)values(rid,u,'read',to_jsonb(r));
  end if;return to_jsonb(r);
 elsif p_action='delete' then
  if not manage or not(own or r.creator=u) or r.sent_at is not null then raise exception 'Yalnız taslak silinebilir' using errcode='42501';end if;
  insert into club_letters_private.audit(letter_id,actor,action,snapshot)values(rid,u,'delete',to_jsonb(r));delete from club_letters_private.letters where id=rid;return '{}'::jsonb;
 end if;raise exception 'Geçersiz işlem';
end $$;
revoke all on function club_letters_private.run(text,jsonb) from public,anon,authenticated;
grant usage on schema club_letters_private to authenticated;
grant execute on function club_letters_private.run(text,jsonb) to authenticated;
create or replace function public.club_official_letters(p_action text,p_data jsonb default '{}'::jsonb)returns jsonb language sql security invoker set search_path=public,pg_temp as $$select club_letters_private.run(p_action,p_data)$$;
revoke all on function public.club_official_letters(text,jsonb) from public,anon;
grant execute on function public.club_official_letters(text,jsonb) to authenticated;
commit;