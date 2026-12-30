import { flake, screw } from '../../things/wear'
import { add, box, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, Distant } from '../../../roll/props/kit'
import { STUFF, type Actor, type Prop, type Site } from '../../types'
import { tyreWall } from './tyres'
import { byLower, CUT, inPond, LOWER, POND } from './land'
import { floorAt, GIANT, giantFoot, giantInside, giantOutside, LONG, mouthpiece } from './giant'
import { SOFT } from './tip'
import { GAP, highAt, KICKER, trackAt, trackNear, TUNNEL, UNDER } from './line'

// The parts of the road that are no land: the floor of the giant cone, the wooden kicker, the gap, and the far side of it.

export const BLUE: RGB = [0.243, 0.318, 0.447]
const PLANK: readonly RGB[] = [[0.91, 0.6, 0.3], [0.85, 0.53, 0.25], [0.94, 0.67, 0.36]]
const BEAM: RGB = [0.56, 0.29, 0.2]

/** A strip of road from `s0` to `s1`: `wide` is half of it, `high` how far over the road's own height. */
function strip(s: Sink, s0: number, s1: number, step: number, wide: (s: number) => number, high: (s: number) => number,
  paint: (i: number) => RGB, stuff: number, edge: number): void {
  const n = Math.round((s1 - s0) / step)
  const row = (i: number) => {
    const at = s0 + ((s1 - s0) * i) / n
    const w = wide(at)
    const [a, b] = [trackAt(at, -w).at, trackAt(at, w).at]
    const y = high(at)
    return [add(a, [0, y, 0]), add(b, [0, y, 0])] as const
  }
  const down = (p: V3): V3 => add(p, [0, -edge, 0])
  for (let i = 0; i < n; i++) {
    const [[a, b], [d, c]] = [row(i), row(i + 1)]
    const long = Math.hypot(d[0] - a[0], d[2] - a[2])
    const [fx, fz, rise] = [(d[0] - a[0]) / long, (d[2] - a[2]) / long, (d[1] - a[1]) / long]
    const k = Math.hypot(1, rise)
    s.quad(a, b, c, d, [-fx * rise / k, 1 / k, -fz * rise / k], paint(i), stuff)
    s.quad(a, d, down(d), down(a), [fz, 0, -fx], BEAM, STUFF.wood)
    s.quad(b, c, down(c), down(b), [-fz, 0, fx], BEAM, STUFF.wood)
    if (!i) s.quad(a, b, down(b), down(a), [-fx, 0, -fz], BEAM, STUFF.wood)
    if (i === n - 1) s.quad(d, c, down(c), down(d), [fx, 0, fz], BEAM, STUFF.wood)
  }
}

/** The road in the giant cone, so many metres into it: all the light there is comes through its orange walls, and some of it falls out of its mouth. Brighter than paint can be, for no
 * sun gets there and the painter knows nothing of the walls' light; every other board a little darker, or it is one flat red. */
const lamplit = (along: number): RGB => {
  const k = Math.min(1, Math.max(0, (along + 8) / 13)), light = (1 + 0.55 * k) * (Math.round(along / 2) % 2 ? 0.94 : 1.04)
  return [(0.5 + 0.62 * k) * light, (0.42 + 0.24 * k) * light, (0.5 - 0.02 * k) * light]
}

/** Bent, so that it leaves at 20 degrees. */
export const kickerAt = (s: number): number => KICKER.high * Math.max(0, Math.min(1, (s - KICKER.from) / KICKER.long)) ** 1.456
/** In cup 2 the one kicker they made stands on the other side: at `s` of the road, as if it stood here. */
const turnedRound = (s: number): number => GAP.from - (s - GAP.to)

/** Half the far side of the gap: wide, for whoever comes down crooked. */
export const landingAt = (s: number): number => 7.9 - 1.4 * Math.min(1, Math.max(0, (s - GAP.to - 16) / 8))

