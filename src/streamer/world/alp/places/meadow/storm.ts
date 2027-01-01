import { add, clamp, cross, dice, lerp, mix3, mul, smooth, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { toward } from '../../../../roll/pose'
import { wears } from '../../../hero/worn'
import { say } from '../../../ride/moments'
import { STUFF, type Actor, type Eye, type Prop, type Shot, type Site, type State, type Wheel, type World } from '../../../types'
import { AGAIN, clocksNear, meadowOf } from '../../flora/clocks'
import { COCK, GLADE, OVER, WIND } from './plan'

// The clearing of the clocks. Forty dandelion clocks have waited for somebody. He touches one, it bursts, and what it has let go is wind enough for the next: so all of them go up, one after the other, round whoever rolls through. The clocks and their parachutes are the
// meadow's own (alp/flora/clocks.ts, draw/alp/fluff.ts). Here is who sets off whom, and the one of them that takes him along: hold Space in the storm, and it has him by the helmet.

const ID = 'meadow.storm', FLIES = 'meadow.flies'
/** Metres a second at which it runs from clock to clock: twice as fast as he is, so that he rides into what the ones before him have let go of, with the sun behind it. And how long after the last one there is still something in the air that could take him, in ticks. */
const RUNS = 19, LASTS = 60 * 7
/** Ticks he has to hold Space: a jump is over sooner. */
const HOLDS = 16
/** The flight: seconds up, seconds in all, metres over the ground at its highest, and how far the keys carry him to the side. */
const T = { rises: 3.6, long: 12.5, high: 25, aside: 15 } as const

interface Flight {
  tick: number; from: V3; to: V3; yaw: number
  /** Metres to the right, and how fast; how he swings under it. */
  aside: number; asideV: number; swing: number; swingV: number
  /** He has let go of Space since it took him: the next time he presses it he lets go of the parachute. S does that at any time. */
  free: boolean
}
interface StormMe {
  /** When the first of them burst, and where. */
  since: number; at: readonly [x: number, z: number]
  held: number
  fly: Flight | null
  /** Where he let go of it, for it flies on alone. */
  left: { at: V3; tick: number } | null
  /** Now, and where he is: for what hangs in the air round him. */
  now: number; him: V3; dark?: boolean
}

/** Nearer than this it begins to be there, in metres. */
const NEAR = 120
const clocks = new WeakMap<World['land'], readonly (readonly [x: number, z: number])[]>()
/** All that stand in the clearing. */
export function gladeOf(w: World): readonly (readonly [x: number, z: number])[] {
  let all = clocks.get(w.land)
  if (!all) clocks.set(w.land, (all = [...clocksNear(w, GLADE.at[0], GLADE.at[1], GLADE.half[0] + 6)].filter(([x, z]) => inside(x, z, 2))))
  return all
}
function inside(x: number, z: number, more = 0): boolean {
  const [c, n] = GLADE.way, [dx, dz] = [x - GLADE.at[0], z - GLADE.at[1]]
  return Math.abs(dx * c + dz * n) < GLADE.half[0] + more && Math.abs(dz * c - dx * n) < GLADE.half[1] + more
}

/** Each of them in its turn. */
function runs(me: StormMe, s: State, w: World): void {
  const field = meadowOf(s)
  if (!field) return
  const stands = (x: number, z: number): boolean => !field.bursts.some((b) => b.x === x && b.z === z && s.tick - b.tick < AGAIN), all = gladeOf(w)
  if (s.tick - me.since > LASTS + 60 * 5) {
    const first = field.bursts.find((b) => b.tick >= s.tick - 1 && inside(b.x, b.z, 2))
    if (!first) return
    Object.assign(me, { since: first.tick, at: [first.x, first.z] })
    say(s, 'clocks', 3, s.ride.at)
  }
  const t = (s.tick - me.since) / 60
  if (t * RUNS > GLADE.half[0] * 3.2) return
  all.forEach(([x, z], i) => {
    const far = Math.hypot(x - me.at[0], z - me.at[1]), due = far / RUNS + 0.6 * dice(i * 3.1)
    if (due > t || due < t - 0.9 || !stands(x, z)) return
    // What comes from there blows it away from there, and the wind takes it.
    const l = Math.max(far, 1), v = 3.2 + 3 * dice(i + 7)
    field.bursts.push({ x, z, v: [((x - me.at[0]) / l) * v + WIND[0] * 1.5, ((z - me.at[1]) / l) * v + WIND[1] * 1.5], tick: s.tick })
    if (field.bursts.length > 56) field.bursts.shift()
    say(s, 'puffs', 1, [x, w.solid.under(x, 300, z)?.y ?? 0, z], 0.4 + 0.5 * dice(i))
  })
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** Where he is at a time of it, but for what the keys have done; and the way he goes there. First with a jerk, then on the warm air, then down as slowly as a parachute comes down. */
function along({ from, to }: Flight, t: number): { at: V3; way: V3 } {
  const u = clamp(t / T.long), go = u < 0.18 ? (u * u) / 0.36 / 0.91 : (u - 0.09) / 0.91, [x, z] = OVER
  const up = smooth(t / T.rises), down = smooth((t - T.long * 0.54) / (T.long * 0.46)), high = Math.max(from[1], to[1]) + T.high
  const flat = (k: 0 | 2, mid: number): number => (1 - go) ** 2 * from[k] + 2 * go * (1 - go) * mid + go * go * to[k], runs = (k: 0 | 2, mid: number): number => (1 - go) * (mid - from[k]) + go * (to[k] - mid)
  return { at: [flat(0, x), lerp(lerp(from[1], high, up), to[1], down) + 0.35 * Math.sin(t * 1.3) * up * (1 - down), flat(2, z)], way: unit([runs(0, x), 0, runs(2, z)]) }
}

function takes(me: StormMe, s: State, w: World): void {
  const r = s.ride as Wheel, [x, z] = COCK
  me.fly = { tick: s.tick, from: r.at, to: [x, (w.solid.under(x, 200, z)?.y ?? 0) + 0.2, z], yaw: r.yaw, aside: 0, asideV: 0, swing: r.lean * 0.6, swingV: r.v * 0.12, free: false }
  me.left = null
  s.held = FLIES
  s.rail = null
  s.act = null
  Object.assign(r, { wait: null, late: null, crouch: 0, trouble: 0, danger: 0, leapt: false })
  say(s, 'lofted', 4, r.at, 1, 'clock')
}
function lets(me: StormMe, s: State, at: V3): void {
  const r = s.ride as Wheel, f = me.fly!
  me.left = { at, tick: s.tick }
  me.fly = null
  s.held = null
  Object.assign(r, { soft: true, air: 30, vy: -1.5, v: 4.5, side: 0, lean: 0, leanV: 0, help: 90, carried: null, yaw: Math.atan2(-along(f, T.long).way[2], along(f, T.long).way[0]) })
  s.safe = { at: [f.to[0], f.to[1], f.to[2]], yaw: r.yaw }
  say(s, 'silk', 1, at)
}
function flies(me: StormMe, s: State, w: World): void {
  const f = me.fly!, r = s.ride as Wheel, t = (s.tick - f.tick) / 60, { lean, jump, drive } = s.input
  if (!jump) f.free = true
  const near = smooth((T.long - t) / 3.4)
  f.asideV += ((lean * 5.2 - f.asideV) * 0.035)
  f.aside = clamp(f.aside + f.asideV / 60, -T.aside, T.aside)
  // He hangs from it as a clock's weight: every breath of wind and every key goes through him.
  const pushes = (t < 0.5 ? 6 * (0.5 - t) : 0) + 0.5 * Math.sin(t * 0.9) - f.asideV * 0.16
  f.swingV += (-3.4 * f.swing - 0.75 * f.swingV + pushes) / 60
  f.swing += f.swingV / 60
  const { at: o, way } = along(f, t), right: V3 = [-way[2], 0, way[0]], at = add(o, right, f.aside * (0.35 + 0.65 * near))
  const ground = w.solid.under(at[0], at[1] + 2, at[2])?.y ?? -1e9
  // Hung up by the helmet he turns slowly, and one sees his face.
  const to = Math.atan2(-way[2], way[0]) + 0.75 + 0.35 * Math.sin(t * 0.62)
  Object.assign(r, { at, air: 40, up: [0, 1, 0], v: 0, vy: 0, side: 0, lean: clamp(f.swing, -0.5, 0.5), leanV: 0, yaw: f.yaw + wrap(to - f.yaw) * smooth(t / 2.2), turn: r.turn + 0.004, wet: 0 })
  if (t > 0.8 && (at[1] < ground + 1.1 || (f.free && jump) || t >= T.long || (drive < 0 && t > 1.2))) lets(me, s, at)
}

export const stormOf = (s: State): StormMe | undefined => s.cast[ID] as StormMe | undefined

const actor = (site: Site): Actor<StormMe> => ({
  id: ID, at: [GLADE.at[0], site.land(...GLADE.at), GLADE.at[1]], wakes: 190, seen: 260,
  begin: () => ({ since: -1e6, at: [0, 0], held: 0, fly: null, left: null, now: 0, him: [0, 0, 0] }),
  step(me, s, w) {
    me.now = s.tick
    me.him = s.ride.at
    me.dark = (s.night ?? 0) > 0.5
    // From the cellar nobody asks where each of them stands: all that grows on the alp has to be known for that.
    if (!me.fly && Math.hypot(s.ride.at[0] - GLADE.at[0], s.ride.at[2] - GLADE.at[1]) > NEAR) return
    if (stalks?.land !== w.land) stalks = { land: w.land, at: gladeOf(w).map(([x, z]): V3 => [x, w.solid.under(x, 300, z)?.y ?? 0, z]) }
    if (me.fly && s.held !== FLIES) me.fly = null
    if (me.fly) return flies(me, s, w)
    runs(me, s, w)
    const r = s.ride, [x, y, z] = r.at
    me.held = s.input.jump ? me.held + 1 : 0
    if (me.held >= HOLDS && s.tick - me.since < LASTS && r.kind === 'wheel' && !s.fall && !s.rail && !s.held && inside(x, z, 4) && y - site.land(x, z) < 4) takes(me, s, w)
  },
  copies(me) {
    const n = me.now - me.since < (STAY + 4) * 60 || me.fly ? hangs(me) : 0
    return n ? [{ prop: me.dark ? BY_NIGHT : BY_DAY, at: places, n }] : []
  },
  draw(me, sink, s, shot) {
    looks = shot.at
    // The one he has let go of goes on up without him.
    if (!me.left || s.tick - me.left.tick > 60 * 9) return
    const t = (s.tick - me.left.tick) / 60, up = 3.4 + 2.4 * t + 0.5 * t * t, o = add(me.left.at, [WIND[0] * 1.6 * t, up, WIND[1] * 1.6 * t])
    parachute(sink, { o, x: [1, 0, 0], y: unit([0.2 * Math.sin(t * 1.3), 1, 0.2 * Math.cos(t)]), z: [0, 0, 1] }, s, shot, smooth((9 - t) / 2))
  },
})

// ---- what hangs in the air: beside the hundred that each clock lets go of (they rise out of the picture in a few seconds) some that stay, low, in the sun; and those that go up with him

/** One of them, a hand larger than life. */
const seed = (id: string, light: number): Prop => {
  const draws = (hairs: number, wide: number) => (s: Sink): void => {
    const c: RGB = [1.16 * light, 0.95 * light, 0.84 * light], long = 0.36, r = 0.19
    s.room(hairs * 6 + 12)
    const three = (a: V3, b: V3, e: V3, tint: RGB): void => { for (const [p, q, t] of [[a, b, e], [a, e, b]] as const) for (const o of [p, q, t]) s.corner(o[0], o[1], o[2], 0, 1, 0, tint, STUFF.glow) }
    three([-0.02, 0.05, 0], [0.02, 0.05, 0], [0, -0.08, 0], [0.34 * light, 0.24 * light, 0.13 * light])
    three([-0.007, 0.03, 0.004], [0.007, 0.03, -0.004], [0, long, 0], c)
    for (let i = 0; i < hairs; i++) {
      const a = (i / hairs) * Math.PI * 2, [x, z] = [Math.cos(a), Math.sin(a)]
      three([0, long - 0.01, 0], [x * r - z * wide, long + 0.07, z * r + x * wide], [x * r + z * wide, long + 0.085, z * r - x * wide], c)
    }
  }
  return { id, draw: draws(20, 0.0035), between: { upto: 30, draw: draws(11, 0.007) }, far: draws(6, 0.022), plain: 12, seen: 90 }
}
const BY_DAY = seed('meadow.seed', 1.05), BY_NIGHT = seed('meadow.seed.night', 0.3)
/** So many over the clearing, and so many round him; and how long those hang there, in seconds. */
const HANG = 340, WITH = 110, STAY = 13
const places = new Float32Array((HANG + WITH) * 12)
/** Where they stand, of the land he is on. */
let stalks: { land: World['land']; at: V3[] } | null = null
/** Where one looks from, in the last picture: none of these hangs between there and him. */
let looks: V3 | null = null
function before(me: StormMe, x: number, y: number, z: number): number {
  if (!looks) return 1
  const [ex, ey, ez] = looks, [dx, dy, dz] = [me.him[0] - ex, me.him[1] + 2.6 - ey, me.him[2] - ez], l = dx * dx + dy * dy + dz * dz || 1, u = ((x - ex) * dx + (y - ey) * dy + (z - ez) * dz) / l
  if (u > 1.02) return 1
  // And right before the lens it would be as large as he is.
  const lens = smooth((Math.hypot(x - ex, y - ey, z - ez) - 1.6) / 1.4)
  return u < 0 ? lens : lens * smooth((Math.hypot(ex + dx * u - x, ey + dy * u - y, ez + dz * u - z) - 0.5 - 1.1 * u) / 0.5)
}
function hangs(me: StormMe): number {
  let n = 0
  const put = (x: number, y: number, z: number, i: number, t: number, much: number): void => {
    const k = much && much * before(me, x, y, z)
    if (k < 0.02) return
    // Each turns about its own way, and leans as it swings.
    const a = i * 2.4 + t * (dice(i + 11) - 0.5) * 1.6, lx = 0.34 * Math.sin(t * (0.8 + dice(i)) + i), lz = 0.34 * Math.cos(t * (0.7 + dice(i + 2)) + i), [c, d] = [Math.cos(a) * k, Math.sin(a) * k]
    places.set([x, y, z, c, -lx * c - lz * d, d, lx * k, k, lz * k, -d, lx * d - lz * c, c], n++ * 12)
  }
  const since = (me.now - me.since) / 60
  if (stalks?.at.length && since < STAY + 4) for (let i = 0; i < HANG; i++) {
    const [x, y, z] = stalks.at[i % stalks.at.length]!, t = since - Math.hypot(x - me.at[0], z - me.at[1]) / RUNS - 0.3 - 0.8 * dice(i + 5)
    if (t < 0 || t > STAY) continue
    const a = i * 2.399, far = (1.2 + 5.2 * dice(i + 1)) * (1 - Math.exp(-t * 0.9)), h = 2.6 + (4.6 * dice(i + 2) - 1.2) * (1 - Math.exp(-t * 0.8)) + (0.05 + 0.42 * dice(i + 3) ** 2) * t, w = (0.25 + 0.9 * dice(i + 4)) * (t - 1.2 * (1 - Math.exp(-t / 1.2)))
    put(x + Math.cos(a) * far + WIND[0] * w + 0.5 * Math.sin(t * 0.7 + i), y + h + 0.3 * Math.sin(t * 0.9 + i * 2), z + Math.sin(a) * far + WIND[1] * w + 0.5 * Math.cos(t * 0.6 + i), i, t, (0.8 + 0.5 * dice(i + 6)) * smooth(t * 2) * smooth((STAY - t) / 3))
  }
  const f = me.fly
  if (f) for (let i = 0, t = (me.now - f.tick) / 60; i < WITH; i++) {
    // They have been let go of as he was; some are quicker than he is, and some stay behind.
    const a = i * 2.399, far = 4.2 + 10 * Math.sqrt(dice(i + 31)), lags = 1.4 * (dice(i + 32) - 0.45) * t, y = me.him[1] + 2 + 13 * (dice(i + 33) - 0.62) + 0.5 * Math.sin(t * 0.8 + i) - 1.3 * dice(i + 34) * t * smooth((t - 4) / 5)
    put(me.him[0] + Math.cos(a) * far + WIND[0] * lags + 0.6 * Math.sin(t * 0.6 + i), y, me.him[2] + Math.sin(a) * far + WIND[1] * lags + 0.6 * Math.cos(t * 0.5 + i), i, t, (0.8 + 0.6 * dice(i + 35)) * smooth((t - 0.3 - 1.2 * dice(i + 36)) / 1.2) * smooth((T.long - 0.5 - 3 * dice(i + 37) - t) / 2))
  }
  return n
}

/** Light through silk: how bright a hair is for whoever looks at it, from the sun behind it or from the sky alone. */
function silk(o: V3, s: State, shot: Shot): number {
  const night = s.night ?? 0, way = unit(sub(o, shot.at)), hour = (s.game as { hour?: number } | null)?.hour ?? 0, a = (38 + (hour < 0.35 ? hour / 0.35 : 1) * 80) * Math.PI / 180
  const into = Math.max(0, way[0] * Math.cos(a) + way[2] * Math.sin(a))
  return (0.5 + 0.42 * into ** 4) * (1 - 0.8 * night)
}
/** The parachute of a clock, as large as it has to be for him: its seed hooked under his helmet, a thread, and a crown of silk three metres and a half across. `f`: its foot, and which way up. */
function parachute(sink: Sink, f: Frame, s: State, shot: Shot, much = 1): void {
  const y = unit(f.y), x = unit(cross(Math.abs(y[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0], y)), z = cross(x, y), long = 2.9 * much, crown = add(f.o, y, long), t = s.tick / 60
  const k = silk(crown, s, shot), c: RGB = [1.04 * k, 0.94 * k, 0.8 * k], px = Math.max(0.007, Math.hypot(...sub(shot.at, crown)) * 0.00075)
  const thread = (a: V3, b: V3, wide: number, ends: number, tint: RGB): void => {
    const side = unit(cross(sub(b, a), sub(a, shot.at))), n = unit(sub(shot.at, a))
    sink.room(6)
    const p = [add(a, side, wide), add(a, side, -wide), add(b, side, -ends), add(b, side, ends)] as const
    for (const i of [0, 1, 2, 0, 2, 3] as const) sink.corner(p[i][0], p[i][1], p[i][2], n[0], n[1], n[2], tint, STUFF.glow)
  }
  // The seed: brown, ribbed, as long as his forearm.
  thread(add(f.o, y, -0.34), add(f.o, y, 0.05), 0.02, 0.075, [0.3 * k, 0.21 * k, 0.12 * k])
  thread(add(f.o, y, 0.05), add(f.o, y, 0.34), 0.075, 0.03, [0.34 * k, 0.24 * k, 0.13 * k])
  thread(add(f.o, y, 0.3), crown, Math.max(0.028, px), Math.max(0.022, px), [0.86 * k, 0.8 * k, 0.62 * k])
  const N = 64
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.05 * dice(i), r = (1.62 + 0.24 * dice(i + 3)) * much, lift = 0.42 + 0.2 * dice(i + 9) + 0.05 * Math.sin(t * 5 + i), flat = add(mul(x, Math.cos(a)), z, Math.sin(a))
    const mid = add(add(crown, flat, r * 0.55), y, lift * 0.75), end = add(add(crown, flat, r), y, lift * 0.62 + 0.06 * Math.sin(t * 7 + i * 2))
    thread(crown, mid, Math.max(0.01, px), Math.max(0.008, px), c)
    thread(mid, end, Math.max(0.008, px), Math.max(0.003, px * 0.6), c)
    // Each hair has hairs of its own: they are what the air holds on to.
    for (let j = 1; j < 7; j++) {
      const u = j / 7, o = u < 0.55 ? mix3(crown, mid, u / 0.55) : mix3(mid, end, (u - 0.55) / 0.45), e = add(add(add(o, flat, 0.1), cross(flat, y), (j % 2 ? 1 : -1) * 0.13), y, 0.05)
      thread(o, e, px * 0.55, px * 0.25, c)
    }
  }
}

wears(FLIES, {
  pose(p, s) {
    const f = stormOf(s)?.fly
    if (!f) return
    // His feet keep hold of the cheese: it hangs from him as he hangs from the silk. First he is frightened, and then it is the best thing that has ever happened to him.
    const t = (s.tick - f.tick) / 60, k = smooth(t / 0.25), sway = 0.1 * Math.sin(t * 1.9), calm = smooth((t - 1.4) / 1.2)
    toward(p, k, {
      up: 0.7, coil: 0, roll: -0.05 + 0.3 * sway, side: 0.5 * sway, feet: [[0.05, 0.05, -0.25], [0.11, 0.05, 0.25]], toes: [-0.25, -0.25],
      hands: [[lerp(0.05, 0.2, calm), lerp(1.25, 0.56 + sway, calm), lerp(-0.55, -1.15, calm)], [lerp(0.05, 0.2, calm), lerp(1.25, 0.56 - sway, calm), lerp(0.55, 1.15, calm)]],
      ears: lerp(-0.9, 0.25, calm), curl: 0.7, lift: 0.25 + sway, wag: 0.4, smile: lerp(0, 1, calm), wide: 1 - calm, you: calm * smooth(Math.sin(t * 0.9) * 2),
    })
  },
  draw(sink, s, { lid }, shot) {
    const f = stormOf(s)?.fly
    if (!f) return
    const k = smooth((s.tick - f.tick) / 12), up = unit(add([0, 1, 0], [WIND[0], 0, WIND[1]], 0.12 + 0.1 * Math.sin(s.tick / 40)))
    parachute(sink, { o: add(lid.o, unit(lid.y), 0.62), x: lid.x, y: up, z: lid.z }, s, shot, 0.4 + 0.6 * k)
  },
})

/** The way one looks from in the end: from beyond the haycock, so that Greg is behind him as he comes down, and the whole of the mountain behind Greg. */
const LAST = Math.atan2(0.86, 0.51)
/** He is small under it, in the middle of the picture, and behind him the whole of the alp comes up over the grass, the sun in it; and on the way down it comes round him, slowly, to whoever has been watching all the time. */
function eye(s: State, shape: number): Eye | null {
  const me = stormOf(s), f = me?.fly
  if (!f) return null
  const t = (s.tick - f.tick) / 60, at = s.ride.at, { way } = along(f, t), u = smooth((t - 0.9) / 3.4), off = smooth((T.long - t) / 2.4), turns = smooth((t - 6.6) / 5), narrow = shape < 1 ? 1.35 : 1
  const far = lerp(7.8, 10.5, u * off) * narrow, side = (lerp(-1.6, -3.4, u) + 1.4 * Math.sin(t * 0.35)) * (1 - turns), up = lerp(0.9, 2.6, u) + 2.4 * smooth((t - 5) / 4) * off - 1.4 * turns
  const behind = Math.atan2(-way[2] * far + way[0] * side, -way[0] * far - way[2] * side), a = behind + wrap(LAST - behind) * turns, out: V3 = [Math.cos(a), 0, Math.sin(a)]
  return { at: add(add(at, out, Math.hypot(far, side)), [0, 1, 0], 2 + up), aim: add(add(at, out, -3 * u), [0, 1, 0], 2.7 - 0.2 * u + 1.2 * turns), up: [0, 1, 0], wide: lerp(0.86, 0.98, u), on: add(at, [0, 2.4, 0]), both: true }
}

export function storm(site: Site): void {
  site.actor(actor(site))
  site.lens({ id: 'meadow.flies', at: [-24, 90, -152], half: [66, 42, 40], blend: 0.9, eye: (s, shape) => eye(s, shape) })
}
