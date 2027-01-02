/** One animal's call, written in numbers. FORMAT.md explains it, and `problems` checks it. */
export type Callnote = {
  /** The version of the format */
  callnote: 1
  name?: string
  /** What makes the sound */
  voice: Voice
  notes: Note[]
  /** How often it all comes round, and the milliseconds between. Once, unless it says */
  times?: number
  rest?: number
  /** It mixes up its notes as it goes */
  varies?: true
}

export type Note = {
  /** The pitches it slides through, evenly spaced in time */
  hz: number[]
  /** How long it lasts, and the silence after it, in milliseconds */
  ms: number
  gap?: number
  /** How many times in a row */
  times?: number
  /** From 0 to 1, which it is unless it says */
  loud?: number
  /** How its loudness moves. Without one, it's a `swell` if it's longer than 350 ms, or else a `hold` */
  shape?: Shape
  /** How many times a second its loudness dips, and how far, from 0 to 1 */
  flutter?: { hz: number; depth: number }
  /** How many times a second its pitch wavers, and how far each way */
  vibrato?: { hz: number; semitones: number }
}
export const SHAPES = ['swell', 'hold', 'punch', 'fade', 'rise'] as const
export type Shape = (typeof SHAPES)[number]

export type Voice = Plain | Instrument | Throat

/** The one to start with. An instrument is worked out from it */
export type Plain = {
  /** The space between its harmonics in hertz, or 0 if it's only a noise */
  base: number
  /** From 0, a hiss, to 1, a clean whistle */
  pure: number
  /** From 0, smooth, to 1, a growl */
  rough: number
}

/** For tuning a voice by ear */
export type Instrument = {
  /** How loud each harmonic is, from the lowest up */
  tone: number[]
  /** How many times higher the pitch is than the lowest harmonic, if it isn't the same */
  above?: number
  /** Air you can hear around the note, and how narrow it is */
  breath: number
  around: number
  /** How rough it is, from 0 to 1, and how many times a second it shakes */
  rough?: { much: number; hz: number }
  /** Pushes it until it distorts, as lungs do */
  push?: number
  /** Seconds to start and to stop */
  start: number
  stop: number
}

/** A throat to send a call down, for a voice too rough for an instrument */
export type Throat = {
  /** From the vocal folds to the lips, in centimetres */
  long: number
  /** How much air leaks past the folds */
  breath: number
  /** How irregular the puffs get at full effort, from 0 to 1 */
  rough: number
  /** How much weaker every other puff is at full effort, which sounds an octave lower */
  double: number
  /** How much of the roughness there is, from the start of each note to its end */
  tear: number[]
  /** How hard it's pushed. Above about 0.5, the loudest parts start to distort */
  push: number
  /** How dull the voice is, from 0 to 1 */
  dull: number
  /** How far the mouth opens through each note, from 0 to 1. The last is for all the rest */
  mouths: number[][]
}

/** An animal that might make a sound */
export type Caller = {
  /** A name for it, which no other has */
  id: string
  call?: Callnote
}
