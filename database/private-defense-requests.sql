-- Private defense requests and separately delegated permissions.
create or replace function public.club_staff_areas()
returns text[] language sql immutable set search_path=public,pg_temp as $$
select array['roster','statistics','training','matches','lineup','penalties','reports','messages','notifications','history','archives','settings','backup','leaves','contacts','visits','preview','links','free_jerseys','analytics','live_match','tactics','visual_center','visual_match','visual_player','visual_monthly','visual_leaders','visual_roster','visual_transfer','visual_export','rule_team_edit','rule_admin_view','rule_admin_edit','defense_send','defense_read']::text[]
$$;
create table if not exists public.club_defense_requests(
 id uuid primary key default gen_random_uuid(),
 penalty_id uuid not null unique references public.player_penalties(id),
 requested_by uuid references auth.users(id) on delete set null,
 request_text text not null check(char_length(request_text) between 1 and 4000),
 requested_at timestamptz not null default now(),
 due_at timestamptz not null default (now()+interval '24 hours'),
 defense_text text check(char_length(defense_text)<=8000),
 submitted_at timestamptz,
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null
);
alter table public.club_defense_requests enable row level security;
revoke all on public.club_defense_requests from public,anon,authenticated;

create or replace function public.club_defense_requests_api(
 p_action text, p_id uuid default null, p_penalty uuid default null,
 p_body text default null, p_due timestamptz default null
) returns jsonb language plpgsql security definer
set search_path=public,pg_temp as $$
declare
 u uuid:=auth.uid(); me uuid; r public.club_defense_requests; pen public.player_penalties;
 can_send boolean; can_read boolean; result jsonb;
begin
 if u is null then raise exception 'Oturum gerekli' using errcode='42501';end if;
 can_send:=public.club_staff_allowed('defense_send');
 can_read:=public.club_staff_allowed('defense_read');
 select player_id into me from public.profiles where id=u and role='player';
 if me is not null and not public.player_access_allowed() then me:=null;end if;
 if p_action='eligible' then
  if not coalesce(can_send,false) then raise exception 'Savunma isteme yetkin yok' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',pl.full_name,'reason',p.reason,'given_on',p.given_on,'total_matches',p.total_matches) order by p.given_on desc),'[]')
   into result from public.player_penalties p join public.players pl on pl.id=p.player_id
   where not p.cancelled and not exists(select 1 from public.club_defense_requests d where d.penalty_id=p.id);
  return result;
 end if;
 if p_action='request' then
  if not coalesce(can_send,false) then raise exception 'Savunma isteme yetkin yok' using errcode='42501';end if;
  select * into pen from public.player_penalties where id=p_penalty and not cancelled;
  if not found then raise exception 'Aktif ceza bulunamadı';end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 4000 or p_due is null or p_due<=now() then raise exception 'Talep metnini ve son tarihi kontrol et';end if;
  insert into public.club_defense_requests(penalty_id,requested_by,request_text,due_at)
   values(p_penalty,u,trim(p_body),p_due) returning * into r;
  insert into public.club_player_notifications(player_id,kind,title,detail,source_id)
   values(pen.player_id,'discipline_defense','Savunman isteniyor','Ceza kaydın için savunma yazıp gönderebilirsin.',r.id);
  return jsonb_build_object('ok',true,'id',r.id);
 end if;
 if p_action='submit' then
  select * into r from public.club_defense_requests where id=p_id for update;
  if not found or me is null or not exists(select 1 from public.player_penalties where id=r.penalty_id and player_id=me and not cancelled) then
   raise exception 'Bu savunmaya erişim yok' using errcode='42501';end if;
  if r.submitted_at is not null then raise exception 'Savunma zaten gönderildi';end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 8000 then raise exception 'Savunmanı yaz (en fazla 8000 karakter)';end if;
  update public.club_defense_requests set defense_text=trim(p_body),submitted_at=now() where id=r.id;
  insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key)
   select p.id,'discipline_defense','Savunma geldi','Gelen Savunmalar bölümünden inceleyebilirsin.','club_defense_requests',r.id::text
   from public.profiles p where p.role='admin' and
    (public.club_has_full_admin(p.id) or exists(select 1 from public.club_staff_permissions s where s.user_id=p.id and s.enabled and coalesce(s.areas->>'defense_read','false')='true'));
  return jsonb_build_object('ok',true);
 end if;
 if p_action='review' then
  if not coalesce(can_read,false) then raise exception 'Savunma okuma yetkin yok' using errcode='42501';end if;
  update public.club_defense_requests set reviewed_at=coalesce(reviewed_at,now()),reviewed_by=coalesce(reviewed_by,u)
   where id=p_id and submitted_at is not null;
  if not found then raise exception 'Gönderilmiş savunma bulunamadı';end if;
  return jsonb_build_object('ok',true);
 end if;
 if p_action='delete' then
  if not public.is_club_owner() then raise exception 'Kalıcı silme için ana yönetici yetkisi gerekli' using errcode='42501';end if;
  delete from public.club_defense_requests where id=p_id;
  if not found then raise exception 'Savunma bulunamadı';end if;
  return jsonb_build_object('ok',true);
 end if;
 if p_action<>'list' then raise exception 'Bilinmeyen işlem';end if;
 if not coalesce(can_read,false) and not coalesce(can_send,false) and me is null then raise exception 'Erişim yok' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',d.id,'penalty_id',d.penalty_id,'player_id',p.player_id,'name',pl.full_name,
   'reason',p.reason,'total_matches',p.total_matches,'given_on',p.given_on,
   'request_text',d.request_text,'requested_at',d.requested_at,'due_at',d.due_at,
   'submitted_at',d.submitted_at,'reviewed_at',d.reviewed_at,'cancelled',p.cancelled,
   'defense_text',case when coalesce(can_read,false) or p.player_id=me then d.defense_text else null end
  ) order by d.requested_at desc),'[]'::jsonb) into result
 from public.club_defense_requests d join public.player_penalties p on p.id=d.penalty_id
 join public.players pl on pl.id=p.player_id
 where (p_penalty is null or p.id=p_penalty)
   and (coalesce(can_read,false) or coalesce(can_send,false) or p.player_id=me);
 return result;
end $$;
revoke all on function public.club_defense_requests_api(text,uuid,uuid,text,timestamptz) from public,anon;
grant execute on function public.club_defense_requests_api(text,uuid,uuid,text,timestamptz) to authenticated;
