import type { FC } from 'react'
import { meOf } from '../places/runner/rival/state'
import type { RGB, State, World } from '../types'
import { hasTheStage } from './cursor'

// Where one has come to: the file card of the place, the first time one is there. A game keeps `seen` (plain JSON) in its
// own state, calls `arriving` each tick, and puts <Arrive /> into its Over.

export interface Seen { all: string[]; card: { place: string; tick: number } | null }
export const nowhere = (): Seen => ({ all: [], card: null })
/** Ticks the card is there; and so many it waits where his time is just about to hang on the line, for it would lie right over it. */
const STAYS = 190, WAITS = 270

export function arriving(seen: Seen, s: State): void {
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i].tick === s.tick; i--) {
    const { kind, what } = s.moments[i]
    if (kind !== 'place' || !what || seen.all.includes(what)) continue
    seen.all.push(what)
    // The first one is where he begins: he knows that.
    if (s.tick > 30) seen.card = { place: what, tick: s.tick + ((meOf(s)?.from ?? -1) < 0 ? 0 : WAITS) }
  }
  // While one looks at the arrow alone nobody writes over the picture: his card lay over the very end of the chase, when that came by a gate. Whoever is somewhere else by then gets none.
  if (seen.card && hasTheStage(s)) seen.card = s.place === seen.card.place ? { ...seen.card, tick: s.tick + 40 } : null
  if (seen.card && s.tick - seen.card.tick > STAYS) seen.card = null
  if (seen.card && s.tick > seen.card.tick) s.words = s.tick + 1
}

const css = (c: RGB): string => `rgb(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(' ')})`

export const Arrive: FC<{ seen: Seen; s: State; w: World; tint?: Record<string, RGB> }> = ({ seen, s, w, tint }) => {
  const place = seen.card && w.map.places.find((p) => p.id === seen.card!.place)
  // While it waits for something else to be read it is nowhere: upright it had hung half into the picture from above.
  if (!place || s.tick <= seen.card!.tick) return null
  const t = s.tick - seen.card!.tick
  const u = Math.min(1, t / 14, (STAYS - t) / 12)
  // In with a small swing, out without one.
  const off = u >= 1 ? 0 : t < 60 ? -(1 - u * (2.6 - 1.6 * u)) * 190 : -(1 - u) * 190
  const c = tint?.[place.id]
  return <div className="isle-card" style={{ ['--off' as string]: `${off.toFixed(1)}%` }}>
    {c && <i style={{ background: css(c) }} />}
    <svg viewBox="0 0 34 28" aria-hidden><path d="M2 5q0-3 3-3h8l3 4h13q3 0 3 3v14q0 3-3 3H5q-3 0-3-3z" fill="#ff8a1e" stroke="#302035" strokeWidth="2.4" />
      <path d="M2 11h30v12q0 3-3 3H5q-3 0-3-3z" fill="#ffbd17" stroke="#302035" strokeWidth="2.4" /></svg>
    <span>{place.file}</span>
  </div>
}
