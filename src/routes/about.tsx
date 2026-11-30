import { createFileRoute, Link } from "@tanstack/react-router";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => eventeaseHead("About EventEase", "Learn how EventEase helps people discover local events and build community through shared experiences."),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-4xl px-5 py-16 lg:px-8">
        <p className="text-sm font-bold text-brand">Our story</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold">Good things happen when people gather.</h1>
        <p className="mt-6 text-lg leading-8 text-muted-foreground">EventEase makes it easier to find the conversations, performances, workshops, and neighborhood moments that turn a calendar into a community.</p>
        <div className="mt-10 grid gap-8 border-y py-8 sm:grid-cols-2">
          <div><h2 className="font-display text-xl font-bold">For attendees</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Discover events that match your interests, book a place, and keep your upcoming plans together.</p></div>
          <div><h2 className="font-display text-xl font-bold">For organizers</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Publish your next gathering, keep event details current, and see the people who booked a ticket.</p></div>
        </div>
        <Button asChild className="mt-8"><Link to="/explore">Explore upcoming events</Link></Button>
      </section>
    </SiteShell>
  );
}