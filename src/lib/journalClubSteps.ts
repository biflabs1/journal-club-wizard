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
        options: ["Hypothesis-testing", "Exploratory", "Descriptive"],
      },
    ],
    aiSystemPrompt: `TASK: Evaluate understanding of aim vs. hypothesis distinction.

KEY CONCEPTS:
- Aim = the research question being asked
- Hypothesis = the proposed answer (should be testable, often directional)
- Many observational studies have implicit rather than explicit hypotheses

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": State the correct aim/hypothesis from the article
- If user's aim is wrong: Quote what they wrote, then provide the correct aim
- If user's aim is correct: Confirm it specifically
- Same for hypothesis, relevance, and study type

SLIDE FORMAT:
---SLIDE DRAFT---
## Aim & Hypothesis

**Aim:** [Single clear sentence capturing the research question]

**Hypothesis:** [Testable statement—note if implicit in the article]

**Clinical Relevance:** [1-2 sentences on why this matters for practice]

**Study Type:** [Hypothesis-testing / Exploratory / Descriptive]
---END SLIDE---`,
  },
  {
    id: "pico",
    title: "PICO",
    shortDescription: "Define the clinical question",
    subSteps: [
      {
        id: "population",
        question: "(P) Population: Who was studied? Describe the inclusion/exclusion criteria.",
        placeholder: "The study population included...",
      },
      {
        id: "intervention",
        question: "(I) Intervention: What was the intervention or exposure being studied?",
        placeholder: "The intervention was...",
      },
      {
        id: "comparator",
        question: "(C) Comparator: What was it compared against?",
        placeholder: "This was compared to...",
      },
      {
        id: "outcome",
        question: "(O) Outcome: What was the primary outcome? Is it patient-centered or a surrogate?",
        placeholder: "The primary outcome was...",
      },
    ],
    aiSystemPrompt: `TASK: Verify PICO elements are correctly extracted.

KEY CONCEPTS:
- Population should include key inclusion criteria
- Intervention/exposure must be specific
- Comparator is often overlooked—ensure it's explicit
- Distinguish patient-centered outcomes (mortality, QoL) from surrogates (biomarkers)

FEEDBACK INSTRUCTIONS:
- Review each PICO element the user provided
- If they wrote gibberish or "idk" for any element: Provide the correct answer from the article
- If they got an element wrong: "You wrote [X] for population, but the study actually included [Y]"
- If they got an element right: "Your identification of [X] as the intervention is correct"

SLIDE FORMAT:
---SLIDE DRAFT---
## Clinical Question (PICO)

**P:** [Specific population with key criteria]

**I:** [Intervention or exposure]

**C:** [Comparator—active or placebo/standard care]

**O:** [Primary outcome—note if surrogate]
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
    aiSystemPrompt: `TASK: Confirm study design identification and bias awareness.

KEY CONCEPTS:
- RCT vs. observational (cohort, case-control, cross-sectional)
- Each design has inherent strengths and limitations
- Common biases: selection, information, confounding, attrition

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": State the correct study design and explain briefly
- If user misidentified the design: "You wrote [X], but this is actually a [Y] because [reason]"
- If user correctly identified: "Correct—this is a [X] study"
- Comment specifically on the biases they mentioned (or didn't mention)

SLIDE FORMAT:
---SLIDE DRAFT---
## Study Design

**Design:** [Specific classification]

**Strengths:** [What this design does well for this question]

**Key Biases:**
- [Most important bias]: [Clinical impact]
- [Second bias]: [Clinical impact]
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
    aiSystemPrompt: `TASK: Assess methodological rigor and bias risk.

KEY CONCEPTS:
- Inclusion/exclusion criteria affect generalizability
- Outcome measurement affects validity (objective vs. subjective)
- Blinding and randomization protect against bias

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain the key methodological details from the article
- Reference their specific answers: "You mentioned [X] for inclusion criteria—this is [correct/incomplete because Y]"
- If they missed important biases, name them specifically

SLIDE FORMAT:
---SLIDE DRAFT---
## Methods & Bias

**Critical Biases:**
1. [Primary threat]: [Direction and magnitude of impact]
2. [Secondary threat]: [Impact]

**Validity Assessment:** [Overall judgment with rationale]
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
    aiSystemPrompt: `TASK: Verify understanding of statistical approach.

KEY CONCEPTS:
- Match data type to method (continuous→t-test/regression, binary→chi-square/logistic, time-to-event→survival analysis)
- ITT vs. per-protocol analysis
- Multiplicity and subgroup concerns

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain the statistical method used and why
- If they identified the method: Confirm or correct with specifics
- Reference what they wrote: "You identified [X] as the method—[correct/the study actually used Y]"

SLIDE FORMAT:
---SLIDE DRAFT---
## Statistics

**Analysis:** [Method]—appropriate because [brief rationale]

**Key Assumption:** [What must be true for valid inference]

**Clinical Meaning:** [Plain-language interpretation]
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
    aiSystemPrompt: `TASK: Verify accurate reporting of results.

KEY CONCEPTS:
- Effect size matters more than p-value
- CI width indicates precision
- Loss to follow-up threatens validity

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Provide the primary result with effect size, CI, and p-value
- If they reported numbers: Verify accuracy—"You stated [X], which is [correct/the actual value is Y]"
- Note any important numbers they missed

SLIDE FORMAT:
---SLIDE DRAFT---
## Results

**Primary Finding:** [Effect size with 95% CI, p-value]

**Sample:** [N enrolled, % follow-up]

**Notable Secondary Findings:** [If clinically important]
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
    aiSystemPrompt: `TASK: Evaluate critical thinking about author interpretation.

KEY CONCEPTS:
- Results = data; Interpretation = judgment
- Association ≠ causation (especially in observational studies)
- Statistical significance ≠ clinical significance

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain the authors' main interpretive claims
- Reference their analysis: "You noted [X] as an overreach—[agree/disagree because Y]"
- Point out any interpretive issues they missed

SLIDE FORMAT:
---SLIDE DRAFT---
## Interpretation

**Authors Claim:** [Core interpretive statement]

**Well-Supported:** [What the data actually shows]

**Debatable:** [Where reasonable people might disagree]

**Overreach:** [Claims beyond the data, if any]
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
    aiSystemPrompt: `TASK: Assess conclusion validity and limitation awareness.

KEY CONCEPTS:
- Conclusions should match the strength of evidence
- Authors often understate limitations
- Funding source and conflicts matter

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": State the authors' conclusions and key limitations
- Reference their answers: "You identified [X] as a limitation—[this is important because Y / the authors actually acknowledged this]"
- Note any critical limitations they missed

SLIDE FORMAT:
---SLIDE DRAFT---
## Conclusions & Limitations

**Authors Conclude:** [Main takeaway]

**Validity:** [Supported / Overstated / Understated]

**Key Limitations:**
- Acknowledged: [What authors noted]
- Unacknowledged: [Important omissions]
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
    aiSystemPrompt: `TASK: Assess generalizability to real-world practice.

KEY CONCEPTS:
- Study population often differs from clinic population
- Efficacy (controlled setting) vs. effectiveness (real world)
- Consider age, comorbidities, setting, adherence

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain who the results apply to based on the study
- Reference their answers: "You noted results don't apply to [X]—[correct/actually they might because Y]"
- Highlight any excluded populations they missed

SLIDE FORMAT:
---SLIDE DRAFT---
## External Validity

**Applies To:** [Specific patient population]

**Does NOT Apply To:** [Excluded or underrepresented groups]

**For Your Practice:** [Actionable clinical guidance]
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
    aiSystemPrompt: `TASK: Evaluate proposed research improvements.

KEY CONCEPTS:
- Improvements should address identified limitations
- Must be feasible and ethical
- Consider both design and analytic enhancements

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Suggest specific improvements based on the study's limitations
- Reference their suggestions: "Your idea to [X] is [feasible and would address Y / not practical because Z]"
- Offer alternative or additional improvements if theirs are weak

SLIDE FORMAT:
---SLIDE DRAFT---
## Future Directions

**Design Improvement:** [Specific, feasible suggestion]

**Analytic Improvement:** [Specific suggestion]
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
    aiSystemPrompt: `TASK: Refine discussion questions for journal club.

KEY CONCEPTS:
- Questions should provoke debate, not have obvious answers
- Cover methodology, clinical implications, and generalizability
- Open-ended questions generate better discussion

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Provide strong discussion questions based on the article
- Reference their questions: "Your question about [X] is [good because Y / could be strengthened by Z]"
- Help refine yes/no questions into open-ended ones

SLIDE FORMAT:
---SLIDE DRAFT---
## Discussion Questions

1. [Question]—*[Why this matters]*

2. [Question]—*[Why this matters]*

3. [Question]—*[Why this matters]*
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
