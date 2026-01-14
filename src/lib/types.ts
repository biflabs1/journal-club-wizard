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
  placeholder: string;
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
}
