import { Sink, stamp, within, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { openRind, spin } from '../../roll/cheese'
import { pair, standing, type Pose } from '../../roll/pose'
import { hatOf } from '../../world/hero/hats'
import { mouse } from '../../world/hero/mouse'
import { squash } from '../../world/hero/frame'
import type { Shot, State } from '../../world/types'
import { COMES } from '../timing'
import { at, facing, over, place, pop, round, shaken, sized, TOP } from './beats'
import { CHEESE } from './folk'
import { called } from './names'

// The few who come close, each the whole mouse that he is, with a hat of his own: the first of all lands beside him and rolls off
// backwards, one uses Greg as a trampoline, three come down on top of one another until the first one is back, still backwards, and
// bowls them over; and the others fall past the eye.

const cheese = openRind()
/** For those who are soon gone, and are many: a tenth of the triangles. */
const plain = new Sink()
/** hero/ draws him for this size of his soles. */
const SOLE = 0.65

const work = new Sink(), hatWork = new Sink()
/** A mouse in this frame, `k` times his size, with his soles at its origin. Gives back the frame of the top of his head. */
export function whole(sink: Sink, s: State, f: Frame, p: Pose, k = 1, hat?: string, bare = false): Frame {
  work.clear()
  const alone: State = { ...s, act: null, acting: undefined, fall: null, foot: null, hats: [], gear: { head: bare ? 'bare' : 'helmet' } }
  const lid = sized(mouse(work, alone, at([0, 0, 0], 0), p, 1), 1 / SOLE)
  if (hat) {
    hatWork.clear()
    hatOf(hat).draw(hatWork, s.tick / 60, {})
    stamp(work, hatWork, lid)
  }
  stamp(sink, work, f, k)
  return within(sized(f, k), lid)
}

/** Arms in the air, legs still running. */
export function falls(t: number): Pose {
  const w = Math.sin(t * 21), k = Math.sin(t * 27)
  return { ...standing(), yaw: 0, turn: 0, up: 0.95, nod: 0.3, hands: pair(-0.1, 1.25 + 0.14 * w, 1.05), arms: 0.92, feet: [[0.4 * k, 0.24, -0.4], [-0.4 * k, 0.24, 0.4]], toes: [0.4, -0.4],
    wide: 1, mouth: 0.9, ears: 1, curl: 0.3, lift: -0.6, wag: 1, shell: 0.12 }
}
const stands = (t: number): Pose => ({ ...standing(), yaw: 0, turn: 0, up: 0.56 + 0.02 * Math.sin(t * 5), ears: 0.4 })

function rider(sink: Sink, s: State, o: V3, yaw: number, lean: number, roll: number, p: Pose, hat: string, tall = 1, wheel = cheese): void {
  const f = sized(at(o, yaw, lean), 1, tall)
  stamp(sink, wheel, within(at([o[0], o[1], o[2]], yaw, lean), { ...spin(roll), o: [0, tall, 0] }))
  whole(sink, s, { ...f, o: [o[0] + f.y[0] * 2, o[1] + f.y[1] * 2, o[2] + f.y[2] * 2] }, p, 1, hat)
}

/** Past the eye they fall, each at his second (timing.ts): metres to the right and towards the eye, and his hat. */
const PAST: readonly [x: number, z: number, hat: string][] = [
  [6.6, -2.2, 'duck'], [-4.2, -3, 'viking'], [-3.4, -4, 'party'], [7.6, -3, 'crown'],
]
const PACE = 25

/** `greg`: his back, for the one who bounces off it. Two of them are viewers whom one can read (State.names). */
export function mice(sink: Sink, s: State, t: number, greg: V3, shot: Shot): void {
  for (const [i, [x, z, hat]] of PAST.entries()) {
    const when = COMES.past[i]!, since = t - when
    if (since < -0.62 || since > 0.5) continue
    const a = round(when)
    rider(sink, s, place(a, x, z, -since * PACE - 2), -a + 0.5 * Math.sin(when * 9), 0.3 * Math.sin(when * 5 + since * 4), t * 5, falls(t + when), hat)
  }
  first(sink, s, t, shot)
  // Off Greg's back, and on.
  const jump = t - COMES.greg
  if (jump > -0.7 && jump < 1.1) {
    const a = round(COMES.greg)
    const o: V3 = jump < 0 ? [greg[0], greg[1] - jump * PACE, greg[2]] : place(a, 4.05 + 7 * jump, 0.3 + 2 * jump, greg[1] - place(a, 0, 0, 0)[1] + 11.5 * jump - 15 * jump * jump)
    rider(sink, s, o, -a + jump * 5, jump * 3, t * 6, falls(t), 'cuckoo', jump > 0 ? 1 - 0.4 * shaken(jump, 22, 9) : 1)
    if (s.names?.[1]) called(sink, [o[0], o[1] + 4.6, o[2]], s.names[1], shot)
  }
}
/** The first of all: he lands beside him, is delighted, waves, and rolls off backwards. */
function first(sink: Sink, s: State, t: number, shot: Shot): void {
  const down = COMES.first, goes = 4.05
  const since = t - down
  if (since < -0.7 || t > goes + 1.3) return
  const x0 = -2.05
  if (since < 0) return rider(sink, s, place(round(t), x0, 0.5, -since * 30), facingHim, 0, t * 6, falls(t), 'tiny')
  const u = over(t, goes, 1.3)
  const back = 4.6 * u * u + 0.5 * u
  const drop = Math.max(0, back - 1.1)
  const o = place(round(t), x0 - back, 0.5, -5.2 * drop * drop * 0.35 + 0.5 * Math.abs(shaken(since, 11, 5)) * over(since, 0.1, 0.05))
  const wave = Math.sin(t * 16)
  const p: Pose = u > 0.12 ? falls(t) : { ...stands(t), hands: [[0.3, 0.1, -0.5], [0.25, 1.15, 0.62 + 0.24 * wave]], mouth: 0.8, wide: 0.5, turn: 0.5 }
  // Beside him, for over him are the title and the tower of hats; until he goes down.
  if (s.names?.[0] && drop < 0.5) called(sink, [o[0], TOP[1] + 0.45 + 0.65 * Math.max(1, Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]) / 11), o[2]], s.names[0], shot, 1.15)
  rider(sink, s, o, facingHim, 0.1 * Math.sin(t * 7) * (1 - u), 2.4 - back, { ...p, up: p.up + 0.02 }, 'tiny', 1 - 0.36 * shaken(since, 24, 8))
}
/** Half to him, half to us. */
const facingHim = facing(round(COMES.first + 0.5), 34)

