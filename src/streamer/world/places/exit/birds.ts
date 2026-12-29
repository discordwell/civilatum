import { add, atIn, hex, mul, Sink, stamp, turned, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, line, orange, puff, sides, white } from '../../../roll/props/kit'
import { find } from '../../isle/finds'
import { lift, type LiftPose } from '../../isle/lift'
import { say } from '../../ride/moments'
import { lineOf, onLine } from '../../ride/rails'
import type { Actor, Rail, Site, State, World } from '../../types'
import { poleFrames, POLES, WIRES } from './desert'
import { by, HIGH } from './ground'
import { breathAt } from './storm'

// The three wires: each one narrower to the feet than the one before it. Pigeons sit on them, shuffle along before whoever
// comes, and fly off at the end. The last one of the last wire does not.

const KEEN = [0.5, 0.75, 1]
const RAILS: readonly Rail[] = WIRES.map((points, i) => ({ id: `exit.wire-${i + 1}`, kind: 'wire', points, reach: 1.3, keen: KEEN[i]!, both: true, speed: 0.3 }))
/** Where the pigeons sit, as parts of their wire: one, two, three. */
const PERCHES: readonly (readonly number[])[] = [[0.55], [0.42, 0.6], [0.36, 0.5, 0.64]]
const DT = 1 / 60

const slate = hex(0x7c7aa8), pale = hex(0xb9b6d6), neck = hex(0x4fae9a)
/** As high as his knee, looking along +x. `flap` 0 to 1, `scared` 0 to 1: how low it ducks and how wide its eyes are. */
export function pigeon(s: Sink, f: Frame, step = 0, flap = 0, scared = 0, shut = 0): void {
  const b = at(f, [0, 0.36 - scared * 0.08, 0], 0, Math.sin(step) * 0.12)
  puff(s, b, [0.34, 0.25 + scared * 0.03, 0.24], slate, 10)
  puff(s, at(b, [-0.34, 0.03, 0], 0, 0, 0.25), [0.22, 0.05, 0.13], hex(0x55537f), 6)
  const head = at(b, [0.24 + 0.07 * Math.sin(step * 2), 0.29 - scared * 0.12, 0])
  puff(s, at(b, [0.2, 0.15, 0], 0, 0, -0.5), [0.15, 0.2, 0.15], neck, 8)
  puff(s, head, [0.17, 0.16, 0.15], slate, 9)
  puff(s, at(head, [0.19, -0.02, 0]), [0.09, 0.035, 0.04], hex(0x3a3550), 5)
  puff(s, at(head, [0.13, 0.03, 0]), [0.045, 0.04, 0.05], white, 5)
  for (const k of sides) {
    const e = at(head, [0.07, 0.05, 0.12 * k], -k * 0.9)
    if (shut) puff(s, e, [0.03, 0.012, 0.05], ink, 5)
    else {
      puff(s, e, [0.035, 0.05 + scared * 0.02, 0.05 + scared * 0.02], orange, 7)
      puff(s, at(e, [0.02, 0, 0]), [0.025, 0.028 - scared * 0.008, 0.028 - scared * 0.008], ink, 5)
    }
    puff(s, at(b, [-0.04, 0.06, 0.2 * k], 0, -k * (0.15 + flap * 1.35), 0), [0.26, 0.05 + 0.03 * flap, 0.13 + 0.26 * flap], pale, 7)
    line(s, f, [0.02, 0.16, 0.08 * k], [0.04, 0.02, 0.08 * k], 0.022, orange, 4)
  }
}

/** The same, out of a few poses that are drawn once. */
const poses = new Map<number, Sink>()
function quick(s: Sink, f: Frame, step: number, flap: number): void {
  const [a, b] = [Math.round((((step / 6.2832) % 1) + 1) * 10) % 10, Math.round(flap * 5)]
  let p = poses.get(a * 10 + b)
  if (!p) {
    poses.set(a * 10 + b, (p = new Sink()))
    pigeon(p, WORLD, (a / 10) * 6.2832, b / 5)
  }
  stamp(s, p, f)
}

interface Bird { along: number; step: number; up: number; v: V3; at: V3 }
/** `hum`: the tick at which the wet wire strikes next, seen a moment before; and to which side. */
export interface BirdsMe { wires: Bird[][]; alone: number; hum: number; side: number }
/** The wet wire: so many ticks between two strikes at least and at most, how long one sees it come, and how hard it throws him. */
const HUM = { from: 95, to: 160, warns: 46, lasts: 14, kick: 24, shove: 1.6 }
/** What a pigeon does to the wire when it leaves. */
const HOP = 0.7

