// (user, 2026-11-29) "so let's make the threats less of an unmistakeable thing. When I got fired it was a fucking
// surprise, so it gets to be a bit of a surprise for the player as well. They get a text message from their boss at
// every threshold, with the final one being a notification that they've been put on a performance improvement plan."
// Your boss reads job security as it moves and texts your phone: once for each rung it falls to or through, the last
// rung being the performance improvement plan (PIP). Nothing texts below the PIP: the firing that follows is the
// surprise. The phone (ui/shell/BossText) shows each text a few seconds wherever you are, and keeps the history.
import { BOSS, BOSS_TEXTS } from '../../../content/boss'
import type { BossState, BossText, BossTextKind, GameState, SummaryLine } from '../../types'
import { pickQuiet } from '../../rng'
import { emit } from '../../util'
import { JOB_TUNING } from './tuning'

const B = JOB_TUNING.boss
const RUNGS = B.rungs

export function freshBoss(): BossState {
  return { rung: 0, pips: 0, texts: [] }
}

/** True while you are on a performance improvement plan: your boss has texted about every rung. */
export function onPip(s: GameState): boolean {
  return s.job.boss.rung === RUNGS.length
}

/** Where security must climb back to before the rung at `index` can text again; for the PIP, where it ends. */
function rearmAt(index: number): number {
  const r = RUNGS[index]!
  return r.kind === 'pip' ? B.offPip : r.at + B.rearm
}

/**
 * Each rung security falls to or through texts once, in order down, the PIP last. A big loss that passes several rungs
 * texts each of them, one at a time: in the day the next waits B.spacingSec after the last, so each shows on the phone
 * on its own (ui/shell/BossText). Climbing back past a rung's rearm level lets it text again, in silence, except the
 * PIP: coming off it is one text. Runs each tick of the day (job tick), and once at night after the review (`night`),
 * when the texts come all together: the night's summary quotes them, and a PIP the review brings is that night's.
 */
export function bossReads(s: GameState, night = false): void {
  const b = s.job.boss
  const sec = s.job.security
  while (b.rung < RUNGS.length && sec <= RUNGS[b.rung]!.at) {
    if (!night && justTexted(s)) return
    const kind = RUNGS[b.rung]!.kind
    b.rung += 1
    sendText(s, kind)
    if (kind === 'pip') b.pips += 1
  }
  while (b.rung > 0 && sec >= rearmAt(b.rung - 1)) {
    const leaving = onPip(s)
    b.rung -= 1
    if (leaving) sendText(s, 'offPip')
  }
}

/** The last text came today less than B.spacingSec ago: the next one waits, so two never share the screen. */
function justTexted(s: GameState): boolean {
  const t = s.job.boss.texts.at(-1)
  return !!t && t.day === s.clock.day && s.clock.elapsedSec - t.sec < B.spacingSec
}

/** One text from your boss: a line of its kind, the `again` lines once you have been on a PIP before. */
function sendText(s: GameState, kind: BossTextKind): void {
  const b = s.job.boss
  const before = kind === 'offPip' ? b.pips - 1 : b.pips // PIPs before this one
  const lines = BOSS_TEXTS[kind]
  const id = s.nextId++
  // The run's dice pick the words without moving: a text changes nothing else that happens (the same game, same day).
  const text: BossText = { id, kind, text: pickQuiet(s, before > 0 ? lines.again : lines.first, id), day: s.clock.day, minute: s.clock.minute, sec: s.clock.elapsedSec }
  b.texts.push(text)
  if (b.texts.length > B.keep) b.texts.splice(0, b.texts.length - B.keep)
  emit(s, { type: 'bossText', id: text.id, kind })
}

/**
 * The boss reads the review's hit at night, unless it fired you (the surprise): what she texts goes in the night's
 * notes, quoted, since the phone shows nothing over the summary. A wasted day 1 that the review takes to the floor so
 * ends on the PIP that night, not at 9:00 the next morning.
 */
export function nightTexts(s: GameState): SummaryLine[] {
  if (s.ending) return []
  const first = s.nextId
  bossReads(s, true)
  return s.job.boss.texts
    .filter((t) => t.id >= first)
    .map((t): SummaryLine => ({ label: `${BOSS.name} texted: \u201c${t.text}\u201d`, tone: t.kind === 'offPip' ? 'good' : 'bad' }))
}

/** The night's report card remembers the plan: put on it today, taken off it today, or still on it. */
export function pipNotes(s: GameState): SummaryLine[] {
  const today = s.job.boss.texts.filter((t) => t.day === s.clock.day && (t.kind === 'pip' || t.kind === 'offPip'))
  const notes: SummaryLine[] = today.map((t) =>
    t.kind === 'pip' ? { label: 'Put on a performance improvement plan', tone: 'bad' } : { label: 'Off the performance improvement plan', tone: 'good' },
  )
  if (today.length === 0 && onPip(s)) notes.push({ label: 'Still on a performance improvement plan', tone: 'bad' })
  return notes
}
