// The toast for a mail that lapsed fills its subject as the toast for one arriving does (play-w3f, lander's note on
// tidysim-w3f: "Missed: Your invoice: {spentYesterday}").
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { createGame, dispatch } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import { mailToast } from '../call/toasts'

describe('a lapsed mail\'s toast', () => {
  it('fills every placeholder of the subject', () => {
    const def = MAILS.find((d) => /\{\w+\}/.test(d.subject))!
    const s = createGame(4)
    dispatch(s, { type: 'clock/goLive' })
    deliver(s, def.id, s.clock.sec)
    const m = s.inbox.mail.find((x) => x.def === def.id)!
    const toast = mailToast({ type: 'inbox/lapsed', id: m.id, def: def.id }, s)!
    expect(toast.title).not.toMatch(/\{\w+\}/)
  })
})
