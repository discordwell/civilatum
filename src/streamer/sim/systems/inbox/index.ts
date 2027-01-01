// The inbox system: mail arrives (the random pool live and at dawn, and triggered mail when something happens), the
// player opens one and takes a choice, and the choice does what the mail says. Sponsors' strings become deals kept
// here until they pay or are pulled. The inbox has its own dice, so mail never moves the rest of the game's rolls.
import { ALLOWED_BY_ID, ALLOWED_LETTER } from '../../../content/allowed'
import { MAILS, MAIL_BY_ID } from '../../../content/mail'
import type { GuestId, InChat, MailDef, MailEffect, MailKind, MailTrigger } from '../../../content/mail'
import { pickWeighted, randInt, randRange } from '../../rng'
import type { Dice } from '../../rng'
import { afterwards } from '../../afterwards'
import { dayOne } from '../../dayOne'
import { TICK_SEC } from '../../types'
import type { Action, GameState, System } from '../../types'
import { emit } from '../../util'
import { AUDIENCE, bump, channelViewers, feedAudience, openMoment, viewerBurst } from '../audience'
import { say } from '../chat/feed'
import { ofMaking } from '../chat/needs'
import { CLOCK } from '../clock'
import type { Source } from '../desk/types'
import { setMeter, startVisit } from '../guests'
import { trustAgain } from '../agents/jobs'
import { stalledForMoney } from '../agents/stall'
import { charge, criticalFans, earn, giftCredit, isBroke } from '../money'
import { SENSES, handsFull, holdFace, sayAloud, smiling } from '../senses'
import { INBOX } from './tuning'
import type { AdRead, Deal, Due, InboxDay, Mail, MailVars } from './types'

export { INBOX }

/** A mail still waiting for a choice. */
const pending = (m: Mail): boolean => m.state === 'unread' || m.state === 'read'

const isInbox = (a: Action): a is Extract<Action, { type: `inbox/${string}` }> => a.type.startsWith('inbox/')

const freshDay = (): InboxDay => ({
  arrived: 0, answered: 0, lapsed: 0, paid: 0, credit: 0, scammed: 0, dealsDone: 0, dealsMissed: 0,
})

/**
 * When a mail arriving now lapses. (user, 2026-12-15) "All emails have to be responded to within a day." It is due by
 * the end of the stream day it arrives in; one that arrives in the stream's last 60 s, or overnight, by the end of the
 * next stream day. A mail with a shorter clock of its own keeps it, cut at the stream's end: nothing runs overnight.
 * Overnight mail is delivered at dawn, already on the next stream day.
 */
function dueOf(s: GameState, at: number, own: number | undefined): Due {
  const day = s.clock.day
  const late = at > CLOCK.liveSec - INBOX.lateSec
  if (own !== undefined) return { day, sec: Math.min(CLOCK.liveSec, Math.max(0, at) + own) }
  return { day: late ? day + 1 : day, sec: CLOCK.liveSec }
}

/** The mail's clock has run out. */
const pastDue = (s: GameState, m: Mail): boolean =>
  s.clock.day > m.due.day || (s.clock.day === m.due.day && s.clock.sec >= m.due.sec)

/** The inbox's dice, kept in its slice: rolling them never moves the game's. */
function dice(s: GameState): Dice {
  return {
    get rng() {
      return s.inbox.dice
    },
    set rng(v: number) {
      s.inbox.dice = v
    },
  }
}

/** The ad reads he can go on with: the one he has begun, else all that wait, the one due soonest first. */
function openReads(s: GameState): AdRead[] {
  const reads = s.inbox.deals.filter((d) => d.kind === 'adRead')
  const begun = reads.filter((d) => d.reading)
  return begun.length > 0 ? begun : reads.sort((x, y) => x.due - y.due)
}

/**
 * The read whose line he can say now, or null. One that must be read smiling waits for the smile, so whoever just talks never
 * says it by accident.
 */
export const readToSay = (s: GameState): AdRead | null => openReads(s).find((d) => !d.mustLookHappy || smiling(s)) ?? null

