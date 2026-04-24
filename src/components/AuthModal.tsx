"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Loader2, BookOpen, AlertCircle } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { createClient } from "@/lib/supabase/client";
import { getDefaultRouteForRole } from "@/lib/auth";
import { useAuthModal } from "@/lib/useAuthModal";
import type { UserRole } from "@/lib/types";

export function AuthModal() {
  const supabase = createClient();

  const { open, redirectTo, closeModal } = useAuthModal();

  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // Mount-time safety net: if the modal re-mounts after a sign-out or
  // route change while `loading` was still true, clear it immediately.
  // Without this the button stays stuck on "Signing in…" forever.
  // The setState-in-effect calls below are intentional, idempotent resets
  // synchronizing local UI state with external auth events; the React 19
  // "no setState in effect" rule does not apply.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setLoading(false);
    setError(null);
    setResendMessage(null);
  }, []);

  // Reset form state whenever the modal opens OR closes so it never
  // gets stuck in a stale "Signing in..." / "Creating account..." state.
  useEffect(() => {
    setEmail("");
    setPassword("");
    setError(null);
    setShowConfirmation(false);
    setTab("signin");
    setResendMessage(null);
    setLoading(false);
  }, [open]);

  useEffect(() => {
    setError(null);
    setResendMessage(null);
  }, [tab]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const getDestination = useCallback(
    async (userId: string): Promise<string> => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, onboarding_completed")
        .eq("user_id", userId)
        .single();

      if (!profile?.onboarding_completed) return "/onboarding";
      const role: UserRole = (profile?.role as UserRole) ?? "resident";
      return getDefaultRouteForRole(role);
    },
    [supabase]
  );

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (err || !data.user) {
        setError(err?.message ?? "Sign in failed. Please try again.");
        setLoading(false);
        return;
      }

      let destination = redirectTo;
      if (!destination) {
        try {
          destination = await getDestination(data.user.id);
        } catch (destErr) {
          console.error("getDestination failed:", destErr);
          destination = "/onboarding";
        }
      }

      closeModal();
      // Hard navigation to guarantee server components (layout, Navbar data,
      // middleware) all re-render with the fresh session cookie. Avoids any
      // stale client cache showing "Setup" in the top right.
      window.location.assign(destination);
    } catch (unexpected) {
      console.error("Unexpected sign-in error:", unexpected);
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const emailRedirectTo = `${window.location.origin}/login`;
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo,
      },
    });

    if (err) {
      if (err.message.toLowerCase().includes("email")) {
        setError(
          `${err.message} Check Supabase Auth email settings and redirect URLs.`
        );
      } else {
        setError(err.message);
      }
      setLoading(false);
      return;
    }

    if (data.session) {
      closeModal();
      window.location.assign(redirectTo ?? "/onboarding");
    } else {
      setShowConfirmation(true);
      setLoading(false);
    }
  }

  async function handleResendConfirmation() {
    setResendMessage(null);
    setResendLoading(true);
    const emailToResend = email.trim();
    const emailRedirectTo = `${window.location.origin}/login`;

    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: emailToResend,
      options: { emailRedirectTo },
    });

    if (resendError) {
      setResendMessage(
        `Could not resend email: ${resendError.message}. Verify Supabase SMTP/Auth settings.`
      );
    } else {
      setResendMessage("Confirmation email sent. Check inbox and spam/promotions.");
    }
    setResendLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && closeModal()}>
      <DialogContent
        className="sm:max-w-md"
        overlayClassName="backdrop-blur-sm bg-black/30"
      >
        <DialogHeader className="items-center text-center pb-0">
          <div className="flex items-center justify-center gap-2 mb-1">
            <BookOpen className="size-5 text-primary" />
            <span className="font-bold">Journal Club Wizard</span>
          </div>
          <DialogTitle className="text-xl">Welcome</DialogTitle>
          <DialogDescription>
            Sign in to your account or create a new one.
          </DialogDescription>
        </DialogHeader>

        {showConfirmation ? (
          <div className="py-4 text-center space-y-3">
            <div className="text-4xl">✉️</div>
            <p className="font-medium">Check your email</p>
            <p className="text-sm text-muted-foreground">
              Account created for {email.trim()}! Check your email for a confirmation
              link, then sign in.
            </p>
            <Button
              variant="secondary"
              onClick={handleResendConfirmation}
              disabled={resendLoading}
            >
              {resendLoading ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Resending...
                </>
              ) : (
                "Resend confirmation email"
              )}
            </Button>
            {resendMessage && (
              <p className="text-xs text-muted-foreground">{resendMessage}</p>
            )}
            <Button
              variant="outline"
              className="mt-2"
              onClick={() => { setShowConfirmation(false); setTab("signin"); }}
            >
              Back to sign in
            </Button>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
            <TabsList className="w-full mb-4">
              <TabsTrigger value="signin" className="flex-1">Sign In</TabsTrigger>
              <TabsTrigger value="signup" className="flex-1">Sign Up</TabsTrigger>
            </TabsList>

            {/* Sign In */}
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="modal-si-email">
                    Email
                  </label>
                  <Input
                    id="modal-si-email"
                    type="email"
                    placeholder="you@hospital.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="modal-si-password">
                    Password
                  </label>
                  <Input
                    id="modal-si-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    disabled={loading}
                  />
                </div>
                {error && (
                  <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                    <AlertCircle className="size-4 shrink-0" />
                    {error}
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <><Loader2 className="size-4 mr-2 animate-spin" />Signing in…</>
                  ) : "Sign In"}
                </Button>
              </form>
            </TabsContent>

            {/* Sign Up */}
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="modal-su-email">
                    Email
                  </label>
                  <Input
                    id="modal-su-email"
                    type="email"
                    placeholder="you@hospital.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="modal-su-password">
                    Password
                  </label>
                  <Input
                    id="modal-su-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    disabled={loading}
                  />
                  <p className="text-xs text-muted-foreground">Minimum 8 characters.</p>
                </div>
                {error && (
                  <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                    <AlertCircle className="size-4 shrink-0" />
                    {error}
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <><Loader2 className="size-4 mr-2 animate-spin" />Creating account…</>
                  ) : "Create Account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        )}

        {/* Legal */}
        {!showConfirmation && (
          <p className="text-center text-xs text-muted-foreground pt-1">
            By continuing you agree to our{" "}
            <Link
              href="/terms"
              className="underline hover:text-foreground transition-colors"
              onClick={closeModal}
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="underline hover:text-foreground transition-colors"
              onClick={closeModal}
            >
              Privacy Policy
            </Link>
            .
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
