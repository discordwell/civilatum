import { add, mul, sub, unit, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Lens, State } from '../../types'
import { GIANT, NECK, crownOf, type Giant } from './giant'
import { rise } from '../../land/noise'
import { CLOUDS } from './clouds'
import { CHUTE, STAND } from './hotel'
import { DOCK, ON, ROCK, WAY } from './plan'

// Where the beach borrows the eye: when somebody knocks on the giant, while it carries him, up there, and on the way down.

const ALL = { at: [ROCK.x, 20, -300] as V3, half: [40, 60, 90] as V3 }
const giantOf = (s: State): Giant | undefined => s.cast[GIANT] as Giant | undefined
const heart = (s: State): V3 => (s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.2, 0]))

/** Both of them in one picture, `a` more to the left, with some air round them. */
function both(at: V3, a: V3, b: V3, least: number, most: number, right = 0): Eye {
  const [u, v] = [unit(sub(a, at)), unit(sub(b, at))]
  const mid = unit(add(u, v))
  const apart = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])))
  const flat = Math.hypot(mid[0], mid[2]) || 1
  const side: V3 = [-mid[2] / flat, 0, mid[0] / flat]
  return { at, aim: add(at, add(mid, side, right), 20), up: [0, 1, 0], wide: Math.max(least, Math.min(most, apart * 1.18 + 0.32)) }
}

const lens = (id: string, blend: number, eye: (g: Giant, s: State) => Eye | null): Lens =>
  ({ id: `coast.${id}`, ...ALL, blend, eye: (s) => { const g = giantOf(s); return g ? eye(g, s) : null } })

/** Swimming under the pier, or right beside it, where his own eye looked at nothing but planks: through its posts from outside, a hand over the water. */
const UNDER: Lens = {
  id: 'coast.under', at: [DOCK.x, -1, (DOCK.rails + DOCK.end) / 2], half: [DOCK.wide + 5, 4.2, (DOCK.rails - DOCK.end) / 2 + 1], blend: 0.8,
  eye(s) {
    const him = heart(s)
    const wide = (him[2] < DOCK.deck ? DOCK.wide : DOCK.half) + (s.fall ? 2.6 : 4)
    if (s.held || (s.ride.kind === 'wheel' && s.ride.wet < 0.3 && !s.fall?.wet) || Math.abs(him[0] - DOCK.x) > wide) return null
    // More of what lies before him than of what lies behind.
    const on = Math.sin(s.fall?.from.yaw ?? s.ride.yaw)
    return { at: [DOCK.x + 13.5, 1.9, him[2] + on * 2.5], aim: [him[0], him[1] - 0.2, him[2] - 0.6 - on * 3], up: [0, 1, 0], wide: 0.84 }
  },
}

/** Off the edge of a cloud: behind him there is nothing but cloud. So from beside it, from out in the air. */
const OFF: Lens = {
  id: 'coast.off', at: [46, 54, -256], half: [70, 34, 60], blend: 0.4,
  eye(s) {
    const p = s.fall ? s.fall.him.at : s.ride.at
    const v: V3 = s.fall ? s.fall.him.v : [Math.cos(s.ride.yaw) * s.ride.v, s.ride.vy, -Math.sin(s.ride.yaw) * s.ride.v]
    if (s.held || s.rail || (!s.fall && (!s.ride.air || v[1] > -2))) return null
    for (const c of CLOUDS) {
      const [x, z] = [p[0] - c.x, p[2] - c.z]
      const d = Math.hypot(x, z)
      if (p[1] > c.y + (s.fall ? 2 : -0.6) || p[1] < c.y - 27 || Math.hypot(x / (c.rx + 9), z / (c.rz + 9)) > 1 || (!s.fall && x * v[0] + z * v[2] < 0)) continue
      const [ox, oz] = [x / (d || 1), z / (d || 1)]
      const him = heart(s)
      return { at: [him[0] + ox * 9 - oz * 9, him[1] + 3.2, him[2] + oz * 9 + ox * 9], aim: [him[0] - ox * 1 + oz * 2, him[1] - 1.6, him[2] - oz * 1 - ox * 2], up: [0, 1, 0], wide: 0.98 }
    }
    return null
  },
}

/** The way the boards want to be looked at from, in radians: over him and the row to where the waves come in; and the most his own eye is turned for that. */
const SEAWARD = 2.12, TURNS = 1.1
/**
 * Along the boards he rolls west, and his own eye showed him the desert behind the dunes for eight seconds, while the great wave came in beside him, out of the picture. So there it goes round him to the land side.
 * It comes back by itself: at the water he turns north, and there is nothing left to turn.
 */
