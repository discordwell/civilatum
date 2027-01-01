import { ball, dice, turned, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { headAt } from '../../../cast/craft/alive'
import { GROWN, grownMarmot } from '../../folk/marmot'
import { whistled } from '../../folk/settle'
import { clamp, mix, rise } from '../../../land/noise'
import { brought } from '../../../isle/lift'
import { smoke } from '../../../isle/pocket/smoke'
import { say } from '../../../ride/moments'
import { wrap } from '../../../ride/tuning'
import type { Body, Prop, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { crumb, crumbly } from '../alp/forms'
import { MOUND, RUNS } from './plan'
import { lumps, skin } from './skin'

// The marmots on the brow: one of them always stands and looks. When he comes into sight that one whistles, and they are gone, plop, plop, plop. Whoever then waits has one of them behind him. They are the young one
// who wants a lift (alp/folk/marmot.ts), grown up; since he has been brought home they let one come nearer.

/** Where each has its door, and how large it is; the first is the one who watches. */
export const HOMES: readonly (readonly [x: number, z: number, size: number])[] = [[117.5, -268.5, 1.06], [98.6, -262.5, 0.94], [111.8, -260.5, 1], [104.4, -256.5, 1.12], [97.4, -253, 0.9], [110.4, -251.8, 0.95], [91.4, -266.5, 0.86]]
/**
 * What each of them is at as long as nobody comes: no two the same, none as large, none turned alike. `yaw`: which way it looks; `aside`: it stands beside its door, so many metres; `out` and `tall`: how much of it is out of its door and how
 * straight it stands, and the same once it has seen him, for each does that in its own way too: four of them, pulled up straight and with one stare, had been the same row of pins again (a stranger, 2027-01-01). `looks`: then at him.
 * The last two only come up behind somebody's back.
 */
interface Kin { does: 'watches' | 'peeps' | 'digs' | 'sits' | 'chews' | 'waits'; yaw: number; aside?: readonly [x: number, z: number]; out: readonly [before: number, then: number]; tall: readonly [before: number, then: number]; looks: boolean }
export const KIN: readonly Kin[] = [
  { does: 'watches', yaw: -2.45, out: [1, 1], aside: [-1.3, 2.7], tall: [0.8, 1], looks: true },
  // Of this one there are a nose and two paws, and then only its eyes.
  { does: 'peeps', yaw: -2.85, out: [0.41, 0.29], tall: [0.5, 0.5], looks: true },
  // Its back to whoever comes up the path, and its head in the door, which is never wide enough.
  { does: 'digs', yaw: 0.2, out: [1, 1], aside: [-3, 0.6], tall: [0.4, 0.9], looks: true },
  // She has somebody to look after and stays as she is; the small one wants to see him.
  { does: 'sits', yaw: -1.5, out: [1, 1], aside: [-2.3, 2.1], tall: [0.1, 0.3], looks: false },
  { does: 'chews', yaw: 2.5, out: [0.62, 0.84], tall: [0, 0.6], looks: true },
  { does: 'waits', yaw: -0.9, out: [1, 1], tall: [1, 1], looks: true }, { does: 'waits', yaw: 2.8, out: [1, 1], tall: [1, 1], looks: true },
]
/** The small one sits on the feet of the one who sits: so far before her, turned so, and so large beside her. */
const SMALL = { ahead: 1.5, up: 0.5, yaw: 0.5, size: 0.44 } as const
/**
 * They have seen him when he is so near to the first of them and turns towards the middle of them, in radians: then one sees it too, for a second and a half. By how near he is alone they had sat up behind the bend, and when they came into the picture all of it was over. So near they
 * see him in any case; calm again when he is so far from all. The nearest sits up, the next a third of a second later, and the last one, who has noticed nothing, looks round and is gone.
 */
const SEES = 42, TURNED = 1.05, CLOSE = 24, FORGETS = 46, NEXT = 18
/** Ticks: for how long there is dust over a door after somebody has gone in; for how long it digs and for how long it listens; seconds from one clod to the next, and for how long one flies. */
/** If he only stands there they get used to him, one after the other: ticks until the first of them goes back to what it was at, from one to the next, and until the one who digs has come out again. */
const USED = { to: 260, each: 70, digs: 620 } as const
/** How much of its mind is on him, 0 to 1. */
const minds = (me: MarmotsMe, s: State, i: number): number => { const t = s.tick - me.saw[i]!; return !me.saw[i] || t < 0 ? 0 : rise(0, 14, t) * (1 - 0.85 * rise(0, 90, t - USED.to - i * USED.each)) }
const DUST = 160, DIGS = { all: 290, listens: 70 } as const, CLOD = { each: 0.085, flies: 0.95 } as const
const EARTH: RGB = [0.58, 0.45, 0.32], PALE: RGB = [0.76, 0.62, 0.46]
/** What they have dug out and thrown down the slope, trodden flat before the door, and the door: black. It lies on the slope as that lies, and its foot in the earth: made level it had stood out of the hill like a boat, and through the door one saw the grass. */
interface Heap { x: number; z: number; yaw: number; r: number; high: number; /** How wide the door is; 0: none. */ hole: number; seed: number }
/** So high over the ground it is at `p` from its middle (x downhill), `u` of the way from its hem to its door. It runs out over a wheel's width, thinner and thinner, until the grass has it: rough only where it is thick, or its hem is that of
 * a torn rag (the lead, 2027-01-01). */
const thickAt = ({ high, hole, seed }: Heap, p: V3, a: number, u: number): number => {
  const back = 1 + 0.55 * Math.max(0, -Math.cos(a)), rough = 0.34 * lumps([p[0] + seed * 9, 0, p[2]], 2.1, seed) + 0.27 * lumps([p[0], 0, p[2] + seed * 5], 0.8, seed + 3) + 0.2 * Math.max(0, lumps([p[0], 2, p[2]], 0.42, seed + 5))
  return high * back * (0.1 * rise(0, 0.3, u) + 0.9 * rise(0.1, 0.95, u)) * (hole ? 1 - 0.3 * rise(0.88, 1, u) : 1) - 0.14 * (1 - rise(0, 0.12, u)) + high * rough * rise(0.14, 0.5, u)
}
/** How wide its door is on that side. */
const doorAt = ({ hole, seed }: Heap, a: number): number => hole * (1 + 0.14 * Math.sin(a * 3 + seed))
/** How high one stands on it, over the ground there; 0 beside it. */
const standsOn = (it: Heap, x: number, z: number): number => {
  const [dx, dz] = [x - it.x, z - it.z], [c, d] = [Math.cos(it.yaw), Math.sin(it.yaw)], p: V3 = [dx * c - dz * d, 0, dx * d + dz * c], a = Math.atan2(p[2], p[0]), far = Math.hypot(dx, dz), [out, door] = [reach(it.r, it.seed, a), doorAt(it, a)]
  return far > out ? 0 : Math.max(0, thickAt(it, p, a, Math.min(1, (out - far) / (out - door))))
}
/** A handful of what has rolled down, of the earth of the heap. (The clods of the garden had lain here: their earth is red, and from two wheels away they were berries.) */
const CRUMBS = [0, 1, 2, 3].map((n): Prop => {
  const draw = (many: number) => (s: Sink): void => {
    for (let i = 0; i < many; i++) {
      // The largest first: they are all one sees from afar.
      const own = n * 40 + i, k = i < 2 ? 0.1 + 0.09 * dice(own) : crumbly(own), a = i * 2.4 + n, q = i ? 0.25 + 0.85 * dice(own + 2) : 0
      crumb(s, turned([Math.cos(a) * q, k * 0.45, Math.sin(a) * q], a * 3, dice(own + 4) * 3), [k * (1 + 0.3 * dice(own + 5)), k * (0.75 + 0.25 * dice(own + 6)), k], own, [EARTH, PALE])
    }
  }
  return { id: `rocks.clods ${n}`, draw: draw(13), far: draw(4), plain: 16, seen: 70 }
})
const heap = (site: Site, it: Heap): void => {
  const { x, z, yaw, r, high, hole, seed } = it, [n, m] = [72, 30], points: V3[] = [], [c, d] = [Math.cos(yaw), Math.sin(yaw)]
  /** So high over the ground there: `a` and `far` from its middle. */
  const on = (a: number, far: number, up: (p: V3) => number): V3 => {
    const p: V3 = [Math.cos(a) * far, 0, Math.sin(a) * far], px = x + p[0] * c + p[2] * d, pz = z - p[0] * d + p[2] * c
    return [px, site.land(px, pz) + up(p), pz]
  }
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, u = j / m; points.push(on(a, mix(reach(r, seed, a), doorAt(it, a), u), (p) => thickAt(it, p, a, u))) }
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
    site.put(CRUMBS[i % 4]!, px, pz, { y: y - 0.02, abs: true, yaw: site.dice() * 6.28, size: 0.7 + 0.5 * site.dice() })
  }
}
/** A grown one as it stands, and a hand's breadth, in metres: so deep down all of it is gone. */
const TALL = 8.2
/** How far it reaches that way. More of it lies to one side; and nobody has made it round. */
const reach = (r: number, seed: number, a: number): number => r * (1.12 + 0.42 * Math.max(0, Math.cos(a)) + 0.17 * Math.sin(a * 2 + seed) + 0.075 * Math.sin(a * 5 - seed))
/** Round all of them the turf is worn through: there is earth under what has been thrown on it. */
export const dugAt = (x: number, z: number): boolean => Math.hypot(x - MOUND.x, z - MOUND.z) < 7.6 || HOMES.some(([a, b, size]) => Math.hypot(x - a, z - b) < 5.6 * size)

