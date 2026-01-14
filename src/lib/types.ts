/**
 * Type definitions for Journal Club Wizard
 */

/** Valid step IDs for the 9-section pedagogy */
export type JournalClubStepId =
  | "pico"
  | "study-design"
  | "methods-bias"
  | "statistics"
  | "precision-power"
  | "results-believability"
  | "external-validity"
  | "future-directions"
  | "discussion-questions";

/** A single sub-step question within a main step */
export interface SubStep {
  id: string;
  question: string;
  placeholder?: string;
  /** If provided, renders as multiple choice instead of text input */
  options?: string[];
}

/** A single pedagogical step in the journal club workflow */
export interface JournalClubStep {
  id: JournalClubStepId;
  title: string;
  shortDescription: string;
  subSteps: SubStep[];
  aiSystemPrompt: string;
}

/** User's answers for all sub-steps within a step */
export interface SubStepAnswers {
  [subStepId: string]: string;
}

/** A completed section with user attempt and AI response */
export interface CompletedSection {
  stepId: JournalClubStepId;
  userAttempt: string;
  subStepAnswers: SubStepAnswers;
  aiResponse: string;
  finalSummaryBlock: string;
  completedAt: Date;
}

/** Presenter information */
export interface PresenterInfo {
  name: string;
  trainingLevel: string;
  articleTitle: string;
}

export interface EvidenceQuote {
  /** A short verbatim snippet from the paper/extracted text. Keep it brief. */
  quote: string;
  /** Optional hint like "Abstract", "Methods", "Results", etc. */
  source_hint?: string;
}

export interface EvidenceMap {
  extracted_at: string;
  model?: string;
  meta?: {
    title?: string;
    authors?: string[];
    journal?: string;
    year?: string;
    doi?: string;
    url?: string;
  };
  pico?: {
    clinical_question?: string;
    clinical_relevance?: string;
    population?: string;
    intervention?: string;
    comparator?: string;
    primary_outcome?: string;
    secondary_outcomes?: string[];
    outcome_type?: "Patient-centered" | "Surrogate" | "Both" | string;
    quotes?: EvidenceQuote[];
  };
  design?: {
    design_type?: string;
    setting?: string;
    timeframe?: string;
    strengths?: string[];
    limitations?: string[];
    alternative_designs?: Array<{
      design: string;
      tradeoffs?: string;
    }>;
    quotes?: EvidenceQuote[];
  };
  methods?: {
    inclusion?: string[];
    exclusion?: string[];
    intervention_definition?: string;
    comparator_definition?: string;
    outcome_measurement?: string;
    cointerventions_confounding?: string;
    randomization_blinding?: string;
    quotes?: EvidenceQuote[];
  };
  statistics?: {
    primary_outcome_type?: "Continuous" | "Binary" | "Time-to-event" | string;
    primary_analysis?: string;
    assumptions?: string[];
    what_it_can_tell?: string[];
    what_it_cannot_tell?: string[];
    quotes?: EvidenceQuote[];
  };
  power_precision?: {
    power_calc?: string;
    ci_notes?: string;
    clinical_vs_statistical?: string;
    quotes?: EvidenceQuote[];
  };
  results?: {
    sample_size?: string;
    follow_up?: string;
    primary_result?: {
      effect?: string;
      ci?: string;
      p_value?: string;
      absolute_effect?: string;
      nnt?: string;
    };
    secondary_results?: string[];
    adverse_events?: string[];
    quotes?: EvidenceQuote[];
  };
  bias_and_limitations?: {
    major_biases?: Array<{
      name: string;
      mechanism?: string;
      direction?: string;
      clinical_impact?: string;
      quote?: EvidenceQuote;
    }>;
    limitations?: string[];
    quotes?: EvidenceQuote[];
  };
  external_validity?: {
    applies_to?: string[];
    does_not_apply_to?: string[];
    notes?: string;
    quotes?: EvidenceQuote[];
  };
}

export interface DistillRequest {
  articleText: string;
  articleTitle?: string;
}

export interface DistillResponse {
  evidenceMap: EvidenceMap;
}

export interface AnalyzeRequest {
  currentStepId: JournalClubStepId;
  userAttempt: string;
  /** Back-compat fallback; preferred path is evidenceMap */
  articleText?: string;
  evidenceMap?: EvidenceMap;
}

export interface AnalyzeResponse {
  assistantMessage: string;
  finalSummaryBlock: string;
}

/** Main application state interface */
export interface JournalStore {
  articleText: string | null;
  articleFileName: string | null;
  pdfBlobUrl: string | null;
  presenterInfo: PresenterInfo | null;
  hasCompletedWelcome: boolean;
  currentStepIndex: number;
  completedSections: CompletedSection[];
  isAnalyzing: boolean;
  startTime: number | null;
  evidenceMap?: EvidenceMap | null;
}
