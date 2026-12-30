import { add, mul, type V3 } from '../../../deadwatch/ending/mesh'
import { towerOf } from '../../isle/tower'
import { lastSaid, say } from '../../ride/moments'
import type { Carry, Shot, Sink, State, Top, World } from '../../types'
import { anvil, box, jack, propeller, windsock } from './air'
import { disco, goggles, lamp } from './light'
import { duck, fish } from './sea'
import { cowboy, drawIce, light, party, ring, storm } from './voice'
import type { Work } from './work'

// The hat on top works: whatever sits uppermost does what it looks like. The others are only high.

export { lampLight } from './light'
export { sunk, sunkLook } from './sea'
const WORKS = new Map<string, Work>([propeller, anvil, fish, lamp, light, cowboy, storm, jack, goggles, windsock, duck, disco, party, box].map((h) => [h.id, h]))
export const works = (hat: string | undefined): boolean => !!hat && WORKS.has(hat)

/** So long a fall leaves the one on top that he has just found, or chosen: he may want to try it again. Ticks. */
const HIS = 100 * 60
/** Ticks after it came up there at which one sees that it can do something: a hat just found has its own second first (isle/finds.ts). */
const SHOWS = 70, TRIES = 24, LONG = 60

/** After his hats. False: nothing up there does anything. */
export function stepTop(w: World, s: State, c: Carry, squeaked: boolean): boolean {
  const id = s.hats.at(-1)
  if (s.top?.id !== id) {
    if (s.top) WORKS.get(s.top.id)?.goes?.(s.top, s, w)
    s.top = id && WORKS.has(id) ? { id, since: s.tick, on: 0, n: 0, tick: 0, fresh: lastSaid(s, 'hat', id)?.tick === s.tick || undefined } : null
  }
  const me = s.top, r = s.ride
  if (!me || r.kind !== 'wheel') return false
  const work = WORKS.get(me.id)!
  if (s.tick === me.since + SHOWS && !s.fall) {
    say(s, 'works', 2, r.at, 1, me.id)
    if (!s.act && !r.air) s.act = { kind: 'lookUp', tick: s.tick }
  }
  if (s.tick === me.since + SHOWS + 50 && s.act?.kind === 'lookUp') s.act = null
  // Just found, he tries it at once: what listens to a squeak would else say nothing of itself.
  const since = s.tick - me.since - SHOWS - TRIES
  me.tries = work.squeaks && since >= 0 && since < LONG && s.found.at(-1) === me.id && me.fresh || undefined
  if (s.fall) {
    me.on *= 0.9
    return false
  }
  work.rides(me, s, w, r, c)
  if (me.tries && !since) say(s, 'squeak', 1, r.at)
  if (squeaked || (me.tries && !since)) work.squeaks?.(me, s, w, r)
  return true
}

/** Up there with it: chosen in the window called Trash. */
export function choose(s: State, hat: string): boolean {
  const i = s.hats.indexOf(hat)
  if (i < 0 || i === s.hats.length - 1) return false
  for (const row of [s.hats, s.sway, s.swayV] as unknown[][]) row.push(...row.splice(i, 1))
  // It is new up there, whichever it was.
  if (s.top) s.top = { ...s.top, id: '' }
  return true
}

/** They have flown off him and lie about: the undermost is the last to hop back on, unless the one on top is still new there. Where each lies is `Fall.lay`. */
export function shuffled(s: State): void {
  const f = s.fall
  if (!f || f.lay || s.hats.length < 2 || (s.top && s.tick - s.top.since < HIS)) return
  f.lay = s.hats.map((_, i) => (i + 1) % s.hats.length)
  for (const row of [s.hats, s.sway, s.swayV] as unknown[][]) row.push(row.shift())
}

export function drawTop(sink: Sink, s: State, shot: Shot): void {
  drawIce(sink, s, shot)
  const me = s.top
  if (!me || s.fall || s.ride.kind !== 'wheel') return
  const top = towerOf(s).at(-2) ?? towerOf(s).at(-1)!
  WORKS.get(me.id)?.draws?.(sink, me, s, shot, top)
  // It can do something: light runs up over it.
  const t = (s.tick - me.since - SHOWS) / 34
  if (t < 0 || t > 1) return
  const k = Math.sin(t * Math.PI)
  for (const d of [0, 0.28]) {
    const u = t - d
    if (u > 0) ring(sink, add(top.o, top.y, u * 1.2 - 0.1), 0.62 + 0.25 * k, 0.06 * k, mul([4.6, 3.8, 1.4] as V3, k), 26)
  }
}
export const justWorks = (s: State): Top | null => (s.top && lastSaid(s, 'works')?.tick === s.tick ? s.top : null)
