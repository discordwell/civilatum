import { bellsOf, GREAT, middleOf } from '../../alp/bells'
import { rang } from '../../alp/now'
import type { State, V3, World } from '../../types'
import type { Rules } from './state'

// Whoever has tried the same thing five times finds it easier, and nobody ever tells him: his bell rings from a little farther off, a little more with each time, and he is helped to keep his balance as somebody is who has only just begun (ride/flow.ts `gentle`).

const ENOUGH = 5, MORE = 0.5, MOST = 3
/** So near to a bell, in metres on the map, it was that bell he wanted: from the foot of whatever it hangs on. */
const ABOUT = 40
/** And beside the wire, all the way, it was the great one. */
const WIRE = 130
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

export function step(r: Rules, s: State, w: World): void {
  // On the wire it swings less for him.
  if (r.help?.id === GREAT && s.rail && s.ride.kind === 'wheel') s.ride.leanV *= 1 - 0.025 * r.help.more
  if (r.tries && rang(s, r.tries.id)) r.tries = r.help = null
  const f = s.fall
  if (!f || f.tick !== s.tick) return
  let near: { id: string; far: number } | null = null
  for (const { bell: b } of bellsOf(w)) {
    const far = flat(middleOf(s, b), f.from.at)
    if (!rang(s, b.id) && far < (b.id === GREAT ? WIRE : ABOUT) && (!near || far < near.far)) near = { id: b.id, far }
  }
  if (!near) return
  r.tries = r.tries?.id === near.id ? { ...r.tries, n: r.tries.n + 1, tick: s.tick } : { id: near.id, n: 1, tick: s.tick }
  if (r.tries.n < ENOUGH) return
  r.help = { id: near.id, more: Math.min(MOST, 1 + (r.tries.n - ENOUGH) * MORE) }
  s.saves = Math.min(s.saves ?? 0, 2)
}
