-- Link explicitly shared manager telephone numbers to the contact directory.
alter table public.club_management_contacts add column if not exists player_id uuid references public.players(id) on delete cascade;
create unique index if not exists club_management_contacts_player_uidx on public.club_management_contacts(player_id) where player_id is not null;

create or replace function public.club_set_manager_contact(p_player uuid,p_phone text,p_promote boolean default false)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare person public.players; contact_id uuid; matches integer; normalized text;
begin
 if auth.uid() is null or not public.is_club_owner() then raise exception 'Yalnız ana yönetici işlem yapabilir' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(67172);
 normalized:=regexp_replace(coalesce(p_phone,''),'[[:space:]()\-]','','g');
 if normalized ~ '^0[0-9]{10}$' then normalized:='+90'||substr(normalized,2);
 elsif normalized ~ '^5[0-9]{9}$' then normalized:='+90'||normalized; end if;
 if normalized !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Telefonu ülke koduyla girin'; end if;
 if p_promote then perform public.set_player_manager(p_player,true); end if;
 select * into person from public.players where id=p_player and archived_at is null and team_left_on is null and not access_disabled;
 if person.id is null or not exists(select 1 from public.profiles where player_id=p_player and role='admin') then raise exception 'Aktif yönetici bulunamadı'; end if;
 select id into contact_id from public.club_management_contacts where player_id=p_player for update;
 if contact_id is null then
  select count(*) into matches from public.club_management_contacts where player_id is null and lower(btrim(display_name))=lower(btrim(person.full_name));
  if matches>1 then raise exception 'Aynı isimle birden fazla iletişim kaydı var; önce listeyi düzenleyin'; end if;
  if matches=1 then select id into contact_id from public.club_management_contacts where player_id is null and lower(btrim(display_name))=lower(btrim(person.full_name)) for update; end if;
 end if;
 if contact_id is null then
  insert into public.club_management_contacts(player_id,display_name,title,phone,enabled) values(p_player,person.full_name,coalesce(nullif(btrim(person.management_role),''),'YÖNETİCİ'),normalized,true) returning id into contact_id;
 else
  update public.club_management_contacts set player_id=p_player,display_name=person.full_name,title=coalesce(nullif(btrim(person.management_role),''),'YÖNETİCİ'),phone=normalized,enabled=true where id=contact_id;
 end if;
 return contact_id;
end $$;
revoke all on function public.club_set_manager_contact(uuid,text,boolean) from public,anon;
grant execute on function public.club_set_manager_contact(uuid,text,boolean) to authenticated;

create or replace function public.club_linked_manager_contact_role_guard()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if old.role='admin' and (new.role is distinct from 'admin' or new.player_id is distinct from old.player_id) then
  update public.club_management_contacts set enabled=false where player_id=old.player_id and enabled;
 end if;
 return new;
end $$;
drop trigger if exists club_linked_manager_contact_role on public.profiles;
create trigger club_linked_manager_contact_role after update of role,player_id on public.profiles for each row execute function public.club_linked_manager_contact_role_guard();

create or replace function public.club_linked_manager_contact_person()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.archived_at is not null or new.team_left_on is not null or new.access_disabled then
  update public.club_management_contacts set enabled=false where player_id=new.id and enabled;
 else
  update public.club_management_contacts set display_name=new.full_name,title=coalesce(nullif(btrim(new.management_role),''),'YÖNETİCİ')
  where player_id=new.id and (display_name is distinct from new.full_name or title is distinct from coalesce(nullif(btrim(new.management_role),''),'YÖNETİCİ'));
 end if;
 return new;
end $$;
drop trigger if exists club_linked_manager_contact_person on public.players;
create trigger club_linked_manager_contact_person after update of full_name,management_role,archived_at,team_left_on,access_disabled on public.players for each row execute function public.club_linked_manager_contact_person();
