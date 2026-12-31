import { add, cross, dot, mix3, mul, sub, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { SMALL, toEye } from '../../isle/bubble'
import { sheet, taped, tipped, type Tail } from '../../isle/paper'
import { EEK, HEARD, lasts, spoken, squeaked } from '../../isle/word'
import { say } from '../../ride/moments'
import type { SpeakerId } from '../../noise/cast'
import { INK, measure, write } from '../../signs'
import { across, himOn, type Box } from '../../signs/room'
import { STUFF, type Frame, type RGB, type Shot, type State, type V3, type World } from '../../types'
import { WRITTEN, type Written } from './desert'

// What somebody here says, on a sheet of paper beside him: it turns to the eye and is always large enough to read. Its tail ends at the mouth of whoever says it, and neither the sheet nor the
// tail ever lies over the mouse: it goes to the other side of him. Whoever speaks from outside of the picture, or from behind the mouse, has no tail: it had pointed at the cheese. One at a time (isle/word.ts).

/** The line somebody is saying. */
export interface Line { text: string; tick: number }
export const says = (l: Line | null | undefined, s: State): boolean => !!l && s.tick >= l.tick && s.tick < l.tick + lasts(l.text)
/** Says it, if he has nothing to say yet; his voice (noise/) hears of it as the moment `say`. */
export function tell(who: SpeakerId, was: Line | null, s: State, at: V3, text: string, now = false): Line {
  if (!now && was && s.tick < was.tick + lasts(was.text) + 40) return was
  say(s, 'say', 1, at, 1, `${who}: ${text}`)
  return { text, tick: s.tick }
}

/** How high its letters are, as a part of the picture; so many metres before his mouth its tail ends, and at least so many pixels of a picture 900 lines high; and the ticks in which it comes and goes. */
const HIGH = 0.036 * SMALL, SHORT = 0.3, LEAST = 7, POPS = 7
/** In a film (`Eye.talk`) so many times as high: that is looked at in somebody's hand, a finger wide, without sound. */
const FILMED = 1.75
/** Something in the picture, in CSS pixels: its middle and half its size. */
interface Lies { x: number; y: number; w: number; h: number }
/** Where the sheets lie that are being read: how far each has moved out of the way, and when it was last drawn. */
const sheets = new Map<Line, Lies & { by: [number, number]; seen: number }>()
const GAP = 6
const over = (a: Lies, b: Lies): boolean => Math.abs(a.x - b.x) < a.w + b.w + GAP - 1 && Math.abs(a.y - b.y) < a.h + b.h + GAP - 1

/** The nearest place in the picture where it lies neither on him nor on what is written there, nor under the streamer's face nor on what somebody else has begun to say. */
function free(at: Lies, was: readonly [number, number], taken: readonly Lies[], first: readonly Lies[], shot: Shot, mouth: { x: number; y: number }, him: Box | null): Lies {
  const all = [...taken, ...first]
  // Beside whoever says it, on either side, and over him.
  const [xs, ys] = [[at.x, was[0], mouth.x - at.w - at.h, mouth.x + at.w + at.h], [at.y, was[1], mouth.y - at.h * 2.2, mouth.y]]
  for (const o of all) for (const k of [-1, 1]) {
    xs.push(o.x + k * (o.w + at.w + GAP))
    ys.push(o.y + k * (o.h + at.h + GAP))
  }
  let [best, least] = [at, Infinity]
  for (const x0 of xs) for (const y0 of ys) {
    const x = inside(x0, at.w, shot.w), y = inside(y0, at.h, shot.h)
    const to = { ...at, x, y }
    // One reads the answer after what it answers: below it, or to its right.
    const early = first.some((o) => y < o.y - o.h || (y < o.y + o.h && x < o.x))
    // It would rather stay where it is than leap about.
    const cost = Math.hypot(x - at.x, y - at.y) + 0.7 * Math.hypot(x - was[0], y - was[1]) + (early ? 3 * at.w : 0) + all.filter((o) => over(to, o)).length * 1e4 + (him && across(him, to, mouth) ? 4e3 : 0)
    if (cost < least) [best, least] = [to, cost]
  }
  return best
}

/** Where it lies, `deep` metres before the eye and level in the picture, so that all of it can be read. Whoever spoke first keeps his place. */
function placed(shot: Shot, s: State, l: Line, o: V3, deep: number, wide: number, high: number, mouth: V3): Frame | null {
  const p = shot.see(o)
  if (!p) return null
  /** Pixels for a metre, a metre away. */
  const px = shot.h / (2 * Math.tan(shot.wide / 2))
  const at: Lies = { x: p.x, y: p.y, w: (wide * px) / deep, h: (high * px) / deep }
  for (const [k, v] of sheets) if (Math.abs(s.tick - v.seen) > 3) sheets.delete(k)
  const was = sheets.get(l)
  const taken: Lies[] = [{ x: shot.w * 0.885, y: shot.h * 0.76, w: shot.w * 0.115, h: shot.h * 0.24 }]
  const him = shot.see(add(s.fall ? s.fall.him.at : s.ride.at, [0, s.fall ? 0.5 : 2, 0]))
  // Room round him: from his hat to the ground.
  if (him) taken.push({ x: him.x, y: him.y, w: (1.12 * px) / him.far, h: (2.2 * px) / him.far })
  // And room beside what is written, for the tail of the sheet.
  taken.push(...boards(shot, 9))
  // Whoever has just come takes what is left.
  const first = [...sheets].filter(([k]) => k !== l && (!was || k.tick < l.tick)).map(([, v]) => v)
  const to = free(at, was ? [p.x + was.by[0], p.y + was.by[1]] : [p.x, p.y], taken, first, shot, shot.see(mouth) ?? p, himOn(s, shot))
  const goes = (k: 0 | 1, by: number): number => (was ? was.by[k] + (by - was.by[k]) * 0.2 : by)
  const x = inside(p.x + goes(0, to.x - p.x), at.w, shot.w), y = inside(p.y + goes(1, to.y - p.y), at.h, shot.h)
  sheets.set(l, { ...at, x, y, by: [x - p.x, y - p.y], seen: s.tick })
  const z = unit(sub(shot.at, shot.aim)), right = unit(cross(shot.up, z)), up = cross(z, right)
  return { o: add(add(add(shot.at, z, -deep), right, ((x - shot.w / 2) / px) * deep), up, ((shot.h / 2 - y) / px) * deep), x: right, y: up, z }
}
/** All that is written there and can be read from here, and so many pixels round it. */
const boards = (shot: Shot, round: number): Lies[] => WRITTEN.flatMap((b) => board(b, shot) ?? []).map((b) => ({ ...b, w: b.w + round, h: b.h + round }))
/** Where such a board is in the picture. */
function board({ at, out, along, half: [wide, high] }: Written, shot: Shot): Lies | null {
  if (dot(out, sub(shot.at, at)) < 0) return null
  const all = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => shot.see(add(add(at, along, a! * wide), [0, 1, 0], b! * high)))
  const [xs, ys] = [all.map((p) => p?.x ?? NaN), all.map((p) => p?.y ?? NaN)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // Behind one's back, outside of the picture, or too small to be read.
  if (!(x1 > 0 && x0 < shot.w && y1 > 0 && y0 < shot.h) || y1 - y0 < 24) return null
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2 }
}
const inside = (v: number, half: number, all: number): number => Math.max(half + 8, Math.min(all - half - 8, v))

