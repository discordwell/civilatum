import { hasTheStage } from '../isle/cursor'
import { finaleOf } from '../isle/finale/state'
import { firstOf } from '../isle/first/state'
import { storyOf } from '../isle/story/story'
import { apart, greats, liked, MUCH, told, type Great, type What } from './best'
import { AIR, BACK, FALL, lately, tape, type Tape } from './memory'

/** `what` left out: there is nothing to see, or not yet, and why. */
export interface Worth { words: string; what?: Great['what'] }

/** From here on it is rare; it is said so long, and not again before so many seconds of play. A thumb has to let go of something else first: three times it had gone before the thumb was
 * there (a stranger on a phone, 2026-12-31). */
const RARE = 4, SAYS = 6 * 60, REST = 3 * 60 * 60
/** Nobody is asked before he can ride: "clip what? I have only just learned to push a stick" (a stranger on a phone, in his seventh second, 2026-12-31). Ticks after his first key; and what he is asked about first has
 * thrown him, or all but, and need not be as rare. */
const LEARNS = 40 * 60, THROWN: ReadonlySet<What> = new Set(['save', 'tip', 'fall', 'splash']), FIRST = 3
/** Ticks he has to be on the ground again: on the island it is said at once, and on the alp a second and a half after he has landed, for over his face as he lands it is the one thing one reads (two art directors, 2027-01-02). A hop over a root is none. */
const LANDED = { island: 24, alp: 90 } as const, HOP = 8
let said = -1e9
let now: { worth: Worth; tick: number } | null = null
let looked = 0
let whose: unknown = null

/** What it was said of, and the film of it once so much has come after it as belongs to it: for so many ticks one can still have it, long after he has forgotten the rest. */
let kept: { great: Great; tape: Tape | null } | null = null
const AFTER_IT = 4 * 60, KEEPS = 150 * 60
/** Whoever presses by himself means what he has just seen, however little that was, and not the great thing of half a minute ago: ducks ran after him, he hung on a wall by his cheese, and both times one was shown how he
 * had found a hat (two strangers, 2026-12-31). Only what it has asked about he still means for a little longer. */
const SINCE = 14 * 60, MEANT = 20 * 60
/** There is a film of something rare that nobody has looked at yet: the clapper says so. */
export function waiting(): boolean {
  const m = lately()
  if (!m || !kept || whose !== m.s) return false
  if (m.last - kept.great.to > KEEPS) kept = null
  else if (!kept.tape && m.s.tick === m.last && m.last - kept.great.to >= AFTER_IT) kept.tape = tape()
  return !!kept
}
/** So long after it is over he still means it, and each second and a half later it is worth half as much. */
const FRESH = 3 * 60, FADES = 1.5 * 60
/** The last tick of the flight or the fall he is in at `at`, and that one itself when he is on the ground: over an edge he only flies at first, and what comes of it belongs to it (a stranger pressed on the bridge and had
 * a hop of a while before, 2026-12-31). */
function until(m: NonNullable<ReturnType<typeof lately>>, at: number): number {
  let t = at
  while (t <= m.last && (m.at(t)[AIR] || m.at(t)[FALL])) t++
  return Math.max(at, t - 1)
}
/** What somebody means who has pressed in tick `at`, in a flight or a fall that went on until `end`: that fall, or the best of what was going on or only just over. The hat of a little earlier he does not mean (a stranger
 * pressed right after the best jump of the ride and watched eight seconds of a crash, 2026-12-31). */
function meant(all: readonly Great[], at: number, end: number): Great | undefined {
  const fresh = (g: Great): number => g.worth * 0.5 ** (Math.max(0, at - g.to) / FADES), fell = ({ what, to }: Great): boolean => (what === 'fall' || what === 'tip' || what === 'splash') && to + AFTER >= at
  return all.filter((g) => g.worth > MUCH && g.from <= end && at - g.to < FRESH).sort((a, b) => +fell(b) - +fell(a) || fresh(b) - fresh(a))[0]
}
/** What whoever asks now gets. Where there are two things he may mean, the other one is every second cut. */
export function asked(): Tape | null {
  const m = lately(), all = tape(), it = waiting() ? kept : null
  // It has been asked, and here he is.
  now = kept = null
  const that = it?.tape ?? all
  // In the climb he remembers nothing since.
  if (!all || !that || !m || all.old) return that
  const much = told(all), at = pressed ?? m.last, just = meant(much, at, until(m, at))
  const great = it?.great ?? much.filter((g) => g.worth > MUCH && (!just || apart(g, just))).sort((a, b) => liked(b, m.last) - liked(a, m.last))[0]
  const before = great && { ...that, about: great }
  if (just) return { ...all, about: just, ...(before && apart(great, just) && { also: before }) }
  const age = great ? m.last - great.to : 0
  if (!before || age < SINCE) return { ...all, about: great }
  const last: Tape = { ...all, from: Math.max(all.from, all.to - SINCE) }
  return it && age < MEANT ? { ...before, also: last } : { ...last, also: before }
}

