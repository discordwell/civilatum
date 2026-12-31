import { hex, mix3, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { hash, mix, rise } from '../../land/noise'
import { TALL } from '../../cast/figures/flamingo'
import { STUFF, type State } from '../../types'
import { grown, HIGH, offAt, runs, surfOf, swellAt, until, WAVE, type Great } from './bay'
import type { Bird } from './flock'
import { shoreZ } from './plan'

// Who comes in with the great wave (bay.ts), and what it throws up.

/** A drop against the light, and at night. */
const DROP = hex(0xcfe9e6), MOONLIT = hex(0x4a6088)

/** Metres between those in the wave, how many there are, and how tall they are. */
const RIDERS = 13, SIZE = 0.98
/** How far behind the crest they stand in it, and how far their heads look out. */
const BEHIND = 0.7, OUT = 0.62
/** Where one of them comes in, and where it stays: metres off the sand, less than nothing up the beach. */
interface Seat { x: number; rests: number; size: number; yaw: number; seed: number }
function seatOf(n: number, k: number): Seat | null {
  // West of that he rolls along the edge himself.
  const x = -31.5 + k * 3 + (hash(k, n, 87) - 0.5) * 1.5
  // The duckling is there, and whoever wants to take it along.
  if (x > -23.5 && x < -16.5) return null
  return { x, rests: -(1.8 + (x < -24 ? 1.6 : 3.8) * hash(k, n, 90)), size: SIZE * (0.8 + 0.4 * hash(k, n, 88)), yaw: -Math.PI / 2 + (hash(k, n, 89) - 0.5) * 0.7, seed: 40 + k + n * 13 }
}
/** Seconds since it has come to rest there; less than nothing: until then. */
function stuckFor({ x, rests }: Seat, n: number, t: number): number {
  const far = WAVE.far * (0.86 + 0.14 * Math.sin(x * 0.09 + n * 1.7))
  return -until(n, t, x) - WAVE.up * (1 - Math.sqrt(Math.max(0, 1 - (0.6 - rests) / far)))
}
/** Who comes with the great one: standing in it with their heads out, and then where it has left them. */
export function riders(land: (x: number, z: number) => number): (s: State, out: Bird[]) => void {
  return (s, out) => {
    const me = surfOf(s)
    if (!me) return
    const t = s.tick / 60
    for (const n of me.left === me.great ? [me.great] : [me.left, me.great]) {
      // Those of the last time are taken along by the next.
      if (n < 0 || (n !== me.great && until(me.great, t, -15) < 0.4)) continue
      for (let k = 0; k < RIDERS; k++) {
        const seat = seatOf(n, k), b = seat && rider(seat, n, k, t, me, land)
        if (b) out.push(b)
      }
    }
  }
}
/** Those who have come to rest in this tick. */
export function settled(me: Great, t: number): number[] {
  const out: number[] = []
  for (let k = 0; k < RIDERS; k++) {
    const seat = seatOf(me.great, k), since = seat ? stuckFor(seat, me.great, t) : -1
    if (seat && since >= 0 && since < 1 / 60) out.push(seat.x)
  }
  return out
}
function rider(seat: Seat, n: number, k: number, t: number, me: Great, land: (x: number, z: number) => number): Bird | null {
  const { x, rests, size, yaw, seed } = seat, tau = until(n, t, x)
  // Out there it is not high enough yet for anybody.
  const there = rise(9, 6, tau) * (n === me.great ? grown(me) : 1)
  if (there <= 0) return null
  const since = stuckFor(seat, n, t), d = since >= 0 ? rests : tau > 0 ? offAt(tau, x, n) + BEHIND * rise(0.2, 2, tau) : Math.max(rests, 0.6 - runs(t, x))
  const z = shoreZ(x) - d, ground = land(x, z)
  // Stuck. It shivers.
  if (since >= 0) return { at: [x, ground - 0.05, z], yaw, size, tip: Math.exp(-since * 3.4) * Math.sin(since * 19) * 0.34, seed, id: `came-${k}` }
  const swims = rise(1.1, 2.6, tau), y = mix(ground + 0.1, swellAt(me, t, x, z) + OUT * size - TALL * size - (1 - there) * 2.4, swims)
  return { at: [x, Math.max(ground, y), z], yaw, size, tip: 0.1 * Math.sin(t * 2.1 + k) + (1 - swims) * 0.45 * Math.sin(t * 7 + k * 2), roll: 0.12 * Math.sin(t * 1.7 + k * 3), seed }
}

/** So many drops fly off its lip as it breaks, from one end to the other, and so many where it comes to the sand. */
const DROPS = 190
/** Where each of them is now: only while it breaks. */
export function crash(s: Sink, me: Great, night: number): void {
  const t = me.tick / 60, n = me.great, mid = until(n, t, -25)
  if (n < 0 || mid > 4.2 || mid < -1.6) return
  // The sun is behind them and in them.
  const shines = mix3(DROP, MOONLIT, night)
  for (let k = 0; k < DROPS; k++) {
    const x = -57 + 64 * hash(k, 1, 92), tau = until(n, t, x), low = k % 5 < 2
    // The painter breaks it at the same second (`breaks` above).
    const born = low ? 0.9 * hash(k, 2, 92) : 2.95 - 0.8 * Math.sin(x * 0.05 + n * 1.3) - 1.1 * hash(k, 2, 92), age = born - tau
    if (age < 0 || age > 1.2) continue
    const d0 = offAt(born, x, n) - (low ? 0 : 0.6), high = low ? 0.7 : HIGH * 0.92 * rise(-74, -50, x) * rise(27, -8, x)
    const up = (low ? 2.4 : 1.6) + 3.4 * hash(k, 3, 92), y = high + up * age - 9 * age * age, z = shoreZ(x) - d0 + (4.6 + 3.4 * hash(k, 4, 92)) * age
    if (y < 0.05) continue
    const size = 0.03 + 0.08 * hash(k, 5, 92) ** 2
    puff(s, turned([x + (hash(k, 6, 92) - 0.5) * 2.4 * age, y, z], k), [size, size * (1 + 0.14 * Math.abs(up - 18 * age)), size], shines, 9, STUFF.glow)
  }
}
