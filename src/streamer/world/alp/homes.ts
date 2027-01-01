import { add, ball, cross, dice, Sink, smooth, sub, tube, turned, unit, type Frame, type RGB, type Ring, type V3 } from '../../deadwatch/ending/mesh'
import { FEAST, goalOf, liftsOf, meOf, type LiftActor } from '../isle/lift'
import { boxOf, holds, type Drawn } from '../land/kept'
import { pileOf } from '../isle/pile'
import { heart } from '../ride/fall'
import { along } from '../ride/frame'
import { lastSeen } from '../ride/lent'
import { waterAt } from '../ride/water'
import { heightAt } from '../solid'
import type { Actor, Cone, Shot, Site, State, World } from '../types'
import { Soft } from './folk/kit'
import { seenAt } from './folk/staged'
import type { GuestActor } from './guest'
import { slice, string, type Want } from './slice'
import { ALP } from './stuff'

// Somebody is home. The sun falls on the two of them, a twig comes up beside his door and bends over it, and on that his slice hangs from now on and turns in the wind; round it daisies open one after the other. All of it stays for good: so one sees from afar who lives where, and nobody has written it anywhere.

const wants = (a: LiftActor): Want | null => (a as Partial<GuestActor>).guest?.wants ?? null
/** Seconds after he is there: the twig comes up, his slice hangs, the first daisy opens, from one to the next, and after which nothing grows any more. */
const T = { twig: 0.25, up: 0.9, hangs: 0.95, blooms: 1.2, each: 0.13, rests: 6 } as const
const MANY = 13
/** From its middle to the bark, in metres; and at most a third of what his wheel is beside it in the picture, when he rides past: it is a thing by the way, and he is what one looks at (an art director, 2027-01-01). */
const LARGE = 0.46, WHEEL = 2.6
/** Somebody's face: so large, in metres, with room round it, so that twig and slice are gone before they are there; and so soon they go. */
const FACE = 1.15, GOES = 15
/** Is that before somebody's face, in the picture? */
function before(shot: Shot, at: V3, r: number, face: V3, room: number): boolean {
  const p = shot.see(at), q = shot.see(face), all = shot.h / (2 * Math.tan(shot.wide / 2))
  return !!p && !!q && p.far < q.far + 0.5 && Math.hypot(p.x - q.x, p.y - q.y) < (r * all) / p.far + (room * all) / q.far
}

/** A daisy: a stalk, thin white petals that open, a yellow heart. As high as he is. */
function daisy(sink: Sink, foot: V3, high: number, open: number, seed: number, t: number): void {
  const lean = 0.18 * Math.sin(seed * 2.1) + 0.03 * Math.sin(t * 1.4 + seed), way = seed * 2.4, top: V3 = [foot[0] + Math.cos(way) * lean * high, foot[1] + high, foot[2] + Math.sin(way) * lean * high], mid: V3 = [foot[0] + Math.cos(way) * lean * high * 0.3, foot[1] + high * 0.55, foot[2] + Math.sin(way) * lean * high * 0.3]
  tube(sink, [foot, mid, top].map((o, i): Ring => ({ o, x: [1, 0, 0], z: [0, 0, 1], rx: 0.045 - i * 0.007, rz: 0.045 - i * 0.007 })), { c: [0.32, 0.48, 0.17], stuff: ALP.stalk, segs: 6, caps: false })
  const y = unit([Math.cos(way) * 0.3, 1, Math.sin(way) * 0.3]), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), n = 15, long = 0.42, up = (1 - open) * 1.35 + 0.1
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, d: V3 = [x[0] * Math.cos(a) + z[0] * Math.sin(a), x[1] * Math.cos(a) + z[1] * Math.sin(a), x[2] * Math.cos(a) + z[2] * Math.sin(a)], side = cross(y, d), e = up + 0.12 * Math.sin(i * 2.7 + seed)
    const p = (u: number, w: number): V3 => add(add(add(top, d, 0.08 + long * u * Math.cos(e) * (0.4 + 0.6 * open)), y, 0.03 + long * u * Math.sin(e) - 0.07 * u * u * open), side, w), nrm = unit(add([y[0] * Math.cos(e), y[1] * Math.cos(e), y[2] * Math.cos(e)], d, -Math.sin(e))), low: V3 = [-nrm[0], -nrm[1], -nrm[2]], c: RGB = [0.78, 0.77, 0.75]
    const [a1, b1, a2, b2, a3, b3] = [p(0, -0.02), p(0, 0.02), p(0.6, -0.062), p(0.6, 0.062), p(1, -0.03), p(1, 0.03)]
    sink.quad(a1, b1, b2, a2, nrm, c, ALP.petal); sink.quad(a2, b2, b3, a3, nrm, c, ALP.petal); sink.quad(a2, b2, b1, a1, low, c, ALP.petal); sink.quad(a3, b3, b2, a2, low, c, ALP.petal)
  }
  ball(sink, { o: add(top, y, 0.035), x, y, z }, [0.13, 0.075, 0.13], [0.8, 0.58, 0.08], ALP.petal, 10)
}

