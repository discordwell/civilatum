// Whoever has hardly changed on the screen keeps what was drawn of him. A hundred people, machines and hats move a little all the time, most of them far
// away: drawing each anew in every picture took 6 to 14 ms of our own time. Now each is drawn again when he would be about a pixel behind.
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { softAgain, softNow, type Soft } from '../fx/memory'
import type { Actor, Shot, State, V3, World } from '../types'

/** Pixels of a picture 1080 high that somebody may be behind, and the most ticks he keeps a drawing. */
const BEHIND = 0.8, LONGEST = 12
/** So close one sees a lid open or a head turn that nobody can foresee from how he moved: metres, and the most ticks there. Whoever is `sudden` (a note jumps out of the
 * road, just as it sounds) never waits longer than two. */
const CLOSE = [[26, 4], [60, 7]] as const, SUDDEN = 2
/** Milliseconds in one picture after which whoever can wait waits for the next, and how many times as long as he should. */
const ENOUGH = 1.2, PATIENT = 2.5
/** The same where the machine cannot keep up, by how good its picture is (draw/pace.ts): pixels behind, times as many ticks near him, and those milliseconds. */
const EASY = [[BEHIND, 1, ENOUGH], [BEHIND, 1, 1], [1.5, 1.5, 0.7], [2.2, 2, 0.4]] as const
/** And the fewest ticks, from so many metres on, by the same: drops that fly and ducks that hurry by a hundred metres off had been drawn anew in every picture (2026-12-31). */
const FEWEST: readonly (readonly (readonly [from: number, ticks: number])[])[] = [[[60, 2]], [[60, 2]], [[60, 3], [14, 2]], [[60, 4], [14, 2]]]
/** Through a lens as wide open as the climb's nobody sees so exactly what is far off: so many times both. */
const BLURRED = 2.5
/** Metres behind the eye where nobody sees how he moves: only his shadow might reach into the picture. */
const BACK = 12
/** Pixels to a radian there. */
const SHARP = 1180
/** So many of his corners tell how fast he changes; and such a part of them may come and go. */
const LOOKED = 64, FEW = 0.08

interface Box { low: V3; high: V3 }

/** What was drawn of him: `made` times now, in that tick, good for so many of them; and the box round it. */
export interface Drawn extends Box { data: Float32Array; n: number; made: number; tick: number; every: number; /** What of him is soft (fx/memory.ts): that is said anew for every picture. */ soft: readonly Soft[] }
/** A sink that is made into a picture: whoever keeps his drawing is not in it but in `kept`, so that nobody copies him, and the painter leaves him where he is (draw/moving.ts). */
export class Moving extends Sink {
  kept: Drawn[] = []
  override clear(): void {
    super.clear()
    this.kept.length = 0
  }
}
/** Somebody who has a drawing is drawn here first. */
const desk = new Sink()
const drawn = new WeakMap<State, Map<string, Drawn>>()
let spent = 0, level = 0

/** A new picture begins, so good. */
export function begins(good = 0): void {
  spent = 0
  level = good
}

