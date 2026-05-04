"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User, Mail, Shield, LogOut, Save, Loader2, CheckCircle2,
  CreditCard, Zap, Bug, Lightbulb, HelpCircle, Send,
  Pencil, X, LayoutDashboard, Copy, Check,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

import { createClient } from "@/lib/supabase/client";
import { submitFeedback, updateDisplayName, updateAccountType } from "./actions";
import type { UserRole } from "@/lib/types";

const ROLE_LABELS: Record<string, string> = {
  resident: "Individual Professional",
  // Legacy "pd" rows surface with the same label as "admin" now that
  // program director / educator / admin are a single consolidated role.
  pd:       "Program Director / Educator / Admin",
  admin:    "Program Director / Educator / Admin",
};

const TIER_LABELS: Record<string, string> = {
  free:           "Free Tier",
  individual:     "Individual Pro",
  small_program:  "Small Program",
  enterprise:     "Enterprise",
};

const TIER_DESCRIPTIONS: Record<string, string> = {
  free:           "Access to guided appraisal workspace with limited AI credits.",
  individual:     "Unlimited appraisals and full AI credit allowance.",
  small_program:  "Team management, ACGME heatmaps, and resident tracking.",
  enterprise:     "Full platform access with custom limits and support.",
};

interface Props {
  email: string;
  displayName: string;
  role: string;
  subscriptionTier: string;
  subscriptionStatus: string;
  monthlyAiCredits: number;
  organizationId: string | null;
  organizationName: string | null;
  defaultTab: string;
  buildVersion: string;
  promptRulesetVersion: string;
}

