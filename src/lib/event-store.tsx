import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  cancelEventRegistration,
  registerEvent,
  SEED_EVENTS,
  type EventItem,
} from "@/lib/event-data";

const STORAGE_KEYS = {
  events: "eventease.events.v1",
  registrations: "eventease.registrations.v1",
  user: "eventease.user.v1",
} as const;

export type AccountType = "Student" | "Organizer";

export type AppUser = {
  name: string;
  email: string;
  accountType: AccountType;
};

type NewEvent = Omit<EventItem, "id" | "registeredCount">;

type EventStoreValue = {
  events: EventItem[];
  registeredIds: string[];
  currentUser: AppUser | null;
  addEvent: (event: NewEvent) => EventItem;
  updateEvent: (eventId: string, updates: NewEvent) => void;
  deleteEvent: (eventId: string) => void;
  registerForEvent: (eventId: string) => boolean;
  cancelRegistration: (eventId: string) => boolean;
  signIn: (user: AppUser) => void;
  signOut: () => void;
};

const EventStoreContext = createContext<EventStoreValue | null>(null);

function readStoredValue<T>(key: string, fallback: T): T {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function EventStoreProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<EventItem[]>(SEED_EVENTS);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setEvents(readStoredValue<EventItem[]>(STORAGE_KEYS.events, SEED_EVENTS));
    setRegisteredIds(readStoredValue<string[]>(STORAGE_KEYS.registrations, []));
    setCurrentUser(readStoredValue<AppUser | null>(STORAGE_KEYS.user, null));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
      window.localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(registeredIds));
      if (currentUser) {
        window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.user);
      }
    } catch {
      // Keep the demo usable in private browsing or when browser storage is full.
    }
  }, [currentUser, events, hydrated, registeredIds]);

  const value = useMemo<EventStoreValue>(
    () => ({
      events,
      registeredIds,
      currentUser,
      addEvent: (draft) => {
        const event: EventItem = {
          ...draft,
          id: `event-${Date.now().toString(36)}`,
          registeredCount: 0,
        };
        setEvents((current) => [event, ...current]);
        return event;
      },
      updateEvent: (eventId, updates) => {
        setEvents((current) => current.map((item) => (item.id === eventId ? { ...item, ...updates } : item)));
      },
      deleteEvent: (eventId) => {
        setEvents((current) => current.filter((item) => item.id !== eventId));
        setRegisteredIds((current) => current.filter((id) => id !== eventId));
      },
      registerForEvent: (eventId) => {
        const result = registerEvent(events, registeredIds, eventId);
        if (!result.added) return false;
        setEvents(result.events);
        setRegisteredIds(result.registeredIds);
        return true;
      },
      cancelRegistration: (eventId) => {
        const result = cancelEventRegistration(events, registeredIds, eventId);
        if (!result.removed) return false;
        setEvents(result.events);
        setRegisteredIds(result.registeredIds);
        return true;
      },
      signIn: (user) => setCurrentUser(user),
      signOut: () => setCurrentUser(null),
    }),
    [currentUser, events, registeredIds],
  );

  return <EventStoreContext.Provider value={value}>{children}</EventStoreContext.Provider>;
}

export function useEventStore(): EventStoreValue {
  const context = useContext(EventStoreContext);
  if (!context) throw new Error("useEventStore must be used inside EventStoreProvider");
  return context;
}