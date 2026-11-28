-- Sprint 4: Hybrid Bookings, Fixed Departures, and Online Payments (Wompi Colombia)
-- Run this migration in Supabase Dashboard SQL Editor (project yqrqebfflyhqmonjaiwg)

CREATE TABLE IF NOT EXISTS public.package_departures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id uuid NOT NULL REFERENCES public.travel_packages(id) ON DELETE CASCADE,
  departure_date date NOT NULL,
  return_date date,
  total_seats integer NOT NULL CHECK (total_seats > 0),
  booked_seats integer NOT NULL DEFAULT 0 CHECK (booked_seats >= 0 AND booked_seats <= total_seats),
  price_override_cop integer CHECK (price_override_cop IS NULL OR price_override_cop > 0),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'sold_out', 'cancelled')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (package_id, departure_date)
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code text NOT NULL UNIQUE,
  package_id uuid NOT NULL REFERENCES public.travel_packages(id) ON DELETE RESTRICT,
  departure_id uuid REFERENCES public.package_departures(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  client_name text NOT NULL,
  client_email text NOT NULL,
  client_phone text NOT NULL,
  client_document text,
  travelers_count integer NOT NULL DEFAULT 1 CHECK (travelers_count > 0),
  travel_date date,
  total_cop integer NOT NULL CHECK (total_cop > 0),
  deposit_cop integer NOT NULL CHECK (deposit_cop > 0 AND deposit_cop <= total_cop),
  amount_paid_cop integer NOT NULL DEFAULT 0 CHECK (amount_paid_cop >= 0),
  status text NOT NULL DEFAULT 'pending_deposit'
    CHECK (status IN ('pending_deposit', 'deposit_paid', 'paid_in_full', 'cancelled', 'refunded')),
  internal_notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'wompi'
    CHECK (provider IN ('wompi', 'manual_transfer', 'manual_cash')),
  provider_reference text NOT NULL UNIQUE,
  provider_transaction_id text,
  kind text NOT NULL CHECK (kind IN ('deposit', 'balance', 'full')),
  amount_cop integer NOT NULL CHECK (amount_cop > 0),
  currency text NOT NULL DEFAULT 'COP',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'declined', 'voided', 'error')),
  raw_webhook_payload jsonb,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_package_departures_pkg_date
  ON public.package_departures (package_id, departure_date)
  WHERE status = 'open';

CREATE INDEX IF NOT EXISTS idx_bookings_code
  ON public.bookings (booking_code)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_user_id
  ON public.bookings (user_id)
  WHERE user_id IS NOT NULL AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_status
  ON public.bookings (status, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_payments_booking_id
  ON public.payments (booking_id, created_at DESC);

-- Triggers for updated_at (reusing existing public.set_updated_at() if present)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'set_updated_at') THEN
    DROP TRIGGER IF EXISTS trg_package_departures_updated_at ON public.package_departures;
    CREATE TRIGGER trg_package_departures_updated_at
      BEFORE UPDATE ON public.package_departures
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

    DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
    CREATE TRIGGER trg_bookings_updated_at
      BEFORE UPDATE ON public.bookings
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- RLS
ALTER TABLE public.package_departures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Public can view open/sold_out departures of published packages
DROP POLICY IF EXISTS "Public read open departures" ON public.package_departures;
CREATE POLICY "Public read open departures"
  ON public.package_departures FOR SELECT
  TO anon, authenticated
  USING (
    status IN ('open', 'sold_out')
    AND EXISTS (
      SELECT 1 FROM public.travel_packages tp
      WHERE tp.id = package_departures.package_id
        AND tp.is_active = true
        AND tp.published_at IS NOT NULL
        AND tp.deleted_at IS NULL
    )
  );

-- Authenticated users can read their own bookings (never anon listing!)
DROP POLICY IF EXISTS "Users read own bookings" ON public.bookings;
CREATE POLICY "Users read own bookings"
  ON public.bookings FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Users read own booking payments" ON public.payments;
CREATE POLICY "Users read own booking payments"
  ON public.payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = payments.booking_id
        AND b.user_id = auth.uid()
        AND b.deleted_at IS NULL
    )
  );

-- Atomic seat reservation helper for Modalidad 2 fixed departures (only service_role)
CREATE OR REPLACE FUNCTION public.reserve_departure_seats(
  p_departure_id uuid,
  p_seats integer
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated integer;
BEGIN
  IF p_seats <= 0 THEN
    RETURN false;
  END IF;

  UPDATE public.package_departures
  SET
    booked_seats = booked_seats + p_seats,
    status = CASE
      WHEN booked_seats + p_seats >= total_seats THEN 'sold_out'
      ELSE 'open'
    END,
    updated_at = now()
  WHERE id = p_departure_id
    AND status = 'open'
    AND booked_seats + p_seats <= total_seats;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_departure_seats(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_departure_seats(uuid, integer) TO service_role;
