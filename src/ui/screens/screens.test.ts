import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GROCERIES } from '../../content/food'
import { TIERS } from '../../content/tiers'
import { createGame, dispatch, step } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { ECONOMY, FOOD_LABEL } from '../../sim/systems/economy'
import { TICK_SEC, WORK_END_MIN } from '../../sim/types'
import type { Ending, GameState, Meeting } from '../../sim/types'
import { getState, inputMode, loadState, newGame, timeScale, urlInput, urlRealism } from '../store'
import { calendarRange, layoutMeetings } from './calendar'
import { REALISM_RULES } from '../../sim/systems/agents/tuning'
import { REALISM_COPY, bestText, breachWord, continueCopy, eraOf, goButtons, gradeLetter, morningTip, realismLabel, shareLine } from './copy'
import { KEY_GATES, keyGate } from './hooks'
import type { KeyGate } from './hooks'
import { ledgerRows, progressPct, progressUnits, tierPosition, tierPositionBefore } from './ledger'
import { clearSave, endTrial, failTrial, hasLooked, loadSavedGame, markLooked, readBest, readInputPref, readSave, recordWin, saveGame, stateShape, writeInputPref, writeRealismPref } from './save'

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

// A real day: hold off the hackers, do the job in work hours, prompt the first agent after.
function play(s: GameState, sec: number): void {
  for (let t = 0; t < sec && s.clock.phase === 'day'; t += TICK_SEC) {
    const w = s.work
    const node = s.incident.nodes.find((n) => n.state === 'probed' || n.state === 'compromised')
    if (s.incident.containing) {
      // hands busy until it is done
    } else if (node) {
      if (s.player.view !== 'work') dispatch(s, { type: 'player/look', view: 'work' })
      dispatch(s, { type: 'incident/contain', nodeId: node.id })
    } else if (s.clock.minute < WORK_END_MIN) {
      if (s.player.view !== 'work') dispatch(s, { type: 'player/look', view: 'work' })
      const ping = w.pings.find((p) => p.state === 'open')
      const mail = w.emails.find((e) => e.state === 'open')
      const ring = w.meetings.find((m) => m.state === 'ringing')
      const call = w.meetings.find((m) => m.state === 'joined' && m.callout)
      if (ping) dispatch(s, s.work.app === 'chat' ? { type: 'work/ping', pingId: ping.id, reply: Math.max(0, ping.replies.findIndex((r) => r.good)) } : { type: 'work/app', app: 'chat' })
      else if (ring) dispatch(s, { type: 'work/joinMeeting', meetingId: ring.id })
      else if (call) dispatch(s, { type: 'work/answerCallout', meetingId: call.id })
      else if (mail && s.work.app !== 'mail') dispatch(s, { type: 'work/app', app: 'mail' })
      else if (mail && mail.kind !== 'ask') dispatch(s, { type: 'work/archive', emailIds: [mail.id] })
      else if (mail && mail.replyTyped < mail.replyText.length) dispatch(s, { type: 'work/typeReply', emailId: mail.id, keys: 2 })
      else if (mail) dispatch(s, { type: 'work/respond', emailId: mail.id })
    } else {
      if (s.player.view !== 'home') dispatch(s, { type: 'player/look', view: 'home' })
      const a = s.agents.list[0]
      if (a && a.status === 'idle') {
        dispatch(s, { type: 'agents/type', agentId: a.id, keys: 4 })
        if (a.draft.length >= 90) dispatch(s, { type: 'agents/send', agentId: a.id })
      }
    }
    step(s, TICK_SEC)
  }
}

