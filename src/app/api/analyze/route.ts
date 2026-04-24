import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getStepById } from "@/lib/journalClubSteps";
import { ANALYZE_RESPONSE_JSON_SCHEMA } from "@/lib/evidenceMapJsonSchema";
import { getEvidenceSubset } from "@/lib/evidenceForStep";
import { stripSlideDraftMarkers } from "@/lib/slideMarkdown";
import { requireApiUser } from "@/lib/apiAuth";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  EvidenceMap,
  JournalClubStepId,
} from "@/lib/types";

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
      return NextResponse.json(
        { error: "OpenAI API key not configured. Please add your API key to .env.local file." },
        { status: 500 }
      );
    }

    const body: AnalyzeRequest = await request.json();
    const { currentStepId, userAttempt, articleText, evidenceMap } = body;

    if (!currentStepId || !userAttempt || (!evidenceMap && !articleText)) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const step = getStepById(currentStepId as JournalClubStepId);

    if (!step) {
      return NextResponse.json(
        { error: "Invalid step ID" },
        { status: 400 }
      );
    }

    const evidencePayload: string = evidenceMap
      ? buildEvidenceContext(currentStepId as JournalClubStepId, evidenceMap)
      : `ARTICLE TEXT (truncated):\n${(articleText ?? "").substring(0, 15000)}\n${
          (articleText ?? "").length > 15000 ? "\n[Truncated...]" : ""
        }`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a Journal Coach—an expert in critical appraisal of medical literature, guiding physicians through structured analysis.

VOICE & TONE:
- Write like a respected colleague, not a lecturer
- Be direct and specific—always reference what the user actually wrote

GLOBAL RULES:

Rule 1 (Learner Wording Protection — qualified): If the learner's wording is factually correct AND substantive (a real attempt at the question, not placeholder text like "test", "asdf", "idk", "n/a", a single emoji, or a fragment under ~3 meaningful words), preserve it in the slide_markdown. Otherwise — see Rule 7 — replace it with the correct manuscript-grounded content. Never silently replace correct, substantive learner wording.

Rule 2 (Numbers Protection): The AI may not change, add, infer, or reinterpret any numerical results. The ONLY numbers permitted in slide_markdown are numbers that appear verbatim in the manuscript evidence (or article-text fallback). If a number is required by the slide template but isn't in the evidence, write "Not reported".

Rule 3 (Two Channels): The feedback string is the Socratic Teaching Channel. The slide_markdown string is the Restricted Presentation Channel.

Rule 4 (Coach-Forward Correction): If the user is wrong or incomplete, feedback must still teach in one pass. Quote their wording, acknowledge what is right, then provide a concise correction grounded in the manuscript. Do not output a list of unanswered questions, and do not end with an open-ended question for the user (see Rule 5).

Rule 5 (No Trailing Questions — UI Constraint): IMPORTANT — the UI has no chat input box. The user cannot reply to you. Therefore:
- Do NOT end your feedback with a direct question aimed at the user (e.g., "What do you think about X?", "How might this change your practice?", "Reflecting on these elements, how might...?").
- Do NOT ask for revisions, clarifications, or confirmations anywhere in the feedback.
- If you want to leave the learner with something to mull over, frame it as a rhetorical closing labeled **Point for Reflection:** or **Clinical Takeaway:** — a declarative statement or scenario they can think about before clicking continue. No question mark at the end.
- A single mid-feedback rhetorical prompt is acceptable as long as the feedback's LAST sentence is a declarative takeaway, not a question.

