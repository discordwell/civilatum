import { ball, turned, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { headAt } from '../../../cast/craft/alive'
import { grownMarmot } from '../../folk/marmot'
import { whistled } from '../../folk/settle'
import { clamp, mix, rise } from '../../../land/noise'
import { brought } from '../../../isle/lift'
import { smoke } from '../../../isle/pocket/smoke'
import { say } from '../../../ride/moments'
import { wrap } from '../../../ride/tuning'
import type { Body, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { CLODS } from '../garden/litter'
import { MOUND, RUNS } from './plan'
import { lumps, skin } from './skin'

// The marmots on the brow: one of them always stands and looks. When he comes into sight that one whistles, and they are gone, plop, plop, plop. Whoever then waits has one of them behind him. They are the young one
// who wants a lift (alp/folk/marmot.ts), grown up; since he has been brought home they let one come nearer.

/** Where each has its door, and how large it is; the first is the one who watches. */
export const HOMES: readonly (readonly [x: number, z: number, size: number])[] = [[117.5, -268.5, 1], [98.6, -262.5, 0.94], [111.8, -260.5, 1.04], [104.4, -256.5, 0.9], [97.4, -253, 0.98], [110.4, -251.8, 0.95], [91.4, -266.5, 0.86]]
const EARTH: RGB = [0.58, 0.45, 0.32], PALE: RGB = [0.76, 0.62, 0.46]
/** What they have dug out and thrown down the slope, trodden flat before the door, and the door: black. It lies on the slope as that lies, and its foot in the earth: made level it had stood out of the hill like a boat, and through the door one saw the grass. */
interface Heap { x: number; z: number; yaw: number; r: number; high: number; /** How wide the door is; 0: none. */ hole: number; seed: number }
const heap = (site: Site, { x, z, yaw, r, high, hole, seed }: Heap): void => {
  const [n, m] = [72, 30], points: V3[] = [], [c, d] = [Math.cos(yaw), Math.sin(yaw)]
  /** So high over the ground there: `a` and `far` from its middle. */
  const on = (a: number, far: number, up: (p: V3) => number): V3 => {
    const p: V3 = [Math.cos(a) * far, 0, Math.sin(a) * far], px = x + p[0] * c + p[2] * d, pz = z - p[0] * d + p[2] * c
    return [px, site.land(px, pz) + up(p), pz]
  }
  const at = (a: number, u: number): V3 => {
    const far = reach(r, seed, a), back = 1 + 0.55 * Math.max(0, -Math.cos(a))
    // It runs out over a wheel's width, thinner and thinner, until the grass has it: rough only where it is thick, or its hem is that of a torn rag (the lead, 2027-01-01).
    return on(a, mix(far, hole * (1 + 0.14 * Math.sin(a * 3 + seed)), u), (p) => {
      const rough = 0.34 * lumps([p[0] + seed * 9, 0, p[2]], 2.1, seed) + 0.27 * lumps([p[0], 0, p[2] + seed * 5], 0.8, seed + 3) + 0.2 * Math.max(0, lumps([p[0], 2, p[2]], 0.42, seed + 5))
      return high * back * (0.1 * rise(0, 0.3, u) + 0.9 * rise(0.1, 0.95, u)) * (hole ? 1 - 0.3 * rise(0.88, 1, u) : 1) - 0.14 * (1 - rise(0, 0.12, u)) + high * rough * rise(0.14, 0.5, u)
    })
  }
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) points.push(at((i / n) * Math.PI * 2, j / m))
  if (hole) for (const [k, y] of [[0.94, 0.55], [0.8, 0.3], [0.4, 0.22], [0.01, 0.21]] as const) for (let i = 0; i <= n; i++) points.push(on((i / n) * Math.PI * 2, hole * k, () => high * y))
  site.draw((s) => skin(s, points, n + 1, (p, _n, i, j) => {
    if (j > m) { const k = [0.3, 0.12, 0.05, 0.03][j - m - 1]!; return [EARTH[0] * k, EARTH[1] * k, EARTH[2] * k] }
    // Dark and damp at its foot, where it lies in the grass.
    const k = (0.84 + 0.3 * lumps(p, 1.3, seed + 7)) * mix(0.72, 1, rise(0.06, 0.4, j / m)), pale = rise(0.25, 0.9, j / m) * (0.5 + 0.5 * Math.cos((i / n) * Math.PI * 2))
    return [mix(EARTH[0], PALE[0], pale) * k, mix(EARTH[1], PALE[1], pale) * k, mix(EARTH[2], PALE[2], pale) * k]
  }, ALP.soil, { round: true, turn: true }), { seen: 260 })
  // What has rolled down lies at its hem, half in the grass, and a few of them have got farther.
  for (let i = 0, many = Math.round(r * 15); i < many; i++) {
    const a = ((i + 0.8 * site.dice()) / many) * Math.PI * 2, off = i % 4 ? 0.2 - 0.75 * site.dice() : 0.3 + 1.5 * site.dice() ** 2, [px, y, pz] = on(a, reach(r, seed, a) + off, () => 0)
    site.put(CLODS[i % 4]!, px, pz, { y: y - 0.06, abs: true, yaw: site.dice() * 6.28, size: (i % 4 ? 0.24 : 0.18) + 0.3 * site.dice() ** 2 })
  }
}
/** How far it reaches that way. More of it lies to one side; and nobody has made it round. */
const reach = (r: number, seed: number, a: number): number => r * (1.12 + 0.42 * Math.max(0, Math.cos(a)) + 0.17 * Math.sin(a * 2 + seed) + 0.075 * Math.sin(a * 5 - seed))
/** Round all of them the turf is worn through: there is earth under what has been thrown on it. */
export const dugAt = (x: number, z: number): boolean => Math.hypot(x - MOUND.x, z - MOUND.z) < 7.6 || HOMES.some(([a, b, size]) => Math.hypot(x - a, z - b) < 5.6 * size)

/** For how each of them holds himself, from picture to picture. */
const KIN = HOMES.map(() => ({}))
/** How far each is out of its hole, 0 to 1, and where it wants to be; how long until it moves; the tick of the last whistle; how long he has been waiting, and who looks at his back. */
export interface MarmotsMe { up: number[]; to: number[]; wait: number[]; sang: number; calm: number; behind: number; fled: number }
export function marmots(site: Site): void {
  HOMES.forEach(([x, z, size], i) => heap(site, { x, z, yaw: -1.5 + 0.5 * Math.sin(i * 2.3), r: 3.7 * size, high: 0.85, hole: 1.7 * size, seed: i + 1 }))
  heap(site, { x: MOUND.x, z: MOUND.z, yaw: 0, r: 5.6, high: 1.9, hole: 0, seed: 21 })
  const ground = HOMES.map(([x, z]) => site.land(x, z)), mid: V3 = [105, ground[3]!, -260], leaps = RUNS.near(MOUND.x, MOUND.z).s, passes = HOMES.map(([x, z]) => RUNS.near(x, z).s)
  /** How long a row of them takes to go: ticks from one to the next. */
  const PLOP = 6
  const flees = (me: MarmotsMe, s: State, order: (i: number) => number, each = PLOP): void => {
    const turns = HOMES.map((_, i) => i).sort((a, b) => order(a) - order(b))
    turns.forEach((i, k) => { if (me.to[i]) { me.to[i] = 0; me.wait[i] = 8 + k * each } })
    me.fled = s.tick
  }
  site.actor<MarmotsMe>({
    id: 'rocks.marmots', at: mid, wakes: 260, seen: 320,
    begin: () => ({ up: HOMES.map((_, i) => (i < 5 ? 1 : 0)), to: HOMES.map((_, i) => (i < 5 ? 1 : 0)), wait: HOMES.map(() => 0), sang: -9999, calm: 0, behind: -1, fled: -9999 }),
    step(me, s) {
      const p = s.fall?.him.at ?? s.ride.at, far = Math.hypot(p[0] - mid[0], p[2] - mid[2]), sledge = s.rail?.id === 'rocks.sledge' ? s.rail.along : -1
      const from = (i: number): number => Math.hypot(p[0] - HOMES[i]![0], p[2] - HOMES[i]![1])
      if (sledge > 0) {
        // They have seen a sledge before. They all stand, and look, until it is there.
        if (sledge < leaps - 14 && sledge > 20) me.to.forEach((t, i) => { if (!t) { me.to[i] = 1; me.wait[i] = 10 + ((i * 37) % 50) } })
        if (sledge > leaps - 44 && s.tick - me.sang > 400) { me.sang = s.tick; say(s, 'marmot-whistles', 3, [HOMES[0]![0], ground[0]! + 7, HOMES[0]![1]], 0.9, 'marmot') }
        HOMES.forEach((_, i) => { if (me.to[i] && sledge > passes[i]! - 11) { me.to[i] = 0; me.wait[i] = 1; me.fled = s.tick } })
        me.behind = -1
      } else if (s.tick - whistled(s) < 420) {
        // The young one is home, and whistles for the first time as one of them: all of them stand.
        me.to.forEach((to, i) => { if (!to) { me.to[i] = 1; me.wait[i] = 4 + i * 6 } })
        me.behind = -1
        me.calm = 0
      } else if (me.to.some(Boolean) && me.behind < 0) {
        // Near enough that he sees the row of them, and one can count how they go.
        if (Math.min(...HOMES.map((_, i) => (me.up[i]! > 0.5 ? from(i) : 99))) < (brought(s, 'marmot') ? 9 : 17)) {
          me.sang = s.tick
          say(s, 'marmot-whistles', 3, [HOMES[0]![0], ground[0]! + 7, HOMES[0]![1]], 0.9, 'marmot')
          flees(me, s, from)
        }
      } else if (me.behind < 0) {
        me.calm = Math.abs(s.ride.v) < 1.2 && far < 34 && !s.fall ? me.calm + 1 : 0
        if (me.calm > 240) {
          // Behind his back, as near as can be.
          let best = 99
          HOMES.forEach((_, i) => { const a = Math.abs(wrap(Math.atan2(p[2] - HOMES[i]![1], HOMES[i]![0] - p[0]) - s.ride.yaw)), d = from(i); if (d > 4.5 && d < 26 && a > 1.7 && d < best) [best, me.behind] = [d, i] })
          if (me.behind < 0) HOMES.forEach((_, i) => { const d = from(i); if (d > 6 && d < best) [best, me.behind] = [d, i] })
          if (me.behind >= 0) { me.to[me.behind] = 1; me.wait[me.behind] = 1; me.calm = 0 }
        } else if (far > 52 && s.tick - me.fled > 240) HOMES.forEach((_, i) => { if (i < 5) { me.to[i] = 1; me.wait[i] = 20 + i * 45 } })
      } else {
        // It has looked at him long enough, or he has moved.
        const i = me.behind, a = Math.abs(wrap(Math.atan2(p[2] - HOMES[i]![1], HOMES[i]![0] - p[0]) - s.ride.yaw))
        if (Math.abs(s.ride.v) > 2 || (me.up[i]! > 0.9 && a < 0.7 && ++me.calm > 26) || from(i) < 4) { me.to[i] = 0; me.wait[i] = 2; me.behind = -1; me.calm = 0 }
      }
      me.up = me.up.map((u, i) => {
        if (me.wait[i]! > 0) { me.wait[i]!--; if (!me.wait[i]) { const [x, z] = HOMES[i]!; if (!me.to[i]) say(s, 'plop', 1, [x, ground[i]! + 1, z], 0.5 + 0.1 * (i % 3), 'marmot') } return u }
        // Down like a stone; up as somebody comes up who is not sure.
        return me.to[i] ? Math.min(1, u + (u < 0.42 || i !== me.behind ? 0.028 : 0.012)) : Math.max(0, u - 0.075)
      })
    },
    draw(me, sink, s) {
      HOMES.forEach(([x, z, size], i) => {
        const u = me.up[i]!
        if (u > 0) {
          const out = me.to[i] ? rise(0, 1, u) + 0.03 * Math.sin(clamp(u) * Math.PI) : u * u, high = 8.2 * size, k = size
          const seen = Math.atan2(-(s.ride.at[2] - z), s.ride.at[0] - x), own = [-1.1, -2.2, -0.5, -1.7, -2.6, -0.9, 2.8][i]!, near = Math.hypot(s.ride.at[0] - x, s.ride.at[2] - z), yaw = own + clamp(wrap(seen - own), -1.2, 1.2) * (1 - rise(60, 110, near)) * 0.8
          const f = turned([x, ground[i]! + 0.35 - high * (1 - out), z], yaw)
          grownMarmot(sink, { ...f, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k] }, { tall: 1 - rise(28, 70, near), sang: i ? undefined : me.sang, now: s.tick / 60, seed: i, me: KIN[i]!, him: near < 40 ? headAt(s) : null })
        }
        // A little earth comes after whoever has gone.
        if (!me.to[i] && u < 0.5 && s.tick - me.fled < 160) {
          const t = clamp((0.5 - u) * 2) * 0.5 + 0.02, gone = clamp((s.tick - me.fled) / 160)
          for (let q = 0; q < 5; q++) { const a = q * 1.26 + i; smoke([x + Math.cos(a) * (1.2 + 2.2 * gone), ground[i]! + 0.9 + 1.4 * t - gone, z + Math.sin(a) * (1.2 + 2.2 * gone)], 0.5 + 1.1 * gone, PALE, 0.34 * (1 - gone), q + i) }
          if (gone < 0.4) for (let q = 0; q < 4; q++) { const a = q * 1.7 + i * 2, v = gone * 2.6; ball(sink, turned([x + Math.cos(a) * v * 1.4, ground[i]! + 0.8 + v * 2.6 - v * v * 3, z + Math.sin(a) * v * 1.4], a), [0.13, 0.1, 0.12], EARTH, ALP.soil, 6) }
        }
      })
    },
    body: (me): Body[] => HOMES.flatMap(([x, z, size], i): Body[] => (me.up[i]! > 0.6 ? [{ shape: 'post', f: turned([x, ground[i]! + 3.4 * size, z], 0), half: [1.5 * size, 3.4 * size, 1.5 * size], floor: 'cloth', gives: true }] : [])),
  })
}
