// What the agents can be given: cards, straps and more harnesses (harness.md 7). The worker cap and prompt caching are
// the shop's own upgrades (upgrades: workerCap(), tokenPrice()). The bench's shop lists these and sells them through
// buy(), which charges the price and calls grant(). Each unlocks at a tier of the build, announced at the next bench.
import { TIERS } from '../../../builds'
import type { Tier } from '../../../builds'
import { SHOP_TEXT } from '../../../content/screens'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { charge } from '../money'
import { presetHarness } from './cards'
import { STRAPS } from './tuning'
import type { CardKind, SpellWord, StrapId } from './types'

export type UnlockId =
  | 'planner'
  | 'tester'
  | 'judge'
  | 'swarm'
  | 'conductor'
  | 'climbing'
  | 'chestRig'
  | 'racing'
  | 'exo'
  | 'harness2'
  | 'harness3'

export interface Unlock {
  id: UnlockId
  kind: 'card' | 'strap' | 'harness'
  name: string
  blurb: string // eight words or fewer
  price: number
  tier: Tier // the build it unlocks at
  needs: UnlockId | null // bought first
}

/**
 * The prices went up with the tokens (build-economy-w3e, 2026-12-16; they were $1,000 to $18,000): a day of a hot
 * stream now buys $60,000 to $160,000 of things, and a purchase should still be a choice against a day's tokens. The
 * Planner and the Tester keep $1,500, the price the bench's own test reads. The Swarm opens at the first build (was
 * the second) and the Conductor at the second (was the third), so a player with the money can put many workers on
 * one prompt from day 2 and stop typing every prompt from day 3; the best profile does both, and publishes on day 6
 * where it published on day 7 with them a tier later. Tuned with scripts/balance/streamer-season.ts.
 * Doubled with every other dollar (build-money-w3t, 2026-12-21), but for the Planner and the Tester at $1,500: the second
 * bench has something to buy on whatever a first day leaves.
 */
export const UNLOCKS: readonly Unlock[] = [
  {
    id: 'planner', kind: 'card', name: 'Planner',
    blurb: 'Every builder after it: half the bugs.',
    price: 1_500, tier: 1, needs: null,
  },
  {
    id: 'tester', kind: 'card', name: 'Tester',
    blurb: 'Runs tests. Finds logic bugs.',
    price: 1_500, tier: 1, needs: null,
  },
  {
    id: 'climbing', kind: 'strap', name: 'Climbing Harness',
    blurb: 'Three sleeves.',
    price: 10_000, tier: 1, needs: null,
  },
  {
    id: 'harness2', kind: 'harness', name: 'Second harness',
    blurb: 'Another spell: SWARM IT.',
    price: 5_000, tier: 1, needs: null,
  },
  {
    id: 'judge', kind: 'card', name: 'Judge',
    blurb: 'Grades the work. Sends junk back.',
    price: 12_000, tier: 2, needs: null,
  },
  {
    id: 'swarm', kind: 'card', name: 'Swarm',
    blurb: 'The next card runs as three.',
    price: 20_000, tier: 1, needs: null,
  },
  {
    id: 'chestRig', kind: 'strap', name: 'Chest Rig',
    blurb: 'Four sleeves and a head ring.',
    price: 16_000, tier: 2, needs: 'climbing',
  },
  {
    id: 'conductor', kind: 'card', name: 'Conductor',
    blurb: 'Takes the next ticket. Forever.',
    price: 40_000, tier: 2, needs: 'chestRig',
  },
  {
    id: 'racing', kind: 'strap', name: 'Racing Harness',
    blurb: 'Five sleeves.',
    price: 40_000, tier: 3, needs: 'chestRig',
  },
  {
    id: 'harness3', kind: 'harness', name: 'Third harness',
    blurb: 'A third spell: FIX IT.',
    price: 16_000, tier: 3, needs: 'harness2',
  },
  { id: 'exo', kind: 'strap', name: 'Exo Rig', blurb: 'Six sleeves.', price: 90_000, tier: 4, needs: 'racing' },
]

const STRAP_ORDER: readonly StrapId[] = ['lanyard', 'climbing', 'chestRig', 'racing', 'exo']
const SECOND_SPELLS: Partial<Record<UnlockId, SpellWord>> = { harness2: 'SWARM IT', harness3: 'FIX IT' }

export function owns(s: GameState, id: UnlockId): boolean {
  const a = s.agents
  switch (id) {
    case 'climbing':
    case 'chestRig':
    case 'racing':
    case 'exo':
      return STRAP_ORDER.indexOf(a.strap) >= STRAP_ORDER.indexOf(id)
    case 'harness2':
      return a.harnesses.length >= 2
    case 'harness3':
      return a.harnesses.length >= 3
    default:
      return a.cards.includes(id)
  }
}

/** owned; open to buy (its tier is reached and what it needs is owned); or locked. */
export function unlockStatus(s: GameState, id: UnlockId): 'owned' | 'open' | 'locked' {
  if (owns(s, id)) return 'owned'
  const u = UNLOCKS.find((x) => x.id === id)!
  return s.build.tier >= u.tier && (u.needs === null || owns(s, u.needs)) ? 'open' : 'locked'
}

/**
 * What a locked unlock waits for, in the binder's words: its build ("At Cone Rally") until that is reached, then what
 * must be bought first ("Needs Chest Rig"). Regression (verify-economy-w3e-r1): at Flip Lot the Conductor said "At
 * Cone Rally", a build already behind the player, when what it waited for was the Chest Rig.
 */
export function lockLabel(s: GameState, id: UnlockId): string {
  const u = UNLOCKS.find((x) => x.id === id)!
  if (s.build.tier < u.tier || u.needs === null || owns(s, u.needs)) return `At ${TIERS[u.tier]!.title}`
  return SHOP_TEXT.locked.replace('{name}', UNLOCKS.find((x) => x.id === u.needs)!.name)
}

/** Every unlock with where it stands, for the shop. */
export const shopItems = (s: GameState): (Unlock & { status: 'owned' | 'open' | 'locked' })[] =>
  UNLOCKS.map((u) => ({ ...u, status: unlockStatus(s, u.id) }))

/**
 * Give the player an unlock: the shop calls this after it has charged the price. False, and nothing changes, when it
 * is owned already or still locked. A new strap widens every harness; a new harness comes filled from its spell.
 */
export function grant(s: GameState, id: UnlockId): boolean {
  if (unlockStatus(s, id) !== 'open') return false
  const a = s.agents
  const u = UNLOCKS.find((x) => x.id === id)!
  switch (u.kind) {
    case 'card':
      a.cards.push(id as CardKind)
      break
    case 'strap': {
      a.strap = id as StrapId
      const n = STRAPS[a.strap].slots
      for (const h of a.harnesses) while (h.slots.length < n) h.slots.push(null)
      break
    }
    case 'harness':
      a.harnesses.push(presetHarness(SECOND_SPELLS[id]!, a.cards, a.strap))
      break
  }
  emit(s, { type: 'agents/notice', text: `Unlocked: ${u.name}` })
  return true
}

/** The shop sells an unlock: on the bench, once it is open, for its price in money. False when nothing was sold. */
export function buy(s: GameState, id: UnlockId): boolean {
  if (s.clock.phase !== 'bench' || unlockStatus(s, id) !== 'open') return false
  return charge(s, UNLOCKS.find((u) => u.id === id)!.price, 'upgrades') && grant(s, id)
}
