"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Upload, FileText, ArrowRight, Loader2, Link2, AlertCircle,
  BookOpen, Brain, ArrowDown, ShieldCheck, FlaskConical, Presentation,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useJournalStore } from "@/lib/store";
import { useAuthModal } from "@/lib/useAuthModal";
import { createClient } from "@/lib/supabase/client";

const FEATURES = [
  {
    icon: Brain,
    title: "Guided Socratic Mentorship",
    description:
      "Instead of spoon-feeding summaries, the platform challenges you with targeted, structured questions\u2014building your genuine critical appraisal skills rather than providing shortcuts.",
  },
  {
    icon: ShieldCheck,
    title: "Strictly Grounded in Evidence",
    description:
      "Built on a secure, hallucination-free architecture. Every critique and extracted data point is mathematically anchored directly to your uploaded manuscript.",
  },
  {
    icon: FlaskConical,
    title: "Master Any Methodology",
    description:
      "Whether analyzing a randomized controlled trial or a complex meta-analysis, the AI adapts its Socratic framework to the specific study design, guiding you through the statistical nuances that matter.",
  },
  {
    icon: Presentation,
    title: "Instant Presentation Export",
    description:
      "Stop spending hours formatting PowerPoint slides. The platform automatically synthesizes your Socratic appraisal into beautifully structured, presentation-ready slide content.",
  },
];

