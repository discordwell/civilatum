import { atIn, turned } from '../../../../deadwatch/ending/mesh'
import { GREG } from '../../../alp/places/meadow/plan'
import type { Eye, V3 } from '../../../types'
import { ease, eye, mix, mix3, upright } from '../eyes'
import type { Directed } from '../told'
import { stays } from './hour'

/** The ticks at which his bell rings; at which he has come round; and at which he shuts his eye, slowly, and opens it again (alp/folk/greg.ts). */
const RINGS = 485, ROUND = RINGS + 255, BLINKS = ROUND + 170
const FROM = RINGS - 96, CUT = RINGS + 58, LAST = BLINKS + 50
/** Ahead of him, over the ground, and to his right, from the middle of his belly. */
const on = (ahead: number, up: number, right: number): V3 => atIn(turned(GREG.at, GREG.yaw), [ahead, up, right])

/** It was no hill. */
export const greg: Directed = {
  name: 'greg',
  runs: { back: { at: 'meadow.greg', play: 'alp', set: stays(0), long: LAST + 60, seed: 1, meets: [['bell', RINGS]], keys: () => () => ({ drive: 1 }) } },
  takes: [
    // So small is the one, and so large the other.
    { run: 'back', from: FROM, to: CUT, eye: (t, _k, shape): Eye => {
      const u = ease(t, 0, CUT - FROM)
      return upright(shape) ? eye(on(mix(38.6, 37.2, u), 15, -23), on(4, 14.4, -1), 0.72) : eye(on(mix(30.6, 29, u), 15.5, mix(-26.6, -25.4, u)), on(4.4, 14.6, -1), 0.64)
    } },
    // Behind him, for from there one sees what he sees; and slowly nearer.
    { run: 'back', from: CUT, to: LAST, eye: (t, _k, shape): Eye => {
      const u = ease(t, 30, LAST - CUT), a = mix3(on(-6.5, 21.6, -4.6), on(-1.7, 21, -3.5), u)
      return upright(shape) ? eye(a, mix3(on(5, 20.2, 1.6), on(5, 20.2, 2.4), u), 1.04) : eye(a, mix3(on(5, 20.2, 2.2), on(5.2, 20.1, 2.7), u), 0.84)
    } },
  ],
}
