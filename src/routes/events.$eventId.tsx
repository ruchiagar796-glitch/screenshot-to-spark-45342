import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Ticket } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatEventDate, formatPrice } from "@/lib/event-data";
import { useEventStore } from "@/lib/event-store";
import { supabase } from "@/integrations/supabase/client";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/events/$eventId")({
  head: () => eventeaseHead("Event details | EventEase", "View event details and book your place with EventEase."),
  component: EventDetailsPage,
});

function EventDetailsPage() {
  const { eventId } = Route.useParams();
  const navigate = Route.useNavigate();
  const { events, eventsLoading, eventError, currentUser, authLoading, refreshEvents } = useEventStore();
  const event = events.find((item) => item.id === eventId);
  const [booked, setBooked] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingPending, setBookingPending] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (authLoading || !event || !currentUser) {
      setBooked(false);
      setBookingLoading(false);
      return () => {
        active = false;
      };
    }
    setBookingLoading(true);
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("bookings")
          .select("id")
          .eq("event_id", event.id)
          .eq("user_id", currentUser.id)
          .limit(1)
          .maybeSingle();
        if (!active) return;
        setBooked(Boolean(data));
        setBookingError(error?.message ?? null);
        setBookingLoading(false);
      } catch (reason) {
        if (!active) return;
        setBookingError(reason instanceof Error ? reason.message : "Booking status could not be checked.");
        setBookingLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, currentUser, event]);

  async function bookEvent() {
    if (!currentUser || !event) return;
    setBookingPending(true);
    setBookingError(null);
    try {
      const { error } = await supabase.from("bookings").insert({ event_id: event.id, user_id: currentUser.id }).select("id").single();
      if (error) {
        setBookingError(error.message);
        return;
      }
      setBooked(true);
      await refreshEvents();
      toast.success("Your place is booked.");
    } catch (reason) {
      setBookingError(reason instanceof Error ? reason.message : "Your booking could not be completed.");
    } finally {
      setBookingPending(false);
    }
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <Button asChild variant="ghost" size="sm" className="mb-5"><Link to="/explore"><ArrowLeft className="mr-2 size-4" />Back to events</Link></Button>
        {eventsLoading ? (
          <div className="grid gap-8 md:grid-cols-[1.25fr_0.75fr]" aria-label="Loading event details">
            <div className="aspect-[1.6/1] animate-pulse rounded-lg bg-muted" />
            <div className="h-72 animate-pulse rounded-lg bg-muted" />
          </div>
        ) : eventError ? (
          <div role="alert" className="border-y py-12">
            <h1 className="font-display text-2xl font-bold">Event details could not be loaded</h1>
            <p className="mt-2 text-sm text-destructive">{eventError}</p>
            <Button type="button" variant="outline" className="mt-5" onClick={() => void refreshEvents()}>Try again</Button>
          </div>
        ) : !event ? (
          <div className="border-y py-16 text-center">
            <h1 className="font-display text-2xl font-bold">This event is no longer available</h1>
            <Button asChild className="mt-5"><Link to="/explore">Explore other events</Link></Button>
          </div>
        ) : (
          <div className="grid items-start gap-8 md:grid-cols-[1.35fr_0.65fr]">
            <div>
              <div className="overflow-hidden rounded-lg bg-muted"><img src={event.image} alt={event.title} className="aspect-[1.7/1] w-full object-cover" /></div>
              <div className="mt-6 flex flex-wrap items-center gap-2"><Badge>{event.category}</Badge>{event.featured && <Badge variant="secondary">Featured</Badge>}</div>
              <h1 className="mt-4 font-display text-4xl font-extrabold">{event.title}</h1>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2"><CalendarDays className="size-4 text-brand" />{formatEventDate(event.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {event.time}</span>
                <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-brand" />{event.venue}, {event.location}</span>
              </div>
              <div className="mt-8 border-t pt-6"><h2 className="font-display text-xl font-bold">About this event</h2><p className="mt-3 whitespace-pre-line leading-7 text-muted-foreground">{event.description}</p></div>
              <div className="mt-8 border-t pt-6"><h2 className="font-display text-xl font-bold">Hosted by</h2><p className="mt-2 font-semibold">{event.organizer}</p><p className="mt-1 text-sm text-muted-foreground">{event.organizerRole}</p></div>
            </div>
            <aside className="border-y py-6 md:sticky md:top-24 md:border md:px-6">
              <p className="text-sm font-bold text-brand">Your ticket</p>
              <p className="mt-2 font-display text-3xl font-extrabold">{formatPrice(event.price)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{Math.max(event.capacity - event.registeredCount, 0)} places remaining</p>
              <div className="my-6 border-t" />
              <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Tickets booked</span><span className="font-semibold">{event.registeredCount} / {event.capacity}</span></div>
              {bookingError && <p role="alert" className="mt-4 text-sm text-destructive">{bookingError}</p>}
              {authLoading || bookingLoading ? (
                <Button type="button" disabled className="mt-6 w-full">Checking availability…</Button>
              ) : !currentUser ? (
                <Button asChild className="mt-6 w-full"><Link to="/login"><Ticket className="mr-2 size-4" />Log in to book</Link></Button>
              ) : booked ? (
                <Button asChild variant="outline" className="mt-6 w-full"><Link to="/my-events">View your booking</Link></Button>
              ) : event.registeredCount >= event.capacity ? (
                <Button type="button" disabled className="mt-6 w-full">Sold out</Button>
              ) : (
                <Button type="button" className="mt-6 w-full" disabled={bookingPending} onClick={bookEvent}>
                  <Ticket className="mr-2 size-4" />{bookingPending ? "Booking…" : "Book this event"}
                </Button>
              )}
              {currentUser && !booked && <Button asChild variant="ghost" className="mt-2 w-full"><Link to="/my-events">My bookings</Link></Button>}
            </aside>
          </div>
        )}
      </div>
    </SiteShell>
  );
}