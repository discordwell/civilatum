import { add, atIn, hex, mul, Sink, stamp, turned, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, line, orange, puff, sides } from '../../../roll/props/kit'
import { pigeon } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { sized } from '../../cast/paint'
import { around, blooms, flower, hugs } from '../../isle/feasts'
import { find } from '../../isle/finds'
import { flag, leads, prints } from '../../isle/home/guide'
import { FEAST, feastOf, lift, type LiftMe, type LiftPose } from '../../isle/lift'
import { say } from '../../ride/moments'
import { lineOf, onLine } from '../../ride/rails'
import type { Actor, Rail, Site, State, World } from '../../types'
import { poleFrames, POLES, WIRES } from './desert'
import { by, HIGH } from './ground'

// The three wires: each one narrower to the feet than the one before it. Pigeons sit on them, shuffle along before whoever
// comes, and fly off at the end. The last one of the last wire does not.

const KEEN = [0.5, 0.75, 1]
const RAILS: readonly Rail[] = WIRES.map((points, i) => ({ id: `exit.wire-${i + 1}`, kind: 'wire', points, reach: 1.3, keen: KEEN[i]!, both: true, speed: 0.3 }))
/** Where the pigeons sit, as parts of their wire: one, two, three. */
const PERCHES: readonly (readonly number[])[] = [[0.55], [0.42, 0.6], [0.36, 0.5, 0.64]]
const DT = 1 / 60

interface Bird { along: number; step: number; up: number; v: V3; at: V3 }
/** `hum`: the tick at which the wet wire strikes next, seen a moment before; and to which side. */
export interface BirdsMe { wires: Bird[][]; alone: number; hum: number; side: number }
/** The wet wire: so many ticks between two strikes at least and at most, how long one sees it come, and how hard it throws him. */
const HUM = { from: 95, to: 160, warns: 46, lasts: 14, kick: 24, shove: 1.6 }
/** So thick is a wire: there its feet are. */
const ON_IT = 0.055
/** What a pigeon does to the wire when it leaves. */
const HOP = 0.7

