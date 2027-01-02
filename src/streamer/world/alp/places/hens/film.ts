import { add, clamp, dot, mix3, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { asAlways, both as pictures } from '../../../ride/compose'
import type { Eye, Site, State } from '../../../types'
import { COCK_ID, type CockMe } from './cock'
import { chased, flockOf } from './flock'
import { BEND, COCK_AT, EAST, GROUND, HATCH, HEAP, HOUSE, LADDER, NORTH, RIDGE, ROOF, SOUTH, WEST, WINDOW } from './plan'

// The eyes of the fright. Whoever is run after is seen from before or from the side, or one would not see by whom: his own eye is where they are.

/** Beside the trough, low: out from there it goes to the left. */
const UNDER: V3 = [-154.6, GROUND + 2.7, 80.4]
/** In the middle of the bend before the ladder: it turns with him, he runs round it, and they after him. */
const PIVOT = BEND
/** Over the hatch, looking down the ladder. */
const ABOVE: V3 = [HATCH.x + 2.1, HOUSE.floor + 4.2, SOUTH - 4.8]
/** Beside the window, over the nests: the hatch is at the other end of the room, with the day behind it. */
const CORNER: V3 = [EAST - 2.1, HOUSE.floor + 5.3, 75.4]
/** Over the straw, as high as the window: that, and whoever looks out of it. */
const STRAW: V3 = [HEAP.x + 7.5, WINDOW.sill + 0.9, HEAP.z + 13.5]
/** Seconds one still sees the three of them in the window. */
const AFTER = 3.4

type Shot = 'under' | 'bend' | 'ladder' | 'room' | 'window'
/** Which of them it is now. */
function shotOf(s: State): Shot | null {
  const me = flockOf(s), [x, y, z] = s.fall?.him.at ?? s.ride.at
  if (!me?.alarm) return null
  if (me.ended) return me.ended.how === 'away' && s.tick - me.ended.tick < AFTER * 60 && x > EAST ? 'window' : null
  if (!chased(s) || s.fall) return null
  if (x > EAST) return y > GROUND + 8 ? 'window' : null
  if (y > HOUSE.floor - 1.4 && z < SOUTH + 0.6) return 'room'
  if (Math.abs(x - HATCH.x) < 4 && z > SOUTH && z < LADDER[0][2] - 9) return 'ladder'
  if (y < GROUND + 4 && z < SOUTH + 1.4 && x > UNDER[0] + 6) return 'under'
  return z > SOUTH && x < -138 ? 'bend' : null
}
/** Between two of them, and so wide that both are in it, however far one is under the other. */
const both = (at: V3, a: V3, b: V3): readonly [V3, V3, number] => { const [p, q] = [unit(sub(a, at)), unit(sub(b, at))], apart = Math.acos(clamp(dot(p, q), -1, 1)); return [at, add(at, add(p, q), 12), clamp(0.34 + apart * 1.15, 0.6, 1.08)] }
/** So long a lens that he takes that much of the picture's height. */
const long = (at: V3, him: V3, much: number): number => clamp(2 * Math.atan(4.6 / (2 * much * Math.hypot(...sub(him, at)))), 0.42, 0.95)
const EYES: Readonly<Record<Shot, (him: V3, them: V3) => readonly [at: V3, aim: V3, wide: number]>> = {
  // He comes towards us under the house, and behind him, against the sun, three have just lifted their heads.
  under: (him, them) => [UNDER, mix3(him, them, 0.36), 0.86],
  bend: (him, them) => [PIVOT, mix3(him, [them[0], them[1] - 1.4, them[2]], 0.5), 1.04],
  ladder: (him, them) => [ABOVE, add(mix3(him, them, 0.3), [0, 0.7, 0]), 0.86],
  room: (him) => [CORNER, add(him, [-1, 0.5, 0.8]), long(CORNER, him, 0.27)],
  window: (him) => both(STRAW, him, [EAST, WINDOW.sill + 3, WINDOW.z]),
}
/** In the house whoever goes along behind him has the thrown spruce and the perch behind his head all the time, and the nests before the lens: in all six pictures of a ride (two art directors, 2027-01-02). Both lie from west to east, and whoever looks along them has them beside him. So the lens stands at one end of the room or the
 * other, goes along with him and turns with nobody; which of these it is, ride/seeks.ts says. How far off from him, to the east and to the south, and how high. */
const ENDS: readonly V3[] = [[-8.5, 4.6, 0], [7.6, 3.6, 7.6], [-6.5, 3.4, 0], [3.3, 3.6, 5.7], [-5.6, 4.6, -5.2], [5.2, 4.6, -5.2], [-6.9, 4.8, 4.8]]
/** So near to the walls it may stand, and to the one with the nests, whose lid had filled a quarter of the picture; and nearer to him it is higher, and looks over what stands beside him. */
const WALL = 1.5, NESTS = 7, LEAST = 7, /** So far from him it is at least. */ ROOM = 4.6
function home(s: State, shape: number, own: Eye): Eye | null {
  const { at } = s.ride, [x, y, z] = at
  if (s.fall || s.rail || s.hang || s.held || s.ride.kind !== 'wheel' || x < WEST || x > EAST || z < NORTH || z > SOUTH - 1.2 || y < HOUSE.floor - 0.6 || y > HOUSE.floor + 1) return null
  const [first, ...or] = ENDS.map(([dx, up, dz]) => {
    const on = (k: number): { o: V3; far: number } => { const ox = clamp(x + dx * k, WEST + WALL, EAST - WALL), oz = clamp(z + dz * k, NORTH + NESTS, SOUTH - WALL), far = Math.hypot(ox - x, oz - z); return { o: [ox, y + up + 0.35 * Math.max(0, LEAST - far), oz], far } }, here = on(1)
    // Where the wall is right behind him it stands across from there, or it looked down on him from straight above.
    return asAlways(own, s, here.far < ROOM ? on(-1).o : here.o, shape)
  })
  return { ...first!, or }
}
export function film(site: Site): void {
  // The postcard, with a long lens, for that makes giants of them: whoever stands still on the path sees what goes about behind the wire.
  site.lens({ id: 'hens.card', at: [-103, 27, 155], half: [7, 7, 7], blend: 1.6, idle: 0.8, eye: (s, shape, own) => (s.fall ? null : { ...own, at: [-95.7, 25.4, 176.8], aim: [-130.6, 30.9, 116.2], up: [0, 1, 0], wide: shape < 1 ? 0.72 : 0.47, both: true }) })
  // On the ridge: from a little over his helmet, so that one sees beside each other who stands in his way and what hangs behind that one.
  site.lens({
    id: 'hens.street', at: [-148, ROOF.ridge + 2, HOUSE.z], half: [13, 3.4, 3], blend: 0.9,
    eye(s, shape, own): Eye | null {
      const { at: [x, y], yaw } = s.ride, deck = ROOF.ridge + RIDGE, { rise = 0 } = (s.cast[COCK_ID] ?? {}) as Partial<CockMe>
      // The nearer he is to him the more it looks up, and when that one crows it looks up with him.
      const near = clamp((x - COCK_AT.x - 3) / -9 + 1)
      return s.fall || y < deck - 0.4 || Math.cos(yaw) > -0.6 ? null : { ...own, at: [x + (shape < 1 ? 12 : 9.6), deck + 5.2 - 2 * rise, HOUSE.z + 2.7], aim: [-168, deck + 2.5 + 0.9 * near + 2.9 * rise, HOUSE.z - 0.9], up: [0, 1, 0], wide: (shape < 1 ? 1.05 : 0.9) + 0.1 * near + 0.07 * rise, both: true, near: 0 }
    },
  })
  // She has him: one sees from below whom he sees.
  site.lens({
    id: 'hens.caught', at: [-136, 36, 98], half: [46, 24, 40], blend: 0,
    eye(s, shape, own): Eye | null {
      const me = flockOf(s)
      if (me?.ended?.how !== 'caught' || s.tick - me.ended.tick > 150 || !s.fall) return null
      const h = me.hens.find((q) => q.rank === 0)!, him = s.fall.him.at, head: V3 = [h.x + Math.cos(h.yaw) * 2.6, h.y + 5.2, h.z - Math.sin(h.yaw) * 2.6], [dx, dz] = [him[0] - h.x, him[2] - h.z], l = Math.hypot(dx, dz) || 1
      // From far enough that he sits there with all of himself, two wheels and a half off, and over him stands she: between the two it had looked, and his feet were under the edge of it while he already saluted (two art directors, 2027-01-02).
      const at: V3 = [him[0] + (dx / l) * 6.2 - (dz / l) * 2.9, him[1] + 1.2, him[2] + (dz / l) * 6.2 + (dx / l) * 2.9]
      return { ...pictures({ ...own, near: 0 }, at, [[[him[0], him[1] + 0.25, him[2]], 1.05], [head, 1.3]], shape), also: head }
    },
  })
  // Each has a lens of its own, and from one to the next it is a cut: one that has lost him for a third of a second is not lent again (ride/lent.ts), and the others shall not go with it.
  for (const shot of Object.keys(EYES) as Shot[]) site.lens({
    id: `hens.${shot}`, at: [-136, 36, 98], half: [46, 24, 40], blend: 0,
    eye(s, shape, own): Eye | null {
      if (shotOf(s) !== shot) return null
      const lead = flockOf(s)!.hens.find((h) => h.rank === 0)!, them: V3 = [lead.x, lead.y + 4.6, lead.z], him = add(s.fall?.him.at ?? s.ride.at, [0, s.fall ? 0.8 : 2.3, 0]), [at, aim, wide] = EYES[shot](him, them)
      // In a narrow window it stands farther off.
      return { ...own, at: add(aim, sub(at, aim), shape < 1 && shot !== 'room' && shot !== 'ladder' ? 1.35 : 1), aim, up: [0, 1, 0], wide: shape < 1 ? wide * 1.25 : wide, both: true, also: them, near: 0 }
    },
  })
  // And who is in there without anybody after him. In and out of the room with a cut: softly it had gone round him through the wall.
  site.lens({ id: 'hens.home', at: [HOUSE.x, HOUSE.floor + 4, HOUSE.z], half: [HOUSE.hx + 1, 6, HOUSE.hz + 1], blend: 0, eye: home })
}
