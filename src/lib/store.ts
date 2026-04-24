import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  CompletedSection,
  JournalClubStep,
  SubStepAnswers,
  PresenterInfo,
  EvidenceMap,
} from "./types";
import { JOURNAL_CLUB_STEPS } from "./journalClubSteps";

/**
 * Payload accepted by `loadAppraisal` — the minimum needed to rehydrate the
 * workspace into a "review mode" view of a previously-saved appraisal.
 *
 * NOTE: We deliberately do NOT receive `articleText` or a real `evidenceMap`
 * — those aren't persisted to the `appraisals` table, only the per-section
 * AI feedback and slide drafts are. The store inserts sentinel values so:
 *   - the BoutiqueDesk upload screen does not show (articleText is non-null)
 *   - the "Preparing your article" distillation gate does not fire
 *     (evidenceMap is non-null)
 * The user can still navigate every section, copy slide drafts, and re-export.
 */
export interface LoadAppraisalPayload {
  presenterInfo: PresenterInfo;
  articleFileName: string | null;
  completedSections: CompletedSection[];
}

interface JournalStore {
  // Setup state
  articleText: string | null;
  articleFileName: string | null;
  pdfBlobUrl: string | null;
  presenterInfo: PresenterInfo | null;
  hasCompletedWelcome: boolean;
  startTime: number | null;
  evidenceMap: EvidenceMap | null;
  isDistilling: boolean;
  distillError: string | null;

  // Wizard state
  currentStepIndex: number;
  currentSubStepIndex: number;
  currentSubStepAnswers: SubStepAnswers;
  completedSections: CompletedSection[];
  isAnalyzing: boolean;

  // Actions
  setArticleText: (text: string, fileName?: string) => void;
  setPdfBlobUrl: (url: string | null) => void;
  setPresenterInfo: (info: PresenterInfo) => void;
  completeWelcome: () => void;
  setEvidenceMap: (map: EvidenceMap | null) => void;
  setIsDistilling: (distilling: boolean) => void;
  setDistillError: (error: string | null) => void;
  setCurrentStepIndex: (index: number) => void;
  setCurrentSubStepIndex: (index: number) => void;
  setSubStepAnswer: (subStepId: string, answer: string) => void;
  clearCurrentSubStepAnswers: () => void;
  addCompletedSection: (section: CompletedSection) => void;
  updateCompletedSection: (section: CompletedSection) => void;
  setIsAnalyzing: (analyzing: boolean) => void;
  reset: () => void;
  loadAppraisal: (payload: LoadAppraisalPayload) => void;

  // Computed helpers
  getCurrentStep: () => JournalClubStep | null;
  getProgress: () => { current: number; total: number; percentage: number };
  canProceed: () => boolean;
  getElapsedTime: () => number;
}

