import { describe, expect, it } from 'vitest'
import { createGame } from '../../sim/core'
import type { Email, GameState, Meeting, Ping } from '../../sim/types'
import type { CheckTrail, WorkKey } from './model'
import {
  EMAIL_ACTIONS,
  ARCHIVE_ARM_MS,
  CHAT_IN_SLACKER,
  ENTER_CALLED_ON,
  REPLY_STARTED,
  SHOWN_ARM_MS,
  SLACKER_BACKSPACE,
  SLACKER_DIGITS,
  actionEnabled,
  archiveTargets,
  awayLabel,
  chatQueue,
  moveSelection,
  dueLabel,
  enterTarget,
  foldCount,
  frontPing,
  keepsReply,
  liveMeeting,
  HURRY_SEC,
  nextHurt,
  nextMark,
  pickSelection,
  replyView,
  routeWorkKey,
  settled,
  shiftCheck,
  showPing,
  showSelection,
  sortInbox,
  speedWord,
} from './model'

const key = (k: string, over: Partial<WorkKey> = {}): WorkKey => ({
  key: k,
  shift: false,
  repeat: false,
  typing: k.length === 1 && !/[0-9]/.test(k),
  digit: /^[1-9]$/.test(k) ? Number(k) : 0,
  armed: true,
  settled: true,
  ...over,
})

function email(id: string, over: Partial<Email> = {}): Email {
  return {
    id,
    contentId: id,
    fromName: 'Someone',
    fromAddress: 'someone@treasury.example',
    subject: `Subject ${id}`,
    body: 'Body.',
    kind: 'ask',
    replyText: 'Noted. Holding for the next sync, pending review.',
    replyTyped: 0,
    urgency: 2,
    timeLeft: 40,
    timeTotal: 50,
    state: 'open',
    handled: null,
    ...over,
  }
}
function ping(id: string, timeLeft: number): Ping {
  return {
    id,
    contentId: id,
    fromName: 'Boss',
    fromRole: 'Chief of Staff',
    text: 'you there?',
    replies: [
      { text: 'a', good: true },
      { text: 'b', good: false },
      { text: 'c', good: false },
    ],
    timeLeft,
    timeTotal: 25,
    state: 'open',
  }
}
function meeting(id: string, over: Partial<Meeting> = {}): Meeting {
  return { id, contentId: id, title: id, organizer: 'Org', startMin: 600, endMin: 660, state: 'scheduled', ringLeft: 0, callout: null, calloutsLeft: 1, pendingCallouts: [], nextCalloutIn: 0, ...over }
}

/** A real new game on the work laptop with an inbox, two pings and a calendar of our own. */
function work(): GameState {
  const s = createGame(7)
  s.clock.phase = 'day'
  s.player.view = 'work'
  s.work.emails = [
    email('e4', { timeLeft: 60, timeTotal: 75 }),
    email('e3', { timeLeft: 30 }),
    email('e2', { timeLeft: 20, kind: 'phish' }),
    email('e1', { timeLeft: 9, replyText: 'Go with "aware of reports".', replyTyped: 14 }),
  ]
  s.work.pings = [ping('p2', 20), ping('p1', 11)] // newest first
  s.work.meetings = [meeting('m1', { state: 'over' }), meeting('m2', { state: 'joined' }), meeting('m3', { startMin: 900, endMin: 930 })]
  return s
}
const sorted = (s: GameState) => sortInbox(s.work.emails, s.clock.elapsedSec, new Map())
const focus = (selectedId: string | null, frontPingId: string | null = null, checked: string[] = [], trail: CheckTrail | null = null) => ({ selectedId, frontPingId, checked: new Set(checked), trail })

