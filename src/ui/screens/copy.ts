// Words the screens use: realism modes, grade remarks, status words, the share line and the morning tip.
// Pure functions of the state.
import { CAUSES } from '../../content/hr'
import { TIERS } from '../../content/tiers'
import { REALISM_RULES } from '../../sim/systems/agents/tuning'
import { ECONOMY, isHangry } from '../../sim/systems/economy'
import { INCIDENT_TUNING } from '../../sim/systems/incident'
import { tipCause } from '../../sim/systems/job'
import { BASE_MODS } from '../../sim/systems/upgrades'
import type { Ending, GameState, IncidentState, Realism } from '../../sim/types'
import { fmtClock } from '../../sim/util'
import type { InputMode } from '../typing/model'
import { timeScaleOf } from '../typing/pace'
import type { WinRecord } from './save'

export interface RealismCopy {
  id: Realism
  key: string
  name: string
  label: string // at most four words
  /** The label typing the words, where it differs: Vibes is "Just mash" or "Just type". */
  typed?: string
  /** How many of ten prompts you type end in a decision card: the rule the sim runs, drawn as ten marks. A card's
   * own run never ends in another card (agents/lifecycle endRun), so the share is of the runs a typed prompt starts. */
  cardsIn10: number
}

const cardsIn10 = (r: Realism) => Math.round(REALISM_RULES[r].cardChance * 10)

// (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard." A mode is its name and a label
// of at most four words; the ten marks under it show how often a prompt ends in a decision.
export const REALISM_COPY: readonly RealismCopy[] = [
  { id: 'vibes', key: '1', name: 'Vibes', label: 'Just mash', typed: 'Just type', cardsIn10: cardsIn10('vibes') },
  { id: 'standard', key: '2', name: 'Standard', label: 'Some real decisions', cardsIn10: cardsIn10('standard') },
  { id: 'staff', key: '3', name: 'Staff Engineer', label: 'A decision every prompt', cardsIn10: cardsIn10('staff') },
]

export function realismCopy(r: Realism): RealismCopy {
  return REALISM_COPY.find((m) => m.id === r) ?? REALISM_COPY[1]!
}

/** A realism mode's label for the input mode picked beside it. */
export function realismLabel(m: RealismCopy, input: InputMode): string {
  return input === 'type' ? (m.typed ?? m.label) : m.label
}

export interface InputCopy {
  id: InputMode
  key: string
  name: string // one word (user, 2026-11-28: "Too many words.")
  past: string // how a run was played: "Standard, typed"
  /** How many times slower the day runs than mashing: 1 for mash. */
  slower: number
}

// (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing--slow the
// game progression down proportionately." Two input modes beside the realism modes, a word each.
export const INPUT_COPY: readonly InputCopy[] = [
  { id: 'mash', key: 'M', name: 'Mash', past: 'mashed', slower: 1 },
  { id: 'type', key: 'T', name: 'Type', past: 'typed', slower: Math.round(10 / timeScaleOf('type')) / 10 },
]

export function inputCopy(m: InputMode): InputCopy {
  return INPUT_COPY.find((c) => c.id === m) ?? INPUT_COPY[0]!
}

/** The realism mode's name, and how it was played when that was typing: "Standard", "Standard (typed)". */
function modeName(realism: Realism, input: InputMode): string {
  const name = realismCopy(realism).name
  return input === 'mash' ? name : `${name} (${inputCopy(input).past})`
}

/** 'C+' -> 'C'. Anything that is not a letter grade reads as no grade yet. */
export function gradeLetter(grade: string): 'A' | 'B' | 'C' | 'D' | 'F' | null {
  const g = grade.trim().charAt(0).toUpperCase()
  return g === 'A' || g === 'B' || g === 'C' || g === 'D' || g === 'F' ? g : null
}

export function gradeTone(grade: string): 'good' | 'warn' | 'bad' | 'neutral' {
  const g = gradeLetter(grade)
  return g === 'A' || g === 'B' ? 'good' : g === 'C' ? 'warn' : g === 'D' || g === 'F' ? 'bad' : 'neutral'
}

const GRADE_REMARK: Record<'A' | 'B' | 'C' | 'D' | 'F', string> = {
  A: 'Your boss used the word "dependable." Out loud. Bonus approved.',
  B: 'Solid. Nobody asked where you were. Small bonus.',
  C: 'This falls short. Your boss sighed in a way that felt specific.',
  D: 'Your boss booked a "quick sync." Job security took a hit.',
  F: 'HR placed a calendar hold called "Conversation." Job security took a big hit.',
}

