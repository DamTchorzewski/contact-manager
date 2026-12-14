import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** The state of the optional sync, shown by the indicator and the settings (ADR 0004). */
export interface SyncState {
  /** "off" = signed out (or not set up in this build); nothing leaves the browser. */
  status: "off" | "starting" | "syncing" | "synced" | "error";
  email: string | null;
  online: boolean;
  /** When the last push or pull finished. */
  lastSyncedAt: number | null;
}

const initialState: SyncState = {
  status: "off",
  email: null,
  online: typeof navigator === "undefined" ? true : navigator.onLine,
  lastSyncedAt: null,
};

export const syncSlice = createSlice({
  name: "sync",
  initialState,
  reducers: {
    syncStatusChanged(state, action: PayloadAction<SyncState["status"]>) {
      state.status = action.payload;
      if (action.payload === "synced") state.lastSyncedAt = Date.now();
    },
    signedIn(state, action: PayloadAction<string | null>) {
      state.email = action.payload;
    },
    signedOut(state) {
      state.status = "off";
      state.email = null;
    },
    onlineChanged(state, action: PayloadAction<boolean>) {
      state.online = action.payload;
    },
  },
});

export const { syncStatusChanged, signedIn, signedOut, onlineChanged } = syncSlice.actions;
