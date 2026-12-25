do $m$ declare f text; begin
select pg_get_functiondef('public.club_control_list(text,jsonb)'::regprocedure) into f;
if position('if t.control_read_at is null then update' in f)=0 then raise exception 'Okunma bölümü bulunamadı';end if;
f:=replace(f,'if t.control_read_at is null then update club_staff_tasks set control_read_at=now(),version=version+1 where id=t.id;end if;',
'if t.control_read_at is null then
 update club_staff_tasks set control_read_at=now(),version=version+1 where id=t.id;
 if t.created_by<>uid then insert into club_admin_notifications(recipient,kind,title,detail) values(t.created_by,''task'',''Görev okundu'',left(t.title,240));end if;
 end if;');
execute f;
end $m$;