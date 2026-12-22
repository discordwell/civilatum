// The guests: the meter, the next guest's email when it is full, and the event with its lines to answer.
import { describe, expect, it } from 'vitest'
import { GUEST_PARTS, MAIL_BY_ID, ROSTER } from '../../../content/mail'
import { TIERS } from '../../../builds'
import { act, both, goLive, newGame, playSec, playUntil, replying, spinning, talking } from '../../testkit'
import type { GameEvent, GameState } from '../../types'
import { sourceValue } from '../audience'
import { buildTo } from '../build'
import { workerCap } from '../upgrades'
import { CLOCK } from '../clock'
import { GUESTS_TUNING as T, behindPace, farewell, meterRate, offStream, onCall, openLine, startVisit } from './index'
import type { Job } from '../agents/types'
import { AGENTS, burnRate, speedOf } from '../agents'

/** Live with a microphone, the game built to `tier` on earlier days, code filling the frame. */
function codeStream(tier = 3, seed = 2): GameState {
  const s = newGame(seed)
  act(s, { type: 'stream/senses', mic: 'level', camera: false })
  buildTo(s, TIERS[tier]!.points)
  goLive(s)
  act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  return s
}

/** Open the guest's email and accept it. */
function accept(s: GameState): void {
  const m = s.inbox.mail.find((x) => x.kind === 'invite' && x.state === 'unread')!
  const d = MAIL_BY_ID[m.def]!
  const choice = d.choices.findIndex((c) => c.verb === 'accept')
  act(s, { type: 'inbox/open', id: m.id }, { type: 'inbox/choose', id: m.id, choice })
}

/** Fill the meter and play until the next guest's email is in. */
function invited(s: GameState): void {
  s.guests.meter = 99.99
  playUntil(s, (x) => x.inbox.mail.some((m) => m.kind === 'invite' && m.state === 'unread'), talking, 30)
}

/** Talking and grinning, as a streamer who is enjoying it does. */
const lively = (s: GameState): void => {
  talking(s)
  if (s.senses.hold.until - s.clock.sec < 0.5) act(s, { type: 'stream/emote', expr: 'happy' })
}

/** A script that answers every guest line right, a second after it opens. */
const answering = (s: GameState): void => {
  lively(s)
  const line = openLine(s)
  if (line && s.clock.sec - line.at >= 1) {
    const wrong = line.def.ask!.wrong
    act(s, { type: 'guests/answer', id: line.id, option: wrong === 0 ? 1 : 0 })
  }
}

/** Live on `day` with the build at `points` and Gacha Gamblor filling the frame. */
function gachaStream(day: number, points: number): GameState {
  const s = newGame(3)
  act(s, { type: 'stream/senses', mic: 'level', camera: false })
  s.clock.day = day
  buildTo(s, points)
  goLive(s)
  act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/air', pane: 'gacha', zone: 'fill' })
  return s
}

/** The pace the meter measures against (the whole build by day T.paceDays): points a day. */
const PACE = TIERS[6]!.points / T.paceDays

