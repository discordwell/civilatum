import { add, atIn, ball, box, hex, mul, rod, tube, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { line } from '../../../roll/props/kit'
import { rise } from '../../land/noise'
import { say } from '../../ride'
import { towerHigh } from '../../ride/hats'
import { clamp, DT, wrap } from '../../ride/tuning'
import { leaning, unit } from '../../ride/turns'
import type { Actor, Eye, Frame, RGB, Site, State, V3 } from '../../types'
import { padOf } from './pad'
import { CASE, FLAP, ROOM } from './screen'

// What the screen runs on. Behind the broken slot it is warm and dark; there is a wheel of wire, and in it somebody who must not
// stop. He sees another one on a wheel. For a moment he does stop.

const HUB: V3 = [-3.5, ROOM + 2.75, -58.4]
const R = 2.5
/** Ticks: he slows down; one sees his face, then the mouse's, then his again; and he runs on. Squeaked at he runs twice as fast for so long. */
const SLOWS = 50, SEES = 108, SEEN = 156, LOOKS = 184, FAST = 1200
/** The way out is in the east wall: the middle of the flap; and so far before it one turns to it. */
const OUT = { x: CASE.x - 1.2, z: (FLAP.z0 + FLAP.z1) / 2, before: 4.5 }

interface Hamster {
  /** The tick he saw him first, this time. */
  met: number
  there: boolean
  /** The eye is at the west end of the room, and sees him and the way out; or at the east end, and sees him and the wheel. */
  day: boolean
  fast: number
  speed: number
  turn: number
  legs: number
}
/** In his room, and not in the slot over it any more. */
const inside = ([x, y, z]: V3): boolean => Math.abs(x) < CASE.x - 1 && z > CASE.z0 + 1.5 && z < CASE.z1 && y > ROOM - 1 && y < CASE.y1 - 3.8

/** How far he has to turn, to the left, to roll out: onto the line that goes through the flap, and along it. Whoever is beside the flap goes back a little first. */
function toDay({ at, yaw }: State['ride']): number {
  const [left, off] = [OUT.x - at[0], OUT.z - at[2]]
  const ahead = Math.abs(off) > 1 + Math.max(0, left - 1.5) ? left - OUT.before : OUT.before
  return wrap(Math.atan2(-off, ahead) - yaw)
}

/** Which way the hamster looks at him, from x to z: out of the open side of the wheel, where no wire is before his face. */
const stare = (his: V3): number => Math.min(1.05, Math.max(0.85, Math.atan2(his[2] - HUB[2], his[0] - HUB[0])))

const hamster: Actor<Hamster> = {
  id: 'heap.hamster', at: HUB, wakes: 60, seen: 60,
  begin: () => ({ met: -1e6, there: false, day: false, fast: -1e6, speed: 1, turn: 0, legs: 0 }),
  step(me, s) {
    const now = inside(s.ride.at)
    const comes = now && !me.there
    if (comes && s.tick - me.met > 1800) {
      me.met = s.tick
      say(s, 'hamster', 4, HUB)
    }
    me.there = now
    const age = s.tick - me.met
    if (age === 0) me.day = s.ride.at[0] > 11
    else if (age >= SEEN) me.day = s.ride.at[0] > (me.day || comes || age <= LOOKS ? 1 : 7)
    if (now) leads(s, age)
    // He forgets to pedal, too, once he is down from the shavings.
    if (now && age > SLOWS - 8 && age < LOOKS && s.ride.kind === 'wheel' && !s.ride.air) s.ride.v *= 0.93
    if (now && age === SEES && !s.fall) s.act = { kind: 'look', tick: s.tick }
    if (age === LOOKS && s.act?.kind === 'look') s.act = null
    const want = age < SLOWS ? 0.35 : age < LOOKS ? 0 : s.tick - me.fast < FAST ? 2.3 : 1
    me.speed += (want - me.speed) * 0.09
    const pad = padOf(s)
    // While they look at each other nobody turns the wheel, and outside it goes dark.
    if (pad && age > SLOWS - 6 && age < LOOKS + 14) pad.dark = s.tick + 2
    // At night he sleeps where he stands.
    if (s.night && s.night > 0.6) me.speed *= 0.8
    me.turn += me.speed * 0.1
    me.legs += me.speed * 0.055
  },
  heard(me, s) {
    if (!inside(s.ride.at)) return
    me.fast = s.tick
    const pad = padOf(s)
    if (pad) pad.quick = s.tick
    say(s, 'faster', 3, HUB)
  },
  draw(me, sink, s, shot) {
    // From outside nobody sees into his room.
    if (Math.hypot(HUB[0] - shot.at[0], HUB[2] - shot.at[2]) > 42 || Math.abs(shot.at[1] - ROOM) > 16) return
    wheel(sink, me)
    const his = s.fall ? s.fall.him.at : s.ride.at
    const looks = s.tick - me.met > SLOWS - 20 && s.tick - me.met < LOOKS
    him(sink, me, s, looks ? -stare(his) : null)
  },
}

/** There is one way out of here, and the day comes in there. While one sees the hamster he turns to it; and whoever holds W and nothing else rolls to it. */
function leads(s: State, age: number): void {
  const r = s.ride
  if (s.fall || r.kind !== 'wheel' || r.air) return
  const off = toDay(r)
  if (age >= SEEN && age < LOOKS) r.yaw = wrap(r.yaw + off / (LOOKS - age))
  else if (age >= LOOKS && s.input.drive > 0 && !s.input.lean) {
    r.yaw = wrap(r.yaw + clamp(off * 4, -2.6, 2.6) * DT)
    // Round a bend as tight as this he goes slowly.
    if (Math.abs(off) > 0.4 && r.v > 3) r.v *= 0.95
  }
}

const wire = hex(0xb7c4d8), stand = hex(0xe5533d), fur = hex(0xe39a4e), belly = hex(0xfff0d6), pink = hex(0xff9aa0), black = hex(0x1b1426), copper = hex(0xe58437), gold = hex(0xffd23c)

function wheel(s: Sink, me: Hamster): void {
  const at = (a: number, z: number, r = R): V3 => [HUB[0] + Math.cos(a) * r, HUB[1] + Math.sin(a) * r, HUB[2] + z]
  const n = 22
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - me.turn, b = a + (2 * Math.PI) / n
    for (const z of [-0.85, 0.85]) rod(s, at(a, z), at(b, z), 0.055, wire, 1, 5)
    rod(s, at(a, -0.85), at(a, 0.85), 0.045, i % 11 ? wire : gold, 1, 4)
    if (i % 7 === 0) rod(s, at(a, -0.85), [HUB[0], HUB[1], HUB[2] - 0.85], 0.05, wire, 1, 4)
  }
  // It hangs from the lid, so that nothing stands before him. It drives a dynamo, and that a lamp.
  for (const x of [-1.6, 1.6]) rod(s, [HUB[0] + x, CASE.y1 - 1, HUB[2] - 1.15], [HUB[0], HUB[1], HUB[2] - 1.05], 0.13, stand, 1, 7)
  rod(s, [HUB[0], HUB[1], HUB[2] - 0.85], [HUB[0], HUB[1], HUB[2] - 2], 0.12, wire, 1, 6)
  tube(s, [-2, -3.2].map((z) => ({ o: [HUB[0], HUB[1], HUB[2] + z] as V3, x: [1, 0, 0] as V3, z: [0, 1, 0] as V3, rx: 0.8, rz: 0.8 })), { c: copper, segs: 14, stuff: 1 })
  const bright = Math.min(1, me.speed)
  ball(s, turned([HUB[0], HUB[1] + 1, HUB[2] - 2.6], 0), [0.24, 0.3, 0.24], [0.15 + 0.1 * bright, 0.3 + 0.66 * bright, 0.2 + 0.25 * bright], 33, 10)
}