function ArticleIngestTool({
  isAuthenticated,
  onRequireAuth,
}: {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
}) {
  const router = useRouter();
  const { setArticleText, setPdfBlobUrl } = useJournalStore();

  const [articleInput, setArticleInput] = useState("");
  const [inputMode, setInputMode] = useState<"upload" | "paste" | "url">("upload");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);

  const pdfFileRef = useRef<File | null>(null);
  const canStart = articleInput.trim().length > 0 && !isStarting;

  function gate(): boolean {
    if (!isAuthenticated) {
      onRequireAuth();
      return true;
    }
    return false;
  }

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
      const response = await fetch("/api/parse-pdf", { method: "POST", body: formData });
      if (!response.ok) throw new Error("Failed to parse PDF");
      const { text } = await response.json();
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
    if (gate()) return;
    if (!urlInput.trim()) return;
    setIsLoading(true);
    setUrlError(null);
    try {
      const response = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to fetch article");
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
      if (!isAuthenticated) return;
      const file = e.dataTransfer.files[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload, isAuthenticated]
  );

  const handleStart = async () => {
    if (gate()) return;
    if (isStarting) return;
    setIsStarting(true);
    if (pdfFileRef.current) {
      setPdfBlobUrl(URL.createObjectURL(pdfFileRef.current));
    } else {
      setPdfBlobUrl(null);
    }
    setArticleText(articleInput.trim(), fileName ?? undefined);
    router.push("/workspace");
  };

  const modes = [
    { mode: "upload" as const, icon: Upload, label: "PDF" },
    { mode: "paste" as const, icon: FileText, label: "Text" },
    { mode: "url" as const, icon: Link2, label: "URL" },
  ];

  return (
    <div className="w-full max-w-xl mx-auto rounded-2xl border border-stone-200 bg-white/50 backdrop-blur-sm p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex gap-2 mb-5 justify-center">
        {modes.map(({ mode, icon: Icon, label }) => (
          <button
            key={mode}
            onClick={() => { if (gate()) return; setInputMode(mode); }}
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

      {inputMode === "upload" ? (
        <div
          onDragOver={(e) => { e.preventDefault(); if (gate()) return; setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => { if (!fileName && !isLoading) gate(); }}
          className={`relative h-[160px] rounded-xl flex flex-col items-center justify-center gap-2 transition-colors border border-dashed ${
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
                onClick={(e) => { e.stopPropagation(); setFileName(null); setArticleInput(""); pdfFileRef.current = null; }}
                className="mt-2 text-xs text-stone-400 hover:text-stone-600 transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <>
              <Upload className="w-5 h-5 text-stone-300" />
              <p className="text-xs text-stone-400">Drop a PDF here or click to browse</p>
              {isAuthenticated && (
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              )}
            </>
          )}
        </div>
      ) : inputMode === "paste" ? (
        <div className="h-[160px] flex flex-col">
          <Textarea
            placeholder="Paste article text here..."
            value={articleInput}
            onFocus={() => gate()}
            onChange={(e) => { if (!isAuthenticated) return; setArticleInput(e.target.value); }}
            className="flex-1 rounded-xl resize-none text-sm bg-transparent border-stone-200 hover:border-stone-300 focus:border-stone-400 placeholder:text-stone-300 text-stone-700"
          />
          {articleInput && (
            <p className="text-xs text-right mt-1.5 text-stone-400">{articleInput.length.toLocaleString()} characters</p>
          )}
        </div>
      ) : (
        <div className="h-[160px] flex flex-col justify-center space-y-3">
          <div className="flex gap-2">
            <Input
              type="url"
              placeholder="https://pubmed.ncbi.nlm.nih.gov/..."
              value={urlInput}
              onFocus={() => gate()}
              onChange={(e) => { if (!isAuthenticated) return; setUrlInput(e.target.value); setUrlError(null); }}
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
          {isStarting ? (
            <><Loader2 className="w-4 h-4 animate-spin" />Loading...</>
          ) : (
            <><BookOpen className="w-4 h-4" />Start Appraisal<ArrowRight className="w-4 h-4" /></>
          )}
        </motion.button>
      </div>
    </div>
  );
}

export default function MarketingLanding() {
  const { openModal } = useAuthModal();
  const supabase = createClient();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setIsAuthenticated(!!session)
    );
    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const scrollToTool = () => {
    document.getElementById("appraisal-tool")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen">
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-20 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
          className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight leading-[1.15] text-[#2D2A26] whitespace-nowrap"
        >
          Master your Literature Appraisal.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
          className="mt-5 text-lg sm:text-xl text-stone-500 max-w-xl mx-auto leading-relaxed"
        >
          An AI-powered Socratic coach for rigorous medical literature.
          Structured, evidence-locked feedback with presentation generation.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.25, 0.4, 0.25, 1] }}
          className="mt-8"
        >
          <motion.button
            onClick={scrollToTool}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-2 rounded-full bg-[#2D2A26] text-[#FDFBF7] px-8 py-3.5 text-sm font-medium transition-colors hover:bg-stone-800"
          >
            Start Appraising
            <ArrowDown className="size-4" />
          </motion.button>
        </motion.div>
      </section>

      <section id="appraisal-tool" className="max-w-5xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center mb-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#2D2A26] mb-2">
            Begin your appraisal
          </h2>
          <p className="text-sm text-stone-400">
            Upload a PDF, paste article text, or fetch from a URL.
          </p>
        </div>
        <ArticleIngestTool isAuthenticated={isAuthenticated} onRequireAuth={() => openModal()} />
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-20">
        <div className="grid sm:grid-cols-2 gap-x-12 gap-y-10">
          {FEATURES.map(({ icon: Icon, title, description }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i, duration: 0.6 }}
              className="flex gap-4 items-start"
            >
              <div className="shrink-0 mt-0.5">
                <Icon className="size-5 text-stone-400" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-[#2D2A26] mb-1">{title}</h3>
                <p className="text-sm text-stone-500 leading-relaxed">{description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="border border-stone-200 rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex-1">
            <p className="text-xs font-medium text-stone-400 uppercase tracking-[0.15em] mb-3">
              For Educators &amp; Teams
            </p>
            <h2 className="font-serif text-2xl font-medium text-[#2D2A26] mb-3">
              Bring standard-setting rigor to your residency program.
            </h2>
            <p className="text-sm text-stone-500 leading-relaxed max-w-lg">
              Unlock the Educator Dashboard to review resident performance, track
              ACGME competencies, and read coaching transcripts asynchronously.
              Elevate your program&apos;s standard of evidence-based medicine.
            </p>
          </div>
          <div className="shrink-0">
            <motion.button
              onClick={() => openModal()}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex items-center gap-2 rounded-full border border-stone-200 px-6 py-2.5 text-sm font-medium text-stone-600 hover:border-stone-400 hover:text-stone-800 transition-colors"
            >
              Explore Team Features
              <ArrowRight className="size-4" />
            </motion.button>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col items-center gap-2 text-xs text-stone-400">
          <span>&copy; 2026 Journal Club Wizard</span>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-stone-600 transition-colors">Terms</Link>
            <Link href="/privacy" className="hover:text-stone-600 transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
