"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  ChevronLeft,
  ChevronRight,
  Send,
  FileText,
  Bot,
  CheckCircle2,
  Circle,
  Loader2,
  Download,
  Copy,
  Check,
  PanelLeftOpen,
  PanelLeftClose,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useJournalStore } from "@/lib/store";
import { JOURNAL_CLUB_STEPS, TOTAL_STEPS } from "@/lib/journalClubSteps";

// Extract article title from text (usually the first substantial line)
function extractArticleTitle(text: string): string {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  // Look for a title-like line (usually near the beginning, substantial but not too long)
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const line = lines[i];
    // Skip lines that look like headers, dates, journal names
    if (line.length > 20 && line.length < 200 && 
        !line.match(/^\d{4}/) && // Not a year
        !line.match(/^(JAMA|BMJ|Lancet|NEJM)/i) && // Not journal name
        !line.match(/^(doi|http|www)/i) && // Not URL/DOI
        !line.match(/^(original|research|article|investigation)/i)) { // Not article type
      return line.length > 80 ? line.substring(0, 77) + "..." : line;
    }
  }
  
  return lines[0]?.substring(0, 60) || "Article";
}

export default function WorkspacePage() {
  const router = useRouter();
  const {
    articleText,
    articleFileName,
    pdfBlobUrl,
    currentStepIndex,
    currentSubStepIndex,
    currentSubStepAnswers,
    completedSections,
    isAnalyzing,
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

  const currentStep = JOURNAL_CLUB_STEPS[currentStepIndex];
  const currentSubStep = currentStep?.subSteps[currentSubStepIndex];
  const totalSubSteps = currentStep?.subSteps.length || 0;
  const isLastSubStep = currentSubStepIndex === totalSubSteps - 1;
  const isFirstSubStep = currentSubStepIndex === 0;

  const completedSection = completedSections.find(
    (s) => s.stepId === currentStep?.id
  );

  // Extract article title
  const articleTitle = useMemo(() => {
    if (!articleText) return "Article";
    return extractArticleTitle(articleText);
  }, [articleText]);

  // Calculate overall progress percentage
  const progressPercentage = useMemo(() => {
    return Math.round((completedSections.length / TOTAL_STEPS) * 100);
  }, [completedSections.length]);

  // Redirect if not set up
  useEffect(() => {
    if (!articleText) {
      router.push("/");
    }
  }, [articleText, router]);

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

  // Load answer for current substep
  useEffect(() => {
    if (currentSubStep && currentSubStepAnswers[currentSubStep.id]) {
      setCurrentAnswer(currentSubStepAnswers[currentSubStep.id]);
    } else {
      setCurrentAnswer("");
    }
  }, [currentSubStepIndex, currentSubStep, currentSubStepAnswers]);

  // Handle next substep or submit
  const handleNext = async () => {
    if (!currentAnswer.trim() || !currentSubStep) return;

    // Save current answer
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
          articleText,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Analysis failed");
      }

      const data = await response.json();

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
      // Save current answer before going back
      if (currentAnswer.trim()) {
        setSubStepAnswer(currentSubStep!.id, currentAnswer.trim());
      }
      setCurrentSubStepIndex(currentSubStepIndex - 1);
    } else if (currentStepIndex > 0) {
      // Go to previous step's last sub-step
      clearCurrentSubStepAnswers();
      const prevStep = JOURNAL_CLUB_STEPS[currentStepIndex - 1];
      setCurrentStepIndex(currentStepIndex - 1);
      // Will load to sub-step 0 by default, but we could go to last if needed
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
    // Save current answer first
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

  return (
    <div className="min-h-screen bg-workspace flex flex-col">
      {/* Header */}
      <header className="h-12 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-sm flex items-center px-4 shrink-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/")}
            className="text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 h-8 px-2 shrink-0"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Exit
          </Button>
          <div className="h-4 w-px bg-zinc-800 shrink-0" />
          
          {/* PDF Toggle Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsPdfVisible(!isPdfVisible)}
            className="text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 h-8 px-2 shrink-0"
          >
            {isPdfVisible ? (
              <PanelLeftClose className="w-4 h-4 mr-1.5" />
            ) : (
              <PanelLeftOpen className="w-4 h-4 mr-1.5" />
            )}
            {isPdfVisible ? "Hide" : "Show"} Article
          </Button>
          
          <div className="h-4 w-px bg-zinc-800 shrink-0" />
          <span className="text-sm text-zinc-400 truncate" title={articleTitle}>
            {articleTitle}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-zinc-300">
              {completedSections.length} of {TOTAL_STEPS} sections
            </span>
            <div className="w-40 h-2 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-blue-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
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

        {/* Center Panel - Active Workspace */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-[400px]">
          {/* Step Navigation */}
          <div className="h-14 px-4 border-b border-zinc-800 flex items-center justify-between shrink-0 bg-zinc-950/50">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigateStep("prev")}
              disabled={currentStepIndex === 0}
              className="text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 h-8"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            
            <div className="text-center">
              <p className="text-[11px] font-medium text-blue-500 uppercase tracking-wider">
                Step {currentStepIndex + 1} of {TOTAL_STEPS}
              </p>
              <h2 className="text-lg font-semibold text-white">
                {currentStep?.title}
              </h2>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigateStep("next")}
              disabled={currentStepIndex === TOTAL_STEPS - 1}
              className="text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 h-8"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Workspace Content */}
          <div className="flex-1 overflow-auto p-4">
            <div className="max-w-xl mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${currentStepIndex}-${currentSubStepIndex}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="workspace-card overflow-hidden"
                >
                  {/* Sub-step Progress - Clickable */}
                  <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                    <span className="text-sm font-medium text-zinc-400">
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
                                ? "bg-slate-500"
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
                  <div className="p-4 border-b border-zinc-800">
                    <p className="text-base font-medium text-zinc-100 leading-relaxed">
                      {currentSubStep?.question}
                    </p>
                  </div>

                  {/* Input */}
                  <div className="p-4">
                    <textarea
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={isAnalyzing}
                      placeholder={currentSubStep?.placeholder || "Enter your response..."}
                      className="w-full min-h-[120px] p-3 rounded-md resize-none text-sm
                        bg-zinc-900/50 border border-zinc-700 text-zinc-200
                        placeholder:text-zinc-500
                        focus:border-zinc-500 focus:outline-none
                        transition-colors"
                    />
                    
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {/* Back Button - Always visible */}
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
                        <span className="text-xs text-zinc-500">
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
              </AnimatePresence>

            </div>
          </div>
        </div>

        {/* Right Panel - AI Coach */}
        <div className="w-[320px] border-l border-zinc-800 flex flex-col shrink-0 bg-zinc-950/30">
          <div className="h-10 px-3 border-b border-zinc-800 flex items-center shrink-0">
            <span className="text-xs font-medium text-zinc-400 flex items-center gap-2">
              <Bot className="w-3.5 h-3.5 text-blue-500" />
              AI Coach
            </span>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-3 space-y-3">
              {/* Slide Draft Card */}
              {slideDraft && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="slide-draft-card overflow-hidden"
                >
                  <div className="px-3 py-2 border-b border-zinc-700 flex items-center justify-between bg-zinc-900/50">
                    <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                      Slide Draft
                    </span>
                    <button
                      onClick={handleCopy}
                      className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                      title="Copy to clipboard"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-green-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="p-3">
                    <div className="prose-clinical text-xs">
                      <ReactMarkdown>{slideDraft}</ReactMarkdown>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Coach Feedback */}
              <AnimatePresence mode="wait">
                {isAnalyzing ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-8 text-center"
                  >
                    <Loader2 className="w-5 h-5 text-blue-500 animate-spin mx-auto mb-2" />
                    <p className="text-xs text-zinc-500">Analyzing...</p>
                  </motion.div>
                ) : currentAiResponse ? (
                  <motion.div
                    key="feedback"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="pt-2">
                      <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                        Feedback
                      </p>
                      <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                        {currentAiResponse}
                      </div>
                    </div>

                    {currentStepIndex < TOTAL_STEPS - 1 && (
                      <div className="mt-4 pt-3 border-t border-zinc-800">
                        <button
                          onClick={() => navigateStep("next")}
                          className="w-full btn-secondary text-xs h-8 flex items-center justify-center gap-1"
                        >
                          Next Section
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-8 text-center"
                  >
                    <Bot className="w-8 h-8 mx-auto mb-2 text-zinc-700" />
                    <p className="text-xs text-zinc-600">
                      Complete all questions to receive feedback
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Progress List */}
              <div className="pt-3 border-t border-zinc-800">
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Sections
                </p>
                <div className="space-y-0.5">
                  {JOURNAL_CLUB_STEPS.map((step, idx) => {
                    const completed = completedSections.some(s => s.stepId === step.id);
                    const isCurrent = idx === currentStepIndex;
                    return (
                      <button
                        key={step.id}
                        onClick={() => {
                          clearCurrentSubStepAnswers();
                          setCurrentStepIndex(idx);
                        }}
                        className={`w-full flex items-center gap-2 p-1.5 rounded text-left transition-colors ${
                          isCurrent
                            ? "bg-zinc-800/50 text-zinc-100"
                            : "hover:bg-zinc-800/30 text-zinc-400"
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 shrink-0" />
                        )}
                        <span className="text-xs font-medium truncate">
                          {idx + 1}. {step.shortDescription}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
