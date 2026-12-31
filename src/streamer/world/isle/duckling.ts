import { box, hex, turned, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { at, ink, orange, puff } from '../../roll/props/kit'
import { duck } from '../cast'
import { sized } from '../cast/paint'
import { STUFF, type Site } from '../types'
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
  // In the air over its mother's head: places/rally/zebra.ts.
  const joy = p.does === 'there' ? (p.own as { joy?: number } | undefined)?.joy ?? 0 : 0
  const flap = joy ? 0.5 + 0.5 * Math.abs(Math.sin(p.now * 22)) : p.does === 'hops' || p.does === 'flies' || p.high > 0 ? Math.abs(Math.sin(p.now * 30)) : p.wave * Math.abs(Math.sin(p.now * 11)) * 0.7 + p.danger
  const hop = p.does === 'waits' && p.wave ? Math.abs(Math.sin(p.now * 7)) * 0.16 : 0
  const foot = (side: number): Frame => {
    const kick = walks ? Math.max(0, Math.sin(step + (side > 0 ? Math.PI : 0))) * 0.09 : 0
    return sized(at(turned([0, hop, 0], 0), [0.03 + kick * 0.6, 0.03 + kick, side * 0.105], side * -0.18, 0, kick * 4), SMALL)
  }
  const sits = p.does === 'rides', seed = p.seed ?? p.nth
  // In a bend he leans the wrong way, all five of them do.
  const body = sized(at(turned([0, hop, 0], 0), [-0.02, sits ? 0 : 0.09, 0], 0, waddle + p.lean * -1.2, 0), SMALL)
  const open = joy ? 1 : p.does === 'waits' && p.wave ? Math.max(0, Math.sin(p.now * 9)) : p.does === 'flies' ? 1 : 0
  duck(s, body, {
    small: true, flap: Math.min(1, flap) * 0.55, wave: 0, quack: open, sleep: p.asleep, nod: p.asleep ? -0.3 : 0.08 * Math.sin(p.now * 2 + p.nth),
    feet: sits ? undefined : [foot(1), foot(-1)], squash: p.does === 'hops' ? -0.12 : 0,
    live: { now: p.now, seed, him: p.him ?? null, me: p.me ?? KIN },
    mien: { wide: Math.max(p.danger, p.does === 'flies' ? 1 : 0), brow: p.danger > 0.2 || p.does === 'flies' ? 0.9 : p.does === 'cross' ? -1 : undefined, paints: [SKINS[seed % 5], WINGS[seed % 5]] },
  })
}
const KIN = {}

/** Mother, as she stands there: at her crossing, under the light that is always red. (It had been her and the little ones, and a stranger took it for the picture of whoever sat below it: "50 s I carried a
 * child to another lost child"; then she and a question mark, and the next one followed it for a minute and gave up: "I did not understand whom they want", both 2026-12-31.) */
export function family(s: Sink): void {
  const f = turned([0, 0, 0], 0), big = at(f, [-0.16, 0.02, 0])
  puff(s, at(big, [0, -0.12, 0]), [0.34, 0.23, 0.2], yellow, 26)
  puff(s, at(big, [0.23, 0.19, 0]), [0.19, 0.19, 0.17], yellow, 24)
  puff(s, at(big, [0.44, 0.17, 0]), [0.13, 0.06, 0.08], orange, 18)
  puff(s, at(big, [0.28, 0.24, 0.14]), [0.033, 0.047, 0.03], ink, 14)
  // Her bow.
  for (const k of [-1, 1]) puff(s, at(big, [0.19 + k * 0.09, 0.4, 0.04], 0, 0, k * 0.4), [0.1, 0.065, 0.06], bow, 16)
  // The crossing, and the light.
  box(s, at(f, [0, -0.47, -0.06]), [0.56, 0.1, 0.02], ink, STUFF.flat)
  for (let i = 0; i < 5; i++) box(s, at(f, [-0.43 + i * 0.215, -0.47, 0]), [0.058, 0.075, 0.02], white, STUFF.flat)
  box(s, at(f, [0.5, -0.12, -0.05]), [0.018, 0.3, 0.018], ink, STUFF.flat)
  box(s, at(f, [0.5, 0.32, 0]), [0.095, 0.17, 0.05], ink, STUFF.flat)
  puff(s, at(f, [0.5, 0.39, 0.06]), [0.062, 0.062, 0.03], bow, 16)
  puff(s, at(f, [0.5, 0.25, 0.05]), [0.045, 0.045, 0.02], dim, 14)
}
const bow = hex(0xef273a), yellow = hex(0xffd22e), white = hex(0xffffff), dim = hex(0x4a4660)

const PLACES = ['plate', 'trail', 'exit', 'coast', 'flips']
export const duckling = (site: Site, place: string, x: number, z: number, yaw: number, more: Partial<Lift> = {}): void =>
  site.actor(lift({ id: `duckling-${place}`, at: [x, z, yaw], to: MOTHER, near: 12, party: 'ducklings', sticks: true, tall: 0.62, room: 1.9, reach: 1.1, wide: 1.2, perches: true, weight: 0.3, draw: (sink, p) => chick(sink, { ...p, seed: PLACES.indexOf(place) }), want: family, ...more }))
