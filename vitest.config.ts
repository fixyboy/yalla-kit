import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    // Several parity tests shell out to git or walk the whole repo. Under the
    // parallel load of the full suite that can exceed vitest's 5s default,
    // especially on Windows with a virus scanner in the path. The tests are
    // fast in isolation; this ceiling only prevents false failures.
    testTimeout: 30000,
  },
});