describe('the inbox', () => {
  it('sorts by deadline and keeps a resolved email in place while its stamp shows', () => {
    const s = work()
    const memo = new Map<string, number>()
    expect(sortInbox(s.work.emails, 10, memo).map((e) => e.id)).toEqual(['e1', 'e2', 'e3', 'e4'])
    // e2 is handled: the sim sets its linger timer, which is shorter than e1's deadline.
    const e2 = s.work.emails.find((e) => e.id === 'e2')!
    e2.state = 'done'
    e2.timeLeft = 3
    expect(sortInbox(s.work.emails, 11, memo).map((e) => e.id)).toEqual(['e1', 'e2', 'e3', 'e4'])
  })

  it('keeps the selection while it is open, then falls to the most urgent open email', () => {
    const s = work()
    const list = sorted(s)
    expect(pickSelection(list, null)).toBe('e1')
    expect(pickSelection(list, 'e3')).toBe('e3')
    s.work.emails.find((e) => e.id === 'e3')!.state = 'wrong'
    expect(pickSelection(list, 'e3')).toBe('e1')
    expect(pickSelection([], 'e3')).toBeNull()
  })

  it('moves through open emails with the arrows, stopping at either end and skipping resolved ones', () => {
    const s = work()
    s.work.emails.find((e) => e.id === 'e2')!.state = 'done'
    const list = sorted(s)
    expect(moveSelection(list, 'e1', 1)).toBe('e3')
    expect(moveSelection(list, 'e4', 1)).toBe('e4')
    expect(moveSelection(list, 'e1', -1)).toBe('e1')
    expect(moveSelection(list, null, -1)).toBe('e4')
    expect(moveSelection([], null, 1)).toBeNull()
  })

  it('(user, 2026-11-30) sorts by when each is due by default, or newest first', () => {
    const s = work()
    expect(sortInbox(s.work.emails, 0, new Map(), 'due').map((e) => e.id)).toEqual(['e1', 'e2', 'e3', 'e4'])
    // Arrival is the deadline less the whole clock: e4 (60 of 75 left) came 15 s ago, e1 (9 of 50) 41 s ago.
    expect(sortInbox(s.work.emails, 0, new Map(), 'newest').map((e) => e.id)).toEqual(['e4', 'e3', 'e2', 'e1'])
  })

  it('(user, 2026-11-30) archives the checked emails in one go, else the one you have open', () => {
    const s = work()
    const list = sorted(s)
    expect(archiveTargets(list, new Set(['e3', 'e1', 'gone']), 'e4')).toEqual(['e1', 'e3'])
    expect(archiveTargets(list, new Set(), 'e4')).toEqual(['e4'])
    s.work.emails.find((e) => e.id === 'e4')!.state = 'done'
    expect(archiveTargets(list, new Set(), 'e4')).toEqual([])
  })

  it('offers the same two actions on every kind of email, so the buttons never give the answer away', () => {
    const s = work()
    const enabledSets = s.work.emails.map((e) => EMAIL_ACTIONS.filter((a) => actionEnabled({ ...e, replyTyped: 0 }, a)).join(','))
    expect(new Set(enabledSets).size).toBe(1)
    expect(EMAIL_ACTIONS).toEqual(['respond', 'archive'])
    expect(enabledSets[0]).toBe('archive')
  })

  it("fills the reply field from the sim's own reply on every kind of email, so mashing never tells the kinds apart", () => {
    const s = work()
    const real = s.work.emails.find((e) => e.id === 'e1')!
    const phish = s.work.emails.find((e) => e.id === 'e2')!
    expect(replyView({ ...real, replyTyped: 0 }).started).toBe(false)
    expect(replyView(phish).started).toBe(false)
    const a = replyView({ ...real, replyTyped: 6 })
    const b = replyView({ ...phish, replyTyped: 6 })
    expect(a.typed).toBe(real.replyText.slice(0, 6))
    expect(b.typed).toBe(phish.replyText.slice(0, 6))
    expect(b.started && !b.complete).toBe(true)
    // A finished reply unlocks Respond on any email, which the sim then grades like any other action.
    expect(actionEnabled({ ...phish, replyTyped: phish.replyText.length }, 'respond')).toBe(true)
    expect(actionEnabled({ ...phish, replyTyped: phish.replyText.length - 1 }, 'respond')).toBe(false)
  })

  it('enables Respond only once the reply is fully typed, and nothing on a resolved email', () => {
    const e = { ...work().work.emails.find((x) => x.id === 'e1')! }
    expect(actionEnabled(e, 'respond')).toBe(false)
    e.replyTyped = e.replyText.length
    expect(actionEnabled(e, 'respond')).toBe(true)
    expect(actionEnabled({ ...e, state: 'done' }, 'archive')).toBe(false)
  })

  it('reads deadlines and time away in in-game minutes', () => {
    expect(dueLabel(9)).toBe('Due in 18 min')
    expect(dueLabel(37.5)).toBe('Due in 1 hr 15 min')
    expect(dueLabel(30)).toBe('Due in 1 hr')
    expect(dueLabel(0)).toBe('Overdue')
    expect(awayLabel(25)).toBe('50 min')
    expect(awayLabel(35)).toBe('1 hr 10 min')
  })
})

