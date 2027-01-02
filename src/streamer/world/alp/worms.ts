import { dice, smooth } from '../../deadwatch/ending/mesh'
import { MOST_WORMS } from '../draw/alp/lamps'
import { heightAt } from '../solid'
import type { State, V3, World } from '../types'
import { alongTheWay } from './lanterns'

// The glow-worms of the alp, all of them in one list: those that fly over the grass and come to whoever stands still (folk/flyers.ts), those that sit in it between two lanterns, and under the spruces along both edges of the round. Each is a small round light with a glow about it, of one of three sizes, no
// higher over the ground than two wheels; each swells and goes out again in its own time. The painter draws them (draw/motes.ts) and lets the one that is nearest to him shine on what is beside it (draw/alp/lamps.ts). There had been four kinds of them, one as hexagons, one as grains of a screen, one up among the stars, and none
// lit anything (two art directors, 2027-01-02).

export interface Worm { at: V3; /** How bright it is now, 0 to 1. */ glows: number; size: 0 | 1 | 2 }
/** From so far off to so near they come and go, in metres. */
const FAR = [40, 24] as const, NEAR = [3, 7] as const
/** Of five of them three are small and one is large. */
const sizeOf = (own: number): Worm['size'] => (own < 0.6 ? 0 : own < 0.85 ? 1 : 2)
/** It swells for a moment and goes out, every three to six seconds: nobody blinks with his neighbour. */
const beats = (tick: number, own: number): number => smooth(0.5 + 0.9 * Math.sin((tick / 60) * (1 + 1.1 * dice(own + 3)) + dice(own + 4) * 6.3)) ** 1.5

// ---- those that fly

const SQUARE = 16, AROUND = 2
/** What the herd of them keeps (folk/flyers.ts): how dark it is, where he is, and how far they have come to him because he stands still, 0 to 1. */
export interface Flies { tick: number; night: number; him: V3; come: number }
export const FLIERS = 'glowworms'
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
/** One here, one there, over the grass. Where each of them is, and a tenth of a second later. */
export function fliers(w: World, { tick, night, him, come }: Flies): (Worm & { id: number; next: V3 })[] {
  if (night < 0.02) return []
  const now = tick / 60, [i, j] = [Math.floor(him[0] / SQUARE), Math.floor(him[2] / SQUARE)], out: (Worm & { id: number; next: V3 })[] = []
  for (let b = j - AROUND; b <= j + AROUND; b++) for (let a = i - AROUND; a <= i + AROUND; a++) {
    const id = Math.abs(a * 131 + b * 47) + 5, glows = night * beats(tick, id)
    if (glows < 0.04) continue
    const x0 = (a + dice(id + 1)) * SQUARE, z0 = (b + dice(id + 2)) * SQUARE, g = w.solid.under(x0, him[1] + 40, z0), y0 = g?.y ?? 0
    if (g?.floor !== 'grass' || y0 < 4) continue
    // (It goes three metres to each side: not where the land falls away there, for turf grows to the very edge of the cliff.)
    if (![[3, 0], [-3, 0], [0, 3], [0, -3]].every(([x, z]) => heightAt(w.land, x0 + x!, z0 + z!) > y0 - 1.5)) continue
    // Those from close by get to him; from farther away they are still on their way.
    const comes = smooth(come * 1.5 - Math.hypot(x0 - him[0], z0 - him[2]) / 95), wide = 2.2 + 3.4 * dice(id + 5)
    const go = (at: number): V3 => {
      const t = at * 0.22 + dice(id) * 40, turn = id * 2.4 + at * (0.25 + 0.2 * dice(id + 4))
      return mix3([x0 + 3 * Math.sin(t * 1.3), y0 + 1.2 + 1.4 * dice(id + 3) + 0.6 * Math.sin(t * 3.1), z0 + 3 * Math.cos(t)], [him[0] + Math.cos(turn) * wide, him[1] + 0.8 + 3.2 * dice(id + 6) + 0.4 * Math.sin(t * 4), him[2] + Math.sin(turn) * wide], comes)
    }
    out.push({ id, at: go(now), next: go(now + 0.1), glows, size: sizeOf(dice(id + 9)) })
  }
  return out
}

// ---- and those that sit

interface Sits { at: V3; own: number; size: Worm['size']; much(s: State): number }
const sitting = new WeakMap<World, readonly Sits[]>()
function sitsOf(w: World): readonly Sits[] {
  let all = sitting.get(w)
  if (!all) sitting.set(w, (all = alongTheWay().flatMap(({ x, z, own, much }) => { const y = heightAt(w.land, x, z); return y === y ? [{ at: [x, y + 0.35 + 0.5 * dice(own + 6), z] as V3, own, size: sizeOf(dice(own + 9)), much }] : [] })))
  return all
}

/** Those one sees from there, the nearest first, and no more than the painter has room for. */
export function wormsOf(w: World, s: State, eye: V3): readonly Worm[] {
  if ((s.night ?? 0) < 0.3) return []
  const flies = s.cast[FLIERS] as Flies | undefined, near: [far: number, worm: Worm][] = []
  const add = (at: V3, glows: number, size: Worm['size']): void => { const far = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]), k = glows * smooth((FAR[0] - far) / (FAR[0] - FAR[1])) * smooth((far - NEAR[0]) / (NEAR[1] - NEAR[0])); if (k > 0.03) near.push([far, { at, glows: k, size }]) }
  for (const { at, glows, size } of flies ? fliers(w, flies) : []) add(at, glows, size)
  for (const { at, own, size, much } of sitsOf(w)) if (Math.abs(at[0] - eye[0]) < FAR[0] && Math.abs(at[2] - eye[2]) < FAR[0]) add(at, much(s) * beats(s.tick, own), size)
  return near.sort((a, b) => a[0] - b[0]).slice(0, MOST_WORMS).map(([, worm]) => worm)
}
/** The one that shines on what is near him: where, and how bright. Where two are as near as each other neither does, so the light never jumps from one to the other. */
export function shinesOn(all: readonly Worm[], him: V3): { at: V3; much: number } | null {
  let first = 0, second = 0, it: Worm | null = null
  for (const a of all) {
    const q = (a.at[0] - him[0]) ** 2 + (a.at[1] - him[1] - 1.5) ** 2 + (a.at[2] - him[2]) ** 2, k = (a.glows * (1 + a.size)) / (1 + q / 16)
    if (k > first) [second, first, it] = [first, k, a]
    else if (k > second) second = k
  }
  return it && first > 0.02 ? { at: it.at, much: it.glows * (0.6 + 0.4 * it.size) * smooth(((first - second) / first) * 2.5) } : null
}
