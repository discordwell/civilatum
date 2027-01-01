import type { Eye, V3 } from '../../../types'
import { along } from '../hands'
import type { Directed } from '../told'
import { stays } from './hour'
import { add, clamp, ease, eye, him, mix, mix3, smooth, upright } from '../eyes'

/** So near it is at first. He sets out; the eye leaves him; it has gone as far as it goes; the bell at the end of the ridge rings. */
const NEAR = 7.8, GOES = 330, LEAVES = 440, FAR = 740, RINGS = 851
const RIDGE: readonly (readonly [number, number])[] = [[0, 11], [0, 20], [0, 30], [0, 40], [0, 50], [0, 60]]

/** Round him, in degrees from straight before him (he goes south) to his right, by how far the eye has gone; and how high over him. At first the sunrise is behind him, in the end all that lies round the hut. */
const ROUND = [[0, 97], [0.35, 72], [0.7, 45], [1, 34]] as const, HIGH = [[0, 2], [0.35, 13], [0.7, 19], [1, 11]] as const
const by = (line: readonly (readonly [number, number])[], u: number): number => { const i = Math.max(1, line.findIndex(([a]) => a >= u)), [[a, p], [b, q]] = [line[i - 1]!, line[i]!]; return mix(p, q, smooth((u - a) / (b - a))) }

/** A mouse on a beam; and then one sees what it is the beam of. */
export const ridge: Directed = {
  name: 'ridge',
  runs: {
    over: {
      at: [0, 11, -90, 89.63], play: 'alp', set: stays(0), long: 1100, seed: 1, meets: [['bell', RINGS]],
      // The last metres he goes at a walk, or he would be past it before he has heard it.
      keys: () => { const on = along(RIDGE, (i) => (i < 750 ? 5 : 3.8)); return (s, i) => (i < GOES || i >= RINGS ? {} : on(s, i)) },
    },
  },
  takes: [
    // One breath, always as much farther as it is far already.
    { run: 'over', from: GOES + 15, to: FAR + 50, eye(t, k, shape): Eye {
      const tall = upright(shape), now = GOES + 15 + t, u = clamp((now - LEAVES) / (FAR - LEAVES)), gone = u * u * (3 - 2 * u), o = him(k, t, 0.3)
      const far = NEAR * (128 / NEAR) ** gone, a = (by(ROUND, gone) * Math.PI) / 180, b = (by(HIGH, gone) * Math.PI) / 180, head: V3 = add(o, [0, -0.1, 0])
      const at: V3 = [head[0] - Math.sin(a) * Math.cos(b) * far, head[1] + Math.sin(b) * far, head[2] + Math.cos(a) * Math.cos(b) * far]
      return eye(at, mix3(head, [0, 67, 42], gone ** 3), mix(tall ? 0.84 : 0.8, tall ? 0.98 : 0.8, gone))
    } },
    // And from behind him, where he has come to: the bell, and after it nothing but clouds.
    { run: 'over', from: RINGS - 50, to: RINGS + 164, eye(t, _k, shape): Eye {
      const u = ease(t, 0, 225), tall = upright(shape)
      return eye([tall ? -2.6 : -3.6, mix(93.6, 93, u), mix(tall ? 36 : 39, tall ? 38.5 : 42, u)], [0, mix(92.2, 92.8, u), 58], tall ? 0.85 : 0.86)
    } },
  ],
}
