"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { UserRole } from "@/lib/types";

export type FeedbackResult =
  | { success: true }
  | { success: false; error: string };

export async function submitFeedback(
  category: string,
  message: string
): Promise<FeedbackResult> {
  if (!message.trim()) {
    return { success: false, error: "Message cannot be empty." };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to submit feedback." };
  }

  const db = createServiceClient();
  const { error } = await db.from("feedback").insert({
    user_id: user.id,
    category,
    message: message.trim(),
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export type ProfileUpdateResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Saves the user's display name in TWO places so the Navbar can refresh
 * instantly without a logout:
 *
 *   Part A — DB update on public.profiles (source of truth for joins).
 *   Part B — supabase.auth.updateUser({ data: { display_name } }) so
 *            the change lands in auth.users.raw_user_meta_data and the
 *            session JWT cookie is rewritten on this same response.
 *            Without Part B, the Navbar (which reads user_metadata for
 *            instant updates) kept showing the previous name until the
 *            next logout/login cycle.
 */
export async function updateDisplayName(
  displayName: string
): Promise<ProfileUpdateResult> {
  const trimmed = displayName.trim();
  if (!trimmed) return { success: false, error: "Name cannot be empty." };

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Not authenticated." };
  }

  // ── Part A: DB write.
  const db = createServiceClient();
  const { error: dbError } = await db
    .from("profiles")
    .update({ display_name: trimmed })
    .eq("user_id", user.id);

  if (dbError) return { success: false, error: dbError.message };

  // ── Part B: mirror into JWT user_metadata so client reads refresh
  //    immediately. If this fails the DB is already correct, but the
  //    Navbar won't update until the next auth round-trip — tell the
  //    caller so they can surface a retry instead of silently lying.
  const { error: metaError } = await supabase.auth.updateUser({
    data: { display_name: trimmed },
  });

  if (metaError) {
    return {
      success: false,
      error: `Name saved, but session refresh failed: ${metaError.message}. Please sign out and back in.`,
    };
  }

  revalidatePath("/settings");
  revalidatePath("/");
  return { success: true };
}

// Only the two consolidated account types are writable going forward.
// Legacy "pd" rows stay readable (see normalizeRole in lib/auth.ts) but
// can no longer be created or re-selected from the UI.
const ALLOWED_ACCOUNT_TYPES: UserRole[] = ["resident", "admin"];

export async function updateAccountType(
  accountType: UserRole
): Promise<ProfileUpdateResult> {
  if (!ALLOWED_ACCOUNT_TYPES.includes(accountType)) {
    return { success: false, error: "Invalid account type." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Not authenticated." };

  // ── Part A: DB write (source of truth for RLS / joins).
  const db = createServiceClient();
  const { error: dbError } = await db
    .from("profiles")
    .update({ role: accountType })
    .eq("user_id", user.id);

  if (dbError) return { success: false, error: dbError.message };

  // ── Part B: mirror the write into auth.users.raw_user_meta_data so
  //    the JWT carries the new role on the very next request AND on
  //    every future fresh login. Without this the Navbar and proxy
  //    (which both read user_metadata) silently drift out of sync
  //    with the DB until the user signs out and back in.
  const { error: metaError } = await supabase.auth.updateUser({
    data: {
      role: accountType,
      // Someone changing their role here has, by definition, completed
      // onboarding. Keep the flag true so the proxy doesn't mistakenly
      // bounce them back to /onboarding.
      onboarding_completed: true,
    },
  });

  if (metaError) {
    return {
      success: false,
      error: `Role saved, but session refresh failed: ${metaError.message}. Please sign out and back in.`,
    };
  }

  revalidatePath("/settings");
  revalidatePath("/");
  revalidatePath("/onboarding");
  return { success: true };
}
