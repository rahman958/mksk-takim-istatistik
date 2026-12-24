create or replace function public.club_purge_selected(p_items jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare item jsonb; n integer:=0; seen text[]:=array[]::text[]; k text; ident uuid; token text; failed jsonb:='[]'::jsonb;
begin
 if auth.uid() is null or not coalesce(public.is_club_owner(),false) then raise exception 'Ana yönetici yetkisi gerekli' using errcode='42501';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 5000 then
  raise exception '1–5000 kayıt seçin';end if;
 for item in select value from jsonb_array_elements(p_items) loop
  k:=item->>'kind';ident:=(item->>'id')::uuid;
  if k is null or ident is null then raise exception 'Geçersiz kayıt';end if;
  token:=k||':'||ident::text;
  if token=any(seen) then continue;end if;
  seen:=array_append(seen,token);
  begin
   perform public.club_purge_bin('delete',k,ident);
   n:=n+1;
  exception when others then
   failed:=failed||jsonb_build_array(jsonb_build_object('kind',k,'id',ident,'reason',SQLERRM));
  end;
 end loop;
 return jsonb_build_object('ok',true,'deleted',n,'failed',failed);
end $$;
revoke all on function public.club_purge_selected(jsonb) from public,anon;
grant execute on function public.club_purge_selected(jsonb) to authenticated;
