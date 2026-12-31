import { add, dot, hex, mul, sub, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type Moment, type RGB, type Shot, type State } from '../types'
import { disc, toEye } from '../isle/bubble'
import { measure, write } from './hand'

// eek! In a tram, with the sound off, nobody knew that the button does anything (a stranger on a phone, 2026-12-31): so one sees that he has squeaked. His mouth is open for as long as that
// takes (hero/rig.ts), and what he says stands beside it, on the side to which he looks.

/** His last own one: flamingos and hats squeak too. */
function own(s: State): Moment | null {
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const m = s.moments[i]!
    if (m.kind === 'squeak' && m.what === undefined) return m
  }
  return null
}
const since = (s: State): number => { const m = own(s); return m ? s.tick - m.tick : Infinity }

/** How far his mouth is open for it, 0 to 1. */
export function cries(s: State): number {
  const t = since(s)
  return t < 0 || t > 24 ? 0 : Math.min(1, (t + 1) / 3, (24 - t) / 8)
}

const paper = hex(0xfffaf0), edge = hex(0x302035), WORD = 'eek!'
/** Ticks it stands there; how high its letters are, as a part of the picture, and at least so many pixels. */
const LASTS = 42, HIGH = 0.036, LEAST = 13
export function cry(sink: Sink, s: State, shot: Shot): void {
  const t = since(s)
  // Also in a film in which nobody else has a word (Eye.talk): what looks round there looks round for this. In the black room the squeak itself is to be seen (places/under).
  if (t < 0 || t >= LASTS || s.place === 'under' || s.held === 'sky') return
  const head = s.fall ? add(s.fall.him.at, [0, 1, 0], 0.5) : add(s.ride.at, s.ride.kind === 'wheel' ? s.ride.up : [0, 1, 0], 2.7), p = shot.see(head)
  if (!p || p.x < 0 || p.x > shot.w || p.y < 0 || p.y > shot.h) return
  // Three metres before the eye nothing stands before it. `px`: pixels for a metre there, `his`: where he is.
  const near = Math.min(1, 3.2 / p.far), all = shot.h / (2 * Math.tan(shot.wide / 2)), px = all / (p.far * near), his = all / p.far
  const pop = t < 4 ? (t + 1) / 4 : t < 9 ? 1.16 - 0.032 * (t - 4) : Math.min(1, (LASTS - t) / 6), k = (Math.max(HIGH * shot.h, LEAST) / px) * pop
  const f = toEye(add(shot.at, sub(head, shot.at), near), shot), { w, h } = measure(WORD, { high: k }), [a, b] = [w * 0.5 + k * 0.62, h * 0.5 + k * 0.52]
  // Beside his head, where he looks; and on its other side where there is no room for all of it.
  const { yaw } = s.ride, looks = dot([Math.cos(yaw), 0, -Math.sin(yaw)], f.x) < -0.15 ? -1 : 1, away = 0.95 * his + a * px
  const fits = (d: number): boolean => p.x + d * away - a * px > 6 && p.x + d * away + a * px < shot.w - 6, side = fits(looks) || !fits(-looks) ? looks : -looks
  const o = add(add(f.o, f.x, (side * away) / px), f.y, Math.min(0.6 * his, p.y - b * px - 6) / px)
  const at = (u: number, v: number, out: number): V3 => add(add(add(o, f.x, u * side), f.y, v), f.z, out)
  const sheet = (grow: number, c: RGB, out: number): void => {
    disc(sink, { o: at(0, 0, out), x: mul(f.x, (a + grow) / (b + grow)), y: f.y, z: f.z }, b + grow, c, 0, 26)
    // Its tail, down to his mouth.
    sink.room(1)
    for (const v of [at(-a * 0.15 + grow, -b * 0.7, out), at(-a * 0.8 - grow, -b * 0.35, out), at(-a * 0.98 - grow * 1.3, -b * 1.5 - grow * 1.8, out)]) sink.corner(...v, ...f.z, c, STUFF.flat)
  }
  sheet(k * 0.14, edge, -k * 0.05)
  sheet(0, paper, 0)
  write(sink, { ...f, o: at(0, 0, k * 0.05) }, WORD, { high: k, colour: edge, fat: 0.9, stuff: STUFF.flat, seed: 5 })
}