export default function SettingsClient({
  email,
  displayName,
  role,
  subscriptionTier,
  subscriptionStatus,
  monthlyAiCredits,
  organizationId,
  organizationName,
  defaultTab,
  buildVersion,
  promptRulesetVersion,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  function showToast(type: "success" | "error", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }
  useEffect(() => () => setToast(null), []);

  // ── Display name (static → edit toggle) ───────────────────────────────────
  const [currentName, setCurrentName] = useState(displayName);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput]     = useState(displayName);
  const [savingName, startSaveName]   = useTransition();

  function startEditName() {
    setNameInput(currentName);
    setEditingName(true);
  }
  function cancelEditName() {
    setEditingName(false);
    setNameInput(currentName);
  }
  function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    startSaveName(async () => {
      const result = await updateDisplayName(nameInput);
      if (result.success) {
        setCurrentName(nameInput);
        setEditingName(false);
        // Re-render server components with fresh data
        router.refresh();
        // Tell the Navbar to re-fetch user data
        window.dispatchEvent(new CustomEvent("profile-updated"));
        showToast("success", "Display name updated.");
      } else {
        showToast("error", result.error);
      }
    });
  }

  // ── Copy invite code ───────────────────────────────────────────────────────
  const [copied, setCopied] = useState(false);
  function handleCopyCode() {
    if (!organizationId) return;
    navigator.clipboard.writeText(organizationId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ── Support tab ────────────────────────────────────────────────────────────
  const [category, setCategory]   = useState("general");
  const [message, setMessage]     = useState("");
  const [submitting, startSubmit] = useTransition();

  function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    startSubmit(async () => {
      const result = await submitFeedback(category, message);
      if (result.success) {
        setMessage("");
        setCategory("general");
        showToast("success", "Feedback sent — thank you! We'll be in touch if needed.");
      } else {
        showToast("error", result.error);
      }
    });
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  // Normalize any legacy role value ("pd") that could still arrive from
  // an unmigrated DB row into the canonical UserRole union.
  function toCanonicalRole(raw: string | null | undefined): UserRole {
    if (raw === "admin" || raw === "pd") return "admin";
    return "resident";
  }

  const [currentRole, setCurrentRole] = useState<UserRole>(toCanonicalRole(role));
  const [roleInput, setRoleInput] = useState<UserRole>(toCanonicalRole(role));
  const [savingRole, startSaveRole] = useTransition();
  const isElevated = currentRole === "admin";

  // Keep local state in lock-step with the server-rendered role. After a
  // successful save the server action calls revalidatePath("/settings")
  // and the client calls router.refresh() — both produce a fresh `role`
  // prop. Without this effect the <Select> would keep showing whatever
  // it was first mounted with, making the dropdown look "stuck" on
  // Individual Professional even after the DB/JWT both hold a new role.
  useEffect(() => {
    const next = toCanonicalRole(role);
    // Intentional setState on prop change — this keeps the controlled
    // <Select> in sync with the freshly-revalidated server role prop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentRole(next);
    setRoleInput(next);
  }, [role]);

  function handleSaveAccountType() {
    startSaveRole(async () => {
      const result = await updateAccountType(roleInput);
      if (result.success) {
        setCurrentRole(roleInput);
        router.refresh();
        window.dispatchEvent(new CustomEvent("profile-updated"));
        showToast("success", "Account type updated.");
      } else {
        showToast("error", result.error);
      }
    });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-[10001] px-5 py-3 rounded-lg shadow-xl text-sm font-medium flex items-center gap-2 whitespace-nowrap ${
            toast.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-destructive text-destructive-foreground"
          }`}
        >
          {toast.type === "success" && <CheckCircle2 className="size-4 shrink-0" />}
          {toast.text}
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
            Account Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your profile, billing, and get support.
          </p>
        </div>

        <Tabs defaultValue={defaultTab} key={defaultTab}>
          <TabsList className="mb-6" suppressHydrationWarning>
            <TabsTrigger value="account" suppressHydrationWarning>Account</TabsTrigger>
            <TabsTrigger value="billing" suppressHydrationWarning>Billing &amp; Plan</TabsTrigger>
            <TabsTrigger value="support" suppressHydrationWarning>Support &amp; Feedback</TabsTrigger>
          </TabsList>

          {/* ── Account Tab ───────────────────────────────────────────────── */}
          <TabsContent value="account" className="space-y-6">

            {/* Profile card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Profile</CardTitle>
                <CardDescription>Your account details.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">

                {/* Display name — static with edit toggle */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium flex items-center gap-1.5">
                    <User className="size-3.5 text-muted-foreground" />
                    Display Name
                  </label>
                  {editingName ? (
                    <form onSubmit={handleSaveName} className="flex gap-2">
                      <Input
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        autoFocus
                        maxLength={80}
                        className="flex-1"
                      />
                      <Button type="submit" size="sm" disabled={savingName || !nameInput.trim()} className="gap-1.5 shrink-0">
                        {savingName ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                        Save
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={cancelEditName} className="shrink-0">
                        <X className="size-3.5" />
                      </Button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border bg-muted/30">
                      <span className="text-sm text-foreground">{currentName || <span className="text-muted-foreground italic">Not set</span>}</span>
                      <Button type="button" size="sm" variant="ghost" onClick={startEditName} className="h-7 px-2 gap-1 text-muted-foreground hover:text-foreground shrink-0">
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                    </div>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium flex items-center gap-1.5">
                    <Mail className="size-3.5 text-muted-foreground" />
                    Email
                  </label>
                  <Input value={email} disabled className="text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    Please{" "}
                    <Link
                      href="/settings?tab=support"
                      className="underline underline-offset-2 hover:text-foreground transition-colors"
                    >
                      contact support
                    </Link>
                    {" "}to have your email changed.
                  </p>
                </div>

                {/* Account type */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium flex items-center gap-1.5">
                    <Shield className="size-3.5 text-muted-foreground" />
                    Account Type
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Select
                      value={roleInput}
                      onValueChange={(v) => setRoleInput(v as UserRole)}
                    >
                      <SelectTrigger className="sm:max-w-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="resident">Individual Professional</SelectItem>
                        <SelectItem value="admin">Program Director / Educator / Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveAccountType}
                      disabled={savingRole || roleInput === currentRole}
                      className="gap-1.5"
                    >
                      {savingRole ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Save className="size-3.5" />
                      )}
                      Save Type
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Current: {ROLE_LABELS[currentRole] ?? currentRole}. Changing this affects
                    access to workspace and dashboard routes.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* PD / Admin — Program Access card */}
            {isElevated && (
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <LayoutDashboard className="size-4 text-primary" />
                    Program Access
                  </CardTitle>
                  <CardDescription>
                    Manage your institution, view your team&apos;s progress, and share your invite code.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={() => router.push("/dashboard/pd")}
                    className="gap-2"
                  >
                    <LayoutDashboard className="size-4" />
                    Go to Program Dashboard
                  </Button>

                  {organizationId && (
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">
                        {organizationName ? `${organizationName} — ` : ""}Institution Invite Code
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Share this code with residents and learners so they can join your program.
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-3 py-2 rounded-md border border-border bg-muted text-sm font-mono truncate">
                          {organizationId}
                        </code>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleCopyCode}
                          className="shrink-0 gap-1.5"
                        >
                          {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                          {copied ? "Copied" : "Copy"}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Danger zone */}
            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="text-base text-destructive">Sign Out</CardTitle>
                <CardDescription>You will be returned to the home page.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="destructive" onClick={handleSignOut} className="gap-2">
                  <LogOut className="size-4" />
                  Sign Out
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Billing Tab ───────────────────────────────────────────────── */}
          <TabsContent value="billing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="size-4 text-muted-foreground" />
                  Current Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-semibold text-foreground">
                    {TIER_LABELS[subscriptionTier] ?? subscriptionTier}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {TIER_DESCRIPTIONS[subscriptionTier] ?? ""}
                  </p>
                  <span className={`inline-block mt-2 text-xs font-medium px-2 py-0.5 rounded-full ${
                    subscriptionStatus === "active" || subscriptionStatus === "trialing"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    {subscriptionStatus === "trialing" ? "Trial" : subscriptionStatus.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <Zap className="size-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {monthlyAiCredits} AI credits remaining
                    </p>
                    <p className="text-xs text-muted-foreground">Resets at the start of each billing period.</p>
                  </div>
                </div>

                <Button
                  onClick={() => alert("Stripe Customer Portal coming soon")}
                  variant="outline"
                  className="gap-2"
                >
                  <CreditCard className="size-4" />
                  Manage Subscription
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Support Tab ───────────────────────────────────────────────── */}
          <TabsContent value="support" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Contact Support</CardTitle>
                <CardDescription>
                  Send us a bug report, feature request, or general question. We read every message.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitFeedback} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bug">
                          <span className="flex items-center gap-2">
                            <Bug className="size-3.5 text-red-500" />
                            Report a Bug
                          </span>
                        </SelectItem>
                        <SelectItem value="feature">
                          <span className="flex items-center gap-2">
                            <Lightbulb className="size-3.5 text-amber-500" />
                            Request a Feature
                          </span>
                        </SelectItem>
                        <SelectItem value="general">
                          <span className="flex items-center gap-2">
                            <HelpCircle className="size-3.5 text-blue-500" />
                            General Support
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Message</label>
                    <Textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your issue or idea in as much detail as you like…"
                      rows={5}
                      maxLength={2000}
                      required
                    />
                    <p className="text-xs text-muted-foreground text-right">
                      {message.length} / 2000
                    </p>
                  </div>

                  <Button type="submit" disabled={submitting || !message.trim()} className="gap-2">
                    {submitting ? (
                      <><Loader2 className="size-4 animate-spin" />Sending…</>
                    ) : (
                      <><Send className="size-4" />Send Feedback</>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-muted/30">
              <CardContent className="pt-5 pb-5">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  For urgent issues you can also reach us at{" "}
                  <span className="font-medium text-foreground">support@journalclubwizard.com</span>.
                  We aim to respond within 1 business day.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="mt-8 pt-4 border-t border-border/60">
          <p className="text-xs text-muted-foreground">
            App Version: <span className="font-mono text-foreground">{buildVersion}</span>
            {" "}· Prompt Ruleset: <span className="font-mono text-foreground">{promptRulesetVersion}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
