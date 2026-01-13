/**
 * Type definitions for Journal Club Wizard
 */

/** Valid step IDs for the 11-section pedagogy */
export type JournalClubStepId =
  | "aim-hypothesis"
  | "pico"
  | "study-design"
  | "methods-bias"
  | "statistics"
  | "results"
  | "interpretation"
  | "conclusions"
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

/** Main application state interface */
export interface JournalStore {
  articleText: string | null;
  articleFileName: string | null;
  pdfBlobUrl: string | null;
  currentStepIndex: number;
  completedSections: CompletedSection[];
  isAnalyzing: boolean;
}
