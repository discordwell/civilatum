import { add, clamp, cross, mul, unit, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink, breath, lives, regard, type Live } from '../../../cast/craft/alive'
import type { Lump } from '../../../cast/craft/clay'
import { figure, show, type Skin } from '../../../cast/craft/figure'
import { at, sized } from '../../../cast/paint'
import { rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { DT, wrap } from '../../../ride/tuning'
import type { Site } from '../../../types'
import { Soft } from '../../folk/kit'
import { girth, leanAt } from './bark'
import { TRUNKS } from './plan'

// The squirrel. It is always on the other side of the trunk: whoever goes round it to see it better goes round it for ever, and so does the squirrel. Now and then it looks past the edge to see whether somebody is still there.
//
// Made as it clings: its nose along +x (up the trunk), its back along +y, its belly on y 0. Three metres long, and its tail once more as much.

const HIPS: V3 = [-0.75, 0.62, 0], CHEST: V3 = [0.42, 0.6, 0], HEAD: V3 = [1.2, 0.86, 0], NOSE: V3 = [1.74, 0.74, 0], EYE: V3 = [1.36, 1.0, 0.31]
type Bone = 'hips' | 'chest' | 'head' | 'eyeR' | 'eyeL' | 'earR' | 'earL' | 'tail1' | 'tail2' | 'tail3' | 'armR' | 'armL' | 'legR' | 'legL'
type Paint = 'coat' | 'belly' | 'tips' | 'tail' | 'dark' | 'black' | 'iris'
const FACE: readonly Lump<Bone>[] = [
  { at: HEAD, r: [0.46, 0.4, 0.4], bone: 'head' },
  { at: [1.5, 0.76, 0], r: [0.25, 0.2, 0.2], bone: 'head', soft: 0.16 },
  { at: [1.36, 0.7, 0.18], r: [0.2, 0.17, 0.15], bone: 'head', soft: 0.12 }, { at: [1.36, 0.7, -0.18], r: [0.2, 0.17, 0.15], bone: 'head', soft: 0.12 },
]
const BODY: readonly Lump<Bone>[] = [
  { at: HIPS, r: [0.72, 0.56, 0.56], bone: 'hips' },
  { at: [-0.1, 0.6, 0], r: [0.7, 0.45, 0.45], bone: 'hips', soft: 0.24 },
  { at: CHEST, r: [0.56, 0.44, 0.42], bone: 'chest', soft: 0.26 },
  { at: [0.86, 0.72, 0], r: [0.34, 0.33, 0.31], bone: 'chest', soft: 0.2 },
  // The haunches are what it jumps with.
  { at: [-0.78, 0.5, 0.42], r: [0.46, 0.42, 0.22], bone: 'legR', soft: 0.14 }, { at: [-0.78, 0.5, -0.42], r: [0.46, 0.42, 0.22], bone: 'legL', soft: 0.14 },
]
const bushy: readonly Lump<Bone>[] = [
  { at: [-1.35, 0.72, 0], to: [-2.1, 0.86, 0], r: 0.13, thin: 0.15, bone: 'tail1' }, { at: [-2.1, 0.86, 0], to: [-2.95, 0.92, 0], r: 0.15, thin: 0.15, bone: 'tail2', soft: 0.1 }, { at: [-2.95, 0.92, 0], to: [-3.7, 0.86, 0], r: 0.15, thin: 0.08, bone: 'tail3', soft: 0.1 },
]
const near = (p: V3, q: V3): number => Math.hypot(p[0] - q[0], p[1] - q[1], Math.abs(p[2]) - q[2])
const long = (p: V3): number => (near(p, EYE) < 0.13 || near(p, NOSE) < 0.09 ? 0 : 0.05 + 0.13 * clamp((near(p, NOSE) - 0.25) * 1.6) * clamp((near(p, EYE) - 0.1) * 3.5))
const limb = (bone: Bone, from: V3, to: V3, r: number, thin: number): Skin<Bone, Paint>[] => [
  {
    stuff: 'pelt', paint: ['coat', 'coat', 'tips'], bone, pair: true, soft: 0.08, cell: 0.7,
    lumps: [{ at: from, to, r, thin }, { at: add(to, [0.13, -0.02, 0]), r: [0.2, 0.065, 0.1], soft: 0.06 }],
    hair: { many: 520, long: (p) => 0.13 * clamp((Math.hypot(p[0] - to[0], p[2] - to[2]) - 0.08) * 4), wide: 0.03, stands: 0.35, way: () => [0.3, -1, 0] },
  },
  ...[-1, -0.3, 0.3, 1].map((u): Skin<Bone, Paint> => ({ stuff: 'chitin', paint: 'black', worn: 0.5, bone, pair: true, near: 2, line: { path: (t) => add(to, [0.24 + 0.2 * t, 0.03 - 0.1 * t * t, u * (0.07 + 0.04 * t)]), r: (t) => 0.022 * (1 - 0.8 * t), steps: 5, sides: 5 } })),
]
const SQUIRREL = figure<Bone, Paint>({
  id: 'alp.squirrel', alp: true, cell: 0.075, reach: 4.4,
  bones: { hips: HIPS, chest: CHEST, head: HEAD, eyeR: EYE, eyeL: [EYE[0], EYE[1], -EYE[2]], earR: [0.98, 1.16, 0.22], earL: [0.98, 1.16, -0.22], tail1: [-1.35, 0.72, 0], tail2: [-2.1, 0.86, 0], tail3: [-2.95, 0.92, 0], armR: [0.62, 0.5, 0.32], armL: [0.62, 0.5, -0.32], legR: [-0.85, 0.5, 0.42], legL: [-0.85, 0.5, -0.42] },
  paints: { coat: 0x9a4a22, belly: 0xefe6d6, tips: 0xc97a3e, tail: 0x7c3617, dark: 0x5a2a16, black: 0x15100d, iris: 0x241408 },
  skins: [
    { stuff: 'pelt', paint: ['coat', 'belly', 'tips'], soft: 0.2, lumps: BODY, patch: (p) => p[1] - 0.34 - 0.1 * clamp(p[0]), hair: { many: 5200, long, wide: 0.03, stands: 0.3, wild: 0.3, way: () => [-1, -0.12, 0] } },
    { stuff: 'pelt', paint: ['coat', 'belly', 'tips'], bone: 'head', soft: 0.16, lumps: FACE, patch: (p) => p[1] - 0.68 - 0.1 * clamp((1.5 - p[0]) * 2), hair: { many: 2600, long, wide: 0.022, stands: 0.28, wild: 0.3, way: (p) => [p[0] - 1.9, (p[1] - 0.8) * 0.8, p[2]] } },
    { stuff: 'pelt', paint: ['tail', 'dark', 'tips'], bone: 'tail1', soft: 0.1, lumps: bushy, patch: (p) => p[1] - 0.84, hair: { many: 5200, long: (p) => 0.5 + 0.38 * Math.sin(clamp((-1.3 - p[0]) / 2.4) * 2.6), wide: 0.034, stands: 0.62, wild: 0.35, way: () => [-1, 0.05, 0] } },
    { stuff: 'pearl', paint: ['dark', 'iris'], bone: 'eyeR', pair: true, bead: { at: EYE, r: [0.125, 0.13, 0.085], out: [0.45, 0.42, 0.78] }, worn: -1 },
    { stuff: 'wetskin', paint: 'black', bone: 'head', cell: 0.5, near: 1, lumps: [{ at: NOSE, r: [0.05, 0.05, 0.075] }] },
    // Ears with a brush on them, as only this one has.
    { stuff: 'pelt', paint: ['coat', 'dark', 'tail'], bone: 'earR', pair: true, sheet: { at: [0.94, 1.34, 0.26], out: [0.7, 0.2, 0.5], up: [-0.25, 1, 0.22], outline: [[0.15, -0.2], [0.13, 0.05], [0.03, 0.26], [-0.03, 0.26], [-0.12, 0.05], [-0.14, -0.2]], thick: 0.03, bulge: 0.03 }, hair: { many: 160, long: (p) => 0.08 + 0.42 * rise(1.36, 1.56, p[1]), wide: 0.026, stands: 0.3, way: () => [-0.2, 1, 0.12] } },
    ...limb('armR', [0.62, 0.48, 0.3], [0.86, 0.08, 0.42], 0.16, 0.08), ...limb('legR', [-0.86, 0.42, 0.44], [-0.62, 0.08, 0.6], 0.2, 0.09),
    ...[1, -1].flatMap((k) => [0, 1, 2].map((i): Skin<Bone, Paint> => ({ stuff: 'wire', paint: 'black', bone: 'head', near: 1, line: { path: (t) => add(NOSE, [-0.08 - 0.14 * t * t, 0.02 + (0.12 - 0.1 * i) * t, k * (0.09 + 0.5 * t)]), r: (t) => 0.006 * (1 - 0.8 * t), steps: 8, sides: 3 } }))),
  ],
})
/** `run`: how fast it goes, 0 to 1; `flick`: seconds since its tail last jerked. */
function squirrel(s: Sink, f: Frame, run: number, flick: number, live: Live): void {
  const { now } = live, own = Soft.of(live.me, now), c = now * 21, bound = run * Math.sin(c), b = breath(now, 7), jerk = flick < 0.6 ? Math.exp(-flick * 5) * Math.sin(flick * 26) : 0
  const hips = at(f, [HIPS[0] + 0.12 * bound, HIPS[1] + 0.14 * Math.max(0, bound), 0], 0, 0, -0.16 * bound), chest = at(f, [CHEST[0] + 0.2 * bound, CHEST[1] + 0.12 * Math.max(0, -bound) + 0.05 * (1 - run), 0], 0, 0, 0.2 * bound + 0.06 * b * (1 - run))
  const h0 = at(chest, [HEAD[0] - CHEST[0], HEAD[1] - CHEST[1], 0]), sees = regard(live, h0, 1.1), look = own.to('look', (1 - run) * sees.turn, 14), nod = own.to('nod', (1 - run) * sees.nod, 14)
  const head = at(h0, [0, 0, 0], look, 0, nod + 0.12), part = (p: V3): V3 => add(p, HEAD, -1), beat = 0.35 * jerk
  const t1 = at(hips, [-0.6, 0.1, 0], 0.12 * Math.sin(now * 0.9), 0, -0.5 + 0.35 * run - beat), t2 = at(t1, [-0.75, 0.14, 0], 0.2 * Math.sin(now * 0.9 - 0.7), 0, -0.5 + 0.42 * run - beat * 1.4), t3 = at(t2, [-0.85, 0.06, 0], 0.24 * Math.sin(now * 0.9 - 1.4), 0, 0.55 - 0.5 * run - beat * 1.2)
  const step = (k: number, o: V3, from: Frame, base: V3): Frame => at(from, add(o, base, -1), 0, 0, run * 0.75 * Math.sin(c + k))
  show(s, SQUIRREL, {
    hips: sized(hips, [1, 1 + 0.02 * b, 1 + 0.02 * b]), chest: sized(chest, [1, 1 + 0.03 * b, 1 + 0.03 * b]), head, eyeR: at(head, part(EYE)), eyeL: at(head, part([EYE[0], EYE[1], -EYE[2]])),
    earR: at(head, part([0.98, 1.16, 0.22]), 0, 0.1 * jerk, 0.12 * jerk), earL: at(head, part([0.98, 1.16, -0.22]), 0, -0.1 * jerk, 0.12 * jerk), tail1: t1, tail2: t2, tail3: t3,
    armR: step(0.4, [0.62, 0.5, 0.32], chest, CHEST), armL: step(0.9, [0.62, 0.5, -0.32], chest, CHEST), legR: step(3.2, [-0.85, 0.5, 0.42], hips, HIPS), legL: step(3.7, [-0.85, 0.5, -0.42], hips, HIPS),
  }, { shut: blink(now, 3), gaze: sees.gaze })
}

interface Me { /** Which trunk; where round it and how high; which side of him it keeps to; how fast it runs now. */ n: number; a: number; h: number; side: 1 | -1; v: number; /** Ticks it has sat still; the tick of its last flick; how far somebody has gone round the tree after it, and where he was. */ still: number; flick: number; round: number; was: number }
/** Those one can go round. */
const THEIRS = TRUNKS.map((t, i) => ({ t, i })).filter(({ t }) => t.x > -262 && t.x < -140 && t.z > -260 && t.z < -140)
/** Radians a second it runs round, metres a second up; ticks it keeps still before it looks past the edge, and for how long. */
const FAST = 2.7, UP = 5, HIDES = 130, PEEKS = 85
export function squirrels(site: Site, drops: (s: Parameters<typeof say>[0]) => void): void {
  site.actor<Me>({
    id: 'wood.squirrel', at: [-205, 76, -195], wakes: 130, seen: 130,
    begin: () => ({ n: 0, a: 0, h: 7, side: 1, v: 0, still: 0, flick: 0, round: 0, was: 0 }),
    step(me, s) {
      const him = s.ride.at, far = (t: (typeof TRUNKS)[number]): number => Math.hypot(t.x - him[0], t.z - him[2])
      let { t } = THEIRS[me.n]!
      if (far(t) > 46) {
        // It is on another tree already: on the next one he comes to.
        const ahead: V3 = [him[0] + Math.cos(s.ride.yaw) * 24, 0, him[2] - Math.sin(s.ride.yaw) * 24]
        const best = THEIRS.map((o, n) => ({ n, d: Math.hypot(o.t.x - ahead[0], o.t.z - ahead[2]), f: far(o.t) })).filter((o) => o.f > 14 && o.f < 44).sort((a, b) => a.d - b.d)[0]
        if (!best) return
        me.n = best.n
        t = THEIRS[me.n]!.t
        me.a = Math.atan2(him[2] - t.z, him[0] - t.x) + Math.PI
        me.h = 7
        me.round = 0
      }
      const seen = Math.atan2(him[2] - t.z, him[0] - t.x), d = far(t), r = girth(t, me.a, me.h), edge = Math.acos(clamp(r / Math.max(d, r + 0.5)))
      me.round = clamp(me.round + (s.tick > 1 ? Math.abs(wrap(seen - me.was)) : 0) * (d < 22 ? 1 : 0) - 0.0006, 0, 9)
      me.was = seen
      // It keeps to the side on which it is, until that is the longer way.
      const off = wrap(me.a - seen)
      if (Math.abs(off) < Math.PI - 0.3) me.side = off > 0 ? 1 : -1
      const peeks = me.still > HIDES && me.still < HIDES + PEEKS && d < 34, goal = seen + me.side * Math.min(Math.PI, edge + (peeks ? 0.02 : 0.95)), way = wrap(goal - me.a)
      const run = Math.abs(way) > (me.v ? 0.03 : 0.14) ? Math.sign(way) * Math.min(peeks ? 0.7 : FAST, Math.abs(way) * 9) : 0
      me.v += (run - me.v) * 0.3
      if (Math.abs(me.v) < 0.02) me.v = 0
      me.a = wrap(me.a + me.v * DT)
      me.still = Math.abs(run) > 0.8 ? 0 : me.still + 1
      if (me.still > HIDES + PEEKS + 40) me.still = 0
      if (me.still === HIDES + 30) { me.flick = s.tick; say(s, 'squirrel', 1, [t.x, him[1] + 5, t.z], 0.5) }
      me.h += clamp((d < 9 ? 11 : 7) - me.h, -UP * DT, UP * DT)
      // Whoever has gone once round the tree after it has something coming.
      if (me.round > 5.4) { me.round = 0; me.flick = s.tick; drops(s) }
    },
    hears: 26,
    heard(me, s) { me.flick = s.tick; me.still = HIDES - 20; me.h = Math.min(13, me.h + 1.5) },
    draw(me, sink, s) {
      const { t } = THEIRS[me.n]!, y = site.land(t.x, t.z), r = girth(t, me.a, me.h) + 0.05, [lx, , lz] = leanAt(t, me.h), out: V3 = [Math.cos(me.a), 0, Math.sin(me.a)], round: V3 = [-out[2], 0, out[0]]
      // Up the trunk, and where it runs its nose goes ahead.
      const turn = clamp(me.v * 0.8, -1.25, 1.25), x = unit(add(mul([0, 1, 0], Math.cos(turn)), round, Math.sin(turn))), f: Frame = { o: [t.x + lx + out[0] * r, y + me.h, t.z + lz + out[2] * r], x, y: out, z: cross(x, out) }
      squirrel(sink, f, clamp(Math.abs(me.v) * 0.7), (s.tick - me.flick) / 60, lives(s, me, 3))
    },
  })
}
