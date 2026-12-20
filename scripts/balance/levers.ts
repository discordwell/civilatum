// A lever on a bench, taken alone and used as a player who bought it would (build-person-w3m item 4), for
// scripts/balance/streamer-levers.ts. Each arm takes the lever on a copy of the bench and plays the next days with
// nothing else changed: no shopping, the terminals as the lever left them, the profile's own bench each morning (its
// harnesses refilled from their spells' presets) and then the lever's own layout again where that refill undoes it.
// Each arm also says whether the lever was used, read off the running jobs every tick, so a lever the profile never
// puts to work reads "not used" and not a measured zero. Regression (verify-person-w3m-r1): the Judge was bought and
// sat in no harness (COOK IT's preset holds none) and the second harness was bought and never chipped (the person's chip
// rule picks FIX IT, CRANK IT or COOK IT, and it came as SWARM IT), so both rows were "none" again, read as "Nothing".
import { makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { dispatch } from '../../src/streamer/sim/core'
import { UNLOCKS, unlockStatus } from '../../src/streamer/sim/systems/agents'
import { benchCode } from '../../src/streamer/sim/systems/agents/bot'
import { cardNotes } from '../../src/streamer/sim/systems/agents/cards'
import { heldAgents } from '../../src/streamer/sim/systems/agents/jobs'
import { AGENTS, STRAPS } from '../../src/streamer/sim/systems/agents/tuning'
import type { CardKind, Harness } from '../../src/streamer/sim/systems/agents/types'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { UPGRADES, cannotBuy, workerCap } from '../../src/streamer/sim/systems/upgrades'
import type { UpgradeId } from '../../src/streamer/sim/systems/upgrades/types'
import type { Action, GameState } from '../../src/streamer/sim/types'

/** How a lever shows it was used: read off the jobs running each tick, and the harness each runs on. */
export type Use =
  | { k: 'always' } // it acts by itself: a terminal, fast mode, an upgrade that is not the worker cap
  | { k: 'card'; card: CardKind } // a running job's harness holds the card in a sleeve where it does its job
  | { k: 'head' } // a running job's harness wears the Conductor in its head ring
  | { k: 'sleeves'; from: number } // a running job's harness holds a working card in a sleeve the old strap lacked
  | { k: 'chip'; chip: number } // a job ran on that harness
  | { k: 'cap'; above: number } // the jobs held more agents than the old cap

/** Why a lever was not used, by how it would have shown. */
export const UNUSED: Record<Use['k'], string> = {
  always: '',
  card: 'the card sat in no harness a job ran on',
  head: 'no job ran under the head ring',
  sleeves: 'no card owned for the new sleeve',
  chip: 'no job was chipped to it',
  cap: 'never more agents than the old cap',
}

export interface Lever {
  lever: string
  acts: Action[] // on the bench: the purchase or the switch, and the layout that puts it to work
  keep?: (s: GameState) => Action[] // each morning after the profile's own bench: that layout again
  use: Use
}

export interface Arm {
  lever: string
  points: number // build points over the horizon's days
  income: number // income over them (Gacha Gamblor's payouts left out)
  published: number | null
  money: number // the balance at the end of the horizon: the lever's price and its tokens show here
  used: boolean // the lever was used on some tick of the horizon (Use)
}

/** A card does its job in sleeve i of h: it is there and the bench's note on it is not "Does nothing here". */
const works = (h: Harness, i: number): boolean => h.slots[i] !== null && cardNotes(h)[i] === null

/** Whether the lever is in use on this tick. */
export function usedNow(s: GameState, u: Use): boolean {
  if (u.k === 'always') return true
  if (u.k === 'cap') return heldAgents(s) > u.above
  return s.agents.terminals.some((t) => {
    const chip = t.job?.chip ?? 0
    const h = chip > 0 ? s.agents.harnesses[chip - 1] : undefined
    if (!h) return false
    switch (u.k) {
      case 'chip':
        return chip === u.chip
      case 'head':
        return h.head
      case 'card':
        return h.slots.some((c, i) => c === u.card && works(h, i))
      case 'sleeves':
        return h.slots.some((_, i) => i >= u.from && works(h, i))
    }
  })
}

/**
 * The Judge where it grades: harness 1 on DO THE THING, the spell whose preset holds it (Planner, Builder, Judge; the
 * Tester leaves COOK IT's sleeves for it); on two sleeves, where that preset cuts the Judge, Builder then Judge.
 */
function judgeKept(s: GameState): Action[] {
  const h = s.agents.harnesses[0]
  if (!h || h.slots.includes('judge')) return []
  const n = h.slots.length
  return [
    { type: 'agents/slot', harness: 1, slot: n - 2, card: 'builder' },
    { type: 'agents/slot', harness: 1, slot: n - 1, card: 'judge' },
  ]
}

/** The Conductor in harness 1's head ring, which COOK IT's preset leaves empty. */
const headKept = (): Action[] => [{ type: 'agents/head', harness: 1, on: true }]

/**
 * What this bench can take, each used as a player who bought it would: more terminals, fast mode, each card, strap,
 * harness and upgrade it sells and can pay for.
 */
export function leversOn(s: GameState): Lever[] {
  const a = s.agents
  const out: Lever[] = []
  const always: Use = { k: 'always' }
  for (let n = a.terminals.length + 1; n <= AGENTS.maxTerminals; n++)
    out.push({ lever: `terminals ${n}`, acts: Array.from({ length: n - a.terminals.length }, () => ({ type: 'agents/open' }) as Action), use: always })
  if (!a.fast) out.push({ lever: 'fast', acts: [{ type: 'agents/fast', on: true }], use: always })
  for (const u of UNLOCKS) {
    if (unlockStatus(s, u.id) !== 'open' || s.money.balance < u.price) continue
    const buy: Action = { type: 'agents/buy', id: u.id }
    if (u.kind === 'strap') out.push({ lever: u.id, acts: [buy], use: { k: 'sleeves', from: STRAPS[a.strap].slots } })
    else if (u.kind === 'harness') {
      const chip = a.harnesses.length + 1
      out.push({ lever: u.id, acts: [buy], use: { k: 'chip', chip } })
      // The second harness comes as SWARM IT, which the person's chip rule never picks; as FIX IT it takes every
      // ticket with a known bug (agents/bot.ts chipFor).
      if (u.id === 'harness2')
        out.push({ lever: 'harness2 as FIX IT', acts: [buy, { type: 'agents/spell', harness: chip, spell: 'FIX IT', preset: true }], use: { k: 'chip', chip } })
    } else if (u.id === 'judge') {
      const acts: Action[] = [buy, { type: 'agents/spell', harness: 1, spell: 'DO THE THING', preset: true }]
      out.push({ lever: 'judge as DO THE THING', acts, keep: judgeKept, use: { k: 'card', card: 'judge' } })
    } else if (u.id === 'conductor') out.push({ lever: u.id, acts: [buy, ...headKept()], keep: headKept, use: { k: 'head' } })
    else {
      // A card the profile's own bench puts in its harness's preset, as far as the sleeves allow.
      out.push({ lever: u.id, acts: [buy], use: { k: 'card', card: u.id as CardKind } })
      // The Swarm run as SWARM IT on the first harness, as the bench's own lever has it.
      if (u.id === 'swarm')
        out.push({ lever: 'swarm as SWARM IT', acts: [buy, { type: 'agents/spell', harness: 1, spell: 'SWARM IT', preset: true }], use: { k: 'card', card: 'swarm' } })
    }
  }
  for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
    if (cannotBuy(s, id) !== null) continue
    const use: Use = UPGRADES[id].workers ? { k: 'cap', above: workerCap(s) } : always
    out.push({ lever: id, acts: [{ type: 'mods/buy', id }], use })
  }
  return out
}

