// The inbox: mail arrives, a choice does what the mail says, and a sponsor's string costs what it says it costs.
import { describe, expect, it } from 'vitest'
import { MAILS, MAIL_BY_ID, ROSTER } from '../../../content/mail'
import type { GuestId } from '../../../content/mail'
import { dispatch } from '../../core'
import {
  act, both, goLive, newGame, nextDay, playSec, playStream, playUntil, reachTier, spinning, talking,
} from '../../testkit'
import type { GameState } from '../../types'
import { sourceValue } from '../audience'
import { CHAT } from '../chat'
import { CLOCK } from '../clock'
import { GACHA } from '../gacha'
import { startVisit } from '../guests'
import { INBOX, deliver, inboxSystem, payAt, replyOf } from './index'
import { SENSES } from '../senses'

/** Deliver a mail now and open it. */
function arrive(s: GameState, def: string): number {
  deliver(s, def, s.clock.sec)
  const m = s.inbox.mail.at(-1)!
  act(s, { type: 'inbox/open', id: m.id })
  return m.id
}

/** What a mail pays this channel: its written sum scaled to the viewers it came to ({pay}). */
const payOf = (s: GameState, id: number): number => s.inbox.mail.find((m) => m.id === id)!.vars.pay

/** Type out a mail's reply and take its respond choice. */
function respond(s: GameState, id: number): void {
  const m = s.inbox.mail.find((x) => x.id === id)!
  const d = MAIL_BY_ID[m.def]!
  const reply = replyOf(d)!
  for (let i = 0; i * INBOX.mashChars < reply.length; i++) act(s, { type: 'inbox/type', keys: 1 })
  act(s, { type: 'inbox/choose', id, choice: d.choices.findIndex((c) => c.verb === 'respond') })
}

/** A new game, live, with a microphone: `talking` is heard. */
const live = (seed = 1): GameState => {
  const s = newGame(seed)
  act(s, { type: 'stream/senses', mic: 'level', camera: false })
  goLive(s)
  return s
}

describe('mail arriving', () => {
  it('comes every 40 to 80 s while live, and 2 to 4 wait each morning', () => {
    const s = newGame(3)
    expect(s.inbox.mail.length).toBeGreaterThanOrEqual(2)
    expect(s.inbox.mail.length).toBeLessThanOrEqual(4)
    expect(s.inbox.mail.every((m) => m.at === -1)).toBe(true)
    goLive(s)
    const at: number[] = []
    for (const ev of playSec(s, 360, talking)) {
      const m = ev.type === 'inbox/arrived' ? s.inbox.mail.find((x) => x.id === ev.id) : undefined
      if (m && m.at >= 0) at.push(m.at)
    }
    expect(at.length).toBeGreaterThanOrEqual(4)
    for (let i = 1; i < at.length; i++) {
      expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(INBOX.everySec[0] - 0.11)
      expect(at[i]! - at[i - 1]!).toBeLessThanOrEqual(INBOX.everySec[1] + 0.11)
    }
  })

  // Regression (verify-mail-w2-r1): with seed 123, day 1's morning brought scam-gpu and the first live mail was
  // scam-gpu again, listed twice.
  it('sends no mail twice in a day, and none while a copy still waits in the list', () => {
    const triggered = new Set(MAILS.filter((d) => d.trigger !== undefined).map((d) => d.id))
    for (const seed of [123, ...Array.from({ length: 16 }, (_, i) => i + 1)]) {
      const s = newGame(seed)
      for (let day = 1; day <= 3; day++) {
        playStream(s, talking)
        const pool = s.inbox.mail.filter((m) => !triggered.has(m.def))
        const today = pool.filter((m) => m.day === s.clock.day).map((m) => m.def)
        const waiting = pool.filter((m) => m.state === 'unread' || m.state === 'read').map((m) => m.def)
        expect(today.length, `seed ${seed} day ${day}`).toBeGreaterThan(2)
        expect(new Set(today).size, `seed ${seed} day ${day}: ${today.join(' ')}`).toBe(today.length)
        expect(new Set(waiting).size, `seed ${seed} day ${day}: ${waiting.join(' ')}`).toBe(waiting.length)
        nextDay(s)
      }
    }
  })

  // Regression (verify-events-w3c-r1): OpenAI's "credits reserve" mail came after every call, bcherny's and
  // Potoooooooo's too, a leftover from when an OpenAI sender brought every guest's tokens.
  it('after a call, sends OpenAI\'s credits mail only when the guest was from OpenAI', () => {
    const creditsAfter = (guest: GuestId): boolean => {
      const s = live(5)
      startVisit(s, { guest, seconds: 180, credit: 15_000, interest: 15, workers: 8 })
      s.guests.visit!.endsAt = s.clock.sec + 1
      playSec(s, 2, talking)
      expect(s.guests.visit).toBeNull()
      return s.inbox.mail.some((m) => m.def === 'credits-reserve')
    }
    expect(ROSTER.filter((g) => creditsAfter(g.id)).map((g) => g.id)).toEqual(['trq212', 'roon'])
  })

  it('never moves the game\'s own dice', () => {
    const a = live(4)
    const b = live(4)
    b.inbox.dice = 987_654 // other mail, at other times
    b.inbox.nextAt = 3
    playSec(a, 100, talking)
    playSec(b, 100, talking)
    expect(b.rng).toBe(a.rng)
  })
})

