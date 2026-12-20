// Starting over (play-w3f): with a run saved, the front screen's card continued it with no way to start a new one, and
// the pause card and the bench had none either. The front reads the save without loading the game, so its key must be
// the game's; the pause card offers New run and the way back; starting over forgets the save and opens day 1.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STREAMER_SAVE_KEY, readStreamerRun } from '../../../front/streamerRun'
import { fixtureState } from '../../sim/fixtures'
import { SAVE_KEY, saveGame } from '../save'
import { getState, loadState } from '../store'
import { NewRun } from '../../../front/FrontScreen'
import { NewRunAsk, startOver } from './RunMenu'
import { Paused } from './Screens'

function memoryStorage(): Storage {
  const items = new Map<string, string>()
  return {
    get length() {
      return items.size
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  }
}

beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
afterEach(() => vi.unstubAllGlobals())

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('a new run', () => {
  it('the front screen reads the day of the save the game writes', () => {
    expect(STREAMER_SAVE_KEY).toBe(SAVE_KEY)
    const s = fixtureState('bench')
    expect(saveGame(s)).toBe(true)
    expect(readStreamerRun()).toEqual({ day: s.clock.day })
  })

  // play3: the card said "Continue day 6" for a save left lost on day 6, which the game opens on day 7's bench.
  it('the front screen says the day a save left lost opens on: the next one', () => {
    localStorage.setItem(STREAMER_SAVE_KEY, JSON.stringify({ info: { day: 6, phase: 'lost' } }))
    expect(readStreamerRun()).toEqual({ day: 7 })
    localStorage.setItem(STREAMER_SAVE_KEY, JSON.stringify({ info: { day: 6, phase: 'summary' } }))
    expect(readStreamerRun()).toEqual({ day: 6 })
  })

  it('the pause card offers New run and the way back to the front screen', () => {
    const s = fixtureState('midRun')
    s.clock.paused = true
    const html = renderToStaticMarkup(<Paused s={s} />)
    expect(text(html)).toContain('New run')
    expect(html).toContain('href="./"')
    expect(text(html)).toContain('Legends of Vibe Coding')
  })

  // verify-teach-w3g-r1: the front asked "Lose day 3?" with "Start over ↵" and "Keep it Esc"; the pause card and the
  // bench menu asked "Lose day 3 and start over?" with "Start over" and "Keep this run", and no keys.
  it('asks in the game as on the front screen: the same words and the same keys', () => {
    const none = (): void => {}
    const front = text(renderToStaticMarkup(<NewRun day={3} asking onAsk={none} onKeep={none} onStartOver={none} />))
    const game = text(renderToStaticMarkup(<NewRunAsk day={3} onStartOver={none} onKeep={none} />))
    expect(game.trim()).toBe(front.trim())
    expect(game).toContain('Lose day 3? Start over ↵ Keep it Esc')
  })

  it('starting over replaces the saved run with day 1\'s bench', () => {
    const s = fixtureState('midRun')
    loadState(s)
    saveGame(s)
    expect(readStreamerRun()).not.toBeNull()
    startOver()
    expect(getState()).not.toBe(s)
    expect(getState().clock.day).toBe(1)
    expect(getState().clock.phase).toBe('bench')
    expect(readStreamerRun()).toEqual({ day: 1 })
  })
})
