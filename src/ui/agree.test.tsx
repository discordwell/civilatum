// Where the screens keep their own account of something the sim, the map or another screen decides.
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { dispatch } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import type { Place } from '../sim/types'
import { WORK_END_MIN } from '../sim/types'
import { spotsIn } from '../sim/world'
import { homeKey } from './home/agents/homeKeys'
import { createJuice } from './home/agents/juice'
import { tonightsBill } from './home/tabs/cloudModel'
import { onKeyDown } from './shell/keys'
import { loadState } from './store'
import { routeWorkKey } from './work/model'
import { LAUNDRY_SPOTS } from './world/LaundryScene'
import { LOBBY_SPOTS } from './world/LobbyScene'
import { ROOF_SPOTS } from './world/RoofScene'
import { STREET_SPOTS } from './world/StreetScene'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it("the Cloud tab's bill for tonight is what the night then charges", () => {
  const s = fixtureState('busy')
  s.compute.accounts[1]!.pendingPlan = 'pro' // a downgrade waits for the morning: tonight is billed as it was
  s.compute.cloudPeakToday = 3
  s.compute.overageSpentToday = 2.5
  const bill = tonightsBill(s).lines.map((l) => -l.amount)
  s.clock.minute = WORK_END_MIN
  dispatch(s, { type: 'clock/sleep' })
  expect(bill).toHaveLength(4) // rent, subscriptions, cloud boxes and overage
  expect(s.summary!.money.map((l) => l.amount)).toEqual(expect.arrayContaining(bill))
})

it('the drawings of the building have their spots where the map walks you', () => {
  const drawings: [Place, Record<string, number>][] = [
    ['lobby', LOBBY_SPOTS],
    ['roof', ROOF_SPOTS],
    ['laundry', LAUNDRY_SPOTS],
    ['street', STREET_SPOTS],
  ]
  for (const [place, drawn] of drawings) {
    const map = Object.fromEntries(spotsIn(place).map((sp) => [sp.key, sp.x]))
    expect(map).toMatchObject(drawn)
  }
})

// Mashing is any letter, and typing the words is that very letter: a shortcut on one would eat it.
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz ']
const press = (key: string) => ({ key, repeat: false, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false })

it('every letter types on the home laptop while nobody asks for permission', () => {
  const s = fixtureState('busy')
  s.player.focusAgentId = 'agent2'
  for (const mode of ['mash', 'type'] as const) {
    const does = (k: string) => homeKey(createJuice(), s, press(k), 60_000, { mode, marked: false }).do
    const lost = LETTERS.filter((k) => does(k) !== 'type')
    expect(lost, mode).toEqual([])
  }
})

it('every letter types on the work laptop with an email open', () => {
  const s = fixtureState('busy')
  s.work.app = 'mail'
  for (const m of s.work.meetings) m.callout = null // called on, Space unmutes you
  const focus = { selectedId: 'e1', frontPingId: 'p1', checked: new Set<string>(), trail: null }
  const letter = { shift: false, repeat: false, typing: true, digit: 0, armed: true, settled: true }
  const lost = LETTERS.filter((key) => {
    const r = routeWorkKey(s, focus, s.work.emails, { ...letter, key })
    return !(r && typeof r === 'object' && 'type' in r && r.type === 'work/typeReply')
  })
  expect(lost).toEqual([])
})

// (play-test, 2026-12-22) Your boss rang while a prompt was being typed, the Tab for the next pane put the focus on the
// bar's Work button, and from then on Space never picked up.
it('a Tab on a call moves the focus nowhere', () => {
  loadState(fixtureState('bossAway'))
  const preventDefault = vi.fn()
  onKeyDown({ ...press('Tab'), preventDefault } as unknown as KeyboardEvent)
  expect(preventDefault).toHaveBeenCalled()
})

// Private windows and blocked site data throw on every read; older builds and other tools leave anything behind.
const HELD = ['throws', '{not json', '[1,2]', '{}', '{"standard":{"days":"x"}}', '"staff"']
it.each(HELD)('the game opens when browser storage holds %s', async (held) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const read = () => {
    if (held === 'throws') throw new Error('blocked')
    return held
  }
  vi.stubGlobal('localStorage', { length: 1, key: read, getItem: read, setItem: read, removeItem: read })
  vi.resetModules()
  const { App } = await import('./App')
  const { carryOldKeys } = await import('./screens/renamed')
  carryOldKeys()
  expect(renderToString(<App />)).toContain('Civilatum')
})