// Regression (play-w3f): mail paid fixed sums, $2,000 to $25,000 a mail, more than half of a weak streamer's money and
// a rounding error for a strong one; build-money-w3g made them a straight line through the viewers. (user, 2026-12-19)
// "also offers do scale based on stream size. nonlinearly, but they do scale." A sponsor, a payout, a sale or token
// credit pays its written sum on a curve of the viewers it came to, and its words name that sum.
describe('mail pays on a curve of the stream', () => {
  const at = (viewers: number, def: string): { s: GameState; id: number } => {
    const s = live()
    s.audience.viewers = viewers
    return { s, id: arrive(s, def) }
  }
  const PAY = ['juicer-energy', 'titanbox', 'twitch-payout', 'merch-vibeslop', 'claude-creator-credit']

  it('pays the written sum at the reference size, and what the curve says elsewhere, for pay of every kind', () => {
    for (const def of PAY) {
      const amount = MAIL_BY_ID[def]!.amount!
      const ref = at(INBOX.payViewers, def)
      expect(payOf(ref.s, ref.id), def).toBe(amount)
      for (const viewers of [2_000, 12_000, 50_000, 370_000]) {
        const m = at(viewers, def)
        expect(payOf(m.s, m.id), `${def} at ${viewers}`).toBe(payAt(amount, viewers))
      }
    }
    const small = at(30_000, 'twitch-payout')
    act(small.s, { type: 'inbox/choose', id: small.id, choice: 0 })
    expect(small.s.money.today.income.payouts).toBe(payOf(small.s, small.id))
    expect(small.s.outbox.some((e) => e.type === 'inbox/arrived' && e.amount === payOf(small.s, small.id))).toBe(true)
  })

  it('rises with the viewers with no jump, and pays a big stream far more a viewer than a small one', () => {
    for (const def of PAY) {
      const amount = MAIL_BY_ID[def]!.amount!
      let last = 0
      for (let viewers = 500; viewers <= 400_000; viewers = Math.ceil(viewers * 1.01)) {
        const pay = payAt(amount, viewers)
        expect(pay, `${def} at ${viewers}`).toBeGreaterThanOrEqual(last)
        if (last >= 100) expect(pay / last, `${def} at ${viewers}`).toBeLessThan(1.03)
        last = pay
      }
      const perViewer = (viewers: number): number => payAt(amount, viewers) / viewers
      expect(perViewer(370_000), def).toBeGreaterThan(3 * perViewer(12_000))
      expect(perViewer(50_000), def).toBeGreaterThan(perViewer(12_000))
      expect(payAt(amount, 2_000), def).toBeLessThan(amount / 50)
    }
  })

  it('a deal pays the sum its mail named, and a scam takes what it says whatever the channel', () => {
    const { s, id } = at(15_000, 'juicer-energy')
    respond(s, id)
    expect(s.inbox.deals[0]!.pays).toBe(payOf(s, id))
    expect(payOf(s, id)).toBeLessThan(MAIL_BY_ID['juicer-energy']!.amount!)
    const scam = at(15_000, 'scam-token-broker')
    const before = scam.s.money.balance
    act(scam.s, { type: 'inbox/choose', id: scam.id, choice: 1 })
    expect(before - scam.s.money.balance).toBe(5000)
  })

  it('morning mail is paid by yesterday\'s average viewers, not by how the last minute went', () => {
    const s = live()
    playSec(s, 360, talking)
    const avg = s.audience.today.viewerSec / s.audience.today.liveSec
    act(s, { type: 'clock/nextDay' })
    s.audience.viewers = 1 // as if the stream's last second had emptied the room
    deliver(s, 'twitch-payout', -1)
    expect(s.inbox.mail.at(-1)!.vars.pay / payAt(3200, avg)).toBeCloseTo(1, 2)
  })
})

