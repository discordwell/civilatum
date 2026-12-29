import { add, cross, dot, hex, mix3, mul, sub, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { disc, toEye } from '../../isle/bubble'
import { say } from '../../ride/moments'
import type { SpeakerId } from '../../noise/cast'
import { INK, measure, write } from '../../signs'
import { STUFF, type RGB, type Shot, type State, type V3 } from '../../types'

// What somebody here says, on a sheet of paper over his head: it turns to the eye and is always large enough to read.

const paper = hex(0xfffaf0), edge = hex(0x302035)
/** The line somebody is saying. */
export interface Line { text: string; tick: number }
/** Ticks one needs to read it. */
export const lasts = (text: string): number => 66 + 3 * text.length
export const says = (l: Line | null | undefined, s: State): boolean => !!l && s.tick >= l.tick && s.tick < l.tick + lasts(l.text)
/** Says it, if he has nothing to say yet; his voice (noise/) hears of it as the moment `say`. */
export function tell(who: SpeakerId, was: Line | null, s: State, at: V3, text: string, now = false): Line {
  if (!now && was && s.tick < was.tick + lasts(was.text) + 40) return was
  say(s, 'say', 1, at, 1, `${who}: ${text}`)
  return { text, tick: s.tick }
}

/** Something in the picture, in CSS pixels: its middle and half its size. */
interface Lies { x: number; y: number; w: number; h: number }
/** Where the sheets lie that are being read: how far each has moved out of the way, and when it was last drawn. */
const sheets = new Map<Line, Lies & { by: [number, number]; seen: number }>()
const GAP = 6
const over = (a: Lies, b: Lies): boolean => Math.abs(a.x - b.x) < a.w + b.w + GAP - 1 && Math.abs(a.y - b.y) < a.h + b.h + GAP - 1

/** The nearest place in the picture where it lies neither on him nor under the streamer's face nor on what somebody else has begun to say. */
function free(at: Lies, taken: readonly Lies[], first: readonly Lies[], shot: Shot): Lies {
  const all = [...taken, ...first]
  const [xs, ys] = [[at.x], [at.y]]
  for (const o of all) for (const k of [-1, 1]) {
    xs.push(o.x + k * (o.w + at.w + GAP))
    ys.push(o.y + k * (o.h + at.h + GAP))
  }
  let [best, least] = [at, Infinity]
  for (const x0 of xs) for (const y0 of ys) {
    const x = Math.max(at.w + 8, Math.min(shot.w - at.w - 8, x0)), y = Math.max(at.h + 8, Math.min(shot.h - at.h - 8, y0))
    const to = { ...at, x, y }
    // One reads the answer after what it answers: below it, or to its right.
    const early = first.some((o) => y < o.y - o.h || (y < o.y + o.h && x < o.x))
    const cost = Math.hypot(x - at.x, y - at.y) + (early ? 3 * at.w : 0) + all.filter((o) => over(to, o)).length * 1e4
    if (cost < least) [best, least] = [to, cost]
  }
  return best
}

/** Where its middle is to be, so far from the eye, so that all of it can be read. Whoever spoke first keeps his place. */
function placed(shot: Shot, s: State, l: Line, o: V3, far: number, wide: number, high: number): V3 {
  const p = shot.see(o)
  if (!p) return o
  const deep = shot.h / (2 * Math.tan(shot.wide / 2))
  const [mx, my] = [shot.w / 2, shot.h / 2]
  // It looks at the eye, and the nearer to the edge of the picture the longer it gets.
  const [ux, uy] = [(Math.max(0, Math.min(shot.w, p.x)) - mx) / deep, (Math.max(0, Math.min(shot.h, p.y)) - my) / deep]
  const long = 1 + ux * ux + uy * uy
  const at: Lies = { x: p.x, y: p.y, w: (wide * deep * long) / far, h: (high * deep * Math.sqrt(long)) / far }
  for (const [k, v] of sheets) if (Math.abs(s.tick - v.seen) > 3) sheets.delete(k)
  const was = sheets.get(l)
  const taken: Lies[] = [{ x: shot.w * 0.885, y: shot.h * 0.76, w: shot.w * 0.115, h: shot.h * 0.24 }]
  const him = shot.see(add(s.fall ? s.fall.him.at : s.ride.at, [0, s.fall ? 0.5 : 2, 0]))
  // Room round him: from his hat to the ground.
  if (him) taken.push({ x: him.x, y: him.y, w: (1.5 * deep) / him.far, h: (2.4 * deep) / him.far })
  const first = [...sheets].filter(([k]) => k !== l && (k.tick < l.tick || (k.tick === l.tick && !was))).map(([, v]) => v)
  const to = free(at, taken, first, shot)
  const by: [number, number] = [to.x - p.x, to.y - p.y]
  if (was) for (const k of [0, 1] as const) by[k] = was.by[k] + (by[k] - was.by[k]) * 0.2
  const [x, y] = [p.x + by[0], p.y + by[1]]
  sheets.set(l, { ...at, x, y, by, seen: s.tick })
  const back = unit(sub(shot.at, shot.aim))
  const right = unit(cross(shot.up, back))
  return add(shot.at, unit(add(add(mul(back, -1), right, (x - mx) / deep), cross(back, right), (my - y) / deep)), far)
}

export function speech(s: Sink, his: V3, shot: Shot, l: Line | null, st: State, tint: RGB = INK, side = 1): void {
  if (!l || !says(l, st)) return
  const far = Math.hypot(his[0] - shot.at[0], his[1] - shot.at[1], his[2] - shot.at[2])
  if (far > 75) return
  // Nearer to the eye than he is, and as much smaller: so nothing stands before what he says.
  const near = Math.min(1, 3.4 / far)
  const mouth = mix3(shot.at, his, near)
  const t = st.tick - l.tick, left = lasts(l.text) - t
  const pop = Math.min(1, t / 7, left / 6)
  // As high as so much of the picture, however far away he is.
  const k = far * near * Math.tan(shot.wide / 2) * 2 * 0.036 * pop * (1.12 - 0.12 * Math.min(1, t / 12))
  const hand = { high: k, wide: k * 13, lines: 3, colour: tint, fat: 0.62, seed: 1 + l.text.length, middle: true, stuff: STUFF.flat }
  const { w, h } = measure(l.text, hand)
  const [a, b, r] = [w / 2 + k * 0.35, h / 2 + k * 0.2, k * 0.55]
  const g = toEye(add(mouth, [0, 1, 0], b + r + k * 1.5), shot)
  const by = side * (a * 0.5 + r)
  const o = placed(shot, st, l, add(g.o, g.x, by), far * near, a + r + k * 0.2, b + r + k * 0.2)
  const f = toEye(o, shot)
  const root = Math.max(-a, Math.min(a, dot(sub(mouth, o), f.x)))
  const sheet = (grow: number, c: RGB, deep: number) => {
    const [x, y, q] = [a, b, r + grow]
    const p = (u: number, v: number): V3 => add(add(add(o, f.x, u), f.y, v), f.z, deep)
    s.quad(p(-x - q, -y), p(x + q, -y), p(x + q, y), p(-x - q, y), f.z, c, STUFF.flat)
    s.quad(p(-x, -y - q), p(x, -y - q), p(x, y + q), p(-x, y + q), f.z, c, STUFF.flat)
    for (const u of [-1, 1]) for (const v of [-1, 1]) disc(s, { ...f, o: p(u * x, v * y) }, q, c, 0, 12)
    // Its tail points at his mouth.
    const foot = add(add(mouth, [0, 1, 0], k * 0.25 - grow * 1.4), f.z, deep)
    const top = add(add(add(o, f.x, root * 0.8), f.y, dot(sub(mouth, o), f.y) > 0 ? b + r * 0.6 : -b - r * 0.6), f.z, deep)
    s.room(3)
    for (const c3 of [add(top, f.x, -k * 0.42 - grow), add(top, f.x, k * 0.42 + grow), foot]) s.corner(...c3, ...f.z, c, STUFF.flat)
  }
  sheet(k * 0.13, edge, -k * 0.06)
  sheet(0, paper, 0)
  write(s, { ...f, o: add(o, f.z, k * 0.05) }, l.text, hand)
}
