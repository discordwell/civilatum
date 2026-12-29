import type { Out } from '../../../ui/audio/synth'
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { pilot } from '../land/pilot'
import { MAPS } from '../maps'
import { eyeOf, step } from '../ride'
import { create } from '../ride/state'
import { run, type Told } from './scenes'

// The real thing, heard without a picture: the island rolled over by its autopilot, and each game played by its own bot.

const DT = 1 / 60
export const REAL = Object.keys(GAMES)
export function island(o: Out, sec: number, seed = 3): Told {
  const w = buildNow(MAPS.island)
  const s = create(w, { ride: 'wheel', seed })
  const auto = pilot()
  return run(o, w, s, 0.05, (i) => {
    if (i * DT > sec) return null
    step(w, s, auto(w, s))
    return { eye: eyeOf(w, s, 1.78) }
  })
}
export async function game(o: Out, id: string, sec: number, level = 0): Promise<Told> {
  const g = await GAMES[id]()
  const w = buildNow(g.maps?.(level) ?? g.map)
  const s = create(w, { ride: g.ride, seed: 1 })
  s.game = g.begin(s, w, level)
  return run(o, w, s, 0.05, (i) => {
    if (i * DT > sec) return null
    // Past the title, as somebody would who has seen it.
    if (i === 90) g.key?.(s.game, 'w', s, w)
    const keys = g.bot(s.game, s, w)
    const input = g.input?.(s.game, s, w, keys) ?? keys
    if (!g.holds?.(s.game, s)) step(w, s, input)
    g.step(s.game, s, w, input)
    return { style: s.style ?? g.style, eye: eyeOf(w, s, 1.78), ...w.map.places.find((p) => p.id === s.place)?.hear?.(s), ...g.hear?.(s.game, s, w) }
  })
}
