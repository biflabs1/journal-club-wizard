import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { DistillRequest, DistillResponse, EvidenceMap } from "@/lib/types";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const DISTILL_MODEL = process.env.DISTILL_MODEL || "gpt-4o-mini";

export async function POST(request: NextRequest) {
  try {
    if (
      !process.env.OPENAI_API_KEY ||
      process.env.OPENAI_API_KEY === "your-api-key-here"
    ) {
      return NextResponse.json(
        {
          error:
            "OpenAI API key not configured. Please add your API key to .env.local file.",
        },
        { status: 500 }
      );
    }

    const body: DistillRequest = await request.json();
    const { articleText, articleTitle } = body;

    if (!articleText || articleText.trim().length < 200) {
      return NextResponse.json(
        { error: "Missing or too-short article text" },
        { status: 400 }
      );
    }

    // We keep the distillation prompt high-recall and grounded with quotes.
    // Output must be STRICT JSON (no markdown).
    const completion = await openai.chat.completions.create({
      model: DISTILL_MODEL,
      temperature: 0.2,
      max_tokens: 2500,
      messages: [
        {
          role: "system",
          content: `You extract structured evidence from medical research articles.

GOAL:
Create a HIGH-RECALL, AUDITABLE "evidence map" JSON from the provided extracted article text.

CRITICAL RULES:
- Output MUST be valid JSON only. No markdown, no commentary.
- Do NOT guess. If a detail is not clearly present, use null or omit the field.
- Include supporting_quotes for key claims (short verbatim snippets, <=200 chars each).
- Prefer concrete numbers (N, effect size, CI, p-value) when present.
- Keep lists concise but complete (high recall > elegance).

OUTPUT SHAPE:
Return a single JSON object with these top-level keys when possible:
extracted_at, model, meta, pico, design, methods, statistics, power_precision, results, bias_and_limitations, external_validity

Use this article title hint if provided, but do not invent details: ${articleTitle ?? "null"}`,
        },
        {
          role: "user",
          content: `ARTICLE TEXT (may include noise; do your best):\n\n${articleText}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    let parsed: EvidenceMap;
    try {
      parsed = JSON.parse(raw) as EvidenceMap;
    } catch {
      return NextResponse.json(
        { error: "Failed to parse distillation JSON from model output." },
        { status: 500 }
      );
    }

    // Minimal normalization / enrichment
    const evidenceMap: EvidenceMap = {
      extracted_at: parsed.extracted_at || new Date().toISOString(),
      model: parsed.model || DISTILL_MODEL,
      ...parsed,
    };

    const response: DistillResponse = { evidenceMap };
    return NextResponse.json(response);
  } catch (error) {
    console.error("Distillation error:", error);
    return NextResponse.json(
      { error: "Failed to distill article" },
      { status: 500 }
    );
  }
}


