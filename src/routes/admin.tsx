import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CircleDollarSign, Plus, Ticket, Trash2, Users } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatEventDate, formatPrice } from "@/lib/event-data";
import { useEventStore } from "@/lib/event-store";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { eventeaseHead } from "@/lib/seo";

type Booking = Pick<Tables<"bookings">, "id" | "event_id" | "attendee_name" | "ticket_price" | "created_at">;

export const Route = createFileRoute("/admin")({
  head: () => eventeaseHead("Organizer Dashboard | EventEase", "Create events and manage attendee bookings on EventEase."),
  component: OrganizerDashboard,
});

function OrganizerDashboard() {
  const { currentUser, authLoading, events, eventsLoading, eventError, refreshEvents, deleteEvent } = useEventStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const canManage = Boolean(currentUser && (currentUser.isOrganizer || currentUser.isAdmin));
  const managedEvents = useMemo(
    () => events.filter((event) => currentUser?.isAdmin || event.organizerId === currentUser?.id),
    [currentUser, events],
  );
  const eventIds = useMemo(() => managedEvents.map((event) => event.id), [managedEvents]);

  useEffect(() => {
    let active = true;
    if (authLoading || !canManage) return () => { active = false; };
    if (eventIds.length === 0) {
      setBookings([]);
      setBookingsLoading(false);
      return () => { active = false; };
    }
    setBookingsLoading(true);
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("bookings")
          .select("id, event_id, attendee_name, ticket_price, created_at")
          .in("event_id", eventIds)
          .order("created_at", { ascending: false });
        if (!active) return;
        if (error) toast.error(`Bookings could not be loaded: ${error.message}`);
        setBookings(data ?? []);
        setBookingsLoading(false);
      } catch (reason) {
        if (!active) return;
        toast.error(reason instanceof Error ? reason.message : "Bookings could not be loaded.");
        setBookingsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [authLoading, canManage, eventIds]);

  async function removeEvent(eventId: string) {
    if (bookings.some((booking) => booking.event_id === eventId)) {
      toast.error("Cancel attendee bookings before deleting this event.");
      return;
    }
    if (!window.confirm("Delete this event? This cannot be undone.")) return;
    setDeletingId(eventId);
    try {
      await deleteEvent(eventId);
      toast.success("Event deleted.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The event could not be deleted.");
    } finally {
      setDeletingId(null);
    }
  }

  async function cancelBooking(booking: Booking) {
    setCancellingId(booking.id);
    try {
      const { error } = await supabase.from("bookings").delete().eq("id", booking.id).select("id").single();
      if (error) {
        toast.error(error.message);
        return;
      }
      setBookings((items) => items.filter((item) => item.id !== booking.id));
      await refreshEvents();
      toast.success("Booking cancelled.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The booking could not be cancelled.");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-bold text-brand">Organizer tools</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold">Dashboard</h1>
            {currentUser && <p className="mt-2 text-muted-foreground">Welcome, {currentUser.name}.</p>}
          </div>
          {canManage && <Button asChild><Link to="/admin/events/new"><Plus className="mr-2 size-4" />Create event</Link></Button>}
        </div>

        {authLoading ? (
          <div className="mt-8 h-48 animate-pulse rounded-lg bg-muted" aria-label="Checking organizer access" />
        ) : !currentUser ? (
          <div className="mt-8 border-y py-12"><h2 className="font-display text-xl font-bold">Organizer sign-in required</h2><p className="mt-2 text-sm text-muted-foreground">Log in with an Organizer account to manage events and bookings.</p><Button asChild className="mt-5"><Link to="/login">Log in</Link></Button></div>
        ) : !canManage ? (
          <div role="alert" className="mt-8 border-y py-12"><h2 className="font-display text-xl font-bold">Organizer access required</h2><p className="mt-2 text-sm text-destructive">This account does not have permission to manage events.</p><Button asChild variant="outline" className="mt-5"><Link to="/explore">Explore events</Link></Button></div>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-y p-4"><CalendarDays className="size-5 text-brand" /><p className="mt-3 text-sm text-muted-foreground">Events</p><p className="mt-1 font-display text-2xl font-extrabold">{managedEvents.length}</p></div>
              <div className="border-y p-4"><Users className="size-5 text-brand" /><p className="mt-3 text-sm text-muted-foreground">Booked places</p><p className="mt-1 font-display text-2xl font-extrabold">{managedEvents.reduce((total, event) => total + event.registeredCount, 0)}</p></div>
              <div className="border-y p-4"><Ticket className="size-5 text-brand" /><p className="mt-3 text-sm text-muted-foreground">Attendee records</p><p className="mt-1 font-display text-2xl font-extrabold">{bookings.length}</p></div>
              <div className="border-y p-4"><CircleDollarSign className="size-5 text-brand" /><p className="mt-3 text-sm text-muted-foreground">Booked ticket value</p><p className="mt-1 font-display text-2xl font-extrabold">{formatPrice(bookings.reduce((total, booking) => total + booking.ticket_price, 0))}</p></div>
            </div>

            <div className="mt-12 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
              <div><p className="text-sm font-bold text-brand">Event management</p><h2 className="mt-1 font-display text-2xl font-bold">Your events</h2></div>
              <Button asChild variant="outline"><Link to="/admin/events/new"><Plus className="mr-2 size-4" />Create event</Link></Button>
            </div>
            {eventError && <p role="alert" className="mt-5 text-sm text-destructive">Events could not be loaded: {eventError}<Button type="button" variant="link" onClick={() => void refreshEvents()}>Try again</Button></p>}
            {eventsLoading || bookingsLoading ? (
              <div className="mt-5 grid gap-4" aria-label="Loading organizer events"><div className="h-28 animate-pulse rounded-lg bg-muted" /><div className="h-28 animate-pulse rounded-lg bg-muted" /></div>
            ) : managedEvents.length === 0 ? (
              <div className="border-b py-10"><p className="text-muted-foreground">You have not published an event yet.</p><Button asChild className="mt-4"><Link to="/admin/events/new">Create your first event</Link></Button></div>
            ) : (
              <div className="divide-y">
                {managedEvents.map((event) => {
                  const eventBookings = bookings.filter((booking) => booking.event_id === event.id);
                  return (
                    <article key={event.id} className="grid gap-5 py-6 lg:grid-cols-[160px_1fr_auto] lg:items-start">
                      <img src={event.image} alt="" className="aspect-[4/3] w-full rounded-md object-cover lg:w-[160px]" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{event.category}</Badge><span className="text-sm text-muted-foreground">{formatEventDate(event.date, { month: "long", day: "numeric", year: "numeric" })} · {event.time}</span></div>
                        <h3 className="mt-2 font-display text-xl font-bold">{event.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{event.venue}, {event.location}</p>
                        <p className="mt-2 text-sm font-semibold">{event.registeredCount} / {event.capacity} tickets · {formatPrice(event.price)}</p>
                        <details className="mt-4 border-t pt-3">
                          <summary className="cursor-pointer text-sm font-bold text-brand">Attendee bookings ({eventBookings.length})</summary>
                          {eventBookings.length > 0 ? (
                            <ul className="mt-3 divide-y">
                              {eventBookings.map((booking) => (
                                <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                                  <span><span className="font-semibold">{booking.attendee_name}</span><span className="ml-2 text-muted-foreground">{formatPrice(booking.ticket_price)}</span></span>
                                  <Button type="button" variant="ghost" size="sm" disabled={cancellingId === booking.id} onClick={() => void cancelBooking(booking)}>
                                    <Trash2 className="mr-2 size-4" />{cancellingId === booking.id ? "Cancelling…" : "Cancel booking"}
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          ) : <p className="mt-3 text-sm text-muted-foreground">No bookings for this event yet.</p>}
                        </details>
                      </div>
                      <div className="flex flex-wrap gap-2 lg:flex-col">
                        <Button asChild size="sm" variant="outline"><Link to="/admin/events/$eventId/edit" params={{ eventId: event.id }}>Edit event</Link></Button>
                        <Button type="button" size="sm" variant="destructive" disabled={deletingId === event.id} onClick={() => void removeEvent(event.id)}>
                          <Trash2 className="mr-2 size-4" />{deletingId === event.id ? "Deleting…" : "Delete event"}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </SiteShell>
  );
}