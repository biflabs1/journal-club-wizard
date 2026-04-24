"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  ChevronLeft,
  ChevronRight,
  Send,
  FileText,
  GraduationCap,
  CheckCircle2,
  Circle,
  Loader2,
  Download,
  Copy,
  Check,
  PanelLeftOpen,
  PanelLeftClose,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Sparkles,
  Clock,
  User,
  RefreshCw,
  CloudUpload,
  Upload,
  Link2,
  AlertCircle,
  BookOpen,
  LogOut,
  History,
  Settings,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import dynamic from "next/dynamic";
import { useJournalStore } from "@/lib/store";
import { JOURNAL_CLUB_STEPS, TOTAL_STEPS } from "@/lib/journalClubSteps";
import { enrichPicoSlide } from "@/lib/slideMarkdown";
import { useTheme } from "@/components/ThemeProvider";
import { createClient } from "@/lib/supabase/client";
import { getHomeRouteForRole } from "@/lib/auth";
import { getPresentationTitle } from "@/lib/articleTitle";
import type { UserRole } from "@/lib/types";

const PdfViewer = dynamic(
  () => import("@/components/PdfViewer").then((m) => m.PdfViewer),
  { ssr: false }
);

// ---------------------------------------------------------------------------
// Boutique Desk — the focused, distraction-free upload zone
// ---------------------------------------------------------------------------

