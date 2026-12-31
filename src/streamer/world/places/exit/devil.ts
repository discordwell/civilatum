import { add, cross, hex, mul, smooth, stamp, sub, turned, unit, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { deckChair } from '../../../roll/props/family'
import { at, puff, tau, wheat } from '../../../roll/props/kit'
import { JOINTS, tinLeaf, whirl, wideAt as wide } from '../../cast/figures'
import { draws } from '../../isle/mouth'
import { say } from '../../ride/moments'
import { CARTON } from '../../ride/things'
import type { Actor, Site } from '../../types'
import { canopyFrame } from './desert'
import { HIGH } from './ground'
import { carried } from './last/carried'
import { letterbox } from './roadside'
import { Sink as Sheet } from '../../../deadwatch/ending/mesh'

// A dust devil of tin (cast/figures/whirl.ts) that walks an eight between the roads. It takes up whoever rolls into it, three times round, and lets go of him
// where he is looking; mostly he lands on the canopy.

const WALK = { x: -204, z: -135, a: 16, b: 7, takes: 24 }
const T = { up: 2.3, high: 13, rounds: 3, again: 300 }
const TOP = 16
export interface DevilMe { held: number; done: number; yaw: number; from: number }

export const foot = (t: number): V3 => {
  const u = (t / WALK.takes) * tau
  return [WALK.x + Math.sin(u) * WALK.a, HIGH, WALK.z + Math.sin(u * 2) * WALK.b]
}
/** Its middle at so many metres up: it bends as it goes. */
const middle = (t: number, y: number): V3 => {
  const p = foot(t - y * 0.035)
  return [p[0] + Math.sin(t * 1.7 + y * 0.35) * y * 0.05, HIGH + y, p[2] + Math.cos(t * 1.3 + y * 0.3) * y * 0.05]
}
const RUST = hex(0xb5643c)

const devil: Actor<DevilMe> = {
  id: 'dustdevil', at: [WALK.x, HIGH, WALK.z], wakes: 130, seen: 260,
  begin: () => ({ held: 0, done: -1e6, yaw: 0, from: 0 }),
  step(me, s) {
    const t = s.tick / 60
    const r = s.ride
    if (r.kind !== 'wheel') return
    if (!me.held) {
      const [x, , z] = foot(t)
      // It is a wind: whoever comes at it is drawn in from further off than it is wide.
      if (s.tick - me.done >= T.again) draws(s, 'dustdevil', [{ at: [x, HIGH, z], deep: 17 }])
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
    // Flung outwards: leaning in he was in the tin, and nobody saw him.
    r.lean = 0.5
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
  draw(me, s, st) { drawDevil(s, st.tick / 60, me.held ? Math.min(1, (st.tick - me.held) / 18) : Math.max(0, 1 - (st.tick - me.done) / 22)) },
}

let box: Sheet | null = null
function carton(): Sheet {
  if (!box) CARTON.draw((box = new Sheet()))
  return box
}
/** It winds itself up, tighter and tighter, and lets go: 0 to 1, and then a little beyond. Nobody else does that. */
const coils = (t: number): number => { const u = (t / 6.7) % 1; return u < 0.34 ? smooth(u / 0.34) : u < 0.6 ? Math.exp(-(u - 0.34) * 22) * Math.cos((u - 0.34) * 95) : 0 }
/** `grip`: how tightly it is wound round somebody, 0 to 1. Whoever it takes up is outside of it, and not somewhere in the tin. */
export function drawDevil(s: Sink, t: number, grip = 0) {
  const coil = Math.max(coils(t), grip)
  // Its strip of tin bends as it goes: a joint every two metres, each a little behind the one below it.
  whirl(s, JOINTS.map((h, i): Frame => {
    const y = h * (1 - 0.055 * coil), [o, on] = [middle(t, y), middle(t, y + 0.5)], up = unit(sub(on, o)), turn = t * -5 - coil * 1.1 * (h / TOP), k = 1 + 0.045 * Math.sin(t * 11 + i * 1.9) - 0.05 * coil - 0.3 * grip
    const x = unit(add([Math.cos(turn), 0, Math.sin(turn)], up, -(Math.cos(turn) * up[0] + Math.sin(turn) * up[2])))
    return { o, x: mul(x, k), y: up, z: mul(cross(x, up), k) }
  }))
  // Leaves of the same tin that go round with it.
  for (let i = 0; i < 16; i++) {
    const y = ((i / 16 + t * 0.09) % 1) * TOP * 0.95, m = middle(t, y), a = -t * (7 - y * 0.22) + i * 2.4, r = wide(y) * 1.16 + 0.35
    tinLeaf(s, turned([m[0] + Math.cos(a) * r, m[1], m[2] - Math.sin(a) * r], a + i, t * 5 + i), i % 3 ? wheat : RUST)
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

export const theDevil = (site: Site): void => {
  site.actor(devil)
  carried(site, [WALK.x, HIGH, WALK.z])
}
