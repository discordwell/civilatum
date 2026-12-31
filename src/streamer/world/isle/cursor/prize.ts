import { add, hex, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import type { RGB, Shot, Site, State, V3 } from '../../types'
import { find, shows, type FindHow, type Shine } from '../finds'
import { ease } from './arrow'
import { cursorOf, folderOf, secs } from './state'

// Whoever has got away from it into the folder gets what only it has: a white glove with one finger up. An arrow turns into that hand wherever there is something to click. So it is out of the
// folder, and there is its hand, as large as he is; and that flies over to him, onto the others.

/** Seconds after the folder has opened: there the hand is; and off it goes. */
const POPS = 0.5, GOES = 1.05
/** So many times as large as on his head. Its edge is black, as the arrow's is, and the light behind him is blue: one sees whose it was. */
const LARGE = 2.2, INK: RGB = hex(0x15131f), BLUE: Shine = [hex(0x1b5cff), hex(0x9db9ff)]
const LOOKS: FindHow = { large: LARGE, edge: INK, blaze: 1.7, shines: BLUE, anywhere: true }

/** It sits on the point of the arrow; null: there is none now. */
function tipOf(s: State): V3 | null {
  const me = cursorOf(s), f = folderOf(s)
  return me && f?.open ? add(me.at, [0, 1, 0], 0.15) : null
}
/** Out of it, with a hop, and it turns to whoever looks. */
function pops(sink: Sink, s: State, shot: Shot): void {
  const o = tipOf(s), t = o ? secs(s, folderOf(s)!.open) - POPS : -1
  if (!o || t <= 0) return
  const u = ease(t / 0.16), k = LARGE * (u + 0.35 * Math.sin(Math.min(1, t / 0.4) * Math.PI) * Math.exp(-t * 5)), to = unit([shot.at[0] - o[0], 0, shot.at[2] - o[2]])
  shows(sink, 'glove', turned(add(o, to, 0.7), Math.atan2(-to[2], to[0]) + 0.35, 0, 0.12 * Math.sin(t * 24) * Math.exp(-t * 4)), k, shot, LOOKS)
}
export function prize(site: Site): void {
  find(site, 'glove', 0, 171, {
    ...LOOKS, y: 9, draws: pops,
    given: (s: State): V3 | null => {
      if (!cursorOf(s)?.won || s.fall || s.held || s.ride.air) return null
      const f = folderOf(s)
      // Whoever was in the air just then gets it later, from above.
      return !f ? [s.ride.at[0], s.ride.at[1] + 8, s.ride.at[2]] : f.open && secs(s, f.open) >= GOES ? tipOf(s) : null
    },
  })
}
