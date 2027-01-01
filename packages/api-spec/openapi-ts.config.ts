import { defineConfig } from '@hey-api/openapi-ts'

export default defineConfig({
  input: './openapi/openapi.yaml',
  // The test makes it somewhere else, to compare
  output: { path: process.env.GENERATE_INTO ?? './src/generated', module: { extension: '.ts' } },
  plugins: ['@hey-api/typescript', 'zod'],
})
