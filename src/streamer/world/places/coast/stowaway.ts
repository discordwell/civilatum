import { WORLD, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { flamingoOf } from '../../cast/figures/flamingo'
import { sized } from '../../cast/paint'
import { lift } from '../../isle/lift'
import type { Actor, State } from '../../types'
import type { LiftMe } from '../../isle/lift'
import { flockOf } from './flock'

// When he leaves the beach with nobody on top, there is a flamingo. Nobody saw it get on. At the next place it is off again, and
// stands beside the gate there for good. After six visits each place has one.

const SIZE = 0.62
const PLACES = ['plate', 'trail', 'exit', 'flips', 'rally', 'heap'] as const
const name = (i: number): string => `stowaway-${i + 1}`
/** Its eyes are there before its head. */
const draw = (s: Sink, look: number, eyes: number): void => void flamingoOf(s, sized(WORLD, SIZE), { turn: look, mien: { seed: 11, gaze: [eyes, 0] } })

export function stowaways(): Actor[] {
  return PLACES.map((_, i) => lift({
    id: name(i), at: [0, -400, 0], to: 'nowhere', tall: 1.75, weight: 0.4,
    // Beside the way in, as it stood there the last time.
    again(w) {
      const spot = w.spots[PLACES[i] === 'heap' ? 'heap' : `${PLACES[i]}.gate`]
      return spot && { at: [spot.at[0] + Math.sin(spot.yaw) * 5.5, spot.at[1], spot.at[2] + Math.cos(spot.yaw) * 5.5], yaw: spot.yaw + Math.PI / 2 }
    },
    // It waits where nobody looks.
    draw: (s, p) => (p.does === 'waits' ? undefined : draw(s, p.does === 'there' || p.does === 'rides' ? Math.sin(p.now * 0.7) * 0.5 : p.now * 9, Math.sin(p.now * 0.7 + 0.9))),
    boards(me: LiftMe, s: State) {
      if (s.rider) return false
      const { at, yaw, v } = s.ride
      const leaves = Math.abs(at[0]) < 9 && at[2] > -188 && at[2] < -181 && -Math.sin(yaw) * v > 2
      const row = flockOf(s)?.row
      // He has to have touched something first.
      if (!leaves || !row || (!row.runs.length && row.time === 1)) return false
      const mine = (id: string): LiftMe | undefined => s.cast[id] as LiftMe | undefined
      if (PLACES.some((_, k) => (k < i ? mine(name(k))?.does !== 'there' : k > i && mine(name(k)) && mine(name(k))!.does !== 'waits'))) return false
      me.at = [at[0] - Math.cos(yaw) * 2, at[1] + 1, at[2] + Math.sin(yaw) * 2] as V3
      return true
    },
    step(me, s, w) {
      if (me.does !== 'rides' || !s.place || !PLACES.includes(s.place as (typeof PLACES)[number])) return
      const p = w.map.places.find((q) => q.id === s.place)
      if (!p || s.ride.air) return
      // Three metres beside the way he came, facing it.
      const { at, yaw } = s.ride
      me.from = me.at
      me.at = [at[0] + Math.sin(yaw) * 5.5, w.solid.under(at[0] + Math.sin(yaw) * 5.5, at[1] + 6, at[2] + Math.cos(yaw) * 5.5)?.y ?? at[1], at[2] + Math.cos(yaw) * 5.5]
      me.yaw = yaw + Math.PI / 2
      me.does = 'there'
      me.since = s.tick
      // Now he sees it too, and it says something (isle/welcome.ts).
      me.own = { off: s.tick }
    },
  }))
}
