import { add, hex, turned, type V3 } from '../../deadwatch/ending/mesh'
import { TOP } from '../../world/places/heap/gate'
import { underLook } from '../../world/places/under'
import { DEEP } from '../../world/places/under/plan'
import { STUFF } from '../../world/types'
import { greg as ox } from '../island/ox'
import { lying, round, type Scene } from './scene'

// The two that are still on the island.

/** Day 401: it is the plan of a game, there is a wheel, and then the AI has another idea of a wheel. He has made it himself, and what came out on the alp has not made it any better. */
export const code: Scene = {
  on: 'bigCheese',
  at: { at: [38, DEEP, 194], yaw: -Math.PI / 2 }, hats: ['cube'], warm: 70,
  begin: (s) => { s.held = null },
  tick(s, i) {
    s.held = null
    s.bugs = i >= 4 ? ['cubeWheel'] : []
  },
  eye: (_i, s) => round(add(s.ride.at, [0, 1.6, 0]), 128, 7, 2.2, 1.9, 0.35, 0.95),
  look: underLook,
}

/** Greg where the show is drawn (steam/Drawn.tsx): he chews, twice, and looks at us. High up, where nothing else is, before a wall of white; and the same three again before a black one, so
 * that shoot.mjs can cut him out. */
const UP: V3 = [TOP[0], TOP[1] + 60, TOP[2]]
export const greg: Scene = {
  on: 'bigCheese',
  at: { at: TOP, yaw: 0 }, hats: [],
  eye: () => ({ at: [UP[0] + 9, UP[1] + 2.4, UP[2]], aim: [UP[0], UP[1] + 1.3, UP[2]], up: [0, 1, 0], wide: 0.5 }),
  him: (sink, i, _s, shot) => void ox(sink, turned(UP, 0.42), [0.05, 0.22, 0.05][i % 3]!, i % 3 === 2 ? shot.at : null),
  more(sink, i, _s, shot) {
    const f = lying(shot), o = add(f.o, f.z, -8), c = hex(i < 3 ? 0xffffff : 0x000000)
    const p = (x: number, y: number): V3 => add(add(o, f.x, x * 30), f.y, y * 30)
    sink.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.z, c, STUFF.glow)
  },
}