describe('save file', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
  afterEach(() => vi.unstubAllGlobals())

  it('round-trips a run in progress', () => {
    const s = createGame(42, 'staff')
    s.clock.day = 3
    s.economy.money = 123
    expect(saveGame(s, 1000)).toBe(true)
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.info).toEqual({ day: 3, realism: 'staff', input: 'mash', tier: 0, money: 123, savedAt: 1000, phase: 'brief' })
    expect(read.state.seed).toBe(42)
    expect(read.state.clock.day).toBe(3)
  })

  // (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing--slow the
  // game progression down proportionately."
  it('remembers the input mode a run is played in, and Continue plays on in it', () => {
    newGame('standard', 7, 'type')
    expect(saveGame(getState(), 0)).toBe(true)
    newGame('vibes', 8, 'mash') // the title, after: a new run on mash
    expect(inputMode()).toBe('mash')
    const read = readSave()
    expect(read.ok && read.info.input).toBe('type')
    expect(loadSavedGame()).toBe(true)
    expect(inputMode()).toBe('type')
    expect(getState().seed).toBe(7)
    expect(timeScale()).toBeLessThan(1)

    // A save written before there were input modes was mashed.
    const file = JSON.parse(localStorage.getItem('civilatum/save')!)
    delete file.info.input
    localStorage.setItem('civilatum/save', JSON.stringify(file))
    const old = readSave()
    expect(old.ok && old.info.input).toBe('mash')
    expect(loadSavedGame()).toBe(true)
    expect(inputMode()).toBe('mash')
    expect(timeScale()).toBe(1)

    file.info.input = 'dictate'
    localStorage.setItem('civilatum/save', JSON.stringify(file))
    expect(readSave()).toEqual({ ok: false, reason: 'corrupt' })
    endTrial()
    loadState(createGame(1), 'mash')
  })

  it('does not save a finished run, and clears', () => {
    const s = createGame(1)
    s.clock.phase = 'lost'
    expect(saveGame(s)).toBe(false)
    expect(readSave()).toEqual({ ok: false, reason: 'none' })
    s.clock.phase = 'brief'
    saveGame(s)
    clearSave()
    expect(readSave()).toEqual({ ok: false, reason: 'none' })
  })

  it('refuses a save from another version and unreadable data', () => {
    saveGame(createGame(1))
    const file = JSON.parse(localStorage.getItem('civilatum/save')!)
    localStorage.setItem('civilatum/save', JSON.stringify({ ...file, version: file.version + 1 }))
    expect(readSave()).toEqual({ ok: false, reason: 'old' })
    localStorage.setItem('civilatum/save', '{not json')
    expect(readSave()).toEqual({ ok: false, reason: 'corrupt' })
    localStorage.setItem('civilatum/save', '[1, 2]')
    expect(readSave()).toEqual({ ok: false, reason: 'corrupt' })
  })

  it('continues a saved morning exactly as the run would have gone on', () => {
    const s = createGame(11, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    play(s, 1200)
    dispatch(s, { type: 'clock/nextDay' })
    expect(s.clock).toMatchObject({ day: 2, phase: 'brief' })
    expect(saveGame(s)).toBe(true)
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    const next = (g: GameState) => {
      dispatch(g, { type: 'clock/startDay' })
      play(g, 1200)
      return JSON.stringify({ ...g, outbox: [] })
    }
    const loaded = next(read.state)
    expect(JSON.parse(loaded).clock).toMatchObject({ day: 2, phase: 'summary' })
    expect(loaded).toBe(next(s))
  })

  // Regression: only the morning brief saved, so closing the tab on the night summary threw away the whole day.
  it('saves at the night summary, groceries and all, and Continue opens that night', () => {
    const s = createGame(11, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    play(s, 1200)
    expect(s.clock.phase).toBe('summary')
    dispatch(s, { type: 'economy/buyFood', foodId: GROCERIES[3]!.id, qty: 1 })
    expect(saveGame(s, 5)).toBe(true)
    const read = readSave()
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.info).toMatchObject({ day: 1, phase: 'summary', money: s.economy.money, tier: s.project.tier })
    expect(read.state.economy.fridge).toEqual(s.economy.fridge)
    expect(read.state.project.progress).toBe(s.project.progress)
    expect(continueCopy(read.info)).toEqual({ button: 'Continue night 1', opens: 'Opens the day 1 night report, groceries and all' })
    const sleep = (g: GameState) => {
      dispatch(g, { type: 'clock/nextDay' })
      return JSON.stringify({ ...g, outbox: [] })
    }
    expect(sleep(read.state)).toBe(sleep(s))
  })

  it('reads back every brief and summary of real days', () => {
    const s = createGame(23, 'staff')
    for (let day = 1; day <= 3 && s.clock.phase === 'brief'; day++) {
      expect(saveGame(s)).toBe(true)
      expect(readSave().ok).toBe(true)
      dispatch(s, { type: 'clock/startDay' })
      play(s, 2000)
      if ((s.clock.phase as string) !== 'summary') break
      expect(saveGame(s)).toBe(true)
      expect(readSave().ok).toBe(true)
      dispatch(s, { type: 'clock/nextDay' })
    }
    expect(s.clock.day).toBeGreaterThan(1)
  })

  // (user, 2026-11-28) The edge tab's arrow pulses toward a laptop this browser has never looked at.
  it('remembers which laptops this browser has looked at', () => {
    expect(hasLooked('work')).toBe(false)
    markLooked('work')
    expect(hasLooked('work')).toBe(true)
    expect(JSON.parse(localStorage.getItem('civilatum/looked')!)).toEqual(['work'])
    expect(hasLooked('home')).toBe(false)
    localStorage.setItem('civilatum/looked', '["work","home"]') // another tab looked
    expect(hasLooked('home')).toBe(true)
  })

  it('survives a browser that throws on storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    })
    expect(saveGame(createGame(1))).toBe(false)
    expect(readSave().ok).toBe(false)
    expect(readBest()).toEqual({})
    expect(() => clearSave()).not.toThrow()
  })
})

