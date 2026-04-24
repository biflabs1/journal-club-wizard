import { create } from "zustand";

interface AuthModalState {
  open: boolean;
  redirectTo: string | null;
  openModal: (redirectTo?: string) => void;
  closeModal: () => void;
}

export const useAuthModal = create<AuthModalState>((set) => ({
  open: false,
  redirectTo: null,
  openModal: (redirectTo?: string) =>
    set({ open: true, redirectTo: redirectTo ?? null }),
  closeModal: () => set({ open: false, redirectTo: null }),
}));
