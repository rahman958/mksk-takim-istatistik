create schema if not exists club_rules_private;
revoke all on schema club_rules_private from public,anon,authenticated;
create table club_rules_private.documents(
 scope text primary key check(scope in ('team','management')),
 published jsonb not null default '[]', draft jsonb not null default '[]',
 version integer not null default 1, published_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),updated_by uuid
);
create table club_rules_private.history(
 id bigint generated always as identity primary key,scope text not null references club_rules_private.documents(scope),
 items jsonb not null,action text not null,actor uuid,created_at timestamptz not null default now()
);
alter table club_rules_private.documents enable row level security;
alter table club_rules_private.history enable row level security;
revoke all on all tables in schema club_rules_private from public,anon,authenticated;
create or replace function public.club_staff_areas() returns text[] language sql immutable set search_path=public,pg_temp as $areas$
select array['roster','statistics','training','matches','lineup','penalties','reports','messages','notifications','history','archives','settings','backup','leaves','contacts','visits','preview','links','free_jerseys','analytics','live_match','tactics','visual_center','visual_match','visual_player','visual_monthly','visual_leaders','visual_roster','visual_transfer','visual_export','rule_team_edit','rule_admin_view','rule_admin_edit']::text[]
$areas$;
create or replace function public.club_rules(p_action text default 'context',p_scope text default 'team',p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $fn$
declare uid uuid:=auth.uid();ismanager boolean;canedit boolean;canview boolean;d club_rules_private.documents;items jsonb;item jsonb;result jsonb;v integer;historyrow club_rules_private.history;
begin
 if uid is null then raise exception 'Giriş yapmalısın' using errcode='42501';end if;
 ismanager:=coalesce(public.is_admin(),false) and (coalesce(public.is_club_owner(),false) or exists(select 1 from public.club_staff_permissions where user_id=uid and enabled));
 if not ismanager and not exists(select 1 from public.profiles pr join public.players pl on pl.id=pr.player_id where pr.id=uid and pl.archived_at is null and not coalesce(pl.access_disabled,false) and pl.team_left_on is null) then raise exception 'Aktif hesap gerekli' using errcode='42501';end if;
 canview:=ismanager and (public.club_staff_allowed('rule_admin_view') or public.club_staff_allowed('rule_admin_edit'));
 if p_action='context' then return jsonb_build_object('manager',ismanager,'team_edit',ismanager and public.club_staff_allowed('rule_team_edit'),'management_view',canview,'management_edit',ismanager and public.club_staff_allowed('rule_admin_edit'));end if;
 if p_scope not in ('team','management') then raise exception 'Bölüm seçimi geçersiz';end if;
 if p_scope='management' and not canview then raise exception 'İdari kısım kilitli' using errcode='42501';end if;
 canedit:=ismanager and public.club_staff_allowed(case when p_scope='team' then 'rule_team_edit' else 'rule_admin_edit' end);
 if p_action in ('save','publish','restore') and not canedit then raise exception 'Düzenleme yetkin yok' using errcode='42501';end if;
 select * into d from club_rules_private.documents where scope=p_scope for update;
 if not found then raise exception 'Maddeler bulunamadı';end if;
 if p_action in ('save','publish','restore') then
  if (p_data->>'version')::integer is distinct from d.version then raise exception 'Maddeler başka ekranda değişti. Yenileyip tekrar dene.' using errcode='40001';end if;
  if p_action='save' then items:=p_data->'items';
  elsif p_action='restore' then
   select * into historyrow from club_rules_private.history where id=(p_data->>'history_id')::bigint and scope=p_scope;
   if not found then raise exception 'Geçmiş sürüm bulunamadı';end if;
   items:=historyrow.items;
  else items:=d.draft;end if;
  if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 150 then raise exception 'En az bir, en çok 150 madde olmalı';end if;
  for item in select value from jsonb_array_elements(items) loop
   if jsonb_typeof(item) is distinct from 'object' or length(trim(coalesce(item->>'number',''))) not between 1 and 30 or length(trim(coalesce(item->>'title',''))) not between 1 and 200 or length(trim(coalesce(item->>'body',''))) not between 1 and 16000 then raise exception 'Madde numarası, başlığı ve açıklamasını kontrol et';end if;
  end loop;
  if (select count(*)<>count(distinct lower(trim(value->>'number'))) from jsonb_array_elements(items)) then raise exception 'Madde numaraları farklı olmalı';end if;
  insert into club_rules_private.history(scope,items,action,actor) values(p_scope,d.draft,'before_'||p_action,uid);
  update club_rules_private.documents set draft=items,published=case when p_action='publish' then items else published end,published_at=case when p_action='publish' then now() else published_at end,version=version+1,updated_at=now(),updated_by=uid where scope=p_scope returning * into d;
 elsif p_action='history' then
  if not canedit then raise exception 'Geçmişi görme yetkin yok' using errcode='42501';end if;
  return coalesce((select jsonb_agg(to_jsonb(q)) from (select id,action,created_at from club_rules_private.history where scope=p_scope order by id desc limit 50)q),'[]');
 elsif p_action<>'read' then raise exception 'İşlem geçersiz';end if;
 return jsonb_build_object('scope',p_scope,'items',case when canedit then d.draft else d.published end,'published_items',d.published,'version',d.version,'published_at',d.published_at,'can_edit',canedit,'has_draft',canedit and d.draft<>d.published);
end $fn$;
revoke all on function public.club_rules(text,text,jsonb) from public,anon;
grant execute on function public.club_rules(text,text,jsonb) to authenticated;
