import { writeFileSync } from 'node:fs'
import { creditsFile } from './src/credits/page.ts'

writeFileSync(`${import.meta.dirname}/../../CREDITS.md`, creditsFile())
console.log('Made CREDITS.md')
