// Every screen, window and toast draws whatever the simulation and the content hand it over a whole run. A blank
// ({name}) nobody fills, a NaN or an undefined in a text is seen by the player alone.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { PIVOT, TIERS } from '../builds'
import { PROFILES, botActions, makeBot } from '../sim/bot'
import { createGame, step } from '../sim/core'
import { FIXTURES, fixtureState } from '../sim/fixtures'
import { landPoints } from '../sim/systems/build'
import { PANE_KINDS } from '../sim/systems/desk'
import { TICK_SEC } from '../sim/types'
import { PhaseScreen } from './App'
import { EndingScreen } from './screens/EndingScreen'
import { act, getState, loadState, onEvents, refresh } from './store'
import { onToast, toastFor } from './toasts'
import { mailToast } from './windows/call/toasts'
import { BODIES, STRAY_BODIES } from './windows/registry'
import { installBuildEvents } from './windows/roblox/events'
import { installAgentsEvents } from './windows/terminal/events'

/** What is wrong with the words of a drawing: a blank left in, a number or a value that is not there. */
const wrong = (html: string): string[] =>
  html.split(/<[^>]*>|\n/).filter((t) => /\{\w+\}|\bNaN\b|\bundefined\b|\bInfinity\b|\[object /.test(t))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const drawn = (): string => renderToStaticMarkup(<PhaseScreen />)

it('the page finds a body for every kind of window, which it looks for by file name', () => {
  expect(STRAY_BODIES).toEqual([])
  expect(PANE_KINDS.filter((k) => !BODIES[k])).toEqual([])
})

it('every screen draws every state a run passes through with no blank, NaN or undefined in its words', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React on useLayoutEffect, which a string has no use for
  for (const name of FIXTURES) {
    loadState(fixtureState(name))
    expect(wrong(drawn()), name).toEqual([])
  }
  // The card, whatever it finds to say of the run.
  const won = fixtureState('won')
  for (let seed = 0; seed < 12; seed++) {
    loadState({ ...won, seed })
    expect(wrong(renderToStaticMarkup(<EndingScreen opens="card" />)), `the card, seed ${seed}`).toEqual([])
  }
  const toasts: string[] = []
  onToast((t) => toasts.push(t.title, t.detail ?? ''))
  installAgentsEvents()
  installBuildEvents()
  onEvents((ev, s) => {
    for (const t of [toastFor(ev, s), mailToast(ev, s)]) if (t) toasts.push(t.title, t.detail ?? '')
  })
  for (const profile of ['expert', 'keys'] as const) {
    loadState(createGame(12))
    const bot = makeBot(PROFILES[profile], 12)
    for (let day = 1; day <= 2; day++) {
      expect(wrong(drawn()), `before ${profile}'s stream, day ${day}`).toEqual([])
      act({ type: 'clock/goLive' })
      for (let i = 0; getState().clock.phase === 'live'; i++) {
        for (const a of botActions(getState(), bot)) act(a)
        step(getState(), TICK_SEC)
        refresh()
        if (i % 200 === 0) expect(wrong(drawn()), `${profile}, day ${day}, tick ${i}`).toEqual([])
      }
      expect(wrong(drawn()), `${profile}'s night, day ${day}`).toEqual([])
      act({ type: 'clock/nextDay' })
    }
  }
  expect(toasts.length).toBeGreaterThan(4)
  expect(toasts.flatMap(wrong)).toEqual([])
}, 120_000)

// The car game went on under the mouse's name, and whoever was driving never heard that the car games are deleted.
it('the cheese arriving in the middle of a car playtest ends it, and its title says what happened', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  loadState(fixtureState('midRun'))
  act({ type: 'desk/air', pane: 'roblox', zone: 'fill' })
  act({ type: 'build/playtest' })
  expect(drawn()).toContain('Report a bug')
  landPoints(getState(), 'packing', TIERS[PIVOT]!.points - getState().build.points, 0.6)
  step(getState(), TICK_SEC)
  refresh()
  expect(drawn()).not.toContain('Report a bug')
  expect(drawn()).toContain('Deleted the car games.')
})

// Regression (deskcheck2): the machine forgets its big win as the day ends, and the night showed a still in its place.
it('the night plays the big win that is the clip of the day', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  loadState(fixtureState('bigWin'))
  const s = getState()
  for (let i = 0; i < 200 && !s.lights.on; i++) step(s, TICK_SEC)
  act({ type: 'clock/endStream' })
  step(s, TICK_SEC)
  refresh()
  expect(s.clock.phase).toBe('summary')
  expect(drawn()).toContain('gg-bigwin')
})

// Regression (deskcheck3): Claude Auto-Spin was for sale by mouse alone, on a button with no key.
it('every button of the machine wears its key while the machine has the keys', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  loadState(fixtureState('midRun'))
  getState().money.balance = 200_000
  act({ type: 'desk/show', pane: 'gacha' })
  const buttons = [...drawn().split('class="gg-ctl"')[1]!.split('</section>')[0]!.matchAll(/<button.*?<\/button>/g)].map((m) => m[0])
  expect(buttons.some((b) => b.includes('Auto-Spin'))).toBe(true)
  expect(buttons.filter((b) => !b.includes('gg-cap'))).toEqual([])
})

// Regression (deskcheck4): a question on the stream was solid amber beside a wrong turn in the row that was, and under a light.
it('one request at a time is loud, on the stream and off it, and none under a light', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  loadState(fixtureState('agents'))
  const s = getState()
  const [asks, turns] = s.agents.terminals
  asks!.job ??= structuredClone(turns!.job)
  turns!.job ??= structuredClone(asks!.job)
  Object.assign(asks!.job!.pass, { turn: null, ask: { at: 0, command: 'Delete it', risky: false, state: 'asking', waited: 0 } })
  Object.assign(turns!.job!.pass, { ask: null, turn: { id: 'packing-inventory', at: 0, state: 'showing', left: 9 } })
  Object.assign(s.desk, { air: ['gacha', `term:${asks!.id}`], focus: 'gacha', faceFills: false })
  s.lights.on = null
  const loud = (): string[] => drawn().match(/(?<=class=")[^"]*\bloud\b[^"]*/g) ?? []
  refresh()
  expect(drawn()).toContain('tm-card ask')
  expect(loud()).toHaveLength(1)
  s.lights.on = { feeling: 'angry', cue: 'defeat', at: s.clock.sec, until: s.clock.sec + 15, face: 'none', rightSec: 0, judgedSec: 0 }
  refresh()
  expect(loud()).toEqual([])
})

// Private windows and blocked site data throw on every read; older builds and other pages leave anything behind.
it.each(['throws', '{not json', '[1,2]'])('the page opens when browser storage holds %s', async (held) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const read = () => {
    if (held === 'throws') throw new Error('blocked')
    return held
  }
  vi.stubGlobal('localStorage', { getItem: read, setItem: read, removeItem: read })
  vi.stubGlobal('location', { search: '' })
  vi.resetModules()
  const page = await import('./App')
  const store = await import('./store')
  renderToStaticMarkup(<page.App />)
  for (const s of [createGame(1), fixtureState('midRun')]) {
    store.loadState(s)
    renderToStaticMarkup(<page.PhaseScreen />)
  }
})
