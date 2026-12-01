// The project: the game you are building. Agent output becomes progress after the slop tax, progress climbs
// the tiers in content/tiers.ts, and reaching the final tier wins the run. Output that lands in the repo
// during work hours is public commits unless opsec hides it; screenshots and research bring wishlists,
// and from Closed Beta the game earns money every night.
import { SIM_MIN_PER_SEC } from '../../types'
import type { Agent, DaySummary, GameState, System } from '../../types'
import type { TierDef } from '../../../content/types'
import { DEV_HANDLE, FINAL_TIER, TIERS } from '../../../content/tiers'
import { WON_ENDINGS, rankFor } from '../../../content/endings'
import { canUse, clamp, emit, endGame, isWorkHours, toast } from '../../util'
import { earn } from '../economy'
import { adjustHeat } from '../job'
import { addPost } from '../feed'
import { pickEnding } from './endings'

export { pickEnding } from './endings'

export const PROJECT_TUNING = {
  outputReportSec: 1, // output is reported in 'output' events this often
  revenueMinTier: 4, // Civilatum earns nothing before this tier
  wishlistPayout: 0.15, // dollars each wishlist brings in per night, from revenueMinTier
  screenshotWishlists: [0, 25, 60, 150, 400, 1000, 0], // wishlists a screenshot of each tier brings
  screenshotHeat: 4, // heat a posted screenshot adds (before mods.heatGain)
  slopNoteAt: 10, // the day summary warns about slop from this level
}

// The functions below take amounts from other units. A non-finite amount is a bug upstream; it is dropped
// so it cannot make progress NaN for the rest of the run.

export function tierDef(tier: number): TierDef {
  return TIERS[clamp(tier, 0, FINAL_TIER)]!
}

/** Output units still needed for the next tier. */
export function tierNeed(s: GameState): number {
  return TIERS[s.project.tier]?.need ?? 0
}

/** Share of positive output that survives the slop tax right now. */
export function slopKeep(s: GameState): number {
  return Math.max(0, 1 - s.mods.slopTax * (s.project.slop / 100))
}

/** Agent output landed in the repo as commits: public during work hours, scaled by mods.commitVisibility. */
export function recordCommits(s: GameState, units: number): void {
  if (!Number.isFinite(units) || units <= 0) return
  const batch = s.project.outputBatch
  batch.units += units
  if (isWorkHours(s)) batch.visible += units * s.mods.commitVisibility
}

/** An agent produced `units` of work on the game this tick. Negative units are slop. */
export function addOutput(s: GameState, units: number, _agent: Agent | null): void {
  if (!Number.isFinite(units) || units === 0 || s.project.tier >= FINAL_TIER) return
  recordCommits(s, Math.abs(units)) // a drifting agent's slop is still pushed
  if (units < 0) return addSlop(s, -units)
  const p = s.project
  const kept = units * slopKeep(s)
  p.progress += kept
  p.totalOutput += kept
  p.outputToday += kept
  climbTiers(s)
}

export function addSlop(s: GameState, amount: number): void {
  if (!Number.isFinite(amount)) return
  s.project.slop = clamp(s.project.slop + amount, 0, 100)
}

/** An agent spent `units` refactoring: each unit removes one point of slop. */
export function cleanSlop(s: GameState, units: number): void {
  if (!Number.isFinite(units) || units <= 0) return
  recordCommits(s, units)
  addSlop(s, -units)
}

/** Progress destroyed (a reset, an off-the-rails agent, a bug fix). Never drops a tier. */
export function loseProgress(s: GameState, units: number): void {
  if (!Number.isFinite(units)) return
  const lost = clamp(units, 0, s.project.progress)
  s.project.progress -= lost
  s.project.lostToday += lost
}

/** You can post one screenshot per tier reached, of the tier you are at. */
export function canPostScreenshot(s: GameState): boolean {
  return s.project.tier > s.project.lastScreenshotTier
}

/** What Civilatum will earn at the end of today, at the current tier, wishlists and mods. */
export function revenueTonight(s: GameState): number {
  if (s.project.tier < PROJECT_TUNING.revenueMinTier) return 0
  return Math.round(s.mods.revenuePerDay + s.project.wishlists * PROJECT_TUNING.wishlistPayout)
}

function climbTiers(s: GameState): void {
  const p = s.project
  while (p.tier < FINAL_TIER && p.progress >= tierNeed(s)) {
    p.progress -= tierNeed(s)
    const from = tierDef(p.tier)
    p.tier += 1
    const to = tierDef(p.tier)
    p.tierHistory.push({ tier: p.tier, day: s.clock.day, minute: s.clock.minute })
    emit(s, { type: 'tierUp', tier: p.tier })
    const longer = to.bedtimeBonusMin - from.bedtimeBonusMin
    toast(s, `${to.era} reached: ${to.name}.${longer > 0 ? ` Tonight just got ${longer} minutes longer.` : ''}`, 'hype', 'home')
    if (p.tier === PROJECT_TUNING.revenueMinTier) toast(s, 'Civilatum can make money now. Strangers will pay for this.', 'hype', 'home')
    // The one place the game says the codebase got big (content/tiers.ts usageMult and turnMult): Closed Beta's 5x
    // usage and twice the wrong turns.
    const bigger = [
      to.usageMult > from.usageMult ? `burns ${to.usageMult}x the usage` : '',
      to.turnMult > from.turnMult ? `takes wrong turns ${to.turnMult}x as often` : '',
    ].filter(Boolean)
    if (bigger.length > 0) toast(s, `The codebase is big now: every agent ${bigger.join(' and ')}.`, 'bad', 'home')
  }
  if (p.tier >= FINAL_TIER) {
    p.progress = 0
    const ending = pickEnding(s, WON_ENDINGS)
    endGame(s, 'won', ending.title, ending.text, rankFor(s.clock.day))
  }
}

