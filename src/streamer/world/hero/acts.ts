import { add } from '../../deadwatch/ending/mesh'
import { between, pair, toward } from '../../roll/pose'
import { ease } from '../../roll/math'
import type { State } from '../types'
import type { Driver } from './car'

// What a game has him act while he sits in his car (`State.act`): by its name, over the pose he has from driving.
//
//   tada    both paws up, over his shoulder to you         breath  cheeks full, and the box on his head swells
//   hole    looks down, looks at you, and goes down on his knees as if there were one: he does it himself
//   hang    there is nothing under him: looks down, looks at you         where   left, right, you        sign   holds something up

const UP = pair(0.12, 1.06, 0.62)

export function act(s: State, d: Driver): Driver {
  if (!s.act || s.fall) return d
  const t = s.tick - s.act.tick
  const { p, eye } = d
  const you = { yaw: eye * 0.34, turn: eye * 0.62, wide: 1, nod: 0.2 }
  const down = (k: number) => toward(p, k, { nod: -0.85, turn: 0.35, wide: 0.6 })
  switch (s.act.kind) {
    case 'tada': {
      const k = ease(t / 7) * (1 - ease((t - 48) / 12))
      toward(p, k, { ...you, wide: 0.2, shut: 0.5, hands: UP, up: 0.72 + Math.abs(Math.sin(t / 5)) * 0.12, mouth: 1, ears: 0.6, side: 0, roll: 0 })
      return d
    }
    case 'breath':
      toward(p, ease(t / 14), { cheeks: 1, shut: 0.25, mouth: 0, up: 0.6, nod: 0.16, ears: 0.8, wag: 0.1 })
      return d
    case 'hole': {
      down(ease(t / 6) * (1 - ease((t - 9) / 4)))
      toward(p, ease((t - 9) / 4) * (1 - ease((t - 76) / 8)), { ...you, ears: 1 })
      const deep = ease((t - 21) / 44) * (1 - ease((t - 77) / 9))
      toward(p, ease((t - 18) / 6) * (1 - ease((t - 77) / 6)), { hands: UP, mouth: 0.9 })
      return { ...d, foot: { ...d.foot, o: add(d.foot.o, d.foot.y, -1.35 * deep + 0.3 * between(t, 78, 92, 0.5 * 12)) } }
    }
    case 'hang':
      down(ease(t / 5) * (1 - ease((t - 14) / 5)))
      toward(p, ease((t - 14) / 5), { ...you, ears: 1 })
      toward(p, ease((t - 38) / 3), { hands: UP, mouth: 1 })
      return d
    case 'where':
      toward(p, between(t, 0, 24, 6), { turn: 1, nod: 0.05, wide: 0.5, ears: 0.7 })
      toward(p, between(t, 24, 50, 6), { turn: -1, nod: 0.05, wide: 0.5, ears: 0.7 })
      toward(p, ease((t - 50) / 6), { ...you, ears: 0.7 })
      return d
    case 'sign':
      toward(p, ease(t / 12), { hands: pair(0.3, 0.98, 0.72), up: 0.74 + Math.sin(t / 9) * 0.02, yaw: 0, turn: eye * 0.3, nod: 0.16, mouth: 0.5, ears: 0.5, side: 0, roll: 0 })
      return d
    default: return d
  }
}
/** How much larger the box on his head is while he holds his breath. */
export const swell = (s: State): number =>
  s.act?.kind === 'breath' ? 1 + 0.24 * ease((s.tick - s.act.tick) / 100) + 0.012 * Math.sin(s.tick / 4) : 1
