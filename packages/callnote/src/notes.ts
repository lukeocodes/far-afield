const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
/** For anyone who'd rather think in notes: 'A4' is 440 Hz. 'Bb4' and 'F#4' work too */
export function hertz(note: string): number {
  const [, letter = '', bend = '', octave] = /^([A-G])([#b]?)(\d)$/.exec(note) ?? []
  if (!letter) throw new Error(`${note} isn’t a note`)
  const sharp = bend === '#' ? 1 : bend === 'b' ? -1 : 0
  return 440 * 2 ** (((STEPS[letter] as number) + sharp - 9) / 12 + Number(octave) - 4)
}