/** The twig: out of the ground beside his door, and over it. Its end, for the string. */
function twig(sink: Sink, foot: V3, over: V3, grown: number): V3 {
  const n = 12, way = sub(over, foot), at = (u: number): V3 => [foot[0] + way[0] * u ** 1.7, foot[1] + way[1] * Math.sin((u * Math.PI) / 2) * (1 + 0.1 * Math.sin(u * Math.PI)), foot[2] + way[2] * u ** 1.7], all = Array.from({ length: n + 1 }, (_, i) => at((i / n) * grown))
  tube(sink, all.map((o, i): Ring => { const t = unit(sub(all[Math.min(n, i + 1)]!, all[Math.max(0, i - 1)]!)), x = unit(cross(t, [0.3, 0.1, 1])); return { o, x, z: cross(x, t), rx: 0.085 - 0.055 * (i / n), rz: 0.085 - 0.055 * (i / n) } }), { c: [0.36, 0.26, 0.17], stuff: ALP.bark, segs: 7 })
  // Leaves in pairs, small towards its end.
  for (let i = 3; i < n; i += 2) for (const k of [-1, 1]) {
    const u = (i / n) * grown, o = at(u), t = unit(sub(at(Math.min(1, u + 0.02)), o)), side = unit(cross(t, [0, 1, 0.2])), d = unit(add(add([0, 0, 0], side, k), t, 0.9)), l = 0.46 * (1 - 0.45 * u) * grown, w = cross(d, unit(cross(side, t))), nrm = unit(cross(d, w)), up: V3 = nrm[1] < 0 ? [-nrm[0], -nrm[1], -nrm[2]] : nrm, low: V3 = [-up[0], -up[1], -up[2]], c: RGB = [0.34, 0.52, 0.16]
    const [a, b, e, f] = [o, add(add(o, d, l * 0.5), w, l * 0.24), add(o, d, l), add(add(o, d, l * 0.5), w, -l * 0.24)]
    sink.quad(a, b, e, f, up, c, ALP.leaf); sink.quad(f, e, b, a, low, c, ALP.leaf)
  }
  return all[n]!
}

/** For each who is home: from which side one saw it when he came, and where the twig comes up: behind him and away from the mouse, for before him it would stand before their faces. Two angles on the map, and they stay as they are. */
type Homes = Record<string, readonly [from: number, twig: number]>
const angle = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
/** Where it comes up, and where its end hangs. */
function doorOf(w: World, a: LiftActor, home: V3, twig: number): { foot: V3; over: V3 } {
  const wide = Math.max(1.5, a.lift.reach ?? 0) + 0.6, x = home[0] + Math.cos(twig) * wide, z = home[2] - Math.sin(twig) * wide, y = w.solid.under(x, home[1] + 1.5, z)?.y
  return { foot: [x, (y !== undefined && Math.abs(y - home[1]) < 1.4 ? y : home[1]) - 0.1, z], over: [home[0] + (x - home[0]) * 0.55, home[1] + Math.max(a.lift.room ?? 0, a.lift.tall) + 2.2, home[2] + (z - home[2]) * 0.55] }
}

/** The daisies, `t` seconds after he is there. */
function grows(sink: Sink, w: World, a: LiftActor, home: V3, from: number, t: number, now: number): void {
  for (let i = 0; i < MANY; i++) {
    const q = (n: number): number => dice(a.id.charCodeAt(1) * 31 + i * 5 + n), b = -from + 0.95 + ((i + q(1) * 0.7) / MANY) * (Math.PI * 2 - 1.9), far = (a.lift.reach ?? 1) + 1.4 + q(2) * 1.6, x = home[0] + Math.cos(b) * far, z = home[2] + Math.sin(b) * far, open = smooth((t - T.blooms - i * T.each) / 0.55)
    // (Round the frog's place is his pond, and none of them grows up out of that.)
    if (open > 0.02 && (waterAt(w, x, z) ?? -Infinity) < heightAt(w.land, x, z)) daisy(sink, [x, heightAt(w.land, x, z) - 0.05, z], (0.75 + q(3) * 0.7) * (0.5 + 0.5 * open), open, i + a.id.length, now)
  }
}
/** Once all of it has grown it is one drawing that lies on the graphics card (land/kept.ts), and costs nothing any more: the daisies, and the twig. */
const rested = new WeakMap<State, Map<string, Drawn>>(), desk = new Sink()
function rests(sink: Sink, s: State, id: string, draws: (sink: Sink) => void): void {
  let all = rested.get(s)
  if (!all) rested.set(s, (all = new Map()))
  let had = all.get(id)
  if (!had) {
    desk.clear()
    draws(desk)
    const data = desk.data.slice(0, desk.n)
    all.set(id, (had = { data, n: data.length, made: 1, tick: s.tick, every: 1, soft: [], ...boxOf(data, 0, data.length) }))
  }
  holds(sink, had)
}
/** Everybody's face, and how much room there is round it, in metres: his, those of whoever rides along, the jackdaw's, and that of whoever lives here. */
function faces(w: World, s: State, a: LiftActor, home: V3): (readonly [V3, number])[] {
  const his: V3 = s.fall ? heart(s) : along(s, 3.05), daw = seenAt(s)
  return [[his, FACE], ...pileOf(w, s).map(({ a: { lift }, me }) => [add(me.at, [0, 1, 0], lift.tall * 0.7), 0.7] as const), ...(daw ? [[add(daw, [0, 1, 0], 0.7), 0.9] as const] : []), [add(home, [0, 1, 0], a.lift.tall * 0.7), a.lift.tall * 0.3]]
}

