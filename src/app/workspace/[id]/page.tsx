"use client";

/**
 * /workspace/[id] — "Open a saved appraisal back into the workspace."
 *
 * The dashboard "My Appraisals" table links each row here. We:
 *
 *   1. Fetch the saved appraisal from Supabase (sections + presenter info).
 *   2. Hydrate the Zustand store via `loadAppraisal()` with the persisted
 *      manuscript text so resumed coaching remains evidence-grounded.
 *   3. router.replace("/workspace") so the URL is clean and a refresh on
 *      that page doesn't try to re-fetch with a stale id.
 *
 * The user lands in the normal workspace view with all 9 sections already
 * marked complete in the dropdown, can navigate between them to review the
 * saved coach feedback + slide draft, and can re-export.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useJournalStore } from "@/lib/store";
import type { CompletedSection, JournalClubStepId } from "@/lib/types";

interface SavedAppraisalRow {
  id: string;
  article_title: string;
  article_filename: string | null;
  manuscript_text: string | null;
  sections: unknown;
}

function normalizeSections(raw: unknown): CompletedSection[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const o = item as Record<string, unknown>;
    const completedAt = o.completedAt;
    let date: Date;
    if (completedAt instanceof Date) {
      date = completedAt;
    } else if (typeof completedAt === "string") {
      date = new Date(completedAt);
    } else {
      date = new Date();
    }
    return {
      stepId: o.stepId as JournalClubStepId,
      userAttempt: String(o.userAttempt ?? ""),
      subStepAnswers:
        (o.subStepAnswers as CompletedSection["subStepAnswers"]) ?? {},
      aiResponse: String(o.aiResponse ?? ""),
      finalSummaryBlock: String(o.finalSummaryBlock ?? ""),
      completedAt: date,
      coachStatus: o.coachStatus as CompletedSection["coachStatus"],
      coachConversation:
        (o.coachConversation as CompletedSection["coachConversation"]) ?? [],
      socraticQueue:
        (o.socraticQueue as CompletedSection["socraticQueue"]) ?? [],
      currentFocus:
        (o.currentFocus as CompletedSection["currentFocus"]) ?? null,
      attemptsOnCurrentFocus:
        typeof o.attemptsOnCurrentFocus === "number"
          ? o.attemptsOnCurrentFocus
          : 0,
    };
  });
}

export default function OpenSavedAppraisalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const loadAppraisal = useJournalStore((s) => s.loadAppraisal);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        const { id } = await params;

        const { data: appraisal, error: appraisalError } = await supabase
          .from("appraisals")
          .select("id, article_title, article_filename, manuscript_text, sections")
          .eq("id", id)
          .single<SavedAppraisalRow>();

        if (appraisalError || !appraisal) {
          throw new Error(
            appraisalError?.message ??
              "We couldn't find that appraisal — it may have been deleted."
          );
        }

        const sections = normalizeSections(appraisal.sections);
        if (sections.length === 0) {
          throw new Error("That appraisal has no saved sections to review.");
        }
        if (!appraisal.manuscript_text?.trim()) {
          throw new Error(
            "This appraisal is missing manuscript text and cannot resume coaching context."
          );
        }

        // Pull the presenter's display name from their profile so the
        // workspace header shows the same identity it had originally.
        const {
          data: { user },
        } = await supabase.auth.getUser();

        let displayName = "You";
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("user_id", user.id)
            .single<{ display_name: string | null }>();
          if (profile?.display_name) {
            displayName = profile.display_name;
          } else if (user.email) {
            displayName = user.email.split("@")[0];
          }
        }

        if (cancelled) return;

        loadAppraisal({
          presenterInfo: {
            name: displayName,
            trainingLevel: "Reviewer",
            articleTitle: appraisal.article_title,
          },
          articleFileName: appraisal.article_filename,
          articleText: appraisal.manuscript_text,
          completedSections: sections,
        });

        // Replace, don't push — back-button should leave the dashboard,
        // not loop us through the loader again.
        router.replace("/workspace");
      } catch (e) {
        if (cancelled) return;
        setError(
          e instanceof Error ? e.message : "Failed to load this appraisal."
        );
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [params, router, supabase, loadAppraisal]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-sm w-full text-center space-y-4">
          <AlertCircle className="size-10 text-destructive mx-auto" />
          <h1 className="text-lg font-medium">Couldn&apos;t open appraisal</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard/learner">
              <ArrowLeft className="size-4" />
              Back to dashboard
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        <span className="text-sm">Opening appraisal…</span>
      </div>
    </div>
  );
}
