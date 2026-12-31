import { clamp, dice, smooth } from '../../deadwatch/ending/mesh'
import type { Eye } from '../types'
import { apart, liked, MUCH, told, type Great, type What } from './best'
import { AIR, FALL, Y, type Tape } from './memory'
import { cardEye, carded, tells, type Card } from './card'
import type { Reel } from './reel'
import type { Tune } from './reels/tune'
import { choose, letGo, type Kind, type Shot } from './shots'
import { STANDS, tracked, type Track } from './track'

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

/** `brief`: it is meant to be as short as it is, for it is slow, or the joke. `holds`: the last one, and as long as it is: he has fallen, and the picture stays. */
interface Slot { a: number; b: number; wants: Wants; brief?: true; holds?: true; /** Its eye does not go after him: no matter how he gets from here to there. */ stands?: true }
type Wants = readonly (readonly [Kind, number])[]
const s = (sec: number): number => Math.round(sec * 60)

/** How much there has to be before it and after it. */
const ROOM: Record<What, readonly [before: number, after: number]> = {
  fall: [4.2, 0.7], tip: [4, 1.2], splash: [3.6, 1.4], jump: [3.2, 2.8], cannon: [3.4, 2.6], save: [4.2, 3], hat: [3.8, 3.4], thing: [4, 3.4], ride: [5, 5],
}

/** So long he has to have been in the water before the film leaves some of that out. */
const OUT = s(3)
/** What there is to be seen, shot by shot, in ticks of the run. */
function slots(g: Great, a: number, b: number, wet: number): Slot[] {
  const { from, to, at } = g
  const go: Wants = [['beside', 1], ['stand', 0.95], ['chase', 0.9], ['face', 0.85]]
  const hold: Wants = [['wide', 1.25], ['cheese', 1]]
  switch (g.what) {
    case 'fall': {
      const down = to - from > 110 ? from + Math.min(s(3), (to - from) * 0.6) : to - 20
      return [
        { a, b: from + 3, wants: go },
        // He hangs there and knows it.
        { a: from + 3, b: from + 28, wants: [['look', 1.4], ['face', 0.8]], brief: true },
        { a: from + 28, b: down, wants: [['below', 1.2], ['down', 1.15], ['arc', 1], ['wide', 0.6]] },
        // He lies there, and beside him sits whoever has seen it; from far away that is a dot.
        { a: down, b, wants: [['cheese', 1.35], ['wide', 0.9]], holds: true },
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
        { a: from + s(0.55), b, wants: [['cheese', 1.2], ['wide', 1.05]], holds: true },
      ]
    case 'splash': {
      const goes: Wants = [['stand', 1.1], ['arc', 1.1], ['below', 0.9], ['beside', 0.9]]
      // It floats, and he does not.
      const floats: Slot = { a: at + s(0.9), b, wants: [['cheese', 1.4], ['wide', 0.9]], holds: true }
      // He has rolled off the land and gone on as if nothing were: that he did, one has to see, but not all of the way out.
      if (wet && from - wet > OUT) return [{ a, b: wet + s(0.7), wants: [['stand', 1.15], ['beside', 1.05], ['chase', 0.9], ['arc', 0.9]] }, { a: from - s(1.7), b: floats.a, wants: goes }, floats]
      return [{ a, b: from - s(0.9), wants: go }, { a: from - s(0.9), b: floats.a, wants: goes }, floats]
    }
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
        { a: at + down, b, wants: [['below', 1.15], ['stand', 1], ['wide', 1]], holds: true },
      ]
    }
    case 'save':
      return [
        { a, b: from - s(0.25), wants: go },
        { a: from - s(0.25), b: to + s(0.35), wants: [['face', 1.3], ['stand', 0.9], ['beside', 0.8]] },
        { a: to + s(0.35), b, wants: [['beside', 1.1], ['wide', 0.85], ['chase', 0.9]] },
      ]
    case 'hat':
      return [
        { a, b: from - s(0.4), wants: [['stand', 1], ['chase', 1], ['beside', 0.95]] },
        { a: from - s(0.4), b: at + s(1.5), wants: [['round', 1.35], ['face', 1.1], ['stand', 0.8]] },
        // It ends near him: from far away a hat is a dot.
        { a: at + s(1.5), b, wants: [['beside', 1.15], ['face', 1.1], ['wide', 0.85], ['chase', 0.8]] },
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
      // By his paws, from the edge: first how deep it is, then his face, and when he is up again one breathes out.
      if (g.name === 'hang') return [
        { a, b: from - s(0.35), wants: go },
        { a: from - s(0.35), b: at + 4, wants: [['arc', 1.2], ['stand', 1.1], ['wide', 0.9]] },
        { a: at + 4, b: to - s(0.55), wants: [['look', 1.4], ['own', 1.6], ['wide', 0.8]], brief: true },
        { a: to - s(0.55), b, wants: [['stand', 1.1], ['beside', 1], ['wide', 1]] },
      ]
      return [
        { a, b: from - s(0.4), wants: go },
        { a: from - s(0.4), b: at + s(1.2), wants: [['stand', 1.1], ['arc', 0.95], ['beside', 0.95], ['face', 0.9]] },
        { a: at + s(1.2), b, wants: [['face', 1.1], ['beside', 1.05], ['wide', 0.85]] },
      ]
    case 'ride': {
      // He has only just begun: his face, and there he goes.
      if (b - a < s(5)) return [{ a, b: (a + b) / 2, wants: [['face', 1.2], ['stand', 1]] }, { a: (a + b) / 2, b, wants: [['beside', 1.2], ['stand', 1.1], ['chase', 1]] }]
      // Small on the large island for a moment only: he comes near again, and past.
      const [u, v, w] = [0.3, 0.57, 0.76].map((k) => Math.round(a + (b - a) * k)) as [number, number, number]
      return [
        { a, b: u, wants: [['face', 1.2], ['stand', 1]] },
        { a: u, b: v, wants: [['beside', 1.2], ['chase', 1]] },
        { a: v, b: w, wants: [['wide', 1.3]] },
        { a: w, b, wants: [['stand', 1.3], ['face', 1.1], ['beside', 0.9], ['chase', 0.9]] },
      ]
    }
  }
}

