// What the Research tab shows for each upgrade, derived from the state. Pure, so it is unit-tested.
// Every rule comes from the upgrades system: upgradeStatus decides what a card can do, researchLeft what an
// active research still needs, RESEARCH_TUNING how many can run and how long a step cools down.
import type { Agent, GameState, Mods, Research, UpgradeCategory, UpgradeDef } from '../../../sim/types'
import { UPGRADES } from '../../../content/upgrades'
import { TIERS } from '../../../content/tiers'
import { RESEARCH_TUNING, recomputeMods, researchLeft, upgradeDef, upgradeStatus } from '../../../sim/systems/upgrades'

export { researchLeft, upgradeDef }
export const MAX_ACTIVE = RESEARCH_TUNING.maxActive
export const STEP_COOLDOWN_SEC = RESEARCH_TUNING.stepCooldownSec

export type CardState =
  | { kind: 'researching'; research: Research; slot: number }
  | { kind: 'available' }
  | { kind: 'queueFull' }
  | { kind: 'unaffordable'; short: number }
  | { kind: 'needs'; missing: UpgradeDef[] }
  | { kind: 'tierLocked'; tier: number }
  | { kind: 'owned' }

export interface Card {
  def: UpgradeDef
  state: CardState
}

/** The sim's status for an upgrade, with what the card needs to explain it. */
export function cardState(s: GameState, def: UpgradeDef): CardState {
  const status = upgradeStatus(s, def)
  switch (status) {
    case 'researching': {
      const slot = s.upgrades.active.findIndex((r) => r.id === def.id)
      return { kind: 'researching', research: s.upgrades.active[slot]!, slot }
    }
    case 'tierLocked':
      return { kind: 'tierLocked', tier: def.tier }
    case 'missingRequires': {
      const missing = def.requires.filter((id) => !s.upgrades.owned.includes(id))
      return { kind: 'needs', missing: missing.map((id) => upgradeDef(id) ?? stubDef(id)) }
    }
    case 'unaffordable':
      return { kind: 'unaffordable', short: def.cost - s.economy.money }
    default:
      return { kind: status }
  }
}

// A requirement that names an upgrade the content no longer has still reads as something.
function stubDef(id: string): UpgradeDef {
  return { id, name: id, flavor: '', effect: '', category: 'agents', tier: 0, cost: 0, humanSteps: 0, agentWork: 0, requires: [], mods: [] }
}

const RANK: Record<CardState['kind'], number> = { researching: 0, available: 1, queueFull: 1, unaffordable: 2, needs: 3, tierLocked: 4, owned: 5 }

/** Actionable first: in research (in slot order), then what you can start, cheapest first, then the locked, then owned. */
export function compareCards(a: Card, b: Card): number {
  const r = RANK[a.state.kind] - RANK[b.state.kind]
  if (r !== 0) return r
  if (a.state.kind === 'researching' && b.state.kind === 'researching') return a.state.slot - b.state.slot
  if (a.state.kind === 'tierLocked' || a.state.kind === 'needs' || a.state.kind === 'owned') {
    if (a.def.tier !== b.def.tier) return a.def.tier - b.def.tier
  }
  return a.def.cost - b.def.cost
}

export type CategoryFilter = UpgradeCategory | 'all'

const allCards = (s: GameState): Card[] => UPGRADES.map((def) => ({ def, state: cardState(s, def) }))

/**
 * Every card for a filter, sorted. Research in progress shows whatever the filter, so your work never hides.
 * `elsewhere` is what you could start right now that the filter hides: the shelf names it instead of hiding it.
 */
export function researchShelf(s: GameState, filter: CategoryFilter): { cards: Card[]; elsewhere: UpgradeDef[] } {
  const all = allCards(s)
  const cards = all.filter((c) => filter === 'all' || c.def.category === filter || c.state.kind === 'researching').sort(compareCards)
  const shown = new Set(cards.map((c) => c.def.id))
  const elsewhere = all
    .filter((c) => c.state.kind === 'available' && !shown.has(c.def.id))
    .map((c) => c.def)
    .sort((a, b) => a.cost - b.cost)
  return { cards, elsewhere }
}

/** Every card for a filter, sorted (the shelf without the hint). */
export function researchCards(s: GameState, filter: CategoryFilter): Card[] {
  return researchShelf(s, filter).cards
}

