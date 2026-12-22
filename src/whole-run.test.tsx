// One whole run of Civilatum, every system real, played by the bot the balance scripts use, drawn and saved as it
// goes. What it did is played again from the start and from a save.
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import { Player } from './bot/player'
import { PROFILES, PriorityPolicy } from './bot/policies'
import { createGame, dispatch, step } from './sim/core'
import { FIXTURES, fixtureState } from './sim/fixtures'
import { TICK_SEC } from './sim/types'
import type { Action, GameState } from './sim/types'
import { BriefScreen } from './ui/screens/BriefScreen'
import { EndingScreen } from './ui/screens/EndingScreen'
import { readSave, saveGame } from './ui/screens/save'
import { SummaryScreen } from './ui/screens/SummaryScreen'
import { DayScreen } from './ui/shell/DayScreen'
import { loadState } from './ui/store'

const SEED = 1
const REALISM = 'staff' // the mode with the most in it: every stop can bring a decision card
const MAX_TICKS = 400_000 // twice the longest run: past it the run is stuck

const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T
const screens = { brief: BriefScreen, day: DayScreen, summary: SummaryScreen, won: EndingScreen, lost: EndingScreen }

/** What the page shows of `s`, its events already handed out. */
function draw(s: GameState): string {
  loadState({ ...copy(s), outbox: [], pending: [] })
  const Screen = screens[s.clock.phase]
  return renderToStaticMarkup(<Screen />)
}

function notNumbers(v: unknown, path = ''): string[] {
  if (typeof v === 'number') return Number.isFinite(v) ? [] : [path]
  return v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => notNumbers(x, `${path}.${k}`)) : []
}

const inputs: { tick: number; action: Action }[] = []
const calm: GameState[] = [] // every brief and night summary
const drawn: { at: string; html: string }[] = []
let ticks = 0
let end: GameState
let noon: { state: string; tick: number; inputs: number } | null = null

beforeAll(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React on layout effects in a string render
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => m.set(k, v),
    removeItem: (k: string) => m.delete(k),
  })
  const s = createGame(SEED, REALISM)
  const bot = new Player(s, PROFILES.average, SEED, new PriorityPolicy(PROFILES.average))
  bot.onAction = (r) => {
    if (r.allowed) inputs.push({ tick: ticks, action: r.action })
  }
  const act = (action: Action) => {
    inputs.push({ tick: ticks, action })
    dispatch(s, action)
  }
  const look = () => drawn.push({ at: `day ${s.clock.day}, ${s.clock.minute | 0}, ${s.player.view}`, html: draw(s) })
  while (s.ending === null && ticks < MAX_TICKS) {
    if (s.clock.phase === 'day') {
      if (!noon && s.clock.day === 3 && s.clock.minute >= 12 * 60) {
        noon = { state: JSON.stringify(s), tick: ticks, inputs: inputs.length }
      }
      bot.update(TICK_SEC)
      step(s, TICK_SEC)
      if (++ticks % 150 === 0) look()
    } else {
      calm.push(copy({ ...s, outbox: [] }))
      look()
      if (s.clock.phase === 'brief') bot.startDay()
      act({ type: s.clock.phase === 'brief' ? 'clock/startDay' : 'clock/nextDay' })
    }
    bot.observe(s.outbox)
    s.outbox.length = 0
  }
  look()
  end = s
}, 120_000)

it('a whole run plays to an ending, with every number a number', () => {
  expect(end.ending).not.toBeNull()
  expect([...calm, end].flatMap((s) => notNumbers(s))).toEqual([])
})

/** The bot's own inputs again, from input `i` at `tick`. */
function replay(s: GameState, tick = 0, i = 0): GameState {
  for (; ; tick++) {
    for (; inputs[i]?.tick === tick; i++) dispatch(s, inputs[i]!.action)
    if (tick === ticks) break
    step(s, TICK_SEC)
    s.outbox.length = 0
  }
  s.outbox.length = 0
  return s
}