export const inboxSystem: System = {
  id: 'inbox',
  init(s) {
    s.inbox = {
      mail: [],
      open: null,
      deals: [],
      nextAt: 0,
      sent: {},
      pulled: {},
      once: [],
      onAirSec: 0,
      burn: [0],
      burnAt: 0,
      tier: 0,
      dice: (s.seed ^ 0x6d61696c) | 0, // 'mail'
      today: freshDay(),
      yesterday: null,
      peakFans: s.audience.fans,
      deadRun: 0,
      advancedOn: 0,
      lastSilentSec: 0,
      answered: [],
    }
  },
  // Mail that came overnight: one or two from the pool, the counter's letter after a day with a silence longer than any he has written about (many
  // short pauses never bring it, however much quiet they add up to), and the washed streamer's after a channel wrecked on purpose.
  onDayStart(s) {
    const box = s.inbox
    if (s.clock.day > 1) box.yesterday = box.today
    box.today = freshDay()
    if (dayOne(s)) return
    if (s.clock.day > 1) deliverCounted(s)
    const n = randInt(dice(s), INBOX.dawn[0], INBOX.dawn[1])
    for (let i = 0; i < n; i++) deliverRandom(s, -1)
    deliverAdvance(s)
    if (!afterwards(s)) deliverAllowed(s)
    deliverWashed(s) // last, so it tops the list and Alt+9 opens it
  },
  onGoLive(s) {
    const box = s.inbox
    // The morning's mail is today's mail: the summary counts it with the stream's, beside the ones that lapsed.
    box.today = { ...freshDay(), arrived: box.today.arrived, answered: box.today.answered }
    box.nextAt = randRange(dice(s), INBOX.firstSec[0], INBOX.firstSec[1])
    box.onAirSec = 0
    box.burn = [0]
    box.burnAt = 0
    box.tier = s.audience.inputs.tier
  },
  tick(s, dt) {
    if (dayOne(s)) return
    const box = s.inbox
    const now = s.clock.sec
    if (now >= box.nextAt) {
      deliverRandom(s, now)
      box.nextAt = now + randRange(dice(s), INBOX.everySec[0], INBOX.everySec[1])
    }
    const tier = s.audience.inputs.tier
    if (tier > box.tier) {
      if (tier >= 2) deliverTriggered(s, 'tier2', now)
      deliverTriggered(s, 'tierUp', now)
    }
    box.tier = tier
    if (s.money.tokens >= INBOX.spentAlert) deliverTriggered(s, 'spent10k', now)
    box.onAirSec = s.audience.share.inbox > 0 ? box.onAirSec + dt : 0
    if (box.onAirSec >= INBOX.onAirNoticeSec) deliverTriggered(s, 'inboxOnAir', now)
    // A letter with a clock of its own waits while a game has both his hands.
    if (handsFull(s))
      for (const m of box.mail)
        if (m.due.day === s.clock.day && MAIL_BY_ID[m.def]!.dueSec !== undefined) m.due.sec = Math.min(CLOCK.liveSec, m.due.sec + dt)
    for (const m of box.mail) if (pending(m) && pastDue(s, m)) lapse(s, m)
    for (const d of [...box.deals]) keepDeal(s, d, dt)
    feedAudience(s, { adRead: box.deals.some((d) => d.kind === 'adRead' && d.reading) })
    turnUp(s, dt)
  },
  handle(s, a) {
    if (!isInbox(a)) return false
    const phase = s.clock.phase
    if (phase !== 'offline' && phase !== 'live') return true
    const box = s.inbox
    switch (a.type) {
      case 'inbox/open': {
        const m = box.mail.find((x) => x.id === a.id)
        if (!m) return true
        box.open = m.id
        if (m.state === 'unread') m.state = 'read'
        return true
      }
      case 'inbox/type': {
        const m = box.mail.find((x) => x.id === box.open)
        const reply = m && pending(m) ? replyOf(MAIL_BY_ID[m.def]!) : undefined
        if (m && reply !== undefined) m.typed = Math.min(reply.length, m.typed + Math.max(0, a.keys) * INBOX.mashChars)
        return true
      }
      case 'inbox/back': {
        const m = box.mail.find((x) => x.id === box.open)
        if (m && pending(m) && a.to >= 0 && a.to < m.typed) m.typed = Math.floor(a.to)
        return true
      }
      case 'inbox/choose':
        choose(s, a.id, a.choice)
        return true
      case 'inbox/adRead': {
        if (phase !== 'live') return true
        const ad = a.mail === undefined ? readToSay(s) : openReads(s).find((d) => d.mail === a.mail)
        if (!ad) return true
        if (!ad.reading) {
          ad.reading = true
          if (ad.interestOnRead) bump(s, ad.interestOnRead)
          emit(s, { type: 'inbox/adStart', def: ad.def, sketchy: Boolean(MAIL_BY_ID[ad.def]!.sketchy) })
          feedAudience(s, { adRead: true })
        }
        if (a.aloud) {
          sayAloud(s, MAIL_BY_ID[ad.def]!.slogan!)
          emit(s, { type: 'inbox/adSaid', def: ad.def })
        }
        return true
      }
    }
  },
  onEvent(s, ev) {
    if (ev.type === 'clock/end') s.inbox.deadRun = ev.by === 'dead' ? s.inbox.deadRun + 1 : 0
    if (ev.type === 'guests/invite') deliver(s, `${afterwards(s) ? 'visit' : 'invite'}-${ev.guest}`, s.clock.sec)
    else if (ev.type === 'guests/leave') deliverTriggered(s, 'guestsLeft', s.clock.sec, ev.guest)
    else if (ev.type === 'money/out' && ev.kind === 'tokens' && s.clock.phase === 'live') burn(s, ev.amount)
  },
  // Midnight: the deals still open are settled, and every mail due today and still waiting lapses. The channel's close
  // and the stream's longest silence are kept for the morning's mail. The audience runs first: a dead stream's cost is
  // in the fans by now.
  onDayEnd(s) {
    const box = s.inbox
    box.peakFans = Math.max(box.peakFans, s.audience.fans)
    box.lastSilentSec = s.senses.today.longestSilentSec
    for (const d of box.deals) {
      if (d.kind === 'offAir' && !d.broken) settle(s, d, true)
      else if (d.kind !== 'offAir') missDeal(s, d)
    }
    box.deals = []
    box.answered = []
    feedAudience(s, { adRead: false })
    for (const m of box.mail) if (pending(m) && m.due.day <= s.clock.day) lapse(s, m)
  },
}