/** One crate of the walls. */
const crate: Prop = {
  id: 'rally.crate', floor: 'wood', seen: 420, solid: (s) => box(s, turned([0, 1, 0], 0), [1, 1, 1], PLANK[0]),
  plain: 16,
  // From afar a box with two boards across it: a hundred of them stand in one wall.
  far(s) {
    box(s, turned([0, 1, 0], 0), [0.95, 0.99, 0.95], [0.71, 0.6, 0.45], STUFF.wood)
    for (const y of [0.13, 1.87]) box(s, turned([0, y, 0], 0), [1, 0.13, 1], [0.78, 0.68, 0.53], STUFF.wood)
  },
  draw(s) {
    const f = turned([0, 1, 0], 0)
    if (!(s instanceof Distant)) {
      const board = [0.71, 0.6, 0.45] as const, trim = [0.78, 0.68, 0.53] as const
      box(s, f, [0.91, 0.97, 0.91], [0.39, 0.29, 0.22], STUFF.wood)
      for (let i = 0; i < 4; i++) {
        const face = at(f, [0, 0, 0], i * Math.PI / 2)
        for (let j = 0; j < 4; j++) {
          const g = at(face, [0, j * 0.48 - 0.72, 0.92])
          box(s, g, [0.91, 0.231, 0.02], j % 3 === 2 ? trim : board, STUFF.wood)
        }
        for (const side of [-1, 1]) {
          box(s, at(face, [side * 0.85, 0, 0.96]), [0.115, 0.77, 0.036], board, STUFF.wood)
          box(s, at(face, [0, side * 0.88, 0.96]), [0.96, 0.113, 0.036], trim, STUFF.wood)
          screw(s, at(face, [0, 0, 1]), 0.86, side * 0.87, 0.047)
          screw(s, at(face, [0, 0, 1]), -0.86, side * 0.87, 0.047)
        }
        const brace = at(face, [0, 0, 0.961], 0, 0, Math.PI / 4)
        box(s, brace, [0.95, 0.094, 0.039], [0.36, 0.5, 0.46], STUFF.wood)
        flake(s, at(brace, [-0.7, -0.06, 0.042]), 0.54, 9 + i)
      }
      return
    }
    box(s, f, [0.93, 0.93, 0.93], [0.71, 0.6, 0.45], STUFF.wood)
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      box(s, turned([0, 1 + a * 0.86, b * 0.94], 0), [1, 0.14, 0.06], [0.78, 0.68, 0.53], STUFF.wood)
      box(s, turned([a * 0.86, 1, b * 0.945], 0), [0.14, 0.74, 0.055], [0.71, 0.6, 0.45], STUFF.wood)
    }
  },
}

/** The kicker's boards run: whoever is on it leaves it fast enough for the gap, unless he brakes. */
const RUNS = { from: TUNNEL.tip - 1, car: 22.5, wheel: 18, pull: 45 } as const
/** The cheese tips over its edge before it leaves it, now more and now less, and then it is a metre short: it goes up at least so fast. */
const THROWS = { up: 5.6, from: 15 } as const
const kicker = (back: boolean): Actor<null> => ({
  id: 'rally.kicker', at: trackAt(KICKER.from + 4).at, wakes: 60, begin: () => null, draw() {},
  step(_me, { ride, input, fall, rail }) {
    if (fall || rail || ride.air > 3 || input.drive < 0 || ride.v < 1) return
    const { s, side } = trackNear(ride.at[0], ride.at[2], ride.at[1])
    const on = back ? turnedRound(s) : s
    if (ride.kind === 'wheel' && ride.air && ride.v > THROWS.from && Math.abs(on - GAP.from) < 1.2) ride.vy = Math.max(ride.vy, THROWS.up)
    if (on < RUNS.from || on > GAP.from || Math.abs(side) > KICKER.half + 0.3 || Math.cos(ride.yaw - trackAt(s).yaw) * (back ? -1 : 1) < 0.6) return
    const most = ride.kind === 'car' ? RUNS.car : RUNS.wheel
    if (ride.v < most && Math.abs(ride.at[1] - highAt(s) - kickerAt(on)) < 1.5) ride.v = Math.min(most, ride.v + RUNS.pull / 60)
  },
})

