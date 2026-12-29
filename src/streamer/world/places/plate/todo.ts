import { add, atIn, clamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { stroke } from '../../games/carGame/paper'
import { say } from '../../ride/moments'
import type { Site } from '../../types'
import { board, marker, page, sheet, word } from './card'
import type { Flat } from './flat'
import { TOP } from './ground'
import { wallFlat } from './rooms'
import { clap } from './tidy'

// Four walls without a door, but one of them says that it is one. Inside there is nothing yet but a small sign with a thing to do on it.
// Then he is there, and it is done: it gets its tick. He is exactly as proud as after the greatest of victories.

const SIDE = 5, HIGH = 6, PROUD = 20
interface Todo { since: number; came: number; been: boolean }

export function todo(site: Site, x: number, z: number): void {
  const mid: V3 = [x, TOP, z]
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2
    const door = i === 0
    wallFlat(site, `plate.todo.${i}`, add(mid, [Math.cos(yaw) * SIDE, 0, -Math.sin(yaw) * SIDE]), yaw, 2 * SIDE, HIGH, door ? 'WALL (door)' : 'WALL',
      door ? { falls: -1, back: 26 } : { firm: true })
  }
  // Whoever comes in through the door has it before him on his right, where nothing covers it.
  const post = turned([x - 4, TOP, z - 1.85], 0.25)
  const front = page(post, [0.055, 2.1, 0])
  const box = { ...front, o: atIn(front, [-0.85, 0.48, 0]) }
  site.draw((s) => {
    board(s, post, [[-0.11, 0], [0.11, 0], [0.11, 1.2], [-0.11, 1.2]], [], undefined, 0.12)
    board(s, { ...post, o: add(post.o, [0, 1.05, 0]) }, sheet(2.9, 2.1, 4, 0.06), [], undefined, 0.1)
    word(s, { ...front, o: atIn(front, [0.4, 0.48, 0]) }, 'fun', 0.72, undefined, 1.5)
    word(s, { ...front, o: atIn(front, [0, -0.45, 0]) }, 'goes here', 0.6, undefined, 2.65)
    stroke(s, box, [[-0.3, -0.3], [0.32, -0.28], [0.29, 0.31], [-0.3, 0.29], [-0.31, -0.34]], 0.045, marker)
  }, { seen: 120 })
  site.actor<Todo>({
    id: 'plate.todo', at: mid, wakes: 60,
    begin: () => ({ since: 0, came: 0, been: false }),
    step(me, s) {
      const { at } = s.ride
      const inside = Math.abs(at[0] - x) < SIDE - 0.6 && Math.abs(at[2] - z) < SIDE - 0.6 && at[1] < TOP + 3 && (s.cast['plate.todo.0'] as Flat | undefined)?.is === 2
      if (inside && !me.been) {
        Object.assign(me, { been: true, since: s.tick, came: s.tick })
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
    draw(me, sink, s) {
      if (!me.been) return
      // One line after the other, a moment after he has come.
      const t = (s.tick - me.came) / 60 - 0.35
      const [a, b] = [clamp(t / 0.12), clamp((t - 0.12) / 0.2)]
      if (a) stroke(sink, box, [[-0.24, 0.1], [-0.24 + 0.24 * a, 0.1 - 0.3 * a]], 0.075, marker, 0.02)
      if (b) stroke(sink, box, [[0, -0.2], [0.5 * b, -0.2 + 0.8 * b]], 0.075, marker, 0.02)
    },
  })
}
