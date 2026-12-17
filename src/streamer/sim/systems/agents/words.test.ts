// What the terminals print while they work: no line twice in a job's view while its list has lines left unsaid.
import { describe, expect, it } from 'vitest'
import { BUILDER_LINES, CARD_LINES } from '../../../content/coding'
import { PROFILES, makeBot, playDay } from '../../bot'
import { capAt, newGame } from '../../testkit'
import type { GameState } from '../../types'
import { presetHarness } from '.'
import type { CardKind, Line, Terminal } from './types'
import { say } from './words'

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

/** A filled line's list entry. */
const entryOf = (list: readonly string[], text: string): string | undefined => list.find((x) => asPattern(x).test(text))

describe('a working line', () => {
  it('is one the terminal does not show, while the list has one', () => {
    const s = newGame(3)
    const list = ['one', 'two', 'three']
    for (let i = 0; i < 20; i++) expect(say(s, list, {}, showing(s, shown('one', 'three')))).toBe('two')
  })

  it('is the one shown longest ago once the screen shows them all', () => {
    const s = newGame(3)
    const list = ['one', 'two', 'three']
    for (let i = 0; i < 20; i++) expect(say(s, list, {}, showing(s, shown('two', 'one', 'three', 'one')))).toBe('two')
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

  // Regression (play-w3d, 2026-12-17): in one job's view "Write(Workspace/Car/Body) ... as is tradition" came 3 times
  // and "Thinking... a car is a box" 4 times. Through two days of an expert coding with every card, a line from a
  // card's list comes again in its terminal only once every line of that list is on the terminal already.
  it('comes again in a terminal only once its whole list is there, through days of play', () => {
    const s = newGame(5)
    const a = s.agents
    a.cards = [...ALL_CARDS]
    a.strap = 'exo'
    capAt(s, 16)
    a.harnesses = (['COOK IT', 'SWARM IT'] as const).map((sp) => presetHarness(sp, a.cards, 'exo'))
    const lists = [...Object.values(BUILDER_LINES), ...Object.values(CARD_LINES)]
    const seen = new WeakSet<Line>()
    let working = 0
    const again: string[] = []
    const bot = makeBot(PROFILES.expert, 5)
    for (let day = 0; day < 2; day++)
      playDay(s, bot, (x) => {
        for (const t of x.agents.terminals)
          t.lines.forEach((l, i) => {
            if (seen.has(l)) return
            seen.add(l)
            if (l.kind !== 'tool' && l.kind !== 'think') return
            const list = lists.find((xs) => entryOf(xs, l.text))
            if (!list) return
            working++
            const before = t.lines.slice(0, i).map((b) => entryOf(list, b.text))
            if (before.includes(entryOf(list, l.text)) && !list.every((e) => before.includes(e))) again.push(l.text)
          })
      })
    expect(working).toBeGreaterThan(200)
    expect(again).toEqual([])
  })

  it('has a list long enough for a build stage: 14 lines for every feature', () => {
    for (const [f, lines] of Object.entries(BUILDER_LINES)) {
      expect(lines.length, f).toBeGreaterThanOrEqual(14)
      expect(new Set(lines).size, f).toBe(lines.length)
    }
  })
})