function addWishlists(s: GameState, n: number): void {
  s.project.wishlists += n
  s.project.wishlistsToday += n
}

function postScreenshot(s: GameState): void {
  const p = s.project
  if (!canPostScreenshot(s)) {
    toast(s, p.tier === 0 ? 'Nothing to screenshot yet. Reach the next tier first.' : 'You already posted this tier. Reach the next one first.', 'info', 'home')
    return
  }
  const gain = PROJECT_TUNING.screenshotWishlists[p.tier] ?? 0
  const tier = tierDef(p.tier)
  p.lastScreenshotTier = p.tier
  p.screenshotsToday += 1
  addWishlists(s, gain)
  addPost(s, { ...DEV_HANDLE, text: `Civilatum devlog: ${tier.name}. ${tier.previewNote}`, category: 'hype' })
  adjustHeat(s, PROJECT_TUNING.screenshotHeat, 'Posted a Civilatum screenshot')
  emit(s, { type: 'screenshotPosted', tier: p.tier })
  toast(s, `Screenshot of ${tier.name} posted. +${gain} wishlists.`, 'hype', 'home')
}

/** Report batched output: the public share and the hidden rest, as separate events. */
function reportOutput(s: GameState): void {
  const batch = s.project.outputBatch
  const hidden = batch.units - batch.visible
  if (batch.visible > 1e-9) emit(s, { type: 'output', units: batch.visible, visible: true })
  if (hidden > 1e-9) emit(s, { type: 'output', units: hidden, visible: false })
  batch.units = 0
  batch.visible = 0
}

function payRevenue(s: GameState, summary: DaySummary): void {
  const amount = revenueTonight(s)
  if (amount <= 0) return
  s.project.revenueToday += amount
  earn(s, amount, 'Civilatum sales')
  summary.money.push({ label: 'Civilatum sales', amount, tone: 'good' })
}

function summaryNotes(s: GameState, summary: DaySummary): void {
  const p = s.project
  const notes = summary.notes
  summary.progressGained = p.outputToday
  summary.tier = p.tier
  notes.push(p.outputToday > 0 ? { label: `Civilatum: +${Math.round(p.outputToday)} progress`, tone: 'good' } : { label: 'No progress on Civilatum today', tone: 'neutral' })
  for (const h of p.tierHistory) {
    if (h.day === s.clock.day) notes.push({ label: `Reached the ${tierDef(h.tier).era}: ${tierDef(h.tier).name}`, tone: 'good' })
  }
  if (p.tier < FINAL_TIER) notes.push({ label: `Next: ${tierDef(p.tier + 1).name}, ${Math.ceil(tierNeed(s) - p.progress)} progress to go`, tone: 'neutral' })
  if (p.lostToday >= 1) notes.push({ label: `Lost ${Math.round(p.lostToday)} progress to rollbacks and fixes`, tone: 'bad' })
  if (p.slop >= PROJECT_TUNING.slopNoteAt) notes.push({ label: `Slop at ${Math.round(p.slop)}%: agents keep only ${Math.round(slopKeep(s) * 100)}% of their output`, tone: 'bad' })
  if (p.wishlists >= 1) notes.push({ label: `Wishlists: ${Math.floor(p.wishlists)} (+${Math.floor(p.wishlistsToday)} today)`, tone: p.wishlistsToday >= 1 ? 'good' : 'neutral' })
}

export const projectSystem: System = {
  id: 'project',
  init(s) {
    s.project = {
      tier: 0,
      progress: 0,
      slop: 0,
      totalOutput: 0,
      outputToday: 0,
      wishlists: 0,
      revenueToday: 0,
      tierHistory: [],
      screenshotsToday: 0,
      wishlistsToday: 0,
      lostToday: 0,
      lastScreenshotTier: 0,
      outputBatch: { units: 0, visible: 0, reportIn: PROJECT_TUNING.outputReportSec },
    }
  },
  onDayStart(s) {
    const p = s.project
    p.outputToday = 0
    p.screenshotsToday = 0
    p.revenueToday = 0
    p.wishlistsToday = 0
    p.lostToday = 0
  },
  tick(s, dt) {
    const p = s.project
    if (s.mods.slopDecay > 0) p.slop = clamp(p.slop - s.mods.slopDecay * dt, 0, 100)
    if (s.mods.wishlistRate > 0) addWishlists(s, (s.mods.wishlistRate * dt * SIM_MIN_PER_SEC) / 60) // rate is per in-game hour
    p.outputBatch.reportIn -= dt
    if (p.outputBatch.reportIn <= 1e-9) {
      reportOutput(s)
      p.outputBatch.reportIn = Math.max(dt / 2, p.outputBatch.reportIn + PROJECT_TUNING.outputReportSec)
    }
  },
  handle(s, a) {
    if (a.type !== 'feed/postScreenshot') return false
    if (canUse(s, 'home')) postScreenshot(s)
    return true
  },
  onDayEnd(s, summary) {
    reportOutput(s)
    payRevenue(s, summary)
    summaryNotes(s, summary)
  },
}
