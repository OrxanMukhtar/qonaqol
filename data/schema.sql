CREATE TABLE IF NOT EXISTS catalog_listings (
  id text PRIMARY KEY,
  document jsonb NOT NULL,
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Upgrade databases created with the first demo schema.
ALTER TABLE catalog_listings ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE catalog_listings ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'approved';
ALTER TABLE catalog_listings ADD COLUMN IF NOT EXISTS review_note text;
CREATE INDEX IF NOT EXISTS catalog_listings_public_idx ON catalog_listings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS catalog_listings_owner_idx ON catalog_listings(owner_id, created_at DESC);
ALTER TABLE catalog_listings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.catalog_listings TO anon, authenticated;

DROP POLICY IF EXISTS "public reads approved listings and owners read their own" ON catalog_listings;
CREATE POLICY "public reads approved listings and owners read their own" ON catalog_listings
  FOR SELECT TO anon, authenticated USING (status='approved' OR owner_id=auth.uid());
DROP POLICY IF EXISTS "hosts submit pending listings" ON catalog_listings;
CREATE POLICY "hosts submit pending listings" ON catalog_listings
  FOR INSERT TO authenticated WITH CHECK (owner_id=auth.uid() AND status='pending' AND auth.jwt()->'user_metadata'->>'role'='host');

-- Listing images are publicly viewable; only signed-in owners can add/remove files
-- in their own folder. Supabase Auth is the source of auth.uid().
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('listing-photos','listing-photos',true,8388608,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO UPDATE SET public=true,file_size_limit=8388608,allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS "listing photos public read" ON storage.objects;
CREATE POLICY "listing photos public read" ON storage.objects FOR SELECT USING (bucket_id='listing-photos');
DROP POLICY IF EXISTS "owners upload listing photos" ON storage.objects;
CREATE POLICY "owners upload listing photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='listing-photos' AND (storage.foldername(name))[1]=auth.uid()::text);
DROP POLICY IF EXISTS "owners delete listing photos" ON storage.objects;
CREATE POLICY "owners delete listing photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='listing-photos' AND (storage.foldername(name))[1]=auth.uid()::text);
