CREATE OR REPLACE FUNCTION public.club_official_letters_batch(p_mode text,p_documents jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $fn$
DECLARE doc jsonb; saved jsonb; ids jsonb:='[]'::jsonb; rid uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.club_staff_allowed('messages') THEN
   RAISE EXCEPTION 'Resmî yazı yetkin kapalı' USING errcode='42501';
 END IF;
 IF p_mode NOT IN ('save','send') OR p_mode IS NULL THEN RAISE EXCEPTION 'İşlemi kontrol et'; END IF;
 IF jsonb_typeof(p_documents) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Alıcıları seç'; END IF;
 IF jsonb_array_length(p_documents) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION '1–100 alıcı seç'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_documents) d GROUP BY d->>'recipient_kind',d->>'recipient_id' HAVING count(*)>1) THEN
   RAISE EXCEPTION 'Aynı alıcı iki kez seçilemez';
 END IF;
 FOR doc IN SELECT value FROM jsonb_array_elements(p_documents) LOOP
   IF jsonb_typeof(doc) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Yazı bilgilerini kontrol et'; END IF;
   rid:=coalesce(nullif(doc->>'id','')::uuid,gen_random_uuid());
   saved:=club_letters_private.run('save',doc||jsonb_build_object('id',rid));
   IF p_mode='send' THEN saved:=club_letters_private.run('send',jsonb_build_object('id',rid,'version',saved->'version')); END IF;
   ids:=ids||jsonb_build_array(rid);
 END LOOP;
 RETURN jsonb_build_object('count',jsonb_array_length(ids),'ids',ids);
END $fn$;
REVOKE ALL ON FUNCTION public.club_official_letters_batch(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.club_official_letters_batch(text,jsonb) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.club_team_count()
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $fn$
BEGIN
 IF auth.uid() IS NULL OR NOT (public.player_access_allowed() OR (public.is_admin() AND (public.is_club_owner() OR EXISTS(SELECT 1 FROM public.club_staff_permissions WHERE user_id=auth.uid() AND enabled)))) THEN
   RAISE EXCEPTION 'Erişim kapalı' USING errcode='42501';
 END IF;
 RETURN (SELECT count(*)::integer FROM public.players WHERE archived_at IS NULL AND team_left_on IS NULL);
END $fn$;
REVOKE ALL ON FUNCTION public.club_team_count() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.club_team_count() TO authenticated,service_role;
