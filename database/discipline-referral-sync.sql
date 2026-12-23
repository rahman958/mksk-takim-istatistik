create or replace function public.club_sync_penalty_referral()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  old_active boolean := false;
  new_active boolean := false;
begin
  if tg_op <> 'INSERT' then old_active := not coalesce(old.cancelled,false); end if;
  if tg_op <> 'DELETE' then new_active := not coalesce(new.cancelled,false); end if;
  if tg_op = 'UPDATE' and old_active = new_active
     and old.player_id = new.player_id and old.season = new.season then
    return new;
  end if;
  if old_active then
    update public.player_season_stats
       set discipline_referrals = greatest(0,coalesce(discipline_referrals,0)-1), updated_at=now()
     where player_id=old.player_id and season=old.season;
  end if;
  if new_active then
    insert into public.player_season_stats(player_id,season,discipline_referrals)
    values(new.player_id,new.season,1)
    on conflict(player_id,season) do update
       set discipline_referrals=coalesce(player_season_stats.discipline_referrals,0)+1, updated_at=now();
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
create trigger club_sync_penalty_referral
after insert or update or delete on public.player_penalties
for each row execute function public.club_sync_penalty_referral();