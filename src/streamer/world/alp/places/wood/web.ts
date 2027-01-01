import { add, cross, dice, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { DT } from '../../../ride/tuning'
import type { Site, State } from '../../../types'
import { creeps } from './bark'

// A spider's web between two dead twigs, as large as a house, and every thread of it full of dew. It is a net: whoever flies into it sinks in, swings, and all its drops fly off at once; then it lets him down into the moss. The threads and the drops are
// drawn by the painter of the wood (draw/alp/grove/web.ts), who asks \`webOf\` what is happening to them.

export const WEB = 'wood.web'
/** Its middle; the way somebody comes who is thrown into it by the larch; how large it is. */
export const AT: V3 = [-163, 84.6, -203], THROUGH: V3 = unit([-24, 0, -17]), WIDE = 5.6
export const ACROSS: V3 = unit(cross(THROUGH, [0, 1, 0]))
/** So deep below his head the wheel stands that is what he hangs in it by. */
const LOW = 2.1
export const hangsAt = (): V3 => add(AT, [0, -1, 0], LOW + 0.4)

export interface Swings {
  /** The tick at which somebody flew into it, 0 for nobody yet; how far it is pushed through there, and how fast; where on it he hangs, from its middle across and up. */
  hit: number; x: number; v: number; at: [across: number, up: number]
  /** The tick at which its drops flew off. */
  flung: number
}
export const webOf = (s: State): Swings | undefined => s.cast[WEB] as Swings | undefined
/** He has him: from here on it is the web's. */
export function catches(s: State): void {
  const me = webOf(s)
  if (!me) { s.held = null; return }
  const d = sub(add(s.ride.at, [0, 1, 0], LOW), AT)
  Object.assign(me, { hit: s.tick, x: 0, v: 15.5, at: [d[0] * ACROSS[0] + d[2] * ACROSS[2], d[1]] })
  s.held = WEB
  s.act = { kind: 'wires', tick: s.tick }
  say(s, 'web', 5, AT, 1)
}
/** Ticks he hangs there at least, and at most. */
const STAYS = 100, MOST = 200

export function web(site: Site): void {
  // Two dead young trees, bare, each a little crooked: it hangs between them.
  site.draw((s) => {
    for (const k of [-1, 1]) {
      const o = add(AT, ACROSS, k * 7), y = site.land(o[0], o[2]), high = 17 - k * 1.5, line: V3[] = Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [o[0] + ACROSS[0] * k * 1.1 * Math.sin(u * 3.1) + 0.3 * Math.sin(u * 9 + k), y - 0.6 + high * u, o[2] + ACROSS[2] * k * 1.1 * Math.sin(u * 3.1) + 0.3 * Math.cos(u * 7)] })
      creeps(s, line, (u) => 0.5 * (1 - 0.86 * u), 31 + k, 0.4, 9, 1)
      for (let i = 0; i < 9; i++) {
        const u = 0.22 + i * 0.08, p = line[Math.floor(u * 10)]!, a = i * 2.4 + k, l = mix(3.4, 1.1, u) * mix(0.7, 1.2, dice(i + k * 9)), q = (v: number): V3 => [p[0] + Math.cos(a) * l * v, p[1] + l * (0.35 * v - 0.4 * v * v), p[2] + Math.sin(a) * l * v]
        creeps(s, [q(0), q(0.35), q(0.7), q(1)], (v) => 0.13 * (1 - 0.8 * v), i, 0, 5, 1)
      }
    }
  }, { solid: true, floor: 'wood', seen: 240 })
  site.actor<Swings>({
    id: WEB, at: AT, wakes: 150, seen: 1,
    begin: () => ({ hit: 0, x: 0, v: 0, at: [0, 0], flung: 0 }),
    step(me, s) {
      const { ride } = s
      if (ride.kind !== 'wheel') return
      me.v += (-(s.held === WEB ? 24 : 60) * me.x - 1.7 * me.v) * DT
      me.x += me.v * DT
      if (s.held !== WEB) {
        // Whoever jumps into it by himself is caught just the same.
        const d = sub(add(ride.at, [0, 1, 0], LOW), AT), through = d[0] * THROUGH[0] + d[2] * THROUGH[2], a = d[0] * ACROSS[0] + d[2] * ACROSS[2]
        if (!s.held && !s.fall && !s.rail && ride.air > 6 && Math.abs(through) < 0.9 && Math.hypot(a, d[1]) < WIDE * 0.8 && s.tick - me.hit > 240) catches(s)
        return
      }
      const t = s.tick - me.hit
      // At the first turning point nothing holds the drops any more.
      if (t > 4 && me.v < 0 && me.flung < me.hit) { me.flung = s.tick; say(s, 'dew', 4, AT, 1) }
      me.at[0] *= 0.985
      me.at[1] = mix(me.at[1], -1.5, 0.012)
      const p = add(add(add(AT, THROUGH, me.x), ACROSS, me.at[0]), [0, 1, 0], me.at[1] - LOW)
      ride.at = p
      ride.up = unit([THROUGH[0] * me.x * 0.09, 1, THROUGH[2] * me.x * 0.09])
      ride.lean = 0.12 * Math.sin(t * 0.09) * Math.exp(-t / 90)
      ride.turn += 0.02 * me.v * DT
      ride.v = ride.vy = ride.side = 0
      ride.air = 0
      const key = !!s.input.jump || s.input.drive > 0
      if ((t > STAYS && key && me.v > 0) || t > MOST) {
        // It lets him down: forwards, softly.
        s.held = null
        s.act = null
        Object.assign(ride, { air: 1, vy: 3.2, v: 5.2, yaw: Math.atan2(-THROUGH[2], THROUGH[0]), soft: true, lean: 0, leanV: 0, help: 90, up: [0, 1, 0] as V3 })
        me.v = -7
        say(s, 'lets', 2, p, 0.6)
      }
    },
    draw() { /* The painter of the wood does. */ },
  })
}

