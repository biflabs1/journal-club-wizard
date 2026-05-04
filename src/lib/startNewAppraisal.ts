"use client";

import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useJournalStore } from "@/lib/store";

/**
 * Global kill-switch for starting a fresh appraisal session.
 * 1) Wipes all in-progress workspace state.
 * 2) Routes to the clean workspace entry screen.
 */
export function startNewAppraisal(
  router: AppRouterInstance,
  destination = "/workspace"
) {
  useJournalStore.getState().reset();
  router.push(destination);
}

