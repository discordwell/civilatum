// What the terminals print while they work: no line twice among a terminal's kept lines, in no fixed order.
import { describe, expect, it } from 'vitest'
import {
  ALLOW_REPLIES,
  BUILDER_LINES,
  CARD_LINES,
  DENY_REPLIES,
  FEATURE_REPLIES,
  PERMISSIONS,
  RUNG_REPLIES,
  START_REPLIES,
  WRONG_TURNS,
} from '../../../content/coding'
import { PROFILES, makeBot, playDay } from '../../bot'
import { act, capAt, goLive, newGame, playUntil } from '../../testkit'
import type { GameState } from '../../types'
import { compile, presetHarness } from '.'
import { AGENTS } from './tuning'
import type { CardKind, Line, Terminal } from './types'
import { askLine, say, stageBanner } from './words'

const ALL_CARDS: CardKind[] = ['builder', 'planner', 'tester', 'judge', 'swarm', 'conductor']

const shown = (...texts: string[]): Line[] => texts.map((text) => ({ text, kind: 'tool' }))

/** A terminal that shows these lines. */
function showing(s: GameState, lines: Line[]): Terminal {
  const t = s.agents.terminals[0]!
  t.lines = lines
  return t
}

/** A list entry as a pattern: its placeholders match any value. */
const asPattern = (x: string): RegExp =>
  new RegExp(`^${x.split(/\{\w+\}/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)

/**
 * Every entry a terminal prints from a list, as a pattern, with the list it belongs to: the working lines, the progress
 * replies, each wrong turn's own lines, a job's start and rung replies, the permission prompts and their answers.
 */
const ENTRIES: { list: string; re: RegExp }[] = [
  ...Object.entries(BUILDER_LINES).flatMap(([f, xs]) => xs.map((x) => ({ list: `builder ${f}`, re: asPattern(x) }))),
  ...Object.entries(CARD_LINES).flatMap(([c, xs]) => xs.map((x) => ({ list: c, re: asPattern(x) }))),
  ...FEATURE_REPLIES.filter((r) => r.kind === 'progress').map((r) => ({ list: r.feature, re: asPattern(r.text) })),
  ...WRONG_TURNS.flatMap((w) => [w.turn, ...w.follow].map((x) => ({ list: w.id, re: asPattern(x) }))),
  ...[...START_REPLIES, ...RUNG_REPLIES].map((r) => ({ list: 'reply', re: asPattern(r.text) })),
  ...PERMISSIONS.map((q) => ({ list: 'ask', re: asPattern(askLine(q.command)) })),
  ...[...ALLOW_REPLIES, ...DENY_REPLIES].map((x) => ({ list: 'answer', re: asPattern(x) })),
]

/** Watches each terminal's new lines for an entry that terminal already holds among its kept lines. */
function watchTwice() {
  const entries = new WeakMap<Line, number>()
  const entryOf = (l: Line): number => {
    let i = entries.get(l)
    if (i === undefined) entries.set(l, (i = ENTRIES.findIndex((e) => e.re.test(l.text))))
    return i
  }
  const seen = new WeakSet<Line>()
  const found: string[] = []
  let lines = 0
  const check = (s: GameState): void => {
    for (const t of s.agents.terminals)
      t.lines.forEach((l, i) => {
        if (seen.has(l)) return
        seen.add(l)
        const e = entryOf(l)
        if (e < 0) return
        lines++
        if (t.lines.slice(0, i).some((b) => entryOf(b) === e)) found.push(`${ENTRIES[e]!.list}: ${l.text}`)
      })
  }
  return { check, found, lines: () => lines }
}

describe('a working line', () => {
  it('is one the terminal does not show, while the list has one', () => {
    const s = newGame(3)
    const list = ['one', 'two', 'three']
    for (let i = 0; i < 20; i++) expect(say(s, list, {}, showing(s, shown('one', 'three')))).toBe('two')
  })

  it('counts a line as shown whatever its numbers came out as', () => {
    const s = newGame(3)
    const list = ['Polish +{pct}%. Still room.', 'Reading the last job.']
    const t = showing(s, shown('Polish +12%. Still room.'))
    for (let i = 0; i < 20; i++) expect(say(s, list, { pct: 40 }, t)).toBe('Reading the last job.')
  })

  it('draws the agents\' dice once, whatever the screen shows', () => {
    const a = newGame(3)
    const b = newGame(3)
    say(a, ['one', 'two', 'three'], {}, showing(a, []))
    say(b, ['one', 'two', 'three'], {}, showing(b, shown('one', 'two')))
    expect(a.agents.dice.rng).toBe(b.agents.dice.rng)
  })

  it('is one of the older half once the screen shows them all, not always the same one', () => {
    const list = ['one', 'two', 'three', 'four']
    const said = new Set<string>()
    for (let seed = 1; seed < 40; seed++) {
      const s = newGame(seed)
      said.add(say(s, list, {}, showing(s, shown('three', 'one', 'four', 'two'))))
    }
    expect([...said].sort()).toEqual(['one', 'three'])
  })

  // Regression (play-w3d, then verify-shell-w3e-r1, 2026-12-17): in one job's view "Write(Workspace/Car/Body) ... as
  // is tradition" came 3 times; then a day-1 COOK IT job of 15 to 21 working lines drew on the car's 14 and repeated
  // them, a progress reply and a wrong turn's whole block came twice, and a terminal filling the stream box (25 rows)
  // showed a text twice for 87 of 120 s; then "Allowed. Running it." twice. A terminal keeps 30 lines, and a big
  // enough window shows them all.
  it('never sits twice among a terminal\'s kept lines: day-1 COOK IT back to back', () => {
    const s = newGame(4242)
    goLive(s)
    const twice = watchTwice()
    playUntil(
      s,
      (x) => x.clock.sec > 300,
      (x) => {
        const t = x.agents.terminals[0]!
        // Y for the first half, then N, so both answers show.
        const allow = x.clock.sec < 150
        if (t.job?.pass?.ask?.state === 'asking') act(x, { type: 'agents/answer', term: t.id, allow })
        else if (!t.job) act(x, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
        twice.check(x)
      },
    )
    expect(twice.lines()).toBeGreaterThan(100)
    expect(twice.found).toEqual([])
  })

  it('never sits twice among a terminal\'s kept lines: days of an expert coding with every card', () => {
    const twice = watchTwice()
    for (const seed of [5, 6]) {
      const s = newGame(seed)
      const a = s.agents
      a.cards = [...ALL_CARDS]
      a.strap = 'exo'
      capAt(s, 16)
      a.harnesses = (['COOK IT', 'SWARM IT', 'LOCK IN'] as const).map((sp) => presetHarness(sp, a.cards, 'exo'))
      const bot = makeBot(PROFILES.expert, seed)
      for (let day = 0; day < 2; day++) playDay(s, bot, twice.check)
    }
    expect(twice.lines()).toBeGreaterThan(400)
    expect(twice.found).toEqual([])
  })

  // Regression (verify-shell-w3e-r2, 2026-12-17): a COOK IT job printed BUILD as each of its two build stages lit, and
  // the two banners sat in its view as one line twice.
  it('numbers a job\'s build stages, so no banner shows twice in one job', () => {
    const s = newGame(9001)
    // Two build stages a job: COOK IT's recipe with only a Builder owned (a new run's strap is one Builder).
    act(s, { type: 'agents/spell', harness: 1, spell: 'COOK IT', preset: true })
    goLive(s)
    const banners = new Map<number, string[]>()
    const seen = new WeakSet<Line>()
    // Whole jobs: the window ends when a job does, so the last job is not cut between its two banners (land-economy-w3e:
    // with 40 s stages, 200 s ended as the third job's second stage lit).
    playUntil(
      s,
      (x) => x.clock.sec > 200 && !x.agents.terminals[0]!.job,
      (x) => {
        const t = x.agents.terminals[0]!
        if (t.job?.pass?.ask?.state === 'asking') act(x, { type: 'agents/answer', term: t.id, allow: true })
        else if (!t.job) act(x, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
        for (const l of t.lines) {
          if (seen.has(l) || !t.job) continue
          seen.add(l)
          if (l.kind === 'banner') banners.set(t.job.id, [...(banners.get(t.job.id) ?? []), l.text])
        }
      },
    )
    const jobs = [...banners.values()]
    expect(jobs.length).toBeGreaterThan(1)
    for (const b of jobs) {
      expect(b).toEqual(['BUILD 1/2', 'BUILD 2/2'])
      expect(new Set(b).size).toBe(b.length)
    }
    const cook = compile(presetHarness('COOK IT', [...ALL_CARDS], 'exo'))
    expect(cook.map((st, i) => stageBanner(cook, i, st.agents))).toEqual(['PLAN', 'BUILD 1/2 x3', 'TEST', 'BUILD 2/2'])
    expect(stageBanner(compile({ spell: 'COOK IT', head: false, slots: ['builder'] }), 0, 1)).toBe('BUILD')
  })

  it('has as many lines for every feature as a terminal keeps, so a builder always has one not on screen', () => {
    for (const [f, lines] of Object.entries(BUILDER_LINES)) {
      expect(lines.length, f).toBeGreaterThanOrEqual(AGENTS.keepLines)
      expect(new Set(lines.map((x) => ENTRIES.findIndex((e) => e.re.test(x)))).size, f).toBe(lines.length)
    }
  })
})
