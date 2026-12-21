// What the player hears, checked without a speaker: which cue each event makes (the events of systems still being
// built included), which survive when one moment makes several, the warning as chat leaves, the bed, and the one
// mute. Levels are rendered and measured in Chrome by the sound bench: ?game=streamer&only=ui-audio.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch, drainOutbox } from '../../sim/core'
import type { GameState } from '../../sim/types'
import { isMuteKey, liveKey } from '../keys'
import { bedOf, cuesFor, mergeBatch, warningOf } from './cues'
import type { AnyEvent, Cue } from './cues'

function live(day = 2): GameState {
  const s = createGame(5)
  dispatch(s, { type: 'clock/goLive' })
  s.clock.day = day
  drainOutbox(s)
  return s
}

const ids = (cs: Cue[]): string[] => cs.map((c) => c.id)
const hear = (ev: AnyEvent, s = live()): string[] => ids(cuesFor(ev, s))
/** What one desk action sounds like, as the engine merges the moment. */
function moment(s: GameState, extra: Cue[], ...actions: Parameters<typeof dispatch>[1][]): string[] {
  for (const a of actions) dispatch(s, a)
  return ids(mergeBatch([...drainOutbox(s).flatMap((ev) => cuesFor(ev, s)), ...extra]))
}

describe('the desk', () => {
  it('cuts with a shutter when what is on air changes, and the tock of the landing is not doubled', () => {
    const s = live()
    expect(moment(s, [{ id: 'snap' }], { type: 'desk/air', pane: 'gacha', zone: 'fill' })).toEqual(['cut'])
  })

  it('knocks twice on a refused drop, and the refusal toast does not chime over it', () => {
    const s = live()
    dispatch(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 4, h: 4 } })
    drainOutbox(s)
    expect(moment(s, [{ id: 'toastBad' }], { type: 'desk/air', pane: 'deadwatch', zone: 'left' })).toEqual(['refuse'])
  })

  it('chimes a toast that has no sound of its own', () => {
    expect(ids(mergeBatch([{ id: 'toast' }]))).toEqual(['toast'])
  })
})

describe('the game', () => {
  it('opens the stream with a sting and closes it by how it ended', () => {
    expect(hear({ type: 'clock/live', day: 2 })).toEqual(['goLive'])
    expect(hear({ type: 'clock/end', day: 2, by: 'time' })).toEqual(['streamEnd'])
    expect(hear({ type: 'clock/end', day: 2, by: 'dead' })).toEqual(['chatLeft'])
    expect(hear({ type: 'clock/won', day: 9, sec: 200 })).toEqual(['won'])
  })

  it('alerts money by where it came from, and leaves Gacha Gamblor its own wins', () => {
    expect(hear({ type: 'money/in', kind: 'donations', amount: 50 })).toEqual(['donation'])
    expect(hear({ type: 'money/in', kind: 'gifts', amount: 250 })).toEqual(['sub'])
    expect(hear({ type: 'money/in', kind: 'sponsors', amount: 25_000 })).toEqual(['moneyIn'])
    expect(hear({ type: 'money/in', kind: 'gacha', amount: 900 })).toEqual([])
  })

  it('sounds the events of systems built after it, by the words they are named with', () => {
    expect(hear({ type: 'chat/giftSubs', count: 5 })).toEqual(['sub'])
    expect(hear({ type: 'chat/shoutout', outcome: 'raid' })).toEqual(['raid'])
    expect(hear({ type: 'chat/shoutout', outcome: 'donation' })).toEqual(['donation'])
    expect(hear({ type: 'inbox/guestsArrive' })).toEqual(['guestIn'])
    expect(hear({ type: 'guests/leave' })).toEqual(['guestOut'])
    expect(hear({ type: 'build/tierUp', tier: 3 })).toEqual(['tierUp'])
    expect(hear({ type: 'audience/moment', id: 1, kind: 'tier', valence: 1, size: 3 })).toEqual(['tierUp'])
    // An email is a toast, and the toast chimes; a word that merely contains "sub" is not a sub.
    expect(hear({ type: 'inbox/emailArrived' })).toEqual([])
    expect(hear({ type: 'chat/submitted' })).toEqual([])
  })
})

describe('the warning as chat leaves', () => {
  it('is silent above the leaving line, on day 1 (chat cannot leave) and while paused', () => {
    const s = live()
    s.audience.interest = 40
    expect(warningOf(s).level).toBe(0)
    const d1 = live(1)
    d1.audience.interest = 10
    expect(warningOf(d1).level).toBe(0)
    s.audience.interest = 5
    s.clock.paused = true
    expect(warningOf(s).level).toBe(0)
  })

  it('beats faster and louder as interest falls toward 0, then counts the 15 s', () => {
    const s = live()
    s.audience.interest = 18
    const early = warningOf(s)
    s.audience.interest = 4
    const late = warningOf(s)
    expect(late.level).toBeGreaterThan(early.level)
    expect(late.period).toBeLessThan(early.period)
    s.audience.interest = 0
    s.audience.deadSec = 6.4
    expect(warningOf(s)).toMatchObject({ level: 1, countdown: 6 })
  })

  it('starts the countdown on the event that chat is leaving, and its toast does not chime over the tick', () => {
    const s = live()
    expect(ids(mergeBatch([...cuesFor({ type: 'audience/zero' }, s), { id: 'toastBad' }]))).toEqual(['countdown'])
  })
})

describe('the bed', () => {
  it('fills out with a hyped chat, turns to the evening chords at 6 PM, and muffles as chat leaves', () => {
    const s = live()
    s.audience.interest = 30
    const slow = bedOf(s)
    s.audience.interest = 90
    s.clock.sec = 200
    const hyped = bedOf(s)
    expect(hyped.energy).toBeGreaterThan(slow.energy)
    expect(slow.music.evening).toBe(false)
    expect(hyped.music.evening).toBe(true)
    s.audience.interest = 5
    expect(bedOf(s).muffle).toBeGreaterThan(0.5)
  })

  it('plays calm on the bench and stops at the end of the run', () => {
    const s = createGame(5)
    expect(bedOf(s).music.phase).toBe('brief')
    expect(bedOf(s).room).toBe(false)
    s.clock.phase = 'won'
    expect(bedOf(s).music.phase).toBe('won')
  })
})

describe('the one mute', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('is remembered under the streamer/ prefix', async () => {
    const store = new Map<string, string>([['streamer/muted', '1']])
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    })
    vi.resetModules()
    const engine = await import('./engine')
    expect(engine.isMuted()).toBe(true)
    engine.setMuted(false)
    expect(store.get('streamer/muted')).toBe('0')
  })

  it('is Alt+Shift+M, which is not the sim\'s minimize', () => {
    const k = { code: 'KeyM', key: 'M', alt: true, shift: true }
    expect(isMuteKey(k)).toBe(true)
    expect(isMuteKey({ ...k, shift: false })).toBe(false)
    expect(liveKey(k, live())).toBeNull()
  })
})