export function gradeRemark(grade: string): string {
  const g = gradeLetter(grade)
  return g ? GRADE_REMARK[g] : 'No review yet. Day one. Optimism is high.'
}

export function securityWord(security: number): string {
  return security >= 70 ? 'Solid' : security >= 45 ? 'Shaky' : security >= 20 ? 'Precarious' : 'Clinging on'
}

const HEAT_WORDS = ['Nobody is looking', 'Group chats', 'Pundits', 'Front page', 'Congress']
export function heatWord(stage: number): string {
  return HEAT_WORDS[Math.max(0, Math.min(HEAT_WORDS.length - 1, Math.round(stage)))]!
}

/** The breach meter's status word, shown once the hackers are in. Stage 0 is them inside and quiet, which a bare
 * "Stage 0" next to 0% never said. */
export function breachWord(inc: Pick<IncidentState, 'stage' | 'publicKnown'>): string {
  return (inc.stage <= 0 ? 'Hackers in' : `Stage ${inc.stage}`) + (inc.publicKnown ? ', public' : '')
}

/** Tier bar widths: every tier bar shows that later tiers take longer (art rule 7). */
export const TIER_WEIGHTS = [3, 5, 8, 12, 17, 23, 30]

/** 'Medieval Era' for a tier, clamped to the table. */
export function eraOf(tier: number): string {
  return TIERS[Math.max(0, Math.min(TIERS.length - 1, tier))]!.era
}

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** The ending's line about this mode's record: only what is true, and only a record this browser kept; none without one. */
export function bestText(realism: Realism, runDays: number, record: WinRecord | null, bestDays: number | undefined, input: InputMode = 'mash'): string {
  const mode = modeName(realism, input)
  switch (record?.kind) {
    case 'first':
      return `Your first ship on ${mode}. That is the record now.`
    case 'faster':
      return `New fastest ship on ${mode}. The old record was ${days(record.prevDays)}.`
    case 'tied':
      return `Ties your fastest on ${mode}: ${days(record.days)}. The record stands.`
    case 'slower':
      return `Your fastest on ${mode} is still ${days(record.days)}. This run took ${days(runDays)}.`
    case 'unsaved':
      return 'This browser keeps no records.'
  }
  if (bestDays) return `Your fastest ship on ${mode} is ${days(bestDays)}.`
  return '' // no record to speak of, so no line
}

/** The title's Continue button, and the screen it opens. */
export function continueCopy(info: { day: number; phase: 'brief' | 'summary' }): { button: string; opens: string } {
  return info.phase === 'summary'
    ? { button: `Continue night ${info.day}`, opens: `Opens the day ${info.day} night report` }
    : { button: `Continue day ${info.day}`, opens: `Opens the day ${info.day} morning brief` }
}

/**
 * The title's two buttons with a save: Continue plays on in the save's input mode, whatever is picked, and New run
 * starts in the picked one. When the two differ, each names its mode, so Enter after picking the other is no surprise:
 * "Continue mashed" (the note under it still says which day it opens), "New typed run on Standard".
 */
export function goButtons(info: { day: number; phase: 'brief' | 'summary'; input: InputMode }, picked: InputMode, realism: Realism): { resume: string; fresh: string } {
  const name = realismCopy(realism).name
  if (info.input === picked) return { resume: continueCopy(info).button, fresh: `New run on ${name}` }
  return { resume: `Continue ${inputCopy(info.input).past}`, fresh: `New ${inputCopy(picked).past} run on ${name}` }
}

/** Where the game lives. The trailing slash matters: hosts that serve index.html at the bare path without
 * redirecting break its relative asset URLs, and the page comes up blank. */
export const GAME_URL = 'discordwell.com/civilatum/'

/** The line a player pastes into a group chat. Keep "I shipped Civilatum in N days without getting fired". */
export function shareLine(ending: Ending, realism: Realism, tier: number, input: InputMode = 'mash'): string {
  const mode = modeName(realism, input)
  const era = eraOf(tier)
  switch (ending.kind) {
    case 'won':
      return `I shipped Civilatum in ${days(ending.days)} without getting fired. ${mode} mode${ending.rank ? `, rank ${ending.rank}` : ''}. ${GAME_URL}`
    case 'fired':
      return `I got fired on day ${ending.days} of vibe-coding Civilatum on government time. It made it to the ${era}. ${GAME_URL}`
    case 'breach':
      return `The hackers took the whole bureau on day ${ending.days} while I vibe-coded Civilatum. It made it to the ${era}. ${GAME_URL}`
    case 'broke':
      return `I went broke on day ${ending.days} paying for Claude to build Civilatum. It made it to the ${era}. ${GAME_URL}`
  }
}

