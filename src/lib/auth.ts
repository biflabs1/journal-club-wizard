/**
 * Auth & subscription utilities for Journal Club Wizard SaaS.
 *
 * These are PLACEHOLDER implementations — wire them up to your Supabase
 * client and Stripe API when the backend is ready.
 */

import type { UserRole, Profile, SubscriptionStatus } from "./types";

// ---------------------------------------------------------------------------
// Role routing
// ---------------------------------------------------------------------------

/**
 * Returns the default landing path for a given user role after login.
 *
 * Usage:
 *   const destination = getDefaultRouteForRole(profile.role);
 *   router.push(destination);
 */
export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/pd";
    case "resident":
    default:
      return "/workspace";
  }
}

/**
 * Returns the "home dashboard" route for a role.
 * This is separate from `getDefaultRouteForRole`, which can point learners
 * directly into the appraisal desk/workspace.
 */
export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/pd";
    case "resident":
    default:
      return "/dashboard/learner";
  }
}

/**
 * Normalize any raw role string (from DB, JWT metadata, or UI) into the
 * canonical `UserRole`. Maps the legacy `"pd"` and `"individual"` aliases
 * to their modern equivalents and falls back to `"resident"` for
 * unrecognised values.
 */
export function normalizeRole(raw: string | null | undefined): UserRole {
  if (raw === "admin" || raw === "pd") return "admin";
  if (raw === "resident" || raw === "individual") return "resident";
  return "resident";
}

// ---------------------------------------------------------------------------
// Subscription / credit gating
// ---------------------------------------------------------------------------

export type CreditCheckResult =
  | { allowed: true }
  | { allowed: false; reason: "no_subscription" | "credits_exhausted" | "subscription_inactive" };

/**
 * Checks whether a user has remaining AI credits before starting a new appraisal.
 *
 * TODO: Replace the stub logic with a real Supabase query:
 *   const { data } = await supabase
 *     .from("profiles")
 *     .select("monthly_ai_credits, subscription_status")
 *     .eq("user_id", userId)
 *     .single();
 */
export async function checkSubscriptionLimit(
  userId: string
): Promise<CreditCheckResult> {
  // ── STUB ────────────────────────────────────────────────────────────────
  // In production, fetch the profile from Supabase and evaluate credits.
  // ────────────────────────────────────────────────────────────────────────

  const _userId = userId; // suppress unused-var lint until wired up

  // Simulate an async DB call
  await Promise.resolve();

  // Placeholder: always allow until real billing is connected.
  // Replace with real logic once Supabase + Stripe are integrated:
  //
  //   if (!profile) return { allowed: false, reason: "no_subscription" };
  //   if (isInactiveStatus(profile.subscription_status))
  //     return { allowed: false, reason: "subscription_inactive" };
  //   if (profile.monthly_ai_credits <= 0)
  //     return { allowed: false, reason: "credits_exhausted" };
  //   return { allowed: true };

  return { allowed: true };
}

/**
 * Returns true for subscription statuses that should NOT allow new AI calls.
 */
export function isInactiveSubscriptionStatus(
  status: SubscriptionStatus
): boolean {
  return status === "past_due" || status === "canceled" || status === "unpaid";
}

// ---------------------------------------------------------------------------
// Profile helpers (stubs — replace with Supabase calls)
// ---------------------------------------------------------------------------

/**
 * Fetches the current user's profile from the database.
 *
 * TODO: implement with:
 *   const { data } = await supabase
 *     .from("profiles")
 *     .select("*")
 *     .eq("user_id", userId)
 *     .single();
 */
export async function getProfile(userId: string): Promise<Profile | null> {
  const _userId = userId;
  await Promise.resolve();
  // Placeholder — returns null until Supabase is wired up.
  return null;
}
