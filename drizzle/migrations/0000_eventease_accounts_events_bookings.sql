CREATE TYPE public.app_role AS ENUM ('organizer', 'admin');
GRANT USAGE ON TYPE public.app_role TO authenticated, service_role;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

CREATE TABLE public.user_roles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.events (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
  category text NOT NULL CHECK (category IN ('Technology', 'Music', 'Education', 'Sports', 'Business', 'Cultural Events')),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 20 AND 4000),
  event_date date NOT NULL,
  event_time text NOT NULL CHECK (char_length(btrim(event_time)) BETWEEN 1 AND 40),
  location text NOT NULL CHECK (char_length(btrim(location)) BETWEEN 2 AND 120),
  venue text NOT NULL CHECK (char_length(btrim(venue)) BETWEEN 2 AND 160),
  price numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  capacity integer NOT NULL CHECK (capacity > 0),
  registered_count integer NOT NULL DEFAULT 0 CHECK (registered_count >= 0 AND registered_count <= capacity),
  organizer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  organizer_name text NOT NULL CHECK (char_length(btrim(organizer_name)) BETWEEN 1 AND 100),
  organizer_role text NOT NULL DEFAULT 'Event Organizer' CHECK (char_length(organizer_role) <= 120),
  image_url text NOT NULL CHECK (image_url IN (
    '/__l5e/assets-v1/8868bbe8-2a16-44d1-b201-9eb9b53784d5/eventease-hero.png',
    '/__l5e/assets-v1/92524ff2-c861-4142-8dbe-6179f10130e1/eventease-tech.png',
    '/__l5e/assets-v1/5567c01a-cb05-4c35-8412-f559ec4f8cef/eventease-music.png',
    '/__l5e/assets-v1/16155392-0754-41f8-8599-f204f1508e71/eventease-culture.png',
    '/__l5e/assets-v1/fa508834-ccec-4b2e-b0a7-115e43be0057/eventease-sports.png',
    '/__l5e/assets-v1/ae9b15ea-1e0d-4521-9cdd-26e4a7769f58/eventease-workshop.png'
  )),
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_registered_count_within_capacity CHECK (registered_count <= capacity)
);
GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Events are publicly viewable" ON public.events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Organizers can create their own events" ON public.events FOR INSERT TO authenticated WITH CHECK (
  organizer_id = (SELECT auth.uid())
  AND ((SELECT public.has_role((SELECT auth.uid()), 'organizer'::public.app_role)) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
);
CREATE POLICY "Organizers can update their own events" ON public.events FOR UPDATE TO authenticated USING (
  (organizer_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'organizer'::public.app_role)))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
) WITH CHECK (
  (organizer_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'organizer'::public.app_role)))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
);
CREATE POLICY "Organizers can delete their own events" ON public.events FOR DELETE TO authenticated USING (
  (organizer_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'organizer'::public.app_role)))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
);
CREATE INDEX events_event_date_idx ON public.events (event_date, id);
CREATE INDEX events_category_event_date_idx ON public.events (category, event_date);
CREATE INDEX events_location_idx ON public.events (location);
CREATE INDEX events_organizer_id_idx ON public.events (organizer_id);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attendee_name text NOT NULL DEFAULT 'EventEase attendee' CHECK (char_length(btrim(attendee_name)) BETWEEN 1 AND 100),
  ticket_price numeric(10,2) NOT NULL DEFAULT 0 CHECK (ticket_price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Attendees and event organizers can read bookings" ON public.bookings FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.events AS event_row
    WHERE event_row.id = bookings.event_id AND event_row.organizer_id = (SELECT auth.uid())
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
);
CREATE POLICY "Attendees can book for themselves" ON public.bookings FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Attendees and event organizers can cancel bookings" ON public.bookings FOR DELETE TO authenticated USING (
  user_id = (SELECT auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.events AS event_row
    WHERE event_row.id = bookings.event_id AND event_row.organizer_id = (SELECT auth.uid())
  )
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
);
CREATE INDEX bookings_user_created_at_idx ON public.bookings (user_id, created_at DESC);
CREATE INDEX bookings_event_id_idx ON public.bookings (event_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER events_set_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.set_event_organizer_name()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.organizer_id IS NOT NULL THEN
    SELECT display_name INTO NEW.organizer_name FROM public.profiles WHERE id = NEW.organizer_id;
    IF NEW.organizer_name IS NULL THEN
      RAISE EXCEPTION 'Organizer profile was not found';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_event_organizer_name() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER events_set_organizer_name BEFORE INSERT OR UPDATE OF organizer_id ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_event_organizer_name();

CREATE OR REPLACE FUNCTION public.prepare_eventease_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  event_capacity integer;
  event_registered_count integer;
  event_date_value date;
  event_price numeric(10,2);
  profile_name text;
BEGIN
  SELECT capacity, registered_count, event_date, price
  INTO event_capacity, event_registered_count, event_date_value, event_price
  FROM public.events WHERE id = NEW.event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found';
  END IF;
  IF event_date_value < CURRENT_DATE THEN
    RAISE EXCEPTION 'Bookings are closed for past events';
  END IF;
  IF event_registered_count >= event_capacity THEN
    RAISE EXCEPTION 'This event is sold out';
  END IF;
  SELECT display_name INTO profile_name FROM public.profiles WHERE id = NEW.user_id;
  IF profile_name IS NULL THEN
    RAISE EXCEPTION 'Attendee profile was not found';
  END IF;
  NEW.attendee_name := profile_name;
  NEW.ticket_price := event_price;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.prepare_eventease_booking() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER bookings_prepare BEFORE INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.prepare_eventease_booking();

CREATE OR REPLACE FUNCTION public.sync_eventease_booking_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.events SET registered_count = registered_count + 1 WHERE id = NEW.event_id;
    RETURN NEW;
  END IF;
  UPDATE public.events SET registered_count = GREATEST(registered_count - 1, 0) WHERE id = OLD.event_id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_eventease_booking_count() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER bookings_update_event_count AFTER INSERT OR DELETE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.sync_eventease_booking_count();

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
    account_name := left(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''), nullif(split_part(coalesce(NEW.email, ''), '@', 1), ''), 'EventEase member'), 100);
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
REVOKE ALL ON FUNCTION public.handle_eventease_auth_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER eventease_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_eventease_auth_user();
CREATE TRIGGER eventease_auth_user_confirmed AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_eventease_auth_user();

