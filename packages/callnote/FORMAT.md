# The Callnote format, version 1

A Callnote is one animal's call as a JSON object. [`problems`](src/problems.ts) lists what's wrong with one, and finds nothing if it's fine. It doesn't allow fields that aren't here, so that it catches spelling mistakes.

| Field      | Needed | What it is                                                                                                        |
| ---------- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| `callnote` | Yes    | The version of the format: `1`                                                                                    |
| `name`     |        | Whose call it is                                                                                                  |
| `voice`    | Yes    | What makes the sound                                                                                              |
| `notes`    | Yes    | One or more notes, in order                                                                                       |
| `times`    |        | How often all the notes come round. `1` if it's left out                                                          |
| `rest`     |        | Milliseconds of silence between each time round. `0` if it's left out                                             |
| `varies`   |        | `true` if it mixes up its notes as it goes, as a thrush does. Each time round, they're in another order and pitch |

## Notes

| Field     | Needed | What it is                                                                                                                         |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `hz`      | Yes    | The pitches it slides through, evenly spaced in time, from 10 to 20,000 Hz. It's the loudest pitch, where a spectrogram is darkest |
| `ms`      | Yes    | How long it lasts, in milliseconds                                                                                                 |
| `gap`     |        | Milliseconds of silence after it. `0` if it's left out                                                                             |
| `times`   |        | How many times in a row, each with its gap. `1` if it's left out                                                                   |
| `loud`    |        | From 0 to 1. `1` if it's left out                                                                                                  |
| `shape`   |        | How its loudness moves: `swell`, `hold`, `punch`, `fade` or `rise`. If it's left out, a note over 350 ms swells and others hold    |
| `flutter` |        | Its loudness dips, as in a purr or a trill: `hz` times a second, by `depth` from 0 to 1                                            |
| `vibrato` |        | Its pitch wavers: `hz` times a second, by `semitones` each way                                                                     |

## Voices

There are three kinds. Start with a plain one, which is enough for nearly every animal.

### Plain

| Field   | What it is                                                                                                                                                      |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`  | The space between its harmonics in hertz. For a clean whistle it's about the same as its pitch. It's lower for a harsh voice, and `0` for a noise with no pitch |
| `pure`  | From 0, a hiss, to 1, a clean whistle                                                                                                                           |
| `rough` | From 0, smooth, to 1, a growl                                                                                                                                   |

### Instrument

This is for tuning a voice by ear. It's the kind with a `tone`.

| Field           | Needed | What it is                                                                         |
| --------------- | ------ | ---------------------------------------------------------------------------------- |
| `tone`          | Yes    | How loud each harmonic is, from the lowest up, from 0 to 1                         |
| `breath`        | Yes    | How much air you can hear around the note, from 0 to 1                             |
| `around`        | Yes    | How narrow that air is. Higher is closer to the note                               |
| `start`, `stop` | Yes    | Seconds each note takes to start and to stop                                       |
| `above`         |        | How many times higher the notes are than the lowest harmonic. `1` if it's left out |
| `rough`         |        | It shakes: `hz` times a second, by `much` from 0 to 1                              |
| `push`          |        | How hard it's pushed until it distorts                                             |

```json
{
  "callnote": 1,
  "name": "Something like an owl",
  "voice": { "tone": [1, 0.1, 0.04], "breath": 0.07, "around": 4, "start": 0.06, "stop": 0.12 },
  "notes": [
    { "hz": [700, 760, 720], "ms": 700, "gap": 900 },
    { "hz": [700, 760, 690], "ms": 1400, "flutter": { "hz": 9, "depth": 0.5 } }
  ]
}
```

### Throat

This is a tube shaped like an animal's throat, for a voice too rough for an instrument, such as a roar. It's the kind with `mouths`, and it needs every field.

| Field    | What it is                                                                                                                 |
| -------- | -------------------------------------------------------------------------------------------------------------------------- |
| `long`   | From the vocal folds to the lips, in centimetres                                                                           |
| `breath` | How much air leaks past the folds                                                                                          |
| `rough`  | How uneven the puffs of air get when it's loud, from 0 to 1                                                                |
| `double` | How much weaker every other puff is when it's loud, from 0 to 1, which sounds an octave lower                              |
| `tear`   | How much of that roughness there is from the start of each note to its end: 2 or more numbers from 0 to 1                  |
| `push`   | How hard it's pushed. Above about 0.5, the loudest parts start to distort                                                  |
| `dull`   | How dull the voice is, from 0 to 1                                                                                         |
| `mouths` | How far the mouth opens through each note: a list for each, of 2 or more numbers from 0 to 1. The last is for all the rest |

## Versions

The number goes up if an older player would play a newer Callnote wrong.
