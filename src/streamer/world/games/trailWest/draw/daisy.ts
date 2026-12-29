import { box, Sink, stamp, turned, WORLD } from '../../../../deadwatch/ending/mesh'
import { at, line, puff } from '../../../../roll/props/kit'
import type { Shot } from '../../../types'
import { DAISIES, TINT, land } from '../course'
import type { Run } from '../run'
import { TEAM } from '../road'

// A daisy as tall as a door. It is the only thing here that anybody wants.

const made = new Sink()
export function daisy(): Sink {
  if (made.n) return made
  const s = made
  line(s, WORLD, [0, 0, 0], [0.1, 1.9, 0], 0.09, TINT.lime, 5)
  for (const [y, yaw] of [[0.6, 0.4], [1, 3.4]] as const) puff(s, at(WORLD, [Math.cos(yaw) * 0.36, y, -Math.sin(yaw) * 0.36], yaw, 0, 0.4), [0.42, 0.06, 0.17], TINT.lime, 6)
  const f = at(WORLD, [0.12, 2.05, 0], 0, 0, 0.45)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    box(s, at(f, [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], -a), [0.34, 0.06, 0.17], TINT.white)
  }
  puff(s, at(f, [0, 0.05, 0]), [0.3, 0.17, 0.3], TINT.yellow, 9)
  return s
}

export function daisies(s: Sink, r: Run, now: number, shot: Shot): void {
  for (const [i, d] of DAISIES.entries()) {
    if (Math.hypot(d.x - shot.at[0], d.z - shot.at[2]) > 130) continue
    const eats = r.flower?.i === i ? r.flower.eats : 0
    // Passed by, it is still there; eaten, it is a stalk.
    const gone = eats ? eats / TEAM.meal : r.eaten.includes(i) && r.said.includes(`ate ${i}`) ? 1 : 0
    if (gone >= 1) continue
    stamp(s, daisy(), turned([d.x, land(d.x, d.z), d.z], i * 1.9, 0, 0.06 * Math.sin(now / 40 + i)), 1 - gone * 0.8)
  }
}
export const daisyOf = (i: number) => DAISIES[i]!
