// Toasts: a toast's clock runs only while the player can see it, each side keeps a few, and bad news outlasts
// the rest. Driven through createGame, dispatch and step, the way the game runs.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from './core'
import { TICK_SEC } from './types'
import type { GameState, Toast, View } from './types'
import { TOAST, toast, toastSeen } from './util'
import { sleepNow } from './testkit'

function dayAt(view: View): GameState {
  const s = createGame(3)
  dispatch(s, { type: 'clock/startDay' })
  s.mods.workLoad = 0 // no mail, pings or meetings raising toasts of their own
  s.player.view = view
  s.toasts = []
  return s
}

function run(s: GameState, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / TICK_SEC); i++) step(s, TICK_SEC)
}

const texts = (s: GameState, side: Toast['side']): string[] => s.toasts.filter((t) => t.side === side).map((t) => t.text)

describe('toasts wait to be seen', () => {
  it('a work toast raised while you look at the home laptop is still there a minute later, and goes once you have read it', () => {
    const s = dayAt('home')
    const missed = 'Missed: "Are we hacked? Y/N"'
    toast(s, missed, 'bad', 'work')
    run(s, 60)
    expect(texts(s, 'work')).toContain(missed)
    s.player.view = 'work'
    run(s, TOAST.ttlSec.bad - 1)
    expect(texts(s, 'work')).toContain(missed)
    run(s, 1.5)
    expect(texts(s, 'work')).not.toContain(missed)
  })

  it("a laptop's own toasts wait while its screen is hidden: behind the lock screen, at the door, out on a favour", () => {
    const s = dayAt('work')
    toast(s, 'You left Doug Penhallow on read', 'bad', 'work')
    s.work.presence = 'away' // locked, and sat at its lock screen (user, 2026-11-28)
    s.work.awaySec = s.mods.awayGraceSec + 1
    s.work.signin = { code: '1234', codeIn: 0, typed: 0 }
    run(s, 2)
    expect(s.toasts[0]!.ttl).toBe(TOAST.ttlSec.bad)
    for (const kind of ['delivery', 'favor'] as const) {
      const s = dayAt('work')
      toast(s, 'You left Doug Penhallow on read', 'bad', 'work')
      s.player.busy = { kind, label: kind, remaining: 3, total: 3, then: 'work', thenX: 12 }
      run(s, 2.9)
      expect(s.toasts[0]!.ttl, kind).toBe(TOAST.ttlSec.bad)
      run(s, 1)
      expect(s.toasts[0]!.ttl, kind).toBeLessThan(TOAST.ttlSec.bad)
    }
  })

  it('a laptop toast waits in the room and the hallway too; the room toasts run everywhere', () => {
    for (const view of ['room', 'hallway'] as const) {
      const s = dayAt(view)
      toast(s, 'claude-1 is out of usage', 'bad', 'home')
      toast(s, 'Doorbell! Your burrito is here.', 'info', 'room')
      run(s, TOAST.ttlSec.info + 1)
      expect(texts(s, 'home')).toEqual(['claude-1 is out of usage'])
      expect(texts(s, 'room')).toEqual([])
    }
  })

  it("runs the room's toasts on the way across the room and with your hands busy there, as in the hallway", () => {
    const busy = (s: GameState) => (s.player.busy = { kind: 'eating', label: 'Eating', remaining: 30, total: 30, then: 'room', thenX: 36 })
    const ways: [string, (s: GameState) => void][] = [
      ['a goTo across the room', (s) => dispatch(s, { type: 'player/goTo', spot: 'room/bed', use: false })],
      ['the held arrow', (s) => dispatch(s, { type: 'player/walk', dir: 1 })],
      ['eating at the fridge', busy],
    ]
    for (const [how, start] of ways) {
      const s = dayAt('room')
      s.player.x = 12
      start(s)
      toast(s, 'Doorbell! Your burrito is here.', 'info', 'room')
      const t = s.toasts.at(-1)!
      run(s, 0.5) // still on the way, still eating
      expect(s.player.goTo !== null || s.player.walk !== 0 || s.player.busy !== null, how).toBe(true)
      expect(t.ttl, how).toBeCloseTo(TOAST.ttlSec.info - 0.5, 6)
    }
  })

  it("runs the other laptop's toasts only once cross-laptop alerts draw them", () => {
    const s = dayAt('home')
    toast(s, 'Probe on Payroll Batch', 'info', 'work')
    run(s, TOAST.ttlSec.info + 1)
    expect(texts(s, 'work')).toHaveLength(1)
    s.mods.crossAlerts = true
    run(s, TOAST.ttlSec.info + 1)
    expect(texts(s, 'work')).toEqual([])
  })

  it("with cross-laptop alerts, a burst at the other laptop runs out one at a time, newest first, as its slot shows it", () => {
    const s = dayAt('home')
    s.mods.crossAlerts = true
    toast(s, 'You skipped "Emergency CAB"', 'bad', 'work')
    toast(s, 'You left Doug Penhallow on read', 'bad', 'work')
    toast(s, 'Probe on Seigniorage', 'bad', 'work')
    run(s, TOAST.ttlSec.bad + 0.5)
    expect(texts(s, 'work')).toEqual(['You skipped "Emergency CAB"', 'You left Doug Penhallow on read'])
    expect(s.toasts.find((t) => t.text.startsWith('You skipped'))!.ttl).toBe(TOAST.ttlSec.bad)
    run(s, TOAST.ttlSec.bad)
    expect(texts(s, 'work')).toEqual(['You skipped "Emergency CAB"'])
  })

  it("at a laptop the room's toasts show in a slot too: the older ones wait behind the newest", () => {
    const s = dayAt('work')
    toast(s, 'It is 9:26 AM. You are on the clock until 5:00 PM.', 'info', 'room')
    toast(s, 'Microwave Lasagna. +50 hunger.', 'good', 'room')
    run(s, TOAST.ttlSec.info + 0.5)
    expect(texts(s, 'room')).toEqual(['It is 9:26 AM. You are on the clock until 5:00 PM.'])
    run(s, TOAST.ttlSec.info)
    expect(texts(s, 'room')).toEqual([])
  })

  it('keeps bad news up longer than the rest', () => {
    expect(TOAST.ttlSec.bad).toBeGreaterThan(TOAST.ttlSec.info)
    const s = dayAt('work')
    toast(s, 'Wrong call', 'bad', 'work')
    toast(s, 'Delegated', 'good', 'work')
    run(s, TOAST.ttlSec.info + 0.5)
    expect(texts(s, 'work')).toEqual(['Wrong call'])
  })

  it('stops every clock while paused', () => {
    const s = dayAt('work')
    toast(s, 'Probe on Payroll Batch', 'info', 'work')
    dispatch(s, { type: 'clock/pause', paused: true })
    run(s, 60)
    expect(texts(s, 'work')).toHaveLength(1)
  })

  it('starts each day clean: last night’s notices do not greet you in the morning', () => {
    const s = dayAt('home')
    toast(s, 'BOND-O-MATIC compromised', 'bad', 'work')
    sleepNow(s)
    dispatch(s, { type: 'clock/nextDay' })
    expect(texts(s, 'work')).toEqual([])
  })
})

