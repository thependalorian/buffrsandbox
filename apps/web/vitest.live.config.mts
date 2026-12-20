import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: { environment: "node", include: ["live/**/*.live.test.ts"], testTimeout: 120_000, hookTimeout: 240_000, fileParallelism: false },
});
