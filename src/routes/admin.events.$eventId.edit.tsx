import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { EventForm } from "@/components/eventease/event-form";
import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { useEventStore } from "@/lib/event-store";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/events/$eventId/edit")({
  head: () => eventeaseHead("Edit an event | EventEase", "Update event details and ticket information on EventEase."),
  component: EditEventPage,
});

function EditEventPage() {
  const { eventId } = Route.useParams();
  const navigate = Route.useNavigate();
  const { currentUser, authLoading, events, eventsLoading, eventError, refreshEvents, updateEvent } = useEventStore();
  const event = events.find((item) => item.id === eventId);
  const allowed = Boolean(currentUser && (currentUser.isAdmin || currentUser.isOrganizer && event?.organizerId === currentUser.id));

  return (
    <SiteShell>
      <section className="mx-auto max-w-4xl px-5 py-12 lg:px-8">
        <Button asChild variant="ghost" size="sm"><Link to="/admin">Back to dashboard</Link></Button>
        <p className="mt-6 text-sm font-bold text-brand">Organizer tools</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">Edit event</h1>
        {authLoading || eventsLoading ? <div className="mt-8 h-80 animate-pulse rounded-lg bg-muted" aria-label="Loading event" /> : eventError ? (
          <div role="alert" className="mt-8 border-y py-10"><p className="text-destructive">{eventError}</p><Button type="button" variant="outline" className="mt-4" onClick={() => void refreshEvents()}>Try again</Button></div>
        ) : !currentUser ? (
          <div className="mt-8 border-y py-10"><p className="text-muted-foreground">Log in to manage this event.</p><Button asChild className="mt-4"><Link to="/login">Log in</Link></Button></div>
        ) : !event ? (
          <p className="mt-8 border-y py-10 text-muted-foreground">This event is unavailable.</p>
        ) : !allowed ? (
          <p role="alert" className="mt-8 border-y py-10 text-destructive">You can only edit events managed by your Organizer account.</p>
        ) : (
          <div className="mt-8 border-y py-8">
            <EventForm
              initialEvent={event}
              saveLabel="Save changes"
              onSave={async (draft) => {
                await updateEvent(event.id, draft);
                toast.success("Event updated.");
                await navigate({ to: "/admin" });
              }}
            />
          </div>
        )}
      </section>
    </SiteShell>
  );
}