const home = (i: number, k: number): Bird => {
  const l = lineOf(RAILS[i]!)
  const along = PERCHES[i]![k]! * l.long
  return { along, step: 0, up: 0, v: [0, 0, 0], at: onLine(l, along).at }
}
const birds: Actor<BirdsMe> = {
  id: 'pigeons', at: [-208, HIGH + 9, -176], wakes: 130, seen: 200,
  begin: () => ({ wires: [], alone: 0, hum: 0, side: 1 }),
  step(me, s, w) {
    if (!me.wires.length) me.wires = PERCHES.map((p, i) => p.map((_, k) => home(i, k)))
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
          if (b.up > 700 && me.alone > 500) list[k] = home(i, k)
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
    me.wires.forEach((list, i) => list.forEach((b, k) => {
      const far = Math.hypot(b.at[0] - shot.at[0], b.at[2] - shot.at[2])
      if (b.up > 260 || far > 140) return
      const p = onLine(lineOf(RAILS[i]!), b.along)
      const yaw = b.up ? Math.atan2(-b.v[2], b.v[0]) : Math.atan2(-p.go[2], p.go[0]) + (b.step ? 0 : 0.6 * Math.sin(st.tick * 0.013 + b.along))
      const f = turned(add(b.at, [0, 1, 0], ON_IT), yaw)
      pigeon(s, sized(f, 1.15), { step: b.step, flap: b.up ? Math.abs(Math.sin(b.up * 0.55)) : 0, live: lives(st, me, i * 3 + k) })
    }))
    // He has it on his head now, and there it rains on.
    if (!st.found.includes('storm')) rain(s, st, shot.at)
    const left = me.hum - HUM.lasts - st.tick
    if (me.hum && left < HUM.warns && st.rail) spark(s, st, Math.max(0, left / HUM.warns), me.side)
  },
}
/** Nearer to the eye than this a drop is a white post in the sky, and not rain. */
const DROP = 6.5
/** The cloud on the lead rains on the end of the last wire; now and then the wire answers. */
function rain(s: Sink, st: State, eye: V3) {
  const l = lineOf(RAILS[2]!)
  for (let i = 0; i < 18; i++) {
    const u = (st.tick * 0.03 + i * 0.37) % 1
    const p = onLine(l, l.long * (0.62 + 0.38 * (((i * 0.618) % 1)))).at
    const y = p[1] + 3.4 * (1 - u) - 0.2
    if (Math.hypot(p[0] - eye[0], y - eye[1], p[2] - eye[2]) < DROP) continue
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

/** Down here at last: it lies on the ground, and only then it has somewhere to go. */
function hugsFirst(me: LiftMe, s: State, w: World): boolean {
  const t = feastOf(me, s)
  if (t !== null) for (const k of [0, 1, 2]) if (Math.abs(t - 1.1 - k * 0.62) < 1 / 120) say(s, 'kiss', 2, me.at, 0.6, 'pigeon')
  return leads(me, s, w)
}
/** The one that stayed. It is not brave. */
function coward(s: Sink, p: LiftPose): void {
  const rides = p.does === 'rides'
  const afraid = rides ? 0.6 + 0.4 * p.danger : p.does === 'there' ? 0 : 0.35 + 0.2 * p.wave
  const shake = Math.sin(p.now * 34) * 0.012 * (rides ? 1.6 : 1)
  const walks = (p.does === 'there' && p.v > 0.1) || p.does === 'walks' || p.does === 'runs' || p.does === 'leaves'
  // On its own feet it is as large as it feels, and one sees it from the road.
  const k = p.does === 'there' ? 1.43 : 0.92, t = p.feast ?? FEAST, h = hugs(t), lies = t < FEAST ? h.lies : 0
  const f = turned([shake, -0.2 * lies, 0], 0, 0, -0.14 * lies)
  if (t < FEAST) for (let i = 0; i < 12; i++) {
    const u = blooms(t, i), p0 = around(i)
    if (u) flower(s, turned(p0, i * 1.3, 0.22 * Math.sin(i * 3), 0.22 * Math.cos(i * 5)), (0.8 + 0.25 * (i % 3)) * u * (1 + 0.3 * Math.sin(u * Math.PI)), i)
  }
  // It does not look down: it keeps its eyes shut, but for when it is really bad.
  pigeon(s, sized(f, k), { step: walks ? p.now * 12 : 0, flap: lies ? h.wings * 0.72 : p.does === 'flies' || p.does === 'hops' ? Math.abs(Math.sin(p.now * 30)) : 0, nod: -0.7 * h.nods * lies, scared: walks ? 0 : afraid, shut: (rides && p.danger < 0.5) || h.nods * lies > 0.3 ? 1 : 0,
    live: p.me && !rides ? { now: p.now, seed: 4, him: p.him ?? null, me: p.me } : undefined })
  if (p.does === 'there' && lies < 0.05) flag(s, f, p.now, walks)
}
/** Down onto the ground: it on the grass, and an arrow that says which way. (It had been its feet and half of its belly: "a grey blob on an orange stand", a stranger, 2026-12-31.) */
function ground(s: Sink): void {
  const f = turned([0, 0, 0], 0), grey = hex(0x9391b0), green = hex(0x3fae5a), red = hex(0xe8344a)
  block(s, at(f, [0, -0.46, -0.05]), [0.66, 0.1, 0.12], green, 0.04)
  for (let i = 0; i < 9; i++) line(s, f, [-0.58 + i * 0.145, -0.38, 0], [-0.55 + i * 0.145 + 0.05 * (i % 3 - 1), -0.24, 0], 0.03, green, 4)
  for (const x of [-0.22, -0.08]) line(s, f, [x, -0.1, 0.05], [x, -0.36, 0.05], 0.035, orange, 5)
  puff(s, at(f, [-0.18, -0.02, 0.05], 0, 0, 0.25), [0.32, 0.17, 0.12], grey, 14)
  puff(s, at(f, [0.1, 0.18, 0.05]), [0.13, 0.13, 0.11], grey, 12)
  puff(s, at(f, [0.25, 0.16, 0.05]), [0.08, 0.035, 0.04], orange, 8)
  puff(s, at(f, [0.13, 0.21, 0.17]), [0.035, 0.04, 0.02], hex(0x302035), 8)
  // The arrow.
  block(s, at(f, [0.46, 0.2, 0.05]), [0.055, 0.2, 0.03], red, 0.01)
  for (const k of sides) block(s, at(f, [0.46 + k * 0.075, -0.06, 0.05], 0, 0, k * -0.75), [0.045, 0.14, 0.03], red, 0.01)
}

export function theWires(site: Site): void {
  for (const r of RAILS) site.rail(r)
  site.actor(birds)
  const last = poleFrames[2]!, top = POLES[2]![1]
  // Beside the road, and nothing stands between it and whoever looks.
  const [x, z] = by(13, 7.6)
  const sits = atIn(last, [0.1, 0, 0.82])
  site.actor(lift({ id: 'pigeon', at: [sits[0], sits[2], 0.6], to: [x, HIGH, z], near: 14, rooted: true, leaps: 12, tall: 0.62, reach: 1.7, room: 1.35, wide: 1.1, perches: true, weight: 0.4, size: 1.25, draw: coward, want: ground, bubble: 1, lives: hugsFirst }))
  prints(site)
  // The cloud sits on the end of its lead.
  const hat = atIn(last, [0.25, 0, -0.35])
  find(site, 'storm', hat[0], hat[2], { y: top + 0.35, abs: true })
}
