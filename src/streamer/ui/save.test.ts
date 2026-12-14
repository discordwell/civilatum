import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { BEST_KEY, SAVE_KEY, persist, readBest, readSave, saveGame } from './save'

/** A localStorage in memory, so each test starts from nothing. */
function memoryStorage(): Storage {
  const m = new Map<string, string>()
  return {
    get length() {
      return m.size
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  }
}

let store: Storage
beforeEach(() => {
  store = memoryStorage()
  vi.stubGlobal('localStorage', store)
  vi.stubGlobal('location', { search: '' })
})
afterEach(() => vi.unstubAllGlobals())

describe('the run\'s save', () => {
  it('keeps the bench under streamer/ and plays on from it exactly', () => {
    const s = fixtureState('bench')
    expect(saveGame(s)).toBe(true)
    expect(store.length).toBe(1)
    expect(store.key(0)).toBe('streamer/save')
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.info).toMatchObject({ day: s.clock.day, phase: 'bench' })
    expect(JSON.stringify(read.state)).toBe(JSON.stringify({ ...s, pending: [], outbox: [] }))
  })

  it('is not written mid-stream', () => {
    expect(saveGame(fixtureState('midRun'))).toBe(false)
    expect(readSave()).toEqual({ ok: false, reason: 'none' })
  })

  it('is refused when a build with another state shape wrote it', () => {
    saveGame(createGame(2))
    const file = JSON.parse(store.getItem(SAVE_KEY)!) as { shape: string }
    store.setItem(SAVE_KEY, JSON.stringify({ ...file, shape: 'deadbeef' }))
    expect(readSave()).toEqual({ ok: false, reason: 'old' })
  })

  it('is refused when its state cannot play', () => {
    saveGame(createGame(2))
    const file = JSON.parse(store.getItem(SAVE_KEY)!) as { state: { desk: { windows: unknown[] } } }
    file.state.desk.windows = []
    store.setItem(SAVE_KEY, JSON.stringify(file))
    expect(readSave()).toEqual({ ok: false, reason: 'corrupt' })
  })

  it('is never written by a dev page', () => {
    vi.stubGlobal('location', { search: '?game=streamer&fixture=bench' })
    expect(saveGame(fixtureState('bench'))).toBe(false)
    expect(store.getItem(SAVE_KEY)).toBeNull()
  })

  it('follows the run: saved on the bench and the summary, gone when the run ends, a win kept as a best', () => {
    const s = createGame(4)
    persist(s, [{ type: 'clock/bench', day: 1 }])
    expect(readSave().ok).toBe(true)
    const won = fixtureState('won')
    persist(won, [
      { type: 'clock/end', day: won.clock.day, by: 'won' },
      { type: 'clock/won', day: won.clock.day, sec: won.clock.score!.sec },
    ])
    expect(store.getItem(SAVE_KEY)).toBeNull()
    expect(store.getItem(BEST_KEY)).not.toBeNull()
    expect(readBest().micCamera).toEqual(won.clock.score)
  })
})

describe('the store', () => {
  it('carries on the saved run when the page loads', async () => {
    const s = createGame(9)
    dispatch(s, { type: 'desk/preset', slot: 2 })
    saveGame(s)
    vi.resetModules()
    const { getState } = await import('./store')
    expect(getState().seed).toBe(9)
    expect(getState().desk.lastPreset).toBe(2)
  })
})