// Regression: a save from an earlier build passed the version check and froze the clock at 9:00 AM with a page
// error, and a save with a damaged info block left the title black for good.
describe('damaged and outdated saves', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
  afterEach(() => vi.unstubAllGlobals())
  type Json = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  const KEY = 'civilatum/save'
  const good = (): Json => {
    saveGame(createGame(9, 'standard'), 0)
    return JSON.parse(localStorage.getItem(KEY)!) as Json
  }
  const put = (file: unknown) => localStorage.setItem(KEY, JSON.stringify(file))

  it('fingerprints the state shape, so any change to GameState retires old saves', () => {
    const s = createGame(1)
    const base = stateShape(s)
    for (const seed of [2, 77]) for (const r of ['vibes', 'staff'] as const) expect(stateShape(createGame(seed, r))).toBe(base)
    const changed = (edit: (x: Json) => void) => {
      const x = structuredClone(s) as unknown as Json
      edit(x)
      return stateShape(x)
    }
    expect(changed((x) => ((x.feed.radarWarned = x.feed.signaled), delete x.feed.signaled))).not.toBe(base)
    expect(changed((x) => delete x.work.missStreak)).not.toBe(base)
    expect(changed((x) => (x.work.missStreak = '0'))).not.toBe(base)
    expect(changed((x) => (x.agents.list[0].runFrom = undefined))).not.toBe(base)
  })

  it('refuses the earlier build\'s save as old, and the same damage under a current header as corrupt', () => {
    const old = good()
    old.version = 1
    delete old.shape
    put(old)
    expect(readSave()).toEqual({ ok: false, reason: 'old' })

    const damaged = [
      (f: Json) => ((f.state.feed.radarWarned = f.state.feed.signaled), delete f.state.feed.signaled),
      (f: Json) => delete f.state.work.missStreak,
      (f: Json) => (f.state.work.missStreak = null),
      (f: Json) => delete f.state.work,
      (f: Json) => delete f.state.incident,
      (f: Json) => (f.state.agents.list[0].momentum = null), // NaN, saved
      (f: Json) => delete f.info.tier,
      (f: Json) => (f.info = {}),
      (f: Json) => (f.info.day = 'x'),
      (f: Json) => (f.info.phase = 'day'),
      (f: Json) => (f.info.day = 3), // says day 3, holds day 1
      (f: Json) => (f.state = []),
    ]
    for (const edit of damaged) {
      const f = good()
      edit(f)
      put(f)
      expect(readSave()).toEqual({ ok: false, reason: 'corrupt' })
    }
  })

  // Regression: a real night save without summary.headlines (what a build before that field would write) passed
  // every check, because a fresh game's summary is null and its lists are empty; Continue then drew a black page,
  // on every reload. The same went for items of those lists.
  it('refuses a real night save that lacks any field the game reads', () => {
    const s = createGame(11, 'standard')
    dispatch(s, { type: 'clock/startDay' })
    play(s, 1200)
    expect(s.clock.phase).toBe('summary')
    saveGame(s, 0)
    const file = JSON.parse(localStorage.getItem(KEY)!) as Json
    const fields: { path: string; parent: Json; key: string }[] = []
    const walk = (v: unknown, path: string) => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, `${path}[]`))
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) fields.push({ path: `${path}.${k}`, parent: v as Json, key: k }), walk(x, `${path}.${k}`)
    }
    walk(file.state, '')
    // What may be missing: optional fields, the id that only an upgrade target has, and the fridge's contents.
    const optional = /^\.economy\.fridge\.|\.compute\.accounts\[\]\.note$|\.feed\.posts\[\]\.(about|tagged)$|\.replies\[\]\.leak$|\.target\.id$/
    const tried = new Set<string>()
    for (const { path, parent, key } of fields) {
      if (tried.has(path)) continue
      tried.add(path)
      const value = parent[key]
      delete parent[key]
      put(file)
      expect(readSave().ok, path).toBe(optional.test(path))
      parent[key] = value
    }
    for (const path of ['.summary.headlines', '.summary.headlines[].text', '.economy.ledger[].label', '.work.meetings[].title', '.feed.posts[].text'])
      expect(tried, path).toContain(path)
  })

  it('discards a save that will not load, instead of keeping it on offer', () => {
    const f = good()
    delete f.state.feed.signaled
    put(f)
    expect(loadSavedGame()).toBe(false)
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  // The last line behind the checks: a screen that crashes drawing a Continue, before its day has drawn, discards
  // the save (App's guard then shows the title with "could not be read"). A crash after that, or in a fresh run,
  // keeps the save on offer.
  it('discards a loaded save whose screens crash before its day draws, and only then', () => {
    put(good())
    expect(failTrial()).toBe(false) // nothing loaded yet
    expect(loadSavedGame()).toBe(true)
    expect(failTrial()).toBe(true)
    expect(localStorage.getItem(KEY)).toBeNull()

    put(good())
    expect(loadSavedGame()).toBe(true)
    endTrial()
    expect(failTrial()).toBe(false)
    expect(readSave().ok).toBe(true)
  })
})

