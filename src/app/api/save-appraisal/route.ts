import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { CompletedSection } from "@/lib/types";

export interface SaveAppraisalRequest {
  article_title: string;
  article_filename: string | null;
  manuscript_text: string;
  sections: CompletedSection[];
}

export async function POST(request: NextRequest) {
  try {
    // Auth check via the session-aware client
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: SaveAppraisalRequest = await request.json();
    const { article_title, article_filename, manuscript_text, sections } = body;

    if (!sections || sections.length === 0) {
      return NextResponse.json(
        { error: "No completed sections to save." },
        { status: 400 }
      );
    }
    if (!manuscript_text || !manuscript_text.trim()) {
      return NextResponse.json(
        { error: "Missing manuscript text." },
        { status: 400 }
      );
    }

    // Use service client for DB operations to bypass RLS
    const db = createServiceClient();

    const { data: profile } = await db
      .from("profiles")
      .select("organization_id")
      .eq("user_id", user.id)
      .single();

    const organization_id = profile?.organization_id ?? null;

    const insertPayload = {
      user_id: user.id,
      organization_id,
      article_title: article_title || "Untitled Article",
      article_filename: article_filename ?? null,
      manuscript_text: manuscript_text.trim(),
      sections: sections as unknown as object,
      completed_steps: sections.length,
    };

    let { data, error } = await db
      .from("appraisals")
      .insert(insertPayload)
      .select("id")
      .single();

    // Back-compat fallback for environments that haven't run the
    // manuscript_text migration yet. This keeps save working while
    // still preferring manuscript persistence when available.
    if (
      error &&
      typeof error.message === "string" &&
      (error.message.includes("manuscript_text") ||
        error.message.includes("column") ||
        error.message.includes("schema cache"))
    ) {
      console.error(
        "[save-appraisal] manuscript_text column missing; retrying legacy insert:",
        error
      );
      const legacyInsert = await db
        .from("appraisals")
        .insert({
          user_id: user.id,
          organization_id,
          article_title: article_title || "Untitled Article",
          article_filename: article_filename ?? null,
          sections: sections as unknown as object,
          completed_steps: sections.length,
        })
        .select("id")
        .single();
      data = legacyInsert.data;
      error = legacyInsert.error;
    }

    if (error) {
      console.error("[save-appraisal] DB error:", error, {
        userId: user.id,
        articleTitle: article_title,
        manuscriptLength: manuscript_text.length,
        sectionsCount: sections.length,
      });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data?.id) {
      console.error("[save-appraisal] Insert succeeded but no row id returned.", {
        userId: user.id,
        articleTitle: article_title,
      });
      return NextResponse.json(
        { error: "Save completed but no record id was returned." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, id: data.id });
  } catch (err) {
    console.error("[save-appraisal] Unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
