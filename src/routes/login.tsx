import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () => eventeaseHead("Log in | EventEase", "Log in to manage your EventEase bookings and account."),
  component: LoginPage,
});

function LoginPage() {
  const navigate = Route.useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      toast.success("Welcome back.");
      void navigate({ to: "/my-events" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in could not be completed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto grid min-h-[560px] max-w-6xl items-center gap-12 px-5 py-12 md:grid-cols-[1fr_0.85fr] lg:px-8">
        <div>
          <p className="text-sm font-bold text-brand">Your plans, all together</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold">Welcome back.</h1>
          <p className="mt-4 max-w-md leading-7 text-muted-foreground">Log in to see your bookings and keep discovering what is happening around you.</p>
        </div>
        <form onSubmit={submit} className="grid gap-5 border-y py-8">
          <label className="grid gap-2 text-sm font-semibold" htmlFor="login-email">Email address<Input id="login-email" name="email" type="email" autoComplete="email" required /></label>
          <label className="grid gap-2 text-sm font-semibold" htmlFor="login-password">Password<Input id="login-password" name="password" type="password" autoComplete="current-password" required /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Log in"}</Button>
          <p className="text-sm text-muted-foreground">New to EventEase? <Link to="/register" className="font-bold text-brand hover:underline">Create an account</Link></p>
        </form>
      </section>
    </SiteShell>
  );
}