-- Append-only version history. The public API is on the controller, not on PG.
CREATE TABLE public.tq_versions51 (
 id integer PRIMARY KEY CHECK (id > 0),
 payload jsonb NOT NULL CHECK (jsonb_typeof(payload)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tq_versions51 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.tq_versions51 FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.tq_versions51 TO service_role;
