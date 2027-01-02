# Callnote

Makes animal calls from numbers, in the browser, with no recordings. A call note is the short call of a bird.

Someone writes down what a spectrogram of the call would show: its pitches, its timing, and how clear or rough it is. That's a **Callnote**, and it's plain JSON. This turns it into sound. It knows nothing about the game or its animals, and it uses nothing but Web Audio.

Here's a cuckoo:

```json
{
  "callnote": 1,
  "name": "Common cuckoo",
  "voice": { "base": 500, "pure": 0.97, "rough": 0.03 },
  "notes": [
    { "hz": [541, 590, 566], "ms": 170, "gap": 190, "loud": 0.9 },
    { "hz": [455, 463, 447], "ms": 300, "loud": 0.8 }
  ],
  "times": 7,
  "rest": 650
}
```

To hear it, and a few more that you can copy and change, open [the listening page](listen) from the root of the repo:

```sh
pnpm --filter @far-afield/callnote listen
```

And here's how to play one in your own code:

```ts
import { problems } from '@far-afield/callnote/problems'
import { take } from '@far-afield/callnote/voice'

const wrong = problems(cuckoo)
if (wrong.length) throw new Error(wrong.join('\n'))

const audio = new AudioContext()
const { buffer, near } = await take(cuckoo)
const source = new AudioBufferSourceNode(audio, { buffer })
source.connect(new GainNode(audio, { gain: near })).connect(audio.destination)
source.start()
```

`near` makes every call as loud as any other. `far` does the same for one that's far off, where only low notes get through.

[FORMAT.md](FORMAT.md) explains every part of a Callnote. [Our own animals](../world-data/tools/sounds/README.md) are in the world data, which gives the game a Callnote for each.
