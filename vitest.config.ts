import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "node",
    setupFiles: ["./tests/setup.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    include: ["tests/**/*.test.ts"],
    // All test files share one SQLite file (prisma/test.db) and wipe it in
    // beforeEach, so files must run sequentially to avoid races.
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
