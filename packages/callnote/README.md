# Callnote

Makes animal calls from numbers, in the browser, with no recordings. A call note is the short call of a bird.

Someone writes down what a spectrogram of the call would show: its pitches, its timing, and how clear or rough it is. This turns that into sound. It knows nothing about the game or its animals, and it uses nothing but Web Audio.

```ts
import { scoreOf, take } from '@far-afield/callnote/voice'

const cuckoo = scoreOf({
  id: 'cuckoo',
  sound: {
    // Slides through 541, 590 and 566 Hz in 170 ms, then waits 190 ms. Then the lower note
    notes: '541-590-566:170+190*.9 455-463-447:300+0*.8',
    base: 500, // The space between its harmonics in Hz, or 0 for a noise
    times: 7, // How often it all comes round
    rest: 650, // Milliseconds between
    pure: 0.97, // From 0, a hiss, to 1, a clean whistle
    rough: 0.03, // From 0, smooth, to 1, a growl
  },
})

if (cuckoo) {
  const audio = new AudioContext()
  const { buffer, near } = await take(cuckoo)
  const source = new AudioBufferSourceNode(audio, { buffer })
  source.connect(new GainNode(audio, { gain: near })).connect(audio.destination)
  source.start()
}
```

[`types.ts`](src/types.ts) explains every part. There are two ways to describe a call today, and [our own animals](../world-data/tools/sounds/README.md) use both:

- **Sound** is the one above, in hertz and milliseconds.
- **Tuned** is a score in notes and beats, with an instrument or a throat of its own, for a call that someone has tuned by ear.
