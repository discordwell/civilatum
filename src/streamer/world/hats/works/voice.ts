import { add, along as ringsAlong, ball, hex, mul, tube, unit, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { call } from '../../isle/pocket/flock'
import { giftsOf } from '../../isle/pocket/rules'
import { blow, gust } from '../../isle/pocket/hop'
import { smoke } from '../../isle/pocket/smoke'
import { ways } from '../../isle/pocket/kind'
import { confetti } from '../../isle/finds'
import { AT as WALL, breakThrough } from '../../places/ring/cartons'
import { along } from '../../places/ring/road'
import { bodiesNear } from '../../ride/bodies'
import { RED } from '../../ride/cast'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { STUFF, type Shot, type Sink, type State, type Stop, type World } from '../../types'
import { hurries } from './slip'
import { eases, type Work } from './work'

// Four that listen when he squeaks.

/** Ticks after which the first of them has had enough, and then one after the other. */
const PATIENCE = 70, NEXT = 34
/** Everybody who drives near him, for the brakes: where he is, how he stands and how fast he was. */
const driving = (s: State, w: World): Omit<Stop, 'marks'>[] => w.actors.filter((a) => a.traffic && a.body && s.cast[a.id] !== undefined).flatMap((a) => a.body!(s.cast[a.id]).map((b) => ({ b, id: a.id })))
  .filter(({ b }) => Math.hypot(b.f.o[0] - s.ride.at[0], b.f.o[2] - s.ride.at[2]) < 110)
  .map(({ b: { f, half, v }, id }) => ({ id, at: add(f.o, f.y, -half[1]), x: f.x, half, v: v ? Math.hypot(v[0], v[2]) : 0 }))
export const light: Work = {
  id: 'light',
  rides(me, s, w) {
    const red = (s.halt ?? 0) > s.tick
    eases(me, red, 1, 1)
    if (red) {
      const age = s.tick - me.tick, all = driving(s, w)
      // From where each began to brake his tyres have left their black on the road.
      me.stops = all.map((a, i) => {
        const was = me.stops?.[i], marks = was?.marks ?? [], last = marks.at(-1)
        const y = w.solid.under(a.at[0], a.at[1] + 1.2, a.at[2])?.y ?? a.at[1]
        return { ...a, v: was?.v ?? a.v, marks: last && Math.hypot(last[0] - a.at[0], last[2] - a.at[2]) < 0.3 ? marks : [...marks, [a.at[0], y, a.at[2]] as V3].slice(-24) }
      })
      const angry = (age - PATIENCE) / NEXT, who = all[angry % all.length]
      if (angry >= 0 && who) {
        say(s, 'waits', 2, add(who.at, [0, 1.5, 0]), 0.7, who.id)
        say(s, DUCKS.test(who.id) ? 'quack' : 'honk', 2, who.at, 0.8, who.id)
      }
    }
    if (!red && me.n) {
      me.n = 0
      me.stops = undefined
      say(s, 'greenLight', 2, s.ride.at)
    }
  },
  squeaks(me, s) {
    // Red, and squeaked once more green.
    s.halt = (s.halt ?? 0) > s.tick ? 0 : s.tick + RED
    me.n = me.tick = s.tick
    me.stops = undefined
    if (s.halt) say(s, 'redLight', 3, s.ride.at)
  },
  goes(_me, s) {
    s.halt = 0
  },
  draws(sink, me, s, shot) {
    if (!me.on) return
    const t = (s.tick - me.tick) / 60
    // Red, all round him.
    if (t < 0.9) ring(sink, add(s.ride.at, [0, 0.1, 0]), 2 + 46 * t, 0.9 * (1 - t / 0.9), [5, 0.5, 0.4])
    me.stops?.forEach((q, i) => brakes(sink, q, t, i, s, shot))
  },
}
/** Of all who drive these have no horn. */
const DUCKS = /ducks/
/** Not so bright that the film makes it white. */
const RED_LIGHT: RGB = [1.35, 0.035, 0.03]
/** A flat star of light before whatever shines, its face to whoever looks. */
function glare(s: Sink, o: V3, r: number, c: RGB, shot: Shot): void {
  const d = unit([shot.at[0] - o[0], shot.at[1] - o[1], shot.at[2] - o[2]]), x = unit([d[2], 0, -d[0]]), y: V3 = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]]
  const m = add(o, d, 0.5)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832, l = i % 2 ? r * 0.55 : r
    const p = (b: number, k: number): V3 => add(add(m, x, Math.cos(b) * k), y, Math.sin(b) * k)
    s.quad(p(a - 1.3, 0.05), p(a, l), p(a + 1.3, 0.05), m, d, c, STUFF.glow)
  }
}
/** Whoever has to stop: two red lamps, two black lines where his tyres have been, smoke from under them; and when it takes too long, what he thinks of it. */
function brakes(sink: Sink, q: Stop, t: number, i: number, s: State, shot: Shot): void {
  const right: V3 = [-q.x[2], 0, q.x[0]], [hx, hy, hz] = q.half
  const bright = 1 + 0.5 * Math.max(0, 1 - t * 3)
  for (const k of [-1, 1]) {
    const lamp = add(add(add(q.at, q.x, -hx - 0.03), right, k * hz * 0.72), [0, 1, 0], Math.min(0.75, hy * 0.75))
    ball(sink, { o: lamp, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.15, 0.13, 0.15], mul([1.9, 0.05, 0.04], bright), STUFF.glow, 7)
    glare(sink, lamp, 0.55 * bright, RED_LIGHT, shot)
    // Black where they were locked, thin at its beginning.
    const wide = 0.14, on = (p: V3): V3 => add(add(add(p, right, k * hz * 0.7), q.x, -hx * 0.6), [0, 0.05, 0])
    for (let n = 1; n < q.marks.length; n++) {
      const [a, b, u, v] = [on(q.marks[n - 1]!), on(q.marks[n]!), wide * Math.min(1, (n - 1) / 3), wide * Math.min(1, n / 3)]
      sink.quad(add(a, right, -u), add(b, right, -v), add(b, right, v), add(a, right, u), [0, 1, 0], TYRE, STUFF.flat)
    }
    if (t < 1.1 && q.v > 2) for (let n = 0; n < 4; n++) {
      const u = t / 1.1 - n * 0.09
      if (u > 0) smoke(add(add(add(q.at, right, k * (hz * 0.8 + 0.5 * u)), q.x, -hx * 0.7 - n * 0.5 - 0.6 * u), [0, 0.25 + 1.1 * u, 0]), 0.35 + 0.8 * u, SCREECH, 0.75 * (1 - u), i * 8 + n * 2 + k)
    }
  }
  // Steam, and lines that jump off his head.
  const mad = (s.tick - s.moments.reduce((n, m) => (m.kind === 'waits' && Math.hypot(m.at[0] - q.at[0], m.at[2] - q.at[2]) < 1.5 ? m.tick : n), -1e6)) / 26
  if (mad < 0 || mad > 1) return
  const head = add(q.at, [0, 2 * hy + 0.7, 0]), side = unit([shot.at[2] - head[2], 0, head[0] - shot.at[0]])
  for (const [a, l] of [[-0.75, 0.5], [0, 0.66], [0.75, 0.5]] as const) {
    const d = add(mul(side, Math.sin(a)), [0, 1, 0], Math.cos(a)), n = add(mul(side, Math.cos(a)), [0, 1, 0], -Math.sin(a))
    const [p, e] = [add(head, d, 0.25 + 0.3 * mad), add(head, d, 0.25 + 0.3 * mad + l * Math.sin(mad * Math.PI))]
    sink.quad(add(p, n, -0.05), add(p, n, 0.05), add(e, n, 0.09), add(e, n, -0.09), unit([shot.at[0] - head[0], 0, shot.at[2] - head[2]]), i % 2 ? [1.3, 1.25, 1.2] : [1.4, 0.9, 0.2], STUFF.glow)
  }
}
const TYRE = hex(0x17141c), SCREECH = hex(0xdcd9dc)

