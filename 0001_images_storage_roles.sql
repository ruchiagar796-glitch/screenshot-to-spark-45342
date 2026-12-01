-- EventEase migration 0001: self-hosted images, Supabase Storage uploads, display-name fix, role management.
-- Backward compatible and idempotent: no tables are dropped, no users or events are deleted.
-- Apply in the Supabase SQL Editor (or your migration pipeline) on the EXISTING project.

-- ---------------------------------------------------------------------------
-- 1. Images: replace the Lovable-hosted path allow-list with a safe pattern check
-- ---------------------------------------------------------------------------
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.events'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%image_url%'
  LOOP
    EXECUTE format('ALTER TABLE public.events DROP CONSTRAINT %I', c.conname);
  END LOOP;
END;
$$;

-- Existing rows keep their picture: map each old /__l5e/ asset to the bundled copy in /public/images.
UPDATE public.events SET image_url = CASE
  WHEN image_url LIKE '%eventease-tech.%'     THEN '/images/eventease-tech.svg'
  WHEN image_url LIKE '%eventease-music.%'    THEN '/images/eventease-music.svg'
  WHEN image_url LIKE '%eventease-culture.%'  THEN '/images/eventease-culture.svg'
  WHEN image_url LIKE '%eventease-sports.%'   THEN '/images/eventease-sports.svg'
  WHEN image_url LIKE '%eventease-workshop.%' THEN '/images/eventease-workshop.svg'
  ELSE '/images/eventease-hero.svg'
END
WHERE image_url LIKE '/__l5e/%';

-- Allowed values: bundled images, or a public object in the event-images Storage bucket.
ALTER TABLE public.events ADD CONSTRAINT events_image_url_check CHECK (
  image_url ~ '^/images/[A-Za-z0-9._-]+$'
  OR image_url ~ '^https://[A-Za-z0-9.-]+/storage/v1/object/public/event-images/[A-Za-z0-9._/-]+$'
);

-- ---------------------------------------------------------------------------
-- 2. Supabase Storage bucket for organizer uploads (public read, restricted write)
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('event-images', 'event-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = true, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Event images are publicly readable" ON storage.objects;
CREATE POLICY "Event images are publicly readable" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'event-images');

-- Organizers/admins may upload only into their own folder: <user-id>/<file>
DROP POLICY IF EXISTS "Organizers can upload event images to their folder" ON storage.objects;
CREATE POLICY "Organizers can upload event images to their folder" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'event-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND (
      (SELECT public.has_role((SELECT auth.uid()), 'organizer'::public.app_role))
      OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    )
  );

DROP POLICY IF EXISTS "Owners and admins can update event images" ON storage.objects;
CREATE POLICY "Owners and admins can update event images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'event-images' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))))
  WITH CHECK (bucket_id = 'event-images' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))));

DROP POLICY IF EXISTS "Owners and admins can delete event images" ON storage.objects;
CREATE POLICY "Owners and admins can delete event images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'event-images' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))));

-- ---------------------------------------------------------------------------
-- 3. Registration: honour the display name typed on the sign-up form
--    (the app sends metadata key "display_name"; the old trigger only read "full_name").
--    Existing profiles are NOT changed. The organizer-by-email logic is kept as it was.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_eventease_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  account_name text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    account_name := left(coalesce(
      nullif(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(NEW.email, ''), '@', 1), ''),
      'EventEase member'), 100);
    INSERT INTO public.profiles (id, display_name)
    VALUES (NEW.id, account_name)
    ON CONFLICT (id) DO NOTHING;
    IF NEW.email_confirmed_at IS NOT NULL AND lower(NEW.email) = 'ruchi796@gmail.com' THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'organizer'::public.app_role) ON CONFLICT DO NOTHING;
      UPDATE public.events SET organizer_id = NEW.id WHERE organizer_id IS NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.email_confirmed_at IS NOT NULL
    AND lower(NEW.email) = 'ruchi796@gmail.com'
    AND OLD.email_confirmed_at IS DISTINCT FROM NEW.email_confirmed_at THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'organizer'::public.app_role) ON CONFLICT DO NOTHING;
    UPDATE public.events SET organizer_id = NEW.id WHERE organizer_id IS NULL;
  END IF;
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Roles: attendee = signed-in user with no role. Organizer opt-in + admin-managed roles.
-- ---------------------------------------------------------------------------
-- Any signed-in user with a confirmed email may opt in to organizing events (remove this function
-- if you prefer organizers to be approved by an admin only).
CREATE OR REPLACE FUNCTION public.become_organizer()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Sign in first';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Confirm your email address first';
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'organizer'::public.app_role) ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.become_organizer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.become_organizer() TO authenticated;

-- Admin-only: grant or revoke a role by email. Call with supabase.rpc('admin_set_role', {...}).
CREATE OR REPLACE FUNCTION public.admin_set_role(target_email text, target_role public.app_role, make_member boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can change roles';
  END IF;
  SELECT id INTO target_id FROM auth.users WHERE lower(email) = lower(target_email);
  IF target_id IS NULL THEN
    RAISE EXCEPTION 'No user with that email';
  END IF;
  IF make_member THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (target_id, target_role) ON CONFLICT DO NOTHING;
  ELSE
    IF target_id = auth.uid() AND target_role = 'admin'::public.app_role THEN
      RAISE EXCEPTION 'You cannot remove your own admin role';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = target_id AND role = target_role;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_role(text, public.app_role, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_role(text, public.app_role, boolean) TO authenticated;

-- ---------------------------------------------------------------------------
-- ONE-TIME ADMIN BOOTSTRAP (run manually in the SQL Editor, replacing the email; do NOT commit your email):
--   INSERT INTO public.user_roles (user_id, role)
--   SELECT id, 'admin'::public.app_role FROM auth.users WHERE lower(email) = lower('YOU@example.com')
--   ON CONFLICT DO NOTHING;
-- ---------------------------------------------------------------------------
