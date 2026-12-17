import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    pool: "threads",
    env: { NODE_ENV: "test" },
    maxWorkers: 1,
    fileParallelism: false,
  },
});