describe('choosing', () => {
  it('pays a payout exactly once, and only once it was opened', () => {
    const s = live()
    deliver(s, 'twitch-payout', 0)
    const id = s.inbox.mail.at(-1)!.id
    const before = s.money.balance
    act(s, { type: 'inbox/choose', id, choice: 0 })
    expect(s.money.balance).toBe(before)
    act(s, { type: 'inbox/open', id }, { type: 'inbox/choose', id, choice: 0 }, { type: 'inbox/choose', id, choice: 0 })
    expect(payOf(s, id)).toBeGreaterThan(0)
    expect(s.money.balance).toBe(before + payOf(s, id))
    expect(s.money.today.income.payouts).toBe(payOf(s, id))
  })

  it('sends a reply only once it is typed out', () => {
    const s = live()
    const id = arrive(s, 'juicer-energy')
    act(s, { type: 'inbox/choose', id, choice: 0 })
    expect(s.inbox.deals).toHaveLength(0)
    respond(s, id)
    expect(s.inbox.deals).toHaveLength(1)
  })

  it('costs what a scam says, and never more than the balance', () => {
    const s = live()
    const id = arrive(s, 'scam-token-broker')
    const before = s.money.balance
    act(s, { type: 'inbox/choose', id, choice: 1 })
    expect(s.money.balance).toBe(before - 5000)
    expect(s.money.today.spent.scams).toBe(5000)
    s.money.balance = 700
    const again = arrive(s, 'scam-billion-tokens')
    act(s, { type: 'inbox/choose', id: again, choice: 1 })
    expect(s.money.balance).toBe(0)
  })

  it('archiving noise does nothing at all', () => {
    const s = live()
    const id = arrive(s, 'hate-slop')
    const before = structuredClone({ money: s.money.balance, interest: s.audience.interest })
    act(s, { type: 'inbox/choose', id, choice: 0 })
    expect({ money: s.money.balance, interest: s.audience.interest }).toEqual(before)
    expect(s.inbox.mail.find((m) => m.id === id)!.state).toBe('done')
  })
})

