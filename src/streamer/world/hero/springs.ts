// A view can show the very same tick through three cameras. Only the first gives
// the loose parts a push. Seeking, changing scenes and respawning start at rest.
import { len, sub } from '../../deadwatch/ending/mesh'
import { clamp, wrap } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'

export const still = { earL: 0, earR: 0, tail: 0, tailSide: 0, whisker: 0, belly: 0, lid: 0, lagX: 0, lagY: 0, lagZ: 0 }
type Motion = typeof still
interface Last {
  tick: number
  map: string
  at: V3
  height: number
  rise: number
  bow: number
  speed: number
  x: Motion
  v: Motion
}
const views = new WeakMap<Sink, Last>()

export function follow(out: Sink, s: State, sole: Frame, p: Pose) {
  const last = views.get(out)
  const bow = p.roll + p.nod, height = sole.o[1] + p.up * 0.65, speed = s.foot ? 0 : s.ride.v
  const { tick, map } = s
  if (!last || map !== last.map || tick < last.tick || tick - last.tick > 10 || len(sub(last.at, sole.o)) > 3) {
    const x = { ...still }
    views.set(out, { tick, map, at: sole.o, height, rise: 0, bow, speed, x, v: { ...still } })
    return x
  }
  const { x, v } = last
  const dt = tick - last.tick
  if (!dt) return x
  const rise = (height - last.height) / dt
  const kick = clamp(rise - last.rise, -0.22, 0.22)
  const pitch = clamp((bow - last.bow) / dt, -0.16, 0.16)
  const push = clamp((speed - last.speed) / dt, -0.66, 0.66)
  const goes = sub(sole.o, last.at)
  const spring = (part: keyof Motion, drive: number, stiffness: number, drag: number, stop: number) => {
    v[part] += drive / dt - x[part] * stiffness
    v[part] *= drag
    x[part] = clamp(x[part] + v[part], -stop, stop)
  }
  for (let i = 0; i < dt; i++) {
    // Soft, and never both at once.
    spring('earL', pitch * 0.7 + kick * 1.9 + push * 0.09, 0.105, 0.83, 0.8)
    spring('earR', pitch * 0.7 + kick * 1.7 + push * 0.09, 0.083, 0.845, 0.8)
    spring('tail', pitch * 0.19 - kick * 0.56 + push * 0.056, 0.063, 0.82, 0.24)
    spring('tailSide', p.side * 0.68, 0.095, 0.8, 1)
    spring('whisker', -pitch * 0.56 - kick * 0.65, 0.32, 0.77, 0.132)
    spring('belly', kick * 0.28 - pitch * 0.19, 0.21, 0.71, 0.072)
    spring('lid', -kick * 0.37 - pitch * 0.13, 0.27, 0.68, 0.047)
    // What stands off him hangs back as far as he is quick, in a wind of his own, and swings when that ends.
    spring('lagX', -goes[0] * 1.6, 0.16, 0.8, 1)
    spring('lagY', -goes[1] * 1.6, 0.16, 0.8, 1)
    spring('lagZ', -goes[2] * 1.6, 0.16, 0.8, 1)
  }
  Object.assign(last, { tick, height, rise, bow, speed, at: sole.o })
  return x
}

interface Slow { tick: number; map: string; at: Map<string, number> }
const slow = new WeakMap<Sink, Slow>()
/** A number that goes no faster than `most` a tick to where it should be; `round`: it is an angle, and goes the shorter way. Remembered beside the state, by its name. */
export function slowly(out: Sink, s: State, name: string, to: number, most: number, round = false): number {
  let it = slow.get(out)
  if (!it || it.map !== s.map || s.tick < it.tick || s.tick - it.tick > 10) slow.set(out, (it = { tick: s.tick, map: s.map, at: new Map() }))
  // Whoever asks first in a picture brings all of them to its tick.
  if (s.tick !== it.tick) {
    it.at.set('gone', s.tick - it.tick)
    it.tick = s.tick
  }
  const was = it.at.get(name) ?? to, far = most * (it.at.get('gone') ?? 1), off = round ? wrap(to - was) : to - was
  const now = round ? wrap(was + clamp(off, -far, far)) : was + clamp(off, -far, far)
  it.at.set(name, now)
  return now
}

