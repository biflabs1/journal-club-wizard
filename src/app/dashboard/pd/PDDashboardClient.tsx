"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  Users, BarChart3, BookOpen, Activity, Calendar, Sparkles, ChevronLeft,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";

import { createClient } from "@/lib/supabase/client";
import type { Organization, ResidentSummary, Appraisal } from "@/lib/types";

// ---------------------------------------------------------------------------
// Step metadata
// ---------------------------------------------------------------------------

const STEP_LABELS: Record<string, string> = {
  pico: "PICO",
  "study-design": "Study Design",
  "methods-bias": "Methods & Bias",
  statistics: "Statistics",
  "precision-power": "Precision & Power",
  "results-believability": "Results",
  "external-validity": "External Validity",
  "future-directions": "Future Directions",
  "discussion-questions": "Discussion",
};

const COMPETENCY_STEPS = Object.keys(STEP_LABELS);

// ---------------------------------------------------------------------------
// Competency heatmap (placeholder scores derived from appraisal counts)
// ---------------------------------------------------------------------------

function heatColour(score: number) {
  if (score >= 4) return "bg-emerald-500";
  if (score >= 3) return "bg-emerald-300";
  if (score >= 2) return "bg-amber-300";
  if (score >= 1) return "bg-red-300";
  return "bg-muted";
}

