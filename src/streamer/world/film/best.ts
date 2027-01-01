import type { World } from '../types'
import { greatHere, onAlp } from './alp'
import { AIR, DANGER, FALL, FALLS, HATS, V, X, Y, Z, type Tape, type Told } from './memory'

// What was great in the last forty seconds. The game says some of it itself (State.moments), the rest one sees in the numbers: the longest flight, the deepest
// fall, the narrowest save.

export type What = 'fall' | 'tip' | 'splash' | 'jump' | 'cannon' | 'save' | 'hat' | 'thing' | 'ride'
export interface Great {
  what: What
  /** The instant it is about, when it begins to happen, and when it is over. */
  at: number
  from: number
  to: number
  /** How great, from 0 to about 6: from 4 on nobody has that every day. */
  worth: number
  /** Metres he fell, or was in the air for; the hat; the kind of the moment. */
  metres?: number
  name?: string
  /** Of what: the `what` of the moment. */
  which?: string
  /** A small thing: the place itself calls it no more than worth a look. */
  small?: true
  /** It was still going on when he remembered the last of it. */
  goes?: true
}
/** How much one would like a film of it who asks at `now`: the greatest, but rather one that has just been. */
export const liked = (g: Great, now: number): number => g.worth * (0.62 + 0.38 * Math.exp(-(now - g.at) / (16 * 60)))
/** Two things of which one film does not tell both: a bang, the flight and the landing are one. */
export const apart = (a: Great, b: Great): boolean => a.at < b.from - SEC || a.at > b.to + SEC
/** All of a tape that has something before it. */
export const told = (t: Tape): Great[] => greats(t, Math.min(t.from + 1.5 * SEC, t.to), t.to)
/** Less than this is nothing much. */
export const MUCH = 1.9
interface Lately { w?: World | null; at(tick: number): Float64Array; moments: readonly Told[] }

const SEC = 60
/** Ticks until a hat has landed on his head. */
const LANDS = 26
/** A cannon has gone off: ride/fling.ts, places/flips/cannon.ts. */
const CANNON = /^(shot|bang)$/
/** What is over only when something else has happened: flat until he pops up again, hanging there until he has pulled himself up. */
const UNTIL: Readonly<Record<string, string>> = { flat: 'pop', hang: 'haul', creak: 'flop' }
/** What the engine says with a high number, and one sees as a flight, a fall or a new place. */
const SEEN = /^(fall|thunk|jump|land|shot|bang|up|splash|place|letter|caught|act|ring|edge|thrown|flew)$/

