import { config, z } from "zod";

/**
 * Zod 4 compiles object parsers with `new Function` when it can, and probes for that once. The CSP has no
 * `'unsafe-eval'`, so the probe is a violation in the console (Lighthouse Best Practices). The interpreted parser
 * is fast enough for contact-sized objects, so the JIT is off before the first schema runs: every schema imports
 * `z` from here, never from "zod" directly.
 */
config({ jitless: true });

export { z };
