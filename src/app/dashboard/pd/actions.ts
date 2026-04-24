"use server";

import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export type GetInviteCodeResult =
  | { success: true; code: string }
  | { success: false; error: string };

// Crockford-style alphabet — removes look-alikes (0/O, 1/I/L) so PDs
// can read a code out loud over a phone without ambiguity.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateCode(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET.charAt(
      Math.floor(Math.random() * CODE_ALPHABET.length)
    );
  }
  return out;
}

/**
 * Returns the current admin's invite code, generating one on first call.
 *
 * The code lives on `public.profiles.invite_code` and is constrained
 * unique by a partial index (see supabase/add-pd-invite-and-learner-link.sql).
 *
 * On a unique-violation during insert we retry with a fresh code. With
 * a 31-char alphabet and 6 positions the collision probability is
 * ~1 in 887 million per attempt, so this loop is a safety net.
 */
export async function getOrCreateInviteCode(): Promise<GetInviteCodeResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in." };
  }

  const db = createServiceClient();

  // 1. If the admin already has a code, just return it.
  const { data: existing, error: readError } = await db
    .from("profiles")
    .select("invite_code, role")
    .eq("user_id", user.id)
    .single();

  if (readError) {
    return { success: false, error: readError.message };
  }

  // Only admins (incl. legacy "pd") get an invite code. This is a
  // defensive belt-and-suspenders check; the /dashboard/pd page already
  // gates the caller, but server actions should stand on their own.
  const role = existing?.role;
  if (role !== "admin" && role !== "pd") {
    return {
      success: false,
      error: "Only program directors can generate invite codes.",
    };
  }

  if (
    typeof existing.invite_code === "string" &&
    existing.invite_code.length > 0
  ) {
    return { success: true, code: existing.invite_code };
  }

  // 2. Generate a fresh code, retrying on collision (23505 = unique
  //    constraint violation on Postgres).
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = generateCode();
    const { error: writeError } = await db
      .from("profiles")
      .update({ invite_code: code })
      .eq("user_id", user.id);

    if (!writeError) {
      return { success: true, code };
    }

    const collided =
      (writeError as { code?: string }).code === "23505" ||
      writeError.message.toLowerCase().includes("duplicate") ||
      writeError.message.toLowerCase().includes("unique");

    if (!collided) {
      return { success: false, error: writeError.message };
    }
  }

  return {
    success: false,
    error:
      "Could not generate a unique invite code after several tries. Please refresh and try again.",
  };
}