/** Round, and all cheeks. */
function him(s: Sink, me: Hamster, st: State, looks: number | null): void {
  const t = me.legs * 2 * Math.PI
  const bob = Math.abs(Math.sin(t)) * 0.1 * Math.min(1, me.speed)
  const f = turned([HUB[0], HUB[1] - R + 0.12 + bob, HUB[2]], 0, 0, 0.12 * Math.min(1.6, me.speed))
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  const part = (o: V3): Frame => ({ ...f, o })
  ball(s, part(p(-0.1, 0.78, 0)), [0.86, 0.72, 0.7], fur, 0, 16)
  ball(s, part(p(0.02, 0.62, 0)), [0.7, 0.56, 0.62], belly, 0, 14)
  const h = turned(p(0.62, 1.12, 0), looks ?? 0, 0, looks === null ? 0 : 0.1)
  const q = (x: number, y: number, z: number): V3 => atIn(h, [x, y, z])
  const on = (o: V3): Frame => ({ ...h, o })
  ball(s, h, [0.56, 0.5, 0.56], fur, 0, 16)
  const blink = (looks === null && st.tick % 190 < 7) || (st.night ?? 0) > 0.6 ? 0.15 : 1
  const wide = looks === null ? 1 : 1.35
  for (const z of [-1, 1]) {
    ball(s, on(q(0.2, -0.16, 0.34 * z)), [0.32, 0.27, 0.27], belly, 0, 12)
    ball(s, on(q(-0.16, 0.5, 0.36 * z)), [0.09, 0.2, 0.17], pink, 0, 10)
    ball(s, on(q(0.46, 0.14, 0.24 * z)), [0.09, 0.13 * blink * wide, 0.1 * wide], black, 1, 10)
    ball(s, on(q(0.53, 0.19, 0.22 * z)), [0.03, 0.04, 0.04], [1, 1, 1], 3, 6)
    line(s, h, [0.5, -0.12, 0.2 * z], [0.62, -0.05, 0.72 * z], 0.012, black, 4)
    // He runs: two and two.
    for (const [x, ph] of [[0.42, 0], [-0.5, Math.PI]] as const) {
      const a = t + ph + (z > 0 ? 0.5 : 0)
      const run = Math.min(1, me.speed)
      ball(s, part(p(x + Math.cos(a) * 0.32 * run, 0.13 + Math.max(0, Math.sin(a)) * 0.22 * run, 0.36 * z)), [0.2, 0.11, 0.12], pink, 0, 8)
    }
  }
  ball(s, on(q(0.58, 0, 0)), [0.08, 0.06, 0.08], pink, 1, 8)
  // A sweatband: he has been at it for years.
  tube(s, [0.2, 0.32].map((y) => ({ o: q(0, y, 0), x: h.x, z: h.z, rx: 0.56 - (y - 0.2) * 0.55, rz: 0.56 - (y - 0.2) * 0.55 })), { c: hex(0xf0453c), segs: 16, caps: false })
}