// ---------- arriving ----------

/** What pays for Claude, bills him or asks when it comes: over, once his game is out. */
const OVER: ReadonlySet<MailKind> = new Set(['tokens', 'bill', 'teaser'])
const AND_THESE: ReadonlySet<string> = new Set(['fan-is-it-out', 'fan-dog', 'fan-class-vote', 'hate-licence', 'spam-stars', 'scam-human-proof'])
const words = (d: MailDef): string[] => [d.subject, d.body, d.quote ?? '', d.slogan ?? '', d.from.name, ...d.choices.flatMap((c) => [c.reply ?? '', c.does, ...(c.chat ?? []).flat()])]
const ofItsMaking = new Map<string, boolean>()
const speaksOfMaking = (d: MailDef): boolean => {
  const known = ofItsMaking.get(d.id)
  if (known !== undefined) return known
  const so = OVER.has(d.kind) || AND_THESE.has(d.id) || words(d).some(ofMaking)
  ofItsMaking.set(d.id, so)
  return so
}
/** He goes on after Publish: what still lay there about the work is gone. */
export function goesOnMail(s: GameState): void {
  const box = s.inbox
  box.mail = box.mail.filter((m) => !speaksOfMaking(MAIL_BY_ID[m.def]!))
  if (!box.mail.some((m) => m.id === box.open)) box.open = null
}

/** For the days before his game is out, or for those after it. */
const ofTheseDays = (s: GameState, d: MailDef): boolean => {
  if (!afterwards(s)) return !d.out
  // Of the letters about his game no more than two come on a day, each once. (A guest's is not among them.)
  if (d.out) return d.trigger !== undefined || (!s.inbox.sent[d.id] && s.inbox.mail.filter((m) => m.day === s.clock.day && MAIL_BY_ID[m.def]!.out).length < 2)
  return !speaksOfMaking(d)
}
/** There are fewer letters in these days, and they have no end: none comes again before so many others have (INBOX.restDays). */
const rests = (s: GameState, d: MailDef): boolean => afterwards(s) && s.inbox.mail.some((m) => m.def === d.id && s.clock.day - m.day < INBOX.restDays)

const eligible = (s: GameState, d: MailDef): boolean =>
  ofTheseDays(s, d) &&
  (d.minDay ?? 0) <= s.clock.day
  && (d.minTier ?? 0) <= s.audience.inputs.tier
  && (d.maxTier ?? Infinity) >= s.audience.inputs.tier
  && (d.minFans ?? 0) <= s.audience.fans
  && (s.inbox.pulled[d.id] ?? 0) <= s.clock.day
  && !(keepsDeadwatchOff(d) && deadwatchIsTheWayBack(s))
  && !(namesSpend(d) && spentYesterday(s) < 1)

/**
 * A mail that names yesterday's token bill. It comes only after a day that cost something (build-offers-w3i: the API
 * invoice came to a player whose agents had spent nothing and read "Your invoice: $0").
 */
const namesSpend = (d: MailDef): boolean => `${d.subject} ${d.body}`.includes('{spentYesterday}')

/** What yesterday's tokens cost, credit included, to the dollar. */
function spentYesterday(s: GameState): number {
  const y = s.money.yesterday
  return y ? Math.round(y.spent.tokens + y.creditUsed) : 0
}