// (user, 2026-12-15) "It's sort of an incentive to take some time and just take advantage of it: go and make your
// own game." The meter fills with time live, faster the further the build is behind its pace and the longer code has
// been off the stream.
describe('the guest meter', () => {
  it('fills with live time alone, even on pace with code on stream', () => {
    const s = codeStream()
    playSec(s, 40, lively)
    expect(behindPace(s)).toBe(0)
    expect(offStream(s)).toBe(0)
    expect(s.guests.meter).toBeCloseTo(40 * T.fillPerSec, 1)
  })

  it('fills faster the longer code has been off the stream', () => {
    const on = codeStream()
    const off = codeStream()
    act(off, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/air', pane: 'gacha', zone: 'fill' })
    playSec(on, T.offFullSec + 60, lively)
    playSec(off, T.offFullSec + 60, lively)
    expect(offStream(off)).toBe(1)
    expect(off.guests.meter - on.guests.meter).toBeGreaterThan(30 * T.offPerSec)
    act(off, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
    playSec(off, 1, lively)
    expect(offStream(off)).toBe(0) // code back on stream: the count starts again
  })

  it('fills faster the further the build is behind the pace that publishes by day 20', () => {
    const onPace = gachaStream(6, 5 * PACE)
    const behind = gachaStream(6, 4 * PACE)
    const farBehind = gachaStream(6, 0)
    for (const s of [onPace, behind, farBehind]) playSec(s, 60, both(lively, spinning))
    expect(behindPace(onPace)).toBeLessThan(0.1)
    expect(behindPace(behind)).toBeCloseTo(1 - 4 / (5 + behind.clock.sec / CLOCK.liveSec), 2) // the share missing
    expect(behindPace(farBehind)).toBe(1)
    // 60 s at T.behindPerSec times the share of the pace missing, less a margin for the meter's other terms
    const gap = (a: GameState, b: GameState): number => 60 * T.behindPerSec * (behindPace(a) - behindPace(b)) * 0.8
    expect(behind.guests.meter - onPace.guests.meter).toBeGreaterThan(gap(behind, onPace))
    expect(farBehind.guests.meter - behind.guests.meter).toBeGreaterThan(gap(farBehind, behind))
    expect(farBehind.guests.meter - onPace.guests.meter).toBeGreaterThan(3)
  })

  // Regression (verify-events-w3c-r1): counted in days behind, a build 5% short of the pace was 0.5 days behind by
  // day 10 and 0.9 by day 18, so it filled the meter two to three times as fast as on pace, and one 40% short got the
  // rate of a player who never codes.
  it('reads a build a little short of the pace as a little behind, however late in the run', () => {
    const early = gachaStream(4, 0.9 * 3 * PACE)
    const late = gachaStream(18, 0.9 * 17 * PACE)
    expect(behindPace(early)).toBeCloseTo(0.1, 2)
    expect(behindPace(late)).toBeCloseTo(0.1, 2)
  })

  it('does not count the first minutes of a run, before anything could be built, as a run thrown away', () => {
    const s = gachaStream(1, 0)
    playSec(s, 60, both(lively, spinning))
    expect(behindPace(s)).toBeLessThan(0.1)
  })

  // A player whose agents wait for money is not coding either: the meter fills faster while they wait.
  it('fills faster while a job waits for money', () => {
    const s = codeStream()
    const before = meterRate(s)
    const t = s.agents.terminals[0]!
    t.job = { wait: 'money' } as Job
    expect(meterRate(s)).toBeCloseTo(before + T.stalledPerSec, 5)
    t.job = null
  })

  it('stands still while a guest is on call and while their email waits', () => {
    const s = codeStream()
    invited(s)
    playSec(s, 20, lively)
    expect(s.guests.meter).toBe(100)
    accept(s)
    playSec(s, 20, lively)
    expect(s.guests.meter).toBe(0)
  })
})

describe("the guest's email", () => {
  // (user, 2026-12-15) "So the email no longer waits for tier 3 or for code on stream."
  it('comes when the meter is full, from the guest whose turn it is, with no tier and no code on stream', () => {
    const s = gachaStream(1, 0)
    s.guests.meter = 99.99
    playSec(s, 1, both(lively, spinning))
    const m = s.inbox.mail.find((x) => x.kind === 'invite')!
    expect(MAIL_BY_ID[m.def]!.from.name).toBe(ROSTER[0].id)
    expect(MAIL_BY_ID[m.def]!.guest).toBe(ROSTER[0].id)
    expect(s.audience.inputs.tier).toBe(0)
  })

  // Regression (play-w3f): the email went out 5 s into the next stream, and until then the meter's tag said "writes
  // next stream: too late today for a visit" in the stream the guest was about to write in.
  it('due from yesterday, goes out the moment the stream starts', () => {
    const s = codeStream()
    playSec(s, CLOCK.liveSec - T.inviteFits + 5, talking)
    s.guests.meter = 100
    playUntil(s, () => false, talking)
    expect(s.guests.invite).toBe('due')
    act(s, { type: 'clock/nextDay' }, { type: 'clock/goLive' })
    expect(s.clock.sec).toBe(0)
    expect(s.guests.invite).toBe('sent')
    expect(s.inbox.mail.some((m) => m.kind === 'invite' && m.day === s.clock.day && m.at === 0)).toBe(true)
  })

  it('waits for the next stream when the visit would not fit before midnight', () => {
    const s = codeStream()
    playSec(s, 200, talking)
    s.guests.meter = 100
    playUntil(s, () => false, talking)
    expect(s.inbox.mail.some((m) => m.kind === 'invite')).toBe(false)
    act(s, { type: 'clock/nextDay' }, { type: 'clock/goLive' })
    playSec(s, 6, talking)
    expect(s.inbox.mail.some((m) => m.kind === 'invite')).toBe(true)
  })

  it('turned down, drops the meter to half, and the next guest writes when it refills', () => {
    const s = codeStream()
    invited(s)
    const m = s.inbox.mail.find((x) => x.kind === 'invite')!
    act(s, { type: 'inbox/open', id: m.id }, { type: 'inbox/choose', id: m.id, choice: 1 })
    expect(s.guests.meter).toBe(50)
    s.guests.meter = 99.99
    playSec(s, 2, talking)
    const invites = s.inbox.mail.filter((x) => x.kind === 'invite').map((x) => x.def)
    expect(invites).toEqual([`invite-${ROSTER[0].id}`, `invite-${ROSTER[1].id}`])
  })

  it('let lapse, does the same as turning it down', () => {
    const s = codeStream()
    invited(s)
    playSec(s, 61, talking)
    expect(s.guests.meter).toBeLessThanOrEqual(51)
    expect(s.guests.next).toBe(ROSTER[1].id)
    expect(onCall(s)).toBe(false)
  })
})

describe('the visit', () => {
  it('starts the moment the email is accepted, with tokens, interest, more agents and code worth watching', () => {
    const s = codeStream()
    s.audience.novelty.code = 0.2 // mid-run: code alone is dull
    invited(s)
    expect(sourceValue(s, 'terminal')).toBeLessThan(0.5)
    const interest = s.audience.interest
    const cap = workerCap(s)
    accept(s)
    expect(onCall(s)).toBe(true)
    expect(s.money.credit).toBeGreaterThan(0)
    expect(s.audience.interest).toBeGreaterThanOrEqual(Math.min(100, interest + 15) - 1e-9)
    expect(workerCap(s)).toBe(cap + 8)
    expect(sourceValue(s, 'terminal')).toBeGreaterThanOrEqual(1.7)
  })

  // Regression (play-w3f, verify-tidysim-w3f-r1): the event's gifts were its credit and 8 more agents, which build
  // nothing for a player held back by its hands or by Regular mode. While a guest is on call every agent runs at fast
  // mode's speed, and fast mode costs no more than Regular.
  it('runs every agent at fast speed for the Regular price while the guest is on call', () => {
    const s = codeStream()
    act(s, { type: 'agents/fast', on: false })
    const job = (x: GameState) => x.agents.terminals[0]!.job
    act(s, { type: 'agents/mash', term: 1, keys: 60 }, { type: 'agents/send', term: 1 })
    playSec(s, 0.5, lively)
    expect(job(s)).not.toBeNull()
    const off = { speed: speedOf(s), burn: burnRate(s, job(s)!) }
    invited(s)
    accept(s)
    expect(speedOf(s)).toBe(AGENTS.fastSpeed * off.speed)
    expect(burnRate(s, job(s)!)).toBeCloseTo(off.burn, 5)
    act(s, { type: 'agents/fast', on: true })
    expect(burnRate(s, job(s)!)).toBeCloseTo(off.burn, 5) // fast mode costs no more than Regular on call
  })

  it('lasts 180 s when every line is answered, and adds a tenth to the fans at midnight', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const start = s.clock.sec
    const events: GameEvent[] = playUntil(s, (x) => !onCall(x), answering)
    expect(s.clock.sec - start).toBeCloseTo(180, 0)
    const lines = events.filter((e) => e.type === 'guests/line')
    expect(lines.length).toBe(1 + Math.floor((180 - T.lineWindow - T.firstLineSec) / T.lineEvery))
    expect(new Set(lines.map((e) => e.guest))).toEqual(new Set([ROSTER[0].id]))
    expect(events.filter((e) => e.type === 'guests/answered' && e.right)).toHaveLength(lines.length)
    playUntil(s, () => false, lively)
    const bonus = s.audience.today.bonusFans
    expect(bonus / (s.audience.fans - bonus)).toBeCloseTo(0.1, 6)
  })

  it('a line left on read costs 3 interest and cuts the call 7.5 s; a misread costs 1 and no time', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    playUntil(s, (x) => openLine(x) !== null, talking)
    const ends = s.guests.visit!.endsAt
    // Its last tenth of a second: interest still climbs with the call, so it is read just before the line runs out.
    playUntil(s, (x) => openLine(x)!.until - x.clock.sec < 0.15, talking)
    const interest = s.audience.interest
    const missed = playUntil(s, (x) => openLine(x) === null, talking)
    expect(missed.some((e) => e.type === 'guests/missed')).toBe(true)
    expect(s.guests.visit!.endsAt).toBeCloseTo(ends - 7.5, 5)
    expect(s.audience.interest).toBeLessThan(interest - 2)

    playUntil(s, (x) => openLine(x) !== null, talking)
    const line = openLine(s)!
    const before = s.audience.interest
    act(s, { type: 'guests/answer', id: line.id, option: line.def.ask!.wrong })
    expect(s.audience.interest).toBeCloseTo(before - 1, 5)
    expect(s.guests.visit!.endsAt).toBeCloseTo(ends - 7.5, 5)
  })

  // Regression (integrate): the guests and chat were built apart, and the guests' lines never reached chat, so chat
  // neither showed them nor cooled when they were left on read.
  it('come into chat in their colours, and a line left on read counts against the share of asks answered', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const readingChat = both(talking, replying) // every one of chat's own asks answered
    playUntil(s, (x) => openLine(x) !== null, readingChat)
    const line = openLine(s)!
    const inChat = (x: GameState) => x.chat.log.some((l) => l.kind === 'msg' && l.paint === 'guest' && l.text === line.def.text)
    expect(inChat(s)).toBe(true)
    const missed = playUntil(s, (x) => openLine(x) === null, readingChat)
    expect(missed.some((e) => e.type === 'guests/missed')).toBe(true)
    playSec(s, 0.1, readingChat)
    expect(s.audience.inputs.asksAnswered).toBeLessThan(1)
  })

  it('takes an answer by saying the guest\'s name, or by a Say line sent to them', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    playUntil(s, (x) => openLine(x) !== null, talking)
    const before = s.audience.interest
    act(s, { type: 'stream/heard', words: ['yo', 'potato'], final: false })
    expect(openLine(s)).toBeNull()
    expect(s.audience.interest).toBeCloseTo(before + 2, 5)

    playUntil(s, (x) => openLine(x) !== null, talking)
    const line = openLine(s)!
    act(s, { type: 'stream/say', keys: 12 }, { type: 'stream/sayEnter', to: `guest:${line.id}` })
    expect(openLine(s)).toBeNull()
    expect(s.guests.today.answered).toBe(2)
  })

  // Regression (verify-mail-w2-r1): the curated goodbyes were never said; the call just ended.
  it('ends with the guest\'s goodbye: chat hears it, and the tile keeps it a moment', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const events = playUntil(s, (x) => !onCall(x), answering)
    const byes = events.filter((e) => e.type === 'guests/bye')
    const bye = GUEST_PARTS[ROSTER[0].id].bye[0]!
    expect(byes.map((e) => [e.guest, e.text])).toEqual([[bye.guest, bye.text]])
    expect(events.indexOf(byes.at(-1)!)).toBeLessThan(events.findIndex((e) => e.type === 'guests/leave'))
    expect(farewell(s)).toEqual(bye)
    playSec(s, T.byeSec - 0.5, lively)
    expect(farewell(s)).toEqual(bye)
    playSec(s, 0.6, lively)
    expect(farewell(s)).toBeNull()
  })

  it('ends at midnight with the stream: nothing runs overnight', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    act(s, { type: 'clock/endStream' })
    expect(onCall(s)).toBe(false)
    expect(s.audience.inputs.guests).toBe(false)
    expect(s.audience.lifts).toEqual({})
  })
})

