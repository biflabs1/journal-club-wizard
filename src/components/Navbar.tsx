"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  LogOut,
  LayoutDashboard,
  FlaskConical,
  Loader2,
  ChevronDown,
  History,
  Settings,
  User,
  MessageCircleQuestion,
  FolderOpen,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { useAuthModal } from "@/lib/useAuthModal";
import { startNewAppraisal } from "@/lib/startNewAppraisal";
import { useJournalStore } from "@/lib/store";

interface NavUser {
  id: string;
  email: string;
  /**
   * Raw role string as stored in the DB. `null` genuinely means no
   * role has been chosen yet. We keep this as the DB string (not a
   * narrowed union) so aliases like "individual" round-trip safely.
   */
  role: string | null;
  display_name: string;
  onboarding_completed: boolean;
}

/**
 * Map the raw DB role string → human label.
 *
 *   resident | individual → "Professional"
 *   pd       | admin      → "Program Director"
 *   null                  → "Setup" (genuinely no role on file yet)
 *
 * Critically, "Setup" is shown ONLY when role is literally null. Any
 * non-null value maps to a real label — this is what kills the ghost
 * "Setup" that wouldn't clear even after onboarding_completed flipped.
 */
function roleLabel(role: string | null): string {
  if (role == null) return "Setup";
  switch (role) {
    case "admin":
    case "pd":
      return "Program Director";
    case "resident":
    case "individual":
      return "Professional";
    default:
      // Unknown role value still shouldn't fall back to "Setup" — that
      // was the bug. Treat it as the generic end-user label.
      return "Professional";
  }
}

