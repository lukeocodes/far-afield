import type { Mood, Music, Tradition } from '@far-afield/world-data/types'

/** The music for a map or a town. The smallest area that has its own wins. */
export function traditionOf({ traditions, homes }: Music, id: string): Tradition | undefined {
  const [best = ''] = Object.keys(homes)
    .filter((each) => id === each || id.startsWith(`${each}-`))
    .sort((a, b) => b.length - a.length)
  return traditions[homes[best] ?? '']
}

/** At night there's less of it, slower, and nobody drums. */
export function moodFor({ moods }: Music, biome: string, night: boolean): Mood {
  const mood = moods[biome] ?? { full: 0.7, pace: 1, shift: 0, echo: 0.3 }
  if (!night) return mood
  return { ...mood, full: mood.full * 0.7, pace: mood.pace * 0.86, drums: false, night: true }
}
