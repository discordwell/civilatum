// The run's save stands on every slice of the state: any system may add a field, and players' saves outlive the code.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TIERS, buildOfTier, startPlaytest } from '../builds'
import type { WorldTest } from '../builds/types'
import { createWorldTest, stepWorldTest, type Loaded } from '../builds/worldGame'
import { cones } from '../builds/worldGame.testkit'
import { PROFILES, botActions, makeBot } from '../sim/bot'
import { HANGS, WAITS, launch, showAt } from '../launch/timing'
import { dispatch, drainOutbox, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { playtestInput } from '../sim/systems/build'
import { soundKey } from '../sim/systems/senses'
import { stateProblems } from '../sim/testkit'
import { TICK_SEC } from '../sim/types'
import type { GameState } from '../sim/types'
import { buildNow } from '../world/land/build'
import { create, step as ride } from '../world/ride/engine'
import { SAVE_KEY, begunDrive, elsewhere, lendDrive, persist, readBest, readSave, saveGame, sensesClass } from './save'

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

// Players' runs were saved on the desk of windows on a grid (to 2026-12-27).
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
const OLD_DESK = { frame: at(0, 0, 6, 8), windows, focus: 'roblox', presets: [null, null, null, null], lastPreset: 1, nextZ: 9, nextId: 9 }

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

// Three seconds in Gacha threw the round away, and the stream still counted it as the same playtest (2026-12-28).
it('a playtest whose window has left the stream waits at its tick, for the window and for a reload', async () => {
  const s = fixtureState('playtest')
  const pt = s.build.playtest!
  const g: Loaded = { game: cones, w: buildNow(cones.map), create, step: ride }
  const drive = createWorldTest(buildOfTier(pt.tier), playtestInput(s, pt), g)
  for (let i = 0; i < 300; i++) stepWorldTest(drive, g, { drive: 1 }, false)
  const leaves = lendDrive(() => drive)
  leaves()
  expect(begunDrive(pt)).toBe(drive)
  saveGame(s)
  vi.resetModules()
  const { getState } = await import('./store')
  const back = (await import('./save')).begunDrive(getState().build.playtest!) as WorldTest
  expect([back.tick, back.world.tick, back.world.ride.at[2]]).toEqual([300, 300, expect.closeTo(drive.world.ride.at[2], 2)])
}, 60_000)

// Runs saved before the mouse, with seven tiers and fifteen features (sim/oldSaves.ts): 'longRoad' and 'supplies' are gone,
// Trail West was the fourth build, and a job, a bug, a stamp and a playtest may hang on any of them. Each has the old desk too.
it.each([3_500, 8_500])('a run saved on the old ladder with %i points goes on at the same points', (points) => {
  const s = fixtureState('agents')
  const { build } = s
  const old = ['car', 'track', 'blockyWorld', 'ramps', 'tricks', 'family', 'longRoad', 'supplies', 'packing', 'storm', 'damage']
  const each = { ...build.features.wagon, done: points / old.length, polishSum: (points / old.length) * 0.6, stamped: true }
  const was = {
    ...build,
    points,
    tier: points < 4_500 ? 3 : 5,
    features: Object.fromEntries(old.map((f) => [f, each])),
    bugs: { wheelsOff: 'known', fuelBackwards: 'hidden', voiceLoop: 'known', headlightsOff: 'hidden' },
    back: ['headlightsOff'],
    played: [1, 4],
    playtest: { tier: 4, seed: 9, bugs: ['voiceLoop'], known: ['voiceLoop'], sec: 20, showed: [], filed: [], kept: null, moments: 3, returned: [] },
  }
  s.agents.terminals[0]!.feature = 'longRoad' as never
  s.agents.terminals.find((t) => t.job)!.job!.feature = 'longRoad' as never
  s.agents.terminals[1]!.prompt.feature = 'supplies' as never
  saveGame(Object.assign(s, { build: was }))
  const file = JSON.parse(kept.get(SAVE_KEY)!)
  kept.set(SAVE_KEY, JSON.stringify({ ...file, version: 2, shape: 'before the mouse', state: { ...file.state, desk: OLD_DESK } }))
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  const b = read.state.build
  expect([Math.round(b.points), TIERS[b.tier]!.title]).toEqual(points === 3_500 ? [3_500, 'Last Exit'] : [8_500, 'Big Cheese (beta)'])
  expect(b.bugs.wheelsOff).toBe(points === 3_500 ? 'known' : 'absent')
  expect([b.playtest!.tier, startPlaytest(b.playtest!).build]).toEqual([b.tier, TIERS[b.tier]!.build])
  playOn(read.state, 60)
  expect(stateProblems(read.state)).toEqual([])
}, 60_000)

// The words in content/ are rewritten from version to version, and a save holds some by id. A run saved over a wrong turn
// deleted since was refused, or stopped the game as the turn came up.
it('a run saved over words this version no longer has goes on without them', () => {
  const s = fixtureState('agents')
  const [a, b] = s.agents.terminals.filter((t) => t.job)
  a!.job!.pass.turn = { id: 'since deleted', at: a!.job!.done + 20, state: 'coming', left: 0 }
  b!.job!.pass.turn = { id: 'since deleted', at: b!.job!.done, state: 'showing', left: 8 }
  b!.saved = { ...b!.prompt, text: 'what he was typing before the wrong turn', at: 12 }
  b!.prompt = { ...b!.prompt, text: 'NO NO NO', kind: 'steer', at: 0 }
  s.inbox.mail.push({ ...s.inbox.mail[0]!, id: 9001, def: 'since deleted', state: 'read' })
  s.inbox.open = 9001
  s.inbox.deals.push({ kind: 'offAir', mail: 9001, def: 'since deleted', pays: 1, source: 'deadwatch', broken: false })
  const { sec } = s.clock
  s.guests.visit = {
    ...{ guest: 'bcherny', startedAt: sec, endsAt: sec + 100, hello: true, nextAt: sec + 30, answered: 0, missed: 0 },
    open: { id: 9002, line: 'since deleted', guest: 'bcherny', at: sec, until: sec + 10 },
  }
  s.chat.rainbow = { id: 9003, viewer: 'since deleted', name: 'x', say: 'x', text: 'x', at: sec, until: sec + 10, talk: 0 }
  saveGame(s)
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  expect(read.state.agents.terminals.find((t) => t.id === b!.id)!.prompt).toEqual(b!.saved)
  playOn(read.state, 120)
  expect(stateProblems(read.state)).toEqual([])
}, 60_000)

// The minute after the second P is the one time a run is won and the stream still runs. Whatever a reload, a closed tab
// or midnight does to them, the score is the second P's.
it('a run saved in the show of its launch, and on the page after it, comes back there with the score it had', () => {
  const s = fixtureState('ready')
  s.clock.sec = 355 // midnight falls into the show
  dispatch(s, { type: 'build/publish' })
  persist(s, drainOutbox(s))
  const score = { day: s.clock.day, sec: 355 }
  expect(readBest()).toEqual({ [sensesClass(s)]: score })
  for (let i = 0; i < 40; i++) step(s)
  saveGame(s)
  const inShow = readSave()
  if (!inShow.ok) throw new Error(`refused: ${inShow.reason}`)
  const back = inShow.state
  expect(back.clock.phase).toBe('live')
  while (back.clock.phase === 'live') step(back)
  persist(back, drainOutbox(back))
  const after = readSave()
  if (!after.ok) throw new Error(`refused: ${after.reason}`)
  expect(after.state.clock).toMatchObject({ phase: 'won', score })
}, 60_000)

// The show stands still at its two buttons, and everybody who follows it (the pictures, the sound, his face, chat) works out from three numbers in the save where it is.
it('a run saved while the show waits for its button waits on, and has lost nothing by it once that is pressed', () => {
  const s = fixtureState('ready')
  const from = s.clock.sec
  dispatch(s, { type: 'build/publish' })
  const until = (st: typeof s, t: number) => {
    while (st.clock.sec - from < t) step(st)
  }
  dispatch(s, { type: 'build/press' }) // there is none yet
  until(s, launch.take + 1.5)
  saveGame(s)
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  const back = read.state
  expect(showAt(back.build.launch!, back.clock.sec)).toMatchObject({ t: launch.take, asks: 'take' })
  dispatch(back, { type: 'build/press' })
  const waited = back.clock.sec - from - launch.take
  step(back)
  expect(showAt(back.build.launch!, back.clock.sec).t).toBeGreaterThan(launch.take)
  // Nobody presses the second one: it goes by itself, and the show ends that much later.
  until(back, launch.end + waited + WAITS - 0.3)
  expect(back.clock.phase).toBe('live')
  until(back, launch.end + waited + WAITS)
  while (back.clock.phase === 'live' && back.clock.sec - from < 90) step(back)
  expect(back.clock.phase).toBe('won')
  expect(back.clock.sec - from).toBeCloseTo(launch.end + waited + WAITS, 0)
}, 60_000)

// Whoever pressed before the last pictures of the show were there looks at a bar that hangs until they are, and misses nothing of it (2027-01-01).
it('the upload hangs until the show is there, goes on by itself after a while, and ends that much later', () => {
  for (const [after, hung] of [[9, 9 - launch.stuck - 0.55], [2, 0], [null, HANGS]] as const) {
    const s = fixtureState('ready'), from = s.clock.sec
    dispatch(s, { type: 'build/publish', loads: true })
    while (after !== null && s.clock.sec - from < after) step(s)
    if (after !== null) dispatch(s, { type: 'build/loaded' })
    while (s.clock.phase === 'live' && s.clock.sec - from < 120) step(s)
    expect(s.clock.phase).toBe('won')
    expect(s.clock.sec - from).toBeCloseTo(launch.end + 2 * WAITS + hung, 0)
  }
}, 60_000)

// Published before the game went to the shop (to 2026-12-31): the card, and the days that follow, want to know what the shop says.
it('a run published before there was a shop opens on its card, with what the shop would have said', () => {
  const s = fixtureState('won')
  saveGame(s)
  const file = JSON.parse(kept.get(SAVE_KEY)!)
  const { at, viewers, playing } = file.state.build.launch
  file.state.build.launch = { at, viewers, playing }
  kept.set(SAVE_KEY, JSON.stringify(file))
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  expect(read.state.build.launch).toEqual({ ...s.build.launch, take: 0, release: 0 })
}, 60_000)

// Runs saved before the receipt of the run was counted (to 2026-12-28).
it('a run saved without the counts of its receipt opens, and counts from what it can still show', () => {
  const s = fixtureState('playtest')
  saveGame(s)
  const file = JSON.parse(kept.get(SAVE_KEY)!)
  delete file.state.build.run
  delete file.state.build.launch
  delete file.state.gacha.most
  delete file.state.chat.faster
  kept.set(SAVE_KEY, JSON.stringify({ ...file, shape: 'before', state: { ...file.state, build: { ...file.state.build, published: false } } }))
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  expect(read.state.build.run.bugs).toBeGreaterThan(0) // the one that is known
  playOn(read.state, 60)
  expect(stateProblems(read.state)).toEqual([])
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

it('a run saved on the old desk opens on this one, with what viewers saw on the stream', () => {
  const s = fixtureState('midRun')
  saveGame(s)
  const file = JSON.parse(kept.get(SAVE_KEY)!)
  kept.set(SAVE_KEY, JSON.stringify({ ...file, shape: 'before', state: { ...file.state, desk: OLD_DESK } }))
  const read = readSave()
  if (!read.ok) throw new Error(`refused: ${read.reason}`)
  expect(read.state.desk).toEqual({
    panes: ['term:1', 'gacha', 'facecam', 'chat', 'roblox', 'deadwatch', 'inbox'],
    air: ['term:1', 'gacha'],
    cut: 0.5,
    faceFills: false,
    focus: 'term:1',
    back: null,
    lent: null,
  })
}, 60_000)

// Somebody opened the game in a second tab, streamed on there, and shut the first one: that one saved its old run over the new one (2026-12-31).
it('an older tab writes nothing over the run that was streamed on in another one, but the one he plays in does', () => {
  const s = fixtureState('agents')
  expect(saveGame(s)).toBe(true)
  const mine = kept.get(SAVE_KEY)!
  // The other tab takes it up and goes on.
  const file = JSON.parse(mine) as { state: GameState; info: { day: number }; by: string }
  const theirs = JSON.stringify({ ...file, by: 'another', state: { ...file.state, seed: file.state.seed + 1 } })
  kept.set(SAVE_KEY, theirs)
  expect([saveGame(s), kept.get(SAVE_KEY) === theirs, elsewhere()]).toEqual([false, true, true])
  // Looked at again it loads what lies there, and from then on it is its own.
  expect(readSave().ok).toBe(true)
  expect([elsewhere(), saveGame(s)]).toEqual([false, true])
  kept.set(SAVE_KEY, theirs)
  expect([saveGame(s, Date.now(), true), kept.get(SAVE_KEY) === theirs]).toEqual([true, false])
})
