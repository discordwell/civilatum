import { atIn, ball, hex, rod, Sink, turned, within, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { courseOf } from './course'
import { along } from './fall'
import { clamp } from './math'
import { point, spotAt } from './model'
import { has } from './state'
import type { State } from './types'

// squeakLoop: one squeak, for ever, always the same. His mouth goes with it and a small note comes out, so that it is
// seen by whoever has the sound off. It keeps out of the time of the tune: that is what gets on one's nerves.

/** Ticks from one squeak to the next. */
const EVERY = 37
/** How far into the squeak it is, in ticks: 0 is where it sounds. */
export const squeaks = (s: State) => s.tick % EVERY

const colours = [0xff3c2d, 0x7a2fd0, 0x0f7fd6].map(hex)

/** How far his mouth is open for it, 0 to 1 (head.ts). */
export const squeaking = (s: State) => has(s, 'squeakLoop') && !s.menu ? Math.sin(Math.PI * clamp(squeaks(s) / 15)) : 0

/** Three notes on their way up from it, one a squeak. `tall` is how much higher his head is than it should be. */
export function notes(m: Sink, s: State, tall: number) {
  if (!has(s, 'squeakLoop') || s.menu) return
  const c = courseOf(s)
  const f = s.fall && along(s.fall.mouse, s.fall.time)
  const o = f ? spotAt([f.turn, f.out, f.up + 1.6]) : point(c, s.x, s.height + (s.walking > 0.5 ? 1.5 : 3.2) + tall, s.z)
  const face = turned(o, (f ? f.turn : c.shape.bearing(s.x)) - 0.4, -0.37)
  for (let i = 0; i < 3; i++) {
    const age = squeaks(s) + i * EVERY
    if (age > s.tick) continue
    const u = age / (3 * EVERY)
    const n = Math.floor((s.tick - age) / EVERY)
    const k = 1.15 * Math.min(1, u * 9) * clamp((1 - u) * 4)
    if (k < 0.02) continue
    const at = within(
      face,
      turned([1.15 + u * 1.5 + 0.2 * Math.sin(u * 11 + n), 0.1 + u * 2.3, 0.5], 0, 0, 0.24 * Math.sin(u * 13 + n)),
    )
    note(m, at, k, colours[n % 3], n % 2 === 1)
  }
}

/** An eighth, or two of them under one beam. */
function note(m: Sink, f: Frame, k: number, c: V3, two: boolean) {
  const p = (x: number, y: number): V3 => atIn(f, [x * k, y * k, 0])
  const heads = two ? [-0.2, 0.24] : [0]
  for (const x of heads) {
    ball(m, within(f, turned([x * k, 0, 0], 0, 0, 0.45)), [0.17 * k, 0.12 * k, 0.06 * k], c, 0, 14)
    rod(m, p(x + 0.13, 0.03), p(x + 0.13, 0.62), 0.036 * k, c)
  }
  if (two) rod(m, p(-0.07, 0.6), p(0.37, 0.66), 0.07 * k, c)
  else {
    rod(m, p(0.13, 0.6), p(0.33, 0.42), 0.055 * k, c)
    rod(m, p(0.33, 0.42), p(0.29, 0.26), 0.04 * k, c)
  }
}