// The owner's intent: a sponsor pays well, and what it asks of the stream is a real cost, exactly the one it names.
describe("a sponsor's strings cost what they say", () => {
  it('an ad read pays once it is talked through on stream, and makes the stream duller while it runs', () => {
    const s = live()
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' }) // worth watching with no play and no spending
    playSec(s, 20, talking)
    const id = arrive(s, 'juicer-energy')
    respond(s, id)
    const before = s.money.balance
    const ent = s.audience.ent
    act(s, { type: 'inbox/adRead' })
    playSec(s, 0.2, talking)
    expect(s.audience.ent).toBeLessThan(ent * 0.75) // content at 0.6
    playSec(s, 3, talking)
    expect(s.money.today.income.sponsors).toBe(0)
    playSec(s, 2.2, talking)
    expect(s.money.today.income.sponsors).toBe(payOf(s, id))
    expect(s.money.balance - before).toBeGreaterThanOrEqual(payOf(s, id))
    expect(s.audience.inputs.adRead).toBe(false)
  })

  it('an ad read never talked through pays nothing, and that sponsor writes nothing for two days', () => {
    const s = live()
    const id = arrive(s, 'ghost-tunnel')
    respond(s, id)
    act(s, { type: 'inbox/adRead' })
    const events = playSec(s, 95) // silent: the read never fills
    expect(events.some((e) => e.type === 'inbox/dealMissed')).toBe(true)
    expect(s.money.today.income.sponsors).toBe(0)
    expect(s.inbox.pulled['ghost-tunnel']).toBe(s.clock.day + 3)
  })

  it('a read that must smile pays nothing if the face slips', () => {
    const s = live()
    const id = arrive(s, 'flexframe')
    respond(s, id)
    act(s, { type: 'inbox/adRead' })
    playSec(s, 6, talking) // no grin: the face is neutral
    expect(s.money.today.income.sponsors).toBe(0)
    const again = arrive(s, 'flexframe')
    respond(s, again)
    act(s, { type: 'inbox/adRead' })
    playSec(s, 6, (x) => {
      talking(x)
      dispatch(x, { type: 'stream/emote', expr: 'happy' })
    })
    expect(s.money.today.income.sponsors).toBe(payOf(s, again))
  })

  // Regression (verify-mail-w2-r1): the face was checked from the click on, so a grin a quarter second after the click
  // lost the $6,500 although every second talked was smiled.
  it('a read that must smile looks at the face only while it is talked: a grin just after the click is in time', () => {
    const s = live()
    const id = arrive(s, 'flexframe')
    respond(s, id)
    act(s, { type: 'inbox/adRead' })
    playSec(s, 0.25) // clicked with a neutral face, not talking yet
    expect(s.inbox.deals).toHaveLength(1)
    act(s, { type: 'stream/emote', expr: 'happy' })
    playSec(s, 3.5, talking)
    act(s, { type: 'stream/emote', expr: 'happy' }) // another grin: the face stays happy
    playSec(s, 2, talking)
    expect(s.money.today.income.sponsors).toBe(payOf(s, id))
  })

  it('a read that must smile ends unpaid the moment the smile slips while it is talked', () => {
    const s = live()
    respond(s, arrive(s, 'flexframe'))
    act(s, { type: 'inbox/adRead' }, { type: 'stream/emote', expr: 'happy' })
    playSec(s, SENSES.emoteSec - 1) // a pause before talking: the grin has a second left
    const events = playSec(s, 4.5, talking) // the grin lapses after a second of the read
    expect(events.find((e) => e.type === 'inbox/dealDone')).toMatchObject({ def: 'flexframe', paid: false })
    expect(s.inbox.deals).toHaveLength(0)
    expect(s.audience.inputs.adRead).toBe(false)
    expect(s.money.today.income.sponsors).toBe(0)
  })

  it('a sketchy read costs 12 interest the moment it starts', () => {
    const s = live()
    s.clock.day = 3
    const id = arrive(s, 'cratecoin')
    respond(s, id)
    const before = s.audience.interest
    const events: string[] = []
    act(s, { type: 'inbox/adRead' })
    for (const e of s.outbox) events.push(e.type)
    expect(s.audience.interest).toBeCloseTo(before - 12, 5)
    expect(events).toContain('inbox/adStart')
  })

  it('an overlay deal pays after 60 s in a row at half the box, and a break after its start window loses it', () => {
    const kept = live()
    const id = arrive(kept, 'throne-seat')
    respond(kept, id)
    act(kept, { type: 'desk/show', pane: 'gacha' })
    expect(kept.audience.share.gacha).toBeGreaterThanOrEqual(0.5)
    playSec(kept, 59, talking)
    expect(kept.money.today.income.sponsors).toBe(0)
    playSec(kept, 1.2, talking)
    expect(kept.money.today.income.sponsors).toBe(payOf(kept, id))

    const broken = live()
    respond(broken, arrive(broken, 'throne-seat'))
    playSec(broken, 100, talking)
    act(broken, { type: 'desk/show', pane: 'gacha' })
    playSec(broken, 30, talking) // started in time: 100 s < 120 s
    act(broken, { type: 'desk/show', pane: 'deadwatch' })
    const events = playSec(broken, 1, talking)
    expect(events.some((e) => e.type === 'inbox/dealMissed')).toBe(true)
    expect(broken.money.today.income.sponsors).toBe(0)
  })

  it('a high roller promo counts only at the bet it names', () => {
    const s = live()
    s.clock.day = 3
    s.audience.fans = 60_000
    const id = arrive(s, 'gamblor-high-roller')
    respond(s, id)
    act(s, { type: 'desk/show', pane: 'gacha' })
    playSec(s, 40, both(talking, spinning))
    expect(s.money.today.income.sponsors).toBe(0)
    act(s, { type: 'gacha/bet', bet: GACHA.bets[1]! }) // $100, open at 50,000 fans
    playSec(s, 31, both(talking, spinning))
    expect(s.money.today.income.sponsors).toBe(payOf(s, id))
  })

  it('an exclusive pays at midnight only if Deadwatch never shows again', () => {
    const clean = live()
    clean.clock.day = 2
    const id = arrive(clean, 'gridfall-exclusive')
    respond(clean, id)
    playUntil(clean, () => false, talking)
    expect(clean.money.today.income.sponsors).toBe(payOf(clean, id))

    const broken = live()
    broken.clock.day = 2
    respond(broken, arrive(broken, 'gridfall-exclusive'))
    act(broken, { type: 'desk/show', pane: 'deadwatch' })
    playUntil(broken, () => false, talking)
    expect(broken.money.today.income.sponsors).toBe(0)
  })

  // Regression (integrate): the inbox ran after money, so an exclusive paid at midnight after the day had closed and
  // the summary's net left it out.
  it('pays an exclusive before the day closes, so the day\'s net counts it', () => {
    const s = live()
    s.clock.day = 2
    const id = arrive(s, 'gridfall-exclusive')
    respond(s, id)
    playUntil(s, () => false, talking)
    expect(s.money.today.income.sponsors).toBe(payOf(s, id))
    expect(s.money.today.closeBalance).toBe(s.money.balance)
  })

  it('a terminal on stream for a sponsor is cheap on day 1 and costly mid-run, as its email says', () => {
    const s = live()
    playSec(s, 0.1, (x) => act(x, { type: 'agents/mash', term: 1, keys: 1 })) // "while you type": code to chat
    expect(sourceValue(s, 'terminal')).toBeGreaterThan(1)
    s.audience.novelty.code = 0.2
    expect(sourceValue(s, 'terminal')).toBeLessThan(0.5)
  })
})

