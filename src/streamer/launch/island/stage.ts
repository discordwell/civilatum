import { add, hex, Sink, smooth, turned, type V3 } from '../../deadwatch/ending/mesh'
import type { Loaded } from '../../builds/worldGame'
import { T } from '../../roll/tuning'
import { hero } from '../../world/hero'
import { squash } from '../../world/hero/frame'
import { say } from '../../world/ride'
import { towerHigh } from '../../world/ride/hats'
import { newWheel } from '../../world/ride/state'
import { STUFF, type Eye, type Shot, type State } from '../../world/types'
import { launch } from '../timing'
import { clamp, FACES, near, out, over, right, round, shaken, TAU, TOP } from './beats'

// The first two seconds: he comes down on the button he has rolled towards for days, with all his hats, and it clicks. All of it is worked out from the second alone, so that a
// stream that was reloaded has the same picture; only the world round it, and how his hats sway, go on by their own rules.

export interface Run { seed: number; hats: readonly string[] }

/** The button is so much higher before it is pressed. It is the one of the climb, and goes down under him by itself (places/heap/gate.ts). */
const DOWN = T.button

/** He at this second: how high over where the button ends, how tall, and ticks in the air. */
export function him(t: number): { high: number; tall: number; air: number } {
  if (t < launch.press) return { high: DOWN + 1.7 * (1 - (t / launch.press) ** 2), tall: 1.05, air: 12 }
  return { high: 0, tall: 1 - 0.32 * shaken(t - launch.press, 21, 7), air: 0 }
}

const green = hex(0x5dffa0), pale = hex(0xfffbe0)
/** The light that goes out over the island when the button is down. */
function rings(sink: Sink, t: number): void {
  const since = t - launch.press
  if (since < 0 || since > 1.5) return
  const n = 72
  sink.room(n * 12)
  for (const [r0, wide, tint, y] of [[3 + 210 * since, 3 + 15 * since, green, -1.4], [2 + 200 * since, 1 + 4 * since, pale, -1.5]] as const) {
    const w = wide * (1 - since / 1.5)
    const p = (i: number, r: number): V3 => [TOP[0] + Math.cos((i / n) * TAU) * r, TOP[1] + y - 34 * out(clamp(since * 1.2)), TOP[2] + Math.sin((i / n) * TAU) * r]
    for (let i = 0; i < n; i++) sink.quad(p(i, r0), p(i + 1, r0), p(i + 1, r0 + w), p(i, r0 + w), [0, 1, 0], tint, STUFF.glow)
  }
}

export function stage({ w, create, step }: Loaded, run: Run) {
  const s: State = create(w, { seed: run.seed, bugs: [], ride: 'wheel', at: { at: TOP, yaw: FACES }, found: run.hats })
  // He has had his hats for a while: in the first seconds each says what it is called, and all of them at once are a black smear.
  Object.assign(s, { auto: true, held: 'launch', place: 'heap', act: null, gear: { head: 'helmet' }, tick: 1200 })
  const tower = towerHigh(s)
  let now = 0, begun = false
  /** The tick at which it began. The island's own clock only goes on: where a script jumps to another second, this one moves. */
  let from = s.tick

  function tick(): void {
    const t = (s.tick + 1 - from) / 60, { high, air } = him(t)
    if (t >= launch.press && t < launch.press + 1 / 60) say(s, 'land', 1, TOP, 1)
    s.held = 'launch'
    s.ride = { ...newWheel({ at: add(TOP, [0, 1, 0], high), yaw: FACES }), turn: 2 + 0.1 * Math.sin(t * 2.2), air: air && s.ride.air + 1, v: 0.3 }
    s.act = t < 0.7 ? null : { kind: 'cheer', tick: from + 42 }
    step(w, s, {})
  }

  return {
    /** The island goes on to this second. */
    to(t: number): State {
      now = t
      const since = Math.round(t * 60)
      if (from + since - s.tick > 90 || from + since < s.tick || !begun) from = s.tick + 1 - since
      begun = true
      while (s.tick < from + since) tick()
      return s
    },
    eye: (shape: number): Eye => eyeAt(now, shape, tower),
    more: (sink: Sink): void => rings(sink, now),
    him(sink: Sink, shot: Shot): void {
      const { tall } = him(now), start = sink.n
      hero(sink, s, w, shot)
      if (Math.abs(tall - 1) > 0.004) squash(sink, start, turned(s.ride.at, 0), [1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall)])
    },
  }
}

const FOV = 1.02
/** From the foot of the cheese to the top of the tower it takes so much of the picture's height, the foot lies so much of it below the middle; and nearer than `far` metres the eye does not come. */
const FRAME = { has: 0.74, foot: 0.32, far: 7.7 }
/** Low and near while he comes down, and a little back. Your face stands in the right corner, and he is left of the middle. */
export function eyeAt(t: number, shape: number, tower: number): Eye {
  const a = round(t), per = 2 * Math.tan(FOV / 2), { high: up, tall } = him(t)
  const top = up + (3.9 + tower) * Math.max(1, tall), hit = t < launch.press ? 0 : Math.exp(-(t - launch.press) * 6)
  const far = Math.max(FRAME.far, (3.9 + tower) / FRAME.has / per) * (1 - 0.05 * hit + 0.1 * smooth(over(t, launch.press, launch.upload)))
  // So many metres of the picture stand over each other where he is. While he comes down it looks up to his topmost hat.
  const high = per * far, tilt = 0.07 + 0.05 * out(over(t, launch.press, 2)), above = Math.max(0, top - (0.47 + FRAME.foot) * high)
  const aim = add(add(TOP, right(a), 0.1 * high * Math.min(shape, 1.8)), [0, 1, 0], FRAME.foot * high + above)
  return { at: add(add(aim, near(a), far * Math.cos(tilt)), [0, 1, 0], far * Math.sin(tilt)), aim, up: [0, 1, 0], wide: FOV }
}