const WEST = -11, SOUTH = -53.1, NORTH = -66.7
const warm = [hex(0x2b1a26), hex(0x47272b), hex(0x6d3b2b), hex(0x95552f)] as const, straw = hex(0xd99a45), glint = hex(0xffd98a)
const FLAT = 3
/** Two coils of copper wire, against the north wall. */
const COILS = [[-3.4, -65.4], [7.4, -65.6]] as const

/** The room: warm and dark, and all the light in it is round the wheel. His bedding lies against its back wall, and who falls in falls on that. */
export function machine(site: Site): void {
  site.actor(hamster)
  const { x, y1 } = CASE
  const east = x - 1.25, top = y1 - 0.95
  const quad = (s: Sink, a: V3, b: V3, c: V3, d: V3, n: V3, tint: RGB): void => s.quad(a, b, c, d, n, tint, FLAT)
  site.draw((s) => {
    quad(s, [WEST, ROOM, NORTH], [WEST, ROOM, SOUTH], [east + 1.3, ROOM, SOUTH], [east + 1.3, ROOM, NORTH], [0, 1, 0], warm[0])
    quad(s, [WEST, ROOM, NORTH], [WEST, ROOM, SOUTH], [WEST, top, SOUTH], [WEST, top, NORTH], [1, 0, 0], warm[1])
    quad(s, [WEST, ROOM, SOUTH], [east, ROOM, SOUTH], [east, top, SOUTH], [WEST, top, SOUTH], [0, 0, -1], warm[1])
    quad(s, [WEST, ROOM, NORTH], [east, ROOM, NORTH], [east, top, NORTH], [WEST, top, NORTH], [0, 0, 1], warm[0])
    // Round the way out.
    for (const [z0, z1, low, high] of [[NORTH, FLAP.z0, ROOM, top], [FLAP.z1, SOUTH, ROOM, top], [FLAP.z0, FLAP.z1, FLAP.y, top]] as const)
      quad(s, [east, low, z0], [east, low, z1], [east, high, z1], [east, high, z0], [-1, 0, 0], warm[1])
  }, { solid: true, floor: 'card', seen: 90 })
  site.draw((s) => {
    // His bedding: shavings, up against the wall.
    const n = 14
    const at = (i: number, j: number): V3 => {
      const u = i / n, v = j / 3
      const lumpy = 0.22 * Math.sin(i * 2.3 + j * 1.7) + 0.16 * Math.sin(i * 5.1 - j)
      return [WEST + (east - WEST) * u, ROOM + 3.5 * v + (j ? lumpy : -0.1), SOUTH - 4.7 * (1 - v) + (j === 0 ? lumpy * 2 : 0)]
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) quad(s, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), [0, 0.8, -0.6], mul(straw, 0.62 + 0.1 * j + 0.09 * ((i * 5 + j * 3) % 4)))
  }, { solid: true, floor: 'cloth', seen: 90 })
  site.draw((s) => {
    // The light of the wheel, on the wall behind it and on the floor, in rings.
    const disc = (o: V3, a: V3, b: V3, n: V3, r: number, tint: RGB): void => {
      for (let i = 0; i < 28; i++) {
        const p = (q: number): V3 => add(add(o, a, Math.cos((q / 28) * 2 * Math.PI) * r), b, Math.sin((q / 28) * 2 * Math.PI) * r)
        s.room(3)
        for (const v of [o, p(i), p(i + 1)]) s.corner(v[0], v[1], v[2], n[0], n[1], n[2], tint, FLAT)
      }
    }
    for (const [i, r] of [2.9, 2.2].entries()) disc([WEST + 0.03 * (i + 1), HUB[1] - 0.1, HUB[2] - 1.2], [0, 0, 1], [0, 1, 0], [1, 0, 0], r, warm[i + 2]!)
    for (const [i, r] of [6.2, 4.2, 2.6].entries()) disc([HUB[0], ROOM + 0.02 * (i + 1), HUB[2] - 1.2], [1, 0, 0], [0, 0, 1], [0, 1, 0], Math.min(r, 6.2), warm[i + 1]!)
    // The day comes in where the flap is.
    quad(s, [east + 1.2, ROOM + 0.03, FLAP.z0], [east + 1.2, ROOM + 0.03, FLAP.z1], [east - 4.4, ROOM + 0.03, FLAP.z1 - 0.7], [east - 4.4, ROOM + 0.03, FLAP.z0 - 0.7], [0, 1, 0], glint)
    // Lines of copper, all of them to the wheel.
    for (let i = 0; i < 6; i++) {
      const z = NORTH + 1.6 + i * 1.35
      box(s, turned([5.5 + (i % 3) * 0.7, ROOM + 0.05, z], 0), [5.4 - (i % 3) * 1.1, 0.015, 0.07], mul(copper, 0.62), FLAT)
    }
  }, { seen: 90 })
  site.draw((s) => {
    for (const [a, b, w, d, h, c] of [[-9.2, -64.6, 1.3, 1.5, 2.3, 0x24518f], [-6.3, -65.6, 1, 0.8, 1.2, 0x3a2146], [3.4, -65.7, 1.7, 0.7, 1.3, 0x3a2146], [0.2, -65.8, 0.8, 0.7, 3, 0xb0402f]] as const) {
      box(s, turned([a, ROOM + h / 2, b], 0), [w, h / 2, d], hex(c))
      box(s, turned([a, ROOM + h + 0.03, b], 0), [w * 0.7, 0.03, d * 0.6], hex(0xb7c4d8), 1)
    }
    for (const [a, b] of COILS) for (let i = 0; i < 9; i++) tube(s, [0, 0.16].map((q) => ({ o: [a, ROOM + 0.2 + i * 0.24 + q, b] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.9, rz: 0.9 })), { c: copper, segs: 14, stuff: 1, caps: false })
  }, { solid: true, floor: 'card', seen: 90 })
  // Nobody gets into a coil from above.
  site.draw((s) => COILS.forEach(([a, b]) => box(s, turned([a, ROOM + 1.15, b], 0), [0.8, 1.13, 0.8], copper)), { solid: 'only' })
  site.lens({ id: 'heap.machine', at: [0, (ROOM + y1) / 2, (NORTH + SOUTH) / 2], half: [x - 1, 4.4, 7.6], blend: 0.01, eye: looksAt })
}

