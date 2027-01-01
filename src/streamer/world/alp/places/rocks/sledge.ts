import { add, along, box, cross, dice, mix3, sub, tube, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, mix, rise } from '../../../land/noise'
import { flake, smoke } from '../../../isle/pocket/smoke'
import { gentle } from '../../../ride/flow'
import { say } from '../../../ride/moments'
import { lineOf, onLine } from '../../../ride/rails'
import { wrap } from '../../../ride/tuning'
import type { Body, Many, Prop, Rail, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { MOUND, RUNS, SLATS, type Ground } from './plan'

// A child's sledge that somebody has left up there in March. Whoever rolls onto it goes: over the lip, round through the powder, over the marmots, and out over the turf as far as it goes.

/** Where on its way (metres) it leaves the ground over the marmots' mound, where it comes down again, and where it digs itself in; from there on he goes on alone. */
export const LEAPS = RUNS.near(MOUND.x, MOUND.z).s + 0.5, LANDS = LEAPS + 33, STOPS = RUNS.long - 13
/** The bend: from where to where it throws up a wall. */
const BEND = [50, 104] as const
/** Bent in: how far it lies over in the bend. */
const LEANS = 0.36

/** The way of it: along the snow, a bow through the air, along the turf. */
function railOver(top: Ground, land: Ground): Rail {
  const ground = (x: number, z: number): number => Math.max(top(x, z), land(x, z)), points: V3[] = [], ups: V3[] = []
  const high = (s: number): number => { let sum = 0; for (const d of [-3, -1.5, 0, 1.5, 3]) { const p = RUNS.at(clamp(s + d, 0, RUNS.long)); sum += ground(p.x, p.z) } return sum / 5 }
  const a = high(LEAPS), b = high(LANDS)
  for (let s = 0; s <= RUNS.long; s += 2.5) {
    const p = RUNS.at(s), u = (s - LEAPS) / (LANDS - LEAPS)
    // In the air it goes on as it left, and comes down along the slope.
    const bow = (t: number): number => { const [m0, m1] = [4.6, (high(LANDS + 3) - high(LANDS - 3)) * ((LANDS - LEAPS) / 6)]; return a * (2 * t ** 3 - 3 * t * t + 1) + m0 * (t ** 3 - 2 * t * t + t) + b * (3 * t * t - 2 * t ** 3) + m1 * (t ** 3 - t * t) }
    const y = (u > 0 && u < 1 ? Math.max(bow(u), high(s) + 0.2) : high(s)) + (SLATS + (s < LEAPS ? 0.24 * rise(0, 6, s) : 0)) * (1 - rise(STOPS + 3.4, STOPS + 9, s))
    points.push([p.x, y + (s > STOPS + 9 ? 0.02 : 0), p.z])
    // It lies as the snow under its two runners lies, and leans into the bend over that.
    const slants = (at: number): number => { const q = RUNS.at(clamp(at, 0, RUNS.long)), h = (k: number): number => ground(q.x - q.way[1] * k, q.z + q.way[0] * k); return (h(2.1) - h(-2.1)) / 4.2 }
    const own = clamp((slants(s - 2.5) + slants(s) * 2 + slants(s + 2.5)) / 4, -0.55, 0.55) * (1 - rise(LEAPS - 6, LEAPS, s) * (1 - rise(LANDS - 3, LANDS + 3, s)))
    const lies = Math.max(LEANS * rise(BEND[0], BEND[0] + 16, s) * (1 - rise(BEND[1] - 14, BEND[1], s)), own), side: V3 = [p.way[1], 0, -p.way[0]]
    ups.push(unit(add([0, 1, 0], side, lies)))
  }
  return { id: 'rocks.sledge', kind: 'slide', points, ups, reach: 2.6, speed: 0.6, wide: 1.5, floor: 'snow' }
}

const ASH: RGB = [0.56, 0.43, 0.28], WORN: RGB = [0.62, 0.52, 0.38], IRON: RGB = [0.3, 0.28, 0.27], ROPE: RGB = [0.62, 0.55, 0.42]
/** The sledge in its own frame: the middle of its slats is the origin, x is ahead. */
function body(s: Sink): void {
  const f = WORLD
  const p = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z)
  for (const k of [-1, 1]) {
    // A runner: one piece of ash, bent up in front over steam, with an iron under it.
    const line: V3[] = [[-5.6, -2.3, 2.2], [-3.5, -2.52, 2.2], [0, -2.55, 2.2], [3.2, -2.5, 2.2], [4.9, -2.15, 2.2], [6.1, -1.35, 2.2], [6.75, -0.2, 2.18], [6.7, 1, 2.12], [6, 1.9, 2.02], [4.9, 2.1, 1.9]].map(([x, y, z]) => p(x!, y!, z! * k))
    tube(s, along(line, () => 0.25, f.z, 1.3), { c: ASH, stuff: ALP.beam, segs: 8, square: 4 })
    tube(s, along(line.slice(0, 7).map((q) => add(q, f.y, -0.25)), () => 0.16, f.z, 0.35), { c: IRON, stuff: ALP.iron, segs: 6, square: 4 })
    for (const x of [-3.4, 0, 3]) tube(s, along([p(x, -2.4, k * 2.2), p(x, -1.2, k * 2.02), p(x, -0.3, k * 1.7)], () => 0.19, f.x), { c: ASH, stuff: ALP.beam, segs: 7, square: 4 })
    // An iron stay from each upright to the runner.
    tube(s, along([p(-3.2, -0.5, k * 1.74), p(-1.7, -2.3, k * 2.19)], () => 0.07), { c: IRON, stuff: ALP.iron, segs: 5 })
    tube(s, along([p(3.1, -0.5, k * 1.74), p(1.5, -2.3, k * 2.19)], () => 0.07), { c: IRON, stuff: ALP.iron, segs: 5 })
  }
  for (const x of [-3.4, 0, 3]) box(s, { ...f, o: p(x, -0.34, 0) }, [0.26, 0.17, 1.95], ASH, ALP.beam)
  tube(s, along([p(4.95, 2.06, -2.05), p(5, 2.1, 0), p(4.95, 2.06, 2.05)], () => 0.19), { c: ASH, stuff: ALP.beam, segs: 8 })
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.72, long = 4.75 - 0.25 * Math.abs(i - 2), k = 0.88 + 0.22 * dice(i + 90)
    box(s, { ...f, o: p(-0.1 + 0.12 * (dice(i + 91) - 0.5), -0.11, z) }, [long, 0.1, 0.29], [WORN[0] * k, WORN[1] * k, WORN[2] * k], ALP.board)
    for (const x of [-3.4, 0, 3]) box(s, { ...f, o: p(x, 0, z) }, [0.08, 0.025, 0.08], IRON, ALP.iron)
  }
}
/** (`solid`: as large as it is it then stays in the picture, though it is between him and the eye: draw/way.ts.) */
const SLEDGE: Prop = { id: 'sledge', draw: body, solid: true, seen: 700, plain: 400 }
/** The rope: it lies there, and when it goes it flies. */
function rope(s: Sink, f: Frame, t: number, fast: number): void {
  const p = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z)
  const w = clamp(fast / 9), wave = (u: number, k: number): number => w * 0.35 * u * Math.sin(t * 13 - u * 7 + k)
  const loop = Array.from({ length: 17 }, (_, i): V3 => { const u = i / 16, a = u * Math.PI, z = -1.9 * Math.cos(a), back = Math.sin(a); return p(5.1 + 2.2 * back * (1 - 1.6 * w), 2 + back * mix(-3.4, 0.6, w) + wave(back, 0), z + wave(back, 2)) })
  tube(s, along(loop, () => 0.12, f.z), { c: ROPE, stuff: ALP.rope, segs: 6 })
}

