create schema if not exists mksk_monthly_private;
revoke all on schema mksk_monthly_private from public, anon, authenticated;
create table if not exists mksk_monthly_private.archives (
 season text not null, month date not null check (extract(day from month)=1),
 payload jsonb not null, generated_at timestamptz not null default now(),
 primary key(season,month)
);
create table if not exists mksk_monthly_private.recipients (
 user_id uuid primary key references auth.users(id) on delete cascade,
 added_by uuid, added_at timestamptz not null default now()
);
alter table mksk_monthly_private.archives enable row level security;
alter table mksk_monthly_private.recipients enable row level security;
revoke all on all tables in schema mksk_monthly_private from public, anon, authenticated;

create or replace function mksk_monthly_private.allowed()
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and public.is_admin() is true and
 (exists(select 1 from public.club_access_owner o where o.user_id=auth.uid()) or exists(select 1 from mksk_monthly_private.recipients where user_id=auth.uid()))
$$;
create or replace function mksk_monthly_private.build(p_season text,p_month date)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'games',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'match_date',m.match_date,'match_time',m.match_time,'opponent',m.opponent,'our_score',m.our_score,'opponent_score',m.opponent_score,'player_entries',m.player_entries,'match_roster',m.match_roster,'created_at',m.created_at) order by m.match_date,m.created_at)
 from public.club_match_entries m where m.season=p_season and m.cancelled_at is null and m.match_date < (p_month+interval '1 month')::date),'[]'::jsonb),
 'players',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'position',p.position,'jersey_number',p.jersey_number) order by p.full_name)
 from public.players p where (p.archived_at is null and p.team_left_on is null) or exists(select 1 from public.club_match_entries m cross join lateral jsonb_array_elements(coalesce(m.player_entries,'[]'::jsonb)) e where m.season=p_season and m.cancelled_at is null and m.match_date < (p_month+interval '1 month')::date and e->>'player_id'=p.id::text)),'[]'::jsonb),
 'goalLinks',coalesce((select jsonb_object_agg(l.match_id::text,l.links) from public.club_goal_links l join public.club_match_entries m on m.id=l.match_id where m.season=p_season and m.cancelled_at is null and m.match_date < (p_month+interval '1 month')::date),'{}'::jsonb))
$$;
create or replace function mksk_monthly_private.run(p_notify boolean default true)
returns integer language plpgsql security definer set search_path='' as $$
declare current_month date:=date_trunc('month',now() at time zone 'Europe/Istanbul')::date;
 last_month date:=(date_trunc('month',now() at time zone 'Europe/Istanbul')-interval '1 month')::date;
 latest_season text; r record; inserted integer; total integer:=0;
begin
 perform pg_advisory_xact_lock(734928104);
 select season into latest_season from public.club_match_entries where cancelled_at is null and season is not null order by match_date desc,created_at desc limit 1;
 for r in
   select distinct season,date_trunc('month',match_date)::date as month from public.club_match_entries where cancelled_at is null and season is not null and match_date<current_month
   union select latest_season,last_month where latest_season is not null
 loop
   if exists(select 1 from mksk_monthly_private.archives a where a.season=r.season and a.month=r.month) then continue; end if;
   insert into mksk_monthly_private.archives(season,month,payload) values(r.season,r.month,mksk_monthly_private.build(r.season,r.month)) on conflict do nothing;
   get diagnostics inserted=row_count; total:=total+inserted;
   if inserted=1 and p_notify and r.month=last_month then
     insert into public.club_admin_notifications(recipient,kind,title,detail,source_table,source_key,event_tx)
     select pr.id,'monthly_archive','Aylık rapor hazır',to_char(r.month,'MM.YYYY')||' takım ve oyuncu raporları arşivlendi. Genel Rapor → Aylık Arşiv bölümünden açabilirsin.','monthly_archive',r.season||':'||r.month::text,txid_current()
     from public.profiles pr left join public.players p on p.id=pr.player_id
     where pr.role='admin' and (pr.player_id is null or (p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false)))
     and (exists(select 1 from public.club_access_owner o where o.user_id=pr.id) or exists(select 1 from mksk_monthly_private.recipients x where x.user_id=pr.id));
   end if;
 end loop;
 return total;
