import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { hero as draw, landing, type HeroFrames } from '../hero'
import { write } from '../signs/hand'
import { riders } from '../isle/lift'
import type { Shot, State, Style, V3, World } from '../types'

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Writes all that moves into the sink, and says at which corner he begins. */
export function live(sink: Sink, w: World, s: State, shot: Shot,
  more?: (sink: Sink, s: State, shot: Shot) => void, style?: Style): number {
  sink.clear()
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) a.draw(me, sink, s, shot)
  }
  more?.(sink, s, shot)
  landing(sink, s, w)
  const hero = sink.n / FLOATS
  // Whoever sits on top of his hats belongs to him, paper edge and all.
  const rider = style === 'grey' && !s.style ? { ...s, style } : s
  const frames: HeroFrames = {}
  const top = draw(sink, rider, w, shot, frames)
  if (frames.sign && frames.what) {
    write(sink, frames.sign, frames.what, { high: 0.29, wide: 1.03, tall: 0.47, lines: 2 })
  }
  riders(sink, w, s, shot, top)
  return hero
}
