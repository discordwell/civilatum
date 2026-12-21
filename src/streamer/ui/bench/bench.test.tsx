// The bench as a player uses it: keys build a harness out of the cards owned, each sleeve says what the order makes of
// its card, other units' sections are drawn in order, and the screen offers the way onward.
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { TIERS } from '../../builds'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { compile, gauges, grant, workSec } from '../../sim/systems/agents'
import type { Harness, SlotCard } from '../../sim/systems/agents/types'
import { buildTo } from '../../sim/systems/build'
import { giftCredit } from '../../sim/systems/money'
import { act, newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { DAY_RECEIPT } from '../../content/screens'
import { fmtMoney } from '../format'
import { installKeys } from '../keys'
import { amountOf, dayReceipt } from '../receipt'
import { act as storeAct, getState, loadState } from '../store'
import { BenchScreen } from './BenchScreen'
import { GoalNote, Gauges, Receipts, Yesterday, useGauges } from './Panels'
import { SECTIONS, sectionsOf } from './sections'
import { DryRun, TagKey } from './Strap'
import { benchKey, sleeves, tagNotes, terminalsTo } from './view'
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
    expect(h.slots).toEqual(['builder', null, null]) // a new run's one Builder, widened by the Climbing Harness
    let at: BenchAt = { harness: 0, sleeve: 0 }
    at = press(s, at, 'ArrowDown') // builder -> planner
    at = press(s, at, 'ArrowRight', 'ArrowDown') // empty -> builder
    at = press(s, at, 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown') // empty -> builder -> planner -> tester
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

  // Regression (play-first10): Fast, Mash and the terminals' + and − took the mouse only, and no cap said a key.
  it('F switches Fast, M Type and Mash, + and − open and close terminals; each cap is at its control', () => {
    const s = newGame(2)
    const at = { harness: 0, sleeve: 0 }
    const press = (key: string): void => {
      const intent = benchKey(key, false, s, at)
      if (intent?.do === 'act') act(s, intent.action)
      if (intent?.do === 'terminals') intent.actions.forEach((a) => act(s, a))
    }
    expect(s.agents.fast).toBe(false)
    press('f')
    expect(s.agents.fast).toBe(true)
    press('F')
    expect(s.agents.fast).toBe(false)
    expect(benchKey('m', false, s, at)).toEqual({ do: 'typing' })
    for (let i = 0; i < 5; i++) press('+')
    expect(s.agents.terminals).toHaveLength(4) // four is all the desk holds
    press('-')
    press('−')
    expect(s.agents.terminals).toHaveLength(2)
    for (let i = 0; i < 3; i++) press('-')
    expect(s.agents.terminals).toHaveLength(1) // one always stays
    press('=')
    expect(s.agents.terminals).toHaveLength(2)
    loadState(s)
    const html = renderToStaticMarkup(<BenchScreen sections={[]} />)
    const at1 = (label: string, cap: string): void => {
      const i = html.indexOf(label)
      expect(i, label).toBeGreaterThan(-1)
      expect(html.slice(i, i + 400), label).toContain(`<kbd class="sm-key">${cap}</kbd>`)
    }
    at1('aria-label="Typing"', 'M')
    at1('aria-label="Speed"', 'F')
    at1('aria-label="One terminal fewer"', '−')
    at1('aria-label="Another terminal"', '+')
    // play-first10: with one harness its lone header tab looked like a button and did nothing; it shows from two.
    expect(html).not.toContain('role="tablist"')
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

  // Regression (play-w3d, 2026-12-17): the Tired tag sat on a card and nothing on the bench said what it meant.
  it('says what its tags mean, under the strap, with the numbers the jobs run on', () => {
    const fresh = newGame(2)
    expect(tagNotes(fresh, harness('B')).map((n) => n.tag)).toEqual([])
    expect(tagNotes(fresh, harness('BB')).map((n) => n.tag)).toEqual(['Tired'])
    expect(tagNotes(fresh, harness('PSBB')).map((n) => n.tag)).toEqual(['Tired', 'Planned', '×3'])
    const html = renderToStaticMarkup(<TagKey s={fresh} h={harness('BB')} />)
    expect(html).toContain('Tired')
    expect(html).toContain('a Builder straight after a Builder makes 25% fewer points and 30% more wrong turns')
    const s = fixtureState('bench')
    s.agents.harnesses[0]!.slots = ['builder', 'builder']
    loadState(s)
    expect(renderToStaticMarkup(<BenchScreen sections={[]} />)).toContain('straight after a Builder')
  })

  // Regression (play-first10): day 1's note said "A Planner, Tester or Judge between them rests it" to a player who
  // owns none of them and can buy none yet.
  it('names only the resting cards owned, else the ones for sale, else when the first comes', () => {
    const s = newGame(2)
    const tired = (): string => tagNotes(s, harness('BB'))[0]!.says
    expect(tired()).toContain(`A Planner or Tester rests it, from ${TIERS[1]!.title}.`)
    expect(tired()).not.toContain('Judge')
    buildTo(s, TIERS[1]!.points)
    expect(tired()).toContain('A Planner or Tester rests it: in the shop.')
    expect(grant(s, 'tester')).toBe(true)
    expect(tired()).toContain('A Tester between them rests it.')
    expect(tired()).not.toContain('Planner')
    expect(grant(s, 'planner')).toBe(true)
    expect(tired()).toContain('A Planner or Tester between them rests it.')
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

  // Regression (play-w3d, 2026-12-17): a bought row vanished and the list moved up, so a second click at the same
  // spot bought the Climbing Harness instead of the Tester.
  it('keeps a bought row where it was, marked Owned, until the bench is left', () => {
    const s = newGame(2)
    buildTo(s, 300)
    s.money.balance = 100_000
    loadState(s)
    const shop = SECTIONS.find((x) => x.name === 'shop')!
    const rows = (html: string): string[] => [...html.matchAll(/data-(unlock|rung)="(\w+)"/g)].map((m) => m[2]!)
    const before = renderToStaticMarkup(<shop.Section />)
    storeAct({ type: 'agents/buy', id: 'planner' })
    storeAct({ type: 'mods/buy', id: 'workers8' })
    const after = renderToStaticMarkup(<shop.Section />)
    expect(rows(after)).toEqual(rows(before))
    const planner = after.slice(after.indexOf('data-unlock="planner"'), after.indexOf('data-unlock="tester"'))
    expect(planner).toContain('Owned')
    expect(planner).not.toContain('data-buy')
    // The ladder's next rung keeps its own row, below the one just bought.
    expect(after).toContain('data-buy="workers16"')
    expect(after.indexOf('data-rung="workers8"')).toBeLessThan(after.indexOf('data-buy="workers16"'))
    // The next bench starts over: what is owned no longer takes a row.
    const live = getState()
    dispatch(live, { type: 'clock/goLive' })
    dispatch(live, { type: 'clock/endStream' })
    dispatch(live, { type: 'clock/nextDay' })
    loadState(live)
    expect(renderToStaticMarkup(<shop.Section />)).not.toContain('data-unlock="planner"')
  })
})

describe('the bench by mouse', () => {
  // Regression (play-w3d, 2026-12-17): the Dry run bar looked like a button and only the D key ran it.
  it('runs the dry run on a click, as D does', () => {
    let runs = 0
    const g = gauges(harness('B'))
    for (const dry of [0, 2]) {
      const bar = DryRun({ h: harness('B'), dry, fast: false, g, onRun: () => runs++ }) as ReactElement<{
        onClick(): void
      }>
      expect(bar.type).toBe('button')
      bar.props.onClick()
    }
    expect(runs).toBe(2)
  })

  // Regression (verify-shell-w3e-r1, 2026-12-17): the dry run read BUILD 20 s and BUILD 20 s, then "COOK IT done
  // 50 s", and the gauges "A job 50 s": the 10 s a job averages waiting on a permission prompt was in the total only.
  it('adds its seconds up to its done line; its stages add up to the job the gauges show and the terminal prints', () => {
    const s = fixtureState('bench')
    s.agents.cards = ['builder', 'planner', 'tester', 'judge', 'swarm', 'conductor']
    s.agents.strap = 'exo'
    function Both({ h }: { h: Harness }) {
      const m = useGauges(s, h)
      return (
        <>
          <Gauges s={s} h={h} m={m} />
          <DryRun h={h} dry={1} fast={s.agents.fast} g={m.g} onRun={() => {}} />
        </>
      )
    }
    const cases = [
      ['BB', false, false],
      ['BB', false, true],
      ['PSBTJ', false, false],
      ['BJ', true, false],
    ] as const
    for (const [code, head, fast] of cases) {
      s.agents.fast = fast
      const html = renderToStaticMarkup(<Both h={{ ...harness(code), head }} />)
      const dry = html.slice(html.indexOf('class="bn-dry')).replace(/<[^>]+>/g, ' ')
      const [shown, done] = dry.split(' done ')
      const secs = [...shown!.matchAll(/(\d+) s\b/g)].map((x) => Number(x[1]))
      const total = Number(/^(\d+) s/.exec(done!)![1])
      expect(secs.length, `${code} ${head} ${fast}: ${dry}`).toBeGreaterThan(compile({ ...harness(code), head }).length)
      expect(secs.reduce((a, b) => a + b, 0), `${code} ${head} ${fast}: ${dry}`).toBe(total)
      // play-w3f: the gauges said "A job 90 s", the waits included, where the terminal said "80 s". The job is its
      // work (agents workSec), the stages above the waits; the done line adds the waits.
      const stages = secs.slice(0, compile({ ...harness(code), head }).length)
      const work = Math.round(workSec({ ...harness(code), head }, fast))
      expect(stages.reduce((a, b) => a + b, 0), `${code} ${head} ${fast}: ${dry}`).toBe(work)
      expect(html, `${code} ${head} ${fast}`).toContain(`A job ${work} s`)
      // Its banners are the terminal's: a job's build stages numbered (verify-shell-w3e-r2).
      if (code === 'BB') expect(dry).toMatch(/BUILD 1\/2 +\d+ s +BUILD 2\/2 +\d+ s/)
    }
  })

  // Regression (verify-tidysim-w3f-r1): day 1's bench read 0.6 pts/s and $20.25 a point, while its first job made
  // 204 points in about 90 s: a new project's points count AGENTS.greenfield times until CAR GAME (1).
  it("shows a new project's points as its jobs will make them, and says until when", () => {
    const s = newGame(3)
    const h = s.agents.harnesses[0]!
    function Shown() {
      return <Gauges s={s} h={h} m={useGauges(s, h)} />
    }
    const read = () => {
      const text = renderToStaticMarkup(<Shown />).replace(/<[^>]+>/g, ' ')
      const speed = Number(/Speed +([\d.]+) pts\/s/.exec(text)![1])
      const cost = Number(/Cost +\$([\d.]+) a point/.exec(text)![1])
      return { text, speed, cost, job: /A job \d+ s/.exec(text)![0] }
    }
    const fresh = read()
    expect(fresh.text).toContain('New project: every point counts 3× until CAR GAME (1), 300 points to go.')
    buildTo(s, 250)
    expect(read().text).toContain('until CAR GAME (1), 50 points to go.')
    buildTo(s, 300)
    const past = read()
    expect(past.text).not.toContain('New project')
    expect(fresh.speed).toBeCloseTo(3 * past.speed, 0)
    expect(fresh.cost).toBeCloseTo(past.cost / 3, 1)
    expect(fresh.job).toBe(past.job) // a job takes as long: its points count more
  })

  // Regression (play-w3d, 2026-12-17): the terminal numbers 1 to 4 looked like buttons and did nothing.
  it('sets how many terminals there are by their numbers', () => {
    const s = fixtureState('bench')
    // Jobs wait overnight where they stopped, so how many of the fixture's terminals are still busy is the dice of
    // yesterday's play (land-desk-w3e: two, and the count stopped at 2). A busy terminal never closes; these start idle.
    for (const t of s.agents.terminals) t.job = null
    const count = (n: number): number => {
      for (const a of terminalsTo(s, n)) dispatch(s, a)
      return s.agents.terminals.length
    }
    expect(count(3)).toBe(3)
    expect(count(4)).toBe(4)
    expect(count(1)).toBe(1)
    expect(count(0)).toBe(1) // one stays
    loadState(s)
    const html = renderToStaticMarkup(<BenchScreen sections={[]} />)
    expect(html).toMatch(/<button class="bn-term on" aria-pressed="true">1<\/button>/)
  })

  // Regression (play-w3d, 2026-12-17): the rail scrolled with no bar and the shop sat unseen under the gear check.
  it('names every rail section in a bar always in view, with how many things the money buys', () => {
    const s = newGame(2)
    buildTo(s, 300)
    s.money.balance = 5_500 // the Climbing Harness costs $5,000 since build-economy-w3e (it was $2,000)
    loadState(s)
    const html = renderToStaticMarkup(<BenchScreen />)
    const bar = html.slice(html.indexOf('class="bn-rail-jump"'))
    expect(bar).toContain('data-jump="gear"')
    expect(bar).toMatch(/data-jump="shop">Shop<b>4<\/b>/) // Planner, Tester, Climbing Harness, Second harness
    // The binder's price tag is a way to the shop.
    expect(html).toMatch(/<button class="bn-price">\$1,500 in the shop<\/button>/)
    // The bar is under the part that scrolls, not in it, so no row scrolls under the bar (verify-shell-w3e-r2: after
    // a jump to the shop the last Buy lay under it, and a click there hit the bar).
    const from = html.indexOf('<div class="bn-rail-scroll">')
    expect(from).toBeGreaterThan(-1)
    let depth = 0
    const tags = [...html.slice(from).matchAll(/<div\b|<\/div>/g)]
    const scrollEnd = tags.find((m) => (depth += m[0] === '</div>' ? -1 : 1) === 0)
    expect(from + scrollEnd!.index!).toBeLessThan(html.indexOf('class="bn-rail-jump"'))
  })
})

describe("yesterday's money", () => {
  // Regression (play-w3d, 2026-12-17): the bench's Earned counted Gacha Gamblor's payouts and left out its bets, so
  // day 2 read Earned +$6,122 against a receipt that netted the Gacha at a loss.
  it('is the night receipt, line for line', () => {
    const s = newGame(6)
    playDay(s, makeBot(PROFILES.keys, 6))
    expect(s.money.today.spent.gacha).toBeGreaterThan(0)
    const slip = dayReceipt(s.money.today, s.clock.day)
    dispatch(s, { type: 'clock/nextDay' })
    const html = renderToStaticMarkup(<Yesterday s={s} />)
    for (const l of slip.lines) expect(html).toContain(`<span>${l.label}</span><span>${amountOf(l)}</span>`)
    expect(html).toContain('GACHA, NET')
    expect(html).not.toContain('Earned')
  })
})

describe("the strap's receipts", () => {
  // Regression (verify-shell-w3e-r2, 2026-12-17): under the strap "Yesterday 3 jobs · 219 points · $159 · 1 bugs",
  // beside a goal note of 267 POINTS and a slip of TOKENS −$194: the line counted the jobs done, and not the one still
  // running when the stream ended, and did not say so.
  it('count the jobs done and the ones still running, which add up to the day', () => {
    const s = newGame(1)
    // The stream ends with a job of this strap running, whatever the dice do with the day's last minutes (a change to
    // the keys face, fix-playfix-w3g-r1, left none running at midnight on this seed).
    playDay(s, makeBot(PROFILES.keys, 1), (x) => {
      if (x.clock.sec > 240 && x.agents.terminals.some((t) => t.job?.chip === 1)) dispatch(x, { type: 'clock/endStream' })
    })
    dispatch(s, { type: 'clock/nextDay' })
    const text = (el: ReactElement): string => renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ')
    const line = text(<Receipts s={s} index={0} />)
    const done = /(\d+) jobs? done · ([\d,]+) points? · \$([\d,]+) billed · (\d+) bugs? made\./.exec(line)
    const running = /(\d+) still running: ([\d,]+) points? · \$([\d,]+) so far\./.exec(line)
    expect(done, line).not.toBeNull()
    expect(running, line).not.toBeNull()
    expect(line).not.toMatch(/\b1 (bugs|jobs|points)\b/)
    const n = (x: string): number => Number(x.replace(/,/g, ''))
    // Every job ran on this strap: its two parts are the goal note's points and money (no credit on a first day).
    const note = /([\d,]+) POINTS · TOKENS \$([\d,]+) · /.exec(text(<GoalNote s={s} />))!
    expect(Math.abs(n(done![2]!) + n(running![2]!) - n(note[1]!))).toBeLessThanOrEqual(1)
    expect(Math.abs(n(done![3]!) + n(running![3]!) - n(note[2]!))).toBeLessThanOrEqual(1)
  })
})

describe("the bench's figures", () => {
  // Regression (w3e-open economy and shell, tidysim-w3f): the goal note said "618 POINTS · $423 · 0 BUGS FILED", tokens
  // and credit together under no name, and the strap line beside it "2 new bugs", which read as a contradiction of
  // "0 BUGS FILED" (one counted the bugs the jobs made, the other the ones a playtest found).
  it('the note names its money as the night receipt does, and each bug count says what it counts', () => {
    const s = newGame(1)
    playDay(s, makeBot(PROFILES.keys, 1), (x) => {
      if (x.clock.sec < 0.15) giftCredit(x, 2_000) // a guest's tokens: credit pays before money
    })
    dispatch(s, { type: 'clock/nextDay' })
    const m = s.money.yesterday!
    expect(m.creditUsed).toBeGreaterThan(0)
    expect(s.agents.yesterday!.byHarness[1]!.bugs).toBeGreaterThan(s.build.yesterday!.filed)
    const L = DAY_RECEIPT.lines
    const slip = dayReceipt(m, 1).lines
    const tokens = slip.find((l) => l.label === L.tokens)!
    const credit = slip.find((l) => l.label === L.credit)!
    const text = (el: ReactElement): string => renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    const note = text(<GoalNote s={s} />)
    expect(note).toContain(`${L.tokens} ${fmtMoney(-tokens.amount)}`)
    expect(note).toContain(`${L.credit} ${fmtMoney(credit.amount)}`)
    expect(note).toMatch(/\d+ BUGS? FILED/)
    expect(text(<Receipts s={s} index={0} />)).toMatch(/\$[\d,]+ billed · \d+ bugs? made\./)
    expect(text(<Yesterday s={s} />)).toMatch(/Playtests: \d+ bugs? filed, \d+ features? stamped/)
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
