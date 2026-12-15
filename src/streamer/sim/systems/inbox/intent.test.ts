// The owner's intent for the inbox, played by the bot through actions only.
// (user, 2026-12-15) "All emails have to be responded to within a day."
import { describe, expect, it } from 'vitest'
import { MAIL_BY_ID } from '../../../content/mail'
import { PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { createGame, drainOutbox } from '../../core'
import type { GameState } from '../../types'
import { CLOCK } from '../clock'
import { INBOX } from './index'

interface MailLife {
  def: string
  day: number // the stream day it arrived on
  at: number // clock sec, -1 overnight
  closedDay: number | null
  closedSec: number
  how: 'answered' | 'lapsed' | null
}

/** Play `days` from day 1 and follow every mail from arriving to answered or lapsed. */
function lives(profile: BotProfile, days: number, seed = 1): { mail: MailLife[]; lapsedByDay: number[]; s: GameState } {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const mail = new Map<number, MailLife>()
  const lapsedByDay: number[] = []
  const note = (x: GameState): void => {
    for (const ev of drainOutbox(x)) {
      const close = (how: MailLife['how']): void => {
        const m = mail.get((ev as { id: number }).id)
        if (m && m.how === null) Object.assign(m, { how, closedDay: x.clock.day, closedSec: x.clock.sec })
      }
      if (ev.type === 'inbox/arrived') {
        const m = x.inbox.mail.find((y) => y.id === ev.id)!
        mail.set(ev.id, { def: ev.def, day: m.day, at: m.at, closedDay: null, closedSec: 0, how: null })
      } else if (ev.type === 'inbox/chose') close('answered')
      else if (ev.type === 'inbox/lapsed') close('lapsed')
    }
  }
  for (let d = 0; d < days; d++) {
    note(s) // the night's mail, delivered at dawn
    playDay(s, bot, note)
    note(s) // midnight: what lapsed with the day
    lapsedByDay.push(s.inbox.today.lapsed)
  }
  return { mail: [...mail.values()], lapsedByDay, s }
}

/** The last stream day a mail may be answered on: its own, or the next when it came in the stream's last minute. */
const lastDay = (m: MailLife): number => (m.at > CLOCK.liveSec - INBOX.lateSec ? m.day + 1 : m.day)

describe("the owner's intent: every email answered within a day", () => {
  it('no mail outlives its day: answered or lapsed by the end of its stream day, or the next for a late one', () => {
    const neverLooks: BotProfile = { ...PROFILES.keys } // never opens the inbox
    const { mail, lapsedByDay, s } = lives(neverLooks, 3)
    expect(mail.length).toBeGreaterThan(10)
    for (const m of mail) {
      if (m.day >= s.clock.day && m.how === null) continue // still in its time on the last day played
      expect(m.how, `${m.def} from day ${m.day}`).toBe('lapsed')
      expect(m.closedDay!, m.def).toBeLessThanOrEqual(lastDay(m))
      const own = MAIL_BY_ID[m.def]!.dueSec
      if (own !== undefined) expect(m.closedSec, m.def).toBeLessThanOrEqual(Math.max(0, m.at) + own + 0.2)
    }
    // The summary's count is the day's lapsed mail.
    expect(lapsedByDay.every((n) => n > 0)).toBe(true)
  })

  it("the bot's mail policy answers every mail in time", () => {
    const reads: BotProfile = { ...PROFILES.keys, mail: 'answer' }
    const { mail, lapsedByDay } = lives(reads, 3)
    expect(mail.length).toBeGreaterThan(10)
    expect(lapsedByDay).toEqual([0, 0, 0])
    for (const m of mail.filter((x) => x.how !== null)) {
      expect(m.how, m.def).toBe('answered')
      expect(m.closedDay!, m.def).toBeLessThanOrEqual(lastDay(m))
    }
  })
})
