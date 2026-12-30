import type { RGB, Sink, V3 } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/heap/gate'
import { say } from '../../ride/moments'
import { STUFF, type State, type World } from '../../types'
import { flat } from '../cursor/state'
import { tideOf } from './light'
import type { Finale } from './state'

// Light and colours run back over the island, from the top of the mountain to the sea. Whoever lives there makes his noise as they reach him, and before them runs a crest, as
// before a wave on a beach.

/** Where somebody is to be heard, by the names of the spots, and with which noise (noise/kinds.ts). */
const VOICES: readonly (readonly [spot: string, kind: string])[] = [
  ['heap.foot', 'purr'], ['heap.pad', 'pigeon'], ['ring.bell', 'bell'], ['rally.gate', 'race-go'], ['trail.gate', 'sees'], ['flips.gate', 'toot'], ['exit.gate', 'toots'], ['coast.gate', 'squeakback'],
  ['plate.gate', 'party'], ['rally.view', 'toot'], ['trail.view', 'free'], ['plate.view', 'letterBoing'], ['flips.view', 'race-go'], ['exit.view', 'backs'], ['coast.view', 'shiphorn'],
]
export function wakes(me: Finale, s: State, w: World): void {
  const r = me.shut ? tideOf(s) : null
  if (r === null || r <= me.ran) return
  const { at } = s.ride
  for (const [name, kind] of VOICES) {
    const p = w.spots[name]?.at, far = p ? flat(p, TOP) : -1
    // He is high up and far away: what happens down there is heard as if it were nearer.
    if (p && far > me.ran && far <= r) say(s, kind, 2, [p[0] + (at[0] - p[0]) * 0.72, p[1] + (at[1] - p[1]) * 0.72, p[2] + (at[2] - p[2]) * 0.72], 1)
  }
  me.ran = r
}

const foam: RGB = [1, 0.97, 0.88], N = 150
/** The crest: as a ribbon on the ground, broad where it has just begun and thin at the sea. */
export function crest(sink: Sink, s: State, w: World): void {
  const r = tideOf(s)
  if (r === null || r < 6 || r > w.map.half * 1.25) return
  const half = w.map.half - 1, wide = 1 + 3.2 * Math.max(0, 1 - r / 330), t = s.tick / 60
  const p = (i: number, k: number): V3 => {
    const a = (i / N) * Math.PI * 2, q = r + 2 * Math.sin(a * 9 + t * 3) + 1.4 * Math.sin(a * 23 - t * 4) + k, x = TOP[0] + Math.cos(a) * q, z = TOP[2] + Math.sin(a) * q
    return [x, Math.max(0, w.solid.under(x, 200, z)?.y ?? 0) + 0.35, z]
  }
  let [a, b] = [p(0, -wide), p(0, wide)]
  for (let i = 1; i <= N; i++) {
    const [c, d] = [p(i, -wide), p(i, wide)], out = Math.max(Math.abs(d[0]), Math.abs(d[2])) > half
    if (!out && Math.abs(c[1] - a[1]) < 9) sink.quad(a, b, d, c, [0, 1, 0], foam, STUFF.glow)
    ;[a, b] = [c, d]
  }
}
