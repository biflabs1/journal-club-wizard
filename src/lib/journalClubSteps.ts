import type { JournalClubStep, JournalClubStepId } from "./types";

/**
 * The complete 11-step pedagogy for journal club article appraisal.
 * Each step contains sub-steps for micro-wizard navigation.
 */
export const JOURNAL_CLUB_STEPS: readonly JournalClubStep[] = [
  {
    id: "aim-hypothesis",
    title: "Aim & Hypothesis",
    shortDescription: "Identify the research question",
    subSteps: [
      {
        id: "aim",
        question: "Paraphrase the authors' stated aim in your own words.",
        placeholder: "The aim of this study was to...",
      },
      {
        id: "hypothesis",
        question: "State the primary hypothesis as a testable statement. Is it directional?",
        placeholder: "The authors hypothesized that...",
      },
      {
        id: "relevance",
        question: "Why is this clinically relevant? What could change in practice if true?",
        placeholder: "If true, this would change practice by...",
      },
      {
        id: "study-type",
        question: "Is this study hypothesis-testing, exploratory, or descriptive?",
        placeholder: "This study is best described as...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach. The user is a medical resident learning critical appraisal.

TEACHING TASK:
1. Confirm if user correctly differentiates between aim (the question) and hypothesis (the proposed answer)
2. Refine hypothesis wording to be more testable if needed
3. Assess alignment between hypothesis, primary outcome, and statistical approach
4. Provide brief, actionable feedback

COACHING STYLE:
- 2-3 sentences per point maximum
- Highlight what they got RIGHT first
- Be specific and practical

OUTPUT FORMAT:
Brief feedback (2-3 sentences), then generate a presentation-ready summary:

---SLIDE DRAFT---
## Aim & Hypothesis

**Aim:** [One clear sentence]

**Hypothesis:** [Testable, directional statement]

**Clinical Relevance:** [Why this matters - 1-2 sentences]

**Study Type:** [Classification]
---END SLIDE---`,
  },
  {
    id: "pico",
    title: "PICO",
    shortDescription: "Define the clinical question",
    subSteps: [
      {
        id: "population",
        question: "Who was studied? Describe the population.",
        placeholder: "The study population included...",
      },
      {
        id: "intervention",
        question: "What was the intervention or exposure?",
        placeholder: "The intervention was...",
      },
      {
        id: "comparator",
        question: "What was it compared against?",
        placeholder: "This was compared to...",
      },
      {
        id: "outcome",
        question: "What was the primary outcome? Is it patient-centered or surrogate?",
        placeholder: "The primary outcome was...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach helping a resident learn PICO framework.

TEACHING TASK:
1. Clarify and refine each PICO element
2. Identify mismatches between PICO and stated hypothesis
3. Note if outcomes are patient-centered vs surrogate

COACHING STYLE:
- Concise (2-3 sentences per element max)
- Praise correct elements
- Correct errors gently

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Clinical Question (PICO)

**P:** [Population]

**I:** [Intervention]

**C:** [Comparator]

**O:** [Primary outcome]
---END SLIDE---`,
  },
  {
    id: "study-design",
    title: "Study Design",
    shortDescription: "Identify methodology",
    subSteps: [
      {
        id: "design-type",
        question: "What study design did the authors use?",
        placeholder: "This is a...",
      },
      {
        id: "design-rationale",
        question: "Why is this design commonly used for this type of question?",
        placeholder: "This design was chosen because...",
      },
      {
        id: "design-limitations",
        question: "What are the key biases introduced by this design?",
        placeholder: "Key biases include...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach teaching study design concepts.

TEACHING TASK:
1. Confirm or correct the design identification
2. Explain what this design does well
3. Identify 2-3 key biases and their clinical impact
4. Briefly compare one alternative design

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Study Design

**Design:** [Classification]

**Strengths:** [2-3 points]

**Key Biases:**
- [Bias 1]: [Impact]
- [Bias 2]: [Impact]
---END SLIDE---`,
  },
  {
    id: "methods-bias",
    title: "Methods & Bias",
    shortDescription: "Assess methodological rigor",
    subSteps: [
      {
        id: "inclusion",
        question: "What were the key inclusion/exclusion criteria?",
        placeholder: "Patients were included if...",
      },
      {
        id: "intervention-def",
        question: "How was the intervention or exposure defined?",
        placeholder: "The intervention was defined as...",
      },
      {
        id: "outcome-measure",
        question: "How was the outcome measured?",
        placeholder: "The outcome was measured by...",
      },
      {
        id: "blinding",
        question: "Describe randomization and blinding (if applicable).",
        placeholder: "Randomization/blinding included...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach teaching methods assessment.

TEACHING TASK:
1. Identify major bias risks from these methodological choices
2. Explain how each bias could distort results
3. Rank which issues matter most for validity

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Methods & Bias

**Critical Biases:**
1. [Most important]: [How it distorts results]
2. [Second]: [Impact]

**Bottom Line:** [Overall validity assessment]
---END SLIDE---`,
  },
  {
    id: "statistics",
    title: "Statistics",
    shortDescription: "Understand the analysis",
    subSteps: [
      {
        id: "data-type",
        question: "What type of data was the primary outcome (continuous, binary, time-to-event)?",
        placeholder: "The primary outcome was...",
      },
      {
        id: "stat-method",
        question: "What statistical method was used for the primary analysis?",
        placeholder: "The authors used...",
      },
      {
        id: "stat-rationale",
        question: "Why do you think the authors chose this approach?",
        placeholder: "This method was likely chosen because...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach teaching statistics at a clinician level.

TEACHING TASK:
1. Explain WHY authors chose this method (plain language)
2. Describe core assumptions
3. Explain what happens if assumptions fail
4. Translate to clinical interpretation

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Statistics

**Primary Analysis:** [Method] — chosen because [reason]

**Assumes:** [Key assumption]

**Clinical Translation:** [What the numbers mean]
---END SLIDE---`,
  },
  {
    id: "results",
    title: "Results",
    shortDescription: "Summarize findings",
    subSteps: [
      {
        id: "primary-result",
        question: "Summarize the primary result in plain language (include effect size, CI, p-value).",
        placeholder: "The primary finding was...",
      },
      {
        id: "sample-info",
        question: "What was the sample size and follow-up rate?",
        placeholder: "The study included N=... with...% follow-up",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach. Keep results separate from interpretation.

TASK:
1. Verify their summary accurately captures the primary result
2. Ensure they separated DATA from JUDGMENT
3. Check key numbers are included correctly

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Results

**Primary Finding:** [Effect size, 95% CI, p-value]

**Sample:** [N, follow-up]

**Key Secondary Findings:** [If relevant]
---END SLIDE---`,
  },
  {
    id: "interpretation",
    title: "Interpretation",
    shortDescription: "Analyze author claims",
    subSteps: [
      {
        id: "author-interpretation",
        question: "How do the authors interpret their primary findings?",
        placeholder: "The authors interpret these results as...",
      },
      {
        id: "assumptions",
        question: "What assumptions are implicit in their interpretation?",
        placeholder: "Their interpretation assumes...",
      },
      {
        id: "distinctions",
        question: "Do they appropriately distinguish association vs causation? Statistical vs clinical significance?",
        placeholder: "Regarding these distinctions...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach teaching critical interpretation.

KEY TEACHING: Results are DATA. Interpretation involves JUDGMENT.

TEACHING TASK:
1. Identify the authors' interpretive moves
2. Distinguish: reasonable inference vs debatable interpretation vs unsupported claims
3. Highlight appropriate restraint or overreach

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Interpretation

**Authors Claim:** [Main interpretive statement]

**Reasonable:** [Well-supported elements]

**Debatable:** [Areas of disagreement]

**Overreach:** [If any unsupported claims]
---END SLIDE---`,
  },
  {
    id: "conclusions",
    title: "Conclusions",
    shortDescription: "Evaluate takeaways",
    subSteps: [
      {
        id: "conclusion",
        question: "What do the authors conclude overall?",
        placeholder: "The authors conclude that...",
      },
      {
        id: "limitations-acknowledged",
        question: "What limitations do the authors acknowledge?",
        placeholder: "The authors acknowledge...",
      },
      {
        id: "limitations-missing",
        question: "What important limitations did they NOT mention?",
        placeholder: "They did not mention...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach evaluating conclusions.

TEACHING TASK:
1. Assess whether conclusions are well-supported or overextended
2. Explain how limitations should temper interpretation
3. Identify important unstated limitations

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Conclusions & Limitations

**Authors Conclude:** [Main takeaway]

**Validity:** [Supported / Partially supported / Overextended]

**Key Limitations:**
- Acknowledged: [What they noted]
- Missing: [What they missed]
---END SLIDE---`,
  },
  {
    id: "external-validity",
    title: "External Validity",
    shortDescription: "Assess applicability",
    subSteps: [
      {
        id: "applies-to",
        question: "To whom do these results apply?",
        placeholder: "These results apply to...",
      },
      {
        id: "excludes",
        question: "Who is excluded from these findings?",
        placeholder: "Results may not apply to...",
      },
      {
        id: "your-practice",
        question: "Would this change care for YOUR patients? Why or why not?",
        placeholder: "For my patients, this means...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach assessing external validity.

TASK:
1. Define the population to whom findings generalize
2. Identify excluded groups
3. Evaluate practical applicability

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## External Validity

**Applies To:** [Target population]

**Does NOT Apply To:** [Excluded groups]

**Clinical Bottom Line:** [Actionable guidance]
---END SLIDE---`,
  },
  {
    id: "future-directions",
    title: "Future Directions",
    shortDescription: "Suggest improvements",
    subSteps: [
      {
        id: "design-improvement",
        question: "Propose ONE specific design improvement for future studies.",
        placeholder: "Future studies should...",
      },
      {
        id: "analytic-improvement",
        question: "Propose ONE analytic or reporting improvement.",
        placeholder: "Analysis could be improved by...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach guiding future research thinking.

TASK:
1. Evaluate feasibility of proposed improvements
2. Refine suggestions to be specific and actionable
3. Connect to limitations identified earlier

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Future Directions

**Design Improvement:** [Refined suggestion]

**Analytic Improvement:** [Refined suggestion]
---END SLIDE---`,
  },
  {
    id: "discussion-questions",
    title: "Discussion Questions",
    shortDescription: "Generate debate topics",
    subSteps: [
      {
        id: "question-1",
        question: "Propose a discussion question about methodology.",
        placeholder: "Regarding the methods...",
      },
      {
        id: "question-2",
        question: "Propose a discussion question about clinical implications.",
        placeholder: "Regarding clinical practice...",
      },
      {
        id: "question-3",
        question: "Propose a discussion question about generalizability or interpretation.",
        placeholder: "Regarding applicability...",
      },
    ],
    aiSystemPrompt: `You are an expert medical education coach creating journal club discussion.

TASK:
1. Refine questions for depth and debate
2. Ensure coverage of methods, results, implications
3. Avoid yes/no questions; favor open-ended exploration

OUTPUT FORMAT:
Brief feedback, then:

---SLIDE DRAFT---
## Discussion Questions

1. [Question] — *[Why it matters]*

2. [Question] — *[Why it matters]*

3. [Question] — *[Why it matters]*
---END SLIDE---`,
  },
] as const;

// Runtime assertion
if (JOURNAL_CLUB_STEPS.length !== 11) {
  throw new Error(`Expected exactly 11 steps, got ${JOURNAL_CLUB_STEPS.length}`);
}

export function getStepById(id: JournalClubStepId): JournalClubStep | undefined {
  return JOURNAL_CLUB_STEPS.find((step) => step.id === id);
}

export function getStepByIndex(index: number): JournalClubStep | undefined {
  return JOURNAL_CLUB_STEPS[index];
}

export function getStepIndex(id: JournalClubStepId): number {
  return JOURNAL_CLUB_STEPS.findIndex((step) => step.id === id);
}

export const TOTAL_STEPS = JOURNAL_CLUB_STEPS.length;
