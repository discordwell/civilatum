import { add, cross, dice, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import { ALP } from '../../stuff'
import { barked, LONG, mossy, ROUND } from './bark'
import { LOG, LOGBED, LOGWAY } from './plan'

// The fallen trunk that one rides through. It has lain there for forty winters: its heart is gone, its bark hangs loose, there is a hole in its back where the sky looks in, and whatever wants light grows on it.

const COLS = 44, ROWS = 46
const { dx, dz, l } = LOGWAY, X: V3 = [dx, (LOGBED[1] - LOGBED[0]) / l, dz], SIDE: V3 = [dz, 0, -dx]
/** A point in its axes: metres along, and over the ground of its bed; to its side. */
const inAxes = (ahead: number, aside: number, up: number): V3 => add(add([LOG.from[0], LOGBED[0], LOG.from[1]], X, ahead), [SIDE[0] * aside, up, SIDE[2] * aside])
/** Where its two ends are torn: here longer, there shorter. */
const ends = (a: number, k: 0 | 1): number => (k ? l : 0) + (k ? 1 : -1) * (0.9 * Math.sin(a * 2 + k * 2) + 0.7 * Math.sin(a * 5 + 1 + k) + 0.9 * (dice(Math.round(a * 7) + k * 40) - 0.5))
/** Its hole: in its back, towards the sun; more than 0 is out. */
const hole = (ahead: number, a: number): number => { const d = Math.atan2(Math.sin(a - 1.42), Math.cos(a - 1.42)); return 1 - ((ahead - LOG.hole) / 3.1) ** 2 - (d / 0.62) ** 2 + 0.5 * (hash(Math.round(ahead * 1.3), Math.round(a * 5), 91) - 0.5) }

interface At { p: V3; a: number; ahead: number }
/** So many steps along each column of such an edge, and the rows of it from the bark in to the hollow. */
const FINE = 4, RIM = [0, 0.05, 0.16, 0.3, 0.46, 0.62, 0.78, 0.92, 1] as const
/** How far a splinter stands out of it, in metres: they go with the grain, long ones in groups and hairs between them. */
function splinter(round: number, deep: number, seed: number): number {
  const long = 0.5 + 0.5 * hills(round / 2.3, deep * 2.1, seed), thin = 0.5 + 0.5 * hills(round / 0.33, deep * 5, seed + 1)
  return 0.1 + 0.85 * long * long * thin + 0.55 * thin ** 4 + 0.2 * thin * hash(Math.round(round / 0.17), Math.round(deep * 9), seed + 2)
}
/**
 * An edge where the trunk is torn: between two points of its bark and the two of its hollow behind them. One sheet of bark drawn over that had been stretched like rubber, in stripes (2027-01-01). `mid`: where there is still wood;
 * `end`: at which of its two ends, -1 or 1, and 0 at the hole in its back, where only crumbs are left of it.
 */
function torn(s: Sink, bark: readonly [At, At], heart: readonly [V3, V3], round: readonly [number, number], mid: V3, end: -1 | 0 | 1): void {
  const between = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)], [p, q] = [bark[0].p, bark[1].p]
  const n0 = unit(cross(sub(q, p), sub(heart[1], p))), out = sub(p, mid), side = out[0] * n0[0] + out[1] * n0[1] + out[2] * n0[2] > 0 ? 1 : -1, go = end ? mul(X, end) : mul(n0, side), thick = Math.hypot(...sub(heart[0], p))
  const at = (f: number, r: number): { p: V3; c: RGB } => {
    const u = f / FINE, t = RIM[r]!, w = mix(round[0], round[1], u), ahead = mix(bark[0].ahead, bark[1].ahead, u), far = !r || r === RIM.length - 1 ? 0 : end ? splinter(w, t, 95 + end) : 0.22 * Math.sin(Math.PI * u) * splinter(w + ahead * 1.7, t, 97)
    // The grain goes on over the edge and down each splinter: a metre of wood is a metre of paint.
    return { p: add(between(between(p, q, u), between(heart[0], heart[1], u), t), go, far), c: rotten(w, ahead - (end || 1) * (thick * t + far)) }
  }
  s.room(FINE * (RIM.length - 1) * 6)
  for (let f = 0; f < FINE; f++) for (let r = 0; r + 1 < RIM.length; r++) {
    const [a, b, c, d] = [at(f, r), at(f + 1, r), at(f + 1, r + 1), at(f, r + 1)]
    for (const three of [[a, b, c], [a, c, d]] as const) {
      const n = mul(unit(cross(sub(three[1].p, three[0].p), sub(three[2].p, three[0].p))), side)
      for (const { p: [x, y, z], c: paint } of three) s.corner(x, y, z, n[0], n[1], n[2], paint, ALP.rot)
    }
  }
}

