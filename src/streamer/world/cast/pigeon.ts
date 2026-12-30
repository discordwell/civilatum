import { blink, breath, regard, type Live } from './craft/alive'
import { pigeonOf } from './figures/pigeon'
import { at, clamp, sized, type Frame, type Sink } from './paint'

export interface Pigeon {
  /** Radians of its walk: two steps in every 6.28. `flap`, `shut` and `scared` (how low it ducks) are 0 to 1. */
  step?: number; flap?: number; shut?: number; scared?: number
  look?: number; nod?: number; live?: Live; seed?: number; left?: number; up?: number
}
/** Felt (figures/pigeon.ts). It looks in jerks, as they all do, first with one eye and then with the other; when it walks its head stays where it is until the rest has caught up. */
export function pigeon(s: Sink, f: Frame, { step = 0, flap = 0, shut = 0, scared = 0, look = 0, nod = 0, live, seed, left = 0, up = 0 }: Pigeon = {}): { head: Frame } {
  const walks = step !== 0, t = step / Math.PI, u = t - Math.floor(t), low = 1 - 0.24 * scared, wide = 1 + 0.1 * scared
  const body = at(f, [0, 0.36 * low + 0.02 * Math.abs(Math.sin(step)), 0], 0, walks ? Math.sin(step) * 0.14 : 0), round = 1 + (live ? 0.012 * breath(live.now, live.seed) : 0)
  // Half a step it hangs back, and then it is there.
  const thrust = walks ? 0.075 * (u < 0.62 ? 0.5 - u / 0.62 : (u - 0.62) / 0.38 - 0.5) : 0
  const rest = at(body, [0.19 + thrust + 0.02 * scared, (0.385 - 0.15 * scared) * low, 0], look, 0, nod), sees = live?.him && !shut ? regard(live, rest, 1.1, 30) : null
  // Which way it holds its head: a new way every so often, from one picture to the next.
  const jerk = live && !walks ? Math.floor(live.now * 1.15 + live.seed * 0.37) : 0, odd = jerk ? Math.sin(jerk * 12.9898) : 0
  const turn = sees ? Math.round(sees.turn / 0.36) * 0.36 : 0
  const head = at(rest, [0, 0, 0], turn, 0.3 * odd * (1 - scared), 0.1 * Math.sin(jerk * 7.1))
  const wings = [1, -1].map((k) => at(body, [-0.05, 0.09, k * 0.215], 0, -k * (2.45 * flap + 0.06), 0.16)) as [Frame, Frame]
  const feet = [1, -1].map((k) => { const a = step + (k > 0 ? 0 : Math.PI); return at(f, [0.05 + (walks ? 0.12 * Math.cos(a) : 0) - 0.12 * flap, (walks ? Math.max(0, Math.sin(a)) * 0.08 : 0) + 0.05 * flap, k * 0.105], -k * 0.12, 0, -0.7 * flap) }) as [Frame, Frame]
  pigeonOf(s, { body: { ...body, x: sized(body, wide).x, y: sized(body, low * round).y, z: sized(body, wide * round).z }, head, wings, feet,
    mien: { shut: Math.max(shut, live ? blink(live.now * 1.4, live.seed) : 0), gaze: sees ? [clamp(sees.gaze[0], -1, 1), sees.gaze[1]] : [left, up], wide: scared, seed: seed ?? live?.seed } })
  return { head }
}
