import { add, atIn, ball, box, hex, mul, rod, tube, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { line } from '../../../roll/props/kit'
import { say } from '../../ride'
import type { Actor, Eye, Frame, Site, State, V3 } from '../../types'
import { padOf } from './pad'
import { CASE, ROOM } from './screen'

// What the screen runs on. Behind the broken slot it is warm and dark; there is a wheel of wire, and in it somebody who must not
// stop. He sees another one on a wheel. For a moment he does stop.

const HUB: V3 = [-3.5, ROOM + 2.75, -58.4]
const R = 2.5
/** Ticks: he slows down, they look at each other, he runs on. Squeaked at he runs twice as fast for so long. */
const SLOWS = 50, LOOKS = 150, FAST = 1200

interface Hamster {
  /** The tick he saw him first, this time. */
  met: number
  there: boolean
  fast: number
  speed: number
  turn: number
  legs: number
}
const inside = ([x, y, z]: V3): boolean => Math.abs(x) < CASE.x - 1 && z > CASE.z0 + 1.5 && z < CASE.z1 && y > ROOM - 1 && y < CASE.y1 - 1.4

const hamster: Actor<Hamster> = {
  id: 'heap.hamster', at: HUB, wakes: 60, seen: 60,
  begin: () => ({ met: -1e6, there: false, fast: -1e6, speed: 1, turn: 0, legs: 0 }),
  step(me, s) {
    const now = inside(s.ride.at)
    if (now && !me.there && s.tick - me.met > 1800) {
      me.met = s.tick
      say(s, 'hamster', 4, HUB)
    }
    me.there = now
    const age = s.tick - me.met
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
    him(sink, me, s, looks ? Math.atan2(HUB[2] - his[2], his[0] - HUB[0]) : null)
  },
}

const wire = hex(0xb7c4d8), stand = hex(0xe5533d), fur = hex(0xe39a4e), belly = hex(0xfff0d6), pink = hex(0xff9aa0), black = hex(0x1b1426), board = hex(0x1f8a5b), copper = hex(0xe58437), gold = hex(0xffd23c)

function wheel(s: Sink, me: Hamster): void {
  const at = (a: number, z: number, r = R): V3 => [HUB[0] + Math.cos(a) * r, HUB[1] + Math.sin(a) * r, HUB[2] + z]
  const n = 22
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - me.turn, b = a + (2 * Math.PI) / n
    for (const z of [-0.85, 0.85]) rod(s, at(a, z), at(b, z), 0.055, wire, 1, 5)
    rod(s, at(a, -0.85), at(a, 0.85), 0.045, i % 11 ? wire : gold, 1, 4)
    if (i % 7 === 0) rod(s, at(a, -0.85), [HUB[0], HUB[1], HUB[2] - 0.85], 0.05, wire, 1, 4)
  }
  for (const x of [-1.5, 1.5]) rod(s, [HUB[0] + x, ROOM, HUB[2] - 1.15], [HUB[0], HUB[1], HUB[2] - 1.05], 0.13, stand, 1, 7)
  // It drives a dynamo, and that a lamp.
  rod(s, [HUB[0], HUB[1], HUB[2] - 0.85], [HUB[0], HUB[1], HUB[2] - 2], 0.12, wire, 1, 6)
  tube(s, [-2, -3.2].map((z) => ({ o: [HUB[0], HUB[1], HUB[2] + z] as V3, x: [1, 0, 0] as V3, z: [0, 1, 0] as V3, rx: 0.8, rz: 0.8 })), { c: copper, segs: 14, stuff: 1 })
  const bright = Math.min(1, me.speed)
  ball(s, turned([HUB[0] + 4.2, ROOM + 1.3, HUB[2] - 2.3], 0), [0.34, 0.42, 0.34], [0.15 + 0.1 * bright, 0.3 + 0.66 * bright, 0.2 + 0.25 * bright], 33, 10)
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

/** The room: the green floor of a machine, coils and boxes on it, dust. */
export function machine(site: Site): void {
  site.actor(hamster)
  const { x, z0, z1, y1 } = CASE
  site.draw((s) => box(s, turned([0, ROOM - 0.3, (z0 + z1) / 2 + 0.4], 0), [x - 1.2, 0.3, (z1 - z0) / 2 - 1.2], board), { solid: true, floor: 'card', seen: 90 })
  site.draw((s) => {
    for (const [a, b, w, d, h, c] of [[8, -53.6, 2.2, 1.4, 1.5, 0x2a2140], [-11.5, -54.5, 1.6, 1.6, 2.6, 0x2374de], [-12, -62, 2, 1.5, 1.1, 0x2a2140], [3.2, -52.8, 1, 0.9, 2.9, 0xe5533d], [-8, -52.7, 0.9, 0.9, 1.9, 0xffbd17]] as const) {
      box(s, turned([a, ROOM + h / 2, b], 0), [w, h / 2, d], hex(c))
      box(s, turned([a, ROOM + h + 0.03, b], 0), [w * 0.7, 0.03, d * 0.6], hex(0xb7c4d8), 1)
    }
    for (const [a, b] of [[11.5, -53], [-13, -57.5]] as const) for (let i = 0; i < 9; i++) tube(s, [0, 0.16].map((q) => ({ o: [a, ROOM + 0.2 + i * 0.24 + q, b] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.9, rz: 0.9 })), { c: copper, segs: 14, stuff: 1, caps: false })
  }, { solid: true, floor: 'card', seen: 90 })
  site.draw((s) => {
    // Lines of copper on the floor, all of them to the wheel.
    for (let i = 0; i < 9; i++) {
      const z = z0 + 3.2 + i * 1.7
      box(s, turned([4.5, ROOM + 0.02, z], 0), [7 - (i % 3) * 1.6, 0.015, 0.09], gold)
      box(s, turned([-9.5, ROOM + 0.02, z + 0.5], 0), [3.4 + (i % 2) * 1.4, 0.015, 0.09], gold)
    }
  }, { seen: 70 })
  site.lens({ id: 'heap.machine', at: [0, (ROOM + y1) / 2, (z0 + z1) / 2], half: [x - 1, 4.4, (z1 - z0) / 2 - 1], blend: 0.01, eye(s): Eye | null {
    const p = s.fall ? s.fall.him.at : s.ride.at
    if (!inside(s.ride.at)) return null
    const m: V3 = add(mul(p, 0.45), HUB, 0.55)
    return { at: [13.6, ROOM + 5.1, -67.4], aim: [m[0], ROOM + 1.6, m[2]], up: [0, 1, 0], wide: 0.95 }
  } })
}