describe('a mail with its own clock', () => {
  it('lapses when its clock runs out, as if archived', () => {
    const s = live()
    reachTier(s, 2)
    playSec(s, 0.2, talking)
    const bonus = s.inbox.mail.find((m) => m.def === 'milestone-bonus')!
    expect(bonus.due.day).toBe(1)
    expect(bonus.due.sec).toBeCloseTo(bonus.at + 60, 5)
    playSec(s, 61, talking)
    expect(s.inbox.mail.find((m) => m.id === bonus.id)!.state).toBe('lapsed')
    act(s, { type: 'inbox/open', id: bonus.id }, { type: 'inbox/choose', id: bonus.id, choice: 0 })
    expect(s.money.today.income.payouts).toBe(0)
  })
})

// (user, 2026-12-15) "All emails have to be responded to within a day."
describe('every mail has a clock', () => {
  it('is due by the end of the stream day it arrives in, and lapses then unanswered', () => {
    const s = live()
    playSec(s, 100, talking)
    deliver(s, 'twitch-payout', s.clock.sec)
    const m = s.inbox.mail.at(-1)!
    expect(m.due).toEqual({ day: 1, sec: CLOCK.liveSec })
    playUntil(s, () => false, talking)
    expect(m.state).toBe('lapsed')
    expect(s.inbox.today.lapsed).toBeGreaterThanOrEqual(1)
    expect(s.money.today.income.payouts).toBe(0) // a lapsed payout's money is gone
  })

  it('arriving in the last 60 s of a stream, or overnight, is due by the end of the next stream day', () => {
    const s = live()
    playSec(s, CLOCK.liveSec - INBOX.lateSec + 5, talking)
    deliver(s, 'twitch-payout', s.clock.sec)
    const late = s.inbox.mail.at(-1)!
    expect(late.due).toEqual({ day: 2, sec: CLOCK.liveSec })
    playUntil(s, () => false, talking)
    expect(late.state).toBe('unread')
    nextDay(s)
    const overnight = s.inbox.mail.filter((x) => x.day === 2 && x.at === -1)
    expect(overnight.length).toBeGreaterThan(0)
    for (const x of overnight) expect(x.due).toEqual({ day: 2, sec: CLOCK.liveSec })
    playStream(s, talking)
    expect(late.state).toBe('lapsed')
    for (const x of overnight) expect(x.state).toBe('lapsed')
  })

  it('is answered by any choice, archive included', () => {
    const s = live()
    const id = arrive(s, 'fan-grandma')
    const archive = MAIL_BY_ID['fan-grandma']!.choices.findIndex((c) => c.verb === 'archive')
    act(s, { type: 'inbox/choose', id, choice: archive })
    playUntil(s, () => false, talking)
    expect(s.inbox.mail.find((m) => m.id === id)!.state).toBe('done')
  })

  it("a guest's email let lapse turns the guest down", () => {
    const s = live()
    s.guests.meter = 99.99
    playUntil(s, (x) => x.inbox.mail.some((m) => m.kind === 'invite'), talking, 30)
    const invite = s.inbox.mail.find((m) => m.kind === 'invite')!
    playSec(s, 61, talking)
    expect(invite.state).toBe('lapsed')
    expect(s.guests.meter).toBeLessThanOrEqual(51)
    expect(s.guests.invite).toBe('none')
  })
})

