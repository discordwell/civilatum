import { add, cross, dice, mix3, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, mix, rise } from '../../../land/noise'
import { DT, G } from '../../../ride/tuning'
import { say } from '../../../ride/moments'
import type { Site, State } from '../../../types'
import { bell } from '../../bells'
import { ALP } from '../../stuff'
import { barked } from './bark'
import { skin } from './net'
import { catches, hangsAt } from './web'

// A young larch that last winter's snow has bent down to the ground, and it is still under tension. Whoever rides out along it has it bend lower; at its tip hangs the bell. Ring it, or stop there for too long, and it lets go: up he flies, and there is
// only one thing in the wood that could catch somebody (web.ts).

export const LARCH = 'wood.larch'
/** Where it grows, on the way up; which way it has been bent; how long it is; how thick at its foot and at its tip. */
const FOOT = { x: -117, z: -226 }, WAY: V3 = unit([-19, 0, 40]), LONG = 45, THICK = [0.72, 0.15] as const, N = 26
/** How far his weight presses it down, at its tip; and how high its foot stands out of the ground. */
const GIVES = 2.5, OUT = 0.55
/** Ticks he may stand still out there; for how long it holds its breath before it throws; seconds he flies; and after so many it begins to sink back. */
const MOUNTS = 26, PATIENCE = 55, LAUGHS = 92, BREATH = 9, FLIES = 1.72, RESTS = 11

/** How it goes on at each part of its length, in radians over the level: bent down as it is, and let go. */
const bent = (u: number): number => 0.3 - 0.66 * u ** 1.15
const free = (u: number): number => 0.34 + 0.62 * rise(0, 0.75, u)
const shape = (angle: (u: number) => number): readonly (readonly [out: number, up: number])[] => {
  const all: [number, number][] = [[0, 0]]
  for (let i = 1; i <= N; i++) { const a = angle((i - 0.5) / N), [x, y] = all[i - 1]!; all.push([x + (Math.cos(a) * LONG) / N, y + (Math.sin(a) * LONG) / N]) }
  return all
}
const BENT = shape(bent), FREE = shape(free)
/** So far down it is pressed at the place where he stands, \`u\` of the way out; and what that does to every other place. */
const press = (u: number): number => GIVES * u ** 2.3
const under = (v: number, u: number): number => (u < 0.02 ? 0 : v < u ? press(u) * (v / u) ** 2 * (1.5 - 0.5 * (v / u)) : press(u) * (1 + 1.5 * (v - u) / u))
const thick = (u: number): number => mix(THICK[0], THICK[1], u ** 0.8)

export interface Bent { /** 1 bent down, 0 let go; how fast. */ b: number; v: number; still: number; /** The tick at which it let go, and at which he began to get on. */ let: number; on: number; from: V3; yaw: number; does: 'waits' | 'mounts' | 'throws' }
/** Its middle line now: with him on it, \`u\` of the way out. */
const lineOf = (foot: V3, b: number, u: number): V3[] => BENT.map(([x, y], i) => { const [p, q] = FREE[i]!; return add(add(foot, WAY, mix(p, x, b)), [0, 1, 0], mix(q, y, b) - under(i / N, u) * b) })
const riding = (s: State): number => (s.rail?.id === LARCH ? clamp(s.rail.along / LONG) : 0)
/** The bell hangs a little before its end: whoever rings it is still on it. */
const HANGS = Math.round(N * 0.9)
const bellAt = (foot: V3, me: Bent | undefined, s: State): V3 => add(lineOf(foot, me?.b ?? 1, riding(s))[HANGS]!, [0, -1, 0], 0.1)

