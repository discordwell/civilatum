import { add, hex, stamp, tube, turned, WORLD, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { deckChair } from '../../../roll/props/family'
import { at, line, puff, tau, wheat } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { CARTON } from '../../ride/things'
import type { Actor, Site, State } from '../../types'
import { canopyFrame } from './desert'
import { HIGH, SAND } from './ground'
import { letterbox } from './roadside'
import { Sink as Sheet } from '../../../deadwatch/ending/mesh'

// A dust devil that walks an eight between the roads. It takes up whoever rolls into it, three times round, and lets go of him
// where he is looking; mostly he lands on the canopy.

const WALK = { x: -204, z: -135, a: 16, b: 7, takes: 24 }
const T = { up: 2.3, high: 13, rounds: 3, again: 300 }
const TOP = 16
export interface DevilMe { held: number; done: number; yaw: number; from: number }

const foot = (t: number): V3 => {
  const u = (t / WALK.takes) * tau
  return [WALK.x + Math.sin(u) * WALK.a, HIGH, WALK.z + Math.sin(u * 2) * WALK.b]
}
/** Its middle at so many metres up: it bends as it goes. */
const middle = (t: number, y: number): V3 => {
  const p = foot(t - y * 0.035)
  return [p[0] + Math.sin(t * 1.7 + y * 0.35) * y * 0.05, HIGH + y, p[2] + Math.cos(t * 1.3 + y * 0.3) * y * 0.05]
}
const wide = (y: number): number => 0.75 + (Math.max(0, y) / TOP) ** 1.35 * 3.6

const devil: Actor<DevilMe> = {
  id: 'dustdevil', at: [WALK.x, HIGH, WALK.z], wakes: 130, seen: 260,
  begin: () => ({ held: 0, done: -1e6, yaw: 0, from: 0 }),
  step(me, s) {
    const t = s.tick / 60
    const r = s.ride
    if (r.kind !== 'wheel') return
    if (!me.held) {
      const [x, , z] = foot(t)
      if (s.fall || s.rail || s.held || s.tick - me.done < T.again || Math.hypot(r.at[0] - x, r.at[2] - z) > 2.4 || Math.abs(r.at[1] - HIGH) > 3) return
      me.held = s.tick
      me.yaw = r.yaw
      me.from = r.at[1]
      s.held = 'dustdevil'
      return say(s, 'whirl', 4, r.at, 1)
    }
    const u = (s.tick - me.held) / 60 / T.up
    // The keys say where he will look when it lets go.
    me.yaw -= s.input.lean * 0.025
    const y = me.from - HIGH + (T.high - me.from + HIGH) * u * u * (3 - 2 * u)
    const [x, , z] = middle(t, y)
    const a = u * T.rounds * tau + me.yaw
    const out = wide(y) * 1.15 + 0.5
    r.at = [x + Math.cos(a) * out, HIGH + y, z - Math.sin(a) * out]
    r.yaw = a + Math.PI / 2
    r.v = 0
    r.vy = 0
    r.side = 0
    r.lean = -0.5
    r.turn += 0.12
    r.air = 30
    if (u < 1) return
    me.held = 0
    me.done = s.tick
    s.held = null
    // Whoever looks about that way is thrown onto the roof.
    const [cx, , cz] = canopyFrame.o
    const [dx, dz] = [cx - r.at[0], cz - r.at[2]]
    const want = Math.atan2(-dz, dx)
    const near = Math.cos(want - me.yaw) > 0.25
    const vy = 7
    const fall = r.at[1] - (near ? HIGH + 7 : HIGH)
    const time = (vy + Math.sqrt(vy * vy + 29 * fall)) / 14.5
    Object.assign(r, { yaw: near ? want : me.yaw, v: near ? Math.min(19, Math.hypot(dx, dz) / time) : 13, vy, lean: 0, leanV: 0, air: 30, help: 90, crouch: 0, wait: null, soft: true })
    say(s, 'whirled', 3, r.at, 1)
  },
  draw(_me, s, st) { drawDevil(s, st) },
}

let box: Sheet | null = null
function carton(): Sheet {
  if (!box) CARTON.draw((box = new Sheet()))
  return box
}
function drawDevil(s: Sink, st: State) {
  const t = st.tick / 60
  // Its skin: a funnel with folds that wind up it, light and dark by turns, and a hollow top.
  const n = 13
  const rings = Array.from({ length: n + 1 }, (_, i): Ring => {
    const y = (i / n) ** 1.1 * TOP
    const r = wide(y) * (1 + 0.05 * Math.sin(t * 11 + i * 1.9))
    const k = i % 2 ? 1 : 0.88
    return { o: middle(t, y), x: [Math.cos(t * -5 - i * 0.35), 0, Math.sin(t * -5 - i * 0.35)], z: [-Math.sin(t * -5 - i * 0.35), 0, Math.cos(t * -5 - i * 0.35)], rx: r, rz: r,
      c: [SAND[0] * k, (SAND[1] + 0.1) * k, (SAND[2] + 0.14) * k] }
  })
  tube(s, rings, { c: SAND, segs: 14, caps: false, wave: (a, i) => 0.09 * Math.sin(3 * a + i * 0.9) })
  puff(s, turned(middle(t, TOP), 0), [wide(TOP) * 0.92, 0.25, wide(TOP) * 0.92], [0.78, 0.5, 0.36], 12, 0, 4)
  // Threads that wind up round it.
  for (let j = 0; j < 4; j++) {
    let was: V3 | null = null
    for (let i = 0; i <= 16; i++) {
      const y = ((i / 16) * TOP * 0.9 + 0.2)
      const a = -t * 6 + i * 0.75 + (j * tau) / 4
      const m = middle(t, y)
      const r = wide(y) * 1.13
      const p: V3 = [m[0] + Math.cos(a) * r, m[1], m[2] - Math.sin(a) * r]
      if (was && i % 5) line(s, WORLD, was, p, 0.05, wheat, 3)
      was = p
    }
  }
  // At its foot it kicks up dust.
  const f = foot(t)
  for (let i = 0; i < 9; i++) {
    const u = (t * 1.4 + i / 9) % 1
    const a = i * 2.4 + t * 2
    puff(s, { ...WORLD, o: [f[0] + Math.cos(a) * (0.8 + u * 2.4), HIGH + 0.2 + u * 0.9, f[2] + Math.sin(a) * (0.8 + u * 2.4)] }, [0.5 * (1 - u), 0.36 * (1 - u), 0.5 * (1 - u)], hex(0xffcf9a), 6, 0, 3)
  }
  // What it carries, and puts down somewhere else: it never has.
  const load = [(g: typeof WORLD) => letterbox(s, g), (g: typeof WORLD) => deckChair(s, g, 1), (g: typeof WORLD) => stamp(s, carton(), g)]
  load.forEach((draw, i) => {
    const y = 4.5 + i * 3.6 + Math.sin(t * 0.8 + i * 2) * 1.6
    const m = middle(t, y)
    const a = -t * (3.4 - i * 0.5) + i * 2.1
    const r = wide(y) * 1.5
    draw(at(turned(add(m, [Math.cos(a) * r, 0, -Math.sin(a) * r]), t * 2 + i, t * 1.3 + i, t * 1.7), [0, -0.7, 0]))
  })
}

export const theDevil = (site: Site): void => site.actor(devil)
