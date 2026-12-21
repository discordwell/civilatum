// The bench, read off the sim (harness.md 5 to 8; look.md 12): what each sleeve of a strap holds and what its card does
// there, the cards the binder shows, what a key does. Pure: the screen draws these and the tests check them. Every
// change to a harness is an agents action, so a script builds harnesses the same way.
import { FEATURES, TIERS } from '../../builds'
import type { FeatureId } from '../../builds'
import { AGENTS, CARDS, STRAPS, UNLOCKS, cardNotes, compile, unlockStatus, workSec } from '../../sim/systems/agents'
import type { Gauges } from '../../sim/systems/agents/measure'
import type { CardKind, Harness, SlotCard, Stage } from '../../sim/systems/agents/types'
import { complete, featureOpen, riskWord, starsOf } from '../../sim/systems/build'
import { applyDeskAction } from '../../sim/systems/desk/layout'
import type { DeskAction, DeskLayout, DeskState, PaneId, PresetSlot } from '../../sim/systems/desk/types'
import type { Action, GameState } from '../../sim/types'
import { presetActions } from '../desk/fill'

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

/**
 * The four gauges as the bench prints them (Panels Gauges), and the decimals each keeps. Speed keeps two
 * (verify-bench-w3o-r3: at one decimal a Planner, Judge and Builder read "1.0 pts/s" as before, every other gauge the
 * same or worse, while the day came one sooner on 0.994 -> 1.012 pts/s).
 */
