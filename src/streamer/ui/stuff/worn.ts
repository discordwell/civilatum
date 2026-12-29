// What is on him now, as the drawing of his face takes it (senses/stuff/Wearing.tsx).
import { GOODS } from '../../content/stuff'
import type { Act, StuffId } from '../../senses/stuff/types'
import type { Worn } from '../../senses/stuff/Wearing'
import { worn } from '../../sim/systems/stuff'
import { shownOn } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { getState } from '../store'

/** What he bought for himself on a day, as the till prints it. */
export const boughtOn = (s: GameState, day: number): string =>
  s.stuff.owned.filter((x) => x.day === day).map((x) => GOODS[x.id].name).join(', ')

/** What he wears, one list for as long as it stays the same, so that nothing is drawn again. */
let last: readonly StuffId[] = []
export function wears(s: GameState): readonly StuffId[] {
  const now = worn(s)
  if (now.join() !== last.join()) last = now
  return last
}

/** The stream's clock ticks ten times a second; an act goes on in between, and stands still when the stream does. */
const begun = new Map<StuffId, { key: string; from: number }>()
function act(s: GameState, id: StuffId, now: number): Act | null {
  const a = s.stuff.acts[id]
  if (!a) return null
  const key = `${a.kind} ${a.at}`
  let b = begun.get(id)
  const age = s.clock.sec - a.at
  if (b?.key !== key) begun.set(id, (b = { key, from: now - Math.max(0, age) }))
  return { kind: a.kind, power: a.power, age: Math.min(now - b.from, age + 0.2) }
}

export function wornNow(): Worn {
  const s = getState()
  const now = performance.now() / 1000
  const acts: Worn['acts'] = {}
  for (const id of worn(s)) acts[id] = act(s, id, now)
  const on = shownOn(s.desk).length > 0
  return {
    acts,
    interest: s.audience.interest / 100,
    talking: s.senses.talking ? 1 : 0,
    look: [on ? -0.7 + Math.sin(now * 0.8) * 0.25 : 0, on ? 0.3 + Math.sin(now * 0.53) * 0.2 : 0],
    words: '',
  }
}
