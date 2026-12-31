import { add, box, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { cone } from '../../../roll/props/road'
import { block, lathe, orange, tyreBlack, white } from '../../../roll/props/kit'
import { STUFF, type Site } from '../../types'
import { INK, write } from '../../signs'
import { trackAt } from './line'

// The gate one starts under. There were no posts, so somebody put cones on cones. The beam lies on their tips.

/** The frame of the beam: x along the road, y up, z to the right; its origin on the ground in the middle. */
export const GATE: Frame = turned(trackAt(0).at, trackAt(0).yaw)
/** On the island all of it stands further on: whoever comes in over the zebra has it before him then, and not behind his back, where nobody ever saw it. */
export const LINE = 46
export const FINISH: Frame = turned(trackAt(LINE).at, trackAt(LINE).yaw)
/** The beam: half its length, and how high one stands on it. Three cones and a duck are up there when a race begins. */
export const BEAM = { half: 9.4, top: 8.3, deep: 0.5 } as const
const SIDE = 9

/** A cone of cones: each sits on the next, up to `high`. */
export function stackOfCones(s: Sink, f: Frame, size: number, high: number): void {
  cone(s, f, size)
  for (let y = 0.62 * size; y + 1.38 * size < high + 0.1; y += 0.44 * size) {
    const g = { ...f, o: add(f.o, f.y, y) }
    lathe(s, g, [[0.02 * size, 0.47 * size, tyreBlack], [0.1 * size, 0.47 * size], [0.2 * size, 0.42 * size], [0.55 * size, 0.33 * size, white], [0.76 * size, 0.27 * size],
      [0.97 * size, 0.21 * size, white], [1.14 * size, 0.16 * size], [1.38 * size, 0.11 * size]], orange, 11, STUFF.gloss, 'top')
  }
}

/** For the race its name hangs under the beam. On the island it stands above it: the eye behind somebody on a wheel of cheese is as
 * high as a sign that hangs. */
export function buildGate(site: Site, race: boolean): void {
  const G = race ? GATE : FINISH
  const at = (x: number, y: number, z: number): Frame => ({ ...G, o: add(add(add(G.o, G.x, x), G.y, y), G.z, z) })
  const foot = (z: number) => site.land(...ground(at(0, 0, z))) - G.o[1]
  // Its posts go thin before him: the eye comes by close to them, and one had stood before him for two seconds while he scraped along it (a stranger, 2026-12-31).
  for (const side of [-1, 1]) {
    const low = foot(side * SIDE), post = (s: Sink, f: Frame): void => stackOfCones(s, f, 2.1, BEAM.top - 0.5 - low), o = at(0, low, side * SIDE).o
    if (race) continue
    site.put({ id: `rally.post.${side}`, seen: 500, draw: (s) => post(s, turned([0, 0, 0], 0)) }, o[0], o[2], { y: o[1], abs: true })
    site.draw((s) => post(s, { ...G, o }), { solid: 'only', airy: true, floor: 'rubber', seen: 500 })
  }
  site.draw((s) => {
    if (race) for (const side of [-1, 1]) stackOfCones(s, at(0, foot(side * SIDE), side * SIDE), 2.1, BEAM.top - 0.5 - foot(side * SIDE))
    block(s, at(0, BEAM.top - 0.3, 0), [BEAM.deep, 0.3, BEAM.half], [0.87, 0.6, 0.32], 0.07, STUFF.wood)
  }, { solid: true, floor: 'wood', seen: 500 })
  site.draw((s) => {
    // Its name to those who come, and to those who come the wrong way the back of the sign.
    const [y, x] = race ? [BEAM.top - 1.75, 0] : [BEAM.top + 2.5, 0.25]
    block(s, at(x, y, 0), [0.12, 1.08, 6.4], white, 0.05, STUFF.card)
    for (const z of [-5.6, 5.6]) box(s, race ? at(0, BEAM.top - 0.7, z) : at(x + 0.17, BEAM.top + 1.2, z), race ? [0.05, 0.3, 0.05] : [0.06, 1.25, 0.09], INK)
    write(s, sheet(at(x - 0.13, y + 0.03, 0), -1), 'CONE RALLY', { high: 1.35, seed: 4, wobble: 0.7, colour: orange })
    write(s, sheet(at(x + 0.13, y + 0.03, 0), 1), 'BACK', { high: 1.25, seed: 9 })
  }, { seen: 500 })
}
const ground = (f: Frame): [number, number] => [f.o[0], f.o[2]]

/** To write on: the face of something that looks against the way one drives (-1), or along it (1). */
export const sheet = (f: Frame, way: 1 | -1): Frame =>
  way < 0 ? { o: f.o, x: f.z, y: f.y, z: [-f.x[0], -f.x[1], -f.x[2]] } : { o: f.o, x: [-f.z[0], -f.z[1], -f.z[2]], y: f.y, z: f.x }