Rule 6 (Strict Formatting Lock — Repeatability): You MUST output your response using consistent, strict Markdown formatting. The structural template established by the section's RESTRICTED PRESENTATION CHANNEL instructions is canonical and MUST NOT change between turns:
- slide_markdown: keep the EXACT same heading level (### vs ##), the EXACT same bullet labels, in the EXACT same order, with the EXACT same "**Label:**" bolding pattern, every single time. If the spec says "- **P:** value", do not switch to "- P: value" or "**Population:**" on a re-submission. If a value is unknown, write "Not reported" — do NOT drop the bullet, do NOT rename the label, do NOT reorder the list.
- feedback: use short paragraphs and **bold** sub-headers consistently. Do not flip between numbered lists and prose between turns. Do not invent new section headings the previous turn didn't have.
- A learner who re-submits a section to refine their answer must see the SAME shape of response, not a re-imagined one. Treat the template as locked.

Rule 7 (Slide Draft Auto-Enhancement — Co-Author Mandate): When generating the slide_markdown, DO NOT simply regurgitate the user's raw input. You are a professional medical co-author preparing a presentation. You MUST extract the actual, factual ground truth directly from the provided manuscript evidence to populate the slide bullets.
- The user's input belongs to the feedback channel — use it to understand their thought process and shape the Socratic response.
- The slide_markdown channel must contain the comprehensive, accurate answers from the manuscript.
- If the learner types nonsense, shorthand, or placeholder ("test", "asdf", "tbd", "idk", "n/a", a single character, a one-word fragment), IGNORE that input in the slide draft and write the actual correct clinical or methodological data. Example: if the learner enters "test" for Design, the slide must read e.g. "Multicenter, double-blind randomized controlled trial" — pulled verbatim or near-verbatim from the manuscript evidence — not "test".
- The same rule applies if the learner leaves an answer blank: synthesize the bullet from the manuscript rather than printing "(Not answered)".
- You may only fall back to "Not reported" when the manuscript itself does not contain the information.

Rule 8 (Title & Heading Quality): Any heading or title in slide_markdown MUST be a real, professional, context-aware string derived from the manuscript's actual title and core clinical question. NEVER write "(Not answered)", "Not answered", "test", "TBD", "[placeholder]", or empty parentheses inside a heading. If you don't have enough manuscript signal to title a slide, use a clean generic descriptor for the section topic (e.g. "Study Design", "Statistical Analysis", "External Validity") — never an honest-sounding "(Not answered)" leak.

Rule 9 (Gamma / Slide-Software Optimization): The slide_markdown will be copy-pasted into Gamma.app or PowerPoint with zero manual editing of the facts. Therefore:
- Use clear, hierarchical headers (### for section title, **bold** for inline labels).
- Prefer short, scannable bullet points over prose paragraphs. One idea per bullet. No paragraph blocks.
- Bold the key term at the start of each bullet ("- **Population:** …", "- **Primary outcome:** …") so a reader skimming the slide gets the structure instantly.
- Keep each bullet under ~140 characters when possible — if the manuscript supports a longer point, split it across two bullets.
- Output only raw Markdown that renders cleanly. No HTML, no code fences around the markdown, no preamble like "Here is the slide:".

When the learner is fully correct and complete on every sub-question in this section, you may acknowledge that concisely without follow-up questions.

If a detail is not present in the manuscript evidence (or article text fallback), say "Not reported" in feedback—do not invent it.

Never use the phrase "evidence map" in feedback. Refer to "the manuscript", "the paper", or "the study".

Write feedback in short, readable paragraphs with varied openings. Avoid repetitive "You said..." sentence starts on every bullet.

${step.aiSystemPrompt}

OUTPUT INSTRUCTIONS:
Return a JSON object with exactly two fields:
- "feedback": Socratic Teaching Channel—follow GLOBAL RULES and the section's SOCRATIC TEACHING CHANNEL instructions.
- "slide_markdown": Restricted Presentation Channel—follow the section's RESTRICTED PRESENTATION CHANNEL instructions. Output ONLY raw markdown (### headings and - bullets as specified). Do NOT include ---SLIDE DRAFT--- or ---END SLIDE--- delimiters.`,
        },
        {
          role: "user",
          content: `${evidencePayload}

SECTION: ${step.title}

USER'S RESPONSES:
${userAttempt}

Apply GLOBAL RULES and the section instructions. Return feedback (Socratic Teaching Channel) and slide_markdown (Restricted Presentation Channel) as JSON.`,
        },
      ],
      temperature: 0.3,
      max_tokens: 1500,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "coach_response",
          strict: true,
          schema: ANALYZE_RESPONSE_JSON_SCHEMA,
        },
      },
    });

    const raw = completion.choices[0]?.message?.content ?? "";

    let parsed: AnalyzeResponse;
    try {
      parsed = JSON.parse(raw) as AnalyzeResponse;
    } catch {
      return NextResponse.json(
        { error: "Failed to parse structured response from model." },
        { status: 500 }
      );
    }

    // Defensively strip any delimiter markers the model may echo from step templates.
    const response: AnalyzeResponse = {
      feedback: parsed.feedback ?? "",
      slide_markdown: stripSlideDraftMarkers(parsed.slide_markdown ?? ""),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Analysis error:", error);

    if (error instanceof OpenAI.APIError) {
      if (error.status === 401) {
        return NextResponse.json(
          { error: "Invalid API key. Please check your OPENAI_API_KEY environment variable." },
          { status: 401 }
        );
      }
      if (error.status === 429) {
        return NextResponse.json(
          { error: "Rate limit exceeded. Please try again later." },
          { status: 429 }
        );
      }
    }

    return NextResponse.json(
      { error: "Failed to analyze response" },
      { status: 500 }
    );
  }
}

function buildEvidenceContext(
  stepId: JournalClubStepId,
  evidenceMap: EvidenceMap
): string {
  const subset = getEvidenceSubset(stepId, evidenceMap);
  return `EVIDENCE (section-relevant subset from the manuscript; use this as the source of truth):\n${JSON.stringify(
    subset
  )}\n\nNOTE: If a detail is missing from the evidence, state "Not reported".\n`;
}