// (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat" and "It doesn't have to be
// both at once": one guest an event, never two events at once, and the guests take turns.
describe('the roster', () => {
  /** Accept each email as it comes and answer every line, until `n` events have been and gone. */
  function events(n: number): GameEvent[] {
    const s = codeStream()
    const all: GameEvent[] = []
    for (let i = 0; i < n; i++) {
      invited(s)
      accept(s)
      all.push(...playUntil(s, (x) => !onCall(x), answering))
      if (s.clock.sec > 120) act(s, { type: 'clock/endStream' }, { type: 'clock/nextDay' }, { type: 'clock/goLive' })
    }
    return all
  }

  it('brings one guest an event, never two at once, each in turn before anyone comes twice', () => {
    const all = events(ROSTER.length + 2)
    const came = all.filter((e) => e.type === 'guests/arrive').map((e) => e.guest)
    expect(came).toEqual([...ROSTER.map((g) => g.id), ROSTER[0].id, ROSTER[1].id])
    let on: string | null = null
    for (const e of all) {
      if (e.type === 'guests/arrive') {
        expect(on).toBeNull()
        on = e.guest
      } else if (e.type === 'guests/leave') on = null
      else if (e.type === 'guests/line') expect(e.guest).toBe(on)
    }
  })

  it('starts no second event over one already on', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const guest = s.guests.visit!.guest
    const credit = s.money.credit
    startVisit(s, { guest: ROSTER[3].id, seconds: 180, credit: 15_000, interest: 15, workers: 8 })
    expect(s.guests.visit!.guest).toBe(guest)
    expect(s.guests.visits).toBe(1)
    expect(s.money.credit).toBe(credit)
  })
})