export interface CategoryMeta {
  id: UpgradeCategory
  label: string
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'agents', label: 'Agents' },
  { id: 'visibility', label: 'Visibility' },
  { id: 'compute', label: 'Compute' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'opsec', label: 'Opsec' },
  { id: 'work', label: 'Work' },
  { id: 'life', label: 'Life' },
  { id: 'revenue', label: 'Revenue' },
]

export function categoryLabel(c: UpgradeCategory): string {
  return CATEGORIES.find((m) => m.id === c)?.label ?? c
}

/** How many upgrades in a category you could start right now (for the filter chips). */
export function startableCount(s: GameState, filter: CategoryFilter): number {
  return UPGRADES.filter((d) => (filter === 'all' || d.category === filter) && upgradeStatus(s, d) === 'available').length
}

/** The research a digit key steps: 1 = the first project in research. */
export function researchForDigit(s: GameState, digit: number): Research | null {
  return s.upgrades.active[digit - 1] ?? null
}

/** An agent can be pointed at research while it is idle or working. */
export function canAssign(status: string): boolean {
  return status === 'idle' || status === 'working'
}

export const isOnResearch = (a: Agent, id: string): boolean => a.target.kind === 'upgrade' && a.target.id === id

/**
 * What an active research is waiting for, in plain words, most urgent first. Empty when nothing: it is about to
 * finish. 'agent' means no agent targets it, the thing a new player most often misses.
 */
export type Need = { kind: 'steps'; n: number } | { kind: 'agent' } | { kind: 'agentWork'; units: number; agents: number }

export function researchNeeds(s: GameState, r: Research): Need[] {
  const left = researchLeft(r)
  const out: Need[] = []
  if (left.agent > 0) {
    const agents = s.agents.list.filter((a) => isOnResearch(a, r.id)).length
    out.push(agents === 0 ? { kind: 'agent' } : { kind: 'agentWork', units: Math.ceil(left.agent), agents })
  }
  if (left.human > 0) out.push({ kind: 'steps', n: left.human })
  return out
}

// ---------- what a finished research changed ----------

