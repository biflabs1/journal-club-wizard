import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import SettingsClient from "./SettingsClient";

// Never cache the rendered settings page — a stale snapshot from right
// before a role change would re-populate the <Select> with the wrong
// default on reload.
export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const defaultTab =
    tab === "support" ? "support" : tab === "billing" ? "billing" : "account";

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) redirect("/login?redirectTo=/settings");

  const db = createServiceClient();
  const { data: profile } = await db
    .from("profiles")
    .select(
      "display_name, role, subscription_tier, subscription_status, monthly_ai_credits, organization_id"
    )
    .eq("user_id", session.user.id)
    .single();

  // ── Resolve the role from BOTH sources and prefer whichever is set.
  //    user_metadata is the JWT claim updated by chooseAccountType and
  //    updateAccountType; profile.role is the DB source of truth.
  //    Either alone could be momentarily stale; the merge makes the
  //    <Select> always reflect the user's actual account type.
  const meta = (session.user.user_metadata ?? {}) as { role?: unknown };
  const metaRole =
    typeof meta.role === "string" && meta.role.length > 0 ? meta.role : null;
  const dbRole =
    typeof profile?.role === "string" && profile.role.length > 0
      ? profile.role
      : null;

  // Accept common aliases (legacy "pd" → "admin", "individual" →
  // "resident") so the <Select> always lands on a valid option.
  const rawRole = metaRole ?? dbRole ?? "resident";
  const resolvedRole: "resident" | "admin" =
    rawRole === "admin" || rawRole === "pd" ? "admin" : "resident";

  // Fetch org invite code (= org id) for admin users
  let organizationId: string | null = null;
  let organizationName: string | null = null;
  if (profile?.organization_id && resolvedRole === "admin") {
    const { data: org } = await db
      .from("organizations")
      .select("id, name")
      .eq("id", profile.organization_id)
      .single();
    organizationId = org?.id ?? null;
    organizationName = org?.name ?? null;
  }

  // Visible deployment marker so users can confirm they are on the latest
  // deployed build from Settings without opening dev tools.
  const rawBuildVersion =
    process.env.NEXT_PUBLIC_APP_VERSION ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_REF ||
    null;
  const buildVersion = rawBuildVersion ? rawBuildVersion.slice(0, 12) : "local-dev";
  const promptRulesetVersion = "phd-methodology-v1";

  return (
    <SettingsClient
      email={session.user.email ?? ""}
      displayName={profile?.display_name ?? ""}
      role={resolvedRole}
      subscriptionTier={profile?.subscription_tier ?? "free"}
      subscriptionStatus={profile?.subscription_status ?? "active"}
      monthlyAiCredits={profile?.monthly_ai_credits ?? 0}
      organizationId={organizationId}
      organizationName={organizationName}
      defaultTab={defaultTab}
      buildVersion={buildVersion}
      promptRulesetVersion={promptRulesetVersion}
    />
  );
}
