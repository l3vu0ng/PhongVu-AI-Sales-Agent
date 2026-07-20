import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    exclude: ["node_modules/**", "tests/e2e/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      thresholds: {
        lines: 80,
        functions: 80,
        statements: 80,
        // Whole-repo branch coverage is currently ~74% (non-agent UI/lib code
        // pulls it down). Keep a non-regression floor here and hold the agent
        // system to the full 80% via the glob below.
        branches: 74,
        "src/server/agent/**": {
          lines: 80,
          functions: 80,
          statements: 80,
          branches: 80,
        },
      },
    },
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
});
