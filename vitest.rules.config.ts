import { defineConfig } from "vitest/config";

/** The Firestore security rules tests: Node, no DOM, run inside `firebase emulators:exec` (`pnpm test:rules`). */
export default defineConfig({
  test: {
    include: ["tests/rules/**/*.test.ts"],
    environment: "node",
    testTimeout: 20_000,
  },
});
