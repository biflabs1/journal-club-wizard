import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { LearnerDashboardClient } from "./LearnerDashboardClient";

export default async function LearnerDashboardPage() {
  const supabase = await createClient();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect("/login?redirectTo=/dashboard/learner");
  }

  const db = createServiceClient();

  const { data: profile } = await db
    .from("profiles")
    .select("display_name, user_id")
    .eq("user_id", session.user.id)
    .single();

  const { data: appraisals } = await db
    .from("appraisals")
    .select("id, article_title, created_at, completed_steps")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false });

  return (
    <LearnerDashboardClient
      displayName={
        profile?.display_name ?? session.user.email ?? "Learner"
      }
      appraisals={appraisals ?? []}
    />
  );
}
