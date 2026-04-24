/**
 * Heuristics for suggesting an article title from raw PDF/plain text and optional distill metadata.
 * PDF text order is often wrong (headers/footers/licenses may appear first or inline with titles).
 */

const LICENSE_OR_URL =
  /creativecommons|\/licenses\/|view a copy|this licen[cs]e|all rights reserved|https?:\/\/|doi:\s*10\.|creative\s*commons/i;

/** Journal / publisher fragments that are not the manuscript title when glued to real titles */
const JOURNAL_GLUE = /\bBMC\s+Emergency\s+Medicine\b|\b(?:Elsevier|Springer|Wiley)\b/i;

export function isNoiseOrMetadataLine(line: string): boolean {
  const s = line.trim();
  if (s.length < 6) return true;
  if (LICENSE_OR_URL.test(s)) return true;
  if (/^page\s+\d+$/i.test(s)) return true;
  if (/^\d+\s*$/i.test(s)) return true;
  // Publisher / journal banner lines (not the article title)
  if (/^BMC\s+Emergency\s+Medicine$/i.test(s)) return true;
  if (/^(?:SYSTEMATIC\s+REVIEW|RESEARCH\s+ARTICLE|ORIGINAL\s+RESEARCH)$/i.test(s)) return true;
  return false;
}

/** True when distill `meta.title` (or any candidate) is unusable. */
export function isPollutedTitleCandidate(s: string | null | undefined): boolean {
  if (!s) return true;
  const t = s.trim();
  if (t.length < 12 || t.length > 320) return true;
  if (LICENSE_OR_URL.test(t)) return true;
  if (JOURNAL_GLUE.test(t) && /\bThe\s+(?:impact|effect|role)\s+of\b/i.test(t)) return true;
  if (/\bopen access\b/i.test(t) && t.length < 45) return true;
  if (/^systematic review$/i.test(t)) return true;
  if (t === t.toUpperCase() && t.split(/\s+/).length <= 5) return true;
  return false;
}

function cleanupTitle(s: string): string {
  return s.replace(/\s+/g, " ").replace(/^[\s.:;\-–—]+|[\s.:;\-–—]+$/g, "").trim();
}

/**
 * Try to pull a systematic-review / meta-analysis style title from the full document (order-independent).
 */
function extractSystematicReviewStyleTitle(flat: string): string | null {
  const m = flat.match(
    /\b((?:The|A|An)\s+[^.]{8,280}?:\s*a\s+systematic\s+review(?:\s+and\s+meta-analysis)?)\b/i
  );
  if (m && !isNoiseOrMetadataLine(m[1]) && !LICENSE_OR_URL.test(m[1])) {
    return cleanupTitle(m[1]);
  }
  return null;
}

/**
 * Slice from a strong title start (e.g. "The impact of…") until abstract or noise.
 */
function sliceFromTitleLead(full: string): string | null {
  const start = full.search(
    /\bThe\s+(?:impact|effect|role|association|efficacy|safety|benefits?|risks?)\s+of\s+/i
  );
  if (start < 0) return null;

  let chunk = full.slice(start);
  const endAbs = chunk.search(/\b(?:Abstract|BACKGROUND|Introduction|INTRODUCTION)\b/i);
  if (endAbs > 0) chunk = chunk.slice(0, endAbs);

  chunk = chunk.replace(/\s+/g, " ").trim();

  // Prefer a closed systematic-review / meta-analysis title so author names are not included.
  const closedSr = chunk.match(
    /\b(The\s+[^]{15,350}?:\s*a\s+systematic\s+review(?:\s+and\s+meta-analysis)?)\b/i
  );
  if (closedSr?.[1] && !LICENSE_OR_URL.test(closedSr[1])) {
    return cleanupTitle(closedSr[1]);
  }

  if (chunk.length > 360) chunk = chunk.slice(0, 360).replace(/\s+\S*$/, "").trim();

  if (LICENSE_OR_URL.test(chunk) || chunk.length < 20) return null;
  return cleanupTitle(chunk);
}

function looksLikeCitationLine(line: string): boolean {
  return (
    /\bet al\.?\b/i.test(line) ||
    /\(\d{4}\)/.test(line) ||
    /\bdoi\b|\b10\.\d{4,9}\//i.test(line) ||
    (/\b(systematic review)\b/i.test(line) && line.length < 40) ||
    (/\b(jama|bmj|lancet|nejm|journal|medicine|clinical|trial)\b/i.test(line) && /\d/.test(line))
  );
}

function isLikelyTitleLine(line: string): boolean {
  if (line.length < 12 || line.length > 200) return false;
  if (!/[A-Za-z]/.test(line)) return false;
  if (isNoiseOrMetadataLine(line)) return false;
  if (looksLikeCitationLine(line)) return false;
  if (/^(abstract|introduction|background|methods|results|conclusions?)$/i.test(line)) return false;
  return true;
}

/**
 * Best-effort title from plain article text (PDF extraction).
 */
export function extractArticleTitleFromText(text: string): string {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const flat = text.replace(/[\u00a0]/g, " ").replace(/\s+/g, " ");

  const fromSr = extractSystematicReviewStyleTitle(flat);
  if (fromSr) return fromSr;

  const fromLead = sliceFromTitleLead(flat);
  if (fromLead) return fromLead;

  for (let i = 0; i < Math.min(200, lines.length); i++) {
    const line = lines[i];
    if (!isLikelyTitleLine(line)) continue;

    let combined = line;
    for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
      const next = lines[j];
      if (isNoiseOrMetadataLine(next)) break;
      if (!isLikelyTitleLine(next)) {
        if (
          next.length < 120 &&
          !looksLikeCitationLine(next) &&
          /^[a-z]/.test(next) &&
          /[a-z]{3,}/i.test(next)
        ) {
          combined += ` ${next}`;
          continue;
        }
        break;
      }
      if ((combined + " " + next).length > 320) break;
      combined += ` ${next}`;
    }

    const cleaned = cleanupTitle(combined);
    if (cleaned.length >= 15 && !LICENSE_OR_URL.test(cleaned)) return cleaned;
  }

  const fallback = lines.find(
    (line) => !looksLikeCitationLine(line) && !isNoiseOrMetadataLine(line)
  );
  if (fallback && fallback.length >= 12 && fallback.length <= 280) {
    return cleanupTitle(fallback).substring(0, 200);
  }

  return "Article";
}