/** `s`: metres along its way; `v`; `off`: the tick at which he left it, 0: he has not. */
interface Me { s: number; v: number; off: number; dug: number; ride: number; /** So far to its right he has steered it, and the tick of all that: for whoever draws it. */ aside: number; tick: number; /** Space: how high over the snow it is, and how fast. */ hop: number; hopV: number; held: boolean }
export function sledge(site: Site, top: Ground): Rail {
  const rail = railOver(top, site.land), l = lineOf(rail)
  const frame = (me: Me, tick: number, aside = 0): Frame => {
    const p = onLine(l, Math.min(me.s, STOPS)), front = onLine(l, Math.min(me.s + 3.6, STOPS + 3)), back = onLine(l, Math.max(0, me.s - 3.6))
    const kick = me.dug ? Math.exp(-(tick - me.dug) / 16) : 0, x = unit(add(sub(front.at, back.at), [0, 1, 0], -2.4 * kick)), z = unit(cross(x, p.up)), y = cross(z, x)
    return { o: add(add(me.s < 0.5 ? p.at : mix3(p.at, mix3(front.at, back.at, 0.5), 0.35), z, aside), y, 1.1 * kick - 0.02 + me.hop), x, y, z }
  }
  site.rail(rail)
  site.actor<Me>({
    id: 'rocks.sledge', at: l.at.slice(0, 3) as unknown as V3, wakes: 420, seen: 700,
    begin: () => ({ s: 0, v: 0, off: 0, dug: 0, ride: 0, aside: 0, tick: 0, hop: 0, hopV: 0, held: false }),
    step(me, s) {
      me.tick = s.tick
      me.aside = s.rail?.id === rail.id ? s.rail.aside ?? 0 : me.aside * 0.9
      if (s.rail?.id === rail.id) {
        if (!me.ride) { me.ride = s.tick; me.off = me.dug = 0 }
        const was = me.s
        me.s = s.rail.along
        me.v = s.rail.v
        const over = (at: number): boolean => was < at && me.s >= at
        // From standing it wants a push, and gets one from the lip.
        if (me.s < 62) s.rail.v = Math.max(s.rail.v, Math.min(5.5, 1.2 + me.s * 0.5), s.rail.v + (s.rail.v < 13.5 ? 2.6 / 60 : 0))
        if (s.rail.v > 24) s.rail.v -= (s.rail.v - 24) * 0.03
        // Space: it hops, he with it.
        if (me.held && !s.input.jump && !me.hop) { me.hopV = 5.4; say(s, 'leap', 1, s.ride.at, 0.5) }
        me.held = s.input.jump
        if (me.hopV || me.hop) {
          me.hop += me.hopV / 60
          me.hopV -= 14.5 / 60
          if (me.hop <= 0) { me.hop = me.hopV = 0; say(s, 'crump', 2, s.ride.at, 0.6, 'snow') }
        }
        s.ride.at = [s.ride.at[0], s.ride.at[1] + me.hop, s.ride.at[2]]
        if (over(6)) say(s, 'whoosh', 2, s.ride.at, 0.7)
        if (over(BEND[0] + 6)) say(s, 'crump', 3, s.ride.at, 0.9, 'snow')
        if (over(LEAPS)) say(s, 'leap', 3, s.ride.at, 1)
        if (over(LANDS)) say(s, 'crump', 3, s.ride.at, 1, 'snow')
        if (over(STOPS)) { me.dug = s.tick; say(s, 'knock', 3, s.ride.at, 1, 'wood') }
        return
      }
      if (me.ride) { me.ride = 0; me.off = s.tick; me.hop = me.hopV = 0 }
      // Whoever comes up behind it with no key to the side comes onto it.
      const r = s.ride, o = l.at
      // Steep, slow and round a bend: whoever is new to it would go over there again and again.
      if (r.kind === 'wheel' && gentle(s) && r.at[0] > 198 && r.at[2] < -322 && r.at[1] > 107) r.help = Math.max(r.help, 6)
      if (!me.s && r.kind === 'wheel' && !r.air && !s.fall && !s.input.lean && r.v > 0.5) {
        const [dx, dz] = [o[0]! - r.at[0], o[2]! - r.at[2]], far = Math.hypot(dx, dz), want = wrap(Math.atan2(-dz, dx) - r.yaw)
        if (far < 16 && dx < 0 && Math.abs(want) < 0.9 && Math.abs(r.at[1] - o[1]!) < 3) { r.yaw += clamp(want * 0.09, -0.03, 0.03); if (r.v > 5) r.v -= (r.v - 5) * 0.05 }
      }
      // It is back up there when nobody has seen who has pulled it.
      if (me.s > 0 && me.off && s.tick - me.off > 480 && [0, STOPS].every((at) => { const q = onLine(l, at).at; return Math.hypot(q[0] - s.ride.at[0], q[2] - s.ride.at[2]) > 48 })) Object.assign(me, { s: 0, v: 0, off: 0, dug: 0 })
    },
    draw(me, sink, s, shot) {
      const on = s.rail?.id === rail.id
      rope(sink, frame(me, s.tick, me.aside), s.tick / 60, on && me.s < STOPS ? me.v : 0)
      if (on || s.tick - me.off < 90) powder(me, s, l, shot.at)
    },
    copies: (me): Many[] => { const f = frame(me, me.tick, me.aside); return [{ prop: SLEDGE, n: 1, at: Float32Array.from([...f.o, ...f.x, ...f.y, ...f.z]) }] },
    body: (me): Body[] => { const f = frame(me, 1e9); return me.ride ? [] : [{ shape: 'box', f: { ...f, o: add(f.o, f.y, -0.2) }, half: [4.7, 0.2, 2], floor: 'wood' }] },
  })
  return rail
}