// Regression: opening ?fixture=won deleted the visitor's saved run and recorded a fake best score.
describe('dev pages', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
  afterEach(() => vi.unstubAllGlobals())

  it('never write or clear the real save, best scores or preferences', () => {
    saveGame(createGame(4), 0)
    recordWin('standard', 9, 'GS-15', 4, 0)
    writeRealismPref('staff')
    writeInputPref('type')
    const snapshot = () => ['civilatum/save', 'civilatum/best', 'civilatum/best/type', 'civilatum/realism', 'civilatum/input', 'civilatum/looked'].map((k) => localStorage.getItem(k))
    const before = snapshot()
    for (const search of ['?fixture=won', '?fixture=lost&seed=3', '?only=summary&fixture=summary', '?only=kit']) {
      vi.stubGlobal('location', { search })
      clearSave()
      expect(saveGame(fixtureState('summary'))).toBeNull()
      expect(recordWin('standard', 2, 'SES', 1, 0)).toEqual({ kind: 'unsaved' })
      expect(recordWin('standard', 2, 'SES', 1, 0, 'type')).toEqual({ kind: 'unsaved' })
      writeRealismPref('vibes')
      writeInputPref('mash')
      markLooked('home')
    }
    vi.stubGlobal('location', { search: '' })
    expect(snapshot()).toEqual(before)
    expect(readSave().ok).toBe(true)
  })
})

