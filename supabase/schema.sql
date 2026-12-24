-- Apply in the Supabase SQL Editor to enable private, account-synced galleries.
BEGIN;

CREATE TABLE IF NOT EXISTS public.photo_strips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  share_slug text NOT NULL UNIQUE,
  template_id text NOT NULL,
  filter_name text NOT NULL DEFAULT 'Normal',
  caption_text text NOT NULL DEFAULT '',
  show_date boolean NOT NULL DEFAULT true,
  stickers_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_url text,
  gif_url text,
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT photo_strips_slug_format CHECK (share_slug ~ '^[a-zA-Z0-9_-]{12,80}$'),
  CONSTRAINT photo_strips_owner_required_for_private CHECK (is_public OR user_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS photo_strips_user_created_idx
  ON public.photo_strips (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS photo_strips_public_slug_idx
  ON public.photo_strips (share_slug) WHERE is_public = true;

ALTER TABLE public.photo_strips ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.photo_strips TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.photo_strips TO authenticated;

DROP POLICY IF EXISTS "Public strips are viewable by anyone" ON public.photo_strips;
DROP POLICY IF EXISTS "Owners can view their own strips" ON public.photo_strips;
DROP POLICY IF EXISTS "Owners can create their own strips" ON public.photo_strips;
DROP POLICY IF EXISTS "Owners can update their own strips" ON public.photo_strips;
DROP POLICY IF EXISTS "Owners can delete their own strips" ON public.photo_strips;
CREATE POLICY "Owners can view their own strips" ON public.photo_strips
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners can create their own strips" ON public.photo_strips
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners can update their own strips" ON public.photo_strips
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners can delete their own strips" ON public.photo_strips
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('photo-booth-strips', 'photo-booth-strips', false, 15728640, ARRAY['image/png', 'image/gif', 'image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
DROP POLICY IF EXISTS "Public can read shared photo booth files" ON storage.objects;
DROP POLICY IF EXISTS "Owners can read photo booth files" ON storage.objects;
DROP POLICY IF EXISTS "Owners can upload photo booth files" ON storage.objects;
DROP POLICY IF EXISTS "Owners can update photo booth files" ON storage.objects;
DROP POLICY IF EXISTS "Owners can delete photo booth files" ON storage.objects;
CREATE POLICY "Owners can read photo booth files" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'photo-booth-strips' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners can upload photo booth files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'photo-booth-strips' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners can update photo booth files" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'photo-booth-strips' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'photo-booth-strips' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners can delete photo booth files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'photo-booth-strips' AND (storage.foldername(name))[1] = auth.uid()::text);

COMMIT;