/** The seconds its letter gives him for it. One that said 90 came at 11:05 PM, and its clock said 0:28 (a stranger, 2026-12-29). */
const asksFor = (d: MailDef): number => Math.max(0, ...d.choices.flatMap((c) => c.effects.map((e) => ('withinSec' in e ? e.withinSec : 0))))

/** A deal that keeps Deadwatch off the stream. */
const keepsDeadwatchOff = (d: MailDef): boolean =>
  d.choices.some((c) => c.effects.some((e) => e.do === 'offAir' && e.source === 'deadwatch'))

/**
 * Deadwatch, the free game, is the way back: the player is broke, a job waits for money, or the channel is far under
 * its peak. A sponsor who wants it off the stream does not write then (money-open-defects: Gridfall's "No Deadwatch on
 * stream" was on offer while the broke line told the player to put Deadwatch on stream).
 */
const deadwatchIsTheWayBack = (s: GameState): boolean =>
  isBroke(s) || stalledForMoney(s) || s.audience.fans < s.inbox.peakFans * INBOX.farDown

/** How often he has had this one; and one that came in the run before counts for half a time. */
const came = (s: GameState, d: MailDef): number => (s.inbox.sent[d.id] ?? 0) + (s.inbox.known?.includes(d.id) ? 0.5 : 0)

/**
 * A mail from the pool: a kind by its share, then the one of that kind sent least this run. A mail that came today, or
 * still waits in the list, does not come again, and a kind with nothing else to send sits out; only when every kind
 * has run dry may one come twice. Whose turn it is comes first, and then whether the day still has the time it asks for: late in the day
 * one sponsor who asks for none wrote five times in a run.
 */
function deliverRandom(s: GameState, at: number): void {
  const listed = new Set(s.inbox.mail.filter((m) => m.day === s.clock.day || pending(m)).map((m) => m.def))
  const all = MAILS.filter((d) => d.trigger === undefined && eligible(s, d) && INBOX.weights[d.kind] !== undefined)
  const unlisted = all.filter((d) => !listed.has(d.id) && !rests(s, d))
  const sent = (d: MailDef): number => came(s, d)
  const some = unlisted.length > 0 ? unlisted : all
  const pool = some.filter((d) => sent(d) === Math.min(...some.filter((x) => x.kind === d.kind).map(sent)) && s.clock.sec + asksFor(d) <= CLOCK.liveSec)
  const kinds = [...new Set(pool.map((d) => d.kind))]
  if (kinds.length === 0) return
  const kind = pickWeighted(dice(s), kinds, kinds.map((k) => INBOX.weights[k]!))
  const fresh = pool.filter((d) => d.kind === kind)
  deliver(s, fresh[randInt(dice(s), 0, fresh.length - 1)]!.id, at)
}

/**
 * Triggered mail. One-off triggers fire once a run; a milestone bonus once per tier. After a call, only mail for that
 * guest (`after`) or for any guest comes.
 */
function deliverTriggered(s: GameState, trigger: MailTrigger, at: number, guest?: GuestId): void {
  const box = s.inbox
  const oneOff = trigger !== 'tierUp' && trigger !== 'guestsLeft'
  if (oneOff && box.once.includes(trigger)) return
  const forGuest = (d: MailDef): boolean => !d.after || (guest !== undefined && d.after.includes(guest))
  // The first of those sent least: a new build's cheque had the same words five times in a run.
  const [def] = MAILS.filter((d) => d.trigger === trigger && eligible(s, d) && forGuest(d)).sort((a, b) => came(s, a) - came(s, b))
  if (!def) return
  if (oneOff) box.once.push(trigger)
  deliver(s, def.id, at)
}

/** The Counter keeps a record of his silences. He wrote the same sentence every morning until 2026-12-29: twenty quiet seconds happen to everybody. */
function deliverCounted(s: GameState): void {
  const box = s.inbox, next = MAILS.find((d) => d.trigger === 'longSilence' && !box.sent[d.id])
  if (!next || box.lastSilentSec < Math.max(INBOX.counts.from, box.counted ? box.counted + INBOX.counts.more : 0)) return
  deliver(s, next.id, -1)
  box.counted = box.lastSilentSec
}

/**
 * He burned it all yesterday on a stream people like, and Streamr wants him live: the next of its letters brings what is
 * missing to a day's money (INBOX.advance).
 */
