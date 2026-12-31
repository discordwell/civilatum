import { hex, turned, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { at, ink, orange, puff, white } from '../../roll/props/kit'
import { duck } from '../cast'
import { sized } from '../cast/paint'
import type { Site } from '../types'
import { lift, type Lift, type LiftPose } from './lift'

// One of Mother's five. It waits at its place, and wants to the zebra at the rally. All that have got on sit one on the other
// on top of the hats, and all lean the wrong way in a bend.
//
//   duckling(site, 'trail', x, z, yaw)      the last thing is anything of a Lift: `y`, `step`, `boards`

export const MOTHER = 'rally.mother'

/** As large as he is drawn here a duckling is a third of a duck (cast/figures/duck.ts). */
const SMALL = 1 / 3
/** No two of them came out of the same pot of paint. */
// Pale as down: on top of a yellow helmet nobody saw a yellow one.
const SKINS = [0xfff3c4, 0xfff6d2, 0xffefb6, 0xfff8dc, 0xfff1c9].map(hex), WINGS = [0xffe9a6, 0xffeebb, 0xffe49a, 0xfff0c4, 0xffe7ac].map(hex)

/** As tall as his helmet. He looks along +x. */
export function chick(s: Sink, p: LiftPose): void {
  const walks = p.does === 'runs' || p.does === 'walks' || p.does === 'leaves'
  const step = p.now * 13 + p.nth * 1.3
  const waddle = walks ? Math.sin(step) * 0.22 : 0
  const flap = p.does === 'hops' || p.does === 'flies' || p.high > 0 ? Math.abs(Math.sin(p.now * 30)) : p.wave * Math.abs(Math.sin(p.now * 11)) * 0.7 + p.danger
  const hop = p.does === 'waits' && p.wave ? Math.abs(Math.sin(p.now * 7)) * 0.16 : 0
  const foot = (side: number): Frame => {
    const kick = walks ? Math.max(0, Math.sin(step + (side > 0 ? Math.PI : 0))) * 0.09 : 0
    return sized(at(turned([0, hop, 0], 0), [0.03 + kick * 0.6, 0.03 + kick, side * 0.105], side * -0.18, 0, kick * 4), SMALL)
  }
  const sits = p.does === 'rides', seed = p.seed ?? p.nth
  // In a bend he leans the wrong way, all five of them do.
  const body = sized(at(turned([0, hop, 0], 0), [-0.02, sits ? 0 : 0.09, 0], 0, waddle + p.lean * -1.2, 0), SMALL)
  const open = p.does === 'waits' && p.wave ? Math.max(0, Math.sin(p.now * 9)) : p.does === 'flies' ? 1 : 0
  duck(s, body, {
    small: true, flap: Math.min(1, flap) * 0.55, wave: 0, quack: open, sleep: p.asleep, nod: p.asleep ? -0.3 : 0.08 * Math.sin(p.now * 2 + p.nth),
    feet: sits ? undefined : [foot(1), foot(-1)], squash: p.does === 'hops' ? -0.12 : 0,
    live: { now: p.now, seed, him: p.him ?? null, me: p.me ?? KIN },
    mien: { wide: Math.max(p.danger, p.does === 'flies' ? 1 : 0), brow: p.danger > 0.2 || p.does === 'flies' ? 0.9 : p.does === 'cross' ? -1 : undefined, paints: [SKINS[seed % 5], WINGS[seed % 5]] },
  })
}
const KIN = {}

const yellow = hex(0xffe07a)
/** Mother and the four others, as he has them in his head. */
export function family(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  const big = at(f, [-0.16, -0.05, 0])
  puff(s, at(big, [0, -0.12, 0]), [0.36, 0.22, 0.2], white, 12)
  puff(s, at(big, [0.24, 0.2, 0]), [0.17, 0.17, 0.16], white, 10)
  puff(s, at(big, [0.43, 0.18, 0]), [0.12, 0.05, 0.08], orange, 6)
  puff(s, at(big, [0.29, 0.25, 0.14]), [0.03, 0.045, 0.03], ink, 6)
  puff(s, at(big, [0.24, 0.38, 0]), [0.11, 0.05, 0.08], hex(0xef273a), 6)
  for (let i = 0; i < 2; i++) {
    const g = at(f, [0.24 + i * 0.22, -0.27, 0.1])
    puff(s, g, [0.09, 0.07, 0.06], yellow, 7)
    puff(s, at(g, [0.06, 0.09, 0]), [0.055, 0.055, 0.05], yellow, 7)
  }
}

const PLACES = ['plate', 'trail', 'exit', 'coast', 'flips']
export const duckling = (site: Site, place: string, x: number, z: number, yaw: number, more: Partial<Lift> = {}): void =>
  site.actor(lift({ id: `duckling-${place}`, at: [x, z, yaw], to: MOTHER, party: 'ducklings', tall: 0.62, weight: 0.3, draw: (sink, p) => chick(sink, { ...p, seed: PLACES.indexOf(place) }), want: family, ...more }))
