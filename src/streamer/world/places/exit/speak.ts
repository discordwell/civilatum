import { add, hex, mix3, type Sink } from '../../../deadwatch/ending/mesh'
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

/** How far it has to move, in metres to its right and up, to lie in the picture, not over him and not under the streamer's face. */
function aside(shot: Shot, s: State, o: V3, wide: number, high: number): [number, number] {
  const p = shot.see(o)
  if (!p) return [0, 0]
  const px = shot.h / (2 * p.far * Math.tan(shot.wide / 2))
  const [w, h] = [wide * px, high * px]
  let x = Math.max(w + 8, Math.min(shot.w - w - 8, p.x))
  let y = Math.max(h + 8, p.y)
  const him = shot.see(add(s.fall ? s.fall.him.at : s.ride.at, [0, s.fall ? 0.5 : 2, 0]))
  if (him) {
    // Room round him: from his hat to the ground.
    const [rx, ry] = [(1.5 * shot.h) / (2 * him.far * Math.tan(shot.wide / 2)), (2.4 * shot.h) / (2 * him.far * Math.tan(shot.wide / 2))]
    const [gx, gy] = [w + rx - Math.abs(x - him.x), h + ry - Math.abs(y - him.y)]
    if (gx > 0 && gy > 0) {
      const over = him.y - ry - h
      if (over > h + 8) y = over
      else x = x < him.x && him.x - rx - 2 * w > 8 ? him.x - rx - w : him.x + rx + w
    }
  }
  if (x + w > shot.w * 0.77 && y + h > shot.h * 0.52) y = shot.h * 0.52 - h
  return [(x - p.x) / px, (p.y - y) / px]
}

export function speech(s: Sink, his: V3, shot: Shot, l: Line | null, st: State, tint: RGB = INK, side = 1): void {
  if (!l || !says(l, st)) return
  const far = Math.hypot(his[0] - shot.at[0], his[1] - shot.at[1], his[2] - shot.at[2])
  if (far > 75) return
  // Nearer to the eye than he is, and as much smaller: so nothing stands before what he says.
  const near = Math.max(0.42, Math.min(1, 5 / far))
  const mouth = mix3(shot.at, his, near)
  const t = st.tick - l.tick, left = lasts(l.text) - t
  const pop = Math.min(1, t / 7, left / 6)
  // As high as so much of the picture, however far away he is.
  const k = far * near * Math.tan(shot.wide / 2) * 2 * 0.036 * pop * (1.12 - 0.12 * Math.min(1, t / 12))
  const hand = { high: k, wide: k * 13, lines: 3, colour: tint, fat: 0.62, seed: 1 + l.text.length, middle: true, stuff: STUFF.flat }
  const { w, h } = measure(l.text, hand)
  const [a, b, r] = [w / 2 + k * 0.35, h / 2 + k * 0.2, k * 0.55]
  const f = toEye(add(mouth, [0, 1, 0], b + r + k * 1.5), shot)
  const [x, y] = aside(shot, st, add(f.o, f.x, side * (a * 0.5 + r)), a + r + k * 0.2, b + r + k * 0.2)
  const o = add(add(f.o, f.x, side * (a * 0.5 + r) + x), f.y, y)
  const sheet = (grow: number, c: RGB, deep: number) => {
    const [x, y, q] = [a, b, r + grow]
    const p = (u: number, v: number): V3 => add(add(add(o, f.x, u), f.y, v), f.z, deep)
    s.quad(p(-x - q, -y), p(x + q, -y), p(x + q, y), p(-x - q, y), f.z, c, STUFF.flat)
    s.quad(p(-x, -y - q), p(x, -y - q), p(x, y + q), p(-x, y + q), f.z, c, STUFF.flat)
    for (const u of [-1, 1]) for (const v of [-1, 1]) disc(s, { ...f, o: p(u * x, v * y) }, q, c, 0, 12)
    // Its tail points at his mouth.
    const foot = add(add(mouth, [0, 1, 0], k * 0.25 - grow * 1.4), f.z, deep)
    const root = add(add(add(o, f.x, Math.max(-a, Math.min(a, -x - side * a * 0.45))), f.y, -b - r * 0.6), f.z, deep)
    s.room(3)
    for (const c3 of [add(root, f.x, -k * 0.42 - grow), add(root, f.x, k * 0.42 + grow), foot]) s.corner(...c3, ...f.z, c, STUFF.flat)
  }
  sheet(k * 0.13, edge, -k * 0.06)
  sheet(0, paper, 0)
  write(s, { ...f, o: add(o, f.z, k * 0.05) }, l.text, hand)
}
