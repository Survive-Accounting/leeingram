
CREATE POLICY "Anyone can upload session prep files"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'session-prep-uploads');
