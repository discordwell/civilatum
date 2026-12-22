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

// verify-day1-w3h-r3: through day 1's grace the bar read a red "−1.1/s" while the needle held at 55, a fall that was
// not happening (verify-desk-w3e-r1 had asked for it, when nothing else said a dull stream would soon fall). The frame
// now counts the grace down ("Chat waits 0:20 for the show to start"), so the bar prints no fall until it ends, and
// the fall the moment it does.
it("prints no fall through day 1's grace, where the needle holds, and the fall once the grace ends", () => {
  const s = newGame()
  goLive(s)
  playSec(s, 10)
  expect(s.audience.interest).toBe(AUDIENCE.day1Interest)
  expect(interestRate(s)).toBeLessThan(-1)
  const held = renderToStaticMarkup(<TopBar s={s} />)
  expect(held).not.toMatch(/sm-bar-sub down/)
  expect(held).not.toMatch(/[−-]\d+(\.\d)?\/s/)
  playSec(s, AUDIENCE.day1GraceSec - 10 + 1)
  expect(interestRate(s)).toBeLessThan(-0.05)
  expect(renderToStaticMarkup(<TopBar s={s} />)).toMatch(/sm-bar-sub down/)
})

// verify-screens-w3i-r3: "Broke in 0:05" while the jobs were on hold for money and the balance held and grew: the rate
// still fell from the last seconds billed.
it('prints no countdown to broke while the jobs are on hold for money', () => {
  const s = newGame()
  goLive(s)
  const t = s.agents.terminals[0]!
  act(s, { type: 'agents/mash', term: t.id, keys: 40 }, { type: 'agents/send', term: t.id })
  expect(t.job).not.toBeNull()
  s.money.balance = 100
  s.money.rate = { in: 5, out: 60 }
  expect(renderToStaticMarkup(<TopBar s={s} />)).toContain('Burned in')
  t.job!.wait = 'money'
  expect(renderToStaticMarkup(<TopBar s={s} />)).not.toContain('Burned in')
})
