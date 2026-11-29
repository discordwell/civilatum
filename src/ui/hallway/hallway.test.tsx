import { describe, expect, it } from 'vitest'
import { NEIGHBORS, PLAYER_UNIT } from '../../content/neighbors'
import type { NeighborDef } from '../../content/types'
import { createGame, dispatch, step } from '../../sim/core'
import { NEIGHBOR_TUNING, friendshipToAsk } from '../../sim/systems/neighbors'
import { TICK_SEC } from '../../sim/types'
import { neighborSpot } from '../../sim/world'
import type { GameState } from '../../sim/types'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { doorLook, firstName, plateName, friendshipShare } from './facts'
import { loadState } from '../store'
import { WorldView } from '../world/WorldView'
import { lookOf } from './looks'

/** A real game, clocked in, standing in the hallway. */
function inHallway(seed = 1): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'room' })
  run(s, 1)
  dispatch(s, { type: 'player/look', view: 'hallway' })
  run(s, 3)
  return s
}
/** A click on a door: walk to it, and knock when you get there (player/goTo). */
function knockAt(s: GameState, id: string): void {
  dispatch(s, { type: 'player/goTo', spot: neighborSpot(id)!.id })
  for (let i = 0; i < 100 && (s.player.goTo || s.player.busy); i++) step(s, TICK_SEC)
}
function run(s: GameState, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / TICK_SEC); i++) step(s, TICK_SEC)
}
const def = (id: string) => NEIGHBORS.find((n) => n.id === id)!
const look = (s: GameState, id: string) => doorLook(s, s.neighbors.list.find((n) => n.id === id)!)
/** Pitch the best (or worst) line on offer until the visit leaves the pitching stages. */
function pitchUntilDone(s: GameState, pick: 'best' | 'worst'): void {
  for (let i = 0; i < NEIGHBOR_TUNING.pitchesPerVisit; i++) {
    const c = s.neighbors.convo!
    if (c.stage !== 'greeting' && c.stage !== 'pitching') return
    const d = def(c.neighborId)
    const offer = c.pitchIds.map((id) => d.pitches.find((p) => p.id === id)!).sort((a, b) => (pick === 'best' ? b.friendship - a.friendship : a.friendship - b.friendship))
    dispatch(s, { type: 'neighbors/pitch', pitchId: offer[0]!.id })
  }
}

describe('the hallway in a real game', () => {
  it('draws every neighbour in the content behind a door, plus yours, left to right in unit order', () => {
    const s = inHallway()
    loadState(s)
    const html = renderToStaticMarkup(createElement(WorldView))
    const units = [...html.matchAll(/class="hw-svg-unit"[^>]*>([^<]+)</g)].map((m) => m[1])
    const expected = [...NEIGHBORS.map((n) => n.unit), PLAYER_UNIT].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    expect(units).toEqual(expected)
    expect(units).toHaveLength(10)
  })

  it('reads every door as knockable at the start of the day', () => {
    const s = inHallway()
    for (const n of NEIGHBORS) expect(look(s, n.id)).toEqual({ kind: 'knock' })
  })

  it('opens the door you knocked and holds the others until the visit ends', () => {
    const s = inHallway()
    knockAt(s, 'bea')
    expect(look(s, 'bea')).toEqual({ kind: 'open' })
    expect(look(s, 'kip')).toEqual({ kind: 'wait' })
  })

  it('shuts a door you walked off on until tomorrow, and leaves the rest open', () => {
    const s = inHallway()
    knockAt(s, 'walter')
    dispatch(s, { type: 'neighbors/leave' })
    expect(look(s, 'walter')).toEqual({ kind: 'shut', days: 1 })
    expect(look(s, 'kip')).toEqual({ kind: 'knock' })
  })

  it('keeps a refusal on screen as an open door, then shows it shut with its cooldown', () => {
    const s = inHallway()
    knockAt(s, 'kip')
    pitchUntilDone(s, 'worst')
    expect(s.neighbors.convo?.stage).toBe('refused')
    expect(look(s, 'kip')).toEqual({ kind: 'open' })
    dispatch(s, { type: 'neighbors/leave' })
    expect(look(s, 'kip')).toEqual({ kind: 'refused', days: NEIGHBOR_TUNING.shutDays })
  })

  it('shows a door as recruited once the favor is done', () => {
    const s = inHallway()
    knockAt(s, 'bea')
    pitchUntilDone(s, 'best')
    expect(s.neighbors.convo?.stage).toBe('favor')
    dispatch(s, { type: 'neighbors/favor' })
    run(s, def('bea').favor.seconds + 0.5)
    expect(s.neighbors.convo?.stage).toBe('agreed')
    dispatch(s, { type: 'neighbors/leave' })
    expect(look(s, 'bea')).toEqual({ kind: 'recruited' })
  })
})

describe('names and the friendship bar', () => {
  const named = (name: string) => ({ ...def('kip'), name }) as NeighborDef
  it('reads first names and door plates', () => {
    expect(firstName(named('Kip Andersen-Ruiz'))).toBe('Kip')
    expect(plateName(named('Kip Andersen-Ruiz'))).toBe('ANDERSEN-RUIZ')
    expect(firstName(named('[REDACTED]'))).toBe('[REDACTED]')
    expect(plateName(named('[REDACTED]'))).toBe('[REDACTED]')
    expect(plateName(named('Dolores'))).toBe('DOLORES')
  })
  it('runs the bar from the sim’s shut door to the sim’s account ask', () => {
    for (const d of NEIGHBORS) {
      expect(friendshipShare(NEIGHBOR_TUNING.shutAt, d)).toBe(0)
      expect(friendshipShare(friendshipToAsk(d), d)).toBe(1)
    }
  })
})

describe('lookOf', () => {
  it('hand-dresses every neighbour in the content, each one differently', () => {
    const looks = NEIGHBORS.map((n) => JSON.stringify(lookOf(n.id)))
    expect(new Set(looks).size).toBe(NEIGHBORS.length)
    for (const n of NEIGHBORS) expect(lookOf(n.id).mat).not.toBe('WELCOME') // the rolled fallback's mat
  })
  it('gives an unknown neighbour the same look every time', () => {
    expect(lookOf('someone-new')).toEqual(lookOf('someone-new'))
    expect(lookOf('someone-new').door).toMatch(/^#[0-9a-f]{6}$/)
  })
})
