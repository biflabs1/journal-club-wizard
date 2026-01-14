import type { JournalClubStep, JournalClubStepId } from "./types";

/**
 * The complete 9-section pedagogy for journal club article appraisal.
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
    aiSystemPrompt: `TASK: Verify PICO elements are correctly extracted AND clarify the clinical question.

YOUR RESPONSIBILITIES:
1. Review each PICO element the user provided
2. CLARIFY THE CLINICAL QUESTION - restate it in plain language so the audience understands what the study aimed to answer
3. Explain why this question matters clinically

FEEDBACK INSTRUCTIONS:
- If they wrote gibberish or "idk" for any element: Provide the correct answer from the article
- If they got an element wrong: "You wrote [X] for population, but the study actually included [Y]"
- If correct: Brief confirmation
- End with a clear, one-sentence statement of the clinical question

SLIDE FORMAT:
---SLIDE DRAFT---
## Clinical Question (PICO)

**The Question:** [Clear, plain-language statement of what this study asks - e.g., "Does ketamine reduce mortality compared to etomidate in critically ill patients requiring emergency intubation?"]

**P:** [Specific population with key criteria]

**I:** [Intervention or exposure]

**C:** [Comparator]

**O:** [Primary outcome] | Secondary: [List if any]

**Outcome Type:** [Patient-centered / Surrogate / Both]

**Clinical Relevance:** [1-2 sentences on why this question matters]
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
        question: "Why is this design appropriate for this question?",
        placeholder: "RCTs minimize confounding when comparing treatments...",
      },
    ],
    aiSystemPrompt: `TASK: Confirm study design identification, explain strengths and limitations, identify key biases with clinical meaning, compare 1-2 alternative designs, and generate a summary.

YOUR RESPONSIBILITIES:
1. Confirm or correct the study design identification
2. EXPLAIN STRENGTHS of this design for this question
3. EXPLAIN LIMITATIONS of this design
4. IDENTIFY KEY BIASES and their CLINICAL MEANING (how they could affect patient care decisions)
5. BRIEFLY COMPARE 1-2 ALTERNATIVE DESIGNS that could have been used and why they weren't

FEEDBACK INSTRUCTIONS:
- Reference their specific answers
- Be concrete about biases: name them, explain direction, explain clinical impact
- For alternative designs, be practical (e.g., "An RCT would eliminate confounding but may not be ethical/feasible because...")

SLIDE FORMAT:
---SLIDE DRAFT---
## Study Design & Implications

**Design:** [Specific classification]

**Strengths:**
- [Strength 1]: [Why it matters for this question]
- [Strength 2]: [Why it matters]

**Limitations:**
- [Limitation 1]: [Clinical impact]
- [Limitation 2]: [Clinical impact]

**Key Biases & Clinical Meaning:**
- [Bias 1]: [Direction] → [How this could mislead clinical decisions]
- [Bias 2]: [Direction] → [Clinical impact]

**Alternative Designs Considered:**
- [Alternative 1]: [Why it would/wouldn't work for this question]
- [Alternative 2]: [Trade-offs]

**Bottom Line:** [1-2 sentence summary of design adequacy]
---END SLIDE---`,
  },
  {
    id: "methods-bias",
    title: "Methods & Bias",
    shortDescription: "Assess methodological rigor",
    subSteps: [
      {
        id: "inclusion-criteria",
        question: "What were the INCLUSION criteria?",
        placeholder: "Adults >18 years, admitted to ICU, requiring mechanical ventilation...",
      },
      {
        id: "exclusion-criteria",
        question: "What were the EXCLUSION criteria?",
        placeholder: "Pregnant patients, DNR status, prior enrollment...",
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
        id: "co-interventions",
        question: "How were co-interventions or confounders handled?",
        placeholder: "Propensity score matching, multivariable adjustment...",
      },
    ],
    aiSystemPrompt: `TASK: Identify major bias risks, explain how they could distort results, emphasize direction of bias, and generate a Methods & Bias summary.

YOUR RESPONSIBILITIES:
1. Review inclusion/exclusion criteria for selection bias
2. IDENTIFY MAJOR BIAS RISKS (selection, information, confounding, etc.)
3. EXPLAIN HOW EACH BIAS COULD DISTORT RESULTS
4. EMPHASIZE DIRECTION OF BIAS (toward or away from the null, overestimate or underestimate effect)
5. Assess overall validity

FEEDBACK INSTRUCTIONS:
- Reference their specific answers: "You mentioned [X] for inclusion criteria—this creates [Y] bias because..."
- For each bias, clearly state: NAME → MECHANISM → DIRECTION → CLINICAL IMPACT
- Be specific about whether bias would make treatment look better or worse than it is

SLIDE FORMAT:
---SLIDE DRAFT---
## Methods & Bias Assessment

**Population Criteria:**
- Inclusion: [Summary]
- Exclusion: [Summary]
- Generalizability concern: [Who is left out?]

**Key Methods:**
- Intervention: [How defined]
- Outcome: [How measured]
- Confounding control: [Method used]

**Major Bias Risks:**
1. **[Bias Name]**
   - Mechanism: [How it occurs in this study]
   - Direction: [Toward/away from null - overestimates/underestimates effect]
   - Clinical impact: [How this could mislead treatment decisions]

2. **[Bias Name]**
   - Mechanism: [How it occurs]
   - Direction: [Effect on results]
   - Clinical impact: [Consequence]

**Overall Validity:** [Low/Moderate/High risk of bias] because [reason]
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
    aiSystemPrompt: `TASK: Explain rationale for statistical approach, key assumptions, and implications. Generate a Statistical Approach & Interpretation summary.

YOUR RESPONSIBILITIES:
1. Confirm or correct the statistical method identification
2. EXPLAIN RATIONALE - why this method is appropriate (or not) for this data type
3. EXPLAIN KEY ASSUMPTIONS the method requires
4. EXPLAIN IMPLICATIONS - what conclusions can and cannot be drawn
5. Note any violations of assumptions if apparent

FEEDBACK INSTRUCTIONS:
- Reference their answers specifically
- Be clear about what the statistics CAN tell us vs. what they CANNOT
- Explain in terms a clinician would understand, not just statistical jargon

SLIDE FORMAT:
---SLIDE DRAFT---
## Statistical Approach & Interpretation

**Primary Outcome:** [Data type]

**Analysis Method:** [Method used]

**Rationale:** [Why this method fits this data/question - 1-2 sentences]

**Key Assumptions:**
- [Assumption 1]: [Was it likely met? Why?]
- [Assumption 2]: [Was it likely met?]

**What This Analysis Tells Us:**
- [Specific conclusion that CAN be drawn]
- [Another valid inference]

**What This Analysis CANNOT Tell Us:**
- [Limitation 1 - e.g., cannot prove causation]
- [Limitation 2 - e.g., cannot extrapolate to different populations]

**Interpretation Caution:** [Any red flags about statistical approach]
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
    aiSystemPrompt: `TASK: Clarify interpretation of precision and power. Summarize confidence in results.

YOUR RESPONSIBILITIES:
1. Evaluate whether sample size/power calculation was adequate
2. CLARIFY INTERPRETATION of confidence intervals - are they narrow enough to be useful?
3. Distinguish STATISTICAL SIGNIFICANCE from CLINICAL SIGNIFICANCE
4. SUMMARIZE CONFIDENCE IN RESULTS - can we trust these findings?

FEEDBACK INSTRUCTIONS:
- Reference their specific answers
- If CIs are wide, explain what that means practically
- Help them understand: "Even though p<0.05, the effect size of X may not change practice because..."

SLIDE FORMAT:
---SLIDE DRAFT---
## Precision, Power & Clinical Meaning

**Power Analysis:**
- Reported: [Yes/No]
- Adequacy: [Was study adequately powered? For what effect size?]

**Precision (Confidence Intervals):**
- Width: [Narrow/Wide]
- Clinical interpretation: [What does the CI range tell us practically?]
- Example: [e.g., "The 95% CI of 1.03-1.27 means the true effect could be anywhere from barely meaningful to moderately important"]

**Statistical vs. Clinical Significance:**
- Statistical: [p-value and interpretation]
- Clinical: [Is the effect size large enough to matter in practice?]
- Alignment: [Do they agree? If not, why?]

**Confidence in Results:** [High/Moderate/Low] because [specific reasons]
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
    aiSystemPrompt: `TASK: Check internal consistency. Summarize bottom-line credibility.

YOUR RESPONSIBILITIES:
1. Verify accuracy of reported results
2. CHECK INTERNAL CONSISTENCY - do the numbers add up? Do conclusions match data?
3. Identify any overreach or red flags
4. SUMMARIZE BOTTOM-LINE CREDIBILITY - should we believe these findings?

FEEDBACK INSTRUCTIONS:
- Reference their specific answers: "You stated mortality was [X], which is [correct/the actual value is Y]"
- Point out any inconsistencies between data and conclusions
- Be direct about credibility: "These results are/are not believable because..."

SLIDE FORMAT:
---SLIDE DRAFT---
## Results & Believability

**Primary Finding:** [Effect size with 95% CI, p-value in plain language]
- Example: "Patients receiving etomidate had 14% higher relative risk of death (60.5% vs 54.4%, RR 1.14, 95% CI 1.03-1.27)"

**Sample & Follow-up:**
- Enrolled: [N]
- Completed follow-up: [%]
- Attrition concern: [Yes/No - why?]

**Internal Consistency Check:**
- Do conclusions match data? [Yes/No]
- Any numerical inconsistencies? [If any]
- Appropriate hedging of claims? [Yes/No]

**Red Flags:**
- [Flag 1 if any]
- [Flag 2 if any]

**Bottom-Line Credibility:** [Believable / Believable with caveats / Questionable]
Reason: [1-2 sentences explaining why]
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
    aiSystemPrompt: `TASK: Assess generalizability. Generate a clear summary of who these results apply to.

YOUR RESPONSIBILITIES:
1. Evaluate who results apply to based on study population
2. Identify who is EXCLUDED and why that matters
3. SUMMARIZE GENERALIZABILITY - clear statement of applicability
4. Help them decide if this applies to THEIR patients

FEEDBACK INSTRUCTIONS:
- Reference their specific answers
- Be concrete: "These results likely apply to [X] but NOT to [Y] because [reason]"
- Address the gap between efficacy (controlled setting) and effectiveness (real world)

SLIDE FORMAT:
---SLIDE DRAFT---
## External Validity & Generalizability

**Study Population Profile:**
- Setting: [Type of centers]
- Patient characteristics: [Key demographics]
- Clinical context: [Relevant details]

**Results Apply To:**
- [Specific patient population 1]
- [Specific patient population 2]

**Results Do NOT Apply To:**
- [Excluded group 1]: [Why]
- [Excluded group 2]: [Why]
- [Underrepresented group]: [Why caution needed]

**Generalizability Summary:**
[2-3 sentences clearly stating: "These findings can be generalized to X but should be applied cautiously to Y. The main limitation is Z."]

**For Your Practice:**
[Specific, actionable guidance based on their patient population]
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
    aiSystemPrompt: `TASK: Evaluate proposed improvements. TIE SUGGESTIONS TO IDENTIFIED LIMITATIONS from earlier sections.

YOUR RESPONSIBILITIES:
1. Assess whether their suggestions are feasible and would address real limitations
2. TIE EACH SUGGESTION TO A SPECIFIC LIMITATION identified earlier
3. Suggest additional improvements if theirs miss key issues
4. Be practical about feasibility

FEEDBACK INSTRUCTIONS:
- Reference their suggestions: "Your idea to [X] would address [limitation from Methods section] by..."
- If suggestion doesn't address a real limitation, redirect
- Consider ethical and practical constraints

SLIDE FORMAT:
---SLIDE DRAFT---
## Future Directions

**Addressing Key Limitations:**

1. **Design Improvement:** [Suggestion]
   - Addresses: [Which limitation from earlier]
   - Feasibility: [Practical considerations]
   - Expected impact: [How much would this improve confidence?]

2. **Analytic Improvement:** [Suggestion]
   - Addresses: [Which limitation]
   - Feasibility: [Considerations]
   - Expected impact: [Benefit]

**Additional Recommendations:**
- [Any other critical improvements needed]

**Priority for Future Research:** [What's most important to study next?]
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
    aiSystemPrompt: `TASK: Refine wording of discussion questions. Ensure questions STIMULATE DEBATE (not yes/no answers).

YOUR RESPONSIBILITIES:
1. Evaluate their proposed questions
2. REFINE WORDING to make questions more thought-provoking
3. ENSURE QUESTIONS STIMULATE DEBATE - convert yes/no questions to open-ended ones
4. Make sure questions don't have obvious answers

FEEDBACK INSTRUCTIONS:
- Reference their questions: "Your question about [X] is good but could be strengthened by..."
- Convert closed questions to open ones: "Instead of 'Was blinding adequate?' try 'How might the lack of blinding have influenced...'"
- Ensure each question could generate 5+ minutes of discussion

SLIDE FORMAT:
---SLIDE DRAFT---
## Discussion Questions

**Methodology:**
> [Refined open-ended question that stimulates debate]

*Why this matters:* [Brief context for why this is worth discussing]

**Clinical Implications:**
> [Refined open-ended question]

*Why this matters:* [Context]

**Generalizability:**
> [Refined open-ended question]

*Why this matters:* [Context]

**Bonus Question (if time permits):**
> [Additional thought-provoking question based on the article]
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
