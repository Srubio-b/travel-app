-- Sprint 2: Destination & Package SEO + Multimedia fields
ALTER TABLE public.destinations
  ADD COLUMN IF NOT EXISTS meta_title varchar(70),
  ADD COLUMN IF NOT EXISTS meta_description varchar(160),
  ADD COLUMN IF NOT EXISTS hero_image_url text,
  ADD COLUMN IF NOT EXISTS video_url text;

ALTER TABLE public.travel_packages
  ADD COLUMN IF NOT EXISTS meta_title varchar(70),
  ADD COLUMN IF NOT EXISTS meta_description varchar(160),
  ADD COLUMN IF NOT EXISTS video_url text;
