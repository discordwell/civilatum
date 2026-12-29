import { add, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import type { Site } from '../../types'
import { board, page, sheet, word } from './card'
import type { Flat } from './flat'
import { TOP } from './ground'
import { wallFlat } from './rooms'
import { clap } from './tidy'

// Four walls without a door, but one of them says that it is one. Inside there is nothing yet but a small sign. He is exactly as proud
// as after the greatest of victories.

const SIDE = 5, HIGH = 6, PROUD = 20
interface Todo { since: number; been: boolean }

export function todo(site: Site, x: number, z: number): void {
  const mid: V3 = [x, TOP, z]
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2
    const door = i === 0
    wallFlat(site, `plate.todo.${i}`, add(mid, [Math.cos(yaw) * SIDE, 0, -Math.sin(yaw) * SIDE]), yaw, 2 * SIDE, HIGH, door ? 'WALL (door)' : 'WALL',
      door ? { falls: -1, back: 26 } : { firm: true })
  }
  site.draw((s) => {
    const f = turned([x - 2.4, TOP, z + 1.6], 0.3)
    board(s, f, [[-0.09, 0], [0.09, 0], [0.09, 1.1], [-0.09, 1.1]], [], undefined, 0.12)
    const g = { ...f, o: add(f.o, [0, 0.95, 0]) }
    board(s, g, sheet(2.5, 1.15, 4, 0.05), [], undefined, 0.1)
    word(s, page(g, [0.055, 0.58, 0]), 'fun goes here', 0.34, undefined, 2.2)
  }, { seen: 120 })
  site.actor<Todo>({
    id: 'plate.todo', at: mid, wakes: 60,
    begin: () => ({ since: 0, been: false }),
    step(me, s) {
      const { at } = s.ride
      const inside = Math.abs(at[0] - x) < SIDE - 0.6 && Math.abs(at[2] - z) < SIDE - 0.6 && at[1] < TOP + 3 && (s.cast['plate.todo.0'] as Flat | undefined)?.is === 2
      if (inside && !me.been) {
        Object.assign(me, { been: true, since: s.tick })
        say(s, 'tadaa', 5, at, 1)
        clap(s)
      }
      if (Math.hypot(at[0] - x, at[2] - z) > 40) me.been = false
      if (!me.since) return
      // With his paws up, for as long as it lasts.
      const t = (s.tick - me.since) / 60
      if (t > PROUD) {
        me.since = 0
        if (s.act?.kind === 'cheer') s.act = null
      } else if (!s.fall && !s.act) s.act = { kind: 'cheer', tick: s.tick }
    },
    draw() {},
  })
}
