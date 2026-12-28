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

// Players' runs were saved on the desk of windows on a grid (to 2026-12-27).
it('a run saved on the old desk opens on this one, with what viewers saw on the stream', () => {
  const s = fixtureState('midRun')
  const at = (c: number, r: number, w: number, h: number) => ({ c, r, w, h })
  const win = (id: number, pane: string, rect: object, minimized = false) => ({ id, rect, tabs: [pane], active: pane, z: id, minimized, home: null })
  const windows = [
    win(1, 'term:1', at(0, 0, 3, 8)),
    win(2, 'gacha', at(3, 0, 3, 8)),
    win(3, 'facecam', at(4, 0, 2, 2)),
    win(4, 'chat', at(9, 0, 3, 8)),
    win(5, 'roblox', at(6, 2, 4, 3)),
    win(6, 'deadwatch', at(6, 2, 5, 4), true),
    win(7, 'inbox', at(6, 1, 6, 7), true),
  ]
  const desk = { frame: at(0, 0, 6, 8), windows, focus: 'roblox', presets: [null, null, null, null], lastPreset: 1, nextZ: 9, nextId: 9 }
  saveGame(s)
  const file = JSON.parse(kept.get(SAVE_KEY)!)
  kept.set(SAVE_KEY, JSON.stringify({ ...file, shape: 'before', state: { ...file.state, desk } }))
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  expect(read.state.desk).toEqual({
    panes: ['term:1', 'gacha', 'facecam', 'chat', 'roblox', 'deadwatch', 'inbox'],
    air: ['term:1', 'gacha'],
    cut: 0.5,
    faceFills: false,
    focus: 'term:1',
    back: null,
  })
}, 60_000)
