// The walkable world as drawn: each place from its fixture, with you and its regulars in it and neither laptop; the
// doorway with an ask; a shop's counter; friendship marks only from the reveal; every prompt in at most two words;
// and the drawing's spots read from the sim's one map.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ASKS } from '../../content/asks'
import { createGame, dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import type { FixtureName } from '../../sim/fixtures'
import { NEIGHBOR_TUNING as T, askDef } from '../../sim/systems/neighbors'
import { holdOthersStill } from '../../sim/testkit'
import type { GameState, Place, SpotId } from '../../sim/types'
import { PLACE_IDS, SPOTS, spot, spotsIn } from '../../sim/world'
import { DayScreen } from '../shell/DayScreen'
import { Hud } from '../shell/Hud'
import { loadState } from '../store'
import { LAUNDRY_SPOTS } from './LaundryScene'
import { LOBBY_SPOTS } from './LobbyScene'
import { SCALE, cameraPx, mapDots, poseOf, promptFor } from './places'
import { ROOF_SPOTS } from './RoofScene'
import { STREET_SPOTS } from './StreetScene'
import { ShopPanel } from './WorldPanels'
import { WorldView } from './WorldView'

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

const html = (s: GameState) => {
  loadState(s)
  return renderToStaticMarkup(<DayScreen />)
}
/** Day 1, nobody else moving, standing at a spot. */
function standAt(id: SpotId): GameState {
  const s = createGame(3)
  holdOthersStill(s)
  dispatch(s, { type: 'clock/startDay' })
  const sp = spot(id)
  s.player.view = sp.place
  s.player.x = sp.x
  return s
}
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean)

const PLACES: { fixture: FixtureName; place: Place; regular?: string }[] = [
  { fixture: 'room', place: 'room' },
  { fixture: 'hallway', place: 'hallway' },
  { fixture: 'roof', place: 'roof', regular: 'rg-cryptographer' },
  { fixture: 'lobby', place: 'lobby', regular: 'rg-founder' },
  { fixture: 'laundry', place: 'laundry' },
  { fixture: 'street', place: 'street', regular: 'rg-owner' },
]

