/**
 * Deletes the previews of pull requests that have closed, and the games made in them. `OPEN` has the
 * numbers of the ones still open. Each preview is called `preview-` and its pull request's number.
 */
import { getStore, listStores } from '@netlify/blobs'

/** Those whose pull request has closed. It never picks anything that isn't a preview */
export function finished(names: string[], open: number[]): string[] {
  return [...new Set(names)].filter((name) => {
    const number = /^preview-([1-9]\d*)$/.exec(name)?.[1]
    return number !== undefined && !open.includes(Number(number))
  })
}

/** The numbers in `OPEN`. An empty one could be a mistake, so the caller says "none" */
export function openFrom(words: string | undefined): number[] {
  if (words?.trim() === 'none') return []
  const numbers = (words ?? '').trim().split(/\s+/).map(Number)
  if (!numbers.every((each) => Number.isInteger(each) && each > 0))
    throw new Error('OPEN has to be the open pull requests, or none')
  return numbers
}

type Deploy = { id: string; branch: string | null; context: string }

if (import.meta.main) {
  const { NETLIFY_AUTH_TOKEN: token, SITE: site } = process.env
  if (!token || !site) throw new Error('Set NETLIFY_AUTH_TOKEN and SITE')
  const open = openFrom(process.env.OPEN)
  const call = async (path: string, method = 'GET') => {
    const answer = await fetch(`https://api.netlify.com/api/v1/${path}`, {
      method,
      headers: { authorization: `Bearer ${token}` },
    })
    if (!answer.ok) throw new Error(`${method} ${path} gave ${answer.status}`)
    return answer
  }

  const { id: siteID } = (await (await call(`sites/${site}`)).json()) as { id: string }
  const deploys: Deploy[] = []
  for (let page = 1; ; page++) {
    const more = await call(`sites/${siteID}/deploys?per_page=100&page=${page}`)
    const found = (await more.json()) as Deploy[]
    deploys.push(...found)
    if (found.length < 100) break
  }
  const previews = deploys.filter(({ context }) => context !== 'production')
  const gone = finished(
    previews.map(({ branch }) => branch ?? ''),
    open,
  )
  // The preview goes first, so that it can't make another game once they're gone
  for (const { id, branch } of previews)
    if (branch && gone.includes(branch)) await call(`deploys/${id}`, 'DELETE')
  const { stores } = await listStores({ siteID, token })
  const games = finished(stores, open)
  for (const name of games) await getStore({ name, siteID, token }).deleteAll()
  console.log(`Deleted: ${[...new Set([...gone, ...games])].join(', ') || 'nothing'}`)
}
