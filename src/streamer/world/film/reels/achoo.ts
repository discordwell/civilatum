import { atIn, turned } from '../../../deadwatch/ending/mesh'
import type { Rules } from '../../games/bigCheese/rules'
import { STORM } from '../../places/exit/sleeper'
import type { V3 } from '../../types'
import { at3 } from '../track'
import { ease, eye, goes, mix, upright } from './eyes'
import type { Directed } from './told'

// The storm has eaten the end of the road and sleeps. It is warm in there, somebody mows his lawn; and he squeaks.

/** The ticks at which he rolls off, stops in there, and squeaks; and at which it sneezes, and he comes down. */
const GO = 262, STOPS = 612, SQUEAKS = 652, ACHOO = 745, DOWN = 890
const f = turned(STORM.at, STORM.yaw), on = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
const [x, , z] = on(46, 0, 1.2)

export const achoo: Directed = {
  name: 'achoo',
  runs: {
    in: {
      at: [x, z, ((STORM.yaw + Math.PI) * 180) / Math.PI, 12], long: 1010, seed: 1, meets: [['swallowed', 566], ['squeak', SQUEAKS], ['sneeze', ACHOO], ['fall', DOWN]],
      set: (s) => void ((s.game as Rules).day!.now = 0.3), keys: () => (_s, i) => (i < GO ? {} : i < STOPS ? { drive: 1 } : { squeak: i === SQUEAKS }),
    },
  },
  takes: [
    // It breathes in, and he with it.
    { run: 'in', from: 376, to: 520, eye: (t, k, shape) => {
      const u = ease(t, 0, 144), [px, , pz] = at3(k.soft, t)
      return upright(shape) ? eye([mix(px, on(56, 0, 5)[0], 0.55 - 0.1 * u), 13.7, mix(pz, on(56, 0, 5)[2], 0.55 - 0.1 * u)], on(15, 8.6, 0), 1.16) : eye([mix(px, on(58, 0, 9)[0], 0.5 - 0.1 * u), 13.6, mix(pz, on(58, 0, 9)[2], 0.5 - 0.1 * u)], on(15, 7.4, 0.5), 0.92)
    } },
    // Over its lip, and behind him the evening.
    { run: 'in', from: 540, to: 598, eye: (_t, _k, shape) => (upright(shape) ? eye(on(1.5, 1.7, 2.6), on(16, 3.3, 0.4), 1.1) : eye(on(2.5, 1.5, 3.2), on(16, 2.7, 0.2), 0.95)) },
    { run: 'in', from: 598, to: SQUEAKS + 26 },
    { run: 'in', from: SQUEAKS + 26, to: ACHOO + 52, eye: (_t, _k, shape) => (upright(shape) ? eye(on(46, 7, 15), on(15, 8.6, 0.6), 1.2) : eye(on(46, 7, 15), on(15, 8.2, 0.4), 0.82)) },
    { run: 'in', from: ACHOO + 52, to: DOWN - 34, eye: (t, k, shape, w) => goes(w, k, t, { t, round: mix(30, 14, ease(t, 0, 60)), far: 8.6, up: 1.2, wide: upright(shape) ? 1 : 0.92, ahead: -1.2, over: 2.3 }) },
    // And it sleeps on.
    { run: 'in', from: DOWN - 34, to: DOWN + 84, eye: (_t, _k, shape) => (upright(shape) ? eye(on(72.5, 1.5, 42), on(62, 3.6, 31), 0.98) : eye(on(73, 1.4, 41), on(62, 3, 31), 0.86)) },
  ],
}