describe('pings and meetings', () => {
  it('puts the ping that runs out first in front unless you brought another forward', () => {
    const s = work()
    expect(frontPing(s.work.pings, null)?.id).toBe('p1')
    expect(frontPing(s.work.pings, 'p2')?.id).toBe('p2')
    s.work.pings.find((p) => p.id === 'p1')!.state = 'done'
    expect(frontPing(s.work.pings, 'p1')?.id).toBe('p2')
  })

  // Regression (rules play-test, round 3): with no conversation brought forward, the pane showed whichever ping ran out
  // first, every frame, so a new ping with a shorter clock took the pane, and the digit meant for the one being read
  // answered it unread.
  it('keeps the conversation you are reading in front when a ping with a shorter clock arrives', () => {
    const s = work()
    s.work.pings = [ping('p17', 22.4)]
    let shown = showPing(s.work.pings, { id: null, at: -Infinity }, 1000)
    expect(shown).toEqual({ id: 'p17', at: 1000 })
    s.work.pings.unshift(ping('p21', 21))
    shown = showPing(s.work.pings, shown, 5000)
    expect(shown.id).toBe('p17')
    // Answered, it gives the pane to the next, which came up by itself: the digits wait for it.
    s.work.pings.find((p) => p.id === 'p17')!.state = 'done'
    shown = showPing(s.work.pings, shown, 9000)
    expect(shown).toEqual({ id: 'p21', at: 9000 })
    s.work.app = 'chat'
    const at = (now: number) => routeWorkKey(s, focus(null, shown.id), sorted(s), key('1', { settled: settled(shown, now) }))
    expect(at(9000 + 250)).toBe('eat')
    expect(at(9000 + SHOWN_ARM_MS)).toEqual({ type: 'work/ping', pingId: 'p21', reply: 0 })
  })

  it('lets a callout beat a ringing call beat a joined one', () => {
    const s = work()
    const joined = s.work.meetings[1]!
    joined.callout = { question: 'q', bluff: 'b', timeLeft: 4, timeTotal: 7 }
    expect(liveMeeting(s.work.meetings)?.kind).toBe('callout')
    joined.callout = null
    expect(liveMeeting(s.work.meetings)?.kind).toBe('joined')
    s.work.meetings[2]!.state = 'ringing'
    expect(liveMeeting(s.work.meetings)?.kind).toBe('ringing')
  })
})

describe('the work toast stack', () => {
  // Heights as the work laptop measured them in play (day 2, 10:19): two phish tells, a wrong call, a skipped
  // meeting, in a 236 px corner with 4 px gaps. Open, the oldest headline was pushed off the top.
  const burst = [85, 98, 65, 52]
  const height = (open: readonly number[], n: number, bar: number, gap: number) => open.reduce((a, h, i) => a + (i < n ? bar : h), 0) + gap * (open.length - 1)

  it('folds the oldest to a title bar until all of them fit, so every headline shows', () => {
    const n = foldCount(burst, 236, 15, 4)
    expect(n).toBe(2)
    expect(height(burst, n, 15, 4)).toBeLessThanOrEqual(236)
    expect(height(burst, n - 1, 15, 4)).toBeGreaterThan(236)
  })

  it('folds nothing while they fit, and never the newest', () => {
    expect(foldCount([52, 65], 236, 15, 4)).toBe(0)
    expect(foldCount([300], 236, 15, 4)).toBe(0)
    expect(foldCount([120, 120, 120, 200], 236, 15, 4)).toBe(3)
  })
})