describe('each side keeps a few', () => {
  it(`keeps ${TOAST.perSide} per side, the newest last, without touching the other sides`, () => {
    const s = dayAt('home')
    toast(s, 'room news', 'info', 'room')
    for (let i = 1; i <= TOAST.perSide + 2; i++) toast(s, `work ${i}`, 'info', 'work')
    expect(texts(s, 'work')).toEqual(Array.from({ length: TOAST.perSide }, (_, i) => `work ${i + 3}`))
    expect(texts(s, 'room')).toEqual(['room news'])
  })

  it('drops the oldest that is not bad news first, and never bad news while anything else is left', () => {
    const s = dayAt('home')
    toast(s, 'compromised 1', 'bad', 'work')
    toast(s, 'probe blocked', 'info', 'work')
    toast(s, 'compromised 2', 'bad', 'work')
    toast(s, 'delegated', 'good', 'work')
    toast(s, 'left Patrice on read', 'bad', 'work')
    expect(texts(s, 'work')).toEqual(['compromised 1', 'compromised 2', 'delegated', 'left Patrice on read'])
    toast(s, 'skipped a meeting', 'bad', 'work')
    expect(texts(s, 'work')).toEqual(['compromised 1', 'compromised 2', 'left Patrice on read', 'skipped a meeting'])
    // All bad now: the newest still shows, and the oldest bad news makes room for it.
    toast(s, 'Finish typing the reply first.', 'info', 'work')
    expect(texts(s, 'work')).toEqual(['compromised 2', 'left Patrice on read', 'skipped a meeting', 'Finish typing the reply first.'])
  })

  it('the same words again move the old toast to the front with a fresh clock instead of stacking', () => {
    const s = dayAt('work')
    toast(s, 'Finish typing the reply first.', 'info', 'work')
    toast(s, 'Probe on Payroll Batch', 'info', 'work')
    run(s, 3)
    for (let i = 0; i < 5; i++) toast(s, 'Finish typing the reply first.', 'info', 'work')
    expect(texts(s, 'work')).toEqual(['Probe on Payroll Batch', 'Finish typing the reply first.'])
    expect(s.toasts.find((t) => t.text.startsWith('Finish'))!.ttl).toBe(TOAST.ttlSec.info)
  })
})

describe('toastSeen', () => {
  it('is the rule the clocks run by', () => {
    const s = dayAt('work')
    for (const side of ['work', 'home', 'room'] as const) for (const n of [1, 2]) toast(s, `${side} ${n}`, 'info', side)
    const seen = (view: View, cross: boolean) => {
      s.player.view = view
      s.mods.crossAlerts = cross
      return s.toasts.filter((t) => toastSeen(s, t)).map((t) => t.text)
    }
    expect(seen('work', false)).toEqual(['work 1', 'work 2', 'room 2'])
    expect(seen('home', false)).toEqual(['home 1', 'home 2', 'room 2'])
    expect(seen('room', false)).toEqual(['room 1', 'room 2'])
    expect(seen('hallway', true)).toEqual(['room 1', 'room 2'])
    expect(seen('work', true)).toEqual(['work 1', 'work 2', 'home 2', 'room 2'])
    expect(seen('home', true)).toEqual(['work 2', 'home 1', 'home 2', 'room 2'])
  })
})
