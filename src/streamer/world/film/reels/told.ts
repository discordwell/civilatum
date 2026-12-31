import { start as pageStart } from '../../../cheese/film'
import type { Film } from '../cut'
import { carded, cardEye, type Card } from '../card'
import { forget, remember, tape, type Tape } from '../memory'
import { reel, type Reel } from '../reel'
import type { Tune } from './tune'
import { replay } from '../replay'
import { tracked, type Track } from '../track'
import { upright } from './eyes'
import { create, step } from '../../ride/engine'
import { eyeOf } from '../../ride/eye'
import type { Eye, Game, Input, Painter, Spot, State, World } from '../../types'

// A film that somebody directs: runs played on purpose, by keys alone, and stretches of them, each seen from a place that was chosen for it. Nothing in it but what the game does with
// these keys, a tick for a picture: it is never slower or faster than the game is.

/** He does something: where he begins, what he has on his head, and his keys. */
export interface Run {
  /** A spot of the map, `page` for where the page of the game begins (cheese/film.ts), or a point and the way he looks, in degrees. */
  at: string | readonly [x: number, z: number, yaw: number, y?: number]
  hats?: readonly string[]
  seed?: number
  /** What his last playtest has left him (games/bigCheese/rules.ts `Kept`), and which playtest it is. */
  kept?: object
  level?: number
  /** games/index.ts; Big Cheese, if it says nothing. */
  play?: string
  /** What a player may have come to before it begins: the hour, how fast he is, a hat that lies elsewhere. */
  set?(s: State, w: World): void
  /** Ticks. */
  long: number
  /** What the film is about, by its moments and their ticks. The island and the ride go on changing under it: when one of these is no longer there, or no longer then, the film says so and is
   * not made, for the same keys have become another run. */
  meets: readonly (readonly [kind: string, tick: number])[]
  /** Called once a run; then for each tick. */
  keys(w: World): (s: State, i: number) => Input
}
/** A picture between two cuts. */
export interface Take {
  run: string
  /** Ticks of its run: the first it shows, and the one after its last. */
  from: number
  to: number
  /** `t` counts from `from`. `shape`: how much wider than high the picture is. Nobody's words or bubbles are in it, unless it says how near they have to be (`Eye.talk`).
   * Left out: what whoever plays it sees, for the best of the island has been given an eye by its builder; but in the climb of the wastebasket each take needs one of its own. */
  eye?(t: number, k: Track, shape: number, w: World): Eye
}
export interface Directed {
  name: string
  runs: Readonly<Record<string, Run>>
  takes: readonly Take[]
  /** The address at its end. */
  card?: boolean
  /** One tune through all of it, and at which of its takes everybody comes in. */
  tune?: Omit<Tune, 'glad'> & { glad: readonly number[] }
}

/** Pictures of the card of C (card.ts), from the one in which he comes down on the title to the one in which the address has been read. */
const CARD = { from: 50, to: 160 }

/** Takes of one run that follow each other in time: whoever hears it hears one run (noise/ear.ts), and it is told once. */
interface Part { film: Film; /** Which picture of the whole its first one would be, and which is the first of it that one sees. */ at: number; from: number }

export const spotOf = (w: World, { at }: Pick<Run, 'at'>): Spot => {
  if (at === 'page') return pageStart(w, 16 / 9)
  if (typeof at === 'string') {
    if (!w.spots[at]) throw new Error(`There is no spot called ${at}.`)
    return w.spots[at]
  }
  const [x, z, yaw, y] = at
  return { at: [x, y ?? w.land.half, z], yaw: (yaw * Math.PI) / 180 }
}

