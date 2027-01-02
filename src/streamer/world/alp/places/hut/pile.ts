import { clamp, dice, mix3, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { blots, hills, rise } from '../../../land/noise'
import { mouths } from '../../../isle/mouth'
import { say } from '../../../ride/moments'
import { narrow } from '../../../ride/narrow'
import { DT } from '../../../ride/tuning'
import type { Cone, Rail, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { BALCONY, LANES, laneOn, laneUp, PILE } from './plan'
import { BARK, between, cap, CUT, DRY, each, GREY, hewn, once, paler, place, pole, skin, stone } from './timber'

// The winter's wood along the western wall: larch and spruce, split in autumn, stacked up to the eaves with a hand's breadth of air to the wall so that it dries. In that air lives a mouse. A way goes up from the yard along the wall, round his nest and on up to
// the balcony: dark, with light in the gaps, resin, and somebody who gnaws there.

/** Ends of split wood: outlines in a square of two by two, z to the right and y up; where it is bark. */
type Outline = readonly (readonly [z: number, y: number, bark?: 1])[]
const SPLIT: readonly Outline[] = [
  [[-0.98, -0.9], [0.98, -0.94, 1], [0.9, -0.15, 1], [0.52, 0.62, 1], [-0.1, 0.95, 1], [-0.72, 0.55, 1], [-0.98, -0.1, 1]],
  [[-0.95, 0.9, 1], [-0.95, 0.1, 1], [-0.5, -0.65, 1], [0.15, -0.95, 1], [0.8, -0.5, 1], [0.97, 0.2, 1], [0.95, 0.93]],
  [[-0.95, -0.93], [0.95, -0.9, 1], [0.93, -0.2, 1], [0.5, 0.45, 1], [-0.15, 0.86, 1], [-0.93, 0.95]],
  [[0.95, -0.93], [0.93, 0.95, 1], [0.2, 0.88, 1], [-0.45, 0.5, 1], [-0.88, -0.1, 1], [-0.95, -0.9]],
  [[-0.93, 0.95], [-0.95, -0.4], [-0.3, -0.93], [0.94, -0.88, 1], [0.9, -0.1, 1], [0.55, 0.6, 1], [0.1, 0.93]],
  [[-0.9, 0], [-0.62, -0.68, 1], [0, -0.92, 1], [0.66, -0.64, 1], [0.92, 0, 1], [0.62, 0.68, 1], [0, 0.93, 1], [-0.64, 0.66, 1]],
  [[-0.94, -0.6], [0.2, -0.94], [0.95, -0.5, 1], [0.8, 0.5, 1], [0.1, 0.94, 1], [-0.7, 0.7]],
]
interface Log { o: V3; w: number; h: number; long: number; seed: number; grey: number }
/** (All of it is `beam` and nothing `bark`: on bark moss grows also where no rain gets to, and in here it is dry.) One of them: x along it, its ends where one sees the rings. In the frame it lies in, whose x runs along the wood. */
function log(s: Sink, f: Frame, { w, h, long, seed, grey }: Log): void {
  const shape = SPLIT[Math.floor(dice(seed) * SPLIT.length)]!, mirror = dice(seed + 1) > 0.5 ? 1 : -1, tilt = 0.1 * (dice(seed + 2) - 0.5), inner = each(mix3([0.58, 0.42, 0.25], GREY, grey * 0.12), seed, 0.16), bark = each(BARK, seed + 5, 0.25)
  const pts = mirror > 0 ? shape : [...shape].reverse(), ring = (x: number, k: number): V3[] => pts.map(([z, y], i) => {
    const q = k * (1 + 0.05 * (dice(seed * 3 + i) - 0.5)), a = z * mirror * w * q, b = y * h * q
    return place(f, [x, b * Math.cos(tilt) + a * Math.sin(tilt), a * Math.cos(tilt) - b * Math.sin(tilt)])
  })
  // Round a ring it goes from y to z.
  const order = (r: V3[]): V3[] => r.reverse()
  const [a, b] = [order(ring(-long / 2, 1)), order(ring(long / 2, 0.96))], n = pts.length
  const isBark = (k: number): boolean => { const i = n - 1 - ((k + 1) % n); return !!pts[i]![2] && !!pts[(i + 1) % n]![2] }
  skin(s, [a, b], (_, k) => (isBark(k) ? bark : inner), ALP.beam)
  const end = each(mix3(mix3([0.66, 0.5, 0.33], CUT, 0.35), GREY, grey), seed + 9, 0.17)
  cap(s, [...a].reverse(), [-f.x[0], -f.x[1], -f.x[2]], end, ALP.cut)
  cap(s, b, f.x, paler(end, 0.92), ALP.cut)
}
/** Holes in the outer row, through which one looks out, and the light in: at which z, how high, how wide. */
const HOLES: readonly (readonly [z: number, y: number, r: number])[] = [
  ...[39, 30.5, 21, 12, 4].map((z, i): [number, number, number] => [z, laneUp(z) + 2.2 + 0.7 * dice(i), 0.95 + 0.5 * dice(i + 4)]), [-6.5, 37.4, 1.5], [-10.5, 41, 1],
  ...[2.4, 8.5, 15, 22.5, 28, 35, 41].map((z, i): [number, number, number] => [z, laneOn(z) + 1.9 + 1.1 * dice(i + 7), 0.9 + 0.75 * dice(i + 2)]), [18, 54, 1.3], [32, 56, 1.1], [6, 51, 1.2],
]
const free = (z: number, y: number): boolean => HOLES.some(([a, b, r]) => Math.hypot(z - a, y - b) < r)
/** Fills a piece of a wall with wood: rows of it, each as high as it likes. */
function stack(from: number, to: number, low: (z: number) => number, high: (z: number) => number, x: number, long: number, seed0: number, out = 0.5): Log[] {
  const logs: Log[] = []
  for (let y = Math.min(low(from), low(to)), row = 0; y < 64; row++) {
    const h = 1.75 + 0.55 * dice(row * 5 + seed0)
    for (let z = from + 0.4 * dice(row + seed0), i = 0; z < to - 0.3; i++) {
      const seed = seed0 + row * 97 + i, w = Math.min(to - z, h * (0.8 + 0.55 * dice(seed))), m = z + w / 2, mid = y + h / 2
      if (mid + h * 0.35 < high(m) && mid - h * 0.2 > low(m) && !free(m, mid) && dice(seed * 7) > 0.012)
        logs.push({ o: [x + out * (dice(seed + 3) - 0.5), mid + 0.12 * (dice(seed + 6) - 0.5), m], w: w / 2, h: h / 2, long, seed, grey: clamp(0.3 + 0.45 * blots(m / 9, mid / 7, 81) + 0.35 * dice(seed + 8) - 0.25 * rise(54, 64, mid)) })
      z += w
    }
    y += h * 0.97
  }
  return logs
}
/** The wall of wood itself, log by log; their inner ends look into the gap. */
const MIDDLE = (PILE.x + PILE.inner) / 2, outer = (): Log[] => stack(PILE.north + 3, PILE.south - 3.4, () => PILE.foot, (z) => PILE.top - 0.8 + 0.6 * hills(z / 7, 3, 82), MIDDLE, PILE.inner - PILE.x, 1000)
function* outside(site: Site): Generator<void, void, void> {
  const mid = MIDDLE, all = outer()
  yield
  const [A, B] = [4, 3]
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
    const some = all.filter(({ o }) => Math.min(A - 1, Math.floor(((o[2] - PILE.north) / (PILE.south - PILE.north)) * A)) === i && Math.min(B - 1, Math.floor(((o[1] - PILE.foot) / (PILE.top - PILE.foot)) * B)) === j)
    const here: V3 = [mid, 43, 16]
    once(site, 'wood', here, 0, 0, (s) => some.forEach((l) => log(s, turned(l.o, 0.05 * (dice(l.seed + 4) - 0.5)), l)), { seen: 700 })
    yield
  }
  // At its ends they lie crosswise, or it would run off.
  const ends: Log[] = []
  for (const z of [PILE.south - 1.7, PILE.north + 1.5]) for (let y: number = PILE.foot, row = 0; y < PILE.top - 1.5; row++, y += 1.62) for (let i = 0; i < 2; i++) ends.push({ o: row % 2 ? [mid + (i - 0.5) * 2.1, y + 0.8, z] : [mid, y + 0.8, z + (i - 0.5) * 1.7], w: row % 2 ? 0.95 : 0.82, h: 0.8, long: row % 2 ? 3.5 : PILE.inner - PILE.x, seed: 3000 + row * 9 + i + Math.round(z), grey: 0.35 + 0.3 * dice(row + i) })
  once(site, 'ends', [mid, 43, 16], 0, 0, (s) => ends.filter((_, i) => Math.floor(i / 2) % 2 === 0).forEach((l) => log(s, turned(l.o, 0.08 * (dice(l.seed) - 0.5)), l)), { seen: 700 })
  once(site, 'cross', [mid, 43, 16], -Math.PI / 2, 0, (s) => ends.filter((_, i) => Math.floor(i / 2) % 2).forEach((l) => log(s, turned(l.o, -Math.PI / 2 + 0.08 * (dice(l.seed) - 0.5)), l)), { seen: 700 })
}
/** What closes the gap to the wall before and behind: long pieces, one on the other, with a hole below for whoever knows it, and one above onto the balcony. */
function* closed(site: Site): Generator<void, void, void> {
  const [a, b] = [PILE.inner - 0.5, PILE.wall], mid = (a + b) / 2, all: Log[] = []
  for (const [z, holes] of [[PILE.south - 1.5, [[21, 31.2, a, b], [45.2, 53.2, a, -44.8]]], [PILE.north + 1, []]] as const) for (let y: number = PILE.foot, row = 0; y < PILE.top; row++) {
    const h = 1.7 + 0.5 * dice(row * 3 + z), hit = holes.find(([p, q]) => y + h > p && y < q)
    const [from, to] = hit ? [hit[3], b] : [a, b]
    if (to - from > 1) all.push({ o: [(from + to) / 2, y + h / 2, z + 0.5 * (dice(row + 4) - 0.5)], w: 0.95 + 0.25 * dice(row), h: h / 2, long: to - from + 0.7 * dice(row + 2), seed: 4000 + row * 3 + Math.round(z), grey: 0.35 })
    y += h * 0.97
  }
  once(site, 'closed', [mid, 43, 16], 0, 0, (s) => all.forEach((l) => log(s, turned(l.o, 0.03 * (dice(l.seed) - 0.5)), l)), { seen: 500 })
  yield
}
/** What he rolls on in there: half logs side by side, their flat side up, each a little higher than the last. */
function* lanes(site: Site): Generator<void, void, void> {
  const { wall, out, half, turn, from, nest } = LANES
  const steps: Log[] = []
  for (let z = from + 0.8, i = 0; z > turn; i++) { const w = 1.5 + 0.5 * dice(i); steps.push({ o: [wall, laneUp(z - w / 2) - 0.62, z - w / 2], w: w / 2, h: 0.6, long: 3.3 + 0.5 * dice(i + 3), seed: 5000 + i, grey: 0.4 }); z -= w }
  for (let z: number = turn, i = 0; z < from - 0.4; i++) { const w = 1.5 + 0.5 * dice(i + 60); steps.push({ o: [out - 0.05, laneOn(z + w / 2) - 0.62, z + w / 2], w: w / 2, h: 0.6, long: 3.35 + 0.6 * dice(i + 5), seed: 5200 + i, grey: 0.25 }); z += w }
  for (let z: number = turn, i = 0; z > PILE.north + 2; i++) { const w = 1.6 + 0.5 * dice(i + 90); steps.push({ o: [(wall + out) / 2, nest - 0.62, z - w / 2], w: w / 2, h: 0.6, long: 6.7, seed: 5400 + i, grey: 0.3 }); z -= w }
  // Halves, split side up.
  const halfLog = (s: Sink, l: Log): void => {
    const c = each(mix3([0.6, 0.44, 0.27], GREY, l.grey * 0.3), l.seed, 0.16), ring = (x: number): V3[] => ([[0.6, -1], [0.62, 1], [0.05, 0.98], [-0.6, 0.6], [-0.86, 0], [-0.6, -0.6], [0.05, -0.98]] as const).map(([y, z], i) => [l.o[0] + x, l.o[1] + y + 0.06 * (dice(l.seed + i) - 0.5), l.o[2] + z * l.w * 0.98])
    const [a, b] = [ring(-l.long / 2), ring(l.long / 2)]
    skin(s, [a, b], (_, k) => (k === 0 ? c : each(BARK, l.seed)), ALP.beam)
    cap(s, [...a].reverse(), [-1, 0, 0], CUT, ALP.cut)
    cap(s, b, [1, 0, 0], CUT, ALP.cut)
  }
  for (let i = 0; i < steps.length; i += 34) { const some = steps.slice(i, i + 34); once(site, 'steps', some[0]!.o, 0, 0, (s) => some.forEach((l) => halfLog(s, l)), { seen: 120 }); yield }
  // Under the first way it is stacked as well, and under the second long ones stand out of the wall of wood on posts.
  const under = stack(turn - 9, from - 6, () => PILE.foot, (z) => (z < turn ? nest : laneUp(z)) - 1.2, wall + 0.1, 3, 6000, 0.3)
  once(site, 'under', [wall, 30, 16], 0, 0, (s) => under.forEach((l) => log(s, turned(l.o, 0), l)), { seen: 120 })
  yield
  for (const x of [out - 1.1, out + 1.25]) { const { f, half: h, yaw, roll } = between([x, laneOn(turn) - 1.75, turn - 0.5], [x, laneOn(from) - 1.75, from - 1]); once(site, 'under', f.o, yaw, roll, (s) => pole(s, f, { half: h, r: [0.62, 0.5], c: DRY, seed: x, sides: 8, crook: 0.2, stuff: ALP.beam }), { seen: 120 }) }
  site.draw((s) => { for (const z of [9, 20, 31, 41]) { const top = laneOn(z) - 2.2, low = PILE.foot - 0.5; pole(s, turned([out + 1.2, (top + low) / 2, z], 0, 0, Math.PI / 2), { half: (top - low) / 2, r: [0.6, 0.5], c: DRY, seed: z, sides: 8, stuff: ALP.beam, crook: 0.2 }) } }, { seen: 120 })
  // A pole along the open side of each: he has laid them there himself, after the first winter.
  // It lies on the edges of the steps, and begins where the two ways are apart: lower, it had gone through the ends of the steps and through the other one, and was torn into splinters right beside his face (a stranger, 2027-01-02).
  for (const [x, at, z0, z1] of [[out + half + 0.3, laneOn, turn + 2.8, from - 5], [wall - half - 0.2, laneUp, turn + 2.8, from - 7]] as const) { const { f, half: h, yaw, roll } = between([x, at(z0) + 0.56, z0], [x, at(z1) + 0.56, z1]); once(site, 'kerb', f.o, yaw, roll, (s) => pole(s, f, { half: h, r: [0.3, 0.25], c: DRY, seed: x, sides: 12, crook: 0.05, stuff: ALP.beam, knots: 5 }), { seen: 120 }) }
  // Smooth to roll on; walls to both sides, and nobody falls off the upper one without wanting to.
  site.draw((s) => {
    const floor = (x: number, at: (z: number) => number, z0: number, z1: number): void => { for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map((n) => z0 + ((z1 - z0) * n) / 8); s.quad([x - half - 0.1, at(p!), p!], [x + half + 0.1, at(p!), p!], [x + half + 0.1, at(q!), q!], [x - half - 0.1, at(q!), q!], unit([0, 1, (at(p!) - at(q!)) / (q! - p!)]), GREY, ALP.board) } }
    floor(wall, laneUp, turn, from + 1.6)
    floor(out, laneOn, turn, from - 1)
    for (const [x, at, z0, z1] of [[out + half + 0.3, laneOn, turn + 0.4, from - 5], [wall - half - 0.25, laneUp, turn + 0.6, from - 7]] as const) for (const k of [1, -1]) for (let i = 0; i < 6; i++) { const [p, q] = [i, i + 1].map((n) => z0 + ((z1 - z0) * n) / 6); s.quad([x + k * 0.3, at(p!) - 0.5, p!], [x + k * 0.3, at(q!) - 0.5, q!], [x + k * 0.3, at(q!) + 0.95, q!], [x + k * 0.3, at(p!) + 0.95, p!], [k, 0, 0], BARK, ALP.beam) }
    s.quad([PILE.inner, nest, PILE.north + 2], [PILE.wall, nest, PILE.north + 2], [PILE.wall, nest, turn], [PILE.inner, nest, turn], [0, 1, 0], GREY, ALP.board)
    s.quad([out - half - 0.4, BALCONY.y + 0.1, from - 1.2], [out + half + 0.6, BALCONY.y + 0.1, from - 1.2], [out + half + 0.6, BALCONY.y + 0.1, PILE.south + 0.6], [out - half - 0.4, BALCONY.y + 0.1, PILE.south + 0.6], [0, 1, 0], GREY, ALP.board)
  }, { solid: 'only', floor: 'wood' })
  site.draw((s) => {
    const { inner, wall: w, north, south, foot, top, x } = PILE
    for (const [q, n] of [[inner + 0.1, 1], [inner - 0.5, 1], [x, -1]] as const) s.quad([q, foot - 1, north], [q, foot - 1, south], [q, top, south], [q, top, north], [n, 0, 0], GREY, ALP.beam)
    for (const [z, k] of [[north + 1.9, 1], [north, -1]] as const) s.quad([x, foot - 1, z], [w, foot - 1, z], [w, top, z], [x, top, z], [0, 0, k], GREY, ALP.beam)
    // Its southern end, with both holes left open.
    for (const [z, k] of [[south - 0.6, 1], [south - 2.4, -1]] as const) for (const [x0, x1, y0, y1] of [[x, inner, foot - 1, top], [inner, w, 31, 45.4], [inner, w, 53, top], [out + half + 0.6, w, 45.4, 53]] as const) s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, k], GREY, ALP.beam)
    s.quad([x, top, north], [w, top, north], [w, top, south], [x, top, south], [0, 1, 0], GREY, ALP.beam)
  }, { solid: 'only', floor: 'wood' })
}
const NEST: V3 = [-45.5, LANES.nest, PILE.north + 4.6]
/** Round his nest: on this he goes by himself, at a walk. */
const TURN = 'hut.turn'
const turnRail: Rail = { id: TURN, kind: 'slide', reach: 1.5, speed: 0.6, push: 3.6, both: true, floor: 'wood', points: [[LANES.wall, laneUp(-1.2) + 0.02, -1.2], [LANES.wall, LANES.nest + 0.02, -3.4], [-44.3, LANES.nest + 0.02, -5.2], [-45.55, LANES.nest + 0.02, -6.1], [-46.8, LANES.nest + 0.02, -5.2], [LANES.out, LANES.nest + 0.02, -3.4], [LANES.out, laneOn(-1.2) + 0.02, -1.2]] }
const IN: readonly V3[] = [[-53, 22.45, 47.9], [-49.4, 22.55, 48.3], [-46.6, 22.65, 48.3], [-44.6, 22.75, 47], [LANES.wall, laneUp(44.6) + 0.02, 44.6], [LANES.wall, laneUp(42) + 0.02, 42]]
const corner: Rail = { id: 'hut.in', kind: 'slide', reach: 1.7, speed: 0.6, push: 4.4, both: true, floor: 'dirt', points: IN }
/** So that nobody sees it from outside: he is in there. */
const inside = ([x, , z]: V3): boolean => x < PILE.wall + 0.3 && x > PILE.x && z > PILE.north && z < PILE.south + 1
interface Me { since: number; been: boolean }
function life(site: Site): void {
  // Whoever comes along the path is taken round the corner and in: between the wood and the board that leads up to the bench there is no room for more.
  site.rail(corner)
  mouths(site, 'hut.pile.mouth', [{ at: IN[0]!, yaw: 0, seen: [IN[0]![0] + 2, IN[0]![1], IN[0]![2]], deep: 22, run: 4, most: 5 }], (s) => s.ride.at[0] < IN[0]![0] + 0.5)
  site.rail(turnRail)
  narrow({ x: (LANES.wall + LANES.out) / 2, z: (PILE.north + PILE.south) / 2, yaw: Math.PI / 2, wide: 6.4, long: PILE.south - PILE.north, low: 4.6 })
  site.actor<Me>({
    id: 'hut.pile', at: [-46, 36, 16], wakes: 90, seen: 70,
    begin: () => ({ since: 0, been: false }),
    step(me, s) {
      const on = inside(s.ride.at) && s.ride.at[1] < 60 && s.ride.at[1] > PILE.foot - 2
      if (!on) me.since = 0
      else me.since ||= s.tick
      // Whoever tips over the outer edge up there is between the logs, where nobody gets out by himself: he comes back onto the way, as if he had held on.
      const r = s.ride, [hx, hy, hz] = s.fall?.him.at ?? r.at
      if (r.kind === 'wheel' && hx < PILE.inner - 0.15 && hx > PILE.x + 0.3 && hz > PILE.north + 1.5 && hz < PILE.south - 2.4 && hy < PILE.top && hy > PILE.foot - 2) {
        const z = clamp(hz, LANES.turn + 2, LANES.from - 4), up = hy > laneUp(z) + 3.5 || s.fall !== null && s.fall.from.at[1] > laneUp(z) + 3.5
        s.fall = s.rail = null
        Object.assign(r, { at: [up ? LANES.out : LANES.wall, (up ? laneOn(z) : laneUp(z)) + 0.4, z], yaw: up ? -Math.PI / 2 : Math.PI / 2, v: 0, side: 0, vy: 0, lean: 0, leanV: 0, air: 0, trouble: 0, help: 70, up: [0, 1, 0] })
        say(s, 'land', 1, r.at, 0.4)
      }
      if (s.rail?.id === TURN && s.input.drive < 0) {
        // Whoever wants to stay stays.
        s.rail.v += (0 - s.rail.v) * 0.2
        if (s.rail.v < 0.5) { s.rail = null; s.ride.v = 0 }
      }
      if (s.rail?.id === TURN && !me.been) { me.been = true; say(s, 'relieved', 2, s.ride.at) }
    },
    // Where it comes in it lies on the logs before him; and on his bed there is always some.
    lights(me, s) {
      // From outside the hole is not black: on the first steps in there it is light.
      if (!me.since) return Math.hypot(s.ride.at[0] + 46, s.ride.at[2] - 47) < 46 && s.ride.at[1] < 30 ? [{ at: [LANES.wall, laneUp(41.5), 41.8], r: 2.7, high: 8, hue: [2.1 - 1.4 * (s.night ?? 0), 1.7 - 1.2 * (s.night ?? 0), 1.1 - 0.7 * (s.night ?? 0)], air: 0.3 }] : []
      const k = 1 - 0.88 * (s.night ?? 0), [, y, z] = s.ride.at
      const near = HOLES.map(([hz, hy, r], i) => ({ i, hz, hy, r, far: Math.hypot(hz - z, (hy - 2 - y) * 1.5) })).filter((h) => h.far < 20).sort((a, b) => a.far - b.far).slice(0, 3)
      return [...near.map(({ hz, hy, r, far }): Cone => { const up = Math.abs(hy - laneOn(hz)) < 4 || hy > 47, b = k * 2.3 * (1 - rise(12, 20, far)); return { at: [up ? LANES.out + 0.5 : LANES.wall - 0.4, up ? laneOn(hz) : laneUp(hz), hz - 0.9], r: r * 1.5, high: 9, hue: [b * 1.2, b * 1.02, b * 0.78], air: 0 } }),
        // And the day that comes down from the eaves into the gap along the wall goes along over him: he had ridden between black walls there, from one spot to the next.
        { at: [(LANES.wall + LANES.out) / 2, y - 0.3, z - 1.2 * Math.sin(s.ride.yaw)], r: 8.5, high: 11, hue: [0.95 * k + 0.06, 0.88 * k + 0.07, 0.76 * k + 0.1], air: 0 },
        { at: [NEST[0], NEST[1], NEST[2]], r: 2.9, high: 12, hue: [2.5 * k + 0.12, 2.05 * k + 0.14, 1.45 * k + 0.2], air: 0.22 * k }]
    },
    draw(me, sink, s) {
      if (!me.since) return
      beetle(sink, s)
      // The day stands in every gap, and dust in the day.
      const k = Math.min(1, (s.tick - me.since) / 40) * (1 - 0.85 * (s.night ?? 0))
      for (const [i, [z, y, r]] of HOLES.entries()) {
        const far = Math.hypot(z - s.ride.at[2], (y - s.ride.at[1]) * 1.4)
        if (far > 26) continue
        const from: V3 = [PILE.inner - 0.6, y, z], to: V3 = [PILE.wall, y - 2.6, z - 1.8 - 0.6 * dice(i)], fade = k * (1 - rise(18, 26, far))
        soft({ at: mix3(to, from, 0.5), size: r * 1.35, tint: [0.95, 0.86, 0.68], thick: 0.42 * fade, odd: 0, way: [(from[0] - to[0]) / 2, (from[1] - to[1]) / 2, (from[2] - to[2]) / 2], kind: 'shaft' as never })
        for (let n = 0; n < 5; n++) { const u = (dice(i * 9 + n) + s.tick * DT * 0.015 * (1 + dice(n))) % 1, p = mix3(to, from, u); soft({ at: [p[0], p[1] + r * 0.8 * Math.sin(n * 2 + s.tick * 0.004 * (n + 2)), p[2] + r * 0.7 * Math.cos(n * 3 + s.tick * 0.005)], size: 0.035 + 0.03 * dice(n + i), tint: [1, 0.95, 0.82], thick: 0.9 * fade, odd: dice(n) }) }
      }
    },
  })
}
/** Black, with horns longer than himself. He sits on a log and feels who comes; then he thinks better of it. */
function beetle(s: Sink, st: State): void {
  const t = st.tick * DT, far = Math.hypot(st.ride.at[2] - 19, st.ride.at[1] - 43), wakes = 1 - rise(5, 12, far), o: V3 = [PILE.inner + 0.55, laneOn(19) + 2.5 + 0.25 * Math.sin(t * 0.21), 19 + 0.8 * Math.sin(t * 0.13) + 1.1 * wakes]
  // On the wall of logs: his back looks into the gap.
  const f: Frame = { o, x: unit([0, 0.25, 1]), y: [1, 0, 0], z: unit([0, -1, 0.25]) }, black: RGB = [0.06, 0.055, 0.06]
  const lump = (x: number, y: number, r: V3, c: RGB, seed: number): void => stone(s, { ...f, o: place(f, [x, y, 0]) }, r, c, seed, { stuff: ALP.skin, fine: 12, flat: 0 })
  lump(-0.25, 0.22, [0.62, 0.26, 0.3], black, 1)
  lump(0.42, 0.2, [0.22, 0.2, 0.22], black, 2)
  lump(0.68, 0.17, [0.15, 0.14, 0.16], black, 3)
  const limb = (a: V3, b: V3, c: V3, r: number): void => { for (const [p, q] of [[a, b], [b, c]] as const) { const g = between(place(f, p), place(f, q)); pole(s, g.f, { half: g.half, r: [r, r * 0.8], c: black, seed: 1, sides: 5, knots: 0, crook: 0, every: 9, stuff: ALP.skin, end: black }) } }
  for (const k of [1, -1]) {
    for (let i = 0; i < 3; i++) { const go = 0.06 * Math.sin(t * 5 + i * 2 + k) * (Math.cos(t * 0.13) + 2 * wakes); limb([0.4 - i * 0.3, 0.15, k * 0.18], [0.5 - i * 0.42 + go, 0.34, k * 0.48], [0.56 - i * 0.55 + go, 0, k * 0.75], 0.028) }
    const feel = 0.2 * Math.sin(t * (1.2 + 3 * wakes) + k)
    limb([0.78, 0.22, k * 0.07], [1.3, 0.5 + 0.1 * feel, k * (0.45 + feel)], [1.75 - 0.2 * feel, 0.35 + 0.3 * wakes, k * (1 + feel)], 0.02)
  }
}
/** His nest: chewed paper, wool, a scrap of felt to pull over his ears; and under a thimble a crumb, for later. */
function nest(site: Site): void {
  const o = NEST
  for (let part = 0; part < 3; part++) site.draw((s) => {
    const R = 2.25
    for (let i = part * 70; i < part * 70 + 70; i++) {
      // Strips, laid round and round, some sticking out.
      const a = i * 2.39996, ring = dice(i), u = 0.55 + 0.55 * ring, y = 0.12 + 1.05 * Math.sin(clamp((u - 0.5) * 1.7) * Math.PI * 0.62) * (0.75 + 0.35 * dice(i + 3)), at: V3 = [o[0] + Math.cos(a) * R * u, o[1] + y, o[2] + Math.sin(a) * R * u * 0.92]
      const paper = dice(i * 7) > 0.42, c: RGB = paper ? each([0.72, 0.69, 0.6], i, 0.12) : dice(i * 5) > 0.5 ? each([0.55, 0.42, 0.24], i, 0.2) : each([0.62, 0.58, 0.52], i, 0.1), long = 0.5 + 0.7 * dice(i + 9), wide = paper ? 0.09 + 0.08 * dice(i + 2) : 0.03
      const f = turned(at, -a - Math.PI / 2 + 0.9 * (dice(i + 4) - 0.5), 0.5 * (dice(i + 5) - 0.5), 0.35 * (dice(i + 6) - 0.4)), rows = [-1, -0.33, 0.33, 1].map((v): V3[] => [place(f, [v * long, -0.3 * v * v * long * 0.5, wide]), place(f, [v * long, -0.3 * v * v * long * 0.5 + 0.03, 0]), place(f, [v * long, -0.3 * v * v * long * 0.5, -wide])].reverse())
      skin(s, rows, c, paper ? ALP.wool : ALP.straw, false)
      skin(s, rows.map((r) => [...r].reverse()), paler(c, 0.85), paper ? ALP.wool : ALP.straw, false)
    }
  }, { seen: 60 })
  site.draw((s) => {
    // Wool in its middle, and the scrap of felt, half pushed back as he left it this morning.
    const pad = (cx: number, cz: number, rx: number, rz: number, h: number, c: RGB, seed: number): void => skin(s, [0.02, 0.45, 0.8, 1].map((u, i) => Array.from({ length: 14 }, (_, j): V3 => { const a = (j / 14) * Math.PI * 2, k = u * (1 + 0.1 * hills(Math.cos(a) * 2 + seed, Math.sin(a) * 2, 83)); return [cx + Math.cos(a) * rx * k, o[1] + 0.3 + [h, h * 0.92, h * 0.6, 0][i]!, cz + Math.sin(a) * rz * k] })), c, ALP.wool)
    pad(o[0], o[2], 1.45, 1.3, 0.28, [0.7, 0.67, 0.6], 1)
    pad(o[0] - 0.75, o[2] - 0.1, 0.5, 0.75, 0.55, [0.76, 0.74, 0.69], 2)
    const felt = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j): V3 => { const [u, v] = [i / 7, j / 7 - 0.5]; return [o[0] - 0.05 + u * 1.75, o[1] + 0.66 + 0.16 * Math.sin(u * 7 + v * 3) * (0.4 + u * 0.4) + (u > 0.75 ? (u - 0.75) * 1.6 : 0) - 1.1 * v * v * 0.6 + (u < 0.2 ? 0.14 * Math.sin((0.2 - u) * 14) : 0), o[2] + v * 2.3 + 0.1 * Math.sin(u * 5)] }))
    skin(s, felt.map((r) => [...r]), (_, j) => (j === 0 || j === 6 ? [0.5, 0.13, 0.1] : [0.34, 0.37, 0.4]), ALP.wool, false)
    skin(s, felt.map((r) => [...r].reverse()), [0.28, 0.3, 0.33], ALP.wool, false)
    // A cork to put things on, and on it the thimble. One sees the crumb through nothing: it stands a little askew.
    const c: V3 = [-43.35, o[1], PILE.north + 3.6], can = (all: readonly (readonly [y: number, r: number])[], at: V3, col: RGB, stuff: number, lean = 0): void => skin(s, all.map(([y, r]) => Array.from({ length: 16 }, (_, j): V3 => { const a = -(j / 16) * Math.PI * 2; return [at[0] + Math.cos(a) * r + y * lean, at[1] + y + (Math.cos(a) * r * lean), at[2] + Math.sin(a) * r] })), col, stuff)
    can([[0, 0.62], [0.06, 0.66], [0.72, 0.6], [0.78, 0.55], [0.78, 0.01]], c, [0.58, 0.42, 0.28], ALP.beam)
    can([[0, 0.29], [0.04, 0.3], [0.08, 0.27], [0.34, 0.24], [0.44, 0.19], [0.48, 0.01]], [c[0] + 0.06, c[1] + 0.84, c[2]], [0.62, 0.6, 0.56], ALP.tin, 0.24)
    stone(s, turned([c[0] - 0.22, c[1] + 0.86, c[2] + 0.12], 1), [0.13, 0.1, 0.11], [0.8, 0.62, 0.2], 9, { stuff: ALP.skin, fine: 9 })
  }, { seen: 60 })
}
function* resin(site: Site): Generator<void, void, void> {
  site.draw((s) => {
    // On the ends of the logs, each where that one ends: at one depth for all of them half had hung in the air (a stranger, 2027-01-02).
    const logs = outer().filter(({ o: [, y, z] }) => z > -2 && z < 43 && [laneUp(z), laneOn(z)].some((low) => y > low + 0.9 && y < low + 4.6))
    for (let i = 0; i < 30; i++) {
      const { o, w, h, long } = logs[Math.floor(dice(i * 3 + 1) * logs.length)]!, x = o[0] + long / 2 + 0.02, y = o[1] + 0.5 * h * (dice(i + 5) - 0.6), z = o[2] + w * (dice(i + 7) - 0.5), r = 0.05 + 0.08 * dice(i + 9)
      // A drop that has run, and stopped.
      stone(s, turned([x, y, z], 0), [r * 0.7, r * 1.2, r], [0.5, 0.26, 0.05], i, { stuff: ALP.resin, fine: 12, flat: 0 })
      stone(s, turned([x, y + r * 2.2, z], 0), [r * 0.3, r * 2, r * 0.4], [0.48, 0.26, 0.06], i + 3, { stuff: ALP.resin, fine: 8, flat: 0 })
    }
    // Cobwebs in two corners, old ones.
    for (const [x, y, z, k] of [[PILE.wall + 0.1, laneUp(33) + 4.6, 33, 1], [PILE.inner + 0.3, laneOn(12) + 4.4, 12, -1]] as const) for (let i = 0; i < 6; i++) { const a = (i / 5) * 1.5, b: V3 = [x - k * Math.cos(a) * 1.9, y + 0.3 - Math.sin(a) * 1.8, z], g = between([x, y + 0.4, z], b); if (g.half > 0.1) pole(s, g.f, { half: g.half, r: [0.012, 0.012], c: [0.7, 0.72, 0.75], seed: i, sides: 3, knots: 0, crook: 0, every: 9 }) }
  }, { seen: 60 })
  yield
}
/** Where it is split: the block with the axe in it, wood that is not stacked yet, and all the chips, in which one lands softly. */
export const CHIPS = { x: -63, z: 17, rx: 8.5, rz: 13, high: 3.4 } as const
function* yard(site: Site): Generator<void, void, void> {
  const { x, z, rx, rz, high } = CHIPS, top = (u: number, a: number): number => high * (1 - u ** 1.7) + 0.35 * hills(Math.cos(a) * u * 5, Math.sin(a) * u * 5, 85)
  const heap = (s: Sink, rings: number, sides: number): void => skin(s, Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: sides }, (_, j): V3 => { const u = i / rings, a = (j / sides) * Math.PI * 2, px = x + Math.cos(a) * u * rx, pz = z + Math.sin(a) * u * rz; return [px, site.land(px, pz) - 0.3 + Math.max(0, top(u, a)), pz] })), (i, j) => each([0.6, 0.48, 0.32], i * 40 + j, 0.14), ALP.straw)
  site.draw((s) => heap(s, 7, 22), { seen: 500 })
  site.draw((s) => heap(s, 4, 12), { solid: 'only', floor: 'cloud' })
  yield
  for (let part = 0; part < 3; part++) {
    site.draw((s) => {
      for (let i = part * 130; i < part * 130 + 130; i++) {
        const a = i * 2.39996, u = Math.sqrt(dice(i)) * 1.25, px = x + Math.cos(a) * u * rx, pz = z + Math.sin(a) * u * rz, y = site.land(px, pz) + Math.max(0, u < 1 ? top(u, a) - 0.3 : 0) + 0.05
        hewn(s, turned([px, y + 0.05, pz], dice(i + 1) * 6, 0.7 * (dice(i + 2) - 0.5), 0.7 * (dice(i + 3) - 0.5)), { half: [0.35 + 0.6 * dice(i + 4), 0.05, 0.16 + 0.22 * dice(i + 5)], c: each([0.7, 0.56, 0.38], i, 0.2), seed: i, e: 0.02, rough: 0.04, every: 0.9, bow: 0.14 * dice(i + 6), stuff: ALP.cut })
      }
    }, { seen: 130 })
    yield
  }
  // The block, and the axe.
  const b: V3 = [-66, site.land(-66, 34), 34]
  once(site, 'block', [b[0], b[1] + 3.4, b[2]], 0, Math.PI / 2, (s) => {
    const rows = [[-0.5, 4.7], [0.5, 4], [5, 3.6], [6.7, 3.65]].map(([y, r]) => Array.from({ length: 16 }, (_, j): V3 => { const a = -(j / 16) * Math.PI * 2, k = r! * (1 + 0.07 * Math.sin(a * 5) + 0.05 * hills(j, y!, 86)); return [b[0] + Math.cos(a) * k, b[1] + y!, b[2] + Math.sin(a) * k] }))
    skin(s, rows, BARK, ALP.bark)
    cap(s, rows[3]!, [0, 1, 0], CUT, ALP.cut)
  }, { solid: true, floor: 'wood', seen: 400 })
  const grip = between([b[0] - 0.7, b[1] + 7.6, b[2] + 0.2], [b[0] - 11, b[1] + 13.6, b[2] + 1.6])
  once(site, 'axe', grip.f.o, grip.yaw, grip.roll, (s) => {
    hewn(s, grip.f, { half: [grip.half, 0.42, 0.24], c: [0.6, 0.47, 0.31], seed: 5, e: 0.14, rough: 0.02, bow: 0.35, every: 1.6, end: CUT })
    const h: Frame = { ...grip.f, o: place(grip.f, [-grip.half + 0.4, 0, 0]) }, blade = (y: number, w: number, t: number): V3[] => [place(h, [w, y, t]), place(h, [w, y, -t]), place(h, [-w, y, -t]), place(h, [-w, y, t])]
    skin(s, [blade(-2.9, 1.55, 0.02), blade(-1.9, 1.3, 0.16), blade(-0.6, 0.75, 0.42), blade(0.9, 0.72, 0.46)], (i) => (i ? [0.24, 0.235, 0.23] : [0.6, 0.6, 0.6]), ALP.iron)
    cap(s, blade(0.9, 0.72, 0.46), h.y, [0.27, 0.26, 0.25], ALP.iron)
  }, { solid: true, floor: 'metal', seen: 400 })
  // What he has split today and not stacked.
  const loose: Log[] = Array.from({ length: 26 }, (_, i): Log => { const px = -57.5 - 6 * dice(i), pz = 36.5 + (dice(i + 3) - 0.5) * 9 - (i > 17 ? 30 : 0); return { o: [px, site.land(px, pz) + 0.75 + (i % 5 === 0 ? 1.3 : 0), pz], w: 0.85, h: 0.8, long: 3.9, seed: 7000 + i, grey: 0.05 } })
  for (const l of loose) site.put({ id: 'hut.log', seen: 260, floor: 'wood', solid: (s) => hewn(s, turned([0, 0, 0], 0), { half: [1.9, 0.6, 0.65], c: GREY, seed: 1, every: 9, rough: 0 }), draw: (s) => log(s, turned([0, 0, 0], 0), { ...l, o: [0, 0, 0] }) }, l.o[0], l.o[2], { y: l.o[1], abs: true, yaw: dice(l.seed) * 6.28 })
  yield
}
export function* pile(site: Site): Generator<void, void, void> {
  yield* outside(site)
  yield* closed(site)
  yield* lanes(site)
  life(site)
  nest(site)
  yield
  yield* resin(site)
  yield* yard(site)
}
