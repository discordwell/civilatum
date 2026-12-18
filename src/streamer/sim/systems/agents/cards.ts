// The cards and how a harness turns into a job's stages (harness.md 3 and 5). Pure: the bench's gauges, the job that
// runs it and the tests all read the same compile().
import type { CardKind, Harness, SlotCard, SpellWord, Stage, StrapId } from './types'
import { AGENTS, STRAPS } from './tuning'

/** What each card's sleeve says: its rule in eight words or fewer (harness.md 3). */
export const CARDS: Record<CardKind, { name: string; rule: string }> = {
  builder: { name: 'Builder', rule: 'Builds. Fixes known bugs first.' },
  planner: { name: 'Planner', rule: 'Every builder after it: half the bugs.' },
  tester: { name: 'Tester', rule: 'Runs tests. Finds logic bugs.' },
  judge: { name: 'Judge', rule: 'Grades the work. Sends junk back.' },
  swarm: { name: 'Swarm', rule: 'The next card runs as three.' },
  conductor: { name: 'Conductor', rule: 'Takes the next ticket. Forever.' },
}

export const SPELLS: readonly SpellWord[] = [
  'COOK IT',
  'LET HIM COOK',
  'SWARM IT',
  'CRANK IT',
  'LOCK IN',
  'FIX IT',
  'DO THE THING',
  'GO GO GO',
]

/**
 * Each spell word's preset: the cards it stands for, filled at the bench as far as the cards owned and the strap
 * allow. A head ring entry is the Conductor. COOK IT is harness.md's PSBTB, FIX IT its tester-then-builder.
 */
export const SPELL_PRESETS: Record<SpellWord, { head: boolean; cards: SlotCard[] }> = {
  'COOK IT': { head: false, cards: ['planner', 'swarm', 'builder', 'tester', 'builder'] },
  'LET HIM COOK': { head: true, cards: ['planner', 'builder', 'tester', 'builder'] },
  'SWARM IT': { head: false, cards: ['swarm', 'builder'] },
  'CRANK IT': { head: false, cards: ['swarm', 'swarm', 'builder'] },
  'LOCK IN': { head: false, cards: ['planner', 'builder'] },
  'FIX IT': { head: false, cards: ['tester', 'builder'] },
  'DO THE THING': { head: false, cards: ['planner', 'builder', 'judge'] },
  'GO GO GO': { head: false, cards: ['builder', 'builder'] },
}

/** A harness filled from its spell's preset with what is owned, cut to the strap's sleeves. */
export function presetHarness(spell: SpellWord, owned: readonly CardKind[], strap: StrapId): Harness {
  const p = SPELL_PRESETS[spell]
  const n = STRAPS[strap].slots
  const cards = p.cards.filter((c) => owned.includes(c)).slice(0, n)
  if (!cards.includes('builder')) cards.splice(Math.min(cards.length, n - 1), 1, 'builder')
  const slots: (SlotCard | null)[] = [...cards, ...Array<null>(n).fill(null)].slice(0, n)
  return { spell, head: p.head && STRAPS[strap].head && owned.includes('conductor'), slots }
}

/** What agent i (from 0) of a stage adds, in lone builders: n agents together make n^swarmExp (tuning.ts). */
export const agentShare = (i: number): number => (i + 1) ** AGENTS.swarmExp - i ** AGENTS.swarmExp

/** The raw prompt, "just do it": one Builder. */
export const RAW: Harness = { spell: 'COOK IT', head: false, slots: ['builder'] }

/**
 * The stages a harness runs, left to right (harness.md 3's order rules): a Swarm runs the next card as three (two
 * Swarms as nine); a Planner helps every Builder to its right; a Builder straight after a Builder is tired; a Tester or
 * Judge refreshes the next Builder. A second Planner and a Swarm at the end change nothing, and still run.
 */
