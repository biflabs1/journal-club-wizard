"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Copy, Check, Loader2, Ticket, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { getOrCreateInviteCode } from "./actions";

/**
 * Premium, compact invite-code widget for the PD dashboard.
 *
 *   ┌───────────────────────────────────────────────────────────────┐
 *   │ 🎫  Program Invite Code                          •••••• 👁  ⧉ │
 *   │     Share with learners to link them to your program          │
 *   └───────────────────────────────────────────────────────────────┘
 *
 * The code is fetched (or generated on first visit) via a server action.
 * Hidden by default — click the eye to reveal, the copy button to
 * clipboard it, and a subtle toast confirms success.
 */
export function InviteCodeCard() {
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const result = await getOrCreateInviteCode();
      if (!active) return;
      if (result.success) {
        setCode(result.code);
      } else {
        setError(result.error);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleCopy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setToast("Invite code copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
      setTimeout(() => setToast(null), 2200);
    } catch {
      setToast("Couldn't access clipboard — please copy manually");
      setTimeout(() => setToast(null), 2600);
    }
  }

  const masked = "••••••";
  const displayCode = code ? (visible ? code : masked) : "——————";

  return (
    <Card
      aria-label="Program invite code"
      className="relative overflow-hidden border-border/60 bg-gradient-to-br from-primary/5 via-background to-background"
    >
      <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5">
        {/* Left: icon + copy */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Ticket className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Program Invite Code
            </p>
            <p className="text-sm text-muted-foreground mt-0.5 max-w-md">
              Share this with your learners. They&apos;ll enter it during
              signup to link their account to your program.
            </p>
          </div>
        </div>

        {/* Right: code pill + actions */}
        <div className="md:ml-auto flex items-center gap-2 shrink-0">
          <div
            aria-live="polite"
            aria-label={
              code
                ? visible
                  ? `Invite code ${code.split("").join(" ")}`
                  : "Invite code is hidden"
                : "Loading invite code"
            }
            className="font-mono text-xl sm:text-2xl font-semibold tabular-nums tracking-[0.35em] px-4 py-2 rounded-md border bg-background min-w-[9.5rem] text-center select-all"
          >
            {loading ? (
              <Loader2 className="size-5 animate-spin inline-block text-muted-foreground" />
            ) : (
              displayCode
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setVisible((v) => !v)}
            disabled={!code}
            aria-label={visible ? "Hide invite code" : "Reveal invite code"}
            title={visible ? "Hide" : "Reveal"}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleCopy}
            disabled={!code}
            aria-label="Copy invite code to clipboard"
            title="Copy"
          >
            {copied ? (
              <Check className="size-4 text-emerald-600" />
            ) : (
              <Copy className="size-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Error state — rare, but surface it rather than failing silently */}
      {error && !loading && (
        <div className="px-6 pb-4 -mt-2 flex items-center gap-2 text-xs text-destructive">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Subtle toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className="absolute bottom-3 right-3 bg-foreground text-background text-xs font-medium px-3 py-1.5 rounded-md shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
