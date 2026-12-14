import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** A short message at the bottom of the screen, optionally with an undo (ADR 0003: UI state only). */
export interface Toast {
  id: number;
  /** i18n key and its values. */
  message: string;
  values?: Record<string, string | number>;
  /** Ids of contacts a "delete" removed, restored by Undo. */
  undoDelete?: string[];
}

export interface UiState {
  toast: Toast | null;
}

const initialState: UiState = { toast: null };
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
  },
});

export const { toastShown, toastDismissed } = uiSlice.actions;
