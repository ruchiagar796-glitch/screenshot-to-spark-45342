import { Mail } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => eventeaseHead("Contact EventEase", "Reach the EventEase team for help with event listings, bookings, or your account."),
  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
        <p className="text-sm font-bold text-brand">We are here to help</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold">Contact EventEase</h1>
        <p className="mt-5 text-lg leading-7 text-muted-foreground">Questions about an event, a booking, or organizing with EventEase? Send us a note and our team will get back to you.</p>
        <Button asChild size="lg" className="mt-8"><a href="mailto:hello@eventease.app"><Mail className="mr-2 size-4" />Email hello@eventease.app</a></Button>
      </section>
    </SiteShell>
  );
}