describe('each place, from its fixture', () => {
  it.each(PLACES)('$place: drawn with you in it, its regular, and neither laptop', ({ fixture, place, regular }) => {
    const h = html(fixtureState(fixture))
    expect(h).toContain(`wv wv-${place}`)
    expect(h).toMatch(/class="av av-pose-/)
    if (regular) expect(h).toContain(regular)
    // Only what is on screen is drawn: standing, no laptop screen is.
    expect(h).not.toContain('lap-screen')
    expect(h).not.toContain('class="gw')
  })

  it('the street, the roof and the lobby carry the writers’ signs', () => {
    const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    expect(text(html(fixtureState('street')))).toContain('CAT IS NOT LOST')
    expect(text(html(fixtureState('roof')))).toContain('TENANTS ONLY')
    expect(text(html(fixtureState('lobby')))).toContain('NOTICES')
  })
})

describe('the doorway', () => {
  it('opened to a drop-in: they stand in it and ask in a bubble, 1 Sure and 2 Not now', () => {
    const s = standAt('room/door')
    s.neighbors.knock = { neighborId: 'walter', why: { kind: 'ask', askId: 'walter-rerail' }, timeLeft: T.knockSec, timeTotal: T.knockSec, open: true }
    const h = html(s)
    const bubble = h.match(/<div class="wv-bubble"[\s\S]*?<\/div><\/div>/)?.[0] ?? ''
    expect(bubble).toContain(askDef('walter-rerail').text)
    expect(bubble).toContain('Walter from 2C')
    expect([...bubble.matchAll(/title="Key: (\d)"/g)].map((m) => m[1])).toEqual(['1', '2'])
    expect(bubble).toContain('Sure')
    expect(bubble).toContain('Not now')
    // The band at the top stepped aside: the bubble has it.
    expect(h).not.toContain('Knock knock.')
  })

  it('knocked on but shut: the band at the top, and Up at your door says Open', () => {
    const s = standAt('room/door')
    s.neighbors.knock = { neighborId: 'walter', why: { kind: 'ask', askId: 'walter-rerail' }, timeLeft: T.knockSec, timeTotal: T.knockSec, open: false }
    const h = html(s)
    expect(h).toContain('Knock knock.')
    expect(promptFor(s)?.lines).toEqual([{ key: 'ArrowUp', words: 'Open' }])
  })
})

describe('a shop', () => {
  it('opens its counter: each thing it sells, its price, a digit, and whether you eat it here', () => {
    const s = standAt('street/bodega')
    loadState(s)
    const h = renderToStaticMarkup(<ShopPanel s={s} at={spot('street/bodega')} left={100} onBuy={() => {}} onClose={() => {}} />)
    expect(h).toContain('Fogbottom Provisions')
    expect(h).toContain('<b>Burrito</b>')
    expect(h).not.toContain('Delivery')
    expect(h).toContain('$11')
    expect(h).toContain('Eat here')
    expect(h).toContain('To the fridge')
    expect([...h.matchAll(/title="Key: (\d)"/g)].map((m) => m[1])).toEqual(spot('street/bodega').stock.map((_, i) => String(i + 1)))
    expect(promptFor(s)?.lines).toEqual([
      { key: 'ArrowUp', words: 'Shop' },
      { key: 't', words: 'Talk' },
    ])
  })
})

describe('friendship before and after the reveal (world.md: "Nothing says it matters")', () => {
  it('shows no mark of it anywhere before the reveal, and one on every door and regular after', () => {
    for (const fixture of ['hallway', 'roof', 'lobby', 'street'] as const) {
      const s = fixtureState(fixture)
      s.neighbors.convo = null
      s.neighbors.revealed = false
      const before = html(s)
      expect(before, fixture).not.toContain('wv-friend')
      expect(before, fixture).not.toMatch(/[Ff]riendship/)
      s.neighbors.revealed = true
      const after = html(s)
      const marks = (after.match(/class="wv-friend /g) ?? []).length
      expect(marks, fixture).toBe(fixture === 'hallway' ? 9 : 1)
    }
  })
})

describe('the prompt at a spot (user, 2026-11-28: "Too many words.")', () => {
  it('is a key and at most two words at every spot, knocked on or not, with food at the door or not', () => {
    for (const sp of SPOTS) {
      for (const knock of [false, true]) {
        for (const food of [false, true]) {
          const s = standAt(sp.id)
          if (knock) s.neighbors.knock = { neighborId: 'kip', why: { kind: 'ask', askId: 'kip-matcha' }, timeLeft: 30, timeTotal: 30, open: false }
          if (food) s.economy.delivery = { foodId: 'delivery_burrito', eta: 0, window: { from: 600, to: 630 } }
          for (const l of promptFor(s)?.lines ?? []) expect(words(l.words).length, `${sp.id} ${l.words}`).toBeLessThanOrEqual(2)
        }
      }
    }
  })

  it('is every errand’s own words at its spot, in at most two', () => {
    for (const ask of ASKS) {
      const s = standAt('room/door')
      s.neighbors.knock = { neighborId: ask.who, why: { kind: 'ask', askId: ask.id }, timeLeft: 30, timeTotal: 30, open: true }
      dispatch(s, { type: 'neighbors/answer', option: 0 })
      const e = s.neighbors.errand
      if (!e || e.doing) continue // right here, in your doorway: done at once
      const at = spot(e.spot)
      s.player.view = at.place
      s.player.x = at.x
      const line = promptFor(s)?.lines[0]
      expect(line, ask.id).toEqual({ key: 'ArrowUp', words: ask.errand.do })
      expect(words(ask.errand.do).length, ask.id).toBeLessThanOrEqual(2)
    }
  })

  it('names where the stairs go both ways, and says nothing at a seat (you sit by walking into it)', () => {
    expect(promptFor(standAt('hallway/stairs'))?.lines).toEqual([
      { key: 'ArrowUp', words: 'Roof' },
      { key: 'ArrowDown', words: 'Lobby' },
    ])
    expect(promptFor(standAt('roof/stairs'))?.lines).toEqual([{ key: 'ArrowDown', words: 'Hallway' }])
    expect(promptFor(standAt('laundry/stairs'))?.lines).toEqual([{ key: 'ArrowUp', words: 'Lobby' }])
    expect(promptFor(standAt('room/desk'))).toBeNull()
    expect(promptFor(standAt('room/bed'))).toBeNull()
    expect(promptFor(standAt('room/door'))?.lines).toEqual([{ key: 'ArrowUp', words: 'Hallway' }])
    expect(promptFor(standAt('hallway/4E'))?.lines).toEqual([{ key: 'ArrowUp', words: 'Home' }])
  })
})

// Regressions (the stage 3 check, 2026-11-29): the doorway's answers carried a line each under them ("Fetch Pickles:
// The roof", "Close the door"), the knock band told you which key to press, and the visit told you to pick your words.
describe('no other text explains the world (user, 2026-11-28: "Too many words. Having words at the beginning makes it hard.")', () => {
  /** What a piece of markup says, without its key caps or the countdown's seconds. */
  const said = (h: string) =>
    h
      .replace(/<kbd[\s\S]*?<\/kbd>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\b\d+(:\d+)?\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const band = (h: string) => h.match(/<div class="dp[ "][\s\S]*?<\/section><\/div>/)?.[0] ?? ''

  it('the doorway answers every ask with a key and at most two words each', () => {
    for (const ask of ASKS) {
      const s = standAt('room/door')
      s.neighbors.knock = { neighborId: ask.who, why: { kind: 'ask', askId: ask.id }, timeLeft: T.knockSec, timeTotal: T.knockSec, open: true }
      const bubble = html(s).match(/<div class="wv-bubble-acts">[\s\S]*?<\/div>/)?.[0] ?? ''
      const answers = [...bubble.matchAll(/<button[\s\S]*?<\/button>/g)].map((m) => said(m[0]))
      expect(answers, ask.id).toEqual(['Sure', 'Not now'])
    }
  })

  it('the knock band says who knocks and offers the door, and tells you no keys, wherever you are', () => {
    for (const where of ['work', 'home', 'room/fridge', 'hallway/2C', 'street/bodega'] as const) {
      const s = where === 'work' || where === 'home' ? standAt('room/fridge') : standAt(where)
      if (where === 'work' || where === 'home') s.player.view = where
      s.neighbors.knock = { neighborId: 'walter', why: { kind: 'ask', askId: 'walter-rerail' }, timeLeft: T.knockSec, timeTotal: T.knockSec, open: false }
      const b = said(band(html(s)))
      expect(b, where).toContain('Walter')
      for (const hint of ['Press', 'Click', 'keeps', 'Someone is knocking', 'is at your door', 'Open it']) expect(b, where).not.toContain(hint)
      expect(words(b).length, `${where}: ${b}`).toBeLessThanOrEqual(6)
    }
  })

  it('a visit before the reveal gives no advice', () => {
    const s = fixtureState('hallway')
    s.neighbors.revealed = false
    const h = said(html(s))
    expect(s.neighbors.convo).not.toBeNull()
    for (const hint of ['Pick your words', 'what lands with', 'Watch their face']) expect(h).not.toContain(hint)
  })
})

describe('out of your apartment you see neither laptop (world.md)', () => {
  it('the HUD drops the laptops’ dots outside, and keeps them in your apartment', () => {
    for (const id of ['room/door', 'hallway/2C', 'street/bodega'] as SpotId[]) {
      const s = standAt(id)
      s.agents.list[0]!.status = 'blocked' // the home laptop wants you
      loadState(s)
      const h = renderToStaticMarkup(<Hud />)
      expect(h.includes('hud-dot'), id).toBe(id === 'room/door')
    }
  })
})

describe('one map', () => {
  it('the drawings put their spots where the sim’s map has them', () => {
    const at = (place: Place) => Object.fromEntries(spotsIn(place).map((sp) => [sp.key, sp.x]))
    for (const [place, art] of [
      ['lobby', LOBBY_SPOTS],
      ['roof', ROOF_SPOTS],
      ['laundry', LAUNDRY_SPOTS],
      ['street', STREET_SPOTS],
    ] as const) {
      for (const [key, x] of Object.entries(art)) expect(at(place)[key], `${place}/${key}`).toBe(x)
    }
  })

  it('keeps the camera inside each drawing, on you where it can', () => {
    for (const place of PLACE_IDS) {
      const sc = SCALE[place]
      for (const sp of spotsIn(place)) {
        const cam = cameraPx(place, sp.x)
        expect(cam - 720, sp.id).toBeGreaterThanOrEqual(sc.left - 1e-6)
        expect(cam + 720, sp.id).toBeLessThanOrEqual(sc.right + 1e-6)
        // The spot itself is on screen.
        expect(Math.abs(sp.x * sc.pxPerPace - cam), sp.id).toBeLessThan(720)
      }
    }
  })
})

describe('your body', () => {
  it('climbs on the stairs, sits at a laptop, eats, does an errand with its hands, runs while it moves', () => {
    const s = standAt('hallway/stairs')
    expect(poseOf(s, false)).toEqual({ pose: 'idle' })
    expect(poseOf(s, true)).toEqual({ pose: 'walk' })
    s.player.busy = { kind: 'stairs', label: '', remaining: 1, total: 1.2, then: 'roof', thenX: 20 }
    expect(poseOf(s, false)).toEqual({ pose: 'stairs', climb: 'up' })
    s.player.busy = { ...s.player.busy, then: 'lobby' }
    expect(poseOf(s, false)).toEqual({ pose: 'stairs', climb: 'down' })
    s.player.busy = { kind: 'eating', label: '', remaining: 1, total: 2, then: 'hallway', thenX: 228 }
    expect(poseOf(s, false).pose).toBe('eat')
    s.player.busy = { kind: 'favor', label: '', remaining: 1, total: 2, then: 'hallway', thenX: 228 }
    expect(poseOf(s, false).pose).toBe('knock')
    s.player.busy = null
    s.player.view = 'work'
    expect(poseOf(s, false).pose).toBe('sit')
  })

  it('is a dot on the cutaway, with the errand’s place and a knock', () => {
    const s = standAt('laundry/vending')
    expect(mapDots(s)).toEqual({ you: 'basement', home: false, errand: null, knock: false })
    s.neighbors.errand = { neighborId: 'mina', askId: ASKS.find((a) => a.errand.at === 'roof')!.id, spot: 'roof/planters', doing: false }
    s.neighbors.knock = { neighborId: 'kip', why: { kind: 'ask', askId: 'kip-matcha' }, timeLeft: 30, timeTotal: 30, open: false }
    expect(mapDots(s)).toMatchObject({ errand: 'roof', knock: true })
    const home = standAt('room/fridge')
    expect(mapDots(home)).toMatchObject({ you: 'floor', home: true })
  })
})

it('renders the world view alone for each place without a page error', () => {
  for (const { fixture } of PLACES) {
    loadState(fixtureState(fixture))
    expect(() => renderToStaticMarkup(<WorldView />)).not.toThrow()
  }
})
