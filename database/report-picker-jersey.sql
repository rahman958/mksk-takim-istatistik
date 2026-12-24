-- Supply jersey numbers to the report player picker.
do $migration$
declare d text;
begin
 select pg_get_functiondef('public.club_report_management_data(text)'::regprocedure) into d;
 if position('''jersey_number'',p.jersey_number' in d)=0 then
   if position('''position'',p.position' in d)=0 then raise exception 'Rapor alanı bulunamadı'; end if;
   execute replace(d,'''position'',p.position','''position'',p.position,''jersey_number'',p.jersey_number');
 end if;
end $migration$;