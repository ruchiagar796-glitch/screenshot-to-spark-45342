import culturePhoto from "@/assets/eventease-culture.png.asset.json";
import heroPhoto from "@/assets/eventease-hero.png.asset.json";
import musicPhoto from "@/assets/eventease-music.png.asset.json";
import sportsPhoto from "@/assets/eventease-sports.png.asset.json";
import techPhoto from "@/assets/eventease-tech.png.asset.json";
import workshopPhoto from "@/assets/eventease-workshop.png.asset.json";

export const EVENT_CATEGORIES = [
  "Technology",
  "Music",
  "Education",
  "Sports",
  "Business",
  "Cultural Events",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type EventItem = {
  id: string;
  title: string;
  category: EventCategory;
  description: string;
  date: string;
  time: string;
  location: string;
  venue: string;
  price: number;
  capacity: number;
  registeredCount: number;
  organizer: string;
  organizerRole: string;
  organizerId?: string;
  image: string;
  featured?: boolean;
};

export type EventDraft = Pick<
  EventItem,
  "title" | "category" | "description" | "date" | "time" | "location" | "venue" | "price" | "capacity" | "image" | "featured"
>;

export type EventFilters = {
  query?: string;
  category?: string;
  location?: string;
  price?: "all" | "free" | "paid";
  sort?: "soonest" | "latest";
};

const photos = {
  hero: heroPhoto.url,
  tech: techPhoto.url,
  music: musicPhoto.url,
  culture: culturePhoto.url,
  sports: sportsPhoto.url,
  workshop: workshopPhoto.url,
};

export const DEFAULT_EVENT_IMAGE = photos.hero;
export const EVENT_HERO_IMAGE = photos.hero;

export const SEED_EVENTS: EventItem[] = [
  {
    id: "future-forward-summit",
    title: "Future Forward Summit",
    category: "Technology",
    description: "A day for curious minds shaping what comes next. Meet product thinkers, creative technologists, and founders for sharp talks, practical sessions, and new connections.",
    date: "2026-12-12",
    time: "09:00 AM",
    location: "San Francisco, CA",
    venue: "The Midway",
    price: 45,
    capacity: 420,
    registeredCount: 286,
    organizer: "Nora Patel",
    organizerRole: "Community Director, Northstar Labs",
    image: photos.tech,
    featured: true,
  },
  {
    id: "afterglow-sessions",
    title: "Afterglow Sessions",
    category: "Music",
    description: "An open-air evening of live indie sets, warm lights, and a crowd that came to discover their next favorite band.",
    date: "2026-12-18",
    time: "06:30 PM",
    location: "Austin, TX",
    venue: "The Long Center Lawn",
    price: 32,
    capacity: 1100,
    registeredCount: 722,
    organizer: "Eli Monroe",
    organizerRole: "Festival Producer, Sunday Sound",
    image: photos.music,
    featured: true,
  },
  {
    id: "designing-for-tomorrow",
    title: "Designing for Tomorrow",
    category: "Education",
    description: "A hands-on workshop about building thoughtful digital products, with guided exercises and plenty of room to share work in progress.",
    date: "2027-01-09",
    time: "10:00 AM",
    location: "Brooklyn, NY",
    venue: "Greenpoint Works",
    price: 18,
    capacity: 80,
    registeredCount: 41,
    organizer: "Maya Chen",
    organizerRole: "Design Educator, Open Studio",
    image: photos.workshop,
    featured: true,
  },
  {
    id: "city-at-first-light",
    title: "City at First Light 10K",
    category: "Sports",
    description: "Start your weekend with a scenic 10K through the city, then stay for coffee, music, and a lively finish-line village.",
    date: "2027-01-17",
    time: "07:00 AM",
    location: "Chicago, IL",
    venue: "Grant Park",
    price: 25,
    capacity: 1500,
    registeredCount: 1136,
    organizer: "Jordan Brooks",
    organizerRole: "Race Director, Miles Together",
    image: photos.sports,
    featured: true,
  },
  {
    id: "founders-table",
    title: "The Founders’ Table",
    category: "Business",
    description: "An intimate evening for people building their first big idea. Honest conversations, thoughtful introductions, and a shared dinner.",
    date: "2027-01-23",
    time: "06:00 PM",
    location: "Seattle, WA",
    venue: "The Collective",
    price: 20,
    capacity: 110,
    registeredCount: 78,
    organizer: "Sam Rivera",
    organizerRole: "Founder, Common Room",
    image: photos.workshop,
    featured: true,
  },
  {
    id: "open-doors-gallery-night",
    title: "Open Doors: Gallery Night",
    category: "Cultural Events",
    description: "A late-night wander through new work by local artists, with small performances, studio conversations, and a welcoming gallery bar.",
    date: "2027-02-05",
    time: "05:30 PM",
    location: "Los Angeles, CA",
    venue: "Hauser & Wirth",
    price: 0,
    capacity: 300,
    registeredCount: 196,
    organizer: "Avery Kim",
    organizerRole: "Programs Lead, Eastside Arts",
    image: photos.culture,
    featured: true,
  },
  {
    id: "signals-and-stories",
    title: "Signals & Stories: AI in Practice",
    category: "Technology",
    description: "A friendly, jargon-light look at the real ways teams are using AI today, featuring demos and candid conversations with makers.",
    date: "2027-02-14",
    time: "01:00 PM",
    location: "Boston, MA",
    venue: "District Hall",
    price: 15,
    capacity: 240,
    registeredCount: 136,
    organizer: "Nora Patel",
    organizerRole: "Community Director, Northstar Labs",
    image: photos.hero,
  },
  {
    id: "jazz-after-hours",
    title: "Jazz After Hours",
    category: "Music",
    description: "A close-up listening room for soulful sets, great company, and the kind of music that makes the rest of the week disappear.",
    date: "2027-02-20",
    time: "08:00 PM",
    location: "New Orleans, LA",
    venue: "The Civic Theatre",
    price: 28,
    capacity: 190,
    registeredCount: 151,
    organizer: "Eli Monroe",
    organizerRole: "Festival Producer, Sunday Sound",
    image: photos.music,
  },
  {
    id: "learn-in-public",
    title: "Learn in Public: Maker Day",
    category: "Education",
    description: "A free day of small workshops where learners and makers trade skills, ask better questions, and leave with something they made.",
    date: "2027-03-06",
    time: "11:00 AM",
    location: "Portland, OR",
    venue: "PNCA Commons",
    price: 0,
    capacity: 160,
    registeredCount: 92,
    organizer: "Maya Chen",
    organizerRole: "Design Educator, Open Studio",
    image: photos.workshop,
  },
  {
    id: "weekend-on-wheels",
    title: "Weekend on Wheels",
    category: "Sports",
    description: "A relaxed city ride built for every pace. Roll out together, take in the waterfront, and finish with a celebratory brunch.",
    date: "2027-03-13",
    time: "08:30 AM",
    location: "Denver, CO",
    venue: "Confluence Park",
    price: 12,
    capacity: 500,
    registeredCount: 302,
    organizer: "Jordan Brooks",
    organizerRole: "Race Director, Miles Together",
    image: photos.sports,
  },
  {
    id: "women-who-make",
    title: "Women Who Make: Spring Forum",
    category: "Business",
    description: "A generous, practical forum for women leading creative teams, growing companies, and opening doors for the people coming next.",
    date: "2027-03-20",
    time: "09:30 AM",
    location: "Atlanta, GA",
    venue: "Ponce City Market",
    price: 35,
    capacity: 260,
    registeredCount: 208,
    organizer: "Sam Rivera",
    organizerRole: "Founder, Common Room",
    image: photos.workshop,
  },
  {
    id: "slow-sunday-sessions",
    title: "Slow Sunday Sessions",
    category: "Music",
    description: "A laid-back afternoon of acoustic music, thoughtful food, and space to catch up with friends in a garden setting.",
    date: "2027-04-04",
    time: "02:00 PM",
    location: "Nashville, TN",
    venue: "The Grove",
    price: 22,
    capacity: 350,
    registeredCount: 124,
    organizer: "Eli Monroe",
    organizerRole: "Festival Producer, Sunday Sound",
    image: photos.music,
  },
  {
    id: "culture-in-motion",
    title: "Culture in Motion",
    category: "Cultural Events",
    description: "A bright, welcoming celebration of art, food, and stories from across the neighborhood, created with the people who call it home.",
    date: "2027-04-16",
    time: "12:00 PM",
    location: "Philadelphia, PA",
    venue: "Rail Park",
    price: 0,
    capacity: 900,
    registeredCount: 521,
    organizer: "Avery Kim",
    organizerRole: "Programs Lead, Eastside Arts",
    image: photos.culture,
  },
  {
    id: "product-people-night",
    title: "Product People Night",
    category: "Technology",
    description: "A relaxed gathering for product builders to swap lessons, meet collaborators, and talk about how to make technology feel more human.",
    date: "2027-04-22",
    time: "06:00 PM",
    location: "San Diego, CA",
    venue: "The New Children's Museum",
    price: 10,
    capacity: 180,
    registeredCount: 96,
    organizer: "Nora Patel",
    organizerRole: "Community Director, Northstar Labs",
    image: photos.tech,
  },
  {
    id: "community-run-club",
    title: "Community Run Club: Spring Loop",
    category: "Sports",
    description: "A no-pressure group run with route options for new runners and regulars, followed by a fresh pastry and a well-earned chat.",
    date: "2027-05-01",
    time: "08:00 AM",
    location: "Washington, DC",
    venue: "The Wharf",
    price: 0,
    capacity: 220,
    registeredCount: 93,
    organizer: "Jordan Brooks",
    organizerRole: "Race Director, Miles Together",
    image: photos.sports,
  },
];

export function filterEvents(events: EventItem[], filters: EventFilters = {}): EventItem[] {
  const query = filters.query?.trim().toLocaleLowerCase() ?? "";
  const results = events.filter((event) => {
    const matchesQuery =
      query.length === 0 ||
      [event.title, event.category, event.description, event.location, event.venue]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query);
    const matchesCategory = !filters.category || filters.category === "all" || event.category === filters.category;
    const matchesLocation =
      !filters.location ||
      filters.location === "all" ||
      event.location.toLocaleLowerCase().includes(filters.location.toLocaleLowerCase());
    const matchesPrice =
      !filters.price ||
      filters.price === "all" ||
      (filters.price === "free" ? event.price === 0 : event.price > 0);

    return matchesQuery && matchesCategory && matchesLocation && matchesPrice;
  });

  return results.sort((first, second) => {
    const order = first.date.localeCompare(second.date);
    return filters.sort === "latest" ? -order : order;
  });
}