// Regression: ?realism= in a shared link was ignored by the title, and a junk value reached the state uncast.
describe('?realism=', () => {
  it('reads only a real mode', () => {
    expect(urlRealism(new URLSearchParams('?seed=5&realism=staff'))).toBe('staff')
    expect(urlRealism(new URLSearchParams('?realism=vibes'))).toBe('vibes')
    expect(urlRealism(new URLSearchParams('?realism=garbage'))).toBeNull()
    expect(urlRealism(new URLSearchParams('?realism='))).toBeNull()
    expect(urlRealism(new URLSearchParams(''))).toBeNull()
  })
})

// Regression (round 3 check): with a mash save, T then Enter continued in mash, and Vibes said "Just mash" beside a
// picked Type. Each button names its mode when the pick and the save differ.
describe('the title with an input mode picked', () => {
  it('names the mode of Continue and of New run when they differ', () => {
    const info = { day: 3, phase: 'brief' as const, input: 'mash' as const }
    expect(goButtons(info, 'mash', 'standard')).toEqual({ resume: 'Continue day 3', fresh: 'New run on Standard' })
    expect(goButtons(info, 'type', 'standard')).toEqual({ resume: 'Continue day 3 (mashed)', fresh: 'New typed run on Standard' })
    expect(goButtons({ ...info, input: 'type' }, 'mash', 'vibes')).toEqual({ resume: 'Continue day 3 (typed)', fresh: 'New mashed run on Vibes' })
  })

  it('says Vibes is just typing when typing is picked', () => {
    const vibes = REALISM_COPY.find((m) => m.id === 'vibes')!
    expect(realismLabel(vibes, 'mash')).toBe('Just mash')
    expect(realismLabel(vibes, 'type')).toBe('Just type')
    for (const m of REALISM_COPY.filter((m) => m.id !== 'vibes')) expect(realismLabel(m, 'type')).toBe(m.label)
  })
})

describe('?input=', () => {
  it('reads only a real input mode', () => {
    expect(urlInput(new URLSearchParams('?input=type'))).toBe('type')
    expect(urlInput(new URLSearchParams('?realism=staff&input=mash'))).toBe('mash')
    expect(urlInput(new URLSearchParams('?input=voice'))).toBeNull()
    expect(urlInput(new URLSearchParams(''))).toBeNull()
  })
})

describe('best scores', () => {
  beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
  afterEach(() => vi.unstubAllGlobals())

  // (user, 2026-11-30) "type the words ... slow the game progression down proportionately": score is still days, and a
  // typed run's record is its own. Mash keeps the key it always had, so records set before type mode stand.
  it('keeps the records of each input mode apart', () => {
    localStorage.setItem('civilatum/best', JSON.stringify({ standard: { days: 12, rank: 'GS-12', seed: 1, at: 0 } }))
    expect(readBest('mash').standard?.days).toBe(12)
    expect(readBest('type')).toEqual({})
    expect(recordWin('standard', 15, 'GS-9', 2, 0, 'type')).toEqual({ kind: 'first' })
    expect(recordWin('standard', 13, 'GS-10', 3, 0, 'type')).toEqual({ kind: 'faster', prevDays: 15 })
    expect(recordWin('standard', 14, 'GS-10', 4, 0, 'mash')).toEqual({ kind: 'slower', days: 12 })
    expect(readBest('type').standard?.days).toBe(13)
    expect(readBest().standard?.days).toBe(12)
    expect(bestText('standard', 13, { kind: 'faster', prevDays: 15 }, 13, 'type')).toBe('New fastest ship on Standard (typed). The old record was 15 days.')
    expect(shareLine({ kind: 'won', title: '', text: '', days: 13, rank: 'GS-10' }, 'standard', 6, 'type')).toContain('Standard (typed) mode')
  })

  it('remembers the input mode picked last, as it does the realism mode', () => {
    expect(readInputPref()).toBeNull()
    writeInputPref('type')
    expect(readInputPref()).toBe('type')
    localStorage.setItem('civilatum/input', '"voice"')
    expect(readInputPref()).toBeNull()
  })

  it('keeps the fastest win per mode', () => {
    expect(recordWin('standard', 14, 'GS-11', 1, 0)).toEqual({ kind: 'first' })
    expect(recordWin('standard', 16, 'GS-9', 2, 0)).toEqual({ kind: 'slower', days: 14 })
    expect(recordWin('standard', 11, 'GS-13', 3, 0)).toEqual({ kind: 'faster', prevDays: 14 })
    expect(recordWin('vibes', 20, 'GS-4', 4, 0)).toEqual({ kind: 'first' })
    expect(readBest().standard?.days).toBe(11)
    expect(readBest().vibes?.days).toBe(20)
    expect(readBest().staff).toBeUndefined()
  })

  // Regression: a second win in the same days (a shared ?seed replayed) and a win in a browser that blocks
  // storage both said "Your first ship on Standard. That is the record now."
  it('calls a tie a tie and claims no record a browser would not keep', () => {
    recordWin('standard', 3, 'SES', 42, 0)
    const tie = recordWin('standard', 3, 'SES', 42, 1)
    expect(tie).toEqual({ kind: 'tied', days: 3 })
    expect(bestText('standard', 3, tie, 3)).toBe('Ties your fastest on Standard: 3 days. The record stands.')
    // Regression: the slower line dropped its unit ("This run took 4.").
    expect(bestText('standard', 5, { kind: 'slower', days: 3 }, 3)).toBe('Your fastest on Standard is still 3 days. This run took 5 days.')

    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('blocked') }, removeItem: () => {} })
    const blocked = recordWin('staff', 9, 'GS-15', 7, 0)
    expect(blocked).toEqual({ kind: 'unsaved' })
    expect(bestText('staff', 9, blocked, undefined)).not.toMatch(/record now|fastest/)
  })
})