interface Tip {
  when?: (s: GameState) => boolean
  text: string // at most nine words
  urgent?: boolean // about this morning's trouble: the first urgent tip that fits wins outright
}

const HACKERS_AT = fmtClock(INCIDENT_TUNING.startMinute).replace(':00 ', ' ')

const hungry = (s: GameState) => s.economy.hunger < ECONOMY.hangryBelow + 15
const fridgeEmpty = (s: GameState) => !Object.values(s.economy.fridge).some((n) => n > 0)

// (user, 2026-11-28) "Too many words." The brief keeps one tip, at most nine words.
// Urgent tips are in order of urgency and the first that fits wins. Otherwise the day number picks among the
// general tips that fit, so a tip holds for the morning.
export const TIPS: readonly Tip[] = [
  // (user, 2026-11-27) The lock, in one line on the first morning, where the brief once explained the two laptops.
  { urgent: true, when: (s) => s.clock.day === 1 && !s.mods.autoPresence, text: `Leave work ${BASE_MODS.awayGraceSec} s and it locks.` },
  {
    urgent: true,
    when: (s) => s.clock.day === INCIDENT_TUNING.startDay && !s.incident.active,
    text: `Hackers arrive today around ${HACKERS_AT}. Watch the SOC.`,
  },
  { urgent: true, when: (s) => s.job.security < 40, text: 'Job security is low. Answer pings before prompts.' },
  { urgent: true, when: (s) => s.incident.nodes.some((n) => n.state === 'compromised'), text: 'Compromised systems drain job security. Contain first.' },
  // Below the hangry line typing slows down: the tip says so, since the hunger number alone does not.
  // (user, 2026-12-06) Groceries only at the bodega; Hungr only while hangry (a click on the HUD's Hungr, up top).
  { urgent: true, when: (s) => isHangry(s) && fridgeEmpty(s), text: 'Starving, fridge empty. Click Hungr up top.' },
  { urgent: true, when: (s) => isHangry(s), text: 'Starving: typing is slow. Eat from the fridge.' },
  { urgent: true, when: (s) => hungry(s) && fridgeEmpty(s), text: 'Hungry, fridge empty. The bodega is out front.' },
  { urgent: true, when: (s) => hungry(s), text: 'Getting hungry. The fridge is one arrow key away.' },
  { urgent: true, when: (s) => s.job.heat >= 60, text: 'Heat is high. Code after 5, or research opsec.' },
  { urgent: true, when: (s) => s.economy.money < 120, text: 'Money is tight. Cloud boxes bill at day end.' },
  { urgent: true, when: (s) => s.project.slop >= 40, text: 'Slop taxes everything. Point an agent at refactor.' },

  { when: (s) => s.realism === 'staff', text: 'Staff Engineer: the answer is always in the card.' },
  { text: 'Left: the job. Right: the dream. Down: snacks.' },
  // (user, 2026-11-30) "if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck than if I had
  // written twice as much in my initial prompt."
  { text: 'Short prompts go nearly as far as long ones.' },
  { text: 'Wrong turn? A short prompt steers it back.' },
  { text: 'Each message makes a busy agent re-read its context.' },
  { text: `Agents on one job: the third makes ${Math.round(BASE_MODS.multiAgentFalloff ** 2 * 100)}%.` },
  // The feed is noise with signal in it, not an early alert (user, 2026-11-27).
  { text: 'News about your bureau hides in the feed.' },
  // (user, 2026-11-27) "[the feed] has the advantage that you don't have to get up and get back in."
  { when: (s) => !s.mods.autoPresence, text: 'Work locked? The feed still has news.' },
  { text: 'Meetings only need you when your name is called.' },
]

/** The morning's one tip. While the job is not going well it is about the job, before the hackers or anything else. */
export function morningTip(s: GameState): string {
  const cause = tipCause(s)
  if (cause) return CAUSES[cause].tip
  const urgent = TIPS.find((t) => t.urgent && t.when?.(s))
  if (urgent) return urgent.text
  const pool = TIPS.filter((t) => !t.urgent && (t.when?.(s) ?? true))
  return pool[(s.clock.day - 1) % pool.length]!.text
}
