import { finaleOf } from '../isle/finale/state'
import { greats, type Great } from './best'
import { AIR, BACK, FALL, lately, tape, type Tape } from './memory'

/** `what` left out: there is nothing to see, or not yet, and why. */
export interface Worth { words: string; what?: Great['what'] }

/** From here on it is rare; it is said so long, and not again before so many seconds of play. A thumb has to let go of something else first: three times it had gone before the thumb was
 * there (a stranger on a phone, 2026-12-31). */
const RARE = 4, SAYS = 6 * 60, REST = 3 * 60 * 60
let said = -1e9
let now: { worth: Worth; tick: number } | null = null
let looked = 0
let whose: unknown = null

/** What it was said of, and the film of it once so much has come after it as belongs to it: for so many ticks one can still have it, long after he has forgotten the rest. */
let kept: { great: Great; tape: Tape | null } | null = null
const AFTER_IT = 4 * 60, KEEPS = 150 * 60
/** Something of the last seconds is worth a film too: then he means that. */
const JUST = 10 * 60, GOOD = 3
/** So long after it whoever presses still means it; later he means what has just been, however little that was: ducks ran after her, and she was shown the hat of half a minute ago (2026-12-31). */
const MEANT = 20 * 60, SINCE = 14 * 60
/** There is a film of something rare that nobody has looked at yet: the clapper says so. */
export function waiting(): boolean {
  const m = lately()
  if (!m || !kept || whose !== m.s) return false
  if (m.last - kept.great.to > KEEPS) kept = null
  else if (!kept.tape && m.s.tick === m.last && m.last - kept.great.to >= AFTER_IT) kept.tape = tape()
  return !!kept
}
/** What whoever asks now gets. Where there are two things he may mean, the other one is every second cut. */
export function asked(): Tape | null {
  const m = lately(), all = tape(), it = waiting() ? kept : null
  // It has been asked, and here he is.
  now = kept = null
  if (!all || !m || !it) return all
  const that = it.tape ?? all, age = m.last - it.great.to
  // In the climb he remembers nothing since.
  if (all.old) return that
  if (age < SINCE) return all
  const just: Tape = { ...all, from: Math.max(all.from, all.to - SINCE) }
  return age > MEANT || greats(m, m.last - JUST, m.last).some((g) => g.worth >= GOOD) ? { ...just, also: that } : { ...that, also: just }
}

/** Somebody has asked, and there is no film to be had: he is told so, for two seconds and a half. */
let no: { worth: Worth; till: number } | null = null
export const refuse = (): void => void (no = { worth: { words: lately() ? 'clip what?' : 'no cameras in here.' }, till: performance.now() + 2500 })

/** He has asked for it before it was over, in the air, or with the hat still on its way to his head: he means that, and the end of it is not there yet. `from`: the tick at which he asked. */
let waits: { from: number } | null = null, granted = false
/** Ticks it takes longer than what it is about, at the most and once it is over; and milliseconds after which the world stands still. */
const PATIENT = 6.5 * 60, AFTER = 45, STILL = 250
/** Whether something has begun and is not over yet. */
function goesOn(): boolean {
  const m = lately()
  if (!m || m.s.tick !== m.last || performance.now() - m.ran > STILL) return false
  if (waits && m.last - waits.from > PATIENT) return false
  return greats(m, Math.max(m.first, m.last - 12 * 60), m.last).some((g) => g.worth >= 1.9 && (g.goes || (g.worth >= 3 && g.to + (g.what === 'thing' || g.what === 'hat' ? 0 : AFTER) > m.last)))
}
/** Somebody asks for a film. True: not yet. Whoever asks twice gets what there is. */
export function later(): boolean {
  const now = granted || waits !== null
  granted = false
  waits = !now && goesOn() ? { from: lately()!.last } : null
  return waits !== null
}
/** What he has asked for is over: once, and the next who asks gets it. */
export function due(): boolean {
  if (!waits || goesOn()) return false
  waits = null
  return (granted = true)
}
const WAIT: Worth = { words: 'wait for it.' }

/** Something rare has just happened, and is over: he can press the key without missing anything. */
export function worth(): Worth | null {
  if (no && performance.now() < no.till) return no.worth
  if (waits) return WAIT
  const m = lately()
  if (!m) return null
  if (whose !== m.s) (whose = m.s), (said = -1e9), (now = null), (looked = 0), (kept = null)
  const { tick } = m.s
  // Over the ending nobody says anything.
  const end = finaleOf(m.s)
  if (end?.phase && !end.done) return null
  if (now && tick - now.tick < SAYS) return now.worth
  now = null
  // In the climb he remembers what was before it, and that was then.
  if (tick !== m.last) return null
  // Twice a second is often enough.
  if (m.last - said < REST || m.last - looked < 30) return null
  looked = m.last
  // Not while he flies or lies there: it is over when he rolls again.
  for (let t = m.last; t > m.last - 24 && t >= m.first; t--) if (m.at(t)[AIR] || m.at(t)[FALL]) return null
  const from = Math.max(m.last - 9 * 60, m.first)
  const g = greats(m, from, m.last).filter((x) => x.worth >= RARE && x.to < m.last - 20 && x.to > m.last - 210).at(-1)
  if (!g) return null
  said = m.last
  now = { worth: { words: 'clip that?', what: g.what }, tick: m.last }
  kept = { great: g, tape: null }
  return now.worth
}