describe('what hurts next', () => {
  it('picks the countdown that runs out first across mail, chat, calls and the SOC, skipping the system you are containing', () => {
    const s = work()
    expect(nextHurt(s)).toEqual({ key: 'email:e1', left: 9 })
    s.incident.nodes[3]!.state = 'probed'
    s.incident.nodes[3]!.timer = 5
    expect(nextHurt(s)?.key).toBe(`node:${s.incident.nodes[3]!.id}`)
    s.incident.containing = { nodeId: s.incident.nodes[3]!.id, remaining: 1, total: 1.5 }
    expect(nextHurt(s)?.key).toBe('email:e1')
    s.work.meetings[2]!.state = 'ringing'
    s.work.meetings[2]!.ringLeft = 3
    expect(nextHurt(s)).toEqual({ key: 'call:m3', left: 3 })
  })

  it('marks the next thing only in its last seconds, louder as it runs out', () => {
    const s = work()
    for (const e of s.work.emails) e.timeLeft = HURRY_SEC + 5
    s.work.pings = []
    expect(nextMark(s)).toBeNull()
    s.work.emails[0]!.timeLeft = HURRY_SEC * 0.8
    const early = nextMark(s)!
    s.work.emails[0]!.timeLeft = HURRY_SEC * 0.2
    const late = nextMark(s)!
    expect(early.key).toBe('email:e4')
    expect(late.hurry).toBeGreaterThan(early.hurry)
    expect(late.hurry).toBeLessThanOrEqual(1)
  })

  it('words a quick answer as fast and a last-second one as just in time', () => {
    expect(speedWord(0.9)).toBe('Fast')
    expect(speedWord(0.4)).toBe('On time')
    expect(speedWord(0.05)).toBe('Just in time')
  })
})