// Regression: keys left over from mash-typing skipped the night summary, the brief and the ending (and started a
// new run), because a screen ignored keys for only 450-900 ms after it opened.
describe('key gate', () => {
  /** The playtesters' mash: a letter every 60 ms, Enter every 1.6 s, from 3 s before the screen opens to `untilMs`. */
  function mash(untilMs: number): { at: number; key: string }[] {
    const keys: { at: number; key: string }[] = []
    for (let at = -3000; at < untilMs; at += 60) keys.push({ at, key: Math.round(at / 60) % 27 === 0 ? 'Enter' : 'a' })
    return keys
  }
  const acted = (gate: KeyGate, keys: { at: number; key: string }[]) => {
    const g = keyGate(gate, 0, keys.filter((k) => k.at < 0).at(-1)?.at)
    return keys.filter((k) => k.at >= 0).filter((k) => g.press(k.at))
  }

  it('takes no key while the player keeps mashing, on any screen', () => {
    for (const gate of Object.values(KEY_GATES)) expect(acted(gate, mash(20_000))).toEqual([])
  })

  it('arms after the player stops, and stays armed for a digit and then Enter', () => {
    for (const gate of Object.values(KEY_GATES)) {
      const stop = 4000
      const keys = [...mash(stop), { at: stop + gate.quietMs + 10, key: '2' }, { at: stop + gate.quietMs + 60, key: 'Enter' }]
      expect(acted(gate, keys).map((k) => k.key)).toEqual(['2', 'Enter'])
    }
  })

  it('waits out its minimum even when nobody was typing, the ending longest', () => {
    for (const gate of Object.values(KEY_GATES)) {
      const g = keyGate(gate, 1000)
      expect(g.readyAt()).toBe(1000 + gate.minMs)
      expect(g.press(1000 + gate.minMs - 1)).toBe(false)
    }
    const longest = Math.max(...Object.values(KEY_GATES).map((g) => g.minMs + g.quietMs))
    expect(KEY_GATES.ending.minMs + KEY_GATES.ending.quietMs).toBe(longest)
  })
})

const meeting = (id: string, startMin: number, endMin: number): Meeting => ({
  id,
  contentId: id,
  title: id,
  organizer: 'x',
  startMin,
  endMin,
  state: 'scheduled',
  ringLeft: 0,
  callout: null,
  calloutsLeft: 0,
  pendingCallouts: [],
  nextCalloutIn: 0,
})

