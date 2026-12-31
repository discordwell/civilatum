import { local } from '../../roll/head'
import { standing } from '../../roll/pose'
import { portrait } from './rig'
import type { Frame, Sink } from '../types'
import { scale, size } from './frame'
import { dadGlasses, lidOn } from './gear'
import { drop } from './props'
import { bounds } from './bones'

export const expressions = ['up', 'sweat', 'chew', 'sing'] as const
export type Expression = typeof expressions[number]

/** The rear-view mirror. Origin between his eyes at the centre of his head. +x looks out of the glass. */
export function mirror(m: Sink, f: Frame, expression: Expression, tick: number) {
  const p = standing()
  const beat = Math.sin(tick * 0.28)
  let glance = 0
  switch (expression) {
    case 'up': p.wide = 1; glance = 0.086; p.nod = 0.16; p.ears = 0.78; break
    case 'sweat': p.wide = 1; p.ears = -0.68; p.mouth = 0.16; break
    case 'chew': p.cheeks = 1.44 + 0.65 * beat; p.shut = 0.84; p.mouth = 0.36 - 0.32 * beat; break
    case 'sing': p.mouth = 0.74 + 0.26 * beat; p.nod = 0.23; p.shut = 1; p.cock = Math.sin(tick / 11) * 0.19
  }
  const head = local(scale(f, size), [0, expression === 'chew' ? beat * 0.047 : 0, 0], 0, p.cock, p.nod)
  portrait(m, head, lidOn(head, p), p, tick, 'portrait', undefined, undefined, 0, false, glance)
  bounds(m, head, 0.98, 0.96, 1.24)
  dadGlasses(m, head, p.cheeks)
  if (expression === 'sweat') for (const d of [-1, 1]) {
    const u = (tick + 14 * d + 60) % 54 / 54
    drop(m, local(head, [0.43, 0.14 - 0.46 * u, d * 0.688], -d * 0.47), 0.62 + 0.59 * Math.sin(u * Math.PI))
  }
}
