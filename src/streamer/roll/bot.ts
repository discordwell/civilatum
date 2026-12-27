import type { State, Input } from './engine'
import { T } from './tuning'

export function bot(s: State): Input {
  const { pilot } = T
  const lip = T.gaps.find(([, b]) => s.x < b)?.[0] ?? T.goal + pilot.start
  const d = lip - s.x
  const aim = pilot.aim + Math.sin(s.seed + lip + s.falls.length * 3) * pilot.spread
  const risk = s.lean + 0.13 * s.omega + 0.15 * s.z
  return {
    drive: 1,
    lean: Math.abs(risk) > pilot.lean ? -Math.sign(risk) : 0,
    jump: !s.jumping && d < pilot.start && d > aim,
  }
}