INSERT INTO public.events (id, title, category, description, event_date, event_time, location, venue, price, capacity, registered_count, organizer_name, organizer_role, image_url, featured) VALUES
('future-forward-summit', 'Future Forward Summit', 'Technology', 'A day for curious minds shaping what comes next. Meet product thinkers, creative technologists, and founders for sharp talks, practical sessions, and new connections.', '2026-12-12', '09:00 AM', 'San Francisco, CA', 'The Midway', 45, 420, 0, 'Nora Patel', 'Community Director, Northstar Labs', '/__l5e/assets-v1/92524ff2-c861-4142-8dbe-6179f10130e1/eventease-tech.png', true),
('afterglow-sessions', 'Afterglow Sessions', 'Music', 'An open-air evening of live indie sets, warm lights, and a crowd that came to discover their next favorite band.', '2026-12-18', '06:30 PM', 'Austin, TX', 'The Long Center Lawn', 32, 1100, 0, 'Eli Monroe', 'Festival Producer, Sunday Sound', '/__l5e/assets-v1/5567c01a-cb05-4c35-8412-f559ec4f8cef/eventease-music.png', true),
('designing-for-tomorrow', 'Designing for Tomorrow', 'Education', 'A hands-on workshop about building thoughtful digital products, with guided exercises and plenty of room to share work in progress.', '2027-01-09', '10:00 AM', 'Brooklyn, NY', 'Greenpoint Works', 18, 80, 0, 'Maya Chen', 'Design Educator, Open Studio', '/__l5e/assets-v1/ae9b15ea-1e0d-4521-9cdd-26e4a7769f58/eventease-workshop.png', true),
('city-at-first-light', 'City at First Light 10K', 'Sports', 'Start your weekend with a scenic 10K through the city, then stay for coffee, music, and a lively finish-line village.', '2027-01-17', '07:00 AM', 'Chicago, IL', 'Grant Park', 25, 1500, 0, 'Jordan Brooks', 'Race Director, Miles Together', '/__l5e/assets-v1/fa508834-ccec-4b2e-b0a7-115e43be0057/eventease-sports.png', true),
('founders-table', 'The Founders’ Table', 'Business', 'An intimate evening for people building their first big idea. Honest conversations, thoughtful introductions, and a shared dinner.', '2027-01-23', '06:00 PM', 'Seattle, WA', 'The Collective', 20, 110, 0, 'Sam Rivera', 'Founder, Common Room', '/__l5e/assets-v1/ae9b15ea-1e0d-4521-9cdd-26e4a7769f58/eventease-workshop.png', true),
('open-doors-gallery-night', 'Open Doors: Gallery Night', 'Cultural Events', 'A late-night wander through new work by local artists, with small performances, studio conversations, and a welcoming gallery bar.', '2027-02-05', '05:30 PM', 'Los Angeles, CA', 'Hauser & Wirth', 0, 300, 0, 'Avery Kim', 'Programs Lead, Eastside Arts', '/__l5e/assets-v1/16155392-0754-41f8-8599-f204f1508e71/eventease-culture.png', true),
('signals-and-stories', 'Signals & Stories: AI in Practice', 'Technology', 'A friendly, jargon-light look at the real ways teams are using AI today, featuring demos and candid conversations with makers.', '2027-02-14', '01:00 PM', 'Boston, MA', 'District Hall', 15, 240, 0, 'Nora Patel', 'Community Director, Northstar Labs', '/__l5e/assets-v1/8868bbe8-2a16-44d1-b201-9eb9b53784d5/eventease-hero.png', false),
('jazz-after-hours', 'Jazz After Hours', 'Music', 'A close-up listening room for soulful sets, great company, and the kind of music that makes the rest of the week disappear.', '2027-02-20', '08:00 PM', 'New Orleans, LA', 'The Civic Theatre', 28, 190, 0, 'Eli Monroe', 'Festival Producer, Sunday Sound', '/__l5e/assets-v1/5567c01a-cb05-4c35-8412-f559ec4f8cef/eventease-music.png', false),
('learn-in-public', 'Learn in Public: Maker Day', 'Education', 'A free day of small workshops where learners and makers trade skills, ask better questions, and leave with something they made.', '2027-03-06', '11:00 AM', 'Portland, OR', 'PNCA Commons', 0, 160, 0, 'Maya Chen', 'Design Educator, Open Studio', '/__l5e/assets-v1/ae9b15ea-1e0d-4521-9cdd-26e4a7769f58/eventease-workshop.png', false),
('weekend-on-wheels', 'Weekend on Wheels', 'Sports', 'A relaxed city ride built for every pace. Roll out together, take in the waterfront, and finish with a celebratory brunch.', '2027-03-13', '08:30 AM', 'Denver, CO', 'Confluence Park', 12, 500, 0, 'Jordan Brooks', 'Race Director, Miles Together', '/__l5e/assets-v1/fa508834-ccec-4b2e-b0a7-115e43be0057/eventease-sports.png', false),
('women-who-make', 'Women Who Make: Spring Forum', 'Business', 'A generous, practical forum for women leading creative teams, growing companies, and opening doors for the people coming next.', '2027-03-20', '09:30 AM', 'Atlanta, GA', 'Ponce City Market', 35, 260, 0, 'Sam Rivera', 'Founder, Common Room', '/__l5e/assets-v1/ae9b15ea-1e0d-4521-9cdd-26e4a7769f58/eventease-workshop.png', false),
('slow-sunday-sessions', 'Slow Sunday Sessions', 'Music', 'A laid-back afternoon of acoustic music, thoughtful food, and space to catch up with friends in a garden setting.', '2027-04-04', '02:00 PM', 'Nashville, TN', 'The Grove', 22, 350, 0, 'Eli Monroe', 'Festival Producer, Sunday Sound', '/__l5e/assets-v1/5567c01a-cb05-4c35-8412-f559ec4f8cef/eventease-music.png', false),
('culture-in-motion', 'Culture in Motion', 'Cultural Events', 'A bright, welcoming celebration of art, food, and stories from across the neighborhood, created with the people who call it home.', '2027-04-16', '12:00 PM', 'Philadelphia, PA', 'Rail Park', 0, 900, 0, 'Avery Kim', 'Programs Lead, Eastside Arts', '/__l5e/assets-v1/16155392-0754-41f8-8599-f204f1508e71/eventease-culture.png', false),
('product-people-night', 'Product People Night', 'Technology', 'A relaxed gathering for product builders to swap lessons, meet collaborators, and talk about how to make technology feel more human.', '2027-04-22', '06:00 PM', 'San Diego, CA', 'The New Children''s Museum', 10, 180, 0, 'Nora Patel', 'Community Director, Northstar Labs', '/__l5e/assets-v1/92524ff2-c861-4142-8dbe-6179f10130e1/eventease-tech.png', false),
('community-run-club', 'Community Run Club: Spring Loop', 'Sports', 'A no-pressure group run with route options for new runners and regulars, followed by a fresh pastry and a well-earned chat.', '2027-05-01', '08:00 AM', 'Washington, DC', 'The Wharf', 0, 220, 0, 'Jordan Brooks', 'Race Director, Miles Together', '/__l5e/assets-v1/fa508834-ccec-4b2e-b0a7-115e43be0057/eventease-sports.png', false);

DO $$
DECLARE
  confirmed_user record;
  account_name text;
BEGIN
  FOR confirmed_user IN SELECT id, email, raw_user_meta_data FROM auth.users WHERE lower(email) = 'ruchi796@gmail.com' AND email_confirmed_at IS NOT NULL LOOP
    account_name := left(coalesce(nullif(btrim(confirmed_user.raw_user_meta_data ->> 'full_name'), ''), nullif(split_part(coalesce(confirmed_user.email, ''), '@', 1), ''), 'EventEase member'), 100);
    INSERT INTO public.profiles (id, display_name) VALUES (confirmed_user.id, account_name) ON CONFLICT (id) DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (confirmed_user.id, 'organizer'::public.app_role) ON CONFLICT DO NOTHING;
    UPDATE public.events SET organizer_id = confirmed_user.id WHERE organizer_id IS NULL;
  END LOOP;
END;
$$;