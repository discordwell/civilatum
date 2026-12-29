// What the things sound like, for ears: `?game=streamer&only=ui-stuff`. Every sound has a button, and what is typed below is
// said by the parrot, in the synth and in the voice of this device. For a script, `window.stuffLevels()` renders each and gives
// its peak and its loudness (dBFS), beside the desk's own till and donation.
import { useState } from 'react'
import type { Out } from '../../../ui/audio/synth'
import { buildGraph, gameOut } from '../audio/engine'
import { CUES } from '../audio/sounds'
import { weighed } from '../audio/weighed'
import { Root } from '../Root'
import { lastWords } from './bird'
import { birdSpeaks, rawk, syllables } from './birdVoice'
import { SOUNDS, sold } from './sounds'
import type { Play } from './sounds'

const ALL: Record<string, Play> = {
  sold,
  rawk: (o, t, k) => void rawk(o, t, k),
  'gamble again': (o, t, k) => void syllables(o, t, 'gamble again', k),
  ...(SOUNDS as Record<string, Play>),
}

async function levels(): Promise<Record<string, [peak: number, loud: number]>> {
  const out: Record<string, [number, number]> = {}
  const rate = 44_100
  const measure = async (name: string, play: (c: OfflineAudioContext) => void): Promise<void> => {
    const c = new OfflineAudioContext(1, rate * 5, rate)
    play(c)
    const x = (await c.startRendering()).getChannelData(0)
    const w = weighed(x, rate)
    // The loudest 400 ms, as ears take it.
    let best = 0
    const n = Math.round(rate * 0.4)
    for (let i = 0; i + n < w.length; i += n / 4) best = Math.max(best, w.subarray(i, i + n).reduce((a, v) => a + v * v, 0) / n)
    const db = (v: number): number => Math.round(200 * Math.log10(Math.max(1e-6, v))) / 10
    out[name] = [db(x.reduce((a, v) => Math.max(a, Math.abs(v)), 0)), db(Math.sqrt(best))]
  }
  for (const [name, play] of Object.entries(ALL)) await measure(name, (c) => play({ ctx: c, dest: buildGraph(c).games } as unknown as Out, 0.05, 1))
  for (const id of ['moneyIn', 'donation', 'sub'] as const) await measure(`desk: ${id}`, (c) => void CUES[id].play({ ctx: c, dest: buildGraph(c).buses.alert } as unknown as Out, 0.05, {}))
  return out
}
if (typeof window !== 'undefined') Object.assign(window, { stuffLevels: levels })

export default function StuffSounds() {
  const [text, setText] = useState('i will never gamble again')
  const play = (f: Play): void => {
    const o = gameOut()
    if (o) f(o, o.ctx.currentTime + 0.02, 1)
  }
  return (
    <Root>
      <div className="sm-screen" style={{ padding: 24, display: 'flex', flexWrap: 'wrap', gap: 10, alignContent: 'start' }}>
        {Object.entries(ALL).map(([name, f]) => (
          <button key={name} type="button" onClick={() => play(f)} style={{ font: 'inherit', padding: '10px 16px' }}>
            {name}
          </button>
        ))}
        <input value={text} onChange={(e) => setText(e.target.value)} style={{ font: 'inherit', padding: 10, width: 420 }} />
        <button type="button" onClick={() => birdSpeaks(lastWords(text), false)} style={{ font: 'inherit', padding: '10px 16px' }}>
          Parrot
        </button>
      </div>
    </Root>
  )
}
