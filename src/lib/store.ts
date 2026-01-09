import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CompletedSection, JournalClubStep, SubStepAnswers } from "./types";
import { JOURNAL_CLUB_STEPS } from "./journalClubSteps";

interface JournalStore {
  // Setup state
  articleText: string | null;
  articleFileName: string | null;
  pdfBlobUrl: string | null;

  // Wizard state
  currentStepIndex: number;
  currentSubStepIndex: number;
  currentSubStepAnswers: SubStepAnswers;
  completedSections: CompletedSection[];
  isAnalyzing: boolean;

  // Actions
  setArticleText: (text: string, fileName?: string) => void;
  setPdfBlobUrl: (url: string | null) => void;
  setCurrentStepIndex: (index: number) => void;
  setCurrentSubStepIndex: (index: number) => void;
  setSubStepAnswer: (subStepId: string, answer: string) => void;
  clearCurrentSubStepAnswers: () => void;
  addCompletedSection: (section: CompletedSection) => void;
  updateCompletedSection: (section: CompletedSection) => void;
  setIsAnalyzing: (analyzing: boolean) => void;
  reset: () => void;

  // Computed helpers
  getCurrentStep: () => JournalClubStep | null;
  getProgress: () => { current: number; total: number; percentage: number };
  canProceed: () => boolean;
}

export const useJournalStore = create<JournalStore>()(
  persist(
    (set, get) => ({
      // Setup state
      articleText: null,
      articleFileName: null,
      pdfBlobUrl: null,

      // Wizard state
      currentStepIndex: 0,
      currentSubStepIndex: 0,
      currentSubStepAnswers: {},
      completedSections: [],
      isAnalyzing: false,

      // Actions
      setArticleText: (text: string, fileName?: string) =>
        set({ articleText: text, articleFileName: fileName ?? null }),

      setPdfBlobUrl: (url: string | null) => set({ pdfBlobUrl: url }),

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

      reset: () => {
        const { pdfBlobUrl } = get();
        if (pdfBlobUrl) {
          URL.revokeObjectURL(pdfBlobUrl);
        }
        set({
          articleText: null,
          articleFileName: null,
          pdfBlobUrl: null,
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
    }),
    {
      name: "journal-club-wizard",
      partialize: () => ({}),
    }
  )
);
