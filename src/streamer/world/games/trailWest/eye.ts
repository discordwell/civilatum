import { clamp, mix, wrap } from '../../../roll/math'
import { DT } from '../../ride/tuning'
import type { Car, Eye, State, V3, World } from '../../types'
import { BRIDGE, drift, GATE, land, SHEDS, WATER } from './course'
import type { Run } from './run'
import { TALL } from './tower'

// The eye of Trail West: behind the wagon, high, and round to its left, so that he and his hat stand beside the canvas and
// not behind it. On the river it goes back and up for every ox, and looks at the middle of the tower. It never tilts.

/** How it looks at him: round to his left, metres back, the height of the eye and of what it looks at, and how far ahead that is. */
interface View { round: number; far: number; up: number; aim: number; ahead: number }
const TRAIL: View = { round: 0.66, far: 16.5, up: 7.6, aim: 3.3, ahead: 3 }
/** Before he has said W, one sees the name of the game; through a shed it follows him straight and low. */
const FIRST: View = { round: 0.6, far: 21, up: 13.5, aim: 7, ahead: 9 }
const SHED: View = { round: 0.14, far: 15.5, up: 5.8, aim: 3.8, ahead: 4 }
/** At the bank, where Greg thinks about it and then flies over everybody's heads. */
const BANK: View = { round: 0.95, far: 16.4, up: 6.4, aim: 5.4, ahead: 2.5 }
/** And where a herd waits beside him: over their backs, so far that a whole tower grows into the picture. */
const herd = (n: number): View => ({ round: 1.02, far: 23.5 + 0.55 * n, up: 10.5, aim: 3.6 + 0.66 * TALL * (n - 1), ahead: 1.5 })
const river = (n: number, close: number): View =>
  ({ round: 0.72, far: (13.6 + 1.45 * n) * (1 - 0.16 * close), up: 6.4 + 0.75 * n, aim: 2.4 + 0.5 * TALL * n, ahead: 0 })
/** On the grey plate it goes far back and round to his side, until it is the picture on the box of the game: he is very small there, and there is nothing. */
const nothing = (rows: number): View => ({ round: 1.5, far: 20 + 2.4 * rows, up: 7.2, aim: 6.4 + 0.3 * rows, ahead: 3.4 + 1.9 * rows })

/** Before the gate it looks at what is written on it, over everybody's heads. */
const GATEWAY: View = { round: 0.2, far: 17, up: 10, aim: 6, ahead: 8 }
/** riverFloor: down there behind him, just under the surface, in the middle of the river where nothing stands. Greg goes by overhead. */
const FLOOR: View = { round: 0, far: 15.5, up: 6, aim: 5, ahead: 4 }

interface Cam extends View { tick: number; yaw: number; at: [number, number, number]; high: number }
const cams = new WeakMap<object, Cam>()
/** Whether it is under water. */
export const under = (s: State): boolean => (cams.get(s)?.high ?? WATER) < WATER

function wanted(r: Run, c: Car, { tick, bugs }: State): View {
  const wades = bugs.includes('riverFloor')
  if (r.now === 'west') return nothing(Math.ceil((r.team.length - 1) / 2) + 1)
  // Whoever is on his way up has to fit in too.
  if (r.now === 'looks' || r.now === 'sits') return r.round.herd ? herd(Math.max(1, r.tower.length + r.oxen.filter((o) => o.where === 'leaps').length)) : BANK
  if (r.now === 'floats' && wades) return FLOOR
  const { bridge, float: { d, round } } = r
  if (bridge && r.now === 'floats' && d > BRIDGE.d - 8 && d < BRIDGE.d + 26) {
    // Those who took it are looked at until he is past them. And it goes under a high one, and over a low one.
    const v = bridge.done && tick < bridge.done + 105 ? river(bridge.n, 0) : river(r.tower.length, 0)
    return { ...v, up: bridge.high > 8.5 ? Math.min(v.up, bridge.high - 3) : Math.max(v.up, bridge.high + 2.4) }
  }
  if (r.now !== 'road' && r.now !== 'beach') return river(r.tower.length, round && round.t < 34 ? 1 : 0)
  const [x] = c.at
  if (x < SHEDS.x + 34 && x > SHEDS.x - 19) return SHED
  if (x < GATE.x + 52 && x > GATE.x + 2) return GATEWAY
  return r.off ? TRAIL : FIRST
}

/** `shape`: how much wider than high the picture is. In a high one it opens up, or the name of the game would not fit in. */
export function eyeOf(r: Run, s: State, w: World, shape = 1.78): Eye {
  const c = s.ride as Car
  const wet = r.now === 'floats' && c.at[1] < WATER && !s.bugs.includes('riverFloor')
  const want = wanted(r, c, s)
  // Going round, the middle of the wagon is what stays.
  const [cs, sn] = [Math.cos(c.yaw), Math.sin(c.yaw)]
  const over = r.now === 'floats' ? Math.sin(c.roll) * 1.95 : 0
  const goal: [number, number, number] = [c.at[0] + sn * over, wet ? WATER : c.at[1], c.at[2] + cs * over]
  let m = cams.get(s)
  const gone = m ? s.tick - m.tick : -1
  if (!m || gone < 0 || gone > 240) cams.set(s, (m = { ...want, tick: s.tick, yaw: c.yaw, at: goal, high: 9 }))
  else {
    const near = (k: number) => 1 - Math.exp(-gone * DT * k)
    m.yaw += wrap(c.yaw - m.yaw) * near(1.8)
    m.at = [mix(m.at[0], goal[0], near(9)), mix(m.at[1], goal[1], near(5)), mix(m.at[2], goal[2], near(9))]
    const soon = want === SHED || want === GATEWAY || r.now === 'sits' ? 2.4 : r.now === 'west' ? 0.9 : want.far < m.far && r.float.round ? 7 : 1.5
    for (const k of ['round', 'far', 'up', 'aim', 'ahead'] as const) m[k] = mix(m[k], want[k], near(soon))
    m.tick = s.tick
  }
  const a = m.yaw - m.round
  const back: V3 = [-Math.cos(a), 0, Math.sin(a)]
  const go: V3 = [Math.cos(m.yaw) * m.ahead, 0, -Math.sin(m.yaw) * m.ahead]
  const down = want === FLOOR ? drift.at(r.float.d - m.far) : null
  const o: V3 = [
    down ? down.x + r.float.off[0] : m.at[0] + back[0] * m.far,
    m.at[1] + m.up,
    down ? down.z + r.float.off[1] : m.at[2] + back[2] * m.far,
  ]
  const g = down ? land(down.x, down.z) : w.solid.under(o[0], o[1] + 1, o[2])?.y ?? -99
  // He stands in the left half: the streamer's face lies over the lower right.
  const off = m.far * 0.17 * clamp((shape - 0.6) / 0.9) * clamp((m.round + 0.4) / 0.9) * clamp((1.9 - m.round) / 0.6)
  m.high = Math.max(o[1], g + 2)
  // Still on the bank, it looks at the water, where bubbles come up.
  const dry = down ? clamp((m.high - WATER) / 1.5) : 0
  const aim: V3 = [
    m.at[0] + go[0] * (1 - dry) + back[2] * off,
    mix(m.at[1] + m.aim, Math.max(m.at[1], WATER) + 1.5, dry),
    m.at[2] + go[2] * (1 - dry) - back[0] * off,
  ]
  return {
    at: [o[0], m.high, o[2]], aim,
    up: [0, 1, 0], wide: 2 * Math.atan(Math.tan(0.43) * clamp(1.5 / shape, 1, 1.6)),
  }
}