/** The longest a shot may be before it is two, the last one before it is; the shortest it may be at all, and the last one. */
const MOST = s(4), TAIL = s(2.6), LEAST = s(0.75), LAST = s(1.1)
/** After a last look from far away one comes near once more: it ends with him. */
const NEAR: Wants = [['face', 1.2], ['stand', 1.15], ['beside', 1]]
function tidied(list: Slot[], a: number, b: number, jumps: readonly number[]): Slot[] {
  let out = list.map((x) => ({ ...x, a: Math.max(a, Math.round(x.a)), b: Math.min(b, Math.round(x.b)) })).filter((x) => x.b > x.a)
  // Where he was suddenly somewhere else there is a cut in any case.
  out = out.flatMap((x) => {
    const at = x.stands ? [] : jumps.filter((j) => j > x.a && j < x.b)
    return [x.a, ...at].map((from, i) => ({ ...x, a: from, b: at[i] ?? x.b }))
  })
  // He has asked for it as it happened, and there is hardly any of it: then the shot before it is shorter, for this is what it is about.
  const [last, before] = [out.at(-1), out.at(-2)]
  if (last && before && !last.brief && last.b - last.a < LAST && before.b === last.a && last.b - before.a > LAST + LEAST) before.b = last.a = last.b - LAST
  for (let i = 0; i < out.length; i++) {
    const x = out[i]!
    if (x.b - x.a >= LEAST || x.brief || out.length === 1 || jumps.includes(x.a) || (jumps.includes(x.b) && !i)) continue
    if (i) out[i - 1]!.b = x.b
    else out[1]!.a = x.a
    out.splice(i--, 1)
  }
  return out.flatMap((x, i) => {
    const end = i === out.length - 1
    if (x.b - x.a <= (end ? TAIL : MOST) || (end && x.holds)) return [x]
    const mid = Math.round(x.a + (x.b - x.a) * 0.52)
    return [{ ...x, b: mid }, { ...x, a: mid, ...(end ? { wants: NEAR } : null) }]
  })
}

/** Which one it is about. `other`: about something else, if there was something else. */
function pick(tape: Tape, other: boolean): { great: Great; all: Great[] } {
  const all = told(tape), best = all.filter((g) => g.worth > MUCH).sort((x, y) => liked(y, tape.to) - liked(x, tape.to)), top = tape.about ?? best[0]
  const great = (other && top && best.find((g) => apart(g, top))) || top
  if (great) return { great, all }
  // Nothing much: the last ten seconds, for he looks good in them; and if there is a word for something small in them, that.
  const at = Math.max(tape.from, tape.to - s(5))
  // (A race that has begun goes on until somebody has won it.)
  const last = all.filter(tells).at(-1), { name, which, small } = last && (last.name === 'race-go' || last.at > tape.to - s(10)) ? last : {} as Partial<Great>
  return { great: { what: 'ride', at, from: at, to: at, worth: 0.5, name, which, small }, all }
}

/** The tick at which he rolled into the water in which he now goes under: his cheese carries him a good way out. 0 if it is too long ago, or he never was on land. */
function wetAt({ w, at, from }: Tape, under: number): number {
  const { sea } = w.map, least = Math.max(from, under - s(14))
  if (sea === null) return 0
  let wet = under
  // A wave may lift him out for a moment.
  for (let t = under; t > least && wet - t < 30; t--) if (at(t)[Y]! < sea) wet = t
  return wet > least + s(1) && wet < under ? wet : 0
}