export const useJournalStore = create<JournalStore>()(
  persist(
    (set, get) => ({
      // Setup state
      articleText: null,
      articleFileName: null,
      pdfBlobUrl: null,
      presenterInfo: null,
      hasCompletedWelcome: false,
      startTime: null,
      evidenceMap: null,
      isDistilling: false,
      distillError: null,

      // Wizard state
      currentStepIndex: 0,
      currentSubStepIndex: 0,
      currentSubStepAnswers: {},
      completedSections: [],
      isAnalyzing: false,

      // Actions
      setArticleText: (text: string, fileName?: string) =>
        set({
          articleText: text,
          articleFileName: fileName ?? null,
          // New article => reset distillation
          evidenceMap: null,
          isDistilling: false,
          distillError: null,
        }),

      setPdfBlobUrl: (url: string | null) => set({ pdfBlobUrl: url }),

      setPresenterInfo: (info: PresenterInfo) =>
        set({ presenterInfo: info }),

      completeWelcome: () =>
        set({ hasCompletedWelcome: true, startTime: Date.now() }),

      setEvidenceMap: (map: EvidenceMap | null) => set({ evidenceMap: map }),

      setIsDistilling: (distilling: boolean) => set({ isDistilling: distilling }),

      setDistillError: (error: string | null) => set({ distillError: error }),

      setCurrentStepIndex: (index: number) =>
        set({
          currentStepIndex: index,
          currentSubStepIndex: 0,
          currentSubStepAnswers: {},
        }),

      setCurrentSubStepIndex: (index: number) =>
        set({ currentSubStepIndex: index }),

      setSubStepAnswer: (subStepId: string, answer: string) =>
        set((state) => ({
          currentSubStepAnswers: {
            ...state.currentSubStepAnswers,
            [subStepId]: answer,
          },
        })),

      clearCurrentSubStepAnswers: () =>
        set({ currentSubStepAnswers: {}, currentSubStepIndex: 0 }),

      addCompletedSection: (section: CompletedSection) =>
        set((state) => ({
          completedSections: [...state.completedSections, section],
        })),

      updateCompletedSection: (section: CompletedSection) =>
        set((state) => ({
          completedSections: state.completedSections.map((s) =>
            s.stepId === section.stepId ? section : s
          ),
        })),

      setIsAnalyzing: (analyzing: boolean) => set({ isAnalyzing: analyzing }),

      loadAppraisal: ({ presenterInfo, articleFileName, completedSections }) => {
        const { pdfBlobUrl } = get();
        if (pdfBlobUrl) {
          URL.revokeObjectURL(pdfBlobUrl);
        }
        set({
          // Sentinel article text — non-empty so we skip BoutiqueDesk, but
          // clearly labelled so the side-panel preview doesn't pretend to
          // be the original manuscript.
          articleText:
            "[Saved appraisal — the original article isn't stored. " +
            "Slide drafts and coach feedback below were generated during the original session.]",
          articleFileName,
          pdfBlobUrl: null,
          presenterInfo,
          hasCompletedWelcome: true,
          startTime: Date.now(),
          // Sentinel evidence map — non-null so the workspace skips the
          // "Preparing your article" gate. Re-submitting a section in
          // review mode will produce poor coaching (no real evidence to
          // ground it), which is acceptable since the section is already
          // completed and the user is here to review/export.
          evidenceMap: { extracted_at: new Date().toISOString() },
          isDistilling: false,
          distillError: null,
          currentStepIndex: 0,
          currentSubStepIndex: 0,
          currentSubStepAnswers: {},
          completedSections,
          isAnalyzing: false,
        });
      },

      reset: () => {
        const { pdfBlobUrl } = get();
        if (pdfBlobUrl) {
          URL.revokeObjectURL(pdfBlobUrl);
        }
        set({
          articleText: null,
          articleFileName: null,
          pdfBlobUrl: null,
          presenterInfo: null,
          hasCompletedWelcome: false,
          startTime: null,
          evidenceMap: null,
          isDistilling: false,
          distillError: null,
          currentStepIndex: 0,
          currentSubStepIndex: 0,
          currentSubStepAnswers: {},
          completedSections: [],
          isAnalyzing: false,
        });
      },

      // Computed helpers
      getCurrentStep: (): JournalClubStep | null => {
        const { currentStepIndex } = get();
        return JOURNAL_CLUB_STEPS[currentStepIndex] ?? null;
      },

      getProgress: () => {
        const { completedSections } = get();
        const total = JOURNAL_CLUB_STEPS.length;
        const current = completedSections.length;
        return {
          current,
          total,
          percentage: Math.round((current / total) * 100),
        };
      },

      canProceed: () => {
        const { articleText } = get();
        return Boolean(articleText);
      },

      getElapsedTime: () => {
        const { startTime } = get();
        if (!startTime) return 0;
        return Math.floor((Date.now() - startTime) / 1000);
      },
    }),
    {
      name: "journal-club-wizard",
      partialize: () => ({}),
    }
  )
);
