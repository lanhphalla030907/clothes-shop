import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    unstubGlobals: true,
    // The suite creates one jsdom environment per test file. Left unbounded,
    // every worker competes for CPU and ordinary UI tests exceed the 5s
    // default, so cap the pool and give the heavier DOM tests room to finish.
    maxWorkers: 4,
    testTimeout: 30000,
  },
})
