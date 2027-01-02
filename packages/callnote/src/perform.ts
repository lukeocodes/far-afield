import type { Callnote, Instrument, Note, Shape } from './types.ts'

/**
 * Plays notes on an instrument. It's Web Audio's own oscillators and noise, so there's nothing
 * recorded.
 */

/** A note that's ready to sing: when it starts and how long it lasts, in seconds */
export type Sung = Pick<Note, 'hz' | 'flutter' | 'vibrato'> & {
  at: number
  long: number
  loud: number
  shape: Shape
}
/** Each note as many times as it says */
export const spread = (notes: Note[]): Note[] =>
  notes.flatMap(({ times = 1, ...note }) => Array.from({ length: times }, () => note))

export function laidOut({ notes, times = 1, rest = 0 }: Omit<Callnote, 'voice'>): Sung[] {
  const all = spread(notes)
  let at = 0
  return Array.from({ length: times }, (_, round) => {
    if (round) at += rest / 1000
    return all.map(({ hz, ms, gap = 0, loud = 1, shape, flutter, vibrato }): Sung => {
      const sung: Sung = {
        hz,
        at,
        long: ms / 1000,
        loud,
        shape: shape ?? (ms > 350 ? 'swell' : 'hold'),
        ...(flutter && { flutter }),
        ...(vibrato && { vibrato }),
      }
      at += (ms + gap) / 1000
      return sung
    })
  }).flat()
}
export const longOf = (sung: Sung[]) => Math.max(...sung.map(({ at, long }) => at + long))

/** The pitch part of the way through, from 0 to 1, sliding smoothly from one to the next */
export function pitchAt(pitches: number[], part: number): number {
  const along = part * (pitches.length - 1)
  const i = Math.min(Math.floor(along), Math.max(0, pitches.length - 2))
  const t = along - i
  const from = pitches[i] as number
  const to = pitches[i + 1] ?? from
  return from * (to / from) ** (t * t * (3 - 2 * t))
}

const LOUDNESS: Record<Shape, (part: number) => number> = {
  swell: (p) => Math.sin(Math.PI * p ** 0.85) ** 0.8,
  hold: (p) => 1 - 0.25 * p,
  punch: (p) => Math.exp(-2.6 * p),
  fade: (p) => (1 - p) ** 0.9,
  rise: (p) => 0.4 + 0.6 * p ** 1.5,
}

/** No two goes are quite the same, as with anything alive. */
export function perform(
  audio: BaseAudioContext,
  how: Instrument,
  notes: Sung[],
  /** At least a second of white noise */
  noise: AudioBuffer,
  into: AudioNode,
  start: number,
  chance: () => number = Math.random,
) {
  const about = (much: number) => 1 + (chance() * 2 - 1) * much
  let mouth = into
  if (how.push) {
    const { push: hard } = how
    const push = audio.createWaveShaper()
    push.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * hard))
    push.connect(into)
    mouth = push
  }
  const wave = audio.createPeriodicWave(
    new Float32Array(how.tone.length + 1),
    Float32Array.from([0, ...how.tone]),
  )
  const whole = about(0.015)
  for (const { hz: pitches, at, long, loud, shape, flutter, vibrato } of notes) {
    const from = start + at * about(0.006)
    const steps = Math.max(8, Math.ceil(long * Math.max(250, 7 * (flutter?.hz ?? 0))))
    const tune = whole * about(0.008)
    const drift = chance() * 7
    const strength = loud * about(0.08)
    const tuned = new Float32Array(steps)
    const swells = new Float32Array(steps)
    const [starts, stops] = [how.start, how.stop].map((each) => Math.min(each, long * 0.4)) as [
      number,
      number,
    ]
    for (let i = 0; i < steps; i++) {
      const part = i / (steps - 1)
      const t = part * long
      const waver = vibrato ? vibrato.semitones * Math.sin(2 * Math.PI * vibrato.hz * t) : 0
      const unsteady = 0.08 * Math.sin(t * 23 + drift) + 0.06 * Math.sin(t * 41 + drift * 3)
      tuned[i] = pitchAt(pitches, part) * tune * 2 ** ((waver + unsteady) / 12)
      const beat = flutter
        ? 1 - flutter.depth * (0.5 + 0.5 * Math.cos(2 * Math.PI * flutter.hz * t + Math.PI))
        : 1
      const edge = Math.min(1, t / starts) * Math.min(1, (long - t) / stops)
      swells[i] = strength * LOUDNESS[shape](part) * beat * Math.sin((Math.PI / 2) * edge) ** 2
    }
    swells[steps - 1] = 0
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0, 0)
    gain.gain.setValueCurveAtTime(swells, from, long)
    gain.connect(mouth)
    const note = audio.createOscillator()
    const { above = 1 } = how
    note.setPeriodicWave(wave)
    note.frequency.setValueCurveAtTime(
      tuned.map((hz) => hz / above),
      from,
      long,
    )
    // Roughness is the loudness shaking, half steadily and half at random
    const shake = audio.createGain()
    shake.gain.value = 0.5
    note.connect(shake).connect(gain)
    const air = audio.createBufferSource()
    air.buffer = noise
    air.loop = true
    const near = audio.createBiquadFilter()
    near.type = 'bandpass'
    near.Q.value = how.around
    near.frequency.setValueCurveAtTime(tuned, from, long)
    const breath = audio.createGain()
    // A narrow band lets less through, so it needs more
    breath.gain.value =
      how.breath * Math.sqrt((audio.sampleRate / 2) * (how.around / pitchAt(pitches, 0.5)))
    air.connect(near).connect(breath).connect(gain)
    if (how.rough) {
      const { much, hz } = how.rough
      const steady = audio.createOscillator()
      steady.frequency.value = hz * about(0.1)
      const slow = audio.createBiquadFilter()
      slow.type = 'lowpass'
      slow.frequency.value = hz * 2
      const some = audio.createGain()
      some.gain.value = much * 0.25
      const more = audio.createGain()
      more.gain.value = much * 0.5 * Math.sqrt(audio.sampleRate / 4 / hz)
      steady.connect(some).connect(shake.gain)
      air.connect(slow).connect(more).connect(shake.gain)
      steady.start(from)
      steady.stop(from + long + 0.02)
    }
    note.start(from)
    note.stop(from + long + 0.02)
    air.start(from, chance() * 0.9)
    air.stop(from + long + 0.02)
  }
}