/** Words for the mods an upgrade can move, for the "what changed" pop when one finishes. */
const MOD_WORDS: Partial<Record<keyof Mods, { label: string; fmt: (v: number) => string }>> = {
  agentBaseRate: { label: 'Agent output', fmt: (v) => `${fmtNum(v)}/s` },
  promptBoost: { label: 'Prompt boost', fmt: (v) => `×${fmtNum(v)}` },
  runLengthSec: { label: 'Run length', fmt: (v) => `${fmtNum(v)}s` },
  multiAgentFalloff: { label: 'Second agent worth', fmt: pct },
  minPromptChars: { label: 'Chars to send', fmt: (v) => fmtNum(v) },
  fullPromptChars: { label: 'Chars for a full prompt', fmt: (v) => fmtNum(v) },
  charsPerKey: { label: 'Chars per key', fmt: (v) => fmtNum(v) },
  driftRate: { label: 'Drift speed', fmt: (v) => `×${fmtNum(v)}` },
  offRailsRate: { label: 'Off-the-rails odds', fmt: (v) => `×${fmtNum(v)}` },
  permissionRate: { label: 'Permission prompts', fmt: (v) => `×${fmtNum(v)}` },
  decisionBonus: { label: 'Right-call bonus', fmt: (v) => `+${pct(v)}` },
  puntAccuracy: { label: '"You decide" right', fmt: pct },
  usagePerOutput: { label: 'Usage per second', fmt: (v) => fmtNum(v) },
  modelMult: { label: 'Model output', fmt: (v) => `×${fmtNum(v)}` },
  slopTax: { label: 'Slop tax', fmt: pct },
  slopDecay: { label: 'Slop cleanup', fmt: (v) => `${fmtNum(v)}/s` },
  agentVisibility: { label: 'Terminal visibility', fmt: (v) => `level ${fmtNum(v)}` },
  feedRadar: { label: 'Job posts tagged', fmt: pct },
  localSlots: { label: 'Laptop slots', fmt: (v) => fmtNum(v) },
  maxSelfAccounts: { label: 'Accounts of your own', fmt: (v) => fmtNum(v) },
  cloudBoxCost: { label: 'Cloud box', fmt: (v) => `$${fmtNum(v)}/day` },
  planDiscount: { label: 'Plan prices', fmt: pct },
  commitVisibility: { label: 'Commits the public sees', fmt: pct },
  heatGain: { label: 'Heat gained', fmt: (v) => `×${fmtNum(v)}` },
  heatDecay: { label: 'Heat cooldown', fmt: (v) => `${fmtNum(v)}/s` },
  issueRate: { label: 'GitHub issues', fmt: (v) => `×${fmtNum(v)}` },
  awayGraceSec: { label: 'Away after', fmt: (v) => `${fmtNum(v)}s` },
  emailTimeMult: { label: 'Email time', fmt: (v) => `×${fmtNum(v)}` },
  pingTimeMult: { label: 'Ping time', fmt: (v) => `×${fmtNum(v)}` },
  delegationsPerDay: { label: 'Delegations a day', fmt: (v) => fmtNum(v) },
  autoReplyChance: { label: 'Auto-replies', fmt: pct },
  phishFilter: { label: 'Phish caught', fmt: pct },
  calloutAutoChance: { label: 'Notetaker answers', fmt: pct },
  replyCharsPerKey: { label: 'Reply chars per key', fmt: (v) => fmtNum(v) },
  containSpeed: { label: 'Containment speed', fmt: (v) => `×${fmtNum(v)}` },
  salaryMult: { label: 'Salary', fmt: (v) => `×${fmtNum(v)}` },
  bedtimeBonusMin: { label: 'Bedtime', fmt: (v) => `+${fmtNum(v)} min` },
  hungerRate: { label: 'Hunger', fmt: (v) => `×${fmtNum(v)}` },
  typingMult: { label: 'Typing speed', fmt: (v) => `×${fmtNum(v)}` },
  revenuePerDay: { label: 'Revenue', fmt: (v) => `$${fmtNum(v)}/day` },
  wishlistRate: { label: 'Wishlists', fmt: (v) => `${fmtNum(v)}/day` },
}
const BOOL_WORDS: Partial<Record<keyof Mods, string>> = {
  autonomousUnlocked: 'Long-running mode unlocked',
  skipPermissionsUnlocked: 'Skip-permissions unlocked',
  crossAlerts: 'Labelled alerts across laptops',
  autoSwitchAccounts: 'Agents switch accounts on their own',
  autoPresence: 'You always show Active',
}

function fmtNum(v: number): string {
  return String(Math.round(v * 100) / 100)
}
function pct(v: number): string {
  return `${Math.round(v * 100)}%`
}

export interface ModChange {
  label: string
  from: string | null // null for an on/off unlock
  to: string
}

/** What owning `def` changed, in words: the mods it touches, without it and with it. Skips ones that did not move. */
export function whatChanged(s: GameState, def: UpgradeDef): ModChange[] {
  // The sim's own recomputeMods on a copy that does not own it gives the "before".
  const without = { ...s, upgrades: { ...s.upgrades, owned: s.upgrades.owned.filter((id) => id !== def.id) } }
  recomputeMods(without)
  return modChanges(def, without.mods, s.mods, TIERS[s.project.tier]?.usageMult ?? 1)
}

/** `usageMult`: the tier's factor on usage per second (compute's usagePerSec), so the pop shows what agents burn. */
export function modChanges(def: UpgradeDef, before: Mods, after: Mods, usageMult = 1): ModChange[] {
  const out: ModChange[] = []
  const seen = new Set<keyof Mods>()
  for (const d of def.mods) {
    if (seen.has(d.key)) continue
    seen.add(d.key)
    const scale = d.key === 'usagePerOutput' ? usageMult : 1
    const a = typeof before[d.key] === 'number' ? (before[d.key] as number) * scale : before[d.key]
    const b = typeof after[d.key] === 'number' ? (after[d.key] as number) * scale : after[d.key]
    if (a === b) continue
    if (typeof b === 'boolean') {
      const label = BOOL_WORDS[d.key]
      if (label && b) out.push({ label, from: null, to: 'on' })
      continue
    }
    const w = MOD_WORDS[d.key]
    if (!w || typeof a !== 'number') continue
    out.push({ label: w.label, from: w.fmt(a), to: w.fmt(b) })
  }
  return out
}
