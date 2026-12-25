create table if not exists public.club_birthday_day_before_events (
 player_id uuid not null references public.players(id) on delete cascade,
 birthday_year integer not null,
 created_at timestamptz not null default now(),
 primary key(player_id,birthday_year)
);
alter table public.club_birthday_day_before_events enable row level security;
revoke all on public.club_birthday_day_before_events from public,anon,authenticated;
create or replace function public.club_generate_birthday_reminders()
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare
 today date := (now() at time zone 'Europe/Istanbul')::date;
 p record; inserted uuid; total integer:=0;
begin
 for p in
  select pl.id,pl.full_name,d.birthday
  from public.players pl
  cross join lateral (
   select make_date(y,extract(month from pl.birth_date)::integer,1)
    + (least(extract(day from pl.birth_date)::integer,
      extract(day from (make_date(y,extract(month from pl.birth_date)::integer,1)+interval '1 month - 1 day'))::integer)-1) as birthday
   from generate_series(extract(year from today)::integer,extract(year from today)::integer+1) y
  ) d
  where pl.birth_date is not null and pl.archived_at is null and pl.team_left_on is null
   and not coalesce(pl.access_disabled,false)
   and extract(year from pl.birth_date)<extract(year from d.birthday)
   and d.birthday=today+1
 loop
  inserted:=null;
  insert into public.club_birthday_day_before_events(player_id,birthday_year)
   values(p.id,extract(year from p.birthday)::integer) on conflict do nothing returning player_id into inserted;
  if inserted is not null then
   perform public.club_notify_celebration_admin('birthday_reminder_day_before:'||p.id||':'||extract(year from p.birthday)::integer,
    'Yarın doğum günü',p.full_name||' · '||to_char(p.birthday,'DD.MM.YYYY')||' · 1 gün kaldı.');
   total:=total+1;
  end if;
 end loop;
 return total;
end $$;
revoke all on function public.club_generate_birthday_reminders() from public,anon,authenticated;
select public.club_generate_birthday_reminders();