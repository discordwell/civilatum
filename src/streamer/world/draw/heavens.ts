// The sky over each place, as somebody has composed it: one long bank low over the horizon, one great cloud, and a good half of what one sees at once empty. The clouds are those of clouds.ts;
// sky.ts lights them. Only for the island as it is: the old games keep the clouds they had.
import { clamp, type V3 } from '../../deadwatch/ending/mesh'
import type { Place, World } from '../types'
import { FORMS, type Form } from './clouds'

/** `at`: over which point of the horizon its middle stands, in degrees from the east over the south, as the hour counts for the sun (isle/story/hour.ts). `foot`: degrees from the sea to its flat underside. `wide`: how
 * broad one sees it: the whole picture is about 77. */
interface Hung { form: Form; at: number; foot: number; wide: number; turned?: true }
/** Wherever no place has a sky of its own: the ring road, the mountain, the road. The sun goes over it with the hours, and the gaps lie so that it is now behind something and now free. */
const RING: readonly Hung[] = [
  { form: 'bank', at: 10, foot: 0.7, wide: 39 }, { form: 'tower', at: 29, foot: 3.4, wide: 20 },
  { form: 'reef', at: 139, foot: 0.8, wide: 37 }, { form: 'lean', at: 122, foot: 5.2, wide: 20 },
  { form: 'bank', at: 197, foot: 0.8, wide: 40, turned: true }, { form: 'twins', at: 215, foot: 4, wide: 19 },
  { form: 'reef', at: 291, foot: 0.7, wide: 36, turned: true }, { form: 'tower', at: 307, foot: 4.4, wide: 20, turned: true },
]
/** Where a place has a sun that stays, it stands half behind one of them. */
const HEAVENS: Readonly<Record<string, readonly Hung[]>> = {
  // Over where he begins hangs a cheese that somebody has bitten into.
  plate: RING.map((c) => (c.form === 'twins' ? { form: 'cheese', at: 227, foot: 6, wide: 9 } : c)),
  // The sun at 190, 7 high.
  trail: [
    { form: 'bank', at: 193, foot: 2.9, wide: 40 }, { form: 'lean', at: 165, foot: 5.4, wide: 21, turned: true },
    { form: 'reef', at: 292, foot: 0.8, wide: 38 }, { form: 'tower', at: 274, foot: 4.2, wide: 21 },
    { form: 'twins', at: 36, foot: 5, wide: 20 }, { form: 'bank', at: 58, foot: 0.8, wide: 38, turned: true },
  ],
  // The sun at 243, 11 high.
  exit: [
    { form: 'bank', at: 233, foot: 1, wide: 41, turned: true }, { form: 'lean', at: 252, foot: 4.6, wide: 22, turned: true },
    { form: 'reef', at: 332, foot: 0.8, wide: 38 }, { form: 'tower', at: 350, foot: 3.8, wide: 21 },
    { form: 'twins', at: 82, foot: 5.4, wide: 21 }, { form: 'bank', at: 101, foot: 0.7, wide: 38 },
  ],
  // The sun at 249, 12 high. To its left the ship smokes: before a cloud that is a hole in it.
  coast: [
    { form: 'reef', at: 283, foot: 0.6, wide: 39 }, { form: 'tower', at: 254, foot: 6.2, wide: 21, turned: true },
    { form: 'bank', at: 58, foot: 0.7, wide: 39 }, { form: 'lean', at: 77, foot: 4.8, wide: 20 },
    { form: 'twins', at: 152, foot: 5.6, wide: 20 }, { form: 'reef', at: 168, foot: 0.8, wide: 36, turned: true },
  ],
  // The sun at 303, 3.5 high, in the blue hour: next to nothing in the sky. Right of the sun stands the cannon, and a cloud over that is its smoke.
  flips: [
    { form: 'bank', at: 300, foot: -0.7, wide: 40 }, { form: 'tower', at: 279, foot: 4.4, wide: 19 },
    { form: 'lean', at: 118, foot: 5, wide: 20 }, { form: 'reef', at: 138, foot: 0.7, wide: 38 },
  ],
  // The sun at 43, 18 high. Over the road back to the mountain somebody waves.
  rally: [
    { form: 'reef', at: 24, foot: 0.8, wide: 39 }, { form: 'tower', at: 51, foot: 8.2, wide: 23, turned: true },
    { form: 'hand', at: 313, foot: 3.6, wide: 7.5 }, { form: 'bank', at: 293, foot: 0.7, wide: 38 },
    { form: 'twins', at: 205, foot: 5.2, wide: 20 }, { form: 'bank', at: 187, foot: 0.7, wide: 38, turned: true },
  ],
}

/** So many can hang there at once: those of the ring road, and of the two places between which he is (heavens.test.ts). */
export const MOST_SKIES = 24
const RAD = Math.PI / 180
/** How much of the way from one sky to the next one cloud takes. */
const CHANGES = 0.12

/** All that hangs in the sky over `at`: the middle of each as an angle and as the tangent of its height, how broad its tile is (less than nothing: turned round), and which tile and, behind the point, how much of it is there.
 * `near`: how near the eye is to a place, as for its light (light.ts, which hands it in: the two of them would import each other). */
export function skies(w: World, at: V3, seconds: number, amount: number, near: (place: Place, at: V3) => number): number[] {
  const out: number[] = []
  if (amount < 0.05) return out
  let left = 1
  const hang = (all: readonly Hung[], much: number, [x, z]: readonly [number, number]): void => {
    for (const [i, { form, at: round, foot, wide, turned }] of all.entries()) {
      // One after the other they come and go, each within a few metres: whoever stops half way between two places has whole clouds over him, and not all of them half there.
      const there = clamp((much - (i + 0.5) / all.length) / CHANGES + 0.5)
      if (there < 0.03) continue
      if (out.length >= MOST_SKIES * 4) return
      const { tile, from, to, base, long } = FORMS[form], broad = (wide * RAD * 512 * long) / (to - from), a = round * RAD
      // They are miles off and not in another world: a little of the ride one sees in them. And they come and go, three degrees to each side, in eight minutes.
      const by = ((at[2] - z) * Math.cos(a) - (at[0] - x) * Math.sin(a)) * -0.0005 + 0.05 * Math.sin(seconds * 0.013 + i * 2.1)
      const off = ((from + to) / 2 / (512 * long) - 0.5) * broad * (turned ? -1 : 1)
      out.push(a + by - off, Math.tan(foot * RAD) + ((0.5 - base / 256) * broad) / (2 * long), turned ? -broad : broad, tile + Math.min(0.99, there))
    }
  }
  for (const place of w.map.places) {
    const own = HEAVENS[place.id]
    if (!own) continue
    const u = near(place, at)
    hang(own, u, [place.x, place.z])
    left = Math.min(left, 1 - u)
  }
  hang(RING, left, [0, 0])
  return out
}