/** What one has seen in each cut of a tape so far, and of which moment. */
const cuts = new WeakMap<Tape, { at: number; shots: Pick<Shot, 'kind' | 'a' | 'b'>[] }[]>()
/** So much less one likes to see something the same way again; and what else there is for that. */
const AGAIN = 0.55, MORE: Wants = [['beside', 0.8], ['stand', 0.8], ['face', 0.8], ['chase', 0.75], ['arc', 0.75], ['wide', 0.7]]
/** What "Another cut" goes through: of two things he may have meant one and the other, in turn. */
export const filmOf = (tape: Tape, n: number): Generator<void, Film, void> => (tape.also ? cutFilm(n % 2 ? tape.also : tape, n >> 1) : cutFilm(tape, n))

/** `n`: which cut of it, 0 the first. It yields often. */
export function* cutFilm(tape: Tape, n = 0): Generator<void, Film, void> {
  const known = cuts.get(tape) ?? []
  cuts.set(tape, known)
  for (let i = 0; i < n; i++) if (!known[i]) yield* cutFilm(tape, i)
  const { great, all } = pick(tape, n % 3 === 2)
  const [before, after] = ROOM[great.what]
  let a = Math.max(tape.from, great.from - s(before)), b = Math.min(tape.to, Math.max(great.to, great.at) + s(after))
  // At least so much is worth a film, a little less after it than before it, and more than this nobody watches.
  if (b - a < s(8)) a = Math.max(tape.from, b - s(8))
  if (b - a < s(6.5)) b = Math.min(tape.to, a + s(6.5))
  if (b - a > s(15)) b = a + s(15)
  // It begins when he is up again from the fall before, if that is long enough ago, else with that one too; and it ends before the next one.
  const falls = (t: number): boolean => tape.at(t)[FALL]! > 0
  for (let t = a; t < great.from - s(1.5); t++) if (falls(t) && !falls(t + 1) && b - t > s(6)) a = t + s(0.3)
  if (falls(a)) {
    while (a > tape.from && falls(a)) a--
    a = Math.max(tape.from, a - s(0.8))
  }
  for (let t = Math.max(great.to, great.at) + s(1); t < b; t++) if (falls(t)) b = t
  const wet = great.what === 'splash' ? wetAt(tape, great.from) : 0
  if (wet) a = Math.max(tape.from, Math.min(wet - s(3), great.from - wet > OUT ? Infinity : a))
  // Up from the road again, there is no more to it.
  if (great.name === 'flat') b = Math.min(b, great.to + s(0.7))
  // It ends with him on the ground, if that is near.
  for (let t = b; t > Math.max(great.to + s(0.5), b - s(1)); t--) if (!tape.at(t)[AIR]) {
    b = t
    break
  }
  const track = yield* tracked(tape, a, b)
  const jumps = track.jumps.map((j) => j + a)
  const shots: Shot[] = []
  const taste = (what: string): number => {
    let h = 7 + n * 101
    for (const c of what) h = (h * 31 + c.charCodeAt(0)) % 100003
    return n ? dice(h) * 1.5 : dice(h) * 0.25
  }
  // Another cut is another film: what one has seen of this moment one has seen, and there are more ways to look at it than the first that come to mind.
  const had = known.filter((k) => k.at === great.at).flatMap((k) => k.shots)
  const fresh = ({ a: x, b: y, wants, brief, stands }: Slot): Wants => {
    const all = !n || brief || stands || wants[0]![0] === 'own' ? wants : [...wants, ...MORE.filter(([kind]) => !wants.some(([k]) => k === kind))]
    return all.map(([kind, wish]) => [kind, wish - AGAIN * had.filter((h) => h.kind === kind && h.a < y - a && h.b > x - a).length] as const)
  }
  for (const x of tidied(slots(great, a, b, wet), a, b, jumps)) shots.push(yield* choose(track, tape.w, fresh(x), x.a - a, x.b - a, great.at - a, shots, taste))
  known[n] = { at: great.at, shots: shots.map(({ kind, a, b }) => ({ kind, a, b })) }
  letGo()
  // Where it leaves something out there is a copy to go on from (reel.ts).
  const gaps = shots.slice(1).filter((x, i) => x.a > shots[i]!.b).map((x) => Math.floor(x.a / STANDS)).map((i) => ({ tick: a + i * STANDS, s: track.stands[i]! }))
  const own = { ...tape, taken: [{ tick: a, s: track.first }, ...gaps, ...tape.taken.filter((x) => x.tick > a)].sort((x, y) => x.tick - y.tick) }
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
  for (const x of shots) {
    t = Math.max(t, a + x.a)
    while (t < a + x.b) {
      ticks.push(t)
      const v = Math.min(speed(t), Math.max(0.12, Math.min(1, (b - t) / rest)))
      t += v
      // Back at full speed it falls into step again: between two ticks there is no picture as good as one of them.
      if (v === 1) t = Math.round(t)
    }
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
