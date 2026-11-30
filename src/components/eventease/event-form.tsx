import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_EVENT_IMAGE, EVENT_CATEGORIES, type EventDraft, type EventItem } from "@/lib/event-data";

type EventFormProps = {
  initialEvent?: EventItem;
  onSave: (draft: EventDraft) => Promise<void>;
  saveLabel: string;
};

function makeDraft(event?: EventItem): EventDraft {
  return {
    title: event?.title ?? "",
    category: event?.category ?? "Technology",
    description: event?.description ?? "",
    date: event?.date ?? "",
    time: event?.time ?? "",
    location: event?.location ?? "",
    venue: event?.venue ?? "",
    price: event?.price ?? 0,
    capacity: event?.capacity ?? 100,
    image: event?.image ?? DEFAULT_EVENT_IMAGE,
    featured: event?.featured ?? false,
  };
}

export function EventForm({ initialEvent, onSave, saveLabel }: EventFormProps) {
  const [draft, setDraft] = useState<EventDraft>(() => makeDraft(initialEvent));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof EventDraft>(key: K, value: EventDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave(draft);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The event could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold text-foreground md:col-span-2" htmlFor="event-title">
          Event title
          <Input id="event-title" value={draft.title} onChange={(event) => update("title", event.target.value)} required maxLength={120} />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="event-category">
          Category
          <Select
            value={draft.category}
            onValueChange={(value) => {
              const category = EVENT_CATEGORIES.find((item) => item === value);
              if (category) update("category", category);
            }}
          >
            <SelectTrigger id="event-category"><SelectValue placeholder="Choose a category" /></SelectTrigger>
            <SelectContent>
              {EVENT_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="event-date">
          Date
          <Input id="event-date" type="date" value={draft.date} onChange={(event) => update("date", event.target.value)} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="event-time">
          Start time
          <Input id="event-time" value={draft.time} onChange={(event) => update("time", event.target.value)} placeholder="6:30 PM" required maxLength={40} />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="event-location">
          City and region
          <Input id="event-location" value={draft.location} onChange={(event) => update("location", event.target.value)} placeholder="Austin, TX" required maxLength={120} />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground md:col-span-2" htmlFor="event-venue">
          Venue
          <Input id="event-venue" value={draft.venue} onChange={(event) => update("venue", event.target.value)} required maxLength={160} />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="event-price">
          Ticket price
          <Input id="event-price" type="number" min="0" step="0.01" value={draft.price} onChange={(event) => update("price", Number(event.target.value))} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="event-capacity">
          Ticket capacity
          <Input id="event-capacity" type="number" min="1" step="1" value={draft.capacity} onChange={(event) => update("capacity", Number(event.target.value))} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground md:col-span-2" htmlFor="event-image">
          Event image URL
          <Input id="event-image" type="url" value={draft.image} onChange={(event) => update("image", event.target.value)} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-foreground md:col-span-2" htmlFor="event-description">
          About this event
          <Textarea id="event-description" value={draft.description} onChange={(event) => update("description", event.target.value)} required maxLength={3000} rows={5} />
        </label>
      </div>
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : saveLabel}</Button>
        <Button asChild type="button" variant="outline"><Link to="/admin">Cancel</Link></Button>
      </div>
    </form>
  );
}