"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, Users, GraduationCap, Loader2, AlertCircle, BookOpen,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/types";
import { chooseAccountType, type ChooseAccountTypeResult } from "./actions";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Path = "individual" | "join" | "educator" | null;

// ---------------------------------------------------------------------------
// Path cards config
// ---------------------------------------------------------------------------

const PATHS = [
  {
    id: "individual" as const,
    icon: User,
    title: "Individual Professional",
    subtitle: "I'm using this on my own",
    description:
      "Access the full AI-guided appraisal workspace for your personal journal club prep.",
    accentClass: "border-blue-500/40 hover:border-blue-500",
    badgeClass: "bg-blue-500/10 text-blue-400",
  },
  {
    id: "join" as const,
    icon: Users,
    title: "Join a Team / Institution",
    subtitle: "I have an invite code",
    description:
      "Link your account to your residency program or research group to share progress.",
    accentClass: "border-violet-500/40 hover:border-violet-500",
    badgeClass: "bg-violet-500/10 text-violet-400",
  },
  {
    id: "educator" as const,
    icon: GraduationCap,
    title: "Program Director / Educator / Admin",
    subtitle: "I lead a program or teach a team",
    description:
      "Create your program, get a shareable invite code, and oversee your learners' critical-appraisal progress.",
    accentClass: "border-emerald-500/40 hover:border-emerald-500",
    badgeClass: "bg-emerald-500/10 text-emerald-400",
  },
] as const;

export default function OnboardingPage() {
  const supabase = createClient();
  const [selectedPath, setSelectedPath] = useState<Path>(null);
  const [error, setError] = useState<string | null>(null);
  // Explicit loading flag so finally{} can ALWAYS clear it. We stopped using
  // useTransition here because a pending transition that never resolves is
  // exactly how the old "perpetual spinner" bug was reaching production.
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function maybeSkipOnboarding() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session || !mounted) return;

      // Source 1: JWT user_metadata (fastest, set by updateUser()).
      const meta = (session.user.user_metadata ?? {}) as {
        role?: unknown;
        onboarding_completed?: unknown;
      };
      const metaRole =
        typeof meta.role === "string" && meta.role.length > 0
          ? meta.role
          : null;
      const metaOnboarded = meta.onboarding_completed === true;

      if (metaRole && metaOnboarded) {
        window.location.href = "/workspace";
        return;
      }

      // Source 2 (fallback): DB profile row, for users whose JWT
      // metadata predates the updateUser() rollout.
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, onboarding_completed")
        .eq("user_id", session.user.id)
        .single();

      if (!mounted || !profile) return;
      if (profile.onboarding_completed === true && profile.role != null) {
        window.location.href = "/workspace";
      }
    }

    maybeSkipOnboarding();
    return () => {
      mounted = false;
    };
  }, [supabase]);

  function toRole(path: Path): UserRole | null {
    // Role consolidation: we now ship only two canonical roles.
    //   individual → resident (solo professional)
    //   join       → resident (team member; PD link happens later via
    //                invite-code redemption)
    //   educator   → admin    (program director / educator / admin —
    //                all one consolidated role for the MVP)
    if (path === "individual") return "resident";
    if (path === "join") return "resident";
    if (path === "educator") return "admin";
    return null;
  }

  async function handleSelectPath(path: Path) {
    const role = toRole(path);
    if (!role) return;
    if (isLoading) return; // debounce double-clicks

    setSelectedPath(path);
    setError(null);
    setIsLoading(true);

    try {
      const result: ChooseAccountTypeResult = await chooseAccountType(role);

      if (!result.success) {
        setError(
          result.error || "Could not save your account type. Please try again."
        );
        setSelectedPath(null);
        return;
      }

      // Success path: bypass the Turbopack router entirely. A full-page
      // load is the only way to guarantee:
      //   1. Next.js server cache is fully invalidated,
      //   2. The Supabase session cookie is re-read from scratch,
      //   3. The Navbar re-mounts and re-fetches profile.role so the
      //      top-right label flips from "Setup" to "Professional".
      window.location.href = "/workspace";
    } catch (err) {
      console.error("Onboarding mutation failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong saving your selection. Please try again."
      );
      setSelectedPath(null);
    } finally {
      // CRITICAL: ALWAYS clear the spinner. The previous version used
      // useTransition, whose pending flag could outlive the async work
      // if React re-rendered mid-transition — that was the perpetual
      // spinner bug. Unconditionally resetting here removes any path
      // where the button could stay stuck.
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-3xl"
      >
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <BookOpen className="size-6 text-primary" />
            <span className="font-bold text-lg">Journal Club Wizard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
            Welcome! How will you be using Journal Club Wizard?
          </h1>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Choose the path that best describes you. You can always change this later from your settings.
          </p>
        </div>

        {/* Path cards */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          {PATHS.map((path) => {
            const Icon = path.icon;
            const isSelected = selectedPath === path.id;

            return (
              <Card
                key={path.id}
                onClick={() => {
                  if (isLoading) return;
                  handleSelectPath(path.id);
                }}
                aria-disabled={isLoading}
                className={`transition-all duration-200 border-2 ${
                  isLoading ? "cursor-wait opacity-70" : "cursor-pointer"
                } ${
                  isSelected
                    ? path.accentClass.split(" ")[0].replace("/40", "") + " shadow-lg scale-[1.02]"
                    : "border-border " + path.accentClass
                }`}
              >
                <CardContent className="pt-5 pb-5 flex flex-col gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${path.badgeClass}`}>
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{path.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{path.subtitle}</p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {path.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Error state */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, height: 0, y: -10 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -10 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <Card className="border bg-card/80 backdrop-blur">
                <CardContent className="py-4 px-6">
                  <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    {error}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-xs text-muted-foreground text-center mt-6">
          Account type may be later changed in settings.
        </p>
        {isLoading && (
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            Saving account type...
          </div>
        )}
      </motion.div>
    </div>
  );
}
