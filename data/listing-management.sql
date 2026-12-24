-- Owner editing/deletion and moderator deletion for catalog listings.
GRANT UPDATE (document), DELETE ON public.catalog_listings TO authenticated;

DROP POLICY IF EXISTS "hosts manage own listing documents" ON public.catalog_listings;
CREATE POLICY "hosts manage own listing documents" ON public.catalog_listings
  FOR UPDATE TO authenticated
  USING (owner_id=auth.uid() AND auth.jwt()->'user_metadata'->>'role'='host')
  WITH CHECK (owner_id=auth.uid() AND auth.jwt()->'user_metadata'->>'role'='host');

DROP POLICY IF EXISTS "hosts delete own listings" ON public.catalog_listings;
CREATE POLICY "hosts delete own listings" ON public.catalog_listings
  FOR DELETE TO authenticated USING (owner_id=auth.uid() AND auth.jwt()->'user_metadata'->>'role'='host');

DROP POLICY IF EXISTS "moderators delete listings" ON public.catalog_listings;
CREATE POLICY "moderators delete listings" ON public.catalog_listings
  FOR DELETE TO authenticated USING (EXISTS (
    SELECT 1 FROM public.catalog_moderators m WHERE m.user_id=auth.uid()
  ));