// Regression (money-open-defects): Gridfall's "No Deadwatch on stream" was on offer while the broke line told the
// player to put Deadwatch on stream. Deadwatch, the free game, is the way back from broke and from a channel far down.
describe('the sponsor who wants Deadwatch off', () => {
  const comes = (story: (s: GameState) => void): boolean => {
    const s = newGame(3)
    playStream(s)
    nextDay(s)
    s.money.balance = 50_000
    story(s)
    for (let i = 0; i < 100; i++) inboxSystem.onDayStart!(s)
    return s.inbox.sent['gridfall-exclusive'] !== undefined
  }

  it('writes to a player who is fine, and not to one who is broke or far under the peak', () => {
    expect(comes(() => {})).toBe(true)
    expect(comes((s) => (s.money.balance = 0))).toBe(false)
    expect(comes((s) => (s.audience.fans = s.inbox.peakFans * INBOX.farDown - 1))).toBe(false)
    expect(comes((s) => (s.audience.fans = s.inbox.peakFans * INBOX.farDown + 1))).toBe(true)
  })
})

// Regression (build-offers-w3i): the API invoice came the morning after a day whose agents spent nothing and read
// "Your invoice: $0", "Most of it went between 9 and 11 PM".
describe("yesterday's bill", () => {
  it('comes only after a day that cost something', () => {
    const named = MAILS.filter((d) => `${d.subject} ${d.body}`.includes('{spentYesterday}')).map((d) => d.id)
    expect(named).toContain('api-invoice')
    const mornings = (spent: number): string[] => {
      const s = newGame(3)
      playStream(s)
      nextDay(s)
      s.money.yesterday!.spent.tokens = spent
      for (let i = 0; i < 100; i++) inboxSystem.onDayStart!(s) // a hundred mornings' mail after that day
      return named.filter((id) => s.inbox.sent[id])
    }
    expect(mornings(0)).toEqual([])
    expect(mornings(800)).toEqual(named)
  })
})