/** One of its two skins, and the edges where it ends. `a` counts from its right side up over its back. */
export function* log(s: Sink): Generator<void, void, void> {
  /** Each point is asked for by all its neighbours: in halves of a step, outside and inside. */
  const had: (At | undefined)[] = [], ways: (V3 | undefined)[] = [], key = (i: number, j: number, inside: boolean): number => ((i * 2 + 4) * (ROWS * 2 + 8) + j * 2 + 4) * 2 + +inside
  const at = (i: number, j: number, inside: boolean): At => had[key(i, j, inside)] ??= made(i, j, inside)
  const made = (i: number, j: number, inside: boolean): At => {
    const a = (i / COLS) * 2 * Math.PI, ahead = mix(ends(a, 0), ends(a, 1), j / ROWS)
    const r = inside ? LOG.in * (1 + 0.03 * Math.sin(a * 5 + ahead * 0.5) + 0.02 * Math.sin(ahead * 1.7 + a * 2)) : LOG.out * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(ahead * 0.35 + a) + 0.05 * hash(i % COLS, j, 92)) * (1 + 0.1 * rise(l * 0.75, l, l - ahead))
    return { p: inAxes(ahead, Math.cos(a) * r, LOG.up + Math.sin(a) * r), a, ahead }
  }
  const kept = (i: number, j: number): boolean => { const q = at(i + 0.5, j + 0.5, false); return j >= 0 && j < ROWS && hole(q.ahead, q.a) < 0 }
  const normal = (i: number, j: number, inside: boolean): V3 => ways[key(i, j, inside)] ??= way(i, j, inside)
  const way = (i: number, j: number, inside: boolean): V3 => {
    const k = unit(cross(sub(at(i, Math.min(ROWS, j + 1), inside).p, at(i, Math.max(0, j - 1), inside).p), sub(at(i + 1, j, inside).p, at(i - 1, j, inside).p)))
    const out = sub(at(i, j, inside).p, inAxes(at(i, j, inside).ahead, 0, LOG.up))
    return mul(k, (k[0] * out[0] + k[1] * out[1] + k[2] * out[2] > 0 ? 1 : -1) * (inside ? -1 : 1))
  }
  const corner = (i: number, j: number, inside: boolean, n = normal(i, j, inside)): void => {
    const { p, a, ahead } = at(i, j, inside), round = (i / COLS) * ROUND
    s.corner(p[0], p[1], p[2], n[0], n[1], n[2], inside ? rotten(round, ahead) : barked(round, clamp(ahead + 3, 0, LONG), mossy(p, n, 1.2 + 3 * (1 - Math.sin(a)), 1.25)), inside ? ALP.rot : ALP.spruce)
  }
  s.room(COLS * ROWS * 24)
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    if (!i && j % 4 === 3) yield
    if (!kept(i, j)) continue
    for (const inside of [false, true]) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] as const
      for (const [u, v] of q) corner(u, v, inside)
    }
    // Where it ends one sees how thick it still is.
    for (const [ni, nj, a, b] of [[i, j - 1, [i, j], [i + 1, j]], [i, j + 1, [i, j + 1], [i + 1, j + 1]], [i - 1, j, [i, j], [i, j + 1]], [i + 1, j, [i + 1, j], [i + 1, j + 1]]] as const) {
      if (!kept(ni, nj)) torn(s, [at(a[0], a[1], false), at(b[0], b[1], false)], [at(a[0], a[1], true).p, at(b[0], b[1], true).p], [a[0], b[0]].map((u) => (u / COLS) * ROUND) as [number, number], at(i + 0.5, j + 0.5, false).p, nj < 0 ? -1 : nj >= ROWS ? 1 : 0)
    }
  }
}
/** The paint of rotten wood: where round it and along it, and how much light gets there. */
const rotten = (round: number, ahead: number): RGB => {
  const day = Math.exp(-Math.max(0, ahead) / 6) + 1.1 * Math.exp(-Math.max(0, l - ahead) / 7.5) + 0.75 * Math.exp(-(((ahead - LOG.hole) / 3.6) ** 2))
  return [clamp(round / ROUND), clamp((ahead + 3) / LONG), clamp(0.1 + day)]
}
/** What he rolls on in there: the same, plainer, and closed under the hole. */
export function hollow(s: Sink): void {
  const cols = 20, rows = 10, on = (i: number, j: number, r: number): V3 => { const a = (i / cols) * 2 * Math.PI; return inAxes((j / rows) * l, Math.cos(a) * r, LOG.up + Math.sin(a) * r) }
  for (const [r, k] of [[LOG.in, -1], [LOG.out, 1]] as const) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = ((i + 0.5) / cols) * 2 * Math.PI, n: V3 = [SIDE[0] * Math.cos(a) * k, Math.sin(a) * k, SIDE[2] * Math.cos(a) * k]
    s.quad(on(i, j, r), on(i + 1, j, r), on(i + 1, j + 1, r), on(i, j + 1, r), n, [0.4, 0.3, 0.2], ALP.beam)
  }
  // Its two ends, as rings.
  for (const j of [0, rows]) for (let i = 0; i < cols; i++) s.quad(on(i, j, LOG.in), on(i + 1, j, LOG.in), on(i + 1, j, LOG.out), on(i, j, LOG.out), mul(X, j ? 1 : -1), [0.4, 0.3, 0.2], ALP.beam)
}
export const LOGAXIS = { along: X, side: SIDE, yaw: Math.atan2(-dz, dx) } as const
