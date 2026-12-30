import { clamp, dice, smooth } from '../../deadwatch/ending/mesh'
import type { Eye } from '../types'
import { greats, type Great, type What } from './best'
import { AIR, FALL, type Tape } from './memory'
import { cardEye, carded, type Card } from './card'
import type { Reel } from './reel'
import type { Tune } from './reels/tune'
import { choose, letGo, type Kind, type Shot } from './shots'
import { tracked, type Track } from './track'

// From forty seconds to a film: which stretch, which shots, where it is slow. Two to five shots, each cut where something begins. One instant is slow, the best one.

export const FPS = 60
/** Seconds of the card at the end. */
export const CARD = 3.7
/** How slow the best instant is, and how long the film stays there, in seconds. */
const SLOW = 0.3, LONG = 1.25

export interface Film {
  tape: Tape
  track: Track
  great: Great
  /** What else was great in it, in their order. */
  all: Great[]
  shots: Shot[]
  /** For each picture of it the tick of the run, a fraction of one where it is slow; then the card comes, over the last of them. */
  ticks: Float64Array
  /** Where in `ticks` each shot begins. */
  cuts: number[]
  card: Card
  /** Pictures, the card's too. */
  length: number
  /** Which eye a picture has, and which shot. */
  shotAt(n: number): Shot
  eye(n: number, shape: number): Eye
  /** It is several runs one after the other, and knows itself how it is told (reels/told.ts). */
  tell?(): Reel
  /** And then one tune goes through all of them. */
  tune?: Tune
}

/** `brief`: it is meant to be as short as it is, for it is slow, or the joke. */
interface Slot { a: number; b: number; wants: readonly (readonly [Kind, number])[]; brief?: true; /** Its eye does not go after him: no matter how he gets from here to there. */ stands?: true }
const s = (sec: number): number => Math.round(sec * 60)

/** How much there has to be before it and after it. */
const ROOM: Record<What, readonly [before: number, after: number]> = {
  fall: [4.2, 1.6], tip: [4, 1.2], splash: [3.6, 1.4], jump: [3.2, 2.8], cannon: [3.4, 2.6], save: [4.2, 3], hat: [3.8, 3.4], thing: [4, 3.4], ride: [5, 5],
}

