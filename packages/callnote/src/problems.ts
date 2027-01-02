import { SHAPES } from './types.ts'

/** What's wrong with a value, if anything is */
type Check = (value: unknown) => string | undefined
type Fields = Record<string, { check: Check; needed: boolean }>

const number =
  (least: number, most = Number.POSITIVE_INFINITY): Check =>
  (value) => {
    if (typeof value === 'number' && value >= least && value <= most && Number.isFinite(value))
      return
    return most === Number.POSITIVE_INFINITY
      ? `needs to be a number, ${least} or more`
      : `needs to be a number from ${least} to ${most}`
  }
const part = number(0, 1)
const count: Check = (value) =>
  Number.isInteger(value) && (value as number) > 0
    ? undefined
    : 'needs to be a whole number, 1 or more'
const list =
  (check: Check, least = 1): Check =>
  (value) => {
    if (!Array.isArray(value) || value.length < least)
      return `needs to be a list of ${least} or more`
    for (const [i, one] of value.entries()) {
      const wrong = check(one)
      if (wrong) return `number ${i + 1} ${wrong}`
    }
    return
  }
const needed = (check: Check) => ({ check, needed: true })
const maybe = (check: Check) => ({ check, needed: false })

const pairOf =
  (fields: Record<string, Check>): Check =>
  (value) => {
    const wrong = wrongIn(value, each(fields, needed), '')
    return wrong[0]?.trim()
  }
const each = (checks: Record<string, Check>, how: typeof needed): Fields =>
  Object.fromEntries(Object.entries(checks).map(([key, check]) => [key, how(check)]))

const NOTE: Fields = {
  hz: needed(list(number(10, 20_000))),
  ms: needed(number(1)),
  ...each(
    {
      gap: number(0),
      times: count,
      loud: part,
      shape: (value) =>
        SHAPES.some((shape) => shape === value)
          ? undefined
          : `needs to be one of ${SHAPES.join(', ')}`,
      flutter: pairOf({ hz: number(0.1), depth: part }),
      vibrato: pairOf({ hz: number(0.1), semitones: number(0) }),
    },
    maybe,
  ),
}
const PLAIN = each({ base: number(0), pure: part, rough: part }, needed)
const INSTRUMENT: Fields = {
  ...each(
    {
      tone: list(part),
      breath: part,
      around: number(0.01),
      start: number(0.001),
      stop: number(0.001),
    },
    needed,
  ),
  ...each(
    { above: number(1), rough: pairOf({ much: part, hz: number(0.1) }), push: number(0.01) },
    maybe,
  ),
}
const THROAT = each(
  {
    long: number(1),
    breath: number(0),
    rough: part,
    double: part,
    tear: list(part, 2),
    push: number(0.01),
    dull: part,
    mouths: list(list(part, 2)),
  },
  needed,
)

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function wrongIn(value: unknown, fields: Fields, where: string): string[] {
  if (!isObject(value)) return [`${where} needs to be an object`]
  const at = (key: string) => (where ? `${where}.${key}` : key)
  const wrong: string[] = []
  for (const [key, { check, needed }] of Object.entries(fields)) {
    if (value[key] === undefined) {
      if (needed) wrong.push(`${at(key)} is missing`)
      continue
    }
    const why = check(value[key])
    if (why) wrong.push(`${at(key)} ${why}`)
  }
  for (const key of Object.keys(value))
    if (!Object.hasOwn(fields, key)) wrong.push(`${at(key)} isn’t part of a Callnote`)
  return wrong
}

const voiceFields = (voice: unknown): Fields => {
  if (isObject(voice) && 'mouths' in voice) return THROAT
  return isObject(voice) && 'tone' in voice ? INSTRUMENT : PLAIN
}
const anything: Check = () => undefined
const CALLNOTE: Fields = {
  callnote: needed((value) => (value === 1 ? undefined : 'needs to be 1')),
  name: maybe((value) => (typeof value === 'string' ? undefined : 'needs to be text')),
  voice: needed(anything),
  notes: needed((value) =>
    Array.isArray(value) && value.length ? undefined : 'needs to be a list of 1 or more',
  ),
  times: maybe(count),
  rest: maybe(number(0)),
  varies: maybe((value) => (value === true ? undefined : 'needs to be true, or left out')),
}

/** Everything that stops a value from being a Callnote, in words. There's nothing in it if it's fine */
export function problems(value: unknown): string[] {
  if (!isObject(value)) return ['A Callnote needs to be an object']
  const { voice, notes } = value
  return [
    ...wrongIn(value, CALLNOTE, ''),
    ...(voice === undefined ? [] : wrongIn(voice, voiceFields(voice), 'voice')),
    ...(Array.isArray(notes) ? notes.flatMap((note, i) => wrongIn(note, NOTE, `notes[${i}]`)) : []),
  ]
}
