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
      'EventEase member'
    ), 100);

    INSERT INTO public.profiles (id, display_name)
    VALUES (NEW.id, account_name)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'attendee'::public.app_role)
    ON CONFLICT DO NOTHING;

    IF NEW.email_confirmed_at IS NOT NULL AND lower(coalesce(NEW.email, '')) = 'ruchi796@gmail.com' THEN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, 'organizer'::public.app_role)
      ON CONFLICT DO NOTHING;
      UPDATE public.events SET organizer_id = NEW.id WHERE organizer_id IS NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.email_confirmed_at IS NOT NULL
    AND lower(coalesce(NEW.email, '')) = 'ruchi796@gmail.com'
    AND OLD.email_confirmed_at IS DISTINCT FROM NEW.email_confirmed_at THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'attendee'::public.app_role)
    ON CONFLICT DO NOTHING;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'organizer'::public.app_role)
    ON CONFLICT DO NOTHING;
    UPDATE public.events SET organizer_id = NEW.id WHERE organizer_id IS NULL;
  END IF;
  RETURN NEW;
END;
$$;

INSERT INTO public.profiles (id, display_name)
SELECT u.id, left(coalesce(
  nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
  nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
  nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
  'EventEase member'
), 100)
FROM auth.users AS u
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'attendee'::public.app_role
FROM auth.users AS u
ON CONFLICT DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'organizer'::public.app_role
FROM auth.users AS u
WHERE lower(coalesce(u.email, '')) = 'ruchi796@gmail.com'
  AND u.email_confirmed_at IS NOT NULL
ON CONFLICT DO NOTHING;

UPDATE public.events AS e
SET organizer_id = u.id
FROM auth.users AS u
WHERE lower(coalesce(u.email, '')) = 'ruchi796@gmail.com'
  AND u.email_confirmed_at IS NOT NULL
  AND e.organizer_id IS NULL;