function deliverAdvance(s: GameState): void {
  const missing = INBOX.advance - s.money.balance
  const lately = s.clock.day - s.inbox.advancedOn < INBOX.advanceDays
  if (s.clock.day < 3 || lately || missing < 500 || s.inbox.deadRun > 0 || s.audience.fans < criticalFans()) return
  s.inbox.advancedOn = s.clock.day
  const all = MAILS.filter((d) => d.trigger === 'advance')
  const next = all.reduce((a, d) => (came(s, d) < came(s, a) ? d : a))
  deliver(s, next.id, -1, Math.round(missing / 10) * 10)
}

/**
 * The morning after "Yes, and don't ask again" (sim/systems/agents/own.ts) Claude writes what he allowed himself, and what each
 * came to: what one could see of it first.
 */
function deliverAllowed(s: GameState): void {
  const did = s.agents.own.filter((o) => o.day === s.clock.day - 1).map((o) => ALLOWED_BY_ID[o.id]).filter((x) => x !== undefined)
  if (did.length === 0) return
  const seen = [...did.filter((x) => x.does), ...did.filter((x) => !x.does)].slice(0, ALLOWED_LETTER.most)
  const all = MAILS.filter((d) => d.trigger === 'allowed')
  const next = all.reduce((a, d) => (came(s, d) < came(s, a) ? d : a))
  // In the order in which he did it.
  const m = deliver(s, next.id, -1)
  if (m) m.did = { ids: did.filter((x) => seen.includes(x)).map((x) => x.id), more: did.length - seen.length }
}

/** The letter `def` that waits for an answer, and that the player has not in his hand. */
export const letterFrom = (s: GameState, def: string): Mail | null =>
  s.inbox.mail.find((m) => m.def === def && pending(m) && m.typed === 0 && m.id !== s.inbox.open) ?? null

/** The guest's letter that waits for an answer. */
const guestsLetter = (s: GameState): Mail | undefined => s.inbox.mail.find((m) => m.kind === 'invite' && pending(m))

/** He lets it lie: so many seconds of its own clock, which stands still while a game has both his hands, or so many of the stream's. */
export function letterLies(s: GameState, sec: number, late: number): boolean {
  const m = guestsLetter(s)
  if (!m || (m.id === s.inbox.open && s.desk.focus === 'inbox')) return false
  return MAIL_BY_ID[m.def]!.dueSec! - (m.due.sec - s.clock.sec) >= sec || s.clock.sec - m.at >= late
}

/** Today has something else now. Nothing is lost: the same guest writes again as the next stream starts (guests onGoLive). */
export function writesTomorrow(s: GameState): void {
  const m = guestsLetter(s)
  if (!m) return
  m.state = 'lapsed'
  s.guests.invite = 'due'
}

/** Somebody has answered it for him. */
export function putAway(s: GameState, def: string): void {
  const m = letterFrom(s, def)
  if (!m) return
  m.state = 'done'
  s.inbox.today.answered++
}

/**
 * The washed streamer's mail, an easter egg for a player who wrecks the channel on purpose. (user, 2026-12-19) "this
 * is more of an easter egg for someone who intentionally fucks the game up". It comes in the morning once the channel
 * grew to INBOX.washed.grownFans or more at some stream's close, has fallen to INBOX.washed.downShare of that peak or
 * under, and the last INBOX.washed.deadRun streams all died. Each mail of the family comes once a run, in order, and
 * the next needs that many dead streams in a row again. A player who is small, new or struggling in the ordinary way
 * never meets the three at once: a channel that never grew past its start, or a stream that lived, keeps it away.
 */
function deliverWashed(s: GameState): void {
  const box = s.inbox
  const W = INBOX.washed
  if (box.peakFans < W.grownFans || s.audience.fans > box.peakFans * W.downShare || box.deadRun < W.deadRun) return
  const next = MAILS.find((d) => d.trigger === 'washed' && box.sent[d.id] === undefined)
  if (!next) return
  box.deadRun = 0
  deliver(s, next.id, -1)
}

/**
 * What a mail whose written sum is `amount` pays a stream of `viewers` viewers: the sum times (viewers /
 * INBOX.payViewers) to the INBOX.payPower, to three figures (to the dollar under $1,000), and never under INBOX.payMin.
 * (user, 2026-12-19) "also offers do scale based on stream size. nonlinearly, but they do scale." The curve is smooth
 * and rises with the viewers, and a big stream is paid more for each viewer than a small one. From $100 up, rounding
 * moves a sum by half a percent at most, so a few more viewers never pay less and never jump.
 */
export function payAt(amount: number, viewers: number): number {
  const raw = amount * (Math.max(0, viewers) / INBOX.payViewers) ** INBOX.payPower
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(raw, 1))) - 2)
  return Math.max(INBOX.payMin, Math.round(raw / step) * step)
}

