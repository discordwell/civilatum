import { atIn, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { hash, rise } from '../../land/noise'
import { sea } from '../../ride/sea'
import type { Body, Rail, State } from '../../types'
import type { Bird } from './flock'
import { ROCK, beachAt } from './plan'

// The fourth time the giant has fallen over. It lies on its back in the sea, its feet on the rock, and is as good as a pier: up over
// its toes, along the leg, over the belly, down the neck and past its eye. And everything pink that stood about floats in the bay.

/** How far over it is when it lies there, in radians, and where its foot is. */
export const LIES = 1.62
export const FOOT: V3 = [ROCK.x, ROCK.y - 0.1, ROCK.z + 1]
const F: Frame = turned(FOOT, -Math.PI / 2, 0, LIES)

/** In its own metres: ahead, which is up now; up, which is north now; and to its right, the west. */
const OVER: readonly V3[] = [[0.9, -7.2, 0], [1.7, -4, 0], [3.5, -0.8, 0], [3.7, 0.5, 0], [1.6, 3.2, 0], [1.05, 5, 0], [1.7, 7, 0], [4, 9, 0], [5.9, 11, 0], [6.6, 13, 0], [7.3, 15.6, 0], [7.2, 18, -0.3], [6.2, 20, -1.4],
  [5.2, 21.8, -3], [4.6, 23.8, -4.4], [4.4, 26, -5.4], [4.9, 28.4, -6]]
export const ALONG: Rail = { id: 'coast.lying', kind: 'slide', floor: 'rubber', points: OVER.map((p) => atIn(F, p)), reach: 0.01, speed: 90, push: 7.5 }
/** Where one has to be to get on. */
export const GETS_ON = { z: ALONG.points[0]![2], reach: 1.6 }

/** Its belly, its neck and its head, as somebody bumps into them who swims past. */
export const bodiesOf = (f: Frame): Body[] => [
  { shape: 'box', f: { ...f, o: atIn(f, [0, 12, 0]) }, half: [4.4, 4, 3.6], floor: 'rubber' },
  { shape: 'box', f: { ...f, o: atIn(f, [5, 19, 0]) }, half: [1.4, 4.5, 1.2], floor: 'rubber' },
  { shape: 'box', f: { ...f, o: atIn(f, [8.5, 26.3, 0]) }, half: [3, 2.9, 2.7], floor: 'rubber' },
]

const MANY = 26
/** What floats in the bay, legs up or on its side, `t` seconds after the wave and `u` 1 to 0 as it is gone again. */
export function floats(s: State, t: number, u: number, out: Bird[]): void {
  for (let k = 0; k < MANY; k++) {
    const x = -26 + hash(k, 1, 77) * 78, z = -283 - hash(k, 2, 77) * 56
    if (Math.abs(x - ROCK.x) < 7 || beachAt(x, z) > -1) continue
    const up = Math.min(rise(k * 0.05, k * 0.05 + 0.7, t), u)
    if (up <= 0) continue
    const drift = [Math.sin(s.tick * 0.004 + k) * 1.4, Math.cos(s.tick * 0.005 + k * 2) * 1.4] as const
    const w = sea(s.tick / 60, x + drift[0], z + drift[1], 4)
    const flip = k % 3 === 0
    out.push({
      at: [x + drift[0], w.y - (1 - up) * 3 + (flip ? 1.05 : -0.75), z + drift[1]], yaw: hash(k, 3, 77) * 6.3 + s.tick * 0.002, size: 0.8 + hash(k, 4, 77) * 0.5, seed: k,
      roll: (flip ? Math.PI : 0) + w.dx * 3 + Math.sin(s.tick * 0.03 + k) * 0.12, tip: w.dz * 3,
    })
  }
}
