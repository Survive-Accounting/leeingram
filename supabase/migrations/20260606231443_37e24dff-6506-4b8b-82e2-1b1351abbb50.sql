CREATE POLICY "Authenticated read ceq-tutoring-notes"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'ceq-tutoring-notes');

CREATE POLICY "Authenticated upload ceq-tutoring-notes"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ceq-tutoring-notes');

CREATE POLICY "Authenticated update ceq-tutoring-notes"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'ceq-tutoring-notes');

CREATE POLICY "Authenticated delete ceq-tutoring-notes"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'ceq-tutoring-notes');
