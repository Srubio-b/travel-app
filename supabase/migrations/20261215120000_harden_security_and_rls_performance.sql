-- 1. Revoke public/anon/authenticated RPC execution on the internal event trigger function
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- 2. Optimize RLS initplan on bookings & payments by wrapping auth.uid() in a scalar SELECT
DROP POLICY IF EXISTS "Users read own bookings" ON public.bookings;
CREATE POLICY "Users read own bookings"
  ON public.bookings
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Users read own booking payments" ON public.payments;
CREATE POLICY "Users read own booking payments"
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.bookings b
      WHERE b.id = payments.booking_id
        AND b.user_id = (SELECT auth.uid())
        AND b.deleted_at IS NULL
    )
  );

-- 3. Add covering B-tree indexes for all 4 unindexed foreign keys
CREATE INDEX IF NOT EXISTS idx_bookings_created_by ON public.bookings (created_by);
CREATE INDEX IF NOT EXISTS idx_bookings_departure_id ON public.bookings (departure_id);
CREATE INDEX IF NOT EXISTS idx_bookings_package_id ON public.bookings (package_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON public.user_roles (role_id);