export function eventLocations(events: EventItem[]): string[] {
  return [...new Set(events.map((event) => event.location))].sort((a, b) => a.localeCompare(b));
}

export function formatEventDate(date: string, options: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${date}T12:00:00Z`));
}

export function formatPrice(price: number): string {
  return price === 0 ? "Free" : `$${price}`;
}

export function registerEvent(
  events: EventItem[],
  registeredIds: string[],
  eventId: string,
): { events: EventItem[]; registeredIds: string[]; added: boolean } {
  const event = events.find((item) => item.id === eventId);
  if (!event || registeredIds.includes(eventId) || event.registeredCount >= event.capacity) {
    return { events, registeredIds, added: false };
  }

  return {
    events: events.map((item) =>
      item.id === eventId ? { ...item, registeredCount: item.registeredCount + 1 } : item,
    ),
    registeredIds: [...registeredIds, eventId],
    added: true,
  };
}

export function cancelEventRegistration(
  events: EventItem[],
  registeredIds: string[],
  eventId: string,
): { events: EventItem[]; registeredIds: string[]; removed: boolean } {
  if (!registeredIds.includes(eventId)) {
    return { events, registeredIds, removed: false };
  }

  return {
    events: events.map((item) =>
      item.id === eventId ? { ...item, registeredCount: Math.max(0, item.registeredCount - 1) } : item,
    ),
    registeredIds: registeredIds.filter((id) => id !== eventId),
    removed: true,
  };
}