// (user, 2026-12-15) "if you can't find the guest lines, that's fine. They don't really matter other than as
// references to the actual event." Each guest still has enough to say for two full events without repeating a word.
describe('what the guests say', () => {
  it('lasts each guest two full events, every line answered at once, without a repeat', () => {
    for (const g of ROSTER) {
      const s = codeStream()
      const said: string[] = []
      for (let i = 0; i < 2; i++) {
        s.guests.next = g.id
        s.guests.meter = 99.99
        playUntil(s, (x) => x.inbox.mail.some((m) => m.kind === 'invite' && m.state === 'unread'), talking, 30)
        accept(s)
        const events = playUntil(s, (x) => !onCall(x), answering)
        said.push(...events.flatMap((e) => (e.type === 'guests/line' || e.type === 'guests/bye' ? [e.line] : [])))
        act(s, { type: 'clock/endStream' }, { type: 'clock/nextDay' }, { type: 'clock/goLive' })
      }
      const perEvent = 2 + Math.floor((180 - T.lineWindow - T.firstLineSec) / T.lineEvery) // lines and the goodbye
      expect(said.length, g.id).toBe(2 * perEvent)
      expect(new Set(said).size, `${g.id}: ${said.join(' ')}`).toBe(said.length)
    }
  })

  it('names the guest who came in chat as they arrive and leave', () => {
    const s = codeStream()
    invited(s)
    accept(s)
    const guest = s.guests.visit!.guest.toLowerCase()
    /** Chat's own lines naming the guest, posted while `sec` more seconds play. */
    const naming = (sec: number, script: (x: GameState) => void): number => {
      const seen = new Set<number>()
      playSec(s, sec, (x) => {
        script(x)
        for (const l of x.chat.log)
          if (l.kind === 'msg' && l.paint !== 'guest' && l.text.toLowerCase().includes(guest)) seen.add(l.id)
      })
      return seen.size
    }
    expect(naming(5, answering)).toBeGreaterThan(0)
    playUntil(s, (x) => !onCall(x), answering)
    expect(naming(5, lively)).toBeGreaterThan(0)
  })
})
