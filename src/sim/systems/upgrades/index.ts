// Research: buy an upgrade, give it your attention on the Research tab and an agent's output, and it becomes
// owned. Owned upgrades are the only source of state.mods (recomputeMods); other systems read mods, never this list.
import type { DaySummary, GameState, Mods, Research, System, UpgradeDef } from '../../types'
import { UPGRADES } from '../../../content/upgrades'
import { TIERS } from '../../../content/tiers'
import { canUse, emit, toast } from '../../util'
import { spend } from '../economy'
import { recordCommits } from '../project'

export const RESEARCH_TUNING = {
  maxActive: 3, // upgrades in research at once
  stepCooldownSec: 1.2, // between two clicks of your attention on the same research
}

export const BASE_MODS: Mods = {
  agentBaseRate: 1,
  promptBoost: 1,
  runLengthSec: 22,
  multiAgentFalloff: 0.6,
  minPromptChars: 24,
  fullPromptChars: 90,
  charsPerKey: 3,
  autonomousUnlocked: false,
  driftRate: 1,
  driftFloor: -0.8,
  offRailsRate: 1,
  permissionRate: 1,
  skipPermissionsUnlocked: false,
  decisionBonus: 0.75,
  puntAccuracy: 0.4,
  usagePerOutput: 1,
  modelMult: 1,
  slopTax: 0.6,
  slopDecay: 0,
  agentVisibility: 0,
  crossAlerts: false,
  feedRadar: 0,
  localSlots: 2,
  maxSelfAccounts: 1,
  autoSwitchAccounts: false,
  cloudBoxCost: 30,
  planDiscount: 1,
  commitVisibility: 1,
  heatGain: 1,
  heatDecay: 0.01,
  issueRate: 1,
  awayGraceSec: 25,
  autoPresence: false,
  emailTimeMult: 1,
  pingTimeMult: 1,
  delegationsPerDay: 1,
  autoReplyChance: 0,
  phishFilter: 0,
  calloutAutoChance: 0,
  replyCharsPerKey: 4,
  workLoad: 1,
  probeRate: 1,
  containSpeed: 1,
  salaryMult: 1,
  bedtimeBonusMin: 0,
  hungerRate: 1,
  typingMult: 1,
  dropInRate: 1,
  revenuePerDay: 0,
  wishlistRate: 0,
}

type NumericMod = { [K in keyof Mods]: Mods[K] extends number ? K : never }[keyof Mods]

// Bounds that stacked upgrades may not push a mod past.
const MOD_LIMITS: Partial<Record<NumericMod, readonly [number, number]>> = {
  multiAgentFalloff: [0, 0.95],
  puntAccuracy: [0, 0.95],
  autoReplyChance: [0, 0.9],
  phishFilter: [0, 0.95],
  calloutAutoChance: [0, 0.9],
  feedRadar: [0, 1],
  commitVisibility: [0, 1],
  slopTax: [0, 1],
  agentVisibility: [0, 3],
  driftFloor: [-1, 0.5], // above zero, a drifting agent coasts on instead of making slop
}

export function upgradeDef(id: string): UpgradeDef | undefined {
  return UPGRADES.find((u) => u.id === id)
}
export function isOwned(s: GameState, id: string): boolean {
  return s.upgrades.owned.includes(id)
}
export function researchOf(s: GameState, id: string): Research | undefined {
  return s.upgrades.active.find((r) => r.id === id)
}

/**
 * Where an upgrade stands for the player right now, in the order the checks apply.
 * Only 'available' can be bought.
 */
export type UpgradeStatus = 'owned' | 'researching' | 'tierLocked' | 'missingRequires' | 'queueFull' | 'unaffordable' | 'available'

export function upgradeStatus(s: GameState, def: UpgradeDef): UpgradeStatus {
  if (isOwned(s, def.id)) return 'owned'
  if (researchOf(s, def.id)) return 'researching'
  if (s.project.tier < def.tier) return 'tierLocked'
  if (!def.requires.every((id) => isOwned(s, id))) return 'missingRequires'
  if (s.upgrades.active.length >= RESEARCH_TUNING.maxActive) return 'queueFull'
  if (s.economy.money < def.cost) return 'unaffordable'
  return 'available'
}

const REFUSAL: Record<Exclude<UpgradeStatus, 'available'>, (def: UpgradeDef) => string> = {
  owned: (d) => `${d.name} is already yours.`,
  researching: (d) => `${d.name} is already in research.`,
  tierLocked: (d) => `${d.name} unlocks in the ${TIERS[d.tier]?.era ?? `tier ${d.tier}`}.`,
  missingRequires: (d) => `${d.name} needs ${d.requires.map((id) => upgradeDef(id)?.name ?? id).join(' and ')} first.`,
  queueFull: () => `${RESEARCH_TUNING.maxActive} projects in research already. Finish one first.`,
  unaffordable: (d) => `${d.name} costs $${d.cost}. You cannot afford it.`,
}

/** What an active research still needs. */
export function researchLeft(r: Research): { human: number; agent: number } {
  const def = upgradeDef(r.id)
  if (!def) return { human: 0, agent: 0 }
  return { human: Math.max(0, def.humanSteps - r.humanDone), agent: Math.max(0, def.agentWork - r.agentDone) }
}

