import { hex, turned, within, type Frame } from '../../../deadwatch/ending/mesh'
import { box } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { blank } from '../../cast/figures/cone'
import { sized } from '../../cast/paint'
import { trackAt, UNDER } from '../../places/rally/line'
import { GRID } from '../../places/rally/marks'
import { INK, write } from '../../signs'
import { trackFor, type Track } from './cups'
import { along, gap, pointAt, yawAt } from './course'
import { CONE } from '../../ride/things'
import type { LooseKind, Site, Sink, State, V3, World } from '../../types'
import type { Rally } from './state'

// Number 7 is a cone on the grid with a strip of tape on it: DO NOT MOVE. Nobody ever sees it move. It stands still wherever
// one looks at it, and it is in the result.

/** The seconds it takes for the race, as far as somebody can tell; 0: it stays where it is. */
const TIMES = [0, 118, 114, 103] as const
const SIZE = 1.25

const tape = hex(0xffe9ad)
/** With its foot at the origin of the frame, its number to x. */
export function drawSeven(s: Sink, f: Frame, k = SIZE) {
  blank(s, sized(f, k))
  for (const a of [0, Math.PI]) {
    const g = within(f, turned([0, 0, 0], a))
    const band = within(g, turned([0.33 * k, 0.665 * k, 0], Math.PI / 2, -0.27))
    write(s, band, '7', { high: 0.27 * k, colour: INK, middle: true, fat: 0.95 })
    // The strip lies over the edge of its foot.
    const strip = within(g, turned([0.541 * k, 0.09 * k, 0], Math.PI / 2, 0, 0.02))
    box(s, within(strip, turned([0, 0, 0], 0)), [0.5 * k, 0.066 * k, 0.006], tape)
    write(s, within(strip, turned([0, 0, 0.01], 0)), 'DO NOT MOVE', { high: 0.085 * k, colour: INK, middle: true, fat: 0.8, wide: 0.92 * k })
  }
}
export const SEVEN: LooseKind = { ...CONE, id: 'race.seven', back: 0, half: [0.5 * SIZE, 0.69 * SIZE, 0.5 * SIZE], mass: 0.14, seen: 200,
  draw: (s) => drawSeven(s, turned([0, -0.69 * SIZE, 0], 0)) }

const HOME = GRID[5]
export function setSeven(site: Site, t: Track) {
  const [x, , z] = pointAt(t, HOME[0], HOME[1])
  site.loose(SEVEN, x, z, { yaw: yawAt(t, HOME[0]) + Math.PI })
}
const numbers = new WeakMap<World, number>()
const numberIn = (w: World): number => {
  let i = numbers.get(w)
  if (i === undefined) numbers.set(w, (i = w.loose.findIndex((l) => l.kind === SEVEN)))
  return i
}

/** Where the lower road goes through under the missing bridge. */
function underneath(): V3 {
  const [x, , z] = trackAt(207).at
  let best: V3 = [0, 0, 0], far = Infinity
  for (let s = UNDER.from; s < UNDER.to; s += 0.5) {
    const at = trackAt(s, 1.8).at, d = Math.hypot(at[0] - x, at[2] - z)
    if (d < far) [best, far] = [at, d]
  }
  return best
}

/** Can he see somebody who stands there? */
const seen = (s: State, at: V3): boolean => {
  const c = s.ride, dx = at[0] - c.at[0], dz = at[2] - c.at[2], far = Math.hypot(dx, dz)
  if (far < 8) return true
  if (far > 170) return false
  return (dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) / far > 0.2
}

export function stepSeven(r: Rally, s: State, w: World): void {
  const i = numberIn(w), t = trackFor(w), me = r.seven
  if (i < 0) return
  const secs = TIMES[r.cup]
  if (secs && !me.done && r.time >= secs * 60) me.done = s.tick
  if (s.tick % 8 || s.fall) return
  const now = s.loose.find((l) => l.i === i)?.at ?? w.loose[i].at
  if (seen(s, now)) return
  let to: V3 | null = null, yaw = 0, id = ''
  if (!secs) {
    // Only on the last lap. It is four metres further on; then it stands below while they all fly over it; then at the line.
    if (r.laps < t.laps - 1) return
    if (r.s > t.land + 40) [to, yaw, id] = [pointAt(t, 2.5, -8.2), yawAt(t, 0) + Math.PI, 'line']
    else if (r.s > t.mouth + 6) [to, yaw, id] = [underneath(), 1, 'under']
    else if (r.s > 30) return
    else [to, yaw, id] = [pointAt(t, HOME[0] + 4, HOME[1]), yawAt(t, 0) + Math.PI, 'on']
  } else {
    // As far as its time allows; in the last cup always round the next bend.
    const gone = clamp(Math.max((r.time / (secs * 60)) * t.laps * t.long, r.cup === 3 ? r.gone + 62 : 0), me.gone, t.laps * t.long + 2)
    if (gone < me.gone + 12 || Math.abs(gap(t, t.lip + 9, gone)) < 24) return
    const side = Math.floor(gone / 40) % 2 ? 1 : -1
    ;[to, yaw, id] = [pointAt(t, gone, side * (along(t, t.half, gone) - 2.1)), yawAt(t, gone) + Math.PI, String(gone)]
    if (seen(s, to) && Math.hypot(to[0] - s.ride.at[0], to[2] - s.ride.at[2]) < 55) return
    me.gone = gone
  }
  if (me.id === id) return
  me.id = id
  const y = w.solid.under(to[0], to[1] + 1.5, to[2])?.y ?? to[1]
  place(s, i, [to[0], y + SEVEN.half[1], to[2]], yaw)
}
function place(s: State, i: number, at: V3, yaw: number) {
  const l = { i, at, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] as const, v: [0, 0, 0] as V3, w: [0, 0, 0] as V3, quiet: 99 }
  const k = s.loose.findIndex((o) => o.i === i)
  if (k < 0) s.loose.push(l)
  else s.loose[k] = l
}
/** Off the road, for the podium. */
export const away = (s: State, w: World) => place(s, numberIn(w), [0, -60, 0], 0)
