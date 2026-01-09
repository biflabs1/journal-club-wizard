"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  Copy,
  Check,
  Download,
  FileText,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useJournalStore } from "@/lib/store";
import { JOURNAL_CLUB_STEPS } from "@/lib/journalClubSteps";

export default function ExportPage() {
  const router = useRouter();
  const { completedSections, articleFileName, reset } = useJournalStore();
  const [copied, setCopied] = useState(false);

  // Generate Gamma-formatted markdown
  const generateGammaMarkdown = () => {
    const lines: string[] = [];
    
    // Title slide
    lines.push("# Journal Club Presentation");
    lines.push("");
    if (articleFileName) {
      lines.push(`**Article:** ${articleFileName}`);
    }
    lines.push(`**Date:** ${new Date().toLocaleDateString()}`);
    lines.push("");
    lines.push("---");
    lines.push("");

    // Each section becomes a slide
    JOURNAL_CLUB_STEPS.forEach((step) => {
      const completed = completedSections.find((s) => s.stepId === step.id);
      if (completed) {
        lines.push(completed.finalSummaryBlock);
        lines.push("");
        lines.push("---");
        lines.push("");
      }
    });

    // Summary slide
    lines.push("# Key Takeaways");
    lines.push("");
    lines.push("- Critical appraisal completed using structured 11-step framework");
    lines.push("- Each section analyzed with AI-guided feedback");
    lines.push("");
    lines.push("---");
    lines.push("");
    lines.push("# Discussion");
    lines.push("");
    lines.push("*Open the floor for questions and discussion*");

    return lines.join("\n");
  };

  const markdown = generateGammaMarkdown();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `journal-club-${new Date().toISOString().split("T")[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleNewAppraisal = () => {
    reset();
    router.push("/");
  };

  // Redirect if no completed sections
  useEffect(() => {
    if (completedSections.length === 0) {
      router.push("/");
    }
  }, [completedSections.length, router]);

  if (completedSections.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/workspace")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Workspace
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleNewAppraisal}>
              New Appraisal
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Title Section */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Export for Gamma
            </h1>
            <p className="text-muted-foreground">
              Copy this markdown into{" "}
              <a
                href="https://gamma.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline inline-flex items-center gap-1"
              >
                Gamma.app
                <ExternalLink className="w-3 h-3" />
              </a>{" "}
              to create a beautiful presentation
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-primary">
                  {completedSections.length}
                </div>
                <div className="text-sm text-muted-foreground">
                  Sections Completed
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-primary">
                  {completedSections.length + 3}
                </div>
                <div className="text-sm text-muted-foreground">
                  Slides Generated
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-primary">
                  {markdown.length.toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground">Characters</div>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4 mb-8">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                size="lg"
                onClick={handleCopy}
                className="bg-primary hover:bg-primary/90 glow-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Markdown
                  </>
                )}
              </Button>
            </motion.div>
            <Button variant="outline" size="lg" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download .md
            </Button>
          </div>

          {/* Preview */}
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Markdown Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed p-4 bg-background/50 rounded-lg">
                  {markdown}
                </pre>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card className="bg-card/50 border-border/50 mt-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium">
                How to use with Gamma
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                <li>
                  Click &quot;Copy Markdown&quot; above to copy the formatted content
                </li>
                <li>
                  Go to{" "}
                  <a
                    href="https://gamma.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    gamma.app
                  </a>{" "}
                  and create a new presentation
                </li>
                <li>
                  Select &quot;Paste in text&quot; when prompted for content source
                </li>
                <li>
                  Paste the markdown and let Gamma generate beautiful slides
                </li>
                <li>
                  Customize the theme and styling to match your preferences
                </li>
              </ol>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