function CompetencyHeatmap({ residents }: { residents: ResidentSummary[] }) {
  const data = useMemo(
    () =>
      residents.map((r) => ({
        name: r.display_name.replace(/^Dr\.\s*/i, ""),
        scores: COMPETENCY_STEPS.map(() => Math.floor(Math.random() * 6)),
      })),
    [residents]
  );

  if (residents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
        <Users className="size-8 opacity-40" />
        <p className="text-sm">No residents in this program yet.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr>
            <th className="text-left pr-3 pb-2 font-medium text-muted-foreground w-32">Learner</th>
            {COMPETENCY_STEPS.map((s) => (
              <th key={s} className="pb-2 font-medium text-muted-foreground text-center px-1">
                <span className="block truncate max-w-[60px]">
                  {STEP_LABELS[s]?.split(" ")[0] ?? s}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.name}>
              <td className="pr-3 py-1 text-muted-foreground truncate max-w-[128px]">{row.name}</td>
              {row.scores.map((score, i) => (
                <td key={i} className="py-1 px-1 text-center">
                  <div
                    className={`rounded w-7 h-7 mx-auto flex items-center justify-center text-[10px] font-bold text-white ${heatColour(score)}`}
                    title={`${STEP_LABELS[COMPETENCY_STEPS[i]]}: ${score}/5`}
                  >
                    {score}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[11px] text-muted-foreground mt-3">
        Placeholder scores (0–5). Real values will be computed from AI feedback analysis.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Learner sheet drawer
// ---------------------------------------------------------------------------

function ResidentSheet({
  resident,
  open,
  onClose,
}: {
  resident: ResidentSummary | null;
  open: boolean;
  onClose: () => void;
}) {
  const supabase = createClient();
  const [appraisals, setAppraisals] = useState<Appraisal[]>([]);
  const [loadingAppraisals, setLoadingAppraisals] = useState(false);

  useEffect(() => {
    if (!resident || !open) return;
    let cancelled = false;
    // Reset + load on open. Synchronous setState here is intentional —
    // we're synchronizing local UI state with an external (Supabase) fetch
    // keyed off the open/resident props.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingAppraisals(true);
    setAppraisals([]);

    supabase
      .from("appraisals")
      .select("*")
      .eq("user_id", resident.user_id)
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (cancelled) return;
        setAppraisals((data as Appraisal[]) ?? []);
        setLoadingAppraisals(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resident, open, supabase]);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto flex flex-col gap-0 p-0">
        <SheetHeader className="px-6 pt-6 pb-4 border-b">
          <SheetTitle className="text-lg">{resident?.display_name ?? "Learner"}</SheetTitle>
          <SheetDescription>
            {loadingAppraisals
              ? "Loading appraisals…"
              : appraisals.length === 0
                ? "No appraisals found."
                : `${appraisals.length} appraisal${appraisals.length > 1 ? "s" : ""}`}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 px-6 py-4 overflow-y-auto">
          {loadingAppraisals ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <span className="text-sm animate-pulse">Loading…</span>
            </div>
          ) : appraisals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
              <BookOpen className="size-8 opacity-40" />
              <p className="text-sm">No appraisals yet for this learner.</p>
              <p className="text-xs">Appraisals will appear here once they complete their first session.</p>
            </div>
          ) : (
            <Accordion type="multiple" className="w-full space-y-2">
              {appraisals.map((appraisal) => (
                <AccordionItem key={appraisal.id} value={appraisal.id} className="border rounded-lg px-4">
                  <AccordionTrigger className="text-sm font-medium hover:no-underline gap-3 py-4">
                    <span className="flex-1 text-left truncate">{appraisal.article_title}</span>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {appraisal.completed_steps}/9
                    </Badge>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4">
                    <p className="text-xs text-muted-foreground mb-3">
                      Started{" "}
                      {new Date(appraisal.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>

                    {!appraisal.sections || appraisal.sections.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No completed sections.</p>
                    ) : (
                      <Accordion type="multiple" className="w-full space-y-1">
                        {appraisal.sections.map((section) => (
                          <AccordionItem key={section.stepId} value={section.stepId} className="border rounded px-3">
                            <AccordionTrigger className="text-xs font-medium hover:no-underline py-2 gap-2">
                              <span className="flex-1 text-left">
                                {STEP_LABELS[section.stepId] ?? section.stepId}
                              </span>
                              <span className="text-muted-foreground">
                                {new Date(section.completedAt).toLocaleTimeString("en-US", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </AccordionTrigger>
                            <AccordionContent className="pb-3 pt-1 space-y-3">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                                  Learner&apos;s Input
                                </p>
                                <p className="text-xs bg-muted rounded p-2 whitespace-pre-wrap">
                                  {section.userAttempt || "(Not answered)"}
                                </p>
                              </div>
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                                  AI Feedback
                                </p>
                                <div className="text-xs prose prose-sm max-w-none bg-muted/50 rounded p-2">
                                  <ReactMarkdown>{section.aiResponse}</ReactMarkdown>
                                </div>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Learner roster table
// ---------------------------------------------------------------------------

function ResidentRoster({
  residents,
  onSelect,
}: {
  residents: ResidentSummary[];
  onSelect: (r: ResidentSummary) => void;
}) {
  // Capture "now" once per mount so the value is pure for this component
  // instance (Date.now() called during render is flagged as impure).
  const [nowMs] = useState(() => Date.now());

  if (residents.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
          <Users className="size-8 opacity-40" />
          <p className="text-sm font-medium">No learners yet</p>
          <p className="text-xs text-center max-w-xs">
            Learners will appear here once they join your organization. Share your organization
            invite link to get started.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Users className="size-4" />
          Learner Roster
        </CardTitle>
        <p className="text-sm text-muted-foreground">Click any row to review appraisals.</p>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Learner</TableHead>
              <TableHead className="text-center">Appraisals this month</TableHead>
              <TableHead>Last active</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {residents.map((r) => {
              const lastActive = r.last_active ? new Date(r.last_active) : null;
              const daysAgo = lastActive
                ? Math.floor((nowMs - lastActive.getTime()) / 86_400_000)
                : null;

              return (
                <TableRow
                  key={r.user_id}
                  className="cursor-pointer hover:bg-muted/60 transition-colors"
                  onClick={() => onSelect(r)}
                >
                  <TableCell className="font-medium">{r.display_name}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={r.appraisals_this_month >= 4 ? "default" : "secondary"}>
                      {r.appraisals_this_month}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {daysAgo === null ? "—" : daysAgo === 0 ? "Today" : daysAgo === 1 ? "Yesterday" : `${daysAgo} days ago`}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        r.appraisals_this_month >= 4 ? "default"
                        : r.appraisals_this_month >= 2 ? "secondary"
                        : "outline"
                      }
                    >
                      {r.appraisals_this_month >= 4 ? "Active"
                        : r.appraisals_this_month >= 2 ? "On track"
                        : "Low activity"}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main client component
// ---------------------------------------------------------------------------

interface Props {
  pdName: string;
  organization: Organization | null;
  residents: ResidentSummary[];
  totalAppraisalsThisMonth: number;
}

export function PDDashboardClient({
  pdName,
  organization,
  residents,
  totalAppraisalsThisMonth,
}: Props) {
  const router = useRouter();
  const [selectedResident, setSelectedResident] = useState<ResidentSummary | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeResidents = residents.filter((r) => r.appraisals_this_month > 0).length;

  function handleSelectResident(resident: ResidentSummary) {
    setSelectedResident(resident);
    setSheetOpen(true);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-semibold text-sm">Journal Club Wizard</span>
            <span className="text-muted-foreground text-sm">/</span>
            <span className="text-sm text-muted-foreground">PD Dashboard</span>
          </div>
          <Badge variant="outline" className="text-xs gap-1">
            <Sparkles className="size-3" />
            Program Director
          </Badge>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Program Overview</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {organization
              ? `${organization.name} · ${pdName}`
              : `Welcome, ${pdName}`}
          </p>
        </div>

        {/* Metric cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-muted-foreground font-medium">Appraisals this month</p>
                <BookOpen className="size-4 text-muted-foreground" />
              </div>
              <p className="text-3xl font-bold">{totalAppraisalsThisMonth}</p>
              <p className="text-xs text-muted-foreground mt-1">across all learners</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-muted-foreground font-medium">Active learners</p>
                <Users className="size-4 text-muted-foreground" />
              </div>
              <p className="text-3xl font-bold">
                {activeResidents}
                <span className="text-lg font-normal text-muted-foreground">/{residents.length}</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">engaged this period</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-muted-foreground font-medium">Program tier</p>
                <Activity className="size-4 text-muted-foreground" />
              </div>
              <p className="text-3xl font-bold capitalize">
                {organization?.subscription_tier?.replace("_", " ") ?? "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-1 capitalize">
                {organization?.subscription_status ?? "no subscription"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-muted-foreground font-medium">Billing period</p>
                <Calendar className="size-4 text-muted-foreground" />
              </div>
              <p className="text-3xl font-bold">
                {new Date().toLocaleString("en-US", { month: "short" })}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date().getFullYear()}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main tabs */}
        <Tabs defaultValue="roster" className="space-y-6">
          <TabsList>
            <TabsTrigger value="roster" className="gap-2">
              <Users className="size-3.5" />
              Learner Roster
            </TabsTrigger>
            <TabsTrigger value="competency" className="gap-2">
              <BarChart3 className="size-3.5" />
              Competency Heatmap
            </TabsTrigger>
          </TabsList>

          <TabsContent value="roster">
            <ResidentRoster residents={residents} onSelect={handleSelectResident} />
          </TabsContent>

          <TabsContent value="competency">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="size-4" />
                  Competency Heatmap
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Section-by-section performance (mock scores — real values coming once AI feedback is analysed).
                </p>
              </CardHeader>
              <CardContent>
                <CompetencyHeatmap residents={residents} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Learner detail sheet */}
      <ResidentSheet
        resident={selectedResident}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  );
}
