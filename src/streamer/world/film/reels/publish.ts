import { finaleHands, finaleOf } from '../../isle/finale'
import { pressing } from '../../isle/finale/eye'
import { TOP } from '../../places/heap/gate'
import { fit } from '../../ride/lent'
import { wrap } from '../../ride/tuning'
import type { Input, State } from '../../types'
import { at3 } from '../track'
import { ease, eye, mix, off, upright, wayOf } from './eyes'
import type { Directed } from './told'

/** The pointer is his from here on; it lies over the button; and he clicks. */
const HIS = 3501, OVER = 3782, CLICKS = 3985, ON = 4058, THROWS = 4483
/** So high are his six hats, in metres. */
const TALL = 3
/** Out over the island in a bend, and back to the button; there he waits a moment. */
function flies(s: State): Input {
  const me = finaleOf(s)!, t = s.tick - me.tick
  if (s.tick >= CLICKS) return { jump: s.tick < CLICKS + 6 }
  if (t < 150) return { drive: 1, lean: t < 24 ? 0 : t < 92 ? 0.8 : 0 }
  if (me.docked) return {}
  const err = wrap(Math.atan2(me.fly.at[2] - TOP[2], TOP[0] - me.fly.at[0]) - me.fly.yaw)
  return { drive: 1, lean: Math.max(-1, Math.min(1, -err * 1.4)) }
}

/** The mouse moves the pointer, and does what the whole mountain was for. */
export const publish: Directed = {
  name: 'publish',
  runs: {
    top: {
      at: 'heap.top', hats: ['party', 'duck', 'box', 'cowboy', 'pancakes', 'crown'], kept: { beta: false, seen: ['plate'], brought: [], top: true }, long: 4700,
      meets: [['canceled', 3305], ['jump', CLICKS + 25], ['boing', 4291]],
      keys: () => (s) => (finaleOf(s)?.phase === 'flies' ? flies(s) : finaleHands(s, 'good')),
    },
  },
  takes: [
    // He, and the wind; and then one sees what he is standing on.
    { run: 'top', from: HIS + 30, to: HIS + 158, eye: (t, k, shape) => {
      const h = at3(k.foot, t), u = ease(t, 26, 108), ahead = wayOf(k, t)
      return eye(off(h, ahead, mix(6, 25, u), mix(1.9, 8, u), mix(2.9, 9.5, u)), off(h, ahead, mix(0, 1, u), 0, mix(3.3, 2.4, u)), upright(shape) ? 0.95 : 0.84, { both: true })
    } },
    // It comes down over the button. He looks at that, and at us.
    { run: 'top', from: OVER + 50, to: ON, eye: (_t, _k, shape) => {
      const { at, aim, wide } = pressing([0, 0, 0], 1, shape, TALL)
      return eye(at, aim, fit(wide, shape), { both: true })
    } },
    // His hats press it down with him on it, through all of the mountain. And up.
    { run: 'top', from: ON, to: THROWS + 84 },
  ],
}