/** Yee-haw: an ox comes along. */
export const cowboy: Work = {
  id: 'cowboy',
  rides(me, s) {
    eases(me, !!giftsOf(s).herd?.all.length, 0.1, 0.1)
  },
  squeaks(_me, s, _w, r) {
    call(s, r, 'herd')
  },
}

/** Ticks after which it freezes behind him, as long as he squeaks, and metres a second he has to go; metres between two patches, how wide each is and how long it stays. */
const COLD = { after: 14, fast: 3.6, every: 1, wide: 2.3, stays: 20 * 60, grip: 0.04 }
/** Ticks of ice after which somebody comes along on it. */
const HURRIES = 22
export const storm: Work = {
  id: 'storm',
  // Not at once: as long as he squeaks (`rides`).
  squeaks() {},
  rides(me, s, w, r) {
    me.n = (s.input.squeak || me.tries) && !s.fall ? me.n + 1 : 0
    // Any slower, and he would still stand on it when it is slippery (ride/wheel.ts).
    const on = me.n > COLD.after && !r.air && !r.wet && Math.abs(r.v) > COLD.fast
    if (on && me.on < 0.05) say(s, 'freeze', 3, r.at)
    eases(me, on, 0.3, 0.06)
    // Somebody is right behind him.
    if (on && me.n >= COLD.after + HURRIES) hurries(s, w, r, me.n - COLD.after - HURRIES)
    s.slick ??= []
    if (on) {
      const { ahead } = ways(r)
      const at = add(r.at, ahead, 0.4 * Math.sign(r.v || 1))
      const last = s.slick.filter((p) => p.ice !== undefined).at(-1)
      if (!last || Math.hypot(last.at[0] - at[0], last.at[2] - at[2]) > COLD.every) {
        const on = w.solid.under(at[0], r.at[1] + 1.2, at[2])
        // Over grass it is as thick as the grass is that has lain down under it (draw/tread.ts).
        s.slick.push({ at: [at[0], (on?.y ?? at[1]) + (on?.floor === 'grass' ? 0.11 : 0), at[2]], r: COLD.wide, grip: COLD.grip, till: s.tick + COLD.stays, ice: s.tick })
        if (s.slick.length > 90) s.slick.splice(0, s.slick.length - 90)
      }
    }
    slips(s, w)
  },
  draws(sink, me, s, _shot, top) {
    if (me.on < 0.1) return
    // It snows out of it, backwards.
    const { ahead } = ways(s.ride as Parameters<typeof ways>[0])
    for (let i = 0; i < 22; i++) {
      const u = (s.tick / 40 + i * 0.137) % 1, a = i * 2.4
      const o = add(add(top.o, ahead, -(0.4 + 3 * u) - Math.abs(Math.cos(a)) * 0.6), [Math.cos(a) * 0.9, 0.2 - 4 * u, Math.sin(a) * 0.9])
      const k = 0.05 * me.on
      sink.quad(add(o, [k, 0, 0]), add(o, [0, k, 0]), add(o, [-k, 0, 0]), add(o, [0, -k, 0]), [0, 1, 0], [1.6, 1.7, 1.9], STUFF.glow)
    }
  },
}
/** Whoever drives over it spins, as if he had been hit. */
function slips(s: State, w: Parameters<Work['rides']>[2]): void {
  if (s.tick % 6) return
  const ice = s.slick!.filter((p) => p.ice !== undefined && s.tick - p.ice > 45)
  if (!ice.length) return
  for (const n of bodiesNear(w, s)) {
    const { v, f, half } = n.body
    if (!v || Math.hypot(v[0], v[2]) < 3 || !n.actor.hit) continue
    if (ice.some((p) => Math.hypot(p.at[0] - f.o[0], p.at[2] - f.o[2]) < p.r && Math.abs(p.at[1] - f.o[1] + half[1]) < 1.6)) n.actor.hit(s.cast[n.actor.id], n.i, 9, s, w)
  }
}
/** The ice, as long as it is there, whoever has what on his head by then: one sheet from the first patch to the last, not one beside the other. */
export function drawIce(sink: Sink, s: State, shot: Shot): void {
  const all = (s.slick ?? []).filter((p) => p.ice !== undefined)
  const near = (p: (typeof all)[number]): boolean => Math.hypot(p.at[0] - shot.at[0], p.at[2] - shot.at[2]) < 130
  let from = 0
  for (let i = 1; i <= all.length; i++) {
    const [a, b] = [all[i - 1]!, all[i]]
    if (b && b.ice! - a.ice! < 40 && Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]) < COLD.every * 2.5) continue
    const row = all.slice(from, i)
    from = i
    if (row.some(near)) sheet(sink, s, row)
  }
}
/** Points across it, from the left to the right: how far out, and how far from its edge (STUFF.ice). */
const ACROSS = [[-1, 0], [-0.62, 1], [0, 1], [0.62, 1], [1, 0]] as const
function sheet(sink: Sink, s: State, row: readonly NonNullable<State['slick']>[number][]): void {
  type Rib = { p: V3[]; in: number[] }
  const dir = (i: number): V3 => {
    const [a, b] = [row[Math.max(0, i - 1)]!.at, row[Math.min(row.length - 1, i + 1)]!.at], l = Math.hypot(b[0] - a[0], b[2] - a[2])
    return l < 0.01 ? [1, 0, 0] : [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l]
  }
  const rib = (i: number, on: number, wide: number, inside: number): Rib => {
    const q = row[i]!, d = dir(i), side: V3 = [-d[2], 0, d[0]]
    // It grows out of the ground, and at the end it shrinks away.
    const k = Math.min(1, (s.tick - q.ice!) / 9, (q.till - s.tick) / 80), n = q.ice! * 0.7
    const mid = add(add(q.at, d, on), [0, 1, 0], 0.05)
    return { p: ACROSS.map(([x]) => add(mid, side, x * q.r * 1.16 * wide * k * (1 + 0.13 * Math.sin(n + x * 2) + 0.09 * Math.sin(n * 2.3 - x)))), in: ACROSS.map(([, v]) => v * inside * Math.max(0, k)) }
  }
  const last = row.length - 1
  const ends = [[1.72, 0.12, 0], [1.6, 0.4, 0.12], [1.3, 0.68, 0.5], [0.8, 0.9, 1]] as const
  const ribs = [...ends.map(([on, wide, inside]) => rib(0, -on, wide, inside)), ...row.map((_, i) => rib(i, 0, 1, 1)), ...[...ends].reverse().map(([on, wide, inside]) => rib(last, on, wide, inside))]
  sink.room(ribs.length * 24)
  for (let i = 1; i < ribs.length; i++) for (let k = 1; k < ACROSS.length; k++) {
    const [a, b] = [ribs[i - 1]!, ribs[i]!]
    // The length of the normal says how far from the edge it is.
    for (const [r, n] of [[a, k - 1], [b, k - 1], [b, k], [a, k - 1], [b, k], [a, k]] as const) {
      const p = r.p[n]!
      sink.corner(p[0], p[1], p[2], 0, Math.max(0.002, r.in[n]!), 0, WHITE, STUFF.ice)
    }
  }
}
const WHITE: RGB = [1, 1, 1]

