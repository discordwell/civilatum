import type { Eye } from '../../../types'
import { ease, eye, goes, mix, through, upright, type Key } from '../eyes'
import type { Directed } from '../told'
import { stays } from './hour'

/** He stands in the aisle. The door gives at 1197, the bell in it rings at 1214, and at 1306 he is out. */
const AISLE = 624, GIVES = 1197, RINGS = 1214, OUT = 1306
/** Out of the dark he comes along the blade of light; and from behind him one sees what it comes from. */
const DARK = 968, TURNS = 1112, LAST = OUT + 200

/** Behind him, and through the door with him. */
const BEHIND: readonly Key[] = [
  { t: TURNS, round: 186, far: 9.4, up: -0.7, wide: 0.86, ahead: 4, over: 1.9 }, { t: GIVES, round: 183, far: 8.4, up: -0.9, wide: 0.9, ahead: 4, over: 2.1 }, { t: OUT - 40, round: 181, far: 7.6, up: -0.7, wide: 0.98, ahead: 4, over: 1.8 },
  { t: OUT + 40, round: 176, far: 7.6, up: -0.4, wide: 1, ahead: 4, over: 1.7 }, { t: OUT + 120, round: 170, far: 8.6, up: 0.2, wide: 0.98, ahead: 4, over: 1.7 }, { t: LAST, round: 166, far: 9.6, up: 0.6, wide: 0.96, ahead: 4, over: 1.7 },
]
/** It is dark, and a door stands ajar. */
export const door: Directed = {
  name: 'door',
  runs: { first: { at: 'start', play: 'alp', set: stays(0), long: OUT + 300, seed: 1, meets: [['opens', GIVES], ['bell', RINGS], ['out', OUT]], keys: () => (_s, i) => (i < AISLE ? {} : { drive: 1 }) } },
  takes: [
    { run: 'first', from: DARK, to: TURNS, eye: (t, _k, shape): Eye => {
      const u = ease(t, 0, TURNS - DARK)
      return upright(shape) ? eye([15.2, mix(24.4, 24.1, u), mix(39.4, 38.8, u)], [mix(10.8, 12.4, u), 25, 20], 0.8) : eye([15.2, mix(24.4, 24.1, u), mix(39.4, 38.8, u)], [mix(11.4, 13, u), 24.9, 20], 0.72)
    } },
    { run: 'first', from: TURNS, to: LAST, eye: (t, k, shape, w): Eye => {
      const key = through(BEHIND, TURNS + t)
      return goes(w, k, t, upright(shape) ? { ...key, far: key.far * 1.1, wide: key.wide * 1.08 } : key)
    } },
  ],
}
