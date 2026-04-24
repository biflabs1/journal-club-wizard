"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getDefaultRouteForRole } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function getAuthenticatedUserId(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return user.id;
}

async function getUserRole(userId: string): Promise<UserRole> {
  const db = createServiceClient();
  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("user_id", userId)
    .single();

  // Normalize legacy "pd" rows into the canonical "admin" role.
  const raw = profile?.role;
  if (raw === "admin" || raw === "pd") return "admin";
  return "resident";
}

// ---------------------------------------------------------------------------
// Path A — Individual Professional
// ---------------------------------------------------------------------------

export async function completeIndividualOnboarding(): Promise<void> {
  const userId = await getAuthenticatedUserId();
  const db = createServiceClient();

  const { error } = await db
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("user_id", userId);

  if (error) throw new Error(error.message);

  redirect("/");
}

export type ChooseAccountTypeResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Writes the user's chosen role in TWO places, so neither the DB nor the
 * JWT can drift out of sync after logout/login:
 *
 *   Part A — DB upsert into public.profiles (source of truth for RLS/joins).
 *   Part B — supabase.auth.updateUser({ data: ... }) to update
 *            auth.users.raw_user_meta_data. This forces Supabase to
 *            rewrite the session JWT + its `sb-*-auth-token` cookie,
 *            so middleware / client reads see the new role on the
 *            very next request — AND every future fresh login will
 *            include it in the JWT user_metadata claim.
 *
 * The previous version only did Part A, which is why logging out and
 * back in wiped state: a new JWT was minted from auth.users metadata
 * that still said onboarding_completed=false.
 */
export async function chooseAccountType(
  role: UserRole
): Promise<ChooseAccountTypeResult> {
  // Only the two canonical roles are writable. Legacy "pd" is NOT
  // accepted here — the onboarding UI already maps its Educator card
  // to "admin".
  if (!["resident", "admin"].includes(role)) {
    return { success: false, error: "Invalid account type selected." };
  }

  try {
    // Use the user-scoped SSR client so we can (a) identify the caller
    // and (b) issue auth.updateUser() which requires the user's session.
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "You must be signed in to continue." };
    }

    // ── Part A: upsert the profile row (service role bypasses RLS so
    //    this also works when the on-signup trigger hasn't run yet).
    const db = createServiceClient();
    const { data: profile, error: upsertError } = await db
      .from("profiles")
      .upsert(
        {
          user_id: user.id,
          role: role,
          onboarding_completed: true,
        },
        { onConflict: "user_id" }
      )
      .select("user_id, role, onboarding_completed")
      .single();

    if (upsertError) {
      return { success: false, error: upsertError.message };
    }

    if (
      !profile ||
      profile.role !== role ||
      profile.onboarding_completed !== true
    ) {
      return {
        success: false,
        error: "Your account type didn't save. Please try again.",
      };
    }

    // ── Part B: rewrite the JWT user_metadata. This is the critical
    //    fix for "state disappears after logout/login": metadata lives
    //    on auth.users and is baked into every fresh JWT Supabase
    //    issues, so middleware can trust it without a DB round-trip.
    const { error: metaError } = await supabase.auth.updateUser({
      data: {
        role,
        onboarding_completed: true,
      },
    });

    if (metaError) {
      // DB write succeeded but the session cookie didn't update. Tell
      // the caller so they can surface a retry — don't silently claim
      // success because the middleware would then redirect back here.
      return {
        success: false,
        error: `Saved your profile but couldn't refresh the session: ${metaError.message}. Please sign out and back in.`,
      };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error while saving your account type.",
    };
  }
}

// ---------------------------------------------------------------------------
// Path B — Join an Organization via invite code
// ---------------------------------------------------------------------------

export type JoinOrgResult =
  | { success: true }
  | { success: false; error: string };

export async function joinOrganization(
  inviteCode: string
): Promise<JoinOrgResult> {
  const trimmed = inviteCode.trim();
  if (!trimmed) {
    return { success: false, error: "Please enter an invite code." };
  }

  const userId = await getAuthenticatedUserId();
  const db = createServiceClient();

  const { data: org, error: orgError } = await db
    .from("organizations")
    .select("id")
    .eq("id", trimmed)
    .single();

  if (orgError || !org) {
    return {
      success: false,
      error: "That invite code doesn't match any organization. Please check and try again.",
    };
  }

  const { error: updateError } = await db
    .from("profiles")
    .update({
      organization_id: org.id,
      onboarding_completed: true,
    })
    .eq("user_id", userId);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  redirect("/");
}

// ---------------------------------------------------------------------------
// Path C — Educator / Team Lead: create a new organization
// ---------------------------------------------------------------------------

export type CreateOrgResult =
  | { success: true }
  | { success: false; error: string };

export async function createOrganization(
  orgName: string
): Promise<CreateOrgResult> {
  const trimmed = orgName.trim();
  if (!trimmed) {
    return { success: false, error: "Please enter an institution name." };
  }

  const userId = await getAuthenticatedUserId();
  const userRole = await getUserRole(userId);
  if (userRole !== "admin") {
    return {
      success: false,
      error:
        "Your current account type is not eligible to create an institution. Change Account Type in Settings first.",
    };
  }

  const db = createServiceClient();

  const { data: newOrg, error: orgError } = await db
    .from("organizations")
    .insert({
      name: trimmed,
      subscription_status: "trialing",
      subscription_tier: "small_program",
    })
    .select("id")
    .single();

  if (orgError || !newOrg) {
    return { success: false, error: orgError?.message ?? "Failed to create organization." };
  }

  const { error: profileError } = await db
    .from("profiles")
    .update({
      organization_id: newOrg.id,
      onboarding_completed: true,
    })
    .eq("user_id", userId);

  if (profileError) {
    return { success: false, error: profileError.message };
  }

  redirect(getDefaultRouteForRole("admin"));
}
