import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['{apps,packages}/*/src/**/*.test.ts', '{.github/scripts,scripts/deploy}/*.test.ts'],
  },
})