// Regression (build-polish-w3d, item 4): the counter's letter summed every quiet past the "..." bubble, so a day of
// short pauses brought "You were silent for 20 seconds" though no silence lasted 20 s and chat never asked; and a day
// with one long silence named the day's total, not that silence.
describe("the counter's letter", () => {
  const letters = (s: GameState) => s.inbox.mail.filter((m) => m.def === 'fan-silence')

  it('comes the morning after a silence long enough that chat asked, and names that silence', () => {
    const s = live()
    playSec(s, 30, talking)
    playSec(s, 31) // nothing heard
    playSec(s, 30, talking)
    playSec(s, 12) // a shorter one, which neither the letter nor its number counts
    playUntil(s, () => false, talking)
    const longest = s.senses.today.longestSilentSec
    expect(longest).toBeGreaterThan(31)
    expect(longest).toBeLessThan(32.5)
    expect(letters(s)).toEqual([])
    nextDay(s)
    expect(letters(s).map((m) => m.vars.silentYesterday)).toEqual([Math.round(longest)])
    expect(MAIL_BY_ID['fan-silence']!.subject).toBe('You were silent for {silentYesterday} seconds')
  })

  it('stays away after many short pauses, however much quiet they add up to', () => {
    const s = live()
    for (let i = 0; i < 8; i++) {
      playSec(s, 4, talking)
      playSec(s, CHAT.silence.steps[0] - 3)
    }
    playUntil(s, () => false, talking)
    expect(s.senses.today.deadAirSec).toBeGreaterThan(80) // the old rule's number: 20 s brought the letter
    expect(s.senses.today.longestSilentSec).toBeLessThan(CHAT.silence.steps[0])
    nextDay(s)
    expect(letters(s)).toEqual([])
  })

  // Regression (build-hands-w3h): delivered in a stream's first seconds, the letter read the stream just begun and said
  // "You were silent for 1 seconds". Its number is the last stream's, kept at that stream's end.
  it("names the last stream's silence, never the one just begun, and comes only overnight", () => {
    const s = live()
    playSec(s, 30, talking)
    playSec(s, 25)
    playUntil(s, () => false, talking)
    const longest = Math.round(s.senses.today.longestSilentSec)
    nextDay(s)
    const overnight = letters(s)
    expect(overnight.map((m) => [m.at, m.vars.silentYesterday])).toEqual([[-1, longest]])
    act(s, { type: 'stream/senses', mic: 'level', camera: false })
    goLive(s)
    playSec(s, 1.5)
    deliver(s, 'fan-silence', s.clock.sec)
    expect(letters(s).at(-1)!.vars.silentYesterday).toBe(longest)
    playUntil(s, () => false, talking)
    expect(letters(s).filter((m) => m.at >= 0)).toHaveLength(1) // the one delivered by hand: the game sent none live
  })
})
