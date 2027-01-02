import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: [
      '{apps,packages,services}/*/src/**/*.test.ts',
      'e2e/src/**/*.test.ts',
      '{.github/scripts,scripts/deploy}/*.test.ts',
    ],
  },
})
