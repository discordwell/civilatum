// What the agents can be given: cards, straps, more harnesses, a bigger worker cap, prompt caching (harness.md 7,
// economy.md's ladder; SPEC 10: the cap ladder is 4, 8, 16, 32). The shop that sells them is another unit's: it lists
// these, charges the price, and calls grant(). Each unlocks at a tier of the build, announced at the next bench.
import type { Tier } from '../../../builds'
import type { GameState } from '../../types'
import { emit } from '../../util'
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
  | 'cap8'
  | 'cap16'
  | 'cap32'
  | 'caching'

export interface Unlock {
  id: UnlockId
  kind: 'card' | 'strap' | 'harness' | 'cap' | 'caching'
  name: string
  blurb: string // eight words or fewer
  price: number
  tier: Tier // the build it unlocks at
  needs: UnlockId | null // bought first
}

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
    price: 2_000, tier: 1, needs: null,
  },
  {
    id: 'harness2', kind: 'harness', name: 'Second harness',
    blurb: 'Another spell: SWARM IT.',
    price: 1_000, tier: 1, needs: null,
  },
  {
    id: 'judge', kind: 'card', name: 'Judge',
    blurb: 'Grades the work. Sends junk back.',
    price: 2_500, tier: 2, needs: null,
  },
  {
    id: 'swarm', kind: 'card', name: 'Swarm',
    blurb: 'The next card runs as three.',
    price: 4_000, tier: 2, needs: null,
  },
  {
    id: 'chestRig', kind: 'strap', name: 'Chest Rig',
    blurb: 'Four sleeves and a head ring.',
    price: 5_000, tier: 2, needs: 'climbing',
  },
  {
    id: 'caching', kind: 'caching', name: 'Prompt caching',
    blurb: 'Tokens 25% cheaper.',
    price: 10_000, tier: 2, needs: null,
  },
  {
    id: 'conductor', kind: 'card', name: 'Conductor',
    blurb: 'Takes the next ticket. Forever.',
    price: 15_000, tier: 3, needs: 'chestRig',
  },
  {
    id: 'racing', kind: 'strap', name: 'Racing Harness',
    blurb: 'Five sleeves.',
    price: 10_000, tier: 3, needs: 'chestRig',
  },
  {
    id: 'harness3', kind: 'harness', name: 'Third harness',
    blurb: 'A third spell: FIX IT.',
    price: 3_000, tier: 3, needs: 'harness2',
  },
  { id: 'exo', kind: 'strap', name: 'Exo Rig', blurb: 'Six sleeves.', price: 18_000, tier: 4, needs: 'racing' },
  {
    id: 'cap8', kind: 'cap', name: 'Worker cap 8',
    blurb: 'Eight agents at work at once.',
    price: 8_000, tier: 0, needs: null,
  },
  {
    id: 'cap16', kind: 'cap', name: 'Worker cap 16',
    blurb: 'Sixteen agents at once.',
    price: 20_000, tier: 2, needs: 'cap8',
  },
  {
    id: 'cap32', kind: 'cap', name: 'Worker cap 32',
    blurb: 'Thirty-two agents. The fans scream.',
    price: 40_000, tier: 4, needs: 'cap16',
  },
]

const STRAP_ORDER: readonly StrapId[] = ['lanyard', 'climbing', 'chestRig', 'racing', 'exo']
const CAPS: Partial<Record<UnlockId, number>> = { cap8: 8, cap16: 16, cap32: 32 }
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
    case 'cap8':
    case 'cap16':
    case 'cap32':
      return a.cap >= CAPS[id]!
    case 'caching':
      return a.caching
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
    case 'cap':
      a.cap = CAPS[id]!
      break
    case 'caching':
      a.caching = true
      break
  }
  emit(s, { type: 'agents/notice', text: `Unlocked: ${u.name}` })
  return true
}
