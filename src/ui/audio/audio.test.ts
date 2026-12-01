// What the player hears, checked without a speaker: which events make which sounds on which side, how the
// mix follows where you stand, how the music grows with urgency, and that mute is remembered.
// The rendered levels (peaks, clipping, loudness) are checked in a browser by the sound bench: `?only=audio`.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { busyState } from '../../sim/fixtures'
import type { AgentStatus, GameEvent, GameState } from '../../sim/types'
import { cuesFor, memoryFrom, mergeBatch, ringHeard } from './cues'
import type { Cue } from './cues'
import { listenerOf, mixFor, musicInputsOf, totalUrgency } from './mix'
import type { Listener, MusicInputs } from './mix'
import { LAYER_AT, musicParams, stepNotes } from './music'
import type { MusicParams } from './music'
import { SOUNDS, SOUND_IDS } from './sounds'

const ids = (cs: Cue[]) => cs.map((c) => c.id)
const hear = (s: GameState, ev: GameEvent) => cuesFor(ev, s, memoryFrom(s))
const status = (from: AgentStatus, to: AgentStatus, agentId = 'agent2'): GameEvent => ({ type: 'agentStatus', agentId, from, status: to })
/** The busy fixture shows you Away, which locks the work laptop and silences it (user, 2026-11-27). Signed in: */
function signedIn(): GameState {
  const s = busyState()
  s.work.presence = 'active'
  s.work.awaySec = 0
  return s
}

describe('a locked work laptop (user, 2026-11-27)', () => {
  // The busy fixture shows you Away at the home laptop: the work laptop is locked, and a meeting you joined is
  // calling your name.
  const work: GameEvent[] = [
    { type: 'emailArrived', emailId: 'e9', urgency: 3 },
    { type: 'pingArrived', pingId: 'p9' },
    { type: 'emailMissed', emailId: 'e1' },
    { type: 'nodeProbed', nodeId: 'n1' },
    { type: 'nodeCompromised', nodeId: 'n1' },
    { type: 'meetingSkipped', meetingId: 'm3' },
  ]

  it('makes none of its own sounds and does not ring, unless cross-laptop alerts are researched', () => {
    const s = busyState()
    s.work.meetings[2]!.state = 'ringing'
    for (const ev of work) expect(hear(s, ev), ev.type).toEqual([])
    expect(ringHeard(s)).toBeUndefined()
    expect(ids(hear(s, { type: 'promptSent', agentId: 'agent1', quality: 1, kind: 'start' }))).toEqual(['promptSpin']) // home is not locked
    s.mods.crossAlerts = true
    for (const ev of work) expect(hear(s, ev).length, ev.type).toBeGreaterThan(0)
    expect(ringHeard(s)?.id).toBe('m3')
    const open = signedIn()
    open.work.meetings[2]!.state = 'ringing'
    expect(ringHeard(open)?.id).toBe('m3')
  })

  it('faces you at the work laptop at its lock screen, not away from the desk', () => {
    const s = busyState()
    s.player.view = 'work'
    s.work.signin = { code: '1234', codeIn: 0, typed: 1 }
    expect(listenerOf(s)).toMatchObject({ view: 'work', away: false })
  })

  it('buzzes your phone through the lock when the code arrives, buzzes a wrong digit, and chimes you in', () => {
    const s = busyState()
    expect(ids(hear(s, { type: 'signIn', step: 'code' }))).toEqual(['phone'])
    expect(ids(hear(s, { type: 'signIn', step: 'wrong' }))).toEqual(['deny'])
    expect(ids(hear(signedIn(), { type: 'signIn', step: 'in' }))).toEqual(['unlock'])
  })

  it('still clicks shut, and a meeting you already joined still calls your name through it', () => {
    const s = busyState()
    expect(ids(hear(s, { type: 'presence', presence: 'away' }))).toEqual(['away'])
    expect(ids(hear(s, { type: 'calledOn', meetingId: 'm2' }))).toEqual(['calledOn'])
    expect(ids(hear(s, { type: 'calloutMissed', meetingId: 'm2' }))).toEqual(['miss'])
  })

  it('keeps its urgency out of the music', () => {
    const s = busyState()
    const locked = musicInputsOf(s).urgency
    s.mods.crossAlerts = true
    expect(musicInputsOf(s).urgency).toBeGreaterThan(locked)
    expect(musicInputsOf(signedIn()).urgency).toBeGreaterThan(locked)
  })
})

