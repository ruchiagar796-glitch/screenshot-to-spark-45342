import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatEventDate, formatPrice, type EventItem } from "@/lib/event-data";

export function EventCard({ event, featured = false }: { event: EventItem; featured?: boolean }) {
  return (
    <article className="group overflow-hidden rounded-lg border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link to="/events/$eventId" params={{ eventId: event.id }} className="relative block overflow-hidden" aria-label={`View ${event.title}`}>
        <img
          src={event.image}
          alt=""
          loading={featured ? "eager" : "lazy"}
          className={`w-full object-cover transition duration-500 group-hover:scale-[1.035] ${featured ? "aspect-[4/3]" : "aspect-[1.55/1]"}`}
        />
        <div className="absolute left-3 top-3"><Badge className="border-0 bg-background/95 text-foreground shadow-sm">{event.category}</Badge></div>
        <div className="absolute right-3 top-3"><Badge className="border-0 bg-brand text-brand-foreground shadow-sm">{formatPrice(event.price)}</Badge></div>
      </Link>
      <div className="p-4 sm:p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-brand">
          <CalendarDays className="size-3.5" />
          <span>{formatEventDate(event.date, { month: "long", day: "numeric" })} · {event.time}</span>
        </div>
        <h3 className="font-display text-lg font-bold leading-snug text-foreground">
          <Link to="/events/$eventId" params={{ eventId: event.id }} className="hover:text-brand">{event.title}</Link>
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" /><span className="truncate">{event.location}</span>
        </p>
        <div className="mt-4 flex items-center justify-between border-t pt-3">
          <span className="text-sm font-semibold text-foreground">{formatPrice(event.price)} <span className="font-normal text-muted-foreground">/ ticket</span></span>
          <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-brand hover:bg-brand-soft hover:text-brand-foreground">
            <Link to="/events/$eventId" params={{ eventId: event.id }}>View details <ArrowUpRight className="size-4" /></Link>
          </Button>
        </div>
      </div>
    </article>
  );
}