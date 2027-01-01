import { stormOf } from '../../../alp/places/meadow/storm'
import type { Eye, Input, State } from '../../../types'
import { ease, eye, him, mix, upright } from '../eyes'
import type { Directed } from '../told'

/** The first clock bursts, and all the others after it; the largest has him by the helmet; and he is as high as it goes. */
const BURSTS = 172, LOFTED = 279, HIGH = 704
/** He holds on to Space as soon as they fly round him. */
const keys = (s: State): Input => { const since = stormOf(s)?.since ?? -1; return { drive: 1, jump: since > 0 && s.tick - since > 90 } }

/** Somebody has touched a dandelion clock. */
export const clocks: Directed = {
  name: 'clocks',
  runs: { storm: { at: 'meadow.clocks', play: 'alp', long: HIGH + 60, seed: 1, meets: [['clocks', BURSTS + 1], ['lofted', LOFTED]], keys: () => keys } },
  takes: [
    // Into the sun, with him.
    { run: 'storm', from: BURSTS - 26, to: LOFTED - 12 },
    // It takes him along, and the lens stays where it is.
    { run: 'storm', from: LOFTED - 12, to: LOFTED + 120, eye: (t, k, shape): Eye => {
      const at = him(k, t), u = ease(t, 18, 110)
      return eye([-62.4, 71.9, -155.4], [mix(-69, at[0], u), at[1] + (upright(shape) ? 1.4 : 0.9), mix(-161.9, at[2], u)], upright(shape) ? 0.86 : 0.74)
    } },
    // And there it is, all of it.
    { run: 'storm', from: LOFTED + 120, to: HIGH },
  ],
}