describe('which events make which sounds', () => {
  it('pans every sound to where it happens: work left, home right, the game in the middle', () => {
    const s = signedIn()
    expect(hear(s, { type: 'emailArrived', emailId: 'e1', urgency: 3 })).toEqual([{ id: 'mail', side: 'work', p: { n: 3 } }])
    expect(hear(s, { type: 'emailHandled', emailId: 'e1', action: 'archive', by: 'you', result: 'wrong' })[0]!.side).toBe('work')
    expect(hear(s, { type: 'nodeCompromised', nodeId: 'n1' })[0]!.side).toBe('work')
    expect(hear(s, { type: 'promptSent', agentId: 'agent1', quality: 0.9, kind: 'start' })[0]!.side).toBe('home')
    expect(hear(s, { type: 'usageLimit', accountId: 'acct1' })[0]!.side).toBe('home')
    expect(hear(s, { type: 'tierUp', tier: 4 })).toEqual([{ id: 'tierUp', side: 'center', p: { n: 4 } }])
    // A neighbour at your door has to be heard from any view, the hallway included.
    expect(hear(s, { type: 'neighborKnock', neighborId: 'dolores', why: 'ask' })[0]!.side).toBe('center')
  })

  it('chimes when an agent stops only once the visibility research is bought', () => {
    const s = busyState()
    for (const vis of [0, 1]) {
      s.mods.agentVisibility = vis
      expect(hear(s, status('working', 'idle'))).toEqual([])
      expect(hear(s, status('working', 'deciding'))).toEqual([])
      expect(hear(s, status('working', 'drifting'))).toEqual([])
    }
    s.mods.agentVisibility = 2
    expect(hear(s, status('working', 'idle'))).toEqual([{ id: 'agentStop', side: 'home', p: { n: 1 } }])
    expect(ids(hear(s, status('working', 'deciding')))).toEqual(['agentDecide'])
    expect(ids(hear(s, status('working', 'drifting')))).toEqual(['drift'])
    // Each agent rings its own note, so you can tell which one stopped.
    expect(hear(s, status('working', 'idle', 'agent3'))[0]!.p).toEqual({ n: 2 })
    // Going idle from a reset or a usage limit is not "stopping".
    expect(hear(s, status('limited', 'idle'))).toEqual([])
  })

  // (user, 2026-11-30) The stream shows a wrong turn at any visibility; the hooks' chime only makes it easier to catch.
  it('sounds a wrong turn only once the hooks chime, and your steer like a right call', () => {
    const s = busyState()
    const turn = (stage: 'taken' | 'steered' | 'caught' | 'landed') => ({ type: 'wrongTurn', agentId: 'agent1', turnId: 'square-grid', stage }) as const
    for (const vis of [0, 1]) {
      s.mods.agentVisibility = vis
      expect(hear(s, turn('taken'))).toEqual([])
    }
    s.mods.agentVisibility = 2
    expect(ids(hear(s, turn('taken')))).toEqual(['drift'])
    expect(ids(hear(s, turn('steered')))).toEqual(['decisionRight'])
    expect(hear(s, turn('caught'))).toEqual([])
    expect(hear(s, turn('landed'))).toEqual([])
  })

  it('always sounds a permission prompt, whatever the visibility', () => {
    const s = busyState()
    s.mods.agentVisibility = 0
    expect(ids(hear(s, status('working', 'blocked')))).toEqual(['permission'])
  })

  it('plays a stage sting only when the stage goes up', () => {
    const s = signedIn()
    const mem = memoryFrom(s) // heat stage 1, breach stage 2 in the fixture
    expect(ids(cuesFor({ type: 'heatStage', stage: 2 }, s, mem))).toEqual(['heatStage'])
    expect(cuesFor({ type: 'heatStage', stage: 2 }, s, mem)).toEqual([])
    expect(cuesFor({ type: 'heatStage', stage: 1 }, s, mem)).toEqual([])
    expect(ids(cuesFor({ type: 'heatStage', stage: 2 }, s, mem))).toEqual(['heatStage'])
    expect(cuesFor({ type: 'breachStage', stage: 2 }, s, mem)).toEqual([])
    expect(cuesFor({ type: 'breachStage', stage: 3 }, s, mem)).toEqual([{ id: 'breachStage', side: 'work', p: { n: 3 } }])
  })

  it('keeps quiet when an autonomous agent punts its own decision', () => {
    const s = busyState()
    const ev: GameEvent = { type: 'decisionMade', agentId: 'agent3', cardId: 'c', correct: false, punted: true }
    expect(hear(s, ev)).toEqual([]) // agent3 is autonomous in the fixture
    expect(hear(s, { ...ev, agentId: 'agent2' })).toEqual([{ id: 'decisionWrong', side: 'home', p: { v: 0.7 } }])
  })

  it('stays silent for the constant background events', () => {
    const s = busyState()
    for (const ev of [
      { type: 'output', units: 4, visible: true },
      { type: 'heat', delta: 0.1, reason: 'commits' },
      { type: 'security', delta: -1, reason: 'away' },
      { type: 'toast', toastId: 1 },
      { type: 'meetingRinging', meetingId: 'm2' }, // the ring loops from state instead
    ] satisfies GameEvent[])
      expect(hear(s, ev)).toEqual([])
  })

  it('gives every sound a label, a trigger and a sane gap', () => {
    for (const id of SOUND_IDS) {
      const d = SOUNDS[id]
      expect(d.label.length, id).toBeGreaterThan(0)
      expect(d.when.length, id).toBeGreaterThan(0)
      expect(d.gap ?? 0.08, id).toBeLessThan(3)
    }
  })
})

