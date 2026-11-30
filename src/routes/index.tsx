import { Link, createFileRoute } from "@tanstack/react-router";

import { EventCard } from "@/components/eventease/event-card";
import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { EVENT_CATEGORIES, EVENT_HERO_IMAGE } from "@/lib/event-data";
import { useEventStore } from "@/lib/event-store";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => eventeaseHead("EventEase — Discover Events. Create Memories.", "Find inspiring local events, meet your people, and book your next experience with EventEase."),
  component: HomePage,
});

function HomePage() {
  const { events, eventsLoading, eventError } = useEventStore();
  const featuredEvents = events.filter((event) => event.featured).slice(0, 3);

  return (
    <SiteShell>
      <section className="relative isolate flex min-h-[560px] items-center overflow-hidden bg-ink text-primary-foreground">
        <img src={EVENT_HERO_IMAGE} alt="A lively gathering of people at an EventEase event" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="hero-veil absolute inset-0 -z-10" />
        <div className="mx-auto w-full max-w-7xl px-5 py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="mb-5 text-sm font-bold uppercase tracking-normal text-primary-foreground/80">Your next favorite moment starts here</p>
            <h1 className="font-display text-5xl font-extrabold leading-tight sm:text-6xl">Discover Events.<br />Create Memories.</h1>
            <p className="mt-6 max-w-xl text-lg leading-7 text-primary-foreground/85">Find the talks, music, meetups, and experiences that bring your city to life.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand/90"><Link to="/explore">Explore events</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-primary-foreground/60 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"><Link to="/register">Create your account</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-bold text-brand">Find your kind of event</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold">Explore by interest</h2>
          </div>
          <Link to="/explore" className="text-sm font-bold text-brand hover:underline">Browse every event</Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {EVENT_CATEGORIES.map((category) => (
            <Button asChild key={category} variant="outline" size="sm">
              <Link to="/explore" search={{ category }}>{category}</Link>
            </Button>
          ))}
        </div>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm font-bold text-brand">Handpicked for you</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold">Featured events</h2>
            </div>
            <Button asChild variant="outline"><Link to="/explore">See all events</Link></Button>
          </div>
          {eventError ? <p role="alert" className="mt-8 text-sm text-destructive">Events could not be loaded: {eventError}</p> : null}
          {eventsLoading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading featured events">
              {[0, 1, 2].map((item) => <div key={item} className="aspect-[1.55/1] animate-pulse rounded-lg bg-muted" />)}
            </div>
          ) : featuredEvents.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredEvents.map((event) => <EventCard key={event.id} event={event} featured />)}
            </div>
          ) : !eventError ? (
            <p className="mt-8 text-muted-foreground">New event picks are on their way. Explore all upcoming events.</p>
          ) : null}
        </div>
      </section>
    </SiteShell>
  );
}
