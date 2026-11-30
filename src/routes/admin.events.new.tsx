import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { EventForm } from "@/components/eventease/event-form";
import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { useEventStore } from "@/lib/event-store";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/events/new")({
  head: () => eventeaseHead("Create an event | EventEase", "Create and publish an event for the EventEase community."),
  component: NewEventPage,
});

function NewEventPage() {
  const navigate = Route.useNavigate();
  const { currentUser, authLoading, addEvent } = useEventStore();

  return (
    <SiteShell>
      <section className="mx-auto max-w-4xl px-5 py-12 lg:px-8">
        <Button asChild variant="ghost" size="sm"><Link to="/admin">Back to dashboard</Link></Button>
        <p className="mt-6 text-sm font-bold text-brand">Organizer tools</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">Create an event</h1>
        {authLoading ? <div className="mt-8 h-80 animate-pulse rounded-lg bg-muted" aria-label="Checking organizer access" /> : !currentUser ? (
          <div className="mt-8 border-y py-10"><p className="text-muted-foreground">Log in with an Organizer account to create an event.</p><Button asChild className="mt-4"><Link to="/login">Log in</Link></Button></div>
        ) : !currentUser.isOrganizer && !currentUser.isAdmin ? (
          <p role="alert" className="mt-8 border-y py-10 text-destructive">Your account does not have Organizer access.</p>
        ) : (
          <div className="mt-8 border-y py-8">
            <EventForm
              saveLabel="Create event"
              onSave={async (draft) => {
                await addEvent(draft);
                toast.success("Event created.");
                await navigate({ to: "/admin" });
              }}
            />
          </div>
        )}
      </section>
    </SiteShell>
  );
}