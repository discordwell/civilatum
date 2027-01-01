import { mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Site, State } from '../../../types'

// The eagle. Nobody ever sees it: once in two minutes its shadow goes over everything, as wide as a house, and whoever is small holds his breath.
// It is a shadow in the light of the sun (draw/alp/block.ts, `eagled_`), as that of a cloud is: so it lies on turf, snow, stone and on his own back. As a black sheet over the ground it had cut through his cheese (2027-01-01).
// Whoever is among the rocks it has seen: it bends its way until it is right over him, and then it flies on. Past him at thirty metres nobody had noticed it, so low is the eye there.

const EVERY = 120, TAKES = 17
/** When it is over him, in seconds after it has come; and how near to the middle of the rocks he has to be for that. */
const OVER = 8.5, SEES = 130, ROCKS = [165, -290] as const
interface Me { nth: number; /** How far its way is bent towards him, in metres. */ bend: readonly [number, number] }
const ID = 'rocks.eagle'
/** Where it is, so many seconds after it has come: from the west over the wood and the rocks and out to sea, in a wide bow. */
function way(t: number, { nth, bend }: Me): { x: number; z: number; yaw: number } {
  const at = (u: number): [number, number] => { const a = -2.7 + 2.5 * u, r = 250 - 40 * Math.sin(nth * 2.1); return [70 + Math.cos(a) * r, -150 + 40 * Math.sin(nth * 1.3) + Math.sin(a) * r * 0.62] }
  const u = t / TAKES, [x, z] = at(u), [x1, z1] = at(u + 0.01)
  return { x: x + bend[0], z: z + bend[1], yaw: Math.atan2(z - z1, x1 - x) }
}
const since = (s: State): number => s.tick / 60 + 0.72 * EVERY
/** For the painter: where its shadow is, and which way it flies; that is as long as its wings are wide open, 1 or a little less. Null: it is not there. */
export function eagleAt(s: State): readonly [x: number, z: number, aheadX: number, aheadZ: number] | null {
  const me = s.cast[ID] as Me | undefined, t = since(s) % EVERY
  if (!me || t > TAKES || (s.night ?? 0) > 0.5) return null
  const { x, z, yaw } = way(t, me), beat = 1 - 0.1 * rise(0.6, 1, Math.sin(t * 0.9)) * (1 + Math.sin(t * 7))
  return [x, z, Math.cos(yaw) * beat, -Math.sin(yaw) * beat]
}
export function eagle(site: Site): void {
  site.actor<Me>({
    id: ID, at: [130, 100, -290], wakes: 520, seen: 0, begin: () => ({ nth: 0, bend: [0, 0] }),
    step(me, s) {
      const all = since(s), nth = Math.floor(all / EVERY)
      if (all - nth * EVERY < OVER) {
        const [x, , z] = s.ride.at, straight = way(OVER, { nth, bend: [0, 0] }), sees = Math.hypot(x - ROCKS[0], z - ROCKS[1]) < SEES
        me.bend = [mix(me.bend[0], sees ? x - straight.x : 0, 0.05), mix(me.bend[1], sees ? z - straight.z : 0, 0.05)]
      }
      if (nth === me.nth) return
      me.nth = nth
      say(s, 'eagle', 1, [130, 180, -290], 0.6)
    },
    draw() {},
  })
}
