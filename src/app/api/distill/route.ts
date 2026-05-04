import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createHash } from "crypto";
import type { DistillRequest, DistillResponse, EvidenceMap } from "@/lib/types";
import { EVIDENCE_MAP_JSON_SCHEMA } from "@/lib/evidenceMapJsonSchema";
import { requireApiUser } from "@/lib/apiAuth";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const DISTILL_MODEL = process.env.DISTILL_MODEL || "gpt-4o-mini";
const MAX_DISTILL_INPUT_CHARS = 90_000;
const DISTILL_MAX_TOKENS = 1800;
const DISTILL_CACHE_TTL_MS = 30 * 60 * 1000;
const distillCache = new Map<string, { expiresAt: number; evidenceMap: EvidenceMap }>();

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) {
      return auth.response;
    }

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

    const cacheKey = createHash("sha256")
      .update(DISTILL_MODEL)
      .update("|")
      .update(articleTitle ?? "")
      .update("|")
      .update(articleText)
      .digest("hex");

    const cached = distillCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json({ evidenceMap: cached.evidenceMap } satisfies DistillResponse);
    }

    // Keep preparation latency bounded for very long manuscripts.
    const articleTextForModel =
      articleText.length > MAX_DISTILL_INPUT_CHARS
        ? articleText.slice(0, MAX_DISTILL_INPUT_CHARS)
        : articleText;
    const wasTruncated = articleTextForModel.length < articleText.length;

    // Strict structured output guarantees the model returns the exact EvidenceMap shape.
    const completion = await openai.chat.completions.create({
      model: DISTILL_MODEL,
      temperature: 0.2,
      max_tokens: DISTILL_MAX_TOKENS,
      messages: [
        {
          role: "system",
          content: `You extract structured evidence from medical research articles.

GOAL:
Create a HIGH-RECALL, AUDITABLE evidence map from the provided extracted article text.

CRITICAL RULES:
- You MUST populate every field in the schema. Use null for any field that is not clearly present in the article—do NOT guess or invent data.
- For meta.title, use ONLY the manuscript's main title line(s) as printed (the headline). Do not prepend or append journal names, licensing or Creative Commons text, URLs, DOI lines, or author lists.
- Include supporting_quotes for key claims (short verbatim snippets, <=200 chars each).
- Prefer concrete numbers (N, effect size, CI, p-value) when present.
- Keep lists concise but complete (high recall > elegance).
- Prioritize deep extraction from Methods and Results (not abstract-only wording).
- Actively hunt for patient flow and attrition details: screened/enrolled/randomized counts, analyzed counts, exclusions, and loss to follow-up.
- Capture analysis-population clues when present (e.g., intention-to-treat, modified ITT, per-protocol, as-treated).
- Capture missing-data handling and subgroup-analysis caveats when explicitly reported.
- When both initial and analyzed sample sizes are present, preserve both values in relevant fields/quotes so downstream prompts can reason on analyzed N.
- Distillation model: ${DISTILL_MODEL}

Use this article title hint if provided, but do not invent details: ${articleTitle ?? "null"}`,
        },
        {
          role: "user",
          content: `ARTICLE TEXT (may include noise; do your best):\n\n${articleTextForModel}${
            wasTruncated
              ? `\n\n[NOTE: Input was truncated to ${MAX_DISTILL_INPUT_CHARS.toLocaleString()} characters for performance.]`
              : ""
          }`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "evidence_map",
          strict: true,
          schema: EVIDENCE_MAP_JSON_SCHEMA,
        },
      },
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
      ...parsed,
      extracted_at: parsed.extracted_at || new Date().toISOString(),
      model: parsed.model || DISTILL_MODEL,
    };

    distillCache.set(cacheKey, {
      expiresAt: Date.now() + DISTILL_CACHE_TTL_MS,
      evidenceMap,
    });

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