/** Where they come down on each other, how high one of them is with his hat, how much is left of him with one on his head and with two, and
 * how each flies off: to the right, up, and turning. */
const PILE = { x: 2.05, z: 1.05 }, ONE = 3.55, FLAT = [1, 0.46, 0.31]
const PINS: readonly { hat: string; by: number; up: number; turn: number }[] = [
  { hat: 'bowler', by: 8, up: 9, turn: -9 }, { hat: 'sombrero', by: 5.5, up: 13, turn: 7 }, { hat: 'propeller', by: 1.6, up: 15.5, turn: -6 },
]
export function pile(sink: Sink, s: State, t: number): void {
  const { pile: comes, strike } = COMES
  const since = t - strike
  if (t < comes[0] - 0.5 || since > 1.1) return
  if (!plain.n) CHEESE[0].draw(plain)
  let under = 0
  PINS.forEach(({ hat, by, up, turn }, i) => {
    const down = t - comes[i]!
    if (down < -0.5) return
    // Pressed flat by everybody who is on top of him by now, and wobbling with each new one.
    const weight = (n: number): number => (comes[n] !== undefined && t > comes[n]! ? pop(over(t, comes[n]!, 0.22)) : 0)
    let tall = 1 - 0.3 * Math.max(0, shaken(down, 24, 8))
    for (let n = i + 1; n < comes.length; n++) tall += (FLAT[n - i]! - FLAT[n - i - 1]!) * weight(n)
    const start = sink.n
    if (since < 0) {
      const o = place(round(t), PILE.x + 0.12 * Math.sin(t * 7 + i) * i, PILE.z, down < 0 ? -down * PACE + under : under)
      const p = down < 0 ? falls(t + i) : { ...stands(t), mouth: 0.7, wide: tall < 0.7 ? 1 : 0.4, hands: pair(0.1, 0.9, 0.95) }
      rider(sink, s, o, facing(round(t), [30, -26, 8][i]!), 0.05 * Math.sin(t * 9 + i * 2), 0.4 * i, p, hat, 1, plain)
      squash(sink, start, at(o, 0), [tall ** -0.32, tall, tall ** -0.32])
      if (down >= 0) under += ONE * tall
      return
    }
    // All three spring up to their full height, and are off.
    const o = place(round(strike), PILE.x + by * since, PILE.z - 4 * since, [0, 1.6, 3.2][i]! + up * since - 14 * since * since)
    rider(sink, s, o, facing(round(t), 20) + turn * since, turn * since * 0.6, t * 9, falls(t + i), hat, 1, plain)
  })
  // Past him, and still backwards, until Greg and the face are before him.
  if (since > -0.75 && since < 0.6) {
    const x = PILE.x - 1.3 + 11.5 * since
    const edge = Math.max(0, Math.abs(x) - 3.1)
    rider(sink, s, place(round(t), x, 1.75, -0.16 * edge * edge), facing(round(t), -90), 0.12 * Math.sin(t * 11), 11.5 * since, falls(t), 'tiny')
  }
}
