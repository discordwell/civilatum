import type { Game, Input, Moment, State, World } from '../types'

// He remembers the last forty seconds. Nothing is filmed while one plays: every five seconds the state is copied, and in between the keys are written down,
// a few numbers a tick. The rules are pure, so the same state and the same keys tell it again, tick for tick (replay.ts).

/** Ticks one can look back, ticks between two copies, and how many ticks there is room for. */
export const BACK = 40 * 60, EVERY = 5 * 60
const ROOM = BACK + 2 * EVERY

/** What is written down at each tick, in one row. The first four say whether it was told again as it was. */
export const X = 0, Y = 1, Z = 2, DICE = 3
/** Metres a second along, and up; how near he is to going over; ticks in the air; the tower on his head. */
export const V = 4, VY = 5, DANGER = 6, AIR = 7, HATS = 8
/** Which of FALLS, 0 for none; where he is: 1 on the picture of the island, 0 where a place or a machine has laid its own over it. */
export const FALL = 9, SHOWN = 10
/** The keys. */
export const DRIVE = 11, LEAN = 12, HANDS = 13
export const WIDE = 14
export const FALLS = ['tip', 'bonk', 'drop', 'splash', 'squash', 'thrown']

/** What somebody outside of the rules writes into the state: the stream, the page. */
const OUTSIDE = ['bugs', 'finish', 'lit', 'names', 'receipt', 'unasked'] as const
type Outside = Partial<Pick<State, (typeof OUTSIDE)[number]>>

export interface Taken { tick: number; s: State }
export interface Told extends Moment { hats: number }
/** Forty seconds, to be told again: nobody writes into it any more. */
export interface Tape {
  w: World
  /** Each has rules of its own, and nobody here looks into them. */
  game: Game<any> | null
  /** The first tick one can begin at, and the last there is. */
  from: number
  to: number
  /** A row of WIDE numbers for a tick. */
  at(tick: number): Float64Array
  taken: readonly Taken[]
  outside: ReadonlyMap<number, Outside>
  moments: readonly Told[]
}

const memory = {
  w: null as World | null, game: null as Game<any> | null, s: null as State | null, first: 0, last: -1,
  rows: new Float64Array(0), taken: [] as Taken[], outside: new Map<number, Outside>(), moments: [] as Told[], was: {} as Outside, stale: true,
}
const row = (tick: number): Float64Array => memory.rows.subarray((tick % ROOM) * WIDE, (tick % ROOM) * WIDE + WIDE)

/** Everything is forgotten: somebody else plays, or nobody. */
export function forget(): void {
  Object.assign(memory, { w: null, game: null, s: null, taken: [], outside: new Map(), moments: [], was: {}, stale: true, first: 0, last: -1, rows: new Float64Array(0) })
}
/** Somebody has written into the state who is not one of its rules: a key of the game's own (Game.key), a hand on the page. It is copied at the next tick. */
export function touched(): void {
  memory.stale = true
}

export function remember(w: World, game: Game<any> | null, s: State, keys: Input): void {
  const m = memory
  if (m.s !== s || m.w !== w || s.tick < m.last || s.tick > m.last + 1) {
    const rows = m.rows.length ? m.rows : new Float64Array(ROOM * WIDE)
    Object.assign(m, { w, game, s, rows, taken: [], outside: new Map(), moments: [], was: outsideOf(s), stale: true, first: s.tick, last: s.tick - 1 })
  }
  // The world stood still: the rules of a pause have run, and nobody has written down what they did.
  if (s.tick === m.last) return void (m.stale = true)
  m.last = s.tick
  const { ride, fall } = s
  const r = row(s.tick)
  r[X] = ride.at[0]
  r[Y] = ride.at[1]
  r[Z] = ride.at[2]
  r[DICE] = s.dice
  r[V] = fall ? Math.hypot(fall.him.v[0], fall.him.v[2]) : ride.v
  r[VY] = fall ? fall.him.v[1] : ride.vy
  r[DANGER] = ride.kind === 'wheel' ? ride.danger : 0
  r[AIR] = fall ? 0 : ride.air
  r[HATS] = s.hats.length
  r[FALL] = fall ? 1 + FALLS.indexOf(fall.kind) : 0
  r[SHOWN] = Number(!s.inside && !w.map.places.some((p) => p.covers?.(s)))
  r[DRIVE] = keys.drive ?? 0
  r[LEAN] = keys.lean ?? 0
  r[HANDS] = Number(!!keys.jump) + 2 * Number(!!keys.squeak)
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) if (s.moments[i]!.weight > 1) m.moments.push({ ...s.moments[i]!, hats: s.hats.length })
  while (m.moments.length && m.moments[0]!.tick < s.tick - BACK) m.moments.shift()
  let news: Outside | null = null
  for (const k of OUTSIDE) if (s[k] !== m.was[k]) news = Object.assign(news ?? {}, { [k]: s[k] })
  if (news) {
    Object.assign(m.was, news)
    m.outside.set(s.tick, structuredClone(news))
  }
  // Under a picture that is not the island's nothing can be told, and its climb is half of all there is to copy.
  if (r[SHOWN] && (m.stale || s.tick - (m.taken.at(-1)?.tick ?? -EVERY) >= EVERY)) {
    m.stale = false
    m.taken.push({ tick: s.tick, s: structuredClone(s) })
    // One before the beginning has to stay, or nobody could tell the beginning.
    while (m.taken.length > 1 && m.taken[1]!.tick < s.tick - BACK) m.taken.shift()
    for (const t of m.outside.keys()) if (t < m.taken[0]!.tick) m.outside.delete(t)
  }
}
const outsideOf = (s: State): Outside => Object.fromEntries(OUTSIDE.map((k) => [k, s[k]]))

/** What he remembers now. */
export function tape(): Tape | null {
  const { w, game, last, rows, outside, moments } = memory
  // In the climb no more of them are made: the last ones are older then than what is written down.
  const taken = memory.taken.filter((t) => t.tick > last - ROOM)
  if (!w || !taken.length) return null
  const kept = rows.slice()
  return {
    w, game, from: Math.max(taken[0]!.tick, last - BACK), to: last, at: (tick) => kept.subarray((tick % ROOM) * WIDE, (tick % ROOM) * WIDE + WIDE),
    taken, outside: new Map(outside), moments: [...moments],
  }
}
/** The same, still being written: for whoever only looks at the last ticks. */
export const lately = (): { s: State; first: number; last: number; moments: readonly Told[]; at(tick: number): Float64Array } | null =>
  memory.s && { s: memory.s, first: memory.first, last: memory.last, moments: memory.moments, at: row }