const POWDER: RGB = [0.95, 0.97, 1], EARTH: RGB = [0.42, 0.33, 0.24]
/** What it throws up: from under both runners as long as it is on the snow, a wall of it on the outside of the bend, a cloud where it comes down. All of it is worked out from where it is now and how fast, so a film tells it again. */
function powder(me: Me, s: State, l: ReturnType<typeof lineOf>, eye: V3): void {
  // Right before the lens it would be nothing but white.
  const clear = (q: V3, size: number): number => rise(3 + size, 10 + size * 2, Math.hypot(q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]))
  const v = Math.max(3, me.v), tick = s.tick
  for (let i = 0; i < 46; i++) {
    const born = (Math.floor(tick / 2) - i) * 2, age = (tick - born) / 60, at = me.s - v * age - 2
    if (at < 1 || age > 1.7) continue
    const snowy = at < LEAPS - 9, air = at > LEAPS && at < LANDS
    if (air || at > STOPS + 2) continue
    const p = onLine(l, at), z = unit(cross(p.go, p.up)), bend = rise(BEND[0] - 4, BEND[0] + 14, at) * (1 - rise(BEND[1] - 10, BEND[1] + 2, at)), fast = clamp(v / 11), n = born * 1.37
    for (const k of [-1, 1]) {
      // In the bend it goes out over its right side, as high as a house; else a little to both, and always away from whoever looks on from behind.
      const wall = k > 0 ? bend : 0, throws = (2.6 + 4.6 * wall + 1.4 * dice(n + k)) * fast, lifts = (1.1 + 6.2 * wall + 0.9 * dice(n + k + 5)) * fast
      const q = add(add(add(p.at, z, k * (2.3 + throws * age)), p.up, -SLATS + 0.15 + lifts * age - (snowy ? 3.3 : 4.6) * age * age), p.go, v * (0.3 + 0.5 * wall) * age)
      const size = (0.3 + 0.5 * wall + age * (0.8 + 1.9 * wall)) * fast, thin = (1 - age / 1.7) ** 1.5
      const seen = thin * clear(q, size)
      smoke(q, size, snowy ? POWDER : EARTH, seen * (snowy ? 0.24 + 0.6 * wall : 0.12), n + k)
      if (wall > 0.3) smoke(add(add(q, p.up, -0.3 * age * lifts), z, -0.5 * age), size * 0.7, POWDER, seen * 0.65, n + k + 0.5)
      // And single grains, which the sun finds.
      if (snowy && age < 0.9) flake(add(add(q, p.up, 0.5 * lifts * age), z, k * 1.2 * age), [0.05, 0.05, 0.02], 0.03 + 0.03 * dice(n), n + age * 4, [1, 1, 1], 0.9 * (1 - age))
    }
  }
  for (const [at, big, c] of [[LANDS, 1, EARTH], [LEAPS - 1, 0.7, EARTH], [STOPS + 5, 0.9, EARTH]] as const) {
    const age = (me.s - at) / v
    if (age < 0 || age > 1.1) continue
    const p = onLine(l, at)
    for (let i = 0; i < 12; i++) { const a = i * 0.524, r = big * (1 + 3.6 * age * (0.6 + 0.6 * dice(i))); smoke([p.at[0] + Math.cos(a) * r, p.at[1] - SLATS + 0.4 + big * (2.2 * age - 1.8 * age * age), p.at[2] + Math.sin(a) * r], big * (0.6 + 1.5 * age), c, 0.4 * (1 - age / 1.1), i) }
  }
}