/** The next `horizon` days from a copy of `bench` with the lever taken, the profile buying nothing and its terminals kept. */
export function arm(bench: GameState, profile: BotProfile, seed: number, lever: Lever, horizon: number): Arm {
  const s = structuredClone(bench)
  for (const a of lever.acts) dispatch(s, a)
  const n = s.agents.terminals.length
  const style = profile.code ? { ...profile.code, terminals: n } : undefined
  // The arm runs the profile's bench itself (below), so the lever's layout can follow it; playDay's is off.
  const kept: BotProfile = {
    ...profile,
    shop: undefined,
    ...(style ? { code: { ...style, setup: false } } : {}),
    ...(profile.person ? { person: { ...profile.person, terminals: [[1, n]] } } : {}),
  }
  const bot = makeBot(kept, seed)
  const from = s.build.points
  let income = 0
  let used = false
  const watch = (x: GameState): void => {
    used ||= usedNow(x, lever.use)
  }
  for (let d = 0; d < horizon && s.clock.phase !== 'won'; d++) {
    if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    if (style) for (const a of benchCode(s, style)) dispatch(s, a)
    for (const a of lever.keep?.(s) ?? []) dispatch(s, a)
    playDay(s, bot, watch)
    income += earnedOf(s.money.today)
  }
  return { lever: lever.lever, points: s.build.points - from, income, published: s.clock.phase === 'won' ? s.clock.score!.day : null, money: s.money.balance, used }
}