/** Somebody has asked, and there is no film to be had: he is told so, for two seconds and a half. */
let no: { worth: Worth; till: number } | null = null
export const refuse = (): void => void (no = { worth: { words: lately() ? 'clip what?' : 'no cameras in here.' }, till: performance.now() + 2500 })

/** He has asked for it before it was over, in the air, or with the hat still on its way to his head: he means that, and the end of it is not there yet. `from`: the tick at which he asked. */
let waits: { from: number } | null = null, granted: number | null = null
/** The tick in which he pressed for the film he gets now, however long he has waited for it. */
let pressed: number | null = null
/** Ticks it takes longer than what it is about, at the most and once it is over; and milliseconds after which the world stands still. */
const PATIENT = 6.5 * 60, AFTER = 45, STILL = 250
/** Whether something has begun and is not over yet. */
function goesOn(): boolean {
  const m = lately()
  if (!m || m.s.tick !== m.last || performance.now() - m.ran > STILL) return false
  if (waits && m.last - waits.from > PATIENT) return false
  // What begins only after he has pressed he does not wait for: whoever goes on jumping would do so for ever. But who has pressed in the air sees him land, and roll on.
  const at = waits?.from ?? m.last, end = until(m, at)
  if (end === m.last && (m.at(end)[AIR] || m.at(end)[FALL])) return true
  return greats(m, Math.max(m.first, m.last - 12 * 60), m.last).some((g) => g.from <= end && g.worth >= MUCH && (g.goes || ((waits || g.worth >= 3) && g.to + (g.what === 'thing' || g.what === 'hat' ? 0 : AFTER) > m.last)))
}
/** Somebody asks for a film. True: not yet. Whoever asks twice gets what there is. */
export function later(): boolean {
  const since = granted ?? waits?.from ?? null
  granted = null
  waits = since === null && goesOn() ? { from: lately()!.last } : null
  pressed = since
  return waits !== null
}
/** What he has asked for is over: once, and the next who asks gets it. */
export function due(): boolean {
  if (!waits || goesOn()) return false
  granted = waits.from
  waits = null
  return true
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
  // Somebody rides for whoever only looks on: nobody is there who would want one, and a film has nothing written on it (the same two).
  if (m.game?.alone?.(m.s)) return (now = null)
  // Over the ending nobody says anything.
  const end = finaleOf(m.s)
  if (end?.phase && !end.done) return null
  // Nor while one looks at the arrow: in the small window it lay over the hand he had just won.
  if (hasTheStage(m.s) || storyOf(m.s)?.show) return null
  const first = firstOf(m.s), anew = !!first?.on && said < 0
  if (first?.on && tick - (first.woke || tick) < LEARNS) return null
  // On the page of its own half of the island is still on its way, and with it whoever knows that he is new: he was asked in his seventh second all the same (another stranger, 2026-12-31).
  if (m.w?.map.places.some((p) => p.later)) return null
  if (now && tick - now.tick < SAYS) return now.worth
  now = null
  // In the climb he remembers what was before it, and that was then.
  if (tick !== m.last) return null
  // Twice a second is often enough.
  if (m.last - said < REST || m.last - looked < 30) return null
  looked = m.last
  // Not while he flies or lies there: it is over when he rolls again.
  const alp = !!m.w?.map.level
  for (let t = m.last; t > m.last - (alp ? LANDED.alp : LANDED.island) && t >= m.first; t--) if (m.at(t)[AIR]! > (alp && t < m.last - LANDED.island ? HOP : 0) || m.at(t)[FALL]) return null
  const from = Math.max(m.last - 9 * 60, m.first)
  const g = greats(m, from, m.last).filter((x) => (anew ? THROWN.has(x.what) && x.worth >= FIRST : x.worth >= RARE) && x.to < m.last - 20 && x.to > m.last - (alp ? 270 : 210)).at(-1)
  if (!g) return null
  said = m.last
  now = { worth: { words: 'clip that?', what: g.what }, tick: m.last }
  kept = { great: g, tape: null }
  return now.worth
}
