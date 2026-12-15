import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MergeUndo } from "@/db/merge";

/** A short message at the bottom of the screen, optionally with an undo (ADR 0003: UI state only). */
export interface Toast {
  id: number;
  /** i18n key and its values. */
  message: string;
  values?: Record<string, string | number>;
  /** Ids of contacts a "delete" removed, restored by Undo. */
  undoDelete?: string[];
  /** The state before a merge, put back by Undo. */
  undoMerge?: MergeUndo;
  /** The id of a deleted timeline entry, restored by Undo. */
  undoInteraction?: string;
}

export interface UiState {
  toast: Toast | null;
  /** The search box of the contact list. */
  query: string;
  /** Show only this group (null = everyone). */
  groupId: string | null;
}

const initialState: UiState = { toast: null, query: "", groupId: null };
let nextId = 1;

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toastShown: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toast = action.payload;
      },
      prepare(toast: Omit<Toast, "id">) {
        return { payload: { ...toast, id: nextId++ } };
      },
    },
    toastDismissed(state, action: PayloadAction<number | undefined>) {
      if (action.payload === undefined || state.toast?.id === action.payload) state.toast = null;
    },
    queryChanged(state, action: PayloadAction<string>) {
      state.query = action.payload;
    },
    groupFilterChanged(state, action: PayloadAction<string | null>) {
      state.groupId = action.payload;
    },
  },
});

export const { toastShown, toastDismissed, queryChanged, groupFilterChanged } = uiSlice.actions;