/**
 * Generates a presentation-ready two-part title from structured evidence map data,
 * following academic title principles: Hook: Key Terms in Source/Context.
 *
 * The hook is a pithy clinical phrase drawn from the intervention/outcome.
 * The key terms capture the PICO + study design.
 * The source anchors the population or setting.
 *
 * If the evidence map lacks enough detail, returns null so callers can fall back.
 */
export function generatePresentationTitle(evidenceMap: {
  meta?: { title?: string | null; journal?: string | null; year?: string | null };
  pico?: {
    intervention?: string | null;
    comparator?: string | null;
    primary_outcome?: string | null;
    population?: string | null;
    clinical_question?: string | null;
  };
  design?: { design_type?: string | null };
  results?: { primary_result?: { effect?: string | null; p_value?: string | null } | null };
} | null | undefined): string | null {
  if (!evidenceMap) return null;

  const intervention = evidenceMap.pico?.intervention?.trim();
  const comparator = evidenceMap.pico?.comparator?.trim();
  const outcome = evidenceMap.pico?.primary_outcome?.trim();
  const population = evidenceMap.pico?.population?.trim();
  const design = evidenceMap.design?.design_type?.trim();
  const effect = evidenceMap.results?.primary_result?.effect?.trim();
  const pVal = evidenceMap.results?.primary_result?.p_value?.trim();

  // Need at minimum an intervention and either outcome or population to build a title.
  if (!intervention || (!outcome && !population)) return null;

  // ── Hook ─────────────────────────────────────────────────────────────────────
  // A short, punchy phrase that captures the central clinical question.
  // Prefer a result-anchored hook when effect + p-value are known; otherwise
  // use a question-style hook from the PICO.
  let hook: string;
  const shortIntervention = truncate(intervention, 40);
  const shortOutcome = outcome ? truncate(outcome, 45) : null;

  if (effect && pVal && shortOutcome) {
    // e.g. "Ketamine Improves Pain Scores"  — declarative result hook
    hook = `${capitalize(shortIntervention)} and ${shortOutcome}`;
  } else if (shortOutcome) {
    // e.g. "Does Ketamine Improve Procedural Pain?"  — question hook
    hook = `${capitalize(shortIntervention)} and ${shortOutcome}`;
  } else {
    hook = capitalize(shortIntervention);
  }

  // ── Key Terms ─────────────────────────────────────────────────────────────────
  // Compress the PICO comparison + design into the subtitle.
  const keyTermParts: string[] = [];
  if (comparator) keyTermParts.push(`vs. ${truncate(comparator, 35)}`);
  if (design) keyTermParts.push(normalizeDesign(design));

  // ── Source / Anchor ───────────────────────────────────────────────────────────
  // Population or setting that grounds the study.
  const anchor = population ? `in ${truncate(population, 50)}` : null;

  // ── Assemble ──────────────────────────────────────────────────────────────────
  let subtitle = keyTermParts.join(", ");
  if (anchor) subtitle = subtitle ? `${subtitle} ${anchor}` : anchor;

  const title = subtitle
    ? `${hook}: ${capitalize(subtitle)}`
    : hook;

  return cleanupTitle(title);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max).replace(/\s+\S*$/, "").trim();
}

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Normalise verbose design labels to short academic terms. */
function normalizeDesign(d: string): string {
  const lower = d.toLowerCase();
  if (/randomized|rct/.test(lower)) return "RCT";
  if (/systematic review.*meta/.test(lower)) return "Systematic Review & Meta-Analysis";
  if (/systematic review/.test(lower)) return "Systematic Review";
  if (/meta.?anal/.test(lower)) return "Meta-Analysis";
  if (/cohort/.test(lower)) return "Cohort Study";
  if (/case.control/.test(lower)) return "Case-Control Study";
  if (/cross.?sectional/.test(lower)) return "Cross-Sectional Study";
  if (/observational/.test(lower)) return "Observational Study";
  if (/prospective/.test(lower)) return "Prospective Study";
  if (/retrospective/.test(lower)) return "Retrospective Study";
  // Fall back to title-cased version of whatever was provided
  return d.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

/**
 * Prefer clean distill metadata title; otherwise parse from article text.
 */
export function getBestArticleTitle(
  articleText: string,
  metaTitle?: string | null
): string {
  const m = metaTitle?.trim();
  if (m && !isPollutedTitleCandidate(m)) return cleanupTitle(m);
  if (!articleText?.trim()) return "Article";
  return extractArticleTitleFromText(articleText);
}

/**
 * Returns a presentation-ready title suggestion.
 * Prefers a Sweetland-style generated title (Hook: Key Terms in Source) from
 * the evidence map; falls back to the best raw article title if not enough
 * structured data is available.
 */
export function getPresentationTitle(
  articleText: string,
  evidenceMap?: { meta?: { title?: string | null }; pico?: Record<string, unknown>; design?: Record<string, unknown>; results?: Record<string, unknown> } | null,
  metaTitle?: string | null
): string {
  const generated = generatePresentationTitle(evidenceMap);
  if (generated) return generated;
  return getBestArticleTitle(articleText, metaTitle);
}