function BoutiqueDesk() {
  const router = useRouter();
  const { setArticleText, setPdfBlobUrl } = useJournalStore();

  const [articleInput, setArticleInput] = useState("");
  const [inputMode, setInputMode] = useState<"upload" | "paste" | "url">("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);

  const pdfFileRef = useRef<File | null>(null);
  const canStart = articleInput.trim().length > 0;

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      alert("Please upload a PDF file");
      return;
    }
    setIsLoading(true);
    setFileName(file.name);
    pdfFileRef.current = file;
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-pdf", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Failed to parse PDF");
      const { text } = await res.json();
      setArticleInput(text);
    } catch {
      alert("Failed to parse PDF. Please try pasting the text instead.");
      setFileName(null);
      pdfFileRef.current = null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleUrlFetch = async () => {
    if (!urlInput.trim()) return;
    setIsLoading(true);
    setUrlError(null);
    try {
      const res = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch article");
      setArticleInput(data.text);
    } catch (error) {
      setUrlError(error instanceof Error ? error.message : "Failed to fetch article from URL");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload]
  );

  const handleStart = () => {
    if (pdfFileRef.current) {
      setPdfBlobUrl(URL.createObjectURL(pdfFileRef.current));
    } else {
      setPdfBlobUrl(null);
    }
    setArticleText(articleInput.trim(), fileName ?? undefined);
  };

  const modes = [
    { mode: "upload" as const, icon: Upload, label: "PDF" },
    { mode: "paste" as const, icon: FileText, label: "Text" },
    { mode: "url" as const, icon: Link2, label: "URL" },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
        className="w-full max-w-xl text-center mb-8"
      >
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#2D2A26]">
          What are we appraising today?
        </h1>
        <p className="mt-3 text-sm text-stone-400">
          Upload a PDF, paste article text, or fetch from a URL.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.25, 0.4, 0.25, 1] }}
        className="w-full max-w-xl bg-white rounded-2xl border border-stone-200 p-6 shadow-md"
      >
        {/* Mode toggles */}
        <div className="flex gap-2 mb-5 justify-center">
          {modes.map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              onClick={() => setInputMode(mode)}
              className={`h-8 px-4 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all border ${
                inputMode === mode
                  ? "bg-[#2D2A26] text-[#FDFBF7] border-[#2D2A26]"
                  : "bg-transparent text-stone-500 border-stone-200 hover:border-stone-400 hover:text-stone-700"
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>

        {/* Input area */}
        {inputMode === "upload" ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`relative h-[180px] rounded-xl flex flex-col items-center justify-center gap-2 transition-colors border border-dashed ${
              isDragging ? "border-stone-400 bg-stone-50" : "border-stone-200 hover:border-stone-300"
            }`}
          >
            {isLoading ? (
              <div className="text-center">
                <Loader2 className="w-5 h-5 text-stone-400 animate-spin mx-auto mb-2" />
                <p className="text-xs text-stone-400">Extracting text...</p>
              </div>
            ) : fileName ? (
              <div className="text-center px-4">
                <FileText className="w-5 h-5 text-stone-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-700">{fileName}</p>
                <p className="text-xs text-stone-400 mt-1">{articleInput.length.toLocaleString()} characters</p>
                <button
                  onClick={() => { setFileName(null); setArticleInput(""); pdfFileRef.current = null; }}
                  className="mt-2 text-xs text-stone-400 hover:text-stone-600 transition-colors"
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <Upload className="w-6 h-6 text-stone-300" />
                <p className="text-sm text-stone-400">Drop a PDF here or click to browse</p>
                <p className="text-[10px] text-stone-300">Supports published research articles</p>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </>
            )}
          </div>
        ) : inputMode === "paste" ? (
          <div className="h-[180px] flex flex-col">
            <Textarea
              placeholder="Paste article text here..."
              value={articleInput}
              onChange={(e) => setArticleInput(e.target.value)}
              className="flex-1 rounded-xl resize-none text-sm bg-transparent border-stone-200 hover:border-stone-300 focus:border-stone-400 placeholder:text-stone-300 text-stone-700"
            />
            {articleInput && (
              <p className="text-xs text-right mt-1.5 text-stone-400">{articleInput.length.toLocaleString()} characters</p>
            )}
          </div>
        ) : (
          <div className="h-[180px] flex flex-col justify-center space-y-3">
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder="https://pubmed.ncbi.nlm.nih.gov/..."
                value={urlInput}
                onChange={(e) => { setUrlInput(e.target.value); setUrlError(null); }}
                className="flex-1 h-10 rounded-xl text-sm bg-transparent border-stone-200 hover:border-stone-300 focus:border-stone-400 placeholder:text-stone-300 text-stone-700"
              />
              <button
                onClick={handleUrlFetch}
                disabled={!urlInput.trim() || isLoading}
                className="h-10 px-5 rounded-full text-sm font-medium bg-[#2D2A26] text-[#FDFBF7] hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Fetch"}
              </button>
            </div>
            {urlError && (
              <div className="flex items-start gap-2 p-2 rounded-lg bg-red-50 border border-red-100">
                <AlertCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />
                <p className="text-xs text-red-500">{urlError}</p>
              </div>
            )}
            {articleInput && !urlError && (
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100">
                <p className="text-xs text-emerald-600">Fetched {articleInput.length.toLocaleString()} characters</p>
              </div>
            )}
            {!urlError && !articleInput && (
              <p className="text-[10px] text-stone-400 leading-relaxed">
                URL extraction may not work for paywalled sites. For best results, upload the PDF.
              </p>
            )}
          </div>
        )}

        {/* Start button */}
        <div className="flex justify-center pt-5">
          <motion.button
            onClick={handleStart}
            disabled={!canStart}
            whileHover={canStart ? { scale: 1.02 } : {}}
            whileTap={canStart ? { scale: 0.98 } : {}}
            className={`px-7 py-2.5 rounded-full font-medium text-sm flex items-center gap-2 transition-colors ${
              canStart
                ? "bg-[#2D2A26] text-[#FDFBF7] hover:bg-stone-800"
                : "bg-stone-100 text-stone-300 cursor-not-allowed"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Start Appraisal
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

// Format time as mm:ss
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function WorkspacePage() {
  const router = useRouter();
  const supabase = createClient();
  const {
    articleText,
    articleFileName,
    pdfBlobUrl,
    presenterInfo,
    hasCompletedWelcome,
    startTime,
    evidenceMap,
    isDistilling,
    distillError,
    currentStepIndex,
    currentSubStepIndex,
    currentSubStepAnswers,
    completedSections,
    isAnalyzing,
    setPresenterInfo,
    completeWelcome,
    setEvidenceMap,
    setIsDistilling,
    setDistillError,
    setCurrentStepIndex,
    setCurrentSubStepIndex,
    setSubStepAnswer,
    clearCurrentSubStepAnswers,
    addCompletedSection,
    updateCompletedSection,
    setIsAnalyzing,
  } = useJournalStore();

  const [currentAnswer, setCurrentAnswer] = useState("");
  const [currentAiResponse, setCurrentAiResponse] = useState<string | null>(null);
  const [slideDraft, setSlideDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPdfVisible, setIsPdfVisible] = useState(false);
  const [isSectionsOpen, setIsSectionsOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [homeRoute, setHomeRoute] = useState("/dashboard/learner");
  
  // Welcome screen state
  const [presenterName, setPresenterName] = useState(presenterInfo?.name || "");
  const [trainingLevel, setTrainingLevel] = useState(presenterInfo?.trainingLevel || "");
  const [articleTitleInput, setArticleTitleInput] = useState("");
  const [useExtractedTitle, setUseExtractedTitle] = useState(true);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { theme } = useTheme();

  const currentStep = JOURNAL_CLUB_STEPS[currentStepIndex];
  const currentSubStep = currentStep?.subSteps[currentSubStepIndex];
  const totalSubSteps = currentStep?.subSteps.length || 0;
  const isLastSubStep = currentSubStepIndex === totalSubSteps - 1;
  const isFirstSubStep = currentSubStepIndex === 0;

  const completedSection = completedSections.find(
    (s) => s.stepId === currentStep?.id
  );

  // ── Section lock ─────────────────────────────────────────────────────────
  // Once the user has submitted a section for analysis, it is locked: they
  // can navigate the sub-steps to review what they wrote, but cannot edit
  // the answers or re-submit. This keeps the saved record honest (no
  // silent rewrites of the original answers + AI feedback) and removes the
  // accidental-edit-on-back-navigation footgun the user reported.
  //
  // The lock is purely UI — the data is unchanged. To "unlock" we'd need
  // an explicit Reset action, which is out of scope here.
  const isLocked = Boolean(completedSection);

  const extractedTitle = useMemo(() => {
    if (!articleText) return "Article";
    return getPresentationTitle(articleText, evidenceMap, evidenceMap?.meta?.title);
  }, [articleText, evidenceMap]);

  const progressPercentage = useMemo(() => {
    return Math.round((completedSections.length / TOTAL_STEPS) * 100);
  }, [completedSections.length]);

  // Timer effect
  useEffect(() => {
    if (!startTime) return;
    
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [startTime]);

  // Resolve role-aware home route for Exit/Back actions.
  useEffect(() => {
    let mounted = true;

    async function resolveHomeRoute() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) return;

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", session.user.id)
          .single();

        if (!mounted) return;
        const role = (profile?.role as UserRole) ?? "resident";
        setHomeRoute(getHomeRouteForRole(role));
      } catch {
        // Keep default learner route on transient auth/network failures.
      }
    }

    resolveHomeRoute();
    return () => {
      mounted = false;
    };
  }, [supabase]);

  // Keep the title field in sync with extractedTitle when the user hasn't manually
  // overridden it. This also fires when the evidenceMap arrives and upgrades the
  // suggestion from a raw text heuristic to a full presentation title.
  useEffect(() => {
    if (useExtractedTitle && extractedTitle) {
      setArticleTitleInput(extractedTitle);
    }
  }, [extractedTitle, useExtractedTitle]);

  // No redirect — if no article, we show the Boutique Desk below.

  // One-time distillation (evidence map) after welcome is completed
  useEffect(() => {
    const runDistill = async () => {
      if (!articleText || !hasCompletedWelcome) return;
      if (evidenceMap) return;
      if (isDistilling) return;

      setIsDistilling(true);
      setDistillError(null);
      try {
        const res = await fetch("/api/distill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            articleText,
            articleTitle: presenterInfo?.articleTitle,
          }),
        });

        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error(
            "Server error while preparing the article. Please ensure your OpenAI API key is configured in .env.local"
          );
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to prepare article");
        }

        setEvidenceMap(data.evidenceMap);
      } catch (e) {
        setDistillError(e instanceof Error ? e.message : "Failed to prepare article");
      } finally {
        setIsDistilling(false);
      }
    };

    runDistill();
  }, [
    articleText,
    hasCompletedWelcome,
    evidenceMap,
    isDistilling,
    presenterInfo?.articleTitle,
    setEvidenceMap,
    setIsDistilling,
    setDistillError,
  ]);

  // Load previous state when step changes
  useEffect(() => {
    if (completedSection) {
      setCurrentAiResponse(completedSection.aiResponse);
      // Apply PICO fallback synthesis on read — covers sections saved
      // before the enrichment helper existed as well as fresh ones.
      setSlideDraft(enrichPicoSlide(completedSection.finalSummaryBlock));
    } else {
      setCurrentAiResponse(null);
      setSlideDraft(null);
    }
    setCurrentAnswer("");
  }, [currentStepIndex, completedSection]);

  // Load answer for current substep and auto-focus.
  //
  // Two sources of truth, in priority order:
  //   1. completedSection.subStepAnswers — set when the user submitted this
  //      section. Survives navigating away and back, and is what we want
  //      to display in locked/review mode.
  //   2. currentSubStepAnswers — the transient in-progress draft, only
  //      meaningful for sections the user hasn't submitted yet.
  // We never auto-focus when the section is locked: focusing a disabled
  // textarea is meaningless and gives a misleading "you can type here" cue.
  useEffect(() => {
    if (!currentSubStep) {
      setCurrentAnswer("");
      return;
    }
    const savedAnswer = completedSection?.subStepAnswers?.[currentSubStep.id];
    const draftAnswer = currentSubStepAnswers[currentSubStep.id];
    setCurrentAnswer(savedAnswer ?? draftAnswer ?? "");

    if (!isLocked) {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }
  }, [currentSubStepIndex, currentSubStep, currentSubStepAnswers, completedSection, isLocked]);

  const handleWelcomeSubmit = () => {
    const finalTitle = useExtractedTitle ? extractedTitle : articleTitleInput;
    setPresenterInfo({
      name: presenterName.trim() || "Anonymous",
      trainingLevel: trainingLevel.trim() || "Professional",
      articleTitle: finalTitle,
    });
    completeWelcome();
  };

  const handleNext = async () => {
    if (!currentSubStep) return;

    // Locked section → "Next" is a navigation-only button; never write
    // back into the store and never trigger a re-submit.
    if (isLocked) {
      if (!isLastSubStep) {
        setCurrentSubStepIndex(currentSubStepIndex + 1);
      }
      return;
    }

    if (!currentAnswer.trim()) return;
    setSubStepAnswer(currentSubStep.id, currentAnswer.trim());

    if (isLastSubStep) {
      await handleSubmitToAI();
    } else {
      setCurrentSubStepIndex(currentSubStepIndex + 1);
      setCurrentAnswer("");
    }
  };

  const handleSubmitToAI = async () => {
    if (!currentStep) return;

    setIsAnalyzing(true);
    setCurrentAiResponse(null);
    setSlideDraft(null);

    const allAnswers = {
      ...currentSubStepAnswers,
      [currentSubStep!.id]: currentAnswer.trim(),
    };

    const combinedAttempt = currentStep.subSteps
      .map((sub) => `**${sub.question}**\n${allAnswers[sub.id] || "[Not answered]"}`)
      .join("\n\n");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentStepId: currentStep.id,
          userAttempt: combinedAttempt,
          evidenceMap,
          // Back-compat fallback (should be unused once distillation succeeds)
          articleText: evidenceMap ? undefined : articleText,
        }),
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server error: Please ensure your OpenAI API key is configured in .env.local");
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed");
      }

      // Synthesize a PICO fallback for "The Question" before persisting
      // so the slide is correct in-session AND on later reloads. If the
      // model already provided a good question this is a no-op.
      const enrichedSlide = enrichPicoSlide(data.slide_markdown);

      setCurrentAiResponse(data.feedback);
      setSlideDraft(enrichedSlide);

      const sectionData = {
        stepId: currentStep.id,
        userAttempt: combinedAttempt,
        subStepAnswers: allAnswers,
        aiResponse: data.feedback,
        finalSummaryBlock: enrichedSlide,
        completedAt: new Date(),
      };

      if (completedSection) {
        updateCompletedSection(sectionData);
      } else {
        addCompletedSection(sectionData);
      }
    } catch (error) {
      console.error("Analysis error:", error);
      setCurrentAiResponse(
        error instanceof Error
          ? error.message
          : "Sorry, there was an error. Please try again."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleNext();
    }
  };

  const handleBack = () => {
    if (currentSubStepIndex > 0) {
      // Don't overwrite the locked record with whatever happens to be
      // sitting in the textarea (which, in locked mode, is just the saved
      // answer rendered read-only — but defensively skip the write anyway).
      if (!isLocked && currentAnswer.trim()) {
        setSubStepAnswer(currentSubStep!.id, currentAnswer.trim());
      }
      setCurrentSubStepIndex(currentSubStepIndex - 1);
    } else if (currentStepIndex > 0) {
      clearCurrentSubStepAnswers();
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const navigateStep = (direction: "prev" | "next") => {
    if (direction === "prev" && currentStepIndex > 0) {
      clearCurrentSubStepAnswers();
      setCurrentStepIndex(currentStepIndex - 1);
    } else if (direction === "next" && currentStepIndex < TOTAL_STEPS - 1) {
      clearCurrentSubStepAnswers();
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };

  const navigateToSubStep = (subStepIdx: number) => {
    // Same guard as handleBack: never write back a draft when the section
    // is already locked.
    if (!isLocked && currentAnswer.trim() && currentSubStep) {
      setSubStepAnswer(currentSubStep.id, currentAnswer.trim());
    }
    setCurrentSubStepIndex(subStepIdx);
  };

  const handleCopy = async () => {
    if (slideDraft) {
      await navigator.clipboard.writeText(slideDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveAppraisal = async () => {
    if (completedSections.length === 0) return;
    setIsSaving(true);
    setSaveStatus("idle");
    try {
      const finalTitle = presenterInfo?.articleTitle || extractedTitle || "Untitled Article";
      const response = await fetch("/api/save-appraisal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article_title: finalTitle,
          article_filename: articleFileName ?? null,
          sections: completedSections,
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save");
      }
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  const allCompleted = completedSections.length === TOTAL_STEPS;

  // ── Boutique Desk: no article loaded yet ──────────────────────────────────
  if (!articleText) {
    return <BoutiqueDesk />;
  }

  // Welcome Screen (unlabeled)
  if (!hasCompletedWelcome) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${
        theme === "dark" ? "bg-zinc-950" : "bg-background"
      }`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className={`w-full max-w-lg rounded-xl overflow-hidden shadow-2xl ${
            theme === "dark"
              ? "bg-zinc-900 border border-zinc-800"
              : "bg-white border border-slate-200"
          }`}
        >
          {/* Header */}
          <div className={`px-6 py-5 border-b ${
            theme === "dark" ? "border-zinc-800" : "border-slate-200"
          }`}>
            <h1 className={`text-xl font-semibold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
              Welcome to Journal Club
            </h1>
            <p className={`text-sm mt-1 ${theme === "dark" ? "text-zinc-400" : "text-slate-500"}`}>
              Let's get you set up. This will take about 60 minutes total.
            </p>
          </div>

          {/* Form */}
          <div className="p-6 space-y-5">
            {/* Presenter Name */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${theme === "dark" ? "text-zinc-300" : "text-slate-700"}`}>
                Your Name
              </label>
              <input
                type="text"
                value={presenterName}
                onChange={(e) => setPresenterName(e.target.value)}
                placeholder="Dr. Jane Smith"
                className={`w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none transition-colors ${
                  theme === "dark"
                    ? "bg-zinc-800 border border-zinc-700 text-white placeholder:text-zinc-500 focus:border-blue-500"
                    : "bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-blue-500"
                }`}
              />
            </div>

            {/* Training Level */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${theme === "dark" ? "text-zinc-300" : "text-slate-700"}`}>
                Training Level
              </label>
              <select
                value={trainingLevel}
                onChange={(e) => setTrainingLevel(e.target.value)}
                className={`w-full px-3 py-2.5 rounded-lg text-sm focus:outline-none transition-colors ${
                  theme === "dark"
                    ? "bg-zinc-800 border border-zinc-700 text-white focus:border-blue-500"
                    : "bg-white border border-slate-300 text-slate-900 focus:border-blue-500"
                }`}
              >
                <option value="">Select your level</option>
                <option value="Medical Student">Medical Student</option>
                <option value="PGY-1 / Intern">PGY-1 / Intern</option>
                <option value="PGY-2">PGY-2</option>
                <option value="PGY-3">PGY-3</option>
                <option value="PGY-4">PGY-4</option>
                <option value="Fellow">Fellow</option>
                <option value="Attending">Attending</option>
                <option value="Researcher">Researcher</option>
                <option value="Advanced Practice Provider">Advanced Practice Provider</option>
                <option value="Pharmacist">Pharmacist</option>
                <option value="Other Professional">Other Professional</option>
              </select>
            </div>

            {/* Article Title */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${theme === "dark" ? "text-zinc-300" : "text-slate-700"}`}>
                Article Title
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={useExtractedTitle ? extractedTitle : articleTitleInput}
                  onChange={(e) => {
                    setArticleTitleInput(e.target.value);
                    setUseExtractedTitle(false);
                  }}
                  placeholder="Article title..."
                  className={`w-full px-3 py-2.5 pr-10 rounded-lg text-sm focus:outline-none transition-colors ${
                    useExtractedTitle
                      ? theme === "dark"
                        ? "bg-zinc-800/50 border border-zinc-700 text-zinc-400 focus:border-blue-500"
                        : "bg-slate-100 border border-slate-300 text-slate-500 focus:border-blue-500"
                      : theme === "dark"
                        ? "bg-zinc-800 border border-zinc-700 text-white focus:border-blue-500"
                        : "bg-white border border-slate-300 text-slate-900 focus:border-blue-500"
                  }`}
                />
                {!useExtractedTitle && (
                  <button
                    onClick={() => setUseExtractedTitle(true)}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded hover:bg-zinc-700/50 transition-colors ${
                      theme === "dark" ? "text-zinc-400 hover:text-zinc-200" : "text-slate-400 hover:text-slate-600"
                    }`}
                    title="Reset to extracted title"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className={`text-xs mt-1.5 ${theme === "dark" ? "text-zinc-500" : "text-slate-400"}`}>
                AI-generated presentation title (Hook: Key Terms in Context). Edit anytime.
              </p>
            </div>

            {/* Time Estimate */}
            <div className={`flex items-center gap-3 p-3 rounded-lg ${
              theme === "dark" ? "bg-zinc-800/50" : "bg-slate-100"
            }`}>
              <Clock className={`w-5 h-5 ${theme === "dark" ? "text-zinc-400" : "text-slate-500"}`} />
              <div>
                <p className={`text-sm font-medium ${theme === "dark" ? "text-zinc-200" : "text-slate-700"}`}>
                  Estimated time: ~60 minutes
                </p>
                <p className={`text-xs ${theme === "dark" ? "text-zinc-500" : "text-slate-500"}`}>
                  9 sections to complete
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`px-6 py-4 border-t flex justify-between items-center ${
            theme === "dark" ? "border-zinc-800 bg-zinc-900/50" : "border-slate-200 bg-slate-50"
          }`}>
            <Button
              variant="ghost"
              onClick={() => router.push(homeRoute)}
              className={theme === "dark" ? "text-zinc-400 hover:text-zinc-200" : "text-slate-500 hover:text-slate-700"}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
            <button
              onClick={handleWelcomeSubmit}
              className="btn-primary px-6 py-2.5 text-sm font-medium flex items-center gap-2"
            >
              Begin Appraisal
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Main Workspace
  // If welcome is complete but the evidence map isn't ready yet, show a clean prep screen.
  if (hasCompletedWelcome && (!evidenceMap || isDistilling || distillError)) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-6 ${
          theme === "dark" ? "bg-zinc-950" : "bg-background"
        }`}
      >
        <div
          className={`w-full max-w-lg rounded-xl overflow-hidden shadow-2xl ${
            theme === "dark"
              ? "bg-zinc-900 border border-zinc-800"
              : "bg-white border border-slate-200"
          }`}
        >
          <div
            className={`px-6 py-5 border-b ${
              theme === "dark" ? "border-zinc-800" : "border-slate-200"
            }`}
          >
            <h1
              className={`text-xl font-semibold ${
                theme === "dark" ? "text-white" : "text-slate-900"
              }`}
            >
              Preparing your article
            </h1>
            <p
              className={`text-sm mt-1 ${
                theme === "dark" ? "text-zinc-400" : "text-slate-500"
              }`}
            >
              We extract an evidence map once, so your coaching stays high-quality and faster per
              section.
            </p>
          </div>

          <div className="p-6">
            {distillError ? (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-lg ${
                    theme === "dark"
                      ? "bg-red-500/10 border border-red-500/30 text-red-200"
                      : "bg-red-50 border border-red-200 text-red-700"
                  }`}
                >
                  <p className="text-sm font-medium">Couldn’t prepare the article</p>
                  <p className="text-xs mt-1 opacity-90">{distillError}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setDistillError(null);
                      setEvidenceMap(null);
                    }}
                    className="btn-primary px-4 py-2 text-sm"
                  >
                    Retry
                  </button>
                  <Button variant="ghost" onClick={() => router.push(homeRoute)}>
                    Back
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                <p className={`text-sm ${theme === "dark" ? "text-zinc-300" : "text-slate-600"}`}>
                  Building evidence map…
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-workspace flex flex-col">
      {/* Header */}
      <header className={`h-12 border-b backdrop-blur-sm flex items-center px-4 shrink-0 relative z-[90] ${
        theme === "dark" 
          ? "border-zinc-800 bg-zinc-950/90" 
          : "border-slate-200 bg-white/90"
      }`}>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(homeRoute)}
            className={`h-8 px-2 shrink-0 ${
              theme === "dark"
                ? "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
            }`}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Exit
          </Button>
          <div className={`h-4 w-px shrink-0 ${theme === "dark" ? "bg-zinc-800" : "bg-slate-200"}`} />
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsPdfVisible(!isPdfVisible)}
            className={`h-8 px-2 shrink-0 ${
              theme === "dark"
                ? "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
            }`}
          >
            {isPdfVisible ? (
              <PanelLeftClose className="w-4 h-4 mr-1.5" />
            ) : (
              <PanelLeftOpen className="w-4 h-4 mr-1.5" />
            )}
            {isPdfVisible ? "Hide" : "Show"} Article
          </Button>
          
          <div className={`h-4 w-px shrink-0 ${theme === "dark" ? "bg-zinc-800" : "bg-slate-200"}`} />
          
          {/* Presenter & Time */}
          <div className="flex items-center gap-3">
            {/* Profile badge with dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className={`flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs transition-colors ${
                  theme === "dark"
                    ? "bg-zinc-800/60 hover:bg-zinc-700 text-zinc-300"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>{presenterInfo?.trainingLevel || presenterInfo?.name || "Profile"}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${isProfileMenuOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {isProfileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-[95]"
                      onClick={() => setIsProfileMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.13 }}
                      className={`absolute left-0 top-full mt-2 w-52 rounded-lg shadow-xl z-[110] overflow-hidden ${
                        theme === "dark"
                          ? "bg-zinc-900 border border-zinc-700"
                          : "bg-white border border-slate-200"
                      }`}
                    >
                      {/* Identity header */}
                      {(presenterInfo?.name || presenterInfo?.trainingLevel) && (
                        <div className={`px-3 py-2.5 border-b ${theme === "dark" ? "border-zinc-800" : "border-slate-100"}`}>
                          {presenterInfo?.name && (
                            <p className={`text-xs font-semibold truncate ${theme === "dark" ? "text-zinc-200" : "text-slate-800"}`}>
                              {presenterInfo.name}
                            </p>
                          )}
                          {presenterInfo?.trainingLevel && (
                            <p className={`text-xs ${theme === "dark" ? "text-zinc-500" : "text-slate-400"}`}>
                              {presenterInfo.trainingLevel}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Menu items */}
                      <div className="p-1">
                        <button
                          onClick={() => { setIsProfileMenuOpen(false); router.push("/dashboard/learner"); }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
                            theme === "dark"
                              ? "text-zinc-300 hover:bg-zinc-800"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <History className="w-4 h-4 shrink-0" />
                          Appraisal History
                        </button>
                        <button
                          onClick={() => { setIsProfileMenuOpen(false); router.push("/settings"); }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
                            theme === "dark"
                              ? "text-zinc-300 hover:bg-zinc-800"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <Settings className="w-4 h-4 shrink-0" />
                          Settings
                        </button>

                        <div className={`my-1 h-px ${theme === "dark" ? "bg-zinc-800" : "bg-slate-100"}`} />

                        <button
                          onClick={async () => {
                            setIsProfileMenuOpen(false);
                            await supabase.auth.signOut();
                            router.push("/");
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
                            theme === "dark"
                              ? "text-red-400 hover:bg-zinc-800"
                              : "text-red-600 hover:bg-red-50"
                          }`}
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <span className={`text-xs flex items-center gap-1.5 font-mono ${
              theme === "dark" ? "text-zinc-500" : "text-slate-500"
            }`}>
              <Clock className="w-3.5 h-3.5" />
              {formatTime(elapsedTime)}
            </span>
          </div>
        </div>

        {/* Progress & Sections Dropdown */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Sections Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsSectionsOpen(!isSectionsOpen)}
              className={`flex items-center gap-2 h-8 px-3 rounded-md text-sm transition-colors ${
                theme === "dark"
                  ? "bg-zinc-800/50 hover:bg-zinc-800 text-zinc-300"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              <span className="font-medium">{completedSections.length}/{TOTAL_STEPS}</span>
              <div className={`w-16 h-1.5 rounded-full overflow-hidden ${theme === "dark" ? "bg-zinc-700" : "bg-slate-300"}`}>
                <motion.div
                  className="h-full bg-blue-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercentage}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform ${isSectionsOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {/* Dropdown Menu */}
            <AnimatePresence>
              {isSectionsOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-[95]" 
                    onClick={() => setIsSectionsOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 top-full mt-2 w-72 rounded-lg shadow-xl z-[110] overflow-hidden ${
                      theme === "dark"
                        ? "bg-zinc-900 border border-zinc-700"
                        : "bg-white border border-slate-200"
                    }`}
                  >
                    <div className={`p-2 border-b ${theme === "dark" ? "border-zinc-800" : "border-slate-100"}`}>
                      <p className={`text-xs font-semibold uppercase tracking-wider px-2 ${theme === "dark" ? "text-zinc-400" : "text-slate-500"}`}>
                        All Sections
                      </p>
                    </div>
                    <ScrollArea className="max-h-80">
                      <div className="p-1">
                        {JOURNAL_CLUB_STEPS.map((step, idx) => {
                          const completed = completedSections.some(s => s.stepId === step.id);
                          const isCurrent = idx === currentStepIndex;
                          return (
                            <button
                              key={step.id}
                              onClick={() => {
                                clearCurrentSubStepAnswers();
                                setCurrentStepIndex(idx);
                                setIsSectionsOpen(false);
                              }}
                              className={`w-full flex items-center gap-2.5 p-2.5 rounded-md text-left transition-colors ${
                                isCurrent
                                  ? "bg-blue-600/20 text-blue-100"
                                  : theme === "dark"
                                    ? "hover:bg-zinc-800 text-zinc-300"
                                    : "hover:bg-slate-100 text-slate-700"
                              }`}
                            >
                              {completed ? (
                                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                              ) : (
                                <Circle className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-blue-400' : 'text-zinc-600'}`} />
                              )}
                              <span className="text-sm font-medium truncate">
                                {idx + 1}. {step.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          
          {allCompleted && (
            <Button
              size="sm"
              onClick={() => router.push("/export")}
              className="btn-primary h-8 text-sm font-medium"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Export
            </Button>
          )}
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - PDF Viewer (Collapsible) */}
        <AnimatePresence>
          {isPdfVisible && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 500, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-r border-zinc-800 flex flex-col shrink-0 pdf-viewer-container overflow-hidden"
            >
              <div className="h-10 px-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                <span className="text-xs font-medium text-zinc-400 flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  Article PDF
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsPdfVisible(false)}
                  className="text-zinc-500 hover:text-zinc-300 h-6 w-6 p-0"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-hidden bg-zinc-950">
                {pdfBlobUrl ? (
                  <PdfViewer url={pdfBlobUrl} fallbackText={articleText || undefined} />
                ) : (
                  <ScrollArea className="h-full">
                    <div className="p-3">
                      <pre className="text-xs text-zinc-400 whitespace-pre-wrap font-sans leading-relaxed break-words">
                        {articleText}
                      </pre>
                    </div>
                  </ScrollArea>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center Panel - Active Workspace (Now Full Width) */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Step Navigation */}
          <div className={`min-h-[72px] px-4 py-2 border-b flex items-center justify-between shrink-0 ${
            theme === "dark"
              ? "border-zinc-800 bg-zinc-950/50"
              : "border-slate-200 bg-slate-50/50"
          }`}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigateStep("prev")}
              disabled={currentStepIndex === 0}
              className={`h-8 ${
                theme === "dark"
                  ? "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            
            <div className="text-center max-w-[620px] px-4">
              <h2 className={`text-lg font-semibold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                {currentStep?.title}
              </h2>
              {currentStep?.sectionIntro && (
                <p className="mt-0.5 text-xs text-stone-500 max-w-md">
                  {currentStep.sectionIntro}
                </p>
              )}
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigateStep("next")}
              disabled={currentStepIndex === TOTAL_STEPS - 1}
              className={`h-8 ${
                theme === "dark"
                  ? "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Workspace Content - Single Column */}
          <ScrollArea className="flex-1">
            <div className="p-6 max-w-2xl mx-auto space-y-4">
              {/* Question Card */}
              <motion.div
                key={`${currentStepIndex}-${currentSubStepIndex}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="workspace-card overflow-hidden"
              >
                {/* Sub-step Progress */}
                <div className={`px-4 py-3 border-b flex items-center justify-between gap-3 ${theme === "dark" ? "border-zinc-800" : "border-slate-200"}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-sm font-medium ${theme === "dark" ? "text-zinc-400" : "text-slate-500"}`}>
                      Question {currentSubStepIndex + 1} of {totalSubSteps}
                    </span>
                    {isLocked && (
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide px-1.5 py-0.5 rounded ${
                          theme === "dark"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                        title="This section was already submitted. Answers are read-only."
                      >
                        <Lock className="w-3 h-3" />
                        Submitted
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {currentStep?.subSteps.map((sub, idx) => {
                      // Once a section is locked, every dot reflects a saved
                      // answer. Otherwise fall back to the in-progress draft.
                      const hasAnswer = isLocked
                        ? Boolean(completedSection?.subStepAnswers?.[sub.id])
                        : Boolean(currentSubStepAnswers[sub.id]);
                      const isCurrent = idx === currentSubStepIndex;
                      return (
                        <button
                          key={idx}
                          onClick={() => navigateToSubStep(idx)}
                          className={`w-2 h-2 rounded-full transition-all ${
                            hasAnswer && !isCurrent
                              ? "bg-green-500"
                              : isCurrent
                              ? "bg-blue-500 ring-2 ring-blue-500/30"
                              : "bg-zinc-700 hover:bg-zinc-600"
                          }`}
                          title={`Question ${idx + 1}`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Question */}
                <div className={`p-4 border-b ${theme === "dark" ? "border-zinc-800" : "border-slate-200"}`}>
                  <p className={`text-base font-medium leading-relaxed ${theme === "dark" ? "text-zinc-100" : "text-slate-800"}`}>
                    {currentSubStep?.question}
                  </p>
                </div>

                {/* Input */}
                <div className="p-4">
                  {currentSubStep?.options ? (
                    <div className="space-y-2">
                      {currentSubStep.options.map((option) => (
                          <button
                            key={option}
                            onClick={() => {
                              if (isLocked) return;
                              setCurrentAnswer(option);
                            }}
                            disabled={isAnalyzing || isLocked}
                            aria-disabled={isLocked}
                            className={`w-full p-3 rounded-md text-sm text-left transition-all ${
                              isLocked && currentAnswer !== option
                                ? "opacity-50 cursor-not-allowed"
                                : ""
                            } ${
                              isLocked ? "cursor-not-allowed" : ""
                            } ${
                              currentAnswer === option
                                ? "bg-blue-600/20 border-blue-500 text-blue-100 border"
                                : theme === "dark"
                                  ? "bg-zinc-900/50 border border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800/50"
                                  : "bg-slate-50 border border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-100"
                            }`}
                          >
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              currentAnswer === option
                                ? "border-blue-500 bg-blue-500"
                                : theme === "dark" ? "border-zinc-500" : "border-slate-400"
                            }`}>
                              {currentAnswer === option && (
                                <div className="w-2 h-2 rounded-full bg-white" />
                              )}
                            </div>
                            {option}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      ref={textareaRef}
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={isAnalyzing || isLocked}
                      readOnly={isLocked}
                      placeholder={
                        isLocked
                          ? "(no answer recorded)"
                          : currentSubStep?.placeholder || "Enter your response..."
                      }
                      className={`w-full min-h-[100px] p-3 rounded-md resize-none text-sm focus:outline-none transition-colors ${
                        isLocked ? "cursor-not-allowed opacity-90" : ""
                      } ${
                        theme === "dark"
                          ? "bg-zinc-900/50 border border-zinc-700 text-zinc-200 placeholder:text-zinc-500 focus:border-zinc-500"
                          : "bg-white border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:border-blue-500"
                      }`}
                    />
                  )}
                  
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleBack}
                        disabled={isFirstSubStep && currentStepIndex === 0}
                        className={`btn-secondary text-xs h-8 px-3 flex items-center gap-1 ${
                          isFirstSubStep && currentStepIndex === 0
                            ? "opacity-50 cursor-not-allowed"
                            : ""
                        }`}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back
                      </button>
                      <span className={`text-xs ${theme === "dark" ? "text-zinc-500" : "text-slate-500"}`}>
                        {isLocked ? "Reviewing saved answers" : "Enter to continue"}
                      </span>
                    </div>

                    {/* Primary action.
                        - Live section: "Next" / "Submit for Analysis" as before.
                        - Locked section: at the LAST sub-step we hide the
                          button entirely (re-submit is not allowed; the
                          "Continue to Next Section" CTA below the AI
                          response covers forward motion). At earlier
                          sub-steps we keep "Next" but make it
                          navigation-only and always enabled, so the user
                          can step through and review what they wrote. */}
                    {isLocked ? (
                      isLastSubStep ? null : (
                        <button
                          onClick={handleNext}
                          className="btn-secondary text-sm h-9 px-4 flex items-center gap-2"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )
                    ) : (
                      <button
                        onClick={handleNext}
                        disabled={!currentAnswer.trim() || isAnalyzing}
                        className="btn-primary text-sm h-9 px-4 flex items-center gap-2"
                      >
                        {isAnalyzing ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Analyzing...
                          </>
                        ) : isLastSubStep ? (
                          <>
                            <Send className="w-4 h-4" />
                            Submit for Analysis
                          </>
                        ) : (
                          <>
                            Next
                            <ChevronRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Coach Response - Slides up from below */}
              <AnimatePresence mode="wait">
                {isAnalyzing && (
                  <motion.div
                    key="analyzing"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="workspace-card p-8 text-center"
                  >
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
                    <p className={`text-sm ${theme === "dark" ? "text-zinc-400" : "text-slate-500"}`}>Analyzing your responses...</p>
                  </motion.div>
                )}

                {!isAnalyzing && (slideDraft || currentAiResponse) && (
                  <motion.div
                    key="response"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4"
                  >
                    {/* Slide Draft Card */}
                    {slideDraft && (
                      <div className="slide-draft-card overflow-hidden">
                        <div className={`px-4 py-3 border-b flex items-center justify-between ${
                          theme === "dark" ? "border-zinc-700 bg-zinc-900/50" : "border-slate-200 bg-slate-50"
                        }`}>
                          <span className={`text-sm font-semibold flex items-center gap-2 ${theme === "dark" ? "text-zinc-200" : "text-slate-700"}`}>
                            <Sparkles className="w-4 h-4 text-blue-400" />
                            Slide Draft
                          </span>
                          <button
                            onClick={handleCopy}
                            className={`transition-colors p-1.5 rounded ${
                              theme === "dark"
                                ? "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                                : "text-slate-400 hover:text-slate-600 hover:bg-slate-200"
                            }`}
                            title="Copy to clipboard"
                          >
                            {copied ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <div className="p-4">
                          <div className="prose-clinical text-sm">
                            <ReactMarkdown>{slideDraft}</ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Coach Feedback */}
                    {currentAiResponse && (
                      <div className="workspace-card overflow-hidden">
                        <div className={`px-4 py-3 border-b ${
                          theme === "dark" ? "border-zinc-800 bg-zinc-900/30" : "border-slate-200 bg-slate-50"
                        }`}>
                          <span className={`text-sm font-semibold flex items-center gap-2 ${theme === "dark" ? "text-zinc-200" : "text-slate-700"}`}>
                            <GraduationCap className="w-4 h-4 text-blue-400" />
                            Journal Coach
                          </span>
                        </div>
                        <div className="p-4">
                          <div className="prose-clinical text-sm">
                            <ReactMarkdown>{currentAiResponse}</ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Prominent Next Section Button */}
                    {currentStepIndex < TOTAL_STEPS - 1 && (
                      <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        onClick={() => navigateStep("next")}
                        className="w-full py-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-base flex items-center justify-center gap-2 transition-colors"
                      >
                        Continue to Next Section
                        <ArrowRight className="w-5 h-5" />
                      </motion.button>
                    )}

                    {currentStepIndex === TOTAL_STEPS - 1 && allCompleted && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="flex flex-col gap-3"
                      >
                        {/* Save to Dashboard */}
                        <button
                          onClick={handleSaveAppraisal}
                          disabled={isSaving || saveStatus === "saved"}
                          className={`w-full py-4 rounded-lg font-medium text-base flex items-center justify-center gap-2 transition-colors ${
                            saveStatus === "saved"
                              ? "bg-emerald-700 text-white cursor-default"
                              : saveStatus === "error"
                              ? "bg-red-600 hover:bg-red-500 text-white"
                              : "bg-slate-700 hover:bg-slate-600 text-white"
                          }`}
                        >
                          {isSaving ? (
                            <><Loader2 className="w-5 h-5 animate-spin" />Saving…</>
                          ) : saveStatus === "saved" ? (
                            <><Check className="w-5 h-5" />Saved to Dashboard</>
                          ) : saveStatus === "error" ? (
                            <><CloudUpload className="w-5 h-5" />Retry Save</>
                          ) : (
                            <><CloudUpload className="w-5 h-5" />Save to Dashboard</>
                          )}
                        </button>

                        {/* Export */}
                        <button
                          onClick={() => router.push("/export")}
                          className="w-full py-4 rounded-lg bg-green-600 hover:bg-green-500 text-white font-medium text-base flex items-center justify-center gap-2 transition-colors"
                        >
                          Export Your Appraisal
                          <Download className="w-5 h-5" />
                        </button>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
