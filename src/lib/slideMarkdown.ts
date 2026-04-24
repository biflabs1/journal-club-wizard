/**
 * Removes ---SLIDE DRAFT--- / ---END SLIDE--- delimiter markers that may
 * still appear in stored slide content (from sessions before the structured-
 * output migration) or from models that echo the step-template format.
 */
export function stripSlideDraftMarkers(text: string): string {
  return text
    .replace(/---SLIDE DRAFT---\s*/g, "")
    .replace(/\s*---END SLIDE---/g, "")
    .trim();
}

// ---------------------------------------------------------------------------
// PICO fallback synthesis
// ---------------------------------------------------------------------------
//
// The coach's slide_markdown occasionally prints "**The Question:** (Not
// answered)" even when the learner filled in P / I / C / O individually,
// because the coach treats "The Question" as a separate free-text field.
// For the slide the user will actually present, that looks broken.
//
// When the standalone Question is blank but PICO elements exist, we
// deterministically synthesize a question from the learner's own P, I, C,
// O wording. This is purely a presentation-layer patch — the underlying
// slide_markdown from the model is unchanged, only the rendered/exported
// string is enriched.

function isBlankOrNotAnswered(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^\(?\s*not\s+answered\s*\)?\.?$/i.test(trimmed);
}

/**
 * Pull the content of a `- **Label:** value` bullet out of slide markdown.
 * Returns null if the bullet is missing, empty, or reads "(Not answered)".
 */
function extractBulletValue(slide: string, label: string): string | null {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\*\\*${escaped}:\\*\\*\\s*([^\\n]*)`, "i");
  const match = slide.match(re);
  if (!match) return null;
  const value = match[1].trim();
  if (isBlankOrNotAnswered(value)) return null;
  return value;
}

/**
 * Build a readable clinical question from whichever PICO pieces we have.
 * Returns null when there isn't enough to form a coherent sentence (in which
 * case the caller should leave "(Not answered)" alone — that's the one
 * situation where it's still the honest answer).
 */
export function synthesizeQuestionFromPico(parts: {
  p: string | null;
  i: string | null;
  c: string | null;
  o: string | null;
}): string | null {
  const { p, i, c, o } = parts;

  // Need at least an intervention or outcome to say anything meaningful —
  // "In adults, …what?" isn't useful. If all four are missing we'll bail.
  if (!p && !i && !c && !o) return null;
  if (!i && !o) return null;

  const population = p ?? "the study population";
  const intervention = i ?? "the intervention";
  const outcome = o ?? "the outcome of interest";

  if (c) {
    return `In ${population}, how does ${intervention} compared to ${c} affect ${outcome}?`;
  }
  return `In ${population}, how does ${intervention} affect ${outcome}?`;
}

/**
 * Drop a single `- **Label:** (Not answered)` bullet from slide markdown,
 * collapsing the surrounding blank lines so the layout stays tight.
 *
 * Used for fields like "Clinical Relevance" where, if the learner left it
 * blank, printing "(Not answered)" on the export slide looks broken — and
 * inventing a clinical-relevance sentence on their behalf is unsafe (it's
 * a value judgement about the paper). Hiding is the honest middle ground.
 */
function dropBlankBullet(markdown: string, label: string): string {
  if (!markdown) return markdown;
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Match a list-item line like "- **Clinical Relevance:** (Not answered)"
  // (case-insensitive, optional leading whitespace, optional trailing
  // period inside or after the parens) plus the trailing newline so we
  // don't leave an orphan blank line.
  const re = new RegExp(
    `^\\s*[-*]\\s*\\*\\*${escaped}:\\*\\*\\s*\\(?\\s*not\\s+answered\\s*\\)?\\.?\\s*$\\n?`,
    "im"
  );
  const next = markdown.replace(re, "");
  // Collapse any 3+ consecutive newlines we may have just created down to
  // a normal paragraph break.
  return next.replace(/\n{3,}/g, "\n\n");
}

/**
 * Slide-layer cleanup applied at every read site (workspace preview AND
 * export):
 *
 *   1. If "**The Question:**" is blank/(Not answered) but P/I/C/O carry
 *      real content, rewrite the Question bullet using the learner's own
 *      PICO wording. (See `synthesizeQuestionFromPico`.)
 *   2. If "**Clinical Relevance:**" is blank/(Not answered), drop the
 *      bullet entirely rather than printing "(Not answered)" on the slide
 *      the user is about to present. We deliberately do NOT fabricate a
 *      clinical-relevance sentence — that's a judgement the learner
 *      should make, not the renderer.
 *
 * No-op for already-populated slides.
 */
export function enrichPicoSlide(markdown: string): string {
  if (!markdown) return markdown;

  let result = markdown;

  // ── (1) Synthesize "The Question" from PICO when blank.
  const p = extractBulletValue(result, "P");
  const i = extractBulletValue(result, "I");
  const c = extractBulletValue(result, "C");
  const o = extractBulletValue(result, "O");

  const synthesized = synthesizeQuestionFromPico({ p, i, c, o });
  if (synthesized) {
    const questionRe = /(\*\*The Question:\*\*\s*)([^\n]*)/i;
    const match = result.match(questionRe);
    if (match && isBlankOrNotAnswered(match[2])) {
      result = result.replace(questionRe, `$1${synthesized}`);
    }
  }

  // ── (2) Hide blank Clinical Relevance.
  result = dropBlankBullet(result, "Clinical Relevance");

  return result;
}
