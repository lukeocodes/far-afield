/**
 * Checks a pull request's title, and that nobody but Luke changes the protected folders. It runs
 * from main's copy, so a pull request can't change its own check
 * (docs/decisions/0031-quick-checks-on-each-pr-long-ones-on-main.md).
 */
import { readFileSync } from 'node:fs'

const TITLE =
  /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([\w./-]+\))?!?: \S.*$/
const PROTECTED = ['.github', 'scripts/deploy']
const OWNER = 'lukeocodes'
/** GitHub never lists more than this */
const MOST_FILES = 3000

type PullRequest = {
  title: string
  author: string
  /** How many files GitHub says it changes */
  changed: number
  /** Where they all are, and where any that moved were before */
  files: string[]
}

/** What's wrong with it, in words for whoever sent it */
export function problemsWith({ title, author, changed, files }: PullRequest): string[] {
  const problems: string[] = []
  if (!TITLE.test(title))
    problems.push(
      'The title needs to be a Conventional Commit, such as "feat: add otters" or "fix: move the otters to the coast".',
    )
  if (author === OWNER) return problems
  const held = files.filter((file) =>
    PROTECTED.some((folder) => `${file.toLowerCase()}/`.startsWith(`${folder}/`)),
  )
  if (held.length)
    problems.push(`Only Luke changes these, so please take them out: ${held.join(', ')}`)
  if (changed > MOST_FILES || files.length < changed)
    problems.push('It changes too many files to check. Please split it up.')
  return problems
}

if (import.meta.main) {
  const { TITLE: title = '', AUTHOR: author = '', CHANGED: changed, FILES: list = '' } = process.env
  const files = readFileSync(list, 'utf8').split('\n').filter(Boolean)
  const problems = problemsWith({ title, author, changed: Number(changed), files })
  for (const problem of problems) console.log(problem)
  if (problems.length) process.exitCode = 1
}
