import { expect, it } from 'vitest'
import { CHAT } from '../../../sim/systems/chat'
import type { ChatLine, Paint } from '../../../sim/systems/chat/types'
import { HELD_SEC, holdBig, holdFrom, onTop } from './donations'

/** Seconds each line, by its text, stands at the top of a chat that runs at 40 lines a second. */
function secondsOnTop(posts: Record<number, ChatLine>): Record<string, number> {
  let id = 0
  let log: ChatLine[] = []
  const h = holdFrom(log, 0)
  const seconds: Record<string, number> = {}
  for (let i = 1; i <= 30 * 20; i++) {
    const at = i / 20
    for (const l of [posts[at] ?? said('a'), said('a')]) log.push({ ...l, at, id: ++id })
    log = log.slice(-CHAT.logMax) // the log itself forgets a line within four seconds
    holdBig(h, log, at, false)
    for (const l of onTop(h)) if (l.kind !== 'notice') seconds[l.text] = (seconds[l.text] ?? 0) + 0.05
  }
  expect(h.cards).toEqual([])
  return seconds
}
const line = (text: string) => ({ id: 0, at: 0, from: 'a', text })
const said = (text: string, paint: Paint = 'plain'): ChatLine => ({ ...line(text), kind: 'msg', hue: 0, badge: null, paint })
const gave = (amount: number): ChatLine => ({ ...line(`$${amount}`), kind: 'alert', alert: 'donation', message: '', amount })

// Regression (check of `emotes`, 2026-12-28): in lateRun chat carried a $2,000 donation off the screen in 0.4 to 0.9 s.
it('holds a big donation for its whole time while chat runs past it, the biggest first and then the next', () => {
  const seconds = secondsOnTop({ 1: gave(1000), 1.5: gave(5000), 15: gave(2000) })
  expect(seconds.$2000).toBeCloseTo(HELD_SEC, 0)
  expect(seconds.$5000).toBeCloseTo(HELD_SEC / 2, 0) // the $1,000 waits its turn, so this one is quicker
  expect(seconds.$1000).toBeCloseTo(HELD_SEC, 0)
})

// Regression (check of `mail`, 2026-12-28): what a fan shouts because you wrote back was gone in 0.7 s in lateRun.
it('holds what the sender of an answered letter says, a second line under the first', () => {
  const seconds = secondsOnTop({ 1: said('HE WROTE BACK', 'letter'), 5: said('TYLER YOU LIED', 'letter') })
  expect(seconds['HE WROTE BACK']).toBeCloseTo(HELD_SEC, 0)
  expect(seconds['TYLER YOU LIED']).toBeCloseTo(HELD_SEC, 0)
})