/** For how many ticks what lies on the desk may stay as it is, by how it differs from what was drawn before. */
function rests(was: Drawn, box: Box, ticks: number, { at: eye, aim, soft = 0 }: Shot, sudden = false): number {
  const n = desk.n, d = desk.data, o = was.data
  // Something came or went; a little of it always does where only what faces the eye is drawn: then the box round him tells how far he has gone.
  const other = n !== was.n
  // Or it is not there yet, and will be there at once.
  if (!n && sudden) return 1
  const away = Math.hypot(...([0, 1, 2] as const).map((a) => Math.max(box.low[a] - eye[a], 0, eye[a] - box.high[a])))
  const fewest = FEWEST[level]!.find(([from]) => away > from)?.[1] ?? 1
  if (Math.abs(n - was.n) > n * FEW) return fewest
  const step = Math.max(1, Math.floor(n / FLOATS / LOOKED)) * FLOATS
  const [ax, ay, az] = [aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]]
  const long = Math.hypot(ax, ay, az) || 1
  let most = 0, near = Infinity, before = -Infinity
  if (other) for (const side of ['low', 'high'] as const) most = Math.max(most, Math.abs(box[side][0] - was[side][0]) + Math.abs(box[side][1] - was[side][1]) + Math.abs(box[side][2] - was[side][2]))
  for (let i = 0; i < n; i += step) {
    const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
    if (!other) most = Math.max(most, Math.abs(x - o[i]!) + Math.abs(y - o[i + 1]!) + Math.abs(z - o[i + 2]!))
    near = Math.min(near, Math.abs(x - eye[0]) + Math.abs(y - eye[1]) + Math.abs(z - eye[2]))
    before = Math.max(before, ((x - eye[0]) * ax + (y - eye[1]) * ay + (z - eye[2]) * az) / long)
  }
  if (before < -BACK) return LONGEST
  const [behind, longer] = EASY[level]!, blurred = soft > 1 && near > CLOSE[1][0] ? BLURRED : 1
  const longest = sudden && near < CLOSE[1][0] ? SUDDEN : Math.min(LONGEST, (CLOSE.find(([far]) => near < far)?.[1] ?? LONGEST) * longer) * blurred
  return Math.min(longest, Math.max(fewest, Math.floor((behind * blurred) / ((most / Math.max(near, 1) / ticks) * SHARP))))
}

/** Puts it into the picture. Whoever keeps drawings of his own (isle/pocket/pen.ts) hands them in here: the same object each time, `made` one higher when it is another drawing. */
export function holds(sink: Sink, one: Drawn): Drawn {
  if (!one.n) return one
  if (sink instanceof Moving) sink.kept.push(one)
  else {
    sink.room(one.n / FLOATS)
    sink.data.set(one.data.subarray(0, one.n), sink.n)
    sink.n += one.n
  }
  return one
}

/** The box round what lies between two numbers of a sink. */
export function boxOf(d: Float32Array, from: number, to: number): Box {
  let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = from; i < to; i += FLOATS) {
    const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  return { low: [x0, y0, z0], high: [x1, y1, z1] }
}

/** Draws him, or puts there again what was drawn of him a few ticks ago. `anew`: whatever he has kept, he is drawn as he is now. Whoever `hides` the mouse is not put there. */
export function keep(a: Actor, me: unknown, sink: Sink, s: State, shot: Shot, w: World, anew = false, hides?: (it: Drawn) => boolean): Drawn {
  let all = drawn.get(s)
  if (!all) drawn.set(s, (all = new Map()))
  const was = all.get(a.id)
  const age = was ? s.tick - was.tick : -1
  if (was && !anew && age >= 0 && (age < was.every || (was.every > 2 && spent > EASY[level]![2] && age < was.every * PATIENT))) {
    softAgain(was.soft)
    return hides?.(was) ? was : holds(sink, was)
  }
  const begun = performance.now(), softs = softNow().length
  desk.clear()
  a.draw(me, desk, s, shot, w)
  const { n } = desk, box = boxOf(desk.data, 0, n)
  const now = was ?? { data: new Float32Array(n), n: -1, made: 0, tick: 0, every: 1, low: [0, 0, 0], high: [0, 0, 0], soft: [] }
  now.soft = softNow().slice(softs)
  // What is soft in him is somewhere else in every picture. And whoever has nothing to show may have in the next one: somebody who got off his hats was not to be seen for a fifth of a second.
  now.every = n && !now.soft.length && was && age > 0 && age <= LONGEST * PATIENT * BLURRED ? rests(was, box, age, shot, a.sudden) : 1
  if (now.data.length < n) now.data = new Float32Array(Math.ceil(n * 1.2))
  now.data.set(desk.data.subarray(0, n))
  now.n = n
  now.made++
  now.tick = s.tick
  Object.assign(now, box)
  all.set(a.id, now)
  spent += performance.now() - begun
  return hides?.(now) ? now : holds(sink, now)
}
