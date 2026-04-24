"use client";

/**
 * /login — fallback page for direct URL visits.
 * Immediately opens the AuthModal over the landing page background.
 * If the user dismisses the modal without signing in, they see the landing page.
 */

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthModal } from "@/lib/useAuthModal";
import { createClient } from "@/lib/supabase/client";
import { getDefaultRouteForRole } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");
  const { openModal, open } = useAuthModal();
  const supabase = createClient();

  useEffect(() => {
    // If already authenticated, redirect immediately
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        // Read JWT metadata first — no DB round-trip needed in the
        // common case (user_metadata is populated by chooseAccountType).
        const meta = (session.user.user_metadata ?? {}) as {
          role?: unknown;
          onboarding_completed?: unknown;
        };
        const metaRole =
          typeof meta.role === "string" && meta.role.length > 0
            ? (meta.role as UserRole)
            : null;
        const metaOnboarded = meta.onboarding_completed === true;

        if (metaRole && metaOnboarded) {
          router.replace(redirectTo ?? getDefaultRouteForRole(metaRole));
          return;
        }

        // Fallback for pre-existing users whose JWT metadata was never
        // populated — consult the DB profile.
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, onboarding_completed")
          .eq("user_id", session.user.id)
          .single();

        if (!profile?.onboarding_completed || !profile?.role) {
          router.replace("/onboarding");
          return;
        }
        const role: UserRole = (profile.role as UserRole) ?? "resident";
        router.replace(redirectTo ?? getDefaultRouteForRole(role));
        return;
      }

      // Not signed in — open the modal
      openModal(redirectTo ?? undefined);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // When the modal is dismissed (closed without signing in), go to home
  useEffect(() => {
    if (!open) {
      // Small delay so the close animation plays before navigating
      const t = setTimeout(() => router.push("/"), 200);
      return () => clearTimeout(t);
    }
  }, [open, router]);

  // Render nothing — the AuthModal is mounted globally in the layout
  return null;
}

export default function LoginPage() {
  // Next.js 16 requires useSearchParams() to live inside a Suspense boundary
  // for static prerender to succeed. Without this wrapper, `next build`
  // fails with missing-suspense-with-csr-bailout on this route.
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
