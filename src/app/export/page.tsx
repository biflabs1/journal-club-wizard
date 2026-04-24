"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  Copy,
  Check,
  Download,
  FileText,
  ExternalLink,
  Sparkles,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useJournalStore } from "@/lib/store";
import { JOURNAL_CLUB_STEPS } from "@/lib/journalClubSteps";
import { stripSlideDraftMarkers, enrichPicoSlide } from "@/lib/slideMarkdown";
import type { CompletedSection } from "@/lib/types";

// Normalise a finalSummaryBlock: strip any legacy ---SLIDE DRAFT--- delimiters
// that may exist in data stored before the structured-output migration, then
// synthesize a PICO fallback for "The Question" if the learner filled P/I/C/O
// but the coach left the Question bullet as "(Not answered)".
function normaliseSlide(text: string): string {
  return enrichPicoSlide(stripSlideDraftMarkers(text));
}

function sanitizeExportMarkdown(text: string): string {
  const filteredLines = text
    .split("\n")
    .filter(
      (line) =>
        !/^\s*-\s*\*\*[^*]+:\*\*\s*\(Not answered\)\s*$/i.test(line) &&
        !/^\s*-\s*\*\*[^*]+:\*\*\s*Not answered\s*$/i.test(line)
    );

  return filteredLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Extract a compelling presentation title from the PICO section
function generatePresentationTitle(completedSections: CompletedSection[]): string {
  const picoSection = completedSections.find(s => s.stepId === "pico");
  if (!picoSection?.finalSummaryBlock) {
    return "Critical Appraisal: A Journal Club Presentation";
  }

  const slide = normaliseSlide(picoSection.finalSummaryBlock);

  // Try to extract the clinical question from the slide draft
  const questionMatch = slide.match(/\*\*The Question:\*\*\s*([^\n]+)/i);
  if (questionMatch) {
    let question = questionMatch[1].trim();
    question = question.replace(/^["']|["']$/g, '').trim();
    if (
      question.length > 10 &&
      !/^\(not answered\)$/i.test(question) &&
      !/^not answered$/i.test(question)
    ) {
      return question;
    }
  }

  // Fallback: construct from PICO elements
  const interventionMatch = slide.match(/\*\*I:\*\*\s*([^\n]+)/i);
  const outcomeMatch = slide.match(/\*\*O:\*\*\s*([^\n|]+)/i);

  if (interventionMatch && outcomeMatch) {
    const intervention = interventionMatch[1].trim();
    const outcome = outcomeMatch[1].trim();
    return `${intervention}: Impact on ${outcome}`;
  }

  return "Critical Appraisal: A Journal Club Presentation";
}

// Extract study design type for cleaner slide titles
function extractStudyDesignType(completedSections: CompletedSection[]): string {
  const designSection = completedSections.find(s => s.stepId === "study-design");
  if (!designSection?.finalSummaryBlock) return "Study Design";

  const slide = normaliseSlide(designSection.finalSummaryBlock);
  const designMatch = slide.match(/\*\*Design:\*\*\s*([^\n]+)/i);
  if (designMatch) {
    const design = designMatch[1].trim();
    if (design.toLowerCase().includes("cohort")) return "Cohort Study";
    if (design.toLowerCase().includes("rct") || design.toLowerCase().includes("randomized")) return "Randomized Controlled Trial";
    if (design.toLowerCase().includes("case-control")) return "Case-Control Study";
    if (design.toLowerCase().includes("cross-sectional")) return "Cross-Sectional Study";
    return design.split("(")[0].trim();
  }
  return "Study Design";
}

export default function ExportPage() {
  const router = useRouter();
  const { completedSections, articleFileName, presenterInfo, evidenceMap, reset } = useJournalStore();
  const [copied, setCopied] = useState(false);
  const [aiMarkdown, setAiMarkdown] = useState<string | null>(null);
  const [generatingPreview, setGeneratingPreview] = useState(false);

  // Generate engaging title
  const presentationTitle = useMemo(() => 
    generatePresentationTitle(completedSections), 
    [completedSections]
  );

  // Get proper article title
  const articleTitle = useMemo(() => {
    if (presenterInfo?.articleTitle) {
      return presenterInfo.articleTitle;
    }
    if (articleFileName) {
      // Clean up filename
      return articleFileName
        .replace(/\.pdf$/i, '')
        .replace(/_/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
    return "Research Article";
  }, [presenterInfo, articleFileName]);

  // Get presenter name
  const presenterName = presenterInfo?.name || "Presenter";

  // Generate Gamma-formatted markdown with improved structure
  const generateGammaMarkdown = () => {
    const lines: string[] = [];
    const today = new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    // Title slide - engaging and professional
    lines.push(`# ${presentationTitle}`);
    lines.push("");
    lines.push(`**Presented by:** ${presenterName}`);
    lines.push("");
    lines.push(`**Article:** ${articleTitle}`);
    lines.push("");
    lines.push(`**Date:** ${today}`);
    lines.push("");
    lines.push("---");
    lines.push("");

    // Each section becomes a slide with cleaned-up headers
    JOURNAL_CLUB_STEPS.forEach((step) => {
      const completed = completedSections.find((s) => s.stepId === step.id);
      if (completed && completed.finalSummaryBlock) {
        let slideContent = normaliseSlide(completed.finalSummaryBlock);

        // Clean up study design title if needed
        if (step.id === "study-design") {
          const simpleDesign = extractStudyDesignType(completedSections);
          slideContent = slideContent.replace(
            /^#{1,3}\s*Study Design.*$/m,
            `### ${simpleDesign}`
          );
        }

        slideContent = sanitizeExportMarkdown(slideContent);
        if (!slideContent) return;

        lines.push(slideContent);
        lines.push("");
        lines.push("---");
        lines.push("");
      }
    });

    // Key Takeaways slide
    lines.push("# Key Takeaways");
    lines.push("");
    lines.push("**What We Learned:**");
    lines.push("- Systematic critical appraisal using PICO framework");
    lines.push("- Identified key methodological strengths and limitations");
    lines.push("- Assessed clinical applicability to our patient population");
    lines.push("");
    lines.push("**Clinical Bottom Line:**");
    lines.push("- [To be completed based on discussion]");
    lines.push("");
    lines.push("---");
    lines.push("");
    
    // Discussion slide
    lines.push("# Open Discussion");
    lines.push("");
    lines.push("**Questions for the Group:**");
    lines.push("");
    lines.push("*How does this evidence change our practice?*");
    lines.push("");
    lines.push("*What additional evidence would we need?*");
    lines.push("");
    lines.push("*How do we apply this to our specific patient population?*");

    return lines.join("\n");
  };

  const markdown = aiMarkdown ?? generateGammaMarkdown();

  useEffect(() => {
    let mounted = true;

    async function generatePreview() {
      if (!completedSections.length) return;
      setGeneratingPreview(true);
      try {
        const res = await fetch("/api/export-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            articleTitle: articleTitle,
            presenterName,
            evidenceMap: evidenceMap ?? null,
            completedSections,
          }),
        });

        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        if (typeof data.markdown === "string" && data.markdown.trim()) {
          setAiMarkdown(data.markdown.trim());
        }
      } catch {
        // Fallback to local markdown builder.
      } finally {
        if (mounted) setGeneratingPreview(false);
      }
    }

    generatePreview();
    return () => {
      mounted = false;
    };
  }, [articleTitle, presenterName, evidenceMap, completedSections]);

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
    router.push("/workspace");
  };

  // Redirect if no completed sections
  useEffect(() => {
    if (completedSections.length === 0) {
      router.push("/workspace");
    }
  }, [completedSections.length, router]);

  if (completedSections.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white/90 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/workspace")}
            className="text-stone-500 hover:text-stone-700"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Workspace
          </Button>

          <div className="flex items-center gap-3">
            <Button
              size="sm"
              onClick={handleNewAppraisal}
              className="bg-blue-600 hover:bg-blue-500 text-white gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Start New Appraisal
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
            <div className="flex items-center justify-center gap-2 mb-2">
              <Sparkles className="w-6 h-6 text-blue-500" />
              <h1 className="text-3xl font-bold text-[#2D2A26]">
                Export for Gamma
              </h1>
            </div>
            <p className="text-stone-600">
              Copy this content into{" "}
              <a
                href="https://gamma.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline inline-flex items-center gap-1"
              >
                Gamma.app
                <ExternalLink className="w-3 h-3" />
              </a>{" "}
              to create a beautiful presentation
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[
              { value: completedSections.length, label: "Sections Completed" },
              { value: completedSections.length + 3, label: "Slides Generated" },
              { value: markdown.length.toLocaleString(), label: "Characters" },
            ].map((stat, idx) => (
              <Card key={idx} className="bg-white border-stone-200">
                <CardContent className="pt-4 text-center">
                  <div className="text-2xl font-bold text-blue-500">{stat.value}</div>
                  <div className="text-sm text-stone-500">
                    {stat.label}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4 mb-8">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                size="lg"
                onClick={handleCopy}
                className="bg-blue-600 hover:bg-blue-500 text-white"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Content
                  </>
                )}
              </Button>
            </motion.div>
            <Button
              variant="outline" 
              size="lg" 
              onClick={handleDownload}
              className=""
            >
              <Download className="w-4 h-4 mr-2" />
              Download .md
            </Button>
          </div>

          {/* Preview */}
          <Card className="bg-white border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium flex items-center gap-2 text-stone-700">
                <FileText className="w-4 h-4 text-blue-500" />
                Content Preview {generatingPreview ? "(Generating...)" : ""}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <pre className="text-sm whitespace-pre-wrap font-mono leading-relaxed p-4 rounded-lg text-stone-700 bg-stone-50">
                  {markdown}
                </pre>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Instructions - Enhanced */}
          <Card className="mt-6 bg-white border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium text-stone-700">
                📋 How to Use with Gamma
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Step 1 */}
              <div>
                <h4 className="font-semibold mb-2 text-stone-800">
                  Step 1: Copy & Paste
                </h4>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-stone-600">
                  <li>Click <strong>&quot;Copy Content&quot;</strong> above</li>
                  <li>Go to <a href="https://gamma.app" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">gamma.app</a> and click <strong>&quot;Create new&quot;</strong></li>
                  <li>Select <strong>&quot;Paste in text&quot;</strong></li>
                  <li>Paste your content (Cmd/Ctrl + V)</li>
                </ol>
              </div>

              {/* Step 2 */}
              <div>
                <h4 className="font-semibold mb-2 text-stone-800">
                  Step 2: Choose Content Type
                </h4>
                <p className="text-sm mb-2 text-stone-600">
                  When asked <em>&quot;What do you want to do with this content?&quot;</em>, select:
                </p>
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <p className="text-sm font-medium text-blue-700">
                    ✓ <strong>&quot;Generate from notes or an outline&quot;</strong>
                  </p>
                  <p className="text-xs mt-1 text-blue-600">
                    This tells Gamma to use your structured content as the foundation for slide generation.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div>
                <h4 className="font-semibold mb-2 text-stone-800">
                  Step 3: Prompt Editor Settings
                </h4>
                <p className="text-sm mb-2 text-stone-600">
                  In the Prompt Editor, configure these settings:
                </p>
                <ul className="text-sm space-y-2 text-stone-600">
                  <li>
                    <strong>Amount of text:</strong> Select <span className="text-blue-500">&quot;Concise&quot;</span> for clean slides
                  </li>
                  <li>
                    <strong>Write for...</strong> Enter: <em>&quot;Emergency medicine clinicians, critical care physicians, and clinical researchers familiar with study design and statistics&quot;</em>
                  </li>
                  <li>
                    <strong>Tone:</strong> Enter: <em>&quot;Clear, concise, clinical, and objective&quot;</em>
                  </li>
                  <li>
                    <strong>Theme:</strong> Choose a professional theme (Vanilla, Howlite, or any dark theme work well)
                  </li>
                </ul>
              </div>

              {/* Step 4 */}
              <div>
                <h4 className="font-semibold mb-2 text-stone-800">
                  Step 4: Generate & Review
                </h4>
                <ul className="text-sm space-y-1.5 text-stone-600">
                  <li>• Click <strong>&quot;Continue to prompt editor&quot;</strong> then <strong>&quot;Generate&quot;</strong></li>
                  <li>• Review the generated slides</li>
                  <li>• Edit any slide titles or content as needed</li>
                  <li>• The PICO question makes an engaging title slide</li>
                </ul>
              </div>

              {/* Pro Tips */}
              <div className="p-4 rounded-lg bg-stone-100">
                <h4 className="font-semibold mb-2 text-amber-600">
                  💡 Pro Tips
                </h4>
                <ul className="text-sm space-y-1.5 text-stone-600">
                  <li>• Your title slide should hook the audience with the clinical question</li>
                  <li>• Use &quot;Card-by-card&quot; mode in Gamma if you want more control over each slide</li>
                  <li>• Add relevant images or diagrams to enhance visual appeal</li>
                  <li>• The &quot;---&quot; separators in the content tell Gamma where to break slides</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Done? Start fresh — large primary CTA at the very bottom so the
              user doesn&apos;t have to scroll back up to begin a new appraisal. */}
          <Card className="mt-6 bg-gradient-to-br from-blue-50 to-white border-blue-200">
            <CardContent className="py-8 px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <h3 className="text-lg font-semibold text-stone-800">
                  Ready for the next paper?
                </h3>
                <p className="text-sm text-stone-600 mt-1">
                  Clears this workspace and takes you to the upload screen.
                </p>
              </div>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  size="lg"
                  onClick={handleNewAppraisal}
                  className="bg-blue-600 hover:bg-blue-500 text-white gap-2 shadow-md"
                >
                  <Plus className="w-5 h-5" />
                  Start New Appraisal
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
