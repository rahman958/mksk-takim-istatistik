create table if not exists public.club_goal_links (
 match_id uuid primary key references public.club_match_entries(id) on delete cascade,
 links jsonb not null default '[]'::jsonb check(jsonb_typeof(links)='array'),
 updated_at timestamptz not null default now(), updated_by uuid
);
alter table public.club_goal_links enable row level security;
revoke all on public.club_goal_links from public, anon, authenticated;
create or replace function public.club_goal_links_get(p_season text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (public.club_staff_allowed('analytics') or public.club_staff_allowed('matches')) is not true then raise exception 'Yetki yok' using errcode='42501'; end if;
 return coalesce((select jsonb_object_agg(l.match_id::text,l.links) from public.club_goal_links l join public.club_match_entries m on m.id=l.match_id where m.season=p_season and m.cancelled_at is null),'{}'::jsonb);
end $$;
create or replace function public.club_goal_links_set(p_match uuid,p_links jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare entries jsonb; item jsonb; scorer uuid; assister uuid; qty integer; goals integer; assists integer;
begin
 if auth.uid() is null or public.club_staff_allowed('matches') is not true then raise exception 'Maç düzenleme yetkisi gerekli' using errcode='42501'; end if;
 select player_entries into entries from public.club_match_entries where id=p_match and cancelled_at is null for update;
 if not found then raise exception 'Maç bulunamadı'; end if;
 if p_links is null or jsonb_typeof(p_links)<>'array' or jsonb_array_length(p_links)>200 then raise exception 'Geçersiz eşleşme'; end if;
 for item in select value from jsonb_array_elements(p_links) loop
   scorer:=(item->>'scorer_id')::uuid; assister:=(item->>'assist_id')::uuid; qty:=(item->>'count')::integer;
   if scorer is null or assister is null or scorer=assister or qty is null or qty<1 or qty>100 then raise exception 'Geçersiz gol / asist'; end if;
   select (v->>'goals')::integer into goals from jsonb_array_elements(entries) v where v->>'player_id'=scorer::text limit 1;
   select (v->>'assists')::integer into assists from jsonb_array_elements(entries) v where v->>'player_id'=assister::text limit 1;
   if goals is null or assists is null or qty>goals or qty>assists then raise exception 'Golcü veya asistçi maç kaydıyla uyuşmuyor'; end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(p_links) x group by x->>'scorer_id' having sum((x->>'count')::integer) > coalesce((select (v->>'goals')::integer from jsonb_array_elements(entries) v where v->>'player_id'=x->>'scorer_id' limit 1),-1))
 or exists(select 1 from jsonb_array_elements(p_links) x group by x->>'assist_id' having sum((x->>'count')::integer) > coalesce((select (v->>'assists')::integer from jsonb_array_elements(entries) v where v->>'player_id'=x->>'assist_id' limit 1),-1)) then
   raise exception 'Eşleşme toplamı maçtaki gol veya asist sayısını aşıyor';
 end if;
 insert into public.club_goal_links(match_id,links,updated_by) values(p_match,p_links,auth.uid())
 on conflict(match_id) do update set links=excluded.links,updated_by=excluded.updated_by,updated_at=now();
 return true;
end $$;
revoke all on function public.club_goal_links_get(text),public.club_goal_links_set(uuid,jsonb) from public,anon;
grant execute on function public.club_goal_links_get(text),public.club_goal_links_set(uuid,jsonb) to authenticated;