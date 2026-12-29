import type { Out } from '../../../ui/audio/synth'
import { buildNow } from '../land/build'
import { pilot } from '../land/pilot'
import { GAMES } from '../games'
import { MAPS } from '../maps'
import { eyeOf, step } from '../ride'
import type { Game } from '../types'
import { ears } from './ear'
import { create } from '../ride/state'
import { ride } from './scenes'

const got: Record<string, Game<any>> = {}
for (const id of Object.keys(GAMES)) got[id] = await GAMES[id]()
const island = buildNow(MAPS.island)
const count = (s: { moments: readonly { kind: string }[] }, n: Record<string, number>) => n
void count
export const takes = [
  { name: 'real island pilot', sec: 92, draw: (o: Out) => {
    const auto = pilot()
    const seen: Record<string, number> = {}
    let told = 0
    const t = ride(o, island, { seed: 3, ride: 'wheel' }, (i, s) => { for (const m of s.moments) if (m.tick > told) seen[m.kind] = (seen[m.kind] ?? 0) + 1; told = s.tick; return i < 90 * 60 ? auto(island, s) : null }, (s) => ({ eye: eyeOf(island, s, 1.7) }))
    return `most ${t.voices} voices ${JSON.stringify(seen)}`
  } },
  ...Object.keys(got).map((id) => ({ name: `real ${id}`, sec: 72, draw: (o: Out) => {
    const g = got[id]
    const w = buildNow(g.maps?.(0) ?? g.map)
    const s = create(w, { ride: g.ride, seed: 1 })
    s.game = g.begin(s, w, 0)
    const ear = ears()
    const seen: Record<string, number> = {}
    let told = 0
    for (let i = 0; i < 70 * 60; i++) {
      const keys = g.bot(s.game, s, w)
      const input = g.input?.(s.game, s, w, keys) ?? keys
      if (!g.holds?.(s.game, s)) step(w, s, input)
      g.step(s.game, s, w, input)
      for (const m of s.moments) if (m.tick > told) seen[m.kind] = (seen[m.kind] ?? 0) + 1
      told = s.tick
      ear.listen(s, w, o, { style: s.style ?? g.style, ...g.hear?.(s.game, s, w), clock: 0.05 + i / 60 })
    }
    return `most ${ear.voices().most} voices ${JSON.stringify(seen)}`
  } })),
]
