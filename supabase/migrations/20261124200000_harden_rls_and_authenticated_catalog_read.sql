-- 1. Enable RLS on public.roles and allow authenticated users to read role names (needed for user_roles join)
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_select_roles" ON public.roles;
CREATE POLICY "authenticated_select_roles"
  ON public.roles
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. Revoke direct RPC execute on SECURITY DEFINER trigger functions from public/anon/authenticated
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- 3. Allow authenticated users (clients & admins) to read active/published catalog rows
DROP POLICY IF EXISTS "authenticated_select_active_destinations" ON public.destinations;
CREATE POLICY "authenticated_select_active_destinations"
  ON public.destinations
  FOR SELECT
  TO authenticated
  USING ((is_active = true) AND (deleted_at IS NULL));

DROP POLICY IF EXISTS "authenticated_select_published_travel_packages" ON public.travel_packages;
CREATE POLICY "authenticated_select_published_travel_packages"
  ON public.travel_packages
  FOR SELECT
  TO authenticated
  USING (
    (is_active = true)
    AND (published_at IS NOT NULL)
    AND (published_at <= now())
    AND (deleted_at IS NULL)
  );

DROP POLICY IF EXISTS "authenticated_select_package_destinations" ON public.package_destinations;
CREATE POLICY "authenticated_select_package_destinations"
  ON public.package_destinations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.travel_packages tp
      WHERE tp.id = package_destinations.package_id
        AND tp.is_active = true
        AND tp.published_at IS NOT NULL
        AND tp.published_at <= now()
        AND tp.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS "authenticated_select_package_images" ON public.package_images;
CREATE POLICY "authenticated_select_package_images"
  ON public.package_images
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.travel_packages tp
      WHERE tp.id = package_images.package_id
        AND tp.is_active = true
        AND tp.published_at IS NOT NULL
        AND tp.published_at <= now()
        AND tp.deleted_at IS NULL
    )
  );

-- 4. Prevent clients from self-inserting or modifying client_trips rows (read-only for clients)
DROP POLICY IF EXISTS "client_trips_user_insert_own" ON public.client_trips;
DROP POLICY IF EXISTS "client_trips_user_update_own" ON public.client_trips;

-- 5. Replace full-table UNIQUE(slug) constraints with partial unique indexes so soft-deleted slugs can be reused
ALTER TABLE public.destinations DROP CONSTRAINT IF EXISTS destinations_slug_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_destinations_slug_unique_active
  ON public.destinations (slug)
  WHERE deleted_at IS NULL;

ALTER TABLE public.travel_packages DROP CONSTRAINT IF EXISTS travel_packages_slug_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_travel_packages_slug_unique_active
  ON public.travel_packages (slug)
  WHERE deleted_at IS NULL;

-- 6. Add missing foreign key indexes
CREATE INDEX IF NOT EXISTS idx_client_trips_client_id ON public.client_trips (client_id);
CREATE INDEX IF NOT EXISTS idx_client_trips_package_id ON public.client_trips (package_id);
CREATE INDEX IF NOT EXISTS idx_referral_codes_client_id ON public.referral_codes (client_id);

-- 7. Allow authenticated users to delete their own replaced avatars in storage
DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;
CREATE POLICY "avatars_delete_own"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    (bucket_id = 'avatars')
    AND ((storage.foldername(name))[1] = (auth.uid())::text)
  );
