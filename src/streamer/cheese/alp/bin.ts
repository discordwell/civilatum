import { add, cross, mul, Sink, stamp, turned, type Frame, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { cord, lathe } from '../../world/alp/places/yard/form'
import { ALP } from '../../world/alp/stuff'
import { hills } from '../../world/land/noise'
import { newWheel } from '../../world/ride/state'
import { say } from '../../world/ride/moments'
import type { Actor, Site, State } from '../../world/types'

// The bin by the wall of the hut: old tin with a lid, for what is over from the kitchen. Whoever knocks it hears that it is empty. Whoever goes on at it falls in, and is in the version before, the island: that lies where deleted games lie. Only on
// the page is there one (places.ts), for only from there one gets to the other.

export const BIN = 'yard.bin'
/** Before the western corner, where the wood is stacked, out of everybody's way; how high and how wide it is: of thirty centimetres. */
const AT: V3 = [-57.5, 0, 59.5], HIGH = 5, WIDE = 2.05, FOOT = 1.72
const TIN: RGB = [0.5, 0.51, 0.5], DULL: RGB = [0.2, 0.2, 0.2]
/** Its lean (to which side, and how far), how far the lid stands open, and how fast both change; the tick of the last knock; and since when he is in it, 0 as long as he is not. */
export interface BinMe { way: number; lean: number; v: number; lid: number; lidV: number; knock: number; into: number; from: V3 }

const tone = (n: number) => (_u: number, _v: number, p: V3): RGB => mul(TIN, 0.86 + 0.12 * hills(p[0] * 0.7 + n, p[1] * 0.6 + p[2] * 0.7, n) + 0.06 * hills(p[0] * 2.9, p[1] * 2.5 + p[2] * 2.9, n + 1) - 0.3 * Math.max(0, 1 - p[1] / 0.9))
const made = { can: new Sink(), lid: new Sink() }
function can(): Sink {
  const s = made.can
  if (s.n) return s
  // Beaten over a wheel: a foot, two ribs, a rolled rim. Somebody has reversed a cart into it once.
  lathe(s, [0, 0, 0], [0, 1, 0], [[0, 0.02], [0, FOOT - 0.05], [0.07, FOOT + 0.06], [0.24, FOOT + 0.05], [0.34, FOOT], [1.5, FOOT + 0.09], [1.62, FOOT + 0.18], [1.76, FOOT + 0.1], [3.2, FOOT + 0.2], [3.32, FOOT + 0.3], [3.46, FOOT + 0.22], [HIGH - 0.16, WIDE - 0.05], [HIGH - 0.1, WIDE + 0.06], [HIGH, WIDE + 0.05], [HIGH + 0.02, WIDE - 0.04]], tone(3), ALP.tin, { segs: 40, dents: 0.11, n: 7 })
  lathe(s, [0, 0, 0], [0, 1, 0], [[HIGH + 0.02, WIDE - 0.04], [HIGH - 0.2, WIDE - 0.12], [2, FOOT + 0.02], [0.2, FOOT - 0.08], [0.16, 0.02]], DULL, ALP.tin, { segs: 30, inside: true })
  for (const q of [1, -1]) cord(s, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [q * (WIDE - 0.02 + 0.5 * Math.sin(a)), HIGH - 0.95 + 0.62 * Math.cos(a), 0.1 * Math.sin(a)] as V3 }), 0.1, mul(TIN, 0.85), ALP.tin, 7)
  return s
}
/** From its hinge, at the back: x to the front. */
function lid(): Sink {
  const s = made.lid, r = WIDE + 0.14
  if (s.n) return s
  lathe(s, [r, 0, 0], [0, 1, 0], [[-0.3, r - 0.02], [-0.02, r], [0.05, r - 0.02], [0.14, r - 0.22], [0.34, r * 0.62], [0.46, r * 0.3], [0.5, 0.02]], tone(11), ALP.tin, { segs: 36, dents: 0.05, n: 5 })
  lathe(s, [r, 0, 0], [0, 1, 0], [[-0.3, r - 0.02], [-0.06, r - 0.06], [0.3, r * 0.6], [0.44, 0.02]], DULL, ALP.tin, { segs: 26, inside: true })
  cord(s, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [r + Math.cos(a) * 0.55, 0.42 + 0.52 * Math.sin(a), 0] as V3 }), 0.1, mul(TIN, 0.9), ALP.tin, 7)
  return s
}

/** Leaning it turns over the edge of its foot, to the side to which it has been pushed. */
function stands(at: V3, me: BinMe): Frame {
  const [c, s] = [Math.cos(me.way), -Math.sin(me.way)], a = Math.abs(me.lean), k = Math.sign(me.lean) || 1, foot: V3 = add(at, [c * k, 0, s * k], FOOT)
  const y: V3 = [c * Math.sin(me.lean), Math.cos(a), s * Math.sin(me.lean)], along: V3 = [c * Math.cos(a), -Math.sin(me.lean), s * Math.cos(a)]
  return { o: add(foot, along, -FOOT * k), x: along, y, z: cross(along, y) }
}

