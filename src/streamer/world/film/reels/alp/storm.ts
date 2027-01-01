import { stormOf } from '../../../alp/places/meadow/storm'
import type { Eye, Input, State } from '../../../types'
import { ease, eye, him, mix, mix3, upright } from '../eyes'
import type { Directed } from '../told'
import { stays } from './hour'

/** The first clock bursts, and all the others after it; the largest has him by the helmet; he is over the grass; and he is as high as it goes. */
const BURSTS = 172, LOFTED = 279, UP = LOFTED + 72, HIGH = 704
/** He holds on to Space as soon as they fly round him. */
const keys = (s: State): Input => { const since = stormOf(s)?.since ?? -1; return { drive: 1, jump: since > 0 && s.tick - since > 90 } }

/** Somebody has touched a dandelion clock. */
export const storm: Directed = {
  name: 'storm',
  runs: { glade: { at: 'meadow.clocks', play: 'alp', set: stays(0), long: HIGH + 60, seed: 1, meets: [['clocks', BURSTS + 1], ['lofted', LOFTED]], keys: () => keys } },
  takes: [
    // Into the sun, with him, as whoever plays sees it: from there no grass stands before him, and the stalk with the beetle on it is past.
    { run: 'glade', from: BURSTS + 24, to: LOFTED },
    // It takes him along, and the lens stays where it is: between two stalks, so that no clock is before his face.
    { run: 'glade', from: LOFTED, to: UP, eye: (t, k, shape): Eye => {
      const at = him(k, t), u = ease(t, 6, 78)
      return eye([-60.1, 71.2, -158.8], [mix(-69, at[0], u), at[1] + (upright(shape) ? 1.4 : 0.9), mix(-161.9, at[2], u)], upright(shape) ? 0.86 : 0.74)
    } },
    // And there it is, all of it: from where whoever plays sees it, and at first from farther off, or one would not see what he hangs from.
    { run: 'glade', from: UP, to: HIGH, eye: (t, k, shape): Eye => {
      const own = k.own[Math.min(k.own.length - 1, Math.floor(t))]!, far = mix(1.42, 1, ease(t, 0, 90)) * (upright(shape) ? 1.3 : 1)
      return eye(mix3(him(k, t), own.at, far), own.aim, own.wide)
    } },
  ],
}