/** A thread from a point of the web to another: across and up from its middle, in metres; how thick; and a number of its own. A drop: where it hangs, how large it is, and its number. */
export interface Threads { strands: Float32Array; drops: Float32Array }
export function threads(): Threads {
  const strands: number[] = [], drops: number[] = [], RAYS = 27, r = (n: number): number => dice(n * 1.37 + 5)
  type P = readonly [number, number]
  let nth = 0
  const string = (a: P, b: P, thick: number, dew: number): void => {
    strands.push(...a, ...b, thick, r(nth++), 0, 0)
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    // Dew stands at even steps on a thread, large, small, small, large.
    for (let d = 0.12 + 0.2 * r(nth); d < long; d += dew * (0.75 + 0.5 * r(nth++))) { const u = d / long; drops.push(mix(a[0], b[0], u), mix(a[1], b[1], u), mix(0.03, 0.085, r(nth + 7) ** 2.2), r(nth + 3)) }
  }
  const angle = (i: number): number => ((i + 0.34 * (r(i + 40) - 0.5)) / RAYS) * 2 * Math.PI
  // The frame, from twig to twig, and what it is held by.
  const frame: P[] = [[-6.6, 5.2], [-1.4, 6.4], [6.7, 6], [6.9, -0.6], [5.4, -5.4], [-0.6, -6.1], [-6.1, -5.1], [-6.9, 0.4]]
  for (const [i, a] of frame.entries()) { const b = frame[(i + 1) % frame.length]!, m: P = [(a[0] + b[0]) * 0.47, (a[1] + b[1]) * 0.47]; string(a, m, 1.5, 0.3); string(m, b, 1.5, 0.3) }
  for (const [a, b] of [[[-6.6, 5.2], [-7.6, 7.4]], [[6.7, 6], [7.4, 8]], [[5.4, -5.4], [6.9, -7.2]], [[-6.1, -5.1], [-7, -6.6]], [[6.9, -0.6], [7.7, -0.4]], [[-6.9, 0.4], [-7.7, 0.8]]] as const) string(a, b, 1.7, 0.4)
  const reach = (a: number): number => {
    let far = 9
    for (const [i, p] of frame.entries()) {
      const q = frame[(i + 1) % frame.length]!, m: P = [(p[0] + q[0]) * 0.47, (p[1] + q[1]) * 0.47]
      for (const [u, v] of [[p, m], [m, q]] as const) { const [c, d] = [Math.cos(a), Math.sin(a)], [ex, ey] = [v[0] - u[0], v[1] - u[1]], k = c * ey - d * ex; if (Math.abs(k) < 1e-6) continue; const t = (u[0] * ey - u[1] * ex) / k, w = (u[0] * d - u[1] * c) / k; if (t > 0 && w >= 0 && w <= 1) far = Math.min(far, t) }
    }
    return far
  }
  const hub: P = [0.1, 0.5], ends = Array.from({ length: RAYS }, (_, i) => reach(angle(i)))
  const on = (i: number, k: number): P => { const a = angle(i % RAYS), l = ends[i % RAYS]!; return [mix(hub[0], Math.cos(a) * l, k), mix(hub[1], Math.sin(a) * l, k)] }
  for (let i = 0; i < RAYS; i++) for (let j = 0; j < 6; j++) string(on(i, j / 6), on(i, (j + 1) / 6), 1.1, 0.42)
  // The thread that goes round and round, and sags a little from ray to ray.
  const TURNS = 23
  for (let t = 0; t < TURNS; t++) for (let i = 0; i < RAYS; i++) {
    const k = (n: number): number => 0.1 + 0.83 * ((t + n / RAYS) / TURNS) ** 0.92
    // Here and there one has torn.
    if (r(t * 31 + i * 7) > 0.975) continue
    const a = on(i, k(i)), b = on(i + 1, k(i + 1)), m: P = [(a[0] + b[0]) / 2 + (hub[0] - (a[0] + b[0]) / 2) * 0.035, (a[1] + b[1]) / 2 + (hub[1] - (a[1] + b[1]) / 2) * 0.035 - 0.02]
    string(a, m, 0.8, 0.27)
    string(m, b, 0.8, 0.27)
  }
  return { strands: Float32Array.from(strands), drops: Float32Array.from(drops) }
}
/** Numbers of each. */
export const STRAND = 8, DROP = 4
