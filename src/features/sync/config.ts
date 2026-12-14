/**
 * The public Firebase web config of the optional sync, read from the build environment (.env.example). It is not a
 * secret (Firebase web keys identify the project; the security rules protect the data), but it is still never written
 * in the source. Empty = sync is off in this build and the app never loads the Firebase SDK.
 */
export interface FirebaseWebConfig {
  apiKey: string;
  appId: string;
  projectId: string;
  authDomain: string;
}

export function firebaseConfig(
  env: Record<string, string | undefined> = import.meta.env,
): FirebaseWebConfig | null {
  const apiKey = env.VITE_FIREBASE_API_KEY || "";
  const appId = env.VITE_FIREBASE_APP_ID || "";
  const projectId = env.VITE_FIREBASE_PROJECT_ID || "";
  if (!apiKey || !appId || !projectId) return null;
  // Firebase Hosting serves the sign-in helper at /__/auth on the app's own address, so the default keeps the
  // sign-in on this origin (no third-party cookies needed)
  const authDomain =
    env.VITE_FIREBASE_AUTH_DOMAIN || (typeof location !== "undefined" ? location.host : "");
  return { apiKey, appId, projectId, authDomain };
}

export const syncConfigured = (): boolean => firebaseConfig() !== null;

/** Remembered on this device so the sync resumes on the next visit without asking again. */
export const SYNC_FLAG = "cm.sync";
