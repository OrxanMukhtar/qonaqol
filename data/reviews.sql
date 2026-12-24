-- Host-attested, one-use review invitations. No booking or payment flow is needed.
CREATE TABLE IF NOT EXISTS public.catalog_review_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id text NOT NULL REFERENCES public.catalog_listings(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  redeemed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  redeemed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.catalog_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id text NOT NULL REFERENCES public.catalog_listings(id) ON DELETE CASCADE,
  guest_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invite_id uuid NOT NULL UNIQUE REFERENCES public.catalog_review_invites(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL CHECK (char_length(body) BETWEEN 10 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(listing_id,guest_id)
);
ALTER TABLE public.catalog_review_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_reviews ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.catalog_review_invites TO authenticated;
GRANT SELECT ON public.catalog_reviews TO anon, authenticated;
DROP POLICY IF EXISTS "hosts invite reviews for own approved listings" ON public.catalog_review_invites;
CREATE POLICY "hosts invite reviews for own approved listings" ON public.catalog_review_invites
  FOR INSERT TO authenticated WITH CHECK (owner_id=auth.uid() AND EXISTS (
    SELECT 1 FROM public.catalog_listings l WHERE l.id=listing_id AND l.owner_id=auth.uid() AND l.status='approved'
  ));
DROP POLICY IF EXISTS "public reads reviews for approved listings" ON public.catalog_reviews;
CREATE POLICY "public reads reviews for approved listings" ON public.catalog_reviews
  FOR SELECT TO anon,authenticated USING (EXISTS (
    SELECT 1 FROM public.catalog_listings l WHERE l.id=listing_id AND l.status='approved'
  ));
CREATE OR REPLACE FUNCTION public.submit_catalog_review(p_token_hash text,p_rating smallint,p_body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_invite public.catalog_review_invites%ROWTYPE; v_id uuid;
BEGIN
  IF auth.uid() IS NULL OR coalesce(auth.jwt()->'user_metadata'->>'role','guest')='host' THEN
    RAISE EXCEPTION 'Qonaq hesabı ilə daxil olun';
  END IF;
  IF p_rating NOT BETWEEN 1 AND 5 OR char_length(trim(p_body)) NOT BETWEEN 10 AND 1000 THEN
    RAISE EXCEPTION 'Rəy məlumatları düzgün deyil';
  END IF;
  SELECT * INTO v_invite FROM public.catalog_review_invites
   WHERE token_hash=p_token_hash AND redeemed_at IS NULL AND expires_at>now()
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Kod yanlışdır, vaxtı bitib və ya artıq istifadə olunub'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.catalog_listings WHERE id=v_invite.listing_id AND status='approved') THEN
    RAISE EXCEPTION 'Elan artıq aktiv deyil';
  END IF;
  INSERT INTO public.catalog_reviews(listing_id,guest_id,invite_id,rating,body)
    VALUES(v_invite.listing_id,auth.uid(),v_invite.id,p_rating,trim(p_body)) RETURNING id INTO v_id;
  UPDATE public.catalog_review_invites SET redeemed_by=auth.uid(),redeemed_at=now() WHERE id=v_invite.id;
  RETURN v_id;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'Bu hesab artıq həmin ev üçün rəy yazıb';
END; $$;
REVOKE ALL ON FUNCTION public.submit_catalog_review(text,smallint,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_catalog_review(text,smallint,text) TO authenticated;
