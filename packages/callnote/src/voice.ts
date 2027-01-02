import { laidOut, longOf, perform, type Sung, spread } from './perform.ts'
import { THROAT_RATE, voice } from './throat.ts'
import type { Caller, Callnote, Instrument, Note, Plain, Throat } from './types.ts'

/** Turns a Callnote into something that can be played. */

/** The pitch of it on the whole: louder and longer notes count for more */
export function middleOf(notes: Note[]): number {
  let sum = 0
  let all = 0
  for (const { hz, ms, loud = 1, times = 1 } of notes) {
    const weight = ms * loud * times
    sum += (weight * hz.reduce((total, each) => total + Math.log2(each), 0)) / hz.length
    all += weight
  }
  return 2 ** (sum / all)
}

/** An instrument worked out from how pure and how rough it is, so that no animal needs its own */
function instrument({ base, pure, rough }: Plain, hz: number): Instrument {
  const above = base ? Math.max(1, hz / base) : 1
  const wide = 0.16 + (1 - pure) * 1.15
  const many = base ? Math.min(28, Math.max(2, Math.floor((10_000 * above) / hz))) : 1
  const tone = Array.from({ length: many }, (_, i) => {
    const far = Math.log2((i + 1) / above) / wide
    return Math.exp(-far * far) + (i === 0 ? 0.12 : 0)
  })
  const power = Math.sqrt(tone.reduce((sum, n) => sum + n * n, 0))
  return {
    tone: base ? tone.map((n) => n / power) : [0.0001],
    above,
    breath: base ? 0.03 + 0.42 * (1 - pure) ** 2 : 0.9,
    around: base ? 1.2 + 4 * pure : 1 + 6 * pure,
    ...(rough > 0.08 && { rough: { much: rough * 0.85, hz: hz < 700 ? 34 : 72 } }),
    ...(rough > 0.5 && { push: 1 + rough }),
    start: 0.008 + 0.02 * pure,
    stop: 0.02 + 0.035 * pure,
  }
}

/** The same animal mixing up its notes, as thrushes and warblers do, so it's never the same twice */
function mixed({ notes, times = 1, rest = 0 }: Callnote, chance: () => number): Note[] {
  const all = spread(notes)
  return Array.from({ length: times }, () => {
    const round = [...all]
    for (let i = round.length - 1; i > 0; i--) {
      const other = Math.floor(chance() * (i + 1))
      ;[round[i], round[other]] = [round[other] as Note, round[i] as Note]
    }
    return round.map((one, i) => {
      const by = 1 + (chance() - 0.5) * 0.24
      const gap = (one.gap ?? 0) + (i === round.length - 1 ? rest : 0)
      return { ...one, gap, hz: one.hz.map((hz) => hz * by) }
    })
  }).flat()
}

/** What sings a call, and each note it sings */
export type Ready = { voice: Instrument | Throat; sung: Sung[] }
/** It's different each time if it mixes up its notes. */
export function ready(call: Callnote, chance: () => number = Math.random): Ready {
  const { voice, notes, varies } = call
  return {
    voice: 'base' in voice ? instrument(voice, middleOf(notes)) : voice,
    sung: laidOut(varies ? { callnote: 1, notes: mixed(call, chance) } : call),
  }
}

const RATE = 32_000
/** A call that's ready to play, and what makes it as loud as any other */
export type Take = {
  buffer: AudioBuffer
  /** What to turn it up by to be level close by, and from far off, where only low notes get through */
  near: number
  far: number
}

/** The most that any bit of it can be, so that none of them distorts on a small speaker */
const MOST = 0.7
/**
 * How loud it is at its loudest, to people's ears, which miss most of what's low. They're rough
 * filters that come within a decibel or two of the A-weighting that sound meters use.
 */
export function loudest(data: Float32Array, rate: number): { near: number; far: number } {
  const keep = (hz: number) => Math.exp((-2 * Math.PI * hz) / rate)
  const [a, b, c] = [keep(500), keep(100), 1 - keep(1100)] as const
  const window = Math.round(rate / 10)
  let [low, lower, dull, duller] = [0, 0, 0, 0]
  let [sum, sumFar, near, far] = [0, 0, 1e-5, 1e-5]
  for (let i = 0; i < data.length; i++) {
    const n = data[i] as number
    low += (n - low) * (1 - a)
    const thin = n - low
    lower += (thin - lower) * (1 - b)
    const heard = thin - lower
    dull += (heard - dull) * c
    duller += (dull - duller) * c
    sum += heard * heard
    sumFar += duller * duller
    if (i % window !== window - 1) continue
    near = Math.max(near, Math.sqrt(sum / window))
    far = Math.max(far, Math.sqrt(sumFar / window))
    sum = 0
    sumFar = 0
  }
  return { near, far }
}
function level(buffer: AudioBuffer): Take {
  const data = buffer.getChannelData(0)
  let peak = 1e-5
  for (const n of data) peak = Math.max(peak, Math.abs(n))
  const { near, far } = loudest(data, buffer.sampleRate)
  return { buffer, near: Math.min(0.1 / near, MOST / peak), far: Math.min(0.09 / far, 4 / peak) }
}

let white: AudioBuffer | undefined
/** Work a call out before it's played, which is far less work for a phone than doing it live. */
export async function take(call: Callnote): Promise<Take> {
  const { voice: how, sung } = ready(call)
  if ('mouths' in how) {
    const sums = voice(sung, how)
    for (;;) {
      const until = performance.now() + 4
      while (performance.now() < until) {
        const { done, value } = sums.next()
        if (!done) continue
        const buffer = new AudioBuffer({ length: value.length, sampleRate: THROAT_RATE })
        buffer.copyToChannel(value, 0)
        return level(buffer)
      }
      await new Promise((go) => setTimeout(go, 12))
    }
  }
  const audio = new OfflineAudioContext(1, Math.ceil((longOf(sung) + 0.3) * RATE), RATE)
  if (!white) {
    white = new AudioBuffer({ length: RATE * 2, sampleRate: RATE })
    const data = white.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  perform(audio, how, sung, white, audio.destination, 0.05)
  return level(await audio.startRendering())
}

/** How many takes there are of an animal that mixes up its notes */
const TAKES = 3
/** How many animals to keep. Each is a megabyte or so */
const KEPT = 6
type Kept = { takes: Take[]; making: boolean }

/** The calls that are ready to play. Ask for one early, because it's only made when it's asked for. */
export class Voices {
  private kept = new Map<string, Kept>()

  /** One that's ready, if there is one yet */
  get(animal: Caller): Take | undefined {
    const { id, call } = animal
    const mine = this.kept.get(id) ?? { takes: [], making: false }
    // Last asked for, last to go
    this.kept.delete(id)
    this.kept.set(id, mine)
    for (const old of this.kept.keys()) {
      if (this.kept.size <= KEPT) break
      this.kept.delete(old)
    }
    const { takes } = mine
    if (takes.length < (call?.varies ? TAKES : 1) && !mine.making) void this.make(animal, mine)
    return takes[Math.floor(Math.random() * takes.length)]
  }

  private async make({ id, call }: Caller, mine: Kept) {
    if (!call) return
    mine.making = true
    try {
      mine.takes.push(await take(call))
      mine.making = false
    } catch (error) {
      // A browser that can't do it goes without, and isn't asked again
      console.warn(`No sound for ${id}`, error)
    }
  }
}
