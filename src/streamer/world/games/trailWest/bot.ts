import type { Car, Input, State } from '../../types'
import { BRIDGE, SHEDS } from './course'
import { follows } from './road'
import type { Run } from './run'

// The autopilot. It is a decent driver and a middling sailor: it gives in to every second flower, takes as many oxen as it can
// hold, and about every other trip it leans on one key too long at the last wave. Whoever watches should see that once.

/** How many it dares to take. */
const DARES = 5

export function bot(r: Run, s: State): Input {
  const c = s.ride as Car
  if (r.now === 'road' || r.now === 'beach') {
    // One of the two sheds, by the dice.
    if (c.at[0] > SHEDS.x && c.at[0] < SHEDS.x + 40) return { drive: 1, lean: follows(r, c, s.seed % 2 ? 1 : -1) }
    if (r.flower && !r.flower.eats && r.flower.i % 2) return { drive: 1, lean: follows(r, c) * 1.4 }
    return { drive: 1 }
  }
  if (r.now === 'sits') return { squeak: r.tower.length + r.oxen.filter((o) => o.where === 'leaps').length < DARES && r.t % 50 < 4, drive: r.t > 60 && (r.tower.length >= DARES || !r.level) ? 1 : 0 }
  if (r.now !== 'floats') return {}
  const f = r.float
  if (f.round) return {}
  // Now and then it forgets to duck.
  const jump = r.round.bridge && s.seed % 4 !== 1 && f.d > BRIDGE.d - 9 && f.d < BRIDGE.d + 1
  const last = f.waves.at(-1)
  if (last?.hit && !r.rounds && s.seed % 2 === 0 && f.d < last.d + 16) return { drive: 1, lean: f.a >= 0 ? 1 : -1 }
  // It leans a little to where it wants to go: to the next ox, and round a stone.
  const next = r.tower.length < DARES ? r.oxen.find((o) => o.where === 'waits' && o.d > f.d && o.d < f.d + 26) : undefined
  const stone = f.rocks.find((k) => k.d > f.d - 2 && k.d < f.d + 18 && Math.abs(k.u - f.u) < 4.5)
  const to = stone ? f.u + Math.sign(f.u - stone.u || 1) * 5 : next ? next.u * 0.35 : 0
  const want = Math.max(-0.2, Math.min(0.2, (to - f.u) * 0.07))
  const off = f.a + f.b * 0.75 - want
  return { drive: 1, lean: off > 0.09 ? -1 : off < -0.09 ? 1 : 0, jump }
}