describe('keys on the work laptop', () => {
  it('Space unmutes when you are called on, and types otherwise', () => {
    const called = work()
    called.work.meetings[1]!.callout = { question: 'q', bluff: 'b', timeLeft: 4, timeTotal: 7 }
    expect(routeWorkKey(called, focus('e1', 'p1'), sorted(called), key(' '))).toEqual({ type: 'work/answerCallout', meetingId: 'm2' })
    const calm = work()
    expect(routeWorkKey(calm, focus('e1', 'p1'), sorted(calm), key(' '))).toEqual({ type: 'work/typeReply', emailId: 'e1', keys: 1 })
  })

  // Regression (rules play-test, round 3): the selected email ran out, or was archived by the first of two quick
  // Backspaces, and the selection moved to the next most urgent email under the key: Backspace archived an ask nobody
  // had opened, a wrong call. What comes up by itself waits SHOWN_ARM_MS for Backspace and Enter, as a card does at home.
  it('holds Backspace and Enter off an email that came up by itself until it has been shown a moment', () => {
    const s = work()
    s.work.emails = [email('e12', { kind: 'fyi', timeLeft: 0.4 }), email('e18')]
    let picked = showSelection(sorted(s), { id: 'e12', at: -Infinity }, 1000) // you picked e12
    expect(picked).toEqual({ id: 'e12', at: -Infinity })
    s.work.emails[0]!.state = 'missed'
    picked = showSelection(sorted(s), picked, 2000)
    expect(picked).toEqual({ id: 'e18', at: 2000 })
    const press = (k: string, now: number) => routeWorkKey(s, focus(picked.id), sorted(s), key(k, { settled: settled(picked, now) }))
    expect(press('Backspace', 2250)).toBe('eat')
    expect(press('j', 2250)).toEqual({ type: 'work/typeReply', emailId: 'e18', keys: 1 }) // typing is harmless
    expect(press('Backspace', 2000 + SHOWN_ARM_MS)).toEqual({ type: 'work/archive', emailIds: ['e18'] })
    s.work.emails[1]!.replyTyped = 99 // written earlier: Enter would send it
    expect(press('Enter', 2250)).toBe('eat')
    expect(press('Enter', 2000 + SHOWN_ARM_MS)).toEqual({ type: 'work/respond', emailId: 'e18' })
    // An email you move to yourself is yours at once.
    expect(settled({ id: 'e18', at: -Infinity }, 0)).toBe(true)
  })

  it('letters type one key at a time into the selected email, and a held-down key does not count', () => {
    const s = work()
    expect(routeWorkKey(s, focus('e3'), sorted(s), key('j'))).toEqual({ type: 'work/typeReply', emailId: 'e3', keys: 1 })
    expect(routeWorkKey(s, focus('e3'), sorted(s), key('j', { repeat: true }))).toBe('eat')
    expect(routeWorkKey(s, focus(null), [], key('j'))).toBeNull()
  })

  it('Enter sends a finished reply, else joins a ringing call, even with a reply half written', () => {
    const s = work()
    const list = sorted(s)
    const e1 = s.work.emails.find((e) => e.id === 'e1')!
    s.work.meetings[2]!.state = 'ringing'
    // e1 has 14 characters typed: an unfinished reply cannot be sent, so Enter answers the call.
    expect(routeWorkKey(s, focus('e1'), list, key('Enter'))).toEqual({ type: 'work/joinMeeting', meetingId: 'm3' })
    expect(enterTarget(s, e1)).toBe('join')
    // On an email with nothing typed, the same.
    expect(routeWorkKey(s, focus('e3'), list, key('Enter'))).toEqual({ type: 'work/joinMeeting', meetingId: 'm3' })
    // A finished reply wins.
    e1.replyTyped = e1.replyText.length
    expect(routeWorkKey(s, focus('e1'), list, key('Enter'))).toEqual({ type: 'work/respond', emailId: 'e1' })
    expect(enterTarget(s, e1)).toBe('respond')
  })

  it('Enter with nothing to send or join is refused out loud: the sim says to finish the reply, or the screen says there is nothing', () => {
    const s = work()
    const list = sorted(s)
    // No call ringing, e1 half written: the reply goes to the sim, which says "Finish typing the reply first."
    expect(routeWorkKey(s, focus('e1'), list, key('Enter'))).toEqual({ type: 'work/respond', emailId: 'e1' })
    expect(enterTarget(s, s.work.emails.find((e) => e.id === 'e1')!)).toBeNull()
    // An empty inbox and no call: refused with a line to show.
    s.work.emails = []
    const r = routeWorkKey(s, focus(null), [], key('Enter'))
    expect(r).toMatchObject({ refuse: expect.stringMatching(/\w/) })
    // Called on with nothing to send: the line says so and points at Space, not "nobody is calling".
    s.work.meetings[1]!.callout = { question: 'q', bluff: 'b', timeLeft: 4, timeTotal: 7 }
    const called = routeWorkKey(s, focus(null), [], key('Enter'))
    expect(called).toEqual({ refuse: ENTER_CALLED_ON })
    expect(ENTER_CALLED_ON).toMatch(/called on/)
    expect(ENTER_CALLED_ON).toMatch(/Space/)
  })

  it('(user, 2026-11-30) Tab switches between mail and Slacker, either way', () => {
    const s = work()
    expect(routeWorkKey(s, focus('e1'), sorted(s), key('Tab'))).toEqual({ type: 'work/app', app: 'chat' })
    expect(routeWorkKey(s, focus('e1'), sorted(s), key('Tab', { shift: true }))).toEqual({ type: 'work/app', app: 'chat' })
    expect(routeWorkKey(s, focus('e1'), sorted(s), key('Tab', { repeat: true }))).toBe('eat')
    s.work.app = 'chat'
    expect(routeWorkKey(s, focus('e1'), sorted(s), key('Tab'))).toEqual({ type: 'work/app', app: 'mail' })
  })

  it('(user, 2026-11-30) answers chat with digits only in Slacker; in the mail app a digit says where chat went', () => {
    const s = work()
    const list = sorted(s)
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('3'))).toEqual({ refuse: CHAT_IN_SLACKER })
    s.work.app = 'chat'
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('3'))).toEqual({ type: 'work/ping', pingId: 'p1', reply: 2 })
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('4'))).toBeNull()
    expect(routeWorkKey(s, focus('e1'), list, key('1'))).toBe('deny')
    s.work.pings = []
    s.work.app = 'mail'
    expect(routeWorkKey(s, focus('e1'), list, key('1'))).toBe('deny')
  })

  it('(user, 2026-11-30) in Slacker letters, Backspace and Enter do no mail; Enter still joins a call', () => {
    const s = work()
    s.work.app = 'chat'
    const list = sorted(s)
    // A letter with a conversation in front says where its replies are; with none it only buzzes.
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('j'))).toEqual({ refuse: SLACKER_DIGITS })
    expect(routeWorkKey(s, focus('e1', null), list, key('j'))).toBe('deny')
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('Backspace'))).toEqual({ refuse: SLACKER_BACKSPACE })
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('Enter'))).toEqual({ refuse: SLACKER_DIGITS })
    s.work.meetings[2]!.state = 'ringing'
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('Enter'))).toEqual({ type: 'work/joinMeeting', meetingId: 'm3' })
  })

  it('(user, 2026-11-30) the arrows move the selection, and with Shift check the emails on the way', () => {
    const s = work()
    const list = sorted(s)
    expect(routeWorkKey(s, focus('e1'), list, key('ArrowDown'))).toEqual({ select: 'e2' })
    expect(routeWorkKey(s, focus('e2'), list, key('ArrowUp'))).toEqual({ select: 'e1' })
    expect(routeWorkKey(s, focus('e1'), list, key('ArrowDown', { shift: true }))).toMatchObject({ select: 'e2', run: { checked: new Set(['e1', 'e2']) } })
    expect(routeWorkKey(s, focus('e4'), list, key('ArrowDown', { shift: true }))).toMatchObject({ select: 'e4', run: { checked: new Set() } })
    expect(routeWorkKey(s, focus(null), [], key('ArrowDown'))).toBe('deny')
    // In Slacker they step through the conversations, the one that runs out first on top.
    s.work.app = 'chat'
    expect(chatQueue(s.work.pings).map((p) => p.id)).toEqual(['p1', 'p2'])
    expect(routeWorkKey(s, focus('e1', 'p1'), list, key('ArrowDown'))).toEqual({ ping: 'p2' })
    expect(routeWorkKey(s, focus('e1', 'p2'), list, key('ArrowDown'))).toEqual({ ping: 'p2' })
    expect(routeWorkKey(s, focus('e1', 'p2'), list, key('ArrowUp'))).toEqual({ ping: 'p1' })
  })

  // A keyboard player who went one row too far could not take it back: Shift+Up only added checks, and Backspace
  // then archived the extra email too, a wrong call on an ask (checker, 2026-12-01).
  it('(user, 2026-11-30) Shift+Up takes back a Shift+Down that went one too far, like selecting text', () => {
    const s = work()
    const list = sorted(s) // e1 e2 e3 e4, due soonest first
    let checked = new Set<string>()
    let trail: CheckTrail | null = null
    let at = 'e1'
    const shift = (dir: 'ArrowUp' | 'ArrowDown') => {
      const r = routeWorkKey(s, focus(at, null, [...checked], trail), list, key(dir, { shift: true }))
      if (!r || typeof r !== 'object' || !('select' in r) || !r.run) throw new Error(`no Shift move: ${JSON.stringify(r)}`)
      at = r.select!
      checked = new Set(r.run.checked)
      trail = r.run.trail
      return [...checked].sort()
    }
    expect(shift('ArrowDown')).toEqual(['e1', 'e2'])
    expect(shift('ArrowDown')).toEqual(['e1', 'e2', 'e3']) // one too far
    expect(shift('ArrowUp')).toEqual(['e1', 'e2']) // taken back
    expect(at).toBe('e2')
    expect(routeWorkKey(s, focus(at, null, [...checked], trail), list, key('Backspace'))).toEqual({ type: 'work/archive', emailIds: ['e1', 'e2'] })
    expect(shift('ArrowUp')).toEqual([]) // back where the run began: nothing checked
    expect(shift('ArrowDown')).toEqual(['e1', 'e2']) // and it starts again from here
  })

  it('keeps emails checked before a Shift run when the run backs over them', () => {
    // e3 was clicked; a run from e2 down over it and back leaves it checked, and unchecks only what the run added.
    let r = shiftCheck(new Set(['e3']), null, 'e2', 'e3', 1)
    expect([...r.checked].sort()).toEqual(['e2', 'e3'])
    r = shiftCheck(r.checked, r.trail, 'e3', 'e4', 1)
    expect([...r.checked].sort()).toEqual(['e2', 'e3', 'e4'])
    r = shiftCheck(r.checked, r.trail, 'e4', 'e3', -1)
    r = shiftCheck(r.checked, r.trail, 'e3', 'e2', -1)
    expect([...r.checked]).toEqual(['e3'])
    expect(r.trail).toBeNull()
    // A move from somewhere the run did not leave the selection (another move came in between) starts a new run.
    r = shiftCheck(new Set(['e1', 'e2']), { dir: 1, at: 'e2', steps: [{ id: 'e1', added: true }, { id: 'e2', added: true }] }, 'e4', 'e3', -1)
    expect([...r.checked].sort()).toEqual(['e1', 'e2', 'e3', 'e4'])
  })

  // An email that arrived between two emails of a run under way broke the way back: Shift+Up stepped onto it and
  // checked it, and the next Shift+Up added the run's first email again, so everything stayed checked (checker,
  // 2026-12-01).
  it('steps back by direction, so an email that lands inside a Shift run neither gets checked nor blocks the undo', () => {
    let list = ['A', 'B', 'C'].map((id) => email(id))
    const s = work()
    let checked = new Set<string>()
    let trail: CheckTrail | null = null
    let at = 'A'
    const shift = (dir: 'ArrowUp' | 'ArrowDown') => {
      const r = routeWorkKey(s, focus(at, null, [...checked], trail), list, key(dir, { shift: true }))
      if (!r || typeof r !== 'object' || !('select' in r) || !r.run) throw new Error(`no Shift move: ${JSON.stringify(r)}`)
      at = r.select!
      checked = new Set(r.run.checked)
      trail = r.run.trail
      return `${at} [${[...checked].sort().join(',')}]`
    }
    expect(shift('ArrowDown')).toBe('B [A,B]')
    expect(shift('ArrowDown')).toBe('C [A,B,C]')
    expect(shift('ArrowUp')).toBe('B [A,B]')
    list = ['A', 'X', 'B', 'C'].map((id) => email(id)) // X arrives due between A and B
    expect(shift('ArrowUp')).toBe('X [A]')
    expect(shift('ArrowUp')).toBe('A []')
    expect(trail).toBeNull()
    // Going forward again passes over X like any other email.
    expect(shift('ArrowDown')).toBe('X [A,X]')
  })

  // Backspace is the key for fixing a typo, and the reply field looks like a text box: a deliberate Backspace after a
  // pause archived the ask being answered, a wrong call (checker, 2026-12-01).
  it('never archives a reply you have started by Backspace; Shift+Backspace does, and says so', () => {
    const s = work()
    const list = sorted(s)
    const e1 = s.work.emails.find((e) => e.id === 'e1')!
    expect(replyView(e1).started).toBe(true)
    expect(routeWorkKey(s, focus('e1'), list, key('Backspace'))).toEqual({ refuse: REPLY_STARTED })
    expect(routeWorkKey(s, focus('e1'), list, key('Delete'))).toEqual({ refuse: REPLY_STARTED })
    expect(REPLY_STARTED).toMatch(/Shift\+Backspace archives/)
    expect(routeWorkKey(s, focus('e1'), list, key('Backspace', { shift: true }))).toEqual({ type: 'work/archive', emailIds: ['e1'] })
    // Checked with others, it keeps them all; Shift takes the lot.
    expect(routeWorkKey(s, focus('e1', null, ['e1', 'e3']), list, key('Backspace'))).toEqual({ refuse: REPLY_STARTED })
    expect(routeWorkKey(s, focus('e1', null, ['e1', 'e3']), list, key('Backspace', { shift: true }))).toEqual({ type: 'work/archive', emailIds: ['e1', 'e3'] })
    // From an email with no reply begun, the checked ones (the started one among them) still go in one key.
    expect(routeWorkKey(s, focus('e3', null, ['e1', 'e3']), list, key('Backspace'))).toEqual({ type: 'work/archive', emailIds: ['e1', 'e3'] })
    expect(keepsReply(['e1'], e1)).toBe(true)
    expect(keepsReply(['e3', 'e4'], e1)).toBe(false)
    expect(keepsReply(['e3'], s.work.emails.find((e) => e.id === 'e3')!)).toBe(false)
  })

  // Regression (round 3 check, type mode): a typo on a reply's first letter typed nothing, Backspace cleared it, and a
  // second Backspace after a pause archived the email as a wrong call. Typing the words, a reply you pressed a key on
  // is one you started.
  it('typing the words, keeps a reply you pressed a key on, though nothing of it is in', () => {
    const s = work()
    const list = sorted(s)
    const e3 = s.work.emails.find((e) => e.id === 'e3')!
    expect(replyView(e3).started).toBe(false)
    expect(routeWorkKey(s, { ...focus('e3'), keyed: 'e3' }, list, key('Backspace'))).toEqual({ refuse: REPLY_STARTED })
    expect(routeWorkKey(s, { ...focus('e3'), keyed: 'e3' }, list, key('Backspace', { shift: true }))).toEqual({ type: 'work/archive', emailIds: ['e3'] })
    // Typed on another email, or mashing: Backspace archives as ever.
    expect(routeWorkKey(s, { ...focus('e3'), keyed: 'e4' }, list, key('Backspace'))).toEqual({ type: 'work/archive', emailIds: ['e3'] })
    expect(routeWorkKey(s, focus('e3'), list, key('Backspace'))).toEqual({ type: 'work/archive', emailIds: ['e3'] })
  })

  // With a reply started and the FYIs checked by their boxes, Backspace said "Click Archive", and the Archive button by
  // the reply archived the ask itself, a wrong call (checker, 2026-12-01). The checked emails were all Backspace meant.
  it('archives the checked emails by Backspace while you are writing another email\'s reply', () => {
    const s = work()
    const list = sorted(s)
    expect(routeWorkKey(s, focus('e1', null, ['e3', 'e4']), list, key('Backspace'))).toEqual({ type: 'work/archive', emailIds: ['e3', 'e4'] })
    expect(routeWorkKey(s, focus('e1', null, ['e3', 'e4']), list, key('Delete'))).toEqual({ type: 'work/archive', emailIds: ['e3', 'e4'] })
  })

  it('(user, 2026-11-30) Backspace archives the checked emails, else the open one, but never mid-mash', () => {
    const s = work()
    const list = sorted(s)
    expect(routeWorkKey(s, focus('e3'), list, key('Backspace'))).toEqual({ type: 'work/archive', emailIds: ['e3'] })
    expect(routeWorkKey(s, focus('e3', null, ['e4', 'e2']), list, key('Delete'))).toEqual({ type: 'work/archive', emailIds: ['e2', 'e4'] })
    // A Backspace hit while mashing a reply is eaten: it never archives by accident.
    expect(routeWorkKey(s, focus('e3'), list, key('Backspace', { armed: false }))).toBe('eat')
    expect(routeWorkKey(s, focus('e3'), list, key('Backspace', { repeat: true }))).toBe('eat')
    expect(routeWorkKey(s, focus(null), [], key('Backspace'))).toBe('deny')
    expect(ARCHIVE_ARM_MS).toBeGreaterThanOrEqual(500)
  })
})