export function compile(h: Harness): Stage[] {
  const out: Stage[] = []
  let n = 1
  let planned = false
  let tired = 0
  for (const card of h.slots) {
    if (!card) continue
    if (card === 'swarm') {
      n *= AGENTS.swarmN
      continue
    }
    switch (card) {
      case 'planner':
        out.push({ kind: 'plan', agents: n, sec: AGENTS.stageSec.plan, planned, tired: 0 })
        planned = true
        tired = 0
        break
      case 'builder':
        out.push({ kind: 'build', agents: n, sec: AGENTS.stageSec.build, planned, tired })
        tired++
        break
      case 'tester':
        out.push({ kind: 'test', agents: n, sec: AGENTS.stageSec.test, planned, tired: 0 })
        tired = 0
        break
      case 'judge':
        out.push({ kind: 'judge', agents: n, sec: AGENTS.stageSec.judge, planned, tired: 0 })
        tired = 0
        break
    }
    n = 1
  }
  return out
}

/**
 * A job's work seconds at this speed: its stages' work, before any wait on the player (a permission prompt's answer),
 * a Judge's redo or a slam. The terminal's start line ("80 s") and the bench's "A job" read this one figure.
 * Regression (play-w3f): the bench said "A job 90 s", the average waits included, and the terminal "80 s".
 */
export const workSec = (h: Harness, fast: boolean): number =>
  compile(h).reduce((a, st) => a + st.sec, 0) / (fast ? AGENTS.fastSpeed : 1)

/** What a harness needs to run: at least one Builder (harness.md 3). */
export const runnable = (h: Harness): boolean => compile(h).some((st) => st.kind === 'build')

/** The most agents any of its stages asks for: the bench says "needs 9 agents". */
export const peakAgents = (h: Harness): number => Math.max(1, ...compile(h).map((st) => st.agents))

/**
 * Whether a harness's jobs coordinate: more than one stage, or a stage of several agents. Every stage of such a job
 * bills AGENTS.overhead more (economy.md's 10% to coordinate), as a job's `overhead`, harnessBurn() and the gauges
 * bill it. The bench's card lines read it, so a Planner's price on the strap is what its stage bills.
 */
export function coordinated(h: Harness): boolean {
  const stages = compile(h)
  return stages.length > 1 || stages.some((st) => st.agents > 1)
}

/**
 * For each sleeve, why the card there does nothing (harness.md 3: the bench allows useless placements and says so),
 * or null when it does its job.
 */
export function cardNotes(h: Harness): (string | null)[] {
  const filled = h.slots.map((c, i) => ({ c, i })).filter((x) => x.c !== null)
  const notes: (string | null)[] = h.slots.map(() => null)
  let planned = false
  let built = false
  filled.forEach(({ c, i }, k) => {
    const next = filled[k + 1]?.c ?? null
    if (c === 'planner') {
      if (planned) notes[i] = 'Does nothing here: already planned.'
      else if (!filled.slice(k + 1).some((x) => x.c === 'builder')) notes[i] = 'Does nothing here: no builder after it.'
      planned = true
    } else if (c === 'swarm') {
      if (next === null) notes[i] = 'Does nothing here: nothing after it.'
      else if (next === 'planner') notes[i] = 'Does nothing here: three plans are one plan.'
    } else if (c === 'judge' && !built) notes[i] = 'Does nothing here: nothing built before it.'
    if (c === 'builder') built = true
  })
  return notes
}

/** The harness in words, for its first line: "plan, three builders, tests, one builder". */
export function cardsInWords(stages: readonly Stage[]): string {
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
  const count = (n: number, one: string, many: string): string => (n === 1 ? `one ${one}` : `${NUM[n] ?? n} ${many}`)
  return stages
    .map((st) => {
      switch (st.kind) {
        case 'plan':
          return 'plan'
        case 'build':
        case 'redo':
          return count(st.agents, 'builder', 'builders')
        case 'test':
          return st.agents > 1 ? count(st.agents, 'tester', 'testers') : 'tests'
        case 'judge':
          return st.agents > 1 ? count(st.agents, 'judge', 'judges') : 'a judge'
      }
    })
    .join(', ')
}
