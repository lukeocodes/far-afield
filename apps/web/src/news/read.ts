export type News = { title: string; date: string; paragraphs: string[] }

/** Our formatter puts an empty line after the first ---, and people don't */
const FILE = /^---\n+title: (?<title>.+)\ndate: (?<date>\d{4}-\d\d-\d\d)\n---\n\n(?<words>[\s\S]+)$/

/** The pieces of news in `whats-new`, from each file's name and what's in it, newest first. */
export function readNews(files: Record<string, string>): News[] {
  return Object.entries(files)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([name, file]) => {
      const { title, date, words } = FILE.exec(file)?.groups ?? {}
      if (!title || !date || !words)
        throw new Error(`${name} isn’t laid out as whats-new/AGENTS.md says`)
      const paragraphs = words
        .trim()
        .split(/\n\n+/)
        .map((each) => each.replaceAll('\n', ' ').replaceAll("'", '’'))
      return { title: title.replaceAll("'", '’'), date, paragraphs }
    })
}

/** 1 January 2027 */
export const dayOf = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