function historyRoute(role: string | null): string {
  return role === "admin" || role === "pd"
    ? "/dashboard/pd"
    : "/dashboard/learner";
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { openModal } = useAuthModal();
  const hasActiveAppraisal = useJournalStore((state) => Boolean(state.articleText));

  const [user, setUser] = useState<NavUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [showNewAppraisalWarning, setShowNewAppraisalWarning] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  // Stable ref so the event listener always calls the latest loadUser
  const loadUserRef = useRef<() => void>(() => {});

  // Canonical "after-hydration" pattern — required to avoid SSR/CSR
  // markup mismatch when the dropdown mounts a portal.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMounted(true); }, []);

  // Position the portal dropdown under the trigger button
  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setDropdownStyle({
      position: "fixed",
      top: rect.bottom + 8,
      right: window.innerWidth - rect.right,
      width: 224,
      zIndex: 9999,
    });
  }, []);

  useEffect(() => {
    if (open) {
      updatePosition();
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
    }
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      const dropdown = document.getElementById("nav-profile-dropdown");
      if (dropdown?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { if (isMounted) setLoading(false); return; }

        // Source of truth #1: JWT user_metadata. This is written by
        // chooseAccountType() and updateDisplayName() via
        // supabase.auth.updateUser, and is the freshest signal —
        // it's already in the session JWT we just read, with zero
        // round-trips and no Next.js cache in play.
        const meta = (session.user.user_metadata ?? {}) as {
          role?: unknown;
          onboarding_completed?: unknown;
          display_name?: unknown;
        };
        const metaRole =
          typeof meta.role === "string" && meta.role.length > 0
            ? meta.role
            : null;
        const metaOnboarded = meta.onboarding_completed === true;
        const metaDisplayName =
          typeof meta.display_name === "string" && meta.display_name.length > 0
            ? meta.display_name
            : null;

        // Source of truth #2: DB profile row. Still needed as a
        // fallback for users whose JWT metadata was never populated
        // (pre-dates the updateUser rollout) and for the onboarding
        // flag when metadata doesn't carry it yet.
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, display_name, onboarding_completed")
          .eq("user_id", session.user.id)
          .single();

        if (!isMounted) return;

        const dbRole =
          typeof profile?.role === "string" && profile.role.length > 0
            ? profile.role
            : null;
        const dbDisplayName =
          typeof profile?.display_name === "string" &&
          profile.display_name.length > 0
            ? profile.display_name
            : null;

        // Prefer JWT metadata; fall back to DB; last resort is the
        // email local-part (so the UI never shows an empty name).
        const resolvedRole = metaRole ?? dbRole;
        const resolvedDisplayName =
          metaDisplayName ??
          dbDisplayName ??
          session.user.email?.split("@")[0] ??
          "User";

        setUser({
          id: session.user.id,
          email: session.user.email ?? "",
          role: resolvedRole,
          display_name: resolvedDisplayName,
          onboarding_completed:
            metaOnboarded || profile?.onboarding_completed === true,
        });
        setLoading(false);
      } catch {
        if (isMounted) setLoading(false);
      }
    }

    // Keep ref current so the stable event listener always calls latest
    loadUserRef.current = loadUser;

    loadUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setUser(null);
      else loadUser();
    });

    // Use stable wrapper so removeEventListener works correctly
    function handleProfileUpdated() { loadUserRef.current(); }
    window.addEventListener("profile-updated", handleProfileUpdated);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener("profile-updated", handleProfileUpdated);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Refresh role/onboarding badge after route transitions (e.g. onboarding -> workspace).
  useEffect(() => {
    loadUserRef.current();
  }, [pathname]);

  async function handleSignOut() {
    setOpen(false);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      // Keep going to the hard refresh even if the server call fails —
      // we still want to wipe local state / cookies from this tab.
      console.error("signOut error (ignored, forcing hard refresh):", err);
    }
    setUser(null);
    // Hard navigate to '/' so:
    //   1. Next.js cache is fully cleared,
    //   2. Any stale session cookie the SSR pages were still reading is
    //      purged by the full page reload,
    //   3. The AuthModal re-mounts fresh (no ghost "Signing in…" state).
    if (typeof window !== "undefined") {
      window.location.href = "/";
    } else {
      router.push("/");
    }
  }

  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }

  function handleStartNewAppraisalClick() {
    setOpen(false);
    if (!hasActiveAppraisal) {
      startNewAppraisal(router);
      return;
    }
    setShowNewAppraisalWarning(true);
  }

  function handleConfirmStartNewAppraisal() {
    setShowNewAppraisalWarning(false);
    startNewAppraisal(router);
  }

  const homeHref   = user ? "/appraisals" : "/";
  const isElevated = user?.role === "admin" || user?.role === "pd";

  // The top-nav primary button. Spec:
  //   role === "admin" | "pd" → label "Dashboard",  href "/dashboard/pd"
  //   role === learner        → label "Workspace",  href "/workspace"
  // We derive the href from the helpers above so there's only one source
  // of truth for role → route, but we pin the exact target strings here
  // defensively so a future helper change can't silently break this link.
  const dashboardHref = isElevated ? "/dashboard/pd" : "/appraisals";
  const workspaceLabel = hasActiveAppraisal ? "Resume Appraisal" : "Workspace";

  const dropdown = user && mounted && open ? createPortal(
    <div
      id="nav-profile-dropdown"
      style={dropdownStyle}
      className="rounded-lg border border-[#E7E0D6] bg-white text-[#2D2A26] dark:bg-zinc-950 dark:text-zinc-50 dark:border-zinc-800 shadow-xl overflow-hidden"
    >
      {/* Identity header */}
      <div className="px-3 py-2.5 border-b border-[#E7E0D6] dark:border-zinc-800">
        <p className="text-sm font-semibold truncate text-[#2D2A26] dark:text-zinc-50">
          {user.display_name}
        </p>
        <p className="text-xs text-[#78716C] dark:text-zinc-400 truncate">
          {roleLabel(user.role)}
        </p>
      </div>

      {/* Menu items */}
      <div className="p-1">
        {/* Program directors still need a way to run an appraisal themselves
            (e.g. demoing for trainees, or appraising a paper before bringing
            it to journal club). Surface "Workspace" at the top of their
            menu so they don't have to hunt for /workspace. */}
        {isElevated && (
          <button
            onClick={() => navigate("/workspace")}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-[#2D2A26] dark:text-zinc-50 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors"
          >
            <FlaskConical className="size-4 shrink-0 text-[#78716C] dark:text-zinc-400" />
            Workspace
          </button>
        )}

        {/* Personal saved-appraisals list (the learner dashboard route).
            Available to everyone — admins/PDs need access to their own
            past appraisals too, separate from the Program Dashboard
            which only aggregates their linked learners. */}
        <button
          onClick={() => navigate("/appraisals")}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-[#2D2A26] dark:text-zinc-50 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors"
        >
          <FolderOpen className="size-4 shrink-0 text-[#78716C] dark:text-zinc-400" />
          Saved Appraisals
        </button>

        {/* Elevated users also get a quick link to their PD overview.
            Learners don't see this — for them "Saved Appraisals" above is
            already pointing at the only dashboard they have. */}
        {isElevated && (
          <button
            onClick={() => navigate(historyRoute(user.role))}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-[#2D2A26] dark:text-zinc-50 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors"
          >
            <History className="size-4 shrink-0 text-[#78716C] dark:text-zinc-400" />
            Program Dashboard
          </button>
        )}

        <button
          onClick={() => navigate("/settings")}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-[#2D2A26] dark:text-zinc-50 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors"
        >
          <Settings className="size-4 shrink-0 text-[#78716C] dark:text-zinc-400" />
          Settings & Billing
        </button>

        <button
          onClick={() => navigate("/settings?tab=support")}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-[#2D2A26] dark:text-zinc-50 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors"
        >
          <MessageCircleQuestion className="size-4 shrink-0 text-[#78716C] dark:text-zinc-400" />
          Contact Support
        </button>

        <div className="my-1 h-px bg-[#E7E0D6] dark:bg-zinc-800" />

        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
        >
          <LogOut className="size-4 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <>
      <header className="sticky top-0 z-[100] w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Brand */}
          <Link
            href={homeHref}
            className="cursor-pointer flex items-center gap-2 font-semibold px-2.5 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all duration-200"
          >
            <BookOpen className="size-5 text-primary" />
            <span className="hidden sm:inline">Journal Club Wizard</span>
            <span className="sm:hidden">JCW</span>
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {loading ? (
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            ) : user ? (
              <>
                {/* Workspace resume: pure link, no reset side-effects. */}
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="gap-1.5 cursor-pointer rounded-md px-3 py-2 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all duration-200"
                >
                  <Link href="/workspace">
                    <FlaskConical className="size-3.5" />
                    <span className="hidden sm:inline">{workspaceLabel}</span>
                  </Link>
                </Button>

                {/* Static kill-switch action: always starts a fresh appraisal
                    by wiping in-memory session state before routing. */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleStartNewAppraisalClick}
                  className="gap-1.5 cursor-pointer rounded-md px-3 py-2 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all duration-200"
                >
                  <FlaskConical className="size-3.5" />
                  <span className="hidden sm:inline">Start New Appraisal</span>
                </Button>

                {/* Primary dashboard action */}
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="gap-1.5 cursor-pointer rounded-md px-3 py-2 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all duration-200"
                >
                  <Link href={dashboardHref}>
                    {isElevated ? (
                      <><LayoutDashboard className="size-3.5" /><span className="hidden sm:inline">Dashboard</span></>
                    ) : (
                      <><History className="size-3.5" /><span className="hidden sm:inline">My Appraisals</span></>
                    )}
                  </Link>
                </Button>

                {/* Profile badge */}
                <button
                  ref={triggerRef}
                  onClick={() => setOpen((v) => !v)}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium border border-border bg-background hover:bg-muted transition-colors"
                >
                  <User className="size-3.5 text-muted-foreground" />
                  <span className="hidden sm:inline text-foreground">
                    {roleLabel(user.role)}
                  </span>
                  <ChevronDown className={`size-3.5 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
              </>
            ) : (
              <Button size="sm" onClick={() => openModal()}>
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      {dropdown}

      <Dialog open={showNewAppraisalWarning} onOpenChange={setShowNewAppraisalWarning}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-black/50 backdrop-blur-[1px]"
        >
          <DialogHeader>
            <DialogTitle>Start a New Appraisal?</DialogTitle>
            <DialogDescription>
              Your completed sections are auto-saved to your dashboard. Starting a new appraisal
              will clear your active workspace so you can begin a new article.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowNewAppraisalWarning(false)}
              className="cursor-pointer transition-all duration-200"
            >
              Continue Active Session
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmStartNewAppraisal}
              className="cursor-pointer transition-all duration-200"
            >
              Start New Appraisal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
