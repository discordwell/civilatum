// The run's save stands on every slice of the state: any system may add a field, and players' saves outlive the code.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { botInput, startPlaytest, step as stepDrive } from '../builds'
import { PROFILES, botActions, makeBot } from '../sim/bot'
import { dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { soundKey } from '../sim/systems/senses'
import { TICK_SEC } from '../sim/types'
import type { GameState } from '../sim/types'
import { SAVE_KEY, lendDrive, readSave, saveGame } from './save'

let kept: Map<string, string>
beforeEach(() => {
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
