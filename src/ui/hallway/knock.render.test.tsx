// A knock at your door and the errands that follow, as the shell draws them and as the real keyboard listener takes
// them. Regressions from the independent check of the neighbours stage (2026-11-28).
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { holdOthersStill } from '../../sim/testkit'
import { TICK_SEC } from '../../sim/types'
import type { GameState, View } from '../../sim/types'
import { ASKS } from '../../content/asks'
import type { ErrandAt } from '../../content/types'
import { NEIGHBOR_TUNING as T, askDef, neighborDef } from '../../sim/systems/neighbors'
import { ROOM_DOOR, YOUR_DOOR, neighborSpot } from '../../sim/world'
import { errandWhere } from './facts'
import { DayScreen } from '../shell/DayScreen'
import { onKeyDown } from '../shell/keys'
import { act, loadState } from '../store'

const logError = console.error
beforeEach(() => {
  // The stage measures the window in a layout effect, which a string render skips; that is all this warns about.
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) logError(...args)
  })
})
afterEach(() => {
  vi.restoreAllMocks()
})

const settled = (s: GameState) => s.player.goTo === null && s.player.busy === null
function until(s: GameState, done: (s: GameState) => boolean, maxSec = 60): void {
  for (let i = 0; i < maxSec / TICK_SEC && !done(s); i++) step(s, TICK_SEC)
}
/** Day 1 in the building alone, the store on it: nobody drops in unless a test says. */
function day(): GameState {
  const s = createGame(1)
  holdOthersStill(s)
  dispatch(s, { type: 'clock/startDay' })
  loadState(s)
  return s
}
function stand(s: GameState, view: View): void {
  dispatch(s, { type: 'player/look', view })
  until(s, settled)
}
function dropIn(s: GameState, askId: string): void {
  s.neighbors.knock = { neighborId: askDef(askId).who, why: { kind: 'ask', askId }, timeLeft: T.knockSec, timeTotal: T.knockSec, open: false }
}
/** A key on the real keyboard listener. */
const press = (key: string) => onKeyDown({ key, repeat: false, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault() {} } as unknown as KeyboardEvent)
const html = () => renderToStaticMarkup(<DayScreen />)
/** The knock band's markup, and the conversation's pitches. */
const band = (h: string) => h.match(/<div class="dp[ "][\s\S]*?<\/section><\/div>/)?.[0] ?? ''
const pitches = (h: string) => h.match(/<div class="hw-pitches">[\s\S]*?<\/div>/)?.[0] ?? ''
/** The prompt at your spot. */
const prompt = (h: string) => h.match(/<div class="wv-prompt"[\s\S]*?<\/div>/)?.[0] ?? ''

describe('a knock while you are on a visit at someone else’s door', () => {
  it('leaves the digits to the visit: the band is a click that says it walks off, and the pitches keep 1-3', () => {
    const s = day()
    stand(s, 'hallway')
    dropIn(s, 'walter-rerail')
    dispatch(s, { type: 'player/goTo', spot: neighborSpot('marjorie')!.id })
    until(s, settled)
    expect(s.neighbors.convo?.stage).toBe('greeting')
    const h = html()
    expect(band(h)).toContain('Walk off on Marjorie')
    expect(band(h)).not.toContain('k-kbd')
    expect([...pitches(h).matchAll(/title="Key: (\d)"/g)].map((m) => m[1])).toEqual(['1', '2', '3'])
  })
})

describe('Up answers a knock', () => {
  it('from the room and from the hallway, away from any spot: it walks you to your door and opens it', () => {
    for (const [view, door] of [['room', ROOM_DOOR], ['hallway', YOUR_DOOR]] as const) {
      const s = day()
      stand(s, view)
      s.player.x = view === 'room' ? 24 : 110 // between the desk and the fridge; between your door and 5C
      dropIn(s, 'kip-matcha')
      press('ArrowUp')
      expect(s.player.goTo?.spot).toBe(door)
      until(s, settled)
      expect(s.neighbors.knock?.open).toBe(true)
    }
  })

  it('not while you are on a visit at someone else’s door', () => {
    const s = day()
    stand(s, 'hallway')
    dispatch(s, { type: 'player/goTo', spot: neighborSpot('dana')!.id })
    until(s, settled)
    dropIn(s, 'kip-matcha')
    press('ArrowUp')
    expect(s.player.goTo).toBeNull()
    expect(s.neighbors.convo?.neighborId).toBe('dana')
  })
})

