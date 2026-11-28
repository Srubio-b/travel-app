-- Sprint 3: Providers, Package Itinerary/Validity/Seasonality, WhatsApp Analytics, and Trip Statuses

-- ── 1. Providers table (admin-only via service_role) ────────────────────────
CREATE TABLE IF NOT EXISTS public.providers (
  id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  name           varchar(160) NOT NULL,
  contact_name   varchar(120),
  contact_email  varchar(255),
  contact_phone  varchar(40),
  website_url    text,
  commission_pct numeric(5,2) CHECK (commission_pct IS NULL OR (commission_pct >= 0 AND commission_pct <= 100)),
  notes          text,
  is_active      boolean      NOT NULL DEFAULT true,
  created_at     timestamptz  NOT NULL DEFAULT now(),
  updated_at     timestamptz  NOT NULL DEFAULT now(),
  deleted_at     timestamptz
);

ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_providers_active
  ON public.providers (is_active)
  WHERE deleted_at IS NULL;

-- ── 2. Travel Packages extensions (provider link, validity, seasonality, itinerary) ─
ALTER TABLE public.travel_packages
  ADD COLUMN IF NOT EXISTS provider_id     uuid         REFERENCES public.providers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS departure_city  varchar(120),
  ADD COLUMN IF NOT EXISTS season_label    varchar(120),
  ADD COLUMN IF NOT EXISTS valid_from      date,
  ADD COLUMN IF NOT EXISTS valid_until     date,
  ADD COLUMN IF NOT EXISTS min_travelers   smallint     NOT NULL DEFAULT 1 CHECK (min_travelers >= 1),
  ADD COLUMN IF NOT EXISTS itinerary       jsonb        NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_travel_packages_provider_id
  ON public.travel_packages (provider_id)
  WHERE provider_id IS NOT NULL;

-- ── 3. WhatsApp Click Analytics table ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.whatsapp_events (
  id               uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type       varchar(40)  NOT NULL DEFAULT 'whatsapp_click',
  source           varchar(80)  NOT NULL,
  locale           varchar(10)  NOT NULL DEFAULT 'es',
  package_id       uuid         REFERENCES public.travel_packages(id) ON DELETE SET NULL,
  package_slug     varchar(255),
  destination_slug varchar(255),
  page_path        text,
  created_at       timestamptz  NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_events ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_whatsapp_events_created_at
  ON public.whatsapp_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_whatsapp_events_package_id
  ON public.whatsapp_events (package_id)
  WHERE package_id IS NOT NULL;

-- ── 4. Update client_trips status check constraint ──────────────────────────
ALTER TABLE public.client_trips DROP CONSTRAINT IF EXISTS client_trips_status_check;
ALTER TABLE public.client_trips
  ADD CONSTRAINT client_trips_status_check
  CHECK (status::text = ANY (ARRAY['upcoming', 'confirmed', 'completed', 'cancelled']::text[]));
