import type { Rules } from '../../games/bigCheese/rules'
import { steer } from '../../isle/steer'
import { find, HOLLOWS, LIPS, on } from '../../places/runner/line'
import type { Input, State } from '../../types'
import { goes, through, upright, type Key } from './eyes'
import type { Directed } from './told'

/** Somebody who knows this road: he looks ahead on it, crouches into each hollow and lets go where it rises, and kicks the cheese round in the air. */
function knows(s: State): Input {
  const r = s.ride, here = find(r.at[0], r.at[2])
  if (!here || r.kind !== 'wheel') return { drive: 1 }
  const to = on(here.s + 6 + r.v * 0.35), lean = steer(s, [to.x, 0, to.z], 40).lean
  const low = HOLLOWS.some(([a, b]) => here.s > a - 5 && here.s < b && here.s < a + 1.3), twirls = r.air === 5 && LIPS.some((l) => here.s > l && here.s < l + 8)
  return { drive: 1, lean, jump: r.air ? twirls : low }
}

/** The ticks of the road at which the film leaves it and is on it again. The cheese goes thunk in both, he flies in both, and the camera is where it was: nobody sees a cut. */
const OUT = 376, IN = 906
/** From his face round behind him, over the first bank; and over the second one back to his face. */
const ROUND: readonly Key[] = [
  { t: 28, round: 18, far: 12, up: 0.4, wide: 0.92, over: 0.4 }, { t: 120, round: 24, far: 11, up: 0, wide: 0.95, over: 0.6 }, { t: 185, round: 40, far: 10.5, up: -0.4, wide: 0.95, over: 0.6 },
  { t: 260, round: 86, far: 10, up: 0.2, wide: 0.95 }, { t: 320, round: 122, far: 9.6, up: 0.8, wide: 0.98 }, { t: OUT, round: 148, far: 10.4, up: 1.4, wide: 0.98, ahead: 1, over: 0.6 },
  { t: OUT + 50, round: 152, far: 11, up: 1.8, wide: 0.98, ahead: 1.5, over: 0.6 }, { t: OUT + 100, round: 128, far: 10.4, up: 1, wide: 0.98, ahead: 0.6, over: 0.3 }, { t: OUT + 165, round: 74, far: 10, up: 0.3, wide: 0.96 },
  { t: OUT + 220, round: 34, far: 10, up: -0.2, wide: 0.95 }, { t: OUT + 262, round: 20, far: 10.6, up: 0, wide: 0.95, over: 0.4 },
]

/** Seven hats, bank to bank, and a flight over the sea. */
export const road: Directed = {
  name: 'road',
  runs: {
    down: {
      at: 'runner.top', hats: ['cowboy', 'party', 'duck', 'viking', 'teapot', 'propeller', 'top'], long: 1300, seed: 5, meets: [['pump', 122], ['thunk', OUT], ['thunk', IN], ['land', 993]],
      set(s) {
        Object.assign(s.ride, { v: 9 })
        s.saves = 99
        ;(s.game as Rules).day!.now = 0.45
      },
      keys: () => knows,
    },
  },
  takes: ([[28, OUT, 0], [IN, IN + 262, OUT - IN]] as const).map(([from, to, on]) => ({
    run: 'down', from, to,
    eye(t, k, shape, w) {
      const key = through(ROUND, from + t + on)
      return goes(w, k, t, upright(shape) ? { ...key, wide: key.wide * 1.08 } : key)
    },
  })),
}