const GREEN: RGB = [0.42, 0.56, 0.2], YOUNG: RGB = [0.6, 0.7, 0.28]
function draw(s: Sink, line: readonly V3[], shake: number): void {
  const side: V3 = cross(WAY, [0, 1, 0]), way = (i: number): V3 => unit(sub(line[Math.min(N, i + 1)]!, line[Math.max(0, i - 1)]!))
  skin(s, {
    cols: 12, rows: Array.from({ length: N + 1 }, (_, i) => i), round: true, stuff: ALP.spruce,
    at: (u, i) => { const a = u * 2 * Math.PI + Math.PI / 2, t = way(i), y = unit(cross(side, t)), r = thick(i / N) * (i ? 1 : 1.5); return add(add(line[i]!, side, Math.cos(a) * r), y, Math.sin(a) * r) },
    paint: (u, i) => barked(u * 5, (i / N) * LONG + 3, i < 3 ? 0.55 : 0.08),
  })
  // Its twigs hang to both sides, each with tufts, soft and light as nothing else in the wood is.
  for (let i = 3; i <= N; i++) for (let k = 0; k < 2; k++) {
    const n = i * 2 + k, e = k ? 1 : -1, u = i / N, long = mix(5.2, 1.5, u) * mix(0.7, 1.15, dice(n)), t = way(i), o = line[i]!, up = unit(cross(side, t))
    // Bent down as it is, what was its back is on top, and there they stand up; one rides between them.
    const out = unit(add(add(mul(side, e), t, 0.5), up, 0.12 - 0.5 * dice(n + 5))), at = (v: number): V3 => add(add(o, out, thick(u) + v * long), [0, -1, 0], 0.32 * long * v * v + shake * v * Math.sin(n * 1.7) * 0.4)
    let last = at(0)
    for (let j = 1; j <= 4; j++) {
      const p = at(j / 4), r = 0.09 * (1.15 - j / 4), x = unit(cross(sub(p, last), [0, 1, 0]))
      s.quad(add(last, x, -r), add(last, x, r), add(p, x, r), add(p, x, -r), [0, 1, 0], [0.46, 0.36, 0.25], ALP.split)
      last = p
    }
    for (let j = 1; j <= 6; j++) tuft(s, at(j / 6.2), out, 0.62 * mix(0.8, 1.2, dice(n * 7 + j)), n * 7 + j)
  }
  for (let j = 0; j < 5; j++) tuft(s, add(line[N]!, way(N), j * 0.5), way(N), 0.6, 900 + j)
}
/** A tuft: a dozen soft needles out of one point. */
function tuft(s: Sink, o: V3, along: V3, long: number, seed: number): void {
  s.room(11 * 3)
  const x = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(x, along)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + seed, q = 0.35 + 0.65 * dice(seed + i * 3), d = unit(add(add(mul(along, 1.1 - q * 1.3), x, Math.cos(a) * q), y, Math.sin(a) * q)), w = mul(unit(cross(d, [0.3, 1, 0.2])), 0.045), tip = add(o, d, long * (0.75 + 0.4 * dice(seed + i))), n = unit(cross(w, d)), c = mix3(GREEN, YOUNG, dice(seed * 3 + i))
    s.corner(...sub(o, w), ...n, mul(c, 0.7), ALP.tuft)
    s.corner(...add(o, w), ...n, mul(c, 0.7), ALP.tuft)
    s.corner(...tip, ...n, c, ALP.tuft)
  }
}