describe('a moment with many events', () => {
  const c = (id: Cue['id'], p?: Cue['p']): Cue => ({ id, side: SOUNDS[id].side, p })

  it('folds the last tier-up fanfare into the win', () => {
    expect(ids(mergeBatch([c('tierUp', { n: 6 }), c('won'), c('dayEnd')]))).toEqual(['won'])
  })

  it('sums a day-end of bills and salary into one coin', () => {
    const net = mergeBatch([c('moneyIn', { v: 260 / 300 }), c('moneyOut', { v: 85 / 300 }), c('moneyOut', { v: 30 / 300 }), c('dayEnd')])
    expect(ids(net)).toEqual(['moneyIn', 'dayEnd'])
    expect(net[0]!.p!.v).toBeCloseTo(145 / 300)
    expect(ids(mergeBatch([c('moneyIn', { v: 0.1 }), c('moneyOut', { v: 0.5 })]))).toEqual(['moneyOut'])
  })

  it('keeps a few chimes for different agents and drops repeats of everything else', () => {
    const chimes = [0, 1, 2, 3, 4, 5].map((n) => c('agentStop', { n }))
    expect(mergeBatch([...chimes, c('agentStop', { n: 0 })]).length).toBe(4)
    expect(mergeBatch([c('mail', { n: 1 }), c('mail', { n: 3 })]).length).toBe(1)
  })

  it('keeps the most important sounds when too much happens at once', () => {
    const out = ids(mergeBatch([c('post'), c('mail'), c('ping'), c('probe'), c('issue'), c('radar'), c('breachStage', { n: 3 }), c('tierUp', { n: 2 })]))
    expect(out.length).toBe(6)
    expect(out).toContain('breachStage')
    expect(out).toContain('tierUp')
    expect(out).not.toContain('post')
  })
})

describe('where your ears are', () => {
  const at = (l: Partial<Listener>) => mixFor({ view: 'work', hallway: 0, away: false, paused: false, phase: 'day', ...l })

  it('muffles the laptop you are not looking at, but keeps it clearly audible', () => {
    const m = at({ view: 'work' })
    expect(m.work.cutoff).toBeGreaterThan(15000)
    expect(m.work.gain).toBe(1)
    expect(m.home.cutoff).toBeLessThan(2500)
    expect(m.home.cutoff).toBeGreaterThan(1000)
    expect(m.home.gain).toBeGreaterThanOrEqual(0.7)
    const h = at({ view: 'home' })
    expect(h.home.cutoff).toBeGreaterThan(15000)
    expect(h.work.cutoff).toBeLessThan(2500)
  })

  it('puts the whole room behind a door in the hallway, gradually as you walk out', () => {
    expect(at({ view: 'room' }).room.cutoff).toBeGreaterThan(15000)
    const half = at({ view: 'room', hallway: 0.5 }).room.cutoff
    const out = at({ view: 'hallway', hallway: 1 }).room.cutoff
    expect(out).toBeLessThan(500)
    expect(half).toBeLessThan(15000)
    expect(half).toBeGreaterThan(out)
  })

  it('reads going through your door from the game state', () => {
    const s = busyState()
    s.player.view = 'room'
    s.player.busy = { kind: 'door', label: '', remaining: 0.3, total: 0.6, then: 'hallway', thenX: 100 }
    expect(listenerOf(s).hallway).toBeCloseTo(0.5)
    s.player.view = 'hallway'
    s.player.busy = { kind: 'door', label: '', remaining: 0.48, total: 0.6, then: 'room', thenX: 56 }
    expect(listenerOf(s).hallway).toBeCloseTo(0.8)
    s.player.busy = null
    expect(listenerOf(s).hallway).toBe(1)
    s.player.view = 'lobby' // the rest of the building is out of the room too
    expect(listenerOf(s).hallway).toBe(1)
  })

  it('pushes the music back while paused', () => {
    expect(at({ paused: true }).music.cutoff).toBeLessThan(1000)
  })
})

