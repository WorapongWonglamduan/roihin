import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    setupFiles: ["./tests/setup.ts"],
    // All test files share one real Postgres DB (see .env.test) and reset it via full-table
    // deletes between files — must run serially or files interfere with each other's data.
    fileParallelism: false,
  },
});
