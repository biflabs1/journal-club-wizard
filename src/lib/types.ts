/**
 * Type definitions for Journal Club Wizard
 */

// ---------------------------------------------------------------------------
// Multi-tenancy & SaaS types
// ---------------------------------------------------------------------------

export type SubscriptionTier = "free" | "individual" | "small_program" | "enterprise";
export type SubscriptionStatus = "active" | "trialing" | "past_due" | "canceled" | "unpaid";
/**
 * The application-level role. As of the MVP consolidation we ship two
 * real roles:
 *
 *   resident — the learner (individual professional / team member)
 *   admin    — the program director / educator / institutional lead
 *
 * The legacy `"pd"` value still exists in older production rows and is
 * treated as an alias of `"admin"` at every read site, but it is no
 * longer a valid target for new writes.
 */
export type UserRole = "resident" | "admin";

/**
 * Represents a medical program or institution.
 * Maps 1-to-1 with a Supabase `organizations` table row.
 */
export interface Organization {
  id: string;
  name: string;
  stripe_customer_id: string | null;
  subscription_status: SubscriptionStatus;
  subscription_tier: SubscriptionTier;
  created_at: string;
  updated_at: string;
}

/**
 * Extends the Supabase auth user with application-level profile data.
 * Maps to a `profiles` table row joined on `auth.users.id`.
 */
export interface Profile {
  user_id: string;
  display_name: string;
  /** Null for individual (non-institutional) subscribers */
  organization_id: string | null;
  role: UserRole;
  /** Remaining AI calls this billing period */
  monthly_ai_credits: number;
  stripe_customer_id: string | null;
  subscription_status: SubscriptionStatus;
  subscription_tier: SubscriptionTier;
  created_at: string;
  updated_at: string;
}

/** Minimal resident summary used for roster display in the PD dashboard */
export interface ResidentSummary {
  user_id: string;
  display_name: string;
  role: UserRole;
  appraisals_this_month: number;
  last_active: string | null;
}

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
  sectionIntro?: string;
  subSteps: SubStep[];
  aiSystemPrompt: string;
}

/** User's answers for all sub-steps within a step */
export interface SubStepAnswers {
  [subStepId: string]: string;
}

export type CoachReviewStatus = "approved" | "needs_work";

export interface CoachMessage {
  role: "user" | "coach";
  content: string;
  createdAt: string;
}

export type SocraticQueueFieldId = string;
export type StrikeCounts = Record<SocraticQueueFieldId, number>;

/** A completed section with user attempt and AI response */
export interface CompletedSection {
  stepId: JournalClubStepId;
  userAttempt: string;
  subStepAnswers: SubStepAnswers;
  aiResponse: string;
  finalSummaryBlock: string;
  completedAt: Date;
  coachStatus?: CoachReviewStatus;
  coachConversation?: CoachMessage[];
  approvedFields?: SocraticQueueFieldId[];
  needsWorkFields?: SocraticQueueFieldId[];
  socraticQueue?: SocraticQueueFieldId[];
  currentFocus?: SocraticQueueFieldId | null;
  attemptsOnCurrentFocus?: number;
  strikeCounts?: StrikeCounts;
  /** Set when the session is persisted to the database */
  organization_id?: string | null;
}

/**
 * A full appraisal session as stored in the database.
 * `id` is the database row UUID; `user_id` identifies the author.
 */
export interface Appraisal {
  id: string;
  user_id: string;
  organization_id: string | null;
  article_title: string;
  article_filename: string | null;
  manuscript_text: string | null;
  sections: CompletedSection[];
  completed_steps: number;
  created_at: string;
  updated_at: string;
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
  conversationHistory?: CoachMessage[];
  socratic_queue?: SocraticQueueFieldId[];
  current_focus?: SocraticQueueFieldId | null;
  attempts_on_current_focus?: number;
  /** Back-compat fallback; preferred path is evidenceMap */
  articleText?: string;
  evidenceMap?: EvidenceMap;
}

export interface AnalyzeResponse {
  coach_feedback: string;
  slide_markdown: string | null;
  status: CoachReviewStatus;
  socratic_queue: SocraticQueueFieldId[];
  current_focus: SocraticQueueFieldId | null;
  attempts_on_current_focus: number;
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
