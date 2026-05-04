"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ArrowRight, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { startNewAppraisal } from "@/lib/startNewAppraisal";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LearnerAppraisalListRow {
  id: string;
  article_title: string;
  created_at: string;
  completed_steps: number;
}

interface LearnerDashboardClientProps {
  displayName: string;
  appraisals: LearnerAppraisalListRow[];
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LearnerDashboardClient({
  displayName,
  appraisals,
}: LearnerDashboardClientProps) {
  const router = useRouter();

  // Each row routes to /workspace/[id], which hydrates the saved sections
  // back into the workspace store and lands the user in review/export mode.
  // We keep both an onClick handler (for the whole row's hover affordance)
  // and a real <Link> on the title cell so middle-click / cmd-click works.
  function openAppraisal(id: string) {
    router.push(`/workspace/${id}`);
  }

  function handleStartNewAppraisal() {
    startNewAppraisal(router);
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              My Appraisals
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Signed in as{" "}
              <span className="text-foreground font-medium">{displayName}</span>
            </p>
          </div>
          <Button onClick={handleStartNewAppraisal} className="gap-2 shrink-0">
            New Appraisal
            <ArrowRight className="size-4" />
          </Button>
        </div>

        {appraisals.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <BookOpen className="size-12 text-muted-foreground mb-4 opacity-80" />
              <h2 className="text-lg font-medium mb-2">No appraisals yet</h2>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                Start your first guided appraisal from the workspace. When you
                save to the dashboard, it will appear here.
              </p>
              <Button onClick={handleStartNewAppraisal}>
                Start your first appraisal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Article</TableHead>
                  <TableHead className="w-[140px]">Sections</TableHead>
                  <TableHead className="w-[200px]">Saved</TableHead>
                  <TableHead className="w-[40px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {appraisals.map((row) => (
                  <TableRow
                    key={row.id}
                    onClick={() => openAppraisal(row.id)}
                    className="cursor-pointer hover:bg-muted/50 group"
                  >
                    <TableCell className="font-medium max-w-md truncate">
                      <Link
                        href={`/workspace/${row.id}`}
                        // Stop the row onClick from firing twice on a real
                        // anchor click; the Link still handles cmd/middle-click.
                        onClick={(e) => e.stopPropagation()}
                        className="hover:underline"
                      >
                        {row.article_title}
                      </Link>
                    </TableCell>
                    <TableCell>{row.completed_steps}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDate(row.created_at)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <ChevronRight className="size-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </div>
  );
}
