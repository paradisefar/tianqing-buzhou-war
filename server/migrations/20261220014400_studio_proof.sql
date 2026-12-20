-- Render the placeholder with SHA256(TQ_DB_PROOF) as lowercase hex before applying.
-- The service receives only a capability scoped to reading and appending versions.
CREATE OR REPLACE FUNCTION public.tq_studio_api(proof text, op text, seq integer, entry jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $func$
BEGIN
 IF encode(sha256(convert_to(coalesce(proof,''),'UTF8')),'hex') <> '__PROOF_HASH__' THEN
   RAISE EXCEPTION 'access denied' USING ERRCODE='42501';
 END IF;
 IF op='add' AND seq>0 AND (entry->>'id')::integer=seq AND jsonb_typeof(entry->'values')='object' THEN
   INSERT INTO public.tq_versions51(id,payload) VALUES (seq,entry);
   RETURN jsonb_build_object('id',seq);
 ELSIF op='read' THEN
   RETURN (SELECT payload FROM public.tq_versions51 WHERE id=seq);
 ELSIF op='history' THEN
   RETURN (SELECT coalesce(jsonb_agg(payload ORDER BY id DESC),'[]'::jsonb)
      FROM (SELECT id,payload FROM public.tq_versions51 ORDER BY id DESC LIMIT 100) AS versions);
 END IF;
 RAISE EXCEPTION 'bad request' USING ERRCODE='22023';
END
$func$;
REVOKE ALL ON FUNCTION public.tq_studio_api(text,text,integer,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tq_studio_api(text,text,integer,jsonb) TO anon,authenticated,service_role;
NOTIFY pgrst, 'reload schema';
