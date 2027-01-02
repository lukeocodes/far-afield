import { problems } from '../src/problems.ts'
import type { Callnote } from '../src/types.ts'
import { take } from '../src/voice.ts'

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const call = find<HTMLTextAreaElement>('call')
const says = find('says')

let audio: AudioContext | undefined
let playing: AudioBufferSourceNode | undefined
/** Which press of a button is the latest, because a lion takes a while to make */
let latest = 0

function stop() {
  latest++
  playing?.stop()
  playing = undefined
  says.textContent = ''
}

function read(): Callnote | undefined {
  let value: unknown
  try {
    value = JSON.parse(call.value)
  } catch (error) {
    says.textContent = `It isn’t JSON yet. ${(error as Error).message}`
    return
  }
  const wrong = problems(value)
  if (!wrong.length) return value as Callnote
  says.textContent = wrong.join('\n')
  return
}

async function play() {
  stop()
  const mine = latest
  const callnote = read()
  if (!callnote) return
  audio ??= new AudioContext()
  void audio.resume()
  says.textContent = 'Making it…'
  try {
    const { buffer, near } = await take(callnote)
    if (mine !== latest) return
    playing = new AudioBufferSourceNode(audio, { buffer })
    playing.connect(new GainNode(audio, { gain: near })).connect(audio.destination)
    playing.start()
    says.textContent = `Playing ${buffer.duration.toFixed(1)} seconds`
    playing.onended = () => {
      if (mine === latest) says.textContent = ''
    }
  } catch (error) {
    if (mine === latest) says.textContent = `This browser couldn’t play it. ${error}`
  }
}

const examples = import.meta.glob<string>('./examples/*.json', {
  eager: true,
  query: '?raw',
  import: 'default',
})
for (const text of Object.values(examples)) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = (JSON.parse(text) as Callnote).name ?? ''
  button.onclick = () => {
    call.value = text
    void play()
  }
  find('animals').append(button)
  if (!call.value) call.value = text
}
find('play').onclick = play
find('stop').onclick = stop