/** Whether a mail's sums scale with the channel (INBOX.payKinds). */
export const scales = (d: MailDef): boolean => d.amount !== undefined && INBOX.payKinds.includes(d.kind)

/** What a sum a mail's choice names pays, for this mail: its amount as the channel was when the mail came. */
const paid = (m: Mail, sum: number): number => {
  const d = MAIL_BY_ID[m.def]!
  return scales(d) && sum === d.amount ? m.vars.pay : sum
}

function varsNow(s: GameState, d: MailDef): MailVars {
  return {
    day: s.clock.day,
    tier: s.audience.inputs.tier,
    viewers: Math.round(s.audience.viewers),
    spentYesterday: spentYesterday(s),
    silentYesterday: Math.round(s.inbox.lastSilentSec), // the last stream's, kept at its end: never today's
    silentBefore: Math.round(s.inbox.counted ?? 0),
    inboxSec: Math.round(s.inbox.onAirSec),
    pay: d.amount === undefined ? 0 : scales(d) ? payAt(d.amount, channelViewers(s)) : d.amount,
  }
}

/** A mail arrives now (`at` is the clock sec, or -1 overnight); `pay`, the sum it brings where no text of its names one. */
export function deliver(s: GameState, def: string, at: number, pay?: number): Mail | null {
  const d = MAIL_BY_ID[def]
  if (!d) return null
  const box = s.inbox
  const m: Mail = {
    id: s.nextId++,
    def,
    kind: d.kind,
    day: s.clock.day,
    at,
    state: 'unread',
    due: dueOf(s, at, d.dueSec),
    vars: { ...varsNow(s, d), ...(pay !== undefined && { pay }) },
    chose: null,
    typed: 0,
  }
  box.mail.push(m)
  box.sent[def] = (box.sent[def] ?? 0) + 1
  box.today.arrived++
  trim(s)
  const amount = d.amount !== undefined || pay !== undefined ? { amount: m.vars.pay } : {}
  emit(s, { type: 'inbox/arrived', id: m.id, def, kind: d.kind, ...amount })
  return m
}

/** Keep the list short: finished mail goes first, oldest first, then read noise. */
function trim(s: GameState): void {
  const box = s.inbox
  const NOISE: MailKind[] = ['notice', 'bill', 'fan', 'hate', 'spam', 'teaser']
  const goes = (m: Mail): boolean => !pending(m) || (m.state === 'read' && NOISE.includes(m.kind))
  while (box.mail.length > INBOX.maxMail) {
    const i = box.mail.findIndex((m) => goes(m) && m.id !== box.open)
    box.mail.splice(i >= 0 ? i : 0, 1)
  }
  if (box.open !== null && !box.mail.some((m) => m.id === box.open)) box.open = null
}

// ---------- choosing ----------

/** The reply a mail's respond choice needs typed, if it has one. */
export const replyOf = (d: MailDef): string | undefined => d.choices.find((c) => c.verb === 'respond')?.reply

function choose(s: GameState, id: number, index: number): void {
  const m = s.inbox.mail.find((x) => x.id === id)
  const def = m && MAIL_BY_ID[m.def]
  const c = def?.choices[index]
  if (!m || !def || !c) return
  const refuse = (why: 'unread' | 'untyped' | 'taken' | 'notLive'): void => emit(s, { type: 'inbox/refused', id, why })
  if (m.state === 'done' || m.state === 'lapsed') return refuse('taken')
  if (m.state === 'unread') return refuse('unread')
  if (c.verb === 'respond' && m.typed < (c.reply ?? '').length) return refuse('untyped')
  if (c.effects.some((e) => e.do === 'guests') && s.clock.phase !== 'live') return refuse('notLive')
  m.state = 'done'
  m.chose = index
  s.inbox.today.answered++
  for (const e of c.effects) apply(s, m, e)
  if (c.chat) answered(s, c.chat)
  emit(s, { type: 'inbox/chose', id, def: m.def, choice: index })
}

/**
 * Whoever was answered turns up in chat over it, once the player is at something else (INBOX.turnsUpSec), and has more
 * to say a moment later. Near midnight they hurry, because chat ends with the stream.
 */
function answered(s: GameState, lines: readonly InChat[]): void {
  if (s.clock.phase !== 'live') return
  const [soon, late] = INBOX.turnsUpSec
  const [next, nextLate] = INBOX.turnsUpNextSec
  const hurry = Math.min(1, (CLOCK.liveSec - s.clock.sec) / (late + nextLate * lines.length))
  let at = s.clock.sec + randRange(dice(s), soon, late) * hurry
  for (const [from, text] of lines) {
    s.inbox.answered.push({ at, from, text })
    at += randRange(dice(s), next, nextLate) * hurry
  }
}

