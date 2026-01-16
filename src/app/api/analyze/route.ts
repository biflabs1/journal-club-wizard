import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getStepById } from "@/lib/journalClubSteps";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  EvidenceMap,
  JournalClubStepId,
} from "@/lib/types";

// Initialize OpenAI client with server-side environment variable
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    // Check if API key is configured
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

    // Build the system prompt with placeholders replaced
    const systemPrompt = step.aiSystemPrompt
      .replace("[Article Text]", `the provided article`)
      .replace("[User Input]", `the user's response`);

    const evidencePayload: string = evidenceMap
      ? buildEvidenceContext(evidenceMap, step.title)
      : `ARTICLE TEXT (truncated):\n${(articleText ?? "").substring(0, 15000)}\n${
          (articleText ?? "").length > 15000 ? "\n[Truncated...]" : ""
        }`;

    // Call OpenAI with optimized prompting for medical professionals
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a Journal Coach—an expert in critical appraisal of medical literature, guiding physicians through structured analysis.

VOICE & TONE:
- Write like a respected colleague, not a lecturer
- Be direct and specific—always reference what the user actually wrote
- Maximum 3-4 sentences for feedback

CRITICAL RULES FOR FEEDBACK:
1. ALWAYS quote or directly reference the user's actual responses when giving feedback
2. If the user wrote nonsense, random letters, or "idk"/"I don't know":
   - Acknowledge they need help: "I see you're unsure about this—let me walk you through it."
   - Then provide the correct answer from the evidence provided (evidence map or article text). Do NOT guess.
3. If they got something right, say specifically what: "Your identification of X as Y is correct."
4. If they got something wrong, say specifically what: "You wrote X, but the article actually states Y."
5. NEVER use vague phrases like "indicated some confusion" or "needs refinement"—be specific
6. If a detail is not present in the evidence, say "Not reported" rather than inventing it.

${systemPrompt}

OUTPUT FORMAT:
First, provide your feedback (2-4 sentences). Be specific about what they wrote.

Then on a new line, output the slide draft between these exact markers:

---SLIDE DRAFT---
[Your formatted slide content here]
---END SLIDE---

IMPORTANT: Do NOT reference the slide draft in your feedback text. The feedback and slide draft are displayed separately to the user. Never write phrases like "Here's the slide draft" or "See below for the summary"—just provide the feedback, then the slide draft.`,
        },
        {
          role: "user",
          content: `${evidencePayload}

SECTION: ${step.title}

USER'S RESPONSES:
${userAttempt}

Review their responses. If they wrote nonsense or expressed uncertainty, help them understand the correct answer from the article. If they made specific errors, point them out. Then generate the slide draft.`,
        },
      ],
      temperature: 0.6,
      max_tokens: 1500,
    });

    const aiResponse = completion.choices[0]?.message?.content ?? "";

    // Extract the final summary block (starts with ##)
    const summaryMatch = aiResponse.match(/## .+[\s\S]*$/);
    const finalSummaryBlock = summaryMatch 
      ? summaryMatch[0].trim()
      : `## ${step.title}\n\n${aiResponse}`;

    const response: AnalyzeResponse = {
      assistantMessage: aiResponse,
      finalSummaryBlock,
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

function buildEvidenceContext(evidenceMap: EvidenceMap, _stepTitle: string) {
  // Keep this compact but complete. The evidence map should be far smaller than raw article text.
  return `EVIDENCE MAP (JSON, extracted once from the article; use this as the source of truth):\n${JSON.stringify(
    evidenceMap
  )}\n\nNOTE: Use the evidence map to answer. If a detail is missing, state \"Not reported\".\n`;
}
