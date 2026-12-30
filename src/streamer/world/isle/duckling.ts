import { hex, turned, type Sink } from '../../deadwatch/ending/mesh'
import { at, gold, ink, line, orange, puff, sides, white } from '../../roll/props/kit'
import type { Site } from '../types'
import { lift, type Lift, type LiftPose } from './lift'

// One of Mother's five. It waits at its place, and wants to the zebra at the rally. All that have got on sit one on the other
// on top of the hats, and all lean the wrong way in a bend.
//
//   duckling(site, 'trail', x, z, yaw)      the last thing is anything of a Lift: `y`, `step`, `boards`

const yellow = hex(0xffd83a)
export const MOTHER = 'rally.mother'

/** As tall as his helmet. He looks along +x. */
export function chick(s: Sink, p: LiftPose): void {
  const walks = p.does === 'runs' || p.does === 'walks' || p.does === 'leaves'
  const step = p.now * 13 + p.nth * 1.3
  const waddle = walks ? Math.sin(step) * 0.22 : 0
  const flap = p.does === 'hops' || p.does === 'flies' || p.high > 0 ? Math.abs(Math.sin(p.now * 30)) : p.wave * Math.abs(Math.sin(p.now * 11)) * 0.7 + p.danger
  const hop = p.does === 'waits' && p.wave ? Math.abs(Math.sin(p.now * 7)) * 0.16 : 0
  // In a bend he leans the wrong way, all five of them do.
  const f = turned([0, hop, 0], 0, 0, 0)
  const body = at(f, [0, 0.25, 0], 0, waddle + p.lean * -1.2, 0)
  puff(s, body, [0.32, 0.24, 0.25], yellow, 10)
  puff(s, at(body, [-0.28, 0.1, 0], 0, 0, -0.6), [0.14, 0.08, 0.11], yellow, 6)
  const look = p.wrong * Math.PI * 0
  const head = at(body, [0.12, 0.34, 0], look, 0, p.asleep ? -0.3 : 0.08 * Math.sin(p.now * 2 + p.nth))
  puff(s, head, [0.23, 0.22, 0.22], yellow, 10)
  puff(s, at(head, [-0.02, 0.22, 0], 0, 0, 0.5), [0.03, 0.1, 0.03], yellow, 5)
  const open = p.does === 'waits' && p.wave ? Math.max(0, Math.sin(p.now * 9)) * 0.06 : 0
  puff(s, at(head, [0.22, -0.02 + open * 0.5, 0], 0, 0, open * 4), [0.12, 0.035, 0.1], orange, 6)
  puff(s, at(head, [0.2, -0.055 - open * 0.5, 0], 0, 0, -open * 4), [0.1, 0.03, 0.09], orange, 6)
  for (const side of sides) {
    const eye = at(head, [0.15, 0.06, side * 0.13], -0.6 * side)
    // Asleep they are two lines.
    puff(s, eye, p.asleep ? [0.03, 0.014, 0.05] : [0.035, 0.055, 0.04], ink, 6)
    if (!p.asleep) puff(s, at(eye, [0.03, 0.02, 0.006]), [0.01, 0.016, 0.013], white, 4, 3)
    puff(s, at(body, [-0.04, 0.05, side * 0.23], 0, side * flap * 1.1, 0), [0.19, 0.1, 0.05], gold, 6)
    if (p.does === 'rides') continue
    const kick = walks ? Math.max(0, Math.sin(step + (side > 0 ? Math.PI : 0))) * 0.09 : 0
    line(s, f, [0, 0.14, side * 0.1], [0.02, 0.03 + kick, side * 0.11], 0.025, orange, 4)
    puff(s, at(f, [0.06, 0.025 + kick, side * 0.11]), [0.1, 0.025, 0.07], orange, 5)
  }
}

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

export const duckling = (site: Site, place: string, x: number, z: number, yaw: number, more: Partial<Lift> = {}): void =>
  site.actor(lift({ id: `duckling-${place}`, at: [x, z, yaw], to: MOTHER, party: 'ducklings', tall: 0.62, weight: 0.3, draw: chick, want: family, ...more }))
