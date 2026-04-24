/**
 * POST /api/check-credits
 *
 * Checks whether a user has remaining monthly AI credits before starting a
 * new appraisal. Returns { allowed: true } or { allowed: false, reason }.
 *
 * This is a STUB — replace checkSubscriptionLimit with a real Supabase query
 * when the billing backend is ready.
 */

import { NextResponse } from "next/server";
import { checkSubscriptionLimit } from "@/lib/auth";
import { requireApiUser } from "@/lib/apiAuth";

export async function POST() {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) {
      return auth.response;
    }

    const result = await checkSubscriptionLimit(auth.user.id);
    return NextResponse.json(result);
  } catch (error) {
    console.error("check-credits error:", error);
    return NextResponse.json(
      { error: "Failed to check subscription limit" },
      { status: 500 }
    );
  }
}