it('the same seed and the same actions give the same run', () => {
  expect(copy(replay(createGame(SEED, REALISM)))).toEqual(copy(end))
})

it('a run saved mid-day and loaded goes on exactly as the one that was never saved', () => {
  expect(copy(replay(JSON.parse(noon!.state) as GameState, noon!.tick, noon!.inputs))).toEqual(copy(end))
})

// The save check learns what a state may hold from the fixtures, so a field or a kind of value that a system starts
// writing and no fixture has would turn away real saves.
const turnedAway = (states: GameState[]): string[] =>
  states.filter((s) => (saveGame(s), !readSave().ok)).map((s) => `day ${s.clock.day}, ${s.clock.phase}, HR's file: ${s.job.plan?.stage ?? 'none'}`)

it('every morning and every night of the run can be saved and continued', () => {
  expect(turnedAway(calm)).toEqual([])
})

// The average player never meets HR. Saved on the brief with her waiting, a run was turned away as unreadable, and gone.
it('so can those of somebody whom HR calls in', () => {
  const s = createGame(SEED, 'standard')
  const bot = new Player(s, PROFILES.desk, SEED, new PriorityPolicy(PROFILES.desk))
  const nights: GameState[] = []
  while (s.clock.day < 6) {
    if (s.clock.phase === 'day') {
      bot.update(TICK_SEC)
      step(s, TICK_SEC)
    } else {
      nights.push(copy({ ...s, outbox: [] }))
      if (s.clock.phase === 'brief') bot.startDay()
      dispatch(s, { type: s.clock.phase === 'brief' ? 'clock/startDay' : 'clock/nextDay' })
    }
    bot.observe(s.outbox)
    s.outbox.length = 0
  }
  expect(new Set(nights.map((n) => n.job.plan?.stage))).toEqual(new Set([undefined, 'called', 'on', 'probation']))
  expect(turnedAway(nights)).toEqual([])
})

// Older builds' saves are told apart by the fields the check knows. One it does not know can be missing from an old
// save that is then let in, and draws a black page on every reload.
it('a save without any one field the running game writes is turned away', () => {
  const mayBeMissing = /^\.economy\.fridge\.|^\.job\.record\[\]\.(lost|went)\.\w+(\.example)?$|\.accounts\[\]\.note$|\.posts\[\]\.(about|tagged)$|\.leak$|\.target\.id$/
  const tried = new Set<string>()
  const letIn: string[] = []
  for (const s of calm) {
    saveGame(s)
    const file = JSON.parse(localStorage.getItem('civilatum/save')!) as { state: unknown }
    const walk = (v: unknown, path: string): void => {
      if (Array.isArray(v)) return v.forEach((x) => walk(x, `${path}[]`))
      if (!v || typeof v !== 'object') return
      const o = v as Record<string, unknown>
      for (const k of Object.keys(o)) {
        const at = `${path}.${k}`
        walk(o[k], at)
        if (tried.has(at) || mayBeMissing.test(at)) continue
        tried.add(at)
        const value = o[k]
        delete o[k]
        localStorage.setItem('civilatum/save', JSON.stringify(file))
        if (readSave().ok) letIn.push(at)
        o[k] = value
      }
    }
    walk(file.state, '')
  }
  expect(letIn).toEqual([])
}, 60_000)

it('every screen draws whatever the run brings, and every place and ending', () => {
  for (const name of FIXTURES) drawn.push({ at: name, html: draw(fixtureState(name)) })
  // Only where a word cannot be the text itself: the agents show code, "undefined" and all.
  const missing = / (?:class|style|transform|d|c?[xy]|r|width|height)="[^"]*\b(?:NaN|undefined)\b|\[object /
  expect(drawn.filter(({ html }) => missing.test(html)).map(({ at }) => at)).toEqual([])
})