/** For how each of them holds himself, from picture to picture; the small one comes last. */
const SOFT = [...HOMES, 0].map(() => ({}))
/** How far each is out of its hole, 0 to 1, and where it wants to be; how long until it moves; the tick at which it has seen him, 0: it has not; the tick of the last whistle; how long he has been waiting, and who looks at his back; `alone`: that one, until it is down again. */
export interface MarmotsMe { up: number[]; to: number[]; wait: number[]; saw: number[]; sang: number; calm: number; behind: number; alone: number; fled: number }
/** Where it stands while it is out, and how far the way there is done: 1 out, below 0.5 it is in its door. */
const onWay = (u: number): number => rise(0.5, 1, u)
export function marmots(site: Site): void {
  const heaps = HOMES.map(([x, z, size], i): Heap => ({ x, z, yaw: -1.5 + 0.5 * Math.sin(i * 2.3), r: 3.7 * size, high: 0.85, hole: 1.7 * size, seed: i + 1 }))
  for (const it of heaps) heap(site, it)
  /** Where whoever is out stands, beside its door. */
  const stands = HOMES.map(([x, z], i): V3 => { const [a, b] = KIN[i]!.aside ?? [0, 0]; return [x + a, site.land(x + a, z + b) + (KIN[i]!.aside ? standsOn(heaps[i]!, x + a, z + b) - 0.08 : 0.35), z + b] })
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
    begin: () => ({ up: HOMES.map((_, i) => (i < 5 ? 1 : 0)), to: HOMES.map((_, i) => (i < 5 ? 1 : 0)), wait: HOMES.map(() => 0), saw: HOMES.map(() => 0), sang: -9999, calm: 0, behind: -1, alone: -1, fled: -9999 }),
    step(me, s) {
      const p = s.fall?.him.at ?? s.ride.at, far = Math.hypot(p[0] - mid[0], p[2] - mid[2]), sledge = s.rail?.id === 'rocks.sledge' ? s.rail.along : -1
      const from = (i: number): number => Math.hypot(p[0] - HOMES[i]![0], p[2] - HOMES[i]![1]), sees = (i: number, after = 0): void => { me.saw[i] ||= s.tick + after }, nearest = Math.min(...HOMES.map((_, i) => (me.up[i]! > 0.5 ? from(i) : 99)))
      if (sledge <= 0 && me.behind < 0 && nearest > FORGETS && s.tick - me.fled > DUST && s.tick - whistled(s) > 420) {
        // He has turned back before they whistled: whoever had gone already comes out again.
        if (nearest < 99 && me.saw.some(Boolean)) me.to.forEach((to, i) => { if (i < 5 && !to) { me.to[i] = 1; me.wait[i] = 90 } })
        me.saw.fill(0)
      }
      if (sledge > 0) {
        // They have seen a sledge before. They all stand, and look, until it is there.
        if (sledge < leaps - 14 && sledge > 20) me.to.forEach((t, i) => { sees(i, 10 + ((i * 37) % 50)); if (!t) { me.to[i] = 1; me.wait[i] = 10 + ((i * 37) % 50) } })
        if (sledge > leaps - 44 && s.tick - me.sang > 400) { me.sang = s.tick; say(s, 'marmot-whistles', 3, [HOMES[0]![0], ground[0]! + 7, HOMES[0]![1]], 0.9, 'marmot') }
        HOMES.forEach((_, i) => { if (me.to[i] && sledge > passes[i]! - 11) { me.to[i] = 0; me.wait[i] = 1; me.fled = s.tick } })
        me.behind = -1
      } else if (s.tick - whistled(s) < 420) {
        // The young one is home, and whistles for the first time as one of them: all of them stand.
        me.to.forEach((to, i) => { sees(i, 4 + i * 6); if (!to) { me.to[i] = 1; me.wait[i] = 4 + i * 6 } })
        me.behind = -1
        me.calm = 0
      } else if (me.to.some(Boolean) && me.behind < 0) {
        const off = Math.abs(wrap(Math.atan2(p[2] - mid[2], mid[0] - p[0]) - s.ride.yaw))
        if (!me.saw.some(Boolean) && (nearest < CLOSE || (nearest < SEES && off < TURNED))) {
          // One after the other, the nearest first; whoever digs comes last, and has had enough at once.
          const turns = HOMES.map((_, i) => i).filter((i) => me.to[i]).sort((a, b) => +(KIN[a]!.does === 'digs') - +(KIN[b]!.does === 'digs') || from(a) - from(b))
          turns.forEach((i, k) => { sees(i, 1 + k * NEXT); if (KIN[i]!.does === 'digs') { me.to[i] = 0; me.wait[i] = (k + 1) * NEXT + 8; me.fled = s.tick + me.wait[i]! } })
        }
        const digs = KIN.findIndex((k) => k.does === 'digs')
        if (!me.to[digs] && me.saw[digs] && s.tick - me.saw[digs]! > USED.digs && nearest > CLOSE - 5 && Math.abs(s.ride.v) < 1.2) { me.to[digs] = 1; me.wait[digs] = 1 }
        // Near enough that he sees all of them, and one can count how they go.
        if (nearest < (brought(s, 'marmot') ? 9 : 17)) {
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
          if (me.behind >= 0) { me.to[me.behind] = 1; me.wait[me.behind] = 1; me.calm = 0; me.saw[me.behind] = s.tick; me.alone = me.behind }
        } else if (far > 52 && s.tick - me.fled > 240) HOMES.forEach((_, i) => { if (i < 5) { me.to[i] = 1; me.wait[i] = 20 + i * 45 } })
      } else {
        // It has looked at him long enough, or he has moved.
        const i = me.behind, a = Math.abs(wrap(Math.atan2(p[2] - HOMES[i]![1], HOMES[i]![0] - p[0]) - s.ride.yaw))
        if (Math.abs(s.ride.v) > 2 || (me.up[i]! > 0.9 && a < 0.7 && ++me.calm > 26) || from(i) < 4) { me.to[i] = 0; me.wait[i] = 2; me.behind = -1; me.calm = 0 }
      }
      if (me.alone >= 0 && me.behind < 0 && !me.up[me.alone] && !me.to[me.alone]) me.alone = -1
      me.up = me.up.map((u, i) => {
        if (me.wait[i]! > 0) { me.wait[i]!--; if (!me.wait[i]) { const [x, z] = HOMES[i]!; if (!me.to[i]) say(s, 'plop', 1, [x, ground[i]! + 1, z], 0.5 + 0.1 * (i % 3), 'marmot') } return u }
        // Down like a stone; up as somebody comes up who is not sure.
        return me.to[i] ? Math.min(1, u + (u < 0.42 || i !== me.behind ? 0.028 : 0.012)) : Math.max(0, u - 0.075)
      })
    },
    draw(me, sink, s) {
      const now = s.tick / 60
      HOMES.forEach(([x, z, size], i) => {
        const u = me.up[i]!, kin = KIN[i]!, hole: V3 = [x, ground[i]! + 0.35, z]
        if (u > 0) {
          const goes = !me.to[i] && !me.wait[i], alone = me.alone === i, saw = alone ? 1 : minds(me, s, i), high = TALL * size
          // Out of its door first, and then beside it; back it is one leap, and down. Who comes up behind his back comes straight up, all of it: a lens looks there (eyes.ts).
          const beside = !!kin.aside && !alone, way = beside ? onWay(u) : 0, up = beside ? Math.min(1, u / 0.5) : u, risen = me.to[i] ? rise(0, 1, up) + 0.03 * Math.sin(clamp(up) * Math.PI) : up * up
          const much = alone ? 1 : mix(...kin.out, saw), out = risen * much, o: V3 = [mix(x, stands[i]![0], way), mix(hole[1], stands[i]![1], way) + 0.9 * Math.sin(way * Math.PI) - high * (1 - out), mix(z, stands[i]![2], way)]
          const near = Math.hypot(s.ride.at[0] - x, s.ride.at[2] - z), seen = wrap(Math.atan2(-(s.ride.at[2] - o[2]), s.ride.at[0] - o[0]) - kin.yaw)
          // It turns to him as far as it likes to, and its head does the rest; whoever digs looks over its shoulder.
          const turns = kin.does === 'watches' ? 0.8 * (1 - rise(60, 110, near)) : kin.does === 'digs' ? 0.25 * saw : kin.does === 'waits' ? 0.8 : 0.45 * saw, back = goes && beside ? rise(0, 0.4, 1 - way) : 0
          const yaw = kin.yaw + clamp(seen, -1.2, 1.2) * turns, home = wrap(Math.atan2(o[2] - z, x - o[0]) - yaw), f = turned(o, yaw + home * back)
          const listens = s.tick % DIGS.all < DIGS.listens, digs = kin.does === 'digs' && saw < 0.3 && u > 0.95 && !listens
          const big = (at: Frame, k: number): Frame => ({ ...at, x: [at.x[0] * k, at.x[1] * k, at.x[2] * k], y: [at.y[0] * k, at.y[1] * k, at.y[2] * k], z: [at.z[0] * k, at.z[1] * k, at.z[2] * k] }), head = near < 60 ? headAt(s) : null, holds = kin.does === 'peeps' && !alone ? ((1 - much) * TALL) / GROWN : undefined
          grownMarmot(sink, big(f, size), { tall: alone ? 1 : mix(...kin.tall, saw), sang: i ? undefined : me.sang, now, seed: i, me: SOFT[i]!, him: kin.does === 'watches' || (kin.looks && saw > 0.3) ? head : null, digs, holds, flees: goes && way > 0 && way < 1 })
          if (digs) clods(sink, f, now)
          // On her feet sits the small one. It comes out after her, and is in the door before she is. `sits`: 1 on her feet, 0 down there.
          const sits = kin.does !== 'sits' || !beside ? 0 : me.to[i] ? rise(0.6, 1, u) : Math.min(1 - rise(0, 13, s.tick - me.fled), rise(0.6, 1, u))
          if (sits > 0.02) {
            const at = (a: number, feet: number): number => mix(a, feet, sits), runs = sits < 1 && !me.to[i]
            grownMarmot(sink, big(turned([at(x, o[0] + f.x[0] * SMALL.ahead * size), at(hole[1], o[1] + SMALL.up) + Math.sin(sits * Math.PI) - 4 * (1 - rise(0, 0.45, sits)), at(z, o[2] + f.x[2] * SMALL.ahead * size)], yaw + SMALL.yaw + (runs ? Math.PI : 0)), size * SMALL.size), { tall: 0.2 + 0.8 * saw, now: now + 3, seed: 9, me: SOFT.at(-1)!, him: saw > 0.3 ? head : null, small: true, flees: runs })
          }
        }
        // A little earth comes after whoever has gone.
        if (!me.to[i] && u < 0.5 && me.saw[i] && s.tick - me.fled < DUST && s.tick >= me.fled) {
          const t = clamp((0.5 - u) * 2) * 0.5 + 0.02, gone = clamp((s.tick - me.fled) / DUST)
          for (let q = 0; q < 5; q++) { const a = q * 1.26 + i; smoke([x + Math.cos(a) * (1.2 + 2.2 * gone), ground[i]! + 0.9 + 1.4 * t - gone, z + Math.sin(a) * (1.2 + 2.2 * gone)], 0.5 + 1.1 * gone, PALE, 0.34 * (1 - gone), q + i) }
          if (gone < 0.4) for (let q = 0; q < 4; q++) { const a = q * 1.7 + i * 2, v = gone * 2.6; ball(sink, turned([x + Math.cos(a) * v * 1.4, ground[i]! + 0.8 + v * 2.6 - v * v * 3, z + Math.sin(a) * v * 1.4], a), [0.13, 0.1, 0.12], EARTH, ALP.soil, 6) }
        }
      })
    },
    body: (me): Body[] => HOMES.flatMap(([, , size], i): Body[] => { const [x, , z] = me.alone === i ? [HOMES[i]![0], 0, HOMES[i]![1]] : stands[i]!, high = 3.4 * size * (me.alone === i ? 1 : mix(...KIN[i]!.out, me.saw[i] ? 1 : 0)); return me.up[i]! > 0.6 ? [{ shape: 'post', f: turned([x, ground[i]! + high, z], 0), half: [1.5 * size, high, 1.5 * size], floor: 'cloth', gives: true }] : [] }),
  })
}
/** What flies out behind whoever digs: between its hind legs, in a low arc, and down the heap. */
function clods(sink: Sink, f: Frame, now: number): void {
  for (let n = Math.floor(now / CLOD.each), i = n; i > n - CLOD.flies / CLOD.each; i--) {
    const t = now - i * CLOD.each, q = (k: number): number => dice(i * 7 + k), v = 3.4 + 2.6 * q(1), side = (q(2) - 0.5) * 2.6, r = 0.1 + 0.16 * q(3) ** 2, back = 1.3 + v * t, y = 0.9 + (3.4 + 2.2 * q(4)) * t - 6.5 * t * t
    if (y < -0.5) continue
    crumb(sink, turned([f.o[0] - f.x[0] * back + f.z[0] * side * (0.2 + t), f.o[1] + y, f.o[2] - f.x[2] * back + f.z[2] * side * (0.2 + t)], i + t * 5, t * 6), [r * 1.2, r * 0.8, r], i % 40, [EARTH, PALE])
  }
}
