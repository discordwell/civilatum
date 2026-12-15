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
import { installKeys } from '../keys'
import { act as storeAct, getState, loadState } from '../store'
import { BenchScreen } from './BenchScreen'
import { SECTIONS, sectionsOf } from './sections'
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

type KeyListener = (e: KeyboardEvent) => void

/**
 * A page's window, as far as keys go: a key goes down on the page's body, so the window's capture listeners hear it
 * first and its bubble listeners last, each in the order they were added.
 */
function fakeWindow() {
  const capture: KeyListener[] = []
  const bubble: KeyListener[] = []
  const list = (opts?: boolean | AddEventListenerOptions) =>
    opts === true || (typeof opts === 'object' && opts.capture) ? capture : bubble
  return {
    setTimeout,
    clearTimeout,
    addEventListener: (_: string, l: KeyListener, opts?: boolean | AddEventListenerOptions) => void list(opts).push(l),
    removeEventListener: (_: string, l: KeyListener, opts?: boolean | AddEventListenerOptions) => {
      const at = list(opts).indexOf(l)
      if (at >= 0) list(opts).splice(at, 1)
    },
    press(code: string, key: string): void {
      const e = { code, key, altKey: false, shiftKey: false, ctrlKey: false, metaKey: false, repeat: false }
      const ev = Object.assign(e, { target: {}, defaultPrevented: false, preventDefault: () => void 0 })
      ev.preventDefault = () => void (ev.defaultPrevented = true)
      for (const l of [...capture, ...bubble]) l(ev as unknown as KeyboardEvent)
    },
  }
}

describe('going live by a key', () => {
  // verify-project-w2-r1: Enter on the bench went live, and the stream's router then sent the same Enter to the
  // focused terminal ("Type a little more first."). On the page the bench's listener is added before App's, as here.
  it('is the bench’s key alone: the stream’s keys take only keys pressed while live', () => {
    const g = globalThis as Record<string, unknown>
    const saved = { window: g.window, document: g.document, HTMLElement: g.HTMLElement }
    const win = fakeWindow()
    g.window = win
    // The keys also start the sound, which waits for the page to show; there is no audio here to start.
    g.document = { hidden: false, addEventListener: () => void 0, removeEventListener: () => void 0 }
    g.HTMLElement ??= class {}
    loadState(fixtureState('bench'))
    // = grins from any window once live, with no window's body mounted; the bench here goes live on it.
    win.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.code === 'Equal' && getState().clock.phase === 'bench') storeAct({ type: 'clock/goLive' })
    })
    const off = installKeys()
    try {
      win.press('Equal', '=')
      expect(getState().clock.phase).toBe('live')
      expect(getState().senses.hold.until).toBe(0)
      win.press('Equal', '=')
      expect(getState().senses.hold).toMatchObject({ expr: 'happy' })
      expect(getState().senses.hold.until).toBeGreaterThan(0)
    } finally {
      off()
      g.window = saved.window
      g.document = saved.document
      g.HTMLElement = saved.HTMLElement
    }
  })
})

describe('the harness tech for sale', () => {
  // Regression (integrate2): the binder said "$1,500 in the shop" while the shop sold only its upgrades, and nothing
  // else sold the cards, straps and harnesses: a run could never own a Planner.
  it('is in the shop the binder points to, and a card bought there goes in the binder', () => {
    const s = newGame(2)
    buildTo(s, 300) // CAR GAME (1): the Planner, the Tester, the Climbing Harness and a second harness open
    loadState(s)
    const shop = SECTIONS.find((x) => x.name === 'shop')!
    const html = renderToStaticMarkup(<shop.Section />)
    for (const id of ['planner', 'tester', 'climbing', 'harness2']) expect(html).toContain(`data-buy="${id}"`)
    expect(renderToStaticMarkup(<BenchScreen sections={[]} />)).toContain('$1,500 in the shop')
    const money = getState().money.balance
    storeAct({ type: 'agents/buy', id: 'planner' })
    expect(getState().agents.cards).toContain('planner')
    expect(getState().money.balance).toBe(money - 1_500)
    expect(renderToStaticMarkup(<shop.Section />)).not.toContain('data-buy="planner"')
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
