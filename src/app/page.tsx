import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MarketingLanding from "./MarketingLanding";

export default async function RootPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    // Treat legacy "pd" rows as admin while the DB is being migrated.
    const role = profile?.role ?? "resident";
    if (role === "admin" || role === "pd") {
      redirect("/dashboard/pd");
    }
    redirect("/workspace");
  }

  return <MarketingLanding />;
}