/** Everything great between two ticks, in the order in which it was. */
export function greats(m: Lately, from: number, to: number): Great[] {
  const out: Great[] = []
  const y = (t: number): number => m.at(t)[Y]!
  const apart = (a: number, b: number): number => Math.hypot(m.at(b)[X]! - m.at(a)[X]!, m.at(b)[Z]! - m.at(a)[Z]!)
  const flying = (a: number, b: number): boolean => {
    for (let t = a; t < b; t++) if (!m.at(t)[AIR] && !m.at(t)[FALL]) return false
    return true
  }
  for (let t = from; t <= to; t++) {
    const r = m.at(t)
    if (r[FALL] && (t === from || !m.at(t - 1)[FALL])) {
      let end = t
      while (end < to && m.at(end + 1)[FALL]) end++
      let [top, low, down] = [y(t), Infinity, t]
      for (let i = Math.max(from, t - 40); i < t; i++) top = Math.max(top, y(i))
      // Down is where he has come to rest: up from there he may be lifted.
      for (let i = t; i <= end; i++) if (y(i) < low - 0.05) (low = y(i)), (down = i)
      const metres = top - low, shot = m.moments.some((k) => CANNON.test(k.kind) && Math.abs(k.tick - t) < 15)
      const goes = end === to ? { goes: true } as const : null
      // Out of his car, through where the windscreen was: how far, it says itself (ride/thrown.ts).
      const flew = m.moments.find((k) => k.kind === 'flew' && k.tick >= t && k.tick <= end + 1)
      const wet = m.moments.find((k) => k.kind === 'splash' && k.tick >= t - 6 && k.tick <= end && k.power > 0.25)
      if (!shot) {
        const worth = metres < 3 ? 2 + metres * 0.2 : Math.min(6, 2.8 + metres * 0.11)
        if (flew) out.push({ what: 'tip', at: t + 10, from: t, to: Math.max(flew.tick, t + 30), worth: Math.min(5.5, 2.6 + flew.power * 0.09), metres: flew.power, name: 'thrown', ...goes })
        else if (wet) out.push({ what: 'splash', at: wet.tick, from: t, to: end, worth: Math.max(3.1, worth), metres, ...goes })
        else out.push({ what: metres < 3 ? 'tip' : 'fall', at: Math.min(to, metres < 3 ? t + 10 : t + 12), from: t, to: Math.max(down + 30, end), worth, metres, name: FALLS[r[FALL]! - 1], ...goes })
      // He and his cheese are still up there, each by himself: the flight is as good, it only has no end.
      } else if (goes) {
        let apex = t
        for (let i = t; i <= end; i++) if (y(i) > y(apex)) apex = i
        out.push({ what: 'cannon', at: apex, from: t, to: end, worth: 5.4, metres: apart(t, end), ...goes })
      }
      t = end
      continue
    }
    if (r[AIR] && (t === from || !m.at(t - 1)[AIR] || m.at(t - 1)[FALL])) {
      let end = t, top = y(t), apex = t
      while (end < to && m.at(end + 1)[AIR] && !m.at(end + 1)[FALL]) end++
      for (let i = t; i <= end; i++) if (y(i) > top) (top = y(i)), (apex = i)
      // The flight that began in the cannon, and not the first hop after it.
      const shot = m.moments.find((k) => CANNON.test(k.kind) && k.tick >= from && k.tick <= t && t - k.tick < 6 * SEC && flying(k.tick + 2, t))
      const long = (end - t) / SEC, falls = end < to && m.at(end + 1)[FALL], goes = end === to ? { goes: true } as const : null
      if (shot) out.push({ what: 'cannon', at: Math.max(t, apex), from: shot.tick, to: end, worth: 5.4, metres: apart(shot.tick, end), ...goes })
      else if (long > 0.62 && !falls) {
        const thunk = m.moments.some((k) => k.kind === 'thunk' && Math.abs(k.tick - t) < 4)
        out.push({ what: 'jump', at: apex, from: t, to: end, worth: Math.min(5.5, 0.6 + long * 1.6 + (thunk ? 1 : 0)), metres: apart(t, end), name: thunk ? 'thunk' : undefined, ...goes })
      }
      t = end
    }
  }
  for (const k of m.moments) {
    if (k.tick < from || k.tick > to) continue
    const here = onAlp(m.w) ? greatHere(k) : null
    if (here) out.push({ what: 'thing', at: k.tick, from: k.tick - here.before, to: Math.min(to, k.tick + here.after), worth: here.worth, name: k.kind, which: k.what, ...(k.tick + here.after > to ? { goes: true } : null) })
    else if (k.kind === 'save') {
      let at = k.tick
      for (let t = Math.max(from, k.tick - 110); t < k.tick; t++) if (m.at(t)[DANGER]! > m.at(at)[DANGER]!) at = t
      const v = Math.abs(m.at(at)[V]!)
      out.push({ what: 'save', at, from: Math.max(from, at - 45), to: k.tick, worth: 1.7 + 1.5 * k.power + Math.min(1, v / 14) + 0.12 * m.at(at)[HATS]! })
    // Each is found once, and a jump there is every minute.
    } else if (k.kind === 'hat') out.push({ what: 'hat', at: Math.min(to, k.tick + LANDS), from: k.tick, to: k.tick + 70, worth: 5.6, name: k.what })
    // Whoever is pushed off a table by a cat has been looked at by it for a while (places/under).
    else if (k.kind === 'paw-off') out.push({ what: 'thing', at: k.tick, from: k.tick - 345, to: k.tick + 125, worth: 6, name: k.kind })
    else if (k.weight >= 3 && !SEEN.test(k.kind)) {
      const until = k.weight > 3 ? UNTIL[k.kind] : undefined, over = until && m.moments.find((o) => o.kind === until && o.tick > k.tick && o.tick < k.tick + 5 * SEC)
      out.push({
        what: 'thing', at: k.tick, from: k.tick - 20, to: (over || k).tick + 60, worth: k.weight === 5 || until ? 4.2 : k.weight === 4 ? 3 : 1.6, name: k.kind, which: k.what,
        ...(k.weight < 4 ? { small: true } : null), ...(until && !over && to - k.tick < 3 * SEC ? { goes: true } : null),
      })
    }
  }
  // Two at once are one, and a better one: a jump over a row of flamingos, a hat found in flight.
  out.sort((a, b) => a.at - b.at)
  for (const g of out) for (const o of out) if (o !== g && o.worth <= g.worth && Math.abs(o.at - g.at) < 75) g.worth += 0.18 * Math.min(3, o.worth)
  return out
}
