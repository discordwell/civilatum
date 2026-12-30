import type { PlaceId } from '../types'
import { AIR, DANGER, FALL, FALLS, HATS, SHOWN, V, X, Y, Z, type Told } from './memory'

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
  place?: PlaceId | (string & {})
}
interface Lately { at(tick: number): Float64Array; moments: readonly Told[] }

const SEC = 60
/** Ticks until a hat has landed on his head. */
const LANDS = 26

/** Everything great between two ticks, in the order in which it was. */
export function greats(m: Lately, from: number, to: number): Great[] {
  const out: Great[] = []
  const y = (t: number): number => m.at(t)[Y]!
  for (let t = from; t <= to; t++) {
    const r = m.at(t)
    if (r[FALL] && (t === from || !m.at(t - 1)[FALL])) {
      let end = t
      while (end < to && m.at(end + 1)[FALL]) end++
      let [top, low, down] = [y(t), Infinity, t]
      for (let i = Math.max(from, t - 40); i < t; i++) top = Math.max(top, y(i))
      // Down is where he has come to rest: up from there he may be lifted.
      for (let i = t; i <= end; i++) if (y(i) < low - 0.05) (low = y(i)), (down = i)
      const metres = top - low, shot = m.moments.some((k) => /^(shot|yeet|bang)$/.test(k.kind) && Math.abs(k.tick - t) < 15)
      const wet = m.moments.find((k) => k.kind === 'splash' && k.tick >= t - 6 && k.tick <= end && k.power > 0.25)
      if (!shot) {
        const worth = metres < 3 ? 2 + metres * 0.2 : Math.min(6, 2.8 + metres * 0.11)
        if (wet) out.push({ what: 'splash', at: wet.tick, from: t, to: end, worth: Math.max(3.1, worth), metres })
        else out.push({ what: metres < 3 ? 'tip' : 'fall', at: metres < 3 ? t + 10 : t + 12, from: t, to: Math.max(down + 30, end), worth, metres, name: FALLS[r[FALL]! - 1] })
      }
      t = end
      continue
    }
    if (r[AIR] && (t === from || !m.at(t - 1)[AIR] || m.at(t - 1)[FALL])) {
      let end = t, top = y(t), apex = t
      while (end < to && m.at(end + 1)[AIR] && !m.at(end + 1)[FALL]) end++
      for (let i = t; i <= end; i++) if (y(i) > top) (top = y(i)), (apex = i)
      const [p, q] = [m.at(t), m.at(end)]
      const shot = m.moments.find((k) => /^(shot|yeet|bang)$/.test(k.kind) && k.weight >= 4 && k.tick <= t && t - k.tick < 6 * SEC)
      const long = (end - t) / SEC, falls = end < to && m.at(end + 1)[FALL]
      if (shot) out.push({ what: 'cannon', at: Math.max(t, apex), from: shot.tick, to: end, worth: 5.4, metres: Math.hypot(q[X]! - p[X]!, q[Z]! - p[Z]!) })
      else if (long > 0.62 && !falls) {
        const thunk = m.moments.some((k) => k.kind === 'thunk' && Math.abs(k.tick - t) < 4)
        out.push({ what: 'jump', at: apex, from: t, to: end, worth: Math.min(5.5, 0.6 + long * 1.6 + (thunk ? 1 : 0)), metres: Math.hypot(q[X]! - p[X]!, q[Z]! - p[Z]!), name: thunk ? 'thunk' : undefined })
      }
      t = end
    }
  }
  for (const k of m.moments) {
    if (k.tick < from || k.tick > to) continue
    if (k.kind === 'save') {
      let at = k.tick
      for (let t = Math.max(from, k.tick - 110); t < k.tick; t++) if (m.at(t)[DANGER]! > m.at(at)[DANGER]!) at = t
      const v = Math.abs(m.at(at)[V]!)
      out.push({ what: 'save', at, from: Math.max(from, at - 45), to: k.tick, worth: 1.7 + 1.5 * k.power + Math.min(1, v / 14) + 0.12 * m.at(at)[HATS]! })
    } else if (k.kind === 'hat') out.push({ what: 'hat', at: k.tick + LANDS, from: k.tick, to: k.tick + 70, worth: 4.4, name: k.what })
    // What the engine itself says with a high number one sees as a flight or a fall.
    else if (k.weight >= 3 && !/^(fall|thunk|jump|land|shot|up|splash|place|letter|caught|act|ring|edge)$/.test(k.kind))
      out.push({ what: 'thing', at: k.tick, from: k.tick - 20, to: k.tick + 60, worth: k.weight === 5 ? 4.2 : k.weight === 4 ? 3 : 1.6, name: k.kind })
  }
  // Two at once are one, and a better one: a jump over a row of flamingos, a hat found in flight.
  out.sort((a, b) => a.at - b.at)
  for (const g of out) for (const o of out) if (o !== g && o.worth <= g.worth && Math.abs(o.at - g.at) < 75) g.worth += 0.18 * Math.min(3, o.worth)
  return out.filter((g) => shown(m, Math.max(from, g.at - 45), Math.min(to, g.at + 45)))
}
/** All of it was to be seen: no climb and no machine had its own picture over it. */
export const shown = (m: Lately, a: number, b: number): boolean => {
  for (let t = a; t <= b; t += 5) if (!m.at(t)[SHOWN]) return false
  return true
}
