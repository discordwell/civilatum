import { add, mul, type Frame } from '../../../deadwatch/ending/mesh'
import { toFrame } from '../../ride/turns'
import type { GiftKind, Shot, Sink, State, Strewn, Wheel } from '../../types'
import { KINDS } from './all'
import { drawBangs } from './bangs'
import { drawFlock } from './flock'
import { axle, bottom, gapIn, type Kind } from './kind'
import { drawInk } from './pen'

/** One by itself, as it lies there, for a picture. */
export function alone(sink: Sink, kind: GiftKind): void {
  const k = KINDS[kind], f = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as Frame
  const m = { t: 0, s: { tick: 0 } as State, g: { kind, home: '', n: 0, tick: -1e6 }, stuck: null, glad: 0 }
  if (k.lies && kind !== 'firework') k.lies(sink, f, m)
  else k.draw(sink, f, m)
}

/** What sticks in the gap now. */
export const stuck = (s: State): Kind | null => (s.gifts?.in ? KINDS[s.gifts.in.kind] : null)

/** How much higher or lower than round the axle of his cheese is over the ground, because of the gap or of what is in it: 1 is round. hero/wheel.ts */
export const roundAt = (s: State, r: Wheel): number => (r.air || r.whole ? 1 : axle(stuck(s), bottom(r)))

/** In the cheese, whose frame has already turned. */
export function drawStuck(sink: Sink, s: State, cheese: Frame, radius: number): void {
  const g = s.gifts?.in
  if (!g || s.ride.kind !== 'wheel') return
  const kind = KINDS[g.kind], r = s.ride, down = bottom(r)
  const f = gapIn({ o: cheese.o, x: mul(cheese.x, radius), y: mul(cheese.y, radius), z: mul(cheese.z, radius) })
  kind.draw(sink, f, { t: s.tick / 60, s, g, stuck: { down, high: axle(kind, down), air: r.air > 0 || !!s.fall, v: r.v }, glad: 0 })
}

/** All that lies about, flies, follows and goes off: before he is drawn. */
export function drawPocket(sink: Sink, s: State, shot: Shot): void {
  const g = s.gifts
  if (!g) return
  drawInk(sink, s, shot)
  drawFlock(sink, s, shot)
  drawBangs(sink, s, shot)
  for (const o of g.shoved ? [...g.out, g.shoved] : g.out) loose(sink, s, o, shot)
}
function loose(sink: Sink, s: State, o: Strewn, shot: Shot): void {
  const kind = KINDS[o.kind]
  const left = o === s.gifts?.shoved ? 1 : Math.min(1, ((kind.lasts ?? 2400) - (s.tick - o.tick)) / 20)
  if (left <= 0) return
  const f = toFrame(o.q, add(o.at, [0, 1, 0], (kind.mid - kind.foot) * left))
  const g: Frame = { o: add(f.o, f.y, -kind.mid * left), x: mul(f.x, left), y: mul(f.y, left), z: mul(f.z, left) }
  kind.draw(sink, g, { t: s.tick / 60, s, g: o, stuck: null, glad: 0, shot })
}
