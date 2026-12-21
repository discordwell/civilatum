// Starting over (play-w3f): with a run saved, there was no way to start a new one. The pause card offers New run, it
// asks once, and starting over forgets the save and opens day 1. Streamer Mode is its own page (the owner, 2026-12-20:
// "each should be its own thing"), so the pause card links to no other game.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixtureState } from '../../sim/fixtures'
import { readSave, saveGame } from '../save'
import { getState, loadState } from '../store'
import { logIn, loggedIn, reloadChannel, suggestedName } from '../../identity/record'
import { LogOutButton, NewRunAsk, startOver } from './RunMenu'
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
  it('the pause card offers New run and links nowhere', () => {
    const s = fixtureState('midRun')
    s.clock.paused = true
    const html = renderToStaticMarkup(<Paused s={s} />)
    expect(text(html)).toContain('New run')
    expect(html).not.toMatch(/<a\b/)
  })

  // verify-teach-w3g-r1: one place asked "Lose day 3?" with "Start over ↵" and "Keep it Esc", the other "Lose day 3
  // and start over?" with "Start over" and "Keep this run", and no keys.
  it('asks once, with the keys that answer it', () => {
    const none = (): void => {}
    const asked = text(renderToStaticMarkup(<NewRunAsk day={3} onStartOver={none} onKeep={none} />))
    expect(asked.trim()).toBe('Lose day 3? Start over ↵ Keep it Esc')
  })

  it("starting over replaces the saved run with day 1's bench", () => {
    const s = fixtureState('midRun')
    loadState(s)
    saveGame(s)
    expect(readSave()).toMatchObject({ ok: true, info: { day: s.clock.day } })
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }))
    logIn('Pokimane')
    startOver()
    expect(getState()).not.toBe(s)
    expect(getState().clock.day).toBe(1)
    expect(getState().clock.phase).toBe('bench')
    expect(readSave()).toMatchObject({ ok: true, info: { day: 1, phase: 'bench' } })
    // (user, 2026-12-21) "it should simply suggest the last name you used on a new run"
    expect([loggedIn(), suggestedName()]).toEqual([false, 'Pokimane'])
    reloadChannel()
  })
})

const ENTITY: Record<string, string> = { amp: '&', '#x27': "'", quot: '"', lt: '<', gt: '>' }

describe('log out', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }))
    reloadChannel()
  })
  afterEach(() => reloadChannel())

  // verify-name-w3r-r1: the label was filled by a string replacement, which reads $ patterns in the name: '$&' showed
  // 'Log out of {name}', 'Mo$$' 'Log out of Mo$', and 'a$`b' 'Log out of aLog out of b'.
  it.each(['$&', 'Mo$$', 'a$`b', "a$'b", '$1'])('names the channel %s as it was typed', (name) => {
    expect(logIn(name)).toEqual({ name })
    const html = renderToStaticMarkup(<LogOutButton />)
    const drawn = text(html).replace(/&(amp|#x27|quot|lt|gt);/g, (_, e: string) => ENTITY[e]!)
    expect(drawn.trim()).toBe(`Log out of ${name}`)
  })
})
