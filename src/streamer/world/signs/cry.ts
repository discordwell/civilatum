import { add, dot, hex, sub, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF, type Shot, type State } from '../types'
import { SMALL, toEye } from '../isle/bubble'
import { sheet } from '../isle/paper'
import { EEK, spoken, squeaked } from '../isle/word'
import { measure, write } from './hand'

// eek! In a tram, with the sound off, nobody knew that the button does anything (a stranger on a phone, 2026-12-31): so one sees that he has squeaked. His mouth is open for as long as that
// takes (hero/rig.ts), and what he says stands beside it, on the side to which he looks.

const since = (s: State): number => { const m = squeaked(s); return m ? s.tick - m.tick : Infinity }

/** How far his mouth is open for it, 0 to 1. */
export function cries(s: State): number {
  const t = since(s)
  return t < 0 || t > 24 ? 0 : Math.min(1, (t + 1) / 3, (24 - t) / 8)
}

const INKED = hex(0x302035), WORD = 'eek!'
/** How high its letters are, as a part of the picture, and at least so many pixels. */
const LASTS = EEK.lasts, HIGH = 0.045 * SMALL, LEAST = 13
/** Metres beside the middle of his head that his ear takes; and where his mouth is from there, the way he looks and down. */
const BESIDE = 1.05, MOUTH = { out: 0.5, down: 0.25 }
export function cry(sink: Sink, s: State, shot: Shot): void {
  const t = since(s), other = spoken(s, shot)
  // One at a time: whoever was speaking goes on, and whoever answers waits for a moment.
  if (other && (other.tick < s.tick - t || t >= EEK.alone)) return
  // Also in a film in which nobody else has a word (Eye.talk): what looks round there looks round for this. In the black room the squeak itself is to be seen (places/under).
  if (t < 0 || t >= LASTS || s.place === 'under' || s.held === 'sky') return
  const head = s.fall ? add(s.fall.him.at, [0, 1, 0], 0.5) : add(s.ride.at, s.ride.kind === 'wheel' ? s.ride.up : [0, 1, 0], 2.7), p = shot.see(head)
  if (!p || p.x < 0 || p.x > shot.w || p.y < 0 || p.y > shot.h) return
  // So near before the eye nothing stands before it, and it is not drawn out into streaks (draw/film.ts). `px`: pixels for a metre there, `his`: where he is.
  const near = Math.min(1, 1.5 / p.far), all = shot.h / (2 * Math.tan(shot.wide / 2)), px = all / (p.far * near), his = all / p.far
  const pop = t < 4 ? (t + 1) / 4 : t < 9 ? 1.16 - 0.032 * (t - 4) : Math.min(1, (LASTS - t) / 6), k = (Math.max(HIGH * shot.h, LEAST) / px) * pop
  const f = toEye(add(shot.at, sub(head, shot.at), near), shot), { w, h } = measure(WORD, { high: k }), [a, b] = [w * 0.5 + k * 0.62, h * 0.5 + k * 0.52]
  // Beside his head, where he looks; and on its other side where there is no room for all of it.
  const { yaw } = s.ride, looks = dot([Math.cos(yaw), 0, -Math.sin(yaw)], f.x) < -0.15 ? -1 : 1, away = BESIDE * his + a * px
  const fits = (d: number): boolean => p.x + d * away - a * px > 6 && p.x + d * away + a * px < shot.w - 6, side = fits(looks) || !fits(-looks) ? looks : -looks
  const o = add(add(f.o, f.x, (side * away) / px), f.y, Math.min(0.6 * his, p.y - b * px - 6) / px)
  // Its tail goes to his mouth and ends 0.3 m before it; from behind his head it would go right over his face, and there is none.
  const r = b * 0.72, y = Math.min(0.6 * his, p.y - b * px - 6), [mx, my] = [(looks * MOUTH.out * his - side * away) / px, (-MOUTH.down * his - y) / px], short = Math.max(0, 1 - (0.3 * his) / px / Math.hypot(mx, my)), beside = Math.abs(my * short) < b
  const tail = side === looks ? { tip: [mx * short, my * short] as const, root: beside ? Math.max(-b, Math.min(b, my)) * 0.4 : Math.max(-a, Math.min(a, mx)) * 0.6, half: k * 0.3, beside } : null
  sheet(sink, { ...f, o }, a - r, b - r, r, k * 0.09, tail)
  write(sink, { ...f, o: add(o, f.z, k * 0.05) }, WORD, { high: k, colour: INKED, fat: 0.62, stuff: STUFF.flat, seed: 5 })
}
