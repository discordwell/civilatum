// The run's save stands on every slice of the state: any system may add a field, and players' saves outlive the code.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { botInput, startPlaytest, step as stepDrive } from '../builds'
import { PROFILES, botActions, makeBot } from '../sim/bot'
import { createGame, dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { panesOf } from '../sim/systems/desk'
import { soundKey } from '../sim/systems/senses'
import { stateProblems } from '../sim/testkit'
import { TICK_SEC } from '../sim/types'
import type { GameState } from '../sim/types'
import { PhaseScreen } from './App'
import { SAVE_KEY, lendDrive, readSave, saveGame } from './save'
import { loadState } from './store'

let kept: Map<string, string>
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React on useLayoutEffect in a string render
  kept = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  })
  vi.stubGlobal('location', { search: '' })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** The expert plays on for `sec` seconds. */
function playOn(s: GameState, sec: number): void {
  const bot = makeBot(PROFILES.expert, 5)
  for (let i = 0; i < sec / TICK_SEC && s.clock.phase === 'live'; i++) {
    for (const a of botActions(s, bot)) dispatch(s, a)
    step(s, TICK_SEC)
  }
}

/** The key paths of the records in `v`, arrays not entered. */
const paths = (v: unknown, at = ''): string[] =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
    ? Object.entries(v).flatMap(([k, x]) => [`${at}.${k}`, ...paths(x, `${at}.${k}`)])
    : []

// old-saves/ holds streams saved mid-way by earlier builds, each named by its commit: two early ones that lack fields,
// and a day 6 full of names the content may since have changed (mails, harness cards, spells, a shop rung). To add one:
// play a build to a live stream and keep what it wrote under streamer/save.
const OLD = fileURLToPath(new URL('./old-saves/', import.meta.url))
it.each(readdirSync(OLD))('a run saved by an older build loads, plays on and draws: %s', (name) => {
  const raw = readFileSync(join(OLD, name), 'utf8')
  kept.set(SAVE_KEY, raw)
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  const was = (JSON.parse(raw) as { state: GameState }).state
  const s = read.state
  expect([s.clock.day, s.clock.sec, s.audience.fans, s.money.balance]).toEqual([
    was.clock.day,
    was.clock.sec,
    was.audience.fans,
    was.money.balance,
  ])
  const has = new Set(paths(s))
  expect(paths(createGame(s.seed)).filter((p) => !has.has(p))).toEqual([])
  playOn(s, 60)
  expect(s.clock.sec).toBeGreaterThan(was.clock.sec + 30)
  expect(stateProblems(s)).toEqual([])
  loadState(s)
  for (const pane of panesOf(s.desk)) {
    dispatch(s, { type: 'desk/focus', pane })
    expect(renderToStaticMarkup(createElement(PhaseScreen)).length, pane).toBeGreaterThan(1000)
  }
}, 60_000)

// The save is JSON: a Map, an Infinity or a value kept outside the state comes back as something else.
it('a run saved mid-stream goes on as it would have without the reload, whatever a system keeps in its state', () => {
  const s = fixtureState('agents')
  s.senses.heard = [] // the one thing a save leaves out, below
  saveGame(s)
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  const back = read.state
  playOn(s, 90)
  playOn(back, 90)
  const bare = (x: GameState) => ({ ...x, pending: [], outbox: [] })
  expect(bare(back)).toEqual(bare(s))
}, 60_000)

it('a playtest saved mid-drive goes on from the same tick after a reload, whatever the engine keeps', async () => {
  const s = fixtureState('playtest')
  const drive = startPlaytest(s.build.playtest!)
  while (drive.phase !== 'drive') stepDrive(drive, botInput(drive))
  for (let i = 0; i < 60 * 5; i++) stepDrive(drive, botInput(drive))
  const unlend = lendDrive(() => drive)
  saveGame(s)
  unlend()
  vi.resetModules()
  const { getState, resumedFrom } = await import('./store')
  expect(getState().clock).toMatchObject({ day: s.clock.day, sec: s.clock.sec, paused: true })
  const back = resumedFrom()!.drive!
  for (let i = 0; i < 60 * 20; i++) {
    stepDrive(drive, botInput(drive))
    stepDrive(back, botInput(back))
  }
  expect(back).toEqual(drive)
}, 60_000)

it('no word the microphone heard is in the save, wherever a system keeps it', () => {
  const s = fixtureState('midRun')
  dispatch(s, { type: 'stream/senses', mic: 'speech', camera: false })
  dispatch(s, { type: 'stream/heard', words: ['quiet', 'zyzzyva'], final: true })
  step(s, TICK_SEC)
  saveGame(s)
  const saved = kept.get(SAVE_KEY)!
  expect(saved).not.toContain('zyzzyva')
  expect(saved).not.toContain(soundKey('zyzzyva'))
}, 60_000)