export const GAUGE_PLACES = { speed: 2, cost: 2, bugs: 1, hands: 0 } as const
export function gaugeText(
  g: Pick<Gauges, 'perSec' | 'costPerPoint' | 'bugsPer1000' | 'handsPer1000'>,
): Record<keyof typeof GAUGE_PLACES, string> {
  const P = GAUGE_PLACES
  return {
    speed: `${g.perSec.toFixed(P.speed)} pts/s`,
    cost: `$${g.costPerPoint.toFixed(P.cost)} a point`,
    bugs: `${g.bugsPer1000.toFixed(P.bugs)} per 1k pts`,
    hands: `${g.handsPer1000.toFixed(P.hands)} s per 1k pts`,
  }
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

const pct = (x: number): number => Math.round(100 * x)

/**
 * A job's seconds as the bench shows them. `work` is the job's work at this speed, the one figure the terminal's start
 * line also prints (agents workSec); the stages' seconds add up to it. Then what a job averages waiting on a permission
 * prompt's answer, on the Judge's redos and on the Conductor's next ticket (a wait under half a second shows as none),
 * and the total of all of them. Regressions: (verify-shell-w3e-r1) the dry run read BUILD 20 s and BUILD 20 s, then
 * "COOK IT done 50 s", the 10 s waiting on Y/N shown nowhere; (play-w3f) the bench said "A job 90 s", waits included,
 * and the terminal "80 s" for the same job.
 */
export interface JobTime {
  stages: number[]
  work: number
  ask: number
  redo: number
  gap: number
  total: number
}

/** Whole numbers that add up to `total`: each part rounded down, the rest to the largest remainders. */
function wholeParts(parts: readonly number[], total: number): number[] {
  const out = parts.map(Math.floor)
  let missing = total - out.reduce((a, b) => a + b, 0)
  const order = parts.map((_, i) => i).sort((i, j) => parts[j]! - out[j]! - (parts[i]! - out[i]!))
  for (const i of order) {
    if (missing <= 0) break
    out[i]!++
    missing--
  }
  return out
}

export function jobTime(h: Harness, g: Pick<Gauges, 'askSec' | 'redoSec' | 'gapSec'>, fast: boolean): JobTime {
  const speed = fast ? AGENTS.fastSpeed : 1
  const work = Math.round(workSec(h, fast))
  const stages = wholeParts(
    compile(h).map((st) => st.sec / speed),
    work,
  )
  const shown = (x: number): number => (x < 0.5 ? 0 : Math.round(x))
  const [ask, redo, gap] = [shown(g.askSec), shown(g.redoSec), shown(g.gapSec)]
  return { stages, work, ask, redo, gap, total: work + ask + redo + gap }
}

/** The cards that rest a Builder between two (cards.ts compile: a plan, test or judge stage resets tired). */
const RESTS = ['planner', 'tester', 'judge'] as const satisfies readonly CardKind[]

const orList = (names: readonly string[]): string =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`

/**
 * What rests a tired Builder, for this player: the resting cards owned, else the ones for sale, else when the first
 * comes to the shop (play-first10: day 1's note named a Planner, Tester or Judge, none of which a new player has).
 */
export function restLine(s: GameState): string {
  const named = (cards: readonly CardKind[]): string => orList(cards.map((c) => CARDS[c].name))
  const owned = RESTS.filter((c) => s.agents.cards.includes(c))
  if (owned.length > 0) return `A ${named(owned)} between them rests it.`
  const open = RESTS.filter((c) => unlockStatus(s, c) === 'open')
  // Short: the note keeps to one line at the mat's width, or the bench keys under it go under the binder (measured on
  // the page: "A Planner or Tester between them rests it, from CAR GAME (1)." took two).
  if (open.length > 0) return `A ${named(open)} rests it: in the shop.`
  const tierOf = (c: CardKind): number => UNLOCKS.find((u) => u.id === c)!.tier
  const first = Math.min(...RESTS.map(tierOf))
  return `A ${named(RESTS.filter((c) => tierOf(c) === first))} rests it, from ${TIERS[first]!.title}.`
}

/**
 * What the tags on a strap's cards mean, for the ones it shows: a line each under the gauges (play-w3d: "Tired" sat on
 * a card and nothing said what it was). The numbers are the ones the jobs run on. Tired says what the second Builder
 * buys too: one prompt runs both, so a new run's Builder + Builder makes more points a prompt than one Builder
 * (play3-season saw only the tag's cost; verify-bench-w3o-r1 and fix-bench-w3o-r1: for one pair of hands it made more
 * points, income and money than one Builder over a new run's first three days, on 8 of 8 seeds).
 */
export function tagNotes(s: GameState, h: Harness): { tag: string; says: string }[] {
  const stages = compile(h)
  const out: { tag: string; says: string }[] = []
  if (stages.some((st) => st.kind === 'build' && st.tired > 0))
    out.push({
      tag: 'Tired',
      says:
        // No longer than it was before "no extra prompt" joined it: one line at the mat's width at 1280, or the bench
        // keys under it go under the binder (fix-bench-w3o-r1, measured on the page).
        `right after a Builder: ${pct(1 - AGENTS.tired)}% fewer points, ` +
        `${pct(AGENTS.tiredTurn - 1)}% more wrong turns, no extra prompt. ${restLine(s)}`,
    })
  if (stages.some((st) => st.kind === 'build' && st.planned))
    out.push({
      tag: 'Planned',
      says:
        `a Planner before it: ${pct(AGENTS.planPoints - 1)}% more points, ${pct(1 - AGENTS.planBugs)}% fewer bugs, ` +
        `${pct(1 - AGENTS.planTurn)}% fewer wrong turns.`,
    })
  const swarmed = stages.find((st) => st.agents > 1)
  if (swarmed) out.push({ tag: `×${swarmed.agents}`, says: `a Swarm before it runs it as ${swarmed.agents} agents.` })
  return out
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
  | { do: 'typing' } // Type or Mash: this browser's setting (ui/windows/terminal/typing), not the game's
  | { do: 'terminals'; actions: Action[] }

/** The bench's switch keys, each with its cap at its control (play-first10: Fast, Mash and the terminals had none). */
export const BENCH_SWITCH_KEYS = { fast: 'F', typing: 'M', more: '+', fewer: '−' } as const

/**
 * What a key does on the bench (harness.md 8, with Enter kept for Go live as look.md 12 has it): Left and Right pick a
 * sleeve (the head ring is left of the first), Up, Down and Space cycle the cards that fit it, Backspace empties it,
 * Tab goes to the next strap, D runs a dry run, 1 to 4 pick the layout to go live with, F switches Fast and Regular,
 * M Type and Mash, + and - (= and _ too, unshifted) open and close a terminal. Null when not the bench's.
 */
export function benchKey(key: string, shift: boolean, s: GameState, at: BenchAt): BenchIntent | null {
  const hs = s.agents.harnesses
  const h = hs[at.harness]
  if (key === 'Enter') return { do: 'goLive' }
  if (/^[1-4]$/.test(key)) return { do: 'preset', slot: (Number(key) - 1) as PresetSlot }
  if (key === 'd' || key === 'D') return { do: 'dry' }
  if (key === 'f' || key === 'F') return { do: 'act', action: { type: 'agents/fast', on: !s.agents.fast } }
  if (key === 'm' || key === 'M') return { do: 'typing' }
  const terms = s.agents.terminals.length
  if (key === '+' || key === '=') return { do: 'terminals', actions: terminalsTo(s, terms + 1) }
  if (key === '-' || key === '_' || key === '−') return { do: 'terminals', actions: terminalsTo(s, terms - 1) }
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

/**
 * Bring terminals into view that the bench just opened, or that a layout it just put up does not name: each minimized
 * one joins the window of the first terminal in view as a tab, and the pane that had focus keeps it. The desk minimizes
 * a new pane it has no room for, and the usual layouts name only claude 1 (verify-teach-w3g-r1: the bench's lever
 * opened claude 2, and the stream started with it minimized, reachable only through the top bar's "+2"). A terminal a
 * saved layout keeps minimized on purpose is the player's choice and stays.
 */
export function showTerminals(s: GameState, panes: readonly PaneId[]): Action[] {
  const d = s.desk
  const into = d.windows.find((w) => !w.minimized && w.tabs.some((p) => p.startsWith('term:')))
  const hidden = panes.filter((p) => d.windows.some((w) => w.minimized && w.tabs.includes(p)))
  if (!into || hidden.length === 0) return []
  const tabs: Action[] = hidden.map((pane) => ({ type: 'desk/tab', pane, into: into.id }))
  // The terminal dropped in takes the window's front, where its name shows (a tab behind shows only its icon), and the
  // keys with it; keys that were in another window go back there.
  const away = !into.tabs.includes(d.focus)
  return away ? [...tabs, { type: 'desk/focus', pane: d.focus }] : tabs
}

/**
 * Where every window is and what it holds, whatever its id or stacking: what a viewer and the player see. Which tab is
 * in front is not the layout (closing a terminal on the bench brings another tab to the front).
 */
const placesOf = (d: DeskState): string =>
  JSON.stringify([
    d.frame,
    d.windows
      .map((w) => [[...w.tabs].sort().join(), w.rect, w.minimized])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  ])

/**
 * The layout the desk is in now, as a press of its key on the bench leaves it (the layout, then the terminals it
 * leaves out brought into view): null when the desk is in none of them. Going live keeps the desk as it is, so this is
 * the layout the stream opens with (play-first10: all three sessions opened day 2 on yesterday's hand-made desk while
 * "Go live with" lit desk.lastPreset, the last layout picked). Each layout is tried on a copy of the desk.
 */
export function layoutNow(s: GameState): PresetSlot | null {
  const now = placesOf(s.desk)
  for (const [i, layout] of s.desk.presets.entries()) {
    if (!layout) continue
    // As a click or key leaves it, the windows grown into the cells of panes the run lacks (desk/fill.ts), or as the
    // layout alone leaves it (a script's desk/preset, a fixture).
    const picks = presetActions(s.desk, i as PresetSlot)
    for (const tried of picks.length > 1 ? [picks, picks.slice(0, 1)] : [picks]) {
      const desk = structuredClone(s.desk)
      if (tried.some((a) => applyDeskAction(desk, a) !== null)) continue
      const after = { ...s, desk }
      for (const a of showTerminals(after, terminalsLeftOut(after, layout))) applyDeskAction(desk, a as DeskAction)
      if (placesOf(desk) === now) return i as PresetSlot
    }
  }
  return null
}

/** The terminals a layout does not name: the desk put them where it found room, or minimized them. */
export const terminalsLeftOut = (s: GameState, layout: DeskLayout): PaneId[] =>
  s.agents.terminals
    .map((t): PaneId => `term:${t.id}`)
    .filter((p) => !layout.windows.some((w) => w.tabs.includes(p)))

/**
 * What a click on a terminal number does: open terminals until there are `n`, or close idle ones from the last until
 * there are `n`. One always stays, and four is all the desk holds; a busy terminal is not closed.
 */
export function terminalsTo(s: GameState, n: number): Action[] {
  const terms = s.agents.terminals
  const want = Math.max(1, Math.min(4, Math.floor(n)))
  if (want > terms.length) return Array.from({ length: want - terms.length }, () => ({ type: 'agents/open' }) as const)
  const idle = [...terms].reverse().filter((t) => !t.job && !t.auto)
  return idle.slice(0, terms.length - want).map((t) => ({ type: 'agents/close', term: t.id }) as const)
}
