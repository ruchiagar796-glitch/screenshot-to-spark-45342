import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { SiteShell } from "@/components/eventease/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { eventeaseHead } from "@/lib/seo";

export const Route = createFileRoute("/register")({
  head: () => eventeaseHead("Create an account | EventEase", "Create an EventEase account to book events and manage your upcoming plans."),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = Route.useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationNeeded, setConfirmationNeeded] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setConfirmationNeeded(false);
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const displayName = String(form.get("display_name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirm_password") ?? "");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      setSubmitting(false);
      return;
    }

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (!data.session) {
        setConfirmationNeeded(true);
        toast.success("Check your email to confirm your account.");
        return;
      }
      toast.success("Your EventEase account is ready.");
      void navigate({ to: "/my-events" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Account registration could not be completed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteShell>
      <section className="mx-auto grid min-h-[600px] max-w-6xl items-center gap-12 px-5 py-12 md:grid-cols-[1fr_0.85fr] lg:px-8">
        <div>
          <p className="text-sm font-bold text-brand">Make room for good things</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold">Join the next gathering.</h1>
          <p className="mt-4 max-w-md leading-7 text-muted-foreground">Create your account to book tickets and keep your event plans in one place.</p>
        </div>
        <form onSubmit={submit} className="grid gap-4 border-y py-8">
          <label className="grid gap-2 text-sm font-semibold" htmlFor="register-name">Your name<Input id="register-name" name="display_name" autoComplete="name" required maxLength={80} /></label>
          <label className="grid gap-2 text-sm font-semibold" htmlFor="register-email">Email address<Input id="register-email" name="email" type="email" autoComplete="email" required /></label>
          <label className="grid gap-2 text-sm font-semibold" htmlFor="register-password">Password<Input id="register-password" name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <label className="grid gap-2 text-sm font-semibold" htmlFor="register-confirm-password">Confirm password<Input id="register-confirm-password" name="confirm_password" type="password" autoComplete="new-password" minLength={8} required /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {confirmationNeeded && <p role="status" className="text-sm text-brand">Your account is registered. Open the confirmation email before logging in.</p>}
          <Button type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create account"}</Button>
          <p className="text-sm text-muted-foreground">Already have an account? <Link to="/login" className="font-bold text-brand hover:underline">Log in</Link></p>
        </form>
      </section>
    </SiteShell>
  );
}