/**
 * Those due say it, and chat keeps it in sight (ui/windows/chat/donations.ts). A light has chat to itself: they wait
 * until it is out.
 */
function turnUp(s: GameState, dt: number): void {
  const box = s.inbox
  if (s.lights.on) for (const w of box.answered) w.at += dt
  for (const w of box.answered) if (w.at <= s.clock.sec) say(s, w.text, w.from, 'letter')
  box.answered = box.answered.filter((w) => w.at > s.clock.sec)
}

/**
 * A mail whose clock ran out lapses with its turn-down effects: the archive choice's (the invite's meter), or none
 * when it had nothing to turn down (a payout's money is simply gone).
 */
function lapse(s: GameState, m: Mail): void {
  m.state = 'lapsed'
  s.inbox.today.lapsed++
  const archived = MAIL_BY_ID[m.def]!.choices.find((c) => c.verb === 'archive')
  for (const e of archived?.effects ?? []) apply(s, m, e)
  emit(s, { type: 'inbox/lapsed', id: m.id, def: m.def })
}

function apply(s: GameState, m: Mail, e: MailEffect): void {
  const box = s.inbox
  const now = s.clock.sec
  const base = { mail: m.id, def: m.def }
  switch (e.do) {
    case 'money':
      if (e.amount > 0) {
        const pay = paid(m, e.amount)
        earn(s, pay, m.kind === 'sponsor' ? 'sponsors' : 'payouts')
        box.today.paid += pay
      } else {
        const lost = Math.min(s.money.balance, -e.amount)
        if (lost > 0) charge(s, lost, 'scams')
        box.today.scammed += lost
        emit(s, { type: 'inbox/scammed', id: m.id, def: m.def, amount: lost })
      }
      return
    case 'pay':
      earn(s, m.vars.pay, 'payouts')
      box.today.paid += m.vars.pay
      return
    case 'credit':
      giftCredit(s, paid(m, e.amount))
      box.today.credit += paid(m, e.amount)
      return
    case 'interest':
      bump(s, e.amount)
      return
    case 'adRead':
      box.deals.push({
        ...base, kind: 'adRead', pays: paid(m, e.pays), due: now + e.withinSec, reading: false, progress: 0,
        interestOnRead: e.interestOnRead ?? 0, mustLookHappy: e.mustLookHappy ?? false,
      })
      return
    case 'onAir':
      box.deals.push({
        ...base, kind: 'onAir', pays: paid(m, e.pays), source: e.source, share: e.share, seconds: e.seconds,
        betLevel: e.betLevel ?? 0, startBy: now + e.withinSec, run: 0,
      })
      return
    case 'offAir':
      box.deals.push({ ...base, kind: 'offAir', pays: paid(m, e.pays), source: e.source, broken: false })
      return
    case 'guests':
      startVisit(s, { ...e, guest: MAIL_BY_ID[m.def]!.guest! })
      return
    case 'meter':
      setMeter(s, e.set)
      return
    case 'moment':
      openMoment(s, { kind: e.kind, valence: -1, size: e.size, source: 'terminal', minShare: AUDIENCE.agentMinShare })
      return
    case 'trust':
      trustAgain(s)
      return
    case 'viewers':
      viewerBurst(s, e.share, INBOX.viewersSec)
      return
  }
}

// ---------- deals ----------

/**
 * The talk an ad read needs: its slogan said once in the Say box (its letters at SENSES.airCharsPerSec), and never
 * more than INBOX.adReadSec, which is what a read by voice needed before. Talk reaches the read by the tick, from the
 * tick after the Say line is sent, so a line's air comes in up to a tick short, and the read asks a tick less.
 * Regression (play-first10): every read needed 5 s, and a slogan of 32 to 37 letters airs in 4.0 to 4.6 s, so a
 * typist who typed MealPrompt's line in full saw the read stop at 92% and the deal pulled. And whoever leaves the dots and
 * capitals out has said it too: the bar stood a hair short of full (a newcomer, 2026-12-29).
 */
export function readSec(d: MailDef): number {
  const air = d.slogan ? d.slogan.replace(/[^\p{L}\p{N} ]/gu, '').length / SENSES.airCharsPerSec : INBOX.adReadSec
  return Math.min(INBOX.adReadSec, air) - TICK_SEC
}

