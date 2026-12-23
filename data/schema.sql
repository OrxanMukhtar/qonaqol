CREATE TABLE IF NOT EXISTS catalog_listings (
  id text PRIMARY KEY,
  document jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