/** Metres in which nothing keeps standing before him, and ticks it blows. */
const REACH = 24, BLOWS = 24
/** He blows into it, and whatever stands before him flies. */
export const party: Work = {
  id: 'party',
  rides(me, s, _w, r) {
    eases(me, s.tick - me.tick < 14 && me.tick > 0, 0.6, 0.12)
    // One blow, and it goes on until nothing stands there any more.
    const t = s.tick - me.tick
    if (me.tick && t > 1 && t < BLOWS && me.at?.[0]) gust(s, r.at, me.at[0], REACH, 27 * (1 - 0.5 * (t / BLOWS)), 1)
  },
  squeaks(me, s, w, r) {
    const { ahead } = ways(r)
    me.tick = s.tick
    me.at = [ahead]
    say(s, 'toot', 3, r.at, 1)
    blow(w, s, r.at, ahead, 13, 15)
    // The wall across the road stands or falls as a whole.
    const wall = along(WALL), [wx, wz] = [wall.x - r.at[0], wall.z - r.at[2]]
    if (Math.hypot(wx, wz) < REACH && wx * ahead[0] + wz * ahead[2] > 0) breakThrough(s, 15, 0)
    for (const n of bodiesNear(w, s)) {
      const [x, z] = [n.body.f.o[0] - r.at[0], n.body.f.o[2] - r.at[2]]
      if (n.body.v && Math.hypot(x, z) < 13 && x * ahead[0] + z * ahead[2] > 0) n.actor.hit?.(s.cast[n.actor.id], n.i, DUCKS.test(n.actor.id) ? 14 : 8, s, w)
    }
  },
  draws(sink, me, s) {
    const u = (s.tick - me.tick) / 66
    if (!me.tick || u >= 1) return
    const { ahead } = ways(s.ride as Parameters<typeof ways>[0])
    // The air itself: rings that run ahead of him and open.
    const way = me.at?.[0] ?? ahead, across: V3 = [-way[2], 0, way[0]]
    for (let i = 0; i < 4; i++) {
      const v = (s.tick - me.tick - i * 4) / 26
      if (v <= 0 || v >= 1) continue
      const m = add(add(s.ride.at, way, 1.6 + (REACH - 4) * v), [0, 2.4 + 0.6 * v, 0]), big = 0.5 + 4.2 * v, thick = 0.16 * (1 - v)
      const p = (a: number, k: number): V3 => add(add(m, across, Math.cos(a) * k), [0, 1, 0], Math.sin(a) * k * 0.8)
      for (let j = 0; j < 26; j++) {
        const [a, b] = [(j / 26) * 6.2832, ((j + 1) / 26) * 6.2832]
        sink.quad(p(a, big), p(b, big), p(b, big - thick), p(a, big - thick), mul(way, -1), [1.5, 1.45, 1.3], STUFF.glow)
      }
    }
    // The paper tongue that rolls out of his mouth, and paper snippets all the way.
    confetti(sink, add(add(s.ride.at, ahead, 2 + 5 * Math.min(1, u * 3)), [0, 1.8, 0]), u, me.tick, 40)
    const out = Math.min(1, u * 12) * clamp((0.55 - u) * 6)
    if (out <= 0) return
    const o = add(add(s.ride.at, ahead, 0.62), [0, 2.62, 0]), n = 12
    const p = (i: number): V3 => add(add(o, ahead, (i / n) * 3.4 * out), [0, 1, 0], 0.12 * Math.sin(i * 0.9 + s.tick * 0.9))
    const rings = ringsAlong(Array.from({ length: n + 1 }, (_, i) => p(i)), () => 0.12, [0, 1, 0])
    rings.forEach((r, i) => { r.c = i % 2 ? hex(0xff3f74) : hex(0xffc51f) })
    tube(sink, rings, { c: hex(0xffc51f), segs: 8 })
  },
}

/** A band of light on the ground that runs out from him. */
export function ring(s: Sink, o: V3, r: number, wide: number, c: V3, n = 40): void {
  const p = (i: number, k: number): V3 => [o[0] + Math.cos((i / n) * 6.2832) * k, o[1], o[2] + Math.sin((i / n) * 6.2832) * k]
  for (let i = 0; i < n; i++) s.quad(p(i, r), p(i + 1, r), p(i + 1, Math.max(0, r - wide)), p(i, Math.max(0, r - wide)), [0, 1, 0], c, STUFF.glow)
}