function keepDeal(s: GameState, d: Deal, dt: number): void {
  const now = s.clock.sec
  const share = s.audience.share
  switch (d.kind) {
    case 'adRead':
      // The read moves only while you talk, and one that must smile only while you smile too: it begins with the smile, and
      // nothing is lost before. A smile that goes out after that, while you talk, loses the pay there and then. On keys he
      // keeps the grin up himself till the line is said. Regression (2026-12-28): T, pressed to talk with an ordinary face,
      // began the read and lost it in the same moment.
      if (d.reading && s.senses.talkCredit > 0 && (!d.mustLookHappy || smiling(s) || d.progress > 0)) {
        if (d.mustLookHappy && !smiling(s)) return settle(s, d, false)
        if (d.mustLookHappy && !s.senses.config.camera) holdFace(s, 'happy', 1)
        d.progress = Math.min(1, d.progress + s.senses.talkCredit / readSec(MAIL_BY_ID[d.def]!))
        if (d.progress >= 1 - 1e-9) return settle(s, d, true)
      }
      if (now > d.due) missDeal(s, d)
      return
    case 'onAir': {
      const bet = d.source !== 'gacha' || s.audience.inputs.gacha.bet >= d.betLevel
      if (share[d.source] >= d.share && bet) {
        d.run += dt
        if (d.run >= d.seconds - 1e-9) settle(s, d, true)
      } else if (d.run === 0 && now > d.startBy) missDeal(s, d)
      return
    }
    case 'offAir':
      if (share[d.source] > 0) {
        d.broken = true
        missDeal(s, d)
      }
      return
  }
}

/** A deal is over: it pays, or not when a read that must smile was talked without one. */
function settle(s: GameState, d: Deal, paid: boolean): void {
  const box = s.inbox
  box.deals = box.deals.filter((x) => x !== d)
  if (paid) {
    earn(s, d.pays, 'sponsors')
    box.today.paid += d.pays
    box.today.dealsDone++
  } else box.today.dealsMissed++
  emit(s, { type: 'inbox/dealDone', def: d.def, pays: d.pays, paid })
}

/** A deal not kept: no pay, and that sponsor writes nothing for two days. */
function missDeal(s: GameState, d: Deal): void {
  const box = s.inbox
  box.deals = box.deals.filter((x) => x !== d)
  box.today.dealsMissed++
  box.pulled[d.def] = s.clock.day + 1 + INBOX.pulledDays
  emit(s, { type: 'inbox/dealMissed', def: d.def })
}

/** Putting `source` on the stream now loses a deal: one that keeps it off, or one that needs nearly all that is left of the day for the seconds of another. */
export const breaksDeal = (s: GameState, source: Source): boolean =>
  s.inbox.deals.some((d) => (d.kind === 'offAir' && d.source === source) || (d.kind === 'onAir' && d.run > 0 && d.source !== source && CLOCK.liveSec - s.clock.sec < d.seconds - d.run + INBOX.dealSlackSec))

/** Token spend this second, kept for the last minute: $70 within one minute sends the spend alert. */
function burn(s: GameState, amount: number): void {
  const box = s.inbox
  const sec = Math.floor(s.clock.sec)
  while (box.burnAt < sec) {
    box.burn.push(0)
    box.burnAt++
  }
  if (box.burn.length > 60) box.burn.splice(0, box.burn.length - 60)
  box.burn[box.burn.length - 1]! += amount
  if (box.burn.reduce((x, y) => x + y, 0) >= INBOX.burnAlert) deliverTriggered(s, 'burn70', s.clock.sec)
}

// ---------- for the screens ----------

/** Mail still wanting a choice: unread or read and not answered. */
export const waiting = (s: GameState): Mail[] => s.inbox.mail.filter(pending)

/** The most that one waiting letter would bring him: a claim, or an ad for a sentence. 0 without one. Of a scam nobody says anything. */
export const moneyWaiting = (s: GameState): number =>
  Math.max(0, ...waiting(s).flatMap((m) => {
    const d = MAIL_BY_ID[m.def]!
    if (d.kind === 'scam') return []
    return d.choices.flatMap((c) => c.effects.map((e) => (e.do === 'money' ? paid(m, e.amount) : e.do === 'pay' ? m.vars.pay : e.do === 'adRead' || e.do === 'onAir' ? paid(m, e.pays) : 0)))
  }))

/**
 * How long a waiting mail has: 'tomorrow' when it is due on a later stream day, else the live seconds left today (the
 * whole stream before it).
 */
export function timeLeft(s: GameState, m: Mail): number | 'tomorrow' {
  if (m.due.day > s.clock.day) return 'tomorrow'
  return Math.max(0, m.due.sec - (s.clock.phase === 'live' ? s.clock.sec : 0))
}

export const unreadCount = (s: GameState): number => s.inbox.mail.filter((m) => m.state === 'unread').length
