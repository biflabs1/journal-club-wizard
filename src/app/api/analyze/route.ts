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
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured. Please set OPENAI_API_KEY in your environment variables." },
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

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert medical education coach helping a resident learn to critically appraise research articles. Be supportive but rigorous. Always provide educational value.

${systemPrompt}

Important guidelines:
1. If the user's answer is short or incomplete, acknowledge their attempt kindly, then provide the full detailed teaching.
2. If the user's answer contains errors, gently correct them with evidence from the article.
3. Always end with a clean "Final Summary" block that can be used in a presentation.
4. Be concise but thorough. Focus on teaching, not criticism.`,
        },
        {
          role: "user",
          content: `Here is the article text:

---
${articleText.substring(0, 15000)}
${articleText.length > 15000 ? "\n[Article truncated for length...]" : ""}
---

Here is my attempt for the section "${step.title}":

${userAttempt}

Please provide feedback and generate the final summary block.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 2000,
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