describe('an errand you said Sure to', () => {
  // One ask for each kind of place an errand names: the note names the place and the ask's words, and at the spot
  // the prompt says what Up does there, and Up does it.
  const KINDS = [...new Set(ASKS.map((a) => a.errand.at))].filter((at): at is Exclude<ErrandAt, 'yours'> => at !== 'yours')
  it.each(KINDS)('at %s: a note names it, its spot prompts it, and Up there does it', (at) => {
    const ask = ASKS.find((a) => a.errand.at === at)!
    const s = day()
    stand(s, 'room')
    dropIn(s, ask.id)
    act({ type: 'player/goTo', spot: ROOM_DOOR })
    until(s, settled)
    act({ type: 'neighbors/answer', option: 0 })
    expect(s.neighbors.errand).toMatchObject({ askId: ask.id, doing: false })
    const note = (h: string) => h.match(/<button[^>]*class="wv-errand"[\s\S]*?<\/button>/)?.[0] ?? ''
    expect(note(html())).toContain(ask.errand.do)
    expect(note(html())).toContain(errandWhere(ask))
    // A click on the note walks you to the errand, as a click on a spot does (the stage 3 check, 2026-11-29).
    expect(note(html())).toContain(`data-spot="${s.neighbors.errand!.spot}"`)
    act({ type: 'player/goTo', spot: s.neighbors.errand!.spot, use: false })
    until(s, settled)
    expect(prompt(html())).toContain(`<b>${ask.errand.do}</b>`)
    press('ArrowUp')
    expect(s.neighbors.errand?.doing).toBe(true)
    until(s, (st) => st.neighbors.errand === null)
    expect(s.neighbors.list.find((n) => n.id === ask.who)!.friendship).toBe(T.errandDone)
    expect(note(html())).toBe('')
  })
})

describe('words before the reveal', () => {
  it('the hallway marks no shut door and no friendship; after the reveal it does both', () => {
    const s = day()
    stand(s, 'hallway')
    s.neighbors.list.find((n) => n.id === 'bea')!.friendship = T.shutAt
    const before = html()
    for (const said of ['Door shut', 'wv-friend', 'friendship']) expect(before).not.toContain(said)
    s.neighbors.revealed = true
    const after = html()
    for (const said of ['Door shut', 'wv-friend']) expect(after).toContain(said)
  })

  it('a visit that falls to a shut door does not promise tomorrow', () => {
    const s = day()
    stand(s, 'hallway')
    s.neighbors.list.find((n) => n.id === 'walter')!.friendship = -1
    dispatch(s, { type: 'player/goTo', spot: neighborSpot('walter')!.id })
    until(s, settled)
    s.neighbors.convo!.pitchIds = ['walter-rush', ...s.neighbors.convo!.pitchIds.filter((id) => id !== 'walter-rush').slice(0, 2)]
    dispatch(s, { type: 'neighbors/pitch', pitchId: 'walter-rush' })
    expect(s.neighbors.convo?.stage).toBe('refused')
    expect(html()).not.toContain('hear you out again tomorrow')
    expect(html()).toContain('open that door to you again in a hurry')
  })
})

describe('the regulars at your door', () => {
  it('come from the roof, the lobby and the bodega, not from a unit', () => {
    const s = day()
    stand(s, 'room')
    dropIn(s, 'gus-cat')
    expect(html()).toContain('Gus from the bodega')
    dispatch(s, { type: 'player/goTo', spot: ROOM_DOOR })
    until(s, settled)
    expect(html()).toContain('Gus from the bodega')
    expect(html()).not.toMatch(/from Bodega|Gus, Bodega/)
    expect(neighborDef('gus').unit).toBe('Bodega')
  })
})
