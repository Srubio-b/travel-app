-- Sprint 3 (100%): Travel Guides (SEO Blog) + Package Flights Flag & Experience Tags

-- ── 1. Travel Guides table ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.travel_guides (
  id               uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  title            varchar(180) NOT NULL,
  slug             varchar(180) NOT NULL,
  excerpt          text         NOT NULL,
  content          text         NOT NULL,
  cover_image_url  text,
  destination_id   uuid         REFERENCES public.destinations(id) ON DELETE SET NULL,
  reading_time_min smallint     NOT NULL DEFAULT 4 CHECK (reading_time_min >= 1),
  meta_title       varchar(70),
  meta_description varchar(160),
  is_active        boolean      NOT NULL DEFAULT true,
  published_at     timestamptz,
  created_at       timestamptz  NOT NULL DEFAULT now(),
  updated_at       timestamptz  NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_travel_guides_slug_unique_active
  ON public.travel_guides (slug)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_travel_guides_published
  ON public.travel_guides (published_at DESC)
  WHERE is_active = true AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_travel_guides_destination_id
  ON public.travel_guides (destination_id)
  WHERE destination_id IS NOT NULL;

ALTER TABLE public.travel_guides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_published_travel_guides" ON public.travel_guides;
CREATE POLICY "anon_select_published_travel_guides"
  ON public.travel_guides
  FOR SELECT
  TO anon
  USING (
    is_active = true
    AND published_at IS NOT NULL
    AND published_at <= now()
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS "authenticated_select_published_travel_guides" ON public.travel_guides;
CREATE POLICY "authenticated_select_published_travel_guides"
  ON public.travel_guides
  FOR SELECT
  TO authenticated
  USING (
    is_active = true
    AND published_at IS NOT NULL
    AND published_at <= now()
    AND deleted_at IS NULL
  );

-- ── 2. Package Flights & Experience Tags ───────────────────────────────────
ALTER TABLE public.travel_packages
  ADD COLUMN IF NOT EXISTS includes_flights boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tags             text[]  NOT NULL DEFAULT '{}'::text[];

CREATE INDEX IF NOT EXISTS idx_travel_packages_tags
  ON public.travel_packages USING gin (tags);

CREATE INDEX IF NOT EXISTS idx_travel_packages_includes_flights
  ON public.travel_packages (includes_flights)
  WHERE is_active = true AND deleted_at IS NULL;