/** Is a wall or a roof between the eye and his mouth? What he sits in himself is all round him. */
function behind(w: World, eye: V3, mouth: V3): boolean {
  const d = sub(mouth, eye), l = Math.hypot(...d) || 1
  return !!w.solid.ray(eye, add(eye, d, Math.max(0, l - 1.4) / l))
}
/** `world`: whoever speaks behind a wall or under a roof has no tail either; it had pointed at the roof. */
export function speech(s: Sink, his: V3, shot: Shot, l: Line | null, st: State, tint: RGB = INK, side = 1, world?: World): void {
  // Whoever began last is read, and an answer to a squeak after that.
  const cry = squeaked(st)
  if (!l || !says(l, st) || (spoken(st, shot)?.tick ?? l.tick) > l.tick || (cry && cry.tick <= l.tick && st.tick - cry.tick < EEK.alone)) return
  const far = Math.hypot(his[0] - shot.at[0], his[1] - shot.at[1], his[2] - shot.at[2])
  if (far > (shot.talk ?? HEARD)) return
  const at = shot.see(his), here = !!at && at.x > 0 && at.x < shot.w && at.y > 0 && at.y < shot.h
  if (shot.talk !== undefined && !here) return
  // Nearer to the eye than he is, and as much smaller: so nothing stands before what he says, and so near nothing is drawn out into streaks either (draw/film.ts): at speed one could not read it.
  const near = Math.min(1, 1.5 / far)
  const mouth = mix3(shot.at, his, near)
  const t = st.tick - l.tick, left = lasts(l.text) - t
  const pop = Math.min(1, (t + 1) / POPS, left / POPS)
  // As high as so much of the picture, however far away he is.
  const high = HIGH * (shot.talk ? FILMED : 1), k = far * near * Math.tan(shot.wide / 2) * 2 * high * pop
  // Beside the mouse is only so much room: there it breaks sooner, rather than that it hangs far over whoever says it on a long tail.
  const him = himOn(st, shot), room = him && at ? (at.x < him.x + him.w / 2 ? him.x : shot.w - him.x - him.w) - 24 : Infinity
  const hand = { high: k, wide: k * Math.max(5.4, Math.min(13, room / (shot.h * high) - 2.6)), lines: 3, colour: tint, fat: 0.62, seed: 1 + l.text.length, middle: true, stuff: STUFF.flat }
  const { w, h } = measure(l.text, hand)
  const [a, b, r] = [w / 2 + k * 0.35, h / 2 + k * 0.2, k * 0.55]
  const g = toEye(add(mouth, [0, 1, 0], b + r + k * 2.4), shot)
  const level = placed(shot, st, l, add(g.o, g.x, side * (a * 0.5 + r)), far * near, a + r + k * 0.2, b + r + k * 0.2, mouth)
  if (!level) return
  // Nobody sticks anything up quite straight.
  const f = tipped(level, 0.012 + 0.018 * ((l.text.length % 5) / 4))
  const { o } = f
  // His mouth, on the paper's own plane. Where the paper lies over it there is no tail.
  const seen = sub(add(mouth, [0, 1, 0], k * 0.25), shot.at)
  const tip = sub(add(shot.at, seen, (far * near) / Math.max(0.1, -dot(seen, f.z))), o)
  const { x: cx, y: cy } = shot.see(o)!, px = shot.h / (2 * Math.tan(shot.wide / 2) * far * near)
  // It ends at his mouth, wherever that is, or there is none.
  const [mx, my] = [dot(tip, f.x), dot(tip, f.y)], short = Math.max(SHORT * near, (LEAST * shot.h) / 900 / px) / Math.max(0.01, Math.hypot(mx, my)), hidden = !!him && !!at && at.x > him.x && at.x < him.x + him.w && at.y > him.y && at.y < him.y + him.h
  /** Its tail, so much of the way to his mouth: from below, from above or from its side. */
  const tailed = (u: number): Tail | null => {
    const [tx, ty] = [mx * u, my * u], beside = Math.abs(ty) < b + r
    if (Math.abs(tx) <= a + r && Math.abs(ty) <= b + r) return null
    return { tip: [tx, ty], beside, half: k * 0.42, root: beside ? Math.max(-b, Math.min(b, ty)) * 0.8 : Math.max(-a, Math.min(a, tx)) * 0.8 }
  }
  /** Each of its two sides, in the picture: does one of them go over the mouse? */
  const crosses = ({ tip: [tx, ty], beside, root }: Tail): boolean => !!him && [-1, 1].some((q) => {
    const from = beside ? [Math.sign(tx) * (a + r * 0.6), root + q * k * 0.55] : [root + q * k * 0.55, Math.sign(ty) * (b + r * 0.6)]
    return across(him, { x: cx + from[0]! * px, y: cy - from[1]! * px }, { x: cx + tx * px, y: cy - ty * px })
  })
  let tail = here && !hidden && !(world && behind(world, shot.at, his)) ? tailed(Math.max(0, 1 - short)) : null
  if (tail && crosses(tail)) tail = null
  sheet(s, f, a, b, r, k * 0.075, tail)
  taped(s, f, a, b, r, k * 0.55)
  write(s, { ...f, o: add(o, f.z, k * 0.05) }, l.text, hand)
}