const home = (w: World, i: number, k: number): Bird => {
  const l = lineOf(RAILS[i]!)
  const along = PERCHES[i]![k]! * l.long
  return { along, step: 0, up: 0, v: [0, 0, 0], at: onLine(l, along).at }
}
const birds: Actor<BirdsMe> = {
  id: 'pigeons', at: [-208, HIGH + 9, -176], wakes: 130, seen: 200,
  begin: () => ({ wires: [], alone: 0, hum: 0, side: 1 }),
  step(me, s, w) {
    if (!me.wires.length) me.wires = PERCHES.map((p, i) => p.map((_, k) => home(w, i, k)))
    const on = s.rail && !s.rail.back ? RAILS.findIndex((r) => r.id === s.rail!.id) : -1
    me.alone = s.rail ? 0 : me.alone + 1
    me.wires.forEach((list, i) => {
      const l = lineOf(RAILS[i]!)
      list.forEach((b, k) => {
        if (b.up) {
          b.up++
          b.v = [b.v[0], b.v[1] + 3 * DT, b.v[2]]
          b.at = add(b.at, b.v, DT)
          // When nobody has been there for a while they sit there again.
          if (b.up > 700 && me.alone > 500) list[k] = home(w, i, k)
          return
        }
        const p = onLine(l, b.along)
        b.at = p.at
        if (on !== i) return
        const next = s.rail!.along + 2.3 + k * 0.8
        if (next > b.along) {
          b.step += (next - b.along) * 7
          b.along = next
        }
        // At the end of the wire off they go, one after the other.
        if (b.along > l.long - 0.4 || s.input.squeak) {
          b.up = 1
          b.v = [Math.cos(k * 2 + i) * 4, 4.5 + k, Math.sin(k * 2 + i) * 4 - 2]
          say(s, 'pigeon', 1, b.at, 0.5 + k * 0.2)
          if (s.rail && s.ride.kind === 'wheel') s.ride.leanV += (k % 2 ? HOP : -HOP) * KEEN[i]!
        }
      })
    })
    if (s.rail?.id !== RAILS[2]!.id || s.ride.kind !== 'wheel') {
      me.hum = 0
      return
    }
    // It is wet, and there is something in it. One sees it run along the wire before it is there.
    if (!me.hum || s.tick >= me.hum) {
      const u = Math.abs(Math.sin(s.tick * 12.9898 + s.seed)) % 1
      me.hum = s.tick + HUM.from + Math.floor(u * (HUM.to - HUM.from))
      me.side = u * 10 % 1 > 0.5 ? 1 : -1
      return
    }
    // It throws him for as long as it passes. Who leans against it in time stays on.
    if (s.tick === me.hum - HUM.lasts) say(s, 'zap', 2, s.ride.at, 1)
    if (s.tick > me.hum - HUM.lasts) {
      s.ride.leanV += me.side * HUM.kick * DT
      s.ride.lean += me.side * HUM.shove * DT
    }
  },
  draw(me, s, st, shot) {
    const lift = breathAt(st.tick * DT).full * 0.07
    me.wires.forEach((list, i) => list.forEach((b) => {
      const far = Math.hypot(b.at[0] - shot.at[0], b.at[2] - shot.at[2])
      if (b.up > 260 || far > 140) return
      const p = onLine(lineOf(RAILS[i]!), b.along)
      const yaw = b.up ? Math.atan2(-b.v[2], b.v[0]) : Math.atan2(-p.go[2], p.go[0]) + (b.step ? 0 : 0.6 * Math.sin(st.tick * 0.013 + b.along))
      const f = turned(add(b.at, [0, 1, 0], lift + 0.05), yaw)
      const large = 1.25
      quick(s, { ...f, x: mul(f.x, large), y: mul(f.y, large), z: mul(f.z, large) }, b.step, b.up ? Math.abs(Math.sin(b.up * 0.55)) : 0)
    }))
    rain(s, st)
    const left = me.hum - HUM.lasts - st.tick
    if (me.hum && left < HUM.warns && st.rail) spark(s, st, Math.max(0, left / HUM.warns), me.side)
  },
}
/** The cloud on the lead rains on the end of the last wire; now and then the wire answers. */
function rain(s: Sink, st: State) {
  const l = lineOf(RAILS[2]!)
  for (let i = 0; i < 18; i++) {
    const u = (st.tick * 0.03 + i * 0.37) % 1
    const p = onLine(l, l.long * (0.62 + 0.38 * (((i * 0.618) % 1)))).at
    const y = p[1] + 3.4 * (1 - u) - 0.2
    line(s, WORLD, [p[0] + Math.sin(i * 5) * 0.8, y + 0.22, p[2] + Math.cos(i * 3) * 0.8], [p[0] + Math.sin(i * 5) * 0.8, y - 0.12, p[2] + Math.cos(i * 3) * 0.8], 0.018, hex(0x9fd0f5), 3)
  }
  if (st.tick % 97 < 5) {
    const a = onLine(l, l.long * (0.6 + 0.35 * Math.abs(Math.sin(st.tick)))).at
    for (let i = 0; i < 4; i++) line(s, WORLD, a, add(a, [Math.sin(i * 1.7 + st.tick) * 0.45, Math.cos(i * 1.7 + st.tick) * 0.45, 0]), 0.025, [1, 1, 0.75], 3)
  }
}

