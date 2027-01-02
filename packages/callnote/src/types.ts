/** A call described in numbers, as a spectrogram would show it */
export type Sound = {
  /** Each syllable's pitches, length, rest, repeats, loudness and flutter, such as `300-340:400+100x2*.5~25` */
  notes: string
  /** The space between its harmonics in hertz, or 0 if it's only a noise */
  base: number
  /** How often it all comes round, and the milliseconds between */
  times: number
  rest: number
  /** From 0, a hiss, to 1, a clean whistle */
  pure: number
  /** From 0, smooth, to 1, a growl */
  rough: number
  /** It mixes up its notes as it goes */
  varies?: true
  /** How many metres away it can be heard. It's only known for low ones, which carry */
  far?: number
}
/** One part of a call */
export type Syllable = {
  /** What it slides through: notes such as 'D4 F4', or hertz */
  pitch: string | number[]
  beats: number
  rest?: number
  loud?: number
  shape?: 'swell' | 'hold' | 'punch' | 'fade' | 'rise'
  flutter?: [rate: number, depth: number]
  vibrato?: [rate: number, semitones: number]
}
export type Score = {
  plays: Instrument
  tempo: number
  phrase: Syllable[]
  times?: number
  /** Beats of rest between phrases */
  gap?: number
}

export type Instrument = {
  /** How loud each harmonic is, from the note it's really on, up */
  tone: number[]
  /** How many times higher the pitch is than the note it's really on, if it isn't the same */
  above?: number
  /** Air you can hear around the note, and how narrow it is */
  breath: number
  around: number
  /** How rough it is, from 0 to 1, and how fast it shakes */
  rough?: [much: number, hertz: number]
  /** Pushes it until it distorts, as lungs do */
  push?: number
  /** Seconds to start and to stop */
  tongue: [start: number, stop: number]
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
  /** How much of the roughness there is, from the start of each syllable to its end */
  tear: number[]
  /** How hard it's pushed. Above about 0.5, the loudest parts start to distort */
  push: number
  /** How dull the voice is, from 0 to 1 */
  dull: number
  /** How far the mouth opens through each syllable, from 0 to 1. The last is for all the rest */
  mouths: number[][]
}
/** A call tuned by ear against recordings of real ones */
export type Tuned = { score: Score; throat?: Throat }

/** An animal that might make a sound */
export type Caller = {
  /** A name for it, which no other has */
  id: string
  sound?: Sound
  /** It wins over `sound` */
  tuned?: Tuned
}
