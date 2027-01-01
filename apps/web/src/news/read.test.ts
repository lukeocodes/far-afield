import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { dayOf, readNews } from './read.ts'

const folder = `${import.meta.dirname}/../../whats-new`
const names = readdirSync(folder).filter((name) => name !== 'AGENTS.md')

test.each(names)('%s is laid out as AGENTS.md says', (name) => {
  const [news] = readNews({ [name]: readFileSync(`${folder}/${name}`, 'utf8') })
  expect(name).toMatch(/^\d{4}-\d\d-\d\d-[a-z0-9-]+\.md$/)
  expect(name.startsWith(news?.date ?? '?'), 'The name starts with the date').toBe(true)
  expect(new Date(news?.date ?? '').toISOString().slice(0, 10)).toBe(news?.date)
  expect(news?.paragraphs.join(' ').split(/\s+/).length).toBeLessThanOrEqual(50)
})

test('puts the newest first, and splits it into paragraphs', () => {
  const file = (title: string, date: string) =>
    `---\ntitle: ${title}\ndate: ${date}\n---\n\nIt's\nhere.\n\nLook.\n`
  const news = readNews({
    '2027-01-01-a.md': file('Old', '2027-01-01'),
    '2027-02-14-b.md': file('New', '2027-02-14'),
  })
  expect(news.map(({ title }) => title)).toEqual(['New', 'Old'])
  expect(news[0]?.paragraphs).toEqual(['It’s here.', 'Look.'])
  expect(dayOf('2027-02-14')).toBe('14 February 2027')
})

test('takes an empty line before the title, as our formatter leaves one', () => {
  const file = '---\n\ntitle: Otters\ndate: 2027-02-14\n---\n\nLook.\n'
  expect(readNews({ 'otters.md': file })[0]?.title).toBe('Otters')
})

test('says which file is wrong', () => {
  expect(() => readNews({ 'otters.md': 'Otters!' })).toThrow('otters.md')
})