describe('the adaptive music', () => {
  const inputs = (m: Partial<MusicInputs> = {}): MusicInputs => ({ phase: 'day', urgency: 0, dayFrac: 0.2, evening: false, bedtimeIn: 300, tier: 0, ...m })
  const bar = (p: MusicParams) => Array.from({ length: 16 }, (_, step) => stepNotes(step, 0, p))
  const voicesIn = (p: MusicParams) => new Set(bar(p).flat().map((n) => n.v))
  const kickSteps = (p: MusicParams) => bar(p).flatMap((ns, step) => (ns.some((n) => n.v === 'kick') ? [step] : []))

  it('adds totals the way panic does: any one emergency is enough', () => {
    expect(totalUrgency(0, 0, 0)).toBe(0)
    expect(totalUrgency(1, 0, 0)).toBe(1)
    expect(totalUrgency(0, 1, 0)).toBe(1)
    expect(totalUrgency(0, 0, 1)).toBeCloseTo(0.7)
    expect(totalUrgency(0.5, 0.5, 0)).toBeCloseTo(0.75)
  })

  it('starts as a calm groove and adds layers and tempo as urgency rises', () => {
    const calm = musicParams(inputs(), 0, 0, null)
    const fire = musicParams(inputs({ urgency: 1 }), 1, 0, null)
    expect(calm.layers).toBe(0)
    expect(voicesIn(calm)).toEqual(new Set(['keys', 'kick', 'snare', 'hat']))
    expect(fire.layers).toBe(3)
    for (const v of ['bass', 'arp', 'clap', 'openhat']) expect(voicesIn(fire).has(v as never), v).toBe(true)
    expect(kickSteps(fire)).toEqual(expect.arrayContaining([0, 4, 8, 12]))
    expect(fire.bpm).toBeGreaterThan(calm.bpm + 30)
    expect(fire.swing).toBeLessThan(calm.swing)
    expect(musicParams(inputs(), LAYER_AT[0], 0, null).layers).toBe(1)
  })

  it('lifts after a tier up: more energy now, and the key steps up with the tier', () => {
    const before = musicParams(inputs({ tier: 1 }), 0.1, 0, null)
    const lifted = musicParams(inputs({ tier: 2 }), 0.1, 1, null)
    expect(lifted.layers).toBeGreaterThanOrEqual(2)
    expect(lifted.bpm).toBeGreaterThan(before.bpm)
    expect(lifted.key).not.toBe(before.key)
  })

  it('changes chords in the evening and ticks the clock before bedtime', () => {
    expect(musicParams(inputs({ evening: true }), 0.2, 0, null).prog).toBe('evening')
    const late = musicParams(inputs({ bedtimeIn: 30 }), 0.2, 0, null)
    expect(late.clock).toBe(true)
    expect(voicesIn(late).has('tick')).toBe(true)
    expect(musicParams(inputs({ bedtimeIn: 90 }), 0.2, 0, null).clock).toBe(false)
  })

  it('does not flap between progressions around the threshold', () => {
    expect(musicParams(inputs(), 0.5, 0, 'day').prog).toBe('day')
    expect(musicParams(inputs(), 0.5, 0, 'drive').prog).toBe('drive')
  })

  it('plays soft keys on the brief and summary screens and falls silent when the run ends', () => {
    const brief = musicParams(inputs({ phase: 'brief' }), 0.9, 0, null)
    expect(brief.mode).toBe('calm')
    expect(voicesIn(brief)).toEqual(new Set(['keys', 'hat']))
    for (const phase of ['won', 'lost'] as const) expect(bar(musicParams(inputs({ phase }), 0.5, 0, null)).flat()).toEqual([])
  })
})

describe('mute', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('is remembered in this browser', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) })
    const first = await import('./index')
    expect(first.isMuted()).toBe(false)
    first.setMuted(true)
    expect(first.isMuted()).toBe(true)

    vi.resetModules() // a page reload
    const second = await import('./index')
    expect(second.isMuted()).toBe(true)
    second.setMuted(false)
    vi.resetModules()
    expect((await import('./index')).isMuted()).toBe(false)
  })

  it('survives a browser that refuses storage', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
    })
    const audio = await import('./index')
    expect(audio.isMuted()).toBe(false)
    audio.setMuted(true)
    expect(audio.isMuted()).toBe(true)
  })

  it('makes no sound and throws nothing before initAudio', async () => {
    vi.stubGlobal('localStorage', undefined)
    const audio = await import('./index')
    expect(() => audio.sfx('key', 'home')).not.toThrow()
    expect(() => audio.sfx('step', 'work')).not.toThrow()
  })
})
