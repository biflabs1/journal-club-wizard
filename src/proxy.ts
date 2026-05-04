/**
 * Next.js 16 Edge Proxy — session refresh, onboarding gate, role routing.
 *
 * NOTE on the filename: Next.js 16 renamed the "middleware" convention to
 * "proxy" (see https://nextjs.org/docs/messages/middleware-to-proxy).
 * The file MUST live at `src/proxy.ts` (or the repo root) and must export
 * `async function proxy(...)` for the framework to run it. Naming it
 * anything else — as the prior version did with an active file and a
 * separate dead middleware.ts — means NONE of this logic ran, which is
 * the root cause of the onboarding redirect loop.
 *
 * Order of checks:
 * 1. Always refresh the Supabase session cookie via getUser().
 * 2. Public routes (login, auth API, legal pages, static) pass through.
 * 3. Unauthenticated users on protected routes are redirected to /login.
 * 4. Authenticated users whose profile is incomplete (no role OR
 *    onboarding_completed !== true) are redirected to /onboarding — UNLESS
 *    they are already on /onboarding (prevents the infinite redirect loop).
 * 5. Authenticated users who ARE complete but hit /onboarding are bounced
 *    to their role's default landing page so we never show Setup twice.
 * 6. PD-only routes are guarded.
 */
import { NextRequest, NextResponse } from "next/server";
import { createMiddlewareClient } from "@/lib/supabase/middleware";
import { getDefaultRouteForRole } from "@/lib/auth";

// Routes that are always public — never intercepted for auth/onboarding.
const PUBLIC_PREFIXES = ["/login", "/api/", "/privacy", "/terms"];

// Routes that require the user to be authenticated.
const PROTECTED_PREFIXES = [
  "/appraisals",
  "/dashboard",
  "/workspace",
  "/export",
  "/settings",
  "/onboarding",
];

// Routes only accessible by pd or admin roles.
const PD_ONLY_PREFIXES = ["/dashboard/pd"];

function startsWithAny(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname.startsWith(p));
}

/**
 * A profile counts as "onboarded" only when we have a definitive positive
 * signal from the DB: a non-null role AND onboarding_completed === true.
 * Anything else (missing row, null role, false flag) means not done yet.
 */
function isOnboardingComplete(profile: {
  role: string | null;
  onboarding_completed: boolean | null;
}): boolean {
  return profile.onboarding_completed === true && profile.role != null;
}

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  const supabase = createMiddlewareClient(request, response);
  const { pathname } = request.nextUrl;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (startsWithAny(pathname, PUBLIC_PREFIXES)) {
    return response;
  }

  if (!user && startsWithAny(pathname, PROTECTED_PREFIXES)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  if (user) {
    // ── Step 1: trust the JWT user_metadata FIRST. It is rewritten
    //    atomically by chooseAccountType() via supabase.auth.updateUser,
    //    so it's the fastest and freshest signal we have. It also
    //    survives logout/login because it's baked into every fresh JWT
    //    Supabase mints from auth.users.raw_user_meta_data.
    const meta = (user.user_metadata ?? {}) as {
      role?: unknown;
      onboarding_completed?: unknown;
    };
    const metaRole =
      typeof meta.role === "string" && meta.role.length > 0 ? meta.role : null;
    const metaOnboarded = meta.onboarding_completed === true;

    let complete = metaRole != null && metaOnboarded;
    let effectiveRole: string | null = metaRole;

    // ── Step 2: only hit the DB if the JWT claims onboarding isn't
    //    done yet. This covers users who completed onboarding BEFORE
    //    we started writing user_metadata, so their DB row is correct
    //    but their JWT metadata is empty.
    if (!complete) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, onboarding_completed")
        .eq("user_id", user.id)
        .single();

      if (profile && isOnboardingComplete(profile)) {
        complete = true;
        effectiveRole = profile.role;
      } else if (profile?.role) {
        // Partial: DB has a role but either the flag is false or the
        // JWT is missing metadata. Still pick up the role for routing
        // decisions, but don't consider onboarding complete.
        effectiveRole = profile.role;
      }
    }

    // ── Incomplete onboarding: force-route to /onboarding, but NEVER
    //    when the user is already there (that was the loop). Root `/`
    //    is also excluded so the marketing landing still renders if
    //    the user lands there mid-signup.
    if (!complete && pathname !== "/onboarding" && pathname !== "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/onboarding";
      return NextResponse.redirect(url);
    }

    // ── Already onboarded users MUST NOT see /onboarding again. The
    //    onboarding flow is strictly one-time; account-type changes
    //    live in /settings from here on out. Always bounce to /workspace.
    if (complete && pathname === "/onboarding") {
      const url = request.nextUrl.clone();
      url.pathname = "/workspace";
      return NextResponse.redirect(url);
    }

    // ── Admin-only route guard. Accept legacy "pd" as an alias so that
    //    production users with role='pd' still onboard into /dashboard/pd
    //    until we backfill them to "admin".
    if (startsWithAny(pathname, PD_ONLY_PREFIXES)) {
      const isAdmin =
        effectiveRole === "admin" || effectiveRole === "pd";
      if (!isAdmin) {
        const url = request.nextUrl.clone();
        url.pathname = getDefaultRouteForRole("resident");
        return NextResponse.redirect(url);
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    // Run on all routes except Next.js internals and static assets.
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
