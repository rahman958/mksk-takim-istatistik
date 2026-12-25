CREATE OR REPLACE FUNCTION public.club_player_match_status(p_player uuid, p_season text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE result jsonb;
BEGIN
  IF NOT (
    public.is_admin()
    OR (
      public.player_access_allowed()
      AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'player' AND player_id = p_player
      )
    )
  ) THEN
    RAISE EXCEPTION 'Bu oyuncunun maç detaylarına erişim iznin yok.';
  END IF;

  WITH records AS (
    SELECT
      m.id, m.match_date, m.match_time, m.opponent, m.our_score, m.opponent_score, m.created_at,
      EXISTS (
        SELECT 1 FROM jsonb_array_elements(m.player_entries) e
        WHERE e->>'player_id' = p_player::text AND (e->>'played') IS DISTINCT FROM 'false'
      ) AS played,
      (
        SELECT e FROM jsonb_array_elements(m.player_entries) e
        WHERE e->>'player_id' = p_player::text AND (e->>'played') IS DISTINCT FROM 'false'
        LIMIT 1
      ) AS player_entry,
      COALESCE(m.match_roster, '[]'::jsonb) ? p_player::text AS roster_has_player,
      jsonb_array_length(COALESCE(m.match_roster, '[]'::jsonb)) AS roster_count
    FROM public.club_match_entries m
    WHERE m.season = p_season AND m.cancelled_at IS NULL
  ),
  recent AS (
    SELECT * FROM records
    ORDER BY match_date DESC, created_at DESC
    
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'match_date', match_date,
        'match_time', match_time,
        'opponent', opponent,
        'our_score', our_score,
        'opponent_score', opponent_score,
        'status', CASE
          WHEN played THEN 'OYNADI'
          WHEN roster_has_player THEN 'OYNAMADI'
          ELSE 'VERİ İŞLENMEDİ'
        END,
        'participation_recorded', played OR roster_has_player,
        'confirmed_absent', roster_has_player AND NOT played,
        'points', CASE WHEN played THEN (player_entry->>'points')::numeric END,
        'goals', CASE WHEN played THEN (player_entry->>'goals')::integer END,
        'assists', CASE WHEN played THEN (player_entry->>'assists')::integer END,
        'goals_conceded', CASE WHEN played THEN (player_entry->>'goals_conceded')::integer END,
        'man_of_match', CASE WHEN played THEN player_entry->'man_of_match' END,
        'source', 'Maç kartı'
      )
      ORDER BY match_date DESC, created_at DESC
    ),
    '[]'::jsonb
  ) INTO result
  FROM recent;

  RETURN result;
END;
$function$
;