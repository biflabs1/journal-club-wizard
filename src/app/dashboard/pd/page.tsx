import { redirect } from "next/navigation";
import { Users, CheckCircle2, AlertTriangle, Inbox } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { InviteCodeCard } from "./InviteCodeCard";

// Always render fresh — metric counts and the recent-appraisal table
// should reflect any change since the last page view.
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Data shapes
// ---------------------------------------------------------------------------

interface AppraisalRow {
  id: string;
  learnerName: string;
  articleTitle: string;
  createdAt: string; // ISO
}

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

/** Start of the current ISO-ish week (Mon 00:00 local). */
function startOfWeek(now: Date = new Date()): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  // getDay(): Sun=0, Mon=1, ..., Sat=6. Map to Mon-based offset.
  const dayOfWeek = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dayOfWeek);
  return d;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function PDDashboardPage() {
  const supabase = await createClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect("/login?redirectTo=/dashboard/pd");
  }

  // ── Role gate: accept EITHER JWT user_metadata.role OR DB profile.role.
  //    Either alone can be momentarily stale; together they're reliable.
  //    Legacy "pd" rows still count as admin.
  const meta = (session.user.user_metadata ?? {}) as { role?: unknown };
  const metaRole =
    typeof meta.role === "string" && meta.role.length > 0 ? meta.role : null;

  // Use the service client for everything below so RLS quirks on the
  // cross-profile reads (I want to read MY learners' profiles + MY
  // learners' appraisals) can never cause silent nulls.
  const db = createServiceClient();

  const { data: myProfile } = await db
    .from("profiles")
    .select("role, display_name")
    .eq("user_id", session.user.id)
    .single();

  const dbRole =
    typeof myProfile?.role === "string" && myProfile.role.length > 0
      ? myProfile.role
      : null;

  const effectiveRole = metaRole ?? dbRole;
  const isAdmin = effectiveRole === "admin" || effectiveRole === "pd";

  if (!isAdmin) {
    redirect("/");
  }

  const pdName =
    myProfile?.display_name ??
    session.user.email?.split("@")[0] ??
    "Program Director";

  // ── Real queries ─────────────────────────────────────────────────────────

  // 1. Learners linked to this admin.
  const { data: learnerRows, error: learnersError } = await db
    .from("profiles")
    .select("user_id, display_name")
    .eq("linked_admin_id", session.user.id);

  if (learnersError) {
    console.error("[pd dashboard] learners query error:", learnersError);
  }

  const learners = learnerRows ?? [];
  const learnerIds = learners.map((l) => l.user_id);
  const nameById = new Map(
    learners.map((l) => [l.user_id, l.display_name ?? "Unnamed learner"])
  );

  // 2. Appraisals completed this week across those learners + recent feed.
  let appraisalsThisWeek = 0;
  let recentAppraisals: AppraisalRow[] = [];

  if (learnerIds.length > 0) {
    const weekStartIso = startOfWeek().toISOString();

    const [{ count: weekCount }, { data: recents, error: recentsError }] =
      await Promise.all([
        db
          .from("appraisals")
          .select("id", { count: "exact", head: true })
          .in("user_id", learnerIds)
          .gte("created_at", weekStartIso),
        db
          .from("appraisals")
          .select("id, user_id, article_title, created_at")
          .in("user_id", learnerIds)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

    if (recentsError) {
      console.error("[pd dashboard] appraisals query error:", recentsError);
    }

    appraisalsThisWeek = weekCount ?? 0;
    recentAppraisals =
      recents?.map((r) => ({
        id: r.id,
        learnerName: nameById.get(r.user_id) ?? "Unknown learner",
        articleTitle: r.article_title ?? "Untitled article",
        createdAt: r.created_at,
      })) ?? [];
  }

  const metrics = [
    {
      label: "Active Learners",
      value: learners.length,
      icon: Users,
      accent: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-100 dark:bg-blue-950/40",
    },
    {
      label: "Appraisals Completed This Week",
      value: appraisalsThisWeek,
      icon: CheckCircle2,
      accent: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-100 dark:bg-emerald-950/40",
    },
    {
      label: "Flagged for Review",
      value: 0,
      icon: AlertTriangle,
      accent: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-100 dark:bg-amber-950/40",
    },
  ];

  const hasLearners = learners.length > 0;
  const hasAppraisals = recentAppraisals.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Header */}
        <header className="space-y-1">
          <p className="text-sm text-muted-foreground">
            Signed in as <span className="font-medium">{pdName}</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Program Director Overview
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            A quick pulse on your program&apos;s critical-appraisal
            activity. Share your invite code to bring new learners on board,
            then review their recent appraisals below.
          </p>
        </header>

        {/* Invite code — top priority, gets own row */}
        <InviteCodeCard />

        {/* Metrics row */}
        <section
          aria-label="Program metrics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {metrics.map(({ label, value, icon: Icon, accent, bg }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="p-5 flex items-center gap-4">
                <div
                  className={`size-12 rounded-lg flex items-center justify-center shrink-0 ${bg}`}
                >
                  <Icon className={`size-6 ${accent}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground leading-tight">
                    {label}
                  </p>
                  <p className="text-3xl font-semibold tabular-nums mt-0.5">
                    {value}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* Recent appraisals */}
        <section aria-label="Recent learner appraisals">
          <Card className="border-border/60">
            <CardHeader>
              <div>
                <CardTitle className="text-lg">
                  Recent Learner Appraisals
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-0.5">
                  The last ten appraisals submitted by learners linked to
                  your program.
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {hasAppraisals ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Learner Name</TableHead>
                      <TableHead>Article Appraised</TableHead>
                      <TableHead className="w-[140px]">Date</TableHead>
                      <TableHead className="w-[120px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentAppraisals.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">
                          {row.learnerName}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {row.articleTitle}
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {formatDate(row.createdAt)}
                        </TableCell>
                        <TableCell>
                          {/* Per spec: no review workflow yet, so every row
                              defaults to Pending. Flip to Reviewed once
                              the PD review action exists. */}
                          <Badge
                            variant="outline"
                            className="border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            Pending
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState hasLearners={hasLearners} />
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

function EmptyState({ hasLearners }: { hasLearners: boolean }) {
  const message = hasLearners
    ? "Your learners haven't completed any appraisals yet. Check back after their first journal-club session."
    : "No learners have joined your institution yet. Share your invite code above to get started.";

  return (
    <div className="px-6 py-14 flex flex-col items-center text-center gap-3">
      <div className="size-12 rounded-full bg-muted flex items-center justify-center">
        <Inbox className="size-6 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground max-w-sm">{message}</p>
    </div>
  );
}
