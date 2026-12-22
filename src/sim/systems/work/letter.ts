// The letter from Congress: the boss of emails. (user, 2026-12-22) "'public noticing during office hours' as a threat needs to
// be something the player can handle. A funny letter from congress is honestly totally fine, but the player needs to be able to
// respond to it". "the letter should cost you a *lot* if you fail to respond properly, and the response needs to be much more
// effortful. Maybe, like, instead of mashing you have to make several choices in a row. You are allowed to be late; it doesn't
// expire after the same timeframe as other emails, but it'll penalize you until you do. letters from congress are kind of like
// the boss of emails lol".
//   heat at 100 --> on your desk, and your boss tells you wherever you are
//   a question --the proper answer--> the next one; after the last, done
//              --a slip-----------> it costs, that answer is struck out, and the question stands
//   past its due time: it costs by the second in work hours, over the nights too, until it is answered
import type { Email, GameState } from '../../types'
import { SIM_MIN_PER_SEC } from '../../types'
import { LETTER, LETTER_QUESTIONS, LETTER_SAID } from '../../../content/letter'
import { emit, fmtClock, isWorkHours, newId, secondsCrossed, toast } from '../../util'
import { pickQuiet, shuffled } from '../../rng'
import { adjustHeat, adjustSecurity, bossTellsOfLetter, bossWantsLetter, drainSecurity, recordWork } from '../job'
import { REASON } from './shared'
import { WORK } from './tuning'

const L = WORK.letter

/** It cannot be archived, no deputy or auto-reply touches it, and it waits over the night. */
export const isLetter = (e: Email): boolean => e.letter !== undefined

/** It lands in the inbox, opening with `opener`. */
export function deliverLetter(s: GameState, opener: string): void {
  // Questions this run has not been asked first.
  const fresh = LETTER_QUESTIONS.filter((q) => !s.work.seenContent.includes(q.id))
  const asked = [...shuffled(s, fresh), ...shuffled(s, LETTER_QUESTIONS.filter((q) => !fresh.includes(q)))].slice(0, L.questions)
  s.work.seenContent.push(...asked.map((q) => q.id).filter((id) => !s.work.seenContent.includes(id)))
  const email: Email = {
    id: newId(s, 'email'),
    contentId: 'letter-from-congress',
    fromName: LETTER.from,
    fromAddress: LETTER.address,
    subject: LETTER.subject,
    body: LETTER.body,
    kind: 'ask',
    replyText: '',
    replyTyped: 0,
    urgency: 3,
    timeLeft: L.sec,
    timeTotal: L.sec,
    state: 'open',
    handled: null,
    letter: { opener, questions: asked.map((q) => ({ id: q.id, order: shuffled(s, [0, 1, 2]) })), at: 0, struck: [], wrong: 0, said: null, nagged: 0 },
  }
  s.work.emails.unshift(email)
  emit(s, { type: 'emailArrived', emailId: email.id, urgency: email.urgency })
  toast(s, 'A letter from Congress rolled six levels down to you. It is in your inbox.', 'bad', 'work')
  const due = s.clock.minute + L.sec * SIM_MIN_PER_SEC
  bossTellsOfLetter(s, due < s.clock.bedtime ? `by ${fmtClock(due)}` : 'first thing tomorrow')
}

/** An answer, by its place on the page. The first one is the proper one in the content, wherever it stands here. */
export function answerLetter(s: GameState, emailId: string, place: number): void {
  const e = s.work.emails.find((x) => x.id === emailId && x.state === 'open')
  const l = e?.letter
  const q = l?.questions[l.at]
  if (!e || !l || !q || q.order[place] === undefined || l.struck.includes(place)) return
  // A key pressed twice answers one question, not the next one unread.
  if (l.said && s.clock.elapsedSec - l.said.sec < L.armSec) return
  const ok = q.order[place] === 0
  l.said = { ok, text: pickQuiet(s, ok ? LETTER_SAID.proper : LETTER_SAID.slip, l.at * 3 + l.wrong), sec: s.clock.elapsedSec }
  s.work.missStreak = 0
  emit(s, { type: 'letterAnswered', emailId, ok })
  if (!ok) {
    l.struck.push(place)
    l.wrong += 1
    adjustSecurity(s, L.wrong, REASON.letterWrong, 'mistakes')
    recordWork(s, 'fumbled')
    return
  }
  l.at += 1
  l.struck = []
  if (l.at < l.questions.length) return
  const flawless = l.wrong === 0
  l.said = { ok, text: flawless ? LETTER_SAID.flawless : LETTER_SAID.done, sec: s.clock.elapsedSec }
  const waited = (e.timeTotal - e.timeLeft) * SIM_MIN_PER_SEC
  Object.assign(e, { state: 'done', handled: { by: 'you', action: 'respond' }, timeLeft: L.lingerSec } satisfies Partial<Email>)
  s.stats.emailsDone += 1
  adjustSecurity(s, flawless ? L.flawless : L.done, REASON.letterDone, 'mail')
  adjustHeat(s, L.heat, REASON.letterDone)
  recordWork(s, 'handled', L.weight)
  emit(s, { type: 'emailHandled', emailId, action: 'respond', by: 'you', result: 'right', waited })
}

/** Past its due time it costs by the second of work hours, and once a day your boss asks after it. */
export function tickLetters(s: GameState, dt: number): void {
  if (!isWorkHours(s)) return
  for (const e of s.work.emails) {
    if (!e.letter || e.state !== 'open' || e.timeLeft > 0) continue
    if (e.letter.nagged !== s.clock.day) {
      e.letter.nagged = s.clock.day
      bossWantsLetter(s)
    }
    const seconds = secondsCrossed(s, dt)
    if (seconds > 0) drainSecurity(s, L.latePerSec * seconds, REASON.letterLate, 'mail')
  }
}

/** The letter still open the next morning: with time to see it if it was not due yet, and as late as it was if it was. */
export function lettersOvernight(s: GameState): Email[] {
  const kept = s.work.emails.filter((e) => isLetter(e) && e.state === 'open')
  for (const e of kept) {
    if (e.timeLeft > 0) e.timeLeft = Math.max(e.timeLeft, L.morningSec)
    e.letter!.said = null // its time was yesterday's
  }
  return kept
}