/** What there is to be seen, shot by shot, in ticks of the run. */
function slots(g: Great, a: number, b: number): Slot[] {
  const { from, to, at } = g
  const go: Slot['wants'] = [['beside', 1], ['stand', 0.95], ['chase', 0.9], ['face', 0.85]]
  const hold: Slot['wants'] = [['wide', 1.25], ['cheese', 1]]
  switch (g.what) {
    case 'fall': {
      const down = to - from > 110 ? from + Math.min(s(3), (to - from) * 0.6) : to - 20
      return [
        { a, b: from + 3, wants: go },
        // He hangs there and knows it.
        { a: from + 3, b: from + 28, wants: [['look', 1.4], ['face', 0.8]], brief: true },
        { a: from + 28, b: down, wants: [['below', 1.2], ['arc', 1], ['wide', 0.9]] },
        { a: down, b, wants: hold },
      ]
    }
    case 'tip':
      // Out of his car, and a good way through the air.
      if (g.name === 'thrown' && to - from > s(0.9)) return [
        { a, b: from + 3, wants: go },
        { a: from + 3, b: from + 26, wants: [['look', 1.4], ['face', 0.8]], brief: true },
        { a: from + 26, b: to - 6, wants: [['arc', 1.2], ['beside', 1.1], ['below', 1]] },
        { a: to - 6, b, wants: [['face', 1.1], ['stand', 1.1], ['wide', 1]] },
      ]
      return [
        { a, b: from - s(1.3), wants: go },
        { a: from - s(1.3), b: from + s(0.55), wants: [['face', 1.2], ['stand', 1], ['beside', 0.9]] },
        { a: from + s(0.55), b, wants: [['cheese', 1.2], ['wide', 1.05]] },
      ]
    case 'splash':
      return [
        { a, b: from - s(0.9), wants: go },
        { a: from - s(0.9), b: at + s(0.9), wants: [['stand', 1.1], ['arc', 1.1], ['below', 0.9], ['beside', 0.9]] },
        // It floats, and he does not.
        { a: at + s(0.9), b, wants: [['cheese', 1.4], ['wide', 0.9]] },
      ]
    case 'jump':
      return [
        { a, b: from - s(0.35), wants: [['chase', 1.05], ['beside', 0.95], ['face', 0.9], ['stand', 0.8]] },
        { a: from - s(0.35), b: to - s(0.12), wants: [['arc', 1.3], ['below', 0.9], ['beside', 0.8]] },
        { a: to - s(0.12), b, wants: [['face', 1.05], ['stand', 1], ['wide', 0.9]] },
      ]
    case 'cannon': {
      // Up there as long as it lasts, and down here in time to see him come.
      const down = Math.max(s(1), Math.min(s(2.6), to - at - s(1.4))), up = Math.max(from + s(1.2), at - s(0.7))
      return [
        // Loaded, a second of nothing, and off: that second is the joke, and one sees it from outside.
        { a, b: from - s(0.95), wants: [['stand', 1.1], ['face', 1], ['beside', 0.8]] },
        { a: from - s(0.95), b: from + s(0.45), wants: [['still', 1.3]], stands: true },
        // The cheese first, and he after it.
        { a: from + s(0.45), b: up, wants: [['pair', 1.35], ['chase', 1], ['arc', 0.9]] },
        { a: up, b: at + down, wants: [['face', 1.2], ['round', 1.1], ['beside', 1]] },
        { a: at + down, b, wants: [['below', 1.15], ['stand', 1], ['wide', 1]] },
      ]
    }
    case 'save':
      return [
        { a, b: from - s(0.25), wants: go },
        { a: from - s(0.25), b: to + s(0.35), wants: [['face', 1.3], ['stand', 0.9], ['beside', 0.8]] },
        { a: to + s(0.35), b, wants: [['beside', 1], ['wide', 1], ['chase', 0.9]] },
      ]
    case 'hat':
      return [
        { a, b: from - s(0.4), wants: [['stand', 1], ['chase', 1], ['beside', 0.95]] },
        { a: from - s(0.4), b: at + s(1.5), wants: [['round', 1.35], ['face', 1.1], ['stand', 0.8]] },
        { a: at + s(1.5), b, wants: [['wide', 1.1], ['beside', 1], ['chase', 0.8]] },
      ]
    case 'thing':
      // In the black room one sees it only from where he saw it.
      if (g.name === 'paw-off') return [{ a, b, wants: [['own', 9]] }]
      // Rolled over, and as flat as paper on the road until he pops up again, 60 ticks before `to`: one stays with him. Once round with the ball he goes first, or it
      // leaves him lying at once (places/heap/ball.ts), and is up the sooner.
      if (g.name === 'flat') {
        const pops = to - 62, lies = at + (pops - at < s(2) ? s(0.55) : s(1.05))
        return [
          { a, b: from - s(0.2), wants: go },
          { a: from - s(0.2), b: lies, wants: [['stand', 1.1], ['arc', 1], ['beside', 1]] },
          { a: lies, b: pops, wants: [['over', 1.4], ['face', 0.8]], brief: true },
          { a: pops, b, wants: [['stand', 1.2], ['face', 1.2], ['beside', 1.1], ['wide', 0.5]] },
        ]
      }
      return [
        { a, b: from - s(0.4), wants: go },
        { a: from - s(0.4), b: at + s(1.2), wants: [['stand', 1.1], ['arc', 0.95], ['beside', 0.95], ['face', 0.9]] },
        { a: at + s(1.2), b, wants: [['wide', 1.1], ['face', 1], ['beside', 0.8]] },
      ]
    case 'ride': {
      const [u, v] = [a + (b - a) * 0.36, a + (b - a) * 0.68].map(Math.round) as [number, number]
      return [
        { a, b: u, wants: [['face', 1.2], ['stand', 1]] },
        { a: u, b: v, wants: [['beside', 1.2], ['chase', 1]] },
        { a: v, b, wants: [['wide', 1.3]] },
      ]
    }
  }
}

/** The longest a shot may be before it is two, and the shortest it may be at all. */
const MOST = s(4), LEAST = s(0.75)
function tidied(list: Slot[], a: number, b: number, jumps: readonly number[]): Slot[] {
  let out = list.map((x) => ({ ...x, a: Math.max(a, Math.round(x.a)), b: Math.min(b, Math.round(x.b)) })).filter((x) => x.b > x.a)
  // Where he was suddenly somewhere else there is a cut in any case.
  out = out.flatMap((x) => {
    const at = x.stands ? [] : jumps.filter((j) => j > x.a && j < x.b)
    return [x.a, ...at].map((from, i) => ({ ...x, a: from, b: at[i] ?? x.b }))
  })
  for (let i = 0; i < out.length; i++) {
    const x = out[i]!
    if (x.b - x.a >= LEAST || x.brief || out.length === 1 || jumps.includes(x.a) || (jumps.includes(x.b) && !i)) continue
    if (i) out[i - 1]!.b = x.b
    else out[1]!.a = x.a
    out.splice(i--, 1)
  }
  return out.flatMap((x, i) => {
    if (x.b - x.a <= MOST || i === out.length - 1) return [x]
    const mid = Math.round(x.a + (x.b - x.a) * 0.52)
    return [{ ...x, b: mid }, { ...x, a: mid }]
  })
}

