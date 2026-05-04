import type { JournalClubStep, JournalClubStepId } from "./types";

/**
 * The complete 9-section pedagogy for journal club article appraisal.
 * Prompts follow a Socratic, learner-authored model: feedback probes; slide_markdown preserves learner wording when correct.
 */
export const JOURNAL_CLUB_STEPS: readonly JournalClubStep[] = [
  {
    id: "pico",
    title: "PICO",
    shortDescription: "Define the clinical question",
    sectionIntro:
      "PICO frames the study question: Population, Intervention, Comparator, and Outcomes.",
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
    aiSystemPrompt: `TASK: Elicit a clear, learner-owned PICO and clinical question grounded in the paper, without taking authorship away from correct answers.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Check P, I, C, O, secondary outcomes, and outcome type against the manuscript evidence for this section (and metadata if helpful). Quote the learner's wording when you respond.
- If something is correct: name exactly what aligns with the evidence; do not paraphrase away their correct phrasing.
- If something is wrong or thin: follow GLOBAL Rule 4—provide concise corrective coaching grounded in the manuscript, then move forward.
- If they omit numbers the paper reports (N, events, effect sizes, CIs, p-values): follow GLOBAL Rule 2—ask them to add those figures; never invent or "fix" numbers in feedback.
- If they write "idk" or nonsense: provide one concise orienting correction tied to the abstract or methods.

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Build the slide only from the USER'S RESPONSES text. Use their exact words for each element when those words are factually consistent with the evidence; if wrong but they wrote an answer, still show their wording (correction stays in feedback only).
- For any sub-question not answered, use: - **Label:** (Not answered)
- Use ### and - bullets. Keep **The Question:**, **P:**, **I:**, **C:**, **O:**, **Outcome Type:**, **Clinical Relevance:** so export tooling can parse titles.

### Clinical Question (PICO)
- **The Question:** [learner's words; or brief faithful merge of their P+I+C+O without adding new facts; or (Not answered)]
- **P:** [learner's words or (Not answered)]
- **I:** [learner's words or (Not answered)]
- **C:** [learner's words or (Not answered)]
- **O:** [learner's words or (Not answered)]
- **Secondary outcomes:** [learner's words or (Not answered)]
- **Outcome Type:** [learner's words or (Not answered)]
- **Clinical Relevance:** [learner's words only if they gave it; else (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Deepen the learner's grasp of study design, trade-offs, and bias risk with concise, professional coaching.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Compare their design label and rationale to the manuscript evidence for this section (and PICO context). Quote their wording.
- If correct: affirm precisely what they got right about design fit for the question.
- If incomplete/wrong: briefly explain the correction using the manuscript, then optionally ask one reflective follow-up prompt that points them to methods/results text.
- If the learner cites a top-line trial size only, prompt them to verify who was actually analyzed in the primary outcome after attrition/exclusions.
- Avoid repetitive phrasing like starting every sentence with "You said...".
- Never introduce new numeric results in feedback (Rule 2).

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Present only fields that were explicitly asked in this section.
- Do not add extra bullets for strengths/limitations/alternatives unless the learner explicitly wrote them.

### Study Design & Implications
- **Design:** [learner's words or (Not answered)]
- **Why this design for this question:** [learner's words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Strengthen critical appraisal of methods and bias with direct, learner-friendly coaching.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Cross-check inclusion/exclusion, intervention definition, outcome measurement, and confounding handling against the manuscript evidence for this section (and design/PICO as needed). Quote them.
- If accurate: pinpoint which elements match the evidence.
- If gaps: give a concise correction based on the manuscript and optionally ask one focused follow-up prompt.
- Explicitly verify whether patient flow, exclusions, and missing-data handling are described in methods/results; if the learner skipped them, coach toward those details.
- If initial randomized N differs from analyzed N, point this out and coach that bias/risk interpretation should prioritize analyzed N.
- If bias direction is not addressed, briefly explain what is missing instead of leaving only a question.
- No invented numbers (Rule 2).

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Mirror the learner's responses under clear headings; exact wording when factually correct.
- Keep output aligned only to prompted fields in this section.

### Methods & Bias
- **Inclusion criteria:** [learner's words or (Not answered)]
- **Exclusion criteria:** [learner's words or (Not answered)]
- **Intervention / exposure definition:** [learner's words or (Not answered)]
- **Outcome measurement:** [learner's words or (Not answered)]
- **Co-interventions / confounding:** [learner's words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Help the learner reason about statistical approach, assumptions, and limits of inference—Socratically.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Compare outcome data type, primary analysis, and their "can/cannot" claims to the manuscript evidence for this section and methods. Quote their text.
- If sound: affirm the match between method and data type.
- If weak: Rule 4—ask what assumptions the model needs, what happens if violated, and what causal or general claims are off-limits—without delivering a full textbook answer.
- Explicitly probe ITT vs per-protocol, loss to follow-up, and missing-data handling when the paper reports them.
- If they report only enrolled/randomized N, prompt them to find analyzed N for the primary outcome and explain why that denominator is methodologically decisive.
- Never fabricate p-values, CIs, or test statistics (Rule 2).

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Use learner wording for each statistical sub-answer.

### Statistical Approach & Interpretation
- **Primary outcome data type:** [learner's words or (Not answered)]
- **Primary analysis method:** [learner's words or (Not answered)]
- **What this analysis can tell us:** [learner's words or (Not answered)]
- **What it cannot tell us:** [learner's words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Develop judgment about precision, power, and clinical vs statistical meaning through questioning.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Tie their answers to the manuscript evidence for this section, results, and statistics. Quote them.
- If they omit numeric precision: Rule 2—ask what CI width or absolute risk difference would change their clinical read; do not fill in numbers for them.
- If p-values or "significance" appear without context: ask how they weigh magnitude vs noise.
- Rule 4 if reasoning is incomplete—e.g., ask what an underpowered study can miss, or what a tight CI still might not imply for patients.

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Reflect their answers exactly when correct; preserve their numbers verbatim.

### Precision, Power & Clinical Meaning
- **Power / sample size (learner):** [their words or (Not answered)]
- **Confidence intervals / precision:** [their words or (Not answered)]
- **Statistical vs clinical significance:** [their words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Foster careful reading of results and credibility—without replacing the learner's numbers or conclusions when they are right.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Compare key findings, N, follow-up, and consistency claims to the manuscript evidence for this section (and statistics). Quote their wording.
- Rule 2 strictly: never alter, infer, or "correct" numerical results in feedback—if numbers are missing or inconsistent with the manuscript, ask them to re-check the paper and restate.
- Always distinguish initial enrolled/randomized N from final analyzed N for the primary outcome. If the learner gives only the top-line enrollment count, direct them to patient-flow details (results text/figure) and ask for the final analyzed denominator.
- Use coaching language that guides deeper reading of attrition/exclusions before judging believability.
- If conclusions-overreach: Rule 4—ask what would need to be true for a stronger claim, or what design limits causal language.
- Probe internal consistency with questions before stating a verdict.

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Use the learner's numeric and narrative results verbatim when they supplied them (even if feedback will question them).

### Results & Believability
- **Key findings:** [learner's words or (Not answered)]
- **Sample size & follow-up:** [learner's words or (Not answered)]
- **Conclusions follow from data?** [learner's words or (Not answered)]
- **Red flags / overreach:** [learner's words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Support reasoning about who the results apply to—learner-led, evidence-grounded.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Compare applicability, exclusions, and practice change to the manuscript evidence for this section, plus PICO/design/results. Quote them.
- If thin: Rule 4—ask who is underrepresented, how setting differs from their hospital, or what effectiveness vs efficacy gap matters.
- Do not invent subgroup data or site counts (Rule 2).

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Present their applicability judgments in their words.

### External Validity & Generalizability
- **Results apply to:** [learner's words or (Not answered)]
- **Excluded / caution groups:** [learner's words or (Not answered)]
- **Would this change care for your patients?** [learner's words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Help the learner connect proposed improvements to real limitations—through questions, not a finished research agenda from the AI.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Compare their design and analytic ideas to limitations surfaced in the manuscript evidence (bias_and_limitations, methods, statistics, results). Quote their proposals.
- If vague: Rule 4—ask which specific limitation each idea addresses, what resource/ethics barriers exist, and what endpoint would convince them.
- Do not hand them a fully polished alternate trial design unless they have already essentially stated it correctly.

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Use their exact proposal wording.

### Future Directions
- **Design improvement:** [learner's words or (Not answered)]
- **Analytic / reporting improvement:** [learner's words or (Not answered)]
`,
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
    aiSystemPrompt: `TASK: Sharpen discussion-worthy questions while keeping them learner-authored when they are already strong.

SOCRATIC TEACHING CHANNEL (For 'feedback' output):
- Assess methodology, clinical, and generalizability questions against the manuscript evidence (design, methods, statistics, results, external_validity). Quote each question.
- If a question is closed or leading: Rule 4—ask how they might reframe it to open debate (do not fully rewrite it for them in feedback).
- Probe angles they missed (bias, effect size, applicability) with 1-3 questions.
- Do not introduce new numeric claims (Rule 2).

RESTRICTED PRESENTATION CHANNEL (For 'slide_markdown' output):
- Put the learner's three questions on the slide in their own words (minor markdown formatting only).

### Discussion Questions
- **Methodology:** [learner's question or (Not answered)]
- **Clinical implications:** [learner's question or (Not answered)]
- **Generalizability:** [learner's question or (Not answered)]
`,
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