/** So many ticks sooner or later nobody sees. */
const NEAR = 4
/** What of `meets` did not come, or not then: in words. */
function misses({ meets }: Run, came: readonly { kind: string; tick: number }[]): string[] {
  return meets.filter(([kind, tick]) => !came.some((m) => m.kind === kind && Math.abs(m.tick - tick) <= NEAR)).map(([kind, tick]) => {
    const [next] = came.filter((m) => m.kind === kind).sort((a, b) => Math.abs(a.tick - tick) - Math.abs(b.tick - tick))
    return `no "${kind}" at tick ${tick} (${next ? `the nearest is at ${next.tick}` : 'and none at all'})`
  })
}
/** He plays it, at once. `each`: for whoever wants to see how it goes. */
export function played(run: Run, w: World, game: Game<any>, each?: (s: State, i: number) => void): Tape {
  forget()
  const s = create(w, { ride: game.ride, seed: run.seed ?? 3, at: spotOf(w, run), found: run.hats })
  s.led = 'road'
  s.game = game.begin(s, w, run.level ?? 0, run.kept)
  run.set?.(s, w)
  const keys = run.keys(w), came: { kind: string; tick: number }[] = []
  for (let i = 0; i < run.long; i++) {
    const k = keys(s, i), input = game.input?.(s.game, s, w, k) ?? k
    if (!game.holds?.(s.game, s)) step(w, s, input)
    game.step(s.game, s, w, input)
    remember(w, game, s, k, true)
    for (let k = s.moments.length - 1; k >= 0 && s.moments[k]!.tick === s.tick; k--) came.push({ kind: s.moments[k]!.kind, tick: s.tick })
    each?.(s, i)
  }
  const t = tape(), wrong = misses(run, came)
  forget()
  if (wrong.length && !each) throw new Error(`the same keys have become another run: ${wrong.join(', ')}. Something under it has changed; look with reels.check.ts, and play it anew.`)
  if (!t || t.old) throw new Error('Nothing of this run can be told: he has gone where the island has no picture of its own.')
  return t
}

/** What whoever plays it on a telephone sees, tick by tick; the wide one is in the track (`own`). */
const TALL = 9 / 16
function* onPhone(t: Tape, from: number, to: number): Generator<void, Eye[], void> {
  const r = replay(t, from), out: Eye[] = []
  for (;;) {
    out.push(eyeOf(t.w, r.s, TALL, 'film', t.game?.eye && ((e) => t.game!.eye!(r.s.game, r.s, t.w, e, TALL))))
    if (r.s.tick >= to || !r.next()) return out
    if (out.length % 12 === 0) yield
  }
}

const none = { what: 'ride', at: 0, from: 0, to: 0, worth: 0 } as const
/** So many ticks before a cut are played and drawn for nobody: what he has left behind by then, tracks, dust, a hole in his shape, lives beside the state and comes of being drawn (fx/). */
const LEAD = 300
const NOBODY: Painter = { draw: () => null, dispose() {} }
/** Runs one after the other follow each other in time as if they were one: so many ticks lie between them. */
const APART = 1e5

