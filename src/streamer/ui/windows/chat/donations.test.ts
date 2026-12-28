import { expect, it } from 'vitest'
import { CHAT } from '../../../sim/systems/chat'
import type { ChatLine } from '../../../sim/systems/chat/types'
import { HELD_SEC, holdBig, holdFrom, onTop } from './donations'

// Regression (check of `emotes`, 2026-12-28): in lateRun chat carried a $2,000 donation off the screen in 0.4 to 0.9 s.
it('holds a big donation for its whole time while chat runs past it, the biggest first and then the next', () => {
  let id = 0
  let log: ChatLine[] = []
  const post = (at: number, amount = 0): void => {
    const line = { id: ++id, at, from: 'a', text: 'a' }
    log.push(
      amount > 0
        ? { ...line, kind: 'alert', alert: 'donation', message: '', amount }
        : { ...line, kind: 'msg', hue: 0, badge: null, paint: 'plain' },
    )
    log = log.slice(-CHAT.logMax)
  }
  const h = holdFrom(log, 0)
  const seconds: Record<number, number> = {}
  for (let i = 1; i <= 30 * 20; i++) {
    const now = i / 20
    post(now)
    post(now) // 40 lines a second: the log itself forgets a line within four
    if (i === 20) post(now, 1000)
    if (i === 30) post(now, 5000)
    if (i === 300) post(now, 2000)
    holdBig(h, log, now, false)
    const top = onTop(h)?.amount ?? 0
    seconds[top] = (seconds[top] ?? 0) + 0.05
  }
  expect(seconds[2000]).toBeCloseTo(HELD_SEC, 0)
  expect(seconds[5000]).toBeCloseTo(HELD_SEC / 2, 0) // the $1,000 waits its turn, so this one is quicker
  expect(seconds[1000]).toBeCloseTo(HELD_SEC, 0)
  expect(h.cards).toEqual([])
})
