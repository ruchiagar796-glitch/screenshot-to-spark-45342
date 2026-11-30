import { Search } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";

import { EventCard } from "@/components/eventease/event-card";
import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EVENT_CATEGORIES, eventLocations, filterEvents } from "@/lib/event-data";
import { useEventStore } from "@/lib/event-store";
import { eventeaseHead } from "@/lib/seo";

const exploreSearch = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  location: z.string().optional(),
  price: z.enum(["all", "free", "paid"]).optional(),
  sort: z.enum(["soonest", "latest"]).optional(),
});

export const Route = createFileRoute("/explore")({
  validateSearch: zodValidator(exploreSearch),
  head: () => eventeaseHead("Explore Events | EventEase", "Search upcoming events by category, city, ticket price, and date."),
  component: ExplorePage,
});

function ExplorePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { events, eventsLoading, eventError, refreshEvents } = useEventStore();
  const visibleEvents = filterEvents(events, {
    ...(search.q !== undefined ? { query: search.q } : {}),
    ...(search.category !== undefined ? { category: search.category } : {}),
    ...(search.location !== undefined ? { location: search.location } : {}),
    ...(search.price !== undefined ? { price: search.price } : {}),
    ...(search.sort !== undefined ? { sort: search.sort } : {}),
  });
  const updateSearch = (key: keyof typeof search, value: string) => {
    void navigate({ to: ".", search: (previous) => ({ ...previous, [key]: value || undefined }) });
  };

  return (
    <SiteShell>
      <section className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
          <p className="text-sm font-bold text-brand">Find something worth showing up for</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold">Explore events</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">Search local experiences, then narrow the list to what fits your plans.</p>
          <div className="mt-7 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search events" className="bg-background pl-9" placeholder="Event, topic, or venue" value={search.q ?? ""} onChange={(event) => updateSearch("q", event.target.value)} />
            </div>
            <Select value={search.category ?? "all"} onValueChange={(value) => updateSearch("category", value === "all" ? "" : value)}>
              <SelectTrigger aria-label="Filter by category" className="bg-background"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {EVENT_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={search.location ?? "all"} onValueChange={(value) => updateSearch("location", value === "all" ? "" : value)}>
              <SelectTrigger aria-label="Filter by location" className="bg-background"><SelectValue placeholder="Location" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All locations</SelectItem>
                {eventLocations(events).map((location) => <SelectItem key={location} value={location}>{location}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-3 md:col-span-2 lg:col-span-5 lg:grid-cols-[1fr_1fr_auto]">
              <Select value={search.price ?? "all"} onValueChange={(value) => updateSearch("price", value)}>
                <SelectTrigger aria-label="Filter by ticket price" className="bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any price</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
              <Select value={search.sort ?? "soonest"} onValueChange={(value) => updateSearch("sort", value)}>
                <SelectTrigger aria-label="Sort events" className="bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="soonest">Soonest first</SelectItem>
                  <SelectItem value="latest">Latest first</SelectItem>
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" onClick={() => void refreshEvents()}>Refresh events</Button>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">{eventsLoading ? "Loading events…" : `${visibleEvents.length} ${visibleEvents.length === 1 ? "event" : "events"}`}</p>
          {(search.q || search.category || search.location || search.price !== "all" && search.price || search.sort === "latest") && (
            <Button type="button" variant="ghost" size="sm" onClick={() => void navigate({ to: ".", search: {} })}>Clear filters</Button>
          )}
        </div>
        {eventError ? (
          <div role="alert" className="border-l-2 border-destructive pl-4 text-sm text-destructive">
            Events could not be loaded: {eventError}
            <Button type="button" variant="link" onClick={() => void refreshEvents()}>Try again</Button>
          </div>
        ) : eventsLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">
            {[0, 1, 2].map((item) => <div key={item} className="aspect-[1.55/1] animate-pulse rounded-lg bg-muted" />)}
          </div>
        ) : visibleEvents.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleEvents.map((event) => <EventCard key={event.id} event={event} />)}</div>
        ) : (
          <div className="border-y py-16 text-center">
            <h2 className="font-display text-xl font-bold">No matching events</h2>
            <p className="mt-2 text-sm text-muted-foreground">Try a different search or clear some filters.</p>
            <Button type="button" variant="outline" className="mt-5" onClick={() => void navigate({ to: ".", search: {} })}>Clear filters</Button>
          </div>
        )}
      </section>
    </SiteShell>
  );
}