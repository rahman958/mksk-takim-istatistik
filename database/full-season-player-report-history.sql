-- Include all recorded matches in the selected season for personal reports.
do $migration$
declare d text;
begin
 select pg_get_functiondef('public.club_player_match_status(uuid,text)'::regprocedure) into d;
 if position('LIMIT 100' in d)>0 then
   execute replace(d,'LIMIT 100','');
 end if;
end $migration$;