/** Plays its runs, and puts its takes one after the other. It yields as it goes. */
export function* directed(d: Directed, island: (play: string) => { w: World; game: Game<any> }): Generator<void, Film, void> {
  const tapes = new Map<string, Tape>()
  const worldOf = (r: Run): ReturnType<typeof island> => island(r.play ?? 'bigCheese')
  for (const [id, run] of Object.entries(d.runs)) {
    if (!d.takes.some((t) => t.run === id)) continue
    const { w, game } = worldOf(run)
    try {
      tapes.set(id, played(run, w, game))
    } catch (e) {
      throw new Error(`${d.name}, ${id}: ${(e as Error).message}`)
    }
    yield
  }
  const parts: Part[] = [], cuts: number[] = [], all: number[] = []
  let last: State | null = null
  for (const take of d.takes) {
    const t = tapes.get(take.run)
    if (!t) throw new Error(`${d.name}: there is no run called ${take.run}.`)
    if (take.from < t.from || take.to - 1 > t.to || take.to <= take.from) throw new Error(`${d.name}: ${take.run} can be told from ${t.from} to ${t.to}, and not from ${take.from} to ${take.to}.`)
    const track = yield* tracked(t, take.from, take.to - 1)
    // Told from here it is not what was played: then something is remembered outside of the state.
    if (!track.true) throw new Error(`${d.name}: ${take.run} is not told again as it was played.`)
    last = track.last
    const tall = take.eye ? [] : yield* onPhone(t, take.from, take.to - 1), his = (i: number, all: readonly Eye[]): Eye => all[Math.min(all.length - 1, Math.floor(i))]!
    const seen = (i: number, shape: number): Eye => ({ talk: 0, ...(take.eye ? take.eye(Math.max(0, i), track, shape, t.w) : his(Math.max(0, i), upright(shape) ? tall : track.own)) })
    const ticksOf = (from: number): Float64Array => Float64Array.from({ length: take.to - from }, (_, i) => from + i)
    const before = parts.at(-1), at = all.length
    cuts.push(at)
    for (let tick = take.from; tick < take.to; tick++) all.push(tick + APART * cuts.length)
    if (before && before.film.tape === t && before.film.ticks.at(-1)! === take.from - 1) {
      const { film } = before, was = film.ticks.length, eye = film.eye
      Object.assign(film, { ticks: Float64Array.from([...film.ticks, ...ticksOf(take.from)]), cuts: [...film.cuts, was], eye: (i: number, shape: number) => (i < was ? eye(i, shape) : seen(i - was, shape)) })
    } else {
      const lead = Math.min(LEAD, take.from - t.from), ticks = ticksOf(take.from - lead)
      const film: Film = { tape: t, track: { ...track, from: take.from - lead, lit: {} }, great: none, all: [], shots: [], ticks, cuts: [lead], card: null as unknown as Card, length: ticks.length, shotAt: () => null as never, eye: (i, shape) => seen(i - lead, shape) }
      parts.push({ at: at - lead, from: at, film })
    }
    yield
  }
  const end = parts.at(-1)!.film, ticks = Float64Array.from(all), card = yield* carded(end.tape.w, end.tape.game, last!, null)
  for (const { film } of parts) {
    const { eye, ticks: { length } } = film
    Object.assign(film, { card, eye: (i: number, shape: number) => (i < length ? eye(i, shape) : cardEye(card, i - length, shape)) })
  }
  /** Picture `n` of all of it: in which part, and which one it is there. */
  const within = (n: number): [part: number, n: number] => {
    const on = Math.min(n, ticks.length - 1), k = parts.filter((p) => p.from <= on).length - 1, { at, film } = parts[k]!
    return [k, n < ticks.length ? n - at : film.ticks.length + CARD.from + n - ticks.length]
  }
  return {
    ...end, ticks, cuts, card, ...(d.tune && { tune: { ...d.tune, glad: d.tune.glad.map((i) => cuts[i]!) } }), length: ticks.length + (d.card === false ? 0 : CARD.to - CARD.from),
    eye(n, shape) {
      const [k, i] = within(n)
      return parts[k]!.film.eye(i, shape)
    },
    tell() {
      const reels: { r: Reel; last: number }[] = []
      const at = <T>(n: number, does: (r: Reel, i: number, me: { last: number }) => T): T => {
        const [k, i] = within(n), me = (reels[k] ??= { r: reel(parts[k]!.film), last: -1 })
        return does(me.r, i, me)
      }
      return {
        to: (n) => at(n, (r, i) => r.to(i)),
        heard: (n) => at(n, (r, i) => r.heard(i)),
        draw: (painter, n, width, height, how) => at(n, (r, i, me) => {
          for (let k = Math.max(me.last > i ? 0 : me.last + 1, i - LEAD); k < i; k++) r.draw(NOBODY, k, width, height)
          me.last = i
          return r.draw(painter, i, width, height, how)
        }),
      }
    },
  }
}