/**
 * Rebuild state.mods from BASE_MODS and every owned upgrade. Call after ownership changes.
 * Effects stack the same whatever order you researched them in: every 'set' first (a number is raised to at
 * least that level, a boolean takes the value), then every 'add', then every 'mul', then MOD_LIMITS.
 */
export function recomputeMods(s: GameState): void {
  const mods: Mods = { ...BASE_MODS }
  const deltas = s.upgrades.owned.flatMap((id) => upgradeDef(id)?.mods ?? [])
  const out = mods as unknown as Record<string, number | boolean>
  for (const op of ['set', 'add', 'mul'] as const) {
    for (const d of deltas) {
      if (d.op !== op) continue
      const cur = out[d.key]
      if (typeof cur === 'boolean' || typeof d.value === 'boolean') {
        if (op === 'set') out[d.key] = d.value
        continue
      }
      if (typeof cur !== 'number') continue
      out[d.key] = op === 'set' ? Math.max(cur, d.value) : op === 'add' ? cur + d.value : cur * d.value
    }
  }
  for (const [key, [lo, hi]] of Object.entries(MOD_LIMITS) as [NumericMod, readonly [number, number]][]) {
    mods[key] = Math.min(hi, Math.max(lo, mods[key]))
  }
  s.mods = mods
}

/** An agent spends output on an upgrade in research. Returns the units the research absorbed. */
export function contributeAgentWork(s: GameState, id: string, units: number): number {
  const r = researchOf(s, id)
  if (!r || !Number.isFinite(units) || units <= 0) return 0 // NaN work from a buggy caller must not finish research
  const used = Math.min(units, researchLeft(r).agent)
  if (used <= 0) return 0
  r.agentDone += used
  recordCommits(s, used) // research work lands in the repo like any other commit
  completeIfDone(s, r)
  return used
}

function completeIfDone(s: GameState, r: Research): void {
  const left = researchLeft(r)
  if (left.human > 0 || left.agent > 0) return
  const def = upgradeDef(r.id)!
  s.upgrades.active = s.upgrades.active.filter((x) => x !== r)
  s.upgrades.owned.push(r.id)
  s.upgrades.doneToday.push(r.id)
  recomputeMods(s)
  emit(s, { type: 'upgradeDone', id: r.id })
  toast(s, `${def.name} done. ${def.effect}`, 'good', 'home')
}

function buy(s: GameState, id: string): void {
  const def = upgradeDef(id)
  if (!def) return
  const status = upgradeStatus(s, def)
  if (status !== 'available') return toast(s, REFUSAL[status](def), 'bad', 'home')
  if (!spend(s, def.cost, `Research: ${def.name}`)) return toast(s, REFUSAL.unaffordable(def), 'bad', 'home')
  s.upgrades.active.push({ id, humanDone: 0, agentDone: 0, cooldown: 0 })
  toast(s, `Researching ${def.name}. It needs ${def.humanSteps} clicks from you and ${def.agentWork} units from an agent.`, 'info', 'home')
}

/** One click of your own attention. Only lands on the Research tab, and once per cooldown. */
function stepResearch(s: GameState, id: string): void {
  if (s.player.homeTab !== 'research') return
  const r = researchOf(s, id)
  if (!r || r.cooldown > 0 || researchLeft(r).human <= 0) return
  r.humanDone += 1
  r.cooldown = RESEARCH_TUNING.stepCooldownSec
  completeIfDone(s, r)
}

function daySummaryLines(s: GameState, summary: DaySummary): void {
  const names = (ids: string[]) => ids.map((id) => upgradeDef(id)?.name ?? id).join(', ')
  if (s.upgrades.doneToday.length > 0) summary.notes.push({ label: `Research done: ${names(s.upgrades.doneToday)}`, tone: 'good' })
  if (s.upgrades.active.length > 0) summary.notes.push({ label: `Still in research: ${names(s.upgrades.active.map((r) => r.id))}`, tone: 'neutral' })
}

export const upgradesSystem: System = {
  id: 'upgrades',
  init(s) {
    s.upgrades = { owned: [], active: [], doneToday: [] }
    recomputeMods(s)
  },
  onDayStart(s) {
    s.upgrades.doneToday = []
  },
  tick(s, dt) {
    // The epsilon keeps a 1.2 s cooldown at 12 ticks of 0.1 s instead of 13 from float drift.
    for (const r of s.upgrades.active) if (r.cooldown > 0) r.cooldown = r.cooldown - dt > 1e-9 ? r.cooldown - dt : 0
  },
  handle(s, a) {
    if (a.type !== 'upgrades/buy' && a.type !== 'upgrades/step') return false
    if (!canUse(s, 'home')) return true
    if (a.type === 'upgrades/buy') buy(s, a.id)
    else stepResearch(s, a.id)
    return true
  },
  onEvent(s, ev) {
    if (ev.type !== 'tierUp') return
    const unlocked = UPGRADES.filter((u) => u.tier === ev.tier).length
    if (unlocked > 0) toast(s, `${unlocked} new research project${unlocked === 1 ? '' : 's'} unlocked.`, 'info', 'home')
  },
  onDayEnd(s, summary) {
    daySummaryLines(s, summary)
  },
}
