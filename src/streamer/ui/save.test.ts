import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { botInput, step as stepDrive, startPlaytest } from '../builds'
import { clockText } from '../builds/hudText'
import type { DriveState } from '../builds/types'
import { PROFILES, botActions, makeBot, playDay } from '../sim/bot'
import { createGame, dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { clockLabel } from '../sim/systems/clock'
import { soundKey } from '../sim/systems/senses'
import { TICK_SEC } from '../sim/types'
import type { GameState } from '../sim/types'
import { BEST_KEY, SAVE_EVERY_MS, SAVE_KEY, lendDrive, persist, readBest, readSave, saveGame } from './save'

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

  // Regression (play-w3d, 2026-12-17): a reload mid-stream went back to the day's bench and lost the whole stream.
  it('keeps a stream mid-way, at its second', () => {
    const s = fixtureState('midRun')
    expect(s.clock.phase).toBe('live')
    expect(saveGame(s)).toBe(true)
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.info).toMatchObject({ day: s.clock.day, phase: 'live' })
    expect(read.state.clock.sec).toBe(s.clock.sec)
    expect(JSON.stringify(read.state)).toBe(JSON.stringify({ ...s, pending: [], outbox: [] }))
  })

  it('keeps a stream in its last seconds, which ends while the save is checked', () => {
    const s = fixtureState('midRun')
    s.clock.sec = 359.5
    expect(saveGame(s)).toBe(true)
    expect(readSave().ok).toBe(true)
  })

  // Nothing is gained by reloading: the dice, the silence clock and the mail clocks come back as they were, so the
  // same play after a reload plays out exactly as it would have without one. No reroll, no clock starting over.
  it('plays on from a stream mid-way exactly as the stream would have gone on', () => {
    /** Day 2 to midnight; with `reload`, the page goes at 2:20 PM (140 s) and the run carries on from its save. */
    const day2 = (profile: (typeof PROFILES)['keys' | 'expert'], reload: boolean): GameState => {
      const s = createGame(31)
      const bot = makeBot(profile, 31)
      playDay(s, bot)
      let reloaded = false
      playDay(s, bot, (t) => {
        if (!reload || reloaded || t.clock.sec < 140) return
        reloaded = true
        expect(saveGame(t)).toBe(true)
        const read = readSave()
        if (!read.ok) throw new Error(`the save did not read back: ${read.reason}`)
        for (const k of Object.keys(t)) delete (t as unknown as Record<string, unknown>)[k]
        Object.assign(t, read.state)
      })
      expect(s.clock).toMatchObject({ day: 2, phase: 'summary', endedBy: 'time' })
      return s
    }
    const bare = (x: GameState): string => JSON.stringify({ ...x, pending: [], outbox: [] })
    for (const profile of [PROFILES.keys, PROFILES.expert])
      expect(bare(day2(profile, true))).toBe(bare(day2(profile, false)))
  })

  // (privacy) The words recognized in a stream's last seconds went into the save with the senses slice.
  it('keeps none of the words the speech model heard', () => {
    const s = fixtureState('midRun')
    dispatch(s, { type: 'stream/senses', mic: 'speech', camera: false })
    dispatch(s, { type: 'stream/heard', words: ['quiet', 'waffle'], final: true })
    expect(s.senses.heard).toHaveLength(1)
    expect(saveGame(s)).toBe(true)
    expect(store.getItem(SAVE_KEY)).not.toContain(soundKey('waffle'))
    const read = readSave()
    expect(read.ok && read.state.senses.heard).toEqual([])
    expect(s.senses.heard).toHaveLength(1) // the stream itself still hears them for its few seconds
  })

  it('is refused when a build with another state shape wrote it', () => {
    saveGame(createGame(2))
    const file = JSON.parse(store.getItem(SAVE_KEY)!) as { shape: string }
    store.setItem(SAVE_KEY, JSON.stringify({ ...file, shape: 'deadbeef' }))
    expect(readSave()).toEqual({ ok: false, reason: 'old', day: 1 })
  })

  it('is refused when its state cannot play', () => {
    saveGame(createGame(2))
    const file = JSON.parse(store.getItem(SAVE_KEY)!) as { state: { desk: { windows: unknown[] } } }
    file.state.desk.windows = []
    store.setItem(SAVE_KEY, JSON.stringify(file))
    expect(readSave()).toEqual({ ok: false, reason: 'corrupt', day: 1 })
  })

  // Regression (user, 2026-12-19: "let's not have a time limit or fail state"): an older build ended a run at three
  // dead streams in a row or at day 20's end, and drew it lost. Such a run, stored, goes on as the next day's bench.
  it('carries on a run an older build stored as lost, as the next day\'s bench with its money, fans and build', () => {
    const s = createGame(5)
    const bot = makeBot(PROFILES.absent, 5)
    playDay(s, bot)
    playDay(s, bot) // day 1 cannot die; day 2 does
    expect(s.clock).toMatchObject({ phase: 'summary', day: 2, endedBy: 'dead' })
    const next = structuredClone(s)
    dispatch(next, { type: 'clock/nextDay' })
    saveGame(s)
    const file = JSON.parse(store.getItem(SAVE_KEY)!) as { info: Record<string, unknown>; state: GameState }
    // As the older build had it: the phase it drew the lost screen in, and why (raw JSON: this build has no such run).
    Object.assign(file.info, { phase: 'lost' })
    Object.assign(file.state.clock, { phase: 'lost', lostBy: 'channel', deadStreak: 3 })
    store.setItem(SAVE_KEY, JSON.stringify(file))
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.info).toMatchObject({ day: 3, phase: 'bench' })
    expect(read.state.clock).toMatchObject({ phase: 'bench', day: 3, score: null })
    expect(read.state.money.balance).toBe(next.money.balance)
    expect(read.state.audience.fans).toBe(next.audience.fans)
    expect(read.state.build.points).toBe(next.build.points)
    // It goes live and streams, and the screen for it is the bench, not an ending.
    const live = structuredClone(read.state)
    dispatch(live, { type: 'clock/goLive' })
    for (let i = 0; i < 100; i++) step(live, TICK_SEC)
    expect(live.clock).toMatchObject({ phase: 'live', day: 3 })
  }, 30_000)

  it('is never written by a dev page', () => {
    vi.stubGlobal('location', { search: '?game=streamer&fixture=bench' })
    expect(saveGame(fixtureState('bench'))).toBe(false)
    expect(store.getItem(SAVE_KEY)).toBeNull()
  })

  it('follows a stream: saved at once on going live, then every few seconds, not on every tick', () => {
    const s = createGame(4)
    dispatch(s, { type: 'clock/goLive' })
    persist(s, [{ type: 'clock/live', day: 1 }], 1_000_000)
    const first = readSave()
    expect(first.ok && first.info.phase).toBe('live')
    for (let i = 0; i < 10; i++) step(s, TICK_SEC)
    persist(s, [], 1_000_000 + SAVE_EVERY_MS - 1)
    expect(readSave().ok && (readSave() as { state: GameState }).state.clock.sec).toBe(0)
    persist(s, [], 1_000_000 + SAVE_EVERY_MS)
    const later = readSave()
    expect(later.ok && later.state.clock.sec).toBeCloseTo(1, 5)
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

// Each builds the midRun fixture, a day the expert plays: since it plays its second build on day 1 (fix-money-w3g-r2)
// these took 5 to 6 s alone and 8 to 9 s in the whole suite, past vitest's default 5 s.
// Each slow test carries its own timeout: vitest 2.1.9 did not apply this describe's to them (verify-day1-w3h-r3: the two
// below timed out at 5 s under load).
describe('the store', { timeout: 30_000 }, () => {
  // Regression (play-w3d, 2026-12-17): the page came back to the day's bench after a reload mid-stream.
  it('comes back to a stream paused at the second it left, and says so', async () => {
    const s = fixtureState('midRun')
    s.senses.config = { mic: 'level', camera: true }
    saveGame(s)
    vi.resetModules()
    const { getState, resumedFrom } = await import('./store')
    const t = getState()
    expect(t.clock).toMatchObject({ phase: 'live', day: s.clock.day, sec: s.clock.sec, paused: true })
    expect(t.rng).toBe(s.rng)
    expect(resumedFrom()).toEqual({
      day: s.clock.day,
      sec: s.clock.sec,
      senses: { mic: 'level', camera: true },
      drive: null,
    })
    // The senses bridge closes the devices on load; the pause card says where the stream was and offers them back.
    dispatch(t, { type: 'stream/senses', mic: 'off', camera: false })
    const { Paused } = await import('./screens/Screens')
    const card = renderToStaticMarkup(createElement(Paused, { s: t }))
    expect(card).toContain(`You left at ${clockLabel(s.clock.sec)} on day ${s.clock.day}`)
    expect(card).toContain('Turn the microphone and camera back on')
    dispatch(t, { type: 'clock/pause', paused: false })
    step(t, TICK_SEC)
    expect(resumedFrom()).toBeNull()
  }, 30_000)

  it('saves the stream where it stands when the page is hidden or closed', async () => {
    const on: Record<string, () => void> = {}
    const target = { addEventListener: (k: string, f: () => void) => void (on[k] = f), removeEventListener: () => {} }
    vi.stubGlobal('document', { ...target, hidden: false })
    vi.stubGlobal('window', target)
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const s = fixtureState('midRun')
    saveGame(s)
    vi.resetModules()
    const store = await import('./store')
    const stop = store.startTicker()
    store.act({ type: 'clock/pause', paused: false })
    for (let i = 0; i < 7; i++) step(store.getState(), TICK_SEC)
    on.pagehide!()
    stop()
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.state.clock.sec).toBeCloseTo(s.clock.sec + 0.7, 5)
    expect(read.state.clock.paused).toBe(true)
  })

  // Regression (verify-shell-w3e-r1, 2026-12-17): a save of another shape gave way to a new day-1 bench, and nothing
  // said the old run was gone. Saves now happen mid-stream, so a change to the state's shape would drop a live run.
  it('says so where yesterday goes when it cannot carry on the saved run', async () => {
    const s = fixtureState('midRun')
    saveGame(s)
    const file = JSON.parse(store.getItem(SAVE_KEY)!) as { shape: string }
    store.setItem(SAVE_KEY, JSON.stringify({ ...file, shape: 'deadbeef' }))
    vi.resetModules()
    const { getState, refusedSave } = await import('./store')
    expect(getState().clock).toMatchObject({ phase: 'bench', day: 1 })
    expect(refusedSave()).toEqual({ reason: 'old', day: s.clock.day })
    const { Yesterday } = await import('./bench/Panels')
    const panel = renderToStaticMarkup(createElement(Yesterday, { s: getState() }))
    expect(panel).toContain(`Your day ${s.clock.day} run was saved by another version of Streamer Mode`)
    expect(panel).toContain('A new run starts here.')
    dispatch(getState(), { type: 'clock/goLive' })
    expect(refusedSave()).toBeNull()
  })

  it('says so when the saved run cannot be read at all, and nothing when there was none', async () => {
    store.setItem(SAVE_KEY, '{"version":')
    vi.resetModules()
    const first = await import('./store')
    expect(first.refusedSave()).toEqual({ reason: 'corrupt', day: null })
    const { Yesterday } = await import('./bench/Panels')
    expect(renderToStaticMarkup(createElement(Yesterday, { s: first.getState() }))).toContain(
      'Your saved run could not be read. A new run starts here.',
    )
    store.clear()
    vi.resetModules()
    const fresh = await import('./store')
    expect(fresh.refusedSave()).toBeNull()
  })

  // Regression (verify-shell-w3e-r2, 2026-12-17): a reload during a playtest brought the stream back at its second but
  // started the playtest's drive over from its title, and that drive ran on under the pause card.
  it('comes back to a playtest at the tick its drive left, and the drive goes on as it would have', async () => {
    const s = fixtureState('playtest')
    const pt = s.build.playtest!
    const drive = startPlaytest(pt)
    while (drive.phase !== 'drive') stepDrive(drive, botInput(drive))
    for (let i = 0; i < 60 * 5; i++) stepDrive(drive, botInput(drive))
    const unlend = lendDrive(() => drive)
    saveGame(s)
    unlend()
    vi.resetModules()
    const { getState, resumedFrom } = await import('./store')
    expect(getState().build.playtest).toEqual(pt)
    const back = resumedFrom()!.drive!
    expect(back).toEqual(drive)
    // The Roblox window draws the drive where it was, frozen under the pause card.
    const { default: RobloxBody } = await import('./windows/roblox/body')
    const props = { pane: 'roblox', cells: { w: 7, h: 5 }, onAir: true, focused: true } as const
    const html = renderToStaticMarkup(createElement(RobloxBody, props))
    expect(html).toContain('data-phase="drive"')
    expect(html).toContain(clockText(drive))
    for (let i = 0; i < 60 * 20; i++) {
      stepDrive(drive, botInput(drive))
      stepDrive(back, botInput(back))
    }
    expect(back).toEqual(drive)
  }, 30_000)

  it('keeps no drive that is not the running playtest\'s, or that cannot go on', async () => {
    const s = fixtureState('playtest')
    const pt = s.build.playtest!
    const resumedDrive = async (d: DriveState): Promise<DriveState | null> => {
      const unlend = lendDrive(() => d)
      saveGame(s)
      unlend()
      vi.resetModules()
      const { resumedFrom } = await import('./store')
      return resumedFrom()!.drive
    }
    expect(await resumedDrive(startPlaytest(pt))).not.toBeNull()
    expect(await resumedDrive(startPlaytest({ ...pt, seed: pt.seed + 1 }))).toBeNull()
    const { car: _, ...noCar } = startPlaytest(pt)
    expect(await resumedDrive(noCar as DriveState)).toBeNull()
    const over = startPlaytest(pt)
    over.phase = 'over'
    expect(await resumedDrive(over)).toBeNull()
    // Four fresh imports of the store take about 6 s on a loaded machine, so the limit only guards against a hang.
  }, 30_000)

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