/** It comes from the pole ahead, and to the side it will throw him to. */
function spark(s: Sink, st: State, u: number, side: number) {
  const l = lineOf(RAILS[2]!)
  const p = onLine(l, Math.min(l.long, st.rail!.along + (st.rail!.back ? -1 : 1) * (0.4 + u * 9)))
  const right: V3 = [-p.go[2], 0, p.go[0]]
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + st.tick
    const r = 0.35 + 0.35 * Math.abs(Math.sin(a * 3.1))
    line(s, WORLD, p.at, add(add(p.at, right, side * r * Math.abs(Math.cos(a))), [0, Math.sin(a) * r, 0]), 0.035, i % 2 ? [1, 1, 0.8] : [0.75, 0.9, 1], 3)
  }
  puff(s, { ...WORLD, o: p.at }, [0.16, 0.16, 0.16], [1, 1, 0.85], 7, 3)
}

/** The one that stayed. It is not brave. */
function coward(s: Sink, p: LiftPose): void {
  const rides = p.does === 'rides'
  const afraid = rides ? 0.6 + 0.4 * p.danger : 0.35 + 0.2 * p.wave
  const shake = Math.sin(p.now * 34) * 0.012 * (rides ? 1.6 : 1)
  const walks = p.does === 'there' || p.does === 'walks' || p.does === 'runs' || p.does === 'leaves'
  pigeon(s, turned([shake, 0, 0], 0), walks ? p.now * 12 : 0, p.does === 'flies' || p.does === 'hops' ? Math.abs(Math.sin(p.now * 30)) : 0, walks ? 0 : afraid, rides && p.danger < 0.5 ? 1 : 0)
}
/** Its feet, on the ground. */
function ground(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  puff(s, at(f, [0, -0.36, 0]), [0.62, 0.09, 0.3], hex(0xff9a5a), 12)
  for (const k of sides) {
    line(s, f, [0.18 * k, 0.12, 0], [0.18 * k, -0.24, 0], 0.045, orange, 5)
    for (const a of [-0.13, 0, 0.13]) line(s, f, [0.18 * k, -0.24, 0], [0.18 * k + a, -0.29, 0.12], 0.035, orange, 4)
  }
  puff(s, at(f, [0, 0.3, 0]), [0.4, 0.26, 0.2], slate, 10)
}

export function theWires(site: Site): void {
  for (const r of RAILS) site.rail(r)
  site.actor(birds)
  const last = poleFrames[2]!, top = POLES[2]![1]
  const [x, z] = by(20, 9)
  const sits = atIn(last, [0.1, 0, 0.82])
  site.actor(lift({ id: 'pigeon', at: [sits[0], sits[2], 0.6], to: [x, HIGH, z], near: 6, tall: 0.62, weight: 0.4, size: 1.25, draw: coward, want: ground, bubble: 1 }))
  // The cloud sits on the end of its lead.
  const hat = atIn(last, [0.25, 0, -0.35])
  find(site, 'storm', hat[0], hat[2], { y: top + 0.35, abs: true })
}
