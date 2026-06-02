/**
 * Vitest config — reuses the Vite alias + plugin set so component tests
 * import the same module graph the app does.
 *
 * Setup file at src/test/setup.ts:
 *  - registers @testing-library/jest-dom matchers
 *  - installs a default matchMedia stub so jsdom does not throw
 *  - configures testing-library cleanup between tests
 */
import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
  },
});
