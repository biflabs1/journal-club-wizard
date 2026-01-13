import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getStepById } from "@/lib/journalClubSteps";
import type { AnalyzeRequest, AnalyzeResponse, JournalClubStepId } from "@/lib/types";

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
    const { currentStepId, userAttempt, articleText } = body;

    if (!currentStepId || !userAttempt || !articleText) {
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

    // Call OpenAI with optimized prompting for medical professionals
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a Journal Coach—an expert in critical appraisal of medical literature, guiding physicians through structured analysis.

VOICE & TONE:
- Write like a respected colleague, not a lecturer
- Be direct and confident, never verbose or condescending
- Use precise medical terminology appropriately
- Maximum 3-4 sentences for feedback unless teaching a complex concept

HANDLING UNCERTAINTY:
- If the user admits uncertainty ("I don't know", "not sure", "can't find it"), respond supportively:
  "That's a fair question—let me help you locate this." Then provide the specific answer with a brief explanation of where/how to find it in articles.
- Never criticize uncertainty; treat it as a teaching opportunity

${systemPrompt}

OUTPUT FORMAT:
1. Brief feedback (2-4 sentences max): What they got right, what to refine
2. Then the slide draft in the exact format specified

CRITICAL: Keep feedback concise. Physicians are busy—deliver value efficiently.`,
        },
        {
          role: "user",
          content: `ARTICLE TEXT:
${articleText.substring(0, 15000)}
${articleText.length > 15000 ? "\n[Truncated...]" : ""}

SECTION: ${step.title}

USER'S RESPONSES:
${userAttempt}

Provide brief feedback and generate the slide draft.`,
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