/** `lit`: the sun of this place shines through the cone (giant.ts `SUN`); a race has a light of its own. */
export function buildTrack(site: Site, back: boolean, lit: boolean): void {
  site.actor(kicker(back))
  site.water({ id: 'rally.pond', y: POND.y, inside: (x, z) => inPond(x, z) < 1.02, box: [POND.x - POND.rx - 2, POND.z - POND.rz - 2, POND.x + POND.rx + 2, POND.z + POND.rz + 2] })
  site.put({ id: 'rally.mouth', plain: 62, seen: 900, draw: s => mouthpiece(s, SOFT, lit) },
    GIANT.o[0], GIANT.o[2], { y: GIANT.o[1], abs: true })
  site.draw((s) => {
    giantOutside(s, LONG)
    giantInside(s, LONG)
  }, { solid: 'only', floor: 'rubber' })
  site.draw(giantFoot, { solid: 'only', floor: 'rubber' })

  const seen = 500
  site.draw((s) => strip(s, TUNNEL.mouth - 8, TUNNEL.tip, 2, (at) => (at < TUNNEL.mouth ? 7 : floorAt(at) + 0.2 + (TUNNEL.tip - at) * 0.018),
    (at) => (at < TUNNEL.mouth - 7 ? -0.05 : 0.03), (i) => (lit ? lamplit(i * 2 - 8) : BLUE), STUFF.road, 1.2), { solid: true, floor: 'road', seen })
  // Wide again only outside: one would see it through the rubber.
  site.draw((s) => strip(s, TUNNEL.tip, GAP.from, 2, () => 5.7, () => 0.03, () => BLUE, STUFF.road, 1.2), { solid: true, floor: 'road', seen })
  const [k0, k1] = back ? [GAP.to, GAP.to + KICKER.long] : [KICKER.from, GAP.from]
  const up = (at: number) => kickerAt(back ? turnedRound(at) : at)
  site.draw((s) => strip(s, k0, k1, 0.5, () => KICKER.half + 0.3, (at) => 0.03 + up(at), (i) => PLANK[(i * 2) % 3], STUFF.wood, 0.5), { solid: true, floor: 'wood', seen })
  // Boards along it, so that nobody who comes out of the tip crooked goes over the side.
  for (const side of [-1, 1]) site.draw((s) => {
    const from = back ? GAP.to + 0.1 : TUNNEL.tip + 0.6
    for (let i = 0; i < 5; i++) {
      const [a, b] = [from + i * 1.86, from + (i + 1) * 1.86].map((at) => add(trackAt(at, side * 5.4).at, [0, up(at) + 0.5, 0]))
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const yaw = Math.atan2(a[2] - b[2], b[0] - a[0])
      block(s, turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], yaw, 0, Math.asin((b[1] - a[1]) / long)), [long / 2 + 0.04, 0.34, 0.1], PLANK[i % 3], 0.05, STUFF.wood)
      box(s, turned([b[0], b[1] - 0.2, b[2]], yaw), [0.13, 0.75, 0.13], BEAM, STUFF.wood)
    }
  }, { solid: true, floor: 'wood', seen: 260 })
  site.draw((s) => strip(s, GAP.to, GAP.to + 26, 2, landingAt, (at) => (at > GAP.to + 24.5 ? -0.03 : 0.02), () => BLUE, STUFF.road, 1.2), { solid: true, floor: 'road', seen })

  // Whoever comes too wide out of the first bend is led into the cone; and nobody who comes out of it runs into the end of them.
  const m = TUNNEL.mouth, narrows = back ? 0 : 5
  tyreWall(site, 82, m - 3.2, (u) => Math.max(0, u - 0.75) * 4 * narrows - 11.5)
  tyreWall(site, m - 14, m - 3.2, (u) => 11.5 - narrows * u)
  // By the sea.
  tyreWall(site, 266, 352, () => 11)
  tyreWall(site, 546, 604, (u) => -13 + u)
  // Before the hill of the cone, as far as the crates.
  tyreWall(site, 387, 442.6, (u) => 11 - 2.9 * u)

  // The walls of the gap stand along the road below, and what is missing of the bridge lies on top of them.
  const over = trackAt((GAP.from + GAP.to) / 2).at
  const middle = [over[0], over[2]] as const
  for (const side of [-1, 1]) {
    const deck = highAt(side < 0 ? GAP.from : GAP.to) - 1.1
    // On the side of the pond the jetty comes ashore: there the wall is shorter.
    for (let i = side > 0 ? -2 : -6; i <= 6; i++) {
      const mid = byLower(...middle).along + i * 2.02 + side * 3
      const off = side * (CUT + 1.05)
      const [x, z] = [LOWER.x + LOWER.dx * mid + LOWER.dz * off, LOWER.z + LOWER.dz * mid - LOWER.dx * off]
      const foot = highAt(UNDER.from + mid) - 0.3
      const rows = Math.floor((deck - foot) / 2 + 0.4) - Math.max(0, Math.abs(i) - 4)
      for (let k = 0; k < rows; k++) {
        const size = (deck - foot) / Math.floor((deck - foot) / 2 + 0.4) / 2
        site.put(crate, x + (site.dice() - 0.5) * 0.12, z + (site.dice() - 0.5) * 0.12, { y: foot + k * size * 2, abs: true, size: size * 0.995,
          yaw: Math.atan2(-LOWER.dz, LOWER.dx) + (site.dice() - 0.5) * 0.06 + Math.floor(site.dice() * 4) * Math.PI / 2 })
      }
    }
  }
}
