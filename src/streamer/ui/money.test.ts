// Two sums the page makes from numbers other parts own.
import { expect, it } from 'vitest'
import { MAILS } from '../content/mail'
import { createGame, dispatch, step } from '../sim/core'
import { deliver } from '../sim/systems/inbox'
import { TICK_SEC } from '../sim/types'
import { dayReceipt } from './receipt'
import { sayKey, sayLine } from './say'
import { loadState } from './store'
import { startAdRead } from './windows/inbox/DealLine'

it("the night's receipt has a line for every kind of money the sim's ledger keeps, and they add up to its NET", () => {
  const r = createGame(1).money.today
  let sum = 0
  for (const k of Object.keys(r.income) as (keyof typeof r.income)[]) sum += r.income[k] = 1000
  for (const k of Object.keys(r.spent) as (keyof typeof r.spent)[]) sum -= r.spent[k] = 100
  r.creditUsed = 50
  r.closeBalance = r.openBalance + sum
  const slip = dayReceipt(r, 1)
  expect(slip.lines.reduce((a, l) => a + l.amount, 0)).toBe(sum)
  expect(slip.net).toBe(sum)
})

// The mail's slogan, the Say box's longest line, how fast a line airs and how long a read must be talked: four files.
it("every sponsor's ad read is paid by typing its slogan once, as the page tells the player to", () => {
  for (const def of MAILS.filter((m) => m.slogan)) {
    const s = createGame(1)
    dispatch(s, { type: 'clock/skipTutorial' }) // day 2, the first with mail
    dispatch(s, { type: 'clock/goLive' })
    deliver(s, def.id, s.clock.sec)
    const m = s.inbox.mail.at(-1)!
    dispatch(s, { type: 'inbox/open', id: m.id })
    dispatch(s, { type: 'inbox/type', keys: 30 })
    dispatch(s, { type: 'inbox/choose', id: m.id, choice: def.choices.findIndex((c) => c.verb === 'respond') })
    loadState(s)
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    startAdRead()
    dispatch(s, { type: 'stream/emote', expr: 'happy' }) // some reads must be smiled through
    for (const key of [...sayLine(s)!.text, 'Enter']) for (const a of sayKey(key, s) ?? []) dispatch(s, a)
    for (let t = 0; t < 8 / TICK_SEC; t++) step(s, TICK_SEC)
    expect(s.money.today.income.sponsors, def.id).toBe(m.vars.pay)
  }
})
