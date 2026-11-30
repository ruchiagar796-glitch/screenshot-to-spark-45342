import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { EVENT_CATEGORIES, type EventDraft, type EventItem } from "@/lib/event-data";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  isOrganizer: boolean;
  isAdmin: boolean;
};

type EventStoreValue = {
  events: EventItem[];
  eventsLoading: boolean;
  eventError: string | null;
  currentUser: AppUser | null;
  authLoading: boolean;
  refreshEvents: () => Promise<void>;
  addEvent: (draft: EventDraft) => Promise<EventItem>;
  updateEvent: (eventId: string, draft: EventDraft) => Promise<EventItem>;
  deleteEvent: (eventId: string) => Promise<void>;
  updateProfile: (displayName: string) => Promise<void>;
};

const EventStoreContext = createContext<EventStoreValue | null>(null);

function fromDatabaseEvent(row: Tables<"events">): EventItem {
  const category = EVENT_CATEGORIES.find((item) => item === row.category) ?? EVENT_CATEGORIES[0];
  return {
    id: row.id,
    title: row.title,
    category,
    description: row.description,
    date: row.event_date,
    time: row.event_time,
    location: row.location,
    venue: row.venue,
    price: row.price,
    capacity: row.capacity,
    registeredCount: row.registered_count,
    organizer: row.organizer_name,
    organizerRole: row.organizer_role,
    ...(row.organizer_id ? { organizerId: row.organizer_id } : {}),
    image: row.image_url,
    featured: row.featured,
  };
}

function eventDraftToRow(draft: EventDraft) {
  return {
    title: draft.title.trim(),
    category: draft.category,
    description: draft.description.trim(),
    event_date: draft.date,
    event_time: draft.time.trim(),
    location: draft.location.trim(),
    venue: draft.venue.trim(),
    price: draft.price,
    capacity: draft.capacity,
    image_url: draft.image.trim(),
    featured: draft.featured ?? false,
  };
}

export function EventStoreProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventError(null);
    try {
      const { data, error } = await supabase.from("events").select("*").order("event_date", { ascending: true });
      if (error) {
        setEventError(error.message);
      } else {
        setEvents((data ?? []).map(fromDatabaseEvent));
      }
    } catch (reason) {
      setEventError(reason instanceof Error ? reason.message : "Events could not be loaded.");
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      setAuthLoading(nextUser !== null);
      if (!nextUser) setCurrentUser(null);
    });

    void supabase.auth.getUser().then(({ data: result }) => {
      if (!active) return;
      setAuthUser(result.user);
      if (!result.user) setAuthLoading(false);
    }).catch(() => {
      if (!active) return;
      setAuthUser(null);
      setCurrentUser(null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!authUser) {
      setCurrentUser(null);
      setAuthLoading(false);
      return () => {
        active = false;
      };
    }

    void Promise.all([
      supabase.from("profiles").select("display_name").eq("id", authUser.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", authUser.id),
    ]).then(([profileResult, rolesResult]) => {
      if (!active) return;
      const metadataName = authUser.user_metadata["display_name"];
      const fallbackName = authUser.email?.split("@")[0] || "EventEase member";
      const name = profileResult.data?.display_name || (typeof metadataName === "string" ? metadataName : fallbackName);
      const roles = rolesResult.data ?? [];
      setCurrentUser({
        id: authUser.id,
        name,
        email: authUser.email ?? "",
        isOrganizer: roles.some((role) => role.role === "organizer"),
        isAdmin: roles.some((role) => role.role === "admin"),
      });
      setAuthLoading(false);
    }).catch(() => {
      if (!active) return;
      const metadataName = authUser.user_metadata["display_name"];
      const fallbackName = authUser.email?.split("@")[0] || "EventEase member";
      setCurrentUser({
        id: authUser.id,
        name: typeof metadataName === "string" ? metadataName : fallbackName,
        email: authUser.email ?? "",
        isOrganizer: false,
        isAdmin: false,
      });
      setAuthLoading(false);
    });

    return () => {
      active = false;
    };
  }, [authUser]);

  useEffect(() => {
    void refreshEvents();
  }, [refreshEvents]);

  const value = useMemo<EventStoreValue>(
    () => ({
      events,
      eventsLoading,
      eventError,
      currentUser,
      authLoading,
      refreshEvents,
      addEvent: async (draft) => {
        if (!currentUser) throw new Error("Sign in before creating an event.");
        const { data, error } = await supabase
          .from("events")
          .insert({
            ...eventDraftToRow(draft),
            organizer_id: currentUser.id,
            organizer_name: currentUser.name,
            organizer_role: "Event Organizer",
          })
          .select("*")
          .single();
        if (error) throw error;
        const event = fromDatabaseEvent(data);
        setEvents((existing) => [event, ...existing]);
        return event;
      },
      updateEvent: async (eventId, draft) => {
        const { data, error } = await supabase
          .from("events")
          .update(eventDraftToRow(draft))
          .eq("id", eventId)
          .select("*")
          .single();
        if (error) throw error;
        const event = fromDatabaseEvent(data);
        setEvents((existing) => existing.map((item) => (item.id === eventId ? event : item)));
        return event;
      },
      deleteEvent: async (eventId) => {
        const { error } = await supabase.from("events").delete().eq("id", eventId).select("id").single();
        if (error) throw error;
        setEvents((existing) => existing.filter((item) => item.id !== eventId));
      },
      updateProfile: async (displayName) => {
        if (!currentUser) throw new Error("Sign in before updating your profile.");
        const { data, error } = await supabase
          .from("profiles")
          .update({ display_name: displayName.trim() })
          .eq("id", currentUser.id)
          .select("display_name")
          .single();
        if (error) throw error;
        setCurrentUser((user) => (user ? { ...user, name: data.display_name } : user));
      },
    }),
    [authLoading, currentUser, eventError, events, eventsLoading, refreshEvents],
  );

  return <EventStoreContext.Provider value={value}>{children}</EventStoreContext.Provider>;
}

export function useEventStore(): EventStoreValue {
  const context = useContext(EventStoreContext);
  if (!context) throw new Error("useEventStore must be used inside EventStoreProvider");
  return context;
}