import { add } from '../../../deadwatch/ending/mesh'
import { clamp, mix, rise } from '../../land/noise'
import { towerHigh } from '../../ride/hats'
import type { Eye, Lens, State, V3 } from '../../types'
import { GAP, highAt, KICKER, trackAt, trackNear, TUNNEL, UNDER } from './line'
import { GRID } from './marks'
import { HIS } from './race'
import { racersOf } from './racers'
import { onTray } from './tray'

// The eyes this place lends. The common one stands to the side of him, and the giant cone gets narrower until there is no side left:
// so in there it goes after him along the middle, and comes out of the tip as he does.

/** He looks this way along the road, more or less. */
const along = (s: State, yaw: number): boolean => Math.cos((s.fall ? s.fall.from.yaw : s.ride.yaw) - yaw) > 0.5

const [IN, OUT] = [TUNNEL.mouth + 7, GAP.to + 3]
const middle = trackAt((IN + OUT) / 2).at
export const throughCone: Lens = {
  id: 'rally.cone', at: [middle[0], middle[1] + 2, middle[2]], half: [9, 9, (OUT - IN) / 2 + 2], blend: 0.9,
  eye(s): Eye | null {
    if (s.ride.kind !== 'wheel') return null
    const p = s.fall ? s.fall.him.at : s.ride.at
    const { s: here, side } = trackNear(p[0], p[2], p[1])
    // On the road below, or beside it all, he has the common one.
    if (here < IN || here > OUT || p[1] < highAt(here) - 1 || Math.abs(side) > 6 || !along(s, trackAt(here).yaw)) return null
    const tall = towerHigh(s)
    // It falls back when he flies.
    const back = 10.5 + rise(KICKER.from, GAP.from + 4, here) * 3.6 - rise(GAP.from + 7, OUT, here) * 4.2 + Math.min(4, tall * 0.8)
    const from = here - back
    // To his right as far as the rubber lets it, and then over the lip of the kicker, and further out.
    const thin = rise(TUNNEL.mouth - 6, TUNNEL.tip, from), free = rise(TUNNEL.tip, GAP.from + 6, from)
    const most = mix(4.8, 2.3, thin)
    const [x, , z] = trackAt(from, clamp(side * 0.5 + most, -most, most) + free * 3.5).at
    const over = rise(TUNNEL.tip - 1, GAP.from, from) * 3
    const look = trackAt(here + 5, side * 0.8 + 2.4 + rise(KICKER.from, OUT, here) * 1.2).at
    return {
      at: [x, highAt(from) + mix(4.6, 3.1, thin) + over, z],
      aim: [look[0], p[1] + 1.5 + tall * 0.4, look[2]],
      up: [0, 1, 0], wide: 0.9 + rise(KICKER.from, OUT, here) * 0.1, on: [p[0], p[1] + 1.9, p[2]],
    }
  },
}

/** On his square, while they come round and the cones fall: up to the beam, where somebody is about to push them. */
export const onTheGrid: Lens = {
  id: 'rally.grid', at: add(trackAt(...GRID[HIS]).at, [0, 2, 0]), half: [7, 5, 7], blend: 1.3,
  eye(s, _shape, own): Eye | null {
    const is = racersOf(s)?.race.is
    if ((is !== 'gather' && is !== 'count') || s.fall || s.ride.kind !== 'wheel') return null
    return { ...own, at: [own.at[0], own.at[1] - 1.1, own.at[2]], aim: [own.aim[0], own.aim[1] + 2.3, own.aim[2]], wide: Math.max(own.wide, 0.98) }
  },
}

/** Drawn along on the letter tray he is through under the bridge in two seconds: so the eye goes through under it too, low behind him. */
const [low, high] = [UNDER.from + 1, UNDER.to + 4]
const under = trackAt((low + high) / 2).at
export const underBridge: Lens = {
  id: 'rally.under', at: [under[0], under[1] + 2, under[2]], half: [36, 5, 30], blend: 0.8,
  eye(s): Eye | null {
    if (!onTray(s) || s.fall) return null
    const p = s.ride.at
    const { s: here, side } = trackNear(p[0], p[2], p[1])
    if (here < low || here > high) return null
    const tall = towerHigh(s)
    const from = trackAt(here - 10.5 - Math.min(3, tall), side + 2.4).at, to = trackAt(here + 5, side + 2.6).at
    return { at: [from[0], p[1] + 2.5, from[2]], aim: [to[0], p[1] + 2.3 + tall * 0.4, to[2]], up: [0, 1, 0], wide: 0.95, on: [p[0], p[1] + 1.9, p[2]] }
  },
}

/** Where one sees the jump from the side: on the road below, which comes out from under it. */
export const VIEW: readonly [x: number, z: number, yaw: number] = [211.6, 128.6, 0.56]
/** Whoever stands there and does nothing gets a lower eye that looks up, so that who flies stays in the picture all the way. */
export const underJump: Lens = {
  id: 'rally.view', at: [VIEW[0], highAt(trackNear(VIEW[0], VIEW[1]).s) + 2, VIEW[1]], half: [8, 4, 8], idle: 2, blend: 1.5,
  eye(s): Eye | null {
    // Not for somebody who rolls past, or is driven past on the letter tray.
    if (s.ride.kind !== 'wheel' || s.fall || Math.abs(s.ride.v) > 0.5 || onTray(s)) return null
    const [x, y, z] = s.ride.at
    const [c, n] = [Math.cos(VIEW[2]), Math.sin(VIEW[2])]
    const to = (ahead: number, right: number, up: number): V3 => [x + c * ahead + n * right, y + up, z - n * ahead + c * right]
    return { at: to(-11.5, 2.5, 3.5), aim: to(30, 11, 6.2), up: [0, 1, 0], wide: 0.9, on: to(0, 0, 1.9) }
  },
}
