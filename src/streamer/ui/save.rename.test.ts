import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch, step } from '../sim/core'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'
import { TICK_SEC } from '../sim/types'
import { SAVE_KEY, readSave } from './save'

// (user, 2026-12-21) "go ahead and rename it as Deadwatch!" The saves in old-saves/ were written by the code before
// the free shooter was named Deadwatch, so its old name (the three forms below) stands in their keys, ids and words:
// the shooter's state, the audience's records of it, the window that shows it, the ask about it. Each goes on with
// all of it under the new name (save.ts deadwatchNamed), and the shooter plays on from it. Regression
// (rename-deadwatch): without that, the run read from such a save was refused as corrupt, its window naming a pane
// this build lacks.

const dir = join(dirname(fileURLToPath(import.meta.url)), 'old-saves')
const OLD = /overlock/i
/** The old name read as the new, in each of its three forms. */
const renamed = (t: string): string =>
  t.replaceAll('overlock', 'deadwatch').replaceAll('Overlock', 'Deadwatch').replaceAll('OVERLOCK', 'DEADWATCH')

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

/** Every leaf of `v` with the old name in its key path or its value: the path and the value. */
function named(v: unknown, path: string[] = [], out: [string[], unknown][] = []): [string[], unknown][] {
  if (isObj(v)) for (const [k, x] of Object.entries(v)) named(x, [...path, k], out)
  else if (path.some((k) => OLD.test(k)) || (typeof v === 'string' && OLD.test(v))) out.push([path, v])
  return out
}

/** The value at `path` in `v`, or undefined. */
const at = (v: unknown, path: string[]): unknown => path.reduce<unknown>((x, k) => (isObj(x) ? x[k] : undefined), v)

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

const saves = readdirSync(dir).filter((f) => f.endsWith('.json') && OLD.test(readFileSync(join(dir, f), 'utf8')))

describe('a save written before the shooter was named Deadwatch', { timeout: 60_000 }, () => {
  it('is kept in old-saves/', () => expect(saves.length).toBeGreaterThan(0))

  it.each(saves)('%s goes on with the shooter as it was, under the new name', (name) => {
    const raw = readFileSync(join(dir, name), 'utf8')
    const leaves = named((JSON.parse(raw) as { state: unknown }).state)
    expect(leaves.length).toBeGreaterThan(0)
    store.setItem(SAVE_KEY, raw)
    const read = readSave()
    expect(read.ok, name).toBe(true)
    if (!read.ok) return
    const s = read.state
    expect(JSON.stringify(s)).not.toMatch(OLD)
    for (const [path, v] of leaves) {
      expect(at(s, path.map(renamed)), path.join('.')).toEqual(typeof v === 'string' ? renamed(v) : v)
    }
    // It plays on: twenty seconds of the shooter on stream add to the day's kills it saved.
    if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    if (s.clock.phase === 'bench') dispatch(s, { type: 'clock/goLive' })
    dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
    const kills = s.deadwatch.today.kills
    const hands = deadwatchHands('practised', s.seed)
    for (let i = 0; i < 200 && s.clock.phase === 'live'; i++) {
      for (const a of playDeadwatch(hands, TICK_SEC)) dispatch(s, a)
      step(s, TICK_SEC)
    }
    expect(s.deadwatch.today.kills).toBeGreaterThan(kills)
  })
})
