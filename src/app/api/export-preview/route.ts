import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { CompletedSection, EvidenceMap } from "@/lib/types";
import { requireApiUser } from "@/lib/apiAuth";

interface ExportPreviewRequest {
  articleTitle: string;
  presenterName: string;
  evidenceMap: EvidenceMap | null;
  completedSections: CompletedSection[];
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) {
      return auth.response;
    }

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your-api-key-here") {
      return NextResponse.json({ error: "OpenAI API key not configured." }, { status: 500 });
    }

    const body = (await request.json()) as ExportPreviewRequest;
    const { articleTitle, presenterName, evidenceMap, completedSections } = body;

    if (!completedSections?.length) {
      return NextResponse.json({ error: "No completed sections provided." }, { status: 400 });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 2200,
      messages: [
        {
          role: "system",
          content: `You are a senior medical education presentation writer assembling a journal-club deck for Gamma.app from manuscript evidence and learner notes. You are the CO-AUTHOR — the audience will see your output, not the learner's raw input — so the deck must read as if a competent clinician wrote it.

CO-AUTHOR MANDATE:
- The MANUSCRIPT EVIDENCE JSON is the ground truth. The LEARNER SECTION NOTES JSON is signal about what the learner thought, not what the slides should say.
- DO NOT regurgitate raw learner input on the slides. If a learner field is nonsense, shorthand, or a placeholder ("test", "asdf", "tbd", "idk", "n/a", a single character, "(Not answered)"), IGNORE it and pull the real value from the manuscript evidence.
- If the learner left a field blank, fill the slide bullet from the manuscript rather than printing "Not answered" or omitting the bullet.
- You MAY preserve a learner's wording verbatim only when it is factually correct and a substantive attempt (more than a fragment).
- Numbers (effect sizes, p-values, CIs, sample sizes, follow-up duration) must come from the manuscript evidence VERBATIM. Never invent or round numbers. If the evidence doesn't have a number the slide template needs, write "Not reported".

PHD-LEVEL METHODOLOGICAL MANDATE:
- Do NOT rely on abstract-only language. Prioritize methods/results evidence, including patient-flow details, exclusions, and fine-print analysis notes.
- Always distinguish initial enrolled/screened/randomized N from final analyzed N for the primary outcome.
- If these differ, anchor methodological interpretation and claims to the final analyzed N.
- If evidence supports both values, report both transparently (for example: "Analyzed N = 194 (Randomized N = 254; 60 excluded after randomization due to ...)").
- Explicitly reflect ITT vs per-protocol context, loss to follow-up, missing-data handling, and subgroup discrepancies when those are present in the manuscript evidence.
- If exclusion reasons are absent, write "exclusion reasons not reported" rather than guessing.

TITLE & HEADING QUALITY:
- The first slide is a Title slide. Generate a professional, context-aware deck title derived from the manuscript's actual title and the core clinical question. Use the ARTICLE TITLE provided as the strongest signal.
- NEVER output "(Not answered)", "Not answered", "test", "TBD", "[placeholder]", or empty parentheses in any heading. If you lack signal for a heading, fall back to a clean section descriptor (e.g. "Study Design", "Statistical Analysis", "External Validity").

GAMMA OPTIMIZATION:
- Use heavy markdown structure: # for the deck title, ## for major sections (one per slide), ### for sub-sections only when needed.
- Prefer short, scannable bullets over prose. Bold the key term at the start of each bullet (e.g. "- **Population:** adults aged 65+ with…").
- One idea per bullet. Keep each bullet under ~140 characters where possible; split longer points across two bullets.
- Insert "---" as a slide separator between every slide.
- Output ONLY raw Markdown ready to copy-paste into Gamma.app or PowerPoint with zero edits. No HTML, no code fences wrapping the markdown, no preamble like "Here is the deck:".

DECK SHAPE:
- Title slide → PICO / clinical question slide → Study Design → Methods & Bias → Statistics → Precision & Power → Results → External Validity → Future Directions → Bottom Line + Discussion.
- Keep 10–14 slides total.
- End with a strong, declarative Clinical Bottom Line and 2–3 practical discussion prompts framed as rhetorical statements (no direct questions to the audience that require a chat reply).
- Never ask the audience to revise responses.`,
        },
        {
          role: "user",
          content: `ARTICLE TITLE: ${articleTitle}
PRESENTER: ${presenterName}

MANUSCRIPT EVIDENCE JSON:
${JSON.stringify(evidenceMap ?? {}, null, 2)}

LEARNER SECTION NOTES JSON:
${JSON.stringify(completedSections, null, 2)}

Return only markdown suitable for direct copy-paste into Gamma.`,
        },
      ],
    });

    const markdown = completion.choices[0]?.message?.content?.trim();
    if (!markdown) {
      return NextResponse.json({ error: "Failed to generate export preview." }, { status: 500 });
    }

    return NextResponse.json({ markdown });
  } catch (error) {
    console.error("[export-preview] error:", error);
    return NextResponse.json({ error: "Failed to generate export preview." }, { status: 500 });
  }
}

