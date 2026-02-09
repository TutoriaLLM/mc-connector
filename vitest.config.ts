import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  test: {
    projects: ["./packages/*", "./apps/*"],
    include: ["**/*/src/**/*.test.ts"],
    exclude: ["**/*/dist/**", "**/*/node_modules/**"],
  },
  plugins: [
    tsconfigPaths({
      projects: [
        "./tsconfig.json",
        "./packages/*/tsconfig.json",
        "./apps/*/tsconfig.json",
      ],
    }),
  ],
});
