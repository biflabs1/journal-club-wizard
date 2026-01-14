"use client";

import { useEffect, useState, useMemo, useRef } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useJournalStore } from "@/lib/store";
import { JOURNAL_CLUB_STEPS, TOTAL_STEPS } from "@/lib/journalClubSteps";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/components/ThemeProvider";

// Extract article title from text (usually the first substantial line)
function extractArticleTitle(text: string): string {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const line = lines[i];
    if (line.length > 20 && line.length < 200 && 
        !line.match(/^\d{4}/) &&
        !line.match(/^(JAMA|BMJ|Lancet|NEJM)/i) &&
        !line.match(/^(doi|http|www)/i) &&
        !line.match(/^(original|research|article|investigation)/i)) {
      return line.length > 100 ? line.substring(0, 97) + "..." : line;
    }
  }
  
  return lines[0]?.substring(0, 60) || "Article";
}

// Format time as mm:ss
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function WorkspacePage() {
  const router = useRouter();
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
  const [elapsedTime, setElapsedTime] = useState(0);
  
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

  const extractedTitle = useMemo(() => {
    if (!articleText) return "Article";
    return extractArticleTitle(articleText);
  }, [articleText]);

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

  // Initialize article title from extracted
  useEffect(() => {
    if (extractedTitle && !articleTitleInput) {
      setArticleTitleInput(extractedTitle);
    }
  }, [extractedTitle, articleTitleInput]);

  // Redirect if not set up
  useEffect(() => {
    if (!articleText) {
      router.push("/");
    }
  }, [articleText, router]);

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
      setSlideDraft(completedSection.finalSummaryBlock);
    } else {
      setCurrentAiResponse(null);
      setSlideDraft(null);
    }
    setCurrentAnswer("");
  }, [currentStepIndex, completedSection]);

  // Load answer for current substep and auto-focus
  useEffect(() => {
    if (currentSubStep && currentSubStepAnswers[currentSubStep.id]) {
      setCurrentAnswer(currentSubStepAnswers[currentSubStep.id]);
    } else {
      setCurrentAnswer("");
    }
    // Auto-focus the textarea when question changes
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 100);
  }, [currentSubStepIndex, currentSubStep, currentSubStepAnswers]);

  const handleWelcomeSubmit = () => {
    const finalTitle = useExtractedTitle ? extractedTitle : articleTitleInput;
    setPresenterInfo({
      name: presenterName.trim() || "Anonymous",
      trainingLevel: trainingLevel.trim() || "Resident",
      articleTitle: finalTitle,
    });
    completeWelcome();
  };

  const handleNext = async () => {
    if (!currentAnswer.trim() || !currentSubStep) return;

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

      const slideMatch = data.assistantMessage.match(/---SLIDE DRAFT---([\s\S]*?)---END SLIDE---/);
      const extractedSlide = slideMatch ? slideMatch[1].trim() : null;
      const coachFeedback = data.assistantMessage
        .replace(/---SLIDE DRAFT---[\s\S]*?---END SLIDE---/, "")
        .trim();

      setCurrentAiResponse(coachFeedback);
      setSlideDraft(extractedSlide || data.finalSummaryBlock);

      const sectionData = {
        stepId: currentStep.id,
        userAttempt: combinedAttempt,
        subStepAnswers: allAnswers,
        aiResponse: coachFeedback,
        finalSummaryBlock: extractedSlide || data.finalSummaryBlock || "",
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
      if (currentAnswer.trim()) {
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
    if (currentAnswer.trim() && currentSubStep) {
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

  const allCompleted = completedSections.length === TOTAL_STEPS;

  if (!articleText) return null;

  // Welcome Screen (unlabeled)
  if (!hasCompletedWelcome) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${
        theme === "dark" ? "bg-zinc-950" : "bg-slate-50"
      }`}>
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        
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
                <option value="Intern">Intern</option>
                <option value="PGY-1">PGY-1</option>
                <option value="PGY-2">PGY-2</option>
                <option value="PGY-3">PGY-3</option>
                <option value="PGY-4">PGY-4</option>
                <option value="Fellow">Fellow</option>
                <option value="Attending">Attending</option>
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
                Auto-extracted from your document. Click to edit if needed.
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
              onClick={() => router.push("/")}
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
          theme === "dark" ? "bg-zinc-950" : "bg-slate-50"
        }`}
      >
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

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
                  <Button variant="ghost" onClick={() => router.push("/")}>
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
      <header className={`h-12 border-b backdrop-blur-sm flex items-center px-4 shrink-0 ${
        theme === "dark" 
          ? "border-zinc-800 bg-zinc-950/90" 
          : "border-slate-200 bg-white/90"
      }`}>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/")}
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
            {presenterInfo?.name && (
              <span className={`text-xs flex items-center gap-1.5 ${theme === "dark" ? "text-zinc-500" : "text-slate-500"}`}>
                <User className="w-3.5 h-3.5" />
                {presenterInfo.name}
              </span>
            )}
            <span className={`text-xs flex items-center gap-1.5 font-mono ${
              theme === "dark" ? "text-zinc-500" : "text-slate-500"
            }`}>
              <Clock className="w-3.5 h-3.5" />
              {formatTime(elapsedTime)} / ~60 min
            </span>
          </div>
        </div>

        {/* Progress & Sections Dropdown */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Theme Toggle */}
          <ThemeToggle />
          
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
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsSectionsOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 top-full mt-2 w-72 rounded-lg shadow-xl z-50 overflow-hidden ${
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
                  <iframe
                    src={pdfBlobUrl + "#view=FitH"}
                    width="100%"
                    height="100%"
                    title="PDF"
                    className="bg-white"
                  />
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
          <div className={`h-14 px-4 border-b flex items-center justify-between shrink-0 ${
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
            
            <div className="text-center">
              <p className="text-[11px] font-medium text-blue-500 uppercase tracking-wider">
                Section {currentStepIndex + 1} of {TOTAL_STEPS}
              </p>
              <h2 className={`text-lg font-semibold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                {currentStep?.title}
              </h2>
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
                <div className={`px-4 py-3 border-b flex items-center justify-between ${theme === "dark" ? "border-zinc-800" : "border-slate-200"}`}>
                  <span className={`text-sm font-medium ${theme === "dark" ? "text-zinc-400" : "text-slate-500"}`}>
                    Question {currentSubStepIndex + 1} of {totalSubSteps}
                  </span>
                  <div className="flex gap-1.5">
                    {currentStep?.subSteps.map((sub, idx) => {
                      const hasAnswer = Boolean(currentSubStepAnswers[sub.id]);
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
                            onClick={() => setCurrentAnswer(option)}
                            disabled={isAnalyzing}
                            className={`w-full p-3 rounded-md text-sm text-left transition-all ${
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
                      disabled={isAnalyzing}
                      placeholder={currentSubStep?.placeholder || "Enter your response..."}
                      className={`w-full min-h-[100px] p-3 rounded-md resize-none text-sm focus:outline-none transition-colors ${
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
                          Enter to continue
                        </span>
                    </div>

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
                      <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        onClick={() => router.push("/export")}
                        className="w-full py-4 rounded-lg bg-green-600 hover:bg-green-500 text-white font-medium text-base flex items-center justify-center gap-2 transition-colors"
                      >
                        Export Your Appraisal
                        <Download className="w-5 h-5" />
                      </motion.button>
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