/** Ticks within which a second knock is meant; how long he is on his way in; how long after the first one it only bounces; and how long it clatters until the other page comes. */
const MEANT = 60 * 7, FALLS = 34, BOUNCES = 80
export const CLATTERS = 120
export const binOf = (s: State): BinMe | undefined => s.cast[BIN] as BinMe | undefined
/** How dark it is for whoever is in it, 0 to 1. */
export const inBin = (s: State): number => { const me = binOf(s); return me?.into ? Math.min(1, Math.max(0, (s.tick - me.into - 12) / 22)) : 0 }
/** He is in it, and all of the clatter is over. */
export const through = (s: State): boolean => { const me = binOf(s); return !!me?.into && s.tick - me.into > CLATTERS }
/** Whoever comes back stands beside it, and it stands too. */
export function climbsOut(s: State): void {
  const me = binOf(s)
  if (!me) return
  const at: V3 = me.from
  Object.assign(me, { lean: 0, v: 0, lid: 0, lidV: 0, into: 0, knock: -MEANT })
  s.held = s.act = null
  s.ride = { ...newWheel({ at, yaw: -Math.PI / 2 }), whole: true, tab: true }
  s.safe = { at, yaw: -Math.PI / 2 }
}

export function bin(site: Site): void {
  const at: V3 = [AT[0], site.land(AT[0], AT[2]), AT[2]], turn = 2.5
  const actor: Actor<BinMe> = {
    id: BIN, at, wakes: 70, seen: 260, stops: true,
    begin: () => ({ way: 0, lean: 0, v: 0, lid: 0, lidV: 0, knock: -MEANT, into: 0, from: at }),
    step(me, s) {
      const clacks = (hard: number): void => say(s, 'lid', 2, add(at, [0, HIGH, 0]), hard)
      if (me.into) {
        const t = s.tick - me.into, r = s.ride
        s.held = BIN
        // Head first, and his cheese after him; then it goes round and round in there.
        if (t <= FALLS && r.kind === 'wheel') {
          const u = t / FALLS, to = add(at, [0, HIGH * (0.55 - 0.3 * u), 0])
          Object.assign(r, { v: 0, lean: 0, air: 1, turn: r.turn + 0.22, at: [me.from[0] + (to[0] - me.from[0]) * u, me.from[1] + (to[1] - me.from[1]) * u + 4.2 * 4 * u * (1 - u), me.from[2] + (to[2] - me.from[2]) * u] as V3 })
        }
        if ([FALLS, FALLS + 9, FALLS + 22, FALLS + 31, FALLS + 47, FALLS + 72].includes(t)) { clacks(1 - (t - FALLS) / 130); me.lidV -= 0.07 }
      }
      // It rocks on its foot, back and forth, as a thing does that is heavier below.
      const edge = me.lean > 0.002 ? -1 : me.lean < -0.002 ? 1 : 0
      me.v += (edge * 9.5 * Math.cos(me.lean)) / 3600
      const was = me.lean
      me.lean += me.v
      if (was && was * me.lean <= 0) {
        if (Math.abs(me.v) > 0.006) say(s, 'bucket', 1, at, Math.min(0.9, Math.abs(me.v) * 22))
        me.v *= 0.56
        if (Math.abs(me.v) < 0.003) [me.lean, me.v] = [0, 0]
      }
      if (Math.abs(me.lean) > 0.34) me.v *= 0.6
      me.lidV += (-0.0052 * Math.cos(me.lid) - 0.02 * me.lidV + Math.abs(me.v) * 0.05)
      me.lid += me.lidV
      if (me.lid > 1.9) [me.lid, me.lidV] = [1.9, -0.3 * me.lidV]
      if (me.lid < 0) {
        if (me.lidV < -0.03) clacks(Math.min(1, -me.lidV * 7))
        ;[me.lid, me.lidV] = [0, me.lidV < -0.03 ? -0.34 * me.lidV : 0]
      }
    },
    hit(me, _i, hard, s) {
      if (me.into || s.fall || s.ride.kind !== 'wheel' || hard < 0.8) return
      const again = s.tick - me.knock, [x, , z] = s.ride.at
      // Nor is a bounce a second knock: whoever had only run against it was in the other game half a second later (a stranger, 2027-01-01).
      if (again < BOUNCES) return
      // Twice within a few seconds is no accident.
      if (again < MEANT) {
        Object.assign(me, { into: s.tick, from: s.ride.at, lidV: 0.24 } satisfies Partial<BinMe>)
        return
      }
      const k = Math.min(1, hard / 7)
      Object.assign(me, { knock: s.tick, way: Math.atan2(-(at[2] - z), at[0] - x), v: 0.022 + 0.03 * k, lidV: 0.1 + 0.07 * k } satisfies Partial<BinMe>)
      say(s, 'bucket', 3, at, 0.6 + 0.4 * k)
    },
    // Whoever has knocked at it and points at it again gets there.
    lure: (me, s) => (!me.into && s.tick - me.knock < MEANT && Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2]) < 16 ? at : null),
    draw(me, sink) {
      const f = stands(at, me), own = turned([0, 0, 0], turn), spin = (v: V3): V3 => [0, 1, 2].map((i) => f.x[i]! * v[0] + f.y[i]! * v[1] + f.z[i]! * v[2]) as unknown as V3, g: Frame = { o: f.o, x: spin(own.x), y: f.y, z: spin(own.z) }
      stamp(sink, can(), g)
      const [c, n] = [Math.cos(me.lid), Math.sin(me.lid)], hinge = add(add(g.o, g.y, HIGH + 0.1), g.x, -WIDE - 0.14), x = add(mul(g.x, c), g.y, n)
      stamp(sink, lid(), { o: hinge, x, y: add(mul(g.y, c), g.x, -n), z: g.z })
    },
    body: (me) => (me.into ? [] : [{ shape: 'post', f: { o: add(at, [0, HIGH / 2, 0]), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, half: [WIDE, HIGH / 2, WIDE], floor: 'metal' }]),
  }
  site.actor(actor)
}