/** Which one it is about: the greatest, but rather one that has just been. */
function pick(tape: Tape, skip: number): { great: Great; all: Great[] } {
  const first = Math.min(tape.from + s(1.5), tape.to), all = greats(tape, first, tape.to)
  const how = (g: Great): number => g.worth * (0.62 + 0.38 * Math.exp(-(tape.to - g.at) / s(16)))
  const best = [...all].sort((x, y) => how(y) - how(x))
  const great = best[skip % Math.max(1, Math.min(best.length, 3))]
  if (great && great.worth > 1.9) return { great, all }
  // Nothing much: the last ten seconds, for he looks good in them.
  const at = Math.max(tape.from, tape.to - s(5))
  return { great: { what: 'ride', at, from: at, to: at, worth: 0.5 }, all }
}

/** `n`: which cut of it, 0 the first. It yields often. */
export function* cutFilm(tape: Tape, n = 0): Generator<void, Film, void> {
  // The third cut is about something else, if there was something else.
  const { great, all } = pick(tape, n % 3 === 2 ? 1 : 0)
  const [before, after] = ROOM[great.what]
  let a = Math.max(tape.from, great.from - s(before)), b = Math.min(tape.to, Math.max(great.to, great.at) + s(after))
  // At least so much is worth a film, and more than this nobody watches.
  if (b - a < s(8)) a = Math.max(tape.from, b - s(8))
  if (b - a < s(8)) b = Math.min(tape.to, a + s(8))
  if (b - a > s(15)) b = a + s(15)
  // It begins when he is up again from the fall before, and ends before the next one.
  const falls = (t: number): boolean => tape.at(t)[FALL]! > 0
  for (let t = a; t < great.from - s(1.5); t++) if (falls(t) && !falls(t + 1)) a = t + s(0.3)
  for (let t = Math.max(great.to, great.at) + s(1); t < b; t++) if (falls(t)) b = t
  // Up from the road again, there is no more to it.
  if (great.name === 'flat') b = Math.min(b, great.to + s(0.7))
  // It ends with him on the ground, if that is near.
  for (let t = b; t > Math.max(great.to + s(0.5), b - s(1)); t--) if (!tape.at(t)[AIR]) {
    b = t
    break
  }
  const track = yield* tracked(tape, a, b)
  const own = { ...tape, taken: [{ tick: a, s: track.first }, ...tape.taken.filter((x) => x.tick > a)] }
  const jumps = track.jumps.map((j) => j + a)
  const shots: Shot[] = []
  const taste = (what: string): number => {
    let h = 7 + n * 101
    for (const c of what) h = (h * 31 + c.charCodeAt(0)) % 100003
    return n ? dice(h) * 1.5 : dice(h) * 0.25
  }
  // Every other cut takes what the one before it would rather not have taken.
  const list = slots(great, a, b).map((x) => (n % 2 ? { ...x, wants: x.wants.map(([kind, wish], i) => [kind, i ? wish : wish - 0.5] as const) } : x))
  for (const x of tidied(list, a, b, jumps)) shots.push(yield* choose(track, tape.w, x.wants, x.a - a, x.b - a, great.at - a, shots, taste))
  letGo()
  return yield* timed({ tape: own, track, great, all: all.filter((g) => g.at >= a && g.at <= b), shots }, a, b)
}

/** From ticks to pictures: slow at the best instant, and at its end it comes to rest. */
function* timed(f: Pick<Film, 'tape' | 'track' | 'great' | 'all' | 'shots'>, a: number, b: number): Generator<void, Film, void> {
  const { great, shots } = f
  const ticks: number[] = []
  // So many ticks fit into LONG seconds of film, a little more of them after it than before.
  const half = (LONG * 60 * SLOW) / 2, mid = great.at + half * 0.25, soft = 7
  const slow = great.what === 'ride' ? 0 : 1
  const speed = (t: number): number => 1 - slow * (1 - SLOW) * smooth(clamp((half + soft - Math.abs(t - mid)) / soft))
  // It rolls out: the last half second takes twice as long.
  const rest = s(0.5)
  let t = a
  while (t < b) {
    ticks.push(t)
    const v = Math.min(speed(t), Math.max(0.12, Math.min(1, (b - t) / rest)))
    t += v
    // Back at full speed it falls into step again: between two ticks there is no picture as good as one of them.
    if (v === 1) t = Math.round(t)
  }
  const cuts = shots.map((x) => ticks.findIndex((k) => k - a >= x.a))
  const shotAt = (n: number): Shot => {
    let i = shots.length - 1
    while (i > 0 && (cuts[i]! < 0 || n < cuts[i]!)) i--
    return shots[i]!
  }
  const all = Float64Array.from(ticks)
  const card = yield* carded(f.tape.w, f.tape.game, f.track.last, great)
  return {
    ...f, card, ticks: all, cuts, length: all.length + Math.round(CARD * FPS), shotAt,
    eye(n, shape) {
      if (n >= all.length) return cardEye(card, n - all.length, shape)
      return shotAt(n).eye(all[n]! - a, shape)
    },
  }
}
