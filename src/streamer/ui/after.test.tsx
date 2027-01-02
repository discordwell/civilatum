// The days after his game is out (sim/afterwards.ts), on the desk itself. Whoever writes a line for chat, a letter or a label writes it for the run, and nobody
// who does that thinks of these days: this one looks whether it turns up in them.
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, it, vi } from 'vitest'
import { PROFILES, botActions, makeBot } from '../sim/bot'
import { step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { carried } from '../sim/systems/build'
import { deliver } from '../sim/systems/inbox'
import { MAILS } from '../content/mail'
import { TICK_SEC } from '../sim/types'
import { PhaseScreen } from './App'
import { ClipPicture } from './screens/Clip'
import { EndingScreen } from './screens/EndingScreen'
import { act, getState, loadState, refresh } from './store'

/** Claude himself is still there, in his chair. */
const MAKING = /\b(cod(e|es|ing)|vibe\w*|prompt\w*|bugs?|terminals?|tokens?|build(s|ing)?|built|playtest\w*|publish\w*|ship(s|ped|ping)?|roblox|agents?|release\w*|beta|slop|harness)\b/i
/** What stands there, and what comes when the pointer rests on it. */
const words = (html: string): string[] => {
  const h = html.replaceAll('&#x27;', "'")
  return [...h.split(/<[^>]*>|\n/), ...[...h.matchAll(/(?:title|aria-label)="([^"]*)"/g)].map((m) => m[1]!)].filter((t) => t.trim() !== '')
}
const drawn = (): string[] => words(renderToStaticMarkup(<PhaseScreen />))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // React on useLayoutEffect, which a string has no use for
})

const live = (): boolean => getState().clock.phase === 'live'
function goOn(): void {
  loadState(fixtureState('won'))
  act({ type: 'clock/goOn' })
}

it('five days after Publish are played with no word about making it on the desk, no bill and the same score', () => {
  goOn()
  const s = getState()
  const { score } = structuredClone(s.clock)
  const { tokens } = s.money
  const from = s.clock.day
  const bot = makeBot(PROFILES.average, 3)
  const found = new Set<string>()
  const read = (): void => drawn().filter((t) => MAKING.test(t)).forEach((t) => found.add(t))
  for (let day = 0; day < 5; day++) {
    act({ type: 'clock/goLive' })
    for (const paused of [true, false]) {
      act({ type: 'clock/pause', paused })
      read()
    }
    for (let i = 0; live(); i++) {
      for (const a of botActions(s, bot)) act(a)
      step(s, TICK_SEC)
      refresh()
      if (i % 70 === 0) read()
    }
    expect(s.clock.phase).toBe('summary')
    read()
    act({ type: 'clock/nextDay' })
  }
  expect([...found]).toEqual([])
  expect([s.clock.day - from, s.clock.score, s.money.tokens]).toEqual([5, score, tokens])
}, 120_000)

it('no letter that can come in these days speaks of making it', () => {
  goOn()
  act({ type: 'clock/goLive' })
  const s = getState()
  const sent = new Set<string>()
  // As many days as it takes: each letter is taken for the one that came longest ago.
  for (let i = 0; i < 400; i++) {
    s.inbox.nextAt = 0
    s.clock.sec = 1
    if (i % 4 === 0) s.clock.day++
    step(s, TICK_SEC)
    for (const m of s.inbox.mail) sent.add(m.def)
  }
  for (const guest of ['trq212', 'roon']) sent.add(deliver(s, `visit-${guest}`, 1)!.def)
  expect(sent.size).toBeGreaterThan(30)
  const text = (id: string): string[] => {
    const d = MAILS.find((m) => m.id === id)!
    return [d.subject, d.body, ...d.choices.flatMap((c) => [c.reply ?? '', c.does])]
  }
  expect([...sent].flatMap(text).filter((t) => MAKING.test(t))).toEqual([])
}, 60_000)

it('the finished game goes on where he left it, with his hats, over midnight too', () => {
  goOn()
  act({ type: 'clock/goLive' })
  const s = getState()
  act({ type: 'build/playtest' })
  const at = { at: [3, 4, 5] as [number, number, number], yaw: 1 }
  act({ type: 'build/moment', moment: { kind: 'hat', t: 1, hat: 'duck', weight: 3 } })
  act({ type: 'build/moment', moment: { kind: 'stands', t: 2, at, got: { have: 2, need: 12, unit: 'bells' }, weight: 0 } })
  act({ type: 'clock/endStream' })
  act({ type: 'clock/nextDay' })
  act({ type: 'clock/goLive' })
  act({ type: 'build/playtest' })
  const input = carried(s, s.build.playtest!.tier)
  expect(input.at).toEqual(at)
  expect(input.hats).toContain('duck')
  expect(s.build.playtest!.bugs).toEqual([])
})

// On 2027-01-01 he had just taken 14,212 pieces of slop out of it, and the card after that ran the island with all of them in it.
it('from Release on his game is the finished one wherever it stands, and nothing shows the island', () => {
  const seen = (html: string, where: string): void => {
    expect(html, where).toContain('titles/alp.webp')
    expect(html, where).not.toMatch(/big-cheese-1-0|Big Cheese 1\.0/)
  }
  loadState(fixtureState('won'))
  seen(renderToStaticMarkup(<EndingScreen opens="card" />), 'the card')
  act({ type: 'clock/goOn' })
  act({ type: 'clock/goLive' })
  act({ type: 'desk/show', pane: 'roblox' })
  act({ type: 'desk/air', pane: 'roblox', zone: 'fill' })
  seen(renderToStaticMarkup(<PhaseScreen />), 'its window')
  act({ type: 'desk/air', pane: 'gacha', zone: 'fill' })
  seen(renderToStaticMarkup(<PhaseScreen />), 'its tile')
  act({ type: 'desk/air', pane: 'shop', zone: 'fill' })
  seen(renderToStaticMarkup(<PhaseScreen />), 'the page of the shop')
  const s = getState()
  s.audience.today.clip = { kind: 'bell', size: 20, sec: 1, expr: 'happy', source: 'roblox' }
  seen(renderToStaticMarkup(<ClipPicture s={s} />), 'the clip of the night')
})
