"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, FileText, ArrowRight, Loader2, Link2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useJournalStore } from "@/lib/store";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/components/ThemeProvider";

export default function LandingPage() {
  const router = useRouter();
  const { setArticleText, setPdfBlobUrl } = useJournalStore();
  const { theme } = useTheme();
  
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

      const response = await fetch("/api/parse-pdf", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to parse PDF");
      }

      const { text } = await response.json();
      setArticleInput(text);
    } catch (error) {
      console.error("PDF parsing error:", error);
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
      const response = await fetch("/api/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch article");
      }

      setArticleInput(data.text);
    } catch (error) {
      console.error("URL fetch error:", error);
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

  const handleStart = async () => {
    if (isStarting) return;
    setIsStarting(true);
    
    // Prepare data synchronously
    if (pdfFileRef.current) {
      const blobUrl = URL.createObjectURL(pdfFileRef.current);
      setPdfBlobUrl(blobUrl);
    } else {
      setPdfBlobUrl(null);
    }
    
    setArticleText(articleInput.trim(), fileName ?? undefined);
    
    // Navigate immediately
    router.push("/workspace");
  };

  return (
    <div className="min-h-screen bg-void relative overflow-x-hidden">
      {/* Theme Toggle - positioned in top right */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-end z-50">
        <ThemeToggle />
      </div>
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 container mx-auto px-4 py-24 max-w-lg"
      >
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10"
        >
          <h1 className="text-3xl font-semibold tracking-tight mb-3 title-glow">
            Journal Club Wizard
          </h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className={`text-sm ${theme === "dark" ? "text-zinc-500" : "text-slate-600"}`}
          >
            AI-guided critical appraisal for medical research
          </motion.p>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel rounded-lg p-5"
        >
          {/* Mode Toggle */}
          <div className="flex gap-1 mb-4">
            {[
              { mode: "upload" as const, icon: Upload, label: "PDF" },
              { mode: "paste" as const, icon: FileText, label: "Text" },
              { mode: "url" as const, icon: Link2, label: "URL" },
            ].map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                onClick={() => setInputMode(mode)}
                className={`flex-1 h-9 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  inputMode === mode
                    ? "bg-blue-600 text-white"
                    : theme === "dark"
                      ? "bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Input Area - Consistent height across all modes */}
          {inputMode === "upload" ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative h-[180px] rounded-md flex flex-col items-center justify-center gap-2 transition-colors border ${
                isDragging
                  ? "border-blue-500/50 bg-blue-500/5"
                  : theme === "dark"
                    ? "border-zinc-700 bg-zinc-900/30 hover:border-zinc-600"
                    : "border-slate-300 bg-slate-50 hover:border-slate-400"
              }`}
            >
              {isLoading ? (
                <div className="text-center">
                  <Loader2 className="w-6 h-6 text-blue-500 animate-spin mx-auto mb-2" />
                  <p className={`text-xs ${theme === "dark" ? "text-zinc-500" : "text-slate-500"}`}>Extracting text...</p>
                </div>
              ) : fileName ? (
                <div className="text-center px-4">
                  <FileText className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <p className={`text-sm font-medium ${theme === "dark" ? "text-zinc-200" : "text-slate-700"}`}>{fileName}</p>
                  <p className={`text-xs mt-1 ${theme === "dark" ? "text-zinc-500" : "text-slate-500"}`}>
                    {articleInput.length.toLocaleString()} characters
                  </p>
                  <button
                    onClick={() => {
                      setFileName(null);
                      setArticleInput("");
                      pdfFileRef.current = null;
                    }}
                    className={`mt-2 text-xs transition-colors ${theme === "dark" ? "text-zinc-600 hover:text-zinc-400" : "text-slate-500 hover:text-slate-700"}`}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <Upload className={`w-5 h-5 ${theme === "dark" ? "text-zinc-500" : "text-slate-400"}`} />
                  <p className={`text-xs ${theme === "dark" ? "text-zinc-500" : "text-slate-500"}`}>
                    Drop PDF here or click to browse
                  </p>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                    }}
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
                className={`flex-1 rounded-md resize-none text-sm ${
                  theme === "dark"
                    ? "bg-zinc-900/30 border-zinc-700 hover:border-zinc-600 focus:border-zinc-500 placeholder:text-zinc-600 text-zinc-200"
                    : "bg-white border-slate-300 hover:border-slate-400 focus:border-blue-500 placeholder:text-slate-400 text-slate-800"
                }`}
              />
              {articleInput && (
                <p className={`text-xs text-right mt-2 ${theme === "dark" ? "text-zinc-600" : "text-slate-500"}`}>
                  {articleInput.length.toLocaleString()} characters
                </p>
              )}
            </div>
          ) : (
            <div className="h-[180px] flex flex-col justify-center space-y-3">
              <div className="flex gap-2">
                <Input
                  type="url"
                  placeholder="https://pubmed.ncbi.nlm.nih.gov/..."
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setUrlError(null);
                  }}
                  className={`flex-1 h-10 rounded-md text-sm ${
                    theme === "dark"
                      ? "bg-zinc-900/30 border-zinc-700 hover:border-zinc-600 focus:border-zinc-500 placeholder:text-zinc-600 text-zinc-200"
                      : "bg-white border-slate-300 hover:border-slate-400 focus:border-blue-500 placeholder:text-slate-400 text-slate-800"
                  }`}
                />
                <Button
                  onClick={handleUrlFetch}
                  disabled={!urlInput.trim() || isLoading}
                  className="h-10 px-4 bg-blue-600 hover:bg-blue-500 text-white"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Fetch"
                  )}
                </Button>
              </div>

              {urlError && (
                <div className="flex items-start gap-2 p-2 rounded bg-red-500/10 border border-red-500/20">
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-red-400">{urlError}</p>
                </div>
              )}

              {articleInput && !urlError && (
                <div className="p-2 rounded bg-green-500/10 border border-green-500/20">
                  <p className="text-xs text-green-400">
                    ✓ Fetched {articleInput.length.toLocaleString()} characters
                  </p>
                </div>
              )}

              {!urlError && !articleInput && (
                <div className="flex items-start gap-2">
                  <AlertCircle className={`w-3 h-3 mt-0.5 shrink-0 ${theme === "dark" ? "text-zinc-600" : "text-slate-400"}`} />
                  <p className={`text-[10px] leading-relaxed ${theme === "dark" ? "text-zinc-600" : "text-slate-500"}`}>
                    URL extraction may not work for paywalled sites. For best results, upload the PDF.
                  </p>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Start Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex justify-center pt-6"
        >
          <motion.button
            onClick={handleStart}
            disabled={!canStart}
            whileHover={canStart ? { scale: 1.02 } : {}}
            whileTap={canStart ? { scale: 0.98 } : {}}
            className={`px-6 py-2.5 rounded-md font-medium text-sm flex items-center gap-2 transition-colors ${
              canStart
                ? theme === "dark"
                  ? "bg-white text-zinc-900 hover:bg-zinc-200"
                  : "bg-blue-600 text-white hover:bg-blue-700"
                : theme === "dark"
                  ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            {isStarting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                Start Appraisal
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
}
