import { add, atIn, box, dice, dot, hex, turned, type V3 } from '../../deadwatch/ending/mesh'
import { courseOf, floor, gapAt } from '../course'
import { ease } from '../math'
import { stand } from '../model'
import { paddle } from '../props/ramps'
import { write } from '../strokes'
import { STUFF } from '../types'
import { at, pennant } from '../toys'
import { lip, lying, slab, streak, type Part } from './draw'
import { model, toy } from './fit'
import { duck, sees } from './folk'

const signs: Float32Array[][] = [[], []]
/** Seconds he has for them (pose.ts `sentenced`). */
const LOOKS = 1.7
export const ramps: Part = {
  id: 'ramps',
  way(m, c, a, b, i) {
    slab(m, c, a, b, -1.9, 1.9, 0, 0.39, i % 2 ? 0x2674d2 : 0x2a7cda, 0x194590, STUFF.wood)
    for (const k of [-1, 1]) {
      const z = k * 1.756
      slab(m, c, a, b, z - 0.15, z + 0.15, 0.024, 0.32, 0xf4344a, 0xd81b3e, STUFF.wood)
      if (dice(i + k) > 0.45) streak(m, c, a, k * (0.21 + dice(i) * 1.19), (b - a) * 0.87, 0.024, 0x6fb0e8)
    }
    if (gapAt(c, b + 0.005) || floor(c, b) - floor(c, b + 0.02) > 0.5) {
      lip(m, c, b, 1.91)
      for (const x of [b - 2.52, b - 1.71, b - 0.9]) for (const k of [-1, 1]) {
        const f = lying(c, x, 0.04)
        const p = (x: number, z: number) => atIn(f, [x, 0, z * k])
        m.quad(p(-0.4, 1.09), p(0, 0), p(0.29, 0), p(-0.11, 1.09), f.y, hex(0xfff7db), 3)
      }
    }
  },
  // What is written there never moves.
  set(m, c) {
    const flag = c.things.find((t) => t.kind === 'flag')
    if (!flag || flag.x === c.goal) return
    const f = lying(c, flag.x + flag.long / 2, 0, flag.z)
    // In the whole game it is only passed. A stranger took it for a checkpoint, and fell to below it (2026-12-29).
    const board = at(f, [0.1, 1.02, 0.12], 0, 0, -0.07)
    box(m, board, [1.16, 0.44, 0.035], hex(0xe3b36b), 3)
    write(m, at(board, [0, 0.03, 0.045]), ['NOT A', 'CHECKPOINT'], 0.036, hex(0x3a2a33), 0.62)
  },
  things: {
    ducks: { draw(m, _f, t, _l, s, _look, _distant, eye) {
      const x = t.x + t.long / 2
      const seat = (i: number) => stand(courseOf(s), x + (i - 1) * 1.87, 0.56, t.z - 0.46, -0.28)
      const f = seat(1)
      const age = s.jury ? (s.tick - s.jury.tick) / 60 : 99
      // He is going down: they hang the marks over the edge to him, one beside the other as we see them.
      const fell = !!s.jury && s.falls[s.falls.length - 1]?.tick === s.jury.tick
      // The three beside whom it was, and no others: round the bend behind him three more had held up the same (a stranger, 2026-12-31).
      const where = fell ? s.falls[s.falls.length - 1]!.from : s.x, theirs = !courseOf(s).things.some((k) => k.kind === 'ducks' && Math.abs(k.x - where) < Math.abs(t.x - where))
      // After a fall their marks stay up until he is on his cheese again and has seen them.
      // And they give them when he sits up there again, not while he still falls: one, and one, and one.
      const given = !fell ? age : s.fall ? s.fall.time - s.fall.seat : 9, later = fell ? 0.17 : 0.044
      const seen = !fell ? age - 2.4 : s.fall ? -1 : (s.tick - s.reset) / 60 - LOOKS
      const turn = eye ? Math.atan2(eye[0], eye[2]) : Math.atan2(f.z[0], f.z[2])
      const right: V3 = [Math.cos(turn), 0, -Math.sin(turn)]
      const apart = 1.87 * dot(f.x, right)
      const towards: V3 = [Math.sin(turn), 0, Math.cos(turn)]
      // From the end of their board they have to hold them further out to be past it.
      const clear = 1.3 - 0.85 * Math.abs(dot(f.z, towards))
      const fan = fell ? Math.max(0, 1.22 - Math.abs(apart)) * Math.sign(apart) : 0
      for (let i = 0; i < 3; i++) {
        const up = +theirs * ease((given - i * later) / 0.17) * (1 - ease(seen / 0.21))
        const d = seat(i)
        box(m, at(d, [0, -0.19, 0]), [0.98, 0.19, 1], hex(0xffe3a3))
        duck(m, d, i, up, sees(s, Math.round(t.x) + i))
        if (s.jury && up) {
          const points = s.jury.marks[i]
          // Always with its face to us, wherever on the bend they sit.
          const o = fell ? add(add(atIn(d, [0, 0.94, 0.85]), right, fan * (i - 1)), towards, clear)
            : atIn(d, [-0.46, 0.48 + up * 0.13, 0.39])
          const sign = turned(o, turn - 0.09, (fell ? 1.5 : -1.61) * (1 - up), 0.06)
          toy(m, signs[+fell][points] ??= model(q => paddle(q, undefined, points, fell)), sign, 0.81)
        }
      }
    } },
    // He stops in front of it. So it shoots up over his head, and swings once too far.
    flag: { draw(m, f, t, _l, s) {
      const age = s.goal && courseOf(s).goal === t.x ? (s.tick - s.goalTick!) / 60 : 0
      pennant(m, f, true, s.tick / 9, 1 - Math.exp(-age * 7) * Math.cos(age * 13))
    } },
  },
}
