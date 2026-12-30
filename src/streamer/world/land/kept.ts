// Whoever has hardly changed on the screen keeps what was drawn of him. A hundred people, machines and hats move a little all the time, most of them far
// away: drawing each anew in every picture took 6 to 14 ms of our own time. Now each is drawn again when he would be about a pixel behind.
import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import type { Actor, Shot, State, World } from '../types'

/** Pixels of a picture 1080 high that somebody may be behind, and the most ticks he keeps a drawing. */
const BEHIND = 0.8, LONGEST = 12
/** So close one sees a lid open or a head turn that nobody can foresee from how he moved: metres, and the most ticks there. Whoever is `sudden` (a note jumps out of the
 * road, just as it sounds) never waits longer than two. */
const CLOSE = [[26, 4], [60, 7]] as const, SUDDEN = 2
/** Milliseconds in one picture after which whoever can wait waits for the next, and how many times as long as he should. */
const ENOUGH = 1.2, PATIENT = 2.5
/** Through a lens as wide open as the climb's nobody sees so exactly what is far off. */
const BLURRED = 2.5
/** Metres behind the eye where nobody sees how he moves: only his shadow might reach into the picture. */
const BACK = 12
/** Pixels to a radian there. */
const SHARP = 1180
/** So many of his corners tell how fast he changes. */
const LOOKED = 64

interface Drawn { data: Float32Array; n: number; tick: number; every: number }
const drawn = new WeakMap<State, Map<string, Drawn>>()
let spent = 0

/** A new picture begins. */
export function begins(): void { spent = 0 }

/** For how many ticks what stands in the sink from `from` on may stay as it is, by how it differs from what was drawn before. */
function rests(sink: Sink, from: number, was: Drawn, ticks: number, { at: eye, aim, soft = 0 }: Shot, sudden = false): number {
  const n = sink.n - from, d = sink.data, o = was.data
  // Something came or went; or it is not there yet, and will be there at once.
  if (n !== was.n || (!n && sudden)) return 1
  const step = Math.max(1, Math.floor(n / FLOATS / LOOKED)) * FLOATS
  const [ax, ay, az] = [aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]]
  const long = Math.hypot(ax, ay, az) || 1
  let most = 0, near = Infinity, before = -Infinity
  for (let i = 0; i < n; i += step) {
    const x = d[from + i]!, y = d[from + i + 1]!, z = d[from + i + 2]!
    most = Math.max(most, Math.abs(x - o[i]!) + Math.abs(y - o[i + 1]!) + Math.abs(z - o[i + 2]!))
    near = Math.min(near, Math.abs(x - eye[0]) + Math.abs(y - eye[1]) + Math.abs(z - eye[2]))
    before = Math.max(before, ((x - eye[0]) * ax + (y - eye[1]) * ay + (z - eye[2]) * az) / long)
  }
  if (before < -BACK) return LONGEST
  const longest = sudden && near < CLOSE[1][0] ? SUDDEN : CLOSE.find(([far]) => near < far)?.[1] ?? LONGEST
  const blurred = soft > 1 && near > CLOSE[1][0] ? BLURRED : 1
  return Math.min(longest * blurred, Math.max(1, Math.floor((BEHIND * blurred) / ((most / Math.max(near, 1) / ticks) * SHARP))))
}

/** Draws him, or puts there again what was drawn of him a few ticks ago. */
export function keep(a: Actor, me: unknown, sink: Sink, s: State, shot: Shot, w: World): void {
  let all = drawn.get(s)
  if (!all) drawn.set(s, (all = new Map()))
  const was = all.get(a.id)
  const age = was ? s.tick - was.tick : -1
  if (was && age >= 0 && (age < was.every || (was.every > 2 && spent > ENOUGH && age < was.every * PATIENT))) {
    sink.room(was.n / FLOATS)
    sink.data.set(was.data.subarray(0, was.n), sink.n)
    sink.n += was.n
    return
  }
  const from = sink.n, begun = performance.now()
  a.draw(me, sink, s, shot, w)
  const n = sink.n - from
  const now = was ?? { data: new Float32Array(n), n: -1, tick: 0, every: 1 }
  now.every = was && age > 0 && age <= LONGEST * PATIENT * BLURRED ? rests(sink, from, was, age, shot, a.sudden) : 1
  if (now.data.length < n) now.data = new Float32Array(Math.ceil(n * 1.2))
  now.data.set(sink.data.subarray(from, sink.n))
  now.n = n
  now.tick = s.tick
  all.set(a.id, now)
  spent += performance.now() - begun
}