describe('calendar layout', () => {
  it('puts overlapping meetings side by side and lone ones full width', () => {
    const placed = layoutMeetings([meeting('c', 780, 810), meeting('a', 600, 660), meeting('b', 630, 690), meeting('d', 690, 720)])
    const by = Object.fromEntries(placed.map((p) => [p.meeting.id, p]))
    expect(by.a).toMatchObject({ col: 0, cols: 2 })
    expect(by.b).toMatchObject({ col: 1, cols: 2 })
    expect(by.d).toMatchObject({ col: 0, cols: 1 }) // starts as b ends: a new cluster
    expect(by.c).toMatchObject({ col: 0, cols: 1 })
  })

  it('shows the work day, widened to whole hours around any meeting outside it', () => {
    expect(calendarRange([])).toEqual({ from: 540, to: 1020 })
    expect(calendarRange([meeting('early', 8 * 60 + 30, 9 * 60), meeting('late', 17 * 60, 17 * 60 + 30)])).toEqual({ from: 480, to: 1080 })
  })
})

describe('ledger', () => {
  it('runs from the true opening balance to the money you have now', () => {
    const { opening, rows } = ledgerRows(
      [
        { label: 'Salary', amount: 260, tone: 'good' },
        { label: 'Emails handled', tone: 'good' },
        { label: 'Rent and utilities', amount: -85, tone: 'neutral' },
      ],
      [
        { label: 'Salary', amount: 260 },
        { label: 'Rent and utilities', amount: -85 },
      ],
      312,
    )
    expect(opening).toBe(137)
    expect(rows.map((r) => r.balance)).toEqual([397, 312])
  })

  it('lists the money the summary leaves out, so the column adds up', () => {
    const { opening, rows } = ledgerRows(
      [
        { label: 'Rent and utilities', amount: -85, tone: 'neutral' },
        { label: 'Claude subscriptions (1)', amount: -5, tone: 'neutral' },
        { label: FOOD_LABEL, amount: -20, tone: 'neutral' },
        { label: 'Salary', amount: 260, tone: 'good' },
      ],
      [
        { label: 'Research: CLAUDE.md', amount: -40 },
        { label: 'Delivery: Delivery Burrito', amount: -19 },
        { label: 'Groceries: Desk Ramen', amount: -1 },
        { label: 'Rent and utilities', amount: -85 },
        { label: 'Claude subscriptions', amount: -5 },
        { label: 'Salary', amount: 260 },
      ],
      510,
    )
    expect(opening).toBe(400)
    expect(rows.map((r) => r.label)).toEqual(['Rent and utilities', 'Claude subscriptions (1)', FOOD_LABEL, 'Salary', 'Research: CLAUDE.md'])
    expect(rows.at(-1)?.balance).toBe(510)
  })

  it('balances with one line for anything still unaccounted for', () => {
    const { opening, rows } = ledgerRows([{ label: 'Salary', amount: 260, tone: 'good' }], [{ label: 'Salary', amount: 260 }, { label: 'Mystery', amount: 0.001 }], 660)
    expect(opening).toBeCloseTo(400)
    expect(rows.map((r) => r.label)).toEqual(['Salary'])
    const off = ledgerRows([{ label: 'Salary', amount: 300, tone: 'good' }], [{ label: 'Salary', amount: 260 }], 660)
    expect(off.rows.map((r) => [r.label, r.amount])).toEqual([
      ['Salary', 300],
      ['Other spending', -40],
    ])
    expect(off.rows.at(-1)?.balance).toBe(660)
  })

  it('never rounds progress up to look finished', () => {
    expect(progressUnits(89.64)).toBe('89')
    expect(progressPct(89.64, 90)).toBe(99)
    expect(progressPct(90, 90)).toBe(100)
    expect(progressUnits(1234.9)).toBe('1,234')
  })

  it('knows where the tier bar stood this morning, across a tier reached today', () => {
    expect(tierPosition(3, 0)).toBe(3)
    // 100 into tier 3 after gaining 300 means 200 came from the end of tier 2.
    const need2 = TIERS[2]!.need
    expect(tierPositionBefore(3, 100, 300)).toBeCloseTo(2 + (need2 - 200) / need2)
    expect(tierPositionBefore(1, 10, 99999)).toBe(0)
    expect(tierPositionBefore(2, need2 / 2, 0)).toBeCloseTo(2.5)
  })
})

