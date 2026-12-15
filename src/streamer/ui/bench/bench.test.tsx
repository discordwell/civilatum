// The bench as a player uses it: keys build a harness out of the cards owned, each sleeve says what the order makes of
// its card, other units' sections are drawn in order, and the screen offers the way onward.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fixtureState } from '../../sim/fixtures'
import { compile, grant } from '../../sim/systems/agents'
import type { Harness, SlotCard } from '../../sim/systems/agents/types'
import { buildTo } from '../../sim/systems/build'
import { act, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { loadState } from '../store'
import { BenchScreen } from './BenchScreen'
import { sectionsOf } from './sections'
import { benchKey, sleeves } from './view'
import type { BenchAt } from './view'

/** Press keys on the bench as the screen does: each key's intent, carried out. Returns where the keys point after. */
function press(s: GameState, at: BenchAt, ...keys: string[]): BenchAt {
  for (const k of keys) {
    const shift = k.startsWith('Shift+')
    const intent = benchKey(shift ? k.slice(6) : k, shift, s, at)
    if (intent?.do === 'at') at = intent.at
    if (intent?.do === 'act') act(s, intent.action)
  }
  return at
}

const harness = (code: string): Harness => {
  const L: Record<string, SlotCard> = { B: 'builder', P: 'planner', T: 'tester', J: 'judge', S: 'swarm' }
  return { spell: 'COOK IT', head: false, slots: code.split('').map((c) => (c === '_' ? null : L[c]!)) }
}

describe('building a harness with the keys', () => {
  it('arrows pick a sleeve, Down cycles the cards owned, Backspace empties: Plan, Build, Test', () => {
    const s = newGame(2)
    buildTo(s, 300) // CAR GAME (1): the first cards can be bought
    for (const id of ['planner', 'tester', 'climbing'] as const) expect(grant(s, id)).toBe(true)
    const h = s.agents.harnesses[0]!
    expect(h.slots).toEqual(['builder', 'builder', null])
    let at: BenchAt = { harness: 0, sleeve: 0 }
    at = press(s, at, 'ArrowDown') // builder -> planner
    at = press(s, at, 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown') // empty -> builder -> planner -> tester
    expect(h.slots).toEqual(['planner', 'builder', 'tester'])
    expect(compile(h).map((st) => [st.kind, st.planned])).toEqual([
      ['plan', false],
      ['build', true],
      ['test', true],
    ])
    press(s, at, 'Backspace')
    expect(h.slots[2]).toBeNull()
    press(s, at, 'ArrowUp') // empty, backwards: the last card owned
    expect(h.slots[2]).toBe('tester')
  })

  it('the head ring is left of the first sleeve and takes the Conductor; Tab goes to the next strap', () => {
    const s = fixtureState('bench')
    buildTo(s, 2_600)
    for (const id of ['climbing', 'chestRig', 'conductor', 'harness2'] as const) expect(grant(s, id)).toBe(true)
    let at = press(s, { harness: 0, sleeve: 0 }, 'ArrowLeft', 'ArrowLeft')
    expect(at.sleeve).toBe(-1)
    press(s, at, 'ArrowDown')
    expect(s.agents.harnesses[0]!.head).toBe(true)
    at = press(s, at, 'Tab')
    expect(at).toEqual({ harness: 1, sleeve: 0 })
    at = press(s, at, 'Shift+Tab')
    expect(at.harness).toBe(0)
  })

  it('Enter goes live, 1 to 4 pick the layout, D plays a dry run', () => {
    const s = fixtureState('bench')
    const at = { harness: 0, sleeve: 0 }
    expect(benchKey('Enter', false, s, at)).toEqual({ do: 'goLive' })
    expect(benchKey('3', false, s, at)).toEqual({ do: 'preset', slot: 2 })
    expect(benchKey('d', false, s, at)).toEqual({ do: 'dry' })
    expect(benchKey('x', false, s, at)).toBeNull()
  })
})

describe('what each sleeve says', () => {
  it('a Swarm multiplies the next card it holds; a Builder after a Builder is tired; a Planner plans the rest', () => {
    const [swarm, built] = sleeves(harness('SB'))
    expect(swarm!.stage).toBeNull()
    expect(built!.stage).toMatchObject({ kind: 'build', agents: 3 })
    expect(sleeves(harness('S_B'))[2]!.stage?.agents).toBe(3) // an empty sleeve between changes nothing
    const pbb = sleeves(harness('PBB'))
    expect(pbb.map((x) => x.stage?.planned)).toEqual([false, true, true])
    expect(pbb[2]!.stage?.tired).toBe(1)
  })

  it('a card that does nothing where it sits says so on the mat', () => {
    const s = fixtureState('bench')
    grant(s, 'judge')
    s.agents.harnesses[0]!.slots = ['judge', 'builder']
    loadState(s)
    expect(renderToStaticMarkup(<BenchScreen sections={[]} />)).toContain('Does nothing here: nothing built before it.')
  })
})

describe('the bench screen', () => {
  it('draws the strap, yesterday, the way onward and every section it is given, in order', () => {
    const s = fixtureState('bench')
    loadState(s)
    const sections = sectionsOf({
      './sections/late/section.tsx': { default: () => <p>second section</p>, title: 'Later', order: 20 },
      './sections/shop/section.tsx': { default: () => <p>first section</p>, title: 'Shop', order: 10 },
      './sections/broken/section.tsx': { title: 'No component' },
    })
    expect(sections.map((x) => x.name)).toEqual(['shop', 'late'])
    const html = renderToStaticMarkup(<BenchScreen sections={sections} />)
    for (const words of ['Yesterday', 'Go live', 'DAILY AI SLOP GOAL:', 'Your cards', s.agents.harnesses[0]!.spell])
      expect(html).toContain(words)
    expect(html.indexOf('first section')).toBeLessThan(html.indexOf('second section'))
    expect(html).not.toContain('No component')
  })
})
