import { useState, type ReactNode } from "react";
import { CalendarDays, ChevronDown, Compass, LogOut, Menu, UserRound, X } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useEventStore } from "@/lib/event-store";

const primaryLinks = [
  { to: "/", label: "Home" },
  { to: "/explore", label: "Explore events" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="EventEase home">
      <span className="grid size-9 place-items-center rounded-lg bg-brand text-brand-foreground">
        <CalendarDays className="size-5" />
      </span>
      {!compact && (
        <span className="font-display text-lg font-extrabold tracking-normal text-foreground">
          Event<span className="text-brand">Ease</span>
        </span>
      )}
    </Link>
  );
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { currentUser, authLoading } = useEventStore();

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    setMenuOpen(false);
    if (error) toast.error(error.message);
    else toast.success("You are signed out.");
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-5 lg:px-8">
        <BrandMark />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {primaryLinks.map((link) => {
            const active = link.to === "/" ? pathname === "/" : pathname.startsWith(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-semibold transition-colors hover:text-brand ${active ? "text-brand" : "text-muted-foreground"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {authLoading ? (
            <span className="h-8 w-20 animate-pulse rounded-md bg-muted" aria-label="Loading account" />
          ) : currentUser ? (
            <>
              {currentUser.isOrganizer || currentUser.isAdmin ? (
                <Button asChild size="sm" variant="ghost"><Link to="/admin">Organizer dashboard</Link></Button>
              ) : null}
              <Link to="/my-events" className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <UserRound className="size-4 text-brand" />
                <span className="max-w-28 truncate">{currentUser.name.split(" ")[0]}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Link>
              <Button asChild size="sm" variant="outline">
                <Link to="/my-events">My bookings</Link>
              </Button>
              <Button type="button" size="icon" variant="ghost" aria-label="Log out" title="Log out" onClick={handleSignOut}>
                <LogOut className="size-4" />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/login">Log in</Link></Button>
              <Button asChild size="sm" className="bg-brand text-brand-foreground hover:bg-brand/90">
                <Link to="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="md:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
      </div>
      {menuOpen && (
        <nav className="border-t bg-background px-5 py-3 md:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-7xl flex-col">
            {primaryLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className="border-b py-3 text-sm font-semibold text-foreground last:border-0"
              >
                {link.label}
              </Link>
            ))}
            <div className="flex gap-3 py-3">
              {authLoading ? (
                <span className="h-9 w-full animate-pulse rounded-md bg-muted" aria-label="Loading account" />
              ) : currentUser ? (
                <div className="grid w-full gap-2">
                  {(currentUser.isOrganizer || currentUser.isAdmin) && (
                    <Button asChild size="sm" variant="outline" className="w-full">
                      <Link to="/admin" onClick={() => setMenuOpen(false)}>Organizer dashboard</Link>
                    </Button>
                  )}
                  <Button asChild size="sm" className="w-full">
                    <Link to="/my-events" onClick={() => setMenuOpen(false)}>My bookings</Link>
                  </Button>
                  <Button type="button" size="sm" variant="ghost" className="w-full" onClick={handleSignOut}>
                    <LogOut className="mr-2 size-4" /> Log out
                  </Button>
                </div>
              ) : (
                <>
                  <Button asChild variant="outline" className="flex-1">
                    <Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
                  </Button>
                  <Button asChild className="flex-1 bg-brand text-brand-foreground hover:bg-brand/90">
                    <Link to="/register" onClick={() => setMenuOpen(false)}>Get started</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2">
          <BrandMark />
          <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">
            Discover Events. Create Memories. Find your people in the moments worth showing up for.
          </p>
        </div>
        <div>
          <h2 className="font-display text-sm font-bold">Explore</h2>
          <div className="mt-4 grid gap-2.5 text-sm text-muted-foreground">
            <Link to="/explore" className="hover:text-brand">All events</Link>
            <Link to="/about" className="hover:text-brand">About EventEase</Link>
            <Link to="/contact" className="hover:text-brand">Contact</Link>
          </div>
        </div>
        <div>
          <h2 className="font-display text-sm font-bold">For organizers</h2>
          <div className="mt-4 grid gap-2.5 text-sm text-muted-foreground">
            <Link to="/admin" className="hover:text-brand">Organizer dashboard</Link>
            <Link to="/admin/events/new" className="hover:text-brand">Create an event</Link>
            <a href="mailto:hello@eventease.app" className="hover:text-brand">hello@eventease.app</a>
          </div>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© 2026 EventEase. All rights reserved.</span>
          <span className="inline-flex items-center gap-1.5"><Compass className="size-3.5" /> Discover Events. Create Memories.</span>
        </div>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}