describe('copy', () => {
  const won: Ending = { kind: 'won', title: 't', text: '', days: 11, rank: 'GS-13' }

  it('writes the share line', () => {
    expect(shareLine(won, 'standard', 6)).toMatch(/^I shipped Civilatum in 11 days without getting fired\. Standard mode, rank GS-13\./)
    expect(shareLine({ ...won, days: 1, rank: '' }, 'vibes', 6)).toMatch(/^I shipped Civilatum in 1 day without getting fired\. Vibes mode\./)
    expect(shareLine({ ...won, kind: 'fired', days: 6 }, 'staff', 3)).toContain('fired on day 6')
    expect(shareLine({ ...won, kind: 'fired', days: 6 }, 'staff', 3)).toContain(`the ${eraOf(3)}.`)
  })

  // Regression: the share text linked the slash-less URL, a blank page on hosts that serve index.html there
  // without redirecting (the relative asset paths then resolve from the site root).
  it('links the game with its trailing slash', () => {
    for (const kind of ['won', 'fired', 'breach', 'broke'] as const) expect(shareLine({ ...won, kind }, 'standard', 3)).toMatch(/ discordwell\.com\/civilatum\/$/)
  })

  // Regression (in its old form): the Staff card said every stop is a decision card, but the run a card starts ends
  // in a plain stop. The marks now count prompts, the share the sim rolls for a stop a typed prompt led to.
  it('draws the card share the sim rolls, under labels of at most four words', () => {
    for (const m of REALISM_COPY) {
      expect(m.cardsIn10 / 10, m.id).toBeCloseTo(REALISM_RULES[m.id].cardChance, 1)
      expect(m.label.split(/\s+/).length, m.label).toBeLessThanOrEqual(4)
    }
    expect(REALISM_COPY.find((m) => m.id === 'vibes')!.cardsIn10).toBe(0)
  })

  it('reads grades and picks a tip that fits the morning', () => {
    expect(gradeLetter('C+')).toBe('C')
    expect(gradeLetter('-')).toBeNull()
    const s = createGame(3)
    expect(morningTip(s)).toMatch(/it locks/) // (user, 2026-11-27) the lock, on the first morning
    s.clock.day = 2
    expect(morningTip(s)).toMatch(/Hackers arrive today/)
    s.clock.day = 5
    s.incident.active = true
    s.incident.nodes = [{ id: 'n', name: 'N', state: 'compromised', timer: 0 }]
    expect(morningTip(s)).toMatch(/Contain first/)
    // the most urgent trouble wins: low job security over hunger, an empty fridge over a full one
    s.economy.hunger = 9
    s.economy.fridge = {}
    s.job.security = 30
    expect(morningTip(s)).toMatch(/Job security is low/)
    s.job.security = 80
    s.incident.nodes = []
    expect(morningTip(s)).toMatch(/fridge empty\. Order delivery/)
    s.economy.fridge = { ramen: 1 }
    expect(morningTip(s)).toMatch(/typing is slow/)
    s.economy.hunger = ECONOMY.hangryBelow + 5
    expect(morningTip(s)).toMatch(/fridge is one arrow key away/)
  })

  // Regression: with the captions gone, a breach whose hackers were in but quiet read "Stage 0" in red beside 0%,
  // and a morning at hunger 0 said "Getting hungry" while nothing said typing had slowed.
  it('says what a quiet breach and an empty stomach mean, in the words the brief keeps', () => {
    expect(breachWord({ active: false, stage: 0, publicKnown: false })).toBe('Quiet')
    expect(breachWord({ active: true, stage: 0, publicKnown: false })).toBe('Hackers in')
    expect(breachWord({ active: true, stage: 2, publicKnown: true })).toBe('Stage 2, public')
    const s = createGame(3)
    s.clock.day = 5
    s.economy.hunger = 0
    expect(morningTip(s)).toMatch(/^Starving: typing is slow/)
    s.economy.fridge = {}
    expect(morningTip(s)).toMatch(/^Starving, fridge empty/)
  })
})