export function larch(site: Site): void {
  const foot: V3 = [FOOT.x, site.land(FOOT.x, FOOT.z) + OUT - THICK[0], FOOT.z]
  // What he rolls on is where it is once he is there: the loaded line, on its back.
  const road = BENT.map(([x, y], i): V3 => { const u = i / N, t = bent(u); return add(add(foot, WAY, x - Math.sin(t) * thick(u)), [0, 1, 0], y - press(u) + Math.cos(t) * thick(u)) })
  site.rail({ id: LARCH, kind: 'wire', points: [add(add(road[0]!, WAY, -1.2), [0, 1, 0], -0.42), ...road.filter((_, i) => i % 2 === 0)], reach: 2.6, keen: 0.34, floor: 'wood' })
  site.actor<Bent>({
    id: LARCH, at: add(foot, WAY, LONG / 2), wakes: 150, seen: 420,
    begin: () => ({ b: 1, v: 0, still: 0, let: 0, on: 0, from: [0, 0, 0], yaw: 0, does: 'waits' }),
    step(me, s) {
      const { ride } = s
      const since = (s.tick - me.let) * DT
      // A spring that is wound up; let go it swings about its middle, and in its own time it lies down again.
      const to = me.let && since < RESTS ? 0.12 : 1, stiff = me.let && since < RESTS ? 46 : 1.1, damp = me.let && since < RESTS ? 1.5 : 2.1
      if (!(me.let && s.tick - me.let < BREATH)) { me.v += (-stiff * (me.b - to) - damp * me.v) * DT; me.b += me.v * DT }
      if (me.does === 'mounts') {
        // Whoever comes up to its foot from below has to turn round for it: he does it in one swing, up onto its back.
        if (ride.kind !== 'wheel' || s.held !== LARCH) { me.does = 'waits'; return }
        const u = clamp((s.tick - me.on) / MOUNTS), goal = Math.atan2(-WAY[2], WAY[0]), turn = goal - me.yaw
        ride.at = [mix(me.from[0], road[0]![0], u), mix(me.from[1], road[0]![1], u) + 0.7 * Math.sin(Math.PI * u), mix(me.from[2], road[0]![2], u)]
        ride.yaw = me.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * rise(0, 1, u)
        ride.v = ride.vy = ride.side = 0
        ride.up = [0, 1, 0]
        if (u >= 1) { s.held = null; s.rail = { id: LARCH, along: 1.3, v: 1.4, back: false, since: s.tick, off: [0, 0, 0] }; me.does = 'waits'; say(s, 'rail', 1, ride.at, 1, LARCH) }
        return
      }
      if (me.does === 'throws') {
        if (ride.kind !== 'wheel' || s.held !== LARCH) { me.does = 'waits'; return }
        const t = s.tick - me.let - BREATH, goal = hangsAt(), u = clamp((t * DT) / FLIES)
        if (t <= 0) ride.at = [me.from[0], me.from[1] - 0.45 * Math.sin((Math.PI / 2) * (1 + t / BREATH)), me.from[2]]
        else {
          const up = (goal[1] - me.from[1]) / FLIES + (G * FLIES) / 2
          ride.at = [mix(me.from[0], goal[0], u), me.from[1] - 0.45 * (1 - u) + up * u * FLIES - (G * (u * FLIES) ** 2) / 2, mix(me.from[2], goal[2], u)]
          const turn = Math.atan2(me.from[2] - goal[2], goal[0] - me.from[0]) - me.yaw
          ride.yaw = me.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * rise(0, 0.3, u)
          ride.turn += 9 * DT
          ride.air = t
          ride.lean = 0.25 * Math.sin(u * 7)
        }
        ride.up = [0, 1, 0]
        ride.v = ride.vy = ride.side = 0
        if (u >= 1) { me.does = 'waits'; catches(s) }
        return
      }
      const u = riding(s)
      if (!u) {
        me.still = 0
        const [x, y, z] = ride.at
        if (ride.kind === 'wheel' && !s.held && !s.rail && !s.fall && !ride.air && s.input.drive > 0 && ride.v < 9.5 && Math.hypot(x - foot[0], z - foot[2]) < 3.2 && Math.abs(y - foot[1]) < 2.5 && (!me.on || s.tick - me.on > 260) && (!me.let || s.tick - me.let > 900)) {
          Object.assign(me, { does: 'mounts', on: s.tick, from: ride.at, yaw: ride.yaw })
          s.held = LARCH
          say(s, 'hop', 1, ride.at, 0.6)
        }
        return
      }
      // Its twigs brush against him: the farther out the slower.
      s.rail!.v = Math.min(s.rail!.v, mix(6.4, 3.1, rise(0.5, 0.92, u)))
      // And he knows how to get up it.
      if (s.input.drive > 0 && u < 0.5) s.rail!.v += (4.9 - s.rail!.v) * 0.03
      // It has rung: he looks down at it and laughs, and it holds its breath with him. And then it lets go. One that has rung before throws him at once.
      const rung = u > 0.7 ? s.moments.find((m) => m.kind === 'bell' && m.what === 'wood' && s.tick - m.tick < LAUGHS + 8) : undefined, after = rung ? s.tick - rung.tick : 0, waits = rung && rung.weight > 3 ? LAUGHS : 4
      if (rung && after < waits) s.rail!.v *= 0.86
      me.still = !rung && Math.abs(s.rail!.v) < 0.4 && u > 0.45 ? me.still + 1 : 0
      if (s.tick % 34 === 0 && Math.abs(s.rail!.v) > 0.5) say(s, 'creak', 1, ride.at, 0.3 + 0.5 * u)
      if ((me.still < PATIENCE && !(rung && after > waits)) || ride.kind !== 'wheel') return
      Object.assign(me, { let: s.tick, from: ride.at, yaw: ride.yaw, does: 'throws', still: 0, v: 0 })
      s.rail = null
      s.held = LARCH
      s.act = { kind: 'fly', tick: s.tick + BREATH }
      say(s, 'larch', 4, ride.at, 1)
    },
    draw(me, sink, s) { draw(sink, lineOf(foot, me.b, riding(s)), clamp(Math.abs(me.v) * 0.25)) },
    where: () => add(foot, WAY, LONG / 2),
  })
  bell(site, { id: 'wood', at: bellAt(foot, undefined, { rail: null } as State), note: 1, on: (s) => ({ at: bellAt(foot, s.cast[LARCH] as Bent | undefined, s), yaw: 0 }) })
}