end $$;
revoke all on all functions in schema mksk_monthly_private from public,anon,authenticated;

create or replace function public.club_monthly_archive_access()
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('allowed',mksk_monthly_private.allowed(),'manage',auth.uid() is not null and public.is_admin() is true and exists(select 1 from public.club_access_owner o where o.user_id=auth.uid()))
$$;
create or replace function public.club_monthly_archive_list()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if mksk_monthly_private.allowed() is not true then raise exception 'Yetki yok' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('season',season,'month',month,'generated_at',generated_at) order by month desc,season desc) from mksk_monthly_private.archives),'[]'::jsonb);
end $$;
create or replace function public.club_monthly_archive_get(p_season text,p_month date)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a jsonb;
begin
 if mksk_monthly_private.allowed() is not true then raise exception 'Yetki yok' using errcode='42501'; end if;
 select payload into a from mksk_monthly_private.archives where season=p_season and month=p_month;
 if a is null then raise exception 'Arşiv bulunamadı'; end if; return a;
end $$;
create or replace function public.club_monthly_archive_recipients()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or public.is_admin() is not true or not exists(select 1 from public.club_access_owner o where o.user_id=auth.uid()) then raise exception 'Yetki yok' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',pr.id,'name',coalesce(p.full_name,u.email,'Yönetici'),'selected',exists(select 1 from mksk_monthly_private.recipients x where x.user_id=pr.id)) order by coalesce(p.full_name,u.email))
 from public.profiles pr join auth.users u on u.id=pr.id left join public.players p on p.id=pr.player_id
 where pr.role='admin' and pr.id<>auth.uid() and not exists(select 1 from public.club_access_owner o where o.user_id=pr.id)
 and (pr.player_id is null or (p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false)))),'[]'::jsonb);
end $$;
create or replace function public.club_monthly_archive_set_recipients(p_ids uuid[])
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.is_admin() is not true or not exists(select 1 from public.club_access_owner o where o.user_id=auth.uid()) then raise exception 'Yetki yok' using errcode='42501'; end if;
 if exists(select 1 from unnest(coalesce(p_ids,'{}'::uuid[])) x where not exists(select 1 from public.profiles pr left join public.players p on p.id=pr.player_id where pr.id=x and pr.role='admin' and (pr.player_id is null or (p.archived_at is null and p.team_left_on is null and not coalesce(p.access_disabled,false))))) then raise exception 'Geçersiz yönetici'; end if;
 delete from mksk_monthly_private.recipients where not (user_id=any(coalesce(p_ids,'{}'::uuid[])));
 insert into mksk_monthly_private.recipients(user_id,added_by) select distinct x,auth.uid() from unnest(coalesce(p_ids,'{}'::uuid[])) x where x<>auth.uid() on conflict do nothing;
 return true;
end $$;
create or replace function public.club_monthly_archive_refresh(p_season text,p_month date)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.is_admin() is not true or not exists(select 1 from public.club_access_owner o where o.user_id=auth.uid()) then raise exception 'Yetki yok' using errcode='42501'; end if;
 if p_month is null or extract(day from p_month)<>1 or p_month>=date_trunc('month',now() at time zone 'Europe/Istanbul')::date then raise exception 'Tamamlanmış ay seç'; end if;
 update mksk_monthly_private.archives set payload=mksk_monthly_private.build(p_season,p_month),generated_at=now() where season=p_season and month=p_month;
 if not found then raise exception 'Arşiv bulunamadı'; end if; return true;
end $$;
revoke all on function public.club_monthly_archive_access(),public.club_monthly_archive_list(),public.club_monthly_archive_get(text,date),public.club_monthly_archive_recipients(),public.club_monthly_archive_set_recipients(uuid[]),public.club_monthly_archive_refresh(text,date) from public,anon;
grant execute on function public.club_monthly_archive_access(),public.club_monthly_archive_list(),public.club_monthly_archive_get(text,date),public.club_monthly_archive_recipients(),public.club_monthly_archive_set_recipients(uuid[]),public.club_monthly_archive_refresh(text,date) to authenticated;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('mksk-monthly-archives','5 21 * * *','select mksk_monthly_private.run(true);');
