import { stormOf } from '../../../alp/places/meadow/storm'
import type { Eye, Input, State } from '../../../types'
import { ease, eye, goes, him, mix, mix3, through, upright } from '../eyes'
import type { Directed } from '../told'

/** The first clock bursts, and all the others after it; the largest has him by the helmet; he is over the grass; and he is as high as it goes. */
const BURSTS = 172, LOFTED = 279, UP = LOFTED + 84, HIGH = 704
/** He holds on to Space as soon as they fly round him. */
const keys = (s: State): Input => { const since = stormOf(s)?.since ?? -1; return { drive: 1, jump: since > 0 && s.tick - since > 90 } }

/** Somebody has touched a dandelion clock. */
export const clocks: Directed = {
  name: 'clocks',
  runs: { storm: { at: 'meadow.clocks', play: 'alp', long: HIGH + 60, seed: 1, meets: [['clocks', BURSTS + 1], ['lofted', LOFTED]], keys: () => keys } },
  takes: [
    // Into the sun, with him.
    { run: 'storm', from: BURSTS - 6, to: LOFTED - 12, eye: (t, k, shape, w): Eye => {
      const key = through([{ t: 0, round: 204, far: 7.4, up: -0.5, wide: 0.84, ahead: 3, over: 1.4 }, { t: 100, round: 192, far: 8, up: -0.3, wide: 0.94, ahead: 3, over: 1.9 }], t)
      return goes(w, k, t, upright(shape) ? { ...key, ahead: 2, wide: key.wide * 1.06 } : key)
    } },
    // It takes him along, and the lens stays where it is.
    { run: 'storm', from: LOFTED - 12, to: UP, eye: (t, k, shape): Eye => {
      const at = him(k, t), u = ease(t, 18, 90)
      return eye([-61.4, 71.9, -154.6], [mix(-69, at[0], u), at[1] + (upright(shape) ? 1.4 : 0.9), mix(-161.9, at[2], u)], upright(shape) ? 0.86 : 0.74)
    } },
    // And there it is, all of it: from where whoever plays sees it, and at first from farther off, or one would not see what he hangs from.
    { run: 'storm', from: UP, to: HIGH, eye: (t, k, shape): Eye => {
      const own = k.own[Math.min(k.own.length - 1, Math.floor(t))]!, far = mix(1.42, 1, ease(t, 0, 90)) * (upright(shape) ? 1.3 : 1)
      return eye(mix3(him(k, t), own.at, far), own.aim, own.wide)
    } },
  ],
}
