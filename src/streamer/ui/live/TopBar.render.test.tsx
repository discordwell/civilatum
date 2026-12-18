// The top bar while the player says nothing: (user, 2026-12-15) "You'll start losing followers". The fans a long
// silence costs show beside the viewers while it lasts, and go the moment the player talks.
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { AUDIENCE, interestRate } from '../../sim/systems/audience'
import { act, goLive, newGame, playSec, spinning } from '../../sim/testkit'
import { fmtInt } from '../format'
import { TopBar } from './TopBar'

const leaving = (html: string): string | null =>
  html.match(/data-cell="fans-leaving"[^>]*>(.*?)<\/span>/)?.[1]?.replace(/<!-- -->/g, '') ?? null

it('shows the fans leaving while a long silence lasts, and drops them once the player talks', () => {
  const s = newGame()
  act(s, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  playSec(s, AUDIENCE.silenceFansSec - 1, spinning)
  expect(leaving(renderToStaticMarkup(<TopBar s={s} />))).toBeNull()

  playSec(s, 15, spinning)
  expect(s.audience.silenceLoss).toBeGreaterThan(0)
  expect(leaving(renderToStaticMarkup(<TopBar s={s} />))).toBe(`−${fmtInt(s.audience.silenceLoss)} fans`)

  act(s, { type: 'stream/say', keys: 24 }, { type: 'stream/sayEnter' }) // a Say line is talk
  playSec(s, 0.2, spinning)
  expect(leaving(renderToStaticMarkup(<TopBar s={s} />))).toBeNull()
})

// verify-desk-w3e-r1: through day 1's grace the bar read "55 +0.0/s" whatever was on air, so a dull stream looked fine
// until interest fell.
it("says interest is heading down through day 1's grace when the stream is dull, though it holds", () => {
  const s = newGame()
  goLive(s)
  playSec(s, 10)
  expect(s.audience.interest).toBe(AUDIENCE.day1Interest)
  expect(interestRate(s)).toBeLessThan(-1)
  expect(renderToStaticMarkup(<TopBar s={s} />)).toMatch(/sm-bar-sub down/)
})
