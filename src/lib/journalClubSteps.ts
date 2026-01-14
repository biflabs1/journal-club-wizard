import type { JournalClubStep, JournalClubStepId } from "./types";

/**
 * The complete 10-section pedagogy for journal club article appraisal.
 * Aligned with the standardized AI-guided journal club workflow.
 */
export const JOURNAL_CLUB_STEPS: readonly JournalClubStep[] = [
  {
    id: "pico",
    title: "PICO",
    shortDescription: "Define the clinical question",
    subSteps: [
      {
        id: "population",
        question: "(P) Who was the study population?",
        placeholder: "Adults with sepsis admitted to ICU...",
      },
      {
        id: "intervention",
        question: "(I) What was the intervention or exposure?",
        placeholder: "Administration of drug X...",
      },
      {
        id: "comparator",
        question: "(C) What was it compared against?",
        placeholder: "Placebo / standard care / drug Y...",
      },
      {
        id: "primary-outcome",
        question: "(O) What was the primary outcome?",
        placeholder: "28-day mortality...",
      },
      {
        id: "secondary-outcomes",
        question: "Were there secondary outcomes? List them.",
        placeholder: "Length of stay, adverse events...",
      },
      {
        id: "outcome-type",
        question: "Are the outcomes patient-centered or surrogate?",
        placeholder: "Select one",
        options: ["Patient-centered", "Surrogate", "Both"],
      },
    ],
    aiSystemPrompt: `TASK: Verify PICO elements are correctly extracted.

KEY CONCEPTS:
- Population should include key inclusion criteria
- Intervention/exposure must be specific
- Comparator is often overlooked—ensure it's explicit
- Patient-centered outcomes (mortality, QoL) vs surrogates (biomarkers)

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

**O:** [Primary outcome] | Secondary: [Secondary outcomes if any]

**Outcome Type:** [Patient-centered / Surrogate]
---END SLIDE---`,
  },
  {
    id: "study-design",
    title: "Study Design",
    shortDescription: "Identify the methodology",
    subSteps: [
      {
        id: "design-type",
        question: "What study design was used?",
        placeholder: "Randomized controlled trial, cohort study...",
      },
      {
        id: "design-rationale",
        question: "Why is this design chosen for this type of question?",
        placeholder: "RCTs minimize confounding when comparing treatments...",
      },
    ],
    aiSystemPrompt: `TASK: Confirm study design identification.

KEY CONCEPTS:
- RCT vs. observational (cohort, case-control, cross-sectional)
- Each design has inherent strengths and limitations
- Design choice depends on the research question

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": State the correct study design and explain briefly
- If user misidentified the design: "You wrote [X], but this is actually a [Y] because [reason]"
- If user correctly identified: "Correct—this is a [X] study"
- Explain key biases introduced by this design (teaching moment)

SLIDE FORMAT:
---SLIDE DRAFT---
## Study Design

**Design:** [Specific classification]

**Why This Design:** [Brief rationale for this question type]

**Key Biases to Consider:**
- [Bias 1]: [Clinical impact]
- [Bias 2]: [Clinical impact]
---END SLIDE---`,
  },
  {
    id: "methods-bias",
    title: "Methods & Bias",
    shortDescription: "Assess methodological rigor",
    subSteps: [
      {
        id: "inclusion-exclusion",
        question: "What were the inclusion and exclusion criteria?",
        placeholder: "Included: adults >18 with... Excluded: pregnant patients...",
      },
      {
        id: "intervention-definition",
        question: "How was the intervention or exposure defined?",
        placeholder: "Drug X at 10mg/kg IV over 30 minutes...",
      },
      {
        id: "outcome-measurement",
        question: "How was the outcome measured?",
        placeholder: "Mortality confirmed via medical records...",
      },
      {
        id: "randomization-blinding",
        question: "Describe randomization and blinding (if applicable).",
        placeholder: "1:1 randomization, double-blind with matching placebo...",
      },
      {
        id: "co-interventions",
        question: "How were co-interventions or confounders handled?",
        placeholder: "Propensity score matching, multivariable adjustment...",
      },
    ],
    aiSystemPrompt: `TASK: Assess methodological rigor and bias risk.

KEY CONCEPTS:
- Inclusion/exclusion criteria affect generalizability
- Outcome measurement affects validity (objective vs. subjective)
- Blinding and randomization protect against bias
- Co-intervention handling is critical in observational studies

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain the key methodological details from the article
- Reference their specific answers: "You mentioned [X] for inclusion criteria—this is [correct/incomplete because Y]"
- Identify major bias risks from these methodological choices
- Explain direction of bias where relevant

SLIDE FORMAT:
---SLIDE DRAFT---
## Methods & Bias

**Key Methods:**
- Population: [Inclusion/exclusion summary]
- Intervention: [How defined]
- Outcome: [How measured]

**Critical Biases:**
1. [Primary threat]: [Direction and impact]
2. [Secondary threat]: [Impact]

**Validity Assessment:** [Overall judgment]
---END SLIDE---`,
  },
  {
    id: "statistics",
    title: "Statistics",
    shortDescription: "Understand the analysis",
    subSteps: [
      {
        id: "data-type",
        question: "What type of data is the primary outcome?",
        placeholder: "Select one",
        options: ["Continuous", "Binary", "Time-to-event"],
      },
      {
        id: "statistical-method",
        question: "What statistical method was used for the primary analysis?",
        placeholder: "Cox proportional hazards, logistic regression...",
      },
      {
        id: "analysis-interpretation",
        question: "What can this analysis tell you—and what can't it?",
        placeholder: "Can estimate association, but can't prove causation...",
      },
    ],
    aiSystemPrompt: `TASK: Verify understanding of statistical approach.

KEY CONCEPTS:
- Match data type to method (continuous→t-test/regression, binary→chi-square/logistic, time-to-event→survival analysis)
- ITT vs. per-protocol analysis
- What the analysis CAN and CANNOT tell us

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain the statistical method used and why
- If they identified the method: Confirm or correct with specifics
- Reference what they wrote: "You identified [X] as the method—[correct/the study actually used Y]"
- Teach what the analysis can and cannot conclude

SLIDE FORMAT:
---SLIDE DRAFT---
## Statistical Approach

**Primary Outcome:** [Data type]

**Analysis:** [Method]—appropriate because [brief rationale]

**Key Assumption:** [What must be true for valid inference]

**What This Tells Us:** [What we can conclude]

**What This Cannot Tell Us:** [Limitations of inference]
---END SLIDE---`,
  },
  {
    id: "precision-power",
    title: "Precision, Power & Meaning",
    shortDescription: "Evaluate statistical confidence",
    subSteps: [
      {
        id: "power-calculation",
        question: "Was a power or sample size calculation reported?",
        placeholder: "Yes, 80% power to detect 10% difference...",
      },
      {
        id: "confidence-intervals",
        question: "Are the confidence intervals clinically informative?",
        placeholder: "Yes, narrow CI suggests precise estimate...",
      },
      {
        id: "significance-vs-importance",
        question: "Does statistical significance align with clinical importance?",
        placeholder: "Statistically significant but effect size is small...",
      },
    ],
    aiSystemPrompt: `TASK: Evaluate precision, power, and clinical meaning.

KEY CONCEPTS:
- Power calculation indicates whether study was adequately sized
- Wide confidence intervals = imprecise estimates
- Statistical significance ≠ clinical significance
- Small p-value with tiny effect size may not matter clinically

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Explain what the article reports about power/precision
- Help them distinguish statistical from clinical significance
- Reference their answers specifically

SLIDE FORMAT:
---SLIDE DRAFT---
## Precision & Clinical Meaning

**Power:** [Was calculation reported? What did it assume?]

**Precision:** [Are CIs narrow enough to be informative?]

**Clinical vs. Statistical Significance:** [Do they align? Why or why not?]

**Bottom Line:** [Confidence in the estimate]
---END SLIDE---`,
  },
  {
    id: "results-believability",
    title: "Results & Believability",
    shortDescription: "Summarize and assess findings",
    subSteps: [
      {
        id: "key-findings",
        question: "Summarize the key findings in plain language.",
        placeholder: "Mortality was 15% vs 20%, ARR 5%, NNT 20...",
      },
      {
        id: "sample-followup",
        question: "What was the sample size and follow-up rate?",
        placeholder: "N=500, 95% completed follow-up...",
      },
      {
        id: "conclusions-follow",
        question: "Do the conclusions logically follow from the data?",
        placeholder: "Yes, the data support the conclusion that...",
      },
      {
        id: "red-flags",
        question: "Are there any red flags or areas of overreach?",
        placeholder: "Authors claim causation from observational data...",
      },
    ],
    aiSystemPrompt: `TASK: Verify accurate reporting and assess believability.

KEY CONCEPTS:
- Effect size matters more than p-value
- CI width indicates precision
- Loss to follow-up threatens validity
- Conclusions should match strength of evidence

FEEDBACK INSTRUCTIONS:
- If user wrote gibberish or "idk": Provide the primary result with effect size, CI, and p-value
- If they reported numbers: Verify accuracy—"You stated [X], which is [correct/the actual value is Y]"
- Assess whether conclusions are proportionate to evidence
- Identify any overreach or red flags they missed

SLIDE FORMAT:
---SLIDE DRAFT---
## Results & Believability

**Primary Finding:** [Effect size with 95% CI, p-value]

**Sample:** [N enrolled, % follow-up]

**Conclusions:** [Do they logically follow?]

**Red Flags:** [Any overreach or concerns]

**Bottom Line:** [Is this believable?]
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
        placeholder: "Critically ill adults in academic ICUs...",
      },
      {
        id: "excluded",
        question: "Who is excluded from these findings?",
        placeholder: "Pediatric patients, community hospitals...",
      },
      {
        id: "practice-change",
        question: "Would this change care for your patients? Why or why not?",
        placeholder: "Yes, because my ICU population is similar...",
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
        question: "Propose one specific design improvement.",
        placeholder: "A multicenter RCT would improve generalizability...",
      },
      {
        id: "analytic-improvement",
        question: "Propose one analytic or reporting improvement.",
        placeholder: "Subgroup analysis by disease severity...",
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
        id: "methodology-question",
        question: "Propose a discussion question about methodology.",
        placeholder: "Was the blinding adequate given the nature of...?",
      },
      {
        id: "clinical-question",
        question: "Propose a discussion question about clinical implications.",
        placeholder: "Should this change our first-line agent for...?",
      },
      {
        id: "generalizability-question",
        question: "Propose a discussion question about generalizability.",
        placeholder: "Would these results apply to patients with...?",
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

1. [Methodology question]—*[Why this matters]*

2. [Clinical implications question]—*[Why this matters]*

3. [Generalizability question]—*[Why this matters]*
---END SLIDE---`,
  },
] as const;

// Runtime assertion
if (JOURNAL_CLUB_STEPS.length !== 9) {
  throw new Error(`Expected exactly 9 steps, got ${JOURNAL_CLUB_STEPS.length}`);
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
