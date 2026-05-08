
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'campus_intelligence_campus_id_key'
  ) THEN
    -- Dedupe first if any
    DELETE FROM public.campus_intelligence a USING public.campus_intelligence b
      WHERE a.ctid < b.ctid AND a.campus_id = b.campus_id;
    ALTER TABLE public.campus_intelligence
      ADD CONSTRAINT campus_intelligence_campus_id_key UNIQUE (campus_id);
  END IF;
END $$;