interface Soft { tick: number; map: string; at: number; v: number }
const softs = new WeakMap<Sink, Map<string, Soft>>()
/** A number that goes after where it should be as something heavy does: it sets out softly, arrives softly and does not go past. `quick` a second: it has got nine tenths of the way after four times its inverse. */
export function softly(out: Sink, s: State, name: string, to: number, quick: number): number {
  let all = softs.get(out)
  if (!all) softs.set(out, (all = new Map()))
  const was = all.get(name), gone = was && was.map === s.map ? s.tick - was.tick : -1
  if (!was || gone < 0 || gone > 10) return all.set(name, { tick: s.tick, map: s.map, at: to, v: 0 }), to
  // (Worked out, and not stepped: however quick it is it does not overshoot.)
  const t = gone / 60, off = was.at - to, b = was.v + quick * off, k = Math.exp(-quick * t)
  Object.assign(was, { tick: s.tick, at: to + (off + b * t) * k, v: (was.v - quick * b * t) * k })
  return was.at
}

/** And forgets it, by the beginning of its name: with the next question it is where it should be. */
export function forgets(out: Sink, name: string): void {
  const it = slow.get(out)
  for (const k of it?.at.keys() ?? []) if (k.startsWith(name)) it!.at.delete(k)
}

interface Past { tick: number; map: string; at: number[] }
const past = new WeakMap<Sink, Map<string, Past>>()
/** What a number was so many ticks ago, for whatever hangs on him and comes after: a whip goes where its root has been. `to` is where it is now; `name`: which number. */
export function ago(out: Sink, s: State, name: string, to: number, most = 16): (ticks: number) => number {
  const all = past.get(out) ?? new Map<string, Past>()
  past.set(out, all)
  let it = all.get(name)
  if (!it || it.map !== s.map || s.tick < it.tick || s.tick - it.tick > 10) all.set(name, (it = { tick: s.tick - 1, map: s.map, at: Array<number>(most).fill(to) }))
  // An angle that has gone once round is the same angle: all of the past goes round with it.
  const round = Math.round((to - it.at[0]!) / (2 * Math.PI)) * 2 * Math.PI, was = it.at[0]! + round, gone = s.tick - it.tick
  if (round) it.at = it.at.map((v) => v + round)
  if (gone) it.at = [...Array.from({ length: Math.min(gone, most) }, (_, i) => to + ((was - to) * i) / gone), ...it.at].slice(0, most)
  else it.at[0] = to
  it.tick = s.tick
  const { at } = it
  return (ticks) => { const i = Math.min(most - 1, Math.max(0, Math.floor(ticks))), u = Math.min(1, Math.max(0, ticks - i)); return at[i]! + (at[Math.min(most - 1, i + 1)]! - at[i]!) * u }
}

/** On the alp: on which side of him whoever looks at him is, in radians, without the jump from half a turn to the one side to half a turn to the other. The lens had hung about right behind him, and each time it passed there he turned once round himself, 330 degrees in three tenths of a second, and back again
 * (an art director, 2027-01-02: "with no push and no swing out of it"). He looks over the shoulder he is looking over until it has gone so far past. Where the film has cut he is at once as he belongs: that is a jump of more than so much in a tick. */
const PAST = 0.6, CUT = 0.35
const looksOver = new WeakMap<Sink, { tick: number; map: string; eye: number }>()
export function overShoulder(out: Sink, s: State, eye: number): number {
  const was = looksOver.get(out), gone = was && was.map === s.map ? s.tick - was.tick : -1, by = was ? wrap(eye - was.eye) : 0
  let now = gone < 0 || gone > 10 || Math.abs(by) > CUT + 0.05 * gone ? eye : was!.eye + by
  if (Math.abs(now) > Math.PI + PAST) now = wrap(now)
  looksOver.set(out, { tick: s.tick, map: s.map, eye: now })
  return now
}

/** So far a part of him turns or moves in one tick at the most, in radians and in his measure. */
const MOST = { yaw: 0.15, turn: 0.18, hips: 0.26, side: 0.16, roll: 0.16, cock: 0.16, nod: 0.18, fore: 0.12 } as const
/** With his feet on something and without a push his head goes no faster than 540 degrees a second, chest and neck together: so much of the above each of them has then. */
const CALM = 0.47
/** Nobody snaps round. The eye passes right behind him and he looks over his other shoulder, S goes down, a fall is over: he gets there, but he turns. How low he is pressed is not
 * among them: a landing shows in the very same picture. */
export function turnsSlowly(out: Sink, s: State, p: Pose, calmly = false) {
  for (const k in MOST) p[k as keyof typeof MOST] = slowly(out, s, k, p[k as keyof typeof MOST], MOST[k as keyof typeof MOST] * (calmly && (k === 'yaw' || k === 'turn') ? CALM : 1), k === 'yaw' || k === 'hips')
}