/** The eye in his room: from the corner on both of them; and while they look at each other, on the one and on the other. */
function looksAt(s: State, shape: number): Eye | null {
  if (!inside(s.ride.at)) return null
  const p = s.fall ? s.fall.him.at : s.ride.at
  const me = s.cast['heap.hamster'] as Hamster | undefined
  const age = me ? s.tick - me.met : 1e6
  // In a narrow window the streamer's face lies over more of it: they sit further left.
  const [left, more] = shape < 1.2 ? [0.26, 0.16] : [0, 0]
  if (age >= SEES && age < SEEN) {
    // Him, as the hamster sees him: his head is where the cheese leans it, and the slope of the bedding under it.
    const to = Math.atan2(p[2] - HUB[2], p[0] - HUB[0])
    const [c, n] = [Math.cos(to), Math.sin(to)]
    const { y } = s.ride.kind === 'wheel' && !s.fall ? leaning(s.ride.yaw, s.ride.lean, unit(s.ride.up)) : { y: [0, 0.16, 0] }
    const head: V3 = [p[0] + y[0] * 2.5, p[1] + y[1] * 2.5, p[2] + y[2] * 2.5]
    // With his hats on, as many as there is room for.
    const tall = Math.min(2.4, towerHigh(s))
    const far = 4.4 + tall
    return { at: [head[0] - c * far, head[1] + 0.3, head[2] - n * far], aim: [head[0] - n * (0.35 + left), head[1] - 0.15 + tall * 0.35, head[2] + c * (0.35 + left)], up: [0, 1, 0], wide: 0.6 + more }
  }
  if (age >= SLOWS && age < LOOKS) {
    // And the hamster, as he sees him.
    const a = stare(p)
    const face: V3 = [HUB[0] + 0.62, HUB[1] - R + 1.2, HUB[2]]
    return { at: [face[0] + Math.cos(a) * 2.9, face[1] + 0.75, face[2] + Math.sin(a) * 2.9], aim: [face[0] + left * Math.sin(a), face[1] - 0.1, face[2] + 0.15 - left * Math.cos(a)], up: [0, 1, 0], wide: 0.66 + more }
  }
  // The eye is at the other end of the room. He is on the left in the picture, never far from its middle, and beside him the wheel or the day.
  const day = !!me?.day
  // The nearer he is to the flap, the straighter one looks out of it after him.
  const at: V3 = day ? [Math.max(-9.5, p[0] - 8.5), ROOM + 4.7, SOUTH - 1.3 - 5.6 * rise(9, 15, p[0])] : [clamp(p[0] + 8, 8, 14.4), ROOM + 4.6, NORTH + 1.1]
  const by: V3 = day ? [OUT.x, ROOM + 1.7, OUT.z] : HUB
  const [him, it] = [p, by].map((q) => Math.atan2(q[2] - at[2], q[0] - at[0])) as [number, number]
  const narrow = shape < 1.2
  const a = him + clamp(wrap(it - him) / 2, narrow ? 0.12 : -0.06, narrow ? 0.3 : 0.44)
  const far = Math.hypot(p[0] - at[0], p[2] - at[2])
  return { at, aim: [at[0] + Math.cos(a) * far, p[1] + (s.fall ? 0.9 : 2), at[2] + Math.sin(a) * far], up: [0, 1, 0], wide: narrow ? 1.25 : 0.86 }
}
