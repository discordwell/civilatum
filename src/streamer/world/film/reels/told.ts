import type { Film } from '../cut'
import { carded, cardEye, type Card } from '../card'
import { forget, remember, tape, type Tape } from '../memory'
import { reel, type Reel } from '../reel'
import { tracked, type Track } from '../track'
import { create, step } from '../../ride/engine'
import type { Eye, Game, Input, Spot, State, World } from '../../types'

// A film that somebody directs: runs played on purpose, by keys alone, and stretches of them, each seen from a place that was chosen for it. Nothing in it but what the game does with
// these keys, a tick for a picture: it is never slower or faster than the game is.

/** He does something: where he begins, what he has on his head, and his keys. */
export interface Run {
  /** A spot of the map, or a point and the way he looks, in degrees. */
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
  /** Called once a run; then for each tick. */
  keys(w: World): (s: State, i: number) => Input
}
/** A picture between two cuts. */
export interface Take {
  run: string
  /** Ticks of its run: the first it shows, and the one after its last. */
  from: number
  to: number
  /** `t` counts from `from`. `shape`: how much wider than high the picture is. Nobody's words or bubbles are in it, unless it says how near they have to be (`Eye.talk`). */
  eye(t: number, k: Track, shape: number, w: World): Eye
}
export interface Directed {
  name: string
  runs: Readonly<Record<string, Run>>
  takes: readonly Take[]
  /** The address at its end. */
  card?: boolean
}

/** Pictures of the card of C (card.ts), from the one in which he comes down on the title to the one in which the address has been read. */
const CARD = { from: 50, to: 134 }

/** Takes of one run that follow each other in time: whoever hears it hears one run (noise/ear.ts), and it is told once. */
interface Part { film: Film; at: number }

export const spotOf = (w: World, { at }: Pick<Run, 'at'>): Spot => {
  if (typeof at === 'string') {
    if (!w.spots[at]) throw new Error(`There is no spot called ${at}.`)
    return w.spots[at]
  }
  const [x, z, yaw, y] = at
  return { at: [x, y ?? w.land.half, z], yaw: (yaw * Math.PI) / 180 }
}

/** He plays it, at once. `each`: for whoever wants to see how it goes. */
export function played(run: Run, w: World, game: Game<any>, each?: (s: State, i: number) => void): Tape {
  forget()
  const s = create(w, { ride: game.ride, seed: run.seed ?? 3, at: spotOf(w, run), found: run.hats })
  s.game = game.begin(s, w, run.level ?? 0, run.kept)
  run.set?.(s, w)
  const keys = run.keys(w)
  for (let i = 0; i < run.long; i++) {
    const k = keys(s, i), input = game.input?.(s.game, s, w, k) ?? k
    if (!game.holds?.(s.game, s)) step(w, s, input)
    game.step(s.game, s, w, input)
    remember(w, game, s, k)
    each?.(s, i)
  }
  const t = tape()
  forget()
  if (!t || t.old) throw new Error('Nothing of this run can be told: he has gone where the island has no picture of its own.')
  return t
}

const none = { what: 'ride', at: 0, from: 0, to: 0, worth: 0 } as const
/** Runs one after the other follow each other in time as if they were one: so many ticks lie between them. */
const APART = 1e5

/** Plays its runs, and puts its takes one after the other. It yields as it goes. */
export function* directed(d: Directed, island: (play: string) => { w: World; game: Game<any> }): Generator<void, Film, void> {
  const tapes = new Map<string, Tape>()
  const worldOf = (r: Run): ReturnType<typeof island> => island(r.play ?? 'bigCheese')
  for (const [id, run] of Object.entries(d.runs)) {
    if (!d.takes.some((t) => t.run === id)) continue
    const { w, game } = worldOf(run)
    tapes.set(id, played(run, w, game))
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
    const n = take.to - take.from, ticks = Float64Array.from({ length: n }, (_, i) => take.from + i)
    const before = parts.at(-1), at = all.length
    const seen = (i: number, shape: number): Eye => ({ talk: 0, ...take.eye(i, track, shape, t.w) })
    cuts.push(at)
    for (const tick of ticks) all.push(tick + APART * cuts.length)
    if (before && before.film.tape === t && before.film.ticks.at(-1)! < take.from) {
      const { film } = before, was = film.ticks.length, eye = film.eye
      Object.assign(film, { ticks: Float64Array.from([...film.ticks, ...ticks]), cuts: [...film.cuts, was], eye: (i: number, shape: number) => (i < was ? eye(i, shape) : seen(i - was, shape)) })
    } else parts.push({ at, film: { tape: t, track, great: none, all: [], shots: [], ticks, cuts: [0], card: null as unknown as Card, length: n, shotAt: () => null as never, eye: seen } })
    yield
  }
  const end = parts.at(-1)!.film, ticks = Float64Array.from(all), card = yield* carded(end.tape.w, end.tape.game, last!, none)
  for (const { film } of parts) {
    const { eye, ticks: { length } } = film
    Object.assign(film, { card, eye: (i: number, shape: number) => (i < length ? eye(i, shape) : cardEye(card, i - length, shape)) })
  }
  /** Picture `n` of all of it: in which part, and which one it is there. */
  const within = (n: number): [part: number, n: number] => {
    const on = Math.min(n, ticks.length - 1), k = parts.filter((p) => p.at <= on).length - 1, { at, film } = parts[k]!
    return [k, n < ticks.length ? n - at : film.ticks.length + CARD.from + n - ticks.length]
  }
  return {
    ...end, ticks, cuts, card, length: ticks.length + (d.card === false ? 0 : CARD.to - CARD.from),
    eye(n, shape) {
      const [k, i] = within(n)
      return parts[k]!.film.eye(i, shape)
    },
    tell() {
      const reels: Reel[] = []
      const at = <T>(n: number, does: (r: Reel, i: number) => T): T => {
        const [k, i] = within(n)
        return does((reels[k] ??= reel(parts[k]!.film)), i)
      }
      return {
        to: (n) => at(n, (r, i) => r.to(i)),
        heard: (n) => at(n, (r, i) => r.heard(i)),
        draw: (painter, n, width, height, how) => at(n, (r, i) => r.draw(painter, i, width, height, how)),
      }
    },
  }
}