const BOARDS: Lens = {
  id: 'coast.boards', at: [-38, 5, -238], half: [38, 9, 30], blend: 1.2, clear: true,
  eye(s, _, own) {
    if (s.fall || s.held || s.rail || s.ride.kind !== 'wheel' || s.ride.v < 2) return null
    const { s: along, off } = WAY.near(s.ride.at[0], s.ride.at[2]), way = WAY.at(along).yaw
    if (along < ON.boards + 4 || along > ON.sand + 12 || Math.abs(off) > 7 || Math.cos(s.ride.yaw - way) < 0.4) return null
    const looks = Math.atan2(-(own.aim[2] - own.at[2]), own.aim[0] - own.at[0]), over = Math.atan2(Math.sin(looks - SEAWARD), Math.cos(looks - SEAWARD))
    const turn = Math.max(0, Math.min(TURNS, over)) * rise(ON.boards + 4, ON.boards + 16, along)
    const [c, n] = [Math.cos(turn), Math.sin(turn)], him = heart(s)
    // Round him, clockwise from above.
    const round = (p: V3): V3 => { const [x, z] = [p[0] - him[0], p[2] - him[2]]; return [him[0] + x * c - z * n, p[1], him[2] + x * n + z * c] }
    return { ...own, at: round(own.at), aim: round(own.aim) }
  },
}

export const VIEWS: readonly Lens[] = [
  UNDER,
  BOARDS,
  OFF,
  // Down the lifeguard's slide, from the side: behind him stands the lifeguard.
  { id: 'coast.slide', at: [STAND.x, 6, STAND.z - 10], half: [8, 12, 20], blend: 0.6, eye(s) {
    if (s.rail?.id !== CHUTE.id) return null
    const him = heart(s)
    return { at: [him[0] + 11, him[1] + 2.6, him[2] + 5], aim: [him[0], him[1] - 0.9, him[2] - 3.4], up: [0, 1, 0], wide: 0.92 }
  } },
  // Tock: from low behind him, up along all of it.
  lens('tock', 0.9, (g, s) => {
    // And until it has lain there long enough to lift its head and look.
    const lies = g.mode === 'floats' && g.tick - g.since < 330 && !s.rail
    if (g.mode !== 'hush' && g.mode !== 'bend' && g.mode !== 'topple' && !lies) return null
    const him = heart(s)
    if (him[2] > DOCK.foot + 8 || Math.abs(him[0] - DOCK.x) > 9) return null
    // In a hole of the pier he goes down for a moment; the eye does not.
    // Down to the foot of his wheel, or one saw only his helmet while he was in a hole.
    return both([him[0] + 3.4, Math.max(him[1], DOCK.y + 2.2) + 1.2, him[2] + 10.5], add(him, [0, -2, 0]), add(crownOf(g), [0, 1.2, 0]), 0.86, 1.24, 0.14)
  }),
  // In its beak, and tossed: one sees its face and him.
  lens('lift', 0.8, (g, s) => {
    if (g.mode !== 'scoop' && g.mode !== 'lift' && g.mode !== 'toss' && !(g.mode === 'top' && g.tick - g.since < 36)) return null
    const him = heart(s), head = crownOf(g)
    const mid = mul(add(him, head), 0.5)
    return { at: add(mid, [12.5, 2.2, 15.5]), aim: add(mid, [1.8, 0.2, 0]), up: [0, 1, 0], wide: 0.92 }
  }),
  // Up there: over its head and past him, the whole island.
  lens('top', 0.5, (g, s) => {
    if (g.mode !== 'top') return null
    const t = (g.tick - g.since) / 60 - 0.6
    const him = heart(s)
    // Round by the east, or it would go through them.
    const u = rise(0, 1.5, t)
    const a = 0.9 - 2.42 * u - Math.max(0, t - 1.5) * 0.02
    return { at: [him[0] + Math.cos(a) * 19, him[1] + 1.5 + 5 * u, him[2] + Math.sin(a) * 19], aim: [him[0] - 8 * u, him[1] - 1 - 2 * u, him[2] + 26 * u], up: [0, 1, 0], wide: 0.92 + 0.08 * u }
  }),
  // Down its neck and over its back: from beside it.
  lens('neck', 0.55, (_, s) => {
    if (s.rail?.id !== NECK.id) return null
    const him = heart(s)
    return { at: [him[0] + 15, him[1] + 3.2, him[2] - 5], aim: [him[0], him[1] - 1.2, him[2] - 4.5], up: [0, 1, 0], wide: 1.05 }
  }),
]
