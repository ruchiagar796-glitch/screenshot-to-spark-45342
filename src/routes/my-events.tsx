import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, CircleUserRound, KeyRound, Ticket, Trash2 } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEventDate, formatPrice } from "@/lib/event-data";
import { useEventStore } from "@/lib/event-store";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { eventeaseHead } from "@/lib/seo";

type Booking = Tables<"bookings">;

export const Route = createFileRoute("/my-events")({
  head: () => eventeaseHead("My Bookings | EventEase", "Review your EventEase tickets and manage your account details."),
  component: MyEventsPage,
});

function MyEventsPage() {
  const { currentUser, authLoading, events, eventsLoading, refreshEvents, updateProfile } = useEventStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!currentUser) {
      setBookings([]);
      setBookingsLoading(false);
      return () => { active = false; };
    }
    setBookingsLoading(true);
    setBookingsError(null);
    void (async () => {
      try {
        const { data, error } = await supabase.from("bookings").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false });
        if (!active) return;
        setBookings(data ?? []);
        setBookingsError(error?.message ?? null);
        setBookingsLoading(false);
      } catch (reason) {
        if (!active) return;
        setBookingsError(reason instanceof Error ? reason.message : "Your bookings could not be loaded.");
        setBookingsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [authLoading, currentUser]);

  async function cancelBooking(booking: Booking) {
    setCancelingId(booking.id);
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
      setCancelingId(null);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const displayName = String(form.get("display_name") ?? "").trim();
    if (!displayName) return;
    setProfileSaving(true);
    try {
      await updateProfile(displayName);
      toast.success("Profile updated.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Your profile could not be updated.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get("current_password") ?? "");
    const newPassword = String(form.get("new_password") ?? "");
    const confirmPassword = String(form.get("confirm_password") ?? "");
    if (newPassword !== confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }
    setPasswordSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword, current_password: currentPassword });
      if (error) {
        toast.error(error.message);
        return;
      }
      formElement.reset();
      toast.success("Password updated.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The password could not be updated.");
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <p className="text-sm font-bold text-brand">Your EventEase account</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">My bookings</h1>
        {authLoading ? (
          <div className="mt-8 h-40 animate-pulse rounded-lg bg-muted" aria-label="Loading account" />
        ) : !currentUser ? (
          <div className="mt-8 border-y py-12">
            <h2 className="font-display text-xl font-bold">Log in to see your bookings</h2>
            <p className="mt-2 text-sm text-muted-foreground">Your tickets and account details will appear here after you log in.</p>
            <Button asChild className="mt-5"><Link to="/login">Log in</Link></Button>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-12 lg:grid-cols-[1fr_0.7fr]">
            <section>
              <div className="flex items-center gap-3 border-b pb-4"><Ticket className="size-5 text-brand" /><h2 className="font-display text-2xl font-bold">Upcoming plans</h2></div>
              {bookingsError && <p role="alert" className="mt-4 text-sm text-destructive">Your bookings could not be loaded: {bookingsError}</p>}
              {bookingsLoading || eventsLoading ? (
                <div className="mt-5 grid gap-4" aria-label="Loading bookings"><div className="h-28 animate-pulse rounded-lg bg-muted" /><div className="h-28 animate-pulse rounded-lg bg-muted" /></div>
              ) : bookings.length === 0 ? (
                <div className="py-10"><p className="text-muted-foreground">You have not booked an event yet.</p><Button asChild className="mt-4"><Link to="/explore">Find an event</Link></Button></div>
              ) : (
                <div className="mt-5 divide-y border-y">
                  {bookings.map((booking) => {
                    const event = events.find((item) => item.id === booking.event_id);
                    return (
                      <article key={booking.id} className="grid gap-4 py-5 sm:grid-cols-[120px_1fr_auto] sm:items-center">
                        {event ? <img src={event.image} alt="" className="aspect-[4/3] w-full rounded-md object-cover sm:w-[120px]" /> : <div className="grid aspect-[4/3] place-items-center rounded-md bg-muted sm:w-[120px]"><CalendarDays className="size-6 text-muted-foreground" /></div>}
                        <div>
                          <h3 className="font-display text-lg font-bold">{event?.title ?? "Event no longer available"}</h3>
                          {event && <p className="mt-1 text-sm text-muted-foreground">{formatEventDate(event.date, { month: "long", day: "numeric", year: "numeric" })} · {event.time} · {event.location}</p>}
                          <p className="mt-1 text-sm font-semibold">Ticket {formatPrice(booking.ticket_price)}</p>
                        </div>
                        <Button type="button" size="sm" variant="outline" disabled={cancelingId === booking.id} onClick={() => void cancelBooking(booking)}>
                          <Trash2 className="mr-2 size-4" />{cancelingId === booking.id ? "Cancelling…" : "Cancel booking"}
                        </Button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="grid gap-10">
              <div>
                <div className="flex items-center gap-3 border-b pb-4"><CircleUserRound className="size-5 text-brand" /><h2 className="font-display text-2xl font-bold">Profile</h2></div>
                <form onSubmit={saveProfile} className="mt-5 grid gap-4">
                  <label className="grid gap-2 text-sm font-semibold" htmlFor="profile-name">Display name<Input id="profile-name" name="display_name" defaultValue={currentUser.name} maxLength={80} required /></label>
                  <label className="grid gap-2 text-sm font-semibold" htmlFor="profile-email">Email address<Input id="profile-email" value={currentUser.email} readOnly /></label>
                  <Button type="submit" variant="outline" disabled={profileSaving}>{profileSaving ? "Saving…" : "Save profile"}</Button>
                </form>
              </div>
              <div>
                <div className="flex items-center gap-3 border-b pb-4"><KeyRound className="size-5 text-brand" /><h2 className="font-display text-2xl font-bold">Change password</h2></div>
                <form onSubmit={changePassword} className="mt-5 grid gap-4">
                  <label className="grid gap-2 text-sm font-semibold" htmlFor="current-password">Current password<Input id="current-password" name="current_password" type="password" autoComplete="current-password" required /></label>
                  <label className="grid gap-2 text-sm font-semibold" htmlFor="new-password">New password<Input id="new-password" name="new_password" type="password" autoComplete="new-password" minLength={8} required /></label>
                  <label className="grid gap-2 text-sm font-semibold" htmlFor="confirm-password">Confirm new password<Input id="confirm-password" name="confirm_password" type="password" autoComplete="new-password" minLength={8} required /></label>
                  <Button type="submit" variant="outline" disabled={passwordSaving}>{passwordSaving ? "Updating…" : "Update password"}</Button>
                </form>
              </div>
            </section>
          </div>
        )}
      </section>
    </SiteShell>
  );
}