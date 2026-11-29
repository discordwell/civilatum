// Which decision card a stop raises.
import type { GameState } from '../../types'
import type { DecisionCard, DecisionOption } from '../../../content/types'
import { CARDS } from '../../../content/cards'
import { chance, pick } from '../../rng'
import { REALISM_RULES } from './tuning'

const BY_ID = new Map(CARDS.map((c) => [c.id, c]))

export function cardById(id: string): DecisionCard | undefined {
  return BY_ID.get(id)
}

/**
 * A card for this stop, or null when the realism mode says the agent just stops.
 * Cards come fresh and at or below the current tier where possible; next the freshest cards from the lowest
 * tier above it; once every allowed card has been seen, any allowed card at or below the tier.
 * `record` false leaves the card unseen (an autonomous agent's silent punt), so the player can still meet it.
 */
export function rollCard(s: GameState, record: boolean): DecisionCard | null {
  const rules = REALISM_RULES[s.realism]
  // The dice roll before the day check, so a day before firstCardDay draws the same dice as a day after it.
  if (rules.cardChance <= 0 || !chance(s, rules.cardChance) || s.clock.day < rules.firstCardDay) return null
  const allowed = CARDS.filter((c) => c.difficulty <= rules.maxDifficulty)
  if (allowed.length === 0) return null
  const tier = s.project.tier
  const seen = s.agents.seenCards
  const fresh = allowed.filter((c) => !seen.includes(c.id))
  let choices = fresh.filter((c) => c.tier <= tier)
  if (choices.length === 0 && fresh.length > 0) {
    const lowest = Math.min(...fresh.map((c) => c.tier))
    choices = fresh.filter((c) => c.tier === lowest)
  }
  if (choices.length === 0) choices = allowed.filter((c) => c.tier <= tier)
  if (choices.length === 0) choices = allowed
  const card = pick(s, choices)
  if (record && !seen.includes(card.id)) seen.push(card.id)
  return card
}

/** "You decide": the agent is right with probability mods.puntAccuracy. */
export function puntPick(s: GameState, card: DecisionCard): DecisionOption {
  const right = card.options.find((o) => o.correct)!
  const wrong = card.options.filter((o) => !o.correct)
  return wrong.length === 0 || chance(s, s.mods.puntAccuracy) ? right : pick(s, wrong)
}
