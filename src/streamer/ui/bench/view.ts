// The bench, read off the sim (harness.md 5 to 8; look.md 12): what each sleeve of a strap holds and what its card does
// there, the cards the binder shows, what a key does. Pure: the screen draws these and the tests check them. Every
// change to a harness is an agents action, so a script builds harnesses the same way.
import { FEATURES } from '../../builds'
import type { FeatureId } from '../../builds'
import { STRAPS, cardNotes, compile, unlockStatus } from '../../sim/systems/agents'
import type { CardKind, Harness, SlotCard, Stage } from '../../sim/systems/agents/types'
import { complete, featureOpen, riskWord, starsOf } from '../../sim/systems/build'
import type { PresetSlot } from '../../sim/systems/desk/types'
import type { Action, GameState } from '../../sim/types'

/** Every card, in the binder's order: the ones a strap's sleeves take, then the head ring's. */
export const CARD_ORDER: readonly CardKind[] = ['builder', 'planner', 'tester', 'judge', 'swarm', 'conductor']
export const SLOT_CARDS: readonly SlotCard[] = ['builder', 'planner', 'tester', 'judge', 'swarm']

/**
 * A sleeve as it lies on the mat: its card, the stage that card runs as (null for an empty sleeve or a Swarm, which
 * runs nothing itself and multiplies the card after it), and why it does nothing there, if it does nothing.
 */
export interface Sleeve {
  card: SlotCard | null
  stage: Stage | null
  note: string | null
}

/** compile() makes one stage per card that is neither empty nor a Swarm, in order: the k-th such sleeve is stage k. */
export function sleeves(h: Harness): Sleeve[] {
  const stages = compile(h)
  const notes = cardNotes(h)
  let k = 0
  return h.slots.map((card, i) => ({
    card,
    stage: card && card !== 'swarm' ? (stages[k++] ?? null) : null,
    note: notes[i] ?? null,
  }))
}

/** The head ring is there to clip a Conductor onto: the strap must have it. */
export const hasRing = (s: GameState): boolean => STRAPS[s.agents.strap].head

/** Where a card stands for this player: owned, for sale in the shop, or locked until a later build. */
export function cardStatus(s: GameState, card: CardKind): 'owned' | 'open' | 'locked' {
  if (card === 'builder') return 'owned'
  return unlockStatus(s, card)
}

/** The cards a sleeve cycles through with the keys: empty, then each card owned. */
export function sleeveChoices(s: GameState): (SlotCard | null)[] {
  return [null, ...SLOT_CARDS.filter((c) => s.agents.cards.includes(c))]
}

/** Today's goal note (his "DAILY AI SLOP GOAL:"): open features not yet stamped, with their stars and risk words. */
export function goals(s: GameState): { id: FeatureId; name: string; stars: number; risk: string; built: boolean }[] {
  return (Object.keys(FEATURES) as FeatureId[])
    .filter((f) => featureOpen(s, f) && !s.build.features[f].stamped)
    .map((f) => ({ id: f, name: FEATURES[f].name, stars: starsOf(s, f), risk: riskWord(s, f), built: complete(s, f) }))
}

/** Where the bench's keys point: a harness (0-based) and a sleeve in it, -1 for the head ring. */
export interface BenchAt {
  harness: number
  sleeve: number
}

export type BenchIntent =
  | { do: 'goLive' }
  | { do: 'at'; at: BenchAt }
  | { do: 'act'; action: Action }
  | { do: 'dry' }
  | { do: 'preset'; slot: PresetSlot }

/**
 * What a key does on the bench (harness.md 8, with Enter kept for Go live as look.md 12 has it): Left and Right pick a
 * sleeve (the head ring is left of the first), Up, Down and Space cycle the cards that fit it, Backspace empties it,
 * Tab goes to the next strap, D runs a dry run, 1 to 4 pick the layout to go live with. Null when not the bench's.
 */
export function benchKey(key: string, shift: boolean, s: GameState, at: BenchAt): BenchIntent | null {
  const hs = s.agents.harnesses
  const h = hs[at.harness]
  if (key === 'Enter') return { do: 'goLive' }
  if (/^[1-4]$/.test(key)) return { do: 'preset', slot: (Number(key) - 1) as PresetSlot }
  if (key === 'd' || key === 'D') return { do: 'dry' }
  if (key === 'Tab') return { do: 'at', at: { harness: (at.harness + (shift ? hs.length - 1 : 1)) % hs.length, sleeve: 0 } }
  if (!h) return null
  const first = hasRing(s) ? -1 : 0
  if (key === 'ArrowLeft') return { do: 'at', at: { ...at, sleeve: Math.max(first, at.sleeve - 1) } }
  if (key === 'ArrowRight') return { do: 'at', at: { ...at, sleeve: Math.min(h.slots.length - 1, at.sleeve + 1) } }
  const harness = at.harness + 1
  const cycle = key === 'ArrowUp' || key === 'ArrowDown' || key === ' '
  if (at.sleeve === -1) {
    if (!hasRing(s)) return null
    if (cycle) return { do: 'act', action: { type: 'agents/head', harness, on: !h.head } }
    if (key === 'Backspace' || key === 'Delete') return { do: 'act', action: { type: 'agents/head', harness, on: false } }
    return null
  }
  if (key === 'Backspace' || key === 'Delete')
    return { do: 'act', action: { type: 'agents/slot', harness, slot: at.sleeve, card: null } }
  if (!cycle) return null
  const choices = sleeveChoices(s)
  const i = choices.indexOf(h.slots[at.sleeve] ?? null)
  const card = choices[(i + (key === 'ArrowUp' ? choices.length - 1 : 1)) % choices.length]!
  return { do: 'act', action: { type: 'agents/slot', harness, slot: at.sleeve, card } }
}
