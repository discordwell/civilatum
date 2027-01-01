import { dice, turned, type V3 } from '../../deadwatch/ending/mesh'
import type { Actor, Site, Spot, State } from '../types'
import { drawHen, type Dress } from './folk/shapes/hen'
import { heardLast } from './now'

// Whoever of the great ones comes to the yard in the evening. Their own place is so far off that they sleep there by then, and nobody sees both at once: so here they are only drawn, where the game says (State.called), for as long as it says so. They stand behind the lantern like towers, put the head on one side, look at him with
// one eye and then with the other, and one of them has a foot in the air and has forgotten why.

const HENS = { white: 3, speckled: 11, brown: 19 } as const satisfies Partial<Record<Dress, number>>
/** What the game calls them by. */
export const COME = Object.keys(HENS).map((id) => `hen.${id}`)
/** Ticks for which she looks with one eye. */
const EYE = 96

const actor: Actor<{ since: number }> = {
  id: 'alp.gathers', at: [0, 0, 90], wakes: 1e4, seen: 260,
  begin: () => ({ since: 0 }),
  step(me, s) { me.since = s.called ? me.since || s.tick : 0 },
  draw(_me, sink, s) {
    if (s.called) for (const [id, seed] of Object.entries(HENS)) { const at = s.called[`hen.${id}`]; if (at) stands(sink, s, at, id as Dress, seed) }
  },
}
function stands(sink: Parameters<typeof drawHen>[0], s: State, { at, yaw }: Spot, dress: Dress, seed: number): void {
  const last = heardLast(s), to: V3 = last && s.tick - last.tick > 12 ? last.at : s.ride.at, t = s.tick + seed * 31, slot = Math.floor(t / EYE), eye = (slot + seed) % 2 ? 1 : -1, u = Math.min(1, (t % EYE) / 7)
  // A hen does not turn her head, she has turned it.
  const bears = Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw, off = Math.atan2(Math.sin(bears), Math.cos(bears)), side = (k: number): number => Math.max(-2, Math.min(2, off - k * 1.15)), turn = side(-eye) + (side(eye) - side(-eye)) * u
  drawHen(sink, turned(at, yaw), { dress, now: s.tick / 60, seed, turn, tilt: -eye * 0.26 * u, nod: -0.16, thinks: dice(seed) > 0.5 ? 1 : 0, shut: t % 211 < 7 ? 1 : 0, crouch: 0.04 + 0.03 * Math.sin(t * 0.02) })
}
export const gathers = (site: Site): void => site.actor(actor)