export function welcomes(site: Site): void {
  const those = (w: World, s: State): { a: LiftActor; t: number }[] => liftsOf(w).flatMap((a) => { const me = meOf(s, a.id); return me?.does === 'there' ? [{ a, t: me.got === undefined ? 1e3 : (s.tick - me.since) / 60 }] : [] })
  let world: World | null = null
  const actor: Actor<Homes> = {
    id: 'alp.homes', at: [0, 0, 0], wakes: 1e4, seen: 1e4, roams: true,
    begin: () => ({}),
    step(me, s, w) {
      world = w
      for (const { a, t } of those(w, s)) {
        const home = me[a.id] || t < T.twig ? null : goalOf(w, a.lift, s), eye = t < FEAST ? lastSeen(s)?.at : undefined
        if (!home) continue
        const from = eye ? angle(home, eye) : a.id.charCodeAt(0) * 2.4
        const side = Math.sin(angle(home, s.ride.at) - from) > 0 ? -1 : 1
        // Where nothing stands and one sees it from there: in the garden it had come up in the basket.
        const free = (twig: number): boolean => { const { foot, over } = doorOf(w, a, home, twig); return [foot, over].every(([x, , z]) => (w.solid.under(x, home[1] + 14, z)?.y ?? 99) < home[1] + 1.4) && !w.solid.touch(over, 0.8).length && (!eye || !w.solid.ray(eye, over)) }
        me[a.id] = [from, from + side * ([2.4, 2.8, 2, 3.14, -2.8, -2.4, -2, 1.6].find((k) => free(from + side * k)) ?? 2.4)]
      }
    },
    // The sun is on the two of them.
    lights: (_me, s): Cone[] => (world ? those(world, s) : []).flatMap(({ a, t }) => {
      const k = Math.min(1, t * 1.6, (FEAST + 0.6 - t) * 1.1), home = k > 0 && goalOf(world!, a.lift, s)
      return home ? [{ at: home, r: 3.4 + (a.lift.reach ?? 1) * 0.5, high: 15, hue: [2.6 * k, 2 * k, 1.2 * k], air: 0.34 * k }] : []
    }),
    draw(me, sink, s, shot, w) {
      for (const { a, t } of those(w, s)) {
        const his = me[a.id], home = goalOf(w, a.lift, s), want = wants(a)
        if (!his || !home || Math.hypot(home[0] - shot.at[0], home[2] - shot.at[2]) > 130) continue
        const [from, turn] = his, door = doorOf(w, a, home, turn), now = s.tick / 60, { foot, over } = door
        if (t > T.rests) rests(sink, s, a.id, (to) => grows(to, w, a, home, from, T.rests, 0))
        else grows(sink, w, a, home, from, t, now)
        // Before a face there is neither twig nor slice: it ducks as he comes past behind it, and comes up again.
        const r = Math.min(LARGE, (WHEEL / 6) * (Math.hypot(...sub(over, shot.at)) / Math.max(1, Math.hypot(...sub(s.ride.at, shot.at))))), all = faces(w, s, a, home), hangs: V3 = [over[0], over[1] - 0.75 - r, over[2]]
        const ducks = Soft.of(his, now).to('ducks', all.some(([face, room]) => before(shot, hangs, r, face, room) || [0.25, 0.5, 0.75, 1].some((u) => before(shot, [foot[0] + (over[0] - foot[0]) * u ** 1.7, foot[1] + (over[1] - foot[1]) * Math.sin((u * Math.PI) / 2), foot[2] + (over[2] - foot[2]) * u ** 1.7], 0.15, face, room))) ? 1 : 0, GOES)
        const grown = smooth((t - T.twig) / T.up) * (1 - ducks)
        if (grown < 0.03) continue
        if (grown > 0.995 && t > T.rests) rests(sink, s, `${a.id} twig`, (to) => twig(to, foot, over, 1))
        const end = grown > 0.995 && t > T.rests ? over : twig(sink, foot, over, grown), there = smooth(grown * 1.6 - 0.6)
        if (!want || t < T.hangs || there < 0.03) continue
        const fell = 1 - Math.exp(-(t - T.hangs) * 6), seed = a.id.length, spin = 0.45 * Math.sin(now * 0.7 + seed) + 0.2 * Math.sin(now * 1.3 + seed * 2) + 2 * Math.PI * Math.exp(-(t - T.hangs) * 4), f: Frame = turned([end[0], end[1] - 0.25 - (r + 0.5) * fell * there, end[2]], from + Math.PI / 2 + spin, 0, 0.06 * Math.sin(now * 1.9 + seed))
        slice(sink, f, want, r * there, true)
        string(sink, end, end, f, r * there)
      }
    },
  }
  site.actor(actor)
}
